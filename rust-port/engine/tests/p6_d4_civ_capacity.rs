//! R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223 (pozycja 26 sekcji D4): pomiar pojemnosci klastrow.
//!
//! Dwa narzedzia w jednym pliku:
//! - `d4_capacity_measure` (#[ignore], uruchamiany w --release): dla jednego rozmiaru i jednego typu
//!   swiata liczy wszystkie 7 udzialow lądu i `D4_SEEDS` seedow (domyslnie 20, od `D4_SEED_FROM`,
//!   domyslnie 1). Parametry przez zmienne srodowiskowe: `D4_SIZE`
//!   (malenki|maly|standardowy|duzy|ogromny|superogromny), `D4_TYP` (kontynenty|wyspy),
//!   `D4_OUT` (sciezka pliku CSV, wymagana), opcjonalnie `D4_LANDS` (lista udzialow lądu po
//!   przecinku, domyslnie wszystkie 7), `D4_MARKER` (generator: 2 = CURRENT, domyslnie; 1 = FAITHFUL,
//!   uzyty w rundzie 1) oraz `D4_LIMIT_S` (limit czasu jednej generacji w sekundach, domyslnie 0 =
//!   bez limitu; po przekroczeniu wiersz ma status `LIMIT_CZASU`; z limitem jeden seed na proces).
//!   Kolumna `gen` w CSV zapisuje marker generatora danej komorki.
//! - `d4_capacity_control_cells` (bez #[ignore]): odtwarza wybrane komorki z zapisanych danych
//!   w `tests/p6_d4_civ_capacity_data/` i czerwienieje, gdy wynik generatora albo rozmieszczenia
//!   klastrow nie zgadza sie z zapisem. Marker generatora kazdej komorki brany jest z kolumny `gen`
//!   (lista komorek: w ciele testu). Dane Malenkiego i Malego: gen 2 (CURRENT); Standardowy: gen 1 (FAITHFUL).
//!
//! Pomiar uzywa prawdziwego generatora sesji (`session_generated_map(&params, marker)` z
//! `playable_map_gen.rs`; marker domyslnie CURRENT, FAITHFUL tylko dla danych rundy 1, Standardowy)
//! i prawdziwego rozmieszczania klastrow portu: `build_cluster_spawn_plan`
//! (`cluster_compute.rs`) oraz `build_cluster_start_plan` (`start_position.rs`), z tymi samymi
//! krokami co `build_session_cluster_start_plan` (`playable_map_gen.rs`): przesuniecie id AI,
//! sprawdzenie klastra gracza i przejezdnosci startu. Filtr miast odtwarza `session_can_found`
//! (kopia `check_can_found`) w kolejnosci `found_first_city`: stolica gracza, rywale tego samego typu
//! (kandydaci `build_same_type_rival_candidate_hexes`, prog 5), potem przyjete sloty (prog 4 albo 5).
//! Liczone sa miasta faktycznie postawione przez ten filtr, nie zadane.
//!
//! Epoka: `kamien` (domyslna epoka kreatora, `defaulty.start_epoch_id`). Pula cywilizacji tej epoki
//! (`epoch_civ_type_pool`) jest zadaniem gornym liczby cywilizacji.

use std::io::Write as _;
use std::panic::{catch_unwind, AssertUnwindSafe};
use std::path::PathBuf;
use std::sync::mpsc;
use std::time::{Duration, Instant};

use civ_engine::data::civilizations::{parse_civs, CivsFile};
use civ_engine::domain::hex::HexCoord;
use civ_engine::domain::map_generator::{GeneratedMap, Terrain};
use civ_engine::domain::mapgen::cluster_compute::{
    build_cluster_spawn_plan, BuildClusterSpawnInput,
};
use civ_engine::domain::mapgen::cluster_rivals::{
    build_same_type_rival_candidate_hexes, min_dist_start_city_state,
};
use civ_engine::domain::mapgen::params::{
    civ_types_menu_for_map_label, default_player_civ_id, default_start_epoch_id,
    epoch_civ_type_pool, max_miast_panstwa, miasta_panstwa_menu_for_map_label, MenuBundle,
    StartEpochId,
};
use civ_engine::domain::playable::{PlayableGame, PlayableMap, StartGameParams};
use civ_engine::domain::playable_map_gen::{
    playable_map_from_generated, session_city_name_pools, session_generated_map, OWNER_ID_SHIFT,
    SESSION_MAP_GENERATOR_CURRENT, SESSION_MAP_GENERATOR_FAITHFUL,
};
use civ_engine::domain::start_position::{
    build_cluster_start_plan, land_hexes_from_terrain, min_city_distance, BuildClusterStartInput,
};
use civ_engine::domain::PlayerId;

/// Udzialy lądu z kreatora (`udzial_ladu.opcje_procent`), w procentach.
const LAND_PERCENTS: [u32; 7] = [80, 70, 60, 50, 40, 30, 20];

const CSV_HEADER: &str = "size,typ,land,seed,k_label,k_req,c_label,c_req,requested_typy,civs_raw,\
cs_slots_raw,civ_slots_raw,pend_raw,pend_kolizje,status,civs_placed,cs_placed,cs_min_per_civ,fits,\
gen_ms,plan_ms,blad,gen";

/// Jeden wiersz pomiaru: jeden seed, jeden udzial lądu, jedna kombinacja zadan.
#[derive(Debug, Clone, PartialEq, Eq)]
struct Row {
    size: String,
    typ: String,
    land: u32,
    seed: u32,
    k_label: &'static str,
    k_req: i64,
    c_label: &'static str,
    c_req: i64,
    /// `min(zadanie, pula roster epoki)` - liczba klastrow, ktora generator w ogole probuje postawic.
    requested_typy: i64,
    /// Klastry z miastami przed filtrem dystansow (surowy wynik `computeClusters`).
    civs_raw: i64,
    /// Sloty miast-panstw (nie-stolice) przed filtrem dystansow; powinny byc `c_req` na klaster.
    cs_slots_raw: i64,
    /// Sloty stolic obcych typow przed filtrem dystansow (bez gracza).
    civ_slots_raw: i64,
    /// Rywale tego samego typu co gracz (`pending_state_slots`) - planowane, bez filtra dystansu w starcie.
    pend_raw: i64,
    /// Rywale tego samego typu, ktorych sesja nie postawila (`rywale_na_klaster` minus postawieni):
    /// odrzuceni przez `session_can_found` (dystans 5 od juz postawionych miast) albo brak kandydata.
    pend_kolizje: i64,
    /// `BRAK_KLASTRA_GRACZA`, `START_NIEPRZEJEZDNY`, `OK`, `BLAD_*`, `PANIKA`.
    status: String,
    /// Cywilizacje po filtrze: gracz + zaakceptowane stolice obcych typow. 0 bez planu sesji.
    civs_placed: i64,
    /// Zaakceptowane miasta-panstwa (miasta niebedace stolica) po filtrze.
    cs_placed: i64,
    /// Najmniej miast-panstw wsrod postawionych cywilizacji (dolny ogon).
    cs_min_per_civ: i64,
    /// Czy wszystkie zadania zmiescily sie: `civs_placed == requested_typy` i `cs_min_per_civ >= c_req`.
    fits: bool,
    gen_ms: u128,
    plan_ms: u128,
    blad: String,
    /// Marker generatora sesji (`SESSION_MAP_GENERATOR_*`), ktorym powstala mapa tego wiersza.
    gen: u8,
}

impl Row {
    fn csv_line(&self) -> String {
        format!(
            "{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{}",
            self.size,
            self.typ,
            self.land,
            self.seed,
            self.k_label,
            self.k_req,
            self.c_label,
            self.c_req,
            self.requested_typy,
            self.civs_raw,
            self.cs_slots_raw,
            self.civ_slots_raw,
            self.pend_raw,
            self.pend_kolizje,
            self.status,
            self.civs_placed,
            self.cs_placed,
            self.cs_min_per_civ,
            u8::from(self.fits),
            self.gen_ms,
            self.plan_ms,
            self.blad,
            self.gen,
        )
    }
}

/// Jedna kombinacja zadan (cywilizacje, miasta-panstwa na klaster).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct Combo {
    k_label: &'static str,
    k: i64,
    c_label: &'static str,
    c: i64,
}

/// Wynik jednego uruchomienia rozmieszczania klastrow (przed zlozeniem wiersza).
#[derive(Debug, Default, Clone, PartialEq, Eq)]
struct Outcome {
    requested_typy: i64,
    civs_raw: i64,
    cs_slots_raw: i64,
    civ_slots_raw: i64,
    pend_raw: i64,
    pend_kolizje: i64,
    status: String,
    civs_placed: i64,
    cs_placed: i64,
    cs_min_per_civ: i64,
    blad: String,
}

fn size_label_of(key: &str) -> Option<&'static str> {
    match key {
        "malenki" => Some("Malenki"),
        "maly" => Some("Mały"),
        "standardowy" => Some("Standardowy"),
        "duzy" => Some("Duży"),
        "ogromny" => Some("Ogromny"),
        "superogromny" => Some("Super Huge"),
        _ => None,
    }
}

/// Wartosci z menu kreatora: `(min, domyslna, max)`; domyslna z `domyslny` (indeks) jak w webie.
fn menu_values(menu: &MenuBundle) -> (i64, i64, i64) {
    assert_eq!(
        menu.opts.len(),
        3,
        "menu kreatora ma trzy opcje: min, domyslna, max"
    );
    let v: Vec<i64> = menu
        .opts
        .iter()
        .map(|o| o.parse::<i64>().expect("opcja menu jest liczba"))
        .collect();
    (v[0], v[menu.domyslny], v[2])
}

/// Poziomy zadan z kreatora dla rozmiaru (epoka domyslna, bez ograniczenia rosterem - roster
/// ogranicza generator sam, a jego wynik trafia do `requested_typy`).
struct WizardLevels {
    civ_min: i64,
    civ_def: i64,
    civ_max: i64,
    cs_min: i64,
    cs_def: i64,
    cs_max: i64,
    pool: i64,
    sufit: i64,
}

fn wizard_levels(size: &str) -> WizardLevels {
    let civ = civ_types_menu_for_map_label(size, Some(default_start_epoch_id()), None);
    let (civ_min, civ_def, civ_max) = menu_values(&civ);
    let cs = miasta_panstwa_menu_for_map_label(size);
    let (cs_min, cs_def, cs_max) = menu_values(&cs);
    WizardLevels {
        civ_min,
        civ_def,
        civ_max,
        cs_min,
        cs_def,
        cs_max,
        pool: epoch_civ_type_pool(StartEpochId::Kamien),
        sufit: max_miast_panstwa(),
    }
}

fn push_unique(out: &mut Vec<Combo>, combo: Combo) {
    if !out.iter().any(|c| c.k == combo.k && c.c == combo.c) {
        out.push(combo);
    }
}

/// Etykiety liczby cywilizacji `k0..k15` (pula epoki kamien = 8, brąz/żelazo do 15).
const K_LABELS: [&str; 16] = [
    "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k7", "k8", "k9", "k10", "k11", "k12", "k13", "k14",
    "k15",
];

/// Etykiety miast-panstw na klaster `c0..c9` (sufit kreatora = 9).
const C_LABELS: [&str; 10] = ["c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9"];

fn k_label(k: i64) -> &'static str {
    K_LABELS[usize::try_from(k).expect("k >= 0")]
}

fn c_label(c: i64) -> &'static str {
    C_LABELS[usize::try_from(c).expect("c >= 0")]
}

/// Zestaw kombinacji dla rozmiaru (epoka kamien):
/// (a) pelna krzywa liczby cywilizacji `2..=pula` przy 0, minimum i domyslnej liczbie miast-panstw;
/// (b) minimum i domyslna liczba cywilizacji przy kazdej liczbie miast-panstw `1..=sufit`
///     (maksimum miast-panstw na cywilizacje);
/// (c) maksimum kreatora razem (cywilizacje i miasta-panstwa).
fn combos_for(size: &str) -> Vec<Combo> {
    let w = wizard_levels(size);
    let mut out = Vec::new();
    for k in 2..=w.pool {
        for c in [0, w.cs_min, w.cs_def] {
            push_unique(
                &mut out,
                Combo {
                    k_label: k_label(k),
                    k,
                    c_label: c_label(c),
                    c,
                },
            );
        }
    }
    for k in [w.civ_min, w.civ_def] {
        for c in 1..=w.sufit {
            push_unique(
                &mut out,
                Combo {
                    k_label: k_label(k),
                    k,
                    c_label: c_label(c),
                    c,
                },
            );
        }
    }
    push_unique(
        &mut out,
        Combo {
            k_label: k_label(w.civ_max),
            k: w.civ_max,
            c_label: c_label(w.cs_max),
            c: w.cs_max,
        },
    );
    out
}

/// Przejezdnosc heksu w mapie sesji (kopia `tile_at` + `tile.passable` z `playable_map_gen.rs`).
fn tile_passable(map: &PlayableMap, q: i32, r: i32) -> bool {
    let (Ok(q), Ok(r)) = (usize::try_from(q), usize::try_from(r)) else {
        return false;
    };
    if q >= usize::from(map.width) || r >= usize::from(map.height) {
        return false;
    }
    map.tiles
        .get(r * usize::from(map.width) + q)
        .is_some_and(|t| t.passable)
}

fn shifted(id: PlayerId) -> PlayerId {
    PlayerId::new(id.get() + OWNER_ID_SHIFT)
}

/// Kopia `PlayableSession::check_can_found` (playable/first_city.rs:177-216) dla miasta zakladanego
/// po stolicy gracza, bez `cluster_start_slot`: poza mapa, morze, gory, potem dystans do juz
/// postawionych miast. Prog: `min_dist_start_city_state()` (5), gdy zaklada miasto-panstwo albo
/// istniejace miasto nalezy do miasta-panstwa planu; w pozostalych przypadkach `min_city_distance()` (4).
/// `placed`: heks i czy wlasciciel tego miasta jest miastem-panstwem planu.
fn session_can_found(
    generated: &GeneratedMap,
    placed: &[(HexCoord, bool)],
    hex: HexCoord,
    founding_city_state: bool,
) -> bool {
    let (Ok(q), Ok(r)) = (u32::try_from(hex.q), u32::try_from(hex.r)) else {
        return false;
    };
    let Some(tile) = generated.tile(q, r) else {
        return false;
    };
    if tile.terrain.is_water() || tile.terrain == Terrain::Mountains {
        return false;
    }
    let normal = i64::from(min_city_distance());
    let city_state = min_dist_start_city_state();
    placed.iter().all(|(other, other_is_city_state)| {
        let min_dist = if founding_city_state || *other_is_city_state {
            city_state
        } else {
            normal
        };
        i64::from(hex.distance(*other)) >= min_dist
    })
}

/// Jedno rozmieszczenie klastrow z filtrami sesji dla jednej kombinacji zadan.
fn measure_combo(
    generated: &GeneratedMap,
    map: &PlayableMap,
    civs: &CivsFile,
    seed: u32,
    combo: Combo,
) -> Outcome {
    let player = default_player_civ_id();
    let epoch = default_start_epoch_id();
    let pools = session_city_name_pools();
    let input = BuildClusterSpawnInput {
        map: generated,
        civs,
        seed,
        player_typ: player,
        rywale_na_klaster: combo.c,
        aktywne_typy: Some(combo.k),
        start_epoch_id: Some(epoch),
        city_names_pools: Some(pools),
        preferred_civ_ids: None,
    };
    let spawn = match build_cluster_spawn_plan(&input) {
        Ok(plan) => plan,
        Err(err) => {
            return Outcome {
                status: "BLAD_KLASTROW".to_owned(),
                blad: sanitize(&err.to_string()),
                ..Outcome::default()
            }
        }
    };
    let placement = &spawn.placement;
    let mut out = Outcome {
        requested_typy: placement.requested_typy,
        civs_raw: placement
            .klastry
            .iter()
            .filter(|k| !k.miasta.is_empty())
            .count() as i64,
        cs_slots_raw: spawn
            .slots
            .iter()
            .filter(|s| s.is_cluster_capital != Some(true))
            .count() as i64,
        civ_slots_raw: spawn
            .slots
            .iter()
            .filter(|s| s.is_cluster_capital == Some(true))
            .count() as i64,
        ..Outcome::default()
    };
    let player_missing = placement
        .klastry
        .get(placement.player_typ_index)
        .is_none_or(|k| k.miasta.is_empty());
    let start = spawn.player_start_hex;
    if player_missing {
        out.status = "BRAK_KLASTRA_GRACZA".to_owned();
        return out;
    }
    if !tile_passable(map, start.q, start.r) {
        out.status = "START_NIEPRZEJEZDNY".to_owned();
        return out;
    }

    // Kopia kroku `build_session_cluster_start_plan` (przesuniecie id AI o OWNER_ID_SHIFT).
    let mut start_spawn = spawn.to_start_plan();
    for slot in &mut start_spawn.slots {
        slot.owner_id = shifted(slot.owner_id);
    }
    for group in &mut start_spawn.foreign_type_clusters {
        for owner in &mut group.owner_ids {
            *owner = shifted(*owner);
        }
    }
    for owner in &mut start_spawn.cluster_capital_owner_ids {
        *owner = shifted(*owner);
    }
    for owner in &mut start_spawn.pending_same_type_rival_owner_ids {
        *owner = shifted(*owner);
    }
    let land = land_hexes_from_terrain(
        generated
            .tiles
            .iter()
            .map(|tile| (HexCoord::new(tile.coord.q, tile.coord.r), tile.terrain)),
    );
    let start_input = BuildClusterStartInput {
        seed,
        player_civ_id: player,
        second_human_civ_id: None,
        human_distance_mode: None,
        second_human_owner_id: None,
    };
    let start_plan = match build_cluster_start_plan(&start_input, &start_spawn, &land, None) {
        Ok(plan) => plan,
        Err(err) => {
            out.status = "BLAD_START".to_owned();
            out.blad = sanitize(&format!("{err:?}"));
            return out;
        }
    };

    // Filtr sesji w kolejnosci `found_first_city` (first_city.rs:105-141): stolica gracza, potem
    // rywale tego samego typu (`spawn_pending_same_type_rivals`), potem zaakceptowane sloty
    // (`spawn_pending_foreign_clusters`). Kazde miasto przechodzi `session_can_found` wzgledem juz
    // postawionych miast. Zaakceptowane przez plan sloty to dopiero kandydaci sesji.
    // Miasta-panstwa planu: `ctx.start_city_state_owners` (first_city.rs:116-121) = uproszczona
    // dyplomacja + kopie typu z planu, liczone przed rywalami, wiec rywale tam nie wchodza.
    let cs_owners: Vec<PlayerId> = start_plan
        .simplified_diplomacy_owners
        .iter()
        .chain(start_plan.typ_city_copy_owners.iter())
        .copied()
        .collect();
    let mut placed: Vec<(HexCoord, bool)> = vec![(start_plan.player_start_hex, false)];
    // Rywale: sesja bierze `plan.pending_same_type_rivals` jako liczbe, kandydatow z
    // `build_same_type_rival_candidate_hexes` (plan `pending_same_type_rival_hexes` jest czyszczony)
    // i zaklada miasto tylko przy `check_can_found(.., true, false)`.
    let rivals_target = i64::from(start_plan.pending_same_type_rivals);
    let rival_candidates = build_same_type_rival_candidate_hexes(
        generated,
        start_plan.player_start_hex,
        rivals_target,
        seed,
    );
    let mut rivals_placed = 0_i64;
    for hex in rival_candidates {
        if rivals_placed >= rivals_target {
            break;
        }
        if session_can_found(generated, &placed, hex, true) {
            placed.push((hex, false));
            rivals_placed += 1;
        }
    }
    // Cywilizacje: gracz (zawsze, skoro plan istnieje) + przyjete stolice obcych typow.
    // Miasta-panstwa: kazdy przyjety slot niebedacy stolica klastra. Rywale gracza ida do licznika
    // gracza. Typ = jeden klaster = jedna cywilizacja, wiec liczniki miast-panstw sa po typie.
    let accepted: Vec<PlayerId> = start_plan
        .spawn_cities
        .iter()
        .map(|(_, owner, _)| *owner)
        .collect();
    let mut civ_typs: Vec<String> = vec![player.to_owned()];
    let mut civs_placed = 1_i64;
    let mut cs_placed = rivals_placed;
    let mut cs_by_typ: Vec<(String, i64)> = vec![(player.to_owned(), rivals_placed)];
    // Kolejnosc slotow = kolejnosc `spawn_cities` (obie z tej samej petli planu).
    for slot in &start_spawn.slots {
        if !accepted.contains(&slot.owner_id) {
            continue;
        }
        let owner_is_cs = cs_owners.contains(&slot.owner_id);
        if !session_can_found(generated, &placed, slot.hex, owner_is_cs) {
            continue;
        }
        placed.push((slot.hex, owner_is_cs));
        if slot.is_cluster_capital == Some(true) {
            civs_placed += 1;
            civ_typs.push(slot.typ.clone());
        } else {
            cs_placed += 1;
            match cs_by_typ.iter_mut().find(|(t, _)| *t == slot.typ) {
                Some((_, n)) => *n += 1,
                None => cs_by_typ.push((slot.typ.clone(), 1)),
            }
        }
    }
    let cs_of = |typ: &str| {
        cs_by_typ
            .iter()
            .find(|(t, _)| t == typ)
            .map_or(0, |(_, n)| *n)
    };
    let cs_min = civ_typs.iter().map(|typ| cs_of(typ)).min().unwrap_or(0);
    out.pend_raw = spawn.pending_same_type_rival_hexes.len() as i64;
    out.pend_kolizje = rivals_target - rivals_placed;
    out.status = "OK".to_owned();
    out.civs_placed = civs_placed;
    out.cs_placed = cs_placed;
    out.cs_min_per_civ = cs_min;
    out
}

fn sanitize(text: &str) -> String {
    text.chars()
        .map(|c| {
            if c == ',' || c == '\n' || c == '\r' {
                ';'
            } else {
                c
            }
        })
        .collect()
}

/// Parametry sesji dla jednej mapy: rozmiar, typ swiata, seed i udzial lądu jawny (`custom`), tak jak
/// kreator po zmianie suwaka. Liczniki cywilizacji i miast-panstw = domyslne z kreatora dla rozmiaru:
/// generator uzywa ich tylko do wiosek (`pass_villages`), a mapa z `GeneratedMap` od nich nie zalezy
/// (dowod w raporcie rundy 2). Kombinacje zadan ida osobno do rozmieszczenia klastrow.
fn measure_params(size: &str, typ: &str, land: u32, seed: u32) -> StartGameParams {
    let w = wizard_levels(size);
    let mut params = StartGameParams {
        map_size: size.to_owned(),
        world_type_id: typ.to_owned(),
        seed,
        civ_types_count: u16::try_from(w.civ_def).expect("civ_def >= 0"),
        city_states_count: u16::try_from(w.cs_def).expect("cs_def >= 0"),
        land_fraction_percent: u8::try_from(land).expect("land <= 100"),
        ..StartGameParams::default()
    };
    params.advanced.land_fraction_custom = true;
    params
}

/// Generacja mapy sesji z markerem `marker` (`SESSION_MAP_GENERATOR_*`). Z `limit` generacja idzie
/// w osobnym watku; po przekroczeniu limitu zwraca `Err(None)` (watek zostaje, proces konczy
/// test i zamyka go razem z procesem; pomiar jest jednym seedem na proces).
fn generate_for(
    params: StartGameParams,
    marker: u8,
    limit: Option<Duration>,
) -> Result<GeneratedMap, Option<String>> {
    let Some(limit) = limit else {
        return session_generated_map(&params, marker)
            .map_err(|err| Some(format!("BLAD_GENERATORA:{err:?}")));
    };
    let (tx, rx) = mpsc::channel();
    std::thread::spawn(move || {
        // Wynik nieistotny po zamknieciu kanalu (limit minal); blad wysylki ignorujemy.
        let _ = tx.send(session_generated_map(&params, marker));
    });
    match rx.recv_timeout(limit) {
        Ok(Ok(generated)) => Ok(generated),
        Ok(Err(err)) => Err(Some(format!("BLAD_GENERATORA:{err:?}"))),
        Err(_) => Err(None),
    }
}

/// Wszystkie wiersze dla jednego rozmiaru, typu swiata, udzialu lądu i seeda.
/// `limit`: limit czasu generacji mapy (`None` = bez limitu). Po przekroczeniu wiersze dostaja
/// status `LIMIT_CZASU` (bez wynikow rozmieszczenia), a `gen_ms` = limit.
fn rows_for_seed(
    size: &str,
    typ: &str,
    land: u32,
    seed: u32,
    combos: &[Combo],
    marker: u8,
    limit: Option<Duration>,
) -> Vec<Row> {
    let civs = parse_civs().expect("civs.json musi sie parsowac");
    let t_gen = Instant::now();
    let generated = generate_for(measure_params(size, typ, land, seed), marker, limit);
    let gen_ms = t_gen.elapsed().as_millis();
    let (generated, map) = match generated {
        Ok(generated) => match playable_map_from_generated(&generated) {
            Ok(map) => (generated, map),
            Err(err) => {
                return error_rows(
                    size,
                    typ,
                    land,
                    seed,
                    combos,
                    gen_ms,
                    marker,
                    &format!("BLAD_MAPY:{err:?}"),
                )
            }
        },
        Err(Some(blad)) => return error_rows(size, typ, land, seed, combos, gen_ms, marker, &blad),
        Err(None) => {
            let blad = "LIMIT_CZASU:generacja przekroczyla limit";
            let limit_ms = limit.map_or(0, |l| l.as_millis());
            return error_rows(size, typ, land, seed, combos, limit_ms, marker, blad);
        }
    };
    combos
        .iter()
        .map(|combo| {
            let t_plan = Instant::now();
            let result = catch_unwind(AssertUnwindSafe(|| {
                measure_combo(&generated, &map, &civs, seed, *combo)
            }));
            let plan_ms = t_plan.elapsed().as_millis();
            let outcome = result.unwrap_or_else(|_| Outcome {
                status: "PANIKA".to_owned(),
                blad: "panika w rozmieszczeniu klastrow (patrz stderr)".to_owned(),
                ..Outcome::default()
            });
            make_row(
                size, typ, land, seed, *combo, outcome, gen_ms, plan_ms, marker,
            )
        })
        .collect()
}

/// Wiersze bez wynikow rozmieszczenia (blad generatora, limit czasu). `blad` zaczyna sie od statusu
/// (przed dwukropkiem); status `LIMIT_CZASU` jest wykluczany z rozkladow w agregacie.
#[allow(clippy::too_many_arguments)]
fn error_rows(
    size: &str,
    typ: &str,
    land: u32,
    seed: u32,
    combos: &[Combo],
    gen_ms: u128,
    marker: u8,
    blad: &str,
) -> Vec<Row> {
    combos
        .iter()
        .map(|combo| {
            let outcome = Outcome {
                status: blad.split(':').next().unwrap_or("BLAD").to_owned(),
                blad: sanitize(blad),
                ..Outcome::default()
            };
            make_row(size, typ, land, seed, *combo, outcome, gen_ms, 0, marker)
        })
        .collect()
}

#[allow(clippy::too_many_arguments)]
fn make_row(
    size: &str,
    typ: &str,
    land: u32,
    seed: u32,
    combo: Combo,
    o: Outcome,
    gen_ms: u128,
    plan_ms: u128,
    marker: u8,
) -> Row {
    let fits = o.status == "OK" && o.civs_placed == o.requested_typy && o.cs_min_per_civ >= combo.c;
    Row {
        size: size.to_owned(),
        typ: typ.to_owned(),
        land,
        seed,
        k_label: combo.k_label,
        k_req: combo.k,
        c_label: combo.c_label,
        c_req: combo.c,
        requested_typy: o.requested_typy,
        civs_raw: o.civs_raw,
        cs_slots_raw: o.cs_slots_raw,
        civ_slots_raw: o.civ_slots_raw,
        pend_raw: o.pend_raw,
        pend_kolizje: o.pend_kolizje,
        status: o.status,
        civs_placed: o.civs_placed,
        cs_placed: o.cs_placed,
        cs_min_per_civ: o.cs_min_per_civ,
        fits,
        gen_ms,
        plan_ms,
        blad: o.blad,
        gen: marker,
    }
}

fn env_or(key: &str, default: &str) -> String {
    std::env::var(key).unwrap_or_else(|_| default.to_owned())
}

/// Pomiar: jeden rozmiar x jeden typ swiata x 7 udzialow lądu x `D4_SEEDS` seedow.
#[test]
#[ignore = "pomiar D4 (macierz cywilizacji): uruchamiac w --release, parametry w D4_* i D4_OUT"]
fn d4_capacity_measure() {
    let size_key = env_or("D4_SIZE", "malenki");
    let size = size_label_of(&size_key).expect("D4_SIZE: nieznany rozmiar");
    let typ = env_or("D4_TYP", "kontynenty");
    let seeds: u32 = env_or("D4_SEEDS", "20").parse().expect("D4_SEEDS: liczba");
    let seed_from: u32 = env_or("D4_SEED_FROM", "1")
        .parse()
        .expect("D4_SEED_FROM: liczba");
    let marker: u8 = env_or("D4_MARKER", &SESSION_MAP_GENERATOR_CURRENT.to_string())
        .parse()
        .expect("D4_MARKER: 1 (FAITHFUL) albo 2 (CURRENT)");
    assert!(
        marker == SESSION_MAP_GENERATOR_FAITHFUL || marker == SESSION_MAP_GENERATOR_CURRENT,
        "D4_MARKER: dozwolone 1 albo 2"
    );
    let limit_s: u64 = env_or("D4_LIMIT_S", "0")
        .parse()
        .expect("D4_LIMIT_S: liczba sekund");
    let limit = (limit_s > 0).then(|| Duration::from_secs(limit_s));
    if limit.is_some() {
        assert_eq!(
            seeds, 1,
            "z D4_LIMIT_S jeden seed na proces (watek generacji)"
        );
    }
    let out_path = PathBuf::from(std::env::var("D4_OUT").expect("D4_OUT: sciezka pliku CSV"));
    let combos = combos_for(size);
    let lands: Vec<u32> = match std::env::var("D4_LANDS") {
        Ok(list) => list
            .split(',')
            .map(|t| t.trim().parse().expect("D4_LANDS: liczby procentow"))
            .collect(),
        Err(_) => LAND_PERCENTS.to_vec(),
    };
    if let Some(parent) = out_path.parent() {
        std::fs::create_dir_all(parent).expect("katalog wyjscia");
    }
    // Zapis przyrostowy: kazdy seed dopisuje swoje wiersze od razu, zeby przerwany przebieg
    // nie tracil calej czesci.
    let mut out = std::fs::File::create(&out_path).expect("plik wyjscia");
    writeln!(out, "{CSV_HEADER}").expect("zapis naglowka");
    for land in lands {
        for seed in seed_from..seed_from + seeds {
            let t = Instant::now();
            for row in rows_for_seed(size, &typ, land, seed, &combos, marker, limit) {
                writeln!(out, "{}", row.csv_line()).expect("zapis wiersza");
            }
            out.flush().expect("flush");
            eprintln!(
                "d4: {size_key}/{typ} land={land} seed={seed} gen={marker} czas_seeda_s={:.1}",
                t.elapsed().as_secs_f64()
            );
        }
    }
}

/// Czas jednej mapy kazdego rozmiaru (sam generator, bez rozmieszczania): probka jednego seeda.
#[test]
#[ignore = "pomiar czasu generatora D4: uruchamiac w --release"]
fn d4_capacity_map_time() {
    let size_key = env_or("D4_SIZE", "malenki");
    let size = size_label_of(&size_key).expect("D4_SIZE: nieznany rozmiar");
    let typ = env_or("D4_TYP", "kontynenty");
    let land: u32 = env_or("D4_LAND", "30").parse().expect("D4_LAND: procent");
    let seed: u32 = env_or("D4_SEED", "1").parse().expect("D4_SEED: liczba");
    let marker: u8 = env_or("D4_MARKER", &SESSION_MAP_GENERATOR_CURRENT.to_string())
        .parse()
        .expect("D4_MARKER: 1 albo 2");
    let t = Instant::now();
    let result = session_generated_map(&measure_params(size, &typ, land, seed), marker);
    let ms = t.elapsed().as_millis();
    assert!(result.is_ok(), "generator zwrocil blad");
    eprintln!("d4-czas: {size_key} {typ} land={land} seed={seed} gen={marker} generacja_ms={ms}");
}

/// Dowod dla pomiaru: liczniki cywilizacji i miast-panstw (`civ_types_count`, `city_states_count`)
/// nie zmieniaja mapy generatora (sa tylko wejsciem wiosek), wiec mapa liczona raz na seed jest
/// ta sama dla kazdej kombinacji zadan. Zakres dowodu pomiarowego: Malenki, 30%, seedy 1-3, oba typy.
/// Inne rozmiary i udzialy tym testem nie sa sprawdzane; dla nich wniosek opiera sie na kodzie
/// (`pass_villages` w generate.rs, liczniki tylko dla wiosek; wioski osobno w `GeneratedWorld`).
#[test]
#[ignore = "dowod D4: uruchamiac w --release"]
fn d4_capacity_counts_do_not_change_map() {
    for typ in ["kontynenty", "wyspy"] {
        for seed in 1..=3_u32 {
            let base = measure_params("Malenki", typ, 30, seed);
            let mut low = base.clone();
            low.civ_types_count = 2;
            low.city_states_count = 0;
            let mut high = base.clone();
            high.civ_types_count = 8;
            high.city_states_count = 9;
            let maps: Vec<GeneratedMap> = [base, low, high]
                .into_iter()
                .map(|p| {
                    session_generated_map(&p, SESSION_MAP_GENERATOR_CURRENT)
                        .expect("generator CURRENT")
                })
                .collect();
            for other in &maps[1..] {
                assert_eq!(maps[0].tiles.len(), other.tiles.len(), "rozmiar mapy");
                for (a, b) in maps[0].tiles.iter().zip(other.tiles.iter()) {
                    assert_eq!(
                        (a.coord.q, a.coord.r, a.terrain, a.forest),
                        (b.coord.q, b.coord.r, b.terrain, b.forest),
                        "kafelek rozni sie przy innych licznikach: {typ} seed={seed}"
                    );
                }
            }
            eprintln!("d4-dowod: {typ} seed={seed} mapa niezalezna od licznikow");
        }
    }
}

/// Poziomy kreatora zapisane w kodzie pomiaru musza zgadzac sie z menu portu (ochrona przed
/// cicha zmiana tabel z `e-start-params.json` / `mapgen-nowa-gra.json`).
#[test]
fn d4_capacity_wizard_levels_match_table() {
    let w = wizard_levels("Malenki");
    assert_eq!((w.civ_min, w.civ_def, w.civ_max), (2, 3, 5));
    assert_eq!((w.cs_min, w.cs_def, w.cs_max), (3, 4, 5));
    let w = wizard_levels("Mały");
    assert_eq!((w.civ_min, w.civ_def, w.civ_max), (3, 4, 6));
    assert_eq!((w.cs_min, w.cs_def, w.cs_max), (4, 5, 6));
    let w = wizard_levels("Standardowy");
    assert_eq!((w.civ_min, w.civ_def, w.civ_max), (4, 5, 7));
    assert_eq!((w.cs_min, w.cs_def, w.cs_max), (5, 6, 7));
    assert_eq!(w.pool, 8, "pula cywilizacji epoki kamien");
    assert_eq!(w.sufit, 9, "sufit miast-panstw");
}

/// Test kontrolny: odtwarza wybrane komorki z zapisanych danych i porownuje pole po polu
/// (bez czasow generacji i rozmieszczenia). Zmiana generatora, rozmieszczania albo danych CSV
/// czerwieni ten test. Komorki (wszystkie gen 2, CURRENT): Malenki kontynenty 30%, Malenki wyspy 20%
/// i Malenki wyspy 80%, seedy 1-2.
#[test]
fn d4_capacity_control_cells() {
    const COMPARED: [&str; 12] = [
        "requested_typy",
        "civs_raw",
        "cs_slots_raw",
        "civ_slots_raw",
        "pend_raw",
        "pend_kolizje",
        "status",
        "civs_placed",
        "cs_placed",
        "cs_min_per_civ",
        "fits",
        "blad",
    ];
    let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/p6_d4_civ_capacity_data");
    let cells = [
        ("Malenki", "malenki", "kontynenty", 30_u32),
        ("Malenki", "malenki", "wyspy", 20_u32),
        ("Malenki", "malenki", "wyspy", 80_u32),
    ];
    for (size, key, typ, land) in cells {
        let path = dir.join(format!("{key}-{typ}.csv"));
        let stored = std::fs::read_to_string(&path)
            .unwrap_or_else(|e| panic!("brak danych {}: {e}", path.display()));
        let mut lines = stored.lines();
        let header: Vec<&str> = lines.next().expect("naglowek CSV").split(',').collect();
        let col = |name: &str| {
            header
                .iter()
                .position(|h| *h == name)
                .unwrap_or_else(|| panic!("brak kolumny {name} w {}", path.display()))
        };
        let key_cols: Vec<usize> = [
            "size", "typ", "land", "seed", "k_label", "k_req", "c_label", "c_req",
        ]
        .iter()
        .map(|n| col(n))
        .collect();
        let value_cols: Vec<usize> = COMPARED.iter().map(|n| col(n)).collect();
        let body: Vec<Vec<&str>> = lines.map(|l| l.split(',').collect()).collect();
        // Marker generatora zapisany w danych (kolumna `gen`) dla tej komorki.
        let gen_col = col("gen");
        let land_col = col("land");
        let cell_marker: u8 = body
            .iter()
            .find(|f| f.len() == header.len() && f[land_col] == land.to_string())
            .unwrap_or_else(|| panic!("brak wierszy komorki {size}/{typ}/{land}"))[gen_col]
            .parse()
            .expect("kolumna gen: 1 albo 2");
        let combos = combos_for(size);
        for seed in 1..=2_u32 {
            for row in rows_for_seed(size, typ, land, seed, &combos, cell_marker, None) {
                let key_vals = [
                    row.size.clone(),
                    row.typ.clone(),
                    row.land.to_string(),
                    row.seed.to_string(),
                    row.k_label.to_owned(),
                    row.k_req.to_string(),
                    row.c_label.to_owned(),
                    row.c_req.to_string(),
                ];
                let stored_row = body
                    .iter()
                    .find(|f| {
                        f.len() == header.len()
                            && key_cols
                                .iter()
                                .zip(key_vals.iter())
                                .all(|(&c, v)| f[c] == v.as_str())
                    })
                    .unwrap_or_else(|| panic!("brak wiersza w danych: {}", key_vals.join(",")));
                let fresh = [
                    row.requested_typy.to_string(),
                    row.civs_raw.to_string(),
                    row.cs_slots_raw.to_string(),
                    row.civ_slots_raw.to_string(),
                    row.pend_raw.to_string(),
                    row.pend_kolizje.to_string(),
                    row.status.clone(),
                    row.civs_placed.to_string(),
                    row.cs_placed.to_string(),
                    row.cs_min_per_civ.to_string(),
                    u8::from(row.fits).to_string(),
                    row.blad.clone(),
                ];
                for (i, &c) in value_cols.iter().enumerate() {
                    assert_eq!(
                        stored_row[c],
                        fresh[i],
                        "rozjazd {} w komorce {}",
                        COMPARED[i],
                        key_vals.join(",")
                    );
                }
            }
        }
    }
}

/// Walidacja emulacji filtra: prawdziwa sesja (`PlayableGame::new` + `found_first_city`) dla tych samych
/// parametrow co pomiar, jeden kombinacja (`D4_K`, `D4_C`). Wypisuje wiersze `sesja,...` z liczba
/// cywilizacji (gracz + stolice obcych typow) i miast-panstw (miasta niebedace stolica ani graczem,
/// w tym rywale). Porownywane z wierszami pomiaru dla tej samej komorki (`D4_SIZE`, `D4_TYP`, `D4_LAND`,
/// `D4_SEED_FROM`, `D4_SEEDS`). Wolny: jedna sesja to generacja mapy dwa razy.
#[test]
#[ignore = "walidacja D4: prawdziwa sesja dla wybranych seedow, uruchamiac w --release"]
fn d4_capacity_session_check() {
    let size_key = env_or("D4_SIZE", "malenki");
    let size = size_label_of(&size_key).expect("D4_SIZE: nieznany rozmiar");
    let typ = env_or("D4_TYP", "kontynenty");
    let land: u32 = env_or("D4_LAND", "50").parse().expect("D4_LAND: procent");
    let seed_from: u32 = env_or("D4_SEED_FROM", "1").parse().expect("D4_SEED_FROM");
    let seeds: u32 = env_or("D4_SEEDS", "1").parse().expect("D4_SEEDS");
    let k: u16 = env_or("D4_K", "5").parse().expect("D4_K");
    let c: u16 = env_or("D4_C", "5").parse().expect("D4_C");
    let human = PlayerId::new(1);
    for seed in seed_from..seed_from + seeds {
        let mut params = measure_params(size, &typ, land, seed);
        params.civ_types_count = k;
        params.city_states_count = c;
        let mut game = PlayableGame::new(params).expect("sesja: nowa gra");
        game.found_first_city(None).expect("sesja: pierwsze miasto");
        let cities = &game.state().cities;
        let mut capital_owners: Vec<PlayerId> = cities
            .iter()
            .filter(|city| city.is_capital && city.owner_id != human)
            .map(|city| city.owner_id)
            .collect();
        capital_owners.sort();
        capital_owners.dedup();
        let civs = 1 + capital_owners.len();
        let cs = cities
            .iter()
            .filter(|city| !city.is_capital && city.owner_id != human)
            .count();
        println!("sesja,{size_key},{typ},{land},{seed},{k},{c},{civs},{cs}");
    }
}
