//! The 3D battle overlay of the `map3d` window (R-CLAUDE-R3D-BITWA-C, part
//! B2 of R-CLAUDE-R3D-BITWA-B).
//!
//! Web (pin `07d2fbd72`):
//! - a battle opens as `new BattleScene(opts)` over the world map
//!   (`main.ts:33573`, `:34304`, `:36980`, `:37140`); the scene registers in
//!   `battleSceneOpen.ts` (`markBattleSceneOpen`, `battleScene.ts:3540`) and
//!   unregisters in `dispose()` (`:3764`);
//! - while one is open the world map is not interactive (`main.ts:6742`)
//!   and `camCtrl.update()` is skipped (`main.ts:44285`).
//!
//! Port: the engine frame carries the battle start as
//! `RenderLayersDto.battle` (`BattleViewDto`). [`BattleOverlay::sync`]
//! follows it after every frame refresh: a new setup builds the
//! [`BattleScene3`] through the production adapter
//! ([`civ_renderer::view::battle_view_inputs`] +
//! [`build_battle_scene_with_units_fort`]) and marks it open in
//! [`OpenBattleScenes`]; `None` closes it. While open the window draws the
//! battle (static field + deployment, [`civ_renderer::gpu::battle`]) instead
//! of the world, and [`world_input_allowed`] keeps presses and the wheel out
//! of the map. A drag begun on the map goes on until its release
//! (`camera.ts:227-228`), held keys are remembered and UI focus requests
//! pass, as in the web.
//!
//! Camera (R-CLAUDE-R3D-BITWA-D): the battle's own `BattleCamera`
//! (`field.camera`, `_applyCamera` of the constructor) with the aspect of the
//! target, plus the battle shadows / fog of `civ_renderer::gpu::battle`.
//! The keyboard and the mouse move it ([`super::battle_camera`]).
//!
//! Bars over the units (R-CLAUDE-R3D-D2-BITWA-PASKI-DO-KAMERY-20261224): both
//! branches of the web frame loop end with `ru.hpBarGroup.lookAt(camera)` for
//! every unit that is not dead and `renderer.render` (`:9257-9261`,
//! `:9288-9291`), after the camera and the units have moved.
//! [`BattleOverlay::render_texture`] does the same right before it draws, so no
//! drawn frame can have older bars, and a frame that is not drawn costs nothing.
//! The fast-forward branch of the web (`_ffActive`, `:9267-9273`) turns no
//! bars: its frames do not exist here, `SkipSiegeBattle` answers with the end of
//! the battle, and the first frame after it is an ordinary one in the web too.
//!
//! Playback (R-CLAUDE-R3D-BITWA-D): every shown battle owns a
//! [`BattlePlayback`] and the web virtual clock [`BattleClock`]
//! (`_advanceVClock`, `battleScene.ts:9500-9515`). [`BattleOverlay::tick`]
//! runs once per window frame: it advances the clock with the wall time and
//! plays the queued actions / frames up to `vNow`, which moves, turns and
//! hides the unit nodes of the drawn `FieldScene` and updates the bars (the
//! scene calls of the pin, `civ_renderer::battle::playback`). The actions
//! enter through [`BattleOverlay::push_actions`] / [`BattleOverlay::push_frame`].
//!
//! Siege storm (R-CLAUDE-R3D-D2-BITWA-F-20261223): the running battle comes in
//! the answers of the siege commands, not in the engine frame
//! (`RenderLayersDto.battle` stays `None`). [`super::siege_lead`] opens it with
//! [`BattleOverlay::open_siege`] and feeds every answer to
//! [`BattleOverlay::feed`]; the engine clock (`frame.vNow`) then replaces the
//! clock of the window, and a map refresh does not close the battle.

use civ_client::{playback_opts_of, SiegeBattlePayload, SIEGE_BATTLE_START_SPEED_MUL};
use civ_renderer::battle::clock::{BattleClock, BATTLE_FRAME_MAX_WALL_DELTA_MS};
use civ_renderer::battle::dynamics::billboard_all;
use civ_renderer::battle::field::BattleCamera;
use civ_renderer::battle::open::{BattleSceneId, OpenBattleScenes};
use civ_renderer::battle::playback::{BattlePlayback, PlaybackError, PlaybackOpts};
use civ_renderer::battle::units::{build_battle_scene_with_units_fort, BattleScene3};
use civ_renderer::battle::view::Canvas;
use civ_renderer::geom::Vec3;
use civ_renderer::gpu::{render_battle_field_texture, wgpu, GpuContext};
use civ_renderer::view::battle_view_inputs;
use civ_view_model::battle::{BattleActionDto, BattleFrameDto};
use civ_view_model::{BattleSetupDto, BattleViewDto};

use super::battle_camera::{BattleCameraControl, BattlePhase};
use super::camera::{CameraRig, WindowInput};

/// The battle currently drawn.
pub struct ActiveBattle {
    /// Registry handle.
    pub id: BattleSceneId,
    /// The setup it was built from (a changed setup = a new battle).
    pub setup: BattleSetupDto,
    /// The renderer scene.
    pub scene: BattleScene3,
    /// The animation playback of the battle.
    pub playback: BattlePlayback,
    /// `vNow` / `vLastWall` / `speedMul` of the battle.
    pub clock: BattleClock,
    /// Keyboard and mouse control of `scene.field.camera`.
    pub camera_control: BattleCameraControl,
    /// `vNow` of the engine for a battle the engine runs; `None` = the window
    /// clock (`clock.v_now()`).
    pub engine_now: Option<f64>,
    /// `barsVisible` (`battleScene.ts:2584`).
    pub bars_visible: bool,
    /// [`BattleOverlay::pixel_ratio`], once it is known.
    pixel_ratio: Option<f64>,
    /// What of the playback was already heard ([`super::battle_audio::take_new`]).
    audio_heard: super::battle_audio::Heard,
}

impl ActiveBattle {
    /// `vNow` the scene is played to.
    fn v_now(&self) -> f64 {
        self.engine_now.unwrap_or_else(|| self.clock.v_now())
    }

    /// Plays up to [`Self::v_now`]. An action the scene cannot show is
    /// dropped, the rest is still played; returns the first error.
    fn play(&mut self) -> Result<(), PlaybackError> {
        let (now, wall) = (self.v_now(), self.clock.v_last_wall());
        let mut first = Ok(());
        loop {
            // Every error drops one queued item, so this ends.
            let played = self.playback.play_until(&mut self.scene, now, wall);
            let done = played.is_ok();
            first = first.and(played);
            if done {
                return first;
            }
        }
    }
}

/// Open-battle registry plus the scene of the shown battle.
#[derive(Default)]
pub struct BattleOverlay {
    open: OpenBattleScenes,
    active: Option<ActiveBattle>,
    next_id: BattleSceneId,
}

impl BattleOverlay {
    /// No battle open.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Follows the frame's battle: opens, replaces or closes the overlay.
    /// Returns `true` when what the window shows changed.
    ///
    /// # Errors
    ///
    /// The adapter error text for an invalid setup; the overlay is then
    /// closed (the world map stays shown).
    pub fn sync(&mut self, battle: Option<&BattleViewDto>) -> Result<bool, String> {
        if self.siege_open() {
            // Not a battle of the frame: its end comes with the siege answers.
            return Ok(false);
        }
        match battle {
            None => Ok(self.close()),
            Some(view) => {
                if self.active.as_ref().is_some_and(|a| a.setup == view.setup) {
                    return Ok(false);
                }
                self.show(view, PlaybackOpts::default(), None)?;
                Ok(true)
            }
        }
    }

    /// Builds and shows a battle in place of the shown one.
    fn show(
        &mut self,
        view: &BattleViewDto,
        opts: PlaybackOpts,
        engine_now: Option<f64>,
    ) -> Result<(), String> {
        self.close();
        let inputs = battle_view_inputs(view).map_err(|e| format!("battle setup: {e:?}"))?;
        let scene = build_battle_scene_with_units_fort(inputs.opts, &inputs.fort);
        let playback = BattlePlayback::new(&scene, opts);
        let camera_control = BattleCameraControl::new(scene.field.camera);
        self.next_id += 1;
        let id = self.next_id;
        self.open.mark_open(id);
        self.active = Some(ActiveBattle {
            id,
            setup: view.setup.clone(),
            scene,
            playback,
            clock: BattleClock::new(),
            camera_control,
            engine_now,
            bars_visible: true,
            pixel_ratio: None,
            audio_heard: super::battle_audio::Heard::default(),
        });
        Ok(())
    }

    /// Opens the battle of a `StartSiegeStorm` answer. The answer itself still
    /// goes through [`Self::feed`].
    ///
    /// # Errors
    ///
    /// No or invalid setup; no battle is shown then.
    pub fn open_siege(&mut self, start: &SiegeBattlePayload) -> Result<(), String> {
        let Some(mut setup) = start.setup.clone() else {
            self.close();
            return Err("battle setup: missing in the start answer".to_owned());
        };
        // The engine starts the fight at once: the scene is the one after
        // `_endDeployPhase` (`:17311-17322`), without the deploy zone.
        setup.deploy = None;
        let opts = playback_opts_of(start, SIEGE_BATTLE_START_SPEED_MUL);
        self.show(&BattleViewDto { setup }, opts, Some(0.0))
    }

    /// One answer of a siege command: the speed, then the actions, the frame
    /// and the scene played to `frame.vNow` (an answer without a frame: to its
    /// last action). `skip` = the answer of `SkipSiegeBattle`: it carries no
    /// damage actions, so the bars are taken from the frame.
    ///
    /// # Errors
    ///
    /// The first thing the scene could not show. The battle can go on: the
    /// rest of the answer is played and the bars follow the frame.
    pub fn feed(&mut self, answer: &SiegeBattlePayload, skip: bool) -> Result<(), String> {
        if let Some(idx) = answer.speed_idx {
            self.set_speed_idx(i64::try_from(idx).unwrap_or(0), true);
        }
        let a = self.active.as_mut().ok_or("no battle shown")?;
        if skip {
            // `skip()` ends a pause (`:3696`).
            a.clock.set_paused(false);
        }
        let last = answer.actions.last().map(|x| x.t0);
        if let Some(now) = answer.frame.as_ref().map(|f| f.v_now).or(last) {
            a.engine_now = Some(now);
        }
        let mut shown = a.playback.push_actions(&answer.actions);
        if let Some(frame) = &answer.frame {
            shown = shown.and(a.playback.push_frame(frame));
        }
        shown = shown.and(a.play());
        if let Some(frame) = answer.frame.as_ref().filter(|_| skip || shown.is_err()) {
            shown = shown.and(a.playback.apply_snapshot(&mut a.scene, frame));
        }
        shown.map_err(|e| format!("battle playback: {e:?}"))
    }

    /// A battle run by the engine is shown.
    #[must_use]
    pub fn siege_open(&self) -> bool {
        self.active.as_ref().is_some_and(|a| a.engine_now.is_some())
    }

    /// Closes the battle opened by [`Self::open_siege`].
    pub fn close_siege(&mut self) {
        if self.siege_open() {
            self.close();
        }
    }

    /// `_togglePause` (`:10922-10927`).
    pub fn toggle_pause(&mut self) {
        if let Some(a) = self.active.as_mut() {
            a.clock.set_paused(!a.clock.paused());
        }
    }

    /// `_onKeyToggleBars` (`:10888-10898`): the bars of all units still on
    /// the field.
    pub fn toggle_bars(&mut self) {
        let Some(a) = self.active.as_mut() else {
            return;
        };
        a.bars_visible = !a.bars_visible;
        let scene = &mut a.scene.field.field.scene;
        for unit in a.scene.atk.iter().chain(&a.scene.def) {
            if !unit.removed {
                scene.nodes[unit.bars.group].visible = a.bars_visible;
            }
        }
    }

    /// [`Self::sync`] for the render loop: a bad setup is returned as the
    /// error text instead of failing the caller, so the world keeps showing.
    pub fn sync_or_report(&mut self, battle: Option<&BattleViewDto>) -> Option<String> {
        self.sync(battle).err()
    }

    /// `dispose()`: unregisters and drops the shown battle.
    fn close(&mut self) -> bool {
        match self.active.take() {
            Some(a) => {
                self.open.mark_closed(a.id);
                true
            }
            None => false,
        }
    }

    /// One window frame of the shown battle (`animate`: `_advanceVClock(wall)`
    /// then the items due at `vNow`, `battleScene.ts:9500-9509`). `wall_ms` is
    /// the wall clock of the frame in ms. Returns `Ok(true)` when the scene
    /// may have changed (an item played or an animation in flight), i.e. the
    /// window must draw a new frame.
    ///
    /// # Errors
    ///
    /// The playback error text; the failing item is dropped and the
    /// animations already in flight keep running.
    pub fn tick(&mut self, wall_ms: f64) -> Result<bool, String> {
        let Some(a) = self.active.as_mut() else {
            return Ok(false);
        };
        let wall = wall_delta(&a.clock, wall_ms);
        a.clock.advance(wall_ms);
        if let Some(now) = a.engine_now.as_mut() {
            // The engine clock moves with its answers; after the end only the
            // window plays on what is still in the air.
            if a.playback.finished() {
                *now += a.clock.scaled_wall_delta(wall);
            }
        }
        let before = (a.playback.calls().len(), a.playback.queued());
        let was_animating = a.playback.animating();
        let res = a.play();
        let changed = was_animating
            || a.playback.animating()
            || before != (a.playback.calls().len(), a.playback.queued());
        res.map(|()| changed)
            .map_err(|e: PlaybackError| format!("battle playback: {e:?}"))
    }

    /// Queues the actions of one engine step on the shown battle.
    ///
    /// # Errors
    ///
    /// No battle shown, or an out-of-order `t0`.
    pub fn push_actions(&mut self, actions: &[BattleActionDto]) -> Result<(), String> {
        let a = self.active.as_mut().ok_or("no battle shown")?;
        a.playback
            .push_actions(actions)
            .map_err(|e| format!("battle playback: {e:?}"))
    }

    /// Queues an engine frame on the shown battle.
    ///
    /// # Errors
    ///
    /// No battle shown, or an out-of-order `vNow`.
    pub fn push_frame(&mut self, frame: &BattleFrameDto) -> Result<(), String> {
        let a = self.active.as_mut().ok_or("no battle shown")?;
        a.playback
            .push_frame(frame)
            .map_err(|e| format!("battle playback: {e:?}"))
    }

    /// The sounds of the shown battle that are due since the last call, in order
    /// ([`super::battle_audio`]). A closed battle has none.
    pub fn take_audio(&mut self) -> Vec<super::battle_audio::BattleAudioEvent> {
        let Some(a) = self.active.as_mut() else {
            return Vec::new();
        };
        let speed = a.clock.speed_mul();
        let now = a.v_now();
        super::battle_audio::take_new(a.playback.calls(), &mut a.audio_heard, now, speed)
    }

    /// `_setSpeedIdx` of the shown battle; the playback frame follows
    /// (`FF_STEP_MS = 16 * speedMul`, `:9419`).
    pub fn set_speed_idx(&mut self, idx: i64, clamp: bool) {
        if let Some(a) = self.active.as_mut() {
            a.clock.set_speed_idx(idx, clamp);
            a.playback.set_frame_ms(a.clock.frame_ms());
        }
    }

    /// Pixel ratio of the shown battle (`None` = no battle): that of the
    /// screen, `device_pixel_ratio`, without the limit and the zoom of the map.
    /// The first call of a battle fixes it, like the constructor of the web
    /// (`this.renderer.setPixelRatio(window.devicePixelRatio)`,
    /// `battleScene.ts:3414`): a later resize calls only `setSize`
    /// (`_syncRendererSize`, `:9296-9307`), so a window on another screen
    /// keeps the ratio until the next battle.
    pub fn pixel_ratio(&mut self, device_pixel_ratio: f64) -> Option<f64> {
        let a = self.active.as_mut()?;
        Some(*a.pixel_ratio.get_or_insert(device_pixel_ratio))
    }

    /// `isBattleSceneOpen()`.
    #[must_use]
    pub fn is_open(&self) -> bool {
        self.open.is_open()
    }

    /// `main.ts:44285`: the world camera controller may update.
    #[must_use]
    pub fn world_camera_update_allowed(&self) -> bool {
        self.open.world_camera_update_allowed()
    }

    /// The shown battle.
    #[must_use]
    pub const fn active(&self) -> Option<&ActiveBattle> {
        self.active.as_ref()
    }

    /// Tests only (cards on every kind of tile).
    #[cfg(test)]
    pub fn test_active_mut(&mut self) -> &mut ActiveBattle {
        self.active.as_mut().expect("battle")
    }

    /// The camera the shown battle is drawn with (`None` = no battle).
    #[must_use]
    pub fn camera(&self) -> Option<&BattleCamera> {
        self.active.as_ref().map(|a| &a.scene.field.camera)
    }

    /// A window input for the camera of the shown battle (no battle = no-op).
    pub fn camera_input(&mut self, input: &WindowInput, rig: &CameraRig) {
        if let Some(a) = self.active.as_mut() {
            let phase = if a.playback.finished() {
                BattlePhase::Finished
            } else if a.setup.deploy.is_some() {
                BattlePhase::Deploy
            } else {
                BattlePhase::Fight
            };
            let camera = &mut a.scene.field.camera;
            a.camera_control.input(input, rig, phase, camera);
        }
    }

    /// One frame of the battle camera; `true` when the picture changes.
    pub fn camera_frame(&mut self, canvas: &Canvas) -> bool {
        self.active
            .as_mut()
            .is_some_and(|a| a.camera_control.frame(canvas, &mut a.scene.field.camera))
    }

    /// The shown battle as the next picture draws it: the bars of the units
    /// still on the field face the camera as it stands now (`if (!ru.dead) ru.hpBarGroup.lookAt(this.camera.position)`,
    /// `battleScene.ts:9288-9290`; also with the bars hidden, in a pause and
    /// after the end). The web marks a unit `dead` only together with `removed`
    /// (`_startFade` -> `_removeUnitFromScene`, `:9910-9938`).
    pub(super) fn drawn(&mut self) -> Option<&ActiveBattle> {
        let a = self.active.as_mut()?;
        let BattleScene3 {
            atk, def, field, ..
        } = &mut a.scene;
        let eye = field.camera.position;
        let units: Vec<_> = atk.iter().chain(&*def).map(|u| (u, !u.removed)).collect();
        billboard_all(
            &mut field.field.scene,
            &units,
            Vec3::new(eye.x, eye.y, eye.z),
        );
        Some(a)
    }

    /// Tests only (pixel test of `battle_camera.rs`): the picture of
    /// [`Self::render_texture`] as RGBA bytes. The window never reads it back.
    #[cfg(test)]
    pub fn render(
        &mut self,
        ctx: &GpuContext,
        width: u32,
        height: u32,
    ) -> Option<Result<civ_renderer::gpu::RgbaImage, String>> {
        self.render_texture(ctx, width, height)
            .map(|texture| super::present::read_back(ctx, &texture?))
    }

    /// Turns the bars to the camera and renders the shown battle into a
    /// texture that stays on the GPU (`None` = no battle).
    ///
    /// # Errors
    ///
    /// The GPU error text.
    pub fn render_texture(
        &mut self,
        ctx: &GpuContext,
        width: u32,
        height: u32,
    ) -> Option<Result<wgpu::Texture, String>> {
        let a = self.drawn()?;
        Some(
            render_battle_field_texture(ctx, width, height, &a.scene.field, &a.scene.field.camera)
                .map_err(|e| format!("render_battle_field_texture {width}x{height}: {e}")),
        )
    }
}

/// The wall time [`BattleClock::advance`] is about to count for a frame at
/// `wall_ms` (`_advanceVClock`, `battleScene.ts:9500-9515`): nothing in the
/// first frame and in a pause, at most 100 ms.
#[must_use]
pub fn wall_delta(clock: &BattleClock, wall_ms: f64) -> f64 {
    if clock.v_last_wall() == 0.0 || clock.paused() {
        return 0.0;
    }
    (wall_ms - clock.v_last_wall()).clamp(0.0, BATTLE_FRAME_MAX_WALL_DELTA_MS)
}

/// Whether `input` may reach the world-map camera rig. With a battle open
/// (`main.ts:6742` / `:44285`) only the window size, keys, cursor moves, button
/// releases and UI focus requests pass; the battle stops only
/// `camCtrl.update()`:
/// - the `window` `keydown` / `keyup` listeners of the web camera keep the
///   set of held keys all the time (`camera.ts:222-223`, `:230-231`), and the
///   battle's own key listeners never stop the event
///   (`battleScene.ts:10814-10834`). A key only marks itself held here, the
///   map moves in `tick_camera`, which is off while the battle is open;
/// - `mousemove` and `mouseup` are on the `window` too (`camera.ts:227-228`): a
///   drag begun on the map goes on until its release, `mousemove` moves the
///   camera itself (`:181-204`). A press goes to the canvas of the battle, so
///   no drag of the map begins there;
/// - `camCtrl.focusAt` works (Esc in a battle closes the city panel and
///   restores its camera, `main.ts:43908-43929`, `:6600-6603`).
#[must_use]
pub fn world_input_allowed(input: &WindowInput, battle_open: bool) -> bool {
    !battle_open
        || input.is_focus_request()
        || matches!(
            input,
            WindowInput::Resize { .. }
                | WindowInput::ScaleFactor { .. }
                | WindowInput::MouseMove { .. }
                | WindowInput::MouseUp
                | WindowInput::KeyDown { .. }
                | WindowInput::KeyUp { .. }
                | WindowInput::CodeDown { .. }
                | WindowInput::CodeUp { .. }
                | WindowInput::BattleKey { .. }
                | WindowInput::Focus { .. }
                | WindowInput::CursorLeft
        )
}

#[cfg(test)]
pub(super) mod tests {
    use super::super::pacing::FramePlan;
    use super::*;
    use civ_view_model as vm;

    pub(in crate::gpu3d) fn setup(player: vm::BattleSide) -> BattleViewDto {
        let cols = civ_renderer::battle::field::BF_COLS;
        let rows = civ_renderer::battle::field::BF_ROWS;
        let n = usize::try_from(cols * rows).expect("grid");
        let json = serde_json::json!({
            "setup": {
                "grid": { "cols": cols, "rows": rows, "tiles": vec![0; n] },
                "desertPalette": false,
                "siege": false,
                "siegeCiv": "",
                "deploy": null,
                "playerSide": player,
                "units": [],
                "fort": { "kind": "none", "towerMaterial": null, "towerRows": [] }
            }
        });
        serde_json::from_value(json).expect("battle view dto")
    }

    #[test]
    fn frame_battle_opens_and_closes_the_overlay() {
        let mut o = BattleOverlay::new();
        assert!(!o.is_open());
        assert!(o.world_camera_update_allowed());
        assert_eq!(o.sync(None), Ok(false));

        let b = setup(vm::BattleSide::Atk);
        assert_eq!(o.sync(Some(&b)), Ok(true));
        assert!(o.is_open());
        assert!(!o.world_camera_update_allowed());
        let first = o.active().expect("active").id;
        assert!(!o
            .active()
            .expect("active")
            .scene
            .field
            .field
            .instanced
            .is_empty());
        // Same setup on the next frame: nothing rebuilt.
        assert_eq!(o.sync(Some(&b)), Ok(false));
        assert_eq!(o.active().expect("active").id, first);
        // A different battle replaces it (old one unregistered).
        let c = setup(vm::BattleSide::Def);
        assert_eq!(o.sync(Some(&c)), Ok(true));
        assert_ne!(o.active().expect("active").id, first);
        assert!(o.is_open());
        // The frame without a battle closes it.
        assert_eq!(o.sync(None), Ok(true));
        assert!(!o.is_open());
        assert!(o.active().is_none());
        assert!(o.world_camera_update_allowed());
    }

    #[test]
    fn frames_advance_the_playback_clock() {
        let mut o = BattleOverlay::new();
        assert_eq!(o.tick(1000.0), Ok(false));
        o.sync(Some(&setup(vm::BattleSide::Atk))).expect("open");
        // First frame: only the wall reference.
        assert_eq!(o.tick(1000.0), Ok(false));
        assert_eq!(o.active().expect("a").clock.v_now(), 0.0);
        o.tick(1016.0).expect("tick");
        assert_eq!(o.active().expect("a").clock.v_now(), 16.0);
        o.tick(1032.0).expect("tick");
        assert_eq!(o.active().expect("a").clock.v_now(), 32.0);
        // A long gap is clamped to 100 ms (`_scaledWallDelta`).
        o.tick(9000.0).expect("tick");
        assert_eq!(o.active().expect("a").clock.v_now(), 132.0);
        // Speed 4x: 16 ms of wall = 64 ms of battle; the playback frame follows.
        o.set_speed_idx(2, true);
        o.tick(9016.0).expect("tick");
        let a = o.active().expect("a");
        assert_eq!(a.clock.v_now(), 196.0);
        assert_eq!(a.playback.opts().frame_ms, 64.0);
        // A queued UI action is played when vNow reaches it: the frame redraws.
        o.push_actions(&[vm::battle::BattleActionDto {
            t0: 250.0,
            action: vm::battle::BattleActionKindDto::Turn { round_no: 1 },
        }])
        .expect("push");
        assert_eq!(o.tick(9017.0), Ok(false));
        assert_eq!(o.active().expect("a").playback.queued(), 1);
        assert_eq!(o.tick(9033.0), Ok(true));
        assert_eq!(o.active().expect("a").playback.queued(), 0);
        // A closed battle has no clock.
        o.sync(None).expect("close");
        assert!(o.push_actions(&[]).is_err());
    }

    /// The playback makes the sound of the battle end once, when its action comes due; a second
    /// look hears nothing new. The speed of the sound is the speed of the battle at that frame.
    #[test]
    fn battle_end_is_heard_once_at_the_speed_of_the_battle() {
        use super::super::battle_audio::{BattleAudioEvent, Sound, SoundPlay};
        let mut o = BattleOverlay::new();
        assert!(o.take_audio().is_empty());
        o.sync(Some(&setup(vm::BattleSide::Atk))).expect("open");
        assert!(o.take_audio().is_empty());
        assert_eq!(o.tick(1000.0), Ok(false));
        o.set_speed_idx(2, true);
        o.push_actions(&[
            vm::battle::BattleActionDto {
                t0: 0.0,
                action: vm::battle::BattleActionKindDto::Turn { round_no: 1 },
            },
            vm::battle::BattleActionDto {
                t0: 0.0,
                action: vm::battle::BattleActionKindDto::End {
                    winner: vm::battle::BattleWinner::Remis,
                },
            },
        ])
        .expect("push");
        o.tick(1016.0).expect("tick");
        let speed = o.active().expect("a").clock.speed_mul();
        assert_eq!(
            o.take_audio(),
            [BattleAudioEvent::Sound(SoundPlay {
                sound: Sound::Victory,
                speed_mul: speed,
            })]
        );
        assert!(o.take_audio().is_empty());
        o.sync(None).expect("close");
        assert!(o.take_audio().is_empty());
    }

    /// The clash of a melee blow is heard when the blow connects (`BLOW_HIT_T` into the lunge,
    /// `battleScene.ts:9122`), not when the lunge starts.
    #[test]
    fn melee_clash_is_heard_when_the_blow_connects() {
        use super::super::battle_audio::{BattleAudioEvent, Sound, SoundPlay};
        use vm::battle::{BattleActionDto, BattleActionKindDto};
        let mut view = setup(vm::BattleSide::Atk);
        let unit = |id: u32, side: &str, col: i32| {
            serde_json::from_value(serde_json::json!({
                "id": id, "side": side, "category": "warrior", "modelName": "warrior",
                "ownerColor": 0, "col": col, "row": 5, "facing": 0, "onWallWalkway": false,
                "hp": 10.0, "maxHp": 10.0, "morale": 10.0, "moraleMax": 10.0,
                "ammoLeft": null, "ammoMax": null
            }))
            .expect("unit dto")
        };
        view.setup.units = vec![unit(1, "atk", 5), unit(2, "def", 6)];
        let (attacker, target) = (view.setup.units[0].id, view.setup.units[1].id);
        let mut o = BattleOverlay::new();
        o.sync(Some(&view)).expect("open");
        o.tick(1000.0).expect("tick");
        o.push_actions(&[BattleActionDto {
            t0: 0.0,
            action: BattleActionKindDto::Melee {
                attacker,
                target,
                hit_at: 160.0,
            },
        }])
        .expect("push");
        // Frames of 16 ms: the lunge starts at `vNow` 16, the blow connects at 150.
        let mut wall = 1000.0;
        while o.active().expect("a").clock.v_now() < 144.0 {
            wall += 16.0;
            o.tick(wall).expect("tick");
            assert!(o.take_audio().is_empty(), "the blow is still in the air");
        }
        assert_eq!(o.active().expect("a").playback.lunges_in_flight(), 1);
        o.tick(wall + 16.0).expect("tick");
        let speed = o.active().expect("a").clock.speed_mul();
        assert_eq!(
            o.take_audio(),
            [BattleAudioEvent::Sound(SoundPlay {
                sound: Sound::Melee,
                speed_mul: speed,
            })]
        );
        o.tick(wall + 32.0).expect("tick");
        assert!(o.take_audio().is_empty());
    }

    #[test]
    fn invalid_setup_keeps_the_world_shown() {
        let mut o = BattleOverlay::new();
        let mut b = setup(vm::BattleSide::Atk);
        b.setup.siege = true; // siege without a wall civ
        assert!(o.sync(Some(&b)).is_err());
        assert!(!o.is_open());
    }

    #[test]
    fn reload_reports_a_bad_setup_without_failing() {
        let mut o = BattleOverlay::new();
        let mut bad = setup(vm::BattleSide::Atk);
        bad.setup.siege = true;
        let err = o.sync_or_report(Some(&bad));
        assert!(err.is_some_and(|e| e.starts_with("battle setup")));
        assert!(!o.is_open());
        assert!(o.world_camera_update_allowed());
        assert_eq!(o.sync_or_report(Some(&setup(vm::BattleSide::Atk))), None);
        assert!(o.is_open());
        assert_eq!(o.sync_or_report(None), None);
    }

    #[test]
    fn world_input_is_gated_while_a_battle_is_open() {
        let down = WindowInput::KeyDown { key: "w".into() };
        let up = WindowInput::KeyUp { key: "w".into() };
        let wheel = WindowInput::Wheel {
            x: 0.0,
            y: 0.0,
            delta_y: 1.0,
        };
        assert!(world_input_allowed(&down, false));
        assert!(world_input_allowed(&wheel, false));
        // Web `_onKeyDown` (`camera.ts:222`) has no battle gate.
        assert!(world_input_allowed(&down, true));
        assert!(!world_input_allowed(&wheel, true));
        // A drag begun on the map goes on (`camera.ts:227-228`), none begins.
        let (x, y) = (0.0, 0.0);
        assert!(world_input_allowed(&WindowInput::MouseMove { x, y }, true));
        assert!(world_input_allowed(&WindowInput::MouseUp, true));
        let press = WindowInput::MouseDown { button: 0, x, y };
        assert!(!world_input_allowed(&press, true));
        assert!(world_input_allowed(&up, true));
        assert!(world_input_allowed(
            &WindowInput::Resize {
                width: 1,
                height: 1
            },
            true
        ));
    }

    /// Web `main.ts:44285`: a key pressed during a battle and still held when
    /// it closes pans the world map; its `keydown` repeats add nothing
    /// (`keys` is a set, `camera.ts:222`).
    #[test]
    fn key_held_through_the_end_of_a_battle_pans_again() {
        use super::super::camera::CameraRig;
        use super::super::pacing::{LoopCmd, LoopState};
        use super::super::runtime::{route_cmd, tick_camera};
        use super::super::{parse_input, WINDOW_LABEL};

        let mut state = LoopState::new(800, 600);
        let mut rig = CameraRig::new(800, 600);
        rig.set_map(168, 120, 1);
        rig.focus_hex(40, 33, Some(30.0));
        let start = rig.focus_state().expect("camera");
        let mut key_frame = |rig: &mut CameraRig, battle_open: bool| {
            let payload = serde_json::json!({ "kind": "keyDown", "key": "d" });
            let input = parse_input(WINDOW_LABEL, payload).expect("accepted");
            route_cmd(&mut state, rig, LoopCmd::Input(input), battle_open);
            tick_camera(&mut state, rig, 1.0 / 60.0, !battle_open);
            rig.focus_state().expect("camera")
        };
        assert_eq!(key_frame(&mut rig, true), start);
        let after = key_frame(&mut rig, false);
        // `keyPanSpeed * (dist / 30)` = 0.3 at distance 30.
        assert!((after.x - start.x - 0.3).abs() < 1e-9, "{after:?}");
        assert!((after.z - start.z).abs() < 1e-12);
    }

    /// Web `camera.ts:222-223`, `main.ts:44285`: the held keys are tracked
    /// during a battle, only the pan waits. One `keydown` sent in the battle
    /// and no repeat: the map stands still until the battle closes and moves
    /// in the first frame after it; a key released in the battle does not.
    #[test]
    fn key_pressed_once_in_a_battle_pans_from_the_first_frame_after_it() {
        use super::super::camera::CameraRig;
        use super::super::pacing::{LoopCmd, LoopState};
        use super::super::runtime::{route_cmd, tick_camera};

        // Every camera key of the web (`camera.ts:278-281`) and its direction.
        for (key, dx, dz) in [
            ("w", 0.0, -0.3),
            ("ArrowUp", 0.0, -0.3),
            ("s", 0.0, 0.3),
            ("ArrowDown", 0.0, 0.3),
            ("a", -0.3, 0.0),
            ("ArrowLeft", -0.3, 0.0),
            ("D", 0.3, 0.0),
            ("ArrowRight", 0.3, 0.0),
        ] {
            for released in [false, true] {
                let mut state = LoopState::new(800, 600);
                let mut rig = CameraRig::new(800, 600);
                rig.set_map(168, 120, 1);
                rig.focus_hex(40, 33, Some(30.0));
                state.frame_ready();
                let start = rig.focus_state().expect("camera");
                let key = || key.to_owned();

                let down = LoopCmd::Input(WindowInput::KeyDown { key: key() });
                route_cmd(&mut state, &mut rig, down, true);
                for _ in 0..30 {
                    tick_camera(&mut state, &mut rig, 1.0 / 60.0, false);
                    assert_eq!(rig.focus_state(), Some(start), "{}: in battle", key());
                }
                assert_eq!(state.plan(), FramePlan::Present, "no world redraw");
                if released {
                    let up = LoopCmd::Input(WindowInput::KeyUp { key: key() });
                    route_cmd(&mut state, &mut rig, up, true);
                }

                // First frame after the battle, no input in between.
                tick_camera(&mut state, &mut rig, 1.0 / 60.0, true);
                let after = rig.focus_state().expect("camera");
                if released {
                    assert_eq!(after, start, "{}: released in the battle", key());
                } else {
                    // `keyPanSpeed * (dist / 30)` = 0.3 at distance 30.
                    assert!((after.x - start.x - dx).abs() < 1e-9, "{}", key());
                    assert!((after.z - start.z - dz).abs() < 1e-9, "{}", key());
                    assert_eq!(after.dist, start.dist);
                    assert_eq!(state.plan(), FramePlan::Redraw);
                }
            }
        }
    }

    /// Web `main.ts:43908-43929` -> `:6600-6603`: the city panel closed during
    /// a battle restores its camera, and the next panel remembers a new one.
    #[test]
    fn city_panel_focus_works_while_a_battle_is_open() {
        use super::super::camera::CameraRig;
        use super::super::pacing::{LoopCmd, LoopState};
        use super::super::runtime::route_cmd;

        let mut state = LoopState::new(800, 600);
        let mut rig = CameraRig::new(800, 600);
        rig.set_map(40, 30, 1);
        let mut send = |rig: &mut CameraRig, input: WindowInput, battle_open: bool| {
            route_cmd(&mut state, rig, LoopCmd::Input(input), battle_open);
            rig.focus_state().expect("camera")
        };
        let hex = |q, r| WindowInput::FocusHex {
            q,
            r,
            dist: Some(20.0),
        };

        let before = send(&mut rig, hex(3, 4), false);
        assert_eq!(send(&mut rig, WindowInput::SaveFocus, true), before);
        assert_ne!(send(&mut rig, hex(10, 8), true), before);
        assert_eq!(send(&mut rig, WindowInput::RestoreFocus, true), before);

        // The next panel, after the battle, returns to its own camera.
        let later = send(&mut rig, hex(6, 12), false);
        assert_ne!(later, before);
        send(&mut rig, WindowInput::SaveFocus, false);
        assert_ne!(send(&mut rig, hex(10, 8), false), later);
        assert_eq!(send(&mut rig, WindowInput::RestoreFocus, false), later);
    }
}
