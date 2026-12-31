//! `R-CLAUDE-R3D-D1-SCENA-MIASTO-BUNT-20261230`: size, position, scale, material and draw
//! order of the revolt sprite against the web values of the pin `07d2fbd72`.
//!
//! Reference: `tests/fixtures/cities_revolt/sprite_vectors.json`, written by running the web
//! `CityRenderer.sync` in Chromium (`tests/fixtures/cities_revolt/gen_sprite.mjs`, `--check`
//! verifies it). No expected number is typed in here: every one is read from that file. The
//! Rust side is the path of the map window: `CityInputs::from_dto` → `sync_with_revolt` →
//! `RevoltRenderer::city_overlay_scene` → `Scene::export_gpu`.

#![allow(clippy::float_cmp)]

use std::path::PathBuf;

use civ_renderer::cities::revolt::{RevoltInputs, RevoltRenderer};
use civ_renderer::models::cities::renderer::CityRenderer;
use civ_renderer::scene::{GpuSprite, Texture};
use civ_renderer::view::{self, CityInputs};
use civ_view_model as vm;
use serde_json::Value;

fn vectors() -> Value {
    let p = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("tests/fixtures/cities_revolt/sprite_vectors.json");
    serde_json::from_str(&std::fs::read_to_string(p).expect("fixture")).expect("json")
}

fn num(v: &Value) -> f64 {
    v.as_f64().expect("number")
}

fn flag(v: &Value) -> bool {
    v.as_bool().expect("bool")
}

fn text(v: &Value) -> &str {
    v.as_str().expect("string")
}

fn floats<const N: usize>(v: &Value) -> [f64; N] {
    let a = v.as_array().expect("array");
    assert_eq!(a.len(), N);
    std::array::from_fn(|k| num(&a[k]))
}

fn terrain(s: &str) -> vm::Terrain {
    match s {
        "laka" => vm::Terrain::Laka,
        "rownina" => vm::Terrain::Rownina,
        "wzgorza" => vm::Terrain::Wzgorza,
        other => panic!("terrain {other}"),
    }
}

fn owner(o: u64) -> vm::OwnerRef {
    vm::OwnerRef::Player(vm::PlayerId::try_new(o).unwrap())
}

struct Port {
    web: Vec<Value>,
    dtos: Vec<vm::CityViewDto>,
    cities: CityRenderer,
    revolt: RevoltRenderer,
    inputs: RevoltInputs,
}

/// The port renderers fed with the inputs of the web run.
fn port() -> Port {
    let web = vectors()["cities"].as_array().expect("cities").clone();
    let id = |c: &Value| text(&c["id"]).parse::<u64>().expect("id");
    let int = |v: &Value| i32::try_from(v.as_i64().expect("int")).expect("i32");
    let hexes = web
        .iter()
        .map(|c| vm::HexStaticDto {
            coord: vm::HexCoord::new(int(&c["q"]), int(&c["r"])),
            teren_bazowy: terrain(text(&c["terrain"])),
            rzeka_krawedzie: Vec::new(),
        })
        .collect();
    let map = vm::MapViewDto {
        width: u32::try_from(web.len()).unwrap(),
        height: 1,
        seed: 0.0,
        hexes,
        rivers: Vec::new(),
        river_render_paths: Vec::new(),
    };
    let owners: Vec<vm::OwnerViewDto> = web
        .iter()
        .map(|c| (c["ownerId"].as_u64().expect("ownerId"), c))
        .collect::<std::collections::BTreeMap<_, _>>()
        .into_iter()
        .map(|(o, c)| vm::OwnerViewDto {
            owner_id: owner(o),
            color: 0x001e_88e5,
            civ_icon_id: "grecy".to_owned(),
            bronze_civ: text(&c["civ"]).to_owned(),
            era: num(&c["era"]),
            is_city_state: false,
            is_barbarian: false,
            ring_hex: None,
            display_name: None,
            map_outline_kind: None,
            capital_city_id: None,
            relation_to_viewer: vm::RelationToViewer::Neutralni,
        })
        .collect();
    let dtos: Vec<vm::CityViewDto> = web
        .iter()
        .map(|c| vm::CityViewDto {
            id: vm::CityId::try_new(id(c)).unwrap(),
            owner_id: owner(c["ownerId"].as_u64().expect("ownerId")),
            hex: vm::HexCoord::new(int(&c["q"]), int(&c["r"])),
            name: format!("C{}", id(c)),
            population: num(&c["population"]),
            level: num(&c["population"]),
            wall_kind: vm::WallKind::None,
            revolt: flag(&c["revolt"]),
            besieged: false,
            fog_visible: !flag(&c["hidden"]),
            unit_count_on_hex: 0,
            badge: vm::CityBadgeDto {
                city_name: format!("C{}", id(c)),
                population: num(&c["population"]),
                defense_tier: 0,
                civ_icon_id: "grecy".to_owned(),
                owner_color: 0x001e_88e5,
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
                era: num(&c["era"]),
                is_capital: false,
            },
        })
        .collect();
    let mut cities = view::city_renderer(&map);
    let mut revolt = RevoltRenderer::new();
    CityInputs::from_dto(&owners, &dtos)
        .expect("city inputs")
        .sync_with_revolt(&mut cities, &mut revolt);
    let inputs = RevoltInputs::from_dto(&dtos);
    Port {
        web,
        dtos,
        cities,
        revolt,
        inputs,
    }
}

impl Port {
    /// The sprites the window exports for the city `id` (`city_alert_batches`).
    fn export(&self, id: &str) -> Vec<GpuSprite> {
        let Some(input) = self.inputs.city(id) else {
            return Vec::new();
        };
        let Some(grp) = self.cities.city(id) else {
            return Vec::new();
        };
        self.revolt
            .city_overlay_scene(input, grp)
            .export_gpu(None)
            .sprites
    }
}

/// Column length of a column-major `matrixWorld` (the sprite shader's scale).
fn column(m: &[f32; 16], k: usize) -> f64 {
    f64::from(m[k])
        .hypot(f64::from(m[k + 1]))
        .hypot(f64::from(m[k + 2]))
}

/// A sprite exactly where the web has one; none drawn under a fog-hidden group
/// (`cities.ts:536`, `:580`).
#[test]
fn revolt_sprites_stand_where_the_web_has_them() {
    let port = port();
    let mut drawn = 0;
    for c in &port.web {
        let id = text(&c["id"]);
        let sprite = &c["sprite"];
        assert_eq!(
            port.revolt.sprite(id).is_some(),
            !sprite.is_null(),
            "city {id}: revolt sprite"
        );
        let want = !sprite.is_null() && flag(&sprite["groupVisible"]);
        assert_eq!(
            port.export(id).len(),
            usize::from(want),
            "city {id}: drawn sprites"
        );
        drawn += usize::from(want);
    }
    assert!(
        drawn >= 2 && drawn < port.dtos.len(),
        "cities with and without"
    );
}

/// Position, size and scale: the local transform of the sprite and the world matrix that
/// reaches the GPU (`f32` of the web `f64` values).
#[test]
#[allow(clippy::cast_possible_truncation)]
fn revolt_sprite_position_and_size_match_the_web() {
    let port = port();
    let close = |a: f64, b: f64| (a - b).abs() <= f64::from(f32::EPSILON) * (1.0 + b.abs()) * 4.0;
    for c in port.web.iter().filter(|c| !c["sprite"].is_null()) {
        let (id, web) = (text(&c["id"]), &c["sprite"]);
        let own = port.revolt.sprite(id).expect("sprite");
        assert_eq!(
            [own.position.x, own.position.y, own.position.z],
            floats::<3>(&web["position"]),
            "city {id}: position"
        );
        assert_eq!(
            [own.scale.x, own.scale.y, own.scale.z],
            floats::<3>(&web["scale"]),
            "city {id}: scale"
        );
        for s in port.export(id) {
            let at = floats::<3>(&web["worldPosition"]);
            for k in 0..3 {
                let got = f64::from(s.world[12 + k]);
                assert!(
                    close(got, at[k]),
                    "city {id}: world[{k}] {got} vs {}",
                    at[k]
                );
            }
            let size = floats::<2>(&web["worldScale"]);
            for (k, want) in size.into_iter().enumerate() {
                let got = column(&s.world, 4 * k);
                assert!(close(got, want), "city {id}: size {got} vs {want}");
            }
        }
    }
}

/// Draw order and material. The web draws with `depthTest: false`, and a disabled GL
/// depth test writes no depth either, so the port's effective `depthWrite` is
/// `depthTest && depthWrite`: otherwise the transparent quad of the sprite hides what
/// is drawn after it (territory bands, `renderOrder` 6).
#[test]
fn revolt_sprite_draw_state_matches_the_web() {
    let port = port();
    let call = &vectors()["canvasCalls"][0];
    for c in port.web.iter().filter(|c| !c["sprite"].is_null()) {
        let (id, web) = (text(&c["id"]), &c["sprite"]);
        let (m, t) = (&web["material"], &web["texture"]);
        assert_eq!(num(&web["groupRenderOrder"]), 0.0, "city {id}: groupOrder");
        for s in port.export(id) {
            assert_eq!(f64::from(s.render_order), num(&web["renderOrder"]), "{id}");
            let badge = &c["badge"];
            if !badge.is_null() {
                assert!(
                    f64::from(s.render_order) < num(&badge["renderOrder"]),
                    "city {id}: the badge is drawn over the sprite"
                );
            }
            assert_eq!(s.material.transparent, flag(&m["transparent"]), "{id}");
            assert_eq!(s.material.depth_test, flag(&m["depthTest"]), "{id}");
            assert_eq!(
                s.material.depth_write,
                flag(&m["depthTest"]) && flag(&m["depthWrite"]),
                "city {id}: effective depthWrite"
            );
            assert_eq!(s.material.opacity, num(&m["opacity"]), "{id}");
            // `color` 0xffffff.
            assert_eq!(s.base_color.map(|v| v * 255.0), [255.0; 3], "{id}");
            assert_eq!(num(&m["color"]), f64::from(0x00ff_ffff), "{id}");
            let Some(Texture::Glyph(g)) = s.material.map else {
                panic!("city {id}: glyph texture");
            };
            assert_eq!(f64::from(g.size), num(&call["width"]));
            assert_eq!(f64::from(g.size), num(&call["height"]));
            assert_eq!(f64::from(g.size), num(&t["width"]));
            assert_eq!(g.font, text(&call["font"]));
            assert_eq!(u64::from(u32::from(g.glyph)), call["codePoint"]);
            assert_eq!(f64::from(g.x), num(&call["x"]));
            assert_eq!(f64::from(g.y), num(&call["y"]));
        }
    }
}

/// The GPU side of the same state (`SpriteDraw::from_export`): centre, rotation,
/// perspective size, texture sampling and the order against the city badge.
#[cfg(feature = "gpu")]
#[test]
fn revolt_sprite_billboard_and_draw_order_match_the_web() {
    use civ_renderer::cities::overlay::badge_assets::BundledBadgeAssets;
    use civ_renderer::cities::sync::CityStatChips;
    use civ_renderer::gpu::draw::draw_order;
    use civ_renderer::gpu::{city_badge_sprites, SpriteDraw};
    use civ_renderer::pick::three::Mat4;
    use civ_renderer::view::MapUiState;

    let port = port();
    let mut chips = CityStatChips::new(Some(1.0));
    chips
        .sync_after_city_models(&port.dtos, &port.cities, &MapUiState::WEB_INITIAL)
        .expect("badges");
    let mut textures = std::collections::HashMap::new();
    let badges = city_badge_sprites(
        &chips,
        &port.cities,
        Some(&BundledBadgeAssets),
        Some(1.0),
        &mut textures,
    )
    .expect("badge paint");
    let identity = Mat4::IDENTITY;
    let view_proj = identity.e;
    let mut checked = 0;
    for c in port.web.iter().filter(|c| !c["sprite"].is_null()) {
        let (id, web) = (text(&c["id"]), &c["sprite"]);
        for s in port.export(id) {
            let draw = SpriteDraw::from_export("revolt", &s).expect("glyph");
            assert_eq!(draw.center, floats::<2>(&web["center"]), "{id}");
            assert_eq!(draw.rotation, num(&web["material"]["rotation"]), "{id}");
            assert_eq!(
                draw.size_attenuation,
                flag(&web["material"]["sizeAttenuation"]),
                "{id}"
            );
            let (t, tex) = (&web["texture"], draw.texture.as_ref().expect("texture"));
            // `colorSpace` '' = `NoColorSpace`.
            assert_eq!(tex.srgb, !text(&t["colorSpace"]).is_empty(), "{id}");
            assert_eq!(tex.flip_y, flag(&t["flipY"]), "{id}");
            assert_eq!(
                tex.mipmaps,
                flag(&t["generateMipmaps"]) && flag(&t["mipmapMinFilter"]),
                "{id}"
            );
            // Badge of the same city: listed first, it is still drawn after the sprite.
            let badge = badges
                .iter()
                .find(|b| b.label == format!("badge:{id}"))
                .expect("badge");
            let batches = [
                badge.batch_for_camera_world(&identity),
                draw.batch_for_camera_world(&identity),
            ];
            assert_eq!(draw_order(&batches, &view_proj), [1, 0], "city {id}");
            checked += 1;
        }
    }
    assert!(checked >= 2);
}
