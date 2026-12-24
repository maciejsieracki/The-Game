//! Port side of the biome statistics (`p6_d4_biome_stats.rs`): the same counts as `biomeStats` in
//! `gen_biome_stats.mjs`, and their comparison with the web vector.

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::generate::GeneratedWorld;
use civ_engine::domain::mapgen::terrain_class::Nakladka;
use serde_json::Value;

/// Equal latitude bands of the map: band = `r * BANDS / height`.
pub const BANDS: usize = 10;

/// Web `TerenBazowy` values, then forest (`Nakladka.Las`) on the three terrains that can carry it.
pub const COLUMNS: [&str; 11] = [
    "morze",
    "plytkie_morze",
    "laka",
    "rownina",
    "pustynia",
    "wzgorza",
    "gory",
    "polarny",
    "las_laka",
    "las_rownina",
    "las_wzgorza",
];

type Counts = [i64; COLUMNS.len()];

pub struct BiomeStats {
    pub bands: [Counts; BANDS],
    pub total: Counts,
}

fn terrain_column(terrain: Terrain) -> usize {
    match terrain {
        Terrain::Sea => 0,
        Terrain::ShallowSea => 1,
        Terrain::Grassland => 2,
        Terrain::Plains => 3,
        Terrain::Desert => 4,
        Terrain::Hills => 5,
        Terrain::Mountains => 6,
        Terrain::Polar => 7,
    }
}

/// `None` for a terrain on which the web never puts forest.
fn forest_column(terrain: Terrain) -> Option<usize> {
    match terrain {
        Terrain::Grassland => Some(8),
        Terrain::Plains => Some(9),
        Terrain::Hills => Some(10),
        _ => None,
    }
}

pub fn biome_stats(world: &GeneratedWorld, height: usize) -> BiomeStats {
    let mut stats = BiomeStats {
        bands: [[0; COLUMNS.len()]; BANDS],
        total: [0; COLUMNS.len()],
    };
    for (key, hex) in world.hexes.iter() {
        let band = usize::try_from(hex.r).expect("row") * BANDS / height;
        let mut add = |column: usize| {
            stats.bands[band][column] += 1;
            stats.total[column] += 1;
        };
        add(terrain_column(hex.terrain));
        if hex.overlay == Nakladka::Las {
            add(forest_column(hex.terrain)
                .unwrap_or_else(|| panic!("{key}: forest on {:?}", hex.terrain)));
        }
    }
    stats
}

fn web_counts(row: &Value) -> Vec<i64> {
    let counts: Vec<i64> = row
        .as_array()
        .expect("counts row")
        .iter()
        .map(|n| n.as_i64().expect("count"))
        .collect();
    assert_eq!(counts.len(), COLUMNS.len(), "columns of a counts row");
    counts
}

/// One line per differing count: the terrain (or forest) column and the latitude band.
pub fn stat_differences(case: &Value, stats: &BiomeStats, height: usize) -> Vec<String> {
    let web_bands = case["bands"].as_array().expect("bands");
    assert_eq!(web_bands.len(), BANDS, "latitude bands");
    let mut out = Vec::new();
    let mut compare = |place: &str, port: &Counts, web: &Value| {
        for ((column, port), web) in COLUMNS.iter().zip(port).zip(web_counts(web)) {
            if *port != web {
                out.push(format!("{column}, {place}: port {port}, web {web}"));
            }
        }
    };
    compare("whole map", &stats.total, &case["total"]);
    for (band, (port, web)) in stats.bands.iter().zip(web_bands).enumerate() {
        let first = (band * height).div_ceil(BANDS);
        let end = ((band + 1) * height).div_ceil(BANDS);
        compare(&format!("band {band} (r {first}..{end})"), port, web);
    }
    out
}
