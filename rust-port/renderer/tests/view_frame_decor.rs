//! R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223: [`DecorSync`] turns whole
//! frames into the web events (`hideDecorAtHex`, `syncForestForUnits`,
//! `scene.ts:3164-3216` @ `07d2fbd72`).
//!
//! The window path itself (`SessionScene::object_batches_with_units`) is
//! tested in `src-tauri/src/gpu3d/scene.rs`.

use std::collections::HashSet;

use civ_renderer::decor::placement::sync::DecorSync;
use civ_renderer::decor::placement::{place_forests, ForestHexInput};
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::pick::terrain::Terrain;
use civ_renderer::view::FogSets;
use civ_view_model as vm;

const W: i32 = 24;
const H: i32 = 16;
const SEED: i32 = 11;

fn hexes(las: &[i32]) -> Vec<ForestHexInput> {
    (0..W * H)
        .map(|i| ForestHexInput {
            coord: HexCoord::new(i % W, i / W),
            terrain: if i % 3 == 0 {
                Terrain::Pustynia
            } else {
                Terrain::Rownina
            },
            las: las.contains(&i),
        })
        .collect()
}

fn fog(state: impl Fn(i32) -> u8) -> FogSets {
    let map = vm::MapViewDto {
        width: W.unsigned_abs(),
        height: H.unsigned_abs(),
        seed: f64::from(SEED),
        hexes: hexes(&[])
            .iter()
            .map(|h| vm::HexStaticDto {
                coord: vm::HexCoord::new(h.coord.q, h.coord.r),
                teren_bazowy: vm::Terrain::Rownina,
                rzeka_krawedzie: Vec::new(),
            })
            .collect(),
        rivers: Vec::new(),
        river_render_paths: Vec::new(),
    };
    let dto = vm::FogViewDto {
        state: (0..W * H)
            .map(|i| vm::FogState::from_code(state(i)).unwrap())
            .collect(),
    };
    FogSets::from_dto(&map, &dto, true).unwrap()
}

fn decor() -> DecorSync {
    let grid = hexes(&[]).into_iter().map(|h| (h.coord, h.terrain));
    DecorSync::new(SEED, H.unsigned_abs(), grid)
}

fn drawn(d: &DecorSync, fog: &FogSets) -> HashSet<HexCoord> {
    let shown = d.forests().visible_instances(Some(fog));
    shown.into_iter().map(|(_, _, h)| h).collect()
}

fn at(i: i32) -> HexCoord {
    HexCoord::new(i % W, i / W)
}

#[test]
fn frames_become_web_events() {
    let all = fog(|_| 2);
    let none = HashSet::new();
    let mut d = decor();
    let las = [1, 4, 7, 100, 200, 301];
    d.sync(hexes(&las), &none, [], &all);
    let fresh = place_forests(SEED, H.unsigned_abs(), &hexes(&las));
    assert_eq!(d.forests(), &fresh, "the clumps of `buildScene`");
    assert_eq!((d.placements(), d.forest_revision()), (1, 1));
    let desert = d.desert_revision();

    d.sync(hexes(&las), &none, [], &all);
    assert_eq!((d.placements(), d.forest_revision()), (1, 1), "equal frame");

    // A unit hides its clump and leaves the desert alone.
    d.sync(hexes(&las), &none, [at(4)], &all);
    assert!(!drawn(&d, &all).contains(&at(4)));
    assert_eq!((d.forest_revision(), d.desert_revision()), (2, desert));

    // Clearing: the clump goes, nothing is placed again.
    d.sync(hexes(&las[1..]), &none, [], &all);
    assert_eq!(drawn(&d, &all), las[1..].iter().map(|i| at(*i)).collect());
    assert_eq!((d.placements(), d.forest_revision()), (1, 3));

    // A city: `decorHiddenHexKeys` keeps the hex when the city is gone.
    d.sync(hexes(&las[1..]), &HashSet::from([at(7)]), [], &all);
    d.sync(hexes(&las[1..]), &none, [], &all);
    assert!(!drawn(&d, &all).contains(&at(7)));

    // New forest: placed again, the hidden hexes stay hidden.
    d.sync(hexes(&[1, 4, 7, 100, 200, 301, 302]), &none, [], &all);
    assert_eq!(d.placements(), 2);
    let want: HashSet<_> = [4, 100, 200, 301, 302].map(at).into();
    assert_eq!(drawn(&d, &all), want);
}

/// A forest that moves to another hex of the same variant changes no
/// brightness; the batches must be exported again all the same.
#[test]
fn new_clumps_are_a_new_revision() {
    let all = fog(|_| 2);
    let none = HashSet::new();
    let layer_of = |i: i32| {
        let p = place_forests(SEED, H.unsigned_abs(), &hexes(&[i]));
        let n = p.layers().position(|l| !l.hexes.is_empty());
        n
    };
    let first = 1;
    let second = (2..W * H)
        .find(|i| layer_of(*i) == layer_of(first))
        .expect("the same variant");
    let mut d = decor();
    d.sync(hexes(&[first]), &none, [], &all);
    d.sync(hexes(&[second]), &none, [], &all);
    assert_eq!((d.placements(), d.forest_revision()), (2, 2));
    assert_eq!(drawn(&d, &all), HashSet::from([at(second)]));
}

/// The revision follows the fog of the decor hexes only.
#[test]
fn fog_changes_only_what_it_covers() {
    let none = HashSet::new();
    let las = [1, 4];
    let mut d = decor();
    let first = fog(|i| if i == 1 { 2 } else { 0 });
    d.sync(hexes(&las), &none, [], &first);
    assert_eq!(drawn(&d, &first), HashSet::from([at(1)]));
    let before = (d.forest_revision(), d.desert_revision());
    d.sync(
        hexes(&las),
        &none,
        [],
        &fog(|i| if i == 1 || i == 5 { 2 } else { 0 }),
    );
    assert_eq!((d.forest_revision(), d.desert_revision()), before);
    let explored = fog(|i| if i == 1 { 1 } else { 0 });
    d.sync(hexes(&las), &none, [], &explored);
    assert_eq!(
        (d.forest_revision(), d.desert_revision()),
        (before.0 + 1, before.1)
    );
    d.sync(hexes(&las), &none, [], &fog(|_| 2));
    assert_eq!(
        (d.forest_revision(), d.desert_revision()),
        (before.0 + 2, before.1 + 1)
    );
}
