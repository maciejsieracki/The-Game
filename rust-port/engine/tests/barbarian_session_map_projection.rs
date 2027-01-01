use std::collections::BTreeMap;

use civ_engine::domain::barbarians::{
    project_session_map_for_barbarians, HexCoord, SessionMapProjectionError, Terrain,
};
use civ_engine::domain::playable::{PlayableMap, PlayableTerrain, PlayableTile};
use civ_engine::domain::{OwnerRef, PlayerId, PositionDto};

fn session_map(tiles: Vec<PlayableTile>) -> PlayableMap {
    PlayableMap {
        width: 16,
        height: 16,
        tiles,
        improvements: Vec::new(),
        features: Default::default(),
    }
}

fn tile(x: u16, y: u16, terrain: PlayableTerrain) -> PlayableTile {
    PlayableTile {
        position: PositionDto::new(x, y),
        terrain,
        forest: false,
        passable: terrain.is_passable(),
    }
}

#[test]
fn projects_supported_terrain_and_explicit_raw_owner_with_session_coordinates() {
    let plains = HexCoord::new(2, 3);
    let hills = HexCoord::new(5, 7);
    let raw_owners = BTreeMap::from([
        (plains, None),
        (hills, Some(OwnerRef::Player(PlayerId::new(9)))),
    ]);
    let map = project_session_map_for_barbarians(
        &session_map(vec![
            tile(2, 3, PlayableTerrain::Plains),
            tile(5, 7, PlayableTerrain::Hills),
        ]),
        &raw_owners,
    )
    .expect("supported tile projection");

    assert_eq!(map.tile(plains).unwrap().terrain, Terrain::Plains);
    assert_eq!(map.tile(plains).unwrap().owner_id, None);
    assert_eq!(map.tile(hills).unwrap().terrain, Terrain::Hills);
    assert_eq!(map.tile(hills).unwrap().owner_id, raw_owners[&hills]);
}

#[test]
fn rejects_missing_owner_instead_of_treating_it_as_known_neutral() {
    let coordinate = HexCoord::new(4, 6);
    let error = project_session_map_for_barbarians(
        &session_map(vec![tile(4, 6, PlayableTerrain::Plains)]),
        &BTreeMap::new(),
    )
    .expect_err("missing owner is not neutral");

    assert_eq!(
        error,
        SessionMapProjectionError::MissingRawOwner(coordinate)
    );
}

#[test]
fn rejects_owner_data_keyed_to_a_different_coordinate() {
    let tile_coordinate = HexCoord::new(4, 6);
    let wrong_coordinate = HexCoord::new(8, 9);
    let error = project_session_map_for_barbarians(
        &session_map(vec![tile(4, 6, PlayableTerrain::Plains)]),
        &BTreeMap::from([(wrong_coordinate, None)]),
    )
    .expect_err("owner data for another tile is not known-neutral data here");

    assert_eq!(
        error,
        SessionMapProjectionError::MissingRawOwner(tile_coordinate)
    );
}

#[test]
fn rejects_terrain_without_a_confirmed_barbarian_mapping() {
    for (x, terrain) in [
        (1, PlayableTerrain::ShallowWater),
        (2, PlayableTerrain::Water),
    ] {
        let coordinate = HexCoord::new(i32::from(x), 1);
        let error = project_session_map_for_barbarians(
            &session_map(vec![tile(x, 1, terrain)]),
            &BTreeMap::from([(coordinate, None)]),
        )
        .expect_err("terrain mapping is unresolved");

        assert_eq!(
            error,
            SessionMapProjectionError::UnsupportedTerrain(terrain)
        );
    }
}

#[test]
fn rejects_the_forest_overlay_and_keeps_impassable_land_terrain() {
    let owners = BTreeMap::from([(HexCoord::new(1, 1), None)]);
    let mut forest = tile(1, 1, PlayableTerrain::Plains);
    forest.forest = true;
    assert_eq!(
        project_session_map_for_barbarians(&session_map(vec![forest]), &owners),
        Err(SessionMapProjectionError::UnsupportedForest(
            PlayableTerrain::Plains
        ))
    );
    for (terrain, expected) in [
        (PlayableTerrain::Grassland, Terrain::Grassland),
        (PlayableTerrain::Desert, Terrain::Desert),
        (PlayableTerrain::Mountains, Terrain::Mountains),
        (PlayableTerrain::Polar, Terrain::Tundra),
    ] {
        let map =
            project_session_map_for_barbarians(&session_map(vec![tile(1, 1, terrain)]), &owners)
                .expect("land terrain");
        assert_eq!(map.tile(HexCoord::new(1, 1)).unwrap().terrain, expected);
    }
}
