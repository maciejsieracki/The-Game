//! D6-52: cleanup of the negotiation table after a war declaration.
//!
//! Web (pin `07d2fbd72`):
//! - `pruneTributeNegotiationsBetween(a, b)` (`gra/src/main.ts:24481`): usuwa oczekujace propozycje trybutu
//!   (`trybut_zadanie`, `trybut_oferta`) miedzy para, w obu kierunkach; pozostale wpisy nietkniete.
//! - `pruneInvalidNegotiations()` (`gra/src/main.ts:20315`): usuwa wpisy, dla ktorych
//!   `negotiationStillValid` (`gra/src/game/diplomacy-proposals.ts:2669`) zwraca `valid: false`.
//!
//! Tabela zyje w `war.opaque["negotiationTable"]` (klucz web, `war_turn_state.rs`) jako surowa tablica
//! objects in the web shape (`PendingNegotiation`, camelCase). No key = empty table; bad shape = error.
//!
//! Fakt `eliminated` (web `proposerEliminated || responderEliminated`, `main.ts:20590-20591`) pochodzi z trwalego
//! zbioru `war.opaque["eliminatedOwners"]` (`eliminacja.rs`), a NIE z obecnosci wlasciciela w `PlayableState`
//! (wyeliminowany zostaje w `state.players`). City-state membership: approximated by `start_plan`
//! (`simplified_diplomacy_owners` + `typ_city_copy_owners`); web `isOwnerClusterCityState` also checks
//! `startCityState` of the cities, and the port does not carry this field in the session state (see `ai_turn_profile.rs`). Scope
//! przyblizenia: `is_city_state` w `playable.rs` (`declare_war_steps`).

use serde_json::{Map, Value};

/// Klucz web tabeli negocjacji w `war.opaque`.
pub const KEY_NEGOTIATION_TABLE: &str = "negotiationTable";

/// Web `TRIBUTE_PROPOSAL_ACTIONS` (`diplomacy-proposals.ts:2646`).
const TRIBUTE_PROPOSAL_ACTIONS: [&str; 2] = ["trybut_zadanie", "trybut_oferta"];

/// Web `NEGOTIATION_PEACE_REQUIRED` (`diplomacy-proposals.ts:2167`).
const NEGOTIATION_PEACE_REQUIRED: [&str; 11] = [
    "nap",
    "sojusz_defensywny",
    "sojusz_pelny",
    "handel",
    "umowa_handlowa",
    "umowa_szlakow",
    "granice",
    "tech",
    "wasal",
    "wchloniecie",
    "trybut_zadanie",
];

/// Reason for removing an entry via [`prune_invalid`] (web `negotiationStillValid`, message unchanged).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PrunedNegotiation {
    pub index: usize,
    pub reason: &'static str,
}

/// World from which the entry's validity is computed (web `NegotiationWorldCtx`).
///
/// Numbering: every owner id passed to the closures is a WEB id (player = 0), the same numbering as the entries
/// `proposerOwnerId` / `responderOwnerId`. The caller converts to its own numbering inside the closures, once.
pub struct NegotiationWorld<'a> {
    pub turn: f64,
    /// Web `eliminatedOwners.has(...)` dla proposera/respondera (`proposerEliminated`, `responderEliminated`).
    pub is_eliminated: &'a dyn Fn(i64) -> bool,
    /// Web `getDiploRelation(proposer, responder).status === 'wojna'`.
    pub is_at_war: &'a dyn Fn(i64, i64) -> bool,
    /// Web `isOwnerClusterCityState` (przyblizenie: patrz naglowek modulu).
    pub is_city_state: &'a dyn Fn(i64) -> bool,
}

fn rows_of(opaque: &Map<String, Value>) -> Result<Vec<Value>, String> {
    match opaque.get(KEY_NEGOTIATION_TABLE) {
        None => Ok(Vec::new()),
        Some(Value::Array(rows)) => Ok(rows.clone()),
        Some(_) => Err(format!("{KEY_NEGOTIATION_TABLE}: oczekiwano tablicy")),
    }
}

fn entry_owner(entry: &Value, key: &str) -> Result<i64, String> {
    entry
        .get(key)
        .and_then(Value::as_i64)
        .ok_or_else(|| format!("{KEY_NEGOTIATION_TABLE}: wpis bez liczbowego pola {key}"))
}

fn entry_action(entry: &Value) -> Result<&str, String> {
    entry
        .get("actionId")
        .and_then(Value::as_str)
        .ok_or_else(|| format!("{KEY_NEGOTIATION_TABLE}: wpis bez pola actionId"))
}

fn store(opaque: &mut Map<String, Value>, rows: Vec<Value>) {
    opaque.insert(KEY_NEGOTIATION_TABLE.to_owned(), Value::Array(rows));
}

/// Web `pruneTributeNegotiationsBetween(a, b)`. Returns the number of removed entries.
pub fn prune_tribute_between(
    opaque: &mut Map<String, Value>,
    a: i64,
    b: i64,
) -> Result<usize, String> {
    if !opaque.contains_key(KEY_NEGOTIATION_TABLE) {
        return Ok(0);
    }
    let rows = rows_of(opaque)?;
    let mut kept = Vec::with_capacity(rows.len());
    let mut removed = 0;
    for entry in rows {
        let proposer = entry_owner(&entry, "proposerOwnerId")?;
        let responder = entry_owner(&entry, "responderOwnerId")?;
        let between = (proposer == a && responder == b) || (proposer == b && responder == a);
        let tribute = TRIBUTE_PROPOSAL_ACTIONS.contains(&entry_action(&entry)?);
        if between && tribute {
            removed += 1;
        } else {
            kept.push(entry);
        }
    }
    if removed > 0 {
        store(opaque, kept);
    }
    Ok(removed)
}

/// Web `negotiationStillValid` (`diplomacy-proposals.ts:2669`). Rule order as in web: elimination first.
fn still_valid_reason(
    entry: &Value,
    world: &NegotiationWorld<'_>,
) -> Result<Option<&'static str>, String> {
    let proposer = entry_owner(entry, "proposerOwnerId")?;
    let responder = entry_owner(entry, "responderOwnerId")?;
    let action = entry_action(entry)?;
    let expires = entry
        .get("expiresTurn")
        .and_then(Value::as_f64)
        .ok_or_else(|| format!("{KEY_NEGOTIATION_TABLE}: wpis bez liczbowego expiresTurn"))?;
    let city_state = (world.is_city_state)(proposer) || (world.is_city_state)(responder);
    let at_war = (world.is_at_war)(proposer, responder);
    let tribute = TRIBUTE_PROPOSAL_ACTIONS.contains(&action);
    if (world.is_eliminated)(proposer) || (world.is_eliminated)(responder) {
        return Ok(Some(
            "Jedna ze stron została wyeliminowana z gry — propozycja wygasła",
        ));
    }
    if world.turn > expires {
        return Ok(Some("Propozycja wygasła — brak odpowiedzi w terminie"));
    }
    if tribute && city_state {
        return Ok(Some("Trybut niedostępny u miasta-państwa"));
    }
    if at_war && NEGOTIATION_PEACE_REQUIRED.contains(&action) {
        return Ok(Some("Wybuchła wojna — warunki straciły aktualność"));
    }
    if at_war && action == "trybut_oferta" && city_state {
        return Ok(Some("Wybuchła wojna — warunki straciły aktualność"));
    }
    Ok(None)
}

/// Web `pruneInvalidNegotiations()`: usuwa wpisy niewazne w swiecie `world`.
pub fn prune_invalid(
    opaque: &mut Map<String, Value>,
    world: &NegotiationWorld<'_>,
) -> Result<Vec<PrunedNegotiation>, String> {
    if !opaque.contains_key(KEY_NEGOTIATION_TABLE) {
        return Ok(Vec::new());
    }
    let rows = rows_of(opaque)?;
    let mut kept = Vec::with_capacity(rows.len());
    let mut pruned = Vec::new();
    for (index, entry) in rows.into_iter().enumerate() {
        match still_valid_reason(&entry, world)? {
            Some(reason) => pruned.push(PrunedNegotiation { index, reason }),
            None => kept.push(entry),
        }
    }
    if !pruned.is_empty() {
        store(opaque, kept);
    }
    Ok(pruned)
}
