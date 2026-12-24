//! P6-WIRE-WAR-DIPLO-TURN (W6): faza dyplomacji tury — galaz hamulca (`diplomacy_tick_war_brake` ON).
//!
//! web: gra/src/main.ts `runDiplomacyTurnTick` (l.24229, galaz `if (brakeOn)`), `tickDiploAiAiPairsWithBrake`
//! (l.11734), `diploBrakeCrisisStep` (l.11578), `diploAiOwnersEligible` (l.11601), `processDiploCrisisQueue`
//! (l.11650), `diploBrakeWarParams` (l.11567); dobra wola: `dobraWolaTurnStep` (P4, galaz ON).
//! Pure funkcje skladowe (`advance_crisis_counter`, `sort_crisis_queue`, `brake_war_outcome`, ...) sa w
//! `diplomacy_tick_war_brake.rs` i NIE sa tu duplikowane; ten plik tylko SKLADA je w jeden krok tury.
//!
//! ZAKRES I GRANICE (jawnie, zob. raport W6):
//! - Tick relacji pary (`tickDiplomacy`) jest WEJSCIEM: `relation_after_tick` (web: `relationScore` po ticku).
//! - Galaz OFF (`isDiploTickWarBrakeEnabled() == false`) NIE jest tu modelowana: caller wybiera galaz.
//! - Efekty deklaracji wojny (traktaty, sojusze, zdarzenia, UI) NIE sa tu: zwracamy `declarations`,
//!   a skutki stosuje caller (W4/W8). Tu tylko `at_war` i liczniki.
//! - Podpiecie do petli tury Rust = W8 (ostatnia partia planu, `P6-WIRE-WAR-TURN-PLAN.md`).
//!
//! ZALOZENIA (adaptacja, logika bez zmian):
//! - Klucz pary = `(min, max)` (web: `diploPairKey` = `lo_hi`).
//! - Brakujacy parametr pary / zaufanie / sila w mapach wejsciowych: web nigdy ich nie ma (dane zawsze
//!   komplet), wiec Rust przyjmuje domyslne neutralne: zaufanie NaN (= reset), sila 0.0, `n` = +inf.

use std::collections::{BTreeMap, BTreeSet};

use super::diplomacy::{relation_score_with_params, DiplomacyParams, DiplomacyState, TickContext};
use super::diplomacy_tick_war_brake::{
    ai_ai_pairs, brake_war_outcome, crisis_step_for_pair, dobra_wola_turn_step,
    is_ai_ai_eligible_owner, sort_crisis_queue, AiAiOwnerInfo, BrakeWarOutcome, CrisisQueueEntry,
    CrisisStep, WarBrakeP6Params, WarPower,
};
use super::PlayerId;

/// Klucz pary niezalezny od kolejnosci: `(min, max)`. Web: `diploPairKey`.
pub type PairKey = (i64, i64);

/// Web: `diploPairKey(a, b)`.
pub fn pair_key(a: i64, b: i64) -> PairKey {
    (a.min(b), a.max(b))
}

/// Parametry wojny z progu dla pary (web: `diploBrakeWarParams` -> `{ prog, n }`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct PairWarParams {
    /// Prog relacji (wlacznie); relacja <= prog liczy sie jako kryzys.
    pub prog: f64,
    /// Liczba kolejnych tur kryzysu do wojny (N).
    pub n: f64,
}

/// Stan fazy, ktory przechodzi z tury na ture (web: `diplomacyCrisisCounters`, status wojny, `dobraWolaRemainingTur`).
#[derive(Debug, Clone, Default, PartialEq)]
pub struct BrakePhaseState {
    /// Web: `diplomacyCrisisCounters` (wpis 0 = usuniety, nigdy nie przechowywany).
    pub counters: BTreeMap<PairKey, f64>,
    /// Pary w stanie `wojna` (web: `getDiploRelation(a,b).status === 'wojna'`).
    pub at_war: BTreeSet<PairKey>,
    /// Web: `getDiploPairMeta(ME, oid).dobraWolaRemainingTur` dla par gracz<->AI.
    pub dobra_remaining: BTreeMap<PairKey, f64>,
}

/// Wlasciciel wchodzacy do fazy (web: `allPowerOwnerIds` + `diploOwnerEligibleForBrake`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct PhaseOwner {
    pub id: i64,
    pub info: AiAiOwnerInfo,
}

/// Wejscie jednej tury fazy.
#[derive(Debug, Clone, Copy)]
pub struct BrakePhaseInput<'a> {
    /// Web: `ME()` (gracz).
    pub me_id: i64,
    /// Web: `getDiplomaticContacts()` (kolejnosc bez znaczenia dla wyniku).
    pub contacts: &'a [i64],
    /// Wszyscy wlasciciele w kolejnosci `allPowerOwnerIds`.
    pub owners: &'a [PhaseOwner],
    /// Zaufanie (`relationScore`) po ticku, per para.
    pub relation_after_tick: &'a BTreeMap<PairKey, f64>,
    /// Parametry wojny z progu per para (web: `diploBrakeWarParams`).
    pub params: &'a BTreeMap<PairKey, PairWarParams>,
    /// Web: `diploTickP6.kryzysOstrzezenieTurPrzed` (ostrzezenie przed wojna).
    pub ostrzezenie_tur_przed: f64,
    /// Web: `objectivePowerForOwner` per owner.
    pub power: &'a BTreeMap<i64, f64>,
    /// Web: `isPeaceLockedBetween` per para (wynik sprawdzony przez caller).
    pub peace_locked: &'a BTreeSet<PairKey>,
    /// Web: `diploCrisisWarGateBlocked(declarer, victim)` (R1/R2) policzony przez caller na STARCIE fazy,
    /// `(declarer, victim)`. Uzywane przez `run_brake_phase`; `run_brake_phase_with_gate` pyta zywej bramki.
    pub gate_blocked: &'a BTreeSet<(i64, i64)>,
}

/// Wynik fazy dla tury.
#[derive(Debug, Clone, PartialEq)]
pub struct BrakePhaseOutput {
    /// Pary, ktorym dobra wola byla aktywna w tej turze (snapshot PRZED odliczeniem; web: `diplomacyDobraWolaActiveTura`).
    pub dobra_active: BTreeSet<PairKey>,
    /// Deklaracje wojny z progu w kolejnosci kolejki (web: `processDiploCrisisQueue`).
    pub declarations: Vec<BrakeWarOutcome>,
}

/// Adapter Relation -> relationScore po ticku (web: `tickDiplomacy` per para, potem `relationScore`).
///
/// Dla kazdej pary wola `DiplomacyState::tick_pair` (zapis do stanu dyplomacji), a wynik
/// `relation_score_with_params` trafia do `BrakePhaseInput::relation_after_tick`. Kontekst tyku brany
/// z `contexts` (brak wpisu = `TickContext::default()`). Id wlascicieli w webie sa nieujemne; `as u64`
/// jest bezpieczne tylko dla nich (debug_assert pilnuje).
pub fn tick_pairs_relation_scores(
    diplomacy: &mut DiplomacyState,
    pairs: &[PairKey],
    contexts: &BTreeMap<PairKey, TickContext>,
    params: &DiplomacyParams,
) -> BTreeMap<PairKey, f64> {
    let mut out = BTreeMap::new();
    for &key in pairs {
        debug_assert!(key.0 >= 0 && key.1 >= 0, "id wlasciciela ujemne");
        let ctx = contexts.get(&key).copied().unwrap_or_default();
        let ticked = diplomacy.tick_pair(
            PlayerId::new(key.0 as u64),
            PlayerId::new(key.1 as u64),
            &ctx,
            params,
        );
        out.insert(key, relation_score_with_params(&ticked, params));
    }
    out
}

/// Web: `diploBrakeCrisisStep(a, b)` — jeden krok histerezy pary; licznik 0 = wpis usuniety.
pub fn brake_crisis_step(
    state: &mut BrakePhaseState,
    pair: PairKey,
    relation: f64,
    params: PairWarParams,
    ostrzezenie_tur_przed: f64,
) -> CrisisStep {
    let at_war = state.at_war.contains(&pair);
    let prev = state.counters.get(&pair).copied().unwrap_or(0.0);
    let p6 = WarBrakeP6Params {
        kryzys_prog_zaufania: params.prog,
        kryzys_tur_do_wojny: params.n,
        kryzys_ostrzezenie_tur_przed: ostrzezenie_tur_przed,
    };
    let step = crisis_step_for_pair(prev, relation, at_war, &p6);
    if step.counter > 0.0 {
        state.counters.insert(pair, step.counter);
    } else {
        state.counters.remove(&pair);
    }
    step
}

/// Web: `runDiplomacyTurnTick` galaz `brakeOn` (bez tickow relacji, ktore sa wejsciem).
///
/// Kolejnosc (zgodna z web): 1) odliczenie dobrej woli gracz<->kontakt; 2) AI<->AI: krok kryzysu po
/// kazdej parze, potem krok kryzysu gracz<->AI; 3) kolejka wojen z progu (sort, pominiecie: wojna,
/// blokada pokoju, gracz jako silniejsza strona, bramka R1/R2).
pub fn run_brake_phase(
    state: &mut BrakePhaseState,
    input: &BrakePhaseInput<'_>,
) -> BrakePhaseOutput {
    run_brake_phase_with_gate(state, input, &|_at_war, declarer, victim| {
        input.gate_blocked.contains(&(declarer, victim))
    })
}

/// Jak `run_brake_phase`, ale bramka R1/R2 jest sprawdzana dla KAZDEGO wpisu kolejki na biezacym zbiorze
/// `state.at_war` (web `processDiploCrisisQueue` wola `diploCrisisWarGateBlocked` przy kazdym wpisie, a liczniki
/// wojen sa zywe). `gate_blocked(at_war, declarer, victim)` dostaje zbior wojen w chwili wpisu.
pub fn run_brake_phase_with_gate(
    state: &mut BrakePhaseState,
    input: &BrakePhaseInput<'_>,
    gate_blocked: &dyn Fn(&BTreeSet<PairKey>, i64, i64) -> bool,
) -> BrakePhaseOutput {
    let me = input.me_id;
    let params_of = |key: PairKey| input.params.get(&key).copied();
    let n_of = |key: PairKey| params_of(key).map(|p| p.n).unwrap_or(f64::INFINITY);
    let relation_of = |key: PairKey| {
        input
            .relation_after_tick
            .get(&key)
            .copied()
            .unwrap_or(f64::NAN)
    };

    // 1) P4: dobra wola (snapshot aktywnosci przed odliczeniem, licznik spada).
    let mut dobra_active = BTreeSet::new();
    for &oid in input.contacts {
        if oid == me {
            continue;
        }
        let key = pair_key(me, oid);
        let rem = state.dobra_remaining.get(&key).copied().unwrap_or(0.0);
        if rem > 0.0 {
            let step = dobra_wola_turn_step(rem);
            if step.active_this_turn {
                dobra_active.insert(key);
            }
            state.dobra_remaining.insert(key, step.next);
        }
    }

    // 2) P3/P6: pary AI<->AI, potem gracz<->AI (ta sama kwalifikacja: diploOwnerEligibleForBrake).
    let eligible: Vec<i64> = input
        .owners
        .iter()
        .filter(|o| o.id != me && is_ai_ai_eligible_owner(&o.info))
        .map(|o| o.id)
        .collect();
    let ai_pairs: Vec<(i64, i64)> = ai_ai_pairs(&eligible);
    for (a, b) in ai_pairs {
        let key = pair_key(a, b);
        if let Some(p) = params_of(key) {
            brake_crisis_step(state, key, relation_of(key), p, input.ostrzezenie_tur_przed);
        }
    }
    for &o in &eligible {
        let key = pair_key(me, o);
        if let Some(p) = params_of(key) {
            brake_crisis_step(state, key, relation_of(key), p, input.ostrzezenie_tur_przed);
        }
    }

    // 3) P6: kolejka wojen z progu (processDiploCrisisQueue).
    let mut ready: Vec<CrisisQueueEntry> = Vec::new();
    let snapshot: Vec<(PairKey, f64)> = state.counters.iter().map(|(k, v)| (*k, *v)).collect();
    for (key, counter) in snapshot {
        if state.at_war.contains(&key) {
            state.counters.remove(&key);
            continue;
        }
        if counter >= n_of(key) {
            ready.push(CrisisQueueEntry {
                owner_a: key.0,
                owner_b: key.1,
                counter,
            });
        }
    }
    let power_of = |id: i64| input.power.get(&id).copied().unwrap_or(0.0);
    let mut declarations = Vec::new();
    for e in sort_crisis_queue(&ready) {
        let key = pair_key(e.owner_a, e.owner_b);
        if state.at_war.contains(&key) {
            state.counters.remove(&key);
            continue;
        }
        if input.peace_locked.contains(&key) {
            continue;
        }
        let outcome = brake_war_outcome(
            WarPower {
                owner_id: e.owner_a,
                power: power_of(e.owner_a),
            },
            WarPower {
                owner_id: e.owner_b,
                power: power_of(e.owner_b),
            },
            |o| o == me,
        );
        if !outcome.may_declare {
            continue;
        }
        if gate_blocked(&state.at_war, outcome.declarer, outcome.victim) {
            continue;
        }
        state.at_war.insert(key);
        state.counters.remove(&key);
        declarations.push(outcome);
    }

    BrakePhaseOutput {
        dobra_active,
        declarations,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::brake_inputs::{live_crisis_war_gate_blocked, GateFacts};

    /// R-CLAUDE-D6-WOJNA-HAMULEC-20261223 (obrona r4, zarzut 2): napastnik A w epoce kamienia (limit 1 wojny),
    /// bez wojen, dwie gotowe pary (A,B) i (A,C) w tej samej turze. Web: pierwsza wojna, druga zablokowana (R2).
    fn two_ready_pairs_state() -> (
        BrakePhaseState,
        BTreeMap<PairKey, PairWarParams>,
        BTreeMap<i64, f64>,
    ) {
        let mut state = BrakePhaseState::default();
        state.counters.insert(pair_key(2, 3), 40.0);
        state.counters.insert(pair_key(2, 4), 40.0);
        let mut params = BTreeMap::new();
        params.insert(
            pair_key(2, 3),
            PairWarParams {
                prog: -50.0,
                n: 3.0,
            },
        );
        params.insert(
            pair_key(2, 4),
            PairWarParams {
                prog: -50.0,
                n: 3.0,
            },
        );
        let power = BTreeMap::from([(1_i64, 10.0), (2_i64, 100.0), (3_i64, 10.0), (4_i64, 10.0)]);
        (state, params, power)
    }

    fn input<'a>(
        params: &'a BTreeMap<PairKey, PairWarParams>,
        power: &'a BTreeMap<i64, f64>,
        peace_locked: &'a BTreeSet<PairKey>,
        relation: &'a BTreeMap<PairKey, f64>,
        gate_static: &'a BTreeSet<(i64, i64)>,
    ) -> BrakePhaseInput<'a> {
        BrakePhaseInput {
            me_id: 1,
            contacts: &[],
            owners: &[],
            relation_after_tick: relation,
            params,
            ostrzezenie_tur_przed: 2.0,
            power,
            peace_locked,
            gate_blocked: gate_static,
        }
    }

    #[test]
    fn bramka_r2_liczona_na_zywo_blokuje_druga_pare_w_tej_samej_turze() {
        let (mut state, params, power) = two_ready_pairs_state();
        let peace = BTreeSet::new();
        let relation = BTreeMap::new();
        let static_gate = BTreeSet::new();
        let facts: BTreeMap<i64, GateFacts> = [2_i64, 3, 4]
            .into_iter()
            .map(|id| {
                (
                    id,
                    GateFacts {
                        era: 1,
                        war_count: 0,
                        is_player: false,
                    },
                )
            })
            .collect();
        let barbarians = BTreeSet::new();
        let inp = input(&params, &power, &peace, &relation, &static_gate);
        let out = run_brake_phase_with_gate(&mut state, &inp, &|at_war, d, v| {
            live_crisis_war_gate_blocked(true, 41.0, &facts, &barbarians, at_war, d, v)
        });
        assert_eq!(
            out.declarations.len(),
            1,
            "R2: druga wojna napastnika w epoce kamienia zablokowana na zywo"
        );
        assert_eq!(
            (out.declarations[0].declarer, out.declarations[0].victim),
            (2, 3)
        );
        assert!(state.at_war.contains(&pair_key(2, 3)));
        assert!(!state.at_war.contains(&pair_key(2, 4)));
        assert!(
            state.counters.contains_key(&pair_key(2, 4)),
            "zablokowana para zostaje w kolejce (web: licznik nie jest kasowany)"
        );
    }

    #[test]
    fn statyczna_bramka_z_startu_fazy_przepuszcza_obie_pary_kontrola() {
        // Kontrola: bramka liczona raz na starcie fazy (zbior pusty, napastnik bez wojen) przepuszcza obie pary.
        // To byl stary zachowany rezultat `run_brake_phase`; `run_brake_phase` zostaje dla wywolan bez zywej bramki.
        let (mut state, params, power) = two_ready_pairs_state();
        let peace = BTreeSet::new();
        let relation = BTreeMap::new();
        let static_gate = BTreeSet::new();
        let inp = input(&params, &power, &peace, &relation, &static_gate);
        let out = run_brake_phase(&mut state, &inp);
        assert_eq!(out.declarations.len(), 2);
    }
}
