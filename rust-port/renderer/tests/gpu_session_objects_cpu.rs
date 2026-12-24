//! Session map objects under the fog of war, CPU state (no GPU needed;
//! R-CLAUDE-R3D-MGLA-WOJNY-B). Pin `07d2fbd72`:
//! - units: `unitsVisibleOnMap` (`game/visibility.ts:327-336`);
//! - cities: `applyFogVisibility` (`render/cities.ts:740-763`) — foreign
//!   cities hidden outside the visible hexes, outline follows the city;
//! - wonders: `applyFogVisibility` (`render/wonderRenderer.ts:114-123`);
//! - villages / deposits / improvements: `syncResourceOverlayFog` /
//!   `syncImprovementMeshFog` / `syncSettlementMeshFog` (`main.ts:3283-3443`)
//!   — unexplored hidden, explored dimmed;
//! - forest: `applyLasFog` (`scene.ts:3307-3328`).

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

use civ_renderer::models::cities::renderer::SceneObject;
use civ_renderer::session_map::objects::{units_visible_on_map, SessionObjects};
use civ_renderer::session_map::session_fog_sets;
use fixture::objects::{external, frame, placements, Band, Kind};

fn setup(fog_active: bool) -> (SessionObjects, Vec<fixture::objects::Placed>) {
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full).compact;
    let placed = placements(&full);
    let fog = session_fog_sets(&compact, fog_active).expect("fog");
    let mut objects = SessionObjects::new(&compact).expect("objects");
    objects
        .sync(&frame(&full, &placed), &external(), &fog)
        .expect("sync");
    (objects, placed)
}

fn unit_present(o: &SessionObjects, id: u64) -> bool {
    o.units.tokens().any(|t| t.id == id.to_string())
}

fn city_visible(o: &SessionObjects, id: u64) -> (bool, bool) {
    let name = format!("c{id}");
    let mut city = None;
    let mut outline = None;
    for ob in o.cities.scene() {
        match ob {
            SceneObject::City(c) if c.city_id == name => city = Some(c.visible()),
            SceneObject::Outline(c) if c.city_id == name => {
                outline = Some(c.visible());
            }
            _ => {}
        }
    }
    (city.expect("city model"), outline.unwrap_or(false))
}

#[test]
fn fog_hides_objects_like_web() {
    let (o, placed) = setup(true);
    for p in &placed {
        let hex = (p.q, p.r);
        match p.kind {
            Kind::OwnUnit => assert!(unit_present(&o, p.id), "own unit always {p:?}"),
            Kind::EnemyUnit => assert_eq!(
                unit_present(&o, p.id),
                p.band == Band::Visible,
                "enemy unit only visible {p:?}"
            ),
            Kind::GarrisonEnemy => assert!(!unit_present(&o, p.id), "garrison never {p:?}"),
            Kind::OwnCity => assert!(city_visible(&o, p.id).0, "own city always {p:?}"),
            Kind::EnemyCity => {
                let (c, outline) = city_visible(&o, p.id);
                assert_eq!(c, p.band == Band::Visible, "enemy city {p:?}");
                assert_eq!(outline, c, "outline follows city {p:?}");
            }
            Kind::Wonder => {
                let w = o
                    .wonders
                    .wonders()
                    .iter()
                    .find(|w| w.key.ends_with(&format!("@{},{}", p.q, p.r)))
                    .expect("wonder");
                assert_eq!(w.visible(), p.band == Band::Visible, "wonder {p:?}");
            }
            Kind::Village => {
                let g = o.map_objects.village_mesh(hex).expect("village");
                assert_eq!(
                    g.nodes[0].visible,
                    p.band != Band::Unexplored,
                    "village {p:?}"
                );
            }
            Kind::Deposit => {
                let g = o.map_objects.resource_overlay(hex).expect("deposit");
                assert_eq!(g.nodes[0].visible, p.band != Band::Unexplored, "{p:?}");
            }
            Kind::Farm => {
                let g = o.map_objects.improvement_mesh(hex).expect("farm");
                assert_eq!(g.nodes[0].visible, p.band != Band::Unexplored, "{p:?}");
            }
            Kind::Forest => {}
        }
    }
}

#[test]
fn fog_off_shows_everything() {
    let (o, placed) = setup(false);
    for p in &placed {
        match p.kind {
            Kind::OwnUnit | Kind::EnemyUnit => assert!(unit_present(&o, p.id), "{p:?}"),
            // Garrisoned foreign units stay off the map without fog too.
            Kind::GarrisonEnemy => assert!(!unit_present(&o, p.id), "{p:?}"),
            Kind::OwnCity | Kind::EnemyCity => assert!(city_visible(&o, p.id).0, "{p:?}"),
            Kind::Wonder => assert!(o.wonders.wonders().iter().all(|w| w.visible())),
            _ => {}
        }
    }
}

#[test]
fn visible_units_filter_matches_pin() {
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full).compact;
    let placed = placements(&full);
    let f = frame(&full, &placed);
    let fog = session_fog_sets(&compact, true).expect("fog");
    let list = units_visible_on_map(&f.units, &fog, 0);
    // own ×3 bands + enemy in visible band.
    assert_eq!(list.len(), 4);
}

#[test]
fn sync_is_idempotent() {
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full).compact;
    let placed = placements(&full);
    let fog = session_fog_sets(&compact, true).expect("fog");
    let mut o = SessionObjects::new(&compact).expect("objects");
    let f = frame(&full, &placed);
    o.sync(&f, &external(), &fog).expect("sync");
    let tokens: Vec<String> = o.units.tokens().map(|t| t.id.clone()).collect();
    o.sync(&f, &external(), &fog).expect("sync again");
    let again: Vec<String> = o.units.tokens().map(|t| t.id.clone()).collect();
    assert_eq!(tokens, again);
}

#[test]
fn bad_hex_state_length_is_rejected() {
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full).compact;
    let fog = session_fog_sets(&compact, true).expect("fog");
    let mut o = SessionObjects::new(&compact).expect("objects");
    let mut f = frame(&full, &[]);
    f.hex_state.pop();
    assert!(o.sync(&f, &external(), &fog).is_err());
}

/// `hideDecorAtHex` on every city and wonder hex of the session map
/// (`main.ts:16211`, `:4312`, R-CLAUDE-R3D-HIDE-DECOR-20261223): forest hidden
/// on both (before only the wonder hexes), the set handed to the terrain
/// solids is exactly the city + wonder hexes.
#[test]
fn decor_hidden_on_city_and_wonder_hexes() {
    use civ_renderer::pick::hex::HexCoord;
    use std::collections::HashSet;
    let (o, placed) = setup(false);
    let expected: HashSet<HexCoord> = placed
        .iter()
        .filter(|p| matches!(p.kind, Kind::OwnCity | Kind::EnemyCity | Kind::Wonder))
        .map(|p| HexCoord::new(p.q, p.r))
        .collect();
    assert!(!expected.is_empty());
    assert_eq!(o.decor_hidden, expected);
    for h in &expected {
        assert!(o.forests.is_decor_hidden(*h), "{h:?}");
    }
    for p in placed.iter().filter(|p| p.kind == Kind::Forest) {
        assert!(!o.forests.is_decor_hidden(HexCoord::new(p.q, p.r)));
    }
}

/// `hideDecorAtHex` under improvements (`main.ts:16877-16946`,
/// R-CLAUDE-R3D-D3-HIDE-DECOR-ULEPSZENIA-20261223): the forest clump under a
/// farm goes, under a sawmill it stays; the neighbours keep their clumps; the
/// forest itself (`nakladka`) is not removed.
#[test]
fn decor_hidden_under_improvements() {
    use civ_renderer::pick::hex::HexCoord;
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full).compact;
    let placed = placements(&full);
    let fog = session_fog_sets(&compact, false).expect("fog");
    let mut f = frame(&full, &placed);
    let forest = placed.iter().find(|p| p.kind == Kind::Forest).unwrap();
    let w = i32::try_from(fixture::WIDTH).unwrap();
    let at = |q: i32, r: i32| usize::try_from(r * w + q).unwrap();
    let (farm, sawmill) = ((forest.q, forest.r), (forest.q + 1, forest.r));
    f.hex_state[at(sawmill.0, sawmill.1)].nakladka = civ_view_model::Nakladka::Las;
    let mut o = SessionObjects::new(&compact).expect("objects");
    o.sync(&f, &external(), &fog).expect("sync");
    let before = o.decor_hidden.clone();
    let clump = |o: &SessionObjects, (q, r): (i32, i32)| {
        let h = HexCoord::new(q, r);
        let on_hex = o.forests.layers().filter(|l| l.hexes.contains(&h)).count();
        (on_hex, o.forests.forest_hidden(h))
    };
    assert_eq!(clump(&o, farm), (1, false));
    assert_eq!(clump(&o, sawmill), (1, false));

    f.hex_state[at(farm.0, farm.1)].ulepszenia = Some(vec!["farma".into()]);
    f.hex_state[at(sawmill.0, sawmill.1)].ulepszenia = Some(vec!["tartak".into()]);
    o.sync(&f, &external(), &fog).expect("sync");
    assert_eq!(clump(&o, farm), (1, true));
    assert_eq!(clump(&o, sawmill), (1, false));
    let added: Vec<HexCoord> = o.decor_hidden.difference(&before).copied().collect();
    assert_eq!(added, [HexCoord::new(farm.0, farm.1)]);
    assert!(before.is_subset(&o.decor_hidden));

    // Improvement gone: the hex stays bare (`decorHiddenHexKeys` only grows).
    let hidden = o.decor_hidden.clone();
    f.hex_state[at(farm.0, farm.1)].ulepszenia = None;
    for _ in 0..2 {
        o.sync(&f, &external(), &fog).expect("sync");
        assert_eq!(clump(&o, farm), (1, true));
        assert_eq!(*o.decor_hidden, *hidden);
    }
    // Forest cut: hidden with everything on the hex (`main.ts:17014`).
    f.hex_state[at(sawmill.0, sawmill.1)].nakladka = civ_view_model::Nakladka::Brak;
    f.hex_state[at(sawmill.0, sawmill.1)].ulepszenia = None;
    for _ in 0..2 {
        o.sync(&f, &external(), &fog).expect("sync");
        assert!(o
            .decor_hidden
            .contains(&HexCoord::new(sawmill.0, sawmill.1)));
    }
    // A new session starts from the state of its first frame.
    let mut fresh = SessionObjects::new(&compact).expect("objects");
    fresh.sync(&f, &external(), &fog).expect("sync");
    assert_eq!(*fresh.decor_hidden, *before);
    assert_eq!(clump(&fresh, farm), (1, false));
}

/// Dunes and oases follow the same lasting set: gone under a city and still
/// gone when the city is razed; a new session draws them again.
#[test]
fn desert_decor_stays_hidden_when_the_city_is_gone() {
    use civ_renderer::decor::placement::desert::DesertKind;
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full).compact;
    let placed = placements(&full);
    let fog = session_fog_sets(&compact, false).expect("fog");
    let mut o = SessionObjects::new(&compact).expect("objects");
    let without = frame(&full, &[]);
    let count = |o: &SessionObjects| {
        [DesertKind::Dune, DesertKind::Oasis].map(|k| o.desert.visible_instances(k, None).len())
    };
    o.sync(&without, &external(), &fog).expect("sync");
    let all = count(&o);
    let hex = o.desert.overlays.first().expect("a desert overlay").hex;
    let mut with = without.clone();
    let mut city = frame(&full, &placed).cities[0].clone();
    (city.q, city.r) = (hex.q, hex.r);
    with.cities = vec![city];
    o.sync(&with, &external(), &fog).expect("sync");
    assert!(o.desert.is_decor_hidden(hex));
    assert!(count(&o).iter().sum::<usize>() < all.iter().sum());
    let bare = count(&o);
    for _ in 0..2 {
        o.sync(&without, &external(), &fog).expect("sync");
        assert!(o.desert.is_decor_hidden(hex));
        assert_eq!(count(&o), bare);
    }
    let mut fresh = SessionObjects::new(&compact).expect("objects");
    fresh.sync(&without, &external(), &fog).expect("sync");
    assert_eq!(count(&fresh), all);
}
