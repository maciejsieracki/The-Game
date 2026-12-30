//! R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223: improvements, deposits and
//! villages in [`MapScene`], and [`MapObjectsSync`] against the full
//! `sync_snapshot` of the pin sequence (`main.ts:3272-3281` @ `07d2fbd72`).
//!
//! The window path itself (`SessionScene::object_batches_with_units`) is
//! tested in `src-tauri/src/gpu3d/scene.rs`.

use std::collections::{HashMap, HashSet};
use std::time::Instant;

use civ_renderer::improvements::sync::{
    ExternalInputs, HexGroup, MapObjectsInput, MapObjectsLayer, MapObjectsSync,
};
use civ_renderer::models::misc::HexKey;
use civ_renderer::scene::{Scene, ROOT};
use civ_renderer::view::FogSets;
use civ_view_model as vm;

fn rules() -> ExternalInputs {
    ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden: HashSet::new(),
        deposit_overlay_suppressed: HashSet::new(),
        preserves_hill_relief: HashSet::new(),
    }
}

fn map(w: i32, h: i32) -> vm::MapViewDto {
    let mut hexes = Vec::new();
    for r in 0..h {
        for q in 0..w {
            hexes.push(vm::HexStaticDto {
                coord: vm::HexCoord::new(q, r),
                teren_bazowy: match (q + 2 * r) % 7 {
                    0 => vm::Terrain::Wzgorza,
                    1 => vm::Terrain::Laka,
                    2 => vm::Terrain::Morze,
                    _ => vm::Terrain::Rownina,
                },
                rzeka_krawedzie: Vec::new(),
            });
        }
    }
    vm::MapViewDto {
        width: w.unsigned_abs(),
        height: h.unsigned_abs(),
        seed: 11.0,
        hexes,
        rivers: Vec::new(),
        river_render_paths: Vec::new(),
    }
}

/// Every `step`-th hex carries one of the object kinds.
fn hex_state(n: usize, step: usize) -> Vec<vm::HexDynDto> {
    (0..n)
        .map(|i| {
            let mut d = vm::HexDynDto {
                nakladka: vm::Nakladka::Brak,
                ulepszenie: vm::Ulepszenie::Brak,
                ulepszenia: None,
                improvement_key: None,
                zloze: None,
                zloze_ukryte: None,
                village_present: false,
                terraces: false,
                covering_improvement: false,
                road_mask: 0,
                forest_clearing: false,
            };
            if i % step == 0 {
                match (i / step) % 7 {
                    0 => d.ulepszenia = Some(vec!["farma".into()]),
                    1 => d.zloze = Some("miedz".into()),
                    2 => d.village_present = true,
                    3 => d.nakladka = vm::Nakladka::ZlozeBydla,
                    4 => d.nakladka = vm::Nakladka::ZlozeGliny,
                    5 => d.ulepszenia = Some(vec!["kopalnia_miedzi".into(), "droga".into()]),
                    _ => {
                        d.ulepszenia = Some(vec!["kamieniolom".into()]);
                        d.zloze = Some("cyna".into());
                    }
                }
            }
            d
        })
        .collect()
}

fn fog(m: &vm::MapViewDto, state: impl Fn(usize) -> u8) -> FogSets {
    let dto = vm::FogViewDto {
        state: (0..m.hexes.len())
            .map(|i| vm::FogState::from_code(state(i)).unwrap())
            .collect(),
    };
    FogSets::from_dto(m, &dto, true).unwrap()
}

/// The drawn groups per hex (a hidden group draws nothing).
fn drawn(list: &[HexGroup]) -> HashMap<HexKey, &Scene> {
    list.iter()
        .filter(|g| g.group.nodes[ROOT].visible)
        .map(|g| (g.hex, &g.group))
        .collect()
}

fn assert_like_snapshot(
    sync: &MapObjectsSync,
    input: &MapObjectsInput,
    ext: &ExternalInputs,
    fog: &FogSets,
    step: &str,
) {
    let mut full = MapObjectsLayer::new();
    full.sync_snapshot(input, ext, fog);
    let got = sync.layer();
    for (kind, a, b) in [
        (
            "improvement",
            got.improvement_meshes(),
            full.improvement_meshes(),
        ),
        ("deposit", got.resource_overlays(), full.resource_overlays()),
        ("village", got.village_meshes(), full.village_meshes()),
    ] {
        assert!(
            a.windows(2)
                .all(|w| (w[0].hex.1, w[0].hex.0) < (w[1].hex.1, w[1].hex.0)),
            "{step}: {kind} in map.hexes order"
        );
        let (a, b) = (drawn(a), drawn(b));
        assert!(!b.is_empty(), "{step}: the fixture draws a {kind}");
        assert!(a == b, "{step}: {kind} groups differ from sync_snapshot");
    }
}

#[test]
fn incremental_sync_draws_the_groups_of_the_full_snapshot() {
    let m = map(14, 10);
    let mut state = hex_state(m.hexes.len(), 2);
    let mut ext = rules();
    let mut sync = MapObjectsSync::default();
    let input = |s: &[vm::HexDynDto]| MapObjectsInput::from_dto(&m, s).unwrap();

    let f1 = fog(&m, |i| u8::try_from(i / 20 % 3).unwrap());
    assert!(sync.sync(&input(&state), &ext, &f1));
    assert_like_snapshot(&sync, &input(&state), &ext, &f1, "first frame");
    let builds = sync.hex_builds();

    assert!(!sync.sync(&input(&state), &ext, &f1), "equal frame");
    assert_eq!((sync.revision(), sync.hex_builds()), (1, builds));

    // Visible -> explored: only the dimming changes, nothing is built.
    let f2 = fog(&m, |i| u8::from(i / 20 % 3 != 0));
    assert!(sync.sync(&input(&state), &ext, &f2));
    assert_eq!(sync.hex_builds(), builds, "fog alone builds no group");
    assert_like_snapshot(&sync, &input(&state), &ext, &f2, "dimmed");

    // Everything uncovered, then one hex loses its farm and one gets one.
    let f3 = fog(&m, |i| 1 + u8::from(i % 3 == 0));
    assert!(sync.sync(&input(&state), &ext, &f3));
    assert_like_snapshot(&sync, &input(&state), &ext, &f3, "uncovered");
    let builds = sync.hex_builds();
    state[0].ulepszenia = None;
    state[1].ulepszenia = Some(vec!["owce".into()]);
    state[5].village_present = true;
    assert!(sync.sync(&input(&state), &ext, &f3));
    assert_eq!(sync.hex_builds(), builds + 2, "only the changed hexes");
    assert_like_snapshot(&sync, &input(&state), &ext, &f3, "changed hexes");

    // The rules of the engine: one hidden deposit, one kept relief.
    let copper = m.hexes[16].coord;
    ext.zloze_hidden.insert((copper.q, copper.r));
    let mine = m
        .hexes
        .iter()
        .zip(&state)
        .find(|(h, d)| h.teren_bazowy == vm::Terrain::Wzgorza && d.ulepszenia.is_some())
        .map(|(h, _)| (h.coord.q, h.coord.r))
        .expect("an improvement on a hill");
    ext.preserves_hill_relief.insert(mine);
    assert!(sync.sync(&input(&state), &ext, &f3));
    assert_eq!(sync.hex_builds(), builds + 4, "only the two hexes");
    assert_like_snapshot(&sync, &input(&state), &ext, &f3, "rules");

    // The viewer changes (hot seat): covered hexes draw nothing again.
    assert!(sync.sync(&input(&state), &ext, &f1));
    assert_like_snapshot(&sync, &input(&state), &ext, &f1, "covered again");
}

/// Cost on a 168x120 map, all uncovered, 2880 hexes with objects. Run with
/// `cargo test --release --test view_frame_objects -- --ignored --nocapture`.
#[test]
#[ignore = "measurement"]
fn cost_168x120() {
    let m = map(168, 120);
    let mut state = hex_state(m.hexes.len(), 7);
    let ext = rules();
    let f = fog(&m, |_| 2);
    let ms = |t: Instant| t.elapsed().as_secs_f64() * 1e3;
    let mut rows: [Vec<f64>; 5] = Default::default();
    for _ in 0..5 {
        let mut sync = MapObjectsSync::default();
        let t = Instant::now();
        let input = MapObjectsInput::from_dto(&m, &state).unwrap();
        rows[0].push(ms(t));
        let t = Instant::now();
        sync.sync(&input, &ext, &f);
        rows[1].push(ms(t));
        let t = Instant::now();
        assert!(!sync.sync(&input, &ext, &f));
        rows[2].push(ms(t));
        state[3].village_present = !state[3].village_present;
        let input = MapObjectsInput::from_dto(&m, &state).unwrap();
        let t = Instant::now();
        assert!(sync.sync(&input, &ext, &f));
        rows[3].push(ms(t));
        let t = Instant::now();
        MapObjectsLayer::new().sync_snapshot(&input, &ext, &f);
        rows[4].push(ms(t));
    }
    for (name, r) in [
        "from_dto",
        "first sync",
        "equal frame",
        "one hex changed",
        "full sync_snapshot",
    ]
    .iter()
    .zip(&mut rows)
    {
        r.sort_by(f64::total_cmp);
        eprintln!("{name}: median {:.3} ms", r[2]);
    }
}

/// Cost of the draw batches of the same map: export after a change, copy of
/// the cached list (what the window takes per composed object list).
#[cfg(feature = "gpu")]
#[test]
#[ignore = "measurement"]
fn cost_168x120_batches() {
    use civ_renderer::gpu::MapObjectBatchCache;
    let m = map(168, 120);
    let state = hex_state(m.hexes.len(), 7);
    let input = MapObjectsInput::from_dto(&m, &state).unwrap();
    let mut sync = MapObjectsSync::default();
    sync.sync(&input, &rules(), &fog(&m, |_| 2));
    let ms = |t: Instant| t.elapsed().as_secs_f64() * 1e3;
    let (mut export, mut copy) = (Vec::new(), Vec::new());
    let mut n = 0;
    for _ in 0..5 {
        let mut cache = MapObjectBatchCache::default();
        let t = Instant::now();
        cache.batches(&sync);
        export.push(ms(t));
        let t = Instant::now();
        let list = cache.batches(&sync).to_vec();
        copy.push(ms(t));
        n = list.len();
        assert_eq!(cache.rebuilds(), 1);
    }
    export.sort_by(f64::total_cmp);
    copy.sort_by(f64::total_cmp);
    eprintln!(
        "batches: {n}, export median {:.3} ms, cached copy median {:.3} ms",
        export[2], copy[2]
    );
}
