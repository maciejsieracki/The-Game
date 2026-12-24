//! Space, Escape, N, 1, 2, Enter and the arrows pressed in the 3D window
//! (R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223).
//!
//! The web has one `keydown` listener for the whole page (`main.ts:43908-44040`
//! @07d2fbd72). Its port lives in the `main` window, with the panels, the army
//! cycle and the end of turn, so the 3D window only passes these keys on:
//!
//! `input.js` -> command `gpu3d_input` -> [`MapKey::route`] -> event
//! [`KEY_EVENT`] -> `frontend-v2/src/controller/mapWindowKeys.ts`.
//!
//! 1, 2 and Enter answer the choice "city or unit?" that a click on the map
//! opened in `main` ([`super::city_pick`]), Space too; without it `main` drops
//! them. An arrow goes from tile to tile there and pans the map as well, so
//! the page sends it twice: as a camera key and as a [`MapKey`].
//!
//! While the city panel is open, left, right, comma and period change the city
//! (web `cityUxFrame.ts:131-146`), also under a battle. The arrows are the copy
//! above; comma and period come as the payload of the cameras, which do not use
//! them, and go to `main` instead.
//!
//! The event leaves the command handler, not the render thread: a key pressed
//! while a turn is ending reaches `main` before its end of turn is over and is
//! refused there. The render thread only reports what `main` cannot see (an
//! open battle, a unit on the move) in [`LoopStats`].

use serde::{Deserialize, Serialize};

use super::camera::{KeyEvent, WindowInput};
use super::runtime::LoopStats;
use super::WINDOW_LABEL;

/// Event for the `main` window; payload [`MapKey`].
pub const KEY_EVENT: &str = "map3d://key";

/// The fields of the DOM `KeyboardEvent` read by the handlers of `main`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MapKey {
    key: String,
    code: String,
    repeat: bool,
    /// Comma or period: does nothing in `main` but change the city.
    #[serde(skip)]
    panel_only: bool,
}

impl MapKey {
    /// The key of one `gpu3d_input` call; `None` = not a key for `main`.
    /// `input.js` adds `code` and `repeat` only to Space, Escape, N, 1, 2,
    /// Enter and the second payload of an arrow.
    #[must_use]
    pub fn from_payload(sender: &str, input: &serde_json::Value) -> Option<Self> {
        if sender != WINDOW_LABEL {
            return None;
        }
        if input["kind"] == "keyDown" {
            if let Ok(key) = Self::deserialize(input) {
                return Some(key);
            }
        }
        // Comma and period: a camera payload that no camera uses. One that is
        // also a key of a camera (Dvorak: `,` at `KeyW`, `w` at `Comma`) stays
        // with the render thread, which asks `city_panel_takes`.
        let input = WindowInput::deserialize(input).ok()?;
        let KeyEvent { key, code, .. } = input
            .key_event()
            .filter(|e| e.switches_city() && !input.is_main_key())?;
        Some(Self {
            key: key.to_owned(),
            code: code.to_owned(),
            // Not in the payload; the panel does not read it.
            repeat: false,
            panel_only: true,
        })
    }

    /// Whether the open city panel changes the city with this key.
    fn switches_city(&self) -> bool {
        KeyEvent {
            down: true,
            key: &self.key,
            code: &self.code,
        }
        .switches_city()
    }

    /// Hands the key to `emit(event, key)` unless the web would ignore it: a
    /// battle covers the map (`isWorldMapUnitMode`, `main.ts:6733`), Space
    /// while a unit moves (`isAnimating`, `:43936`), or comma and period without
    /// the city panel. A key of the open city panel passes: its listener asks
    /// about no battle.
    ///
    /// # Errors
    ///
    /// The error of `emit`.
    pub fn route<E>(
        self,
        guards: &LoopStats,
        emit: impl FnOnce(&str, Self) -> Result<(), E>,
    ) -> Result<(), E> {
        let space = self.code == "Space" || self.key == " ";
        let stopped = if guards.city_panel_open && self.switches_city() {
            false
        } else {
            guards.battle_open || (space && guards.gliding) || self.panel_only
        };
        if stopped {
            return Ok(());
        }
        emit(KEY_EVENT, self)
    }
}

#[cfg(test)]
mod tests {
    use std::sync::{mpsc, Arc, Mutex};

    use super::super::camera::WindowInput;
    use super::super::pacing::LoopCmd;
    use super::super::surface::SurfacePhase;
    use super::super::{parse_input, Gpu3dHandle, SurfaceSlot, UI_WINDOW_LABEL};
    use super::*;
    use serde_json::Value;

    /// One key of `testdata/map-keys.json`. The node test
    /// `mapWindowKeys.test.mjs` plays `dom` on the real `input.js`, checks that
    /// it sends `sent`, gives `event` to the real `main.ts` and checks `effect`
    /// and `back`.
    #[derive(Deserialize)]
    struct Step {
        /// Payload of `gpu3d_input` from the 3D window.
        sent: Value,
        /// Payload of [`KEY_EVENT`]; `None` = the key stays in the 3D window.
        event: Option<Value>,
        effect: Option<String>,
        /// Payload of `gpu3d_input` which `main` answers with.
        back: Option<Value>,
        /// An arrow: what the page sends after `sent`.
        copy: Option<Copy>,
    }

    /// The payload for `main` of a key which the render thread takes too.
    #[derive(Deserialize)]
    struct Copy {
        sent: Value,
        event: Value,
    }

    fn steps() -> Vec<Step> {
        serde_json::from_str(include_str!("testdata/map-keys.json")).expect("fixture")
    }

    /// What one `gpu3d_input` call does: the event for `main` and the inputs
    /// of the render thread.
    fn call(
        sender: &str,
        sent: &Value,
        guards: &LoopStats,
    ) -> (Option<(String, Value)>, Vec<WindowInput>) {
        let (tx, rx) = mpsc::channel();
        let handle = Gpu3dHandle {
            tx: Mutex::new(tx),
            join: Mutex::new(None),
            stats: Arc::new(Mutex::new(guards.clone())),
            surface: Mutex::new(SurfaceSlot {
                phase: SurfacePhase::default(),
                start: None,
            }),
        };
        let input = parse_input(sender, sent.clone()).expect("accepted");
        let mut event = None;
        handle
            .take(MapKey::from_payload(sender, sent), input, |name, key| {
                event = Some((name.to_owned(), serde_json::to_value(key)?));
                Ok::<_, serde_json::Error>(())
            })
            .expect("emit");
        let inputs = rx.try_iter().map(|cmd| match cmd {
            LoopCmd::Input(input) => input,
            other => panic!("{other:?}"),
        });
        (event, inputs.collect())
    }

    /// Each key goes to one place: the event for `main` or the render thread.
    #[test]
    fn map_window_keys_reach_main_as_in_the_fixture() {
        let free = LoopStats::default();
        for step in steps() {
            let sent = &step.sent;
            let (event, inputs) = call(WINDOW_LABEL, sent, &free);
            assert_eq!(inputs.len(), usize::from(step.event.is_none()), "{sent}");
            let want = step.event.map(|e| (KEY_EVENT.to_owned(), e));
            assert_eq!(event, want, "{sent}");
            // What `main` sends goes to the render thread, never back to `main`.
            if let Some(back) = &step.back {
                let escape = WindowInput::KeyDown {
                    key: "Escape".to_owned(),
                };
                assert_eq!(call(UI_WINDOW_LABEL, back, &free), (None, vec![escape]));
            }
            assert_eq!(MapKey::from_payload(UI_WINDOW_LABEL, sent), None);
            assert_eq!(
                step.copy.is_some(),
                sent["key"].to_string().contains("Arrow")
            );
            if let Some(Copy { sent, event }) = step.copy {
                let want = Some((KEY_EVENT.to_owned(), event));
                assert_eq!(call(WINDOW_LABEL, &sent, &free), (want, vec![]), "{sent}");
                let battle = LoopStats {
                    battle_open: true,
                    ..Default::default()
                };
                assert_eq!(call(WINDOW_LABEL, &sent, &battle), (None, vec![]), "{sent}");
            }
        }
    }

    #[test]
    fn a_battle_stops_every_key_and_a_glide_only_space() {
        let battle = LoopStats {
            battle_open: true,
            ..Default::default()
        };
        let glide = LoopStats {
            gliding: true,
            ..Default::default()
        };
        let mut seen = std::collections::BTreeSet::new();
        for step in steps().iter().filter(|s| s.event.is_some()) {
            let sent = &step.sent;
            assert_eq!(call(WINDOW_LABEL, sent, &battle), (None, vec![]), "{sent}");
            let (event, inputs) = call(WINDOW_LABEL, sent, &glide);
            assert_eq!(event.is_none(), sent["key"] == " ", "{sent}");
            assert!(inputs.is_empty(), "{sent}");
            seen.extend(step.effect.clone());
        }
        assert_eq!(Vec::from_iter(seen), ["endTurn", "escape", "space"]);
    }

    /// Comma and period go to `main` only for the open panel, and a key with
    /// another job keeps it (web `main.ts:44027`: N by `key`).
    #[test]
    fn comma_and_period_are_keys_of_the_open_panel_only() {
        let panel = LoopStats {
            city_panel_open: true,
            ..Default::default()
        };
        let closed = LoopStats::default();
        for kind in ["codeDown", "codeUp"] {
            for (key, code) in [(",", "Comma"), (".", "Period"), ("б", "Comma")] {
                let sent = serde_json::json!({ "kind": kind, "key": key, "code": code });
                let event = serde_json::json!({ "key": key, "code": code, "repeat": false });
                let down = kind == "codeDown";
                let want = down.then(|| (KEY_EVENT.to_owned(), event));
                let (to_main, inputs) = call(WINDOW_LABEL, &sent, &panel);
                assert_eq!((to_main, inputs.len()), (want, usize::from(!down)));
                let (to_main, inputs) = call(WINDOW_LABEL, &sent, &closed);
                assert_eq!((to_main, inputs.len()), (None, usize::from(!down)));
            }
        }
        let n =
            serde_json::json!({ "kind": "keyDown", "key": "n", "code": "Period", "repeat": false });
        assert!(call(WINDOW_LABEL, &n, &closed).0.is_some());
        assert_eq!(MapKey::from_payload(UI_WINDOW_LABEL, &n), None);
        // The dot of the numpad has the `key` of the panel.
        let dot = serde_json::json!({ "kind": "codeDown", "key": ".", "code": "NumpadDecimal" });
        assert!(call(WINDOW_LABEL, &dot, &panel).0.is_some());
    }

    /// The battle guard is for the game keys only: the camera keys go on to the
    /// render thread, where they move the battle camera
    /// ([`super::super::battle_camera`]).
    #[test]
    fn a_battle_leaves_the_camera_keys_to_the_render_thread() {
        let battle = LoopStats {
            battle_open: true,
            ..Default::default()
        };
        let arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
        for key in ["w", "a", "s", "d", "+", "-"].into_iter().chain(arrows) {
            let key = key.to_owned();
            for (kind, input) in [
                ("keyDown", WindowInput::KeyDown { key: key.clone() }),
                ("keyUp", WindowInput::KeyUp { key: key.clone() }),
            ] {
                let sent = serde_json::json!({ "kind": kind, "key": key });
                assert_eq!(
                    call(WINDOW_LABEL, &sent, &battle),
                    (None, vec![input]),
                    "{sent}"
                );
            }
        }
    }
}
