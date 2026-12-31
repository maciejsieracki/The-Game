//! `session_move` (R-CLAUDE-R3D-D1-SCENY-MGLA-RUCH-20261225): a march order of
//! a whole stack with cities, embarking and the fog of war, and the two frames
//! the game draws around it (`syncUnitsRender` / `refreshFog` before the order
//! and after the glide).
//!
//! `{map, me, fog, seafaring, units, cities, owners, unitId, dest}` → `before`
//! and `after`: `units` (`unitsVisibleOnMap`, `UnitViewDto` shape), `stacks`
//! (`computeStackDisplay` with vitals, `StackViewDto` shape), `visible` /
//! `explored`; `movePath`, `stackIds`, `reachable`, `colors`. Web
//! `main.ts:13475-13513`, `:14441-14553`, `:31373-31544`, `:44084-44194` at
//! pin `07d2fbd72`.

use std::collections::{BTreeSet, HashMap};

use civ_engine::data::civilizations::parse_civs;
use civ_engine::data::units_combat::{parse_units, UnitRecord};
use civ_engine::domain::brake_power_army::{army_field_power, ArmyUnitDef};
use civ_engine::domain::city_view::civ_color_for_owner;
use civ_engine::domain::order_effects_culture::{city_border_radius, FALLBACK_CULTURE_PARAMS};
use civ_engine::domain::pathfinding::ruch_jednostek::{
    apply_embark_state_after_move, build_move_occupancy, compute_reachable_occ,
    execute_march_step_occ, move_cost_fn_for, MoveOccupancy, PlannedMarchDest, RuchJednostka,
    RuchMapa,
};
use civ_engine::domain::pathfinding::{can_unit_occupy_city_hex, CityHexRef};
use civ_engine::domain::recruitment::army_merge::{
    active_unit_stack, compute_stack_display, deduct_stack_ruch_left, planning_stack_ruch_left,
    RosterEntry, StackVitalsDeps, StosJednostka,
};
use civ_engine::domain::terrain::visibility::{
    add_explored, compute_player_visibility, compute_visible_along_path, units_visible_on_map,
    ComputePlayerVisibilityOptions, PlayerVisibilityCity,
};
use civ_engine::domain::unit_power::UnitPowerCoeffs;
use serde_json::{json, Value};

use super::{int, move_map, num};

type Key = (i32, i32);

/// `BATTLE_EXCLUDED_TYPES` (`auto-battle-power.ts:37`).
const NOT_IN_FIELD_BATTLE: [&str; 2] = ["Zwiadowca", "Osadnik"];

struct Rules {
    defs: HashMap<String, UnitRecord>,
    coeffs: UnitPowerCoeffs,
}

impl Rules {
    fn def(&self, type_id: &str) -> &UnitRecord {
        let def = self.defs.get(type_id);
        def.unwrap_or_else(|| panic!("unit type {type_id}"))
    }

    /// `effectiveMaxHp(unitHealth(def), 0, 0)`: no upgrades, no wins.
    #[allow(clippy::cast_precision_loss)]
    fn max_hp(&self, u: &StosJednostka) -> f64 {
        self.def(&u.type_id).health as f64
    }

    #[allow(clippy::cast_precision_loss)]
    fn sight(&self, u: &RuchJednostka) -> f64 {
        self.def(u.type_id.as_deref().expect("typeId")).widok_pola as f64
    }

    /// `sumRosterFieldM` (`auto-battle-power.ts:50-59`) of the plain definitions.
    fn field_m(&self, roster: &[RosterEntry<ArmyUnitDef>]) -> f64 {
        let sum: f64 = roster
            .iter()
            .filter(|e| !NOT_IN_FIELD_BATTLE.contains(&e.type_id.as_str()))
            .map(|e| army_field_power(&e.def, &self.coeffs))
            .sum();
        (sum * 10.0).round() / 10.0
    }

    /// `StackDisplayInfo` of `units`, as `StackViewDto` JSON.
    #[allow(clippy::cast_precision_loss)]
    fn stacks(&self, units: &[StosJednostka]) -> Value {
        let attack = |u: &StosJednostka| self.def(&u.type_id).melee_attack as f64;
        let deps = StackVitalsDeps {
            max_hp_of: &|u| self.max_hp(u),
            def_of: &|u: &StosJednostka| ArmyUnitDef::from_unit_record(self.def(&u.type_id)),
            sum_roster_field_m: &|r| self.field_m(r),
            armor_badge_level: &|_| 0,
            soft_badge_level: &|_| 0,
            veteran_level: &|_| 1,
            veteran_star_count: &|_| 0,
        };
        let d = compute_stack_display(units, &attack, Some(&deps));
        let vitals: Vec<Value> = d
            .vitals_by_rep_id
            .expect("vitals")
            .iter()
            .map(|(id, v)| {
                json!([number(id), {
                    "ruchLeft": v.ruch_left, "ruchMax": v.ruch_max, "hp": v.hp, "hpMax": v.hp_max,
                    "fieldPowerM": v.field_power_m, "count": v.count,
                    "armorBadgeLevel": v.armor_badge_level, "softBadgeLevel": v.soft_badge_level,
                    "veteranLevel": v.veteran_level, "veteranStars": v.veteran_stars,
                    "hasCommander": v.has_commander,
                }])
            })
            .collect();
        json!({
            "visibleIds": d.visible_ids.iter().map(|id| number(id)).collect::<Vec<_>>(),
            "badgeByRepId": d.badge_by_rep_id.iter()
                .map(|(id, n)| json!([number(id), n])).collect::<Vec<_>>(),
            "starvingRepIds": [], "goldDeficitRepIds": [],
            "vitalsByRepId": vitals,
        })
    }
}

fn number(id: &str) -> u64 {
    id.parse().expect("numeric unit id")
}

fn keys(set: &BTreeSet<Key>) -> Vec<String> {
    set.iter().map(|(q, r)| format!("{q},{r}")).collect()
}

/// The unit twice: as the movement rules and as the stack rules read it.
fn unit(v: &Value) -> (RuchJednostka, StosJednostka) {
    let text = |k: &str| v[k].as_str().unwrap_or_else(|| panic!("text {k}"));
    let owner = v["ownerId"].as_i64().expect("ownerId");
    let (q, r) = (int(v, "q"), int(v, "r"));
    let mut m = RuchJednostka::new(text("id"), owner, text("category"), q, r);
    m.type_id = Some(text("typeId").to_owned());
    m.ruch = num(v, "ruch");
    m.ruch_left = num(v, "ruchLeft");
    m.embarked = v["embarked"].as_bool();
    let mut s = StosJednostka::new(text("id"), owner, text("typeId"), q, r);
    s.category = text("category").to_owned();
    s.ruch = m.ruch;
    s.ruch_left = m.ruch_left;
    s.hp = v["hp"].as_f64();
    s.is_general = v["isGeneral"].as_bool();
    (m, s)
}

struct Game<'a> {
    rules: Rules,
    map: &'a RuchMapa,
    me: i64,
    fog: bool,
    cities: Vec<PlayerVisibilityCity>,
    ruch: Vec<RuchJednostka>,
    stos: Vec<StosJednostka>,
    explored: BTreeSet<Key>,
}

impl Game<'_> {
    /// `refreshFog` + `syncUnitsRender`: the frame of the current state.
    fn frame(&mut self) -> Value {
        let own: Vec<RuchJednostka> = self
            .ruch
            .iter()
            .filter(|u| u.owner_id == self.me)
            .cloned()
            .collect();
        let border = |k: f64| f64::from(city_border_radius(k, &FALLBACK_CULTURE_PARAMS));
        let visible = compute_player_visibility(
            &ComputePlayerVisibilityOptions {
                map: self.map,
                player_units: &own,
                player_cities: &self.cities,
                unit_sight: &|u| self.rules.sight(u),
                start_hex: None,
                start_reveal_radius: None,
            },
            &border,
        );
        add_explored(&mut self.explored, &visible);
        let shown: Vec<&RuchJednostka> = if self.fog {
            units_visible_on_map(&self.ruch, &visible, Some(self.me))
        } else {
            self.ruch.iter().collect()
        };
        let stos: Vec<StosJednostka> = shown
            .iter()
            .map(|u| {
                let s = self.stos.iter().find(|s| s.id == u.id);
                s.expect("the same units").clone()
            })
            .collect();
        let units: Vec<Value> = shown
            .iter()
            .zip(&stos)
            .map(|(u, s)| {
                let hp_max = self.rules.max_hp(s);
                json!({
                    "id": number(&u.id), "ownerId": u.owner_id, "typeId": s.type_id,
                    "category": u.category, "hex": { "q": u.q, "r": u.r },
                    "ruchMax": u.ruch, "ruchLeft": u.ruch_left,
                    "hp": s.hp.unwrap_or(hp_max), "hpMax": hp_max,
                    "embarked": u.embarked == Some(true), "inGarnizon": u.in_garnizon,
                    "isGeneral": s.is_general == Some(true), "veteranStars": 0,
                    "armorBadgeLevel": 0, "softBadgeLevel": 0, "dimmed": false,
                })
            })
            .collect();
        json!({
            "units": units,
            "stacks": self.rules.stacks(&stos),
            "visible": keys(&visible),
            "explored": keys(&self.explored),
        })
    }
}

/// `occupiedForMove` (`main.ts:14578-14585`).
fn occupancy(
    units: &[RuchJednostka],
    owner: i64,
    except: &[&str],
    cities: &[CityHexRef],
) -> MoveOccupancy {
    let mut occ = build_move_occupancy(units, owner, except);
    for c in cities.iter().filter(|c| c.owner_id != owner) {
        occ.blocked.insert((c.q, c.r));
        occ.pass_through.remove(&(c.q, c.r));
    }
    occ
}

pub fn session_move(req: &Value) -> Value {
    let map = move_map(&req["map"]);
    let me = req["me"].as_i64().expect("me");
    let list = |k: &str| req[k].as_array().unwrap_or_else(|| panic!("list {k}"));
    let (ruch, stos) = list("units").iter().map(unit).unzip();
    let cities: Vec<CityHexRef> = list("cities")
        .iter()
        .map(|c| CityHexRef {
            q: int(c, "q"),
            r: int(c, "r"),
            owner_id: c["ownerId"].as_i64().expect("ownerId"),
            ma_mur: None,
        })
        .collect();
    let own_cities = (list("cities").iter())
        .filter(|c| c["ownerId"] == me)
        .map(|c| PlayerVisibilityCity {
            q: int(c, "q"),
            r: int(c, "r"),
            population: num(c, "population"),
            kultura: None,
        })
        .collect();
    let units = parse_units().expect("units.json");
    let mut game = Game {
        rules: Rules {
            defs: units
                .into_iter()
                .map(|u| (u.jednostka.clone(), u))
                .collect(),
            coeffs: UnitPowerCoeffs::from_params(),
        },
        map: &map,
        me,
        fog: req["fog"].as_bool().expect("fog"),
        cities: own_cities,
        ruch,
        stos,
        explored: BTreeSet::new(),
    };
    let before = game.frame();

    // `executeMarchSegmentForUnit` (`main.ts:31477-31544`).
    let id = req["unitId"].as_str().expect("unitId");
    let i = (game.stos.iter())
        .position(|u| u.id == id)
        .expect("moving unit");
    let stack = active_unit_stack(&game.stos, &game.stos[i]);
    let stack_ids: Vec<String> = stack.iter().map(|u| u.id.clone()).collect();
    let pool = planning_stack_ruch_left(&stack);
    let except: Vec<&str> = stack_ids.iter().map(String::as_str).collect();
    let mut mover = game.ruch[i].clone();
    let owner = mover.owner_id;
    mover.ruch_left = pool;
    let seafaring = list("seafaring").iter().any(|o| *o == owner);
    let cost = move_cost_fn_for(&mover, seafaring, &[]);
    let occ = occupancy(&game.ruch, owner, &except, &cities);
    let step = execute_march_step_occ(
        &mover,
        &PlannedMarchDest {
            dest_q: num(&req["dest"], "q"),
            dest_r: num(&req["dest"], "r"),
            attack_unit_id: None,
            general_target_id: None,
        },
        &map,
        &occ,
        None,
        pool,
        &|q, r| can_unit_occupy_city_hex(owner, q, r, &cities),
        mover.ruch.max(1.0),
        None,
        cost.as_deref(),
    );
    assert!(step.ok && step.arrived, "march step: {step:?}");
    let last = *step.move_path.last().expect("path");

    // End of the glide (`main.ts:44084-44124`).
    let moved = |id: &str| stack_ids.iter().any(|s| s == id);
    for u in game.stos.iter_mut().filter(|u| moved(&u.id)) {
        (u.q, u.r) = last;
    }
    {
        let mut stack: Vec<&mut StosJednostka> =
            game.stos.iter_mut().filter(|u| moved(&u.id)).collect();
        deduct_stack_ruch_left(&mut stack, step.cost);
    }
    for (u, s) in game.ruch.iter_mut().zip(&game.stos) {
        (u.q, u.r, u.ruch_left) = (s.q, s.r, s.ruch_left);
        if moved(&u.id) {
            apply_embark_state_after_move(std::slice::from_mut(u), &map);
        }
    }
    let sights: Vec<f64> = (game.ruch.iter())
        .filter(|u| moved(&u.id))
        .map(|u| game.rules.sight(u))
        .collect();
    for sight in sights {
        let seen = compute_visible_along_path(&step.move_path, &map, sight);
        add_explored(&mut game.explored, &seen);
    }
    let after = game.frame();

    // `reachableWithMergeTargets`; the scenes have no other own stack in reach.
    let mut mover = game.ruch[i].clone();
    let stack = active_unit_stack(&game.stos, &game.stos[i]);
    mover.ruch_left = planning_stack_ruch_left(&stack);
    let occ = occupancy(&game.ruch, owner, &except, &cities);
    let cost = move_cost_fn_for(&mover, seafaring, &[]);
    let hexes =
        |v: &[Key]| -> Vec<Value> { v.iter().map(|(q, r)| json!({ "q": q, "r": r })).collect() };
    let reachable: Vec<Key> = if mover.ruch_left > 0.0 {
        compute_reachable_occ(&mover, &map, &occ, None, cost.as_deref())
            .iter()
            .collect()
    } else {
        Vec::new()
    };
    let civs = parse_civs().expect("civs.json");
    let colors: Vec<Value> = list("owners")
        .iter()
        .map(|o| {
            let id = o["ownerId"].as_u64().expect("ownerId");
            civ_color_for_owner(&civs, id, o["civ"].as_str().expect("civ")).into()
        })
        .collect();
    json!({
        "before": before,
        "after": after,
        "movePath": hexes(&step.move_path),
        "stackIds": stack_ids,
        "ruchLeft": mover.ruch_left,
        "reachable": hexes(&reachable),
        "colors": colors,
    })
}
