//! R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224: lista cywilizacji dyplomacji dla aktywnego fotela (web
//! `buildPlayerDiploListEntries` + `diploListEntryFromRelation`, `gra/src/main.ts:8365` i `gra/src/ui/diploListHud.ts:500`
//! @ pin `07d2fbd72`; linie karty `formatDiploCivListLines`, `gra/src/game/diplomacy-display.ts:701`; partnerzy
//! `gra/src/game/diplomacy-pair-summary.ts`).
//!
//! DTO niesie LICZBY i IDENTYFIKATORY (id właścicieli, rodzaje traktatów, progi relacji). Teksty linii karty
//! (`Obywatele: …`, `Zaufanie: …`, etykiety tieru i traktatów) formatuje FRONT (`controller/diploList.ts`), tak jak web.
//! Pole, którego silnik nie zna, jest POMINIĘTE w JSON (nigdy zero ani pusty napis), a jego luka jest w `gaps`.
//!
//! Tabela „każde pole → linia weba → reguła → stan w porcie” jest w raporcie tematu (`10-operator-r1.md`).

use serde::{Deserialize, Serialize};

/// Luka: kontakty dyplomatyczne. Web `getDiplomaticContacts` (`main.ts:22523`) czyta zbiór odkrytych właścicieli.
/// Port nie ma odkrywania kontaktów w sesji (`ai_turn_core.rs`, `brake_inputs.rs`); lista czyta tylko klucz
/// `diplomaticallyDiscoveredOwners` z dziennika `war.opaque`. Brak klucza = pusta lista, nie „wszyscy znani”.
/// Web trzyma zbiór per człowiek (`diplomaticallyDiscoveredOwnersByHuman`, `main.ts:10024` i `main.ts:10058`); port
/// czyta JEDEN zbiór dla każdego fotela. Przy drugim fotelu człowieka lista pokazałaby kontakty pierwszego. Ujawnienie
/// latentne: port nie zapisuje tego klucza poza wojną (`turn_war_pipeline.rs:231` tylko czyta).
pub const GAP_KONTAKTY: &str = "kontaktyDyplomatyczne";
/// Luka: respekt w obie strony (web `respekt` = `objectiveRespektPctTowardEffective`, `theirRespekt` =
/// `computeRespekt(potęga_rozmówcy, potęga_gracza)`, `main.ts:8319-8360`). Port trzyma jedną wartość
/// `Relation::respect` dla pary (`domain/diplomacy.rs`), bez kierunku ani potęgi efektywnej. Pola nie ma w DTO.
pub const GAP_RESPEKT_KIERUNKOWY: &str = "respektKierunkowy";
/// Luka: etykieta kultury (web `civCultureLabelForKey(civKeyForOwner)`, `main.ts:8330`). Port nie liczy etykiety.
pub const GAP_ETYKIETA_KULTURY: &str = "etykietaKultury";
/// Luka: etykieta epoki właściciela (web `epochLabelForOwner`, `main.ts:8333`). Kandydat D3-30 (EPOKA-GRACZA-DTO).
pub const GAP_ETYKIETA_EPOKI: &str = "etykietaEpoki";
/// Luka: rekruci rozmówcy w jednostkach werbu (web `diploListRecruitUnitsForOwner`, `main.ts:8337`). Port nie liczy
/// puli werbu w tym kształcie; pola `rekruci` nie ma w DTO.
pub const GAP_REKRUCI: &str = "rekruciRozmowcy";
/// Luka: zapasowa paleta koloru (web `civColorHex`, `gra/src/game/civ-visual.ts:34-50`: `OWNER_COLORS_FALLBACK` i
/// `DEFAULT_CIV_COLOR_HEX` dla cywilizacji bez poprawnego `kolorHex`). Port podaje kolor tylko z poprawnego wpisu
/// civs.json; bez niego pole `kolorHex` jest pominięte, a paleta zapasowa nie jest portowana.
pub const GAP_KOLOR_ZAPASOWY: &str = "kolorZapasowy";
/// Luka: barbarzyńcy. Web `isActiveDiploOwner` (`main.ts:8303`) i `warPartnerIdsForOwner` (B1) wykluczają barbarzyńców
/// (`isBarbarian`). Port nie ma osobnego identyfikatora barbarzyńców w tej liście; barbarzyńca spoza `owner_labels` nie
/// trafia na listę, ale nie jest wykluczany regułą.
pub const GAP_BARBARZYNCY: &str = "barbarzyncy";
/// Luka: eliminacja. Web `eliminatedOwners` (`main.ts:8303`) nie jest portowany. Port nie wie, kto wyeliminowany,
/// więc zarejestrowany właściciel AI (plan startu) zostaje „aktywny” także po utracie miast, a niezarejestrowany jest
/// aktywny tylko z miastem albo jednostką. Web wyklucza wyeliminowanych zawsze.
pub const GAP_ELIMINACJA: &str = "eliminacjaWlascicieli";
/// Luka: karta „Twoje państwo” na górze listy (web `buildPlayerDiploSummary`, `main.ts:9440` i dalej). Nie ma jej w DTO.
pub const GAP_PODSUMOWANIE_GRACZA: &str = "podsumowanieGracza";
/// Luka: właściciel bez etykiety w cache `owner_labels` (web `ownerDiploLabel`, `main.ts:10500`). Taka cywilizacja
/// nie trafia na listę (brak nazwy do pokazania), a jej partnerzy nie są wymieniani.
pub const GAP_BRAK_ETYKIETY: &str = "brakEtykietyWlasciciela";
/// Luka: kolejność partnerów wojny. Web iteruje mapę relacji w kolejności wstawiania (`diplomacyRelations`, klucz
/// „a_b”); port iteruje `BTreeMap` rosnąco po parze. Zbiór jest ten sam, kolejność nazw może się różnić.
pub const GAP_KOLEJNOSC_PARTNEROW: &str = "kolejnoscPartnerow";
/// Luka: flaga miasta-państwa z per-miastowego `startCityState` (web `ownerCityStateOpts().cities`, definicja `main.ts:10388-10393`, wywołanie na liście `main.ts:8334`).
/// Web uznaje właściciela za miasto-państwo także wtedy, gdy któreś z jego miast ma `startCityState`. Port nie trzyma
/// tej flagi w stanie miasta (`PlayableCity`), więc `isCityState` wynika tylko z klastra (`simplifiedDiplomacyOwners`,
/// `typCityCopyOwners`). Właściciel rozpoznany tylko przez `startCityState` dostaje `isCityState` pominięte (= false).
pub const GAP_FLAGA_MIASTA_STARTOWA: &str = "flagaMiastaPanstwaStartowa";

/// Wszystkie znane nazwy luk listy dyplomacji, w kolejności tabeli raportu. [`validate_diplo_list`] wymaga dokładnie
/// tej listy w `gaps` (kolejność i zawartość), bo DTO zawsze podaje wszystkie luki swojego kształtu.
pub const KNOWN_DIPLO_LIST_GAPS: [&str; 12] = [
    GAP_KONTAKTY,
    GAP_RESPEKT_KIERUNKOWY,
    GAP_ETYKIETA_KULTURY,
    GAP_ETYKIETA_EPOKI,
    GAP_REKRUCI,
    GAP_KOLOR_ZAPASOWY,
    GAP_BARBARZYNCY,
    GAP_ELIMINACJA,
    GAP_PODSUMOWANIE_GRACZA,
    GAP_BRAK_ETYKIETY,
    GAP_KOLEJNOSC_PARTNEROW,
    GAP_FLAGA_MIASTA_STARTOWA,
];

/// Najwyższy poziom relacji wyświetlany na liście (web `relationTierDisplay`, `game/diplomacy.ts:1550`).
pub const DIPLO_LIST_MAX_TIER: u8 = 4;

/// Rodzaje traktatów, które front mapuje na etykiety (web `treatyDisplayLabel`, `diplomacy-display.ts:358`). Wartości
/// to nazwy wire z `TreatyKind` (`rodzaj`), nie etykiety.
pub const DIPLO_LIST_TREATY_KINDS: [&str; 9] = [
    "pakt_nieagresji",
    "sojusz_defensywny",
    "sojusz_pelny",
    "umowa_wymiany",
    "umowa_szlakow",
    "wasalizacja",
    "prawo_wojskowe_przemarszu",
    "otwarte_granice",
    "wspolna_walka_barbarzyncy",
];

fn is_false(value: &bool) -> bool {
    !*value
}

/// Wpis listy dyplomacji dla jednej cywilizacji (web `DiploListEntry` z `diploListEntryFromRelation`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct DiploListEntryDto {
    /// Id właściciela (web `DiploListEntry.id`, tam jako tekst `String(ownerId)`).
    pub owner_id: u64,
    /// Etykieta cywilizacji (web `ownerDiploLabel`, `main.ts:10500`); dla miasta-państwa z sufiksem.
    pub name: String,
    /// Poziom relacji 0–4 (web `relationTierDisplay`); 0 = wojna.
    pub tier: u8,
    /// Miasto-państwo klastra (web `isCityState`); pominięte, gdy `false`. Port nie zna flagi `startCityState` miast,
    /// więc miasto-państwo rozpoznane tylko po niej jest tu pominięte (zob. [`GAP_FLAGA_MIASTA_STARTOWA`]).
    #[serde(default, skip_serializing_if = "is_false")]
    pub is_city_state: bool,
    /// Zaufanie zaokrąglone do pełnej liczby i przycięte do 0–100 (web `zaufanie`, `main.ts:8326`).
    pub zaufanie: i64,
    /// Obywatele rozmówcy: suma ludności jego miast (web `theirPopulation`, `main.ts:8331`).
    pub population: u64,
    /// Liczba jednostek rozmówcy (web `theirArmyCount`, `main.ts:8332`).
    pub army_count: u64,
    /// Kolor cywilizacji (web `kolorHex` = `civColorHex`, `civ-visual.ts:34`), `#rrggbb`; pominięty, gdy civs.json nie
    /// ma poprawnego koloru (zob. [`GAP_KOLOR_ZAPASOWY`]).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub kolor_hex: Option<String>,
    /// Aktywne traktaty z gracza do rozmówcy, rodzaje wire, w kolejności `deals` (web `activeTreatyLabelsForPair`).
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub treaty_kinds: Vec<String>,
    /// Partnerzy wojny (web `wars` z `buildDiploPairSummaryData`). Zawiera id gracza, gdy to on jest partnerem.
    pub war_partner_ids: Vec<u64>,
    /// Partnerzy sojuszu (web `alliances`, `dealPartnerIdsForOwner(…, 'sojusz')`).
    pub alliance_partner_ids: Vec<u64>,
    /// Partnerzy handlu (web `deals`, `dealPartnerIdsForOwner(…, 'handel')`).
    pub trade_partner_ids: Vec<u64>,
}

/// Odpowiedź `GetDiploList` (klucz `diploList`): lista cywilizacji dla fotela `viewerOwnerId` i nazwy luk.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct DiploListDto {
    /// Id aktywnego fotela, dla którego policzono listę (web `ME()`); front rozpoznaje w partnerach „Ty”.
    pub viewer_owner_id: u64,
    /// Wpisy w kolejności id właściciela, rosnąco. Porządek webu (cywilizacje przed miastami-państwami, potem nazwa)
    /// jest po stronie frontu (`compareDiploListEntries`).
    pub entries: Vec<DiploListEntryDto>,
    /// Luki tej odpowiedzi: dokładnie [`KNOWN_DIPLO_LIST_GAPS`], w tej kolejności. Pole, którego
    /// luka dotyczy, nie jest w JSON; wartość zerowa nie zastępuje braku danych.
    pub gaps: Vec<String>,
}

/// Pole odpowiedzi listy dyplomacji łamie regułę (błąd [`validate_diplo_list`]).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DiploListInvalid {
    /// Ścieżka pola w JSON, np. `entries[1].tier` albo `gaps[2]`.
    pub field: String,
    /// Reguła, którą pole łamie.
    pub reason: &'static str,
}

impl std::fmt::Display for DiploListInvalid {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}: {}", self.field, self.reason)
    }
}

impl std::error::Error for DiploListInvalid {}

/// Sprawdza odpowiedź listy dyplomacji: id unikalne, nazwa niepusta, tier 0–4, zaufanie 0–100, rodzaje traktatów
/// ze znanego zbioru, partnerzy bez powtórzeń, a `gaps` to dokładnie [`KNOWN_DIPLO_LIST_GAPS`] w tej kolejności.
///
/// # Errors
///
/// Zwraca [`DiploListInvalid`] z pierwszym złamanym polem.
pub fn validate_diplo_list(list: &DiploListDto) -> Result<(), DiploListInvalid> {
    for (index, entry) in list.entries.iter().enumerate() {
        let invalid = |field: &str, reason: &'static str| DiploListInvalid {
            field: format!("entries[{index}].{field}"),
            reason,
        };
        if list.entries[..index]
            .iter()
            .any(|other| other.owner_id == entry.owner_id)
        {
            return Err(invalid("ownerId", "owner listed twice"));
        }
        if entry.name.is_empty() {
            return Err(invalid("name", "empty name"));
        }
        if let Some(kolor) = &entry.kolor_hex {
            let hex = kolor.strip_prefix('#').unwrap_or("");
            if hex.len() != 6 || !hex.bytes().all(|b| b.is_ascii_hexdigit()) {
                return Err(invalid("kolorHex", "colour is not #rrggbb"));
            }
        }
        if entry.tier > DIPLO_LIST_MAX_TIER {
            return Err(invalid("tier", "tier above 4"));
        }
        if !(0..=100).contains(&entry.zaufanie) {
            return Err(invalid("zaufanie", "trust outside 0-100"));
        }
        if entry
            .treaty_kinds
            .iter()
            .any(|kind| !DIPLO_LIST_TREATY_KINDS.contains(&kind.as_str()))
        {
            return Err(invalid("treatyKinds", "unknown treaty kind"));
        }
        for (field, ids) in [
            ("warPartnerIds", &entry.war_partner_ids),
            ("alliancePartnerIds", &entry.alliance_partner_ids),
            ("tradePartnerIds", &entry.trade_partner_ids),
        ] {
            if ids.iter().enumerate().any(|(i, id)| ids[..i].contains(id)) {
                return Err(invalid(field, "partner listed twice"));
            }
        }
    }
    let expected: Vec<&str> = KNOWN_DIPLO_LIST_GAPS.to_vec();
    let actual: Vec<&str> = list.gaps.iter().map(String::as_str).collect();
    if actual != expected {
        return Err(DiploListInvalid {
            field: "gaps".to_owned(),
            reason: "gaps must be the known list in order",
        });
    }
    Ok(())
}
