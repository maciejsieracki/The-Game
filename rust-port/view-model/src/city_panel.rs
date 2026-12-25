//! R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: dane panelu miasta gracza (web `showCityPanel`,
//! `gra/src/ui/cityPanel.ts:12538` @ pin `07d2fbd72`; otwarcie z mapy: `openCityPanelForPlayer`, `main.ts:7195`).
//!
//! Pola w JSON (camelCase). Wartości liczy silnik (`civ_engine::domain::city_panel`). Dane, których stan silnika
//! nie niesie albo których parytetu z webem nie sprawdzono, NIE są podawane jako zero ani wartość domyślna: ich
//! nazwy są w [`CityPanelDto::gaps`]. Nie wolno czytać brakującej części jak wartości autorytatywnej.

use crate::ids::{CityId, HexCoord, PlayerId};
use serde::{Deserialize, Serialize};

/// Luka: kolejka produkcji gracza (web `getProduction`, `cityPanel.ts:347`). Stan niesie, podłączenie: D3-31.
/// Kolejka miasta gracza jest w `PlayableState::city_prod_by_city`, zmieniają ją komendy `EnqueueCityProduction`,
/// `RemoveCityProduction`, `PromoteCityProduction` i `SetCityProductionPaused` (D6-29a); panel jej jeszcze nie podaje.
pub const GAP_KOLEJKA_PRODUKCJI: &str = "kolejkaProdukcji";
/// Luka: bilans plonów miasta (Praca, Pieniądz, Nauka, Kultura, Żywność; web `computeView`, `cityPanel.ts:1283`,
/// które woła `cityYieldPerTurn`, `economy.ts:832`). Funkcja `resolve_worked_tiles` (`domain/okolica/auto.rs:63`)
/// jest publiczna, więc nie ona blokuje rachunek. Brakuje wejść, których `PlayableState` nie niesie: epoki właściciela
/// dla plonu kafelka (`hex_tile_yield(..., owner_era)`, `turn_economy_loop.rs:405`; `PlayableState` nie ma epoki per
/// właściciel, `turn_war_inputs.rs:100`, `KNOWN_GAPS`), węzłów terytorium (`territory_nodes_of(cities)`,
/// `turn_economy_loop.rs:489`, budowane z modelu `City` tury) oraz ustawień okolicy miasta (tryb, fokus i ręczne
/// przypisanie pól, `okolica_city_of`, `turn_economy_territory.rs:77`; `PlayableCity` ich nie ma, `playable.rs:733-748`).
/// Dalej: pracujące kafelki (web `cityWorkedTilesForEconomy`, `turn-economy.ts:633`), podział handlu i pracy miasta
/// (`toEconomyCity`, `turn-economy.ts:1009`), mnożniki Porządku (`cfg.getOrderYieldMults`, `cityPanel.ts:1362`), premie
/// tras i ręczna praca (`ctx.premiaHandluTrasHandlowych`, `ctx.additionalTax`), badania właściciela
/// (`researched_techs_by_owner`, pusty w produkcyjnym stanie, `turn_war_inputs.rs:103`), dostęp do złota
/// (`cityPanel.ts:1327`) i administrator miasta (`cityPanel.ts:1333`). Kopia `city_worked_hexes`
/// (`turn_economy_loop.rs:382`) powtarza prywatną funkcję `turn_economy_territory.rs:247`; to nie jest przyczyna luki.
/// Żadna wartość plonów nie jest podawana.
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
/// Luka: skumulowana kultura miasta (web `kulturaSkumulowana`, pole budowane z `c.kultura` w `main.ts:2751`,
/// pin `07d2fbd72`; tej nazwy nie ma w `cityPanel.ts`). Funkcja karty Kultury w panelu: `buildKulturaDetailCard`,
/// `cityPanel.ts:4018` (pin `07d2fbd72`).
/// `PlayableCity::culture` istnieje w stanie, ale nie rośnie między turami (`playable.rs:747`, brak fazy Economy).
/// Ta sama reguła co przy [`GAP_POPULACJA_W_TURZE`]: nazwa luki jest w `gaps`. Różnica leży w zakresie zlecenia,
/// nie w stanie: populacja jest wymagana i jest źródłem zasięgu, kultura nie jest wymagana, więc nie jest podawana
/// nawet z luką. Podanie jej z luką (jak populacji) wymagałoby nowego pola kontraktu, czyli innego tematu.
pub const GAP_KULTURA: &str = "kultura";
/// Luka: religia miasta (web `getReligionState`, `main.ts:8924`, pola panelu `cityPanel.ts:4145-4150`). Składy
/// wyznań są w `stores.religion_by_city` (`playable.rs:1366`), który w produkcyjnym stanie jest pusty
/// (`turn_war_inputs.rs:103`), a przyrost wiernych (web `przyrostWiernych` z `getReligionState`, `main.ts:8924`, `cityPanel.ts:1822`) nie jest
/// w stanie. Bez tego nie ma zgodnego stanu religii miasta.
pub const GAP_RELIGIA: &str = "religia";
/// Luka: budynki miasta (lista [`CityPanelDto::built_building_ids`]). Lista czyta `stores.buildings_by_city`, który
/// w produkcyjnym stanie jest pusty (`turn_war_inputs.rs:103`): gracz ma kolejkę budowy (D6-29a), ale faza postępu,
/// która kończy budynki, powstaje w D6-17. Pusta lista znaczy wtedy "stan bez budowy", a nie "brak budynków w grze", więc luka jest jawna.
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
