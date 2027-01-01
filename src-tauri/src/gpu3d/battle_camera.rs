//! Keyboard and mouse control of the battle camera
//! (R-CLAUDE-R3D-D2-KAMERA-BITWY-KLAWIATURA-20261223,
//! R-CLAUDE-R3D-D2-BITWA-MYSZ-20261224).
//!
//! The camera maths is the web code already ported in
//! `civ_renderer::battle::view` ([`BattleView`]: `_onKeyZoom`, `_setPanKey`,
//! `_tickZoom`, `_tickCameraPanKeys`, `_clampCamTarget`, `_onWheel`,
//! `gra/src/battle/battleScene.ts:10765-10863` @07d2fbd72) and [`DragPan`]
//! (`_onPanDown`, `_onPanMove`, `_onPanUp`, `:12165-12384`). This module feeds
//! it with the window inputs and runs its frame on the camera the battle is
//! drawn with.
//!
//! Mouse: the left, the middle and the right button drag the field from the
//! first pixel; the first button held starts the drag, the last one released
//! ends it (`pointerdown`, `pointerup`; the buttons in between come as
//! [`WindowInput::ButtonDown`] and [`WindowInput::ButtonUp`] and do nothing
//! here). The wheel zooms to the centre of the picture, wherever the
//! cursor is. The left button does not drag while the armies are deployed (it
//! selects units there, which this window cannot do yet). It does in the
//! running battle: the engine fights every battle in the AUTO mode
//! (`_manualMode = false`), the manual mode of the web is not ported.
//!
//! Speed: the web moves the camera by a fixed step per `requestAnimationFrame`
//! callback (`:9279-9281`), not per second. Here it is one step per window
//! frame: both follow the refresh rate of the monitor (the surface presents
//! with Fifo), so on the same monitor the speed is the same. The world camera
//! differs (`CameraController` scales its step to 60 frames per second).
//!
//! Minimap (R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224): a click puts the
//! target on a tile, a drag moves it from where it was at the press
//! (`:11836-11877`). Neither is held inside the field: the web does not call
//! `_clampCamTarget` there, only the next pan key or mouse drag does.
//! While nothing can be shown (minimised or covered window) the web gets no
//! callbacks and the camera waits; the same holds here (`shown`).

use std::cell::RefCell;

use civ_renderer::battle::field::{cell_to_world, BattleCamera, BF_COLS, BF_ROWS, TILE_S};
use civ_renderer::battle::view::{BattleView, Canvas, DragPan};
use civ_renderer::pick::hex::ClientRect;

use super::battle::BattleOverlay;
use super::camera::{CameraRig, WindowInput};
use super::pacing::LoopState;

/// What the mouse finds on the screen.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BattlePhase {
    /// `deployPhase`.
    Deploy,
    /// The fight, also while paused.
    Fight,
    /// `finished`: the end screen covers the whole page
    /// (`endScreen1E.ts:109-122`), so its canvas gets neither the wheel nor a
    /// press. The window listeners still end or go on with a drag.
    Finished,
}

/// What the player does on the minimap.
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum MinimapMove {
    /// A press: a drag may begin.
    Grab,
    /// The cursor since the press, in widths and heights of the minimap.
    Drag { dx: f64, dy: f64 },
    /// A click on a tile.
    Go { col: f64, row: f64 },
}

/// What the cursor did over the field, for the card of a unit
/// ([`super::battle_layer`]).
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Pointer {
    /// `pointermove` at this point, CSS pixels.
    At(f64, f64),
    /// `pointermove` while a drag moves the field (`this.panning`).
    Dragging,
    /// `pointerleave`.
    Left,
}

/// Held pan keys, mouse drag and canvas state of one battle. A battle gets a
/// new one, so nothing is held when it opens (web: `_camPanKeys` and `panning`
/// are fields of the new `BattleScene`, `:2149-2153`; its listeners live from
/// the constructor to `dispose()`, `:3502-3529`, `:3771-3790`).
#[derive(Debug, Clone)]
pub struct BattleCameraControl {
    view: BattleView,
    drag: DragPan,
    /// A drag moved the camera since the last frame.
    dragged: bool,
    /// Moves of the minimap since the last frame.
    minimap: RefCell<Vec<MinimapMove>>,
    /// Target of the camera at the press on the minimap
    /// (`_minimapDragStart.camX`, `.camZ`).
    grabbed: Option<(f64, f64)>,
    /// The cursor since the last frame; events of one kind in a row are one.
    pointer: RefCell<Vec<Pointer>>,
}

impl BattleCameraControl {
    /// The control of a battle that opens with `camera`.
    #[must_use]
    pub fn new(camera: BattleCamera) -> Self {
        Self {
            // The first frame takes the size of the canvas.
            view: BattleView::new(camera, (0.0, 0.0)),
            drag: DragPan::default(),
            dragged: false,
            minimap: RefCell::default(),
            grabbed: None,
            pointer: RefCell::default(),
        }
    }

    /// What the cursor has done since the last call.
    pub fn take_pointer(&self) -> Vec<Pointer> {
        self.pointer.take()
    }

    fn note_pointer(&mut self, now: Pointer) {
        let pointer = self.pointer.get_mut();
        let kind = std::mem::discriminant::<Pointer>;
        if pointer.last().is_some_and(|last| kind(last) == kind(&now)) {
            pointer.pop();
        }
        pointer.push(now);
    }

    /// A move of the minimap for the next frame. In the web it moves the camera
    /// at once, which nobody sees before that frame.
    pub fn minimap_move(&self, now: MinimapMove) {
        self.minimap.borrow_mut().push(now);
    }

    /// The moves of the minimap on `self.view` (`:11837-11873`).
    fn move_by_minimap(&mut self) {
        for now in self.minimap.take() {
            let target = &mut self.view.camera.target;
            match now {
                MinimapMove::Grab => {
                    self.grabbed = Some((target.x, target.z));
                    continue;
                }
                MinimapMove::Drag { dx, dy } => {
                    let Some((x, z)) = self.grabbed else {
                        continue;
                    };
                    target.x = x - dx * (f64::from(BF_COLS) * TILE_S);
                    target.z = z - dy * (f64::from(BF_ROWS) * TILE_S);
                }
                MinimapMove::Go { col, row } => {
                    (target.x, target.z) = cell_to_world(col, row);
                }
            }
            self.view.apply_camera();
        }
    }

    /// One window input. `rig` knows the size and the DPI of the window.
    pub fn input(
        &mut self,
        input: &WindowInput,
        rig: &CameraRig,
        phase: BattlePhase,
        drawn: &mut BattleCamera,
    ) {
        match *input {
            WindowInput::MouseDown { button, x, y } => {
                let deploy = phase == BattlePhase::Deploy;
                let manual = false;
                if phase != BattlePhase::Finished
                    && DragPan::pointer_down_pans(button, deploy, manual, !deploy, false)
                {
                    let (x, y) = rig.css_point(x, y);
                    self.drag.down(x, y);
                }
            }
            WindowInput::MouseMove { x, y } => {
                let (x, y) = rig.css_point(x, y);
                self.note_pointer(if self.drag.panning {
                    Pointer::Dragging
                } else {
                    Pointer::At(x, y)
                });
                self.view.camera = *drawn;
                let canvas = canvas_of(&rig.client_rect());
                self.drag.move_to(&mut self.view, x, y, &canvas);
                self.dragged |= self.view.camera.target != drawn.target;
                *drawn = self.view.camera;
            }
            WindowInput::MouseRelease { .. } | WindowInput::MouseUp => self.drag.up(),
            WindowInput::Wheel { delta_y, .. } => {
                if phase != BattlePhase::Finished {
                    self.view.camera = *drawn;
                    self.view.on_wheel(delta_y);
                    drawn.dist_target = self.view.camera.dist_target;
                }
            }
            WindowInput::CursorLeft => self.note_pointer(Pointer::Left),
            _ => self.key(input, drawn),
        }
    }

    /// `keydown` / `keyup` of the pan keys and `keydown` of
    /// the zoom keys. The web pans by `KeyboardEvent.code` (the place on the
    /// keyboard, `:10828-10832`) and zooms by `key` (`:10803`); an event
    /// without a `code` pans by its `key`. The camera itself moves in [`Self::frame`]. As in the
    /// web, Ctrl/Alt/Shift are not checked, every `keydown` repeat zooms by
    /// another step and a focus loss releases nothing. The 3D window has no
    /// text fields (web: `isEditableTarget`, pan keys only).
    fn key(&mut self, input: &WindowInput, drawn: &mut BattleCamera) {
        let Some(event) = input.key_event() else {
            return;
        };
        if event.down {
            self.view.camera = *drawn;
            self.view.on_key_zoom(event.key);
            drawn.dist_target = self.view.camera.dist_target;
        }
        let code = match event.code {
            "" => pan_key_code(event.key),
            code => Some(code),
        };
        if let Some(code) = code {
            self.view.set_pan_key(code, event.down, false);
        }
    }

    /// One frame of `_startLoop`, after the moves of the minimap (`_syncRendererSize`, `_tickZoom`,
    /// `_tickCameraPanKeys`; the same in the deploy phase, `:9253-9255`, and
    /// while paused). Returns `true` when the drawn picture changes, also by a
    /// drag since the last frame.
    pub fn frame(&mut self, canvas: &Canvas, drawn: &mut BattleCamera) -> bool {
        let before = (drawn.position, drawn.quaternion);
        self.view.camera = *drawn;
        // Nobody asked: no panels over this battle, or its end.
        self.pointer.get_mut().clear();
        self.move_by_minimap();
        self.view.frame(canvas);
        *drawn = self.view.camera;
        std::mem::take(&mut self.dragged) || (drawn.position, drawn.quaternion) != before
    }
}

/// The DOM `KeyboardEvent.code` the web pan reads (`:10814-10825`) for the
/// `key` of a [`WindowInput`] without a `code`, in any letter case: Shift and Caps
/// Lock do not change a `code`, and `release_pan_keys` sends lower case.
fn pan_key_code(key: &str) -> Option<&'static str> {
    Some(match key.to_ascii_lowercase().as_str() {
        "a" | "keya" => "KeyA",
        "d" | "keyd" => "KeyD",
        "w" | "keyw" => "KeyW",
        "s" | "keys" => "KeyS",
        "arrowleft" => "ArrowLeft",
        "arrowright" => "ArrowRight",
        "arrowup" => "ArrowUp",
        "arrowdown" => "ArrowDown",
        _ => return None,
    })
}

/// The window as the canvas of the battle: whole CSS pixels, like
/// `clientWidth` / `clientHeight`.
#[must_use]
pub fn canvas_of(rect: &ClientRect) -> Canvas {
    Canvas::new(rect.width.round(), rect.height.round(), rect.left, rect.top)
}

/// One window frame of the battle camera; a move asks for a redraw, also when
/// the battle animation stands still. `shown` = the last frame reached the
/// screen (see the module docs).
pub fn tick_battle_camera(
    state: &mut LoopState,
    battle: &mut BattleOverlay,
    rig: &CameraRig,
    shown: bool,
) {
    if shown && state.drawable() && battle.camera_frame(&canvas_of(&rig.client_rect())) {
        state.camera_changed();
    }
}

/// The expected numbers are computed here from the web formulas
/// (`battleScene.ts` @07d2fbd72), not by the ported functions.
#[cfg(test)]
mod tests {
    use super::super::camera::release_pan_keys;
    use super::super::city_pick::CityPickGate;
    use super::super::pacing::{FramePlan, LoopCmd};
    use super::super::runtime::{
        handle_cmd, test_battle, test_to_main, test_world, tick_frame, World,
    };
    use super::super::scene::SessionScene;
    use super::super::state_event::MainEvent;
    use super::super::{
        focus_inputs, parse_input, ui_window_inputs, UI_WINDOW_LABEL, WINDOW_LABEL,
    };
    use super::*;
    use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
    use civ_view_model::BattleViewDto;
    use std::sync::{Arc, Mutex};

    // `:661-672`, `:755`: 68 x 156 tiles of 1.0, playable round(68/√2) = 48 by
    // round(156/√2) = 110, centre tile (33, 77).
    const START: (f64, f64) = (33.0, 77.0);
    // `:3440-3443`.
    const DIST: f64 = 110.0 * 0.92;
    const DIST_MIN: f64 = 110.0 * 0.07;
    const DIST_MAX: f64 = 156.0 * 1.65;
    /// Height of the test window.
    const H: f64 = 800.0;

    /// `:10857-10860`: one frame of one held pan key.
    fn step(dist: f64, h: f64) -> f64 {
        dist * 1.2 / h * 14.0
    }

    fn close(a: f64, b: f64) {
        assert!((a - b).abs() < 1e-9, "{a} != {b}");
    }

    fn battle_dto(deploy: bool, side: &str) -> BattleViewDto {
        let n = usize::try_from(BF_COLS * BF_ROWS).expect("grid");
        serde_json::from_value(serde_json::json!({
            "setup": {
                "grid": { "cols": BF_COLS, "rows": BF_ROWS, "tiles": vec![0; n] },
                "desertPalette": false,
                "siege": false,
                "siegeCiv": "",
                "deploy": deploy.then_some(side),
                "playerSide": side,
                "units": [],
                "fort": { "kind": "none", "towerMaterial": null, "towerRows": [] }
            }
        }))
        .expect("battle view dto")
    }

    /// The window loop of `thread_main` without GPU and surface.
    struct Window {
        engine: Arc<Mutex<EngineBridge<CivEngineAdapter>>>,
        world: World,
        rig: CameraRig,
        state: LoopState,
        now: f64,
    }

    impl Window {
        fn new() -> Self {
            let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
            let generation = engine
                .lock()
                .expect("engine lock")
                .handle(BridgeRequest::new(
                    "gpu3d-battle-camera",
                    EngineCommand::CreateSession {
                        params: Default::default(),
                    },
                ))
                .expect("session")
                .response
                .session_generation
                .expect("generation");
            let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
            let mut rig = CameraRig::new(1280, 800);
            let (w, h) = scene.map_size();
            rig.set_map(w, h, generation);
            rig.focus_hex(40, 33, Some(30.0));
            let mut state = LoopState::new(1280, 800);
            state.frame_ready();
            Self {
                engine,
                world: test_world(scene),
                rig,
                state,
                now: 0.0,
            }
        }

        fn in_battle() -> Self {
            let mut w = Self::new();
            w.battle(Some(&battle_dto(false, "atk")));
            w
        }

        fn battle(&mut self, dto: Option<&BattleViewDto>) {
            test_battle(&mut self.world).sync(dto).expect("battle");
        }

        fn cmd(&mut self, cmd: LoopCmd) {
            handle_cmd(
                &mut self.state,
                &mut self.world,
                &mut self.rig,
                &self.engine,
                cmd,
                |e| panic!("{e}"),
            );
        }

        /// The payload of `input.js` through `gpu3d_input`'s parser.
        fn key(&mut self, kind: &str, key: &str) {
            let payload = serde_json::json!({ "kind": kind, "key": key });
            let input = parse_input(WINDOW_LABEL, payload).expect("accepted");
            self.cmd(LoopCmd::Input(input));
        }

        fn down(&mut self, key: &str) {
            self.key("keyDown", key);
        }

        fn up(&mut self, key: &str) {
            self.key("keyUp", key);
        }

        /// One loop iteration of `dt` seconds; the plan it ends with.
        fn frame_dt(&mut self, dt: f64, shown: bool) -> FramePlan {
            self.now += dt;
            tick_frame(
                &mut self.state,
                &mut self.world,
                &mut self.rig,
                (dt, self.now),
                shown,
                &mut |e| panic!("{e}"),
            );
            let plan = self.state.plan();
            if plan == FramePlan::Redraw {
                self.state.frame_ready();
            }
            plan
        }

        fn frame(&mut self) -> FramePlan {
            self.frame_dt(1.0 / 60.0, true)
        }

        fn cam(&mut self) -> BattleCamera {
            *test_battle(&mut self.world).camera().expect("battle")
        }

        fn at(&mut self, x: f64, z: f64) {
            let cam = self.cam();
            close(cam.target.x, x);
            close(cam.target.z, z);
            // `_applyCamera` (`:10766-10774`): the drawn position follows.
            let d = cam.dist * std::f64::consts::FRAC_1_SQRT_2;
            close(cam.position.x, x);
            close(cam.position.y, d);
            close(cam.position.z, z + d);
        }
    }

    #[test]
    fn every_pan_key_moves_one_web_step_per_frame() {
        let mut w = Window::in_battle();
        let cam = w.cam();
        close(cam.dist, DIST);
        close(cam.dist_min, DIST_MIN);
        close(cam.dist_max, DIST_MAX);
        w.at(START.0, START.1);
        let s = step(DIST, H);
        close(s, 2.1252);
        let (mut x, mut z) = START;
        for (key, dx, dz) in [
            ("a", -1.0, 0.0),
            ("d", 1.0, 0.0),
            ("w", 0.0, -1.0),
            ("s", 0.0, 1.0),
            ("A", -1.0, 0.0),
            ("D", 1.0, 0.0),
            ("W", 0.0, -1.0),
            ("S", 0.0, 1.0),
            ("ArrowLeft", -1.0, 0.0),
            ("ArrowRight", 1.0, 0.0),
            ("ArrowUp", 0.0, -1.0),
            ("ArrowDown", 0.0, 1.0),
        ] {
            w.down(key);
            assert_eq!(w.frame(), FramePlan::Redraw, "{key}: no new frame");
            x += dx * s;
            z += dz * s;
            w.at(x, z);
            w.up(key);
            assert_eq!(w.frame(), FramePlan::Present, "{key}: released");
            w.at(x, z);
        }
    }

    /// One step of `testdata/key-layouts.json`: DOM events with the `key` and
    /// `code` of several layouts. The node test `map3dInput.test.mjs` plays
    /// `dom` on the real `input.js` and checks that it sends `sent`,
    /// `main.cameraKeys.test.mjs` on the real `main.ts` and checks `main`; the
    /// pan directions were compared with the web in Chromium.
    #[derive(serde::Deserialize)]
    struct LayoutStep {
        dom: serde_json::Value,
        sent: Vec<serde_json::Value>,
        main: Vec<serde_json::Value>,
        battle: (f64, f64),
        map: (f64, f64),
        #[serde(default)]
        zoom: i32,
    }

    #[derive(serde::Deserialize)]
    struct Layout {
        name: String,
        steps: Vec<LayoutStep>,
    }

    fn layouts() -> Vec<Layout> {
        serde_json::from_str(include_str!("testdata/key-layouts.json")).expect("fixture")
    }

    impl Window {
        /// The payloads of the window `sender` as `gpu3d_input` takes them; a
        /// copy for `main` stays out.
        fn page(&mut self, sender: &str, step: &LayoutStep) {
            use super::super::window_keys::MapKey;
            let from_main = sender == UI_WINDOW_LABEL;
            for sent in if from_main { &step.main } else { &step.sent } {
                if MapKey::from_payload(sender, sent).is_none() {
                    let input = parse_input(sender, sent.clone()).expect("accepted");
                    self.cmd(LoopCmd::Input(input));
                }
            }
        }

        /// Closer, so that the field margin stops no move.
        fn zoom_in(&mut self) {
            for _ in 0..10 {
                self.down("+");
            }
            for _ in 0..80 {
                self.frame();
            }
        }

        /// Move of the world camera in the next frame, in steps of the web
        /// (`keyPanSpeed * dist / 30`, 0.3 at distance 30).
        fn map_move(&mut self) -> (f64, f64) {
            let at = |w: &Self| w.rig.focus_state().expect("camera");
            let before = at(self);
            self.frame();
            let after = at(self);
            self.rig.focus_hex(40, 33, Some(30.0));
            let steps = |d: f64| (d / 0.3 * 1e6).round() / 1e6;
            (steps(after.x - before.x), steps(after.z - before.z))
        }
    }

    #[test]
    fn keyboard_layouts_pan_the_battle_and_the_map_like_the_web() {
        let mut steps = 0;
        let senders = [WINDOW_LABEL, UI_WINDOW_LABEL];
        for (layout, sender) in layouts().iter().flat_map(|l| senders.map(|s| (l, s))) {
            let mut battle = Window::in_battle();
            battle.zoom_in();
            let mut map = Window::new();
            for (i, step) in layout.steps.iter().enumerate() {
                let what = format!("{sender} {} {i}: {}", layout.name, step.dom);
                let before = battle.cam();
                battle.page(sender, step);
                close(
                    battle.cam().dist_target,
                    before.dist_target * 0.88_f64.powi(-step.zoom),
                );
                battle.frame();
                let cam = battle.cam();
                let s = self::step(cam.dist, H);
                let moved = (
                    ((cam.target.x - before.target.x) / s).round(),
                    ((cam.target.z - before.target.z) / s).round(),
                );
                assert_eq!(moved, step.battle, "battle: {what}");
                map.page(sender, step);
                assert_eq!(map.map_move(), step.map, "map: {what}");
                steps += 1;
            }
        }
        assert!(steps > 200, "{steps}");
    }

    /// A battle opens and closes at any moment of the key session: the map
    /// stands still in it, moves after it exactly as if it had not been there,
    /// and no key is left held.
    #[test]
    fn no_key_stays_held_over_the_start_and_the_end_of_a_battle() {
        let dto = battle_dto(false, "atk");
        let mut w = Window::new();
        let senders = [WINDOW_LABEL, UI_WINDOW_LABEL];
        let layouts = layouts();
        let short = layouts.iter().filter(|l| l.steps.len() <= 10);
        for (layout, sender) in short.flat_map(|l| senders.map(|s| (l, s))) {
            let n = layout.steps.len();
            for open in 0..=n {
                for shut in open..=n {
                    for i in 0..=n {
                        if i == open {
                            w.battle(Some(&dto));
                            w.frame();
                            w.at(START.0, START.1);
                        }
                        if i == shut {
                            w.battle(None);
                        }
                        let fighting = i >= open && i < shut;
                        let held = match i.checked_sub(1) {
                            Some(last) if !fighting => layout.steps[last].map,
                            _ => (0.0, 0.0),
                        };
                        let what = format!("{sender} {} {open}..{shut} at {i}", layout.name);
                        assert_eq!(w.map_move(), held, "{what}");
                        if let Some(step) = layout.steps.get(i) {
                            w.page(sender, step);
                        }
                    }
                    w.battle(Some(&dto));
                    assert_eq!(w.frame(), FramePlan::Present, "{}", layout.name);
                    w.at(START.0, START.1);
                    w.battle(None);
                }
            }
        }
    }

    /// One step of `testdata/main-keys.json`, see `mod.rs`.
    #[derive(serde::Deserialize)]
    struct FocusStep {
        window: String,
        event: String,
        sent: Option<serde_json::Value>,
        pan: (f64, f64),
        /// Pan of a battle; `None` = like the map (`pan`).
        battle: Option<(f64, f64)>,
    }

    /// The keys of both windows with the focus going from one to the other in a
    /// battle: pressed in one and released in the other, no key stays held.
    #[test]
    fn keys_of_both_windows_pan_the_battle_like_the_web() {
        let steps: Vec<FocusStep> =
            serde_json::from_str(include_str!("testdata/main-keys.json")).expect("fixture");
        let mut w = Window::in_battle();
        w.zoom_in();
        let map = w.map_camera();
        for (i, step) in steps.iter().enumerate() {
            let what = format!("step {i}: {} {} {:?}", step.window, step.event, step.sent);
            let inputs = match (step.event.as_str(), step.window.as_str()) {
                ("focus", UI_WINDOW_LABEL) => ui_window_inputs(&tauri::WindowEvent::Focused(true)),
                ("focus", _) => focus_inputs(true, true),
                _ => {
                    let sent = step.sent.iter().cloned();
                    sent.map(|p| parse_input(&step.window, p).expect(&what))
                        .collect()
                }
            };
            for input in inputs {
                w.cmd(LoopCmd::Input(input));
            }
            let before = w.cam();
            w.frame();
            let cam = w.cam();
            let s = self::step(cam.dist, H);
            let moved = (
                ((cam.target.x - before.target.x) / s).round(),
                ((cam.target.z - before.target.z) / s).round(),
            );
            assert_eq!(moved, step.battle.unwrap_or(step.pan), "{what}");
            assert_eq!(w.map_camera(), map, "the map moved: {what}");
        }
    }

    /// One scene of `testdata/battle-city-keys.json`: keys with the city panel
    /// open or closed, over the map or over a battle. `main.cityPanel.test.mjs`
    /// plays it on the real `main.ts` and `input.js`; the expected moves come
    /// from the listeners of the web (`gen-battle-city-keys.cjs`).
    #[derive(serde::Deserialize)]
    struct PanelScene {
        name: String,
        focus: String,
        steps: Vec<PanelStep>,
    }

    #[derive(serde::Deserialize)]
    struct PanelStep {
        /// `open` / `close` of the panel, `battle` / `peace`, `keydown`, `keyup`.
        on: String,
        #[serde(default)]
        sent: Vec<serde_json::Value>,
        /// The key as `main` hears of it.
        event: Option<serde_json::Value>,
        /// `main` moves the camera of the map to the next city.
        #[serde(default)]
        follows: Vec<serde_json::Value>,
        pan: (f64, f64),
        #[serde(default)]
        zoom: i32,
        /// What V, H and P do; the speed is in `window_keys.rs`.
        #[serde(default)]
        acts: Vec<String>,
    }

    impl Window {
        /// `gpu3d_input` of the window `sender`: the keys which `main` gets.
        fn command(&mut self, sender: &str, sent: &[serde_json::Value]) -> Vec<serde_json::Value> {
            use super::super::runtime::{publish_guards, LoopStats};
            use super::super::window_keys::MapKey;
            let mut to_main = Vec::new();
            for sent in sent {
                let mut guards = LoopStats::default();
                publish_guards(&self.world, &self.rig, &mut guards);
                let input = parse_input(sender, sent.clone()).expect("accepted");
                let Some(key) = MapKey::from_payload(sender, sent) else {
                    self.cmd(LoopCmd::Input(input));
                    continue;
                };
                key.route(&guards, |_, key| {
                    to_main.push(serde_json::to_value(key)?);
                    Ok::<_, serde_json::Error>(())
                })
                .expect("emit");
            }
            to_main
        }

        /// Pan of the next frame in steps of the camera on the screen; the
        /// other camera must stand still.
        fn pan(&mut self, what: &str) -> (f64, f64) {
            let map = |w: &Self| w.rig.focus_state().expect("camera");
            let (battle, before) = (test_battle(&mut self.world).camera().copied(), map(self));
            self.frame();
            let after = map(self);
            let (from, to, step) = match battle {
                Some(from) => {
                    assert_eq!(before, after, "the map moved: {what}");
                    let to = self.cam();
                    let (from, step) = (from.target, step(to.dist, H));
                    ((from.x, from.z), (to.target.x, to.target.z), step)
                }
                None => (
                    (before.x, before.z),
                    (after.x, after.z),
                    0.3 * before.dist / 30.0,
                ),
            };
            let steps = |d: f64| (d / step * 1e6).round() / 1e6;
            (steps(to.0 - from.0), steps(to.1 - from.1))
        }
    }

    #[test]
    fn panel_and_battle_share_the_keys_like_the_web() {
        let scenes: Vec<PanelScene> =
            serde_json::from_str(include_str!("testdata/battle-city-keys.json")).expect("fixture");
        let dto = battle_dto(false, "atk");
        let mut taken = 0;
        for scene in &scenes {
            let mut w = Window::new();
            for (i, step) in scene.steps.iter().enumerate() {
                let what = format!("{}, step {i}: {} {:?}", scene.name, step.on, step.sent);
                let mut dist = 1.0;
                match step.on.as_str() {
                    "battle" => {
                        w.battle(Some(&dto));
                        w.zoom_in();
                    }
                    "peace" => w.battle(None),
                    // The panel is in `main`, whichever window has the focus.
                    "open" | "close" => {
                        assert!(w.command(UI_WINDOW_LABEL, &step.sent).is_empty());
                        assert_eq!(w.rig.city_panel_open(), step.on == "open", "{what}");
                    }
                    _ => {
                        let target = |w: &mut Window| {
                            let camera = test_battle(&mut w.world).camera();
                            camera.map_or(1.0, |c| c.dist_target)
                        };
                        dist = target(&mut w);
                        let look = |w: &mut Window| {
                            let a = test_battle(&mut w.world).active()?;
                            Some((a.bars_visible, a.clock.paused()))
                        };
                        let before = look(&mut w);
                        let (panel, battle) = (w.rig.city_panel_open(), before.is_some());
                        let to_main = w.command(&scene.focus, &step.sent);
                        let want = super::super::window_keys::keys_for_main(
                            step.event.as_ref(),
                            &step.sent,
                            panel,
                            battle,
                        );
                        assert_eq!(to_main, want, "{what}");
                        let acts = |name: &str| step.acts.iter().any(|act| act == name);
                        let after = before.map(|(b, p)| (b != acts("bars"), p != acts("pause")));
                        assert_eq!(look(&mut w), after, "{what}");
                        dist = target(&mut w) / dist;
                        w.command(UI_WINDOW_LABEL, &step.follows);
                        let open = w.rig.city_panel_open() && test_battle(&mut w.world).is_open();
                        taken += usize::from(open && !step.follows.is_empty());
                    }
                }
                close(dist, 0.88_f64.powi(-step.zoom));
                assert_eq!(w.pan(&what), step.pan, "{what}");
            }
            // Every key is up: neither the map nor a new battle moves.
            w.battle(None);
            assert_eq!(w.pan(&scene.name), (0.0, 0.0), "{}: the map", scene.name);
            w.battle(Some(&dto));
            assert_eq!(w.pan(&scene.name), (0.0, 0.0), "{}: a battle", scene.name);
        }
        assert!(taken > 20, "{taken}");
    }

    /// The M key of the map window reaches `main` as a mute, once per press; it
    /// is not a camera key.
    #[test]
    fn mute_key_of_the_map_window_reaches_main() {
        use super::super::battle_audio::BattleAudioEvent;
        use super::super::state_event::MainEvent;
        let mut w = Window::in_battle();
        let gate = CityPickGate::default();
        let input = parse_input(
            WINDOW_LABEL,
            serde_json::json!({ "kind": "battleKey", "key": "m", "code": "KeyM" }),
        )
        .expect("accepted");
        w.cmd(LoopCmd::Input(input));
        assert_eq!(
            test_to_main(&mut w.world, &gate),
            [
                MainEvent::BattleAudio(BattleAudioEvent::Gesture),
                MainEvent::BattleAudio(BattleAudioEvent::Mute),
            ]
        );
        let other = parse_input(
            WINDOW_LABEL,
            serde_json::json!({ "kind": "battleKey", "key": "w", "code": "KeyW" }),
        )
        .expect("accepted");
        w.cmd(LoopCmd::Input(other));
        assert_eq!(
            test_to_main(&mut w.world, &gate),
            [MainEvent::BattleAudio(BattleAudioEvent::Gesture)]
        );
    }

    /// Every press in the map window during a battle reaches `main` as a gesture of the battle
    /// audio, also a key which only `main` reads; a release, a move and the map give none.
    #[test]
    fn a_press_in_the_map_window_is_a_gesture_of_the_battle_audio() {
        use super::super::battle_audio::BattleAudioEvent;
        use super::super::runtime::{publish_guards, LoopStats};
        use super::super::state_event::MainEvent;
        use super::super::window_keys::MapKey;
        use super::super::{Gpu3dHandle, SurfaceSlot};
        use serde_json::json;
        /// The payload through `gpu3d_input` and the loop: what `main` hears of the audio.
        fn heard(w: &mut Window, sent: &serde_json::Value) -> Vec<MainEvent> {
            let mut guards = LoopStats::default();
            publish_guards(&w.world, &w.rig, &mut guards);
            let (tx, rx) = std::sync::mpsc::channel();
            let handle = Gpu3dHandle {
                tx: Mutex::new(tx),
                join: Mutex::new(None),
                stats: Arc::new(Mutex::new(guards)),
                surface: Mutex::new(SurfaceSlot {
                    phase: Default::default(),
                    start: None,
                }),
            };
            let input = parse_input(WINDOW_LABEL, sent.clone()).expect("accepted");
            let key = MapKey::from_payload(WINDOW_LABEL, sent);
            handle
                .take(key, input, |_, _| Ok::<_, ()>(()))
                .expect("emit");
            for cmd in rx.try_iter() {
                w.cmd(cmd);
            }
            test_to_main(&mut w.world, &CityPickGate::default())
                .into_iter()
                .filter(|e| matches!(e, MainEvent::BattleAudio(_)))
                .collect()
        }
        let gesture = [MainEvent::BattleAudio(BattleAudioEvent::Gesture)];
        let presses = [
            json!({ "kind": "mouseDown", "button": 0, "x": 5, "y": 5 }),
            json!({ "kind": "buttonDown", "button": 2, "x": 5, "y": 5 }),
            json!({ "kind": "keyDown", "key": "ArrowUp" }),
            json!({ "kind": "codeDown", "key": "x", "code": "KeyX" }),
            json!({ "kind": "battleKey", "key": "h", "code": "KeyH" }),
            json!({ "kind": "keyDown", "key": " ", "code": "Space", "repeat": false }),
            json!({ "kind": "keyDown", "key": "Enter", "code": "Enter", "repeat": false }),
            // Comma goes to `main` only, as a camera payload.
            json!({ "kind": "codeDown", "key": ",", "code": "Comma" }),
        ];
        let quiet = [
            json!({ "kind": "mouseMove", "x": 6, "y": 6 }),
            json!({ "kind": "mouseRelease", "button": 0, "x": 6, "y": 6 }),
            json!({ "kind": "wheel", "x": 6, "y": 6, "deltaY": 100 }),
            json!({ "kind": "keyUp", "key": "ArrowUp" }),
        ];
        let mut w = Window::in_battle();
        for sent in &presses {
            assert_eq!(heard(&mut w, sent), gesture, "{sent}");
        }
        for sent in &quiet {
            assert_eq!(heard(&mut w, sent), [], "{sent}");
        }
        w.battle(None);
        for sent in &presses {
            assert_eq!(heard(&mut w, sent), [], "no battle: {sent}");
        }
    }

    /// The end of the battle plays in the frame its action comes due, and
    /// reaches `main` as the victory sound at the speed of the battle.
    #[test]
    fn battle_end_reaches_main_as_a_sound() {
        use super::super::battle_audio::{BattleAudioEvent, Sound, SoundPlay};
        use super::super::state_event::MainEvent;
        use civ_view_model::battle::{BattleActionDto, BattleActionKindDto, BattleWinner};
        let mut w = Window::in_battle();
        let gate = CityPickGate::default();
        test_battle(&mut w.world)
            .push_actions(&[BattleActionDto {
                t0: 0.0,
                action: BattleActionKindDto::End {
                    winner: BattleWinner::Remis,
                },
            }])
            .expect("push");
        for _ in 0..4 {
            w.frame();
        }
        let speed = test_battle(&mut w.world)
            .active()
            .expect("a battle")
            .clock
            .speed_mul();
        let sent = test_to_main(&mut w.world, &gate);
        assert_eq!(
            sent,
            [MainEvent::BattleAudio(BattleAudioEvent::Sound(SoundPlay {
                sound: Sound::Victory,
                speed_mul: speed,
            }))]
        );
    }

    /// V, H and P act on the battle under the panel too; `v` at the place of
    /// the period (Dvorak) is a key of the panel, so it does not.
    #[test]
    fn battle_keys_work_under_the_city_panel() {
        let bars = |w: &mut Window, key: &str, code: &str| {
            let shown = |w: &mut Window| test_battle(&mut w.world).active().map(|a| a.bars_visible);
            let before = shown(w);
            let sent = serde_json::json!({ "kind": "battleKey", "key": key, "code": code });
            assert!(w.command(WINDOW_LABEL, &[sent]).is_empty());
            shown(w) != before
        };
        let mut w = Window::in_battle();
        w.command(
            UI_WINDOW_LABEL,
            &[serde_json::json!({ "kind": "saveFocus" })],
        );
        assert!(bars(&mut w, "h", "KeyH"));
        assert!(!bars(&mut w, "h", "Period"));
        w.command(
            UI_WINDOW_LABEL,
            &[serde_json::json!({ "kind": "restoreFocus" })],
        );
        assert!(bars(&mut w, "h", "Period"));
    }

    #[test]
    fn diagonal_opposite_and_double_keys_like_the_web() {
        let mut w = Window::in_battle();
        let s = step(DIST, H);
        // Diagonal: both axes at full speed (not normalised).
        w.down("w");
        w.down("d");
        w.frame();
        w.at(START.0 + s, START.1 - s);
        // `W` + `ArrowUp` share one flag: one speed, one release stops both.
        w.up("d");
        w.down("ArrowUp");
        w.frame();
        w.at(START.0 + s, START.1 - 2.0 * s);
        w.up("ArrowUp");
        assert_eq!(w.frame(), FramePlan::Present);
        // Opposite keys cancel: no move, no frame.
        w.down("a");
        w.down("d");
        assert_eq!(w.frame(), FramePlan::Present);
        w.at(START.0 + s, START.1 - 2.0 * s);
        // Caps Lock switched while `A` is held: `code` stays `KeyA`.
        w.up("d");
        w.up("A");
        assert_eq!(w.frame(), FramePlan::Present);
    }

    #[test]
    fn pan_stops_at_the_field_margin_and_then_draws_nothing() {
        let mut w = Window::in_battle();
        // `:10836-10844`: margin max(2, dist * 0.28), field (68-1) x (156-1).
        let margin = DIST * 0.28;
        w.down("d");
        w.down("s");
        for _ in 0..60 {
            w.frame();
        }
        w.at(67.0 - margin, 155.0 - margin);
        assert_eq!(w.frame(), FramePlan::Present, "at the edge: no new frame");
        w.up("d");
        w.up("s");
        w.down("a");
        w.down("w");
        for _ in 0..60 {
            w.frame();
        }
        w.at(margin, margin);
    }

    #[test]
    fn zoom_keys_step_and_ease_like_the_web() {
        for (keys, factor) in [
            (["+", "=", "Add"], 0.88),
            (["-", "_", "Subtract"], 1.0 / 0.88),
        ] {
            for key in keys {
                let mut w = Window::in_battle();
                w.down(key);
                close(w.cam().dist, DIST);
                let target = DIST * factor;
                close(w.cam().dist_target, target);
                let mut dist = DIST;
                for _ in 0..5 {
                    assert_eq!(w.frame(), FramePlan::Redraw, "{key}");
                    dist += (target - dist) * 0.18;
                    close(w.cam().dist, dist);
                    w.at(START.0, START.1);
                }
                // Below 0.01 it snaps, then nothing is drawn any more.
                for _ in 0..40 {
                    w.frame();
                }
                assert_eq!(w.cam().dist.to_bits(), w.cam().dist_target.to_bits());
                assert_eq!(w.frame(), FramePlan::Present);
                // A repeat zooms by another step (web: no `e.repeat` check).
                w.down(key);
                close(w.cam().dist_target, target * factor);
            }
        }
    }

    #[test]
    fn zoom_stops_at_the_web_limits() {
        for (key, limit) in [("+", DIST_MIN), ("-", DIST_MAX)] {
            let mut w = Window::in_battle();
            for _ in 0..30 {
                w.down(key);
            }
            close(w.cam().dist_target, limit);
            for _ in 0..80 {
                w.frame();
            }
            close(w.cam().dist, limit);
            w.down(key);
            assert_eq!(w.frame(), FramePlan::Present, "at the limit");
        }
        // Zoomed out the margin (72.072) is wider than half of the field: the
        // web clamp then puts the target on the margin.
        let mut w = Window::in_battle();
        for _ in 0..30 {
            w.down("-");
        }
        for _ in 0..80 {
            w.frame();
        }
        w.down("a");
        w.frame();
        w.at(DIST_MAX * 0.28, START.1);
    }

    #[test]
    fn step_is_per_window_frame_and_waits_while_nothing_is_shown() {
        // Web: a fixed step per animation frame. At 144 Hz and at 30 Hz a
        // frame moves the camera by the same step, so one second moves it 144
        // or 30 steps, exactly as in a browser on that monitor.
        let mut w = Window::in_battle();
        let s = step(DIST, H);
        w.down("a");
        w.frame_dt(1.0 / 144.0, true);
        w.at(START.0 - s, START.1);
        w.frame_dt(1.0 / 30.0, true);
        w.at(START.0 - 2.0 * s, START.1);
        // Covered window: the browser stops the callbacks.
        assert_eq!(w.frame_dt(1.0 / 60.0, false), FramePlan::Present);
        w.at(START.0 - 2.0 * s, START.1);
        // Minimised window.
        w.cmd(LoopCmd::Resize {
            width: 0,
            height: 0,
        });
        assert_eq!(w.frame(), FramePlan::Idle);
        w.at(START.0 - 2.0 * s, START.1);
    }

    #[test]
    fn resize_and_dpi_change_the_step_like_client_height() {
        let mut w = Window::in_battle();
        w.down("a");
        w.cmd(LoopCmd::Resize {
            width: 1280,
            height: 400,
        });
        assert_eq!(w.frame(), FramePlan::Redraw);
        let x = START.0 - step(DIST, 400.0);
        w.at(x, START.1);
        // 400 px at 150% = 266.67 CSS px; `clientHeight` is 267. The world
        // rig under the battle learns the DPI too.
        w.cmd(LoopCmd::Input(WindowInput::ScaleFactor { scale: 1.5 }));
        w.up("a");
        w.down("d");
        w.frame();
        w.at(x + step(DIST, 267.0), START.1);
    }

    #[test]
    fn deploy_phase_moves_the_camera_too() {
        let mut w = Window::new();
        w.battle(Some(&battle_dto(true, "atk")));
        w.down("w");
        assert_eq!(w.frame(), FramePlan::Redraw);
        w.at(START.0, START.1 - step(DIST, H));
    }

    #[test]
    fn focus_loss_keeps_the_keys_and_the_ui_window_releases_them() {
        let mut w = Window::in_battle();
        let s = step(DIST, H);
        w.down("ArrowRight");
        w.down("s");
        w.cmd(LoopCmd::Input(WindowInput::Focus { focused: false }));
        w.frame();
        w.at(START.0 + s, START.1 + s);
        for input in release_pan_keys() {
            w.cmd(LoopCmd::Input(input));
        }
        assert_eq!(w.frame(), FramePlan::Present);
    }

    #[test]
    fn world_camera_stands_during_a_battle_and_each_battle_starts_fresh() {
        let mut w = Window::new();
        let world = (w.rig.focus_state(), w.rig.view_proj());
        // Held since before the battle: the new battle does not know the key
        // until its next `keydown` repeat.
        w.down("d");
        w.battle(Some(&battle_dto(false, "atk")));
        w.frame();
        w.at(START.0, START.1);
        w.down("d");
        w.frame();
        w.at(START.0 + step(DIST, H), START.1);
        w.up("d");
        for key in ["w", "-", "ArrowLeft", "+", "+"] {
            w.down(key);
            w.frame();
            w.up(key);
        }
        assert_eq!((w.rig.focus_state(), w.rig.view_proj()), world);
        // Wheel and drag must not reach the map under the battle either.
        for input in [
            WindowInput::Wheel {
                x: 640.0,
                y: 360.0,
                delta_y: 100.0,
            },
            WindowInput::MouseDown {
                button: 0,
                x: 640.0,
                y: 360.0,
            },
            // The first move only arms the drag, the second one pans.
            WindowInput::MouseMove { x: 500.0, y: 300.0 },
            WindowInput::MouseMove { x: 400.0, y: 250.0 },
            WindowInput::MouseUp,
        ] {
            w.cmd(LoopCmd::Input(input.clone()));
            w.frame();
            assert_eq!(
                (w.rig.focus_state(), w.rig.view_proj()),
                world,
                "{input:?} moved the world camera"
            );
        }
        // Still held when the battle ends.
        w.down("s");
        w.frame();
        w.battle(None);
        w.up("s");
        w.frame();
        assert_eq!((w.rig.focus_state(), w.rig.view_proj()), world);
        // The next battle: start camera, no key held.
        w.battle(Some(&battle_dto(false, "def")));
        w.frame();
        w.at(START.0, START.1);
        close(w.cam().dist_target, DIST);
        // Without a battle the keys drive the world camera again.
        w.battle(None);
        w.down("d");
        w.frame();
        assert_ne!(w.rig.focus_state(), world.0);
    }

    #[test]
    fn still_battle_draws_only_when_the_camera_moves() {
        let mut w = Window::in_battle();
        for _ in 0..5 {
            assert_eq!(w.frame(), FramePlan::Present, "idle battle");
        }
        // Other battle keys are not camera keys.
        for key in ["v", "p", "h", "i", "r", "m", " ", "Escape", "Shift"] {
            w.down(key);
            assert_eq!(w.frame(), FramePlan::Present, "{key}");
        }
        w.down("w");
        assert_eq!(w.frame(), FramePlan::Redraw);
        w.up("w");
        assert_eq!(w.frame(), FramePlan::Present);
    }

    /// One step of `testdata/battle-mouse.json`. The node test
    /// `map3dInput.test.mjs` plays `dom` on the real `input.js` and checks that
    /// it sends `sent`; `web` was compared with the real `BattleScene` in
    /// Chromium (the header of `gen-battle-mouse.cjs`).
    #[derive(serde::Deserialize)]
    struct MouseStep {
        event: String,
        sent: Option<serde_json::Value>,
        n: Option<u32>,
        size: Option<(f64, f64)>,
        /// `camTarget.x`, `camTarget.z`, `camDist`, `camDistTarget`.
        web: [f64; 4],
    }

    #[derive(serde::Deserialize)]
    struct MouseCase {
        name: String,
        dpr: f64,
        deploy: bool,
        steps: Vec<MouseStep>,
    }

    fn mouse_cases() -> Vec<MouseCase> {
        serde_json::from_str(include_str!("testdata/battle-mouse.json")).expect("fixture")
    }

    impl Window {
        /// A page of `w` x `h` CSS pixels.
        fn page_size(&mut self, (w, h): (f64, f64), dpr: f64) {
            #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
            let px = |css: f64| (css * dpr).round() as u32;
            self.cmd(LoopCmd::Input(WindowInput::ScaleFactor { scale: dpr }));
            let (width, height) = (px(w), px(h));
            self.cmd(LoopCmd::Resize { width, height });
        }

        /// A payload of `input.js` as the loop gets it.
        fn send(&mut self, sent: &serde_json::Value) {
            let input = parse_input(WINDOW_LABEL, sent.clone()).expect("accepted");
            for input in input.expand() {
                self.cmd(LoopCmd::Input(input));
            }
        }

        /// Ends the fight, as the last action of the engine does.
        fn finish(&mut self) {
            let end =
                serde_json::json!([{ "t0": 0.0, "action": { "kind": "end", "winner": "remis" } }]);
            let end: Vec<_> = serde_json::from_value(end).expect("action");
            test_battle(&mut self.world)
                .push_actions(&end)
                .expect("end");
        }

        fn mouse(&mut self, kind: &str, button: i32, x: f64, y: f64) {
            self.send(&serde_json::json!({ "kind": kind, "button": button, "x": x, "y": y }));
        }

        fn move_to(&mut self, x: f64, y: f64) {
            self.send(&serde_json::json!({ "kind": "mouseMove", "x": x, "y": y }));
        }

        fn map_camera(&self) -> (Option<civ_renderer::camera::FocusState>, Option<[f32; 16]>) {
            (self.rig.focus_state(), self.rig.view_proj())
        }
    }

    #[test]
    fn mouse_moves_the_battle_camera_like_the_web() {
        let mut steps = 0;
        for case in mouse_cases() {
            let mut w = Window::new();
            w.page_size((1280.0, 800.0), case.dpr);
            w.battle(Some(&battle_dto(case.deploy, "atk")));
            w.frame();
            let map = w.rig.focus_state();
            let mut drawn = w.cam();
            for (i, step) in case.steps.iter().enumerate() {
                let what = format!("{} @{} {i}: {}", case.name, case.dpr, step.event);
                match step.event.as_str() {
                    "resize" => w.page_size(step.size.expect("size"), case.dpr),
                    "finish" => w.finish(),
                    "frame" => {
                        for _ in 0..step.n.expect("n") {
                            let resized = w.state.clone().plan() == FramePlan::Redraw;
                            let plan = w.frame();
                            let cam = w.cam();
                            // A moved camera is drawn, a still one is not.
                            let moved = cam.position != drawn.position;
                            if !resized && !step_finishes(&case, i) {
                                assert_eq!(plan == FramePlan::Redraw, moved, "{what}");
                            }
                            assert!(!moved || plan == FramePlan::Redraw, "{what}");
                            drawn = cam;
                        }
                    }
                    _ => w.send(step.sent.as_ref().expect("sent")),
                }
                let cam = w.cam();
                let got = [cam.target.x, cam.target.z, cam.dist, cam.dist_target];
                for (got, web) in got.iter().zip(step.web) {
                    assert!((got - web).abs() < 1e-9, "{what}: {got} != {web}");
                }
                assert_eq!(w.rig.focus_state(), map, "the map moved: {what}");
                steps += 1;
            }
            // The playback of the battle may make sounds for `main` (`battle_audio`); the events of
            // the camera itself are none.
            let told = test_to_main(&mut w.world, &CityPickGate::default());
            let told: Vec<_> = told
                .into_iter()
                .filter(|e| !matches!(e, MainEvent::BattleAudio(_)))
                .collect();
            assert_eq!(told, []);
        }
        assert!(steps > 1000, "{steps}");
    }

    /// The frame right after `finish` plays the last action.
    fn step_finishes(case: &MouseCase, i: usize) -> bool {
        i > 0 && case.steps[i - 1].event == "finish"
    }

    /// One step of `testdata/map-drag.json`. The node test
    /// `map3dInput.test.mjs` plays `dom` on the real `input.js` and checks that
    /// it sends `sent`; `map` comes from the web `CameraController` and was
    /// compared with Chromium (the header of `gen-map-drag.cjs`).
    #[derive(serde::Deserialize)]
    struct DragStep {
        event: String,
        sent: Option<serde_json::Value>,
        battle: Option<bool>,
        /// Way of the target since the start and the distance.
        map: [f64; 3],
    }

    #[derive(serde::Deserialize)]
    struct DragCase {
        name: String,
        dpr: f64,
        steps: Vec<DragStep>,
    }

    /// Web `render/camera.ts:225-228`: the press is taken on the canvas of the
    /// map, moves and the release on the `window`. A drag begun on the map goes
    /// on under a battle until its release and never moves the battle.
    #[test]
    fn a_drag_of_the_map_goes_on_under_a_battle_like_the_web() {
        let cases: Vec<DragCase> =
            serde_json::from_str(include_str!("testdata/map-drag.json")).expect("fixture");
        let mut dragged_in_battle = 0;
        for case in cases {
            let mut w = Window::new();
            w.page_size((1280.0, 800.0), case.dpr);
            let start = w.rig.focus_state().expect("camera");
            assert_eq!(start.dist.to_bits(), 30.0_f64.to_bits());
            // Cases with a press or a key of the battle itself.
            let battle_moves = [
                "pressed in the battle",
                "a new press",
                "wheel and keys",
                "the right",
            ]
            .iter()
            .any(|own| case.name.starts_with(own));
            let mut last = [0.0, 0.0, 30.0];
            for (i, step) in case.steps.iter().enumerate() {
                let what = format!("{} @{} {i}: {}", case.name, case.dpr, step.event);
                match (step.event.as_str(), step.battle) {
                    ("frame", _) => {
                        w.frame();
                    }
                    (_, Some(true)) => w.battle(Some(&battle_dto(false, "atk"))),
                    (_, Some(false)) => w.battle(None),
                    _ => w.send(step.sent.as_ref().expect("sent")),
                }
                let now = w.rig.focus_state().expect("camera");
                let got = [now.x - start.x, now.z - start.z, now.dist];
                for (got, web) in got.iter().zip(step.map) {
                    assert!((got - web).abs() < 1e-9, "{what}: {got} != {web}");
                }
                if let Some(battle) = test_battle(&mut w.world).camera() {
                    if !battle_moves {
                        close(battle.target.x, START.0);
                        close(battle.target.z, START.1);
                    }
                    dragged_in_battle += usize::from(step.map != last);
                }
                last = step.map;
            }
        }
        assert!(dragged_in_battle > 10, "{dragged_in_battle}");
    }

    /// One step of `testdata/mouse-buttons.json`, recorded in Chromium (the
    /// header of `gen-mouse-buttons.cjs`). The node test `map3dInput.test.mjs`
    /// plays `dom` on the real `input.js` and checks that it sends `sent`.
    #[derive(serde::Deserialize)]
    struct ButtonStep {
        #[serde(rename = "do")]
        what: String,
        sent: Vec<serde_json::Value>,
        /// Way of the target since the start and the distance.
        map: [f64; 3],
        /// `camTarget` of the battle.
        field: Option<[f64; 2]>,
    }

    #[derive(serde::Deserialize)]
    struct ButtonCase {
        name: String,
        steps: Vec<ButtonStep>,
    }

    /// The map drags by mouse events: any release ends it (`camera.ts:208`). A
    /// battle drags by pointer events: from the first press to the last
    /// release.
    #[test]
    fn several_buttons_work_like_in_the_web() {
        let cases: Vec<ButtonCase> =
            serde_json::from_str(include_str!("testdata/mouse-buttons.json")).expect("fixture");
        let mut steps = 0;
        for case in cases {
            let mut w = Window::new();
            w.page_size((1280.0, 800.0), 1.0);
            let start = w.rig.focus_state().expect("camera");
            for (i, step) in case.steps.iter().enumerate() {
                let what = format!("{} {i}: {}", case.name, step.what);
                match step.what.as_str() {
                    "battle" => w.battle(Some(&battle_dto(false, "atk"))),
                    "map" => w.battle(None),
                    _ => step.sent.iter().for_each(|sent| w.send(sent)),
                }
                let now = w.rig.focus_state().expect("camera");
                let got = [now.x - start.x, now.z - start.z, now.dist];
                for (got, web) in got.iter().zip(step.map) {
                    assert!((got - web).abs() < 1e-9, "{what}: map {got} != {web}");
                }
                let field = test_battle(&mut w.world).camera().map(|c| c.target);
                assert_eq!(field.is_some(), step.field.is_some(), "{what}");
                if let (Some(got), Some(web)) = (field, step.field) {
                    let off = (got.x - web[0]).abs().max((got.z - web[1]).abs());
                    assert!(off < 1e-9, "{what}: field {got:?} != {web:?}");
                }
                steps += 1;
            }
        }
        assert!(steps > 1000, "{steps}");
    }

    /// Pressed in a battle that ends or is replaced before the release.
    #[test]
    fn a_drag_of_a_battle_ends_with_it() {
        for button in [0, 1, 2] {
            let mut w = Window::new();
            let map = w.map_camera();
            w.battle(Some(&battle_dto(false, "atk")));
            w.frame();
            w.mouse("mouseDown", button, 640.0, 400.0);
            w.move_to(610.0, 400.0);
            w.frame();
            w.at(START.0 + 30.0 * DIST * 1.2 / H, START.1);
            // Another battle at once.
            w.battle(Some(&battle_dto(false, "def")));
            w.move_to(500.0, 300.0);
            assert_eq!(w.frame(), FramePlan::Present);
            w.at(START.0, START.1);
            // Back to the map.
            w.mouse("mouseDown", button, 500.0, 300.0);
            w.battle(None);
            for x in [480.0, 300.0, 100.0] {
                w.move_to(x, 300.0);
                w.frame();
                assert_eq!(w.map_camera(), map, "button {button}");
            }
            w.mouse("mouseRelease", button, 100.0, 300.0);
            w.move_to(700.0, 300.0);
            w.frame();
            assert_eq!(w.map_camera(), map, "button {button}");
            w.battle(Some(&battle_dto(false, "atk")));
            w.move_to(100.0, 100.0);
            assert_eq!(w.frame(), FramePlan::Present);
            w.at(START.0, START.1);
        }
    }

    #[test]
    fn a_cancelled_pointer_ends_the_drag() {
        let mut w = Window::in_battle();
        w.frame();
        w.mouse("mouseDown", 0, 640.0, 400.0);
        w.send(&serde_json::json!({ "kind": "mouseUp" }));
        w.move_to(300.0, 300.0);
        assert_eq!(w.frame(), FramePlan::Present);
        w.at(START.0, START.1);
    }

    /// The moved camera reaches the pixels of the battle frame.
    #[test]
    fn moved_camera_changes_the_battle_picture() {
        let ctx = match civ_renderer::gpu::GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d battle camera", &err);
                return;
            }
        };
        let mut w = Window::in_battle();
        let shot = |w: &mut Window| {
            test_battle(&mut w.world)
                .render(&ctx, 160, 100)
                .expect("battle")
                .expect("render")
                .data
        };
        w.frame();
        let start = shot(&mut w);
        assert!(shot(&mut w) == start, "same camera, same picture");
        w.down("d");
        w.frame();
        w.up("d");
        let panned = shot(&mut w);
        assert!(panned != start, "pan is visible");
        w.down("+");
        w.frame();
        assert!(shot(&mut w) != panned, "zoom is visible");
        // The gestures of the page, payload by payload of the fixture.
        for (name, sent) in [("left button", 4), ("wheel out and in", 2)] {
            let cases = mouse_cases();
            let case = cases.iter().find(|c| c.name == name).expect("case");
            let mut w = Window::in_battle();
            w.frame();
            let before = shot(&mut w);
            for sent in case.steps.iter().filter_map(|s| s.sent.as_ref()).take(sent) {
                w.send(sent);
            }
            w.frame();
            assert!(shot(&mut w) != before, "{name} is visible");
        }
    }

    /// One step of `testdata/battle-bars.json`: an input, an action of the
    /// engine or a frame.
    #[derive(serde::Deserialize)]
    struct BarsStep {
        sent: Option<serde_json::Value>,
        action: Option<serde_json::Value>,
        frame: Option<BarsFrame>,
    }

    /// `camera.position` and the bars of every unit (position, quaternion,
    /// 1 = on the scene) in the frame the web draws.
    #[derive(serde::Deserialize)]
    struct BarsFrame {
        eye: [f64; 3],
        bars: Vec<[f64; 8]>,
    }

    #[derive(serde::Deserialize)]
    struct BarsCase {
        name: String,
        deploy: bool,
        units: Vec<serde_json::Value>,
        steps: Vec<BarsStep>,
    }

    impl Window {
        fn eye(&mut self) -> [f64; 3] {
            let eye = self.cam().position;
            [eye.x, eye.y, eye.z]
        }

        /// The bars as in [`BarsFrame`].
        fn bars(&mut self) -> Vec<[f64; 8]> {
            let a = test_battle(&mut self.world).active().expect("battle");
            let nodes = &a.scene.field.field.scene.nodes;
            let units = a.scene.atk.iter().chain(&a.scene.def);
            let bars = units.map(|u| {
                let n = &nodes[u.bars.group];
                let (p, q) = (n.position, n.quaternion);
                let on = f64::from(u8::from(n.parent.is_some()));
                [p.x, p.y, p.z, q.x, q.y, q.z, q.w, on]
            });
            bars.collect()
        }
    }

    fn same(a: &[f64], b: &[f64]) -> bool {
        a.len() == b.len() && a.iter().zip(b).all(|(a, b)| (a - b).abs() < 1e-9)
    }

    /// The frames of the window next to the frames of the web: the frame loop
    /// of the pin played on three.js r169 (the header of
    /// `gen-battle-bars.cjs`). A frame the loop wants drawn goes through what
    /// [`World::render`] draws: in every case the first two of them (the opened
    /// battle and the first change) really to a texture, which is slow here,
    /// the others up to the scene given to the GPU
    /// ([`BattleOverlay::drawn`]). Any other frame draws nothing and must
    /// agree with the web as it is.
    ///
    /// A walk starts one frame later on the web screen (its first step comes
    /// after `renderer.render`), so the bars of a walking unit are compared as
    /// a list of poses, all the others frame by frame.
    #[test]
    fn bars_of_every_drawn_frame_face_the_camera_like_the_web() {
        use super::super::present::{WindowFrame, TEST_WINDOW_USAGES};
        use super::super::runtime::test_render;
        use civ_renderer::gpu::{wgpu, GpuContext};
        const WALKER: usize = 1;
        // 64 frames per second: whole numbers of the clock, as in the fixture.
        const DT: f64 = 1.0 / 64.0;

        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d battle bars", &err);
                return;
            }
        };
        let format = wgpu::TextureFormat::Rgba8Unorm;
        let mut out = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
        let cases: Vec<BarsCase> =
            serde_json::from_str(include_str!("testdata/battle-bars.json")).expect("fixture");
        let (mut drawn, mut still) = (0, 0);
        for case in cases {
            let mut dto = battle_dto(case.deploy, "atk");
            dto.setup.units = case
                .units
                .iter()
                .map(|u| {
                    let mut unit = serde_json::json!({
                        "category": "Piechota", "modelName": "Wojownik", "ownerColor": 0x00c0_3030,
                        "facing": 1, "onWallWalkway": false, "hp": 10.0, "maxHp": 10.0,
                        "morale": 10.0, "moraleMax": 10.0, "ammoLeft": 0.0, "ammoMax": 0.0
                    });
                    for (key, value) in u.as_object().expect("unit") {
                        unit[key] = value.clone();
                    }
                    serde_json::from_value(unit).expect("unit dto")
                })
                .collect();
            let mut w = Window::new();
            w.battle(Some(&dto));
            let walks = case.name == "walk";
            let mut poses = Vec::<[f64; 8]>::new();
            let mut web_poses = Vec::<[f64; 8]>::new();
            let mut drawn_here = 0;
            for (i, step) in case.steps.iter().enumerate() {
                let what = format!("{} {i}", case.name);
                if let Some(sent) = &step.sent {
                    w.send(sent);
                }
                if let Some(action) = &step.action {
                    let action = serde_json::from_value(action.clone()).expect("action");
                    let battle = test_battle(&mut w.world);
                    battle.push_actions(&[action]).expect("push");
                }
                let Some(web) = &step.frame else {
                    continue;
                };
                // The frame that opens a battle is drawn after the map refresh.
                if w.frame_dt(DT, true) == FramePlan::Redraw || drawn_here == 0 {
                    if drawn_here < 2 {
                        test_render(&mut w.world, &ctx, (32, 20), &mut out, &w.rig);
                    } else {
                        assert!(test_battle(&mut w.world).drawn().is_some());
                    }
                    drawn_here += 1;
                } else {
                    still += 1;
                }
                assert!(same(&w.eye(), &web.eye), "{what}: camera");
                let bars = w.bars();
                assert_eq!(bars.len(), web.bars.len(), "{what}");
                for (k, (got, web)) in bars.iter().zip(&web.bars).enumerate() {
                    if walks && k == WALKER {
                        for (list, pose) in [(&mut poses, *got), (&mut web_poses, *web)] {
                            if !list.last().is_some_and(|last| same(last, &pose)) {
                                list.push(pose);
                            }
                        }
                    } else {
                        assert!(same(got, web), "{what} unit {k}: {got:?} != {web:?}");
                    }
                }
            }
            assert_eq!(poses.len(), web_poses.len(), "{}", case.name);
            for (k, (got, web)) in poses.iter().zip(&web_poses).enumerate() {
                assert!(same(got, web), "walk {k}: {got:?} != {web:?}");
            }
            assert!(!walks || poses.len() > 30, "{}", poses.len());
            drawn += drawn_here;
        }
        assert!(drawn > 100 && still > 20, "{drawn} drawn, {still} not");
    }

    /// The bars are turned before the picture is drawn, not after it: the same
    /// frame drawn again is the same picture, near the units where the bars
    /// cover many pixels.
    #[test]
    fn the_first_picture_after_a_move_has_the_turned_bars() {
        let ctx = match civ_renderer::gpu::GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d battle bars", &err);
                return;
            }
        };
        let mut dto = battle_dto(false, "atk");
        let unit = serde_json::json!([{
            "id": 1, "side": "atk", "col": 33, "row": 77,
            "category": "Piechota", "modelName": "Wojownik", "ownerColor": 0x00c0_3030,
            "facing": 1, "onWallWalkway": false, "hp": 10.0, "maxHp": 10.0,
            "morale": 10.0, "moraleMax": 10.0, "ammoLeft": null, "ammoMax": null
        }]);
        dto.setup.units = serde_json::from_value(unit).expect("unit");
        let mut w = Window::new();
        w.battle(Some(&dto));
        for _ in 0..30 {
            w.down("+");
        }
        for _ in 0..80 {
            w.frame();
        }
        close(w.cam().dist, DIST_MIN);
        let shot = |w: &mut Window| {
            let battle = test_battle(&mut w.world);
            let image = battle.render(&ctx, 320, 200).expect("battle");
            image.expect("render").data
        };
        let start = shot(&mut w);
        assert!(shot(&mut w) == start, "the opened battle");
        w.down("d");
        for _ in 0..6 {
            w.frame();
        }
        let before = w.bars();
        let moved = shot(&mut w);
        assert!(!same(&before[0], &w.bars()[0]), "the bars stand still");
        assert!(moved != start);
        assert!(shot(&mut w) == moved, "the bars turn after the picture");
    }

    /// A minimised window plays no battle: the web playback runs in
    /// `requestAnimationFrame` (`battleScene.ts:9247`, `:9293`) and stands still
    /// in a hidden window. The first frame after it is back counts at most
    /// 100 ms (`_scaledWallDelta`).
    #[test]
    fn a_minimised_window_does_not_play_the_battle() {
        fn clock_ms(w: &mut Window) -> f64 {
            test_battle(&mut w.world)
                .active()
                .expect("battle")
                .clock
                .v_now()
        }
        let mut w = Window::in_battle();
        w.frame();
        w.frame();
        w.frame();
        let shown = clock_ms(&mut w);
        assert!(shown > 0.0, "the battle plays in a shown window");
        w.cmd(LoopCmd::Resize {
            width: 0,
            height: 0,
        });
        let minimised = clock_ms(&mut w);
        for _ in 0..60 {
            assert_eq!(w.frame(), FramePlan::Idle);
        }
        assert_eq!(
            clock_ms(&mut w),
            minimised,
            "no battle time while minimised"
        );
        w.cmd(LoopCmd::Resize {
            width: 1280,
            height: 800,
        });
        w.frame();
        let back = clock_ms(&mut w) - minimised;
        assert!(
            back > 0.0 && back <= 100.0 + 1e-9,
            "the first frame back: {back}"
        );
    }
}
