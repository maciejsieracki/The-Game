//! R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: dane panelu miasta gracza (web `showCityPanel`,
//! `gra/src/ui/cityPanel.ts:12538` @ pin `07d2fbd72`; otwarcie z mapy: `openCityPanelForPlayer`, `main.ts:7195`).
//!
//! Pola w JSON (camelCase). Wartości liczy silnik (`civ_engine::domain::city_panel`). Dane, których stan silnika
//! nie niesie albo których parytetu z webem nie sprawdzono, NIE są podawane jako zero ani wartość domyślna: ich
//! nazwy są w [`CityPanelDto::gaps`]. Nie wolno czytać brakującej części jak wartości autorytatywnej.

use crate::ids::{CityId, HexCoord, PlayerId};
use serde::{Deserialize, Serialize};

/// Luka: kolejka produkcji gracza (web `getProduction`, `cityPanel.ts:340`). Stan silnika nie ma kolejki
/// produkcji miasta gracza; kolejka powstaje w D6-29 (porządek miast w D6-34).
pub const GAP_KOLEJKA_PRODUKCJI: &str = "kolejkaProdukcji";
/// Luka: bilans plonów miasta (Praca, Pieniądz, Nauka, Kultura, Żywność; web `computeView`,
/// `cityPanel.ts:1283`). Funkcje portu liczące plony nie są sprawdzone z wejściami panelu (pracujące kafelki,
/// racje, mnożniki Porządku), więc żadna wartość plonów nie jest podawana.
pub const GAP_PLONY_BILANS: &str = "plonyBilans";
/// Luka: bilans żywności netto (`bilansLokalny`, `cityPanel.ts:1400`) i wzrost ludności (`cityPanel.ts:1736`).
/// Zależą od tej samej nieprzeniesionej części co [`GAP_PLONY_BILANS`] oraz od postępu wzrostu, którego
/// stan miasta nie niesie.
pub const GAP_ZYWNOSC_WZROST: &str = "zywnoscIWzrost";
/// Luka: populacja w stanie jest wartością z ostatniej zapisanej chwili. `PlayableState` nie symuluje fazy
/// Economy, więc populacja nie rośnie między turami (`PlayableCity::population`, znana luka). Wartość
/// [`CityPanelDto::population`] jest więc wartością stanu, nie wzrostem na żywo.
pub const GAP_POPULACJA_W_TURZE: &str = "populacjaWTurze";
/// Luka: skumulowana kultura miasta (web `kultura_skumulowana`, sekcja Kultura, `cityPanel.ts:4018`).
/// `PlayableCity::culture` istnieje w stanie, ale nie rośnie między turami (znana luka), więc nie jest podawana.
pub const GAP_KULTURA: &str = "kultura";
/// Luka: stan religii miasta (web `getReligionState`, `cityPanel.ts:410`, `computeOrderStateLocal`,
/// `cityPanel.ts:3286`). Silnik nie niesie tego stanu w formie, z której wynik byłby zgodny z webem.
pub const GAP_RELIGIA: &str = "religia";
/// Luka: garnizon (web `getUnitsAt` i liczba `gCount`, `cityPanel.ts:350` i `:3495`). Parytet liczby jednostek
/// w garnizonie nie jest sprawdzony, więc nie jest podawany.
pub const GAP_GARNIZON: &str = "garnizon";

/// Wszystkie znane nazwy luk (kolejność jak w tabeli raportu). [`validate_city_panel`] odrzuca inne.
pub const KNOWN_CITY_PANEL_GAPS: [&str; 7] = [
    GAP_KOLEJKA_PRODUKCJI,
    GAP_PLONY_BILANS,
    GAP_ZYWNOSC_WZROST,
    GAP_POPULACJA_W_TURZE,
    GAP_KULTURA,
    GAP_RELIGIA,
    GAP_GARNIZON,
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
    /// `cityBuilt.get(cityId) ?? []`). Pusta lista = brak budynków (nie luka).
    pub built_building_ids: Vec<String>,
    /// Nazwy luk ([`GAP_KOLEJKA_PRODUKCJI`] … [`GAP_GARNIZON`]): dane panelu, których ta odpowiedź NIE podaje.
    /// Pusta = brak luk (wszystkie pola powyżej są policzone i sprawdzone).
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
