//! Build-mode ghosts (`improvements::ghost`) against the numbers of the pin
//! `07d2fbd72`, `gra/src/main.ts:15712-15725`, `:15816-15863`
//! (R-CLAUDE-R3D-D1-SCENY-NAKLADKI-20261224). The picture is measured by the
//! `build_highlight` scene of `gpu_web_compare`; this test guards what the
//! picture does not show (exact opacity and emissive colour).

use std::collections::HashSet;

use civ_renderer::core::bronze::BronzeCiv;
use civ_renderer::improvements::ghost::{apply_ghost_material, city_ghost, improvement_ghost};
use civ_renderer::improvements::sync::{ExternalInputs, HexObjectsInput};
use civ_renderer::models::cities::renderer::terrain_top_y;
use civ_renderer::models::cities::settlement::build_settlement_model;
use civ_renderer::models::improvements::Nakladka;
use civ_renderer::pick::hex::{axial_to_world, HexCoord, HEX_R};
use civ_renderer::pick::terrain::Terrain;
use civ_renderer::scene::{Material, MaterialKind, Scene, ROOT};
use civ_renderer::terrain::color::Color;
use civ_view_model as vm;

fn hex(terrain: Terrain, layers: &[&str]) -> HexObjectsInput {
    HexObjectsInput {
        coord: HexCoord::new(4, 3),
        terrain,
        nakladka: Nakladka::Brak,
        ulepszenia: Some(layers.iter().map(|&k| k.to_owned()).collect()),
        ulepszenie: vm::Ulepszenie::Brak,
        improvement_key: None,
        zloze: None,
        village_present: false,
        road_mask: 0,
    }
}

fn ext(relief: bool) -> ExternalInputs {
    ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden: HashSet::new(),
        deposit_overlay_suppressed: HashSet::new(),
        preserves_hill_relief: relief.then_some((4, 3)).into_iter().collect(),
    }
}

fn check_look(g: &Scene, opacity: f64, emissive: u32) {
    assert!(!g.materials.is_empty());
    for m in &g.materials {
        assert!(m.transparent && !m.depth_write && m.depth_test);
        assert_eq!(m.opacity, opacity);
        assert_eq!(m.emissive, Color::from_hex(emissive));
    }
    assert!(g.nodes.iter().all(|n| !n.cast_shadow));
}

fn meshes(g: &Scene) -> usize {
    g.export_gpu(None).meshes.len()
}

#[test]
fn city_ghost_shows_whether_the_city_may_be_founded() {
    let at = HexCoord::new(4, 3);
    let (x, z) = axial_to_world(at, HEX_R);
    for (era, terrain) in [(1.0, Terrain::Laka), (2.0, Terrain::Wzgorza)] {
        for (valid, opacity, emissive) in [(true, 0.52, 0x22_4422), (false, 0.32, 0x55_2222)] {
            let g = city_ghost(era, BronzeCiv::Grecja, at, terrain, valid);
            check_look(&g, opacity, emissive);
            let p = g.nodes[ROOT].position;
            assert_eq!((p.x, p.y, p.z), (x, terrain_top_y(terrain) + 0.01, z));
            // Level 1, gold owner, no walls; `receiveShadow` as built.
            let model = build_settlement_model(era, BronzeCiv::Grecja, 1.0, 0xff_d54a, false);
            assert_eq!(meshes(&g), meshes(&model));
            let receive = |s: &Scene| s.nodes.iter().filter(|n| n.receive_shadow).count();
            assert!(receive(&g) > 0);
            assert_eq!(receive(&g), receive(&model));
        }
    }
}

#[test]
fn improvement_ghost_adds_the_chosen_layer_to_the_hex() {
    let y = |g: &Scene| g.nodes[ROOT].position.y;
    let flat = |layers: &[&str], key: &str| {
        improvement_ghost(&hex(Terrain::Laka, layers), key, 7, &ext(false))
    };
    let farm = flat(&[], "farma");
    check_look(&farm, 0.52, 0x22_4422);
    assert_eq!(y(&farm), terrain_top_y(Terrain::Laka) + 0.01);
    // `new Set([...layers, key])`: the layers there stay, no doubles.
    let quarry = flat(&[], "kamieniolom");
    let both = flat(&["farma"], "kamieniolom");
    assert_eq!(meshes(&both), meshes(&farm) + meshes(&quarry));
    assert_eq!(meshes(&flat(&["farma"], "farma")), meshes(&farm));
    // On a hill (`improvementReliefOpts`) the mine moves to the wider sector ring.
    let (x, z) = axial_to_world(HexCoord::new(4, 3), HEX_R);
    let from_centre = |relief| {
        let at = hex(Terrain::Wzgorza, &[]);
        let g = improvement_ghost(&at, "kopalnia_miedzi", 7, &ext(relief));
        let m = g.export_gpu(None).meshes[0].world_f64;
        (m[12] - x).hypot(m[14] - z)
    };
    assert!(from_centre(true) > from_centre(false) + 0.05);
}

/// `if ('emissive' in c)`: an unlit material keeps its emissive colour.
#[test]
fn unlit_material_gets_no_emissive() {
    let mut s = Scene::new();
    s.add_material(Material::new(MaterialKind::Basic, Some(0x12_3456)));
    apply_ghost_material(&mut s, true);
    assert_eq!(s.materials[0].emissive, Color::from_hex(0));
    assert!(s.materials[0].transparent && s.materials[0].opacity == 0.52);
}
