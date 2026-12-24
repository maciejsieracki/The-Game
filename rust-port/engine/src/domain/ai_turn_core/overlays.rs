//! The two war overlays of web `decideAITurn` (`ai.ts:3479`, pin `07d2fbd72`): `applyHomeWarPriorities`
//! and `applyArmySeeksEnemyArmy` with `orderMovesToUnblock`. They rewrite unit orders of the core plan and
//! reuse its `firstStep` (march guard included).

use std::cell::RefCell;
use std::collections::{HashMap, HashSet};

use super::{ai_param, dist, is_civilian, is_scout, CCity, Ctx};
use crate::domain::ai_army_seeks_army::{plan_army_seeks_army, SeekOrder, SeekParams};
use crate::domain::ai_home_war::{
    plan_home_war, HomeWarCity, HomeWarInput, HomeWarMemory, HomeWarOrder,
};
use crate::domain::ai_turn::AiCommand;
use crate::domain::ai_war_rules::{is_home_defense_threat, unit_combat_strength};
use crate::domain::pathfinding::ruch_jednostek::RuchJednostka;
use crate::domain::playable::PlayableState;
use crate::domain::player_war_session::read_established;
use crate::domain::terrain::{city_territory_radius, CityNode};
use crate::domain::territory::territory_owner_at;
use crate::domain::{CityId, PlayerId};

/// Web `tradeContactBetween(owner, target)` dla AI `owner` (`main.ts:10049`): kazdy cel AI jest znany; cel-czlowiek
/// TYLKO gdy fotel ma formalny kontakt z `owner` (`diplomaticContactEstablishedSet(human).has(owner)`).
/// R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (r2, A1): brak wpisu = brak kontaktu, jak web (dawne zakladanie
/// kontaktu przy braku klucza usuniete). Odczyt przez `read_established` (numeracja webowa w sejwie, `main.ts:37311`,
/// odczyt `:46828`). Zly ksztalt sejwu = brak kontaktu.
fn human_contact_allows(state: &PlayableState, owner: i64, target: PlayerId) -> bool {
    if !state.players.iter().any(|p| p.id == target && p.is_human) {
        return true;
    }
    let human = i64::try_from(target.get()).unwrap_or(i64::MAX);
    read_established(&state.war.opaque, human).is_ok_and(|owners| owners.contains(&owner))
}

/// Web `isField` of the home-war overlay: combat units (no civilians, no scouts).
fn is_field(unit: &RuchJednostka) -> bool {
    !is_civilian(unit) && !is_scout(unit)
}

fn command_id(id: &str) -> u64 {
    id.parse().unwrap_or_default()
}

fn move_command(unit_id: u64, (to_q, to_r): (i32, i32)) -> AiCommand {
    AiCommand::Move {
        unit_id,
        to_q,
        to_r,
    }
}

/// Drop the moves of `unit_id` and put `replacement` before `EndTurn`.
fn replace_moves(commands: &mut Vec<AiCommand>, unit_id: u64, replacement: Option<AiCommand>) {
    commands.retain(|c| !matches!(c, AiCommand::Move { unit_id: id, .. } if *id == unit_id));
    if let Some(command) = replacement {
        let end = commands
            .iter()
            .position(|c| matches!(c, AiCommand::EndTurn))
            .unwrap_or(commands.len());
        commands.insert(end, command);
    }
}

fn attacking_units(commands: &[AiCommand]) -> HashSet<String> {
    commands
        .iter()
        .filter_map(|c| match c {
            AiCommand::Attack { unit_id, .. } => Some(unit_id.to_string()),
            _ => None,
        })
        .collect()
}

/// Web `orderMovesToUnblock`: move the later order of a blocking unit before the blocked move.
fn order_moves_to_unblock(commands: &mut Vec<AiCommand>, units: &[RuchJednostka]) {
    let mut positions: Vec<(u64, (i32, i32))> = units
        .iter()
        .map(|u| (command_id(&u.id), (u.q, u.r)))
        .collect();
    let mut budget = commands.len() * 2;
    let mut i = 0;
    while i < commands.len() {
        let AiCommand::Move {
            unit_id,
            to_q,
            to_r,
        } = commands[i]
        else {
            i += 1;
            continue;
        };
        let blocker = positions
            .iter()
            .find(|(id, at)| *id != unit_id && *at == (to_q, to_r))
            .map(|(id, _)| *id);
        if let Some(blocker) = blocker.filter(|_| budget > 0) {
            let later = commands
                .iter()
                .skip(i + 1)
                .position(|c| matches!(c, AiCommand::Move { unit_id: id, .. } if *id == blocker));
            if let Some(offset) = later {
                let moved = commands.remove(i + 1 + offset);
                commands.insert(i, moved);
                budget -= 1;
                continue;
            }
        }
        if let Some(me) = positions.iter_mut().find(|(id, _)| *id == unit_id) {
            me.1 = (to_q, to_r);
        }
        i += 1;
    }
}

impl Ctx<'_> {
    /// Web `aiCanEngageOwner` without barbarians (the port has none).
    fn can_engage(&self, owner: i64) -> bool {
        self.war_owners.contains(&owner)
    }

    /// Web `aiHasContactWith` (`main.ts:41009` `tradeContactBetween`): AI civilizations always know each
    /// other; the human only after contact.
    fn has_contact(&self, target: i64) -> bool {
        u64::try_from(target).map_or(true, |target| {
            human_contact_allows(self.state, self.owner, PlayerId::new(target))
        })
    }

    /// Web `aiUnitCombatStrength`.
    fn strength(&self, unit: &RuchJednostka) -> f64 {
        let hp = self
            .state
            .economy
            .units
            .get(&command_id(&unit.id))
            .and_then(|entry| entry.hp);
        unit_combat_strength(unit.type_id.as_deref(), hp)
    }

    fn home_city(&self, city: &CCity) -> HomeWarCity {
        HomeWarCity {
            id: city.id,
            q: city.q,
            r: city.r,
            owner_id: city.owner,
            captured_from: self
                .state
                .captured_from_owner_by_city
                .get(&CityId::new(city.id))
                .and_then(|p| i64::try_from(p.get()).ok()),
            founded_by: self
                .state
                .founded_by_city
                .get(&CityId::new(city.id))
                .and_then(|p| i64::try_from(p.get()).ok()),
        }
    }

    /// Web `isOwnTerritory` of `applyHomeWarPriorities`.
    fn own_territory(&self, my: &[&CCity], q: i32, r: i32) -> bool {
        match self.opts.territory_nodes.as_deref() {
            Some(nodes) if !nodes.is_empty() => territory_owner_at(q, r, nodes) == Some(self.owner),
            _ => my.iter().any(|c| {
                let node = CityNode::city(c.q, c.r, f64::from(c.pop));
                dist(q, r, c.q, c.r) as f64 <= city_territory_radius(&node)
            }),
        }
    }

    /// Web `applyHomeWarPriorities`: recapture own cities and fight invaders before conquering.
    pub(super) fn apply_home_war_priorities(&self, my: &[&CCity], commands: &mut Vec<AiCommand>) {
        if my.is_empty() {
            return;
        }
        let enemy_units: Vec<&RuchJednostka> = self
            .units
            .iter()
            .filter(|u| u.owner_id != self.owner && self.can_engage(u.owner_id) && is_field(u))
            .collect();
        let all_cities: Vec<HomeWarCity> = self.cities.iter().map(|c| self.home_city(c)).collect();
        let is_lost = |c: &HomeWarCity| {
            c.is_lost_of(self.owner) && self.can_engage(c.owner_id) && self.has_contact(c.owner_id)
        };
        if enemy_units.is_empty() && !all_cities.iter().any(is_lost) {
            return;
        }
        // Civilizations threatening the own (founded) territory: troops on it or a lost city.
        let mut threat_owners: HashSet<i64> = enemy_units
            .iter()
            .filter(|eu| self.own_territory(my, eu.q, eu.r))
            .map(|eu| eu.owner_id)
            .collect();
        threat_owners.extend(all_cities.iter().filter(|c| is_lost(c)).map(|c| c.owner_id));
        let ends_threat = |c: &HomeWarCity| {
            c.owner_id != self.owner
                && self.can_engage(c.owner_id)
                && self.has_contact(c.owner_id)
                && (c.is_lost_of(self.owner) || threat_owners.contains(&c.owner_id))
        };
        let mut locked = attacking_units(commands);
        for command in commands.iter() {
            if let AiCommand::Move {
                unit_id,
                to_q,
                to_r,
            } = command
            {
                // Web `cityAtHex`: the last city listed on a hex wins.
                let city = all_cities
                    .iter()
                    .rev()
                    .find(|c| (c.q, c.r) == (*to_q, *to_r));
                if city.is_some_and(&ends_threat) {
                    locked.insert(unit_id.to_string());
                }
            }
        }

        let units: Vec<&RuchJednostka> = self.units.iter().collect();
        let my_units = self.my_units();
        let my_cities: Vec<HomeWarCity> = my.iter().map(|c| self.home_city(c)).collect();
        let can_engage = |owner: i64| self.can_engage(owner);
        let has_contact = |owner: i64| self.has_contact(owner);
        let own_territory = |q: i32, r: i32| self.own_territory(my, q, r);
        let relevant_siege = |city_id: &str| {
            all_cities
                .iter()
                .any(|c| c.id.to_string() == city_id && ends_threat(c))
        };
        let strength = |u: &RuchJednostka| self.strength(u);
        let input = HomeWarInput {
            owner: self.owner,
            turn: self.turn,
            all_units: &units,
            my_units: &my_units,
            my_cities: &my_cities,
            all_cities: &all_cities,
            enemy_units: &enemy_units,
            can_engage: &can_engage,
            has_contact: &has_contact,
            locked_unit_ids: &locked,
            is_own_territory: &own_territory,
            is_relevant_siege: &relevant_siege,
            strength_of: &strength,
            is_field_unit: &is_field,
        };
        let stateless = RefCell::new(HomeWarMemory::default());
        let memory = self.opts.home_war_memory.as_ref().unwrap_or(&stateless);
        let orders = plan_home_war(&input, &mut memory.borrow_mut());

        for order in orders {
            let unit_id = match &order {
                HomeWarOrder::Attack { unit_id, .. }
                | HomeWarOrder::Approach { unit_id, .. }
                | HomeWarOrder::Hold { unit_id, .. } => unit_id,
            };
            let Some(unit) = my_units.iter().find(|u| u.id == *unit_id) else {
                continue;
            };
            let id = command_id(&unit.id);
            let replacement = match &order {
                HomeWarOrder::Attack { target_unit_id, .. } => Some(AiCommand::Attack {
                    unit_id: id,
                    target_unit_id: command_id(target_unit_id),
                }),
                HomeWarOrder::Hold { to, .. } => {
                    if dist(unit.q, unit.r, to.0, to.1) <= 1 {
                        replace_moves(commands, id, None);
                        continue;
                    }
                    self.first_step(unit, to.0, to.1, true)
                        .map(|step| move_command(id, step))
                }
                HomeWarOrder::Approach { to, takes_city, .. } => {
                    if *takes_city && dist(unit.q, unit.r, to.0, to.1) == 1 {
                        Some(move_command(id, *to))
                    } else {
                        self.first_step(unit, to.0, to.1, false)
                            .map(|step| move_command(id, step))
                    }
                }
            };
            // No route: the core order stays.
            if replacement.is_some() {
                replace_moves(commands, id, replacement);
            }
        }
    }

    /// Web `applyArmySeeksEnemyArmy`: the strongest own army goes for the strongest enemy army.
    pub(super) fn apply_army_seeks_army(&self, my: &[&CCity], commands: &mut Vec<AiCommand>) {
        if ai_param("ai_wojna_armia_szuka_armii_wlaczone", 1.0) < 1.0 {
            return;
        }
        let is_army = |u: &RuchJednostka| is_field(u) && u.embarked != Some(true);
        let enemy_field: Vec<&RuchJednostka> = self
            .units
            .iter()
            .filter(|u| u.owner_id != self.owner && self.can_engage(u.owner_id) && is_army(u))
            .collect();
        if enemy_field.is_empty() || my.is_empty() {
            return;
        }
        // Home defense and recapture come first: then this overlay does not interfere.
        let home_threatened = enemy_field.iter().any(|e| {
            my.iter()
                .any(|c| is_home_defense_threat(e.q, e.r, c.q, c.r, c.pop))
        });
        let lost_city = self.cities.iter().any(|c| {
            self.can_engage(c.owner)
                && self.has_contact(c.owner)
                && self.home_city(c).is_lost_of(self.owner)
        });
        if home_threatened || lost_city {
            return;
        }

        let mine: Vec<&RuchJednostka> = self
            .units
            .iter()
            .filter(|u| u.owner_id == self.owner && is_army(u))
            .collect();
        // The weakest unit on each own city hex stays as the garrison.
        let mut garrison: HashSet<&str> = HashSet::new();
        for city in my {
            let weakest = mine
                .iter()
                .filter(|u| (u.q, u.r) == (city.q, city.r))
                .min_by(|a, b| {
                    self.strength(a)
                        .total_cmp(&self.strength(b))
                        .then_with(|| a.id.cmp(&b.id))
                });
            if let Some(unit) = weakest {
                garrison.insert(unit.id.as_str());
            }
        }
        let army: Vec<&RuchJednostka> = mine
            .iter()
            .copied()
            .filter(|u| !garrison.contains(u.id.as_str()))
            .collect();
        let default_move = ai_param("ai_wojna_armia_szuka_armii_ruch_domyslny", 2.0);
        let strength = |u: &RuchJednostka| self.strength(u);
        let mut orders = plan_army_seeks_army(
            &army,
            &enemy_field,
            &attacking_units(commands),
            &strength,
            SeekParams {
                reach_moves: ai_param("ai_wojna_armia_szuka_armii_zasieg_ruchow", 3.0),
                min_ratio: ai_param("ai_wojna_armia_szuka_armii_prog_sil", 0.8),
                cluster_link: ai_param("ai_wojna_armia_szuka_armii_promien_skupiska", 3.0),
                reach_slack: ai_param("ai_wojna_armia_szuka_armii_zapas_zasiegu", 1.0),
                default_move,
            },
        );
        self.execute_seek_orders(&mut orders, commands);
    }

    /// March the column front first on a simulated copy of positions, so a rear unit never targets a hex
    /// that the unit ahead has not left yet.
    fn execute_seek_orders(&self, orders: &mut [SeekOrder], commands: &mut Vec<AiCommand>) {
        let mut sim = self.units.clone();
        let index: HashMap<u64, usize> = self
            .units
            .iter()
            .enumerate()
            .map(|(i, u)| (command_id(&u.id), i))
            .collect();
        let mut core_dest: HashMap<u64, (i32, i32)> = HashMap::new();
        for command in commands.iter() {
            if let AiCommand::Move {
                unit_id,
                to_q,
                to_r,
            } = command
            {
                core_dest.insert(*unit_id, (*to_q, *to_r));
            }
        }
        let apply_core_dest = |sim: &mut Vec<RuchJednostka>, id: u64| {
            if let (Some(&(q, r)), Some(&i)) = (core_dest.get(&id), index.get(&id)) {
                sim[i].q = q;
                sim[i].r = r;
            }
        };
        let planned: HashSet<u64> = orders.iter().map(|o| command_id(o.unit_id())).collect();
        for &id in core_dest.keys().filter(|id| !planned.contains(id)) {
            apply_core_dest(&mut sim, id);
        }
        let order_dist = |o: &SeekOrder| match o {
            SeekOrder::Attack { .. } => -1,
            SeekOrder::Approach { unit_id, to } => {
                index.get(&command_id(unit_id)).map_or(i64::MAX, |&i| {
                    dist(self.units[i].q, self.units[i].r, to.0, to.1)
                })
            }
        };
        orders.sort_by(|a, b| {
            order_dist(a)
                .cmp(&order_dist(b))
                .then_with(|| a.unit_id().cmp(b.unit_id()))
        });
        let mut changed = false;
        for order in orders.iter() {
            let id = command_id(order.unit_id());
            let Some(&i) = index.get(&id) else {
                continue;
            };
            let replacement = match order {
                SeekOrder::Attack { target_unit_id, .. } => Some(AiCommand::Attack {
                    unit_id: id,
                    target_unit_id: command_id(target_unit_id),
                }),
                SeekOrder::Approach { to: (tq, tr), .. } => {
                    // The enemy hex is taken: try it, then its neighbours, nearest to the unit first.
                    let unit = &self.units[i];
                    let mut neighbours: Vec<(i32, i32)> = (-1..=1)
                        .flat_map(|dq| (-1..=1).map(move |dr| (tq + dq, tr + dr)))
                        .filter(|&(q, r)| dist(*tq, *tr, q, r) == 1)
                        .collect();
                    neighbours.sort_by_key(|&(q, r)| (dist(unit.q, unit.r, q, r), q, r));
                    let step = std::iter::once((*tq, *tr))
                        .chain(neighbours)
                        .find_map(|cand| {
                            let at = (sim[i].q, sim[i].r);
                            self.first_step_among(&sim, &sim[i], cand, false)
                                .filter(|&step| {
                                    step != at
                                        && !sim
                                            .iter()
                                            .enumerate()
                                            .any(|(j, x)| j != i && (x.q, x.r) == step)
                                })
                        });
                    step.map(|(q, r)| {
                        sim[i].q = q;
                        sim[i].r = r;
                        move_command(id, (q, r))
                    })
                }
            };
            if replacement.is_none() {
                apply_core_dest(&mut sim, id);
                continue;
            }
            replace_moves(commands, id, replacement);
            changed = true;
        }
        if changed {
            order_moves_to_unblock(commands, &self.units);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::human_contact_allows;
    use crate::domain::playable::{PlayableGame, StartGameParams};
    use crate::domain::player_war_session::merge_established;
    use std::collections::BTreeSet;

    /// R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (r2, A4/A1, konsument): handel AI z czlowiekiem wymaga
    /// formalnego kontaktu (web `tradeContactBetween`, `main.ts:10049`). Brak wpisu = brak kontaktu; cel AI zawsze
    /// znany. Producent zapisu (`merge_established`) wpisuje kontakt w numeracji webowej; zapis drugiego zbioru po
    /// odkryciu pokrywa test `formalny_kontakt_powstaje_przy_odkryciu_w_turze` (p6_wojna_gracza.rs). Mutacji
    /// producenta nie uruchomiono (brak dowodu czerwieni przez mutacje, zob. raport).
    #[test]
    fn handel_z_czlowiekiem_wymaga_formalnego_kontaktu() {
        let game = PlayableGame::new_with_founded_start_city(StartGameParams {
            seed: 11,
            ..StartGameParams::default()
        })
        .expect("scenariusz startowy");
        let mut state = game.state().clone();
        let human = state.players.iter().find(|p| p.is_human).expect("gracz").id;
        let ai = state.players.iter().find(|p| !p.is_human).expect("AI").id;
        let ai_id = ai.get() as i64;
        assert!(
            !human_contact_allows(&state, ai_id, human),
            "bez formalnego kontaktu handel z czlowiekiem niedostepny (brak wpisu = brak kontaktu)"
        );
        assert!(
            human_contact_allows(&state, ai_id, ai),
            "cel AI jest zawsze znany (web tradeContactBetween)"
        );
        let owners: BTreeSet<i64> = [ai_id].into_iter().collect();
        merge_established(&mut state.war.opaque, human.get() as i64, &owners).expect("kontakt");
        assert!(
            human_contact_allows(&state, ai_id, human),
            "po formalnym kontakcie handel z czlowiekiem dostepny"
        );
        assert!(
            !human_contact_allows(&state, ai_id + 100, human),
            "kontakt dotyczy tylko wlasciciela z wpisu"
        );
    }
}
