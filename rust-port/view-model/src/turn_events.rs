//! R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224: lista wydarzeń tury (web `collectTurnEventsUncached`,
//! `gra/src/main.ts:18843` @ pin `07d2fbd72`; typ wpisu `SidePanelEvent`, `gra/src/ui/sidePanelHud.ts:35-86`).
//!
//! Wpisy pochodzą z dziennika `warEventLog` silnika (karty `capture-*` i `elim-cs-*`). Każdy inny dziennik i każda
//! karta blokująca, które web dokłada w `collectTurnEventsUncached`, jest w [`TurnEventsDto::gaps`] pod własną nazwą.
//! Pole wpisu, którego silnik nie niesie, jest POMINIĘTE w JSON (nigdy zero ani pusty napis), a jego luka jest w `gaps`.
//!
//! Wartości liczy silnik (`civ_engine::domain::turn_events_view`). Kolejność listy = kolejność dziennika (najnowszy
//! pierwszy, jak `unshift` w webie).

use serde::{Deserialize, Serialize};

/// Luka: dziennik racji automatycznych (web `rationAutoEventLog`, `main.ts:18854`). Silnik go nie zapisuje.
pub const GAP_DZIENNIK_RACJI: &str = "dziennikRacjiAuto";
/// Luka: dziennik wiosek (web `villageEventLog`, `main.ts:18856`). Silnik go nie zapisuje.
pub const GAP_DZIENNIK_WIOSEK: &str = "dziennikWiosek";
/// Luka: dziennik szlaków handlowych (web `tradeRouteEventLog`, `main.ts:18857`). Silnik go nie zapisuje.
pub const GAP_DZIENNIK_SZLAKOW: &str = "dziennikSzlakowHandlowych";
/// Luka: dziennik przemarszów (web `borderMarchEventLog`, `main.ts:18858`). Silnik go nie zapisuje.
pub const GAP_DZIENNIK_PRZEMARSZOW: &str = "dziennikPrzemarszow";
/// Luka: wpis zmiany epoki `era-<tura>-<epoka>` w `warEventLog` (web `notifyPlayerEraChangeIfAdvanced`,
/// `main.ts:17343`). Silnik nie zapisuje tego wpisu.
pub const GAP_ZMIANA_EPOKI: &str = "zmianaEpoki";
/// Luka: wpis „Epoka Ludów Morza” `sea-peoples-epoch-t<tura>` w `warEventLog` (web `main.ts:43122-43130`, kind `enemy`,
/// `negative: true`; zapis `warEventLog.unshift(stampEventTurn(...))` jednorazowo, gdy działa boost Ludów Morza przy
/// erze gracza 2 (flaga `seaPeoplesNoticeShown`)). Silnik nie zapisuje tego wpisu ani nie ma reguły jego powstawania.
pub const GAP_EPOKA_LUDOW_MORZA: &str = "epokaLudowMorza";
/// Luka: wpis wypowiedzenia wojny `war-<tura>-<deklarujący>-<cel>` w `warEventLog` (web `recordWarDeclarationEvent`,
/// `main.ts:10758`). Silnik nie zapisuje tego wpisu.
pub const GAP_WYPOWIEDZENIE_WOJNY: &str = "wypowiedzenieWojny";
/// Luka: wpisy administratora miasta `city-admin-*` w `warEventLog` (web `noteAdministratorChange`, `main.ts:10160`,
/// migracja autobudowy `main.ts:47174`). Silnik nie zapisuje tych wpisów.
pub const GAP_ADMINISTRATOR_MIASTA: &str = "administratorMiasta";
/// Luka: wpis „Doświadczeni wojownicy” w `warEventLog` (web `VETERAN_ENEMY_EDU_EVENT_ID`, `main.ts:13562`).
/// Silnik nie zapisuje tego wpisu.
pub const GAP_DOSWIADCZENI_WOJOWNICY: &str = "doswiadczeniWojownicy";
/// Luka: wpis „Trasa wstrzymana” `march-stop-<jednostka>-<tura>` w `warEventLog` (web `noteMarchStop`, `main.ts:31442`).
/// Stan ma zatrzymania (`march_stop_notified`, `march_stop_detail`), ale nie ma zapisu wpisu dziennika ani reguły
/// jego tworzenia; wpis nie jest wyprowadzany z tych pól, bo web zapisuje go w chwili rejestracji zatrzymania.
pub const GAP_ZATRZYMANIE_MARSZU: &str = "zatrzymanieMarszu";
/// Luka: wpis „Zbadano” `tech-done-<tura>-<technologia>` w `warEventLog` (web `main.ts:39054`, kind `science`).
/// Silnik nie zapisuje tego wpisu.
pub const GAP_ZBADANA_TECHNOLOGIA: &str = "zbadanaTechnologia";
/// Luka: odłożone skutki końca tury (web `shouldDeferEotEvents(endTurnInProgress)`, `main.ts:18850`; `eot-hint-*`
/// i scalanie kart `kind:'info'`, `eot-event-defer.ts`). W fazie końca tury web zwraca PUSTĄ listę dla pięciu dzienników:
/// racji, `warEventLog` (w tym `eot-hint-*` i zdobycia), wiosek, szlaków i przemarszów. Karty z samego stanu (`revolt-*`,
/// `prod-empty-*`, dyplomacja) są dokładane także wtedy. Silnik nie ma fazy końca tury ani odkładania, więc w tej fazie
/// pokazuje wpisy, których web nie pokazuje.
pub const GAP_ODLOZONE_EOT: &str = "odlozoneEot";
/// Luka: karta „KRYTYCZNE” ostrzeżenia buntu `revolt-warn-*` (web `main.ts:18865`, z `cityOrderState`). Stan silnika
/// nie niesie ostrzeżenia buntu w `PlayableState`, więc karty nie ma.
pub const GAP_OSTRZEZENIE_BUNTU: &str = "ostrzezenieBuntu";
/// Luka: karta buntu miasta `revolt-*` (web `main.ts:18875`, z `cityOrderState.bunt`). Stan silnika nie niesie buntu
/// w `PlayableState`, więc karty nie ma.
pub const GAP_BUNT_MIASTA: &str = "buntMiasta";
/// Luka: karta pustej kolejki produkcji `prod-empty-*` (web `main.ts:18890`). Stan niesie kolejkę
/// (`city_prod_by_city`), ale brak reguły `cityHasActionableProduction` (`main.ts:18615`: dostępność budynków i
/// jednostek, `cityHasAffordableBuildingEnqueue`, `cityHasAffordableUnitRecruitment`) i pamięci odrzucenia karty
/// (`prodEmptyDismissFp`, `productionOptionsFingerprint`), więc karty nie wyprowadzam.
pub const GAP_PUSTA_PRODUKCJA: &str = "pustaProdukcja";
/// Luka: skrzynka dyplomacji `pendingDiplomacyInbox` (web `main.ts:18900`). Stan niesie surowe wpisy
/// (`war.opaque["pendingDiplomacyInbox"]`: id, ownerId, cmdType, reason), ale brak typowanego odczytu i portu
/// tytułu karty (`diploPendingTitle`); kandydat D3-28 (DYPLOMACJA-LISTA-DTO).
pub const GAP_SKRZYNKA_DYPLOMACJI: &str = "skrzynkaDyplomacji";
/// Luka: stół negocjacyjny `negotiationTable` (web `main.ts:18914`). Stan niesie klucz tylko jako surowe meta
/// (`DIPLOMACY_RAW_META_KEYS`), bez typu i bez portu podsumowania karty (`negotiationSummary`); kandydat D3-28.
pub const GAP_STOL_NEGOCJACYJNY: &str = "stolNegocjacyjny";
/// Luka: ukrycia kart przyciskiem ✕ (web `handleSidePanelEventDismiss`, `main.ts:26370-26420`, oraz miękkie
/// `dismissedSidePanelEventIds`, `main.ts:18926`). Web usuwa TRWALE z `warEventLog` wpisy `war-*`, `elim-cs-*`, `capture-*`,
/// `tech-done-*` oraz `era-*` i `eot-hint-*` (przez `dismissEotOrEraWarLogEntry`); pozostałe karty (np. `revolt-*`,
/// `prod-empty-*`) ukrywa miękko, do końca tury. Silnik nie zapisuje ani jednego, ani drugiego ukrycia.
pub const GAP_UKRYTE_WPISY: &str = "ukryteWpisy";
/// Luka: podpowiedzi przydziału farmy (web `applyFarmAssignHints`, `main.ts:18846`; jedyne źródło akcji
/// `centerCamera`, `farm-assign-hint.ts:234`). Silnik nie ma podpowiedzi farmy.
pub const GAP_PODPOWIEDZI_FARMY: &str = "podpowiedziFarmy";
/// Luka: pola wpisu, których silnik nie zapisuje: `blocking`, `origin`, `hex`, `cityId`, `ownerId`, `action`,
/// `important`. Zapisy wpisów dziennika zdobycia i eliminacji w webie (`main.ts:10591`, `main.ts:10707`) ustawiają
/// tylko `id`, `icon`, `title`, `subtitle`, `kind`, `negative`, `turnCreated`, więc pól z luką nie ma czego przenosić.
pub const GAP_POLA_WPISU: &str = "polaWpisu";
/// Luka: wspólny limit `warEventLog` (web `trimWarEventLog`, `main.ts:10630`: `trimSidePanelEventLog(warEventLog, 8, …)`).
/// Web przycina CAŁY dziennik do ośmiu wpisów przy każdym zapisie, także wpisami bez portu (`war-*`, `era-*`,
/// `city-admin-*`, `tech-done-*`, `sea-peoples-*`, `march-stop-*`, `edu-veteran-*`), więc taki wpis może wypchnąć kartę
/// zdobyczy, którą web jeszcze pokazuje. Port przycina tylko dziennik zdobyczy, więc lista przy tych wpisach może różnić
/// się od webu (dłuższa albo z inną kartą na końcu).
pub const GAP_LIMIT_WSPOLNY: &str = "limitWspolnyDziennika";

/// Wszystkie znane nazwy luk, w kolejności tabeli raportu. [`validate_turn_events`] odrzuca inne.
pub const KNOWN_TURN_EVENTS_GAPS: [&str; 21] = [
    GAP_DZIENNIK_RACJI,
    GAP_DZIENNIK_WIOSEK,
    GAP_DZIENNIK_SZLAKOW,
    GAP_DZIENNIK_PRZEMARSZOW,
    GAP_ZMIANA_EPOKI,
    GAP_EPOKA_LUDOW_MORZA,
    GAP_WYPOWIEDZENIE_WOJNY,
    GAP_ADMINISTRATOR_MIASTA,
    GAP_DOSWIADCZENI_WOJOWNICY,
    GAP_ZATRZYMANIE_MARSZU,
    GAP_ZBADANA_TECHNOLOGIA,
    GAP_ODLOZONE_EOT,
    GAP_OSTRZEZENIE_BUNTU,
    GAP_BUNT_MIASTA,
    GAP_PUSTA_PRODUKCJA,
    GAP_SKRZYNKA_DYPLOMACJI,
    GAP_STOL_NEGOCJACYJNY,
    GAP_UKRYTE_WPISY,
    GAP_PODPOWIEDZI_FARMY,
    GAP_POLA_WPISU,
    GAP_LIMIT_WSPOLNY,
];

/// Rodzaje karty z webowego `SidePanelEventKind` (`sidePanelHud.ts:35`).
pub const TURN_EVENT_KINDS: [&str; 7] = [
    "science", "culture", "city", "unit", "enemy", "info", "diplo",
];

/// Wpis listy wydarzeń tury (web `SidePanelEvent`, tylko pola, które silnik niesie).
///
/// `subtitle` jest pominięty, gdy web nie podaje podtytułu (silnik zapisuje pusty napis). `negative` jest pominięty,
/// gdy karta nie jest negatywna; wartość `false` nie jest zapisywana (web: pole nieobecne albo `false`, renderer czyta
/// je jako fałsz).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct TurnEventDto {
    /// Id karty (web `SidePanelEvent.id`, np. `capture-<tura>-<miasto>-<stary>-<nowy>`, `elim-cs-<tura>-<właściciel>`).
    pub id: String,
    /// Ikona karty (web `SidePanelEvent.icon`).
    pub icon: String,
    /// Tytuł karty (web `SidePanelEvent.title`); pusty napis = karta bez własnego tytułu, jak w webie.
    pub title: String,
    /// Podtytuł (web `SidePanelEvent.subtitle`); pominięty, gdy brak.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub subtitle: Option<String>,
    /// Rodzaj karty (web `SidePanelEventKind`), jedna z [`TURN_EVENT_KINDS`].
    pub kind: String,
    /// Czerwony styl (web `SidePanelEvent.negative`); tylko `true`, pominięte w pozostałych przypadkach.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub negative: Option<bool>,
    /// Tura gracza, w której wpis powstał (web `SidePanelEvent.turnCreated`).
    pub turn_created: i64,
}

/// Odpowiedź `GetTurnEvents` (klucz `turnEvents`): wpisy tury aktywnego fotela i nazwy luk.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct TurnEventsDto {
    /// Wpisy w kolejności dziennika: najnowszy pierwszy. Wpisy z tur wcześniejszych niż bieżąca są już odrzucone
    /// (web `expireEventsBeforeTurn`, `event-lifetime.ts`); najwyżej osiem wpisów zdobyczy. Limit web (`trimWarEventLog`)
    /// liczy też wpisy bez portu, więc przy nich lista może się różnić; to nazwa [`GAP_LIMIT_WSPOLNY`] w `gaps`.
    pub events: Vec<TurnEventDto>,
    /// Luki tej odpowiedzi ([`KNOWN_TURN_EVENTS_GAPS`], kolejność tabeli raportu). Źródło z luką nie ma wpisów w `events`
    /// i nie jest czytane jak pusta lista.
    pub gaps: Vec<String>,
}

/// Pole odpowiedzi listy wydarzeń łamie regułę (błąd [`validate_turn_events`]).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TurnEventsInvalid {
    /// Ścieżka pola w JSON, np. `events[2].kind` albo `gaps[1]`.
    pub field: String,
    /// Reguła, którą pole łamie.
    pub reason: &'static str,
}

impl std::fmt::Display for TurnEventsInvalid {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}: {}", self.field, self.reason)
    }
}

impl std::error::Error for TurnEventsInvalid {}

/// Sprawdza odpowiedź listy wydarzeń: każdy wpis ma id i rodzaj z [`TURN_EVENT_KINDS`], tura nie jest ujemna,
/// `negative` nie jest `false` (to zapis pominięcia), a każda luka jest znana i występuje najwyżej raz.
///
/// # Errors
///
/// Zwraca [`TurnEventsInvalid`] z pierwszym złamanym polem.
pub fn validate_turn_events(turn_events: &TurnEventsDto) -> Result<(), TurnEventsInvalid> {
    for (index, event) in turn_events.events.iter().enumerate() {
        let invalid = |field: &str, reason: &'static str| TurnEventsInvalid {
            field: format!("events[{index}].{field}"),
            reason,
        };
        if event.id.is_empty() {
            return Err(invalid("id", "empty event id"));
        }
        if !TURN_EVENT_KINDS.contains(&event.kind.as_str()) {
            return Err(invalid("kind", "unknown event kind"));
        }
        if event.turn_created < 0 {
            return Err(invalid("turnCreated", "negative turn"));
        }
        if event.negative == Some(false) {
            return Err(invalid("negative", "false is written as an omitted field"));
        }
    }
    for (index, gap) in turn_events.gaps.iter().enumerate() {
        let field = format!("gaps[{index}]");
        if !KNOWN_TURN_EVENTS_GAPS.contains(&gap.as_str()) {
            return Err(TurnEventsInvalid {
                field,
                reason: "unknown gap name",
            });
        }
        if turn_events.gaps[..index].contains(gap) {
            return Err(TurnEventsInvalid {
                field,
                reason: "gap listed twice",
            });
        }
    }
    Ok(())
}
