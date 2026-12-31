//! R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231: when the map window opens and closes
//! the hex context panel of `main` (web pin `07d2fbd72`).
//!
//! The web opens the panel with a double click on the map (`main.ts:32721-32732`,
//! no hover and no delay) and closes it with a left click on the map
//! (`:32421`; off the map it stays, `:32384-32421`) or the right button
//! (`:32219-32231`). The window sends only the hex; `main` reads the data with
//! the command `get_hex_context`.

use civ_renderer::pick::hex::HexCoord;
use serde::Serialize;

use super::state_event::MainEvent;

/// Name of the Tauri event; `EVENT_HEX_CONTEXT` in `controller/hexContext.ts`.
pub const HEX_CONTEXT_EVENT: &str = "map3d://hex-context";

/// Payload of [`HEX_CONTEXT_EVENT`].
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum HexContextMessage {
    Show {
        session_generation: u64,
        q: i32,
        r: i32,
    },
    Hide {
        session_generation: u64,
    },
}

/// What the window remembers about the panel.
#[derive(Debug, Clone, Copy, Default)]
pub struct HexContextGate {
    /// A hex has been sent and not closed by the window since.
    shown: bool,
    /// The last two left releases: did a choice window take or open with it?
    /// Such a window of the web covers the canvas, so no `dblclick` follows.
    dialogs: [bool; 2],
}

impl HexContextGate {
    /// A left release; `dialog` = it closed the choice "city or unit?".
    pub fn released(&mut self, dialog: bool) {
        self.dialogs = [self.dialogs[1], dialog];
    }

    /// The last release opened a choice window.
    pub fn dialog_opened(&mut self) {
        self.dialogs[1] = true;
    }

    /// One of the two clicks of a double click belonged to a choice window.
    #[must_use]
    pub fn taken_by_dialog(&self) -> bool {
        self.dialogs.contains(&true)
    }

    /// The event which opens the panel of `hex`.
    pub fn show(&mut self, session_generation: u64, hex: HexCoord) -> MainEvent {
        self.shown = true;
        MainEvent::HexContext(HexContextMessage::Show {
            session_generation,
            q: hex.q,
            r: hex.r,
        })
    }

    /// The event which closes it; `None` when the window has opened none.
    pub fn hide(&mut self, session_generation: u64) -> Option<MainEvent> {
        std::mem::take(&mut self.shown).then_some(MainEvent::HexContext(HexContextMessage::Hide {
            session_generation,
        }))
    }
}
