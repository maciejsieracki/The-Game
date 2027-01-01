//! R-CLAUDE-SESJA-AI-B-20261220: komenda "zaloz pierwsze miasto" (web `tryFoundPlayerCityAt`, pin `07d2fbd72`,
//! `main.ts:16445-16530`) razem ze spawnem startowym, ktory web odpala w tym samym kroku:
//! `grantPlayerStartUnits` (`main.ts:11227-11233`), `spawnPendingSameTypeRivals` (`:11057-11193`),
//! `spawnPendingForeignClusters` (`:11304-11400`) i bonusy trudnosci stolic major AI
//! (`grantDifficultyStartBonusesForMajorCapital`, `:11246-11300`).
//!
//! Plan klastra (heks gracza, rejestr AI, kolejki miast do spawnu) lezy w `state.start_plan` od
//! SESJA-AI-A; ta komenda go zuzywa (kolejki do zera), wiec druga komenda jest odrzucona.
//!
//! Swiadome ograniczenia (zob. raport): AI nie wchodzi do `state.players` (decyzja SESJA-AI-A: tura AI nie jest
//! wpieta), jednostki AI/PM to `PlayableUnitKind::Warrior` z typem w `economy.units` (jak po zamianie),
//! the founding check reads its terrain from the `GeneratedMap` rebuilt from the session parameters.

use std::collections::{BTreeMap, HashSet};
use std::sync::OnceLock;

use super::{
    capital_name, MovementPoints, PlayableAiOwner, PlayableCity, PlayableError, PlayableGame,
    PlayableReplaceUnit, PlayableStartPlan, PlayableUnit, PlayableUnitKind,
    FOUNDING_CITY_POPULATION, HUMAN_PLAYER_ID,
};
use crate::data::units_combat::parse_units;
use crate::domain::city_names::pick_next_city_name;
use crate::domain::civ_matrix::ai_data::{embedded_sources, is_kopia_typu_obronna, CivGameData};
use crate::domain::diplomacy::{CivilizationPair, Relation};
use crate::domain::hex::HexCoord;
use crate::domain::map_generator::{GeneratedMap, Terrain};
use crate::domain::mapgen::cluster_rivals::build_same_type_rival_candidate_hexes;
use crate::domain::playable_map_gen::{
    session_city_name_pools, session_foreign_civ_count, session_generated_map,
};
use crate::domain::save_migrations::ARMY_STACK_LIMIT;
use crate::domain::start_diplomacy::{
    apply_credibility_d4_to_relation, start_relation_for_ai_major_same_civ_city_state,
    start_relation_for_player_same_civ_city_state, starting_credibility,
};
use crate::domain::start_found::{
    apply_city_state_difficulty_trust, apply_ruch_swiata_pace, city_state_difficulty,
    city_state_difficulty_vs_player, city_state_start_unit_count, difficulty_of_label,
    difficulty_of_override, foreign_city_state_start_unit_count, hex_distance,
    player_start_unit_count, AI_DIFFICULTY_BONUS_UNIT_TYPE, STARTING_SCOUT_UNIT_TYPE,
};
use crate::domain::start_position::{min_city_distance, min_city_distance_start_city_state};
use crate::domain::types::Difficulty;
use crate::domain::{CityId, PlayerId, PositionDto, UnitId};

/// Powody odmowy (web `canFoundCity`, `miasto-params.json` `zakladanie.powody`).
const REASON_OUT_OF_MAP: &str = "Poza mapą";
const REASON_SEA: &str = "Nie można założyć miasta na morzu";
const REASON_MOUNTAINS: &str = "Nie można założyć miasta w górach";
const REASON_TOO_CLOSE: &str = "Zbyt blisko innego miasta";

/// Kontekst jednego wywolania komendy (mapa z generatora i poziomy trudnosci).
pub(super) struct FoundContext {
    pub(super) generated: GeneratedMap,
    pub(super) difficulty: Difficulty,
    pub(super) city_state_difficulty: Difficulty,
    pub(super) city_state_vs_player: Difficulty,
    pub(super) pace: String,
    /// Wlasciciele, ktorych miasta sa "startowymi miastami-panstwami" (web `City.startCityState`).
    pub(super) start_city_state_owners: HashSet<PlayerId>,
}

fn base_ruch(type_id: &str) -> f64 {
    static BY_NAME: OnceLock<BTreeMap<String, f64>> = OnceLock::new();
    let table = BY_NAME.get_or_init(|| {
        parse_units()
            .expect("embedded units.json must parse")
            .into_iter()
            .map(|record| (record.jednostka, record.ruch as f64))
            .collect()
    });
    // Web `normFieldVal(def['Ruch'], 2)`: brak definicji = 2.
    table.get(type_id).copied().unwrap_or(2.0)
}

pub(super) fn used_city_names(cities: &[PlayableCity]) -> HashSet<String> {
    cities.iter().map(|city| city.name.clone()).collect()
}

fn position_of(hex: HexCoord) -> PositionDto {
    PositionDto::new(
        u16::try_from(hex.q).unwrap_or_default(),
        u16::try_from(hex.r).unwrap_or_default(),
    )
}

impl PlayableGame {
    /// Web `tryFoundPlayerCityAt(q, r)` dla pierwszego miasta gracza: zaklada stolice na `position`
    /// (domyslnie `start_plan.player_start_hex`), daje jednostki startowe wg trudnosci i spawnuje miasta
    /// miast-panstw oraz AI z planu klastra. Odrzuca: sesje bez planu startu, ponowne zalozenie pierwszego
    /// miasta oraz heks, na ktorym `canFoundCity` mowi nie.
    pub fn found_first_city(&mut self, position: Option<PositionDto>) -> Result<(), PlayableError> {
        // The pre-battle window is modal (K5, defense round 1): founding a city waits until it closes.
        self.ensure_no_field_battle()?;
        if let Some(result) = self.state.koniec_gry {
            return Err(PlayableError::GameAlreadyOver(result));
        }
        let Some(plan) = self.state.start_plan.clone() else {
            return Err(PlayableError::FirstCityRejected(
                "sesja bez planu startu nie ma pierwszego miasta do zalozenia".to_owned(),
            ));
        };
        if !self.state.is_awaiting_first_city(HUMAN_PLAYER_ID) {
            return Err(PlayableError::FirstCityRejected(
                "pierwsze miasto gracza zostalo juz zalozone".to_owned(),
            ));
        }
        let params = self.state.params.clone();
        let mut ctx = self.found_context(&plan)?;
        let start = position.unwrap_or(plan.player_start_hex);
        self.check_can_found(&ctx, start, false, false)
            .map_err(|reason| PlayableError::FirstCityRejected(reason.to_owned()))?;

        // Stolica gracza + jednostki startowe (web `:16479-16499`).
        let name = if plan.player_start_city_name.trim().is_empty() {
            capital_name(&params)
        } else {
            plan.player_start_city_name.clone()
        };
        let city_name = name.clone();
        self.push_city(HUMAN_PLAYER_ID, start, name, true);
        self.state.record_ever_owned_city(HUMAN_PLAYER_ID);
        // Web `finalizeCityFounding` (`main.ts:16172`): miasto na heksie wycinki konczy wycinke.
        self.end_clearings_under_cities();
        self.grant_player_start_units(&ctx, start);

        let mut plan = plan;
        self.spawn_pending_same_type_rivals(&mut ctx, &mut plan, start);
        self.spawn_pending_foreign_clusters(&ctx, &mut plan);
        plan.unplaced_civilizations = self.count_unplaced_civilizations(&plan);
        // D4-43 (web `setupAiOwnerEpoch`, main.ts:11132 in `spawnPendingSameTypeRivals`): rivals registered by
        // the founding get the early-epoch techs of the start epoch. Owners of the start plan (main.ts:10938 in
        // `applyClusterStartPlan`, run at new game main.ts:45176) are already granted at session start in
        // `playable.rs`. Union over the whole registry, so those start grants are not changed.
        let registered_ai_owner_ids: Vec<PlayerId> =
            plan.ai_owners.iter().map(|entry| entry.owner_id).collect();
        crate::domain::player_research::grant_ai_owner_start_techs(
            &mut self.state.stores,
            &registered_ai_owner_ids,
            &self.state.params.epoch_id,
        )?;
        self.state.start_plan = Some(plan);
        // R-CLAUDE-SESJA-AI-C-A-20261221 (D1): nowi wlasciciele (PM/kopie, obce klastry) -> `players`.
        self.state.sync_ai_players_from_plan();
        self.state.selected_unit_id = None;
        self.state.status = format!("Miasto {city_name} założone!");
        // Fog start anchor = the capital (same value as `for_new_game`); exploration and switches stay
        // (R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231: rebuilding the session erased exploration).
        self.fog.refresh_start_anchor(&self.state);
        // D6-52 (r2, K4): web `tryFoundPlayerCityAt` (`main.ts:16504-16508`)
        // calls `refreshFog()` after founding a city; a new city changes the vision, so contacts follow from the vision.
        self.refresh_diplomatic_discovery()?;
        Ok(())
    }

    /// City-founding context (generator map, difficulties, world pace, city-state owners) from the start plan.
    /// Shared by `found_first_city` and `found_city` (D6-115).
    pub(super) fn found_context(
        &self,
        plan: &PlayableStartPlan,
    ) -> Result<FoundContext, PlayableError> {
        let params = &self.state.params;
        let difficulty = difficulty_of_label(&params.difficulty);
        let override_level =
            difficulty_of_override(params.advanced.city_state_difficulty_override.as_deref());
        let generated = session_generated_map(params, plan.map_generator)?;
        Ok(FoundContext {
            generated,
            difficulty,
            city_state_difficulty: city_state_difficulty(difficulty, override_level),
            city_state_vs_player: city_state_difficulty_vs_player(difficulty, override_level),
            pace: params.advanced.world_movement_pace.clone(),
            start_city_state_owners: plan
                .simplified_diplomacy_owners
                .iter()
                .chain(plan.typ_city_copy_owners.iter())
                .copied()
                .collect(),
        })
    }

    /// Civilisations the session asked for (the player excluded) that have no capital on the map: the
    /// plan found no place for them or the founding rules refused their capital.
    fn count_unplaced_civilizations(&self, plan: &PlayableStartPlan) -> u32 {
        let params = &self.state.params;
        let requested = session_foreign_civ_count(&params.epoch_id, params.civ_types_count);
        let placed = plan
            .cluster_capital_owner_ids
            .iter()
            .filter(|owner| self.state.cities.iter().any(|c| c.owner_id == **owner))
            .count();
        u32::try_from(requested.saturating_sub(placed)).unwrap_or(u32::MAX)
    }

    fn next_city_id(&self) -> CityId {
        CityId::new(
            self.state
                .cities
                .iter()
                .map(|city| city.id.get())
                .max()
                .unwrap_or(0)
                + 1,
        )
    }

    fn next_unit_id(&self) -> UnitId {
        UnitId::new(
            self.state
                .units
                .iter()
                .map(|unit| unit.id.get())
                .max()
                .unwrap_or(0)
                + 1,
        )
    }

    /// Web `canFoundCity` (`cities.ts:1262-1313`) without the city cap and territory checks: off map, sea,
    /// mountains, minimum distance (a city-state has its own, smaller threshold; `cluster_start_slot` skips it).
    /// The city-state threshold is `MIN_CITY_DISTANCE_START_CITY_STATE` = 3 (`cities.ts:1119`, `:1303-1305`),
    /// not the cluster spacing `min_dist_start_city_state` = 5 (`clusters.ts:43`).
    pub(super) fn check_can_found(
        &self,
        ctx: &FoundContext,
        position: PositionDto,
        founding_city_state: bool,
        cluster_start_slot: bool,
    ) -> Result<(), &'static str> {
        let (q, r) = (u32::from(position.x()), u32::from(position.y()));
        let Some(tile) = ctx.generated.tile(q, r) else {
            return Err(REASON_OUT_OF_MAP);
        };
        if tile.terrain.is_water() {
            return Err(REASON_SEA);
        }
        if tile.terrain == Terrain::Mountains {
            return Err(REASON_MOUNTAINS);
        }
        if !cluster_start_slot {
            let normal = i32::try_from(min_city_distance()).unwrap_or(i32::MAX);
            let city_state =
                i32::try_from(min_city_distance_start_city_state()).unwrap_or(i32::MAX);
            for city in &self.state.cities {
                let min_dist = if founding_city_state
                    || ctx.start_city_state_owners.contains(&city.owner_id)
                {
                    city_state
                } else {
                    normal
                };
                let distance = hex_distance(
                    i32::from(position.x()),
                    i32::from(position.y()),
                    i32::from(city.position.x()),
                    i32::from(city.position.y()),
                );
                if distance < min_dist {
                    return Err(REASON_TOO_CLOSE);
                }
            }
        }
        Ok(())
    }

    pub(super) fn push_city(
        &mut self,
        owner: PlayerId,
        position: PositionDto,
        name: String,
        is_capital: bool,
    ) -> CityId {
        let id = self.next_city_id();
        self.state.record_city_founder(id, owner);
        self.state.cities.push(PlayableCity {
            id,
            owner_id: owner,
            name,
            position,
            is_capital,
            population: FOUNDING_CITY_POPULATION,
            culture: 0,
        });
        self.state.map.clear_forest_under_city(position);
        id
    }

    /// Web `spawnDifficultyBonusUnit` (`main.ts:11195-11225`): jednostka na heksie z ruchem po tempie swiata;
    /// pelny stos (limit bitwy) pomija jednostke.
    fn spawn_unit(&mut self, ctx: &FoundContext, owner: PlayerId, type_id: &str, at: PositionDto) {
        let stacked = self
            .state
            .units
            .iter()
            .filter(|unit| unit.owner_id == owner && unit.position == at)
            .count();
        if i64::try_from(stacked).unwrap_or(i64::MAX) >= ARMY_STACK_LIMIT {
            return;
        }
        let ruch = MovementPoints::new(apply_ruch_swiata_pace(base_ruch(type_id), &ctx.pace));
        let id = self.next_unit_id();
        self.state.units.push(PlayableUnit {
            id,
            owner_id: owner,
            kind: PlayableUnitKind::Warrior,
            position: at,
            movement: ruch,
            movement_max: ruch,
            selected: false,
        });
        if type_id != "Wojownik" {
            self.state.economy.units.insert(
                id.get(),
                PlayableReplaceUnit {
                    type_id: Some(type_id.to_owned()),
                    ..PlayableReplaceUnit::default()
                },
            );
        }
    }

    /// Web `grantStartingScout` (`main.ts:11241-11251`): idempotentny zwiadowca fotela / stolicy major AI.
    fn grant_starting_scout(&mut self, ctx: &FoundContext, owner: PlayerId, at: PositionDto) {
        let has_scout = self.state.units.iter().any(|unit| {
            unit.owner_id == owner
                && self
                    .state
                    .economy
                    .units
                    .get(&unit.id.get())
                    .and_then(|entry| entry.type_id.as_deref())
                    == Some(STARTING_SCOUT_UNIT_TYPE)
        });
        if !has_scout {
            self.spawn_unit(ctx, owner, STARTING_SCOUT_UNIT_TYPE, at);
        }
    }

    /// Web `grantPlayerStartUnits` (`main.ts:11227-11233`): zwiadowca + `playerStartUnitCount(trudnosc)` wojownikow.
    fn grant_player_start_units(&mut self, ctx: &FoundContext, at: PositionDto) {
        self.grant_starting_scout(ctx, HUMAN_PLAYER_ID, at);
        for _ in 0..player_start_unit_count(ctx.difficulty) {
            self.spawn_unit(ctx, HUMAN_PLAYER_ID, AI_DIFFICULTY_BONUS_UNIT_TYPE, at);
        }
    }

    fn set_relation(&mut self, a: PlayerId, b: PlayerId, relation: Relation) {
        self.state
            .war
            .diplomacy
            .relations
            .insert(CivilizationPair::new(a, b), relation);
    }

    /// Rejestr AI: wpis dla `owner` (web `aiOwnerCivMap` + `ownerDisplayName`).
    fn register_ai_owner(plan: &mut PlayableStartPlan, owner: PlayerId, civ_id: &str, label: &str) {
        match plan
            .ai_owners
            .iter_mut()
            .find(|entry| entry.owner_id == owner)
        {
            Some(entry) => {
                entry.civ_id = civ_id.to_owned();
                entry.display_name = label.to_owned();
            }
            None => plan.ai_owners.push(PlayableAiOwner {
                owner_id: owner,
                civ_id: civ_id.to_owned(),
                display_name: label.to_owned(),
            }),
        }
    }

    /// Web `spawnPendingSameTypeRivals` (`main.ts:11057-11193`): miasta-panstwa typu gracza wokol stolicy.
    fn spawn_pending_same_type_rivals(
        &mut self,
        ctx: &mut FoundContext,
        plan: &mut PlayableStartPlan,
        core: PositionDto,
    ) {
        let target = plan.pending_same_type_rivals as usize;
        if target == 0 {
            return;
        }
        let owner_ids = std::mem::take(&mut plan.pending_same_type_rival_owner_ids);
        plan.pending_same_type_rivals = 0;
        plan.pending_same_type_rival_hexes.clear();
        let rival_civ = self.state.params.civ_id.clone();
        let candidates = build_same_type_rival_candidate_hexes(
            &ctx.generated,
            HexCoord::new(i32::from(core.x()), i32::from(core.y())),
            i64::try_from(target).unwrap_or(i64::MAX),
            self.state.params.seed,
        );
        let reserved: HashSet<PlayerId> = plan.spawn_cities.iter().map(|sc| sc.owner_id).collect();
        let credibility = starting_credibility(ctx.difficulty);
        let pools = session_city_name_pools();
        // Web `civAiProfilMapy` (`main.ts:11135`): only a civilisation with the defensive profile of the
        // civ matrix (`ai_profil_obronna`) makes its own city states defensive type copies.
        let rival_is_type_copy =
            is_kopia_typu_obronna(&embedded_sources(), &CivGameData::default(), &rival_civ);
        let mut founded = 0_usize;
        for hex in candidates {
            if founded >= target {
                break;
            }
            let at = position_of(hex);
            let mut owner = owner_ids
                .get(founded)
                .copied()
                .unwrap_or_else(|| self.alloc_free_owner(plan, &reserved));
            // BUG-MP-NAZWA-CIV-MISMATCH: nie nadpisuj obcego typu na wspolnym ownerId.
            let clash = plan
                .ai_owners
                .iter()
                .any(|entry| entry.owner_id == owner && entry.civ_id != rival_civ)
                || reserved.contains(&owner);
            if clash {
                owner = self.alloc_free_owner(plan, &reserved);
            }
            let name = pick_next_city_name(
                pools,
                &rival_civ,
                &used_city_names(&self.state.cities),
                Some(&format!("Rywal {}", founded + 1)),
            );
            Self::register_ai_owner(plan, owner, &rival_civ, &name);
            if !plan.simplified_diplomacy_owners.contains(&owner) {
                plan.simplified_diplomacy_owners.push(owner);
            }
            if rival_is_type_copy && !plan.typ_city_copy_owners.contains(&owner) {
                plan.typ_city_copy_owners.push(owner);
            }
            let base = start_relation_for_player_same_civ_city_state();
            let relation = apply_credibility_d4_to_relation(
                &Relation {
                    trust: apply_city_state_difficulty_trust(base.trust, ctx.city_state_vs_player),
                    ..base
                },
                credibility,
                credibility,
            );
            self.set_relation(HUMAN_PLAYER_ID, owner, relation);
            if self.check_can_found(ctx, at, true, false).is_ok() {
                self.push_city(owner, at, name, false);
                // Web `c.startCityState = true` right after `foundCityAt` (`main.ts:11162-11164`): every later
                // distance check, also of the foreign clusters, treats this city as a city-state.
                ctx.start_city_state_owners.insert(owner);
                for _ in 0..city_state_start_unit_count(ctx.city_state_difficulty) {
                    self.spawn_unit(ctx, owner, AI_DIFFICULTY_BONUS_UNIT_TYPE, at);
                }
                founded += 1;
            }
        }
    }

    fn alloc_free_owner(&self, plan: &PlayableStartPlan, reserved: &HashSet<PlayerId>) -> PlayerId {
        let mut next = self
            .state
            .cities
            .iter()
            .map(|city| city.owner_id.get())
            .chain(self.state.units.iter().map(|unit| unit.owner_id.get()))
            .chain(plan.ai_owners.iter().map(|entry| entry.owner_id.get()))
            .chain(reserved.iter().map(|id| id.get()))
            .max()
            .unwrap_or(HUMAN_PLAYER_ID.get())
            + 1;
        while plan
            .ai_owners
            .iter()
            .any(|entry| entry.owner_id.get() == next)
            || reserved.iter().any(|id| id.get() == next)
        {
            next += 1;
        }
        PlayerId::new(next)
    }

    /// Web `spawnPendingForeignClusters` (`main.ts:11304-11400`): miasta obcych cywilizacji z planu klastra,
    /// jednostki miast-panstw i bonusy trudnosci stolic major AI.
    fn spawn_pending_foreign_clusters(&mut self, ctx: &FoundContext, plan: &mut PlayableStartPlan) {
        let to_spawn = std::mem::take(&mut plan.spawn_cities);
        let pools = session_city_name_pools();
        let credibility = starting_credibility(ctx.difficulty);
        let mut bonus_granted: HashSet<PlayerId> = HashSet::new();
        // R-CLAUDE-D4-STOLICA-PIERWSZA-20261231: civilisation types whose capital stands on the map. The spawn
        // list puts the capital of a type before its city states (`cluster_compute.rs` `cities_with_state`, and
        // the substitute capital of the promotion in `start_position.rs`), so a city state of a type without a
        // standing capital is skipped (web `cluster-spawn.ts:335-402` removes the whole type). Asserted by the
        // spawn-order test in `tests/p6_d4_capital_first.rs`.
        let mut standing_capital_types: HashSet<String> = HashSet::new();
        for spawn in to_spawn {
            let is_city_state = plan.simplified_diplomacy_owners.contains(&spawn.owner_id)
                || plan.typ_city_copy_owners.contains(&spawn.owner_id);
            let civ_id = plan
                .ai_owners
                .iter()
                .find(|entry| entry.owner_id == spawn.owner_id)
                .map(|entry| entry.civ_id.clone())
                .unwrap_or_default();
            if is_city_state && !standing_capital_types.contains(&civ_id) {
                continue;
            }
            let name = if civ_id.is_empty() {
                spawn.name.clone()
            } else {
                let fallback = if spawn.name.is_empty() {
                    "Miasto"
                } else {
                    spawn.name.as_str()
                };
                pick_next_city_name(
                    pools,
                    &civ_id,
                    &used_city_names(&self.state.cities),
                    Some(fallback),
                )
            };
            if self
                .check_can_found(ctx, spawn.position, is_city_state, false)
                .is_err()
            {
                continue;
            }
            let is_capital = plan.cluster_capital_owner_ids.contains(&spawn.owner_id)
                && !self
                    .state
                    .cities
                    .iter()
                    .any(|city| city.owner_id == spawn.owner_id);
            if let Some(entry) = plan
                .ai_owners
                .iter_mut()
                .find(|entry| entry.owner_id == spawn.owner_id)
            {
                entry.display_name = name.clone();
            }
            if is_city_state {
                for _ in 0..foreign_city_state_start_unit_count(ctx.difficulty) {
                    self.spawn_unit(
                        ctx,
                        spawn.owner_id,
                        AI_DIFFICULTY_BONUS_UNIT_TYPE,
                        spawn.position,
                    );
                }
            }
            self.push_city(spawn.owner_id, spawn.position, name, is_capital);
            if is_capital {
                standing_capital_types.insert(civ_id.clone());
            }
            if plan.cluster_capital_owner_ids.contains(&spawn.owner_id)
                && bonus_granted.insert(spawn.owner_id)
            {
                self.grant_major_capital_bonuses(ctx, plan, spawn.owner_id, spawn.position);
            }
        }
        // `initAllAiMajorSameCivRelations` (web `main.ts:10435-10439`): major AI <-> miasto-kopia tego samego typu.
        let majors: Vec<(PlayerId, String)> = plan
            .cluster_capital_owner_ids
            .iter()
            .filter_map(|owner| {
                plan.ai_owners
                    .iter()
                    .find(|entry| entry.owner_id == *owner)
                    .map(|entry| (*owner, entry.civ_id.clone()))
            })
            .collect();
        for (major, civ) in majors {
            for copy in plan.typ_city_copy_owners.clone() {
                if copy == major {
                    continue;
                }
                let same_civ = plan
                    .ai_owners
                    .iter()
                    .any(|entry| entry.owner_id == copy && entry.civ_id == civ);
                if same_civ {
                    let relation = apply_credibility_d4_to_relation(
                        &start_relation_for_ai_major_same_civ_city_state(),
                        credibility,
                        credibility,
                    );
                    self.set_relation(major, copy, relation);
                }
            }
        }
    }

    /// Web `grantDifficultyStartBonusesForMajorCapital` (`main.ts:11253-11300`): zwiadowca, `startoweJednostki`
    /// wojownikow i `startoweMiasta` dodatkowych miast (albo wojownicy, gdy brak legalnego heksu).
    fn grant_major_capital_bonuses(
        &mut self,
        ctx: &FoundContext,
        plan: &PlayableStartPlan,
        owner: PlayerId,
        capital: PositionDto,
    ) {
        self.grant_starting_scout(ctx, owner, capital);
        // `aiDiffLevelForOwner` (`main.ts:9517-9520`): kopia typu = trudnosc PM, inaczej trudnosc gry.
        let level = if plan.typ_city_copy_owners.contains(&owner) {
            ctx.city_state_difficulty
        } else {
            ctx.difficulty
        };
        let (units, cities) = crate::domain::start_found::ai_difficulty_start_bonuses(level);
        for _ in 0..units {
            self.spawn_unit(ctx, owner, AI_DIFFICULTY_BONUS_UNIT_TYPE, capital);
        }
        if cities == 0 {
            return;
        }
        match self.pick_bonus_city_hex(ctx, capital) {
            Some(hex) => {
                let civ_id = plan
                    .ai_owners
                    .iter()
                    .find(|entry| entry.owner_id == owner)
                    .map(|entry| entry.civ_id.clone())
                    .unwrap_or_default();
                for index in 0..cities {
                    let name = pick_next_city_name(
                        session_city_name_pools(),
                        &civ_id,
                        &used_city_names(&self.state.cities),
                        None,
                    );
                    // `foundCityAt(..., clusterStartSlot = true)`: bez kontroli dystansu (sprawdzil go wybor heksu).
                    if self.check_can_found(ctx, hex, false, true).is_ok() {
                        self.push_city(owner, hex, name, false);
                    }
                    let _ = index;
                }
            }
            None => {
                // BLOK: brak legalnego heksu - rownowaznik jednostkami (1 miasto = 1 wojownik).
                for _ in 0..cities {
                    self.spawn_unit(ctx, owner, AI_DIFFICULTY_BONUS_UNIT_TYPE, capital);
                }
            }
        }
    }

    /// Web `pickBonusCityHex` (`ai-difficulty-bonus.ts:182-222`): najblizszy legalny heks w promieniu
    /// `min(MIN_CITY_DISTANCE * 3, cityTerritoryRadius(pop 1, poziom 1))`, polarny tylko jako ostatni fallback.
    fn pick_bonus_city_hex(&self, ctx: &FoundContext, capital: PositionDto) -> Option<PositionDto> {
        let min_distance = i32::try_from(min_city_distance()).unwrap_or(i32::MAX);
        let node = crate::domain::terrain::CityNode {
            q: i32::from(capital.x()),
            r: i32::from(capital.y()),
            is_outpost: None,
            is_fort: None,
            pop: 1.0,
            level: 1.0,
            civ: None,
        };
        let territory = crate::domain::terrain::city_territory_radius(&node);
        #[allow(clippy::cast_possible_truncation)]
        let max_radius = (f64::from(min_distance) * 3.0).min(territory) as i32;
        let mut candidates: Vec<(i32, i32, i32)> = Vec::new();
        for dq in -max_radius..=max_radius {
            for dr in -max_radius..=max_radius {
                if dq == 0 && dr == 0 {
                    continue;
                }
                let (q, r) = (i32::from(capital.x()) + dq, i32::from(capital.y()) + dr);
                let d = hex_distance(i32::from(capital.x()), i32::from(capital.y()), q, r);
                if d > max_radius {
                    continue;
                }
                candidates.push((d, q, r));
            }
        }
        candidates.sort_by_key(|(d, _, _)| *d);
        let mut polar_fallback = None;
        for (_, q, r) in candidates {
            let (Ok(uq), Ok(ur)) = (u16::try_from(q), u16::try_from(r)) else {
                continue;
            };
            let at = PositionDto::new(uq, ur);
            if self.check_can_found(ctx, at, false, false).is_err() {
                continue;
            }
            let polar = ctx
                .generated
                .tile(u32::from(uq), u32::from(ur))
                .is_some_and(|tile| tile.terrain == Terrain::Polar);
            if polar {
                polar_fallback.get_or_insert(at);
                continue;
            }
            return Some(at);
        }
        polar_fallback
    }
}
