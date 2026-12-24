//! R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224: zgodnosc listy wydarzen tury z webem (`collectTurnEventsUncached`,
//! `gra/src/main.ts:18843` @ pin `07d2fbd72`; wygasanie `gra/src/game/event-lifetime.ts`; limit
//! `trimSidePanelEventLog`, `gra/src/game/retained-side-panel-events.ts`).
//!
//! Oczekiwane id to WYJSCIE KODU WEBA: `expireEventsBeforeTurn` i `trimSidePanelEventLog` wykonane w Node z pinu
//! (generator w repo: `node rust-port/engine/tests/turn_events_gen_web_vectors.mjs`, pole `cases`). Tabela `WEB_CASES`
//! jest przepisana z tego wyjscia; zadna liczba ani id nie zostalo wpisane recznie.

use civ_engine::domain::city_capture_apply::{PlayableCaptureEvents, PlayableSidePanelEvent};
use civ_engine::domain::turn_events_view::turn_events_from_captures;
use civ_view_model::{validate_turn_events, GAP_LIMIT_WSPOLNY, KNOWN_TURN_EVENTS_GAPS};

/// Przypadek z webu: `writes` to zapisy w kolejności chronologicznej (najstarszy pierwszy), `web_live_ids` to wynik
/// webu po tych zapisach i granicy tury `current_turn`, najnowszy pierwszy.
struct WebCase {
    name: &'static str,
    current_turn: u32,
    writes: &'static [(&'static str, i64)],
    web_live_ids: &'static [&'static str],
}

/// Wektory z `turn_events_gen_web_vectors.mjs`, pin `07d2fbd72`.
const WEB_CASES: &[WebCase] = &[
    WebCase {
        name: "pusta-lista",
        current_turn: 5,
        writes: &[],
        web_live_ids: &[],
    },
    WebCase {
        name: "dwie-tury",
        current_turn: 5,
        writes: &[
            ("era-3-2", 3),
            ("war-4-1-2", 4),
            ("capture-5-7-1-2", 5),
            ("elim-cs-5-2", 5),
        ],
        web_live_ids: &["elim-cs-5-2", "capture-5-7-1-2"],
    },
    WebCase {
        name: "limit-osmiu-jednej-tury",
        current_turn: 5,
        writes: &[
            ("capture-5-0-1-2", 5),
            ("capture-5-1-1-2", 5),
            ("capture-5-2-1-2", 5),
            ("capture-5-3-1-2", 5),
            ("capture-5-4-1-2", 5),
            ("capture-5-5-1-2", 5),
            ("capture-5-6-1-2", 5),
            ("capture-5-7-1-2", 5),
            ("capture-5-8-1-2", 5),
            ("capture-5-9-1-2", 5),
        ],
        web_live_ids: &[
            "capture-5-9-1-2",
            "capture-5-8-1-2",
            "capture-5-7-1-2",
            "capture-5-6-1-2",
            "capture-5-5-1-2",
            "capture-5-4-1-2",
            "capture-5-3-1-2",
            "capture-5-2-1-2",
        ],
    },
    WebCase {
        name: "dwie-tury-i-limit",
        current_turn: 5,
        writes: &[
            ("war-4-0-2", 4),
            ("war-4-1-2", 4),
            ("war-4-2-2", 4),
            ("war-4-3-2", 4),
            ("war-4-4-2", 4),
            ("war-4-5-2", 4),
            ("capture-5-0-1-2", 5),
            ("capture-5-1-1-2", 5),
            ("capture-5-2-1-2", 5),
            ("capture-5-3-1-2", 5),
            ("capture-5-4-1-2", 5),
            ("capture-5-5-1-2", 5),
        ],
        web_live_ids: &[
            "capture-5-5-1-2",
            "capture-5-4-1-2",
            "capture-5-3-1-2",
            "capture-5-2-1-2",
            "capture-5-1-1-2",
            "capture-5-0-1-2",
        ],
    },
    WebCase {
        name: "wszystkie-przeterminowane",
        current_turn: 5,
        writes: &[("era-1-1", 1), ("war-2-1-2", 2)],
        web_live_ids: &[],
    },
    WebCase {
        name: "wpis-z-przyszlej-tury-zyje",
        current_turn: 5,
        writes: &[("war-4-1-2", 4), ("capture-6-7-1-2", 6)],
        web_live_ids: &["capture-6-7-1-2"],
    },
];

/// Dziennik silnika po tych zapisach: najnowszy pierwszy, BEZ przycinania (limit robi odczyt, nie zapis).
fn captures_from_writes(writes: &[(&str, i64)]) -> PlayableCaptureEvents {
    let war_event_log = writes
        .iter()
        .rev()
        .map(|(id, turn)| PlayableSidePanelEvent {
            id: (*id).to_owned(),
            icon: "\u{1F3F0}".to_owned(),
            title: format!("Karta {id}"),
            subtitle: "Podtytuł".to_owned(),
            kind: "city".to_owned(),
            negative: false,
            turn_created: *turn,
        })
        .collect();
    PlayableCaptureEvents {
        war_event_log,
        ..Default::default()
    }
}

#[test]
fn turn_events_match_the_web_on_every_vector() {
    for case in WEB_CASES {
        let dto = turn_events_from_captures(&captures_from_writes(case.writes), case.current_turn);
        let ids: Vec<&str> = dto.events.iter().map(|e| e.id.as_str()).collect();
        assert_eq!(ids, case.web_live_ids, "case {}", case.name);
    }
}

#[test]
fn every_answer_names_every_gap_in_table_order_even_the_empty_one() {
    for case in WEB_CASES {
        let dto = turn_events_from_captures(&captures_from_writes(case.writes), case.current_turn);
        assert_eq!(
            dto.gaps,
            KNOWN_TURN_EVENTS_GAPS
                .iter()
                .map(|g| (*g).to_owned())
                .collect::<Vec<_>>(),
            "case {}: an empty list is not proof of anything without its gaps",
            case.name
        );
        assert_eq!(dto.gaps.len(), 21);
    }
}

/// Limit 8 liczy web także wpisy bez portu, więc port nie może go podać jako pełnego: luka jest nazwana i zawsze obecna.
#[test]
fn the_shared_limit_is_always_named_as_a_gap() {
    assert!(
        KNOWN_TURN_EVENTS_GAPS.contains(&GAP_LIMIT_WSPOLNY),
        "gap {GAP_LIMIT_WSPOLNY} is in the table"
    );
    for case in WEB_CASES {
        let dto = turn_events_from_captures(&captures_from_writes(case.writes), case.current_turn);
        assert!(
            dto.gaps.iter().any(|g| g == GAP_LIMIT_WSPOLNY),
            "case {}: the answer names the shared limit",
            case.name
        );
    }
}

#[test]
fn every_web_vector_answer_passes_the_view_model_validation() {
    for case in WEB_CASES {
        let dto = turn_events_from_captures(&captures_from_writes(case.writes), case.current_turn);
        validate_turn_events(&dto).expect("answer is valid");
    }
}

#[test]
fn the_limit_is_eight_even_when_the_log_holds_more() {
    let writes: Vec<(String, i64)> = (0..12).map(|i| (format!("capture-5-{i}-1-2"), 5)).collect();
    let refs: Vec<(&str, i64)> = writes.iter().map(|(id, t)| (id.as_str(), *t)).collect();
    let dto = turn_events_from_captures(&captures_from_writes(&refs), 5);
    assert_eq!(dto.events.len(), 8);
    assert_eq!(dto.events[0].id, "capture-5-11-1-2", "newest first");
    assert_eq!(dto.events[7].id, "capture-5-4-1-2");
}

#[test]
fn expired_entries_are_left_out_and_do_not_use_up_the_limit() {
    let mut writes: Vec<(String, i64)> = (0..6).map(|i| (format!("war-4-{i}-2"), 4)).collect();
    writes.extend((0..3).map(|i| (format!("capture-5-{i}-1-2"), 5)));
    let refs: Vec<(&str, i64)> = writes.iter().map(|(id, t)| (id.as_str(), *t)).collect();
    let dto = turn_events_from_captures(&captures_from_writes(&refs), 5);
    assert_eq!(
        dto.events.len(),
        3,
        "only the three entries of turn 5 are live"
    );
    assert!(dto.events.iter().all(|e| e.turn_created == 5));
}

#[test]
fn empty_subtitle_and_false_negative_are_omitted_not_written_as_zero() {
    let captures = PlayableCaptureEvents {
        war_event_log: vec![
            PlayableSidePanelEvent {
                id: "war-5-1-2".to_owned(),
                icon: "x".to_owned(),
                title: "Wojna".to_owned(),
                subtitle: String::new(),
                kind: "enemy".to_owned(),
                negative: false,
                turn_created: 5,
            },
            PlayableSidePanelEvent {
                id: "elim-cs-5-2".to_owned(),
                icon: "x".to_owned(),
                title: "ELIMINACJA".to_owned(),
                subtitle: "Podbita".to_owned(),
                kind: "diplo".to_owned(),
                negative: true,
                turn_created: 5,
            },
        ],
        ..Default::default()
    };
    let dto = turn_events_from_captures(&captures, 5);
    assert_eq!(dto.events[0].subtitle, None);
    assert_eq!(dto.events[0].negative, None);
    assert_eq!(dto.events[1].subtitle.as_deref(), Some("Podbita"));
    assert_eq!(dto.events[1].negative, Some(true));
    let json = serde_json::to_value(&dto.events[0]).expect("json");
    assert!(json.get("subtitle").is_none());
    assert!(json.get("negative").is_none());
    assert_eq!(json["turnCreated"], serde_json::json!(5));
}

#[test]
fn validation_rejects_an_unknown_gap_and_a_false_negative() {
    let mut dto = turn_events_from_captures(&captures_from_writes(&[("capture-5-1-1-2", 5)]), 5);
    dto.gaps.push("nieznanaLuka".to_owned());
    let err = validate_turn_events(&dto).expect_err("unknown gap");
    assert_eq!(err.field, "gaps[21]");

    let mut dto = turn_events_from_captures(&captures_from_writes(&[("capture-5-1-1-2", 5)]), 5);
    dto.events[0].negative = Some(false);
    let err = validate_turn_events(&dto).expect_err("false negative");
    assert_eq!(err.field, "events[0].negative");
}
