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
//! of the world, and [`world_input_allowed`] keeps world-camera moves out.
//!
//! Camera (R-CLAUDE-R3D-BITWA-D): the battle's own `BattleCamera`
//! (`field.camera`, `_applyCamera` of the constructor) with the aspect of the
//! target, plus the battle shadows / fog of `civ_renderer::gpu::battle`. The
//! battle animation playback is not drawn here (see the topic report).

use civ_renderer::battle::field::BattleCamera;
use civ_renderer::battle::open::{BattleSceneId, OpenBattleScenes};
use civ_renderer::battle::units::{build_battle_scene_with_units_fort, BattleScene3};
use civ_renderer::gpu::{
    render_battle_field, render_battle_field_texture, wgpu, GpuContext, RgbaImage,
};
use civ_renderer::view::battle_view_inputs;
use civ_view_model::{BattleSetupDto, BattleViewDto};

use super::camera::WindowInput;

/// The battle currently drawn.
pub struct ActiveBattle {
    /// Registry handle.
    pub id: BattleSceneId,
    /// The setup it was built from (a changed setup = a new battle).
    pub setup: BattleSetupDto,
    /// The renderer scene.
    pub scene: BattleScene3,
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
        match battle {
            None => Ok(self.close()),
            Some(view) => {
                if self.active.as_ref().is_some_and(|a| a.setup == view.setup) {
                    return Ok(false);
                }
                self.close();
                let inputs =
                    battle_view_inputs(view).map_err(|e| format!("battle setup: {e:?}"))?;
                let scene = build_battle_scene_with_units_fort(inputs.opts, &inputs.fort);
                self.next_id += 1;
                let id = self.next_id;
                self.open.mark_open(id);
                self.active = Some(ActiveBattle {
                    id,
                    setup: view.setup.clone(),
                    scene,
                });
                Ok(true)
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

    /// The camera the shown battle is drawn with (`None` = no battle).
    #[must_use]
    pub fn camera(&self) -> Option<&BattleCamera> {
        self.active.as_ref().map(|a| &a.scene.field.camera)
    }

    /// Renders the shown battle as RGBA bytes (`None` = no battle).
    ///
    /// # Errors
    ///
    /// The GPU error text.
    pub fn render(
        &self,
        ctx: &GpuContext,
        width: u32,
        height: u32,
    ) -> Option<Result<RgbaImage, String>> {
        let a = self.active.as_ref()?;
        Some(
            render_battle_field(ctx, width, height, &a.scene.field, &a.scene.field.camera)
                .map_err(|e| format!("render_battle_field {width}x{height}: {e}")),
        )
    }

    /// [`Self::render`] left on the GPU (GPU-copy present path).
    ///
    /// # Errors
    ///
    /// The GPU error text.
    pub fn render_texture(
        &self,
        ctx: &GpuContext,
        width: u32,
        height: u32,
    ) -> Option<Result<wgpu::Texture, String>> {
        let a = self.active.as_ref()?;
        Some(
            render_battle_field_texture(ctx, width, height, &a.scene.field, &a.scene.field.camera)
                .map_err(|e| format!("render_battle_field_texture {width}x{height}: {e}")),
        )
    }
}

/// Whether `input` may reach the world-map camera rig. With a battle open
/// (`main.ts:6742` / `:44285`) only the window size and releases pass, so a
/// key or button held when the battle opened does not stay pressed after it
/// closes.
#[must_use]
pub fn world_input_allowed(input: &WindowInput, battle_open: bool) -> bool {
    !battle_open
        || matches!(
            input,
            WindowInput::Resize { .. }
                | WindowInput::ScaleFactor { .. }
                | WindowInput::MouseUp
                | WindowInput::KeyUp { .. }
                | WindowInput::Focus { .. }
                | WindowInput::CursorLeft
        )
}

#[cfg(test)]
mod tests {
    use super::*;
    use civ_view_model as vm;

    fn setup(player: vm::BattleSide) -> BattleViewDto {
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
        assert!(!world_input_allowed(&down, true));
        assert!(!world_input_allowed(&wheel, true));
        assert!(world_input_allowed(&up, true));
        assert!(world_input_allowed(
            &WindowInput::Resize {
                width: 1,
                height: 1
            },
            true
        ));
    }
}
