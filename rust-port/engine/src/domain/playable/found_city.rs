//! R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115, K2): zalozenie KOLEJNEGO miasta gracza przez komende
//! `found_city { position }` (web `tryFoundPlayerCityAt`, pin `07d2fbd72`, `gra/src/main.ts:16451-16530`).
//!
//! Kolejnosc jak w webie: `canFoundPlayerCityAt` (odmowy terenu i odleglosci), `evaluateFoundCityAffordance`
//! (pula Pracy i miasto-zrodlo kosztu ludnosci), nazwa, odjecie kosztow, zalozenie miasta, sprzatanie wycinki pod
//! miastem (`finalizeCityFounding`) i odswiezenie mgly oraz kontaktow. Wszystkie odmowy zachodza PRZED jakakolwiek
//! zmiana stanu (web odejmuje koszt przed `foundCityAt`; tu sprawdzenie jest pelne wczesniej, wiec stan nie zmienia sie
//! przy odmowie).
//!
//! Luki wzgledem webu (tabela K1 w raporcie runu): limit miast na epoke (`cityLimitBase`), granica terytorium
//! (`foundingTerritoryOpts`), `ensureCitySaveDefaults` (`main.ts:16484`, def `gra/src/game/cities.ts:722`; port
//! `state.rs:2901` istnieje, ale NIE jest wolany w sciezce zakladania), `reconcileAllWorkedTiles` (`main.ts:16489`,
//! sprzatanie wspolnych pol miast tego samego wlasciciela; nieportowane), `seedCityOwnerDefaults`,
//! `applyLiveSafeRationForCity`, religia/odporność przy zakladaniu, przejecie fortow, transfer cudu. Remis przy wyborze miasta-zrodla rozstrzyga pierwsze miasto w kolejnosci
//! zakladania (web: `Math.random`, `gra/src/game/city-founding.ts:74` w `pickSourceCityForFounding`; port przekazuje
//! `rand = || 0.0`, wiec wybiera pierwsze z remisu) - swiadoma luka, deterministyczna dla komendy mostu.
//! Odswiezenie mgly (`refreshFog`) zmienia tylko kotwice startu (`refresh_start_anchor`); eksploracja,
//! `fog_on`, `reveal_all_land` i fotel aktywny zostaja (zarzut 1 rundy 1, testy `found_city_keeps_exploration` i `found_first_city_keeps_exploration`).

use crate::domain::city_names::pick_next_city_name;
use crate::domain::playable_map_gen::session_city_name_pools;
use crate::domain::terrain::city_founding::{evaluate_found_city_affordance, FoundCitySourceCity};
use crate::domain::PositionDto;

use super::first_city::{
    used_city_names, REASON_MOUNTAINS, REASON_OUT_OF_MAP, REASON_SEA, REASON_TOO_CLOSE,
};
use super::{PlayableError, PlayableGame, HUMAN_PLAYER_ID};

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

/// Kod maszynowy odmowy `canFoundCity` z tekstu powodu (`first_city::check_can_found`).
fn refusal_code(reason: &str) -> &'static str {
    match reason {
        REASON_OUT_OF_MAP => "out_of_map",
        REASON_SEA => "sea",
        REASON_MOUNTAINS => "mountains",
        REASON_TOO_CLOSE => "too_close",
        _ => "refused",
    }
}

/// Tekst podpowiedzi odmowy jak web `tryFoundPlayerCityAt` (`main.ts:16452-16454`): `'Nie można założyć: ' + reason`,
/// gdzie `reason` to tekst z `canFoundCity` (`cities.ts:1262-1368`: `poza mapa`, `morze`, `gory`,
/// `za blisko innego miasta`). Port trzyma dluzsze zdania z `first_city`, wiec tu mapujemy je na teksty webowe.
fn refusal_hint(reason: &str) -> String {
    let web = match reason {
        REASON_OUT_OF_MAP => "poza mapa",
        REASON_SEA => "morze",
        REASON_MOUNTAINS => "gory",
        REASON_TOO_CLOSE => "za blisko innego miasta",
        other => other,
    };
    format!("Nie można założyć: {web}")
}

impl PlayableGame {
    /// Web `tryFoundPlayerCityAt(q, r)` dla miasta kolejnego (po pierwszym). Odrzuca: brak planu startu, brak
    /// pierwszego miasta (wtedy `found_first_city`), heks, na ktorym `canFoundCity` mowi nie, brak Pracy albo brak
    /// miasta-zrodla z dosc duza populacja. Przy odmowie stan jest niezmieniony.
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
        if self.state.is_awaiting_first_city(HUMAN_PLAYER_ID) {
            return Err(rejected(
                "first_city_missing",
                "najpierw zaloz pierwsze miasto (found_first_city)",
            ));
        }

        // canFoundPlayerCityAt -> canFoundCity (bez limitu miast na epoke i granicy terytorium, patrz luki).
        let ctx = self.found_context(&plan)?;
        self.check_can_found(&ctx, position, false, false)
            .map_err(|reason| rejected(refusal_code(reason), refusal_hint(reason)))?;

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
        // kolejne miasto nie dostaje armii. Kolejki rywali (`spawnPendingSameTypeRivals`/`ForeignClusters`) sa
        // wyczerpane przez `found_first_city`, wiec nie dokladaja miast.
        self.state.status = format!("Miasto {name} założone!");
        // Web `refreshFog` (`main.ts:16504`): tylko kotwica startu; eksploracja i przelaczniki mgly zostaja.
        self.fog.refresh_start_anchor(&self.state);
        self.refresh_diplomatic_discovery()?;
        Ok(())
    }
}
