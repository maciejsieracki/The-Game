//! R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223: [`DecorSync`] turns whole
//! frames into the web events (`hideDecorAtHex`, `syncForestForUnits`,
//! `scene.ts:3164-3216` @ `07d2fbd72`).
//!
//! The window path itself (`SessionScene::object_batches_with_units`) is
//! tested in `src-tauri/src/gpu3d/scene.rs`.

use std::collections::HashSet;

use civ_renderer::decor::placement::desert::DesertKind;
use civ_renderer::decor::placement::sync::DecorSync;
use civ_renderer::decor::placement::{place_forests, ForestHexInput};
use civ_renderer::decor::style::is_warm_jungle_forest_hex;
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::pick::terrain::Terrain;
use civ_renderer::terrain::MapDetailQuality;
use civ_renderer::view::{FogSets, FrameInputs, MapScene, MapStatic, MapUiState};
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

// ---- Round 2: the hidden set of the frame through `MapScene::apply`.

fn hill(i: i32) -> bool {
    i % 3 == 1 && i % 5 == 0
}

/// [`hexes`] with hills and a forest on every hex that is not a desert, all
/// visible, no city; `improved` = placed layers per hex, `wonder` = its hex.
fn frame(improved: &[(HexCoord, &str)], wonder: Option<HexCoord>) -> (MapStatic, FrameInputs) {
    let me = vm::OwnerRef::Player(vm::PlayerId::try_new(1).unwrap());
    let map = vm::MapViewDto {
        width: W.unsigned_abs(),
        height: H.unsigned_abs(),
        seed: f64::from(SEED),
        hexes: (0..W * H)
            .map(|i| vm::HexStaticDto {
                coord: vm::HexCoord::new(i % W, i / W),
                teren_bazowy: match i % 3 {
                    0 => vm::Terrain::Pustynia,
                    _ if hill(i) => vm::Terrain::Wzgorza,
                    _ => vm::Terrain::Rownina,
                },
                rzeka_krawedzie: Vec::new(),
            })
            .collect(),
        rivers: Vec::new(),
        river_render_paths: Vec::new(),
    };
    let hex_state = (0..W * H)
        .map(|i| vm::HexDynDto {
            nakladka: if i % 3 == 0 {
                vm::Nakladka::Brak
            } else {
                vm::Nakladka::Las
            },
            ulepszenie: vm::Ulepszenie::Brak,
            ulepszenia: improved
                .iter()
                .find(|(h, _)| *h == at(i))
                .map(|(_, key)| vec![(*key).to_owned()]),
            improvement_key: None,
            zloze: None,
            zloze_ukryte: None,
            village_present: false,
            terraces: false,
            covering_improvement: false,
            road_mask: 0,
        })
        .collect();
    let layers = vm::RenderLayersDto {
        contract_version: vm::CONTRACT_VERSION,
        viewer: vm::ViewerDto {
            owner_id: me,
            fog_active: true,
        },
        turn: 1,
        hex_state,
        fog: vm::FogViewDto {
            state: (0..W * H).map(|_| vm::FogState::Visible).collect(),
        },
        owners: vec![vm::OwnerViewDto {
            owner_id: me,
            color: 0x33_66_99,
            civ_icon_id: "x".to_owned(),
            bronze_civ: "egipt".to_owned(),
            era: 1.0,
            is_city_state: false,
            is_barbarian: false,
            ring_hex: None,
            display_name: None,
            map_outline_kind: None,
            capital_city_id: None,
            relation_to_viewer: vm::RelationToViewer::Own,
        }],
        cities: Vec::new(),
        units: Vec::new(),
        stacks: vm::StackViewDto {
            visible_ids: Vec::new(),
            badge_by_rep_id: Vec::new(),
            starving_rep_ids: Vec::new(),
            gold_deficit_rep_ids: Vec::new(),
            vitals_by_rep_id: Vec::new(),
        },
        sieges: Vec::new(),
        wonders: wonder
            .iter()
            .map(|h| vm::PlacedWonderDto {
                wonder_id: "piramidy".to_owned(),
                hex: vm::HexCoord::new(h.q, h.r),
                owner_id: me,
                ruin: false,
            })
            .collect(),
        territory: vm::TerritoryViewDto {
            by_owner: Vec::new(),
        },
        overlays: vm::OverlaysViewDto {
            culture_range: None,
            religion_range: None,
            trade_routes: Vec::new(),
            okolica: None,
            worker_fields: Vec::new(),
            reachable: Vec::new(),
            build_highlight: vm::BuildHighlightDto {
                kind: vm::BuildHighlightKind::Improvement,
                hexes: Vec::new(),
            },
            selection: None,
            path_route: None,
        },
        battle: None,
        reveal: None,
    };
    let statik = MapStatic::from_dto(&map).unwrap();
    let inputs = FrameInputs::from_dto(&statik, &layers, &MapUiState::WEB_INITIAL, false).unwrap();
    (statik, inputs)
}

/// Hexes of the drawn clumps, dunes and oases of the scene.
fn drawn_decor(s: &MapScene, f: &FrameInputs) -> HashSet<HexCoord> {
    let desert = s.decor().desert().visible_groups(Some(&f.fog));
    let desert = desert.into_iter().map(|(o, _)| o.hex);
    drawn(s.decor(), &f.fog).into_iter().chain(desert).collect()
}

fn scene_of(statik: &MapStatic, f: &FrameInputs) -> MapScene {
    let mut s = MapScene::new(statik, f, MapDetailQuality::High);
    s.apply(f).unwrap();
    s
}

/// The hexes of the improvement tests, one per decor kind and rule.
struct Sites {
    /// Placed layers that hide the decor of their hex.
    hiding: Vec<(HexCoord, &'static str)>,
    /// Placed layers that keep it.
    keeping: Vec<(HexCoord, &'static str)>,
    wonder: HexCoord,
}

fn sites(bare: &MapScene) -> Sites {
    let jungle = |i: i32| is_warm_jungle_forest_hex(i / W, f64::from(H));
    let mut used = HashSet::new();
    let mut forest = |warm: bool, on_hill: bool| {
        let i = (0..W * H)
            .find(|i| i % 3 != 0 && jungle(*i) == warm && hill(*i) == on_hill && !used.contains(i))
            .expect("a forest hex");
        used.insert(i);
        at(i)
    };
    let desert = |kind, n| {
        let mut of_kind = bare.decor().desert().overlays.iter();
        let o = of_kind.by_ref().filter(|o| o.kind == kind).nth(n);
        o.expect("a desert overlay").hex
    };
    Sites {
        hiding: vec![
            (forest(false, false), "farma"),
            (forest(true, false), "farma"),
            (forest(false, false), "bydlo"),
            (forest(true, false), "bydlo"),
            (forest(false, true), "tarasy"),
            (forest(true, true), "tarasy"),
            (forest(false, true), "droga"),
            (desert(DesertKind::Dune, 0), "tarasy"),
            (desert(DesertKind::Oasis, 0), "tarasy"),
        ],
        keeping: vec![
            (forest(false, false), "tartak"),
            (forest(true, false), "tartak"),
            (forest(false, false), "droga"),
            (forest(false, true), "oboz_lowiecki"),
            (desert(DesertKind::Dune, 1), "farma"),
            (desert(DesertKind::Oasis, 1), "farma"),
        ],
        wonder: forest(false, false),
    }
}

/// R2-1: the clumps, jungle, dunes and oases of [`MapScene`] go on every hex
/// of `FrameInputs::decor_hidden`, improvements included, and nowhere else.
#[test]
fn map_scene_hides_the_decor_on_the_whole_hidden_set() {
    let (statik, bare) = frame(&[], None);
    let mut scene = scene_of(&statik, &bare);
    let all = drawn_decor(&scene, &bare);
    let s = sites(&scene);
    for (h, key) in s.hiding.iter().chain(&s.keeping) {
        assert!(all.contains(h), "decor on {h:?} before {key}");
    }
    assert!(all.contains(&s.wonder));

    let improved: Vec<_> = s.hiding.iter().chain(&s.keeping).copied().collect();
    let (_, f) = frame(&improved, Some(s.wonder));
    let mut want: HashSet<HexCoord> = s.hiding.iter().map(|(h, _)| *h).collect();
    want.insert(s.wonder);
    assert_eq!(f.decor_hidden, want, "the set of the frame");
    // In the running scene and in a new one (session load).
    scene.apply(&f).unwrap();
    for scene in [&scene, &scene_of(&statik, &f)] {
        let gone: HashSet<_> = all.difference(&drawn_decor(scene, &f)).copied().collect();
        assert_eq!(gone, want);
        assert_eq!(scene.terrain().decor_hidden(), &want, "one set");
    }
}

/// R2-3: improvements removed while the session goes on. The decor stays
/// hidden, as in the pin (`decorHiddenHexKeys` only grows, `scene.ts:3145`,
/// `:3174`); the terrain solids come back (`view::decor_hide`: state, not
/// events), which the pin does only after a load. A new scene, i.e. a session
/// load, draws both. One rule for both: topic HIDE-DECOR-ZRODLO.
#[test]
fn removed_improvement_keeps_the_decor_hidden_until_the_scene_is_rebuilt() {
    let (statik, bare) = frame(&[], None);
    let fresh = scene_of(&statik, &bare);
    let all = drawn_decor(&fresh, &bare);
    let hiding = sites(&fresh).hiding;
    let hidden: HashSet<HexCoord> = hiding.iter().map(|(h, _)| *h).collect();
    let (_, improved) = frame(&hiding, None);

    let mut scene = scene_of(&statik, &improved);
    assert_ne!(
        scene.terrain(),
        fresh.terrain(),
        "hills under the improvements"
    );
    scene.apply(&bare).unwrap();
    assert!(bare.decor_hidden.is_empty());
    let kept: HashSet<_> = all.difference(&hidden).copied().collect();
    assert_eq!(drawn_decor(&scene, &bare), kept, "decor stays hidden");
    assert_eq!(scene.terrain(), fresh.terrain(), "the solids are back");

    let loaded = scene_of(&statik, &bare);
    assert_eq!(drawn_decor(&loaded, &bare), all, "after a load");
}
