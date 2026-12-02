# #424 A · Obrona r1/5

## Odpowiedź na zarzut 1 — WEB porównywalny ze sceną Rust

Zarzut przyjmuję wobec pierwotnego `web-probe.json`: był to izolowany fixture formuły. Za właściwy dowód porównawczy przyjmuję niezależnie odtworzony pełny generator Web dla tego samego `rt_mur_machiny_wylom`, pinu `07d2fbd72f758705f8e1d59cc4968027ffbafe75` i 70-rzutowego strumienia.

`424-a-evaluator/web-scene-trace-full.log` SHA-256:

`cf304ca0c283d388899a0e4525dd51b59521d7aa82240cabef23a74f7e2b7d5d`

Rozstrzygające wycinki:

```text
T 139248 r50 OUTCOME d1->a2 dmg=2 ...
T 139248 r50 BLOW d1@40,89f0->a2@39,84f2 ranged=true dmg=2
T 139248 r50 DMG a2 2
T 149328 r51 BLOW a5@39,87f2->d1@40,89f3 ranged=true dmg=0
```

Są to te same pary, czasy i skutki co Rust: `Shot 138864→139248` / `Damage 139248 a2=2` oraz `Shot 148944→149328` / brak `Damage`. Web `BLOW` zawiera również `ranged=true` i stan celu w tym samym czasie; nie jest to izolowana sonda.

## Odpowiedź na zarzut 2 — interleaving producenta

Przygotowałem scratchową zmianę `424-a-operator/prod_probe.rs`: przed każdym `step(16)` zapamiętuje `blows.len()`, po kroku odczytuje tylko `blows[before..]`, prowadzi pending `Shot` z `(attacker,target,t0,land_at)`, wymaga dokładnie jednej zgodnej pary i `land_at == session.clock().v_now`, a następnie asercjami rozróżnia:

- `d1→a2`: `missed=false`, `roll < hit_pct`, callback `Damage` w tym samym `v_now`;
- `a5→d1`: `missed=true`, `roll >= hit_pct`, brak callbacku `Damage`.

Koordynator odblokował jedną minimalną kompilację offline (`cargo build --lib --offline`, `CARGO_BUILD_JOBS=1`, `CARGO_INCREMENTAL=0`, wydzielony `target-rust424-defence`), po czym sonda została zbudowana wyłącznie przez `rustc` przeciw temu rlib. Nie zmieniono produktu.

Wynik `prod-interleaved.log` (rc=0) zawiera bezpośrednio w jednym przebiegu:

```text
INTERLEAVED v_now=139248 blow_index=4 shot_t0=138864 land_at=139248 ... d1 -> a2 hit_pct=39 roll=16.185780870728195 missed=false dmg=2 ... damage_callback=true
INTERLEAVED v_now=149328 blow_index=8 shot_t0=148944 land_at=149328 ... a5 -> d1 hit_pct=40 roll=61.068209051154554 missed=true dmg=0 ... damage_callback=false
producer ... phase=Finished rolls=70 seen_hit=true seen_miss=true pending_shots=0
```

Sonda wymaga unikalnego pending `Shot` po `(attacker,target,land_at)`, `land_at == session.clock().v_now`, jednego nowego rekordu celu na wybranej klatce oraz właściwego callbacku. Późniejszy `d1→a2` przy `153312` jest odrębnym, poprawnie rozpoznanym pudłem i nie może spełnić asercji świadka `139248`.

SHA-256: `prod-interleaved.log` = `32887984671a62a25dd3f6f30b107448ea4534a3c8ae277a3b3b50cb982a6803`, `cargo-defence-build.log` = `4d82d0a1fbe329128fe1bb447faf4db92660fca69836834d744a02c486a438cd`, `rustc-interleaved.log` = `c66550989a17b5ee7bbc1f95b72a7307c347e3f2d28f258550604a24445a8d26`.

## Pełny odczyt sondy Obrony

```text
SHOT t0=138864 attacker=UnitRef { side: Defender, idx: 1 } target=UnitRef { side: Attacker, idx: 2 } land_at=139248 v_now=138864
INTERLEAVED v_now=139248 blow_index=4 shot_t0=138864 land_at=139248 attacker=UnitRef { side: Defender, idx: 1 } target=UnitRef { side: Attacker, idx: 2 } hit_pct=39 roll=16.185780870728195 missed=false dmg=2 hp_after=20 damage_callback=true
SHOT t0=145920 attacker=UnitRef { side: Defender, idx: 1 } target=UnitRef { side: Attacker, idx: 2 } land_at=146304 v_now=145920
INTERLEAVED v_now=146304 blow_index=7 shot_t0=145920 land_at=146304 attacker=UnitRef { side: Defender, idx: 1 } target=UnitRef { side: Attacker, idx: 2 } hit_pct=39 roll=12.121362751349807 missed=false dmg=2 hp_after=18 damage_callback=true
SHOT t0=148944 attacker=UnitRef { side: Attacker, idx: 5 } target=UnitRef { side: Defender, idx: 1 } land_at=149328 v_now=148944
INTERLEAVED v_now=149328 blow_index=8 shot_t0=148944 land_at=149328 attacker=UnitRef { side: Attacker, idx: 5 } target=UnitRef { side: Defender, idx: 1 } hit_pct=40 roll=61.068209051154554 missed=true dmg=0 hp_after=16 damage_callback=false
SHOT t0=152928 attacker=UnitRef { side: Defender, idx: 1 } target=UnitRef { side: Attacker, idx: 2 } land_at=153312 v_now=152928
INTERLEAVED v_now=153312 blow_index=9 shot_t0=152928 land_at=153312 attacker=UnitRef { side: Defender, idx: 1 } target=UnitRef { side: Attacker, idx: 2 } hit_pct=39 roll=84.27767031826079 missed=true dmg=0 hp_after=16 damage_callback=false
SHOT t0=155328 attacker=UnitRef { side: Attacker, idx: 5 } target=UnitRef { side: Defender, idx: 1 } land_at=155712 v_now=155328
INTERLEAVED v_now=155712 blow_index=11 shot_t0=155328 land_at=155712 attacker=UnitRef { side: Attacker, idx: 5 } target=UnitRef { side: Defender, idx: 1 } hit_pct=40 roll=61.77385088521987 missed=true dmg=0 hp_after=16 damage_callback=false
SHOT t0=159312 attacker=UnitRef { side: Defender, idx: 1 } target=UnitRef { side: Attacker, idx: 5 } land_at=159696 v_now=159312
INTERLEAVED v_now=159696 blow_index=12 shot_t0=159312 land_at=159696 attacker=UnitRef { side: Defender, idx: 1 } target=UnitRef { side: Attacker, idx: 5 } hit_pct=41 roll=42.75151789188385 missed=true dmg=0 hp_after=16 damage_callback=false
SHOT t0=162416 attacker=UnitRef { side: Attacker, idx: 5 } target=UnitRef { side: Defender, idx: 1 } land_at=162800 v_now=162416
INTERLEAVED v_now=162800 blow_index=13 shot_t0=162416 land_at=162800 attacker=UnitRef { side: Attacker, idx: 5 } target=UnitRef { side: Defender, idx: 1 } hit_pct=37 roll=41.300104232504964 missed=true dmg=0 hp_after=16 damage_callback=false
SHOT t0=166400 attacker=UnitRef { side: Defender, idx: 1 } target=UnitRef { side: Attacker, idx: 5 } land_at=166784 v_now=166400
INTERLEAVED v_now=166784 blow_index=14 shot_t0=166400 land_at=166784 attacker=UnitRef { side: Defender, idx: 1 } target=UnitRef { side: Attacker, idx: 5 } hit_pct=41 roll=50.18290104344487 missed=true dmg=0 hp_after=16 damage_callback=false
producer pin=07d2fbd72f758705f8e1d59cc4968027ffbafe75 scenario="rt_mur_machiny_wylom" phase=Finished rolls=70 seen_hit=true seen_miss=true pending_shots=0
```

## Sonda Obrony

`pin_probe.rs` jest rekonstrukcją fixture według opisu w raporcie Operatora.

```rust
mod probe {
include!("pin_probe.rs");

pub fn run() {
    use civ_engine::domain::siege_battle_session::SessionPhase;
    use civ_engine::domain::siege_tactics_actions::BattleAction;
    let doc = vectors();
    let v = doc["vectors"]
        .as_array()
        .unwrap()
        .iter()
        .find(|v| v["name"] == "rt_mur_machiny_wylom")
        .expect("wektor rt_mur_machiny_wylom");
    let data = pin_session_data();
    let mut session = SiegeBattleSession::prepare_scene(&scene_input(v), &data).unwrap();
    type U = civ_engine::domain::siege_tactics_turnseq::UnitRef;
    let mut pending: Vec<(U, U, f64, f64)> = Vec::new();
    let mut seen_hit = false;
    let mut seen_miss = false;
    while session.phase() != SessionPhase::Finished {
        let before = session.battle_loop().env.body.blows.len();
        let report = session.step(16.0).unwrap();
        let v_now = session.clock().v_now;
        for timed in &report.actions {
            if let BattleAction::Shot { attacker, target, land_at } = timed.action {
                println!("SHOT t0={} attacker={:?} target={:?} land_at={} v_now={}", timed.t0, attacker, target, land_at, v_now);
                pending.push((attacker, target, timed.t0, land_at));
            }
        }
        let fresh = &session.battle_loop().env.body.blows[before..];
        for (offset, rec) in fresh.iter().enumerate() {
            let candidates: Vec<usize> = pending.iter().enumerate()
                .filter_map(|(i, (a, t, _, land_at))| (*a == rec.attacker && *t == rec.target && *land_at == v_now).then_some(i))
                .collect();
            let hit_at = candidates.first().copied();
            let damage_at_now = report.actions.iter().any(|timed| {
                timed.t0 == v_now && matches!(timed.action, BattleAction::Damage { target, .. } if target == rec.target)
            });
            if let Some(i) = hit_at {
                assert_eq!(candidates.len(), 1, "nieunikalny pending Shot dla {:?}->{:?} @{}", rec.attacker, rec.target, v_now);
                let (_, _, shot_t0, land_at) = pending.remove(i);
                println!("INTERLEAVED v_now={} blow_index={} shot_t0={} land_at={} attacker={:?} target={:?} hit_pct={} roll={} missed={} dmg={} hp_after={} damage_callback={}", v_now, before + offset, shot_t0, land_at, rec.attacker, rec.target, rec.hit_pct, rec.roll, rec.missed, rec.dmg, rec.def_hp_after, damage_at_now);
                assert_eq!(land_at, v_now, "decision time != Shot.land_at");
                if shot_t0 == 138864.0 && rec.attacker.side == civ_engine::domain::siege_tactics_end::BattleSide::Defender && rec.attacker.idx == 1 && rec.target.side == civ_engine::domain::siege_tactics_end::BattleSide::Attacker && rec.target.idx == 2 {
                    assert_eq!(fresh.iter().filter(|other| other.target == rec.target).count(), 1, "konkurencyjny nowy rekord celu d1->a2 @{}", v_now);
                    assert!(!rec.missed && rec.roll < rec.hit_pct && damage_at_now, "d1->a2: {:?}", rec);
                    seen_hit = true;
                }
                if shot_t0 == 148944.0 && rec.attacker.side == civ_engine::domain::siege_tactics_end::BattleSide::Attacker && rec.attacker.idx == 5 && rec.target.side == civ_engine::domain::siege_tactics_end::BattleSide::Defender && rec.target.idx == 1 {
                    assert_eq!(fresh.iter().filter(|other| other.target == rec.target).count(), 1, "konkurencyjny nowy rekord celu a5->d1 @{}", v_now);
                    assert!(rec.missed && rec.roll >= rec.hit_pct && !damage_at_now, "a5->d1: {:?}", rec);
                    seen_miss = true;
                }
            }
        }
    }
    assert!(seen_hit, "nie znaleziono interleaved d1->a2 hit");
    assert!(seen_miss, "nie znaleziono interleaved a5->d1 miss");
    println!("producer pin={} scenario={} phase={:?} rolls={} seen_hit={} seen_miss={} pending_shots={}", PIN, v["name"], session.phase(), session.battle_loop().env.body.rolls.drawn, seen_hit, seen_miss, pending.len());
}
}

fn main() { probe::run(); }
```
