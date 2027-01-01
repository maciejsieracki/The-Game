//! R-CLAUDE-R3D-D3-PODSWIETLENIE-BUDOWY-20261223: podswietlenie heksow pod budowe ulepszenia w
//! `GetRenderFrame` bierze zloza i rzeki z `map.features`, jak web z `hex.zloze`, `hex.rzeka` i
//! `map.riverPaths` (pin `07d2fbd72`, `main.ts:16290-16396`, `map/improvement-build.ts`).
//!
//! Vectors: `r3d_podswietlenie_budowy_vectors/web.json`, output of the RUNNING web code (generator next to it).
//! The web generates the map itself and computes on its real terrain; the test builds the same session from the
//! seed and checks that terrain, forest, deposits, rivers and paths are equal, so the input is not copied from
//! the port.
//!
//! Clay and horses that the web keeps in the hex overlay (`Nakladka.ZlozeGliny`, `.ZlozeKonia`) are in the
//! session state (R-CLAUDE-D4-ZLOZA-NAKLADKA-STAN-20261231), so the expected result is the web one on its real
//! map. `bezNakladekZloz` (the web without those overlays) is what the port gives when they are removed from
//! the state ([`overlay_deposits_change_the_highlight_like_in_the_web`]).

#[path = "../src/bridge.rs"]
#[allow(dead_code)]
mod bridge;
#[allow(dead_code)]
#[path = "common/render_session.rs"]
mod render_session;

use std::alloc::{GlobalAlloc, Layout, System};
use std::cell::Cell;
use std::collections::BTreeSet;
use std::time::Instant;

use bridge::{
    BridgeRequest, BridgeResult, CivEngineAdapter, EngineBridge, EngineCommand, RenderUiParams,
    StartGameParams,
};
use civ_engine::domain::improvement_build::{hex_key, BuildHex, BuildMap};
use civ_engine::domain::improvements::TerrainType;
use civ_engine::domain::playable::{
    PlayableFogSession, PlayableFort, PlayableFortKind, PlayableHexImprovement, PlayablePlayer,
    PlayableTerrain, PlayableTile, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::render_frame::build_render_frame;
use civ_engine::domain::start_position::Overlay;
use civ_engine::{
    CityId, PlayableCity, PlayableGame, PlayableHexFeatures, PlayableState, PlayerId, PositionDto,
    UnitId,
};
use civ_view_model::{BuildHighlightDto, BuildHighlightKind};
use serde_json::Value;

const VECTORS: &str = include_str!("r3d_podswietlenie_budowy_vectors/web.json");
const HUMAN: u64 = 1;
const AI: u64 = 2;

type Hex = (i32, i32);

/// Systemowy alokator z licznikiem przydzialow biezacego watku (miara pracy niezalezna od maszyny i od innych
/// testow w tym samym procesie).
struct CountingAlloc;

thread_local! {
    static ALLOCATIONS: Cell<usize> = const { Cell::new(0) };
}

fn count_allocation() {
    // `try_with`: przydzial podczas konczenia watku nie jest liczony.
    let _ = ALLOCATIONS.try_with(|n| n.set(n.get() + 1));
}

// SAFETY: kazde wywolanie idzie bez zmian do `System`; licznik nie przydziela pamieci (`const` + `Cell`).
unsafe impl GlobalAlloc for CountingAlloc {
    unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
        count_allocation();
        System.alloc(layout)
    }
    unsafe fn alloc_zeroed(&self, layout: Layout) -> *mut u8 {
        count_allocation();
        System.alloc_zeroed(layout)
    }
    unsafe fn realloc(&self, ptr: *mut u8, layout: Layout, new_size: usize) -> *mut u8 {
        count_allocation();
        System.realloc(ptr, layout, new_size)
    }
    unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
        System.dealloc(ptr, layout);
    }
}

#[global_allocator]
static COUNTING: CountingAlloc = CountingAlloc;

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
    // The cities are inserted, not founded, so the web rule (`clearForestUnderCity`) is applied here.
    for city in &state.cities {
        let tile = state.map.tiles.iter_mut();
        tile.filter(|t| t.position == city.position)
            .for_each(|t| t.forest = false);
    }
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

/// Web result on the web map.
fn expected(case: &Value, key: &str) -> Vec<Hex> {
    web_hexes(&case["wynik"], key)
}

fn web_hexes(results: &Value, key: &str) -> Vec<Hex> {
    // `null` = web zdjal warstwe; pusty zbior i brak warstwy to ten sam brak podswietlenia.
    results[key]["hexes"]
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

/// Letter of the vector field `teren`: base terrain, upper case = forest.
fn terrain_letter(tile: &PlayableTile) -> char {
    let letter = match tile.terrain {
        PlayableTerrain::Grassland => 'l',
        PlayableTerrain::Plains => 'r',
        PlayableTerrain::Hills => 'w',
        PlayableTerrain::Mountains => 'g',
        PlayableTerrain::Desert => 'p',
        PlayableTerrain::Polar => 'b',
        PlayableTerrain::ShallowWater => 's',
        PlayableTerrain::Water => 'm',
    };
    if tile.forest {
        letter.to_ascii_uppercase()
    } else {
        letter
    }
}

/// Session map = web map: terrain with forest, deposits (with `zlozeMinEra`), river hexes and paths.
#[test]
fn session_map_has_the_web_terrain_deposits_and_rivers() {
    for m in list(&vectors()["mapy"]) {
        let state = base_state(m);
        let rows: Vec<&[u8]> = list(&m["teren"])
            .iter()
            .map(|r| text(r).as_bytes())
            .collect();
        assert_eq!(
            rows.iter().map(|r| r.len()).sum::<usize>(),
            state.map.tiles.len()
        );
        for tile in &state.map.tiles {
            let (q, r) = (tile.position.x(), tile.position.y());
            assert_eq!(
                terrain_letter(tile),
                char::from(rows[usize::from(r)][usize::from(q)]),
                "{} teren {q},{r}",
                m["nazwa"]
            );
        }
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
        let overlays: BTreeSet<String> = features
            .hexes
            .iter()
            .filter_map(|h| {
                let overlay = h.overlay_deposit.as_deref()?;
                Some(format!("{}:{overlay}", at(h.position)))
            })
            .collect();
        assert_eq!(
            overlays,
            strings(&m["zlozaNakladka"]),
            "{} zlozaNakladka",
            m["nazwa"]
        );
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

/// The frame depends on the overlay deposits: without them in the state the port gives the web result without
/// them (`bezNakladekZloz`), which differs from the full one in the clay pit, the stud farm and the sheep.
#[test]
fn overlay_deposits_change_the_highlight_like_in_the_web() {
    let mut keys_with_difference = BTreeSet::new();
    for m in list(&vectors()["mapy"]) {
        let base = base_state(m);
        for case in list(&m["przypadki"]) {
            let without = case["bezNakladekZloz"].as_object().expect("obiekt");
            if without.is_empty() {
                continue;
            }
            let mut state = case_state(&base, case);
            for hex in &mut state.map.features.hexes {
                hex.overlay_deposit = None;
            }
            let mut fog = PlayableFogSession::for_new_game(&state);
            for key in without.keys() {
                // The stud farm rule gap is checked on the full map (`known_rule_gap`).
                if known_rule_gap(case, key) {
                    continue;
                }
                let label = name(m, case, key);
                let got = hexes(
                    &build_render_frame(&state, &mut fog, PlayerId::new(HUMAN), &ui(key))
                        .expect("ramka")
                        .overlays
                        .build_highlight,
                );
                let want = web_hexes(&case["bezNakladekZloz"], key);
                assert_eq!(got, want, "{label}");
                assert_ne!(want, expected(case, key), "{label}");
                keys_with_difference.insert(key.clone());
            }
        }
    }
    assert_eq!(
        keys_with_difference
            .iter()
            .map(String::as_str)
            .collect::<Vec<_>>(),
        ["glinianka", "owce", "stadnina"]
    );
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

/// Stan poznej gry na mapie 168x120: 40 miast, ok. 2 tys. heksow z ulepszeniami (w tym powtorzone wpisy tego
/// samego heksu), forty i jednostki. Zbudowany deterministycznie z sesji wektora.
fn late_state(m: &Value) -> PlayableState {
    let mut state = case_state(
        &base_state(m),
        list(&m["przypadki"]).last().expect("przypadek"),
    );
    let distance = |a: PositionDto, b: PositionDto| {
        let (dq, dr) = (
            i32::from(a.x()) - i32::from(b.x()),
            i32::from(a.y()) - i32::from(b.y()),
        );
        (dq.abs() + dr.abs() + (dq + dr).abs()) / 2
    };
    let land: Vec<PositionDto> = state
        .map
        .tiles
        .iter()
        .filter(|t| {
            !matches!(
                t.terrain,
                PlayableTerrain::Water | PlayableTerrain::ShallowWater
            )
        })
        .map(|t| t.position)
        .collect();
    for &position in &land {
        if state.cities.len() == 40 {
            break;
        }
        if state
            .cities
            .iter()
            .all(|c| distance(c.position, position) >= 8)
        {
            let i = state.cities.len();
            state.cities.push(PlayableCity {
                id: CityId::new(1000 + i as u64),
                owner_id: PlayerId::new([AI, HUMAN, HUMAN, HUMAN][i % 4]),
                name: format!("miasto-{i}"),
                position,
                is_capital: false,
                population: 3 + (i as u32 % 9),
                culture: 0,
            });
        }
    }
    let layers: [&[&str]; 8] = [
        &["farma"],
        &["farma", "droga"],
        &["droga"],
        &["kopalnia_miedzi"],
        &["tartak"],
        &["droga", "droga_brukowana"],
        &["irygacja"],
        &["farma", "irygacja", "droga"],
    ];
    let improved = |position: PositionDto, i: usize| {
        let shape = i % 3;
        PlayableHexImprovement {
            position,
            // Trzy ksztalty wpisu: same warstwy, warstwy + pole `ulepszenie`, samo pole.
            ulepszenie: (shape != 0).then(|| match layers[i % 8][0] {
                "kopalnia_miedzi" => "kopalnia".to_owned(),
                layer => layer.to_owned(),
            }),
            ulepszenia: (shape != 1)
                .then(|| layers[i % 8].iter().map(|l| (*l).to_owned()).collect()),
        }
    };
    let sites: Vec<PositionDto> = land
        .iter()
        .copied()
        .filter(|&p| state.cities.iter().any(|c| distance(c.position, p) <= 5))
        .collect();
    let mut entries: Vec<PlayableHexImprovement> = sites
        .iter()
        .enumerate()
        .filter(|(i, _)| i % 5 != 0)
        .map(|(i, &p)| improved(p, i))
        .collect();
    for i in 0..40 {
        entries.push(improved(entries[i * 7].position, i + 1));
    }
    state.map.improvements = entries;
    for (i, kind) in [PlayableFortKind::Fort, PlayableFortKind::Posterunek]
        .into_iter()
        .cycle()
        .take(8)
        .enumerate()
    {
        let p = land[(i + 1) * land.len() / 9];
        state.forts.push(PlayableFort {
            q: i32::from(p.x()),
            r: i32::from(p.y()),
            owner_id: PlayerId::new([AI, HUMAN, HUMAN][i % 3]),
            kind,
            contested_useless: None,
            built_at_turn: Some(1),
            seq: Some(i as i64),
        });
    }
    for i in 0..60 {
        state.units.push(PlayableUnit {
            id: UnitId::new(5000 + i as u64),
            owner_id: PlayerId::new(HUMAN),
            kind: PlayableUnitKind::Warrior,
            position: land[i * land.len() / 60],
            movement: 1_u8.into(),
            movement_max: 1_u8.into(),
            selected: false,
        });
    }
    state
}

/// `BuildMap` trzyma wspolrzedne zamiast tekstu; klucz tekstowy trafia tylko w postaci, ktora daje `hex_key`
/// (jak wlasciwosc obiektu JS), a powtorzony heks nadpisuje wartosc na pierwotnej pozycji.
#[test]
fn klucz_tekstowy_mapy_budowy_tylko_kanoniczny() {
    let at = |q, r, terrain| BuildHex::new(q, r, terrain, Overlay::Brak);
    let map = BuildMap::new(
        vec![
            at(1, 2, TerrainType::Laka),
            at(0, -3, TerrainType::Laka),
            at(1, 2, TerrainType::Gory),
            at(i32::MIN, i32::MAX, TerrainType::Laka),
        ],
        Vec::new(),
    );
    assert_eq!(map.hexes().len(), 3);
    assert_eq!(map.hexes()[0].terrain, TerrainType::Gory);
    for hex in map.hexes() {
        assert_eq!(map.hex(&hex_key(hex.q, hex.r)), Some(hex));
        assert_eq!(map.hex_at(hex.q, hex.r), Some(hex));
    }
    for key in [
        "",
        ",",
        "1",
        "1,",
        ",2",
        "01,2",
        "1,02",
        "+1,2",
        " 1,2",
        "1,2 ",
        "1,2,3",
        "-0,-3",
        "0,-03",
        "0,--3",
        "00,-3",
        "1.0,2",
        "4294967297,2",
        "2,1",
    ] {
        assert_eq!(map.hex(key), None, "{key:?}");
    }
}

/// Straznik wydajnosci bez progu czasowego: tryb budowy nie przydziela pamieci na kazdy kafel mapy. Koszt
/// sprzed R-CLAUDE-R3D-D3-WYDAJNOSC-TRYB-BUDOWY-20261223 (ok. 165 z 175 ms) to `collect_road_keys` wolane z
/// wpisem `(String, HexLike)` dla kazdego kafla, przeszukujace te wpisy liniowo; budowa takich wpisow (albo
/// klucza `"q,r"` na kafel) to co najmniej tyle przydzialow, ile kafli.
#[test]
fn tryb_budowy_nie_przydziela_pamieci_na_kazdy_kafel() {
    let v = vectors();
    let m = &list(&v["mapy"])[0];
    let state = case_state(&base_state(m), &list(&m["przypadki"])[0]);
    let tiles = state.map.tiles.len();
    assert_eq!(tiles, 168 * 120);
    let mut fog = PlayableFogSession::for_new_game(&state);
    let mut allocations = |ui: &RenderUiParams| {
        let mut count = || {
            let before = ALLOCATIONS.with(Cell::get);
            let frame = build_render_frame(&state, &mut fog, PlayerId::new(HUMAN), ui);
            std::hint::black_box(frame.expect("ramka"));
            ALLOCATIONS.with(Cell::get) - before
        };
        // Pierwsza ramka wczytuje tabele (`OnceLock`); licza sie nastepne.
        count();
        count()
    };
    let plain = allocations(&RenderUiParams::default());
    assert!(plain > 0, "licznik nie dziala");
    for key in list(&v["klucze"]).iter().map(text) {
        let extra = allocations(&ui(key)).saturating_sub(plain);
        println!("{key}: {extra} przydzialow ponad ramke bez trybu ({plain})");
        assert!(
            extra < tiles,
            "{key}: tryb budowy przydziela pamiec {extra} razy ponad ramke bez trybu przy {tiles} kaflach"
        );
    }
}

/// Zrzut calych `RenderFrame` (kazdy klucz ulepszenia, kazdy przypadek wektorow i [`late_state`]) do katalogu
/// `TRYB_ZRZUT`: porownanie dwoch wersji kodu co do bajtu (`diff -r`). Nie bramka.
#[test]
#[ignore = "zrzut do porownania wersji; wymaga TRYB_ZRZUT"]
fn zrzut_ramek_do_porownania_wersji() {
    let dir = std::path::PathBuf::from(std::env::var("TRYB_ZRZUT").expect("TRYB_ZRZUT"));
    std::fs::create_dir_all(&dir).expect("katalog");
    let v = vectors();
    let mut states: Vec<(String, PlayableState)> = Vec::new();
    for m in list(&v["mapy"]) {
        let base = base_state(m);
        for (i, case) in list(&m["przypadki"]).iter().enumerate() {
            states.push((
                format!("{}-{i}", text(&m["nazwa"])),
                case_state(&base, case),
            ));
        }
    }
    states.push(("pozna".to_owned(), late_state(&list(&v["mapy"])[0])));
    for (label, state) in &states {
        let mut fog = PlayableFogSession::for_new_game(state);
        let mut dump = |key: &str, ui: &RenderUiParams| {
            let frame = build_render_frame(state, &mut fog, PlayerId::new(HUMAN), ui);
            let json = serde_json::to_string(&frame.expect("ramka")).expect("json");
            std::fs::write(dir.join(format!("{label}-{key}.json")), json).expect("zapis");
        };
        dump("bez_trybu", &RenderUiParams::default());
        for key in list(&v["klucze"]).iter().map(text) {
            dump(key, &ui(key));
        }
    }
}

/// Pomiar kosztu (nie bramka): `cargo test --test r3d_podswietlenie_budowy -- --ignored --nocapture pomiar`.
#[test]
#[ignore = "pomiar czasu"]
fn pomiar_czasu_ramki_168x120() {
    let v = vectors();
    let m = &list(&v["mapy"])[0];
    let start = case_state(&base_state(m), &list(&m["przypadki"])[0]);
    for (name, state) in [("start", start), ("pozna gra", late_state(m))] {
        assert_eq!((state.map.width, state.map.height), (168, 120));
        let mut fog = PlayableFogSession::for_new_game(&state);
        for (label, params) in [
            ("bez trybu", RenderUiParams::default()),
            ("irygacja", ui("irygacja")),
            ("kopalnia_miedzi", ui("kopalnia_miedzi")),
            // Regula sasiedztwa: droga laczy sie z miastem albo droga na sasiednim heksie.
            ("droga", ui("droga")),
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
                "POMIAR {name} / {label}: mediana {:.2} ms, min {:.2} ms",
                ms[20], ms[0]
            );
        }
    }
}
