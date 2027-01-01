//! R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115, K2): zalozenie KOLEJNEGO miasta gracza przez komende
//! `found_city { position }` (web `tryFoundPlayerCityAt`, pin `07d2fbd72`, `gra/src/main.ts:16451-16530`).
//!
//! Kolejnosc jak w webie: `canFoundPlayerCityAt` (`canFoundCity` z `foundingTerritoryOpts`: teren, odleglosc,
//! granica terytorium, limit miast na epoke), `evaluateFoundCityAffordance` (pula Pracy i miasto-zrodlo kosztu
//! ludnosci), nazwa, odjecie kosztow, zalozenie miasta, sprzatanie wycinki pod miastem (`finalizeCityFounding`)
//! i odswiezenie mgly oraz kontaktow. Wszystkie odmowy zachodza PRZED jakakolwiek zmiana stanu (web odejmuje koszt
//! przed `foundCityAt`; tu sprawdzenie jest pelne wczesniej, wiec stan nie zmienia sie przy odmowie).
//!
//! Przed pierwszym miastem (`isAwaitingFirstPlayerCity`) `canFoundPlayerCityAt` (`main.ts:12934-12940`) przepuszcza
//! wynik przez `validateFirstPlayerCityPlacement` (`gra/src/game/first-player-city.ts:36-49`): najpierw powod z
//! `canFoundCity`, potem heks poza kregiem startu -> `first_city_start_reveal_denied` (tekst
//! `FIRST_CITY_START_REVEAL_DENIED`). Heks w kregu startu web zaklada ta sama sciezka; port zwraca
//! `first_city_missing`, bo pierwsze miasto idzie wylacznie przez `found_first_city`. Stan przy odmowie bez zmian.
//! Luka: `found_first_city` (`first_city.rs`) nie sprawdza kregu startu, ktory web sprawdza w `tryFoundPlayerCityAt`
//! przez `canFoundPlayerCityAt` (`main.ts:16451-16452`); FoundFirstCity zostaje jak dotad (poza zakresem K2).
//!
//! Luki wzgledem webu (tabela K1 w raporcie runu; numery linii na pinie `07d2fbd72`):
//! * Heks w kregu startu przed pierwszym miastem: web zaklada miasto przez `tryFoundPlayerCityAt`
//!   (`main.ts:16451`, `isFirstCityForOwner` `main.ts:16483`), port odmawia kodem `first_city_missing`
//!   (`found_city.rs:159-164`, kod w :161) i kieruje do `found_first_city` (`first_city.rs:92`), ktore zaklada pierwsze miasto
//!   na tym heksie. Rozjazd dotyczy kontraktu komendy (web: jedna sciezka, port: dwie komendy), nie skutku w stanie.
//! * `found_first_city` (`first_city.rs:92`) nie sprawdza kregu startu, ktory web sprawdza w `canFoundPlayerCityAt`
//!   (`main.ts:16452`, `validateFirstPlayerCityPlacement` `first-player-city.ts:36-49`); FoundFirstCity zostaje jak dotad.
//! * Sklad wezlow terytorium: web `foundingTerritoryOpts` (`main.ts:12906-12920`) sklada wezly z `foundingNodesForOwner`
//!   (`main.ts:5658`), `cityNodesForOwner` (`main.ts:5661`) i `buildAllTerritoryNodes` (`main.ts:5667`) dla obcych fortow.
//!   Port sklada `engine_territory_nodes` / `founding_nodes_for_owner` w `check_can_found_player_city`. Sklad NIE jest
//!   porownany z webem: wektory `found_city_can_web_vectors.json` podaja tylko liste `within` (`withinTerritory`), nie wezly.
//! * `ensureCitySaveDefaults` (`main.ts:16484`, def `gra/src/game/cities.ts:722`; port `state.rs:2901` istnieje, ale
//!   NIE jest wolany w sciezce zakladania),
//! * `reconcileAllWorkedTiles` (`main.ts:16489`, sprzatanie wspolnych pol miast tego samego wlasciciela; nieportowane),
//! * `seedCityOwnerDefaults` (`main.ts:16491`), `applyLiveSafeRationForCity` (`main.ts:16495`, def `main.ts:21803`),
//! * `foundedByOwner` miast przejetych (`cities.ts:1122-1124`: nie licza sie do limitu; port przekazuje `None`,
//!   tak samo jak `render_frame::FoundCityCtx`, zob. `main.ts:17721`),
//! * religia/odpornosc przy zakladaniu, przejecie fortow, transfer cudu.
//!
//! Remis przy wyborze miasta-zrodla rozstrzyga pierwsze miasto w kolejnosci zakladania (web: `Math.random`,
//! `gra/src/game/city-founding.ts:74` w `pickSourceCityForFounding`; port przekazuje `rand = || 0.0`, wiec wybiera
//! pierwsze z remisu) - swiadoma luka, deterministyczna dla komendy mostu.
//! Odswiezenie mgly (`refreshFog`) zmienia tylko kotwice startu (`refresh_start_anchor`); eksploracja,
//! `fog_on`, `reveal_all_land` i fotel aktywny zostaja (zarzut 1 rundy 1, testy `found_city_keeps_exploration` i `found_first_city_keeps_exploration`).
//! Nota o FoundFirstCity (`first_city.rs:138`): ta komenda stosuje ten sam wzorzec (`refresh_start_anchor`), wiec rowniez
//! zachowuje eksploracje i przelaczniki mgly. Stan przed runda 1 bylo inne: `for_new_game` (`playable.rs:2091-2103`)
//! resetowal `explored_by_human`, `fog_on = true`, `reveal_all_land = false` i `active_seat`. Odchylenie od dawnego
//! zachowania FoundFirstCity wynika z zarzutu 1 rundy 1 (przebudowa sesji kasowala eksploracje) i jest swiadome;
//! jesli wlasciciel chce dawny reset w FoundFirstCity, to decyzja poza tym tematem.

use crate::domain::city_names::pick_next_city_name;
use crate::domain::dto_bridge::engine_territory_nodes;
use crate::domain::fort_territory::{is_hex_in_foreign_fort_territory, OrderedFortNode};
use crate::domain::playable_map_gen::session_city_name_pools;
use crate::domain::playable_movement::{klucz_of, ruch_mapa_from_state};
use crate::domain::start_reveal::{PlacementCheck, StartRevealContext, FIRST_CITY_START_REVEAL_DENIED};
use crate::domain::state::p6_6b::cities::{can_found_city, CanFoundCityOpts, City as EconCity, GameConfig};
use crate::domain::terrain::city_founding::{evaluate_found_city_affordance, FoundCitySourceCity};
use crate::domain::terrain::{
    founding_nodes_for_owner, CityNode, FortImprovementType, FortNode,
};
use crate::domain::territory::is_in_territory;
use crate::domain::turn_war_epoch::{empire_epoch_for_owner, game_start_era, owner_era_facts};
use crate::domain::turn_war_inputs::HUMAN_OWNER_ID;
use crate::domain::PositionDto;

use super::first_city::{used_city_names, FoundContext};
use super::{PlayableError, PlayableFortKind, PlayableGame, HUMAN_PLAYER_ID};

/// Wlasciciel gracza ludzkiego w webie (`HUMAN_OWNER_PRIMARY` = 0, `gra/src/game/human-owners.ts:21`).
/// Port trzyma fotel jako `HUMAN_PLAYER_ID` (= 1), ale reguly `evaluateFoundCityAffordance` (`ownerId > 0` = AI)
/// zalezy od wartosci webowej, wiec przekazujemy 0.
const WEB_HUMAN_OWNER_ID: i64 = 0;

fn rejected(code: &'static str, reason: impl Into<String>) -> PlayableError {
    PlayableError::FoundCityRejected {
        code,
        reason: reason.into(),
    }
}

/// Kod maszynowy odmowy: tekst powodu z `canFoundCity` (`state::p6_6b::cities::can_found_city`, teksty jak
/// `cities.ts:1262-1332`).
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

/// Tekst podpowiedzi odmowy jak web `tryFoundPlayerCityAt` (`main.ts:16452-16454`): `'Nie można założyć: ' + reason`.
fn refusal_hint(reason: &str) -> String {
    format!("Nie można założyć: {reason}")
}

/// Wspolrzedna heksa z `canFoundCity`/`withinTerritory` (zawsze calkowita: klucz `map.hexes`) jako `i32`.
#[allow(clippy::cast_possible_truncation)]
fn js_hex_coord(v: f64) -> i32 {
    v as i32
}

impl PlayableGame {
    /// Web `tryFoundPlayerCityAt(q, r)` dla miasta kolejnego (po pierwszym). Odrzuca: brak planu startu, brak
    /// pierwszego miasta (wtedy `found_first_city`), heks, na ktorym `canFoundCity` mowi nie (teren, odleglosc,
    /// terytorium, limit), brak Pracy albo brak miasta-zrodla z dosc duza populacja. Przy odmowie stan jest niezmieniony.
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

        // canFoundPlayerCityAt (web `main.ts:12923-12943`): najpierw `canFoundCity` z foundingTerritoryOpts, limitem
        // miast i epoka (jak web); jego powod wygrywa. Potem `validateFirstPlayerCityPlacement`
        // (`first-player-city.ts:36-48`): przed pierwszym miastem heks spoza kregu startu odmawia tekstem webowym.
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
        // Port-specyficzne: web zaklada pierwsze miasto ta sama sciezka co kolejne; tutaj pierwsze miasto idzie
        // wylacznie przez `found_first_city`, wiec heks w kregu startu przy oczekiwaniu odmawia z kodem wskazujacym te komende.
        if awaiting {
            return Err(rejected(
                "first_city_missing",
                "najpierw zaloz pierwsze miasto (found_first_city)",
            ));
        }

        // evaluateFoundCityAffordance: pula Pracy wlasciciela + miasto-zrodlo (tylko miasta gracza).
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

        // Nazwa jak web `resolveFoundCityName` (pula cywilizacji, pierwsza wolna nazwa).
        let name = pick_next_city_name(
            session_city_name_pools(),
            &self.state.params.civ_id,
            &used_city_names(&self.state.cities),
            None,
        );

        // Wszystkie warunki spelnione: od tej chwili tylko mutacje.
        if affordance.koszt_praca > 0.0 {
            self.add_praca(-affordance.koszt_praca);
        }
        if let Some(source_id) = affordance.source_city_id.as_deref() {
            if let Some(source) = self
                .state
                .cities
                .iter_mut()
                .find(|city| city.id.get().to_string() == source_id)
            {
                let next = (f64::from(source.population) - affordance.koszt_ludnosc).max(1.0);
                source.population = next as u32;
            }
        }
        self.push_city(HUMAN_PLAYER_ID, position, name.clone(), false);
        self.state.record_ever_owned_city(HUMAN_PLAYER_ID);
        // Web `finalizeCityFounding` (`main.ts:16172`): miasto na heksie wycinki konczy wycinke.
        self.end_clearings_under_cities();
        // Start units (`grantPlayerStartUnits`) dostaje tylko pierwsze miasto (web `isFirstCityForOwner`), wiec
        // kolejne miasto nie dostaje armii. Kolejki rywali (`spawnPendingSameTypeRivals`/`ForeignClusters`, web
        // `main.ts:16501-16502`) sa oprozniane przez `found_first_city` (`spawn_pending_*` biorą i czyszczą kolejke);
        // pomiar: test `found_first_city_drains_rival_queues` (tests/d6_zaklad_found_city.rs).
        self.state.status = format!("Miasto {name} założone!");
        // Web `refreshFog` (`main.ts:16504`): tylko kotwica startu; eksploracja i przelaczniki mgly zostaja.
        self.fog.refresh_start_anchor(&self.state);
        self.refresh_diplomatic_discovery()?;
        Ok(())
    }

    /// Web `canFoundPlayerCityAt` (`main.ts:12923-12933`) dla fotela glownego: `canFoundCity(q, r, cities, map,
    /// { ...foundingTerritoryOpts(ME()), ownerId: ME(), ownerEra: player.era ?? 1, gameConfig: { cityLimitBase } })`.
    /// `foundingTerritoryOpts` (`main.ts:12906-12920`): wezly = `foundingNodesForOwner(ME, cityNodes, fortNodes)`;
    /// puste = brak `withinTerritory`; `withinTerritory = isInTerritory && !isHexInForeignFortTerritory`.
    /// Zwraca `Some(powod)` przy odmowie (tekst z `canFoundCity`), `None` gdy wolno.
    /// Lustro `render_frame::FoundCityCtx` (prywatne tam, plik poza allowlista D6): te same dane i kolejnosc.
    /// Brak: `foundedByOwner` miast przejetych (patrz naglowek, luki).
    fn check_can_found_player_city(
        &self,
        ctx: &FoundContext,
        position: PositionDto,
    ) -> Result<Option<String>, PlayableError> {
        let state = &self.state;
        let me = HUMAN_OWNER_ID;
        let era = empire_epoch_for_owner(me, &owner_era_facts(state), game_start_era(&state.params.epoch_id))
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
                        owner_id: i64::try_from(fort.owner_id.get()).expect("PlayerId miesci sie w i64"),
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
                    owner_id: i64::try_from(city.owner_id.get()).expect("PlayerId miesci sie w i64"),
                    q: f64::from(q),
                    r: f64::from(r),
                    name: city.name.clone(),
                    population: f64::from(city.population),
                    // Web `startCityState` ustawiany przy zakladaniu miast-panstw (plan startu).
                    start_city_state: ctx.start_city_state_owners.contains(&city.owner_id).then_some(true),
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
