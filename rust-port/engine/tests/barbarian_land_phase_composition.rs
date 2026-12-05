use civ_engine::domain::barbarians::{
    spawn_and_tick_land_camps, BarbParams, BarbarianMap, HexCoord, MapTile, Terrain,
};
use std::collections::BTreeSet;

#[test]
fn newly_spawned_land_camp_is_ticked_without_mutating_raw_map_owners() {
    let map = BarbarianMap::from_tiles((0..5).flat_map(|q| {
        (0..5).map(move |r| (HexCoord::new(q, r), MapTile::new(Terrain::Plains)))
    }));
    let original_map = map.clone();
    let params = BarbParams {
        max_camps: 1,
        min_distance_from_city: 0,
        camp_spacing: 0,
        spawn_interval: 4,
        units_per_camp: 1,
        ..BarbParams::default()
    };

    let (camps, spawns) = spawn_and_tick_land_camps(
        &map,
        &[],
        &[],
        &params,
        17,
        &BTreeSet::new(),
        &[],
        &[],
    );

    assert_eq!(map, original_map);
    assert_eq!(camps.len(), 1);
    assert_eq!(spawns.len(), 1);
    assert_eq!(spawns[0].camp_id, camps[0].id);
    assert_eq!(camps[0].spawn_cooldown, params.spawn_interval);
    assert!(map.tiles.values().all(|tile| tile.owner_id.is_none()));
}
