//! R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: dane panelu miasta gracza (web `showCityPanel`,
//! `gra/src/ui/cityPanel.ts:12538` @ pin `07d2fbd72`; otwarcie z mapy: `openCityPanelForPlayer`, `main.ts:7195`).
//!
//! Pola w JSON (camelCase). Wartości liczy silnik (`civ_engine::domain::city_panel`). Dane, których stan silnika
//! nie niesie albo których parytetu z webem nie sprawdzono, NIE są podawane jako zero ani wartość domyślna: ich
//! nazwy są w [`CityPanelDto::gaps`]. Nie wolno czytać brakującej części jak wartości autorytatywnej.

use crate::ids::{CityId, HexCoord, PlayerId};
use serde::{Deserialize, Serialize};

/// Gap: the production queue of the player (web `getProduction`, `cityPanel.ts:347`). The state carries it, wiring: D3-31.
/// The queue of a player city is in `PlayableState::city_prod_by_city`; the commands `EnqueueCityProduction`,
/// `RemoveCityProduction`, `PromoteCityProduction` and `SetCityProductionPaused` (D6-29a) change it; the panel does not
/// give it yet.
pub const GAP_KOLEJKA_PRODUKCJI: &str = "kolejkaProdukcji";
/// Gap: yield balance of the city (work, money, science, culture, food; web `computeView`, `cityPanel.ts:1283`, which
/// calls `cityYieldPerTurn`, `economy.ts:832`). The function `resolve_worked_tiles` (`domain/okolica/auto.rs:63`) is
/// public, so it does not block the calculation. Inputs that `PlayableState` does not carry are missing: the owner's era
/// for the tile yield (`hex_tile_yield(..., owner_era)`, `turn_economy_loop.rs:405`; `PlayableState` has no era per
/// owner, `turn_war_inputs.rs:100`, `KNOWN_GAPS`), the territory nodes (`territory_nodes_of(cities)`,
/// `turn_economy_loop.rs:489`, built from the `City` model of the turn) and the city surroundings settings (mode, focus and
/// manual assignment of fields, `okolica_city_of`, `turn_economy_territory.rs:77`; `PlayableCity` does not have them,
/// `playable.rs:733-748`).
/// Next: the worked tiles (web `cityWorkedTilesForEconomy`, `turn-economy.ts:633`), the split of trade and work of the
/// city (`toEconomyCity`, `turn-economy.ts:1009`), the order multipliers (`cfg.getOrderYieldMults`, `cityPanel.ts:1362`),
/// route bonuses and manual work (`ctx.premiaHandluTrasHandlowych`, `ctx.additionalTax`), the owner's research
/// (`researched_techs_by_owner`, empty in the production state, `turn_war_inputs.rs:103`), access to gold
/// (`cityPanel.ts:1327`) and the city administrator (`cityPanel.ts:1333`). The copy `city_worked_hexes`
/// (`turn_economy_loop.rs:382`) repeats the private function `turn_economy_territory.rs:247`; that is not the cause of
/// the gap. No yield value is given.
pub const GAP_PLONY_BILANS: &str = "plonyBilans";
/// Luka: bilans żywności netto (`bilansLokalny = zywnoscBrutto - kosztRacji`, `cityPanel.ts:1400`) i wzrost ludności
/// (`computeGrowthPercentV85`, wywołanie `cityPanel.ts:1417`, wiersz „Wzrost ludności” `cityPanel.ts:1736`).
/// Oprócz wejść z [`GAP_PLONY_BILANS`] brakuje poziomu racji
/// (`getCityRationLevel`, `cityPanel.ts:1382`), stanu Porządku (szczęście i `citizenUpkeep` z `resolveOrderState`),
/// stanu bogactwa miasta (`City.wealthState`) i postępu wzrostu (`City.wzrostUlamkowy`, `cityPanel.ts:1448`).
pub const GAP_ZYWNOSC_WZROST: &str = "zywnoscIWzrost";
/// Luka: populacja w stanie nie rośnie między turami (`PlayableCity::population`, znana luka: `PlayableState` nie
/// symuluje fazy Economy). Reguła luk dla populacji i kultury ([`GAP_KULTURA`]) jest jedna: nazwa luki jest zawsze
/// w `gaps`; wartość stanu trafia do DTO tylko dla pola, którego wymaga zlecenie (populacja: źródło
/// [`CityPanelDto::range_radius`] i pole populacji). Wartość [`CityPanelDto::population`] jest więc wartością stanu,
/// nie wzrostem na żywo.
pub const GAP_POPULACJA_W_TURZE: &str = "populacjaWTurze";
/// Gap: accumulated culture of the city (web `kulturaSkumulowana`, a field built from `c.kultura` in `main.ts:2751`,
/// pin `07d2fbd72`; `cityPanel.ts` does not have this name). The function of the culture card in the panel:
/// `buildKulturaDetailCard`, `cityPanel.ts:4018` (pin `07d2fbd72`).
/// `PlayableCity::culture` exists in the state, but it does not grow between turns (`playable.rs:747`, no Economy phase).
/// The same rule as for [`GAP_POPULACJA_W_TURZE`]: the gap name is in `gaps`. The difference is in the scope of the
/// order, not in the state: population is required and is the source of the range, culture is not required, so it is not
/// given even with a gap. Giving it with a gap (like population) would need a new contract field, that is another topic.
pub const GAP_KULTURA: &str = "kultura";
/// Gap: religion of the city (web `getReligionState`, `main.ts:8924`, panel fields `cityPanel.ts:4145-4150`). The
/// shares of the faiths are in `stores.religion_by_city` (`playable.rs:1366`), which is empty in the production state
/// (`turn_war_inputs.rs:103`), and the growth of followers (web `przyrostWiernych` from `getReligionState`,
/// `main.ts:8924`, `cityPanel.ts:1822`) is not in the state. Without it there is no matching religion state of the city.
pub const GAP_RELIGIA: &str = "religia";
/// Gap: buildings of the city (the list [`CityPanelDto::built_building_ids`]). The list reads
/// `stores.buildings_by_city`, which is empty in the production state (`turn_war_inputs.rs:103`): the player has a
/// build queue (D6-29a), but the progress phase that finishes buildings comes in D6-17. An empty list then means
/// "a state with no construction", not "no buildings in the game", so the gap is explicit.
pub const GAP_BUDYNKI_BUDOWA: &str = "budynkiBudowa";

/// Wszystkie znane nazwy luk (kolejność jak w tabeli raportu). [`validate_city_panel`] odrzuca inne.
pub const KNOWN_CITY_PANEL_GAPS: [&str; 7] = [
    GAP_KOLEJKA_PRODUKCJI,
    GAP_PLONY_BILANS,
    GAP_ZYWNOSC_WZROST,
    GAP_POPULACJA_W_TURZE,
    GAP_KULTURA,
    GAP_RELIGIA,
    GAP_BUDYNKI_BUDOWA,
];

/// Treść panelu miasta (odpowiedź `GetCityPanel`, klucz `cityPanel`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CityPanelDto {
    /// Id miasta (`PlayableCity::id`).
    pub city_id: CityId,
    /// Właściciel miasta (web `city.ownerId`). Zawsze aktywny fotel człowieka (patrz most).
    pub owner_id: PlayerId,
    /// Nazwa miasta (web `city.name`).
    pub name: String,
    /// Heks miasta (web `city.q`, `city.r`).
    pub hex: HexCoord,
    /// Populacja ze stanu (web `city.population`). Patrz [`GAP_POPULACJA_W_TURZE`].
    pub population: f64,
    /// Zasięg okolicy miasta (web `cityRangeForPopulation(population)`, `okolica.ts:46`). Web liczy z niego dystans
    /// kamery przy otwartym panelu w `applyCityPanelWorldView` (`main.ts:6589-6598`, wywołanie w `main.ts:6596`).
    /// Liczy go `terrain::city_range_for_population` z parametrów `miasto-params.json`.
    pub range_radius: f64,
    /// Id zbudowanych budynków w kolejności stanu (web `getBuiltBuildingIds`, `main.ts:30814`:
    /// `cityBuilt.get(cityId) ?? []`). Brak wpisu w stanie = pusta lista. Patrz [`GAP_BUDYNKI_BUDOWA`]: sama lista
    /// jest stanem, nie pełnym stanem gry.
    pub built_building_ids: Vec<String>,
    /// Liczba jednostek w garnizonie miasta (web `gCount`, `cityPanel.ts:3490`, użycie `:3495`: `getUnitsAt(q, r).length`, czyli
    /// `unitsOnCityHexForLaw`, `armyMerge.ts:1207`): jednostki właściciela miasta na jego heksie, bez oblegających.
    /// Liczy ją `order_effects_lane::count_law_garrison_on_city_hex`.
    pub garrison_count: f64,
    /// Nazwy luk ([`GAP_KOLEJKA_PRODUKCJI`] … [`GAP_BUDYNKI_BUDOWA`]): części panelu, których ta odpowiedź nie daje
    /// jako wartości z gry. Pole z luką może być w DTO jako wartość stanu (populacja, lista budynków); pole bez
    /// wartości jest tylko nazwane (plony, żywność, kultura, religia, kolejka produkcji).
    /// Pusta = brak luk (wszystkie pola są policzone jak web i sprawdzone testem parytetu).
    pub gaps: Vec<String>,
}

// Wszystkie liczby są skończone (sprawdza [`validate_city_panel`]), więc równość jest całkowita.
impl Eq for CityPanelDto {}

/// Pole odpowiedzi panelu miasta łamie regułę (błąd [`validate_city_panel`]). Osobny typ, bo żaden wariant
/// [`crate::ViewError`] nie opisuje tych reguł (ujemna liczba, pusty id budynku, nieznana albo podwójna luka).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CityPanelInvalid {
    /// Ścieżka pola w JSON, np. `population` albo `builtBuildingIds[2]`.
    pub field: String,
    /// Reguła, którą pole łamie.
    pub reason: &'static str,
}

impl std::fmt::Display for CityPanelInvalid {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}: {}", self.field, self.reason)
    }
}

impl std::error::Error for CityPanelInvalid {}

/// Sprawdza odpowiedź panelu miasta: liczby są skończone i nieujemne, żaden id budynku nie jest pusty, a każda
/// nazwa luki jest znana ([`KNOWN_CITY_PANEL_GAPS`]) i występuje najwyżej raz.
///
/// # Errors
///
/// Zwraca [`CityPanelInvalid`] z pierwszym złamanym polem.
pub fn validate_city_panel(panel: &CityPanelDto) -> Result<(), CityPanelInvalid> {
    let invalid = |field: &str, reason: &'static str| CityPanelInvalid {
        field: field.to_owned(),
        reason,
    };
    if !panel.population.is_finite() {
        return Err(invalid("population", "not a finite number"));
    }
    if !panel.range_radius.is_finite() {
        return Err(invalid("rangeRadius", "not a finite number"));
    }
    if panel.population < 0.0 {
        return Err(invalid("population", "negative population"));
    }
    if panel.range_radius < 0.0 {
        return Err(invalid("rangeRadius", "negative range"));
    }
    if !panel.garrison_count.is_finite() {
        return Err(invalid("garrisonCount", "not a finite number"));
    }
    if panel.garrison_count < 0.0 {
        return Err(invalid("garrisonCount", "negative garrison count"));
    }
    for (index, id) in panel.built_building_ids.iter().enumerate() {
        if id.is_empty() {
            return Err(CityPanelInvalid {
                field: format!("builtBuildingIds[{index}]"),
                reason: "empty building id",
            });
        }
    }
    for (index, gap) in panel.gaps.iter().enumerate() {
        let field = format!("gaps[{index}]");
        if !KNOWN_CITY_PANEL_GAPS.contains(&gap.as_str()) {
            return Err(CityPanelInvalid {
                field,
                reason: "unknown gap name",
            });
        }
        if panel.gaps[..index].contains(gap) {
            return Err(CityPanelInvalid {
                field,
                reason: "gap listed twice",
            });
        }
    }
    Ok(())
}
