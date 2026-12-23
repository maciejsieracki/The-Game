//! R-CLAUDE-D6-WOJNA-HAMULEC-20261223: skutki wojny wypowiedzianej przez hamulec dyplomatyczny.
//!
//! web (pin `07d2fbd72`, `gra/src/main.ts:11650-11727`, `processDiploCrisisQueue`), kroki dla kazdej pary
//! z `BrakePhaseOutput::declarations`, w tej kolejnosci:
//!   1. `setDiploPairMeta(declarer, victim, {...meta, wojnaOdTury: turn, n1Zastosowany: false})`,
//!   2. `breakTreatiesOnWar(declarer, victim, _, {bezKary: true})` - zerwanie umow bez kary wiarygodnosci
//!      i bez zdarzenia `zlamana_obietnica`: tu tylko czesc domenowa (`DiplomacyState::break_treaties_on_war`),
//!   3. `setDiploRelation(applyDiploEventTracked(..., 'wojna_wypowiedziana'))` - relacja obu stron = `War`,
//!   4. `zarejestrujWypowiedzenie(declarer, turn, 'hamulec')` - przyczyna `hamulec`, bez flagi agresora
//!      (`czy_daje_flage_agresora` tylko dla `BezPowodu`; R-WEB-WAR-AGGRESSOR-FLAG-Q1).
//!
//! Licznik kryzysu (`diplomacyCrisisCounters.delete`) i `at_war` ustawia juz `run_brake_phase`.
//!
//! NIE zaimplementowane tutaj (kazdy skutek wypisany w raporcie, nie pominiety po cichu):
//! - `applyAllianceObligationsOnWar` (main.ts:23867): brak producenta kontekstu
//!   `buildAllianceWarObligationCtx` / `aiHonorsAllianceWarObligation` w Rust,
//! - `pruneTributeNegotiationsBetween`, `pruneInvalidNegotiations` (main.ts:24481, 20315): brak
//!   magazynu negocjacji w `DiplomacyState`,
//! - `recordWarDeclarationEvent` (main.ts:10753): wpis karty zdarzen wojny to pole `PlayableState`, nie `WarTurnState`,
//! - `showHintMessage`, `updateDiplomacyPanel` i inne UI.

use serde_json::{Map, Value};

use super::ai_diplomacy_turn::PairKey;
use super::diplomacy::{CivilizationPair, DiplomaticEvent};
use super::diplomacy_aggressor::{AggressorEngineState, WarCause};
use super::diplomacy_tick_war_brake::BrakeWarOutcome;
use super::diplomacy_truce::PairMetaWeb;
use super::turn_war_dipl_steps::{read_pair_meta, KEY_PAIR_META};
use super::turn_war_pipeline::WarTurnError;
use super::war_turn_state::WarTurnState;
use super::PlayerId;

/// Klucze agresora w `opaque` (web `aggressorFlagUntilByOwner`, `casusBelliUntilByPair`).
const KEY_AGGRESSOR_FLAG: &str = "aggressorFlagUntilByOwner";
const KEY_CASUS_BELLI: &str = "casusBelliUntilByPair";

fn pair_of(a: i64, b: i64) -> CivilizationPair {
    CivilizationPair::new(PlayerId::new(a as u64), PlayerId::new(b as u64))
}

/// Zapis jednej pary w `diplomacyPairMeta` (upsert po kluczu pary, web `Map.set`).
/// Format wiersza jak w `truce_step`: `["min-max", meta]`.
fn write_pair_meta(
    war: &mut WarTurnState,
    pair: CivilizationPair,
    meta: PairMetaWeb,
) -> Result<(), WarTurnError> {
    let mut rows: Vec<Value> = match war.opaque.get(KEY_PAIR_META) {
        Some(Value::Array(a)) => a.clone(),
        _ => Vec::new(),
    };
    let key = format!("{}-{}", pair.first.get(), pair.second.get());
    let new_val = serde_json::to_value(&meta)
        .map_err(|e| WarTurnError::DiplStep(format!("{KEY_PAIR_META}: {e}")))?;
    let pos = rows
        .iter()
        .position(|r| r.get(0).and_then(Value::as_str) == Some(key.as_str()));
    let row = Value::Array(vec![Value::String(key), new_val]);
    match pos {
        Some(p) => rows[p] = row,
        None => rows.push(row),
    }
    war.opaque
        .insert(KEY_PAIR_META.to_owned(), Value::Array(rows));
    Ok(())
}

/// Krok 1 (web `setDiploPairMeta` z `wojnaOdTury`, `n1Zastosowany: false`).
fn set_war_start_meta(
    war: &mut WarTurnState,
    declarer: i64,
    victim: i64,
    turn: f64,
) -> Result<(), WarTurnError> {
    let pair = pair_of(declarer, victim);
    let mut meta = read_pair_meta(war)?.remove(&pair).unwrap_or_default();
    meta.wojna_od_tury = Some(turn);
    meta.n1_zastosowany = Some(false);
    write_pair_meta(war, pair, meta)
}

/// Krok 4 (web `zarejestrujWypowiedzenie(declarer, turn, 'hamulec')`): zapis tylko dwoch kluczy agresora.
fn register_brake_declaration(war: &mut WarTurnState, declarer: i64, turn: f64) {
    let mut meta = Map::new();
    for key in [KEY_AGGRESSOR_FLAG, KEY_CASUS_BELLI] {
        if let Some(v) = war.opaque.get(key) {
            meta.insert(key.to_owned(), v.clone());
        }
    }
    let mut state = AggressorEngineState::from_save_meta(&Value::Object(meta));
    state.zarejestruj_wypowiedzenie(declarer as f64, turn, WarCause::Hamulec);
    let saved = state.to_save_meta();
    for key in [KEY_AGGRESSOR_FLAG, KEY_CASUS_BELLI] {
        if let Some(v) = saved.get(key) {
            war.opaque.insert(key.to_owned(), v.clone());
        }
    }
}

/// Skutki jednej deklaracji hamulca (web `processDiploCrisisQueue`, bloki 1-4 z naglowka).
pub fn apply_brake_war_declaration(
    war: &mut WarTurnState,
    declarer: i64,
    victim: i64,
    turn: f64,
) -> Result<(), WarTurnError> {
    set_war_start_meta(war, declarer, victim, turn)?;
    war.diplomacy
        .break_treaties_on_war(PlayerId::new(declarer as u64), PlayerId::new(victim as u64));
    war.diplomacy.apply_event(
        PlayerId::new(declarer as u64),
        PlayerId::new(victim as u64),
        DiplomaticEvent::DeclareWar,
    );
    register_brake_declaration(war, declarer, turn);
    Ok(())
}

/// Skutki wszystkich deklaracji tury, w kolejnosci kolejki hamulca.
pub fn apply_brake_war_declarations(
    war: &mut WarTurnState,
    declarations: &[BrakeWarOutcome],
    turn: f64,
) -> Result<(), WarTurnError> {
    for d in declarations {
        apply_brake_war_declaration(war, d.declarer, d.victim, turn)?;
    }
    Ok(())
}

/// Jeden stan wojny (web: `getDiploRelation(a, b).status === 'wojna'` jest jedynym zrodlem): zbior `at_war`
/// hamulca jest odtwarzany z relacji `War` przed faza. Pokoj zdejmuje pare z `at_war`, a wojna z hamulca
/// (relacja ustawiona w `apply_brake_war_declaration`) ja dodaje.
pub fn sync_brake_at_war_from_relations(war: &mut WarTurnState) {
    let at_war: std::collections::BTreeSet<PairKey> = war
        .diplomacy
        .relations
        .iter()
        .filter(|(_, r)| r.status == super::diplomacy::RelationStatus::War)
        .map(|(p, _)| (p.first.get() as i64, p.second.get() as i64))
        .map(|(a, b)| super::ai_diplomacy_turn::pair_key(a, b))
        .collect();
    war.brake_phase.at_war = at_war;
}
