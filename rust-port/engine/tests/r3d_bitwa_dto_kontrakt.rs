//! R-CLAUDE-R3D-D3-BITWA-DTO-20261223: kontrakt strumienia bitwy (`BridgeResponse.siegeBattle`: `setup`, `actions`,
//! `frame`) dla okna 3D. Bitwa prowadzona WYŁĄCZNIE komendami mostu (`StartSiegeStorm` → `StepSiegeBattle`×N /
//! `SkipSiegeBattle` → `FinishSiegeBattle` / `AbortSiegeBattle`); żadna akcja nie jest złożona ręcznie.
//!
//! * [`Track`] odtwarza stan sceny tylko z `setup` + akcji (jak okno) i porównuje go z KAŻDĄ ramką odpowiedzi.
//! * [`direct`] = ta sama bitwa na [`SiegeBattleSession`] bez mostu i bez kolejki `pending`: wzorzec „bez zgubień i
//!   powtórzeń”.
//! * `r3d_bitwa_dto_vectors/web.json` = wykonanie `battleScene.ts` pinu `07d2fbd72` (`r3d_bitwa_dto_gen.mjs`):
//!   stan końca; `web_ramki.json` = stan sceny weba po każdej klatce.

#[path = "../src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use std::collections::{BTreeMap, BTreeSet};

use bridge::{
    BridgeError, BridgeEvent, BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand,
    StartGameParams, WallMs,
};
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::playable::{
    PlayableCity, PlayableGame, PlayablePlayer, PlayableReplaceUnit, PlayableSiegeMachineKind,
    PlayableState, PlayableTerrain, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::siege_battle_apply::{
    self, SiegeBattleErrorDto, SiegeBattlePayload, SiegeBattlePhaseDto,
};
use civ_engine::domain::siege_battle_session::{SessionPhase, SiegeBattleSession};
use civ_engine::domain::siege_tactics_actions::{actions_to_dto, TimedAction};
use civ_engine::{CityId, PlayerId, PositionDto, UnitId};
use civ_view_model::battle::{
    BattleActionDto, BattleActionKindDto as K, BattleFrameDto, BattleSetupDto, BattleWinner,
};
use serde_json::Value;

const HUMAN: u64 = 1;
const ENEMY: u64 = 101;
const CITY: u64 = 900;
const CITY_POS: (u16, u16) = (4, 3);
const ANCHOR: u64 = 7001;
/// Nieregularne porcje zegara okna (ms).
const IRREGULAR: [f64; 5] = [7.5, 40.25, 100.0, 3.0, 250.0];

type Bridge = EngineBridge<CivEngineAdapter>;

// ------------------------------------------------------------------------------------------------------- scenariusz

fn add_unit(st: &mut PlayableState, id: u64, owner: u64, pos: (u16, u16), ty: &str) {
    st.units.push(PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(pos.0, pos.1),
        movement: 1u8.into(),
        movement_max: 1u8.into(),
        selected: false,
    });
    st.economy.units.insert(
        id,
        PlayableReplaceUnit {
            type_id: Some(ty.to_owned()),
            ..PlayableReplaceUnit::default()
        },
    );
}

/// Gracz (1) oblega miasto wroga (101). Cywilizacje puste = bez bonusów (jak `civBonusy: []` wektorów weba).
/// `Taran` na końcu listy atakujących = gotowa machina miasta (`consumeReadyMachines`).
fn state(seed: u32, teren: &str, built: &[&str], atk: &[&str], def: &[&str]) -> PlayableState {
    let mut st = PlayableGame::new_with_fixture_map(StartGameParams::default())
        .expect("start")
        .state()
        .clone();
    for t in &mut st.map.tiles {
        t.passable = true;
        t.terrain = match teren {
            "rownina" => PlayableTerrain::Plains,
            "wzgorza" => PlayableTerrain::Hills,
            other => panic!("teren {other}"),
        };
    }
    st.params.seed = seed;
    st.units.clear();
    st.economy.units.clear();
    for p in &mut st.players {
        p.civilization = String::new();
    }
    st.players.push(PlayablePlayer {
        id: PlayerId::new(ENEMY),
        name: "wrog".into(),
        civilization: String::new(),
        is_human: false,
    });
    st.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(HUMAN), PlayerId::new(ENEMY)),
        Relation::new(50.0, 50.0, RelationStatus::War),
    );
    st.cities.push(PlayableCity {
        id: CityId::new(CITY),
        owner_id: PlayerId::new(ENEMY),
        name: "Twierdza".into(),
        position: PositionDto::new(CITY_POS.0, CITY_POS.1),
        is_capital: true,
        population: 3,
        culture: 0,
    });
    st.stores
        .buildings_by_city
        .insert(CITY, built.iter().map(|b| (*b).to_owned()).collect());
    st.oblegane.insert(CityId::new(CITY));
    let (ram, foot): (Vec<&str>, Vec<&str>) = atk.iter().partition(|t| **t == "Taran");
    st.siege_machines_ready.insert(
        CityId::new(CITY),
        vec![PlayableSiegeMachineKind::Taran; ram.len()],
    );
    for (id, t) in (ANCHOR..).zip(foot) {
        add_unit(&mut st, id, HUMAN, (CITY_POS.0 + 1, CITY_POS.1), t);
    }
    for (id, t) in (8001..).zip(def) {
        add_unit(&mut st, id, ENEMY, CITY_POS, t);
    }
    st
}

/// Scenariusze strumienia: taran i brama, strzelcy i wieże, katapulta i wyłom w murze, wypad ze zmianą zwrotu
/// atakującego (ramki między startem wypadu a ciosem), rozbicie atakującego w trakcie jego wypadu, obrońca otoczony
/// (morale spada na starcie jego ciosu), obrońca rozbity przez otoczenie.
fn scenarios() -> Vec<(&'static str, PlayableState)> {
    let (w, l, k, o) = ("Wojownik", "Łucznik", "Konnica", "Włócznik");
    vec![
        (
            "taran",
            state(
                11,
                "rownina",
                &["palisada"],
                &[w, w, w, w, w, "Taran"],
                &[w, o],
            ),
        ),
        (
            "strzelcy",
            state(
                155,
                "wzgorza",
                &["mury", "baszta"],
                &[w, w, w, k, l, l, "Taran"],
                &[o, w, l, l, l],
            ),
        ),
        (
            "katapulta",
            state(
                134,
                "wzgorza",
                &["palisada"],
                &[w, w, l, l, l, "Katapulta"],
                &[w, l],
            ),
        ),
        (
            "wypad",
            state(
                158,
                "rownina",
                &["palisada"],
                &[w, k, l, o, "Taran", "Taran"],
                &[w, o],
            ),
        ),
        (
            "rozbicie",
            state(
                3157,
                "rownina",
                &["palisada"],
                &[w, w, w, w, w, "Taran"],
                &[o, w, l, l, l],
            ),
        ),
        (
            "otoczenie",
            state(
                1_108_697_361,
                "rownina",
                &["palisada"],
                &[k, k, k, w, "Taran"],
                &[o, w, l, l, l],
            ),
        ),
        (
            "otoczenie_ucieczka",
            state(
                9985,
                "wzgorza",
                &["palisada"],
                &[w, k, l, o, "Taran", "Taran"],
                &[o, w, l, l, l],
            ),
        ),
    ]
}

// ------------------------------------------------------------------------------------------------------------- most

fn bridge_for(st: &PlayableState) -> Bridge {
    EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(
        st.clone(),
    )))
}

/// Komenda bitwy: ładunek `siegeBattle` po rundzie JSON (drut Tauri nie gubi ani nie zmienia pól).
fn send(b: &mut Bridge, cmd: EngineCommand) -> Result<SiegeBattlePayload, BridgeError> {
    let finish = matches!(cmd, EngineCommand::FinishSiegeBattle);
    let d = b.handle(BridgeRequest::new("r", cmd))?;
    // Okno nie dostaje `StateChanged` w trakcie walki: strumień idzie wyłącznie odpowiedzią komendy.
    assert_eq!(
        d.events
            .iter()
            .any(|e| matches!(e, BridgeEvent::StateChanged { .. })),
        finish
    );
    let p = d.response.siege_battle.expect("siegeBattle");
    // Przez `Value`, nie tekst: parser `serde_json` bez `float_roundtrip` myli ostatni bit `f64` (zapis jest dokładny).
    let json = serde_json::to_value(&p).expect("json");
    let back: SiegeBattlePayload = serde_json::from_value(json).expect("z powrotem");
    assert!(back == p, "runda JSON");
    Ok(p)
}

fn start(b: &mut Bridge) -> SiegeBattlePayload {
    let cmd = EngineCommand::StartSiegeStorm {
        city_id: CITY,
        unit_id: ANCHOR,
    };
    send(b, cmd).expect("start")
}

fn step(ms: f64) -> EngineCommand {
    EngineCommand::StepSiegeBattle {
        wall_ms: WallMs(ms),
    }
}

// ------------------------------------------------------------------------------------------------ konsument strumienia

#[derive(Debug, Clone, PartialEq)]
struct UnitTrack {
    cell: (i32, i32),
    facing: i32,
    on_wall: bool,
    hp: f64,
    ammo: Option<f64>,
    routed: bool,
    gone: bool,
}

/// Stan sceny złożony wyłącznie z `setup` i akcji, w kolejności odbioru.
struct Track {
    units: BTreeMap<u64, UnitTrack>,
    last_t: f64,
    round: i64,
    gate_hp: Option<f64>,
    gate_open: bool,
    tiles: BTreeMap<i32, f64>,
    winner: Option<BattleWinner>,
    /// Przewijanie nie emituje `Damage` (`_spawnDamageLabel` pod `_ffActive`, `battleScene.ts:9943`).
    check_hp: bool,
}

impl Track {
    fn new(setup: &BattleSetupDto, first: &BattleFrameDto) -> Self {
        Self {
            units: setup
                .units
                .iter()
                .map(|u| {
                    (
                        u.id.get(),
                        UnitTrack {
                            cell: (u.col, u.row),
                            facing: u.facing,
                            on_wall: u.on_wall_walkway,
                            hp: u.hp,
                            ammo: u.ammo_left,
                            routed: false,
                            gone: false,
                        },
                    )
                })
                .collect(),
            last_t: f64::NEG_INFINITY,
            round: 0,
            gate_hp: None,
            gate_open: false,
            tiles: first.wall.tile_hp.iter().map(|t| (t.row, t.hp)).collect(),
            winner: None,
            check_hp: true,
        }
    }

    fn unit(&mut self, id: civ_view_model::ids::UnitId) -> &mut UnitTrack {
        self.units
            .get_mut(&id.get())
            .expect("jednostka spoza setupu")
    }

    fn act(&mut self, a: &BattleActionDto) {
        assert!(a.t0 >= self.last_t, "t0 {} po {}: {a:?}", a.t0, self.last_t);
        assert!(self.winner.is_none(), "akcja po End: {a:?}");
        self.last_t = a.t0;
        match &a.action {
            K::Turn { round_no } => {
                assert_eq!(*round_no, self.round + 1, "tury po kolei");
                self.round = *round_no;
            }
            K::Facing { id, dir } => self.unit(*id).facing = *dir,
            K::Move {
                id,
                from_col,
                from_row,
                to_col,
                to_row,
                ..
            }
            | K::ClimbWall {
                id,
                from_col,
                from_row,
                to_col,
                to_row,
            }
            | K::LeaveField {
                id,
                from_col,
                from_row,
                to_col,
                to_row,
            } => {
                let u = self.unit(*id);
                assert_eq!(u.cell, (*from_col, *from_row), "pole `from`: {a:?}");
                u.cell = (*to_col, *to_row);
                match &a.action {
                    K::ClimbWall { .. } => u.on_wall = true,
                    K::LeaveField { .. } => u.on_wall = false,
                    _ => {}
                }
            }
            K::Shot { attacker, .. } => {
                if let Some(n) = &mut self.unit(*attacker).ammo {
                    *n -= 1.0;
                }
            }
            K::Damage { target, dmg } => self.unit(*target).hp -= dmg,
            K::Rout { id } => self.unit(*id).routed = true,
            K::Kill { id } | K::Leave { id } => {
                let u = self.unit(*id);
                assert!(!u.gone, "drugie zejście: {a:?}");
                u.gone = true;
            }
            K::WallDamage { row, hp_after, .. } => {
                self.tiles.insert(*row, *hp_after);
            }
            K::WallBreach { row } => {
                self.tiles.remove(row);
            }
            K::GateDamage { hp_after, .. } => self.gate_hp = Some(*hp_after),
            K::GateBreach {} => self.gate_open = true,
            K::End { winner } => self.winner = Some(*winner),
            _ => {}
        }
    }

    fn frame(&mut self, f: &BattleFrameDto) {
        assert!(f.v_now >= self.last_t, "ramka przed akcjami");
        self.last_t = f.v_now;
        let at = f.v_now;
        assert_eq!(f.round_no, self.round, "tura @{at}");
        assert_eq!(f.finished, self.winner.is_some(), "koniec @{at}");
        assert_eq!(f.units.len(), self.units.len());
        for u in &f.units {
            let t = &self.units[&u.id.get()];
            assert_eq!(t.cell, (u.col, u.row), "pole {} @{at}", u.id);
            assert_eq!(t.facing, u.facing, "zwrot {} @{at}", u.id);
            assert_eq!(t.on_wall, u.on_wall_walkway, "korona {} @{at}", u.id);
            assert_eq!(t.routed, u.routed, "ucieczka {} @{at}", u.id);
            assert_eq!(t.gone, u.dead || u.removed, "zejście {} @{at}", u.id);
            assert_eq!(t.ammo, u.ammo_left, "amunicja {} @{at}", u.id);
            // Cios zabijający nie ma etykiety `Damage` (`:9125`: `!defender.dead`); pasek znika z jednostką.
            if self.check_hp && !u.dead {
                assert_eq!(t.hp, u.hp, "hp {} @{at}", u.id);
            }
        }
        assert_eq!(self.gate_open, f.wall.gate_open, "brama @{at}");
        if let Some(hp) = self.gate_hp {
            assert_eq!(hp, f.wall.gate_hp, "hp bramy @{at}");
        }
        let tiles: BTreeMap<i32, f64> = f.wall.tile_hp.iter().map(|t| (t.row, t.hp)).collect();
        assert_eq!(self.tiles, tiles, "mur @{at}");
    }

    fn feed(&mut self, p: &SiegeBattlePayload) {
        for a in &p.actions {
            self.act(a);
        }
        if let Some(f) = &p.frame {
            self.frame(f);
        }
    }
}

/// Bitwa komendami do końca: `skip_after = Some(n)` = `Pomiń` po `n` krokach. Zwraca wszystkie akcje, ostatnią ramkę i
/// zwycięzcę zastosowanego wyniku.
fn run(
    st: &PlayableState,
    chunks: &[f64],
    skip_after: Option<usize>,
) -> (Vec<BattleActionDto>, BattleFrameDto, BattleWinner) {
    let mut b = bridge_for(st);
    let first = start(&mut b);
    let setup = first.setup.clone().expect("setup startu");
    let mut track = Track::new(&setup, first.frame.as_ref().expect("ramka startu"));
    let mut acts = first.actions.clone();
    track.feed(&first);
    let mut last = first;
    let mut k = 0;
    while last.phase == SiegeBattlePhaseDto::Running {
        last = if skip_after == Some(k) {
            track.check_hp = false;
            send(&mut b, EngineCommand::SkipSiegeBattle).expect("skip")
        } else {
            send(&mut b, step(chunks[k % chunks.len()])).expect("krok")
        };
        assert!(last.setup.is_none(), "setup tylko w odpowiedzi startu");
        track.feed(&last);
        acts.extend(last.actions.iter().cloned());
        k += 1;
        assert!(k < 200_000, "bitwa bez końca");
    }
    assert_eq!(last.phase, SiegeBattlePhaseDto::Finished);
    assert!(matches!(
        acts.last().map(|a| &a.action),
        Some(K::End { .. })
    ));
    // Po końcu: krok i `Pomiń` odrzucone (brak nowych akcji), prędkość bez akcji, bitwa nadal do zamknięcia.
    for cmd in [step(16.0), EngineCommand::SkipSiegeBattle] {
        send(&mut b, cmd).expect_err("bitwa skończona");
    }
    let speed = send(
        &mut b,
        EngineCommand::SetSiegeBattleSpeed {
            idx: 1,
            clamp: true,
        },
    )
    .expect("prędkość");
    assert!(speed.actions.is_empty() && speed.frame.is_none());
    let fin = send(&mut b, EngineCommand::FinishSiegeBattle).expect("finish");
    assert!(fin.actions.is_empty(), "nowe akcje po końcu bitwy");
    assert!(fin.frame.is_none());
    let result = fin.result.expect("wynik");
    assert_eq!(track.winner, Some(result.winner), "End = wynik");
    let err = send(&mut b, step(16.0)).expect_err("bez bitwy");
    assert_eq!(err.siege_battle, Some(SiegeBattleErrorDto::NoActiveBattle));
    (acts, last.frame.expect("ramka końca"), result.winner)
}

/// Wzorzec: akcje tej samej bitwy z sesji wprost (bez mostu, `payload` i `pending`), posortowane stabilnie po `t0`.
///
/// Pilnuje też niezmiennika sesji: porcja nigdy nie zawiera akcji z `t0` za swoim zegarem. Dopóki trzyma, kolejka
/// `pending` w `payload` jest zawsze pusta (droga zabezpieczająca, dziś nieosiągalna z komend).
fn direct(st: &PlayableState, skip_after: Option<usize>) -> Vec<BattleActionDto> {
    let a = siege_battle_apply::prepare_storm(st, CITY, ANCHOR, 1).expect("szturm");
    let data = siege_battle_apply::session_data().expect("dane");
    let mut s = SiegeBattleSession::start(st, a.input(), data).expect("sesja");
    let mut all = s.battle_loop_mut().take_actions();
    let on_time = |acts: &[TimedAction], now: f64| {
        if let Some(a) = acts.iter().find(|a| a.t0 > now) {
            panic!("akcja z przyszłym t0 @{now}: {a:?} (droga `pending` osiągalna: dopisz test)");
        }
    };
    on_time(&all, s.clock().now());
    let mut k = 0;
    while s.phase() != SessionPhase::Finished {
        let rep = if skip_after == Some(k) {
            s.skip().expect("skip")
        } else {
            s.step(16.0).expect("krok")
        };
        on_time(&rep.actions, s.clock().now());
        all.extend(rep.actions);
        k += 1;
    }
    all.sort_by(|a, b| a.t0.partial_cmp(&b.t0).expect("t0"));
    actions_to_dto(&all, &s.battle_loop().st).expect("dto")
}

/// Te same akcje w tej samej kolejności; przy różnicy pierwsza różna pozycja.
fn same(got: &[BattleActionDto], want: &[BattleActionDto], name: &str) {
    if let Some(i) = (0..got.len().min(want.len())).find(|&i| got[i] != want[i]) {
        panic!("{name}: akcja {i}: {:?} zamiast {:?}", got[i], want[i]);
    }
    assert_eq!(got.len(), want.len(), "{name}: liczba akcji");
}

fn kinds(acts: &[BattleActionDto]) -> BTreeSet<String> {
    acts.iter()
        .map(|a| {
            let v = serde_json::to_value(&a.action).expect("json");
            v["kind"].as_str().expect("kind").to_owned()
        })
        .collect()
}

// ------------------------------------------------------------------------------------------------------------ testy

/// Start → kroki → koniec: akcje w kolejności `t0`, bez zgubień i powtórzeń (= sesja wprost), każda ramka zgodna ze
/// stanem złożonym z akcji, podział zegara nie zmienia strumienia, po końcu nic nowego.
#[test]
fn strumien_krokow_pelny_i_zgodny_z_ramka() {
    let mut seen = BTreeSet::new();
    for (name, st) in scenarios() {
        let want = direct(&st, None);
        let (acts, last, winner) = run(&st, &[16.0], None);
        same(&acts, &want, name);
        let (mixed, mixed_last, mixed_winner) = run(&st, &IRREGULAR, None);
        same(&mixed, &want, name);
        assert_eq!((&mixed_last.units, mixed_winner), (&last.units, winner));
        seen.extend(kinds(&acts));
    }
    // Pokrycie: rodzaje akcji, z których web rysuje walkę, faktycznie wystąpiły w tych bitwach.
    for k in [
        "turn",
        "facing",
        "melee",
        "towerShot",
        "damage",
        "clash",
        "rout",
        "kill",
        "log",
        "end",
        "move",
        "shot",
        "leave",
        "shaken",
        "boulder",
        "wallDamage",
        "ram",
        "gateDamage",
        "wallBreach",
        "gateBreach",
    ] {
        assert!(seen.contains(k), "bez akcji {k}: {seen:?}");
    }
}

/// `Pomiń` od razu po starcie i w środku walki: ten sam komplet akcji co sesja wprost, ramka zgodna, a wynik (tura, HP,
/// zejścia) równy bitwie rozegranej w czasie rzeczywistym.
#[test]
fn pomin_domyka_strumien_i_daje_wynik_krokow() {
    for (name, st) in scenarios() {
        let (_, rt, rt_winner) = run(&st, &[16.0], None);
        for n in [0, 1, 700] {
            let (acts, last, winner) = run(&st, &[16.0], Some(n));
            same(&acts, &direct(&st, Some(n)), name);
            assert_eq!(winner, rt_winner, "{name}: skip po {n}");
            assert_eq!(last.units, rt.units, "{name}: skip po {n}");
            assert_eq!(last.wall, rt.wall, "{name}: skip po {n}");
            assert_eq!(last.round_no, rt.round_no, "{name}: skip po {n}");
        }
    }
}

/// Ten sam wynik co web: ramka końca i wynik mostu = `battleScene.ts` pinu bit w bit (skip i czas rzeczywisty).
#[test]
fn wynik_mostu_rowny_webowi() {
    let v: Value =
        serde_json::from_str(include_str!("r3d_bitwa_dto_vectors/web.json")).expect("wektory");
    assert_eq!(v["pin"], "07d2fbd72f758705f8e1d59cc4968027ffbafe75");
    let list = |x: &Value| -> Vec<String> {
        let a = x.as_array().expect("lista").iter();
        a.map(|s| s.as_str().expect("napis").to_owned()).collect()
    };
    let refs = |x: &[String]| -> Vec<&'static str> {
        x.iter()
            .map(|s| &*Box::leak(s.clone().into_boxed_str()))
            .collect()
    };
    let vectors = v["vectors"].as_array().expect("wektory");
    assert_eq!(vectors.len(), 4);
    for w in vectors {
        let name = w["name"].as_str().expect("nazwa");
        assert_eq!(w["battleIndex"], 1, "pierwsza bitwa gry");
        let seed = u32::try_from(w["seed"].as_u64().expect("ziarno")).expect("u32");
        let (built, atk, def) = (list(&w["built"]), list(&w["atk"]), list(&w["def"]));
        let st = state(
            seed,
            w["teren"].as_str().expect("teren"),
            &refs(&built),
            &refs(&atk),
            &refs(&def),
        );
        let skip = (w["mode"] == "skip").then_some(0);
        let (_, f, winner) = run(&st, &[16.0], skip);
        let e = &w["expect"];
        assert_eq!(
            serde_json::to_value(winner).expect("json"),
            e["winner"],
            "{name}"
        );
        assert_eq!(e["roundNo"], f.round_no, "{name}");
        assert_eq!(e["wallEverBreached"], f.wall.ever_breached, "{name}");
        let units = e["units"].as_array().expect("jednostki");
        assert_eq!(units.len(), f.units.len(), "{name}");
        for (x, u) in units.iter().zip(&f.units) {
            let id = &x["id"];
            assert_eq!(
                x["hpBits"],
                format!("{:016x}", u.hp.to_bits()),
                "{name} {id}"
            );
            assert_eq!(
                (&x["dead"], &x["routed"], &x["removed"]),
                (
                    &Value::from(u.dead),
                    &Value::from(u.routed),
                    &Value::from(u.removed)
                ),
                "{name} {id}"
            );
        }
    }
}

/// Stan jednostki w kolejności krotek `web_ramki.json`.
const UNIT_FIELDS: [&str; 10] = [
    "col",
    "row",
    "facing",
    "hp",
    "morale",
    "ammoLeft",
    "routed",
    "dead",
    "removed",
    "onWallWalkway",
];

/// Liczby z tolerancją `1e-9` (parser `serde_json` myli ostatni bit), reszta dokładnie; w głąb tablic.
fn close(a: &Value, b: &Value) -> bool {
    if let (Some(x), Some(y)) = (a.as_f64(), b.as_f64()) {
        return (x - y).abs() < 1e-9;
    }
    match (a.as_array(), b.as_array()) {
        (Some(x), Some(y)) => x.len() == y.len() && x.iter().zip(y).all(|(x, y)| close(x, y)),
        _ => a == b,
    }
}

/// Klatka = scena weba w KAŻDEJ klatce 16 ms: pozycje, zwrot, HP, morale, amunicja, ucieczka, zejście, mur, brama,
/// wieże, tura. `web_ramki.json` = stan `BattleScene` pinu po każdej klatce (zapis tylko zmian), dane jednostek silnika.
#[test]
fn ramka_rowna_scenie_weba_w_kazdej_klatce() {
    let v: Value = serde_json::from_str(include_str!("r3d_bitwa_dto_vectors/web_ramki.json"))
        .expect("wektory");
    for (name, st) in scenarios() {
        let changes = v[name].as_array().expect("zmiany");
        let mut web: BTreeMap<&str, &Value> = BTreeMap::new();
        let mut next = 0;
        let mut b = bridge_for(&st);
        let mut p = start(&mut b);
        loop {
            let f = p.frame.as_ref().expect("ramka");
            let at = f.v_now;
            while next < changes.len() && changes[next][0].as_f64().expect("vNow") <= at {
                let ch = changes[next][1].as_object().expect("zmiana");
                web.extend(ch.iter().map(|(k, x)| (k.as_str(), x)));
                next += 1;
            }
            for u in &f.units {
                let mine = serde_json::json!([
                    u.col,
                    u.row,
                    u.facing,
                    u.hp,
                    u.morale,
                    u.ammo_left,
                    u.routed,
                    u.dead,
                    u.removed,
                    u.on_wall_walkway
                ]);
                let theirs = web[u.id.get().to_string().as_str()];
                for (i, field) in UNIT_FIELDS.iter().enumerate() {
                    assert!(
                        close(&theirs[i], &mine[i]),
                        "{name} @{at} jednostka {} {field}: web {} port {}",
                        u.id,
                        theirs[i],
                        mine[i]
                    );
                }
            }
            let w = &f.wall;
            let tiles: Vec<(i32, f64)> = w.tile_hp.iter().map(|t| (t.row, t.hp)).collect();
            let wall = serde_json::json!([
                w.gate_hp,
                w.gate_open,
                w.ever_breached,
                tiles,
                w.towers_destroyed
            ]);
            assert!(
                close(web["wall"], &wall),
                "{name} @{at} mur: web {} port {wall}",
                web["wall"]
            );
            let scene = serde_json::json!([f.round_no, f.finished]);
            assert_eq!(web["scene"], &scene, "{name} @{at}");
            if p.phase != SiegeBattlePhaseDto::Running {
                break;
            }
            p = send(&mut b, step(16.0)).expect("krok");
        }
        assert_eq!(next, changes.len(), "{name}: bitwa krótsza niż w webie");
    }
}

/// Przerwanie w trakcie: odpowiedź bez akcji i ramki, potem brak bitwy; nowa bitwa zaczyna strumień od zera.
#[test]
fn przerwanie_konczy_strumien() {
    let (_, st) = scenarios().remove(0);
    let mut b = bridge_for(&st);
    let first = start(&mut b);
    for _ in 0..200 {
        send(&mut b, step(16.0)).expect("krok");
    }
    let end = send(&mut b, EngineCommand::AbortSiegeBattle).expect("przerwanie");
    assert_eq!(end.phase, SiegeBattlePhaseDto::Aborted);
    assert!(end.actions.is_empty() && end.frame.is_none() && end.result.is_none());
    for cmd in [
        step(16.0),
        EngineCommand::SkipSiegeBattle,
        EngineCommand::FinishSiegeBattle,
        EngineCommand::AbortSiegeBattle,
    ] {
        let err = send(&mut b, cmd).expect_err("bez bitwy");
        assert_eq!(err.siege_battle, Some(SiegeBattleErrorDto::NoActiveBattle));
    }
    let again = start(&mut b);
    assert_eq!(again.setup, first.setup);
    assert_eq!(again.frame.expect("ramka").v_now, 0.0);
}
