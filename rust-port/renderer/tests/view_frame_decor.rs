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
use civ_renderer::terrain::{zero_matrix, MapDetailQuality};
use civ_renderer::view::{DecorHiddenHexes, FogSets, FrameInputs, MapScene, MapStatic, MapUiState};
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

/// [`DecorSync`] with the hidden set of its scene, fed as by `MapScene`.
struct Fed {
    decor: DecorSync,
    hidden: DecorHiddenHexes,
}

impl Fed {
    fn new() -> Self {
        Self {
            decor: decor(),
            hidden: DecorHiddenHexes::default(),
        }
    }

    fn sync(
        &mut self,
        hexes: Vec<ForestHexInput>,
        frame_hidden: &HashSet<HexCoord>,
        units: impl IntoIterator<Item = HexCoord>,
        fog: &FogSets,
    ) {
        let las = hexes.iter().filter(|h| h.las).map(|h| h.coord);
        self.hidden.advance(frame_hidden, las);
        self.decor.sync(hexes, &self.hidden, units, fog);
    }
}

impl std::ops::Deref for Fed {
    type Target = DecorSync;

    fn deref(&self) -> &DecorSync {
        &self.decor
    }
}

#[test]
fn frames_become_web_events() {
    let all = fog(|_| 2);
    let none = HashSet::new();
    let mut d = Fed::new();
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
    let mut d = Fed::new();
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
    let mut d = Fed::new();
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

fn mountain(i: i32) -> bool {
    i % 3 == 2 && i % 7 == 0 && !sea(i)
}

/// The last column of the map.
fn sea(i: i32) -> bool {
    i % W == W - 1
}

/// [`hexes`] with hills, mountains, a coast and a forest on every dry hex
/// that is not a desert, all visible, no city; `improved` = placed layers per
/// hex, `wonder` = its hex.
fn frame(improved: &[(HexCoord, &str)], wonder: Option<HexCoord>) -> (MapStatic, FrameInputs) {
    let (map, layers) = dto(improved, wonder);
    let statik = MapStatic::from_dto(&map).unwrap();
    let f = inputs(&statik, &layers);
    (statik, f)
}

fn inputs(statik: &MapStatic, layers: &vm::RenderLayersDto) -> FrameInputs {
    FrameInputs::from_dto(statik, layers, &MapUiState::WEB_INITIAL, false).unwrap()
}

fn dto(
    improved: &[(HexCoord, &str)],
    wonder: Option<HexCoord>,
) -> (vm::MapViewDto, vm::RenderLayersDto) {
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
                    _ if mountain(i) => vm::Terrain::Gory,
                    _ if sea(i) => vm::Terrain::PlytkieMorze,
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
            nakladka: if i % 3 == 0 || sea(i) {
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
            forest_clearing: false,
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
    (map, layers)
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
            .filter(|i| i % 3 != 0 && !mountain(*i) && !sea(*i))
            .find(|i| jungle(*i) == warm && hill(*i) == on_hill && !used.contains(i))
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
        assert_eq!(*scene.decor_hidden(), want, "one set");
    }
}

// ---- R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223: one lasting set.

fn index(h: HexCoord) -> usize {
    usize::try_from(h.r * W + h.q).unwrap()
}

/// Drawn instances per hex: solids, coast, clumps, dunes and oases.
fn all_shown(s: &MapScene, f: &FrameInputs) -> Vec<[usize; 4]> {
    let mut out = vec![[0; 4]; usize::try_from(W * H).unwrap()];
    let t = s.terrain();
    let solids = t.gora.iter().chain(&t.wzgorze);
    let solids = solids.map(|l| (0, &l.hexes, &l.matrices));
    let coast = t.coast.iter().map(|(_, l)| (1, &l.hexes, &l.matrices));
    for (kind, hexes, matrices) in solids.chain(coast) {
        for (h, m) in hexes.iter().zip(matrices) {
            out[index(*h)][kind] += usize::from(*m != zero_matrix());
        }
    }
    for (_, _, h) in s.decor().forests().visible_instances(Some(&f.fog)) {
        out[index(h)][2] += 1;
    }
    for (o, _) in s.decor().desert().visible_groups(Some(&f.fog)) {
        out[index(o.hex)][3] += 1;
    }
    out
}

fn shown(s: &MapScene, f: &FrameInputs, h: HexCoord) -> [usize; 4] {
    all_shown(s, f)[index(h)]
}

fn add_city(l: &mut vm::RenderLayersDto, h: HexCoord) {
    let owner = l.viewer.owner_id;
    l.cities.push(vm::CityViewDto {
        id: vm::CityId::try_new(7).unwrap(),
        owner_id: owner,
        hex: vm::HexCoord::new(h.q, h.r),
        name: String::new(),
        population: 3.0,
        level: 2.0,
        wall_kind: vm::WallKind::None,
        revolt: false,
        besieged: false,
        fog_visible: true,
        unit_count_on_hex: 0,
        badge: vm::CityBadgeDto {
            city_name: "m".to_owned(),
            population: 3.0,
            defense_tier: 0,
            civ_icon_id: "x".to_owned(),
            owner_color: 0x33_66_99,
            prod_active: false,
            prod_kind: None,
            prod_id: None,
            prod_item_name: None,
            prod_category_label: None,
            prod_paused: false,
            growth_percent: None,
            growth_starving: false,
            resource_warning: false,
            is_city_state: false,
            era: 1.0,
            is_capital: false,
        },
    });
}

fn state_at(l: &mut vm::RenderLayersDto, h: HexCoord) -> &mut vm::HexDynDto {
    &mut l.hex_state[index(h)]
}

/// Hill, mountain and coast hex with a forest each, a dune and an oasis hex.
fn kinds(bare: &MapScene, f: &FrameInputs) -> [HexCoord; 5] {
    let all = all_shown(bare, f);
    let coast = (0..W * H).map(at).find(|h| {
        let n = all[index(*h)];
        n[0] == 0 && n[1] > 0 && n[2] == 1
    });
    let desert = |kind| {
        let mut all = bare.decor().desert().overlays.iter();
        all.find(|o| o.kind == kind).expect("a desert overlay").hex
    };
    let of = |relief: fn(i32) -> bool| (0..W * H).find(|i| relief(*i)).map(at).unwrap();
    [
        of(hill),
        of(mountain),
        coast.expect("a coast hex with a forest"),
        desert(DesertKind::Dune),
        desert(DesertKind::Oasis),
    ]
}

type Edit = fn(&mut vm::RenderLayersDto, HexCoord);

/// Plays `event` on `hex` (two frames), then `after` (two frames). The hex
/// must lose everything with the event and get nothing back; every other hex
/// stays as it was. Returns the instances of `hex` before the event and in a
/// scene built from the last frame (a load).
fn play(hex: HexCoord, event: Edit, after: Edit) -> [[usize; 4]; 2] {
    let (map, bare) = dto(&[], None);
    let statik = MapStatic::from_dto(&map).unwrap();
    let mut during = bare.clone();
    event(&mut during, hex);
    let mut later = during.clone();
    after(&mut later, hex);
    let [bare, during, later] = [&bare, &during, &later].map(|l| inputs(&statik, l));

    let mut scene = scene_of(&statik, &bare);
    let before = all_shown(&scene, &bare);
    let i = index(hex);
    let mut want = before.clone();
    want[i] = [0; 4];
    for (n, f) in [&during, &during, &later, &later].into_iter().enumerate() {
        scene.apply(f).unwrap();
        assert_eq!(all_shown(&scene, f), want, "frame {} on {hex:?}", n + 2);
        assert_eq!(*scene.decor_hidden(), HashSet::from([hex]));
        assert_eq!(scene.terrain().decor_hidden(), &HashSet::from([hex]));
    }
    let loaded = scene_of(&statik, &later);
    assert_eq!(*loaded.decor_hidden(), later.decor_hidden, "after a load");
    let mut fresh = all_shown(&loaded, &later);
    let on_hex = std::mem::take(&mut fresh[i]);
    assert_eq!(fresh, want, "after a load");
    [before[i], on_hex]
}

/// A razed city and a removed improvement: solids, coast, forest and desert
/// stay hidden (`decorHiddenHexKeys` only grows, `scene.ts:3145`, `:3174`);
/// a load draws all of them again.
#[test]
fn hidden_hex_stays_bare_when_the_cause_is_gone() {
    let (statik, bare) = frame(&[], None);
    let hexes = kinds(&scene_of(&statik, &bare), &bare);
    let mut seen = [0; 4];
    for hex in hexes {
        let raze: Edit = |l, _| l.cities.clear();
        let remove: Edit = |l, h| state_at(l, h).ulepszenia = None;
        let improve: Edit = |l, h| state_at(l, h).ulepszenia = Some(vec!["tarasy".to_owned()]);
        for (event, after) in [(add_city as Edit, raze), (improve, remove)] {
            let [before, loaded] = play(hex, event, after);
            assert_eq!(loaded, before, "{hex:?} after a load");
            for (s, n) in seen.iter_mut().zip(before) {
                *s += n;
            }
        }
    }
    assert!(seen.iter().all(|n| *n > 0), "every kind drawn: {seen:?}");
}

/// A wonder that falls into ruin keeps its hex bare, after a load too
/// (`main.ts:4312`: every placed wonder).
#[test]
fn ruined_wonder_keeps_its_hex_bare() {
    let (statik, bare) = frame(&[], None);
    for hex in kinds(&scene_of(&statik, &bare), &bare) {
        let build: Edit = |l, h| {
            let owner_id = l.viewer.owner_id;
            l.wonders.push(vm::PlacedWonderDto {
                wonder_id: "piramidy".to_owned(),
                hex: vm::HexCoord::new(h.q, h.r),
                owner_id,
                ruin: false,
            });
        };
        let [_, loaded] = play(hex, build, |l, _| l.wonders[0].ruin = true);
        assert_eq!(loaded, [0; 4], "{hex:?}");
    }
}

/// A cut forest hides the whole hex (`main.ts:16801`, `:17014`, `:42967`):
/// the hill, mountain or coast goes with the clump, also under improvements
/// that keep the relief (a mine built by the cut, a sawmill lost with it).
/// After a load the relief is back, the forest is not.
#[test]
fn cut_forest_takes_the_relief_with_it() {
    let (statik, bare) = frame(&[], None);
    let [hill, mountain, coast, ..] = kinds(&scene_of(&statik, &bare), &bare);
    let cut: Edit = |l, h| state_at(l, h).nakladka = vm::Nakladka::Brak;
    let cut_for_a_mine: Edit = |l, h| {
        state_at(l, h).nakladka = vm::Nakladka::Brak;
        state_at(l, h).ulepszenia = Some(vec!["kopalnia_miedzi".to_owned()]);
    };
    let nothing: Edit = |_, _| {};
    for hex in [hill, mountain, coast] {
        for event in [cut, cut_for_a_mine] {
            let [before, loaded] = play(hex, event, nothing);
            assert_eq!(before[2], 1, "a forest on {hex:?}");
            assert_eq!(loaded, [before[0], before[1], 0, 0], "{hex:?}");
        }
    }

    // The sawmill keeps forest and hill; the cut takes all three.
    let (map, mut l) = dto(&[(hill, "tartak")], None);
    let statik = MapStatic::from_dto(&map).unwrap();
    let f = inputs(&statik, &l);
    let mut scene = scene_of(&statik, &f);
    assert_eq!(shown(&scene, &f, hill), [1, 0, 1, 0]);
    state_at(&mut l, hill).nakladka = vm::Nakladka::Brak;
    state_at(&mut l, hill).ulepszenia = None;
    let f = inputs(&statik, &l);
    for _ in 0..2 {
        scene.apply(&f).unwrap();
        assert_eq!(shown(&scene, &f, hill), [0; 4]);
    }
}

/// Another map starts from an empty set: nothing of the old scene is left.
#[test]
fn new_scene_starts_from_the_state_of_its_first_frame() {
    let (statik, bare) = frame(&[], None);
    let hiding = sites(&scene_of(&statik, &bare)).hiding;
    let (_, improved) = frame(&hiding, None);
    let mut old = scene_of(&statik, &improved);
    old.apply(&bare).unwrap();
    assert_eq!(old.decor_hidden().len(), hiding.len());
    assert!(bare.decor_hidden.is_empty());

    let (mut map, layers) = dto(&[], None);
    map.seed += 1.0;
    let other = MapStatic::from_dto(&map).unwrap();
    let f = inputs(&other, &layers);
    let new = scene_of(&other, &f);
    assert!(new.decor_hidden().is_empty());
    assert!(new.terrain().decor_hidden().is_empty());
    let [solids, coast, clumps, desert] = all_shown(&new, &f)
        .into_iter()
        .fold([0; 4], |a, b| std::array::from_fn(|k| a[k] + b[k]));
    let t = new.terrain();
    let built: usize = t.gora.iter().chain(&t.wzgorze).map(|l| l.hexes.len()).sum();
    let shore: usize = t.coast.iter().map(|(_, l)| l.hexes.len()).sum();
    assert_eq!((solids, coast), (built, shore));
    assert_eq!(clumps, new.decor().forests().instance_count());
    assert_eq!(desert, new.decor().desert().overlays.len());
}

/// R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224: over a run of fog, city and
/// improvement events the batch caches of the window equal the plain exports,
/// and a batch that did not change is the batch of the frame before.
#[cfg(feature = "gpu")]
#[test]
fn window_caches_keep_every_unchanged_batch() {
    use civ_renderer::gpu::{
        self, share, DecorBatchCache, MapListCache, MapObjectBatchCache, SharedBatch,
    };
    use std::sync::Arc;

    let (map, bare) = dto(&[], None);
    let statik = MapStatic::from_dto(&map).unwrap();
    let first = inputs(&statik, &bare);
    let mut scene = scene_of(&statik, &first);
    let [hill, mountain, coast, dune, oasis] = kinds(&scene, &first);
    let fog = |l: &mut vm::RenderLayersDto, h, state| l.fog.state[index(h)] = state;

    let mut frames = vec![("first", bare.clone()), ("equal", bare.clone())];
    let mut l = bare;
    for (name, h) in [
        ("hill", hill),
        ("mountain", mountain),
        ("coast", coast),
        ("dune", dune),
        ("oasis", oasis),
    ] {
        for state in [
            vm::FogState::Explored,
            vm::FogState::Unexplored,
            vm::FogState::Visible,
        ] {
            fog(&mut l, h, state);
            frames.push((name, l.clone()));
        }
    }
    add_city(&mut l, hill);
    frames.push(("city", l.clone()));
    state_at(&mut l, coast).ulepszenia = Some(vec!["farma".to_owned()]);
    frames.push(("farm", l.clone()));
    l.cities.clear();
    frames.push(("no city", l));

    let mut lists = MapListCache::default();
    let mut decor = DecorBatchCache::default();
    let mut objects = MapObjectBatchCache::default();
    let mut old: Vec<SharedBatch> = Vec::new();
    for (i, (name, l)) in frames.iter().enumerate() {
        let f = inputs(&statik, l);
        scene.apply(&f).unwrap();
        let mut list = lists.terrain.batches(&scene).to_vec();
        list.extend_from_slice(decor.forest(scene.decor(), &f.fog));
        list.extend_from_slice(decor.desert(scene.decor(), &f.fog));
        list.extend_from_slice(objects.batches(scene.map_objects()));
        list.extend(lists.units.batches(scene.units(), true));
        list.extend(lists.cities.batches(scene.cities()));

        let mut plain = gpu::map_scene_terrain_batches(&scene);
        plain.extend(gpu::forest_batches(scene.decor().forests(), Some(&f.fog)));
        plain.extend(gpu::desert_batches(scene.decor().desert(), Some(&f.fog)));
        plain.extend(gpu::map_object_batches(scene.map_objects().layer()));
        plain.extend(gpu::city_batches(scene.cities()));
        plain.extend(gpu::city_outline_batches(scene.cities()));
        assert!(list == share(plain), "frame {i} {name}: cache == export");
        let coasts = list.iter().filter(|b| b.label.starts_with("coast:"));
        assert!(coasts.count() > 1, "coast layers");

        let kept = |b: &&SharedBatch| old.iter().any(|a| Arc::ptr_eq(a, b));
        let made: Vec<_> = list.iter().filter(|b| !kept(b)).collect();
        for b in &made {
            assert!(!old.contains(b), "frame {i} {name}: {} copied", b.label);
        }
        let nothing_new = ["equal", "no city"].contains(name);
        assert_eq!(made.is_empty(), nothing_new, "frame {i} {name}");
        old = list;
    }
}
