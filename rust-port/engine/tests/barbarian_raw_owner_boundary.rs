//! Keep raw barbarian-map ownership separate from computed city territory.

use civ_engine::domain::barbarians::{BarbarianMap, HexCoord, MapTile, Terrain};
use civ_engine::domain::territory::{
    build_territory_nodes_from_cities, territory_owner_at, WorkCity,
};

#[test]
fn raw_neutral_tile_can_be_inside_computed_city_territory() {
    let tile = HexCoord::new(7, 4);
    let map = BarbarianMap::from_tiles([(tile, MapTile::new(Terrain::Plains))]);

    let city = WorkCity {
        id: "city-1".to_owned(),
        owner_id: 10,
        q: tile.q,
        r: tile.r,
        population: 1.0,
        okolica_reczne: None,
    };
    let nodes = build_territory_nodes_from_cities(&[city]);
    let computed_territory_owner = territory_owner_at(tile.q, tile.r, &nodes);

    assert_eq!(map.tile(tile).expect("fixture tile").owner_id, None);
    assert_eq!(computed_territory_owner, Some(10));
}
