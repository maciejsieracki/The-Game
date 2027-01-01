//! Window input -> map camera of the 3D window (R-CLAUDE-R3D-KAMERA-B-20261221).
//!
//! The camera logic itself is the web `CameraController` already ported in
//! `civ_renderer::camera` (parameters 1:1 with `camera.ts` / `main.ts`
//! `cameraControllerOpts` at pin `07d2fbd72`). This module only translates the
//! host's window events ([`WindowInput`], physical pixels, DOM key names) into
//! [`CameraInput`] (CSS pixels) and owns the controller of the render thread
//! ([`CameraRig`]). Everything here is pure: no window, no GPU.
//!
//! Input sources: Tauri window events (resize, scale factor, focus loss) are
//! forwarded by `mod.rs`; pointer, wheel and keyboard events arrive through
//! the sender-checked command `gpu3d_input` with one serialised [`WindowInput`]
//! (Tauri has no pointer/keyboard window events: they belong to the webview).
//!
//! Gate ([`MapGate`], web `cameraControllerOpts`, `main.ts:2201-2219`
//! @07d2fbd72): placing something on the map (the first city, a chosen
//! improvement or wonder) blocks the pointer; edge-pan runs while the map is in
//! the unit mode (`isWorldMapUnitMode()`, `:6733-6753`): no city panel, no
//! "city or unit?" choice, no battle. Nothing blocks the wheel here: the web
//! blocks it only over the city panel, which is in the other window.

use std::cell::Cell;

use civ_renderer::camera::{CameraController, CameraInput, FocusState, InputGate, NoGate};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::ClientRect;
use serde::Deserialize;

use super::map_ui::MapUi;
use super::minimap_view::{compute_viewport, MinimapView};
use super::siege_lead::BattleKey;

/// Former app event of the input (KAMERA-C); now only the name used in
/// payload error messages (input goes through the command `gpu3d_input`).
pub const INPUT_EVENT: &str = "gpu3d://input";

/// One native input event of the 3D window. Coordinates are **physical**
/// pixels relative to the window's client area (as Tauri/winit report them);
/// `delta_y` follows the DOM `WheelEvent.deltaY` sign (positive = zoom out).
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum WindowInput {
    /// Button pressed (`0` = left, DOM numbering).
    MouseDown { button: i32, x: f64, y: f64 },
    /// Cursor moved.
    MouseMove { x: f64, y: f64 },
    /// Any button released, or the press cancelled (`pointercancel`).
    MouseUp,
    /// Button released at a point of the map (web canvas `mouseup`,
    /// [`super::map_click`]). The camera gets the [`Self::MouseUp`] that
    /// follows it ([`Self::expand`]).
    MouseRelease { button: i32, x: f64, y: f64 },
    /// Button pressed while another one is held. The page gives one
    /// `pointerdown` for the first button and one `pointerup` for the last, but
    /// `mousedown` and `mouseup` for each. The map of the web listens to the
    /// mouse events (`camera.ts:226-228`), a battle to the pointer events
    /// (`battleScene.ts:3527-3529`): this and [`Self::ButtonUp`] are for the
    /// map only.
    ButtonDown { button: i32, x: f64, y: f64 },
    /// Button released while another one stays held. Like any `mouseup` it ends
    /// a drag of the map, also under a battle ([`Self::ends_map_drag`]).
    ButtonUp { button: i32, x: f64, y: f64 },
    /// Wheel turned. As in the web the map uses only the sign of `delta_y`, a
    /// battle its value.
    #[serde(rename_all = "camelCase")]
    Wheel { x: f64, y: f64, delta_y: f64 },
    /// Key pressed: DOM `KeyboardEvent.key` or `.code` (`"KeyW"`, `"ArrowUp"`).
    KeyDown { key: String },
    /// Key released.
    KeyUp { key: String },
    /// Key pressed, with the physical key too: `KeyboardEvent.key` for the map
    /// (`camera.ts:222`) and `KeyboardEvent.code` for the pan of a battle
    /// (`battleScene.ts:10828`). `input.js` sends [`Self::KeyDown`] when the
    /// event has no `code` or the `code` is the `key` (arrows).
    CodeDown { key: String, code: String },
    /// Key released, with the physical key.
    CodeUp { key: String, code: String },
    /// V, H or P pressed without Ctrl/Meta/Alt: keys of the battle
    /// ([`super::siege_lead::BattleKey`]). For both cameras a press like
    /// [`Self::CodeDown`]: `KeyV` types `d` on Colemak-DH.
    BattleKey { key: String, code: String },
    /// Window focus changed (`false` = web `blur`).
    Focus { focused: bool },
    /// Cursor left the window (web `mouseleave`).
    CursorLeft,
    /// Client area resized (physical pixels).
    Resize { width: u32, height: u32 },
    /// DPI scale factor changed (physical / CSS pixels).
    #[serde(rename_all = "camelCase")]
    ScaleFactor { scale: f64 },
    /// Jump the camera to hex `(q, r)` (R-CLAUDE-R3D-KAMERA-SKOK-20261223):
    /// web `camCtrl.focusAt(axialToWorld(q, r, HEX_R), dist)` (`camera.ts:292-298`
    /// @07d2fbd72). Instant (no lerp), yaw/elevation kept, target not clamped,
    /// `dist` clamped to the zoom limits only when given; `None` keeps the
    /// current distance (web `camCtrl.getFocusState().dist`, e.g. `main.ts:7111`).
    FocusHex {
        q: i32,
        r: i32,
        #[serde(default)]
        dist: Option<f64>,
    },
    /// The city panel opens: remember the current camera unless one is
    /// already remembered (web `cityPanelViewSaved`, `main.ts:6591-6592`).
    SaveFocus,
    /// The city panel closes: jump back to the remembered camera and forget
    /// it (`main.ts:6600-6603`); nothing remembered = no-op.
    RestoreFocus,
    /// `main` changed the interface state of the map; not for the camera.
    MapUi(MapUi),
}

/// The fields of a `keydown` / `keyup` that the web cameras read.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct KeyEvent<'a> {
    pub down: bool,
    /// `KeyboardEvent.key`.
    pub key: &'a str,
    /// `KeyboardEvent.code`; empty = the event has none.
    pub code: &'a str,
}

impl KeyEvent<'_> {
    /// Whether this is a press that goes to the previous or the next city while
    /// the city panel is open: left, right, comma and period, the last two also
    /// by `code` (`cityUxFrame.ts:134`, `:140`). The one list of these keys.
    #[must_use]
    pub fn switches_city(&self) -> bool {
        self.down
            && (matches!(self.key, "ArrowLeft" | "ArrowRight" | "," | ".")
                || matches!(self.code, "Comma" | "Period"))
    }
}

impl WindowInput {
    /// This input as a key event; `None` = no key.
    #[must_use]
    pub fn key_event(&self) -> Option<KeyEvent<'_>> {
        let (down, key, code) = match self {
            Self::KeyDown { key } => (true, key, ""),
            Self::KeyUp { key } => (false, key, ""),
            Self::CodeDown { key, code } | Self::BattleKey { key, code } => {
                (true, key, code.as_str())
            }
            Self::CodeUp { key, code } => (false, key, code.as_str()),
            _ => return None,
        };
        Some(KeyEvent { down, key, code })
    }

    /// Whether this release ends a drag of the map wherever it falls. The
    /// `mouseup` listener of the web camera is on the `window`
    /// (`camera.ts:228`), so what covers the map does not stop it. The last
    /// button has its [`Self::MouseUp`] for this.
    #[must_use]
    pub const fn ends_map_drag(&self) -> bool {
        matches!(self, Self::ButtonUp { .. })
    }

    /// The inputs the loop gets for one input of the page: a release goes
    /// first to the map (canvas `mouseup`), then to the camera (window
    /// `mouseup`), like the event bubbles in the web.
    pub fn expand(self) -> impl Iterator<Item = Self> {
        let up = matches!(self, Self::MouseRelease { .. }).then_some(Self::MouseUp);
        std::iter::once(self).chain(up)
    }

    /// Whether this is a camera focus request of the HTML UI. The panels
    /// live in the `main` window, so [`super::parse_input`] takes these from
    /// it (and some keys, [`Self::is_main_key`]).
    #[must_use]
    pub const fn is_focus_request(&self) -> bool {
        matches!(
            self,
            Self::FocusHex { .. } | Self::SaveFocus | Self::RestoreFocus
        )
    }

    /// Whether this is a key which `main` may send: a press or release of a
    /// pan key of the map (by `KeyboardEvent.key`, [`PAN_KEYS`]) or of a battle
    /// (by `.code`, [`PAN_CODES`]), a press of a zoom key ([`ZOOM_KEYS`]) or of
    /// V, H, P ([`BattleKey`]). The web cameras and the battle listen on the
    /// whole page (`camera.ts:230-231`, `battleScene.ts:3502-3512`), so
    /// [`super::parse_input`] takes these also from the `main` window.
    #[must_use]
    pub fn is_main_key(&self) -> bool {
        if matches!(self, Self::BattleKey { .. }) {
            return BattleKey::of(self).next().is_some();
        }
        self.key_event()
            .is_some_and(|KeyEvent { down, key, code }| {
                PAN_KEYS.iter().any(|k| k.eq_ignore_ascii_case(key))
                    || PAN_CODES.contains(&code)
                    || (down && ZOOM_KEYS.contains(&key))
            })
    }

    /// Whether this is a press of Escape. `main` sends it when none of its
    /// panels took the key; the loop then drops the unit selection.
    #[must_use]
    pub fn is_escape(&self) -> bool {
        matches!(self, Self::KeyDown { key } if key == "Escape")
    }
}

/// DOM `KeyboardEvent.code` -> the `key` the web camera reads
/// (`camera.ts` lower-cases `KeyboardEvent.key`): `KeyW` -> `w`; anything
/// else (`ArrowUp`, `w`, `W`) passes unchanged.
#[must_use]
pub fn normalize_key(key: &str) -> String {
    match key.strip_prefix("Key") {
        Some(letter) if letter.chars().count() == 1 => letter.to_lowercase(),
        _ => key.to_owned(),
    }
}

fn sanitize_scale(scale: f64) -> f64 {
    if scale.is_finite() && scale > 0.0 {
        scale
    } else {
        1.0
    }
}

/// CSS-pixel canvas rect of a `width` x `height` physical client area.
#[must_use]
pub fn client_rect(width: u32, height: u32, scale: f64) -> ClientRect {
    let s = sanitize_scale(scale);
    ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(width) / s,
        height: f64::from(height) / s,
    }
}

/// Maps one window event onto the camera inputs of the web listeners
/// (`camera.ts:225-234`). Physical pixels are divided by `scale` (CSS px).
/// `ScaleFactor` maps to nothing here: [`CameraRig`] re-derives the rect.
#[must_use]
pub fn to_camera_inputs(input: &WindowInput, scale: f64) -> Vec<CameraInput> {
    let s = sanitize_scale(scale);
    match input {
        WindowInput::MouseDown { button, x, y } | WindowInput::ButtonDown { button, x, y } => {
            vec![CameraInput::MouseDown {
                button: *button,
                x: x / s,
                y: y / s,
            }]
        }
        WindowInput::MouseMove { x, y } => vec![CameraInput::MouseMove { x: x / s, y: y / s }],
        WindowInput::MouseUp | WindowInput::ButtonUp { .. } => vec![CameraInput::MouseUp],
        WindowInput::Wheel { x, y, delta_y } => vec![CameraInput::Wheel {
            x: x / s,
            y: y / s,
            delta_y: *delta_y,
        }],
        WindowInput::KeyDown { key }
        | WindowInput::CodeDown { key, .. }
        | WindowInput::BattleKey { key, .. } => vec![CameraInput::KeyDown(normalize_key(key))],
        WindowInput::KeyUp { key } | WindowInput::CodeUp { key, .. } => {
            vec![CameraInput::KeyUp(normalize_key(key))]
        }
        // Web `_onWindowBlur` (camera.ts:212) forgets only the cursor: held
        // keys stay held until their `keyup`. The focus going from one of our
        // windows to the other is a different case, see [`release_pan_keys`].
        WindowInput::Focus { focused: false } => vec![CameraInput::Blur],
        // Focus requests are applied by [`CameraRig`] directly; a release
        // is followed by its `MouseUp`.
        WindowInput::Focus { focused: true }
        | WindowInput::MouseRelease { .. }
        | WindowInput::ScaleFactor { .. }
        | WindowInput::FocusHex { .. }
        | WindowInput::SaveFocus
        | WindowInput::RestoreFocus
        | WindowInput::MapUi(_) => Vec::new(),
        WindowInput::CursorLeft => vec![CameraInput::MouseLeave],
        WindowInput::Resize { width, height } => {
            vec![CameraInput::Resize(client_rect(*width, *height, s))]
        }
    }
}

/// Keys the web camera pans with (`camera.ts:277-288`).
const PAN_KEYS: [&str; 8] = [
    "w",
    "a",
    "s",
    "d",
    "arrowup",
    "arrowdown",
    "arrowleft",
    "arrowright",
];

/// Keys a battle pans with (`battleScene.ts:10814-10825`), by `code`; its
/// arrows are in [`PAN_KEYS`] (`key` = `code`).
const PAN_CODES: [&str; 4] = ["KeyW", "KeyA", "KeyS", "KeyD"];

/// Keys a battle zooms with (`battleScene.ts:10802-10811`), by `key`.
const ZOOM_KEYS: [&str; 6] = ["+", "=", "Add", "-", "_", "Subtract"];

/// Releases of every pan key, sent when the `main` or the 3D window takes the
/// focus. In the web the map and the panels are one page, so the `keyup` always
/// ends the pan (`camera.ts:231`); here it can fall between the two webviews.
/// A key still held pans on from its next repeat, sent by the new window.
pub fn release_pan_keys() -> impl Iterator<Item = WindowInput> {
    PAN_KEYS.iter().map(|k| WindowInput::KeyUp {
        key: (*k).to_owned(),
    })
}

/// Camera distance of the new-game focus on the start hex
/// (`main.ts:16422`, `camCtrl.focusAt(focusPos.x, focusPos.z, 22)`).
pub const START_FOCUS_DIST: f64 = 22.0;

/// `cameraControllerOpts` of the web map (`main.ts:2201-2219` @07d2fbd72).
struct MapGate {
    /// `foundCityMode || (buildModeOpen && (activeImprovementKey ||
    /// activeWonderId))`.
    placing: bool,
    /// `isWorldMapUnitMode()`.
    unit_mode: bool,
}

impl InputGate for MapGate {
    /// `blockPointerAt`: while something is placed a press starts no drag
    /// (`_onMouseDown`, `render/camera.ts:164-166`), so the map stands still
    /// and the release founds or builds under the cursor; no edge-pan either
    /// (`_edgePanDelta`, `:255`).
    fn block_pointer_at(&self, _client_x: f64, _client_y: f64) -> bool {
        self.placing
    }

    /// `edgePanActive` (`main.ts:2219`).
    fn edge_pan_active(&self) -> bool {
        self.unit_mode
    }

    /// `blockWheelAt`: only the city panel, which this window does not have.
    fn block_wheel_at(&self, _client_x: f64, _client_y: f64) -> bool {
        false
    }
}

/// The camera of the render thread: the web controller of the current map
/// plus the window geometry it needs.
#[derive(Clone, Debug)]
pub struct CameraRig {
    controller: Option<CameraController>,
    /// The last view told to the minimap of `main`.
    minimap_view: Option<MinimapView>,
    map_size: Option<(u32, u32)>,
    session: Option<u64>,
    size: (u32, u32),
    scale: f64,
    /// Camera from before the city panel (web `cityPanelViewSaved`).
    saved_focus: Option<FocusState>,
    /// The player places the first city (web `foundCityMode`). A cell,
    /// because the click that founds the city only reads the camera.
    founding: Cell<bool>,
    /// A build mode that places something (web `activeImprovementKey`,
    /// `activeWonderId` or `foundCityMode`), from the interface state of
    /// `main`.
    placing: Cell<bool>,
    /// The choice "city or unit?" is open (web `isCityUnitPickOpen`).
    choosing: Cell<bool>,
    /// What each physical key typed since it was pressed: (`code`, `key`).
    held: Vec<(String, String)>,
}

impl CameraRig {
    /// Rig for a `width` x `height` physical window, no map yet.
    #[must_use]
    pub const fn new(width: u32, height: u32) -> Self {
        Self {
            controller: None,
            minimap_view: None,
            map_size: None,
            session: None,
            size: (width, height),
            scale: 1.0,
            saved_focus: None,
            founding: Cell::new(false),
            placing: Cell::new(false),
            choosing: Cell::new(false),
            held: Vec::new(),
        }
    }

    /// Binds the rig to the map of engine session `generation`. A new
    /// session or a new map size starts the web start camera
    /// (`CameraController::for_world_map`), even when a new game has the same
    /// map size (KAMERA-C); a state refresh of the same session keeps the
    /// user's camera.
    pub fn set_map(&mut self, map_w: u32, map_h: u32, generation: u64) {
        self.set_map_focus(map_w, map_h, generation, None);
    }

    /// [`Self::set_map`] plus the web new-game focus: when the start camera
    /// is built and `start_focus` is the start hex of a seat awaiting its
    /// first city, the camera focuses it at distance
    /// [`START_FOCUS_DIST`] (`beginOnboardingFoundCity`,
    /// `main.ts:16419-16422`: `camCtrl.focusAt(axialToWorld(start), 22)`).
    pub fn set_map_focus(
        &mut self,
        map_w: u32,
        map_h: u32,
        generation: u64,
        start_focus: Option<(i32, i32)>,
    ) {
        if self.map_size == Some((map_w, map_h))
            && self.session == Some(generation)
            && self.controller.is_some()
        {
            return;
        }
        self.map_size = Some((map_w, map_h));
        self.session = Some(generation);
        self.saved_focus = None;
        self.held.clear();
        let mut controller = CameraController::for_world_map(
            map_w,
            map_h,
            client_rect(self.size.0, self.size.1, self.scale),
        );
        if let Some((q, r)) = start_focus {
            controller.focus_on_hex(q, r, Some(START_FOCUS_DIST));
        }
        self.controller = Some(controller);
    }

    /// Applies one window event. Returns `true` when the camera moved
    /// (target or distance changed) and the frame must be redrawn.
    pub fn apply(&mut self, input: &WindowInput) -> bool {
        match input {
            // Web `onResize`: `if (w <= 0 || h <= 0) return;` (`scene.ts:3108`):
            // a minimised window keeps the last aspect and rect.
            WindowInput::Resize { width, height } if *width == 0 || *height == 0 => return false,
            WindowInput::Resize { width, height } => self.size = (*width, *height),
            WindowInput::ScaleFactor { scale } => {
                self.scale = sanitize_scale(*scale);
                let rect = client_rect(self.size.0, self.size.1, self.scale);
                if let Some(c) = self.controller.as_mut() {
                    c.apply(&CameraInput::Resize(rect), &NoGate);
                }
                return false;
            }
            WindowInput::FocusHex { q, r, dist } => return self.focus_hex(*q, *r, *dist),
            WindowInput::SaveFocus => {
                self.saved_focus = self.saved_focus.or_else(|| self.focus_state());
                return false;
            }
            WindowInput::RestoreFocus => return self.restore_focus(),
            _ if self.city_panel_takes(input) => return false,
            _ => {}
        }
        let typed = self.typed_by(input);
        let gate = self.gate();
        let Some(controller) = self.controller.as_mut() else {
            return false;
        };
        for key in typed {
            controller.apply(&CameraInput::KeyUp(key), &NoGate);
        }
        let before = controller.focus_state();
        for camera_input in to_camera_inputs(input, self.scale) {
            controller.apply(&camera_input, &gate);
        }
        controller.focus_state() != before
    }

    /// Every key which the released physical key typed since it was pressed.
    /// The web releases only the `key` of the `keyup` (`camera.ts:223`): with
    /// the layout (or AltGr) switched in between, the first one would stay held.
    fn typed_by(&mut self, input: &WindowInput) -> Vec<String> {
        let Some(event) = input.key_event() else {
            return Vec::new();
        };
        let key = normalize_key(event.key).to_lowercase();
        if !event.down {
            let (typed, held) = std::mem::take(&mut self.held)
                .into_iter()
                .partition(|(code, typed)| code == event.code || *typed == key);
            self.held = held;
            return typed
                .into_iter()
                .map(|(_, k): (String, String)| k)
                .collect();
        }
        let press = (event.code.to_owned(), key);
        if !event.code.is_empty() && !self.held.contains(&press) {
            self.held.push(press);
        }
        Vec::new()
    }

    /// Sets whether the player places the first city: then a press starts no
    /// drag of the map ([`MapGate`]); wheel and keys work.
    pub fn set_founding(&self, founding: bool) {
        self.founding.set(founding);
    }

    /// What the loop knows besides the city panel of this rig: the choice
    /// "city or unit?" and a build mode that places something. Set before the
    /// inputs and the frames of the camera.
    pub fn set_gate(&self, choosing: bool, placing: bool) {
        self.choosing.set(choosing);
        self.placing.set(placing);
    }

    /// The web predicates of the map at this moment. A battle is not one of
    /// them: the loop does not update the camera of the map under it.
    fn gate(&self) -> MapGate {
        MapGate {
            placing: self.founding.get() || self.placing.get(),
            unit_mode: !(self.city_panel_open() || self.choosing.get()),
        }
    }

    /// Whether the city panel is open: its camera is remembered
    /// ([`WindowInput::SaveFocus`]).
    #[must_use]
    pub const fn city_panel_open(&self) -> bool {
        self.saved_focus.is_some()
    }

    /// Whether the open city panel keeps this input from the camera of the map
    /// and from an open battle: the `keydown` of a key that switches cities
    /// ([`KeyEvent::switches_city`]). The web panel stops the event before the
    /// listeners of both (`cityUxFrame.ts:131-146`, capture +
    /// `stopImmediatePropagation`). It has no `keyup` listener, so a release
    /// always counts. WASD and up/down still pan.
    #[must_use]
    pub fn city_panel_takes(&self, input: &WindowInput) -> bool {
        self.city_panel_open() && input.key_event().is_some_and(|e| e.switches_city())
    }

    /// Web `focusAt(axialToWorld(q, r), dist)`: instant jump of the target to
    /// hex `(q, r)`; `dist` clamped to the zoom limits when given. Returns
    /// `true` when the camera moved (no map bound = no-op).
    pub fn focus_hex(&mut self, q: i32, r: i32, dist: Option<f64>) -> bool {
        let Some(controller) = self.controller.as_mut() else {
            return false;
        };
        let dist = dist.filter(|d| d.is_finite());
        let before = controller.focus_state();
        controller.focus_on_hex(q, r, dist);
        controller.focus_state() != before
    }

    /// Web `applyCityPanelWorldView(false)`: back to the camera remembered by
    /// [`WindowInput::SaveFocus`]. Returns `true` when the camera moved.
    fn restore_focus(&mut self) -> bool {
        let (Some(saved), Some(controller)) = (self.saved_focus.take(), self.controller.as_mut())
        else {
            return false;
        };
        let before = controller.focus_state();
        controller.focus_at(saved.x, saved.z, Some(saved.dist));
        controller.focus_state() != before
    }

    /// One frame of continuous pan (WASD/arrows and the screen edge) lasting
    /// `dt` seconds. Returns `true` when the camera moved.
    pub fn tick(&mut self, dt: f64) -> bool {
        let gate = self.gate();
        let Some(controller) = self.controller.as_mut() else {
            return false;
        };
        let before = controller.focus_state();
        controller.apply(&CameraInput::Frame { dt }, &gate);
        controller.focus_state() != before
    }

    /// Current target and distance (`None` before a map is bound).
    #[must_use]
    pub fn focus_state(&self) -> Option<FocusState> {
        self.controller.as_ref().map(CameraController::focus_state)
    }

    /// The view for the minimap of `main` when it has changed since the last
    /// call: other hexes in view or another game (`None` before a map is
    /// bound, and for a camera that stands still).
    pub fn take_minimap_view(&mut self) -> Option<MinimapView> {
        let view = MinimapView {
            session_generation: self.session?,
            viewport: compute_viewport(self.map_size?, self.focus_state()?, &self.client_rect()),
        };
        (self.minimap_view.replace(view) != Some(view)).then_some(view)
    }

    /// The controller (tests, diagnostics).
    #[must_use]
    pub const fn controller(&self) -> Option<&CameraController> {
        self.controller.as_ref()
    }

    /// The camera the frame is rendered with (roblox far plane), `None`
    /// before a map is bound.
    #[must_use]
    pub fn pick_camera(&self) -> Option<PickCamera> {
        let (w, h) = self.map_size?;
        self.controller
            .as_ref()
            .map(|c| c.pick_camera(far_clip_roblox(w, h)))
    }

    /// DPI scale factor of the window (physical / CSS px, `devicePixelRatio`).
    #[must_use]
    pub const fn scale(&self) -> f64 {
        self.scale
    }

    /// The CSS-pixel canvas rect of the window (`canvas.getBoundingClientRect()`).
    #[must_use]
    pub fn client_rect(&self) -> ClientRect {
        client_rect(self.size.0, self.size.1, self.scale)
    }

    /// A physical-pixel window point in CSS pixels (`clientX`, `clientY`).
    #[must_use]
    pub fn css_point(&self, x: f64, y: f64) -> (f64, f64) {
        let s = sanitize_scale(self.scale);
        (x / s, y / s)
    }

    /// View-projection (wgpu clip space) for the current window size.
    #[must_use]
    pub fn view_proj(&self) -> Option<[f32; 16]> {
        let (w, h) = self.map_size?;
        self.controller
            .as_ref()
            .map(|c| c.view_proj_wgpu(far_clip_roblox(w, h), self.size.0, self.size.1))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rig() -> CameraRig {
        let mut rig = CameraRig::new(1280, 800);
        rig.set_map(40, 30, 1);
        rig
    }

    #[test]
    fn keys_are_normalised_like_keyboard_event_key() {
        assert_eq!(normalize_key("KeyW"), "w");
        assert_eq!(normalize_key("KeyD"), "d");
        assert_eq!(normalize_key("ArrowUp"), "ArrowUp");
        assert_eq!(normalize_key("W"), "W");
        assert_eq!(normalize_key("Keyboard"), "Keyboard");
    }

    #[test]
    fn physical_pixels_become_css_pixels() {
        let got = to_camera_inputs(
            &WindowInput::MouseDown {
                button: 0,
                x: 200.0,
                y: 100.0,
            },
            2.0,
        );
        assert_eq!(
            got,
            vec![CameraInput::MouseDown {
                button: 0,
                x: 100.0,
                y: 50.0
            }]
        );
        let got = to_camera_inputs(
            &WindowInput::Resize {
                width: 1280,
                height: 800,
            },
            2.0,
        );
        assert_eq!(
            got,
            vec![CameraInput::Resize(ClientRect {
                left: 0.0,
                top: 0.0,
                width: 640.0,
                height: 400.0
            })]
        );
        // Broken scale factors fall back to 1.
        let got = to_camera_inputs(&WindowInput::MouseMove { x: 3.0, y: 4.0 }, f64::NAN);
        assert_eq!(got, vec![CameraInput::MouseMove { x: 3.0, y: 4.0 }]);
    }

    #[test]
    fn blur_forgets_the_cursor_and_keeps_the_keys() {
        let got = to_camera_inputs(&WindowInput::Focus { focused: false }, 1.0);
        assert_eq!(got, vec![CameraInput::Blur]);
        assert!(to_camera_inputs(&WindowInput::Focus { focused: true }, 1.0).is_empty());
        assert_eq!(
            to_camera_inputs(&WindowInput::CursorLeft, 1.0),
            vec![CameraInput::MouseLeave]
        );
    }

    fn drag_rig_at_scale_1_5() -> CameraRig {
        let mut rig = CameraRig::new(1280, 800);
        rig.apply(&WindowInput::ScaleFactor { scale: 1.5 });
        rig.set_map(40, 30, 1);
        rig
    }

    /// Web dead zone (camera.ts:175-206 @07d2fbd72): `DRAG_THRESHOLD_PX` = 6 CSS px,
    /// strict `<`, the drag starts from the threshold point. At DPI 1.5 the threshold
    /// is 9 physical px: 8.9 physical px (5.93 CSS) is still a click, 9.0 (6.0 CSS) arms.
    #[test]
    fn drag_dead_zone_is_six_css_pixels_at_scale_1_5() {
        let mut rig = drag_rig_at_scale_1_5();
        let start = rig.view_proj();
        rig.apply(&WindowInput::MouseDown {
            button: 0,
            x: 300.0,
            y: 300.0,
        });
        assert!(!rig.apply(&WindowInput::MouseMove { x: 308.9, y: 300.0 }));
        rig.tick(1.0 / 60.0);
        assert_eq!(rig.view_proj(), start, "a click-sized move does not pan");
        assert!(!rig.apply(&WindowInput::MouseMove { x: 309.0, y: 300.0 }));
        rig.tick(1.0 / 60.0);
        assert_eq!(
            rig.view_proj(),
            start,
            "arming starts from the threshold point"
        );
        assert!(rig.apply(&WindowInput::MouseMove { x: 327.0, y: 300.0 }));
        rig.tick(1.0 / 60.0);
        assert_ne!(rig.view_proj(), start, "an armed drag pans the map");
        rig.apply(&WindowInput::MouseUp);
    }

    /// Web `dblclick` (main.ts:32721) moves no camera: two presses in place with a
    /// jitter under the dead zone leave the view unchanged. The 3D window has no
    /// hex panel or world-map unit mode for the web action to open.
    /// The name says "double click", but `WindowInput` has no `dblclick` variant:
    /// the input page sends only the two press/release pairs of a double click
    /// (see `map3dInput.test.mjs`), and this test sends exactly those pairs.
    #[test]
    fn double_click_in_place_does_not_move_the_camera() {
        let mut rig = drag_rig_at_scale_1_5();
        let start = rig.view_proj();
        for _ in 0..2 {
            assert!(!rig.apply(&WindowInput::MouseDown {
                button: 0,
                x: 300.0,
                y: 300.0,
            }));
            assert!(!rig.apply(&WindowInput::MouseMove { x: 302.0, y: 301.0 }));
            assert!(!rig.apply(&WindowInput::MouseUp));
        }
        rig.tick(1.0 / 60.0);
        assert_eq!(rig.view_proj(), start);
    }

    /// Web: `mousedown` ignores buttons other than 0 (camera.ts:165) and a move
    /// without a pressed button does nothing (camera.ts:181). Leaving the canvas
    /// (`mouseleave`, camera.ts:213) does not end a drag; `mouseup` does.
    #[test]
    fn other_buttons_and_release_outside_follow_the_web_controller() {
        let mut rig = drag_rig_at_scale_1_5();
        let start = rig.view_proj();
        rig.apply(&WindowInput::MouseDown {
            button: 2,
            x: 300.0,
            y: 300.0,
        });
        assert!(!rig.apply(&WindowInput::MouseMove { x: 400.0, y: 300.0 }));
        assert!(!rig.apply(&WindowInput::MouseMove { x: 420.0, y: 300.0 }));
        rig.apply(&WindowInput::MouseUp);
        assert!(!rig.apply(&WindowInput::MouseMove { x: 500.0, y: 300.0 }));
        assert_eq!(rig.view_proj(), start);
        rig.apply(&WindowInput::MouseDown {
            button: 0,
            x: 300.0,
            y: 300.0,
        });
        rig.apply(&WindowInput::MouseMove { x: 330.0, y: 300.0 });
        rig.apply(&WindowInput::CursorLeft);
        assert!(rig.apply(&WindowInput::MouseMove { x: 360.0, y: 300.0 }));
        rig.apply(&WindowInput::MouseUp);
        rig.tick(1.0 / 60.0);
        let after_up = rig.view_proj();
        assert!(!rig.apply(&WindowInput::MouseMove { x: 420.0, y: 300.0 }));
        assert!(!rig.apply(&WindowInput::MouseMove { x: 440.0, y: 300.0 }));
        rig.tick(1.0 / 60.0);
        assert_eq!(rig.view_proj(), after_up, "no pan after mouseup");
    }

    /// Web: any button release ends a map drag, not only the one that started it
    /// (D2-63, `tabela-web.md` in `R-CLAUDE-R3D-D2-MYSZ-I-PRZEWIJANIE-MAIN-20261224`,
    /// the third-button row). The map's `ButtonUp` input must end the drag like
    /// `MouseUp` does, so it is tested here on its own path.
    #[test]
    fn button_up_of_any_button_ends_the_map_drag() {
        let mut rig = drag_rig_at_scale_1_5();
        rig.apply(&WindowInput::ButtonDown {
            button: 0,
            x: 300.0,
            y: 300.0,
        });
        // `apply` reports only a change of the view: the arming move (330) does
        // not pan yet, the next one does.
        assert!(!rig.apply(&WindowInput::MouseMove { x: 330.0, y: 300.0 }));
        assert!(rig.apply(&WindowInput::MouseMove { x: 360.0, y: 300.0 }));
        rig.apply(&WindowInput::ButtonUp {
            button: 2,
            x: 360.0,
            y: 300.0,
        });
        rig.tick(1.0 / 60.0);
        let after_up = rig.view_proj();
        assert!(!rig.apply(&WindowInput::MouseMove { x: 420.0, y: 300.0 }));
        rig.tick(1.0 / 60.0);
        assert_eq!(rig.view_proj(), after_up, "no pan after a ButtonUp");
    }

    #[test]
    fn json_payload_of_the_input_event_parses() {
        let w: WindowInput =
            serde_json::from_str(r#"{"kind":"wheel","x":1,"y":2,"deltaY":-120}"#).unwrap();
        assert_eq!(
            w,
            WindowInput::Wheel {
                x: 1.0,
                y: 2.0,
                delta_y: -120.0
            }
        );
        let k: WindowInput = serde_json::from_str(r#"{"kind":"keyDown","key":"KeyA"}"#).unwrap();
        assert_eq!(k, WindowInput::KeyDown { key: "KeyA".into() });
        let s: WindowInput = serde_json::from_str(r#"{"kind":"scaleFactor","scale":1.5}"#).unwrap();
        assert_eq!(s, WindowInput::ScaleFactor { scale: 1.5 });
    }

    #[test]
    fn old_and_new_key_payloads_are_accepted() {
        let read = |s: &str| serde_json::from_str::<WindowInput>(s).expect("accepted");
        let old = read(r#"{"kind":"keyUp","key":"w"}"#);
        assert_eq!(old, WindowInput::KeyUp { key: "w".into() });
        let new = read(r#"{"kind":"codeDown","key":"z","code":"KeyW"}"#);
        let event = new.key_event().expect("key");
        assert_eq!((event.down, event.key, event.code), (true, "z", "KeyW"));
        // `main` sends both fields too (`main_window_input_is_a_closed_list`).
        assert!(old.is_main_key() && new.is_main_key());
        assert_eq!(read(r#"{"kind":"mouseUp"}"#).key_event(), None);
    }

    /// Two physical keys typing the same key: like in the web the first
    /// release ends the pan, and the second one must not end a new press.
    #[test]
    fn a_release_frees_what_its_own_key_typed() {
        let mut rig = rig();
        let mut key = |down: bool, key: &str, code: &str| {
            let (key, code) = (key.to_owned(), code.to_owned());
            rig.apply(&if down {
                WindowInput::CodeDown { key, code }
            } else {
                WindowInput::CodeUp { key, code }
            });
            rig.tick(1.0 / 60.0)
        };
        assert!(key(true, "ArrowLeft", "Numpad4"));
        assert!(key(true, "ArrowLeft", "ArrowLeft"));
        assert!(!key(false, "ArrowLeft", "ArrowLeft"));
        assert!(key(true, "ArrowLeft", "ArrowLeft"));
        // NumLock switched meanwhile: the numpad key no longer owns the arrow.
        assert!(key(false, "4", "Numpad4"));
        assert!(!key(false, "ArrowLeft", "ArrowLeft"));
    }

    #[test]
    fn no_map_no_camera() {
        let mut rig = CameraRig::new(800, 600);
        assert!(!rig.apply(&WindowInput::Wheel {
            x: 1.0,
            y: 1.0,
            delta_y: 1.0
        }));
        assert!(!rig.tick(1.0 / 60.0));
        assert!(rig.view_proj().is_none());
    }

    #[test]
    fn start_camera_is_the_web_world_map_camera() {
        let rig = rig();
        let web = CameraController::for_world_map(40, 30, client_rect(1280, 800, 1.0));
        assert_eq!(rig.focus_state(), Some(web.focus_state()));
        assert_eq!(
            rig.view_proj(),
            Some(web.view_proj_wgpu(far_clip_roblox(40, 30), 1280, 800))
        );
    }

    #[test]
    fn input_sequence_gives_the_controller_view_proj() {
        // Same events straight into the web controller (CSS px = physical / 2).
        let mut rig = CameraRig::new(1280, 800);
        rig.apply(&WindowInput::ScaleFactor { scale: 2.0 });
        rig.set_map(40, 30, 1);
        let mut web = CameraController::for_world_map(40, 30, client_rect(1280, 800, 2.0));
        let seq = [
            WindowInput::MouseDown {
                button: 0,
                x: 400.0,
                y: 400.0,
            },
            WindowInput::MouseMove { x: 500.0, y: 460.0 },
            WindowInput::MouseUp,
            WindowInput::Wheel {
                x: 400.0,
                y: 400.0,
                delta_y: -100.0,
            },
            WindowInput::KeyDown { key: "KeyD".into() },
        ];
        for ev in &seq {
            rig.apply(ev);
        }
        rig.tick(1.0 / 60.0);
        for ci in [
            CameraInput::MouseDown {
                button: 0,
                x: 200.0,
                y: 200.0,
            },
            CameraInput::MouseMove { x: 250.0, y: 230.0 },
            CameraInput::MouseUp,
            CameraInput::Wheel {
                x: 200.0,
                y: 200.0,
                delta_y: -100.0,
            },
            CameraInput::KeyDown("d".into()),
            CameraInput::Frame { dt: 1.0 / 60.0 },
        ] {
            web.apply(&ci, &NoGate);
        }
        assert_eq!(rig.focus_state(), Some(web.focus_state()));
        assert_eq!(
            rig.view_proj(),
            Some(web.view_proj_wgpu(far_clip_roblox(40, 30), 1280, 800))
        );
        assert_ne!(
            rig.view_proj(),
            CameraRig::new(1280, 800).tap_map(40, 30).view_proj(),
            "the view moved away from the start camera"
        );
    }

    #[test]
    fn change_reports_drive_redraws() {
        let mut rig = rig();
        // In the middle: a cursor at the screen edge pans by itself.
        assert!(!rig.apply(&WindowInput::MouseMove { x: 640.0, y: 400.0 }));
        assert!(rig.apply(&WindowInput::Wheel {
            x: 5.0,
            y: 5.0,
            delta_y: 1.0
        }));
        assert!(!rig.tick(1.0 / 60.0), "no key held: no pan");
        rig.apply(&WindowInput::KeyDown {
            key: "ArrowUp".into(),
        });
        assert!(rig.tick(1.0 / 60.0), "held key pans each frame");
        rig.apply(&WindowInput::Focus { focused: false });
        assert!(rig.tick(1.0 / 60.0), "web blur keeps the key held");
        for release in release_pan_keys() {
            rig.apply(&release);
        }
        assert!(!rig.tick(1.0 / 60.0), "the UI window took the focus");
    }

    #[test]
    fn refresh_keeps_the_view_new_map_resets_it() {
        let mut rig = rig();
        rig.apply(&WindowInput::Wheel {
            x: 1.0,
            y: 1.0,
            delta_y: 1.0,
        });
        let moved = rig.focus_state();
        rig.set_map(40, 30, 1);
        assert_eq!(rig.focus_state(), moved);
        rig.set_map(8, 5, 1);
        assert_eq!(
            rig.focus_state(),
            Some(CameraController::for_world_map(8, 5, client_rect(1280, 800, 1.0)).focus_state())
        );
    }

    #[test]
    fn new_session_with_the_same_map_size_resets_the_view() {
        let mut rig = rig();
        let start = rig.focus_state();
        rig.apply(&WindowInput::Wheel {
            x: 1.0,
            y: 1.0,
            delta_y: 1.0,
        });
        assert_ne!(rig.focus_state(), start, "wheel moved the camera");
        rig.set_map(40, 30, 1);
        assert_ne!(rig.focus_state(), start, "same session keeps the view");
        rig.set_map(40, 30, 2);
        assert_eq!(rig.focus_state(), start, "new game = web start camera");
    }

    /// `frontend-v2/public/map3d/input.js` output (regenerate with
    /// `node src/gpu3d/testdata/gen-map3d-input.cjs`) parses as [`WindowInput`].
    #[test]
    fn page_script_events_parse_as_window_input() {
        let json = include_str!("testdata/map3d-input.json");
        let inputs: Vec<WindowInput> = serde_json::from_str(json).expect("fixture parses");
        // The key session after these events is checked in `mod.rs`
        // (`page_keys_pan_the_camera_like_the_web`).
        assert_eq!(
            inputs[..10],
            [
                WindowInput::MouseDown {
                    button: 0,
                    x: 150.0,
                    y: 60.0
                },
                WindowInput::MouseMove { x: 165.75, y: 63.0 },
                WindowInput::MouseRelease {
                    button: 0,
                    x: 165.75,
                    y: 63.0
                },
                WindowInput::MouseUp,
                WindowInput::Wheel {
                    x: 30.0,
                    y: 45.0,
                    delta_y: -120.0
                },
                WindowInput::KeyDown { key: "w".into() },
                WindowInput::KeyDown {
                    key: "ArrowUp".into()
                },
                WindowInput::KeyUp {
                    key: "ArrowUp".into()
                },
                WindowInput::Focus { focused: false },
                WindowInput::CursorLeft,
            ]
        );
        let script = include_str!("../../frontend-v2/public/map3d/input.js");
        assert!(script.contains("var COMMAND = 'gpu3d_input';"));
        assert!(script.contains("tauri.core.invoke(COMMAND, { input: input })"));
        assert!(
            !script.contains("emitTo"),
            "input goes through the sender-checked command"
        );
    }

    impl CameraRig {
        fn tap_map(mut self, w: u32, h: u32) -> Self {
            self.set_map(w, h, 1);
            self
        }
    }

    // ── R-CLAUDE-R3D-KAMERA-SKOK-20261223: web `focusAt` on a hex ──

    fn web_hex_world(q: i32, r: i32) -> (f64, f64) {
        civ_renderer::pick::hex::axial_to_world_f(
            f64::from(q),
            f64::from(r),
            civ_renderer::pick::hex::HEX_R,
        )
    }

    #[test]
    fn focus_hex_jumps_instantly_to_hex_world_position_with_web_dist() {
        let mut rig = CameraRig::new(1280, 800);
        rig.set_map(168, 120, 1);
        // City/event focus at dist 22 (`main.ts:27043`, `:27082`).
        assert!(rig.apply(&WindowInput::FocusHex {
            q: 40,
            r: 33,
            dist: Some(22.0)
        }));
        let (x, z) = web_hex_world(40, 33);
        let f = rig.focus_state().unwrap();
        assert!((f.x - x).abs() < 1e-9 && (f.z - z).abs() < 1e-9);
        assert!((f.dist - 22.0).abs() < 1e-9);
        // Instant like the web (no lerp): a frame with no keys changes nothing.
        assert!(!rig.tick(1.0 / 60.0));
        assert_eq!(rig.focus_state(), Some(f));
        // Same result as the web controller fed with `focusAt`.
        let mut web = CameraController::for_world_map(168, 120, client_rect(1280, 800, 1.0));
        web.focus_at(x, z, Some(22.0));
        assert_eq!(rig.focus_state(), Some(web.focus_state()));
        assert_eq!(
            rig.pick_camera(),
            Some(web.pick_camera(rig.pick_camera().unwrap().far))
        );
    }

    #[test]
    fn focus_hex_without_dist_keeps_current_distance() {
        let mut rig = CameraRig::new(1280, 800);
        rig.set_map(168, 120, 1);
        rig.apply(&WindowInput::Wheel {
            x: 640.0,
            y: 400.0,
            delta_y: 120.0,
        });
        let dist = rig.focus_state().unwrap().dist;
        // Unit / minimap focus keeps the zoom (`main.ts:7111`, `:26981`).
        assert!(rig.apply(&WindowInput::FocusHex {
            q: 10,
            r: 7,
            dist: None
        }));
        assert!((rig.focus_state().unwrap().dist - dist).abs() < 1e-12);
        // Already there: no move, no redraw.
        assert!(!rig.apply(&WindowInput::FocusHex {
            q: 10,
            r: 7,
            dist: None
        }));
    }

    #[test]
    fn focus_hex_respects_zoom_limits_on_168x120_edges() {
        let mut rig = CameraRig::new(1280, 800);
        rig.set_map(168, 120, 1);
        let max = civ_renderer::pick::camera::max_zoom_dist(168, 120);
        let min = civ_renderer::pick::camera::MIN_DIST;
        for (q, r, d) in [
            (0, 0, 0.5),
            (167, 119, 1.0e6),
            (-83, 119, 8.0),
            (167, 0, f64::NAN),
        ] {
            let before = rig.focus_state().unwrap().dist;
            rig.apply(&WindowInput::FocusHex {
                q,
                r,
                dist: Some(d),
            });
            let f = rig.focus_state().unwrap();
            let (x, z) = web_hex_world(q, r);
            assert!(
                (f.x - x).abs() < 1e-9 && (f.z - z).abs() < 1e-9,
                "target = hex, unclamped like web"
            );
            assert!(
                f.dist >= min - 1e-12 && f.dist <= max + 1e-9,
                "dist {} in [{min}, {max}]",
                f.dist
            );
            if d.is_nan() {
                assert!(
                    (f.dist - before).abs() < 1e-12,
                    "non-finite dist = keep current"
                );
            }
        }
    }

    #[test]
    fn focus_hex_payload_and_no_map_noop() {
        let v: WindowInput =
            serde_json::from_value(serde_json::json!({"kind": "focusHex", "q": 3, "r": -2}))
                .unwrap();
        assert_eq!(
            v,
            WindowInput::FocusHex {
                q: 3,
                r: -2,
                dist: None
            }
        );
        let v: WindowInput = serde_json::from_value(
            serde_json::json!({"kind": "focusHex", "q": 3, "r": 4, "dist": 28.0}),
        )
        .unwrap();
        assert_eq!(
            v,
            WindowInput::FocusHex {
                q: 3,
                r: 4,
                dist: Some(28.0)
            }
        );
        let mut empty = CameraRig::new(800, 600);
        assert!(!empty.apply(&WindowInput::FocusHex {
            q: 1,
            r: 1,
            dist: Some(22.0)
        }));
        assert!(to_camera_inputs(
            &WindowInput::FocusHex {
                q: 1,
                r: 1,
                dist: None
            },
            1.0
        )
        .is_empty());
    }

    /// Web city panel (`main.ts:6589-6605`): the first open remembers the
    /// camera, switching the city does not, closing returns to it once.
    #[test]
    fn city_panel_focus_is_saved_once_and_restored() {
        let mut rig = CameraRig::new(1280, 800);
        rig.set_map(168, 120, 1);
        let hex = |q, r, dist| WindowInput::FocusHex { q, r, dist };
        rig.apply(&hex(12, 9, Some(31.0)));
        let world = rig.focus_state();
        assert!(!rig.apply(&WindowInput::SaveFocus), "saving moves nothing");
        assert!(rig.apply(&hex(40, 33, Some(17.6))));
        assert!(!rig.apply(&WindowInput::SaveFocus));
        assert!(rig.apply(&hex(50, 20, Some(21.4))));
        assert!(rig.apply(&WindowInput::RestoreFocus));
        assert_eq!(rig.focus_state(), world);
        rig.apply(&hex(1, 1, None));
        assert!(!rig.apply(&WindowInput::RestoreFocus), "restored only once");
        // A new session drops the camera of the old one.
        rig.apply(&WindowInput::SaveFocus);
        rig.set_map(168, 120, 2);
        let start = rig.focus_state();
        assert!(!rig.apply(&WindowInput::RestoreFocus));
        assert_eq!(rig.focus_state(), start);
    }
}
