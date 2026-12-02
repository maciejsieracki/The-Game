//! R-RUSTPORT-P6-K5LOOP-WIRING-A-Q1 (#369 część A, r2): PEŁNA bitwa oblężnicza AUTO sesji
//! [`SiegeBattleSession`] bajt w bajt z wykonaniem tekstu pinu `07d2fbd72` (`tests/p6_k5loop_wiring_a_gen.mjs`:
//! cały `battleScene.ts` z drzewem importów, atrapy wyłącznie renderu/DOM/audio, rzut `_singleBlow` `:8960` = LCG
//! `domain/rng.rs` z ziarnem `SessionRolls::derive`).
//!
//! Wejście sceny = `BattleOpts` po rosterach (`BattleUnit` obu stron, teren, budynki, `defCiv`, `defenderEra`) →
//! [`SiegeBattleSession::prepare_scene`]; dane statyczne = dane pinu (`pin_data.json`: `units.json`, `counters.json`,
//! `terrain-combat.json`, potrzebne pola `combat-params.json` / `miasto-params.json`), nie dane silnika z dryfem D-ADP-4.
//! Porównanie: zwycięzca, tura końca, `wallEverBreached`, liczba rzutów `_singleBlow`, dla każdej jednostki HP (bity
//! `f64`), `dead`, `routed`, `removed`. Tryby: przewijanie (`play` + `skip`) i czas rzeczywisty (klatki 16 ms).

use std::collections::BTreeMap;

use civ_engine::domain::battle_setup_terrain::WorldTerrainInput;
use civ_engine::domain::battle_setup_units::Side;
use civ_engine::domain::city_towers::UnitRow;
use civ_engine::domain::siege_battle_adapter::{
    stat_row_from_json, stat_rows_from_json, MilitiaParams,
};
use civ_engine::domain::siege_battle_adapter_body::TowerParams;
use civ_engine::domain::siege_battle_adapter_unit::{
    norm_counters, AdapterBattleUnit, StartingMoraleParams, UnitDefFallback,
};
use civ_engine::domain::siege_battle_session::{
    SceneInput, SessionData, SessionError, SessionOutcome, SessionPhase, SiegeBattleSession,
    TerrainRangeRow,
};
use civ_engine::domain::siege_tactics_blow_env::TerrainRow;
use civ_engine::domain::siege_tactics_clock::SPEED_STEPS;
use civ_engine::domain::siege_tactics_inputs_unit::ToCombatUnitOpts;
use civ_engine::domain::siege_tactics_inputs_wall::MiastoWallParamValues;
use civ_engine::domain::siege_tactics_loop::LoopWinner;
use serde_json::Value;

const VECTORS: &str = include_str!("p6_k5loop_wiring_a_pin_vectors/vectors.json");
const PIN_DATA: &str = include_str!("p6_k5loop_wiring_a_pin_vectors/pin_data.json");
const PIN: &str = "07d2fbd72f758705f8e1d59cc4968027ffbafe75";
const PIN_SHA256: &str = "3eeeb760bc0efdbb8108ac3dcf36efe5a202a8f1bec5583ede354abc0d4da34d";
const FRAME_MS: f64 = 16.0;
const MAX_FRAMES: u32 = 3_000_000;

fn f(v: &Value) -> f64 {
    v.as_f64().unwrap_or_else(|| panic!("liczba: {v}"))
}

/// Dane statyczne bitwy z danych pinu.
fn pin_session_data() -> SessionData {
    let d: Value = serde_json::from_str(PIN_DATA).unwrap();
    assert_eq!(d["pin"], PIN);
    let units = &d["units"];
    let tower_units: Vec<UnitRow> = units
        .as_array()
        .unwrap()
        .iter()
        .map(|u| serde_json::from_value(u.clone()).unwrap())
        .collect();
    let cp = &d["combatParams"];
    let mp = &d["miastoParams"];
    let opt = |v: &Value| v.as_f64();
    SessionData {
        unit_rows: stat_rows_from_json(units).unwrap(),
        tower_units,
        counters: norm_counters(&d["counters"]),
        counter_mult: f(&cp["counter_multiplier"]),
        terrain_rows: d["terrainCombat"]
            .as_array()
            .unwrap()
            .iter()
            .map(|t| TerrainRow {
                teren: t["Teren"].as_str().unwrap().to_owned(),
                bonus_obrona: t["Bonus Obrona"].as_str().map(str::to_owned),
            })
            .collect(),
        terrain_range_rows: d["terrainCombat"]
            .as_array()
            .unwrap()
            .iter()
            .map(|t| TerrainRangeRow {
                teren: t["Teren"].as_str().unwrap().to_owned(),
                delta_zasieg: t["Δ Zasięg (dystansowi)"].as_str().map(str::to_owned),
            })
            .collect(),
        river_attack_mult: f(&cp["river_attack_mult"]),
        brod_kara_obrona: f(&cp["brod"]["karaObrona"]),
        brod_bonus_brzegu: f(&cp["brod"]["bonusObronaBrzegu"]),
        fortify_obrona_proc: f(&cp["fortify_obrona_proc"]),
        no_breach_cap: cp["bez_wylomu_max_tur"].as_i64().unwrap(),
        militia: MilitiaParams::pin(),
        towers: TowerParams::pin(),
        starting_morale: StartingMoraleParams {
            wspolczynnik_proc: f(&cp["morale_przewaga_mocy"]["wspolczynnik_proc"]),
            sufit_proc: f(&cp["morale_przewaga_mocy"]["sufit_proc"]),
            epsilon_ponad_flee: f(&cp["morale_przewaga_mocy"]["epsilon_ponad_flee"]),
        },
        wall_params: MiastoWallParamValues {
            mur: opt(&mp["bonus_obrona_mur_proc"]),
            mur_kamienny: opt(&mp["bonus_obrona_mur_kamienny_proc"]),
            cytadela: opt(&mp["bonus_obrona_cytadela_proc"]),
            baszta: opt(&mp["bonus_obrona_baszta_proc"]),
            palisada: opt(&mp["bonus_obrona_palisada_proc"]),
        },
        combat_opts: ToCombatUnitOpts::default(),
        fallback: UnitDefFallback::PinRecord,
    }
}

/// `BattleUnit` z wektora (`runtimeToBattleUnit` + `rosterToBattleUnits`, `main.ts:33158-33196`, `:36887-36905`).
fn battle_unit(v: &Value, side: Side, owner_id: i64) -> AdapterBattleUnit {
    assert!(
        v["civBonusy"].as_array().unwrap().is_empty(),
        "scenariusze bez bonusów cywilizacji"
    );
    AdapterBattleUnit {
        id: v["id"].as_str().unwrap().to_owned(),
        owner_id,
        side,
        nazwa: v["nazwa"].as_str().unwrap().to_owned(),
        kategoria: v["kategoria"].as_str().unwrap().to_owned(),
        stats: stat_row_from_json(&v["stats"]).unwrap(),
        hp: f(&v["hp"]),
        max_hp: f(&v["maxHp"]),
        is_army_commander: v["isArmyCommander"].as_bool().unwrap(),
        pancerz_bonus_frac: f(&v["pancerzBonusFrac"]),
        parametry_bonus_frac: f(&v["parametryBonusFrac"]),
        veteran_bonus_frac: f(&v["veteranBonusFrac"]),
        fortified_in_field: v["fortifiedInField"].as_bool().unwrap(),
        army_hungry: v["armyHungry"].as_bool().unwrap(),
        gold_deficit: v["goldDeficit"].as_bool().unwrap(),
        army_leader_morale_bonus_frac: f(&v["armyLeaderMoraleBonusFrac"]),
        difficulty_combat_mult: f(&v["difficultyCombatMult"]),
        civ_bonusy: Vec::new(),
    }
}

/// `BattleOpts` z wektora.
fn scene_input(v: &Value) -> SceneInput {
    let inp = &v["input"];
    let side = |k: &str, s: Side, owner: i64| {
        inp[k]
            .as_array()
            .unwrap()
            .iter()
            .map(|u| battle_unit(u, s, owner))
            .collect::<Vec<_>>()
    };
    let world = &inp["worldTerrain"];
    SceneInput {
        atk: side("attacker", Side::Atk, 1),
        def: side("defender", Side::Def, 2),
        built_building_ids: inp["builtBuildingIds"]
            .as_array()
            .unwrap()
            .iter()
            .map(|b| b.as_str().unwrap().to_owned())
            .collect(),
        teren: inp["teren"].as_str().unwrap().to_owned(),
        world_terrain: if world.is_null() {
            None
        } else {
            Some(WorldTerrainInput {
                baza: world["baza"].as_str().unwrap().to_owned(),
                las: world["las"].as_bool().unwrap(),
                rzeka: world["rzeka"].as_bool().unwrap(),
            })
        },
        defender_era: inp["defenderEra"].as_f64(),
        def_civ: inp["defCiv"].as_str().map(str::to_owned),
        // `defenderCivBonusy: []`, `defenderDifficultyCombatMult` domyślnie 1 (`:2733`).
        defender_side: Some((Vec::new(), 1.0)),
        seed: u32::try_from(v["seed"].as_u64().unwrap()).unwrap(),
        battle_index: u32::try_from(v["battleIndex"].as_u64().unwrap()).unwrap(),
        ready_machines: Vec::new(),
    }
}

/// Sterownik jak generator: `play` i `skip` (przewijanie) albo klatki 16 ms (czas rzeczywisty).
fn drive(mut s: SiegeBattleSession, mode: &str) -> Result<SessionOutcome, SessionError> {
    match mode {
        "skip" => {
            s.play();
            s.skip()?;
        }
        "realtime" => {
            let mut frames = 0;
            while s.phase() != SessionPhase::Finished {
                s.step(FRAME_MS)?;
                frames += 1;
                assert!(frames < MAX_FRAMES, "bitwa bez końca");
            }
        }
        m => panic!("tryb {m}"),
    }
    s.finish()
}

fn winner_pin(w: LoopWinner) -> &'static str {
    match w {
        LoopWinner::Attacker => "atakujacy",
        LoopWinner::Defender => "obronca",
        LoopWinner::Draw => "remis",
    }
}

fn hex_bits(x: f64) -> String {
    format!("{:016x}", x.to_bits())
}

/// Różnice wyniku sesji względem wektora (pusta lista = bajt w bajt).
fn diff(v: &Value, out: &SessionOutcome) -> Vec<String> {
    let e = &v["expect"];
    let mut d = Vec::new();
    let w = winner_pin(out.winner);
    if e["winner"] != w {
        d.push(format!("zwycięzca {w} != {}", e["winner"]));
    }
    if e["roundNo"].as_i64() != Some(out.round_no) {
        d.push(format!("tura {} != {}", out.round_no, e["roundNo"]));
    }
    if e["wallEverBreached"].as_bool() != Some(out.wall_ever_breached) {
        d.push(format!(
            "wyłom {} != {}",
            out.wall_ever_breached, e["wallEverBreached"]
        ));
    }
    if e["rollsDrawn"].as_u64() != Some(out.rolls_drawn) {
        d.push(format!("rzuty {} != {}", out.rolls_drawn, e["rollsDrawn"]));
    }
    if !out.unported.is_empty() {
        d.push(format!("unported {:?}", out.unported));
    }
    let mine: BTreeMap<(String, String), _> = out
        .units
        .iter()
        .map(|u| {
            let side = if u.side == Side::Atk { "atk" } else { "def" };
            ((side.to_owned(), u.roster_id.clone()), u)
        })
        .collect();
    let exp = e["units"].as_array().unwrap();
    if exp.len() != mine.len() {
        d.push(format!("liczba jednostek {} != {}", mine.len(), exp.len()));
    }
    for u in exp {
        let key = (
            u["side"].as_str().unwrap().to_owned(),
            u["id"].as_str().unwrap().to_owned(),
        );
        let Some(m) = mine.get(&key) else {
            d.push(format!("brak jednostki {key:?}"));
            continue;
        };
        let hb = hex_bits(m.hp);
        if u["hpBits"] != hb.as_str() {
            d.push(format!("{key:?} hp {} != {}", m.hp, u["hp"]));
        }
        for (k, val) in [
            ("dead", m.dead),
            ("routed", m.routed),
            ("removed", m.removed),
        ] {
            if u[k].as_bool() != Some(val) {
                d.push(format!("{key:?} {k} {val} != {}", u[k]));
            }
        }
    }
    d
}

fn vectors() -> Value {
    let v: Value = serde_json::from_str(VECTORS).unwrap();
    assert_eq!(v["pin"], PIN);
    assert_eq!(v["pinSha256"], PIN_SHA256, "wektory z innego tekstu pinu");
    assert_eq!(f(&v["frameMs"]), FRAME_MS);
    // PIN2-PROBE-Q1 (D-PIN2-2): wektor z własnym `frameMs` (krok przewijania pinu) tylko jako bliźniak granicy klatki.
    // FRAME-QUANT-Q1 (D-FQ-2): także `_klatka4` (krok 4 ms, kolejność kroku z zegara i wieży w jednej klatce).
    for x in v["vectors"].as_array().unwrap() {
        if !x["frameMs"].is_null() {
            let n = x["name"].as_str().unwrap();
            assert!(
                (n.ends_with("_klatka1") || n.ends_with("_klatka4")) && x["mode"] == "skip",
                "frameMs poza bliźniakiem granicy klatki: {}",
                x["name"]
            );
        }
    }
    v
}

fn run_vector(v: &Value, data: &SessionData) -> Result<SessionOutcome, SessionError> {
    let mut s = SiegeBattleSession::prepare_scene(&scene_input(v), data)?;
    // PIN3-DIVERGENCE-Q1 (D-PIN3-4): wektor z własnym krokiem przewijania pinu (`frameMs`, bliźniak `_klatka1`) liczony
    // w Rust przy TYM SAMYM kroku (`speedMul = frameMs / 16`): od D-PIN3-3 Rust ma fazę kroków animacji klatki jak pin, więc
    // porównanie bliźniaka z krokiem produkcyjnym 16 ms mieszałoby dwa modele klatki.
    if let Some(ms) = v["frameMs"].as_f64() {
        s.diag_set_speed_mul(ms / FRAME_MS)?;
    }
    drive(s, v["mode"].as_str().unwrap())
}

/// PIN3-DIVERGENCE-Q1 (tylko diagnostyka): krok przewijania Rust nadpisany zmienną `WIRING_A_RUST_FF_STEP=<ms>`
/// (`speedMul = ms / 16`, [`SiegeBattleSession::diag_set_speed_mul`]) — bliźniak `WIRING_A_FF_STEP` generatora, żeby
/// porównać Rust i pin przy TYM SAMYM kroku klatki. Bez zmiennej = krok produkcyjny 16 ms.
fn diag_speed(s: &mut SiegeBattleSession) {
    if let Some(ms) = std::env::var("WIRING_A_RUST_FF_STEP")
        .ok()
        .and_then(|x| x.parse::<f64>().ok())
    {
        s.diag_set_speed_mul(ms / FRAME_MS).unwrap();
    }
}

/// FQ-SPEED-Q1: krok `SPEED_STEPS` (`battleScene.ts:2551`) dla `speedMul` kandydata generatora.
fn speed_idx_of(k: f64) -> i64 {
    let i = SPEED_STEPS
        .iter()
        .position(|&x| x == k)
        .unwrap_or_else(|| panic!("speedMul {k} poza SPEED_STEPS"));
    i64::try_from(i).unwrap()
}

/// FQ-SPEED-Q1: sterownik kandydata z prędkością (`speedMul` = `_setSpeedIdx` przed `play`, `speedAt` = zmiana w trakcie
/// bitwy czasu rzeczywistego w pierwszej klatce z `roundNo >= round`, jak generator). Bez pól = [`drive`].
fn drive_speed(
    mut s: SiegeBattleSession,
    v: &Value,
    mode: &str,
) -> Result<SessionOutcome, SessionError> {
    if let Some(k) = v["speedMul"].as_f64() {
        assert_eq!(s.set_speed_idx(speed_idx_of(k), false), k);
    }
    let Some(at) = v["speedAt"].as_object() else {
        return drive(s, mode);
    };
    assert_eq!(mode, "realtime", "speedAt tylko dla czasu rzeczywistego");
    let round = at["round"].as_i64().unwrap();
    let k = at["speedMul"].as_f64().unwrap();
    let mut done = false;
    let mut frames = 0;
    while s.phase() != SessionPhase::Finished {
        if !done && s.battle_loop().st.round_no >= round {
            done = true;
            assert_eq!(s.set_speed_idx(speed_idx_of(k), false), k);
        }
        s.step(FRAME_MS)?;
        frames += 1;
        assert!(frames < MAX_FRAMES, "bitwa bez końca");
    }
    assert_eq!(
        Some(done),
        v["speedAtApplied"].as_bool(),
        "{}: zmiana prędkości w tej samej chwili co pin",
        v["name"]
    );
    s.finish()
}

fn run_vector_diag(v: &Value, data: &SessionData) -> Result<SessionOutcome, SessionError> {
    let mut s = SiegeBattleSession::prepare_scene(&scene_input(v), data)?;
    if let Some(ms) = v["frameMs"].as_f64() {
        s.diag_set_speed_mul(ms / FRAME_MS)?;
    }
    diag_speed(&mut s);
    drive_speed(s, v, v["mode"].as_str().unwrap())
}

/// Rozbieżności Rust ↔ pin. B-WIRA-PIN-1 (5 scenariuszy) zamknięta w WIRING-A r2 (D-WIRA-16/17/18). B-WIRA-PIN-2
/// (`mur_jazda_rzeka`) po sondzie PIN2-PROBE-Q1 (`dyspozycje/autobot/runs/R-RUSTPORT-P6-K5LOOP-PIN2-PROBE-Q1/01-operator-r1.md`):
/// (1) rozbicie `a0` w t. 86 przy klatce 2 ms było REALNĄ różnicą logiki Rust (`complete` przywracał morale sprzed
/// aktywacji i cofał trafienie wieży z marszu, t. 73) — naprawione (D-PIN2-1), od tej chwili Rust = pin @1 ms = pin @2 ms
/// = pin @0,25 ms bajt w bajt (wektor `mur_jazda_rzeka_klatka1`, test niżej); (2) jedyna pozostała różnica z wektorem
/// produkcyjnym @16 ms to remis czasowy klatki (t. 70: cios `localT >= 150` i pocisk wieży `due` +156 ms rozstrzygane w tej
/// samej klatce 16 ms, `_drainTimers` przed kolejką `_raf`, `battleScene.ts:9419`, `:9616-9634`) — temat FRAME-QUANT
/// (D-PIN2-2). Test pada, gdy scenariusz z listy zacznie się zgadzać, gdy zgodny się rozjedzie, gdy scenariusz z listy
/// skończy się błędem sesji (E2-3) albo gdy jego bliźniak `<nazwa>_klatka1` nie będzie zgodny bajt w bajt.
///
/// PIN3-DIVERGENCE-Q1: lista PUSTA. Po D-PIN3-1..3 (`dyspozycje/autobot/runs/R-RUSTPORT-P6-K5LOOP-PIN3-DIVERGENCE-Q1/
/// 01-operator-r1.md`) `mur_jazda_rzeka` jest zgodny z pinem bajt w bajt przy klatce produkcyjnej 16 ms (remis t. 70 —
/// cios `localT >= 150` w fazie `_raf` vs pocisk wieży w `_drainTimers` tej samej klatki — rozstrzyga D-PIN3-3), a
/// bliźniak `mur_jazda_rzeka_klatka1` przy kroku 1 ms (D-PIN3-4). Test pilnuje teraz obu jako zwykłych zgodnych wektorów.
const ROZBIEZNE_B_WIRA_PIN_2: [&str; 0] = [];

/// PIN3-DIVERGENCE-Q1: dawny JAWNY WYJĄTEK B-WIRA-PIN-3 klasy A (`a3_las_mix_d3l_palisada_118_klatka1`,
/// `a3_gory_lucz2_d5_palisada_196_klatka1`, `a3_rown_lucz2_d3l_mury_221_klatka1`): marsz atomowy ciała nie widział rozbicia
/// innej jednostki od wieży w trakcie marszu. MARCH-INCREMENTAL-Q1 (D-MI-1/2, `dyspozycje/autobot/runs/
/// R-RUSTPORT-P6-K5LOOP-MARCH-INCREMENTAL-Q1/01-operator-r1.md`): `_advanceStep` (118, 196) i `_rangedForwardStep` (221)
/// decydują o każdym kroku w chwili kroku — lista PUSTA, trzy wektory są zwykłymi wektorami bajt w bajt.
const ROZBIEZNE_B_WIRA_PIN_3: [&str; 0] = [];

/// MARCH-INCREMENTAL-Q1: dawne wektory klasy A (pilnowane jako zwykłe zgodne; test pada, gdy któryś zniknie z pliku).
const DAWNA_KLASA_A: [&str; 3] = [
    "a3_las_mix_d3l_palisada_118_klatka1",
    "a3_gory_lucz2_d5_palisada_196_klatka1",
    "a3_rown_lucz2_d3l_mury_221_klatka1",
];

/// MARCH-RESZTA-Q1 (D-MR-1, `dyspozycje/autobot/runs/R-RUSTPORT-P4-MARCH-RESZTA-Q1/01-operator-r1.md`): wektory z marszem
/// jazdy (`_cavalryAction`, kolejny krok i cel z chwili callbacku kroku) i wieży oblężnej (`_siegeWalkTo` + `arrive`) w
/// oknie zdarzeń zegara; pilnowane jako zwykłe zgodne (test pada, gdy któryś zniknie z pliku).
const MARCH_RESZTA: [&str; 5] = [
    "mr_wzg_jazda3_d3l_mury_333",
    "mr_wzg_wieza_df_mury_347",
    "mr_wzg_mixk_df_palisada_364",
    "mr2_wzg_slabi_ds_palisada_534",
    "mr2_rown_wiezak_ds_palisada_606",
];

#[test]
fn wektory_pinu_pelnej_bitwy_bajt_w_bajt() {
    let doc = vectors();
    let data = pin_session_data();
    let list = doc["vectors"].as_array().unwrap();
    assert!(list.len() >= 6, "kryterium końca: >= 6 scenariuszy");
    let mut fails = Vec::new();
    let mut zgodne = 0;
    for v in list {
        let name = v["name"].as_str().unwrap();
        assert_eq!(
            v["expect"]["otherRandom"], 0,
            "{name}: Math.random poza _singleBlow"
        );
        let blokada =
            ROZBIEZNE_B_WIRA_PIN_2.contains(&name) || ROZBIEZNE_B_WIRA_PIN_3.contains(&name);
        // Obrona r2 (E2-3 Evaluatora): błąd sesji NIGDY nie jest „oczekiwaną rozbieżnością” — także scenariusz z
        // listy blokady musi zakończyć bitwę `Ok(..)`, a różnić się wyłącznie danymi wyniku.
        let d = match run_vector(v, &data) {
            Ok(out) => diff(v, &out),
            Err(e) => {
                fails.push(format!("{name}: błąd sesji {e:?}"));
                continue;
            }
        };
        match (d.is_empty(), blokada) {
            (true, false) => zgodne += 1,
            (false, true) => eprintln!("B-WIRA-PIN-2/3 {name}: {}", d.join("; ")),
            (true, true) => fails.push(format!("{name}: zgodny z pinem, usuń z listy blokady")),
            (false, false) => fails.push(format!("{name}: {}", d.join("; "))),
        }
    }
    assert!(
        fails.is_empty(),
        "rozbieżności z pinem:\n{}",
        fails.join("\n")
    );
    assert_eq!(
        zgodne,
        list.len() - ROZBIEZNE_B_WIRA_PIN_2.len() - ROZBIEZNE_B_WIRA_PIN_3.len()
    );
    for name in DAWNA_KLASA_A {
        assert!(
            list.iter().any(|v| v["name"] == name),
            "brak dawnego wektora klasy A {name}"
        );
    }
    for name in MARCH_RESZTA {
        assert!(
            list.iter().any(|v| v["name"] == name),
            "brak wektora MARCH-RESZTA {name}"
        );
    }
    // PIN2-PROBE-Q1 (D-PIN2-2): każdy scenariusz z jawną rozbieżnością @16 ms ma bliźniaka z granicą klatki (krok 1 ms),
    // zgodnego bajt w bajt (sprawdzony wyżej jako zwykły zgodny scenariusz) — rozbieżność jest WYŁĄCZNIE kwantyzacją klatki.
    // PIN3-DIVERGENCE-Q1: bliźniak `mur_jazda_rzeka_klatka1` zostaje (krok 1 ms, to samo wejście i ziarno co wektor 16 ms).
    for name in ROZBIEZNE_B_WIRA_PIN_2
        .iter()
        .copied()
        .chain(["mur_jazda_rzeka"])
    {
        let twin = format!("{name}_klatka1");
        let v = list
            .iter()
            .find(|v| v["name"] == twin.as_str())
            .unwrap_or_else(|| panic!("brak bliźniaka {twin}"));
        assert_eq!(f(&v["frameMs"]), 1.0, "{twin}: krok przewijania pinu 1 ms");
        let base = list.iter().find(|v| v["name"] == *name).unwrap();
        assert_eq!(
            v["input"], base["input"],
            "{twin}: to samo wejście co {name}"
        );
        assert_eq!(v["seed"], base["seed"]);
    }
}

/// FRAME-QUANT-Q1 (D-FQ-1): odcinek czasu ciała kończy się w pierwszej klatce, która go pokrywa. Pin nie przesuwa `vNow`
/// w `_drainTimers` (`battleScene.ts:9616-9634`), a kroki `_raf` wykonuje raz na klatkę (`_runFastForward` `:9426-9435`),
/// więc przy klatce 16 ms: krok `_doMove` 240 ms (bez zmian), cios `localT >= 150` w 160, koniec lunge `>= 260` w 272,
/// `_schedule(70)` w 80, lot pocisku 380 w 384, settle 220 w 224. Przy 1 ms wszystkie stałe pinu są całkowite =
/// tożsamość; klatka `<= 0`/`NaN` = czas nominalny.
#[test]
fn kwantyzacja_odcinkow_klatka_pinu() {
    use civ_engine::domain::siege_tactics_loop::{frame_raf, frame_sched};
    assert_eq!(frame_raf(16.0, 240.0), 240.0);
    assert_eq!(frame_raf(16.0, 150.0), 160.0);
    assert_eq!(frame_raf(16.0, 260.0), 272.0);
    assert_eq!(frame_sched(16.0, 70.0), 80.0);
    assert_eq!(frame_sched(16.0, 380.0), 384.0);
    assert_eq!(frame_sched(16.0, 320.0), 320.0);
    assert_eq!(frame_sched(16.0, 220.0), 224.0);
    assert_eq!(frame_sched(16.0, 160.0), 160.0);
    assert_eq!(frame_sched(16.0, 16.5), 32.0);
    for ms in [70.0, 150.0, 160.0, 180.0, 220.0, 240.0, 260.0, 320.0, 380.0] {
        assert_eq!(frame_raf(1.0, ms), ms);
        assert_eq!(frame_sched(1.0, ms), ms);
    }
    // Krok `_raf` dłuższy niż odcinek: co najmniej jedna klatka (pierwszy krok z `localT = 0`, koniec w kolejnej).
    assert_eq!(frame_raf(256.0, 150.0), 256.0);
    assert_eq!(frame_raf(512.0, 240.0), 512.0);
    // `_schedule(0)` odpala w tej samej klatce; klatka 0 albo NaN = nominalnie (dawne testy pętli).
    assert_eq!(frame_sched(16.0, 0.0), 0.0);
    assert_eq!(frame_sched(0.0, 70.0), 70.0);
    assert_eq!(frame_raf(0.0, 150.0), 150.0);
    assert_eq!(frame_sched(f64::NAN, 70.0), 70.0);
    assert_eq!(frame_sched(-16.0, 70.0), 70.0);
}

/// FRAME-QUANT-Q1 (D-FQ-1, D-FQ-3): złożone odcinki ciała — ogon ciosu wręcz (`_doMeleeAttack` `:9117-9172`: koniec
/// lunge w klatce, settle nominalny od tej klatki) i marsz oblężniczy `_siegeWalkTo` (`:8006-8019`: krok `_raf` +
/// `_schedule(STEP_GAP_MS)` między krokami).
#[test]
fn kwantyzacja_odcinkow_zlozonych_klatka_pinu() {
    use civ_engine::domain::siege_tactics_loop::{
        melee_tail_ms, siege_walk_dur, siege_walk_step_t0,
    };
    // Klatka 16: koniec lunge 272, settle 220 nominalnie (due 492, nie 496), cios 160 -> ogon 332.
    assert_eq!(melee_tail_ms(16.0, 150.0), 332.0);
    assert_eq!(melee_tail_ms(1.0, 150.0), 330.0);
    assert_eq!(melee_tail_ms(0.0, 150.0), 330.0);
    assert_eq!(melee_tail_ms(32.0, 150.0), 288.0 + 220.0 - 160.0);
    // Marsz oblężniczy: krok 240 (klatka 16) / 256 (klatka 32) + przerwa 80 / 96.
    assert_eq!(siege_walk_step_t0(16.0, 1000.0, 0), 1000.0);
    assert_eq!(
        siege_walk_step_t0(16.0, 1000.0, 2),
        1000.0 + 2.0 * (240.0 + 80.0)
    );
    assert_eq!(siege_walk_step_t0(32.0, 0.0, 1), 256.0 + 96.0);
    assert_eq!(siege_walk_step_t0(1.0, 0.0, 3), 3.0 * 310.0);
    assert_eq!(siege_walk_dur(16.0, 3, 2.0), 3.0 * 240.0 + 2.0 * 80.0);
    assert_eq!(siege_walk_dur(32.0, 2, 1.0), 2.0 * 256.0 + 96.0);
    assert_eq!(siege_walk_dur(1.0, 2, 1.0), 2.0 * 240.0 + 70.0);
}

/// Pokrycie scenariuszy wymagane dispatchem (z/bez machin, różne liczności, wyłom, ucieczka, oba sufity tur, oba tryby).
#[test]
fn pokrycie_scenariuszy() {
    let doc = vectors();
    let list = doc["vectors"].as_array().unwrap();
    let any = |p: &dyn Fn(&Value) -> bool| list.iter().any(p);
    let units = |v: &Value| v["expect"]["units"].as_array().unwrap().clone();
    let machine = |v: &Value| {
        v["input"]["attacker"]
            .as_array()
            .unwrap()
            .iter()
            .any(|u| u["kategoria"] == "obleznicza")
    };
    assert!(any(&|v| machine(v)), "z machinami");
    assert!(any(&|v| !machine(v)), "bez machin");
    assert!(any(&|v| v["expect"]["wallEverBreached"] == true), "wyłom");
    assert!(any(
        &|v| v["expect"]["wallEverBreached"] == false && v["expect"]["winner"] != "remis"
    ));
    assert!(
        any(&|v| units(v).iter().any(|u| u["routed"] == true)),
        "ucieczka"
    );
    assert!(
        any(&|v| units(v).iter().any(|u| u["removed"] == true)),
        "zejście z pola"
    );
    assert!(
        any(&|v| v["expect"]["roundNo"] == 150 && v["expect"]["winner"] == "remis"),
        "sufit bez wyłomu"
    );
    assert!(
        any(&|v| v["expect"]["roundNo"] == 400),
        "sufit FF_MAX_ROUNDS z wyłomem"
    );
    assert!(any(&|v| v["expect"]["winner"] == "atakujacy"));
    assert!(any(&|v| v["expect"]["winner"] == "obronca"));
    assert!(any(&|v| v["mode"] == "realtime"));
    let sizes: std::collections::BTreeSet<usize> = list
        .iter()
        .map(|v| v["input"]["attacker"].as_array().unwrap().len())
        .collect();
    assert!(sizes.len() >= 4, "różne liczności: {sizes:?}");
    assert!(
        any(&|v| v["input"]["builtBuildingIds"] == serde_json::json!(["palisada"])),
        "palisada"
    );
}

/// PIN2-PROBE-Q1 (dług FC WIRING-A r2 §4, mutant B07): obrońca-strzelec zepchnięty z korony przez wyburzenie kafla
/// muru (`battleScene.ts:7699-7741`, ZMIANA 5) traci zasięg x2 OD RAZU (`u.onWallWalkway = false;
/// this._applyTerrainRange(u)` `:7739-7740`), nie dopiero na początku swojej kolejnej aktywacji (`:6064`). Wektory nie
/// rozróżniają tej gałęzi (w AUTO nikt nie czyta `d.range` między zejściem a kolejną aktywacją obrońcy: po wyburzeniu
/// kafla `_siegeApproachRestricted` jest fałszem, `:7951-7960`, więc `_siegeShooterThreats` nie jest wołane), więc test
/// sprawdza niezmiennik pinu bezpośrednio na stanie ciała: w kroku, w którym strzelec obrońcy schodzi z korony, jego
/// `range` = `apply_terrain_range` bez korony na nowym kaflu. Wymaga co najmniej jednego takiego zejścia w wektorach.
#[test]
fn zejscie_z_korony_od_razu_przelicza_zasieg() {
    use civ_engine::domain::siege_battle_adapter_body::{apply_terrain_range, TerrainRangeUnit};
    // Diagnostyka: `WIRING_A_ZEJSCIA_FILE` = plik kandydatów generatora (szukanie wektora z zejściem z korony).
    let doc: Value = match std::env::var("WIRING_A_ZEJSCIA_FILE") {
        Ok(p) => serde_json::from_str(&std::fs::read_to_string(p).unwrap()).unwrap(),
        Err(_) => vectors(),
    };
    let data = pin_session_data();
    let mut zejscia = Vec::new();
    for v in doc["vectors"].as_array().unwrap() {
        if v["expect"]["wallEverBreached"] != true {
            continue;
        }
        let name = v["name"].as_str().unwrap();
        let mut s = SiegeBattleSession::prepare_scene(&scene_input(v), &data).unwrap();
        let n = s.battle_loop().env.body.units[1].len();
        let mut on_wall: Vec<bool> = (0..n)
            .map(|i| {
                s.battle_loop().env.body.units[1][i]
                    .activate
                    .on_wall_walkway
            })
            .collect();
        let mut frames = 0;
        while s.phase() != SessionPhase::Finished {
            s.step(FRAME_MS).unwrap();
            frames += 1;
            assert!(frames < MAX_FRAMES, "{name}: bitwa bez końca");
            let lp = s.battle_loop();
            let body = &lp.env.body;
            for (i, was) in on_wall.iter_mut().enumerate() {
                let a = &body.units[1][i].activate;
                let c = &lp.st.def[i].c;
                let zszedl = *was && !a.on_wall_walkway;
                *was = a.on_wall_walkway;
                if !zszedl || c.dead || c.fading_out || c.routed {
                    continue;
                }
                if !body.ranged_base[1][i] || a.is_catapult || body.range_base[1][i] <= 0.0 {
                    continue;
                }
                let delta = body
                    .terrain_range_delta
                    .as_ref()
                    .expect("sesja z siatką zasięgu")
                    .get(&(a.q, a.r))
                    .copied()
                    .unwrap_or(0.0);
                let expected = apply_terrain_range(
                    &TerrainRangeUnit {
                        side_def: true,
                        on_wall_walkway: false,
                        ranged_base: true,
                        is_catapult: false,
                        range_base: body.range_base[1][i],
                    },
                    delta,
                );
                assert_eq!(
                    a.range.to_bits(),
                    expected.to_bits(),
                    "{name}: d{i} zszedł z korony na {},{}: range {} != {expected} (bez :7740)",
                    a.q,
                    a.r,
                    a.range
                );
                zejscia.push(format!("{name}:d{i}"));
            }
        }
    }
    assert!(
        !zejscia.is_empty(),
        "żaden wektor nie ma zejścia strzelca z korony — test bez mocy"
    );
    eprintln!("zejścia z korony: {zejscia:?}");
}

/// PIN2-PROBE-Q1 obrona (zarzut Z1 Evaluatora, mutant B06): `_siegeShooterThreats` (`battleScene.ts:7924-7937`) woła
/// `this._applyTerrainRange(d)` (`:7929`, MUTACJA `d.range`) dla każdego obrońcy-strzelca, zanim przeczyta `d.range`.
/// `d.range` bywa w pinie nieaktualne: obrońcy z `restUnits` (`:4735-4741`) startują z `range = rangeBase` bez
/// przeliczenia terenu, a `_doMove` (`:8685-8776`) przenosi jednostkę na inny kafel bez `_applyTerrainRange` (przeliczenie
/// dopiero na początku jej KOLEJNEJ aktywacji, `:6064`). W tym oknie tylko przeliczenie w `_siegeShooterThreats` daje
/// właściwy zasięg zagrożenia. Wektory pełnej bitwy tego okna nie rozróżniają (obrońcy-strzelcy stoją na kaflach z
/// deltą 0 i nie zmieniają delty przed swoją aktywacją), więc test odtwarza stan pinu strzelca z `restUnits`: strzelec
/// `k` poza koroną, na kaflu za murem (`q >= wallCol + 2`) z deltą zasięgu != 0, `range = rangeBase`. Następnie krok
/// atakującego objętego `_siegeApproachRestricted` (`:7951-7960`) przez `ProdBody::move_step` (bramka
/// `_siegeMoveRefused`, `:7962-7970`) musi (1) zostawić każdemu żywemu strzelcowi obrońcy `range` =
/// `apply_terrain_range` na jego kaflu (mutacja `d.range` jak w pinie) i (2) dać odmowę liczoną z zasięgów
/// PRZELICZONYCH. Cel kroku leży w odległości `D` od strzelca, gdzie `D` jest między zasięgiem nieaktualnym a
/// przeliczonym, więc odmowa pinu różni się od odmowy z zasięgu nieaktualnego (moc testu: mutant B06 = FAIL).
#[test]
fn zagrozenia_strzelcow_przeliczaja_zasieg_terenu() {
    use civ_engine::domain::siege_battle_adapter_body::{apply_terrain_range, TerrainRangeUnit};
    use civ_engine::domain::siege_tactics_approach::{
        siege_approach_restricted, siege_move_refused, siege_shooter_threats, ApproachUnit,
        ApproachWallState, ShooterDefender,
    };
    use civ_engine::domain::siege_tactics_end::BattleSide;
    use civ_engine::domain::siege_tactics_turnseq::UnitRef;
    let doc = vectors();
    let data = pin_session_data();
    let mut przypadki = Vec::new();
    for v in doc["vectors"].as_array().unwrap() {
        let name = v["name"].as_str().unwrap();
        let mut s = SiegeBattleSession::prepare_scene(&scene_input(v), &data).unwrap();
        let body = &mut s.battle_loop_mut().env.body;
        let wall_col = body.scene.wall_col;
        let Some(grid) = body.terrain_range_delta.clone() else {
            continue;
        };
        if wall_col < 0 {
            continue;
        }
        let wall = ApproachWallState {
            wall_col_ge0: true,
            gate_open: body.scene.gate_open,
            wall_ever_breached: body.wall_ever_breached,
            wall_tiles_init: body.siege_wall_tiles_init,
            wall_tiles_alive: body.scene.wall_tile_hp.len(),
            tower_at_wall_rows_count: body.tower_at_wall_rows.len(),
        };
        // Pierwszy atakujący objęty `_siegeApproachRestricted`.
        let restricted = (0..body.units[0].len()).find_map(|a| {
            let au = &body.units[0][a].activate;
            if au.dead || au.fading_out || au.routed {
                return None;
            }
            let approach = ApproachUnit {
                side_atk: true,
                routed: false,
                on_wall_walkway: au.on_wall_walkway,
                is_siege_unit: au.is_siege_unit,
                primary_ranged: au.primary_ranged,
                can_shoot: au.can_shoot,
                shooting_disabled: !body.doctrine[0][a].shooting_enabled || au.shooting_disabled,
                mounted: au.mounted,
            };
            siege_approach_restricted(&approach, &wall).then_some((a, approach))
        });
        let Some((a, approach)) = restricted else {
            continue;
        };
        let from = (body.units[0][a].activate.q, body.units[0][a].activate.r);
        let n_def = body.units[1].len();
        let fresh_of = |body: &civ_engine::domain::siege_tactics_loop::ProdBody<_>, i: usize| {
            let d = &body.units[1][i].activate;
            apply_terrain_range(
                &TerrainRangeUnit {
                    side_def: true,
                    on_wall_walkway: d.on_wall_walkway,
                    ranged_base: body.ranged_base[1][i],
                    is_catapult: d.is_catapult,
                    range_base: body.range_base[1][i],
                },
                grid.get(&(d.q, d.r)).copied().unwrap_or(0.0),
            )
        };
        let shooter = |body: &civ_engine::domain::siege_tactics_loop::ProdBody<_>, i: usize| {
            let d = &body.units[1][i].activate;
            !(d.dead || d.fading_out || d.routed)
                && d.can_shoot
                && body.range_base[1][i] > 0.0
                && body.ranged_base[1][i]
                && !d.is_catapult
        };
        let Some(k) = (0..n_def).find(|&i| shooter(body, i)) else {
            continue;
        };
        // Stan pinu strzelca z `restUnits` (`:4735-4741`): `placeOne` za murem (`rearCol = wallCol + 2 + …`) z
        // `range = rangeBase`, bez `_applyTerrainRange` (to woła tylko pętla obrońców na koronie, `:4730`).
        body.units[1][k].activate.on_wall_walkway = false;
        body.units[1][k].activate.range = body.range_base[1][k];
        // Kafel za murem z deltą != 0 (kolejność deterministyczna), dla którego istnieje `D` między zasięgiem
        // nieaktualnym a przeliczonym i krok z `from` na kafel w odległości `D` daje różną odmowę dla obu zasięgów.
        let mut tiles: Vec<((i64, i64), f64)> = grid
            .iter()
            .filter(|(&(q, _), &d)| d != 0.0 && q >= wall_col + 2)
            .map(|(&t, &d)| (t, d))
            .collect();
        tiles.sort_by_key(|x| x.0);
        let stale_k = body.units[1][k].activate.range;
        let mut chosen = None;
        for &(tile, _) in &tiles {
            body.units[1][k].activate.q = tile.0;
            body.units[1][k].activate.r = tile.1;
            let fresh: Vec<f64> = (0..n_def).map(|i| fresh_of(body, i)).collect();
            let stale: Vec<f64> = (0..n_def)
                .map(|i| body.units[1][i].activate.range)
                .collect();
            let (lo, hi) = (fresh[k].min(stale_k), fresh[k].max(stale_k));
            let dist = hi.floor();
            if !(dist > lo && dist >= 1.0) {
                continue;
            }
            let defenders: Vec<ShooterDefender> = (0..n_def)
                .map(|i| {
                    let d = &body.units[1][i].activate;
                    ShooterDefender {
                        q: d.q as f64,
                        r: d.r as f64,
                        dead: d.dead,
                        fading_out: d.fading_out,
                        removed: d.dead,
                        routed: d.routed,
                        can_shoot: d.can_shoot,
                        range_base: body.range_base[1][i],
                    }
                })
                .collect();
            let pos =
                |d: &ShooterDefender| defenders.iter().position(|x| std::ptr::eq(x, d)).unwrap();
            let threats = |r: &[f64]| {
                siege_shooter_threats(
                    &defenders,
                    &body.siege_towers,
                    wall_col as f64,
                    body.tower_range,
                    |d| r[pos(d)],
                )
            };
            let (tf, ts) = (threats(&fresh), threats(&stale));
            // Cel w odległości `dist` od strzelca, w stronę atakującego (wzdłuż kolumny).
            let dir = if from.0 < tile.0 { -1 } else { 1 };
            let to = (tile.0 + dir * dist as i64, tile.1);
            let to_f = (to.0 as f64, to.1 as f64);
            let from_f = (from.0 as f64, from.1 as f64);
            let exp = siege_move_refused(&approach, &wall, &tf, from_f, to_f);
            let exp_stale = siege_move_refused(&approach, &wall, &ts, from_f, to_f);
            if exp != exp_stale {
                chosen = Some((tile, to, exp, fresh));
                break;
            }
        }
        let Some((tile, to, exp, fresh)) = chosen else {
            continue;
        };
        body.units[1][k].activate.q = tile.0;
        body.units[1][k].activate.r = tile.1;
        let res = body
            .move_step(
                UnitRef {
                    side: BattleSide::Attacker,
                    idx: a,
                },
                to.0,
                to.1,
                false,
                1.0,
                None,
            )
            .unwrap();
        // (1) mutacja `d.range` (`:7929`) dla każdego żywego strzelca obrońcy.
        for i in (0..n_def).filter(|&i| shooter(body, i)) {
            assert_eq!(
                body.units[1][i].activate.range.to_bits(),
                fresh[i].to_bits(),
                "{name}: a{a} krok na {to:?}: d{i} range {} != {} (brak `_applyTerrainRange` w `_siegeShooterThreats`)",
                body.units[1][i].activate.range,
                fresh[i]
            );
        }
        // (2) odmowa = `_siegeMoveRefused` z zasięgami przeliczonymi (`moveLeft = 0`, pozycja bez zmian).
        let a_now = &body.units[0][a].activate;
        let refused = res.outcome.done && res.move_left == 0.0 && (a_now.q, a_now.r) == from;
        assert_eq!(
            refused, exp,
            "{name}: a{a} {from:?} -> {to:?}, d{k} na {tile:?} (zasięg przeliczony {}, nieaktualny {stale_k}): \
             odmowa ciała != odmowa pinu",
            fresh[k]
        );
        przypadki.push(format!(
            "{name}: a{a} {from:?}->{to:?}, d{k} na {tile:?} zasięg {stale_k}->{} odmowa={exp}",
            fresh[k]
        ));
    }
    eprintln!("przypadki B06: {przypadki:#?}");
    assert!(
        przypadki.len() >= 3,
        "za mało przypadków rozróżniających zasięg przeliczony od nieaktualnego: {przypadki:?}"
    );
    assert!(
        przypadki.iter().any(|p| p.ends_with("odmowa=true"))
            && przypadki.iter().any(|p| p.ends_with("odmowa=false")),
        "potrzebne obie gałęzie (pin odmawia / pin nie odmawia): {przypadki:?}"
    );
}

/// PIN2-PROBE-Q1 (diagnostyka, bez zmiennej nic nie robi): kandydaci scenariuszy z pliku wektorów generatora
/// (`WIRING_A_EXTRA` + `WIRING_A_OUT`), ścieżka w `WIRING_A_VECTORS_FILE`. Wypisuje zgodność każdego kandydata; służy do
/// szukania wektorów rozróżniających mutanty (binarka testu skompilowana z mutantem, ten sam plik kandydatów).
#[test]
fn kandydaci_z_pliku_na_zadanie() {
    let Ok(path) = std::env::var("WIRING_A_VECTORS_FILE") else {
        return;
    };
    let doc: Value = serde_json::from_str(&std::fs::read_to_string(&path).unwrap()).unwrap();
    assert_eq!(
        doc["pinSha256"], PIN_SHA256,
        "kandydaci z innego tekstu pinu"
    );
    let data = pin_session_data();
    for v in doc["vectors"].as_array().unwrap() {
        let name = v["name"].as_str().unwrap();
        let line = match run_vector_diag(v, &data) {
            Ok(out) => {
                let d = diff(v, &out);
                if d.is_empty() {
                    "ZGODNY".to_owned()
                } else {
                    d.join("; ")
                }
            }
            Err(e) => format!("BLAD {e:?}"),
        };
        println!("KANDYDAT {name}: {line}");
    }
}

/// Diagnostyka rozbieżności (tylko z `WIRING_A_TRACE=<scenariusz>`; bez zmiennej test nic nie robi): ślad akcji sesji
/// w czasie rzeczywistym w formacie śladu generatora (`DMG`/`ROUT`/`KILL`/`MOVE`).
#[test]
fn slad_diagnostyczny_na_zadanie() {
    use civ_engine::domain::siege_tactics_actions::BattleAction;
    use civ_engine::domain::siege_tactics_end::BattleSide;
    use civ_engine::domain::siege_tactics_turnseq::UnitRef;
    let Ok(name) = std::env::var("WIRING_A_TRACE") else {
        return;
    };
    // PIN3-DIVERGENCE-Q1: scenariusz także z pliku kandydatów generatora (`WIRING_A_VECTORS_FILE`).
    let doc = match std::env::var("WIRING_A_VECTORS_FILE") {
        Ok(path) => serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap(),
        Err(_) => vectors(),
    };
    let data = pin_session_data();
    let v = doc["vectors"]
        .as_array()
        .unwrap()
        .iter()
        .find(|v| v["name"] == name.as_str())
        .expect("scenariusz");
    let mut s = SiegeBattleSession::prepare_scene(&scene_input(v), &data).unwrap();
    diag_speed(&mut s);
    let ids = s.roster_ids().clone();
    let id = |u: UnitRef| ids[usize::from(u.side != BattleSide::Attacker)][u.idx].clone();
    // PIN2-PROBE-Q1: krok śladu nadpisywalny (`WIRING_A_TRACE_STEP=1`), żeby zrzut morale padał po każdym zdarzeniu.
    let step_ms = std::env::var("WIRING_A_TRACE_STEP")
        .ok()
        .and_then(|x| x.parse::<f64>().ok())
        .unwrap_or(FRAME_MS);
    let mut seen = 0;
    // FQ-SPEED-Q1 (diagnostyka): `WIRING_A_TRACE_MODE=skip` = ślad przewijania (`play` + `skip`, jak wektory `skip`).
    let skip_mode = std::env::var("WIRING_A_TRACE_MODE").as_deref() == Ok("skip");
    if skip_mode {
        s.play();
    }
    while s.phase() != SessionPhase::Finished {
        let rep = if skip_mode {
            s.skip().unwrap()
        } else {
            s.step(step_ms).unwrap()
        };
        let r = s.battle_loop().st.round_no;
        // FRAME-QUANT-Q1 (diagnostyka): starty aktywacji (`act:<jednostka>@<vNow>` ze śladu pętli) jak `ACT` generatora.
        for line in &s.battle_loop().trace[seen..] {
            if let Some(rest) = line.strip_prefix("act:") {
                eprintln!("ACT {rest}");
            }
        }
        seen = s.battle_loop().trace.len();
        // PIN2-PROBE-Q1 (sonda morale): po kroku z obrażeniami/rozbiciem stan morale wszystkich jednostek (do
        // porównania z `OUTCOME`/`CHECKROUT` śladu generatora).
        let morale_dump = rep.actions.iter().any(|a| {
            matches!(
                a.action,
                BattleAction::Damage { .. } | BattleAction::Rout { .. }
            )
        });
        for a in rep.actions {
            let line = match a.action {
                BattleAction::Damage { target, dmg } => format!("DMG {} {dmg}", id(target)),
                BattleAction::Rout { unit } => format!("ROUT {}", id(unit)),
                BattleAction::TowerShot { row, target, .. } => {
                    format!("TOWER rzad {row} -> {}", id(target))
                }
                BattleAction::Kill { unit } => format!("KILL {}", id(unit)),
                BattleAction::Turn { round_no } => format!("TURN {round_no}"),
                BattleAction::Clash {
                    attacker,
                    target,
                    dmg,
                    ..
                } => format!("CLASH {attacker:?} {} {dmg}", id(target)),
                BattleAction::Melee {
                    attacker, target, ..
                } => format!("MELEE {} {}", id(attacker), id(target)),
                BattleAction::Shot {
                    attacker, target, ..
                } => format!("SHOT {} {}", id(attacker), id(target)),
                BattleAction::Facing { unit, dir } => format!("FACE {} {dir}", id(unit)),
                BattleAction::Move { unit, from, to, .. } => {
                    format!("MOVE {} {},{}->{},{}", id(unit), from.0, from.1, to.0, to.1)
                }
                _ => continue,
            };
            eprintln!("T {} r{r} {line}", a.t0);
        }
        if morale_dump {
            let st = &s.battle_loop().st;
            let mut parts = Vec::new();
            for (side, list) in [
                (BattleSide::Attacker, &st.atk),
                (BattleSide::Defender, &st.def),
            ] {
                for (idx, u) in list.iter().enumerate() {
                    let c = &u.c;
                    parts.push(format!(
                        "{}{{hp={} m={} fl={}{}{}}}",
                        id(UnitRef { side, idx }),
                        c.hp,
                        c.morale,
                        c.flee_morale,
                        if c.routed { " R" } else { "" },
                        if c.dead { " D" } else { "" }
                    ));
                }
            }
            eprintln!("r{r} MORALE {}", parts.join(" "));
        }
    }
}

/// HITAT-FQ-REGRESJA-Q1 (D-HFQ-1): kontrakt czasu akcji sesji (klatka 16 ms, `speedMul = 1`) z rendererem
/// (`renderer/src/battle/playback.rs` `is_pin_event_time`): cios wręcz w pierwszej klatce lunge z `localT >= BLOW_HIT_T`
/// (`_doMeleeAttack` `:9122`, `t0 + 160`), trafienie strzału jednostki w klatce zegara `_schedule(RANGED_FLY_MS)`
/// (`:9223`, `t0 + 384`), krok `_doMove` w klatce `p >= 1` (`t0 + 240`); trafienie wieży (`_fireOneTower`
/// `_schedule(RANGED_FLY_MS)` `:4262`, `t0 + 384`) i kamienia (`_attackWallTile` `_schedule(700)` `:7555`, `t0 + 704`) w
/// klatce zegara (LANDAT-TOWER-BOULDER-Q1, D-LTB-1; sonda pinu `01-operator-r1-sonda.mjs`); taran (`:7343`) z czasem
/// nominalnym (renderer: równość dokładna). Zmiana tych odstępów w silniku łamie odtwarzanie klienta
/// (`PlaybackError::HitAt` / `ShotLandAt` / `LandAt` / `BoulderLandAt` / ...), więc test pilnuje strony silnika kontraktu.
#[test]
fn kontrakt_czasu_akcji_z_rendererem_klatka_16ms() {
    use civ_engine::domain::siege_tactics_actions::BattleAction;
    use civ_engine::domain::siege_tactics_loop::{frame_raf, frame_sched};
    let doc = vectors();
    let data = pin_session_data();
    assert_eq!(frame_raf(FRAME_MS, 150.0), 160.0);
    assert_eq!(frame_sched(FRAME_MS, 380.0), 384.0);
    assert_eq!(frame_sched(FRAME_MS, 700.0), 704.0);
    let mut n = BTreeMap::<&str, usize>::new();
    // Wszystkie scenariusze z krokiem produkcyjnym 16 ms (bliźniaki `_klatka1`/`_klatka4` mają inną klatkę).
    for v in doc["vectors"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|v| v["frameMs"].is_null())
    {
        let name = v["name"].as_str().unwrap();
        let mut s = SiegeBattleSession::prepare_scene(&scene_input(v), &data).unwrap();
        let mut frames = 0;
        while s.phase() != SessionPhase::Finished {
            let rep = s.step(FRAME_MS).unwrap();
            for a in rep.actions {
                let (k, got, want) = match a.action {
                    BattleAction::Melee { hit_at, .. } => ("melee", hit_at - a.t0, 160.0),
                    BattleAction::Shot { land_at, .. } => ("shot", land_at - a.t0, 384.0),
                    BattleAction::Move { arrive_at, .. } => ("move", arrive_at - a.t0, 240.0),
                    BattleAction::TowerShot { land_at, .. } => ("tower", land_at - a.t0, 384.0),
                    BattleAction::Boulder { land_at, .. } => ("boulder", land_at - a.t0, 704.0),
                    BattleAction::Ram { until, .. } => ("ram", until - a.t0, 320.0),
                    _ => continue,
                };
                assert_eq!(got, want, "{name}: {k} w t0 {}", a.t0);
                *n.entry(k).or_default() += 1;
            }
            frames += 1;
            assert!(frames < MAX_FRAMES, "bitwa bez końca");
        }
    }
    // Pokrycie: każdy rodzaj akcji z czasem wystąpił (inaczej test niczego nie pilnuje).
    for k in ["melee", "shot", "move", "tower", "boulder"] {
        assert!(n.get(k).copied().unwrap_or(0) > 0, "brak akcji {k}: {n:?}");
    }
    eprintln!("HITAT-FQ kontrakt: {n:?}");
}

/// HITAT-FQ-REGRESJA-Q1, obrona N1 (mutant E3 Operatora): cios PO krokach `_advanceStep` (`attack_pre > 0`, doktryna
/// `steady`/`aggressive`, `:8241-8245`). Pin: `_doAttack` startuje lunge w chwili końca ostatniego kroku (`t0`), cios w
/// pierwszej klatce z `localT >= BLOW_HIT_T`, więc odstęp `hit_at - t0` jest TEN SAM co bez kroków (`frame_raf(klatka, 150)`).
/// Silnik liczy `hit_at = saved + attack_pre + hit` przy `t0 = saved + attack_pre`; zgubienie `attack_pre` w `hit_at`
/// (mutant E3) skraca odstęp i daje `PlaybackError::HitAt` w kliencie. Wszystkie scenariusze wektorów (także bliźniaki
/// `frameMs`, przy ich klatce — rozszerzenie względem testu wyżej); cios „po kroku” = `Melee`, którego atakujący ma
/// w tym samym kroku sesji wcześniejszy `Move` z `t0` mniejszym niż `t0` ciosu.
///
/// Zmierzone (obrona r1): 0 takich ciosów na 537 we wszystkich wektorach. Przyczyna strukturalna: `advance_step`
/// liczy marsz ATOMOWO (D-WIRA-18); po każdym kroku callback `advance_after_move` kończy przy `can_attack_from`
/// (`:8273-8284`), a decyzja `Attack` kolejnej iteracji czyta TEN SAM stan, więc `attack_pre > 0` z ciosem jest dziś
/// nieosiągalny (E3 = mutant równoważny). W pinie między krokami `_schedule(STEP_GAP)` działają inne jednostki, więc
/// gałąź stanie się osiągalna po marszu przyrostowym (MARCH-INCREMENTAL); wtedy asercja odstępu niżej pilnuje jej od
/// razu. Licznik jest diagnostyczny (bez asercji pokrycia, żeby nie blokować MARCH-INCREMENTAL).
#[test]
fn kontrakt_czasu_ciosu_po_krokach_advance_step() {
    use civ_engine::domain::siege_tactics_actions::BattleAction;
    use civ_engine::domain::siege_tactics_loop::frame_raf;
    let doc = vectors();
    let data = pin_session_data();
    let (mut po_kroku, mut razem) = (0usize, 0usize);
    for v in doc["vectors"].as_array().unwrap() {
        let name = v["name"].as_str().unwrap();
        let frame = v["frameMs"].as_f64().unwrap_or(FRAME_MS);
        let want = frame_raf(frame, 150.0);
        let mut s = SiegeBattleSession::prepare_scene(&scene_input(v), &data).unwrap();
        if v["frameMs"].as_f64().is_some() {
            s.diag_set_speed_mul(frame / FRAME_MS).unwrap();
        }
        let mut frames = 0;
        while s.phase() != SessionPhase::Finished {
            let rep = s.step(FRAME_MS).unwrap();
            for (i, a) in rep.actions.iter().enumerate() {
                let BattleAction::Melee {
                    attacker, hit_at, ..
                } = &a.action
                else {
                    continue;
                };
                assert_eq!(hit_at - a.t0, want, "{name}: cios w t0 {}", a.t0);
                razem += 1;
                let krok = rep.actions[..i].iter().any(|b| {
                    matches!(&b.action, BattleAction::Move { unit, .. } if unit == attacker)
                        && b.t0 < a.t0
                });
                if krok {
                    po_kroku += 1;
                }
            }
            frames += 1;
            assert!(frames < MAX_FRAMES, "bitwa bez końca");
        }
    }
    eprintln!("HITAT-FQ cios po kroku: {po_kroku}/{razem}");
    assert!(razem > 0, "brak ciosów wręcz w wektorach");
}

/// LANDAT-TOWER-BOULDER-Q1 (D-LTB-1): `landAt` pocisku wieży i kamienia katapulty = chwila, w której sesja (i pin)
/// FAKTYCZNIE wykonuje trafienie, we wszystkich scenariuszach wektorów (także bliźniaki `frameMs` przy ich klatce).
/// Trafienie wieży to wpis `_pushClash` z aktorem `Tower(row)` na ten sam cel (`_singleBlow` w callbacku
/// `_schedule(RANGED_FLY_MS)` `:4262-4266`, [`BattleAction::Clash`]), trafienie kamienia to `WallDamage` tego wiersza
/// (callback `_schedule(700)` `:7555-7564`). Pary w kolejności wystrzałów (lot ma stałą długość, FIFO na klucz).
/// Trafienie bez wpisu `_pushClash` (chybienie, cel martwy/znika `:4263`, koniec bitwy) zostaje w kolejce i jest
/// zdejmowane przy następnym trafieniu tego klucza, gdy jego `landAt` jest wcześniejszy (liczone jako bez pary). Pin (sonda
/// `dyspozycje/autobot/runs/R-RUSTPORT-P4-LANDAT-TOWER-BOULDER-Q1/01-operator-r1-sonda.mjs`, 45 scenariuszy): wieża
/// `fire - t0 = ceil(380 / F) * F`, kamień `ceil(700 / F) * F` (384/704 przy 16 ms; 380/700 przy klatce 1 i 4 ms).
/// Test sprawdza obie strony: odstęp `landAt - t0` = siatka klatki oraz `landAt` = `t0` skutku. Mutant „stary nominał”
/// (`+ TOWER_FLY_MS` / `+ WALL_HIT_FLY_MS` w silniku) daje FAIL na obu asercjach.
#[test]
fn kontrakt_land_at_wiezy_i_kamienia_rowny_chwili_trafienia() {
    use civ_engine::domain::siege_tactics_actions::{Actor, BattleAction};
    use civ_engine::domain::siege_tactics_loop::frame_sched;
    use std::collections::VecDeque;
    let doc = vectors();
    let data = pin_session_data();
    let (mut tower_hits, mut boulder_hits, mut unpaired) = (0usize, 0usize, 0usize);
    // Zdejmuje z czoła kolejki pociski, które wylądowały przed `t` bez skutku w strumieniu akcji.
    let pop_before = |q: &mut VecDeque<f64>, t: f64| {
        let mut n = 0;
        while q.front().is_some_and(|&l| l < t) {
            q.pop_front();
            n += 1;
        }
        n
    };
    let mut per_frame = BTreeMap::<String, usize>::new();
    for v in doc["vectors"].as_array().unwrap() {
        let name = v["name"].as_str().unwrap();
        let frame = v["frameMs"].as_f64().unwrap_or(FRAME_MS);
        let mut s = SiegeBattleSession::prepare_scene(&scene_input(v), &data).unwrap();
        if v["frameMs"].as_f64().is_some() {
            s.diag_set_speed_mul(frame / FRAME_MS).unwrap();
        }
        // Pociski w locie: (wiersz wieży, cel) -> kolejka landAt; kamienie: wiersz muru -> kolejka landAt.
        let mut tower_fly = BTreeMap::<(i64, String), VecDeque<f64>>::new();
        let mut stone_fly = BTreeMap::<i64, VecDeque<f64>>::new();
        let mut frames = 0;
        while s.phase() != SessionPhase::Finished {
            let rep = s.step(FRAME_MS).unwrap();
            for a in rep.actions {
                match a.action {
                    BattleAction::TowerShot {
                        row,
                        target,
                        land_at,
                    } => {
                        assert_eq!(
                            land_at - a.t0,
                            frame_sched(frame, 380.0),
                            "{name}: wieża w t0 {}",
                            a.t0
                        );
                        *per_frame.entry(format!("tower@{frame}")).or_default() += 1;
                        tower_fly
                            .entry((row, format!("{target:?}")))
                            .or_default()
                            .push_back(land_at);
                    }
                    BattleAction::Clash {
                        attacker: Actor::Tower(row),
                        target,
                        ..
                    } => {
                        let q = tower_fly.entry((row, format!("{target:?}"))).or_default();
                        unpaired += pop_before(q, a.t0);
                        assert_eq!(q.pop_front(), Some(a.t0), "{name}: trafienie wieży {row}");
                        tower_hits += 1;
                    }
                    BattleAction::Boulder { row, land_at, .. } => {
                        assert_eq!(
                            land_at - a.t0,
                            frame_sched(frame, 700.0),
                            "{name}: kamień w t0 {}",
                            a.t0
                        );
                        *per_frame.entry(format!("boulder@{frame}")).or_default() += 1;
                        stone_fly.entry(row).or_default().push_back(land_at);
                    }
                    BattleAction::WallDamage { row, .. } => {
                        // `WallDamage` pada tylko z callbacku kamienia (`:7555-7564`).
                        let q = stone_fly.entry(row).or_default();
                        unpaired += pop_before(q, a.t0);
                        assert_eq!(
                            q.pop_front(),
                            Some(a.t0),
                            "{name}: trafienie kamienia w mur {row}"
                        );
                        boulder_hits += 1;
                    }
                    _ => {}
                }
            }
            frames += 1;
            assert!(frames < MAX_FRAMES, "bitwa bez końca");
        }
    }
    eprintln!(
        "LANDAT-TB: trafień wieży {tower_hits}, kamienia {boulder_hits}, bez pary {unpaired}; wystrzały {per_frame:?}"
    );
    // Pokrycie: oba rodzaje pocisków i ich trafienia wystąpiły (inaczej test niczego nie pilnuje), także przy 16 ms.
    assert!(
        tower_hits > 0 && boulder_hits > 0,
        "brak trafień: {per_frame:?}"
    );
    assert!(
        per_frame.get("tower@16").copied().unwrap_or(0) > 0,
        "{per_frame:?}"
    );
    assert!(
        per_frame.get("boulder@16").copied().unwrap_or(0) > 0,
        "{per_frame:?}"
    );
}

// ------------------------------------------------------------ FQ-SPEED-Q1

const SPEED_VECTORS: &str = include_str!("p6_k5loop_wiring_a_pin_vectors/speed_vectors.json");

/// R-RUSTPORT-P4-FQ-SPEED-Q1: wektory prędkości JAWNIE rozbieżne z pinem przy danym `speedMul`. Dawne pozycje (dług
/// MARCH-INCREMENTAL-RESZTA, zadanie #402) zamknięte w R-RUSTPORT-P4-MARCH-RESZTA-Q1 (`dyspozycje/autobot/runs/
/// R-RUSTPORT-P4-MARCH-RESZTA-Q1/01-operator-r1.md`): `fq_wzg_mix_d5_mury_155` x2 i `p3_las_jazda_d6l_mury_111` x256/x512
/// (kawaleria krok po kroku, D-MR-1), `p3_wzg_mix_d5_palisada_156` x32 (skutki ucieczki w chwili `start`, D-MR-2) — lista
/// PUSTA.
///
/// Test pada, gdy pozycja z listy zacznie się zgadzać (lista do skrócenia) albo gdy rozjedzie się wektor spoza listy.
const ROZBIEZNE_FQ_SPEED_402: [(&str, f64); 0] = [];

/// R-RUSTPORT-P4-FQ-SPEED-Q1: `SiegeBattleSession::set_speed_idx` / `cycle_speed` / `adjust_speed_idx` jak
/// `_setSpeedIdx` / `_cycleSpeed` / `_adjustSpeedIdx` (`battleScene.ts:9518-9536`), klatka sesji `16 * speedMul`.
#[test]
fn predkosc_sesji_jak_set_speed_idx_pinu() {
    let doc = vectors();
    let data = pin_session_data();
    let v = &doc["vectors"][0];
    let mut s = SiegeBattleSession::prepare_scene(&scene_input(v), &data).unwrap();
    // Start sceny: `speedIdx = 0`, `speedMul = 1` (`:2554-2555`, `:3370`).
    assert_eq!((s.speed_idx(), s.speed_mul(), s.frame_ms()), (0, 1.0, 16.0));
    assert_eq!(s.set_speed_idx(2, false), 4.0);
    assert_eq!((s.speed_idx(), s.frame_ms()), (2, 64.0));
    // `_cycleSpeed` zawija 512 → 1.
    assert_eq!(s.set_speed_idx(9, false), 512.0);
    assert_eq!(s.frame_ms(), 8192.0);
    assert_eq!(s.cycle_speed(), 1.0);
    assert_eq!(s.speed_idx(), 0);
    assert_eq!(s.cycle_speed(), 2.0);
    // Panel ± bez zawijania.
    assert_eq!(s.adjust_speed_idx(-5), 1.0);
    assert_eq!(s.adjust_speed_idx(100), 512.0);
    assert_eq!(s.adjust_speed_idx(1), 512.0);
    assert_eq!(s.adjust_speed_idx(-1), 256.0);
    assert_eq!(s.set_speed_idx(-1, false), 512.0, "JS ((idx % n) + n) % n");
    assert_eq!(s.set_speed_idx(-1, true), 1.0);
    // W trakcie bitwy (pin: „Safe to call mid-battle”, `:9535`).
    s.play();
    assert_eq!(s.set_speed_idx(3, false), 8.0);
    // Pierwsza klatka tylko ustawia `vLastWall` (`_advanceVClock` `:9502`), druga przesuwa `vNow` o `16 * 8`.
    s.step(16.0).unwrap();
    assert_eq!(s.clock().v_now, 0.0);
    s.step(16.0).unwrap();
    assert_eq!(
        s.clock().v_now,
        128.0,
        "jedna klatka 16 ms ściany = 16 * 8 ms wirtualnych"
    );
}

/// R-RUSTPORT-P4-FQ-SPEED-Q1: PEŁNE bitwy wektorów przy `speedMul` 2..512 (`speed_vectors.json`, generator
/// `WIRING_A_SPEED_VECTORS=...`: każdy scenariusz `vectors.json` z klatką produkcyjną, prędkość ustawiona metodą pinu
/// `_setSpeedIdx` przed `play()`; przewijanie z `FF_STEP_MS = 16 * speedMul` i czas rzeczywisty z klatkami 16 ms ściany)
/// bajt w bajt z sesją przy [`SiegeBattleSession::set_speed_idx`], poza jawną listą [`ROZBIEZNE_FQ_SPEED_402`]. Przy
/// okazji kontrakt czasu akcji z rendererem (`PlaybackOpts::frame_ms`): `Melee`/`Shot`/`TowerShot`/`Boulder`/`Move` w
/// chwili siatki klatki `frame_raf(16 * speedMul, nominał)`, `Ram` nominalnie.
#[test]
fn predkosc_bitwy_wektory_pinu_bajt_w_bajt() {
    use civ_engine::domain::siege_tactics_actions::{BattleAction, TimedAction};
    use civ_engine::domain::siege_tactics_loop::frame_raf;
    let base = vectors();
    let doc: Value = serde_json::from_str(SPEED_VECTORS).unwrap();
    assert_eq!(doc["pin"], PIN);
    assert_eq!(
        doc["pinSha256"], PIN_SHA256,
        "wektory prędkości z innego tekstu pinu"
    );
    let data = pin_session_data();
    let by_name: BTreeMap<&str, &Value> = base["vectors"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| (v["name"].as_str().unwrap(), v))
        .collect();
    let mut speeds = BTreeMap::<u64, usize>::new();
    let mut rozbiezne = Vec::new();
    let mut zgodne_z_listy = Vec::new();
    let mut n_akcji = BTreeMap::<&str, usize>::new();
    for sv in doc["vectors"].as_array().unwrap() {
        let name = sv["name"].as_str().unwrap();
        let k = f(&sv["speedMul"]);
        let bv = by_name[name];
        assert!(
            bv["frameMs"].is_null(),
            "{name}: tylko scenariusze z klatką produkcyjną"
        );
        assert_eq!(sv["mode"], bv["mode"]);
        let mut s = SiegeBattleSession::prepare_scene(&scene_input(bv), &data).unwrap();
        assert_eq!(s.set_speed_idx(speed_idx_of(k), false), k);
        let frame = s.frame_ms();
        assert_eq!(frame, 16.0 * k);
        let mut check = |acts: &[TimedAction]| {
            for a in acts {
                let (kind, got, want) = match a.action {
                    BattleAction::Melee { hit_at, .. } => {
                        ("melee", hit_at - a.t0, frame_raf(frame, 150.0))
                    }
                    BattleAction::Shot { land_at, .. } => {
                        ("shot", land_at - a.t0, frame_raf(frame, 380.0))
                    }
                    BattleAction::Move { arrive_at, .. } => {
                        ("move", arrive_at - a.t0, frame_raf(frame, 240.0))
                    }
                    BattleAction::TowerShot { land_at, .. } => {
                        ("tower", land_at - a.t0, frame_raf(frame, 380.0))
                    }
                    BattleAction::Boulder { land_at, .. } => {
                        ("boulder", land_at - a.t0, frame_raf(frame, 700.0))
                    }
                    BattleAction::Ram { until, .. } => ("ram", until - a.t0, 320.0),
                    _ => continue,
                };
                assert_eq!(got, want, "{name} x{k}: {kind} w t0 {}", a.t0);
                *n_akcji.entry(kind).or_default() += 1;
            }
        };
        let out = match sv["mode"].as_str().unwrap() {
            "skip" => {
                s.play();
                check(&s.battle_loop_mut().take_actions());
                check(&s.skip().unwrap().actions);
                s.finish().unwrap()
            }
            "realtime" => {
                let mut frames = 0;
                while s.phase() != SessionPhase::Finished {
                    check(&s.step(FRAME_MS).unwrap().actions);
                    frames += 1;
                    assert!(frames < MAX_FRAMES, "bitwa bez końca");
                }
                s.finish().unwrap()
            }
            m => panic!("tryb {m}"),
        };
        // Porównanie z oczekiwaniem pinu przy tej prędkości (wejście z `vectors.json`, wynik z `speed_vectors.json`).
        let mut cmp = bv.clone();
        cmp["expect"] = sv["expect"].clone();
        let d = diff(&cmp, &out);
        let listed = ROZBIEZNE_FQ_SPEED_402.contains(&(name, k));
        if listed && d.is_empty() {
            zgodne_z_listy.push(format!("{name} x{k}"));
        }
        if !listed && !d.is_empty() {
            rozbiezne.push(format!("{name} x{k}: {}", d.join("; ")));
        }
        *speeds.entry(k as u64).or_default() += 1;
    }
    assert!(rozbiezne.is_empty(), "rozbieżne z pinem: {rozbiezne:#?}");
    assert!(
        zgodne_z_listy.is_empty(),
        "zgodne mimo listy długu #402 (skróć listę): {zgodne_z_listy:?}"
    );
    // Pokrycie: wszystkie prędkości > 1 z `SPEED_STEPS` i każdy rodzaj akcji z czasem.
    let want: Vec<u64> = SPEED_STEPS[1..].iter().map(|k| *k as u64).collect();
    assert_eq!(speeds.keys().copied().collect::<Vec<_>>(), want);
    for kind in ["melee", "shot", "move", "tower", "boulder"] {
        assert!(
            n_akcji.get(kind).copied().unwrap_or(0) > 0,
            "brak akcji {kind}: {n_akcji:?}"
        );
    }
    eprintln!("FQ-SPEED: {speeds:?} akcje {n_akcji:?}");
}

// ------------------------------------------------------------ FQ-SPEED-MIDCHANGE-VEC-Q1 (#412)

const SPEED_CHANGE_VECTORS: &str =
    include_str!("p6_k5loop_wiring_a_pin_vectors/speed_change_vectors.json");

/// R-RUSTPORT-P4-412-FQ-SPEED-MIDCHANGE-VEC-Q1: wektory zmiany prędkości W TRAKCIE bitwy (`speed_change_vectors.json`,
/// generator `WIRING_A_SPEED_CHANGE_VECTORS=1`). Nadpisanie ścieżką `WIRING_A_SPEED_CHANGE_FILE` (tylko diagnostyka:
/// kandydaci generatora z `WIRING_A_OUT`).
fn speed_change_vectors() -> Value {
    let doc: Value = match std::env::var("WIRING_A_SPEED_CHANGE_FILE") {
        Ok(p) => serde_json::from_str(&std::fs::read_to_string(p).unwrap()).unwrap(),
        Err(_) => serde_json::from_str(SPEED_CHANGE_VECTORS).unwrap(),
    };
    assert_eq!(doc["pin"], PIN);
    assert_eq!(
        doc["pinSha256"], PIN_SHA256,
        "wektory zmiany prędkości z innego tekstu pinu"
    );
    assert_eq!(f(&doc["frameWallMs"]), FRAME_MS);
    doc
}

/// R-RUSTPORT-P4-412-FQ-SPEED-MIDCHANGE-VEC-Q1 (D-412-2): wektory zmiany prędkości w trakcie bitwy JAWNIE rozbieżne z
/// pinem (zmierzone przez Operatora r1, 9/40; w każdym pierwsza różnica PO pierwszej zmianie, przed nią zgodne).
/// Klasy (raport `dyspozycje/autobot/runs/R-RUSTPORT-P4-412-FQ-SPEED-MIDCHANGE-VEC-Q1/01-operator-r1.md`):
/// L = zmiana w trakcie wypadu wręcz przed ciosem (`lunging`): ciało liczy chwilę ciosu i ogon wypadu w `start` siatką
/// klatki sprzed zmiany (`siege_tactics_loop.rs` `frame_raf(self.frame_ms, …)`, D-FQ-1), pin sprawdza `localT >= BLOW_HIT_T`
/// w każdej klatce `_raf` nową siatką (`battleScene.ts:9118-9124`) — cios o klatkę wcześniej/później; R = pozostałe
/// (zmiana przy pocisku tuż przed trafieniem, zmiana tury / klatki przy innym odcinku ciała w toku). Bez poprawki kodu
/// silnika w tym temacie (D-412-2: rozbieżność = osobny temat). Test pada, gdy pozycja z listy zacznie się zgadzać albo
/// rozjedzie się wektor spoza listy.
/// R-RUSTPORT-P4-413-FQ-SPEED-MIDCHANGE-DIV-Q1: lista pusta (9 -> 0) po naprawie odcinków `_raf` w toku
/// (`SiegeLoop::respeed`, ogon wypadu z chwili ciosu, trafienie strzału w klatce odpalenia; raport
/// `dyspozycje/autobot/runs/R-RUSTPORT-P4-413-FQ-SPEED-MIDCHANGE-DIV-Q1/01-operator-r1.md`).
const ROZBIEZNE_FQ_SPEED_MIDCHANGE: [&str; 0] = [];

/// Mutant sterownika zmiany prędkości (kontrola czułości wektorów; `MidMut::None` = model pinu).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum MidMut {
    /// Model pinu: `_setSpeedIdx` przed klatką `frame` (stan po klatce `frame - 1`).
    None,
    /// Zmiana prędkości w trakcie bitwy pominięta (wszystkie zmiany).
    Skip,
    /// Pominięta każda zmiana poza pierwszą (wektory z wieloma zmianami).
    SkipLater,
    /// Zmiana o klatkę za późno (po kroku klatki `frame`).
    Late,
    /// Zmiana o klatkę za wcześnie.
    Early,
    /// Zły krok `SPEED_STEPS` (sąsiedni indeks).
    WrongSpeed,
    /// Zegar przyspieszony, ale siatka klatki ciała (`frame_ms`, D-FQ-1) bez przeliczenia (stara klatka).
    OldGrid,
    /// Siatka klatki ciała nowa, zegar (`speedMul`, `_scaledWallDelta`) stary.
    NewGridOldClock,
    /// Siatka klatki ciała zawsze produkcyjna 16 ms po zmianie (zegar nowy).
    Grid16,
}

const MID_MUTANTS: [MidMut; 8] = [
    MidMut::Skip,
    MidMut::SkipLater,
    MidMut::Late,
    MidMut::Early,
    MidMut::WrongSpeed,
    MidMut::OldGrid,
    MidMut::NewGridOldClock,
    MidMut::Grid16,
];

/// Stan sesji w chwili zastosowanej zmiany: (klatka, `vNow`, `roundNo`, `speedMul` przed, po).
type ChangeAt = (u64, f64, i64, f64, f64);

/// Wynik przebiegu wektora zmiany prędkości.
struct MidRun {
    at_change: Vec<ChangeAt>,
    /// Strumień zdarzeń sesji (format porównania [`pin_event_key`]).
    events: Vec<String>,
    /// Czas `t0` (`vNow`) każdego zdarzenia z `events` (ta sama kolejność).
    event_t: Vec<f64>,
    /// Indeks pierwszego zdarzenia różnego od pinu (`None` = zgodny).
    first_div: Option<usize>,
    frames: u64,
    out: Option<Result<SessionOutcome, SessionError>>,
}

/// Zdarzenie pinu `[vNow, 'C', aktor, cel, dmg, wynik]` / `[vNow, 'R'|'K', jedn]` / `[vNow, 'D', jedn, dmg]` jako klucz
/// porównania (liczby jako bity `f64`, niezależnie od zapisu `1` / `1.0`).
fn pin_event_key(e: &Value) -> String {
    let a = e.as_array().unwrap();
    let t = hex_bits(f(&a[0]));
    let s = |i: usize| a[i].as_str().unwrap();
    match s(1) {
        "C" => format!("{t} C {} {} {} {}", s(2), s(3), hex_bits(f(&a[4])), s(5)),
        "D" => format!("{t} D {} {}", s(2), hex_bits(f(&a[3]))),
        k @ ("R" | "K") => format!("{t} {k} {}", s(2)),
        k => panic!("rodzaj zdarzenia {k}"),
    }
}

/// Zmiana prędkości w sesji wg modelu pinu albo mutanta.
fn apply_mid_change(s: &mut SiegeBattleSession, k: f64, m: MidMut) {
    let idx = speed_idx_of(k);
    match m {
        MidMut::WrongSpeed => {
            let n = i64::try_from(SPEED_STEPS.len()).unwrap();
            let wrong = if idx + 1 < n { idx + 1 } else { idx - 1 };
            s.set_speed_idx(wrong, false);
        }
        MidMut::OldGrid => {
            let old = s.battle_loop().env.body.frame_ms;
            s.set_speed_idx(idx, false);
            s.battle_loop_mut().env.body.frame_ms = old;
        }
        MidMut::NewGridOldClock => {
            let old_idx = i64::try_from(s.speed_idx()).unwrap();
            s.set_speed_idx(idx, false);
            let grid = s.battle_loop().env.body.frame_ms;
            s.set_speed_idx(old_idx, false);
            s.battle_loop_mut().env.body.frame_ms = grid;
        }
        MidMut::Grid16 => {
            s.set_speed_idx(idx, false);
            s.battle_loop_mut().env.body.frame_ms = FRAME_MS;
        }
        _ => assert_eq!(s.set_speed_idx(idx, false), k),
    }
}

/// Przebieg wektora zmiany prędkości: wejście z `vectors.json` (scenariusz bazowy), czas rzeczywisty (klatki 16 ms
/// ściany), prędkość startowa i zmiany `set_speed_idx` przed klatką z wektora (model pinu albo mutant). Zdarzenia
/// sesji `Clash`/`Rout`/`Kill`/`Damage` (= `_pushClash`/`_startRout`/`_startFade`/`_spawnDamageLabel` pinu) porównywane na
/// bieżąco z `events` pinu; `stop_on_div` kończy przebieg na pierwszej różnicy (mutanty).
fn run_midchange(
    bv: &Value,
    sv: &Value,
    data: &SessionData,
    m: MidMut,
    stop_on_div: bool,
) -> MidRun {
    use civ_engine::domain::siege_tactics_actions::{Actor, BattleAction};
    use civ_engine::domain::siege_tactics_blow::ClashTag;
    use civ_engine::domain::siege_tactics_end::BattleSide;
    use civ_engine::domain::siege_tactics_turnseq::UnitRef;
    let mut s = SiegeBattleSession::prepare_scene(&scene_input(bv), data).unwrap();
    if let Some(k) = sv["speedMul"].as_f64() {
        assert_eq!(s.set_speed_idx(speed_idx_of(k), false), k);
    }
    // R-RUSTPORT-P4-414 (Obrona r1, Z1/Z3): doktryna jednostek z wektora przed pierwszą klatką (generator: `sc.doctrine`,
    // pole `ru.unitDoctrine` ustawione przed `play()`, jak w [`run_move_order_vector`]).
    apply_vector_doctrine(&mut s, sv, bv);
    let ids = s.roster_ids().clone();
    let key = |u: UnitRef| {
        let side = usize::from(u.side != BattleSide::Attacker);
        format!("{}:{}", ["atk", "def"][side], ids[side][u.idx])
    };
    let pin: Vec<String> = sv["events"]
        .as_array()
        .unwrap()
        .iter()
        .map(pin_event_key)
        .collect();
    let changes = sv["changes"].as_array().unwrap();
    let mut run = MidRun {
        at_change: Vec::new(),
        events: Vec::new(),
        event_t: Vec::new(),
        first_div: None,
        frames: 0,
        out: None,
    };
    let mut ci = 0;
    while s.phase() != SessionPhase::Finished {
        let frame = run.frames + 1;
        while let Some(c) = changes.get(ci) {
            let want = c["frame"].as_u64().unwrap();
            let at = match m {
                MidMut::Late => want + 1,
                MidMut::Early => want - 1,
                _ => want,
            };
            if frame != at {
                break;
            }
            ci += 1;
            if m == MidMut::Skip || (m == MidMut::SkipLater && ci > 1) {
                continue;
            }
            let k = f(&c["speedMul"]);
            run.at_change.push((
                frame,
                s.clock().v_now,
                s.battle_loop().st.round_no,
                s.speed_mul(),
                k,
            ));
            apply_mid_change(&mut s, k, m);
        }
        let rep = match s.step(FRAME_MS) {
            Ok(r) => r,
            Err(e) => {
                run.out = Some(Err(e));
                return run;
            }
        };
        run.frames += 1;
        assert!(run.frames < u64::from(MAX_FRAMES), "bitwa bez końca");
        for a in rep.actions {
            let t = hex_bits(a.t0);
            let row = match a.action {
                BattleAction::Clash {
                    attacker,
                    target,
                    dmg,
                    tag,
                    ..
                } => {
                    let who = match attacker {
                        Actor::Unit(u) => key(u),
                        Actor::Tower(row) => format!("wieza:{row}"),
                    };
                    let tag = match tag {
                        ClashTag::Plain => "",
                        ClashTag::Padl => "padl",
                        ClashTag::Rout => "rout",
                    };
                    format!("{t} C {who} {} {} {tag}", key(target), hex_bits(dmg))
                }
                BattleAction::Damage { target, dmg } => {
                    format!("{t} D {} {}", key(target), hex_bits(dmg))
                }
                BattleAction::Rout { unit } => format!("{t} R {}", key(unit)),
                BattleAction::Kill { unit } => format!("{t} K {}", key(unit)),
                _ => continue,
            };
            if run.first_div.is_none() && pin.get(run.events.len()) != Some(&row) {
                run.first_div = Some(run.events.len());
            }
            run.events.push(row);
            run.event_t.push(a.t0);
        }
        if stop_on_div && run.first_div.is_some() {
            return run;
        }
    }
    if run.first_div.is_none() && run.events.len() != pin.len() {
        run.first_div = Some(run.events.len());
    }
    run.out = Some(s.finish());
    run
}

/// Różnice przebiegu z wektorem pinu (zdarzenia, liczba klatek, wynik); pusta lista = bajt w bajt.
fn mid_diff(bv: &Value, sv: &Value, run: MidRun) -> Vec<String> {
    let mut d = Vec::new();
    if let Some(i) = run.first_div {
        d.push(format!(
            "zdarzenie {i}: {:?} != pin {:?}",
            run.events.get(i),
            sv["events"].get(i).map(pin_event_key)
        ));
    }
    if Some(run.frames) != sv["frames"].as_u64() {
        d.push(format!("klatek {} != {}", run.frames, sv["frames"]));
    }
    match run.out {
        Some(Ok(out)) => {
            let mut cmp = bv.clone();
            cmp["expect"] = sv["expect"].clone();
            d.extend(diff(&cmp, &out));
        }
        Some(Err(e)) => d.push(format!("błąd sesji {e:?}")),
        None => d.push("przebieg przerwany".to_owned()),
    }
    d
}

/// R-RUSTPORT-P4-412 (obrona, Uwaga 1 Evaluatora): dla wektora z listy [`ROZBIEZNE_FQ_SPEED_MIDCHANGE`] przebieg do
/// pierwszej zmiany prędkości musi być zgodny z pinem: chwila pierwszej zmiany (klatka, `vNow`, `roundNo`, prędkość przed
/// i po) równa pinowi, a pierwsze rozbieżne zdarzenie (po stronie Rusta i pinu) ma `vNow` nie mniejsze niż `vNow` pierwszej
/// zmiany. `None` = rozbieżność wyłącznie po zmianie (dopuszczona listą); `Some` = opis regresji przed zmianą.
fn przed_pierwsza_zmiana(sv: &Value, run: &MidRun) -> Option<String> {
    let c = &sv["changes"].as_array().unwrap()[0];
    let want: ChangeAt = (
        c["frame"].as_u64().unwrap(),
        f(&c["vNow"]),
        c["roundNo"].as_i64().unwrap(),
        f(&c["from"]),
        f(&c["speedMul"]),
    );
    match run.at_change.first() {
        Some(got) if *got == want => {}
        got => return Some(format!("chwila pierwszej zmiany {got:?} != pin {want:?}")),
    }
    let i = run.first_div?;
    let t_change = want.1;
    let pin_t = sv["events"].get(i).map(|e| f(&e[0]));
    let rust_t = run.event_t.get(i).copied();
    let before = |t: Option<f64>| t.is_some_and(|t| t < t_change);
    (before(rust_t) || before(pin_t)).then(|| {
        format!(
            "zdarzenie {i} przed zmianą (vNow zmiany {t_change}): Rust {:?} t={rust_t:?}, pin {:?} t={pin_t:?}",
            run.events.get(i),
            sv["events"].get(i).map(pin_event_key)
        )
    })
}

fn base_by_name(base: &Value) -> BTreeMap<String, Value> {
    base["vectors"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| (v["name"].as_str().unwrap().to_owned(), v.clone()))
        .collect()
}

/// R-RUSTPORT-P4-412-FQ-SPEED-MIDCHANGE-VEC-Q1: zmiana prędkości bitwy W TRAKCIE walki (pin `_setSpeedIdx`
/// `battleScene.ts:9518-9527`, „Safe to call mid-battle” `:9535`; `_scaledWallDelta` `:9512-9515` skaluje deltę ścienną od
/// następnej klatki `_raf`) bajt w bajt z wykonaniem tekstu pinu: chwila zmiany (klatka, `vNow`, `roundNo`, prędkość
/// przed i po), strumień zdarzeń (`_pushClash`/`_startRout`/`_startFade`/`_spawnDamageLabel` = `Clash`/`Rout`/`Kill`/
/// `Damage` z czasem `vNow`), liczba klatek do końca i wynik (zwycięzca, tura, wyłom, rzuty, HP/śmierć/rozbicie/zejście
/// każdej jednostki). Pokrycie: ≥ 24 przypadki, zmiany w górę i w dół, chwile zmiany z pociskiem w locie, tuż przed
/// trafieniem (zmiana przesuwa trafienie o klatkę), w trakcie kroku ruchu i wypadu wręcz, bitwy z wieloma zmianami.
#[test]
fn zmiana_predkosci_w_trakcie_bitwy_wektory_pinu_bajt_w_bajt() {
    let by_name = base_by_name(&vectors());
    let doc = speed_change_vectors();
    let data = pin_session_data();
    let list = doc["vectors"].as_array().unwrap();
    let mut rozbiezne = Vec::new();
    let mut zgodne_z_listy = Vec::new();
    let mut przed_zmiana = Vec::new();
    let mut straz_sprawdzona = false;
    let mut n_listed = 0;
    let (mut n_changes, mut multi, mut up, mut down, mut n_events) = (0, 0, 0, 0, 0);
    let mut cov = BTreeMap::<&str, usize>::new();
    let mut pairs = std::collections::BTreeSet::<(u64, u64)>::new();
    let mut rounds = std::collections::BTreeSet::<i64>::new();
    for sv in list {
        let name = sv["name"].as_str().unwrap();
        let bv = &by_name[sv["base"].as_str().unwrap()];
        assert!(bv["frameMs"].is_null(), "{name}: tylko klatka produkcyjna");
        assert_eq!(sv["mode"], "realtime");
        assert_eq!(sv["expect"]["otherRandom"], 0, "{name}");
        let changes = sv["changes"].as_array().unwrap();
        assert_eq!(
            changes.len(),
            sv["wanted"].as_array().unwrap().len(),
            "{name}: wszystkie zadane zmiany zastosowane w pinie"
        );
        let run = run_midchange(bv, sv, &data, MidMut::None, false);
        let mut d = Vec::new();
        if run.at_change.len() != changes.len() {
            d.push(format!(
                "zmian {} != {}",
                run.at_change.len(),
                changes.len()
            ));
        }
        for (c, got) in changes.iter().zip(&run.at_change) {
            let want: ChangeAt = (
                c["frame"].as_u64().unwrap(),
                f(&c["vNow"]),
                c["roundNo"].as_i64().unwrap(),
                f(&c["from"]),
                f(&c["speedMul"]),
            );
            if *got != want {
                d.push(format!("chwila zmiany {got:?} != pin {want:?}"));
            }
        }
        n_events += run.events.len();
        let listed = ROZBIEZNE_FQ_SPEED_MIDCHANGE.contains(&name);
        if listed {
            // Uwaga 1 Evaluatora #412: pozycja listy rozbieżności nie może maskować regresji PRZED zmianą prędkości.
            if let Some(e) = przed_pierwsza_zmiana(sv, &run) {
                przed_zmiana.push(format!("{name}: {e}"));
            }
        }
        // R-RUSTPORT-P4-413: lista rozbieżności pusta (9 -> 0), więc kontrola czułości strażnika idzie na pierwszym
        // wektorze listy, a przy pustej liście na pierwszym wektorze pliku ze zdarzeniem przed zmianą (strażnik nadal
        // pilnuje każdej przyszłej pozycji listy).
        if listed || ROZBIEZNE_FQ_SPEED_MIDCHANGE.is_empty() {
            // Czułość strażnika: pierwsze zdarzenie pinu przed zmianą podmienione w kopii wektora (symulowana regresja
            // przy stałej prędkości) musi zostać wykryte. Raz na test (pierwsza pozycja listy ze zdarzeniem przed zmianą).
            let t_change = f(&changes[0]["vNow"]);
            let pre = sv["events"]
                .as_array()
                .unwrap()
                .iter()
                .position(|e| f(&e[0]) < t_change);
            if let (false, Some(j)) = (straz_sprawdzona, pre) {
                let mut zle = sv.clone();
                zle["events"][j][2] = Value::from("atk:regresja");
                let r = run_midchange(bv, &zle, &data, MidMut::None, true);
                assert!(
                    przed_pierwsza_zmiana(&zle, &r).is_some(),
                    "{name}: strażnik nie wykrył regresji przed zmianą (zdarzenie {j})"
                );
                straz_sprawdzona = true;
            }
        }
        d.extend(mid_diff(bv, sv, run));
        if listed && d.is_empty() {
            zgodne_z_listy.push(name.to_owned());
        }
        if listed {
            // Pokrycie liczone wyłącznie z wektorów zgodnych z pinem.
            n_listed += 1;
            continue;
        }
        if !d.is_empty() {
            rozbiezne.push(format!("{name}: {}", d.join("; ")));
        }
        if changes.len() > 1 {
            multi += 1;
        }
        for c in changes {
            n_changes += 1;
            let (a, b) = (f(&c["from"]), f(&c["speedMul"]));
            pairs.insert((a as u64, b as u64));
            if b > a {
                up += 1;
            } else {
                down += 1;
            }
            rounds.insert(c["roundNo"].as_i64().unwrap());
            for k in ["inFlight", "preHit", "moving", "lunging"] {
                if c[k].as_u64().unwrap() > 0 {
                    *cov.entry(k).or_default() += 1;
                }
            }
        }
    }
    assert!(
        rozbiezne.is_empty(),
        "zmiana prędkości w trakcie: rozbieżne z pinem: {rozbiezne:#?}"
    );
    assert!(
        straz_sprawdzona || std::env::var("WIRING_A_SPEED_CHANGE_FILE").is_ok(),
        "kontrola czułości strażnika przed zmianą nie wykonana"
    );
    assert!(
        przed_zmiana.is_empty(),
        "pozycje listy ROZBIEZNE_FQ_SPEED_MIDCHANGE rozbieżne PRZED pierwszą zmianą prędkości (regresja przy stałej prędkości): {przed_zmiana:#?}"
    );
    assert!(
        zgodne_z_listy.is_empty(),
        "zgodne mimo listy ROZBIEZNE_FQ_SPEED_MIDCHANGE (skróć listę): {zgodne_z_listy:?}"
    );
    assert_eq!(
        n_listed,
        ROZBIEZNE_FQ_SPEED_MIDCHANGE.len(),
        "pozycja listy rozbieżności bez wektora w pliku"
    );
    // Kryteria pokrycia (dispatch #412): ≥ 24 przypadki, różne pary i tury zmiany, pocisk w locie / tuż przed
    // trafieniem, krok ruchu i wypad w trakcie animacji, zmiany w górę i w dół, bitwy z wieloma zmianami.
    if std::env::var("WIRING_A_SPEED_CHANGE_FILE").is_err() {
        assert!(
            list.len() - n_listed >= 24,
            "zgodnych przypadków {}",
            list.len() - n_listed
        );
        assert!(pairs.len() >= 6, "par prędkości {pairs:?}");
        assert!(rounds.len() >= 6, "tur zmiany {rounds:?}");
        assert!(up > 0 && down > 0, "w górę {up}, w dół {down}");
        assert!(multi >= 3, "bitew z wieloma zmianami {multi}");
        for k in ["inFlight", "preHit", "moving", "lunging"] {
            assert!(
                cov.get(k).copied().unwrap_or(0) > 0,
                "brak chwili {k}: {cov:?}"
            );
        }
        assert!(n_events > 0, "brak zdarzeń");
    }
    eprintln!(
        "FQ-SPEED-MIDCHANGE: przypadków {} (zgodnych {}, jawnie rozbieżnych {n_listed}), zmian {n_changes} (w górę {up}, w dół {down}, bitew wielokrotnych {multi}), par {pairs:?}, tur {rounds:?}, chwile {cov:?}, zdarzeń {n_events}",
        list.len(),
        list.len() - n_listed
    );
}

/// R-RUSTPORT-P4-412-FQ-SPEED-MIDCHANGE-VEC-Q1 (kontrola czułości): każdy mutant sterownika zmiany prędkości
/// ([`MID_MUTANTS`]: pominięta zmiana, pominięte zmiany poza pierwszą, klatka za późno / za wcześnie, zły krok
/// `SPEED_STEPS`, siatka klatki ciała bez przeliczenia, siatka nowa przy starym zegarze, siatka 16 ms) rozjeżdża się z
/// wektorami pinu na co najmniej jednym przypadku (zdarzenia, liczba klatek albo wynik). Test pada, gdy któryś mutant
/// przechodzi wszystkie wektory (wektory nie pilnowałyby tej własności).
#[test]
fn zmiana_predkosci_w_trakcie_mutanty_sterownika_daja_fail() {
    let by_name = base_by_name(&vectors());
    let doc = speed_change_vectors();
    let data = pin_session_data();
    let list = doc["vectors"].as_array().unwrap();
    let mut killed = BTreeMap::<String, usize>::new();
    for m in MID_MUTANTS {
        let mut n = 0;
        // Tylko wektory zgodne z pinem (pozycje listy rozbieżności rozjeżdżają się także bez mutanta).
        for sv in list
            .iter()
            .filter(|sv| !ROZBIEZNE_FQ_SPEED_MIDCHANGE.contains(&sv["name"].as_str().unwrap()))
        {
            let bv = &by_name[sv["base"].as_str().unwrap()];
            if !mid_diff(bv, sv, run_midchange(bv, sv, &data, m, true)).is_empty() {
                n += 1;
            }
        }
        killed.insert(format!("{m:?}"), n);
    }
    eprintln!(
        "FQ-SPEED-MIDCHANGE mutanty (rozbieżne przypadki z {} zgodnych z pinem): {killed:?}",
        list.len() - ROZBIEZNE_FQ_SPEED_MIDCHANGE.len()
    );
    let survived: Vec<_> = killed.iter().filter(|(_, n)| **n == 0).collect();
    assert!(survived.is_empty(), "mutanty niezabite: {survived:?}");
}

// ------------------------------------------ R-RUSTPORT-P4-414 (FQ-SPEED-MIDCHANGE-VEC-2, klasy odcinków `_raf`)

const SPEED_CHANGE_VECTORS_2: &str =
    include_str!("p6_k5loop_wiring_a_pin_vectors/speed_change_vectors_2.json");

/// Klasy odcinków `_raf` w toku w chwili zmiany prędkości (liczniki `probe2` generatora, `changes[*]`): krok falangi
/// (`_phalanxStep` `:6635`), krok `_advanceToward` (`:7915`), wypad przed ciosem z przesunięciem ciosu o klatkę
/// (`BLOW_HIT_T`, `:9122`) i wypad po ciosie przed końcem (`BLOW_LUNGE_MS`, `:9149`).
const RAF_KLASY: [&str; 4] = ["movingPh", "movingAdv", "lungeShift", "lungeTail"];

/// Klasy wymagane w pokryciu (≥ 2 bitwy każda). Krok falangi (`movingPh`) osiąga w oblężeniu falanga atakującego z
/// doktryną jednostki `'manual'`: `_isUnitDoctrineAuto` (`battleScene.ts:17621-17623`) = false, więc `_activateUnit`
/// omija gałąź doktryny (`:6092-6098`) i dochodzi do `:6290` `_phalanxAction` → `_phalanxStep` `:6588` → `_doMove`
/// `:6635` (scenariusze `EXTRA2_SCENARIOS` generatora, Obrona r1 Z1).
const RAF_KLASY_WYMAGANE: [&str; 4] = ["movingPh", "movingAdv", "lungeShift", "lungeTail"];

/// R-RUSTPORT-P4-414 (D-414-1): wektory `speed_change_vectors_2.json` (generator `WIRING_A_SPEED_CHANGE2_VECTORS=1`);
/// nadpisanie ścieżką `WIRING_A_SPEED_CHANGE2_FILE` (tylko diagnostyka kandydatów).
fn speed_change_vectors_2() -> Value {
    let doc: Value = match std::env::var("WIRING_A_SPEED_CHANGE2_FILE") {
        Ok(p) => serde_json::from_str(&std::fs::read_to_string(p).unwrap()).unwrap(),
        Err(_) => serde_json::from_str(SPEED_CHANGE_VECTORS_2).unwrap(),
    };
    assert_eq!(doc["pin"], PIN);
    assert_eq!(
        doc["pinSha256"], PIN_SHA256,
        "wektory zmiany prędkości (klasy `_raf`) z innego tekstu pinu"
    );
    assert_eq!(f(&doc["frameWallMs"]), FRAME_MS);
    doc
}

/// R-RUSTPORT-P4-414 (Obrona r1, Z1): doktryna jednostek wektora (`doctrine = { atk, def }`, wartość albo lista per
/// indeks rosteru `a<i>`/`d<i>`, napis pinu `battleScene.ts:1938`) w polu `unit_doctrine` ciała przed pierwszą klatką —
/// odpowiednik `ru.unitDoctrine = x` generatora przed `play()`. Brak pola `doctrine` = bez zmian (wektory bez doktryny).
fn apply_vector_doctrine(s: &mut SiegeBattleSession, sv: &Value, bv: &Value) {
    use civ_engine::domain::siege_tactics_doctrine_state::GroupDoctrine;
    let ids = s.roster_ids().clone();
    for (ix, side, pfx) in [(0usize, "atk", 'a'), (1, "def", 'd')] {
        let d = &sv["doctrine"][side];
        if d.is_null() {
            continue;
        }
        let n = bv["input"][if ix == 0 { "attacker" } else { "defender" }]
            .as_array()
            .unwrap()
            .len();
        for i in 0..n {
            let x = if d.is_array() { &d[i] } else { d };
            let Some(name) = x.as_str() else { continue };
            let doc =
                GroupDoctrine::parse(name).unwrap_or_else(|| panic!("doktryna wektora {name}"));
            let id = format!("{pfx}{i}");
            let idx = ids[ix].iter().position(|r| *r == id).expect("id rosteru");
            s.battle_loop_mut().env.body.doctrine[ix][idx].unit_doctrine = Some(doc);
        }
    }
}

/// R-RUSTPORT-P4-414: scenariusz bazowy wektora klas `_raf`: wpis `vectors.json` (wejście wektora musi być z nim równe)
/// albo — dla scenariuszy spoza `vectors.json` (`EXTRA2_SCENARIOS` generatora: falangi atakującego z doktryną
/// `'manual'`) — wejście zapisane w samym wektorze (`input`, `seed`, `battleIndex`, doktryna w `doctrine`).
fn base2(by_name: &BTreeMap<String, Value>, sv: &Value) -> Value {
    let name = sv["name"].as_str().unwrap();
    match by_name.get(sv["base"].as_str().unwrap()) {
        Some(bv) => {
            for k in ["input", "seed", "battleIndex"] {
                assert_eq!(sv[k], bv[k], "{name}: {k} różne od vectors.json");
            }
            bv.clone()
        }
        None => {
            let mut bv = Value::Object(serde_json::Map::new());
            for k in ["input", "seed", "battleIndex"] {
                assert!(
                    !sv[k].is_null(),
                    "{name}: brak {k} w wektorze spoza vectors.json"
                );
                bv[k] = sv[k].clone();
            }
            bv
        }
    }
}

/// R-RUSTPORT-P4-414-FQ-SPEED-MIDCHANGE-VEC-2-Q1: zmiana prędkości w trakcie bitwy trafiająca w odcinek `_raf` w toku,
/// którego koniec przesuwa się na nowej siatce klatki (pin: `localT >= ms` sprawdzane w każdej klatce, `_setSpeedIdx`
/// `:9518-9527` zmienia deltę od następnej klatki): krok falangi, krok `_advanceToward`, cios wypadu wręcz o klatkę
/// wcześniej/później i koniec wypadu po ciosie. Sesja (`SiegeLoop::respeed`) bajt w bajt z wykonaniem tekstu pinu:
/// chwila każdej zmiany (klatka, `vNow`, `roundNo`, prędkość przed/po), strumień zdarzeń z czasem, liczba klatek, wynik.
/// Pokrycie: każda klasa [`RAF_KLASY_WYMAGANE`] trafiona przez zastosowaną zmianę w ≥ 2 bitwach, ≥ 8 bitew.
#[test]
fn zmiana_predkosci_w_trakcie_klasy_raf_wektory_pinu_bajt_w_bajt() {
    let by_name = base_by_name(&vectors());
    let doc = speed_change_vectors_2();
    let data = pin_session_data();
    let list = doc["vectors"].as_array().unwrap();
    let mut rozbiezne = Vec::new();
    let mut cov = BTreeMap::<&str, std::collections::BTreeSet<String>>::new();
    let mut n_events = 0;
    let mut n_extra = 0;
    for sv in list {
        let name = sv["name"].as_str().unwrap();
        let bv = &base2(&by_name, sv);
        if !by_name.contains_key(sv["base"].as_str().unwrap()) {
            n_extra += 1;
        }
        assert!(bv["frameMs"].is_null(), "{name}: tylko klatka produkcyjna");
        assert_eq!(sv["mode"], "realtime");
        assert_eq!(sv["expect"]["otherRandom"], 0, "{name}");
        let changes = sv["changes"].as_array().unwrap();
        assert_eq!(
            changes.len(),
            sv["wanted"].as_array().unwrap().len(),
            "{name}: wszystkie zadane zmiany zastosowane w pinie"
        );
        let run = run_midchange(bv, sv, &data, MidMut::None, false);
        let mut d = Vec::new();
        if run.at_change.len() != changes.len() {
            d.push(format!(
                "zmian {} != {}",
                run.at_change.len(),
                changes.len()
            ));
        }
        for (c, got) in changes.iter().zip(&run.at_change) {
            let want: ChangeAt = (
                c["frame"].as_u64().unwrap(),
                f(&c["vNow"]),
                c["roundNo"].as_i64().unwrap(),
                f(&c["from"]),
                f(&c["speedMul"]),
            );
            if *got != want {
                d.push(format!("chwila zmiany {got:?} != pin {want:?}"));
            }
            for k in RAF_KLASY {
                if c[k].as_u64().unwrap() > 0 {
                    cov.entry(k).or_default().insert(name.to_owned());
                }
            }
        }
        n_events += run.events.len();
        d.extend(mid_diff(bv, sv, run));
        if !d.is_empty() {
            rozbiezne.push(format!("{name}: {}", d.join("; ")));
        }
    }
    assert!(
        rozbiezne.is_empty(),
        "zmiana prędkości w odcinku `_raf`: rozbieżne z pinem: {rozbiezne:#?}"
    );
    if std::env::var("WIRING_A_SPEED_CHANGE2_FILE").is_err() {
        assert!(list.len() >= 8, "bitew {}", list.len());
        for k in RAF_KLASY_WYMAGANE {
            assert!(
                cov.get(k).map_or(0, std::collections::BTreeSet::len) >= 2,
                "klasa {k}: bitew z zastosowaną zmianą {:?}",
                cov.get(k)
            );
        }
        assert!(n_events > 0, "brak zdarzeń");
        // Obrona r1 (Z3): gałąź `base2` dla scenariuszy spoza `vectors.json` (falangi z doktryną `'manual'`) w użyciu.
        assert!(n_extra >= 2, "wektorów spoza vectors.json {n_extra}");
    }
    eprintln!(
        "FQ-SPEED-MIDCHANGE-2: przypadków {}, spoza vectors.json {n_extra}, zdarzeń {n_events}, klasy (bitwy): {:?}",
        list.len(),
        cov.iter().map(|(k, s)| (*k, s.len())).collect::<Vec<_>>()
    );
}

/// R-RUSTPORT-P4-414 (kontrola czułości): mutanty sterownika zmiany prędkości ([`MID_MUTANTS`]) rozjeżdżają się z
/// wektorami klas `_raf` na co najmniej jednym przypadku.
#[test]
fn zmiana_predkosci_w_trakcie_klasy_raf_mutanty_sterownika_daja_fail() {
    let by_name = base_by_name(&vectors());
    let doc = speed_change_vectors_2();
    let data = pin_session_data();
    let list = doc["vectors"].as_array().unwrap();
    let mut killed = BTreeMap::<String, usize>::new();
    for m in MID_MUTANTS {
        let n = list
            .iter()
            .filter(|sv| {
                let bv = &base2(&by_name, sv);
                !mid_diff(bv, sv, run_midchange(bv, sv, &data, m, true)).is_empty()
            })
            .count();
        killed.insert(format!("{m:?}"), n);
    }
    eprintln!(
        "FQ-SPEED-MIDCHANGE-2 mutanty (rozbieżne przypadki z {}): {killed:?}",
        list.len()
    );
    let survived: Vec<_> = killed.iter().filter(|(_, n)| **n == 0).collect();
    assert!(survived.is_empty(), "mutanty niezabite: {survived:?}");
}

// ------------------------------------------------- R-RUSTPORT-P4-406 (LANDAT-TB-TOWER-DUE-ORDER)

const TOWER_ORDER_VECTORS: &str =
    include_str!("p6_k5loop_wiring_a_pin_vectors/tower_due_order_vectors.json");

/// R-RUSTPORT-P4-406 (D-406-1): wektory kolejności trafienia wieży (`tower_due_order_vectors.json`, generator
/// `WIRING_A_TOWER_ORDER_VECTORS=16,8`): nagłówek pinu i strażnik SHA-256.
fn tower_order_vectors() -> Value {
    let v: Value = serde_json::from_str(TOWER_ORDER_VECTORS).unwrap();
    assert_eq!(v["pin"], PIN);
    assert_eq!(v["pinSha256"], PIN_SHA256, "wektory z innego tekstu pinu");
    v
}

/// Zdarzenie wektora 406 jako klucz porównania: `S` (wystrzał wieży, `:4262`), `B` (kamień katapulty, `:7555`),
/// `T` (napis tury `_beginTurn`, `:5675`) oraz `C`/`R`/`K`/`D` jak [`pin_event_key`].
fn order_event_key(e: &Value) -> String {
    let a = e.as_array().unwrap();
    let t = hex_bits(f(&a[0]));
    let s = |i: usize| a[i].as_str().unwrap();
    match s(1) {
        "S" => format!("{t} S {} {}", s(2), s(3)),
        "B" => format!("{t} B {} {}", s(2), a[3].as_i64().unwrap()),
        "T" => format!("{t} T {}", a[2].as_i64().unwrap()),
        _ => pin_event_key(e),
    }
}

/// Wystrzał wieży w sesji: `(t0, wiersz, cel, landAt)`.
type TowerFlight = (f64, i64, String, f64);
/// Kamień katapulty w sesji: `(t0, jednostka, wiersz muru, landAt)`.
type BoulderFlight = (f64, String, i64, f64);

/// Przebieg wektora 406 w sesji.
struct OrderRun {
    events: Vec<String>,
    tower: Vec<TowerFlight>,
    boulder: Vec<BoulderFlight>,
    out: Result<SessionOutcome, SessionError>,
}

/// Przebieg wektora 406 w sesji: wejście scenariusza bazowego, czas rzeczywisty (klatki 16 ms ściany, jak generator),
/// przy bliźniaku `wallFrameMs` (granica klatki 8 ms) `speedMul = wallFrameMs / 16`. Strumień zdarzeń w formacie
/// [`order_event_key`], wystrzały wież, kamienie i wynik.
fn run_tower_order(bv: &Value, tv: &Value, data: &SessionData) -> OrderRun {
    use civ_engine::domain::siege_tactics_actions::{Actor, BattleAction};
    use civ_engine::domain::siege_tactics_blow::ClashTag;
    use civ_engine::domain::siege_tactics_end::BattleSide;
    use civ_engine::domain::siege_tactics_turnseq::UnitRef;
    let mut s = SiegeBattleSession::prepare_scene(&scene_input(bv), data).unwrap();
    // Klatka ściany pinu `F` ms przy `speedMul = 1` = krok `vNow` o `F`; w sesji klatka 16 ms przy `speedMul = F / 16`.
    if let Some(ms) = tv["wallFrameMs"].as_f64() {
        s.diag_set_speed_mul(ms / FRAME_MS).unwrap();
    }
    let ids = s.roster_ids().clone();
    let key = |u: UnitRef| {
        let side = usize::from(u.side != BattleSide::Attacker);
        format!("{}:{}", ["atk", "def"][side], ids[side][u.idx])
    };
    let mut run = OrderRun {
        events: Vec::new(),
        tower: Vec::new(),
        boulder: Vec::new(),
        out: Err(SessionError::NotFinished),
    };
    let mut actions = Vec::new();
    let mut frames = 0;
    while s.phase() != SessionPhase::Finished {
        match s.step(FRAME_MS) {
            Ok(rep) => actions.extend(rep.actions),
            Err(e) => {
                run.out = Err(e);
                return run;
            }
        }
        frames += 1;
        assert!(frames < MAX_FRAMES, "bitwa bez końca");
    }
    for a in actions {
        let t = hex_bits(a.t0);
        let row = match a.action {
            BattleAction::TowerShot {
                row,
                target,
                land_at,
            } => {
                run.tower.push((a.t0, row, key(target), land_at));
                format!("{t} S wieza:{row} {}", key(target))
            }
            BattleAction::Boulder { unit, row, land_at } => {
                run.boulder.push((a.t0, key(unit), row, land_at));
                format!("{t} B {} {row}", key(unit))
            }
            BattleAction::Turn { round_no } => format!("{t} T {round_no}"),
            BattleAction::Clash {
                attacker,
                target,
                dmg,
                tag,
                ..
            } => {
                let who = match attacker {
                    Actor::Unit(u) => key(u),
                    Actor::Tower(row) => format!("wieza:{row}"),
                };
                let tag = match tag {
                    ClashTag::Plain => "",
                    ClashTag::Padl => "padl",
                    ClashTag::Rout => "rout",
                };
                format!("{t} C {who} {} {} {tag}", key(target), hex_bits(dmg))
            }
            BattleAction::Damage { target, dmg } => {
                format!("{t} D {} {}", key(target), hex_bits(dmg))
            }
            BattleAction::Rout { unit } => format!("{t} R {}", key(unit)),
            BattleAction::Kill { unit } => format!("{t} K {}", key(unit)),
            _ => continue,
        };
        run.events.push(row);
    }
    run.out = s.finish();
    run
}

/// Różnice przebiegu wektora 406 z pinem (pusta lista = bajt w bajt): strumień zdarzeń, loty wież i kamieni (chwila
/// wystrzału, wiersz, cel, `landAt` = `vNow` klatki trafienia w pinie), wynik bitwy.
fn tower_order_diff(tv: &Value, run: &OrderRun) -> Vec<String> {
    let mut d = Vec::new();
    let pin: Vec<String> = tv["events"]
        .as_array()
        .unwrap()
        .iter()
        .map(order_event_key)
        .collect();
    if let Some(i) = (0..pin.len().max(run.events.len())).find(|&i| pin.get(i) != run.events.get(i))
    {
        d.push(format!(
            "zdarzenie {i}: {:?} != pin {:?}",
            run.events.get(i),
            pin.get(i)
        ));
    }
    let pt = tv["tower"].as_array().unwrap();
    if pt.len() != run.tower.len() {
        d.push(format!(
            "wystrzałów wież {} != pin {}",
            run.tower.len(),
            pt.len()
        ));
    }
    for (p, r) in pt.iter().zip(&run.tower) {
        let ok = r.0 == f(&p[0])
            && r.1 == p[2].as_i64().unwrap()
            && r.2 == p[3].as_str().unwrap()
            && (p[1].is_null() || r.3 == f(&p[1]));
        if !ok {
            d.push(format!("wieża {r:?} != pin {p}"));
            break;
        }
    }
    let pb = tv["boulder"].as_array().unwrap();
    if pb.len() != run.boulder.len() {
        d.push(format!("kamieni {} != pin {}", run.boulder.len(), pb.len()));
    }
    for (p, r) in pb.iter().zip(&run.boulder) {
        let ok = r.0 == f(&p[0])
            && r.1 == p[2].as_str().unwrap()
            && r.2 == p[3].as_i64().unwrap()
            && (p[1].is_null() || r.3 == f(&p[1]));
        if !ok {
            d.push(format!("kamień {r:?} != pin {p}"));
            break;
        }
    }
    match &run.out {
        Ok(o) => d.extend(diff(tv, o)),
        Err(e) => d.push(format!("błąd sesji {e:?}")),
    }
    d
}

/// R-RUSTPORT-P4-406 (LANDAT-TB-TOWER-DUE-ORDER): kolejność trafienia wieży wobec innych zegarów TEJ SAMEJ klatki bajt w
/// bajt z wykonaniem tekstu pinu. Pin (`battleScene.ts:9595-9640`): `_schedule(ms)` daje `due = vNow + ms`,
/// `_drainTimers` odpala w klatce zegary z `due <= vNow` rosnąco po `due` (remis: `id`), bez przesuwania `vNow` do `due`.
/// Trafienie wieży (`_fireOneTower` `_schedule(RANGED_FLY_MS)` `:4262`) ma `due = t0 + 380` i pada w klatce `t0 + 384`
/// (krok 16 ms); inny zegar z `due ∈ (t0 + 380, t0 + 384]` pada w TEJ SAMEJ klatce PO nim (`pairFrames` wektora: lista
/// zegarów klatki w kolejności pinu). Test porównuje cały strumień zdarzeń (wystrzał `S`, kamień `B`, tura `T`,
/// `C`/`R`/`K`/`D`) i wynik każdej bitwy oraz loty wież i kamieni z chwilą trafienia w pinie (kontrakt `landAt`:
/// `t0 + 384` / `t0 + 704` przy 16 ms, D-LTB-1, zamrożony z wykonania pinu, E-3 Evaluatora #400). Czas rzeczywisty
/// (klatki 16 ms ściany), bo chwile są porównywane bezwzględnie (przewijanie po `play()` ma dług tury 1, PRE-SKIP-RAF
/// #405). Klatka 8 ms (bliźniak granicy klatki, D-PIN2-2) daje też pary z krokiem marszu `_schedule(STEP_GAP_MS)` w oknie
/// `(t0 + 380, t0 + 384]`.
#[test]
fn kolejnosc_trafienia_wiezy_w_klatce_wektory_pinu_bajt_w_bajt() {
    use civ_engine::domain::siege_tactics_loop::frame_sched;
    let by_name = base_by_name(&vectors());
    let doc = tower_order_vectors();
    let data = pin_session_data();
    let list = doc["vectors"].as_array().unwrap();
    let mut rozbiezne = Vec::new();
    let mut pairs = BTreeMap::<u64, (u64, usize)>::new();
    let mut land = BTreeMap::<String, usize>::new();
    let mut observable = 0usize;
    for tv in list {
        let name = tv["name"].as_str().unwrap();
        let bv = &by_name[tv["base"].as_str().unwrap()];
        assert!(
            bv["frameMs"].is_null(),
            "{name}: scenariusz bazowy z klatką produkcyjną"
        );
        assert_eq!(tv["mode"], "realtime", "{name}");
        assert_eq!(tv["expect"]["otherRandom"], 0, "{name}");
        let step = tv["wallFrameMs"].as_f64().unwrap_or(FRAME_MS);
        // Kontrakt czasu trafienia z PINU (nie z silnika): `fire - t0 = ceil(nominał / krok) * krok`, przy 16 ms
        // literalnie 384 / 704.
        for (k, nom, lit) in [("tower", 380.0, 384.0), ("boulder", 700.0, 704.0)] {
            for p in tv[k].as_array().unwrap() {
                if p[1].is_null() {
                    continue;
                }
                let gap = f(&p[1]) - f(&p[0]);
                assert_eq!(gap, frame_sched(step, nom), "{name}: {k} {p}");
                if step == FRAME_MS {
                    assert_eq!(gap, lit, "{name}: {k} {p}");
                }
                *land.entry(format!("{k}@{step}:{gap}")).or_default() += 1;
            }
        }
        // Pary (trafienie wieży, inny zegar z `due ∈ (due wieży, vNow klatki]`): w pinie inny zegar PO wieży.
        let pf = tv["pairFrames"].as_array().unwrap();
        let e = pairs.entry(step as u64).or_default();
        e.0 += tv["pairs"].as_u64().unwrap();
        e.1 += pf.len();
        let events: Vec<String> = tv["events"]
            .as_array()
            .unwrap()
            .iter()
            .map(order_event_key)
            .collect();
        for fr in pf {
            let t = f(&fr[0]);
            let timers = fr[1].as_array().unwrap();
            let tower = timers.iter().position(|x| x[3] == "towerHit").unwrap();
            assert!(
                timers[tower + 1..]
                    .iter()
                    .any(|x| f(&x[0]) > f(&timers[tower][0]) && f(&x[0]) <= t),
                "{name}: para w klatce {t}"
            );
            // Kolejność obserwowalna w strumieniu: w tej klatce jest trafienie wieży i co najmniej jedno inne zdarzenie.
            let tk = hex_bits(t);
            let at: Vec<&String> = events.iter().filter(|r| r.starts_with(&tk)).collect();
            if at.iter().any(|r| r.contains(" C wieza:")) && at.len() > 1 {
                observable += 1;
            }
        }
        let run = run_tower_order(bv, tv, &data);
        if std::env::var("P406_DUMP").is_ok_and(|n| n == name) {
            for (i, r) in run.events.iter().enumerate() {
                let p = tv["events"].get(i).map(order_event_key);
                eprintln!("{i} R {r} | P {p:?}");
            }
        }
        let d = tower_order_diff(tv, &run);
        if !d.is_empty() {
            rozbiezne.push(format!("{name}: {}", d.join("; ")));
        }
    }
    assert!(
        rozbiezne.is_empty(),
        "kolejność trafienia wieży: rozbieżne z pinem: {rozbiezne:#?}"
    );
    // Pokrycie: pary wieża / inny zegar przy 16 ms (model produkcyjny) i przy 8 ms, loty obu rodzajów z czasem trafienia.
    for st in [16, 8] {
        let (p, fr) = pairs.get(&st).copied().unwrap_or_default();
        assert!(p > 0 && fr > 0, "brak par przy {st} ms: {pairs:?}");
    }
    for k in [
        "tower@16:384",
        "boulder@16:704",
        "tower@8:384",
        "boulder@8:704",
    ] {
        assert!(land.get(k).copied().unwrap_or(0) > 0, "brak {k}: {land:?}");
    }
    eprintln!(
        "P4-406: wektorów {}, par (krok -> (par, klatek)) {pairs:?}, klatek pary z trafieniem wieży i innym zdarzeniem {observable}, trafienia {land:?}",
        list.len()
    );
}

// R-RUSTPORT-P4-404-K5EXEC-T3-MOVE-ORDER-Q1 (#404, T3): pełne bitwy oblężenia z doktryną `skirmish` części atakujących
// (`move_order_vectors.json`, generator `WIRING_A_MOVE_ORDER_VECTORS=1`): `_executeSkirmishDoctrineStep`
// (`battleScene.ts:18087-18124`) wydaje rozkaz ruchu, który pin wykonuje `_performPlayerOrder` (`:18297-18352`).
// Porównanie bajt w bajt: wynik bitwy ([`diff`], w tym `unported` puste — tag `doktryna-rozkaz-ruchu` zniknął),
// strumień zdarzeń `C`/`R`/`K`/`D` ([`pin_event_key`]) i ślad rozkazów (chwila, jednostka, pozycja, cel, decyzja, BFS).
const MOVE_ORDER_VECTORS: &str =
    include_str!("p6_k5loop_wiring_a_pin_vectors/move_order_vectors.json");

/// Zdarzenie pętli jako klucz porównania (format [`pin_event_key`]); `None` = akcja spoza strumienia pinu.
fn session_event_key(
    a: &civ_engine::domain::siege_tactics_actions::TimedAction,
    key: &dyn Fn(civ_engine::domain::siege_tactics_turnseq::UnitRef) -> String,
) -> Option<String> {
    use civ_engine::domain::siege_tactics_actions::{Actor, BattleAction};
    use civ_engine::domain::siege_tactics_blow::ClashTag;
    let t = hex_bits(a.t0);
    Some(match a.action {
        BattleAction::Clash {
            attacker,
            target,
            dmg,
            tag,
            ..
        } => {
            let who = match attacker {
                Actor::Unit(u) => key(u),
                Actor::Tower(row) => format!("wieza:{row}"),
            };
            let tag = match tag {
                ClashTag::Plain => "",
                ClashTag::Padl => "padl",
                ClashTag::Rout => "rout",
            };
            format!("{t} C {who} {} {} {tag}", key(target), hex_bits(dmg))
        }
        BattleAction::Damage { target, dmg } => {
            format!("{t} D {} {}", key(target), hex_bits(dmg))
        }
        BattleAction::Rout { unit } => format!("{t} R {}", key(unit)),
        BattleAction::Kill { unit } => format!("{t} K {}", key(unit)),
        _ => return None,
    })
}

/// Rozkaz pinu `{ t, u, from, to, kind, step, attack, route? }` jako klucz porównania.
fn pin_order_key(o: &Value) -> String {
    let p = |v: &Value| {
        v.as_array()
            .map_or("-".to_owned(), |a| format!("{},{}", a[0], a[1]))
    };
    let route = match o.get("route") {
        None => "nie".to_owned(),
        Some(v) => p(v),
    };
    format!(
        "{} {} {}->{} {} {} {} bfs={route}",
        hex_bits(f(&o["t"])),
        o["u"].as_str().unwrap(),
        p(&o["from"]),
        p(&o["to"]),
        o["kind"].as_str().unwrap(),
        p(&o["step"]),
        o["attack"].as_str().unwrap_or("-"),
    )
}

/// Wynik przebiegu bitwy z rozkazami ruchu.
struct MoveOrderRun {
    out: Result<SessionOutcome, SessionError>,
    events: Vec<String>,
    orders: Vec<String>,
}

fn run_move_order_vector(v: &Value, data: &SessionData) -> MoveOrderRun {
    use civ_engine::domain::player_order_move::MoveOrderStep;
    use civ_engine::domain::siege_tactics_doctrine_state::GroupDoctrine;
    use civ_engine::domain::siege_tactics_end::BattleSide;
    use civ_engine::domain::siege_tactics_turnseq::UnitRef;
    let mut s = SiegeBattleSession::prepare_scene(&scene_input(v), data).unwrap();
    let ids = s.roster_ids().clone();
    // Doktryna jednostek przed `play()` (generator: pole `ru.unitDoctrine`, wartość albo lista per indeks rosteru).
    for (ix, side, pfx) in [(0usize, "atk", 'a'), (1, "def", 'd')] {
        let d = &v["doctrine"][side];
        if d.is_null() {
            continue;
        }
        let n = v["input"][if ix == 0 { "attacker" } else { "defender" }]
            .as_array()
            .unwrap()
            .len();
        for i in 0..n {
            let x = if d.is_array() { &d[i] } else { d };
            let Some(name) = x.as_str() else { continue };
            assert_eq!(name, "skirmish", "doktryna wektora {name}");
            let id = format!("{pfx}{i}");
            let idx = ids[ix].iter().position(|r| *r == id).expect("id rosteru");
            s.battle_loop_mut().env.body.doctrine[ix][idx].unit_doctrine =
                Some(GroupDoctrine::Skirmish);
        }
    }
    let key = |u: UnitRef| {
        let side = usize::from(u.side != BattleSide::Attacker);
        format!("{}:{}", ["atk", "def"][side], ids[side][u.idx])
    };
    let mut events = Vec::new();
    let mut push = |acts: &[civ_engine::domain::siege_tactics_actions::TimedAction]| {
        for a in acts {
            if let Some(k) = session_event_key(a, &key) {
                events.push(k);
            }
        }
    };
    let mut err = None;
    match v["mode"].as_str().unwrap() {
        "skip" => {
            s.play();
            match s.skip() {
                Ok(r) => push(&r.actions),
                Err(e) => err = Some(e),
            }
        }
        "realtime" => {
            let mut frames = 0;
            while s.phase() != SessionPhase::Finished {
                match s.step(FRAME_MS) {
                    Ok(r) => push(&r.actions),
                    Err(e) => {
                        err = Some(e);
                        break;
                    }
                }
                frames += 1;
                assert!(frames < MAX_FRAMES, "bitwa bez końca");
            }
        }
        m => panic!("tryb {m}"),
    }
    let body = &s.battle_loop().env.body;
    let orders = body
        .move_orders
        .iter()
        .map(|o| {
            let (kind, step, attack) = match o.step {
                Some(MoveOrderStep::Move { col, row, .. }) => {
                    ("move", format!("{col},{row}"), "-".to_owned())
                }
                Some(MoveOrderStep::Attack(i)) => (
                    "attack",
                    "-".to_owned(),
                    key(UnitRef {
                        side: if o.unit.side == BattleSide::Attacker {
                            BattleSide::Defender
                        } else {
                            BattleSide::Attacker
                        },
                        idx: i,
                    }),
                ),
                Some(MoveOrderStep::ReachedTarget) => ("target", "-".to_owned(), "-".to_owned()),
                Some(_) => ("done", "-".to_owned(), "-".to_owned()),
                None => ("brak-terenu", "-".to_owned(), "-".to_owned()),
            };
            let route = match o.route {
                None => "nie".to_owned(),
                Some(None) => "-".to_owned(),
                Some(Some((c, r))) => format!("{c},{r}"),
            };
            format!(
                "{} {} {},{}->{},{} {kind} {step} {attack} bfs={route}",
                hex_bits(o.t),
                key(o.unit),
                o.from.0,
                o.from.1,
                o.to.0,
                o.to.1
            )
        })
        .collect();
    let out = match err {
        Some(e) => Err(e),
        None => s.finish(),
    };
    MoveOrderRun {
        out,
        events,
        orders,
    }
}

fn first_div(a: &[String], b: &[String]) -> Option<usize> {
    (0..a.len().max(b.len())).find(|&i| a.get(i) != b.get(i))
}

#[test]
fn rozkaz_ruchu_doktryny_bitwy_wektory_pinu_bajt_w_bajt() {
    let doc: Value = serde_json::from_str(MOVE_ORDER_VECTORS).unwrap();
    assert_eq!(doc["pin"], PIN);
    assert_eq!(doc["pinSha256"], PIN_SHA256, "wektory z innego tekstu pinu");
    let data = pin_session_data();
    let list = doc["vectors"].as_array().unwrap();
    assert!(list.len() >= 24, "wektorów {}", list.len());
    let mut rozbiezne = Vec::new();
    let mut cov = BTreeMap::<String, usize>::new();
    for v in list {
        let name = v["name"].as_str().unwrap();
        assert_eq!(v["expect"]["otherRandom"], 0, "{name}");
        let pin_events: Vec<String> = v["events"]
            .as_array()
            .unwrap()
            .iter()
            .map(pin_event_key)
            .collect();
        let pin_orders: Vec<String> = v["orders"]
            .as_array()
            .unwrap()
            .iter()
            .map(pin_order_key)
            .collect();
        for o in v["orders"].as_array().unwrap() {
            let k = format!(
                "{}{}",
                o["kind"].as_str().unwrap(),
                match o.get("route") {
                    None => "",
                    Some(r) if r.is_null() => "+bfs-brak",
                    Some(_) => "+bfs",
                }
            );
            *cov.entry(k).or_default() += 1;
        }
        *cov.entry(format!("tryb:{}", v["mode"].as_str().unwrap()))
            .or_default() += 1;
        if !pin_events.is_empty() {
            *cov.entry("bitwa-ze-zdarzeniami".into()).or_default() += 1;
        }
        let run = run_move_order_vector(v, &data);
        let mut d = Vec::new();
        // Przewijanie (`play()` + `skip()`): oś czasu tury 1 ma znany artefakt sterownika generatora (PRE-SKIP-RAF,
        // `R-RUSTPORT-P6-K5LOOP-FRAME-QUANT-Q1/01-operator-r1.md` §5), więc chwile porównuje się tylko w czasie
        // rzeczywistym; w przewijaniu: decyzje rozkazów i zdarzenia bez chwili, wynik bitwy bajt w bajt.
        let strip = |x: &[String]| -> Vec<String> {
            x.iter()
                .map(|r| r.split_once(' ').map_or(r.clone(), |(_, t)| t.to_owned()))
                .collect()
        };
        let (run_orders, pin_orders, run_events, pin_events) = if v["mode"] == "skip" {
            (
                strip(&run.orders),
                strip(&pin_orders),
                strip(&run.events),
                strip(&pin_events),
            )
        } else {
            (
                run.orders.clone(),
                pin_orders,
                run.events.clone(),
                pin_events,
            )
        };
        if let Some(i) = first_div(&run_orders, &pin_orders) {
            d.push(format!(
                "rozkaz {i}/{}: {:?} != pin {:?}",
                pin_orders.len(),
                run_orders.get(i),
                pin_orders.get(i)
            ));
        }
        if let Some(i) = first_div(&run_events, &pin_events) {
            d.push(format!(
                "zdarzenie {i}/{}: {:?} != pin {:?}",
                pin_events.len(),
                run_events.get(i),
                pin_events.get(i)
            ));
        }
        match &run.out {
            Ok(out) => d.extend(diff(v, out)),
            Err(e) => d.push(format!("błąd sesji {e:?}")),
        }
        if !d.is_empty() {
            rozbiezne.push(format!("{name}: {}", d.join("; ")));
        }
    }
    assert!(
        rozbiezne.is_empty(),
        "rozkaz ruchu doktryny: rozbieżne z pinem ({} z {}): {rozbiezne:#?}",
        rozbiezne.len(),
        list.len()
    );
    eprintln!("P4-404 bitwy: wektorów {}, pokrycie {cov:?}", list.len());
    for (k, n) in [
        ("move", 1000),
        ("move+bfs", 20),
        ("done+bfs-brak", 100),
        ("tryb:realtime", 24),
        ("tryb:skip", 8),
        ("bitwa-ze-zdarzeniami", 10),
    ] {
        assert!(
            cov.get(k).copied().unwrap_or(0) >= n,
            "pokrycie {k} < {n}: {cov:?}"
        );
    }
}

#[test]
fn domyslne_rozstawienie_szturmu_zgodne_z_pinem() {
    let vectors = grouped_siege_vectors();
    for vector in vectors["vectors"].as_array().unwrap() {
        let session =
            SiegeBattleSession::prepare_scene(&scene_input(vector), &pin_session_data()).unwrap();
        let expected = vector
            .get("deploy")
            .unwrap_or(&vector["manualTrace"]["deploy"]);
        assert_eq!(
            deploy_snapshot(&session),
            *expected,
            "stan po rozstawieniu: {}",
            vector["name"]
        );
    }
}

fn deploy_snapshot(session: &SiegeBattleSession) -> Value {
    use civ_engine::domain::player_order_move_gate::GroupDoctrine;
    use serde_json::json;

    let body = &session.battle_loop().env.body;
    let mut ids = BTreeMap::new();
    let units = ["atk", "def"].map(|side| {
        let s = usize::from(side == "def");
        session.roster_ids()[s]
            .iter()
            .enumerate()
            .map(|(i, id)| {
                ids.insert(format!("{side}{i}"), id);
                let unit = &body.units[s][i].activate;
                json!([
                    id,
                    unit.q as i64,
                    unit.r as i64,
                    body.doctrine[s][i].group_id,
                    body.formation_offset[s][i],
                    body.formation_rank[s][i].map(|rank| rank as i64),
                ])
            })
            .collect::<Vec<_>>()
    });
    let mut groups: Vec<_> = body.group_meta.iter().collect();
    groups.sort_by_key(|(id, _)| id.parse::<usize>().unwrap());
    let groups: Vec<_> = groups
        .into_iter()
        .map(|(id, meta)| {
            assert_eq!(meta.doctrine, GroupDoctrine::Steady);
            json!([id, "steady", meta.auto_play])
        })
        .collect();
    let occupancy: BTreeMap<_, _> = body
        .occ_by_key()
        .iter()
        .map(|(&(col, row), tag)| {
            let cell = format!("{},{}", f64::from_bits(col), f64::from_bits(row));
            (cell, ids[tag])
        })
        .collect();
    json!({"units": units, "groups": groups, "occupancy": occupancy})
}

fn grouped_siege_vectors() -> Value {
    let doc: Value = serde_json::from_str(include_str!(
        "p6_k5loop_wiring_a_pin_vectors/manual_siege_group_deploy_vectors.json"
    ))
    .unwrap();
    assert_eq!(doc["pin"], PIN);
    assert_eq!(doc["pinSha256"], PIN_SHA256);
    doc
}

#[test]
fn reczna_kolejka_i_wynik_pelnego_szturmu_zgodne_z_pinem() {
    use civ_engine::domain::player_order_move::PlayerOrder;
    use civ_engine::domain::siege_battle_session::{SiegeControl, SiegeOrderRequest};
    use civ_engine::domain::siege_tactics_actions::BattleAction;
    use civ_engine::domain::siege_tactics_end::BattleSide;
    use civ_engine::domain::siege_tactics_turnseq::UnitRef;
    use serde_json::json;

    let doc: Value = serde_json::from_str(include_str!(
        "p6_k5loop_wiring_a_pin_vectors/manual_siege_full_vectors.json"
    ))
    .unwrap();
    assert_eq!(doc["pin"], PIN);
    assert_eq!(doc["pinSha256"], PIN_SHA256);
    let grouped = grouped_siege_vectors();
    let vectors = doc["vectors"]
        .as_array()
        .unwrap()
        .iter()
        .chain(grouped["vectors"].as_array().unwrap())
        .filter(|vector| vector.get("manualTrace").is_some());
    for (vector, incremental) in vectors.flat_map(|vector| [(vector, true), (vector, false)]) {
        let trace = &vector["manualTrace"];
        let mut session =
            SiegeBattleSession::prepare_scene(&scene_input(vector), &pin_session_data()).unwrap();
        let body = &mut session.battle_loop_mut().env.body;
        body.march_incremental = incremental;
        if trace.get("deploy").is_none() {
            assert!(body.group_meta.is_empty(), "po jednej jednostce na rolę");
        }
        session.play();
        assert!(session.battle_loop().st.awaiting_orders);
        assert!(session.commander_available());
        let idx = session.roster_ids()[0]
            .iter()
            .position(|id| id == trace["unit"].as_str().unwrap())
            .unwrap();
        let unit = UnitRef {
            side: BattleSide::Attacker,
            idx,
        };
        let id = session.battle_loop().st.atk[idx].id;
        let activation = &session.battle_loop().env.body.units[0][idx].activate;
        assert_eq!(
            json!([activation.q, activation.r]),
            trace["start"],
            "rozstawienie aktora"
        );
        session
            .control(&SiegeControl::Submit {
                orders: vec![SiegeOrderRequest {
                    unit_id: id,
                    order: PlayerOrder::AttackMove {
                        col: trace["target"]["col"].as_i64().unwrap(),
                        row: trace["target"]["row"].as_i64().unwrap(),
                    },
                }],
                deferred: true,
            })
            .unwrap();
        let mut actions = session.control(&SiegeControl::ExecuteQueued).unwrap();
        assert!(!session.battle_loop().st.unit(unit).c.acted);
        for _ in 0..1000 {
            if !session.battle_loop().manual_queue_active() {
                break;
            }
            actions.extend(session.step(FRAME_MS).unwrap().actions);
        }
        assert!(session.battle_loop().st.unit(unit).c.acted);
        assert_eq!(session.battle_loop().manual_refresh_count(), 1);
        let steps: Vec<_> = actions
            .into_iter()
            .filter_map(|timed| match timed.action {
                BattleAction::Move {
                    unit: actor,
                    to: (col, row),
                    ..
                } if actor == unit => Some(json!([timed.t0 as i64, col, row])),
                _ => None,
            })
            .collect();
        assert_eq!(trace["safe"], true);
        assert_eq!(
            json!(steps),
            trace["steps"],
            "produkcyjny marsz z predykatem, przyrostowy={incremental}"
        );
        assert_eq!(session.clock().now(), f(&trace["doneAt"]));
        session.battle_loop_mut().env.body.march_incremental = true;
        assert!(session.skip().unwrap().finished);
        let mismatches = diff(vector, &session.finish().unwrap());
        assert!(mismatches.is_empty(), "{}: {mismatches:?}", vector["name"]);
    }
}
