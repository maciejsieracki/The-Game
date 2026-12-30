//! R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224: owner colour, ring stance and
//! emblem of the unit tokens from `owners[]` of the frame, through
//! [`MapScene::apply`] (web `wireUnitRendererRingStance`, `gra/src/main.ts:10336-10386`
//! and `UnitRenderer.sync`, `gra/src/render/units.ts:6095-6263`, pin `07d2fbd72`).

use civ_renderer::map_units::consts::OWNER_COLORS;
use civ_renderer::map_units::{default_owner_color, default_ring_stance, MapToken, RingStance};
use civ_renderer::scene::{Material, MaterialKind};
use civ_renderer::terrain::color::Color;
use civ_renderer::terrain::MapDetailQuality;
use civ_renderer::view::{
    unit_ring_stance, CityAdapterError, FrameError, FrameInputs, MapScene, MapStatic, MapUiState,
};
use civ_view_model as vm;

/// `WAR_RING_COLOR` (`units.ts:445`).
const WAR_RED: u32 = 0x00ff_4444;

fn player(n: u64) -> vm::OwnerRef {
    vm::OwnerRef::Player(vm::PlayerId::try_new(n).unwrap())
}

/// `(owner, colour of data/civs.json, civ, relation, city-state)`. The colours
/// are those of `civColorFn` at the pin; every one differs from the fallback
/// palette of the renderer (asserted in [`fixture_tells_the_fallback_apart`]).
/// Barbarians have the colour of the `'grecy'` fallback of `civTypeForOwner`
/// (`main.ts:4031-4047`).
fn owners() -> Vec<vm::OwnerViewDto> {
    use vm::RelationToViewer as R;
    let o = |id: vm::OwnerRef, color: u32, civ: &str, relation, city_state| {
        let barbarian = id == vm::OwnerRef::Barbarian;
        vm::OwnerViewDto {
            owner_id: id,
            color,
            civ_icon_id: civ.to_owned(),
            bronze_civ: "egipt".to_owned(),
            era: 1.0,
            is_city_state: city_state,
            is_barbarian: barbarian,
            ring_hex: (!barbarian && !city_state).then(|| format!("#{color:06x}")),
            display_name: None,
            map_outline_kind: None,
            capital_city_id: None,
            relation_to_viewer: relation,
        }
    };
    vec![
        o(vm::OwnerRef::Barbarian, 0x1e_5aa8, "grecy", R::Wojna, false),
        o(player(0), 0x1e_5aa8, "grecy", R::Own, false),
        o(player(1), 0x8b_1a1a, "rzymianie", R::Wojna, false),
        o(player(2), 0xe8_c547, "egipt", R::Sojusz, false),
        o(player(3), 0x7b_4b8a, "hetyci", R::Pokoj, false),
        o(player(4), 0xc8_e838, "zulusi", R::Neutralni, false),
        o(player(5), 0x3d_6b35, "celtowie", R::Neutralni, true),
    ]
}

fn unit(id: u64, owner: vm::OwnerRef, q: i32) -> vm::UnitViewDto {
    vm::UnitViewDto {
        id: vm::UnitId::try_new(id).unwrap(),
        owner_id: owner,
        type_id: "Wojownik".to_owned(),
        category: "maczuga".to_owned(),
        hex: vm::HexCoord::new(q, 0),
        ruch_max: 2.0,
        ruch_left: 2.0,
        hp: 10.0,
        hp_max: Some(10.0),
        embarked: false,
        in_garnizon: false,
        is_general: false,
        veteran_stars: 0,
        armor_badge_level: 0,
        soft_badge_level: 0,
        dimmed: false,
    }
}

fn map() -> vm::MapViewDto {
    vm::MapViewDto {
        width: 8,
        height: 1,
        seed: 3.0,
        hexes: (0..8)
            .map(|q| vm::HexStaticDto {
                coord: vm::HexCoord::new(q, 0),
                teren_bazowy: vm::Terrain::Rownina,
                rzeka_krawedzie: Vec::new(),
            })
            .collect(),
        rivers: Vec::new(),
        river_render_paths: Vec::new(),
    }
}

/// One unit per owner: id 100 + index of [`owners`], hex `(index, 0)`.
fn layers() -> vm::RenderLayersDto {
    let owners = owners();
    let units: Vec<_> = (0i32..)
        .zip(&owners)
        .map(|(i, o)| unit(100 + u64::try_from(i).unwrap(), o.owner_id, i))
        .collect();
    let dynamic: vm::HexDynDto = vm::HexDynDto {
        nakladka: vm::Nakladka::Brak,
        ulepszenie: vm::Ulepszenie::Brak,
        ulepszenia: None,
        improvement_key: None,
        zloze: None,
        village_present: false,
        terraces: false,
        covering_improvement: false,
        road_mask: 0,
    };
    vm::RenderLayersDto {
        contract_version: vm::CONTRACT_VERSION,
        viewer: vm::ViewerDto {
            owner_id: player(0),
            fog_active: false,
        },
        turn: 1,
        hex_state: vec![dynamic; 8],
        fog: vm::FogViewDto {
            state: vec![vm::FogState::Visible; 8],
        },
        owners,
        cities: Vec::new(),
        stacks: vm::StackViewDto {
            visible_ids: units.iter().map(|u| u.id).collect(),
            badge_by_rep_id: Vec::new(),
            starving_rep_ids: Vec::new(),
            gold_deficit_rep_ids: Vec::new(),
            vitals_by_rep_id: Vec::new(),
        },
        units,
        sieges: Vec::new(),
        wonders: Vec::new(),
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
    }
}

fn frame(l: &vm::RenderLayersDto) -> Result<FrameInputs, FrameError> {
    let st = MapStatic::from_dto(&map()).unwrap();
    FrameInputs::from_dto(&st, l, &MapUiState::WEB_INITIAL, false)
}

fn scene(l: &vm::RenderLayersDto) -> MapScene {
    let st = MapStatic::from_dto(&map()).unwrap();
    let f = frame(l).unwrap();
    let mut s = MapScene::new(&st, &f, MapDetailQuality::High);
    s.apply(&f).unwrap();
    s
}

fn token(s: &MapScene, k: usize) -> &MapToken {
    s.units().token(&(100 + k).to_string()).expect("token")
}

/// `0xRRGGBB` as a material keeps it.
fn linear(color: u32) -> Option<Color> {
    Material::basic(color).color
}

/// Asserts the colours of the ring materials of a token: owner ring, then
/// the war ring.
fn assert_rings(t: &MapToken, want: &[u32], what: &str) {
    let want: Vec<_> = want.iter().map(|&c| linear(c)).collect();
    assert_eq!(rings(t), want, "{what}");
}

fn rings(t: &MapToken) -> Vec<Option<Color>> {
    let m = &t.model;
    t.owner_rings
        .iter()
        .map(|&n| {
            let mat = &m.materials[m.nodes[n].mesh().expect("ring mesh").material()];
            assert_eq!(mat.kind, MaterialKind::Basic);
            mat.color
        })
        .collect()
}

/// Whether a lit material of the model (not a ring) has `color`. The white of a
/// vertex-coloured material (the body of `kamien-roblox-g1.ts`) is no tint: it
/// would equal the fallback colour of the barbarians.
fn model_has(t: &MapToken, color: u32) -> bool {
    t.model
        .materials
        .iter()
        .filter(|m| !(m.vertex_colors && m.hex() == 0x00ff_ffff))
        .any(|m| m.kind != MaterialKind::Basic && m.color == linear(color))
}

/// The test owners cannot pass with the values the window had before: the
/// fallback palette (`ownerColor`, `units.ts:239-252`) and the default stance.
#[test]
fn fixture_tells_the_fallback_apart() {
    for o in owners() {
        let id = o.owner_id.legacy_i64();
        assert_ne!(o.color, default_owner_color(id), "owner {id}");
        assert!(!OWNER_COLORS.contains(&o.color), "owner {id}");
    }
    let differ: Vec<i64> = owners()
        .iter()
        .filter(|o| unit_ring_stance(o) != default_ring_stance(o.owner_id.legacy_i64()))
        .map(|o| o.owner_id.legacy_i64())
        .collect();
    assert_eq!(differ, [2, 3, 4, 5], "not at war, yet hostile by default");
}

/// `unitRingStanceForPlayer` (`main.ts:10337-10342`) for every kind of owner.
#[test]
fn ring_stance_follows_the_web_table() {
    use vm::RelationToViewer as R;
    let base = &owners()[1];
    // (what, relation, city-state, barbarian) → stance
    let rows = [
        ("viewer", R::Own, false, false, RingStance::Own),
        ("alliance", R::Sojusz, false, false, RingStance::Neutral),
        ("peace", R::Pokoj, false, false, RingStance::Neutral),
        ("war", R::Wojna, false, false, RingStance::Hostile),
        (
            "no contact",
            R::Neutralni,
            false,
            false,
            RingStance::Neutral,
        ),
        ("city-state", R::Neutralni, true, false, RingStance::Neutral),
        (
            "city-state at war",
            R::Wojna,
            true,
            false,
            RingStance::Hostile,
        ),
        ("barbarians", R::Wojna, false, true, RingStance::Hostile),
        // `isBarbarian` is asked before the relation.
        (
            "barbarians, no war",
            R::Neutralni,
            false,
            true,
            RingStance::Hostile,
        ),
        // `isMe` is asked first.
        ("viewer flag wins", R::Own, false, true, RingStance::Own),
    ];
    for (what, relation, is_city_state, is_barbarian, want) in rows {
        let o = vm::OwnerViewDto {
            relation_to_viewer: relation,
            is_city_state,
            is_barbarian,
            ..base.clone()
        };
        assert_eq!(unit_ring_stance(&o), want, "{what}");
    }
}

/// Every token of the scene has the colour, ring and emblem of its owner.
#[test]
fn tokens_take_colour_stance_and_emblem_from_the_frame() {
    let l = layers();
    let s = scene(&l);
    let hostile = [true, false, true, false, false, false, false];
    for (k, o) in l.owners.iter().enumerate() {
        let id = o.owner_id.legacy_i64();
        let t = token(&s, k);
        let want = if hostile[k] {
            vec![o.color, WAR_RED]
        } else {
            vec![o.color]
        };
        assert_rings(t, &want, &format!("rings of owner {id}"));
        assert!(model_has(t, o.color), "model tint of owner {id}");
        assert!(!model_has(t, default_owner_color(id)), "owner {id}");
        assert_eq!(t.overlays.plate_vitals.owner_color, Some(o.color));
        let e = t.overlays.plate_owner.as_ref().expect("emblem");
        let civ = (id != -1).then(|| o.civ_icon_id.clone());
        assert_eq!(e.civ_id, civ, "owner {id}");
        assert_eq!((e.is_barbarian, e.is_city_state), (id == -1, id == 5));
        assert_eq!(e.ring_hex, o.ring_hex, "owner {id}");
    }
}

/// The general's band and the selection ring use the same colour function.
#[test]
fn general_band_and_selection_ring_take_the_owner_colour() {
    let mut l = layers();
    l.units[2].is_general = true;
    l.overlays.selection = Some(vm::SelectionDto {
        hex: vm::HexCoord::new(3, 0),
        owner_id: player(2),
    });
    let s = scene(&l);
    let colors = |m: &civ_renderer::scene::Scene| -> Vec<Option<Color>> {
        m.materials.iter().map(|m| m.color).collect()
    };
    let ring = s.units().general_ring("102").expect("band");
    assert_eq!(colors(&ring.ring.scene), [linear(0x8b_1a1a)]);
    let sel = s.units().selection().expect("selection");
    assert!(colors(&sel.scene).contains(&linear(0xe8_c547)));
}

/// `UnitRenderer.sync` between frames (`units.ts:6120-6151`): a new relation or
/// unit owner builds that token again, nothing else; an equal frame builds
/// none; a new colour of the same owner leaves the token and its ring as
/// they are and reaches only the plate (`:6228-6236`), as in the web.
#[test]
fn changes_between_frames_follow_the_web_rebuild_rule() {
    let mut l = layers();
    let mut s = scene(&l);
    let n = l.units.len() as u64;
    assert_eq!(s.units().token_builds(), n);
    let show = |l: &vm::RenderLayersDto, s: &mut MapScene| {
        s.apply(&frame(l).unwrap()).unwrap();
        s.units().token_builds()
    };
    assert_eq!(show(&l, &mut s), n, "equal frame");
    assert_eq!(show(&l, &mut s), n, "equal frame");

    // War declared on player 3, then peace again.
    l.owners[4].relation_to_viewer = vm::RelationToViewer::Wojna;
    assert_eq!(show(&l, &mut s), n + 1);
    assert_rings(token(&s, 4), &[0x7b_4b8a, WAR_RED], "changed frame");
    l.owners[4].relation_to_viewer = vm::RelationToViewer::Pokoj;
    assert_eq!(show(&l, &mut s), n + 2);
    assert_rings(token(&s, 4), &[0x7b_4b8a], "changed frame");
    // Peace → alliance is the same stance.
    l.owners[4].relation_to_viewer = vm::RelationToViewer::Sojusz;
    assert_eq!(show(&l, &mut s), n + 2);

    // Unit 103 goes from player 2 to the viewer.
    l.units[3].owner_id = player(0);
    assert_eq!(show(&l, &mut s), n + 3);
    let t = token(&s, 3);
    assert_rings(t, &[0x1e_5aa8], "changed frame");
    assert!(model_has(t, 0x1e_5aa8) && !model_has(t, 0xe8_c547));
    assert_eq!(
        t.overlays.plate_owner.as_ref().unwrap().civ_id.as_deref(),
        Some("grecy")
    );

    // Same owner and stance, new colour and era.
    l.owners[5].color = 0x12_3456;
    l.owners[5].era = 2.0;
    assert_eq!(show(&l, &mut s), n + 3, "no web rebuild key changed");
    let t = token(&s, 5);
    assert_rings(t, &[0xc8_e838], "changed frame");
    assert_eq!(t.overlays.plate_vitals.owner_color, Some(0x12_3456));
    assert!((t.overlays.plate_owner.as_ref().unwrap().era - 2.0).abs() < f64::EPSILON);

    // Another seat looks at the same world: only stances that differ rebuild.
    for (o, r) in l.owners.iter_mut().zip([
        vm::RelationToViewer::Wojna,
        vm::RelationToViewer::Wojna,
        vm::RelationToViewer::Own,
        vm::RelationToViewer::Sojusz,
        vm::RelationToViewer::Sojusz,
        vm::RelationToViewer::Neutralni,
        vm::RelationToViewer::Neutralni,
    ]) {
        o.relation_to_viewer = r;
    }
    l.viewer.owner_id = player(1);
    // Units 101 and 103 (both of player 0 now) and 102.
    assert_eq!(show(&l, &mut s), n + 6);
    assert_rings(token(&s, 1), &[0x1e_5aa8, WAR_RED], "changed frame");
    assert_rings(token(&s, 2), &[0x8b_1a1a], "changed frame");
}

/// A unit without its owner is an error, as a city is, not a fallback colour.
#[test]
fn unit_of_an_unknown_owner_is_a_frame_error() {
    let mut l = layers();
    l.owners.retain(|o| o.owner_id != player(3));
    assert_eq!(
        frame(&l).unwrap_err(),
        FrameError::City(CityAdapterError::MissingOwner { owner: 3 })
    );
}
