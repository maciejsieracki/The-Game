//! R-CLAUDE-MAPGEN-D1-A-20261220: opcje generowania `GenOpts` (web `WorldGenOptions`,
//! pin `07d2fbd72`: `generator.ts:162-168`, `newGameMapDefaults.ts:422-478`).
//! Golden: hashe FNV-1a map ZE STANU PRZED zmiana (`generate_map` bez opcji).

use civ_engine::domain::map_generator::{
    generate_map, generate_map_opts, GenOpts, GeneratedMap, Terrain, WorldType,
};
use civ_engine::domain::mapgen::params::{
    desert_noise_threshold_from_tier, forest_noise_threshold_from_tier,
    highland_noise_threshold_from_tier, mountain_noise_threshold_from_tier, DensityTier,
    WorldGenerationPreset,
};

fn fnv(m: &GeneratedMap) -> u64 {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for t in &m.tiles {
        for b in format!("{:?}{}{}", t.terrain, t.forest, t.river).bytes() {
            h ^= u64::from(b);
            h = h.wrapping_mul(0x0100_0000_01b3);
        }
    }
    h
}

fn preset(
    resources: DensityTier,
    rivers: DensityTier,
    desert: DensityTier,
    forest: DensityTier,
    relief: DensityTier,
) -> WorldGenerationPreset {
    WorldGenerationPreset {
        resources,
        rivers,
        desert,
        forest,
        relief,
    }
}

fn count(m: &GeneratedMap, t: Terrain) -> usize {
    m.tiles.iter().filter(|x| x.terrain == t).count()
}

#[test]
fn default_opts_daja_dokladnie_mapy_sprzed_zmiany() {
    // (typ, w, h, seed, hash) zmierzone na bazie fc05383a7 przed zmiana.
    let golden: [(WorldType, u32, u32, u32, u64); 12] = [
        (WorldType::Continents, 76, 52, 12_345, 0xbb9c_c407_1198_099e),
        (WorldType::Continents, 76, 52, 5, 0xde4d_73e4_6f8e_2da5),
        (WorldType::Continents, 40, 28, 42, 0x86fe_43be_f58e_9632),
        (WorldType::Pangea, 76, 52, 12_345, 0x437b_bd96_0b7b_0bb3),
        (WorldType::Pangea, 76, 52, 5, 0xe542_59e5_b70f_0240),
        (WorldType::Pangea, 40, 28, 42, 0xa0c4_0371_a0cf_ccd2),
        (WorldType::Islands, 76, 52, 12_345, 0xc4f6_5d34_07e5_97c6),
        (WorldType::Islands, 76, 52, 5, 0xc4c8_79ca_a79a_0a75),
        (WorldType::Islands, 40, 28, 42, 0xd2f0_4e9f_544d_c37a),
        (WorldType::Earth, 76, 52, 12_345, 0x386c_1134_3749_f3d7),
        (WorldType::Earth, 76, 52, 5, 0xd177_1a29_df33_8493),
        (WorldType::Earth, 40, 28, 42, 0xf743_ad8e_76c0_5c43),
    ];
    for (wt, w, h, s, expected) in golden {
        let plain = generate_map(w, h, s, wt).unwrap();
        let opts = generate_map_opts(w, h, s, wt, &GenOpts::default()).unwrap();
        assert_eq!(
            plain, opts,
            "{wt:?} {w}x{h} seed {s}: default = generate_map"
        );
        assert_eq!(fnv(&opts), expected, "{wt:?} {w}x{h} seed {s}: golden");
    }
}

#[test]
fn seed_zero_z_opcjami_jak_seed_domyslny() {
    let a = generate_map_opts(40, 28, 0, WorldType::Continents, &GenOpts::default()).unwrap();
    let b = generate_map_opts(40, 28, 42, WorldType::Continents, &GenOpts::default()).unwrap();
    assert_eq!(a.tiles, b.tiles);
}

#[test]
fn wektory_progow_weba_dla_trzech_tierow() {
    // `map-gen-params.json` (zrodlo web `mapGen*Threshold`), pin 07d2fbd72:
    // gory low/medium/high, wzgorza, pustynia; las = max(0.32, prog - 0.12).
    use DensityTier::{High, Low, Medium};
    assert_eq!(
        [Low, Medium, High].map(mountain_noise_threshold_from_tier),
        [0.80, 0.68, 0.52]
    );
    assert_eq!(
        [Low, Medium, High].map(highland_noise_threshold_from_tier),
        [0.66, 0.50, 0.38]
    );
    assert_eq!(
        [Low, Medium, High].map(desert_noise_threshold_from_tier),
        [0.68, 0.63, 0.58]
    );
    let forest = [Low, Medium, High].map(forest_noise_threshold_from_tier);
    for (got, want) in forest.iter().zip([0.53, 0.46, 0.38]) {
        assert!((got - want).abs() < 1e-12, "{got} vs {want}");
    }
}

#[test]
fn gestosc_medium_wszedzie_nie_zmienia_mapy() {
    use DensityTier::Medium;
    let opts = GenOpts {
        world_density: Some(preset(Medium, Medium, Medium, Medium, Medium)),
        land_fraction_percent: None,
    };
    for wt in [WorldType::Continents, WorldType::Pangea] {
        let base = generate_map(76, 52, 12_345, wt).unwrap();
        let with = generate_map_opts(76, 52, 12_345, wt, &opts).unwrap();
        assert_eq!(base, with, "{wt:?}: medium = domyslne progi");
    }
}

#[test]
fn gestosc_relief_pustynia_las_zmieniaja_mape_zgodnie_z_kierunkiem_weba() {
    use DensityTier::{High, Low, Medium};
    let seed = 12_345;
    let gen = |p| {
        generate_map_opts(
            76,
            52,
            seed,
            WorldType::Continents,
            &GenOpts {
                world_density: Some(p),
                land_fraction_percent: None,
            },
        )
        .unwrap()
    };
    let relief_low = gen(preset(Medium, Medium, Medium, Medium, Low));
    let relief_high = gen(preset(Medium, Medium, Medium, Medium, High));
    // Nizszy prog = wiecej gor/wzgorz (web: "niższy próg = więcej gór").
    assert!(count(&relief_high, Terrain::Mountains) > count(&relief_low, Terrain::Mountains));
    assert!(count(&relief_high, Terrain::Hills) > count(&relief_low, Terrain::Hills));
    // Relief nie zmienia ladu/morza.
    assert_eq!(
        relief_low.land_tiles().count() + relief_low.water_tiles().count(),
        76 * 52
    );

    // Pustynia: prog dziala w klasyfikatorze (test jednostkowy w map_generator.rs), ale rdzen
    // nadpisuje teren pasmami klimatu (`apply_climate_bands`), wiec liczba pustyn na mapie sie
    // nie zmienia - wlasciwosc rdzenia sprzed zmiany, poza zakresem tej czesci.
    let desert_high = gen(preset(Medium, Medium, High, Medium, Medium));
    assert_eq!(count(&desert_high, Terrain::Desert), 49);

    let forest_low = gen(preset(Medium, Medium, Medium, Low, Medium));
    let forest_high = gen(preset(Medium, Medium, Medium, High, Medium));
    let forests = |m: &GeneratedMap| m.tiles.iter().filter(|t| t.forest).count();
    assert!(forests(&forest_high) > forests(&forest_low));

    // Zasoby i rzeki nie dotycza tego generatora rdzenia: zmiana nie wplywa na teren.
    let res = gen(preset(High, High, Medium, Medium, Medium));
    assert_eq!(
        res,
        generate_map(76, 52, seed, WorldType::Continents).unwrap()
    );
}

#[test]
fn udzial_ladu_zmienia_mape_i_jest_ograniczony_jak_web() {
    let land = |pct| {
        generate_map_opts(
            76,
            52,
            12_345,
            WorldType::Continents,
            &GenOpts {
                world_density: None,
                land_fraction_percent: Some(pct),
            },
        )
        .unwrap()
    };
    // Domyslny udzial kontynentow = 0.30 => 30% daje te sama mape co brak opcji.
    let base = generate_map(76, 52, 12_345, WorldType::Continents).unwrap();
    assert_eq!(land(30), base);
    // Wiecej ladu w opcji => wiecej ladu na mapie.
    let (l20, l60, l80) = (land(20), land(60), land(80));
    assert!(l20.land_tiles().count() < l60.land_tiles().count());
    assert!(l60.land_tiles().count() <= l80.land_tiles().count());
    assert_ne!(l20, l80);
    // Web `resolveLandFraction`: clamp 0.15..0.85 => 5% = 15%, 99% = 85%.
    assert_eq!(land(5), land(15));
    assert_eq!(land(99), land(85));

    let pangea = |pct| {
        generate_map_opts(
            76,
            52,
            5,
            WorldType::Pangea,
            &GenOpts {
                world_density: None,
                land_fraction_percent: Some(pct),
            },
        )
        .unwrap()
    };
    assert_eq!(
        pangea(60),
        generate_map(76, 52, 5, WorldType::Pangea).unwrap()
    );
    assert!(pangea(30).land_tiles().count() < pangea(80).land_tiles().count());
}
