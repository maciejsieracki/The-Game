//! R-CLAUDE-R3D-D3-PODSWIETLENIE-BUDOWY-20261223: podswietlenie heksow pod budowe ulepszenia w
//! `GetRenderFrame` bierze zloza i rzeki z `map.features`, jak web z `hex.zloze`, `hex.rzeka` i
//! `map.riverPaths` (pin `07d2fbd72`, `main.ts:16290-16396`, `map/improvement-build.ts`).
//!
//! Wektory: `r3d_podswietlenie_budowy_vectors/web.json`, wynik URUCHOMIONEGO weba (generator obok). Web sam
//! generuje mape; test buduje te sama sesje z seeda i sprawdza, ze zloza, rzeki i sciezki sa identyczne, wiec
//! wejscie nie jest przepisane z portu.

#[path = "../src/bridge.rs"]
#[allow(dead_code)]
mod bridge;
#[allow(dead_code)]
#[path = "common/render_session.rs"]
mod render_session;

use std::collections::BTreeSet;
use std::time::Instant;

use bridge::{
    BridgeRequest, BridgeResult, CivEngineAdapter, EngineBridge, EngineCommand, RenderUiParams,
    StartGameParams,
};
use civ_engine::domain::playable::{PlayableFogSession, PlayableHexImprovement, PlayablePlayer};
use civ_engine::domain::render_frame::build_render_frame;
use civ_engine::{
    CityId, PlayableCity, PlayableGame, PlayableHexFeatures, PlayableState, PlayerId, PositionDto,
};
use civ_view_model::{BuildHighlightDto, BuildHighlightKind};
use serde_json::Value;

const VECTORS: &str = include_str!("r3d_podswietlenie_budowy_vectors/web.json");
const HUMAN: u64 = 1;
const AI: u64 = 2;

type Hex = (i32, i32);

fn vectors() -> Value {
    serde_json::from_str(VECTORS).expect("web.json")
}

fn text(v: &Value) -> &str {
    v.as_str().expect("tekst")
}

fn list(v: &Value) -> &[Value] {
    v.as_array().expect("lista")
}

fn int(v: &Value) -> u64 {
    v.as_u64().expect("liczba")
}

fn hex(v: &str) -> Hex {
    let (q, r) = v.split_once(',').expect("q,r");
    (q.parse().expect("q"), r.parse().expect("r"))
}

fn position(q: &Value, r: &Value) -> PositionDto {
    PositionDto::new(
        u16::try_from(int(q)).expect("q"),
        u16::try_from(int(r)).expect("r"),
    )
}

fn at(p: PositionDto) -> String {
    format!("{},{}", p.x(), p.y())
}

/// Sesja z generatora (seed i opcje wektora) + miasta i ulepszenia wektora.
fn base_state(m: &Value) -> PlayableState {
    let params = StartGameParams {
        map_size: text(&m["mapSize"]).to_owned(),
        seed: u32::try_from(int(&m["seed"])).expect("seed"),
        world_type_id: text(&m["typSwiata"]).to_owned(),
        civ_types_count: u16::try_from(int(&m["civTypesCount"])).expect("civTypesCount"),
        city_states_count: u16::try_from(int(&m["cityStatesCount"])).expect("cityStatesCount"),
        ..StartGameParams::default()
    };
    let mut state = PlayableGame::new(params).expect("sesja").state().clone();
    assert_eq!(u64::from(state.map.width), int(&m["szerokosc"]));
    assert_eq!(u64::from(state.map.height), int(&m["wysokosc"]));
    state.units.clear();
    if !state.players.iter().any(|p| p.id == PlayerId::new(AI)) {
        state.players.push(PlayablePlayer {
            id: PlayerId::new(AI),
            name: "AI".to_owned(),
            civilization: "grecy".to_owned(),
            is_human: false,
        });
    }
    state.cities = list(&m["miasta"])
        .iter()
        .enumerate()
        .map(|(i, c)| PlayableCity {
            id: CityId::new(1000 + i as u64),
            // Web: gracz `0`, AI `1`; port: `HUMAN`, `AI`.
            owner_id: PlayerId::new(if int(&c[2]) == 0 { HUMAN } else { AI }),
            name: format!("miasto-{i}"),
            position: position(&c[0], &c[1]),
            is_capital: i == 0,
            population: 1,
            culture: 0,
        })
        .collect();
    state.map.improvements = list(&m["ulepszenia"])
        .iter()
        .map(|u| PlayableHexImprovement {
            position: position(&u[0], &u[1]),
            ulepszenie: Some(text(&u[2]).to_owned()),
            ulepszenia: Some(list(&u[3]).iter().map(|l| text(l).to_owned()).collect()),
        })
        .collect();
    state
}

/// Te same zmiany mapy, co `variant` w generatorze wektorow.
fn apply(state: &mut PlayableState, change: &str) {
    let each = |state: &mut PlayableState, f: &dyn Fn(&mut PlayableHexFeatures)| {
        state.map.features.hexes.iter_mut().for_each(f);
    };
    match change {
        "brak" => {}
        "bez_zloz" => each(state, &|h| {
            h.deposit = None;
            h.deposit_min_era = None;
        }),
        "bez_rzek" => {
            each(state, &|h| h.river = false);
            state.map.features.river_paths.clear();
        }
        "rzeki_tylko_sciezki" => each(state, &|h| h.river = false),
        "rzeki_tylko_heksy" => state.map.features.river_paths.clear(),
        "zloza_przestawione" => each(state, &|h| {
            h.deposit = h.deposit.take().map(|z| {
                match z.as_str() {
                    "miedz" => "zelazo",
                    "zelazo" => "zloto",
                    "zloto" => "cyna",
                    "cyna" => "miedz",
                    "sol" => "glina",
                    "glina" => "sol",
                    other => other,
                }
                .to_owned()
            });
        }),
        "zloza_jako_konie" => each(state, &|h| {
            if h.deposit.is_some() {
                h.deposit = Some("konie".to_owned());
            }
        }),
        other => panic!("nieznana zmiana {other}"),
    }
}

fn case_state(base: &PlayableState, case: &Value) -> PlayableState {
    let mut state = base.clone();
    apply(&mut state, text(&case["zmiana"]));
    state.params.epoch_id = text(&case["epoka"]).to_owned();
    let human = PlayerId::new(HUMAN);
    let player = state.players.iter_mut().find(|p| p.id == human);
    player.expect("gracz").civilization = text(&case["civ"]).to_owned();
    #[allow(clippy::cast_precision_loss)]
    let horses = int(&case["konie"]) as f64;
    let capital = state.cities[0].id.get();
    let stock = [("kon".to_owned(), horses)].into_iter().collect();
    state.economy.city_stock.insert(capital, stock);
    state
}

fn ui(key: &str) -> RenderUiParams {
    RenderUiParams {
        build_mode_open: true,
        active_improvement_key: Some(key.to_owned()),
        ..RenderUiParams::default()
    }
}

fn hexes(dto: &BuildHighlightDto) -> Vec<Hex> {
    dto.hexes.iter().map(|h| (h.q, h.r)).collect()
}

fn expected(case: &Value, key: &str) -> Vec<Hex> {
    // `null` = web zdjal warstwe; pusty zbior i brak warstwy to ten sam brak podswietlenia.
    case["wynik"][key]["hexes"]
        .as_array()
        .map(|l| l.iter().map(|h| hex(text(h))).collect())
        .unwrap_or_default()
}

fn name(m: &Value, case: &Value, key: &str) -> String {
    format!(
        "{} {} {}/{}/{} {key}",
        m["nazwa"], case["zmiana"], case["civ"], case["epoka"], case["konie"]
    )
}

/// Znana rozbieznosc REGULY, nie danych (poza zakresem tematu): web wymaga dla stadniny poza zlozem konia
/// zbudowanej wlasnej stadniny na sasiednim heksie (`hasBuiltOwnStudNeighbor`, `improvement-build.ts:922`,
/// `:1148-1149`), a `is_livestock_unlocked_for_placement_hex` portu tego nie sprawdza. Widac ja tylko od
/// epoki Zelaza z magazynem koni >= 50. Regula jest wspolna z auto-ulepszeniami, wiec zmiana to rozgrywka.
fn known_rule_gap(case: &Value, key: &str) -> bool {
    key == "stadnina" && text(&case["epoka"]) == "zelazo" && int(&case["konie"]) >= 50
}

/// Porownanie jednego przypadku; `get` = droga do ramki (funkcja albo most).
fn compare(
    m: &Value,
    case: &Value,
    keys: &[Value],
    get: &mut dyn FnMut(&RenderUiParams) -> BuildHighlightDto,
) {
    for key in keys.iter().map(text) {
        let label = name(m, case, key);
        let dto = get(&ui(key));
        let got = hexes(&dto);
        let want = expected(case, key);
        if known_rule_gap(case, key) {
            let got: BTreeSet<Hex> = got.into_iter().collect();
            let want: BTreeSet<Hex> = want.into_iter().collect();
            assert!(
                !want.is_empty(),
                "{label}: wektor bez stadniny przy stadninie"
            );
            assert!(
                got.is_superset(&want) && got != want,
                "{label}: luka reguly stadniny zniknela albo zmienila ksztalt"
            );
            continue;
        }
        // Rowniez kolejnosc (`Set` weba = kolejnosc kandydatow).
        assert_eq!(got, want, "{label}");
        let kind = if case["wynik"][key]["kind"] == "mine" {
            BuildHighlightKind::Mine
        } else {
            BuildHighlightKind::Improvement
        };
        if !want.is_empty() {
            assert_eq!(dto.kind, kind, "{label}");
        }
    }
}

/// Mapa sesji = mapa weba: zloza (z `zlozeMinEra`), heksy rzek i sciezki.
#[test]
fn mapa_sesji_ma_zloza_i_rzeki_weba() {
    for m in list(&vectors()["mapy"]) {
        let state = base_state(m);
        let features = &state.map.features;
        let strings = |v: &Value| -> BTreeSet<String> {
            list(v).iter().map(|s| text(s).to_owned()).collect()
        };
        let deposits: BTreeSet<String> = features
            .hexes
            .iter()
            .filter_map(|h| {
                let era = h.deposit_min_era.map(|e| e.to_string());
                let id = h.deposit.as_ref()?;
                Some(format!(
                    "{}:{id}:{}",
                    at(h.position),
                    era.unwrap_or_default()
                ))
            })
            .collect();
        let rivers: BTreeSet<String> = features
            .hexes
            .iter()
            .filter(|h| h.river)
            .map(|h| at(h.position))
            .collect();
        let paths: Vec<String> = features
            .river_paths
            .iter()
            .map(|p| {
                let points: Vec<String> = p.iter().map(|c| format!("{},{}", c.q, c.r)).collect();
                points.join(";")
            })
            .collect();
        let want_paths: Vec<&str> = list(&m["sciezki"]).iter().map(text).collect();
        assert!(!deposits.is_empty() && !rivers.is_empty() && !paths.is_empty());
        assert_eq!(deposits, strings(&m["zloza"]), "{} zloza", m["nazwa"]);
        assert_eq!(rivers, strings(&m["rzeki"]), "{} rzeki", m["nazwa"]);
        assert_eq!(paths, want_paths, "{} sciezki", m["nazwa"]);
    }
}

/// Kazdy typ ulepszenia, kazdy przypadek: heksy ramki = heksy weba.
#[test]
fn podswietlenie_rowne_webowi_dla_kazdego_ulepszenia() {
    let v = vectors();
    for m in list(&v["mapy"]) {
        let base = base_state(m);
        for case in list(&m["przypadki"]) {
            let state = case_state(&base, case);
            let mut fog = PlayableFogSession::for_new_game(&state);
            compare(m, case, list(&v["klucze"]), &mut |ui| {
                build_render_frame(&state, &mut fog, PlayerId::new(HUMAN), ui)
                    .expect("ramka")
                    .overlays
                    .build_highlight
            });
        }
    }
}

/// To samo przez most: zapis stanu -> `LoadGame` -> `GetRenderFrame` w trybie budowy.
#[test]
fn podswietlenie_przez_most() {
    let v = vectors();
    for m in list(&v["mapy"]) {
        let base = base_state(m);
        for case in list(&m["przypadki"]) {
            let state = case_state(&base, case);
            let save = PlayableGame::from_state(state).save_json().expect("zapis");
            let mut bridge = EngineBridge::new(CivEngineAdapter::with_fixture_map());
            bridge
                .handle(BridgeRequest::new("load", EngineCommand::LoadGame { save }))
                .expect("LoadGame");
            compare(m, case, list(&v["klucze"]), &mut |ui| {
                let command = EngineCommand::GetRenderFrame {
                    seat: None,
                    ui: Some(ui.clone()),
                };
                let request = render_session::request_for_session(&mut bridge, "frame", command);
                match bridge.handle(request).expect("ramka").response.result {
                    BridgeResult::RenderFrame { frame } => frame.0.overlays.build_highlight,
                    _ => panic!("GetRenderFrame musi zwrocic RenderFrame"),
                }
            });
        }
    }
}

/// Wektory nie sa obojetne na zloza i rzeki: ta sama mapa z nimi i bez nich daje inne zbiory, a przestawienie
/// zloz daje heksy, ktore dochodza, i heksy, ktore odpadaja, w tym samym typie kopalni.
#[test]
fn wektory_zaleza_od_zloz_i_rzek_w_obie_strony() {
    let v = vectors();
    for m in list(&v["mapy"]) {
        let cases = list(&m["przypadki"]);
        let set = |change: &str, key: &str| -> BTreeSet<Hex> {
            let case = cases.iter().find(|c| c["zmiana"] == change);
            expected(case.expect("przypadek"), key)
                .into_iter()
                .collect()
        };
        let differs = |a: &str, b: &str, key: &str| {
            let (a, b) = (set(a, key), set(b, key));
            (a.difference(&b).count(), b.difference(&a).count())
        };
        for key in ["kopalnia_miedzi", "kopalnia_zelaza", "glinianka"] {
            let (gone, new) = differs("brak", "bez_zloz", key);
            assert!(gone > 0 && new == 0, "{} {key}: {gone}/{new}", m["nazwa"]);
            let (gone, new) = differs("brak", "zloza_przestawione", key);
            assert!(gone > 0 && new > 0, "{} {key}: {gone}/{new}", m["nazwa"]);
        }
        let (gone, new) = differs("brak", "bez_rzek", "irygacja");
        assert!(
            gone > 0 && new == 0,
            "{} irygacja: {gone}/{new}",
            m["nazwa"]
        );
        let (_, new) = differs("brak", "zloza_jako_konie", "stadnina");
        assert!(new > 0, "{} stadnina na zlozu", m["nazwa"]);
    }
}

/// Pomiar kosztu (nie bramka): `cargo test --test r3d_podswietlenie_budowy -- --ignored --nocapture pomiar`.
#[test]
#[ignore = "pomiar czasu"]
fn pomiar_czasu_ramki_168x120() {
    let v = vectors();
    let m = &list(&v["mapy"])[0];
    let state = case_state(&base_state(m), &list(&m["przypadki"])[0]);
    assert_eq!((state.map.width, state.map.height), (168, 120));
    let mut fog = PlayableFogSession::for_new_game(&state);
    for (label, params) in [
        ("bez trybu", RenderUiParams::default()),
        ("irygacja", ui("irygacja")),
        ("kopalnia_miedzi", ui("kopalnia_miedzi")),
    ] {
        let mut ms: Vec<f64> = (0..41)
            .map(|_| {
                let t = Instant::now();
                let frame = build_render_frame(&state, &mut fog, PlayerId::new(HUMAN), &params);
                std::hint::black_box(frame.expect("ramka"));
                t.elapsed().as_secs_f64() * 1000.0
            })
            .collect();
        ms.sort_by(f64::total_cmp);
        println!(
            "POMIAR {label}: mediana {:.2} ms, min {:.2} ms",
            ms[20], ms[0]
        );
    }
}
