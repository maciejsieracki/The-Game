//! The three graphics quality settings applied to a frame of the world map
//! (R-CLAUDE-R3D-JAKOSC-PRESETY-20261222).
//!
//! Web (pin `07d2fbd72`): the session keeps `renderQuality` and
//! `mapDetailQuality` (`main.ts:37473-37475`; `mapQuality` is the menu value
//! both are bundled from, `newGameMapDefaults.ts:175-179`), `buildScene`
//! resolves them with `resolveRenderPreset(options, hexCount)`
//! (`mapRenderStyle.ts:114-160`, here [`resolve_render_preset`]) and applies:
//!
//! * `shadowsEnabled` / `shadowMapSize`: `renderer.shadowMap.enabled`,
//!   `sun.castShadow`, `sun.shadow.mapSize` (`scene.ts:1646-1681`), further
//!   gated by the zoom LOD (`zoomLodFlags(level, preset.shadowsEnabled)`,
//!   `scene.ts:3224-3249`);
//! * `robloxLite`: the simpler terrain meshes (`MapDetailQuality` of the
//!   terrain build) and the 14 instead of 36 clouds of `addRobloxSkyDecor`
//!   (`scene.ts:3075`);
//! * `antialias` / `pixelRatioMax`: WebGL context options (`scene.ts:1625-1630`):
//!   [`QualityEffects::antialias`] drives the mesh-pass MSAA of the window
//!   (`GpuContext::set_antialias`, R-CLAUDE-R3D-AA-PRESETY-20261222) and
//!   [`QualityEffects::pixel_ratio`] is `Math.min(devicePixelRatio,
//!   pixelRatioMax)`;
//! * `fogFarMul`: only the `palette.fogFar` fog of `:1665`, which the roblox
//!   style replaces at `:3074` with a fog independent of the preset
//!   ([`SceneFog::web_roblox`]), so it has no effect on the world map.
//!
//! `scene.fog = showOceanBackdrop ? sceneFog : null` (`scene.ts:3652`).
//!
//! The web rebuilds the scene when a new game or a save starts with other
//! settings (`main.ts:44504`, `:44769`); here [`QualityEffects`] is a plain
//! value, so a frame drawn after a settings change uses the new flags without
//! rebuilding the scene.

use super::draw::MeshBatch;
use super::effects::{FrameEffects, SceneFog, ShadowSettings};
use super::sky::sky_decor_batches;
use crate::core::map_style::{
    quality_from_web_id, resolve_render_preset, MapRenderOptions, QualityTier,
    ResolvedRenderPreset, DEFAULT_MAP_RENDER_OPTIONS, GAME_MAP_RENDER_STYLE,
};
use crate::core::zoom_lod::effective_pixel_ratio;

/// The quality settings of one session (web `MapRenderOptions` without the
/// preview fields) resolved for its map.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct QualityEffects {
    /// `renderQuality`.
    pub render_quality: QualityTier,
    /// `mapDetailQuality`.
    pub map_detail_quality: QualityTier,
    /// Map width in hexes.
    pub cols: u32,
    /// Map height in hexes.
    pub rows: u32,
    /// `resolveRenderPreset(options, cols * rows)`.
    pub preset: ResolvedRenderPreset,
}

impl QualityEffects {
    /// Resolves the settings for a `cols × rows` map (roblox style, the game
    /// style `GAME_MAP_RENDER_STYLE`).
    #[must_use]
    pub fn new(
        render_quality: QualityTier,
        map_detail_quality: QualityTier,
        cols: u32,
        rows: u32,
    ) -> Self {
        let options = MapRenderOptions {
            style: GAME_MAP_RENDER_STYLE,
            render_quality,
            map_detail_quality,
            preview_viewport: None,
        };
        let hex_count = usize::try_from(u64::from(cols) * u64::from(rows)).unwrap_or(usize::MAX);
        Self {
            render_quality,
            map_detail_quality,
            cols,
            rows,
            preset: resolve_render_preset(&options, hex_count),
        }
    }

    /// From the web strings stored in the session (`'low' | 'medium' |
    /// 'high'`); an unknown or empty string falls back to the web default
    /// of `normalizeMapRenderOptions` (`render medium`, `detail high`).
    #[must_use]
    pub fn from_web_ids(
        render_quality: &str,
        map_detail_quality: &str,
        cols: u32,
        rows: u32,
    ) -> Self {
        Self::new(
            quality_from_web_id(render_quality)
                .unwrap_or(DEFAULT_MAP_RENDER_OPTIONS.render_quality),
            quality_from_web_id(map_detail_quality)
                .unwrap_or(DEFAULT_MAP_RENDER_OPTIONS.map_detail_quality),
            cols,
            rows,
        )
    }

    /// `robloxLite` of the preset (terrain meshes and cloud count).
    #[must_use]
    pub const fn roblox_lite(&self) -> bool {
        self.preset.roblox_lite
    }

    /// `preset.antialias` (`new WebGLRenderer({ antialias })`, `scene.ts:1625`):
    /// on only for render quality `high` (`mapRenderStyle.ts:129-160`).
    #[must_use]
    pub const fn antialias(&self) -> bool {
        self.preset.antialias
    }

    /// `renderer.setPixelRatio(Math.min(devicePixelRatio, preset.pixelRatioMax))`
    /// (`scene.ts:1630`). A non-finite or non-positive device ratio counts as 1.
    #[must_use]
    pub fn pixel_ratio(&self, device_pixel_ratio: f64) -> f64 {
        let dpr = if device_pixel_ratio.is_finite() && device_pixel_ratio > 0.0 {
            device_pixel_ratio
        } else {
            1.0
        };
        dpr.min(self.preset.pixel_ratio_max)
    }

    /// Pixel ratio of a frame at the zoom level whose `zoomFlags.pixelRatioMul`
    /// is `pixel_ratio_mul`: `applyZoomGpuSettings` (`scene.ts:3241-3243`)
    /// calls `renderer.setPixelRatio(effectivePixelRatio(preset.pixelRatioMax,
    /// zoomFlags.pixelRatioMul))` on every LOD change, where
    /// `effectivePixelRatio` = `Math.min(devicePixelRatio, Math.max(0.75,
    /// baseMax * mul))` (`zoomLod.ts:117-120`). At level 0 (`mul = 1`) this
    /// equals [`Self::pixel_ratio`] (`scene.ts:1630`, every preset has
    /// `pixelRatioMax >= 1`). A non-finite or non-positive device ratio
    /// counts as 1.
    #[must_use]
    pub fn zoom_pixel_ratio(&self, device_pixel_ratio: f64, pixel_ratio_mul: f64) -> f64 {
        let dpr = if device_pixel_ratio.is_finite() && device_pixel_ratio > 0.0 {
            device_pixel_ratio
        } else {
            1.0
        };
        effective_pixel_ratio(self.preset.pixel_ratio_max, pixel_ratio_mul, Some(dpr))
    }

    /// Shadows of a frame: the preset flag and the zoom level both allow
    /// them (`zoomFlags.shadows = level 0 && preset.shadowsEnabled`).
    /// `zoom_allows_shadows` is `zoomLodFlags(level, true).shadows`.
    #[must_use]
    pub const fn shadows_on(&self, zoom_allows_shadows: bool) -> bool {
        self.preset.shadows_enabled && zoom_allows_shadows
    }

    /// Shadow map, fog and tone mapping of one frame.
    #[must_use]
    pub fn frame_effects(
        &self,
        zoom_allows_shadows: bool,
        show_ocean_backdrop: bool,
    ) -> FrameEffects {
        FrameEffects {
            shadow: self.shadows_on(zoom_allows_shadows).then(|| {
                ShadowSettings::web_roblox(self.preset.shadow_map_size, self.cols, self.rows)
            }),
            fog: show_ocean_backdrop.then(|| SceneFog::web_roblox(self.cols, self.rows)),
            aces_exposure: None,
        }
    }

    /// The clouds of `addRobloxSkyDecor(..., robloxLite)`.
    #[must_use]
    pub fn sky_batches(&self) -> Vec<MeshBatch> {
        sky_decor_batches(self.cols, self.rows, self.preset.roblox_lite)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const ALL: [QualityTier; 3] = [QualityTier::Low, QualityTier::Medium, QualityTier::High];

    #[test]
    fn presets_follow_resolve_render_preset_of_the_web() {
        // mapRenderStyle.ts:129-160 for a small map (no forced robloxLite).
        let low = QualityEffects::new(QualityTier::Low, QualityTier::Low, 24, 16);
        assert!(low.roblox_lite());
        assert!(!low.preset.shadows_enabled);
        assert!(!low.preset.antialias);
        assert_eq!(low.preset.shadow_map_size, 512);
        assert!((low.preset.pixel_ratio_max - 1.0).abs() < 1e-12);

        let mid = QualityEffects::new(QualityTier::Medium, QualityTier::Medium, 24, 16);
        assert!(
            !mid.roblox_lite(),
            "medium detail: lite only above 3000 hexes"
        );
        assert!(!mid.preset.shadows_enabled);
        assert!(!mid.preset.antialias);
        assert!((mid.preset.pixel_ratio_max - 2.0).abs() < 1e-12);

        let high = QualityEffects::new(QualityTier::High, QualityTier::High, 24, 16);
        assert!(!high.roblox_lite());
        assert!(high.preset.shadows_enabled);
        assert!(high.preset.antialias);
        assert_eq!(high.preset.shadow_map_size, 1024);
    }

    #[test]
    fn antialias_only_on_high_render_quality() {
        // R-CLAUDE-R3D-AA-PRESETY-20261222: preset.antialias is a function of
        // renderQuality only (map detail and map size do not change it).
        for render in ALL {
            for detail in ALL {
                for (cols, rows) in [(24, 16), (60, 60), (168, 120)] {
                    let q = QualityEffects::new(render, detail, cols, rows);
                    assert_eq!(
                        q.antialias(),
                        render == QualityTier::High,
                        "{render:?} {detail:?} {cols}x{rows}"
                    );
                }
            }
        }
    }

    #[test]
    fn pixel_ratio_is_min_of_device_and_preset() {
        let low = QualityEffects::new(QualityTier::Low, QualityTier::High, 24, 16);
        let mid = QualityEffects::new(QualityTier::Medium, QualityTier::High, 24, 16);
        let high = QualityEffects::new(QualityTier::High, QualityTier::High, 24, 16);
        let eq = |a: f64, b: f64| (a - b).abs() < 1e-12;
        assert!(eq(low.pixel_ratio(2.0), 1.0));
        assert!(eq(low.pixel_ratio(0.75), 0.75));
        assert!(eq(mid.pixel_ratio(1.5), 1.5));
        assert!(eq(mid.pixel_ratio(3.0), 2.0));
        assert!(eq(high.pixel_ratio(3.0), 2.0));
        assert!(eq(high.pixel_ratio(f64::NAN), 1.0));
        assert!(eq(high.pixel_ratio(0.0), 1.0));
    }

    // R-CLAUDE-R3D-PIXELRATIO-20261223: `scene.ts:1630` + `scene.ts:3243`
    // with `effectivePixelRatio` (`zoomLod.ts:117-120`) for DPR 1/1.5/2/3,
    // every preset (`pixelRatioMax` 1/2/2, `mapRenderStyle.ts:134-156`) and
    // every zoom level (`pixelRatioMul` 1/0.85/0.65/0.5/0.35, `zoomLod.ts`).
    #[test]
    fn zoom_pixel_ratio_matches_web_for_every_dpr_preset_and_level() {
        let web = |dpr: f64, max: f64, mul: f64| dpr.min(0.75_f64.max(max * mul));
        let muls = [1.0, 0.85, 0.65, 0.5, 0.35];
        for (tier, max) in [
            (QualityTier::Low, 1.0),
            (QualityTier::Medium, 2.0),
            (QualityTier::High, 2.0),
        ] {
            let q = QualityEffects::new(tier, QualityTier::High, 24, 16);
            for dpr in [1.0, 1.5, 2.0, 3.0] {
                // Level 0 = the startup `Math.min(dpr, pixelRatioMax)`.
                assert!((q.zoom_pixel_ratio(dpr, 1.0) - q.pixel_ratio(dpr)).abs() < 1e-12);
                for mul in muls {
                    let got = q.zoom_pixel_ratio(dpr, mul);
                    assert!(
                        (got - web(dpr, max, mul)).abs() < 1e-12,
                        "{tier:?} {dpr} {mul}"
                    );
                }
            }
        }
        let eq = |a: f64, b: f64| (a - b).abs() < 1e-12;
        let low = QualityEffects::new(QualityTier::Low, QualityTier::High, 24, 16);
        let high = QualityEffects::new(QualityTier::High, QualityTier::High, 24, 16);
        // Spot values: floor 0.75, cap by the device ratio.
        assert!(eq(low.zoom_pixel_ratio(3.0, 0.35), 0.75));
        assert!(eq(high.zoom_pixel_ratio(3.0, 0.65), 1.3));
        assert!(eq(high.zoom_pixel_ratio(1.0, 0.65), 1.0));
        assert!(eq(high.zoom_pixel_ratio(1.5, 0.85), 1.5));
        assert!(eq(high.zoom_pixel_ratio(2.0, 0.5), 1.0));
        assert!(eq(high.zoom_pixel_ratio(f64::NAN, 1.0), 1.0));
        assert!(eq(high.zoom_pixel_ratio(0.0, 0.35), 0.75));
    }

    #[test]
    fn map_size_thresholds_force_roblox_lite() {
        // 168 × 120 = 20160 hexes > LARGE_MAP_LITE_HEX_THRESHOLD (8000).
        for t in ALL {
            assert!(QualityEffects::new(QualityTier::High, t, 168, 120).roblox_lite());
        }
        // 60 × 60 = 3600 > MAP_DETAIL_MEDIUM_HEX_THRESHOLD (3000).
        assert!(QualityEffects::new(QualityTier::High, QualityTier::Medium, 60, 60).roblox_lite());
        assert!(!QualityEffects::new(QualityTier::High, QualityTier::High, 60, 60).roblox_lite());
    }

    #[test]
    fn frame_effects_per_preset() {
        for render in ALL {
            let q = QualityEffects::new(render, QualityTier::High, 24, 16);
            let fx = q.frame_effects(true, true);
            assert_eq!(
                fx.shadow.is_some(),
                render == QualityTier::High,
                "{render:?}"
            );
            if let Some(s) = fx.shadow {
                assert_eq!(s.map_size, 1024);
            }
            assert!(
                fx.fog.is_some(),
                "roblox fog while the ocean backdrop is shown"
            );
            assert!(fx.aces_exposure.is_none());
            // Zoomed out (level > 0): no shadows on any preset.
            assert!(q.frame_effects(false, true).shadow.is_none());
            // Hidden ocean: scene.fog = null (scene.ts:3652).
            assert!(q.frame_effects(true, false).fog.is_none());
        }
    }

    #[test]
    fn clouds_follow_roblox_lite() {
        let full = QualityEffects::new(QualityTier::High, QualityTier::High, 24, 16).sky_batches();
        let lite = QualityEffects::new(QualityTier::Low, QualityTier::Low, 24, 16).sky_batches();
        assert_eq!(full.len(), 36 * 5);
        assert_eq!(lite.len(), 14 * 5);
    }

    /// Preset → cloud parameters, values of the web pin 07d2fbd72:
    /// `robloxLite` from `mapDetailQuality` only (`mapRenderStyle.ts:113-127`:
    /// low → lite, medium → lite above `MAP_DETAIL_MEDIUM_HEX_THRESHOLD` 3000
    /// (`:50`), any detail lite above 8000 hexes (`:52`)); render quality
    /// does not touch the clouds (`scene.ts:3071-3075`). Per cloud
    /// (`robloxCity.ts:270-293`): `lite ? 14 : 36` groups of 5 puffs, white
    /// flat Lambert, `transparent`, `opacity: 0.9`, height
    /// `2.5 + rnd·4 + span·0.08`, spread `±span·0.75` around the map centre.
    #[test]
    fn cloud_parameters_per_preset_follow_the_web() {
        use crate::gpu::sky_map_span;
        use crate::pick::hex::{map_center, HEX_R};
        // (render, detail, cols, rows, clouds)
        let cases = [
            (QualityTier::Low, QualityTier::Low, 24, 16, 14),
            (QualityTier::Medium, QualityTier::Medium, 24, 16, 36),
            (QualityTier::High, QualityTier::High, 24, 16, 36),
            (QualityTier::Medium, QualityTier::Medium, 60, 60, 14),
            (QualityTier::High, QualityTier::High, 100, 100, 14),
            // Render quality alone never changes the clouds.
            (QualityTier::Low, QualityTier::High, 24, 16, 36),
            (QualityTier::High, QualityTier::Low, 24, 16, 14),
        ];
        for (render, detail, cols, rows, clouds) in cases {
            let q = QualityEffects::new(render, detail, cols, rows);
            let batches = q.sky_batches();
            assert_eq!(
                batches.len(),
                clouds * 5,
                "{render:?}/{detail:?} {cols}x{rows}"
            );
            let span = sky_map_span(cols, rows);
            let (cx, cz) = map_center(cols, rows, HEX_R);
            for b in &batches {
                assert!(b.material.transparent && b.material.flat);
                assert!((b.material.opacity - 0.9).abs() < 1e-6);
                let m = b.matrices[0];
                let (x, y, z) = (f64::from(m[12]), f64::from(m[13]), f64::from(m[14]));
                // Group height 2.5 + [0, 4) + span·0.08 plus puff offset
                // rnd·0.35 (`robloxCity.ts:282,288`).
                let base = 2.5 + span * 0.08;
                assert!(y >= base - 1e-3 && y < base + 4.0 + 0.35 + 1e-3, "y {y}");
                // Group spread ±span·0.75 plus puff offset ≤ 2·scale·0.55,
                // scale < 4.2 (`robloxCity.ts:280-283,288`).
                assert!((x - cx).abs() < span * 0.75 + 4.7, "x {x}");
                assert!((z - cz).abs() < span * 0.75 + 0.5, "z {z}");
            }
        }
    }

    #[test]
    fn web_ids_and_defaults() {
        let q = QualityEffects::from_web_ids("high", "low", 24, 16);
        assert_eq!(q.render_quality, QualityTier::High);
        assert_eq!(q.map_detail_quality, QualityTier::Low);
        let d = QualityEffects::from_web_ids("", "bogus", 24, 16);
        assert_eq!(d.render_quality, QualityTier::Medium);
        assert_eq!(d.map_detail_quality, QualityTier::High);
    }
}
