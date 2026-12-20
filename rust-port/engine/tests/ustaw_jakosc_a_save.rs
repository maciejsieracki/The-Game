//! R-CLAUDE-USTAW-JAKOSC-A-20261220: `mapQuality` / `renderQuality` / `mapDetailQuality` — silnik
//! przechowuje (sesja + zapis), web `main.ts:37473-37475` @ `07d2fbd72`. Prezentacyjne, bez wplywu na gre.

use civ_engine::{PlayableGame, StartGameParams};

fn params() -> StartGameParams {
    StartGameParams {
        seed: 42,
        map_quality_label: "Wysoka".to_owned(),
        map_quality: "high".to_owned(),
        render_quality_label: "Niska".to_owned(),
        render_quality: "low".to_owned(),
        map_detail_quality_label: "Ultra".to_owned(),
        map_detail_quality: "ultra".to_owned(),
        ..StartGameParams::default()
    }
}

#[test]
fn quality_fields_roundtrip_through_save_with_non_default_values() {
    let game = PlayableGame::new_with_fixture_map(params()).expect("sesja");
    let text = game.save_json().expect("zapis");
    let (loaded, _) = PlayableGame::load_json(&text).expect("wczytanie");
    let p = &loaded.state().params;
    assert_eq!(p.map_quality, "high");
    assert_eq!(p.map_quality_label, "Wysoka");
    assert_eq!(p.render_quality, "low");
    assert_eq!(p.render_quality_label, "Niska");
    assert_eq!(p.map_detail_quality, "ultra");
    assert_eq!(p.map_detail_quality_label, "Ultra");
}

#[test]
fn quality_fields_are_no_longer_unsupported() {
    for features in [
        StartGameParams::default().unsupported_features,
        params().unsupported_features,
    ] {
        for key in ["mapQuality", "renderQuality", "mapDetailQuality"] {
            assert!(
                !features.iter().any(|f| f.starts_with(&format!("{key}:"))),
                "{key} nie powinno byc w unsupported_features"
            );
        }
        assert!(features.iter().any(|f| f == "advanced:NOT_IMPLEMENTED"));
    }
}

#[test]
fn quality_fields_survive_start_params_json_roundtrip() {
    let encoded = serde_json::to_value(params()).expect("serializacja");
    assert_eq!(encoded["mapQuality"], "high");
    assert_eq!(encoded["renderQuality"], "low");
    assert_eq!(encoded["mapDetailQuality"], "ultra");
    let decoded: StartGameParams = serde_json::from_value(encoded).expect("deserializacja");
    assert_eq!(decoded, params());
}
