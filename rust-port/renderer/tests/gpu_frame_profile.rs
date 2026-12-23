//! CPU frame-time profile of the 168 × 120 session map (feature `gpu`,
//! R-CLAUDE-R3D-WYDAJNOSC-KLATKI-20261223).
//!
//! The deterministic session fixture (`tests/fixtures/session_map`) with its
//! objects under the fog of war is drawn at quality `medium` and `high`
//! (web `resolveRenderPreset`, `mapRenderStyle.ts:129-160`) through the
//! window path (`GpuFrameCache`, `render_batches_persistent_target`).
//!
//! Phases (wall clock, median of `FRAMES` frames after one warm-up frame):
//! * draw-list build (`session_world_batches`, split into its parts):
//!   fog apply, terrain (land / water / solids / coast), rivers, decor
//!   (forest / desert), objects (improvements, wonders, cities, units), sky
//!   clouds;
//! * window frame (`FrameCpuTimes`): setup, draw order, mesh keys / uploads,
//!   shadow scene key, shadow + mesh pass encoding + submit, and the GPU wait
//!   (readback; llvmpipe in CI, real-GPU numbers are not measured here).
//!
//! The table is printed on stderr (`FRAME PROFILE`) and written to
//! `$FRAME_PROFILE_OUT` when set. Checks: the frame equals the uncached
//! `render_batches_with` frame (the profile path changes no pixel).
//!
//! Skip policy as in `gpu_offscreen.rs`.
#![cfg(feature = "gpu")]

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

use std::fmt::Write as _;
use std::io::Write as _;
use std::time::Instant;

use civ_renderer::camera::CameraController;
use civ_renderer::gpu::{
    apply_fog_of_war, backdrop_scene_fog, city_batches, city_outline_batches, desert_batches,
    fog_hidden_clear_color, fog_of_war_batches, fog_of_war_from_sets, forest_batches,
    map_object_batches, read_texture_rgba8, render_batches_persistent_target, render_batches_with,
    river_batches, session_sky_batches, session_world_batches, unit_batches, wonder_batches,
    GpuContext, GpuError, GpuFrameCache, MeshBatch, QualityEffects, RiverFog, SceneLights,
};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::ClientRect;
use civ_renderer::session_map::objects::SessionObjects;
use civ_renderer::session_map::{build_session_terrain, session_fog_sets, CompactSessionMap};
use civ_renderer::terrain::MapDetailQuality;
use fixture::objects::{external, frame, placements};

const WIDTH: u32 = 1280;
const HEIGHT: u32 = 800;
const CLEAR: [f64; 4] = [1.0, 0.0, 1.0, 1.0];
const FRAMES: usize = 7;

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn camera() -> PickCamera {
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(WIDTH),
        height: f64::from(HEIGHT),
    };
    CameraController::for_world_map(fixture::WIDTH, fixture::HEIGHT, rect)
        .pick_camera(far_clip_roblox(fixture::WIDTH, fixture::HEIGHT))
}

fn ms(ns: f64) -> f64 {
    ns / 1.0e6
}

fn median(mut v: Vec<f64>) -> f64 {
    v.sort_by(f64::total_cmp);
    v[v.len() / 2]
}

fn time<T>(f: impl FnOnce() -> T) -> (T, f64) {
    let t = Instant::now();
    let out = f();
    (out, t.elapsed().as_secs_f64() * 1.0e9)
}

struct Phases {
    names: Vec<&'static str>,
    samples: Vec<Vec<f64>>,
}

impl Phases {
    fn new() -> Self {
        Self {
            names: Vec::new(),
            samples: Vec::new(),
        }
    }

    fn add(&mut self, name: &'static str, ns: f64) {
        if let Some(i) = self.names.iter().position(|n| *n == name) {
            self.samples[i].push(ns);
        } else {
            self.names.push(name);
            self.samples.push(vec![ns]);
        }
    }

    fn table(&self, title: &str) -> String {
        let med: Vec<f64> = self.samples.iter().map(|s| median(s.clone())).collect();
        let total: f64 = med.iter().sum();
        let mut out = format!("{title}\n| faza | ms (mediana) | % |\n|---|---:|---:|\n");
        for (n, m) in self.names.iter().zip(&med) {
            let _ = writeln!(out, "| {n} | {:.2} | {:.1} |", ms(*m), 100.0 * m / total);
        }
        let _ = writeln!(out, "| SUMA | {:.2} | 100.0 |", ms(total));
        out
    }
}

/// One draw-list build split into the parts of `session_world_batches`.
fn build_phases(
    compact: &CompactSessionMap,
    objs: &SessionObjects,
    detail: MapDetailQuality,
    p: &mut Phases,
) -> Vec<MeshBatch> {
    let fog = session_fog_sets(compact, true).expect("fog");
    let mut terrain = build_session_terrain(compact, detail).expect("terrain");
    let fow = fog_of_war_from_sets(&fog, false);
    let (show, ns) = time(|| {
        terrain.scene.set_decor_hidden(&objs.decor_hidden);
        apply_fog_of_war(&mut terrain.scene, &fow)
    });
    p.add("lista: mgla (apply_fog_of_war)", ns);
    let (mut b, ns) = time(|| fog_of_war_batches(&terrain.scene, &fow, show));
    p.add("lista: teren+woda+bryly+wybrzeze", ns);
    let (r, ns) = time(|| {
        let rf = RiverFog::from_sets(&fog, objs.hexes(), false, None);
        river_batches(&objs.rivers, &rf)
    });
    p.add("lista: rzeki", ns);
    b.extend(r);
    let (d, ns) = time(|| {
        let mut d = forest_batches(&objs.forests, Some(&fog));
        d.extend(desert_batches(&objs.desert, Some(&fog)));
        d
    });
    p.add("lista: dekor (las/pustynia)", ns);
    b.extend(d);
    let (o, ns) = time(|| {
        let mut o = map_object_batches(&objs.map_objects);
        o.extend(wonder_batches(&objs.wonders));
        o.extend(city_batches(&objs.cities));
        o.extend(city_outline_batches(&objs.cities));
        o.extend(unit_batches(&objs.units));
        o
    });
    p.add("lista: obiekty (ulepszenia/cuda/miasta/jednostki)", ns);
    b.extend(o);
    let (s, ns) = time(|| session_sky_batches(&terrain));
    p.add("lista: chmury", ns);
    b.extend(s);
    b
}

fn profile(ctx: &mut GpuContext, q: &str, detail: MapDetailQuality, out: &mut String) {
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full).compact;
    let fog = session_fog_sets(&compact, true).expect("fog");
    let mut objs = SessionObjects::new(&compact).expect("objects");
    objs.sync(&frame(&full, &placements(&full)), &external(), &fog)
        .expect("sync");
    let quality = QualityEffects::from_web_ids(q, q, fixture::WIDTH, fixture::HEIGHT);
    let samples = ctx.set_antialias(quality.antialias());

    // Reference: the draw list of `session_world_batches` itself.
    let mut terrain = build_session_terrain(&compact, detail).expect("terrain");
    let (reference, _, show) = session_world_batches(&mut terrain, &objs, &fog, true);
    let effects = backdrop_scene_fog(&quality.frame_effects(true, show), show);
    let clear = if show {
        CLEAR
    } else {
        fog_hidden_clear_color()
    };

    let mut p = Phases::new();
    let mut cache = GpuFrameCache::new();
    let mut image = Vec::new();
    for i in 0..=FRAMES {
        let mut fp = Phases::new();
        let (b, full_ns) = time(|| build_phases(&compact, &objs, detail, &mut fp));
        assert_eq!(
            b.len(),
            reference.len(),
            "split build = session_world_batches"
        );
        let (tex, render_ns) = time(|| {
            render_batches_persistent_target(
                ctx,
                WIDTH,
                HEIGHT,
                &b,
                &camera(),
                &SceneLights::web_roblox(),
                clear,
                &effects,
                &mut cache,
            )
            .expect("persistent")
        });
        let (img, wait_ns) =
            time(|| read_texture_rgba8(ctx, &tex, WIDTH, HEIGHT).expect("readback"));
        image = img.data;
        let _ = full_ns;
        if i == 0 {
            continue; // warm-up: pipelines, first upload, first shadow pass
        }
        for (n, s) in fp.names.iter().zip(&fp.samples) {
            p.add(n, s[0]);
        }
        let c = cache.cpu_times();
        #[allow(clippy::cast_precision_loss)]
        {
            p.add("klatka: setup/uniformy", c.setup_ns as f64);
            p.add("klatka: kolejnosc rysowania", c.order_ns as f64);
            p.add("klatka: klucze siatek/upload", c.meshes_ns as f64);
            p.add("klatka: klucz sceny cieni", c.shadow_key_ns as f64);
            p.add(
                "klatka: enkodowanie+submit (cienie, MSAA)",
                c.encode_ns as f64,
            );
            let rest = render_ns
                - (c.setup_ns + c.order_ns + c.meshes_ns + c.shadow_key_ns + c.encode_ns) as f64;
            p.add("klatka: reszta", rest.max(0.0));
        }
        p.add("GPU: oczekiwanie+odczyt (llvmpipe)", wait_ns);
    }
    let reference_img = render_batches_with(
        ctx,
        WIDTH,
        HEIGHT,
        &reference,
        &camera(),
        &SceneLights::web_roblox(),
        clear,
        &effects,
    )
    .expect("uncached");
    assert_eq!(
        image, reference_img.data,
        "{q}: profiled frame = uncached frame"
    );
    let title = format!(
        "### {q} (168x120, {WIDTH}x{HEIGHT}, MSAA {samples}x, cienie {}, batchy {}, draws {}, adapter {})",
        effects.shadow.is_some(),
        reference.len(),
        cache.stats().draws,
        ctx.describe()
    );
    let t = p.table(&title);
    report(&format!("FRAME PROFILE\n{t}"));
    out.push_str(&t);
    out.push('\n');
}

#[test]
fn frame_profile_168x120_medium_high() {
    let mut ctx = match GpuContext::new_headless() {
        Ok(ctx) => ctx,
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [frame_profile]: no GPU adapter ({err})"));
            return;
        }
        Err(other) => panic!("FRAME PROFILE: unexpected error (not a skip): {other}"),
    };
    let mut out = String::new();
    profile(&mut ctx, "medium", MapDetailQuality::Medium, &mut out);
    profile(&mut ctx, "high", MapDetailQuality::High, &mut out);
    if let Some(path) = std::env::var_os("FRAME_PROFILE_OUT") {
        std::fs::write(path, format!("{}\n", out.trim_end())).expect("write profile");
    }
}
