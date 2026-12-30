//! R-CLAUDE-R3D-D1-SCENA-JEDNOSTKI-KOMPLET-20261230: the map model of every unit of
//! `units.json` against the model the web map builds at the pin `07d2fbd72`, with the
//! unit model files of `a3e12ef35` (R-RUST-MODELE-KAMIEN-20261230) on top: the ten
//! Stone-age units and the ox chariot are the models of that pin.
//!
//! Reference: `tests/fixtures/unit_catalog/unit_catalog.json`, written by running the
//! web `UnitRenderer.sync` (`tests/fixtures/unit_catalog/gen.ts`). The Rust side is the
//! token of `MapUnitRenderer::sync`, the renderer of the map window. Per mesh, in
//! traverse order: vertex and triangle count, hash of the vertex data, hash of the world
//! matrix (`f64` bits), the `color` attribute, draw range and merged LOD table where the
//! mesh has them, and the material.
//!
//! A new unit in `units.json` fails here until the reference is generated again and the
//! unit stands in a scene of `UNIT_SETS`.

#[path = "unit_catalog/mod.rs"]
mod sets;

use civ_renderer::map_units::{default_owner_color, MapToken, MapUnitRenderer};
use civ_renderer::models::unit_core::category::apply_culture_overrides;
use civ_renderer::models::unit_core::{Culture, UnitCategory};
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::pick::terrain::Terrain;
use civ_renderer::scene::{geo_hash, Fnv, Geo, Material, MaterialKind, Scene, Side, ROOT};
use civ_view_model as vm;
use serde_json::Value;

/// The units whose web model changed at `a3e12ef35`, in the order of the reference.
const REPLACED: [&str; 11] = [
    "Wojownik",
    "Oszczepnik",
    "\u{141}ucznik",
    "Zwiadowca",
    "Rydwan (wo\u{142}y)",
    "Oszczepnik Zulu (Izijula)",
    "Wojownik z maczug\u{105} (Chaska)",
    "Oszczepnik (Est\u{f3}lica)",
    "\u{141}ucznik egipski",
    "\u{141}ucznik sumeryjski",
    "Taran",
];

/// Meshes of one model: `(geometry and matrix, material)`.
type Parts = Vec<(String, String)>;

/// `Jednostka` of every row of the game data the engine loads.
fn unit_names() -> Vec<String> {
    let text = include_str!("../../engine/data/units.json");
    let rows: Value = serde_json::from_str(text).expect("units.json");
    let rows = rows.as_array().expect("rows");
    rows.iter()
        .map(|r| r["Jednostka"].as_str().expect("Jednostka").to_owned())
        .collect()
}

fn name(u: &Value) -> &str {
    u["pl"].as_str().expect("pl")
}

fn web_parts(u: &Value, owner: usize) -> Parts {
    let model = &u["models"][owner];
    // `null`: the same parts as for the first owner, only the materials differ.
    let parts = model["parts"].as_array();
    let parts = parts.or_else(|| u["models"][0]["parts"].as_array());
    let split = |p: &Value| {
        let (geometry, material) = p.as_str().expect("part").rsplit_once(' ').expect("part");
        let k: usize = material.parse().expect("material index");
        let material = model["mats"][k].as_str().expect("material");
        (geometry.to_owned(), material.to_owned())
    };
    parts.expect("parts").iter().map(split).collect()
}

fn material_key(m: &Material) -> String {
    assert_eq!(m.kind, MaterialKind::Standard);
    assert!(m.map.is_none() && m.polygon_offset.is_none());
    // No unit of the web glows (`emissive` 0 in the reference).
    let e = m.emissive;
    let emissive = u8::from([e.r, e.g, e.b] != [0.0; 3]);
    let side = match m.side {
        Side::Front => 0,
        Side::Back => 1,
        Side::Double => 2,
    };
    let flag = u8::from;
    format!(
        "{:06x} {emissive} {} {} {} {} {} {} {} {side}{}",
        m.hex(),
        m.metalness,
        m.roughness,
        flag(m.transparent),
        m.opacity,
        flag(m.flat_shading),
        flag(m.depth_write),
        flag(m.depth_test),
        if m.vertex_colors { " vc" } else { "" },
    )
}

/// `extras` of `gen.ts`: the `color` attribute, the draw range of the far version and
/// the merged LOD table of a buffer geometry.
fn extras(geo: &Geo) -> String {
    let Geo::Buffer(g) = geo else {
        return String::new();
    };
    let len = |n: usize| u32::try_from(n).expect("length");
    let mut out = String::new();
    if let Some(colors) = &g.colors {
        let mut f = Fnv::default();
        f.u32(len(colors.len()));
        for &v in colors {
            f.f32(v);
        }
        out.push_str(&format!(" col:{:x}", f.finish()));
    }
    if let (Some(lod), Some(full)) = (&g.figure_lod, &g.mesh.indices) {
        out.push_str(&format!(" draw:{}:{}", lod.far.len(), full.len()));
    }
    if let Some(lod) = &g.merged_lod {
        let mut f = Fnv::default();
        f.u32(len(lod.diam.len()));
        for &d in &lod.diam {
            f.f64(d);
        }
        for &e in &lod.ends {
            f.u32(e);
        }
        out.push_str(&format!(" lod:{:x}", f.finish()));
    }
    out
}

/// The meshes of `model`, root at the origin, without the nodes `skip`.
fn scene_parts(model: &Scene, skip: &[usize]) -> Parts {
    let mut model = model.clone();
    model.nodes[ROOT].set_pos(0.0, 0.0, 0.0);
    let world = model.world_matrices(None);
    let ids = model.meshes().into_iter().filter(|id| !skip.contains(id));
    ids.map(|id| {
        let node = &model.nodes[id];
        assert!(node.visible && node.render_order == 0);
        let mesh = node.mesh().expect("mesh");
        let g = mesh.geo.web_mesh();
        let mut f = Fnv::default();
        for e in world[id].e {
            f.f64(e);
        }
        let geometry = format!(
            "{} {} {:x} {:x}{}",
            g.vertex_count(),
            g.triangle_count(),
            geo_hash(&g),
            f.finish(),
            extras(&mesh.geo)
        );
        (geometry, material_key(&model.materials[mesh.material()]))
    })
    .collect()
}

fn token_parts(t: &MapToken) -> Parts {
    scene_parts(&t.model, &t.owner_rings)
}

/// Tokens of `(type id, category, owner)` on one map, in that order.
fn map_tokens(units: &[(String, String, u64)]) -> MapUnitRenderer {
    let mut map = MapUnitRenderer::new([(HexCoord::new(0, 0), Terrain::Laka)]);
    let dto = |(k, (type_id, category, owner)): (usize, &(String, String, u64))| vm::UnitViewDto {
        id: vm::UnitId::try_new(k as u64 + 1).unwrap(),
        owner_id: vm::OwnerRef::Player(vm::PlayerId::try_new(*owner).unwrap()),
        type_id: type_id.clone(),
        category: category.clone(),
        hex: vm::HexCoord::new(0, 0),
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
    };
    let dtos: Vec<_> = units.iter().enumerate().map(dto).collect();
    map.sync(&dtos, None).expect("sync");
    map
}

/// Models of the port of every unit of the reference for `owner`.
fn rust_models(units: &[Value], owner: u64) -> Vec<Parts> {
    let spec = |u: &Value| {
        let category = u["category"].as_str().expect("category");
        (name(u).to_owned(), category.to_owned(), owner)
    };
    let map = map_tokens(&units.iter().map(spec).collect::<Vec<_>>());
    for t in map.tokens() {
        assert!(t.unknown_type.is_none(), "{}: model by category", t.type_id);
    }
    map.tokens().map(token_parts).collect()
}

/// Differences of two models, the first of each kind.
fn differences(rust: &Parts, web: &Parts) -> Vec<String> {
    let mut out = Vec::new();
    if rust.len() != web.len() {
        out.push(format!("{} meshes, web {}", rust.len(), web.len()));
    }
    let both = || rust.iter().zip(web).enumerate();
    if let Some((k, (r, w))) = both().find(|(_, (r, w))| r.0 != w.0) {
        out.push(format!("mesh {k}: {}, web {}", r.0, w.0));
    }
    if let Some((k, (r, w))) = both().find(|(_, (r, w))| r.1 != w.1) {
        out.push(format!("material of mesh {k}: {}, web {}", r.1, w.1));
    }
    out
}

/// `(owner id, colour)` of the two models of each unit.
fn owners() -> Vec<(u64, u32)> {
    let c = sets::catalog();
    let owners = c["owners"].as_array().expect("owners");
    let pair = |o: &Value| {
        let color = u32::try_from(o[1].as_u64().unwrap()).unwrap();
        (o[0].as_u64().unwrap(), color)
    };
    owners.iter().map(pair).collect()
}

#[test]
fn every_unit_of_the_game_data_has_web_data_and_a_scene() {
    let names = unit_names();
    let web = sets::web_units();
    let known: Vec<&str> = web.iter().map(name).collect();
    // The rows of units.json, then the two civilians without a row.
    let civilians = known.len().saturating_sub(2);
    assert_eq!(
        known[..civilians],
        names,
        "run tests/fixtures/unit_catalog/build.mjs"
    );
    let mut shown: Vec<&str> = (sets::UNIT_SETS.iter())
        .flat_map(|(_, units)| units.iter().copied())
        .collect();
    for (scene, units) in sets::UNIT_SETS {
        assert!(units.len() <= sets::COLUMNS * sets::ROWS, "{scene}: full");
    }
    let mut expected = known;
    shown.sort_unstable();
    expected.sort_unstable();
    assert_eq!(shown, expected, "every unit stands in one scene, once");
}

#[test]
fn every_unit_has_the_web_model_on_the_map() {
    let units = sets::web_units();
    let mut errors = Vec::new();
    let owners = owners();
    assert!(owners.len() >= 2 && owners[0].1 != owners[1].1);
    for (k, &(owner, color)) in owners.iter().enumerate() {
        assert_eq!(default_owner_color(i64::try_from(owner).unwrap()), color);
        for (u, rust) in units.iter().zip(rust_models(&units, owner)) {
            let web = web_parts(u, k);
            assert!(!web.is_empty(), "{}", name(u));
            for d in differences(&rust, &web) {
                errors.push(format!("{}, owner {owner}: {d}", name(u)));
            }
        }
    }
    assert!(errors.is_empty(), "{}", errors.join("\n"));
}

/// What the comparison above has to catch: another unit, the colours of another owner,
/// a culture overlay (`applyCultureOverrides`) the web does not add.
#[test]
fn a_wrong_unit_owner_or_culture_is_a_difference() {
    let units = sets::web_units();
    let owner = owners()[0].0;
    let web: Vec<Parts> = units.iter().map(|u| web_parts(u, 0)).collect();
    let rust = rust_models(&units, owner);
    for (i, r) in rust.iter().enumerate() {
        for (j, w) in web.iter().enumerate() {
            let same = differences(r, w).is_empty();
            assert_eq!(same, i == j, "{} as {}", name(&units[i]), name(&units[j]));
        }
    }
    // Every colour of `OWNER_COLORS`: the owner ROIs of the scenes miss some of them.
    for other in (0..8).filter(|o| *o != owner) {
        for (u, (r, w)) in units
            .iter()
            .zip(rust_models(&units, other).iter().zip(&web))
        {
            assert!(!differences(r, w).is_empty(), "{}: {other}", name(u));
        }
    }
    let map = map_tokens(&[("Wojownik".to_owned(), "miecznik".to_owned(), owner)]);
    let token = map.tokens().next().expect("token");
    for culture in Culture::ALL.into_iter().filter(|c| !c.is_noop_overlay()) {
        let mut m = token.model.clone();
        apply_culture_overrides(&mut m, UnitCategory::Topor, culture);
        let parts = scene_parts(&m, &token.owner_rings);
        let d = differences(&parts, &web[0]);
        assert!(!d.is_empty(), "{culture:?} overlay");
    }
}

/// No two units share a model; the Mycenaean and the Shang chariot differ by
/// materials alone (`decorateChariot`, `units.ts`).
#[test]
fn only_the_mycenaean_and_shang_chariots_share_their_geometry() {
    let units = sets::web_units();
    let geometry =
        |u: &Value| -> Vec<String> { web_parts(u, 0).into_iter().map(|p| p.0).collect() };
    let all: Vec<_> = units.iter().map(geometry).collect();
    let mut pairs = Vec::new();
    for i in 0..units.len() {
        for j in i + 1..units.len() {
            if all[i] == all[j] {
                pairs.push((name(&units[i]), name(&units[j])));
            }
        }
    }
    assert_eq!(pairs, [("Rydwan myke\u{144}ski", "Rydwan Shang")]);
}

/// The port keeping the model of `07d2fbd72` for one of the units changed at
/// `a3e12ef35` is red: for each of them the model of today differs from the old web
/// model (`unit_catalog_replaced.json`), and the reference itself changed.
#[test]
fn the_old_model_instead_of_the_new_one_is_a_difference() {
    let old: Value = serde_json::from_str(include_str!(
        "fixtures/unit_catalog/unit_catalog_replaced.json"
    ))
    .expect("unit_catalog_replaced.json");
    let old = old["units"].as_array().expect("units");
    let replaced: Vec<&str> = old.iter().map(name).collect();
    assert_eq!(replaced, REPLACED);
    let units = sets::web_units();
    let owner = owners()[0].0;
    let rust = rust_models(&units, owner);
    for o in old {
        let k = units
            .iter()
            .position(|u| name(u) == name(o))
            .unwrap_or_else(|| panic!("{}: not in the reference", name(o)));
        let was = web_parts(o, 0);
        let is = web_parts(&units[k], 0);
        assert!(!differences(&is, &was).is_empty(), "{}: unchanged", name(o));
        let d = differences(&rust[k], &was);
        assert!(!d.is_empty(), "{}: old model", name(o));
        println!("{}: old model is red ({})", name(o), d[0]);
    }
}
