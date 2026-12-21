//! R-CLAUDE-DATA-REPIN-BUDYNKI-B-20261221 (pin webu `07d2fbd72`): obrona miasta z murami i kolejnosc murow.
//!
//! Porownanie Rust z WEKTORAMI z URUCHOMIONEGO weba (PRAWDZIWY `city-defense.ts`, `building-upgrades.ts`,
//! `production.ts` + `buildings.json`/`miasto-params.json` z `git archive 07d2fbd72`):
//! `tests/p6_repin_budynki_b_vectors/budynki-b.json`, generator
//! `dyspozycje/autobot/runs/R-CLAUDE-DATA-REPIN-BUDYNKI-B-20261221/gen-budynki-b-vectors.mjs`.
//!
//! Pokrycie: `cityWallDefenseBonusPercent` (palisada / mury_kamienne +150% / mury / fort / baszta, wszystkie
//! 32 podzbiory), `cityHasMurLine`, `buildingStructuralDefenseBonusPercent/Line`, `applyCompletedBuildingIds`,
//! blokada slabszych poziomow muru w `availableProduction` i `eraBuildingCatalog` (z kolejka), oraz zgodnosc
//! `data/miasto-params.json` z pinem (klucze i wartosci progow obrony).
//!
//! Kodowanie liczb: calkowita = JSON number; niecalkowita = {"$f": "..."}.

use civ_engine::data::economy_society::parse_miasto_params;
use civ_engine::domain::production_units::{
    apply_completed_building_ids, available_production, building_structural_defense_bonus_line,
    building_structural_defense_bonus_percent, city_has_mur_line, era_building_catalog,
    structural_defense_param_key, AvailabilityContext, BuildingAvailRow, BuildingCatalogStatus,
    BuildingCostRow, BuildingLinkRow, EraBuildingRow, EraCatalogCtx, ProductionAvailabilityCtx,
    ProductionItem, ProductionKind,
};
use civ_engine::domain::siege_tactics_inputs_wall::{
    city_wall_defense_bonus_percent, wall_defense_totals, CityDefenseBonusParams,
    MiastoWallParamValues,
};
use civ_engine::domain::types::Difficulty;
use serde_json::Value;

const VECTORS: &str = include_str!("p6_repin_budynki_b_vectors/budynki-b.json");
const MIASTO_PARAMS: &str = include_str!("../data/miasto-params.json");
const BUILDINGS: &str = include_str!("../data/buildings.json");
const WALL_IDS: [&str; 5] = ["palisada", "mury_kamienne", "mury", "fort", "baszta"];

fn root() -> Value {
    serde_json::from_str(VECTORS).expect("wektor JSON")
}

fn dec(v: &Value) -> f64 {
    if let Some(n) = v.as_f64() {
        return n;
    }
    v.get("$f")
        .and_then(Value::as_str)
        .expect("$f")
        .parse::<f64>()
        .expect("$f parse")
}

fn strs(v: &Value) -> Vec<&str> {
    v.as_array()
        .expect("tablica")
        .iter()
        .map(|s| s.as_str().expect("napis"))
        .collect()
}

fn opt_f(v: &Value, key: &str) -> Option<f64> {
    v.get(key).and_then(Value::as_f64)
}

fn params_of(root: &Value, name: &str) -> CityDefenseBonusParams {
    let p = &root["paramSets"][name];
    CityDefenseBonusParams {
        mur: opt_f(p, "mur").expect("mur"),
        cytadela: opt_f(p, "cytadela").expect("cytadela"),
        baszta: opt_f(p, "baszta").expect("baszta"),
        palisada: opt_f(p, "palisada"),
        mur_kamienny: opt_f(p, "murKamienny"),
    }
}

#[test]
fn city_wall_defense_bonus_percent_matches_web_vectors() {
    let r = root();
    let cases = r["wallBonus"].as_array().unwrap();
    assert_eq!(
        cases.len(),
        99,
        "3 zestawy parametrow x (32 podzbiory + null)"
    );
    for c in cases {
        let params = params_of(&r, c["params"].as_str().unwrap());
        let got = match &c["built"] {
            Value::Null => city_wall_defense_bonus_percent::<&str>(None, &params),
            b => city_wall_defense_bonus_percent(Some(strs(b).as_slice()), &params),
        };
        assert_eq!(got, dec(&c["out"]), "wallBonus {c}");
    }
}

#[test]
fn stone_wall_is_plus_150_percent_and_replaces_nothing_but_tier_below() {
    // Wektor webu: mury_kamienne = +150%; razem z `mury` liczy sie tylko wyzsza warstwa (200%), nie suma.
    let r = root();
    let params = params_of(&r, "real");
    assert_eq!(params.mur_kamienny, Some(150.0));
    let pct = |built: &[&str]| city_wall_defense_bonus_percent(Some(built), &params);
    assert_eq!(pct(&["mury_kamienne"]), 150.0);
    assert_eq!(pct(&["palisada", "mury_kamienne"]), 150.0);
    assert_eq!(pct(&["mury_kamienne", "mury"]), 200.0);
    assert_eq!(pct(&["mury_kamienne", "fort"]), 250.0);
    assert_eq!(pct(&["mury_kamienne", "fort", "baszta"]), 350.0);
    assert_eq!(pct(&["palisada"]), 100.0);
    assert_eq!(pct(&["mury", "fort", "baszta"]), 400.0);
}

#[test]
fn wall_defense_totals_use_stone_wall_value_from_real_miasto_params() {
    // Realne dane silnika (`data/miasto-params.json`) -> ta sama suma co web (150 z pliku, nie z domyslnej).
    let raw: Value = serde_json::from_str(MIASTO_PARAMS).unwrap();
    let w = |k: &str| raw[k]["wartosc"].as_f64();
    let values = MiastoWallParamValues {
        mur: w("bonus_obrona_mur_proc"),
        mur_kamienny: w("bonus_obrona_mur_kamienny_proc"),
        cytadela: w("bonus_obrona_cytadela_proc"),
        baszta: w("bonus_obrona_baszta_proc"),
        palisada: w("bonus_obrona_palisada_proc"),
    };
    assert_eq!(
        values.mur_kamienny,
        Some(150.0),
        "klucz musi istniec w danych"
    );
    let totals = wall_defense_totals(Some(&["mury_kamienne"][..]), &values);
    assert_eq!(totals.total_proc, 150.0);
    assert_eq!(totals.mult, 2.5);
    let totals = wall_defense_totals(Some(&["mury_kamienne", "fort", "baszta"][..]), &values);
    assert_eq!(totals.total_proc, 350.0);
    assert_eq!(totals.mult, 4.5);
}

#[test]
fn miasto_params_json_matches_pin_keys_and_defense_values() {
    let r = root();
    let raw: Value = serde_json::from_str(MIASTO_PARAMS).unwrap();
    for (k, v) in r["miastoRaw"].as_object().unwrap() {
        assert_eq!(raw[k]["wartosc"], *v, "{k} = pin");
    }
    for k in [
        "bonus_obrona_mur_kamienny_proc",
        "wieze_strzeleckie_odstep_kafli",
        "wieze_strzeleckie_zasieg_min",
        "capture_pop_loss",
    ] {
        assert!(raw.get(k).is_some(), "brak klucza pinu {k}");
    }
    assert_eq!(raw.as_object().unwrap().len(), 30, "30 kluczy jak pin");
    let typed = parse_miasto_params().expect("miasto-params.json parsuje sie do struktur");
    assert_eq!(typed.bonus_obrona_mur_kamienny_proc.wartosc, 150);
    assert_eq!(typed.wieze_strzeleckie_odstep_kafli.wartosc, 4);
    assert_eq!(typed.wieze_strzeleckie_zasieg_min.wartosc, 2);
    assert_eq!(typed.capture_pop_loss.wartosc, 1);
}

#[test]
fn city_has_mur_line_matches_web_vectors() {
    for c in root()["murLine"].as_array().unwrap() {
        let built = strs(&c["built"]);
        assert_eq!(
            city_has_mur_line(&built),
            c["out"].as_bool().unwrap(),
            "cityHasMurLine({built:?})"
        );
    }
}

#[test]
fn structural_defense_percent_and_line_match_web_vectors() {
    let r = root();
    let raw_of = |id: &str| -> Option<f64> {
        let key = structural_defense_param_key(id)?;
        r["miastoRaw"][key].as_f64()
    };
    for c in r["structural"].as_array().unwrap() {
        let id = c["id"].as_str().unwrap();
        let raw = raw_of(id);
        let got = building_structural_defense_bonus_percent(id, raw);
        match &c["percent"] {
            Value::Null => assert_eq!(got, None, "procent {id}"),
            v => assert_eq!(got, Some(dec(v)), "procent {id}"),
        }
        let line = building_structural_defense_bonus_line(id, raw);
        assert_eq!(line.as_deref(), c["line"].as_str(), "linia {id}");
    }
    assert_eq!(
        structural_defense_param_key("mury_kamienne"),
        Some("bonus_obrona_mur_kamienny_proc")
    );
}

fn link_rows(r: &Value) -> Vec<BuildingLinkRow> {
    r["buildingsProj"]
        .as_array()
        .unwrap()
        .iter()
        .map(|b| BuildingLinkRow {
            id: b["id"].as_str().unwrap().to_owned(),
            upgrade_from: b
                .get("upgradeFrom")
                .and_then(Value::as_str)
                .map(str::to_owned),
            odblokowuje: b
                .get("odblokowuje")
                .and_then(Value::as_str)
                .map(str::to_owned),
        })
        .collect()
}

#[test]
fn apply_completed_building_ids_wall_tiers_match_web_vectors() {
    let r = root();
    let rows = link_rows(&r);
    let cases = r["applyCompleted"].as_array().unwrap();
    assert_eq!(cases.len(), 384);
    for c in cases {
        let built = strs(&c["built"]);
        let completed = c["completed"].as_str().unwrap();
        let got = apply_completed_building_ids(&built, completed, &rows);
        let want: Vec<String> = strs(&c["out"]).iter().map(|s| (*s).to_owned()).collect();
        assert_eq!(
            got, want,
            "applyCompletedBuildingIds({built:?}, {completed})"
        );
    }
}

fn avail_rows(r: &Value) -> Vec<BuildingAvailRow> {
    r["buildingsProj"]
        .as_array()
        .unwrap()
        .iter()
        .map(|b| BuildingAvailRow {
            cost: BuildingCostRow {
                id: b["id"].as_str().unwrap().to_owned(),
                nazwa: b["nazwa"].as_str().unwrap_or("").to_owned(),
                koszt_budowy: opt_f(b, "kosztBudowy").unwrap_or(f64::NAN),
                przyrost_kosztu: opt_f(b, "przyrostKosztu").unwrap_or(f64::NAN),
                epoka_wejscia: opt_f(b, "epokaWejscia"),
                lokalizacja: b
                    .get("lokalizacja")
                    .and_then(Value::as_str)
                    .map(str::to_owned),
            },
            upgrade_from: b
                .get("upgradeFrom")
                .and_then(Value::as_str)
                .map(str::to_owned),
            suppressed: b.get("suppressed").and_then(Value::as_bool),
            tech_unlock: b
                .get("techUnlock")
                .and_then(Value::as_str)
                .map(str::to_owned),
            wymagany_surowiec: b
                .get("wymaganySurowiec")
                .and_then(Value::as_str)
                .map(str::to_owned),
            odblokowuje: b
                .get("odblokowuje")
                .and_then(Value::as_str)
                .map(str::to_owned),
        })
        .collect()
}

fn queue_of(ids: &[&str]) -> Vec<ProductionItem> {
    ids.iter()
        .map(|id| ProductionItem {
            kind: ProductionKind::Budynek,
            id: (*id).to_owned(),
            nazwa: (*id).to_owned(),
            koszt: 40.0,
            postep: None,
            is_general: None,
        })
        .collect()
}

#[test]
fn available_production_wall_tier_blocking_matches_web_vectors() {
    let r = root();
    let rows = avail_rows(&r);
    let techs_owned: Vec<String> = strs(&r["allTechs"])
        .iter()
        .map(|s| (*s).to_owned())
        .collect();
    let techs: Vec<&str> = techs_owned.iter().map(String::as_str).collect();
    let cases = r["availability"].as_array().unwrap();
    assert_eq!(cases.len(), 448);
    let mut blocked_by_queue = 0;
    for c in cases {
        let built = strs(&c["built"]);
        let queue_ids = strs(&c["queue"]);
        let queue = queue_of(&queue_ids);
        let ctx = ProductionAvailabilityCtx {
            epoch: 4.0,
            building_level: 1.0,
            built_building_ids: &built,
            production_queue: &queue,
            unlocked_techs: &techs,
            civ_key: None,
            civ_unit_nacja: Some("Grecja"),
            city_has_coast_or_river: true,
            city_has_river: true,
            show_stock_gated_units: true,
            show_resource_gated_buildings: true,
            alive_unit_type_names: &[],
            empire_built_ids: None,
            cost: AvailabilityContext {
                is_capital: Some(true),
                ..Default::default()
            },
        };
        let got: Vec<String> = available_production(&rows, &[], &ctx)
            .into_iter()
            .filter(|i| i.kind == ProductionKind::Budynek)
            .map(|i| i.id)
            .collect();
        let want: Vec<String> = strs(&c["out"]).iter().map(|s| (*s).to_owned()).collect();
        assert_eq!(
            got, want,
            "availableProduction built={built:?} queue={queue_ids:?}"
        );
        if !queue_ids.is_empty()
            && !got.iter().any(|g| g == "palisada")
            && !built.contains(&"palisada")
        {
            blocked_by_queue += 1;
        }
    }
    assert!(
        blocked_by_queue > 0,
        "wektory musza pokrywac blokade przez kolejke"
    );
}

fn era_rows(r: &Value) -> Vec<EraBuildingRow> {
    let avail = avail_rows(r);
    r["buildingsProj"]
        .as_array()
        .unwrap()
        .iter()
        .zip(avail)
        .map(|(b, avail)| EraBuildingRow {
            avail,
            kategoria: b
                .get("kategoria")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_owned(),
            wielokrotny: b.get("wielokrotny").and_then(Value::as_bool),
            wymagania: b
                .get("wymagania")
                .and_then(Value::as_str)
                .map(str::to_owned),
            koszt_surowce: b
                .get("koszt_surowce")
                .and_then(Value::as_object)
                .map(|o| o.iter().map(|(k, x)| (k.clone(), x.as_f64())).collect()),
        })
        .collect()
}

fn status_name(s: BuildingCatalogStatus) -> &'static str {
    match s {
        BuildingCatalogStatus::Ready => "ready",
        BuildingCatalogStatus::Locked => "locked",
        BuildingCatalogStatus::Built => "built",
        BuildingCatalogStatus::Queued => "queued",
    }
}

#[test]
fn era_building_catalog_wall_tier_blocking_matches_web_vectors() {
    let r = root();
    let rows = era_rows(&r);
    let techs_owned: Vec<String> = strs(&r["allTechs"])
        .iter()
        .map(|s| (*s).to_owned())
        .collect();
    let techs: Vec<&str> = techs_owned.iter().map(String::as_str).collect();
    let cases = r["catalog"].as_array().unwrap();
    assert_eq!(cases.len(), 1344);
    for c in cases {
        let built = strs(&c["built"]);
        let queue_ids = strs(&c["queue"]);
        let queue = queue_of(&queue_ids);
        let ctx = EraCatalogCtx {
            epoch: dec(&c["epoch"]),
            building_level: 1.0,
            built_building_ids: &built,
            production_queue: &queue,
            is_capital: Some(true),
            empire_resource_stock: None,
            empire_built_ids: None,
            owner_id: 0,
            difficulty: Difficulty::Normal,
        };
        let got: Vec<(String, String, String, Option<String>)> =
            era_building_catalog(&rows, &techs, &ctx)
                .into_iter()
                .map(|e| {
                    (
                        e.id,
                        status_name(e.status).to_owned(),
                        e.missing_tech,
                        e.location_blocked,
                    )
                })
                .collect();
        let want: Vec<(String, String, String, Option<String>)> = c["out"]
            .as_array()
            .unwrap()
            .iter()
            .map(|e| {
                (
                    e[0].as_str().unwrap().to_owned(),
                    e[1].as_str().unwrap().to_owned(),
                    e[2].as_str().unwrap().to_owned(),
                    e[3].as_str().map(str::to_owned),
                )
            })
            .collect();
        assert_eq!(
            got, want,
            "eraBuildingCatalog built={built:?} queue={queue_ids:?} {}",
            c["epoch"]
        );
    }
}

#[test]
fn vector_building_ids_match_engine_buildings_json() {
    let r = root();
    let engine: Value = serde_json::from_str(BUILDINGS).unwrap();
    let engine_ids: Vec<&str> = engine
        .as_array()
        .unwrap()
        .iter()
        .map(|b| b["id"].as_str().unwrap())
        .collect();
    let pin_ids: Vec<&str> = r["buildingsProj"]
        .as_array()
        .unwrap()
        .iter()
        .map(|b| b["id"].as_str().unwrap())
        .collect();
    assert_eq!(
        engine_ids, pin_ids,
        "buildings.json silnika = pin 07d2fbd72"
    );
    for id in WALL_IDS {
        assert!(pin_ids.contains(&id), "{id}");
    }
}

#[test]
fn siege_session_data_reads_wall_params_from_miasto_params() {
    // `SessionData::engine()` czyta bonusy muru z `miasto-params.json` (web `battleScene.ts:2750-2754`),
    // a nie z domyslnych: mury_kamienne = +150%, razem z fortem +250%, z baszta +350%.
    let data =
        civ_engine::domain::siege_battle_session::SessionData::engine().expect("dane silnika");
    assert_eq!(data.wall_params.mur_kamienny, Some(150.0));
    assert_eq!(data.wall_params.mur, Some(200.0));
    assert_eq!(data.wall_params.palisada, Some(100.0));
    assert_eq!(data.wall_params.cytadela, Some(100.0));
    assert_eq!(data.wall_params.baszta, Some(100.0));
    let t = wall_defense_totals(Some(&["mury_kamienne", "fort"][..]), &data.wall_params);
    assert_eq!((t.total_proc, t.mult), (250.0, 3.5));
    let t = wall_defense_totals(
        Some(&["mury_kamienne", "fort", "baszta"][..]),
        &data.wall_params,
    );
    assert_eq!((t.total_proc, t.mult), (350.0, 4.5));
}
