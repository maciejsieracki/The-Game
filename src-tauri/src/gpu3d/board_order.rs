//! Window order while the loading board of `main` is up (D2-17,
//! R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231, owner decision A, variant V1).
//!
//! `main` shows its board over the map from the start of a 3D session until
//! the first presented frame of that session. The 3D window must not cover
//! the board in that time, so while the board is up `main` is raised after
//! the 3D window and keeps the keyboard focus. After the first frame (or the
//! 90 s limit, a switch to 2D or a failure) the board goes down and the 3D
//! window comes back on top with the focus.
//!
//! `main` reports the board with the command `gpu3d_input` and the payload
//! `{ "kind": "boardUp", "up": true | false }` ([`FromMain`]).

use std::sync::atomic::{AtomicBool, Ordering};

use serde::Deserialize;
use tauri::{AppHandle, Manager, Runtime};

use super::{UI_WINDOW_LABEL, WINDOW_LABEL};

/// Whether `main` shows its loading board over the 3D window.
static BOARD_UP: AtomicBool = AtomicBool::new(false);

/// The report of `main`, sent with the command `gpu3d_input`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase", deny_unknown_fields)]
pub enum FromMain {
    /// The board is shown (`up`) or taken down.
    BoardUp { up: bool },
}

impl FromMain {
    /// The report in one `gpu3d_input` call; only `main` sends it.
    #[must_use]
    pub fn from_payload(sender: &str, input: &serde_json::Value) -> Option<Self> {
        if sender != UI_WINDOW_LABEL {
            return None;
        }
        Self::deserialize(input).ok()
    }
}

/// The labels in the order they are raised: the last one is on top and gets
/// the keyboard focus. The 3D window is left out when it is hidden.
#[must_use]
pub fn stacking_order(board_up: bool, map3d_visible: bool) -> &'static [&'static str] {
    match (map3d_visible, board_up) {
        (false, _) => &[UI_WINDOW_LABEL],
        (true, true) => &[WINDOW_LABEL, UI_WINDOW_LABEL],
        (true, false) => &[UI_WINDOW_LABEL, WINDOW_LABEL],
    }
}

/// An event that moves the windows; each one is applied by [`apply`].
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Event {
    /// `main` shows (`true`) or takes down (`false`) its loading board.
    Board(bool),
    /// The first frame of the session is on screen.
    FirstFrame,
    /// The 3D view is shown.
    View3d,
    /// The 2D view: the 3D window is hidden or has stopped (failure).
    View2d,
    /// A focus request for the 3D window.
    Raise3d,
}

/// The board state after an event and the labels to show and focus, in
/// order: the last one is on top and gets the focus.
#[derive(Debug, PartialEq, Eq)]
pub struct Plan {
    pub board_up: bool,
    pub order: &'static [&'static str],
}

/// The windows after `event`, given the board state before it and whether the
/// 3D window is visible. Pure: [`apply`] is the only place that touches windows.
#[must_use]
pub fn plan(event: Event, board_up: bool, map3d_visible: bool) -> Plan {
    let board_up = match event {
        Event::Board(up) => up,
        Event::FirstFrame | Event::View2d => false,
        Event::View3d | Event::Raise3d => board_up,
    };
    let order = match event {
        // `main` is the only window in use in the 2D view.
        Event::View2d => &[UI_WINDOW_LABEL],
        _ => stacking_order(board_up, map3d_visible),
    };
    Plan { board_up, order }
}

/// Applies `event` to the windows: stores the board state and shows and
/// focuses the labels of [`plan`]. The 3D window is read as it is now, so the
/// caller makes its own window call (show or hide) before.
pub fn apply<R: Runtime>(app: &AppHandle<R>, event: Event) {
    let map3d_visible = app
        .get_webview_window(WINDOW_LABEL)
        .and_then(|window| window.is_visible().ok())
        .unwrap_or(false);
    let plan = plan(event, BOARD_UP.load(Ordering::SeqCst), map3d_visible);
    BOARD_UP.store(plan.board_up, Ordering::SeqCst);
    for label in plan.order {
        super::show_and_focus(app, label);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn while_the_board_is_up_main_is_raised_last() {
        assert_eq!(stacking_order(true, true), [WINDOW_LABEL, UI_WINDOW_LABEL]);
    }

    #[test]
    fn after_the_board_the_3d_window_is_raised_last() {
        assert_eq!(stacking_order(false, true), [UI_WINDOW_LABEL, WINDOW_LABEL]);
    }

    #[test]
    fn a_hidden_3d_window_leaves_main_alone() {
        assert_eq!(stacking_order(true, false), [UI_WINDOW_LABEL]);
        assert_eq!(stacking_order(false, false), [UI_WINDOW_LABEL]);
    }

    #[test]
    fn a_board_going_up_puts_main_last_over_the_3d_window() {
        let plan = plan(Event::Board(true), false, true);
        assert_eq!(
            plan,
            Plan {
                board_up: true,
                order: &[WINDOW_LABEL, UI_WINDOW_LABEL],
            }
        );
    }

    #[test]
    fn a_board_going_down_puts_the_3d_window_last() {
        let plan = plan(Event::Board(false), true, true);
        assert_eq!(
            plan,
            Plan {
                board_up: false,
                order: &[UI_WINDOW_LABEL, WINDOW_LABEL],
            }
        );
    }

    #[test]
    fn showing_the_3d_view_or_a_focus_request_keeps_main_on_top_with_the_board() {
        for event in [Event::View3d, Event::Raise3d] {
            assert_eq!(
                plan(event, true, true),
                Plan {
                    board_up: true,
                    order: &[WINDOW_LABEL, UI_WINDOW_LABEL],
                }
            );
        }
    }

    #[test]
    fn showing_the_3d_view_without_the_board_puts_it_on_top() {
        assert_eq!(
            plan(Event::View3d, false, true),
            Plan {
                board_up: false,
                order: &[UI_WINDOW_LABEL, WINDOW_LABEL],
            }
        );
    }

    #[test]
    fn the_first_frame_takes_the_board_down_and_the_3d_window_gets_the_focus() {
        assert_eq!(
            plan(Event::FirstFrame, true, true),
            Plan {
                board_up: false,
                order: &[UI_WINDOW_LABEL, WINDOW_LABEL],
            }
        );
        // No visible 3D window: `main` keeps the focus.
        assert_eq!(
            plan(Event::FirstFrame, true, false),
            Plan {
                board_up: false,
                order: &[UI_WINDOW_LABEL],
            }
        );
    }

    #[test]
    fn the_2d_view_drops_the_board_and_focuses_only_main() {
        for map3d_visible in [true, false] {
            assert_eq!(
                plan(Event::View2d, true, map3d_visible),
                Plan {
                    board_up: false,
                    order: &[UI_WINDOW_LABEL],
                }
            );
        }
    }

    #[test]
    fn the_session_keeps_main_on_top_until_the_first_frame() {
        let mut board_up = false;
        let steps = [
            (Event::Board(true), &[WINDOW_LABEL, UI_WINDOW_LABEL][..]),
            (Event::View3d, &[WINDOW_LABEL, UI_WINDOW_LABEL][..]),
            (Event::Raise3d, &[WINDOW_LABEL, UI_WINDOW_LABEL][..]),
            (Event::FirstFrame, &[UI_WINDOW_LABEL, WINDOW_LABEL][..]),
            (Event::Raise3d, &[UI_WINDOW_LABEL, WINDOW_LABEL][..]),
        ];
        for (event, order) in steps {
            let plan = plan(event, board_up, true);
            assert_eq!(plan.order, order, "{event:?}");
            board_up = plan.board_up;
        }
        assert!(!board_up);
    }

    #[test]
    fn only_main_sends_the_board_report() {
        let up = json!({ "kind": "boardUp", "up": true });
        assert_eq!(
            FromMain::from_payload(UI_WINDOW_LABEL, &up),
            Some(FromMain::BoardUp { up: true })
        );
        assert_eq!(FromMain::from_payload(WINDOW_LABEL, &up), None);
    }

    #[test]
    fn a_malformed_board_report_is_ignored() {
        assert_eq!(
            FromMain::from_payload(UI_WINDOW_LABEL, &json!({ "kind": "boardUp" })),
            None
        );
        assert_eq!(
            FromMain::from_payload(UI_WINDOW_LABEL, &json!({ "kind": "boardUp", "up": 1 })),
            None
        );
        assert_eq!(
            FromMain::from_payload(
                UI_WINDOW_LABEL,
                &json!({ "kind": "boardUp", "up": true, "x": 1 })
            ),
            None
        );
    }
}
