//! R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224: lista wydarzeń tury (web `collectTurnEventsUncached`,
//! `gra/src/main.ts:18843` @ pin `07d2fbd72`; życie wpisu `gra/src/game/event-lifetime.ts`; limit `trimWarEventLog`,
//! `main.ts:10630`).
//!
//! Ten moduł NIE ma drugiej kopii reguł: wpisy są czytane z dziennika `capture_events.war_event_log`, który pisze
//! `siege_capture_events::CaptureEventStore` (port 1:1 rejestratorów webu). Teksty, ikony i rodzaje kart pochodzą
//! z tego samego zapisu co dziś.
//!
//! Reguły odczytu, odpowiednik webowych:
//! * kolejność: najnowszy pierwszy, jak `unshift` w webie (kolejność dziennika);
//! * wygasanie: wpis żyje, gdy `turnCreated >= tura` (web `isEventLiveInTurn`, `event-lifetime.ts`); wpisy z wcześniejszych
//!   tur są pomijane. Web usuwa je na granicy tury (`expireEventsBeforeTurn`); w porcie stan jest zawsze w bieżącej turze,
//!   więc filtr przy odczycie daje ten sam wynik;
//! * limit: najwyżej [`WAR_EVENT_LOG_MAX_ENTRIES`] wpisów zdobyczy (web `trimSidePanelEventLog(warEventLog, 8, ...)`). Przy
//!   nierosnącym `turnCreated` (kolejność dodawania) filtr i limit dają ten sam wynik w obu kolejnościach. Web liczy do
//!   tego limitu także wpisy bez portu (`war-*`, `era-*`, `sea-peoples-*` itd.); port ich nie ma, więc przy nich wynik
//!   może się różnić od webu. To jest luka [`civ_view_model::GAP_LIMIT_WSPOLNY`] w `gaps`.
//!
//! Czego tu NIE ma, wymienia [`TurnEventsDto::gaps`]: pozostałe dzienniki, karty blokujące i wpisy zapisywane tylko przez
//! web (zob. stałe `GAP_*` w `civ_view_model::turn_events`). Tabela luk jest jedna: [`KNOWN_TURN_EVENTS_GAPS`].

use civ_view_model::{TurnEventDto, TurnEventsDto, KNOWN_TURN_EVENTS_GAPS};

use crate::domain::city_capture_apply::{PlayableCaptureEvents, PlayableSidePanelEvent};
use crate::domain::playable::PlayableState;
use crate::domain::siege_capture_events::WAR_EVENT_LOG_MAX_ENTRIES;

/// Odpowiedź `GetTurnEvents` dla stanu gry: wpisy aktywnego fotela i luki. Dziennik `warEventLog` jest jeden dla gry
/// (web nie filtruje go po właścicielu w `collectTurnEventsUncached`), więc każdy fotel dostaje tę samą listę.
#[must_use]
pub fn turn_events_dto(state: &PlayableState) -> TurnEventsDto {
    turn_events_from_captures(&state.capture_events, state.turn)
}

/// Lista wydarzeń z dziennika zdobyczy dla tury `turn`: wpisy żywe w tej turze, najnowszy pierwszy, najwyżej osiem.
#[must_use]
pub fn turn_events_from_captures(captures: &PlayableCaptureEvents, turn: u32) -> TurnEventsDto {
    let current_turn = i64::from(turn);
    TurnEventsDto {
        events: captures
            .war_event_log
            .iter()
            .filter(|event| event.turn_created >= current_turn)
            .take(WAR_EVENT_LOG_MAX_ENTRIES)
            .map(event_dto)
            .collect(),
        gaps: KNOWN_TURN_EVENTS_GAPS
            .iter()
            .map(|g| (*g).to_owned())
            .collect(),
    }
}

/// Wpis webowego `SidePanelEvent` z wpisu dziennika. Pusty podtytuł = web bez `subtitle` (pominięty w JSON);
/// `negative` tylko `true` (`false` jest pominięty, patrz [`TurnEventDto`]).
fn event_dto(event: &PlayableSidePanelEvent) -> TurnEventDto {
    TurnEventDto {
        id: event.id.clone(),
        icon: event.icon.clone(),
        title: event.title.clone(),
        subtitle: (!event.subtitle.is_empty()).then(|| event.subtitle.clone()),
        kind: event.kind.clone(),
        negative: event.negative.then_some(true),
        turn_created: event.turn_created,
    }
}
