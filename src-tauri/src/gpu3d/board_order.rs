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

/// Records the board of `main` (`up`) and puts the windows in their order.
pub fn set_board_up<R: Runtime>(app: &AppHandle<R>, up: bool) {
    BOARD_UP.store(up, Ordering::SeqCst);
    front(app);
}

/// Forgets the board (2D view or failure): `main` is the only window in use
/// then, so its focus is set by the caller.
pub fn clear() {
    BOARD_UP.store(false, Ordering::SeqCst);
}

/// Raises the windows in [`stacking_order`] for the current board state.
pub fn front<R: Runtime>(app: &AppHandle<R>) {
    let map3d_visible = app
        .get_webview_window(WINDOW_LABEL)
        .and_then(|window| window.is_visible().ok())
        .unwrap_or(false);
    for label in stacking_order(BOARD_UP.load(Ordering::SeqCst), map3d_visible) {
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
