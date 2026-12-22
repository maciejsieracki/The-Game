//! R-CLAUDE-R3D-PICK-TEREN-20261222: terrain pick over the pick meshes
//! (`terrainPickMeshes`, `input/picker.ts:195-249`, pin `07d2fbd72`) through
//! the acceleration grid [`TerrainPickIndex`] on a 168x120 map.
//!
//! - the grid path returns exactly what the brute-force web path
//!   ([`ray_to_hex`], golden-tested against the web in `pick_golden.rs`)
//!   returns, for a screen-wide grid of camera rays and for rays aimed at
//!   hill / mountain slopes;
//! - the slope table shows the plane + `topYAt` pick (no meshes, what the
//!   window did before) next to the web geometry pick;
//! - the grid hands only a small fraction of the instances to the exact
//!   raycast; the timing (< 1 ms) is the ignored `pick_timing_168x120`
//!   (run it with `--release --ignored --nocapture`).

use std::time::Instant;

use civ_renderer::decor::relief::{gora_geometria, wzgorze_geometria};
use civ_renderer::pick::accel::{ray_to_hex_indexed, TerrainPickIndex};
use civ_renderer::pick::hex::{axial_to_world, HexCoord, HEX_R};
use civ_renderer::pick::raycast::TriGeometry;
use civ_renderer::pick::terrain::{
    build_terrain_pick_scene, hash_heksa, MapHex, Terrain, TerrainPickScene, TerrainSceneOptions,
    TerrainSolids, TERRAIN_SOLID_VARIANTS,
};
use civ_renderer::pick::three::{Ray, Vec3};
use civ_renderer::pick::{ray_to_hex, HexPick};

const W: i32 = 168;
const H: i32 = 120;
const SEED: i32 = 1_234_567;

fn solids() -> TerrainSolids {
    #[allow(clippy::cast_possible_truncation, clippy::cast_possible_wrap)]
    let conv = |f: fn(i32) -> std::sync::Arc<civ_renderer::scene::Geometry>| {
        (0..TERRAIN_SOLID_VARIANTS)
            .map(|v| {
                let g = f(v as i32);
                TriGeometry::new(g.mesh.positions.clone(), g.mesh.indices.clone())
            })
            .collect::<Vec<_>>()
    };
    TerrainSolids {
        gora: conv(gora_geometria),
        wzgorze: conv(wzgorze_geometria),
    }
}

/// 168x120 map: hills and mountains in patches, sea at the rim, some fog.
fn map(fog: bool) -> Vec<MapHex> {
    let mut out = Vec::new();
    for r in 0..H {
        for c in 0..W {
            let q = c - r / 2;
            let n = hash_heksa(q / 3, r / 3, SEED, 7);
            let m = hash_heksa(q, r, SEED, 11);
            let terrain = if c < 2 || r < 2 || c >= W - 2 || r >= H - 2 {
                Terrain::Morze
            } else if c < 4 || r < 4 || c >= W - 4 || r >= H - 4 {
                Terrain::PlytkieMorze
            } else if n < 0.25 {
                if m < 0.5 {
                    Terrain::Gory
                } else {
                    Terrain::Wzgorza
                }
            } else if n < 0.45 {
                Terrain::Wzgorza
            } else if n < 0.7 {
                Terrain::Laka
            } else if n < 0.85 {
                Terrain::Rownina
            } else {
                Terrain::Pustynia
            };
            out.push(MapHex {
                coord: HexCoord::new(q, r),
                terrain,
                prism_hidden: fog && hash_heksa(q, r, SEED, 3) < 0.1,
                solid_hidden: false,
                terraces: false,
            });
        }
    }
    out
}

fn scene(fog: bool) -> (Vec<MapHex>, TerrainPickScene) {
    let hexes = map(fog);
    let s = build_terrain_pick_scene(
        &hexes,
        Some(&solids()),
        TerrainSceneOptions {
            seed: SEED,
            solids_visible: true,
        },
    );
    (hexes, s)
}

/// Camera direction at elevation 52 deg, yaw 0 (`camera.ts:132-142`): the
/// camera sits at `+z` of its target and looks down towards `-z`.
fn cam_dir() -> Vec3 {
    let e = 52.0_f64.to_radians();
    Vec3::new(0.0, -e.sin(), -e.cos())
}

fn ray_at(target: Vec3, dist: f64) -> Ray {
    let d = cam_dir();
    Ray {
        origin: Vec3::new(
            target.x - d.x * dist,
            target.y - d.y * dist,
            target.z - d.z * dist,
        ),
        direction: d,
    }
}

fn brute(ray: &Ray, s: &TerrainPickScene) -> Option<HexPick> {
    ray_to_hex(ray, &s.meshes, &|h| s.top_y_at(h))
}

fn plane_only(ray: &Ray, s: &TerrainPickScene) -> Option<HexPick> {
    ray_to_hex(ray, &[], &|h| s.top_y_at(h))
}

#[test]
fn grid_pick_equals_web_pick_on_168x120() {
    for fog in [false, true] {
        let (_, s) = scene(fog);
        let index = TerrainPickIndex::build(&s);
        assert!(
            index.instance_count() > 20_000,
            "{}",
            index.instance_count()
        );
        let mut n = 0;
        let mut total_candidates = 0usize;
        for r in (0..H).step_by(4) {
            for c in (0..W).step_by(4) {
                let q = c - r / 2;
                let (x, z) = axial_to_world(HexCoord::new(q, r), HEX_R);
                for (ox, oz, dist) in [(0.0, 0.0, 22.0), (0.41, -0.37, 30.0), (-0.6, 0.5, 60.0)] {
                    let ray = ray_at(Vec3::new(x + ox, 0.3, z + oz), dist);
                    let want = brute(&ray, &s);
                    let got = ray_to_hex_indexed(&ray, &s, &index);
                    assert_eq!(got, want, "fog {fog} hex ({q},{r}) offset ({ox},{oz})");
                    total_candidates += index.candidate_count(&ray);
                    n += 1;
                }
            }
        }
        let avg = total_candidates as f64 / f64::from(n);
        eprintln!(
            "fog {fog}: {n} rays equal, instances {}, avg candidates {avg:.1}",
            index.instance_count()
        );
        assert!(avg < 200.0, "grid culls too little: {avg}");
    }
}

#[test]
fn hidden_solid_mesh_is_not_picked() {
    let (_, mut s) = scene(false);
    for m in &mut s.meshes[..] {
        // Hide the solids like `styledDecor = false`.
        if m.geometry.triangle_count() > 40 {
            m.visible = false;
        }
    }
    let index = TerrainPickIndex::build(&s);
    for r in (5..H - 5).step_by(7) {
        for c in (5..W - 5).step_by(7) {
            let (x, z) = axial_to_world(HexCoord::new(c - r / 2, r), HEX_R);
            let ray = ray_at(Vec3::new(x + 0.2, 0.8, z + 0.3), 25.0);
            assert_eq!(ray_to_hex_indexed(&ray, &s, &index), brute(&ray, &s));
        }
    }
}

/// Rays at the slopes of hills and mountains: expected hex = the web pick
/// over the pick meshes; also shown: the plane + `topYAt` pick.
#[test]
fn slope_cases_table() {
    let (hexes, s) = scene(false);
    let index = TerrainPickIndex::build(&s);
    println!("| heks | teren | cel (x,y,z) | oczekiwany (web, siatki) | pick siatkowy (grid) | regula | plaszczyzna+topYAt |");
    println!("|---|---|---|---|---|---|---|");
    let mut cases = 0;
    let mut plane_wrong = 0;
    let mut grid_on_hill = 0;
    for h in hexes
        .iter()
        .filter(|h| matches!(h.terrain, Terrain::Gory | Terrain::Wzgorza))
        .step_by(97)
        .take(24)
    {
        let (x, z) = axial_to_world(h.coord, HEX_R);
        let top = h.terrain.top_y();
        // Front slope (towards the camera) and upper slope of the solid.
        for (dz, dy) in [
            (0.45, 0.30),
            (0.25, 0.65),
            (0.0, 0.9),
            (-0.45, 0.6),
            (0.8, 0.15),
        ] {
            let target = Vec3::new(x, top + dy, z + dz);
            let ray = ray_at(target, 30.0);
            let want = brute(&ray, &s).expect("web pick");
            let got = ray_to_hex_indexed(&ray, &s, &index).expect("grid pick");
            let plane = plane_only(&ray, &s).expect("plane pick");
            assert_eq!(got, want);
            cases += 1;
            if plane.hex != want.hex {
                plane_wrong += 1;
            }
            if got.hex == h.coord {
                grid_on_hill += 1;
            }
            println!(
                "| ({},{}) | {:?} | ({x:.2},{:.2},{:.2}) | ({},{}) | ({},{}) | {:?} | ({},{}){} |",
                h.coord.q,
                h.coord.r,
                h.terrain,
                top + dy,
                z + dz,
                want.hex.q,
                want.hex.r,
                got.hex.q,
                got.hex.r,
                got.via,
                plane.hex.q,
                plane.hex.r,
                if plane.hex == want.hex { "" } else { " ROZNY" }
            );
        }
    }
    println!("cases {cases}, grid == web {cases}, grid picks the aimed hill {grid_on_hill}, plane differs {plane_wrong}");
    assert_eq!(cases, 120);
    assert!(
        grid_on_hill * 10 >= cases * 9 && plane_wrong >= 5,
        "grid on hill {grid_on_hill}/{cases}"
    );
    assert!(
        plane_wrong > 0,
        "the slope set must show the plane pick error"
    );
}

#[test]
#[ignore = "timing, run with --release --ignored --nocapture"]
fn pick_timing_168x120() {
    let (_, s) = scene(true);
    let t0 = Instant::now();
    let index = TerrainPickIndex::build(&s);
    let build_ms = t0.elapsed().as_secs_f64() * 1e3;
    let mut rays = Vec::new();
    for r in (0..H).step_by(2) {
        for c in (0..W).step_by(2) {
            let (x, z) = axial_to_world(HexCoord::new(c - r / 2, r), HEX_R);
            rays.push(ray_at(Vec3::new(x + 0.3, 0.5, z - 0.2), 40.0));
        }
    }
    let mut sink = 0i64;
    // Warm-up pass (first touch of the index pages).
    for ray in rays.iter().take(100) {
        sink += i64::from(ray_to_hex_indexed(ray, &s, &index).expect("pick").hex.q);
    }
    let t1 = Instant::now();
    let mut times = Vec::with_capacity(rays.len());
    for ray in &rays {
        let t = Instant::now();
        let p = ray_to_hex_indexed(ray, &s, &index).expect("pick");
        times.push(t.elapsed().as_secs_f64() * 1e3);
        sink += i64::from(p.hex.q);
    }
    let avg_ms = t1.elapsed().as_secs_f64() * 1e3 / rays.len() as f64;
    times.sort_by(f64::total_cmp);
    let p99 = times[times.len() * 99 / 100];
    let worst = times[times.len() - 1];
    let t2 = Instant::now();
    for ray in rays.iter().take(200) {
        sink += i64::from(brute(ray, &s).expect("pick").hex.q);
    }
    let brute_ms = t2.elapsed().as_secs_f64() * 1e3 / 200.0;
    println!(
        "| siatka | instancje | budowa indeksu ms | pick grid sr. ms | p99 ms | max ms | pick brute-force sr. ms | promienie |"
    );
    println!(
        "| 168x120 | {} | {build_ms:.2} | {avg_ms:.4} | {p99:.4} | {worst:.4} | {brute_ms:.3} | {} | (sink {sink})",
        index.instance_count(),
        rays.len()
    );
    assert!(avg_ms < 1.0 && p99 < 1.0, "pick must take < 1 ms");
}
