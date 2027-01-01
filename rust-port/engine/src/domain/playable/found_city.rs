//! R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115, K2): founding a LATER city of the human player through the
//! `found_city { position }` command (web `tryFoundPlayerCityAt`, pin `07d2fbd72`, `gra/src/main.ts:16451-16524`).
//!
//! Order as in the web: `canFoundPlayerCityAt` (`canFoundCity` with `foundingTerritoryOpts`: terrain, distance,
//! territory border, city limit per era), `evaluateFoundCityAffordance` (Work pool and the source city that pays
//! population), city name, costs, founding, `finalizeCityFounding` (hex clearing ended; improvement layers kept
//! only by matrix B) and the fog/contact refresh. Every refusal happens BEFORE any state change (the web takes the
//! cost before `foundCityAt`; here the checks are complete earlier, so a refusal leaves the state unchanged).
//!
//! Before the first city (`isAwaitingFirstPlayerCity`) `canFoundPlayerCityAt` (`main.ts:12934-12940`) passes the
//! result through `validateFirstPlayerCityPlacement` (`gra/src/game/first-player-city.ts:36-49`): first the
//! `canFoundCity` reason, then a hex outside the start circle -> `first_city_start_reveal_denied` (text
//! `FIRST_CITY_START_REVEAL_DENIED`). A hex inside the circle is founded by the web through the same path; the port
//! answers `first_city_missing`, because the first city goes only through `found_first_city`. No state change.
//!
//! Gaps against the web (line numbers on pin `07d2fbd72`). Full web -> port table (K1):
//! `dyspozycje/autobot/runs/R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231/36-obrona-r7.md` (older run reports are outdated).
//! * First city inside the start circle: web founds it through `tryFoundPlayerCityAt` (`main.ts:16451`,
//!   `isFirstCityForOwner` `main.ts:16483`), the port refuses with `first_city_missing` (`found_city.rs`, branch
//!   `if awaiting` in `found_city`) and sends the caller to `found_first_city` (`first_city.rs`). Only the command
//!   contract differs (web: one path, port: two commands), not the resulting state.
//! * `found_first_city` does not check the start circle, which the web checks in `canFoundPlayerCityAt`
//!   (`main.ts:16452`, `validateFirstPlayerCityPlacement` `first-player-city.ts:36-49`). It stays as before.
//! * Territory node set: web `foundingTerritoryOpts` (`main.ts:12906-12920`) builds nodes from
//!   `foundingNodesForOwner` (`main.ts:5658`), `cityNodesForOwner` (`main.ts:5661`) and `buildAllTerritoryNodes`
//!   (`main.ts:5667`) for foreign forts. The port uses `engine_territory_nodes` / `founding_nodes_for_owner` in
//!   `check_can_found_player_city`. The set is NOT compared with the web: the `found_city_can_web_vectors.json`
//!   vectors give only the `within` list (`withinTerritory`), not the nodes.
//! * `ensureCitySaveDefaults` (`main.ts:16484`, def `gra/src/game/cities.ts:722`; a port exists in `state.rs`
//!   but is NOT called on the founding path),
//! * `reconcileAllWorkedTiles` (`main.ts:16489`, cleanup of tiles shared by cities of one owner; a port exists in
//!   `territory.rs` but is NOT called on the founding path),
//! * `city.centerWorkedTile` yield snapshot taken by `applyCityFoundingToHex` before the hex is cleared
//!   (`gra/src/game/city-hex-clear.ts:90`): `PlayableCity` has no such field,
//! * `seedCityOwnerDefaults` (`main.ts:16491`), `applyLiveSafeRationForCity` (`main.ts:16495`, def `main.ts:21803`),
//! * `foundedByOwner` of captured cities (`cities.ts:1122-1124`: they do not count toward the limit; the port
//!   passes `None`, like `render_frame::FoundCityCtx`, see `main.ts:17721`),
//! * `seedCityReligionAtFounding` (`main.ts:16177`, def `main.ts:5547`): not ported,
//! * `seedWealthImmunityAtFounding` (`main.ts:16178`, def `main.ts:5553`): not ported,
//! * `applyFortTakeoverAndEvacuation` (`main.ts:16180`, def `main.ts:16051`): not called
//!   (`terrain::apply_fort_takeover_on_city_founded` exists, unwired),
//! * wonder transfer: `beginWonderTransferWatch` / `settleWonderTransfer` (`main.ts:16142` / `16144`, defs
//!   `main.ts:4232` / `4240`): not called (`siege_wonder_wrappers.rs` has both, unwired).
//!
//! A tie between source cities is resolved by the first city in founding order (web: `Math.random`,
//! `gra/src/game/city-founding.ts:74` in `pickSourceCityForFounding`; the port passes `rand = || 0.0`, so it takes
//! the first of the tie). Known gap, deterministic for a bridge command.
//! The fog refresh (`refreshFog`) only moves the start anchor (`refresh_start_anchor`); exploration, `fog_on`,
//! `reveal_all_land` and the active seat stay (tests `found_city_keeps_exploration` and
//! `found_first_city_keeps_exploration`).
//! Note on FoundFirstCity: that command uses the same `refresh_start_anchor`, so it also keeps exploration and fog
//! switches. Before round 1 it was different: `for_new_game` reset `explored_by_human`, `fog_on = true`,
//! `reveal_all_land = false` and `active_seat`. The change is deliberate (round 1 finding: rebuilding the session
//! erased exploration); whether the owner wants the old reset back in FoundFirstCity is outside this topic.

use crate::domain::city_names::pick_next_city_name;
use crate::domain::dto_bridge::engine_territory_nodes;
use crate::domain::fort_territory::{is_hex_in_foreign_fort_territory, OrderedFortNode};
use crate::domain::playable_map_gen::session_city_name_pools;
use crate::domain::playable_movement::{klucz_of, ruch_mapa_from_state};
use crate::domain::start_reveal::{
    PlacementCheck, StartRevealContext, FIRST_CITY_START_REVEAL_DENIED,
};
use crate::domain::state::p6_6b::cities::{
    can_found_city, CanFoundCityOpts, City as EconCity, GameConfig,
};
use crate::domain::terrain::city_founding::{evaluate_found_city_affordance, FoundCitySourceCity};
use crate::domain::terrain::city_hex_clear::city_keeps_improvement;
use crate::domain::terrain::{founding_nodes_for_owner, CityNode, FortImprovementType, FortNode};
use crate::domain::territory::is_in_territory;
use crate::domain::turn_war_epoch::{empire_epoch_for_owner, game_start_era, owner_era_facts};
use crate::domain::turn_war_inputs::HUMAN_OWNER_ID;
use crate::domain::PositionDto;

use super::first_city::{used_city_names, FoundContext};
use super::{PlayableError, PlayableFortKind, PlayableGame, HUMAN_PLAYER_ID};

/// The human owner in the web (`HUMAN_OWNER_PRIMARY` = 0, `gra/src/game/human-owners.ts:21`). The port keeps the
/// seat as `HUMAN_PLAYER_ID` (= 1), but `evaluateFoundCityAffordance` depends on the web value (`ownerId > 0` = AI),
/// so 0 is passed.
const WEB_HUMAN_OWNER_ID: i64 = 0;

fn rejected(code: &'static str, reason: impl Into<String>) -> PlayableError {
    PlayableError::FoundCityRejected {
        code,
        reason: reason.into(),
    }
}

/// Machine code of a refusal from the reason text of `canFoundCity` (`state::p6_6b::cities::can_found_city`,
/// texts as in `cities.ts:1262-1332`).
fn refusal_code(reason: &str) -> &'static str {
    match reason {
        "poza mapa" => "out_of_map",
        "morze" => "sea",
        "gory" => "mountains",
        "za blisko innego miasta" => "too_close",
        "poza terytorium" => "outside_territory",
        "limit miast na tej epoce" => "city_limit",
        _ => "refused",
    }
}

/// Refusal hint text as in web `tryFoundPlayerCityAt` (`main.ts:16452-16454`): prefix + reason.
fn refusal_hint(reason: &str) -> String {
    format!("Nie można założyć: {reason}") // i18n-allow: web player-facing text, 1:1
}

/// Hex coordinate from `canFoundCity`/`withinTerritory` (always integral: a `map.hexes` key) as `i32`.
#[allow(clippy::cast_possible_truncation)]
fn js_hex_coord(v: f64) -> i32 {
    v as i32
}

impl PlayableGame {
    /// Web `tryFoundPlayerCityAt(q, r)` for a later city (after the first one). Refusals: no start plan, no first
    /// city (then `found_first_city`), a hex `canFoundCity` rejects (terrain, distance, territory, limit), not
    /// enough Work, or no source city with enough population. A refusal leaves the state unchanged.
    pub fn found_city(&mut self, position: PositionDto) -> Result<(), PlayableError> {
        self.ensure_no_field_battle()?;
        if let Some(result) = self.state.koniec_gry {
            return Err(PlayableError::GameAlreadyOver(result));
        }
        let Some(plan) = self.state.start_plan.clone() else {
            return Err(rejected(
                "no_start_plan",
                "sesja bez planu startu nie ma mapy do zakladania miast",
            ));
        };
        let awaiting = self.state.is_awaiting_first_city(HUMAN_PLAYER_ID);

        // canFoundPlayerCityAt (web `main.ts:12923-12943`): first `canFoundCity` with foundingTerritoryOpts, the city
        // limit and the era (as the web); its reason wins. Then `validateFirstPlayerCityPlacement`
        // (`first-player-city.ts:36-48`): before the first city a hex outside the start circle is refused.
        let ctx = self.found_context(&plan)?;
        let base = self.check_can_found_player_city(&ctx, position)?;
        let start_ctx = StartRevealContext {
            awaiting_first_city: awaiting,
            player_start_hex: self
                .fog
                .player_start_hex_by_owner
                .get(&HUMAN_PLAYER_ID)
                .map(|&(q, r)| (f64::from(q), f64::from(r))),
            start_reveal_radius: self.fog.start_reveal_radius,
        };
        let placement = start_ctx.can_found_player_city_at(
            f64::from(i32::from(position.x())),
            f64::from(i32::from(position.y())),
            |_, _| match &base {
                None => PlacementCheck {
                    ok: true,
                    reason: String::new(),
                },
                Some(reason) => PlacementCheck {
                    ok: false,
                    reason: reason.clone(),
                },
            },
        );
        if !placement.ok {
            let code = if placement.reason == FIRST_CITY_START_REVEAL_DENIED {
                "first_city_start_reveal_denied"
            } else {
                refusal_code(&placement.reason)
            };
            return Err(rejected(code, refusal_hint(&placement.reason)));
        }
        // Port-specific: the web founds the first city on the same path as later ones; here the first city goes only
        // through `found_first_city`, so a hex inside the start circle is refused with a code naming that command.
        if awaiting {
            return Err(rejected(
                "first_city_missing",
                "najpierw zaloz pierwsze miasto (found_first_city)",
            ));
        }

        // evaluateFoundCityAffordance: the owner's Work pool and the source city (human cities only).
        let praca = self.praca_pool();
        let player_cities: Vec<FoundCitySourceCity> = self
            .state
            .cities
            .iter()
            .filter(|city| city.owner_id == HUMAN_PLAYER_ID)
            .map(|city| FoundCitySourceCity {
                id: city.id.get().to_string(),
                owner_id: WEB_HUMAN_OWNER_ID,
                population: f64::from(city.population),
            })
            .collect();
        let affordance =
            evaluate_found_city_affordance(praca, &player_cities, WEB_HUMAN_OWNER_ID, &mut || 0.0);
        if !affordance.ok {
            let code = if praca < affordance.koszt_praca {
                "no_work"
            } else {
                "no_source_city"
            };
            return Err(rejected(code, affordance.reason.unwrap_or_default()));
        }

        // Name as web `resolveFoundCityName` (civilisation pool, first free name).
        let name = pick_next_city_name(
            session_city_name_pools(),
            &self.state.params.civ_id,
            &used_city_names(&self.state.cities),
            None,
        );

        // All conditions hold: only mutations from here on.
        if affordance.koszt_praca > 0.0 {
            self.add_praca(-affordance.koszt_praca);
        }
        // Web keeps the source city name for the success message (`main.ts:16473`).
        let mut source_city_name = None;
        if let Some(source_id) = affordance.source_city_id.as_deref() {
            if let Some(source) = self
                .state
                .cities
                .iter_mut()
                .find(|city| city.id.get().to_string() == source_id)
            {
                let next = (f64::from(source.population) - affordance.koszt_ludnosc).max(1.0);
                source.population = next as u32;
                source_city_name = Some(source.name.clone());
            }
        }
        self.push_city(HUMAN_PLAYER_ID, position, name.clone(), false);
        self.state.record_ever_owned_city(HUMAN_PLAYER_ID);
        // Web `finalizeCityFounding` (`main.ts:16139-16181`): a city on a clearing hex ends the clearing, then
        // only the matrix B improvement layers stay under the city.
        self.end_clearings_under_cities();
        self.apply_city_founding_matrix(position);
        // Only the first city gets start units (`grantPlayerStartUnits`, web `isFirstCityForOwner`), so a later
        // city gets no army. The rival queues (`spawnPendingSameTypeRivals`/`ForeignClusters`, web
        // `main.ts:16502-16503`) are drained by `found_first_city` (`spawn_pending_*` take and clear the queue);
        // measured by test `found_first_city_drains_rival_queues` (tests/d6_zaklad_found_city.rs).
        // Success message as web `tryFoundPlayerCityAt` (`main.ts:16517-16522`).
        self.state.status = match source_city_name {
            Some(source) => {
                let cost = affordance.koszt_ludnosc;
                format!("Miasto {name} założone! (−{cost} 👤 z {source})") // i18n-allow: web text, 1:1
            }
            None => format!("Miasto {name} założone!"), // i18n-allow: web player-facing text, 1:1
        };
        // Web `refreshFog` (`main.ts:16504`): only the start anchor; exploration and fog switches stay.
        self.fog.refresh_start_anchor(&self.state);
        self.refresh_diplomatic_discovery()?;
        Ok(())
    }

    /// Web `finalizeCityFoundingCore` (`main.ts:16147-16166`), matrix B: of the player's improvement layers under
    /// the new city only the `CITY_KEEP_IMPROVEMENT_KEYS` ones stay (`city-hex-clear.ts:24`); an empty list removes
    /// the hex entry (web `ulepszenie = Brak`). The mountain exception (all layers go) cannot occur here, because
    /// `canFoundCity` refuses mountains. Forest and clearing states are handled by `end_clearings_under_cities`.
    fn apply_city_founding_matrix(&mut self, position: PositionDto) {
        let kept: Vec<String> = self
            .hex_layers(position)
            .into_iter()
            .filter(|key| city_keeps_improvement(key))
            .collect();
        self.set_hex_layers(position, kept.clone());
        self.sync_hex_ulepszenie(position, &kept);
    }

    /// Web `canFoundPlayerCityAt` (`main.ts:12923-12933`) for the main seat: `canFoundCity(q, r, cities, map,
    /// { ...foundingTerritoryOpts(ME()), ownerId: ME(), ownerEra: player.era ?? 1, gameConfig: { cityLimitBase } })`.
    /// `foundingTerritoryOpts` (`main.ts:12906-12920`): nodes = `foundingNodesForOwner(ME, cityNodes, fortNodes)`;
    /// empty = no `withinTerritory`; `withinTerritory = isInTerritory && !isHexInForeignFortTerritory`.
    /// Returns `Some(reason)` on refusal (text from `canFoundCity`), `None` when allowed.
    /// Mirror of `render_frame::FoundCityCtx` (private there, file outside the D6 allowlist): same data and order.
    /// Missing: `foundedByOwner` of captured cities (see the module header, gaps).
    fn check_can_found_player_city(
        &self,
        ctx: &FoundContext,
        position: PositionDto,
    ) -> Result<Option<String>, PlayableError> {
        let state = &self.state;
        let me = HUMAN_OWNER_ID;
        let era = empire_epoch_for_owner(
            me,
            &owner_era_facts(state),
            game_start_era(&state.params.epoch_id),
        )
        .map(|(era, _)| era)
        .map_err(|err| PlayableError::InvalidStartParams(err.to_string()))?;

        let forts: Vec<OrderedFortNode> = state
            .forts
            .iter()
            .map(|fort| {
                OrderedFortNode::new(
                    FortNode {
                        q: fort.q,
                        r: fort.r,
                        owner_id: i64::try_from(fort.owner_id.get()).expect("PlayerId fits in i64"),
                        kind: match fort.kind {
                            PlayableFortKind::Fort => FortImprovementType::Fort,
                            PlayableFortKind::Posterunek => FortImprovementType::Posterunek,
                        },
                        contested_useless: fort.contested_useless,
                    },
                    fort.built_at_turn,
                    fort.seq,
                )
            })
            .collect();
        let fort_plain: Vec<FortNode> = forts.iter().map(|f| f.fort.clone()).collect();
        let own_city_nodes: Vec<CityNode> = state
            .cities
            .iter()
            .filter(|city| city.owner_id == HUMAN_PLAYER_ID)
            .map(|city| {
                let (q, r) = klucz_of(city.position);
                CityNode::city(q, r, f64::from(city.population))
            })
            .collect();
        let founding_nodes = founding_nodes_for_owner(me, &own_city_nodes, &fort_plain);
        let all_nodes = engine_territory_nodes(state)
            .map_err(|err| PlayableError::InvalidStartParams(err.to_string()))?;

        let econ_cities: Vec<EconCity> = state
            .cities
            .iter()
            .map(|city| {
                let (q, r) = klucz_of(city.position);
                EconCity {
                    id: city.id.get().to_string(),
                    owner_id: i64::try_from(city.owner_id.get()).expect("PlayerId fits in i64"),
                    q: f64::from(q),
                    r: f64::from(r),
                    name: city.name.clone(),
                    population: f64::from(city.population),
                    // Web `startCityState`, set when city-states are founded (start plan).
                    start_city_state: ctx
                        .start_city_state_owners
                        .contains(&city.owner_id)
                        .then_some(true),
                    ..EconCity::default()
                }
            })
            .collect();

        let within = |fq: f64, fr: f64| {
            is_in_territory(fq, fr, &founding_nodes)
                && !is_hex_in_foreign_fort_territory(
                    js_hex_coord(fq),
                    js_hex_coord(fr),
                    me,
                    &forts,
                    &all_nodes,
                )
        };
        let opts = CanFoundCityOpts {
            within_territory: if founding_nodes.is_empty() {
                None
            } else {
                Some(&within)
            },
            owner_id: Some(me),
            owner_era: Some(era),
            game_config: Some(GameConfig {
                city_limit_base: Some(f64::from(state.params.advanced.city_limit_base)),
            }),
            ..CanFoundCityOpts::default()
        };
        let map = ruch_mapa_from_state(state);
        let result = can_found_city(
            f64::from(i32::from(position.x())),
            f64::from(i32::from(position.y())),
            &econ_cities,
            &map,
            Some(&opts),
        );
        Ok(if result.ok { None } else { Some(result.reason) })
    }
}
