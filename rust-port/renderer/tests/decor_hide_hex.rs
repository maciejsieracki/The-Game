//! `hideDecorAtHex` on city / wonder hexes (R-CLAUDE-R3D-HIDE-DECOR-20261223,
//! pin `07d2fbd72`, `render/scene.ts:3172-3215`, `main.ts:16211`, `:4312`).
//!
//! - the mountain / hill solids (and coast instances) of a hidden hex get
//!   `ZERO_MATRIX`, the prism and the neighbours stay as built;
//! - the set is applied only when it changes; the setter follows any set it is
//!   given (that a running scene never drops a hex is
//!   `view::DecorHiddenHexes`, tested in `view_frame_decor.rs`);
//! - the pick built from the render layers (as
//!   `view::MapScene::terrain_pick_scene` does) equals the port of the web
//!   pick list with `solid_hidden` (`pick::terrain::build_terrain_pick_scene`,
//!   whose solids on those hexes carry `ZERO_MATRIX` like the web's
//!   `terrainPickMeshes`).

use std::collections::HashSet;

use civ_renderer::decor::relief::{gora_geometria, wzgorze_geometria};
use civ_renderer::pick::hex::{axial_to_world, HexCoord, HEX_R};
use civ_renderer::pick::ray_to_hex;
use civ_renderer::pick::raycast::{InstancedPickMesh, Side, TriGeometry};
use civ_renderer::pick::terrain::{
    build_terrain_pick_scene, zero_matrix, MapHex, Terrain, TerrainMeshKind, TerrainPickScene,
    TerrainSceneOptions, TerrainSolids,
};
use civ_renderer::pick::three::{Ray, Vec3};
use civ_renderer::terrain::{
    build_terrain, MapDetailQuality, TerrainHex, TerrainInput, TerrainScene,
};

const W: u32 = 10;
const H: u32 = 8;
const SEED: i32 = 12345;
const CITY: HexCoord = HexCoord { q: 4, r: 3 };
const NEIGHBOUR: HexCoord = HexCoord { q: 5, r: 3 };
const WONDER: HexCoord = HexCoord { q: 6, r: 5 };
const FOREST_CITY: HexCoord = HexCoord { q: 2, r: 5 };

fn terrain_of(h: HexCoord) -> Terrain {
    match (h.q, h.r) {
        (4, 3) | (5, 3) | (3, 4) => Terrain::Wzgorza,
        (6, 5) | (7, 5) => Terrain::Gory,
        _ => Terrain::Laka,
    }
}

fn hexes() -> Vec<TerrainHex> {
    let mut out = Vec::new();
    for r in 0..i32::try_from(H).unwrap() {
        for q in 0..i32::try_from(W).unwrap() {
            let coord = HexCoord::new(q, r);
            out.push(TerrainHex {
                coord,
                terrain: terrain_of(coord),
                terraces: false,
            });
        }
    }
    out
}

fn scene() -> TerrainScene {
    let hexes = hexes();
    build_terrain(&TerrainInput {
        seed: SEED,
        width: W,
        height: H,
        hexes: &hexes,
        rivers: &[],
        detail: MapDetailQuality::High,
    })
}

fn hidden_set() -> HashSet<HexCoord> {
    [CITY, WONDER, FOREST_CITY].into_iter().collect()
}

/// Solid instances on `h`: `(total, drawn)`.
fn solids_on(scene: &TerrainScene, h: HexCoord) -> (usize, usize) {
    let zero = zero_matrix();
    let mut total = 0;
    let mut drawn = 0;
    for l in scene.gora.iter().chain(&scene.wzgorze) {
        for (m, hh) in l.matrices.iter().zip(&l.hexes) {
            if *hh == h {
                total += 1;
                if *m != zero {
                    drawn += 1;
                }
            }
        }
    }
    (total, drawn)
}

fn solid_matrices_on(scene: &TerrainScene, h: HexCoord) -> Vec<[f32; 16]> {
    scene
        .gora
        .iter()
        .chain(&scene.wzgorze)
        .flat_map(|l| l.matrices.iter().zip(&l.hexes))
        .filter(|(_, hh)| **hh == h)
        .map(|(m, _)| *m)
        .collect()
}

#[test]
fn hidden_hex_has_no_solid_neighbours_unchanged() {
    let mut s = scene();
    let built = s.clone();
    assert_eq!(
        solids_on(&s, CITY),
        (1, 1),
        "hill solid under the city before"
    );
    assert_eq!(
        solids_on(&s, WONDER),
        (1, 1),
        "mountain solid under the wonder before"
    );
    assert!(s.set_decor_hidden(&hidden_set()));
    assert_eq!(solids_on(&s, CITY), (1, 0));
    assert_eq!(solids_on(&s, WONDER), (1, 0));
    // Prisms and every other hex untouched.
    assert_eq!(s.prisms, built.prisms);
    for h in [NEIGHBOUR, HexCoord::new(3, 4), HexCoord::new(7, 5)] {
        assert_eq!(solids_on(&s, h), (1, 1), "{h:?}");
        assert_eq!(solid_matrices_on(&s, h), solid_matrices_on(&built, h));
    }
    assert_eq!(s.decor_hidden(), &hidden_set());
}

#[test]
fn rebuild_only_on_change_and_restore() {
    let mut s = scene();
    let built = s.clone();
    assert!(
        !s.set_decor_hidden(&HashSet::new()),
        "empty set = no change"
    );
    assert!(s.set_decor_hidden(&hidden_set()));
    let hidden = s.clone();
    assert!(!s.set_decor_hidden(&hidden_set()), "same set = no rebuild");
    assert_eq!(s, hidden);
    // The set of another scene without the city: its hex gets the hill back.
    let only_wonder: HashSet<HexCoord> = [WONDER].into_iter().collect();
    assert!(s.set_decor_hidden(&only_wonder));
    assert_eq!(solid_matrices_on(&s, CITY), solid_matrices_on(&built, CITY));
    assert_eq!(solids_on(&s, WONDER), (1, 0));
    assert!(s.set_decor_hidden(&HashSet::new()));
    assert_eq!(s.gora, built.gora);
    assert_eq!(s.wzgorze, built.wzgorze);
}

/// Pick list from the render layers, as `MapScene::terrain_pick_scene`.
fn pick_from_layers(s: &TerrainScene, reference: &TerrainPickScene) -> Vec<InstancedPickMesh> {
    let mut meshes = Vec::new();
    for (_, layer) in &s.prisms {
        meshes.push(InstancedPickMesh {
            geometry: TriGeometry::new(
                layer.geometry.positions.clone(),
                layer.geometry.indices.clone(),
            ),
            side: Side::Front,
            visible: true,
            matrices: layer.matrices.clone(),
            hexes: layer.hexes.iter().copied().map(Some).collect(),
        });
    }
    for (is_gora, layers) in [(true, &s.gora), (false, &s.wzgorze)] {
        for l in layers {
            let v = i32::try_from(l.variant).unwrap();
            let g = if is_gora {
                gora_geometria(v)
            } else {
                wzgorze_geometria(v)
            };
            meshes.push(InstancedPickMesh {
                geometry: TriGeometry::new(g.mesh.positions.clone(), g.mesh.indices.clone()),
                side: Side::Front,
                visible: true,
                matrices: l.matrices.clone(),
                hexes: l.hexes.iter().copied().map(Some).collect(),
            });
        }
    }
    assert_eq!(meshes.len(), reference.meshes.len());
    meshes
}

fn solids() -> TerrainSolids {
    TerrainSolids {
        gora: (0..5)
            .map(|v| {
                let g = gora_geometria(v);
                TriGeometry::new(g.mesh.positions.clone(), g.mesh.indices.clone())
            })
            .collect(),
        wzgorze: (0..5)
            .map(|v| {
                let g = wzgorze_geometria(v);
                TriGeometry::new(g.mesh.positions.clone(), g.mesh.indices.clone())
            })
            .collect(),
    }
}

fn web_pick(hidden: &HashSet<HexCoord>) -> TerrainPickScene {
    let map: Vec<MapHex> = hexes()
        .iter()
        .map(|h| MapHex {
            coord: h.coord,
            terrain: h.terrain,
            prism_hidden: false,
            solid_hidden: hidden.contains(&h.coord),
            terraces: false,
        })
        .collect();
    build_terrain_pick_scene(
        &map,
        Some(&solids()),
        TerrainSceneOptions {
            seed: SEED,
            solids_visible: true,
        },
    )
}

fn rays() -> Vec<Ray> {
    let mut out = Vec::new();
    for dir in [
        Vec3::new(0.0, -1.0, 0.0),
        Vec3::new(0.35, -1.0, 0.6).normalize(),
        Vec3::new(1.0, -0.35, 0.3).normalize(),
        Vec3::new(-0.8, -0.3, -0.5).normalize(),
    ] {
        for i in 0..80 {
            for j in 0..64 {
                let x = -1.0 + f64::from(i) * 0.215;
                let z = -1.0 + f64::from(j) * 0.205;
                // Start 20 units above along the reversed direction.
                let origin = Vec3::new(x - dir.x * 20.0, -dir.y * 20.0, z - dir.z * 20.0);
                out.push(Ray {
                    origin,
                    direction: dir,
                });
            }
        }
    }
    out
}

#[test]
fn pick_from_render_layers_matches_web_pick_with_hidden_solids() {
    let hidden = hidden_set();
    let mut s = scene();
    s.set_decor_hidden(&hidden);
    let reference = web_pick(&hidden);
    assert!(reference
        .kinds
        .iter()
        .any(|k| matches!(k, TerrainMeshKind::Wzgorze(_))));
    let mine = pick_from_layers(&s, &reference);
    let top = |h: HexCoord| reference.top_y_at(h);
    let mut differ = 0;
    for ray in rays() {
        let a = ray_to_hex(&ray, &mine, &top).map(|p| p.hex);
        let b = ray_to_hex(&ray, &reference.meshes, &top).map(|p| p.hex);
        if a != b {
            differ += 1;
        }
    }
    assert_eq!(
        differ, 0,
        "render-layer pick == web pick with hideDecorAtHex"
    );
    // The hide matters: the same rays against the pick list WITHOUT the hide
    // (solids on the city / wonder hexes kept) pick other hexes somewhere.
    let unhidden = web_pick(&HashSet::new());
    let changed = rays()
        .iter()
        .filter(|ray| {
            ray_to_hex(ray, &unhidden.meshes, &top).map(|p| p.hex)
                != ray_to_hex(ray, &mine, &top).map(|p| p.hex)
        })
        .count();
    assert!(
        changed > 0,
        "the hidden solids change the pick of some rays"
    );
    eprintln!(
        "rays: {}, picks changed by the hide: {changed}",
        rays().len()
    );

    // Vertical ray onto the city centre: the solid is gone, the prism of the
    // city hex answers.
    let (x, z) = axial_to_world(CITY, HEX_R);
    let down = Ray {
        origin: Vec3::new(x, 20.0, z),
        direction: Vec3::new(0.0, -1.0, 0.0),
    };
    assert_eq!(ray_to_hex(&down, &mine, &top).map(|p| p.hex), Some(CITY));
    // The visible hill on the neighbour is still hit by the pick list.
    let mut hit_neighbour_solid = false;
    let (nx, nz) = axial_to_world(NEIGHBOUR, HEX_R);
    let ray = Ray {
        origin: Vec3::new(nx, 20.0, nz),
        direction: Vec3::new(0.0, -1.0, 0.0),
    };
    if ray_to_hex(&ray, &mine, &top).map(|p| p.hex) == Some(NEIGHBOUR) {
        hit_neighbour_solid = true;
    }
    assert!(hit_neighbour_solid);
}
