//! R-CLAUDE-R3D-D1-SCENA-MIASTA-MURY-20261230: walled and palisaded city models against the web pin
//! `07d2fbd72`.
//!
//! `tests/fixtures/city_walls/walls.json` is written by `gen.ts`: the web `CityRenderer.sync` with the
//! callbacks of `_cityRenderOpts` for every era (1, 2, 3) x civilisation (Greece, Rome, another) x owner
//! colour (2) x wallKind (none, stone, palisada) x level (1..10). The port side takes the same input as
//! the engine DTO (`owners[]`, `cities[]`) through `view::CityInputs`, then compares every city group:
//! node tree, local and world transforms, geometry and material values.

use std::collections::{BTreeMap, BTreeSet};
use std::path::PathBuf;

use civ_renderer::models::cities::renderer::{CityRenderer, RenderedCity};
use civ_renderer::models::cities::{drawable, CityModel};
use civ_renderer::models::unit_core::model::{Fnv, ROOT};
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::pick::terrain::Terrain;
use civ_renderer::scene::Side;
use civ_renderer::view::CityInputs;
use civ_view_model as vm;
use serde_json::{json, Value};

fn fixture() -> Value {
    let p: PathBuf = [
        env!("CARGO_MANIFEST_DIR"),
        "tests",
        "fixtures",
        "city_walls",
        "walls.json",
    ]
    .iter()
    .collect();
    serde_json::from_str(&std::fs::read_to_string(&p).expect("walls.json")).expect("fixture json")
}

fn u(v: &Value) -> u64 {
    v.as_u64().expect("u64")
}

fn i(v: &Value) -> i32 {
    i32::try_from(v.as_i64().expect("i64")).expect("i32")
}

/// The `owners[]` DTO of the fixture owners (era, civ and colour of `_cityRenderOpts`).
fn owners(data: &Value) -> Vec<vm::OwnerViewDto> {
    data["owners"]
        .as_array()
        .expect("owners")
        .iter()
        .map(|o| {
            let civ = o["civ"].as_str().expect("civ");
            serde_json::from_value(json!({
                "ownerId": o["id"], "color": o["color"], "civIconId": civ, "bronzeCiv": civ,
                "era": o["era"], "isCityState": false, "isBarbarian": false, "ringHex": null,
                "displayName": null, "mapOutlineKind": null, "capitalCityId": null,
                "relationToViewer": "neutralni"
            }))
            .expect("owner dto")
        })
        .collect()
}

/// The `cities[]` DTO of the fixture cities (`level`, `wallKind`).
fn cities(data: &Value) -> Vec<vm::CityViewDto> {
    let owners = &data["owners"];
    data["cities"]
        .as_array()
        .expect("cities")
        .iter()
        .map(|c| {
            let id: u64 = c["id"].as_str().expect("id").parse().expect("id number");
            let owner = &owners[usize::try_from(u(&c["ownerId"])).expect("owner index")];
            serde_json::from_value(json!({
                "id": id, "ownerId": c["ownerId"], "hex": { "q": c["q"], "r": c["r"] },
                "name": c["name"], "population": c["population"], "level": c["level"],
                "wallKind": c["wallKind"], "revolt": false, "besieged": false,
                "fogVisible": true, "unitCountOnHex": 0,
                "badge": {
                    "cityName": c["name"], "population": c["population"], "defenseTier": 0,
                    "civIconId": owner["civ"], "ownerColor": owner["color"], "prodActive": false,
                    "prodKind": null, "prodId": null, "prodItemName": null,
                    "prodCategoryLabel": null, "prodPaused": false, "growthPercent": null,
                    "growthStarving": false, "resourceWarning": false, "isCityState": false,
                    "era": owner["era"], "isCapital": false
                }
            }))
            .expect("city dto")
        })
        .collect()
}

struct Summary {
    full: u32,
    shape: u32,
    nodes: usize,
    meshes: usize,
    triangles: usize,
}

/// `dumpCity` of gen.ts.
fn summarize(m: &CityModel) -> Summary {
    let world = m.world_matrices(None);
    let order = m.traverse();
    let mut index = vec![usize::MAX; m.nodes.len()];
    let mut full = Fnv::default();
    let mut shape = Fnv::default();
    let mut s = Summary {
        full: 0,
        shape: 0,
        nodes: order.len(),
        meshes: 0,
        triangles: 0,
    };
    for (k, &id) in order.iter().enumerate() {
        index[id] = k;
        let n = &m.nodes[id];
        #[allow(clippy::cast_possible_truncation)]
        let parent = n.parent.map_or(u32::MAX, |p| index[p] as u32);
        let d = drawable(m, id);
        for f in [&mut full, &mut shape] {
            f.u32(if d.is_some() { 2 } else { 1 });
            f.u32(parent);
        }
        for v in [
            n.position.x,
            n.position.y,
            n.position.z,
            n.rotation.x,
            n.rotation.y,
            n.rotation.z,
            n.quaternion.x,
            n.quaternion.y,
            n.quaternion.z,
            n.quaternion.w,
            n.scale.x,
            n.scale.y,
            n.scale.z,
        ] {
            full.f64(v);
            if id != ROOT {
                shape.f64(v);
            }
        }
        for v in world[id].e {
            full.f64(v);
        }
        #[allow(clippy::cast_sign_loss)]
        for f in [&mut full, &mut shape] {
            f.u32(u32::from(n.cast_shadow));
            f.u32(u32::from(n.receive_shadow));
            f.u32(u32::from(n.visible));
            f.u32(n.render_order as u32);
        }
        let Some(d) = d else { continue };
        let g = d.geo.build();
        let mt = &m.materials[d.material];
        let c = mt.linear_color();
        let side = match mt.side {
            Side::Front => 0,
            Side::Back => 1,
            Side::Double => 2,
        };
        s.meshes += 1;
        s.triangles += g.triangle_count();
        for f in [&mut full, &mut shape] {
            for arr in [&g.positions, &g.normals, &g.uvs] {
                f.u32(u32::try_from(arr.len()).expect("len"));
                for &v in arr {
                    f.f32(v);
                }
            }
            match &g.indices {
                Some(idx) => {
                    f.u32(1);
                    f.u32(u32::try_from(idx.len()).expect("len"));
                    for &x in idx {
                        f.u32(x);
                    }
                }
                None => f.u32(0),
            }
            f.u32(u32::try_from(g.groups.len()).expect("len"));
            for gr in &g.groups {
                f.u32(gr.start);
                f.u32(gr.count);
                f.u32(gr.material_index);
            }
            f.u32(1); // MeshLambertMaterial
            f.f64(c.r);
            f.f64(c.g);
            f.f64(c.b);
            f.u32(u32::from(mt.flat_shading));
            f.u32(u32::from(mt.transparent));
            f.f64(mt.opacity);
            f.u32(u32::from(mt.depth_write));
            f.u32(side);
        }
    }
    s.full = full.finish();
    s.shape = shape.finish();
    s
}

fn synced(data: &Value) -> CityRenderer {
    let mut renderer =
        CityRenderer::new(data["hexes"].as_array().expect("hexes").iter().map(|h| {
            (
                HexCoord::new(i(&h[0]), i(&h[1])),
                Terrain::from_web_id(h[2].as_str().expect("terrain")).expect("terrain id"),
            )
        }));
    CityInputs::from_dto(&owners(data), &cities(data))
        .expect("city inputs")
        .sync(&mut renderer);
    renderer
}

fn city<'a>(r: &'a CityRenderer, id: &str) -> &'a RenderedCity {
    r.city(id).unwrap_or_else(|| panic!("city {id}"))
}

/// Every combination of the fixture: the port group equals the web group of the pin.
#[test]
fn walled_city_models_match_web() {
    let data = fixture();
    let renderer = synced(&data);
    let web = data["models"].as_array().expect("models");
    assert_eq!(web.len(), 3 * 3 * 2 * 3 * 10, "full combination table");
    let mut errors = Vec::new();
    for w in web {
        let id = w["id"].as_str().expect("id");
        let c = city(&renderer, id);
        let s = summarize(&c.model);
        let got = (
            c.visual_key.clone(),
            s.nodes,
            s.meshes,
            s.triangles,
            u64::from(s.shape),
            u64::from(s.full),
        );
        let n = |k: &str| usize::try_from(u(&w[k])).expect("count");
        let want = (
            w["visualKey"].as_str().expect("key").to_owned(),
            n("nodes"),
            n("meshes"),
            n("triangles"),
            u(&w["shape"]),
            u(&w["full"]),
        );
        if got != want {
            errors.push(format!("city {id}: rust {got:?} web {want:?}"));
        }
    }
    for e in errors.iter().take(20) {
        eprintln!("MISMATCH {e}");
    }
    assert!(
        errors.is_empty(),
        "{} of {} models differ",
        errors.len(),
        web.len()
    );
}

/// The model variants of the pin: stone age (no wall / one wall for both wall kinds, any civ) and
/// bronze age Greek and Roman sets (none / stone / palisade); era 3 = era 2, other civs = Greek set.
/// Checked on the web hashes of the fixture: inputs of one variant share a shape, different variants
/// never do (per level and colour).
#[test]
fn web_wall_variants_are_eight() {
    let data = fixture();
    let owners = data["owners"].as_array().expect("owners");
    let mut shapes: BTreeMap<(u64, u64, String), BTreeSet<u64>> = BTreeMap::new();
    for (c, m) in data["cities"]
        .as_array()
        .expect("cities")
        .iter()
        .zip(data["models"].as_array().expect("models"))
    {
        let owner = &owners[usize::try_from(u(&c["ownerId"])).expect("owner index")];
        let wall = c["wallKind"].as_str().expect("wallKind");
        let variant = if u(&owner["era"]) < 2 {
            format!("stone-age {}", if wall == "none" { "none" } else { "wall" })
        } else {
            let set = if owner["civ"] == "rzym" {
                "rome"
            } else {
                "greece"
            };
            format!("bronze {set} {wall}")
        };
        shapes
            .entry((u(&c["level"]), u(&owner["color"]), variant))
            .or_default()
            .insert(u(&m["shape"]));
    }
    assert_eq!(shapes.len(), 8 * 10 * 2, "8 variants per level and colour");
    for (key, s) in &shapes {
        assert_eq!(s.len(), 1, "one shape for {key:?}");
    }
    for level in 1..=10 {
        for color in [&owners[0]["color"], &owners[1]["color"]] {
            let distinct: BTreeSet<u64> = shapes
                .iter()
                .filter(|(k, _)| k.0 == level && k.1 == u(color))
                .flat_map(|(_, s)| s.iter().copied())
                .collect();
            assert_eq!(distinct.len(), 8, "level {level}: 8 distinct shapes");
        }
    }
}
