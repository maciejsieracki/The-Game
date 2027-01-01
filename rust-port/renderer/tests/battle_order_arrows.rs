//! R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231: the battle order arrows of the port against the
//! web `battle/battleScene.ts` of pin `07d2fbd72` — shape, colour and draw order of the arrows at
//! rest (`_refreshQueuedOrderVisuals`: move, attack, attack-move, each also queued) and of the
//! previews (`_updateOrderPreview`: over a tile and over an enemy), with arrows that lie exactly
//! on each other. Vectors: `tests/order_arrows_fixtures/orders.json` (`gen_orders.ts`, run of the
//! web code and of the sort of three.js r169).

use civ_renderer::battle::field::{FieldScene, TerrainGrid, BF_COLS, BF_ROWS};
use civ_renderer::battle::units::{
    refresh_queued_order_visuals, update_order_preview, BattleQueries, BattleSide, DeployDrag,
    OrderLayer, OrderUnit, PlayerOrder, PreviewState,
};
use civ_renderer::scene::{NodeKind, ROOT};
use serde_json::Value;

const WORLD_TOL: f64 = 1e-9;

fn fixture() -> Value {
    let path = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/tests/order_arrows_fixtures/orders.json"
    );
    serde_json::from_str(&std::fs::read_to_string(path).expect("orders.json")).expect("json")
}

fn text(v: &Value) -> &str {
    v.as_str().expect("string")
}

fn int(v: &Value) -> i32 {
    i32::try_from(v.as_i64().expect("int")).expect("i32")
}

fn number(v: &Value) -> f64 {
    v.as_f64().expect("number")
}

fn list(v: &Value) -> &[Value] {
    v.as_array().expect("array")
}

fn grid(d: &Value) -> TerrainGrid {
    let hex = text(&d["tilesHex"]).as_bytes();
    let tiles = hex
        .chunks(2)
        .map(|c| u8::from_str_radix(std::str::from_utf8(c).expect("hex"), 16).expect("hex"))
        .collect();
    TerrainGrid::new(BF_COLS, BF_ROWS, tiles)
}

fn unit(v: &Value) -> OrderUnit {
    let (col, row) = (int(&v["col"]), int(&v["row"]));
    let (x, z) = civ_renderer::battle::field::cell_to_world(f64::from(col), f64::from(row));
    let o = &v["order"];
    OrderUnit {
        id: text(&v["id"]).to_owned(),
        side: if text(&v["side"]) == "atk" {
            BattleSide::Atk
        } else {
            BattleSide::Def
        },
        col,
        row,
        x,
        z,
        dead: v["dead"].as_bool().expect("dead"),
        removed: false,
        routed: v["routed"].as_bool().expect("routed"),
        group_id: None,
        formation_offset: None,
        order: match text(&o["type"]) {
            "move" => PlayerOrder::Move {
                col: int(&o["col"]),
                row: int(&o["row"]),
            },
            "attackMove" => PlayerOrder::AttackMove {
                col: int(&o["col"]),
                row: int(&o["row"]),
            },
            "attack" => PlayerOrder::Attack {
                target: text(&o["targetId"]).to_owned(),
            },
            "none" | "hold" => PlayerOrder::None,
            other => panic!("order {other}"),
        },
    }
}

/// The injected lookups of `gen_orders.ts`.
struct Lookups<'a> {
    grid: &'a TerrainGrid,
    units: &'a [OrderUnit],
    destinations: &'a [(String, i32, i32)],
}

impl BattleQueries for Lookups<'_> {
    fn player_unit(&self, id: &str) -> Option<&OrderUnit> {
        self.units
            .iter()
            .find(|u| u.id == id && u.side == BattleSide::Atk)
    }
    fn occupant(&self, col: i32, row: i32) -> Option<&OrderUnit> {
        self.units
            .iter()
            .find(|u| !u.dead && (u.col, u.row) == (col, row))
    }
    fn passable_for(&self, _unit: Option<&OrderUnit>, col: i32, row: i32) -> bool {
        self.grid.passable(col, row)
    }
    fn group_members(&self, _gid: &str) -> Vec<String> {
        Vec::new()
    }
    fn move_destinations(&self, _col: i32, _row: i32) -> Vec<(String, i32, i32)> {
        self.destinations.to_vec()
    }
    fn in_deploy_player_zone(&self, _col: i32, _row: i32) -> bool {
        false
    }
    fn deploy_placement_layout(
        &self,
        _units: &[&OrderUnit],
        _col: i32,
        _row: i32,
    ) -> Vec<(String, i32, i32)> {
        Vec::new()
    }
    fn deploy_ghost_layout(
        &self,
        _units: &[&OrderUnit],
        _drag: DeployDrag,
    ) -> Vec<(String, i32, i32)> {
        Vec::new()
    }
    fn deploy_cell_ok(&self, _col: i32, _row: i32, _skip: &[String]) -> bool {
        true
    }
}

/// The scene of one case: the order groups, the ghost layer and the calls `steps` in order.
fn play(d: &Value, case: &Value) -> (FieldScene, OrderLayer) {
    let grid = grid(d);
    let roster: Vec<OrderUnit> = list(&d["roster"]).iter().map(unit).collect();
    let enemies: Vec<OrderUnit> = list(&d["enemies"]).iter().map(unit).collect();
    let units: Vec<OrderUnit> = roster.iter().chain(&enemies).cloned().collect();
    let queued: Vec<String> = list(&d["queued"])
        .iter()
        .map(|v| text(v).to_owned())
        .collect();
    let id = text(&case["id"]);
    let preview = &d["previews"][id.trim_start_matches("rest-after-")];

    let mut fs = FieldScene::new();
    let mut layer = OrderLayer::create(&mut fs.scene, ROOT);
    fs.init_deploy_ghost_layer();
    for step in list(&case["steps"]) {
        if text(step) == "rest" {
            refresh_queued_order_visuals(
                &mut fs.scene,
                &mut layer,
                &grid,
                true,
                &roster,
                &enemies,
                &queued,
            );
            continue;
        }
        let destinations: Vec<(String, i32, i32)> = preview["dest"]
            .as_array()
            .map_or(&[][..], Vec::as_slice)
            .iter()
            .map(|v| (text(&v[0]).to_owned(), int(&v[1]), int(&v[2])))
            .collect();
        let lookups = Lookups {
            grid: &grid,
            units: &units,
            destinations: &destinations,
        };
        let state = PreviewState {
            deploy_phase: false,
            drag: None,
            manual_input_active: true,
            selected: list(&preview["sel"])
                .iter()
                .map(|v| text(v).to_owned())
                .collect(),
            player_side: BattleSide::Atk,
            hover_unit: preview["hover"]
                .as_str()
                .map(|h| units.iter().find(|u| u.id == h).expect("hover").clone()),
            tile: Some((int(&preview["tile"][0]), int(&preview["tile"][1]))),
        };
        update_order_preview(&mut fs, &layer, &grid, &lookups, &state);
    }
    (fs, layer)
}

fn fnv(positions: &[f32]) -> String {
    let h = positions
        .iter()
        .map(|v| if v.abs() < 1e-12 { 0.0 } else { *v })
        .flat_map(f32::to_le_bytes)
        .fold(0x811c_9dc5_u32, |h, b| {
            (h ^ u32::from(b)).wrapping_mul(0x0100_0193)
        });
    format!("{h:x}")
}

/// Differences between the arrows of the scene (traverse order) and the web records.
fn shape_differences(fs: &FieldScene, layer: &OrderLayer, web: &[Value]) -> Vec<String> {
    let scene = &fs.scene;
    let world = scene.world_matrices(None);
    let groups: Vec<usize> = scene
        .subtree(layer.lines)
        .into_iter()
        .map(|(n, _)| n)
        .filter(|&n| scene.nodes[n].name.starts_with("orderArrow"))
        .collect();
    let mut out = Vec::new();
    if groups.len() != web.len() {
        out.push(format!("{} arrows, {} in the web", groups.len(), web.len()));
    }
    for (i, (&g, w)) in groups.iter().zip(web).enumerate() {
        let group = &scene.nodes[g];
        let mut diff = |what: &str, port: String, web: String| {
            if port != web {
                out.push(format!("arrow {i} {what}: {port}, web {web}"));
            }
        };
        diff("name", group.name.clone(), text(&w["name"]).to_owned());
        diff(
            "renderOrder",
            group.render_order.to_string(),
            w["renderOrder"].to_string(),
        );
        let parts = list(&w["parts"]);
        diff(
            "parts",
            group.children.len().to_string(),
            parts.len().to_string(),
        );
        for (k, (&n, p)) in group.children.iter().zip(parts).enumerate() {
            let node = &scene.nodes[n];
            let NodeKind::Mesh(mesh) = &node.kind else {
                panic!("arrow part {n}");
            };
            let geo = mesh.geo.mesh();
            let m = &scene.materials[mesh.materials[0]];
            let kind = if k == 0 {
                "BoxGeometry"
            } else {
                "ConeGeometry"
            };
            diff("geometry", kind.to_owned(), text(&p["geo"]).to_owned());
            diff(
                "vertices",
                geo.vertex_count().to_string(),
                p["vertices"].to_string(),
            );
            diff(
                "indices",
                geo.indices.as_ref().map_or(0, Vec::len).to_string(),
                p["indices"].to_string(),
            );
            diff(
                "positions",
                fnv(&geo.positions),
                text(&p["positions"]).to_owned(),
            );
            diff(
                "material",
                m.kind.three_type().to_owned(),
                text(&p["material"]).to_owned(),
            );
            diff(
                "colour",
                format!("{:06x}", m.color.expect("colour").to_hex()),
                text(&p["color"]).to_owned(),
            );
            diff(
                "opacity",
                m.opacity.to_string(),
                number(&p["opacity"]).to_string(),
            );
            diff(
                "transparent",
                m.transparent.to_string(),
                p["transparent"].to_string(),
            );
            diff(
                "depthWrite",
                m.depth_write.to_string(),
                p["depthWrite"].to_string(),
            );
            diff(
                "depthTest",
                m.depth_test.to_string(),
                p["depthTest"].to_string(),
            );
            diff(
                "side",
                m.side.three_value().to_string(),
                p["side"].to_string(),
            );
            diff(
                "mesh renderOrder",
                node.render_order.to_string(),
                p["renderOrder"].to_string(),
            );
            let far = world[n]
                .e
                .iter()
                .zip(list(&p["world"]))
                .any(|(a, b)| (a - number(b)).abs() > WORLD_TOL);
            diff("matrixWorld apart", far.to_string(), "false".to_owned());
        }
    }
    out
}

/// Every case of the fixture, and the comparison sees a missing arrow and a wrong colour.
#[test]
fn order_arrow_shapes_and_colours_match_web() {
    let d = fixture();
    let cases = list(&d["cases"]);
    assert_eq!(cases.len(), 5);
    for case in cases {
        let (fs, layer) = play(&d, case);
        let id = text(&case["id"]);
        let web = list(&case["arrows"]);
        assert!(web.len() >= 8, "{id}: {} arrows", web.len());
        let diff = shape_differences(&fs, &layer, web);
        assert!(diff.is_empty(), "{id}: {diff:#?}");

        // Negative: one arrow left out.
        let (mut broken, layer) = play(&d, case);
        let first = broken.scene.nodes[layer.lines].children[1];
        broken.scene.nodes[layer.lines]
            .children
            .retain(|&c| c != first);
        assert!(
            !shape_differences(&broken, &layer, web).is_empty(),
            "{id}: a missing arrow passes"
        );
        // Negative: the head of one arrow in the other colour.
        let (mut broken, layer) = play(&d, case);
        let group = *broken.scene.nodes[layer.lines]
            .children
            .last()
            .expect("arrow");
        let head = broken.scene.nodes[group].children[1];
        let NodeKind::Mesh(mesh) = &broken.scene.nodes[head].kind else {
            panic!("head");
        };
        let slot = mesh.materials[0];
        let colour = broken.scene.materials[slot].color.expect("colour").to_hex();
        let other = if colour == 0x0030_80ff {
            0x00e0_4040
        } else {
            0x0030_80ff
        };
        broken.scene.materials[slot].color = Some(
            civ_renderer::scene::Material::basic(other)
                .color
                .expect("colour"),
        );
        assert!(
            !shape_differences(&broken, &layer, web).is_empty(),
            "{id}: a wrong colour passes"
        );
    }
}

/// The draw order of the arrow meshes through the batches the battle is drawn with
/// (`gpu::battle_batches` + `gpu::draw::draw_order`); needs no adapter.
#[cfg(feature = "gpu")]
mod draw {
    use super::{fixture, list, number, play, text, FieldScene, OrderLayer, Value, WORLD_TOL};
    use civ_renderer::gpu::draw::draw_order;
    use civ_renderer::gpu::{battle_batches, MeshBatch};
    use civ_renderer::scene::ROOT;

    type Drawn = (String, f64, [f64; 3]);

    fn node_of(b: &MeshBatch) -> Option<usize> {
        b.label.rsplit('#').next()?.parse().ok()
    }

    fn web_order(case: &Value) -> Vec<Drawn> {
        list(&case["drawOrder"])
            .iter()
            .map(|v| {
                let at = [number(&v[2]), number(&v[3]), number(&v[4])];
                (text(&v[0]).to_owned(), number(&v[1]), at)
            })
            .collect()
    }

    /// Colour, opacity and sort point of the arrow meshes of `batches` in draw order.
    fn drawn(
        fs: &FieldScene,
        layer: &OrderLayer,
        batches: &[MeshBatch],
        view_proj: &[f64; 16],
    ) -> Vec<Drawn> {
        let arrows: Vec<usize> = fs
            .scene
            .subtree(layer.lines)
            .into_iter()
            .map(|(n, _)| n)
            .collect();
        draw_order(batches, view_proj)
            .into_iter()
            .filter_map(|i| {
                let b = &batches[i];
                let n = node_of(b)?;
                if !arrows.contains(&n) {
                    return None;
                }
                let m = fs.scene.material_of(n).expect("material");
                let colour = format!("{:06x}", m.color.expect("colour").to_hex());
                Some((colour, m.opacity, b.sort_point.expect("sort point")))
            })
            .collect()
    }

    fn same(a: &[Drawn], b: &[Drawn]) -> bool {
        a.len() == b.len()
            && a.iter().zip(b).all(|(a, b)| {
                a.0 == b.0
                    && (a.1 - b.1).abs() <= WORLD_TOL
                    && a.2.iter().zip(b.2).all(|(x, y)| (x - y).abs() <= WORLD_TOL)
            })
    }

    #[test]
    fn order_arrow_draw_order_matches_web() {
        let d = fixture();
        let view_proj: [f64; 16] = std::array::from_fn(|i| number(&d["viewProj"][i]));
        let mut order_matters = 0;
        for case in list(&d["cases"]) {
            let (fs, layer) = play(&d, case);
            let id = text(&case["id"]);
            let web = web_order(case);
            let batches = battle_batches(&fs);
            let port = drawn(&fs, &layer, &batches, &view_proj);
            assert!(
                same(&port, &web),
                "{id}: draw order\nport {port:?}\nweb  {web:?}"
            );
            // Negative: the order reversed.
            let back: Vec<Drawn> = port.iter().rev().cloned().collect();
            assert!(!same(&back, &web), "{id}: a reversed order passes");
            // Negative: the batches in tree order, as before this topic. It differs where
            // two arrows lie on each other and the tree order is not the creation order.
            let walk: Vec<usize> = fs.scene.subtree(ROOT).into_iter().map(|(n, _)| n).collect();
            let mut tree = batches.clone();
            tree.sort_by_key(|b| node_of(b).and_then(|n| walk.iter().position(|&x| x == n)));
            if !same(&drawn(&fs, &layer, &tree, &view_proj), &web) {
                order_matters += 1;
            }
        }
        assert!(order_matters >= 2, "tree order passes: {order_matters}");
    }
}
