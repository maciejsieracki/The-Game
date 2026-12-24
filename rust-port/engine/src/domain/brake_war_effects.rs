//! R-CLAUDE-D6-WOJNA-HAMULEC-20261223: skutki wojny wypowiedzianej przez hamulec dyplomatyczny.
//!
//! web (pin `07d2fbd72`, `gra/src/main.ts:11650-11727`, `processDiploCrisisQueue`), kroki dla kazdej pary
//! z `BrakePhaseOutput::declarations`, w tej kolejnosci:
//!   1. `setDiploPairMeta(declarer, victim, {...meta, wojnaOdTury: turn, n1Zastosowany: false})`,
//!   2. `breakTreatiesOnWar(declarer, victim, _, {bezKary: true})` - zerwanie umow bez kary wiarygodnosci
//!      i bez zdarzenia `zlamana_obietnica` (`DiplomacyState::break_treaties_on_war`),
//!   3. `applyAllianceObligationsOnWar(declarer, victim)` (main.ts:23867) - sojusznicy wchodza w wojne albo
//!      odmawiaja (patrz nizej),
//!   4. `setDiploRelation(applyDiploEventTracked(..., 'wojna_wypowiedziana'))` - relacja obu stron = `War`,
//!   5. `zarejestrujWypowiedzenie(declarer, turn, 'hamulec')` - przyczyna `hamulec`, bez flagi agresora
//!      (`czy_daje_flage_agresora` tylko dla `BezPowodu`; R-WEB-WAR-AGGRESSOR-FLAG-Q1).
//!
//! Brak `chargeWarDeclarationCredibility` w tej sciezce: web `processDiploCrisisQueue` nie nalicza kary
//! wiarygodnosci i nie zeruje licznika "bez wojny" dla deklaracji hamulca (ZALOZENIE r2 w komentarzu webu).
//! Licznik kryzysu (`diplomacyCrisisCounters.delete`) i `at_war` ustawia `run_brake_phase` / `sync`.
//!
//! Sojusze (`applyAllianceObligationsOnWar`, `joinAllyToWar`, `finalizeAllianceObligationRefusals`):
//! - obowiazki: `alliance_obligations_for_war_declaration` + filtr blokady pokoju (main.ts:23867),
//! - sojusznik juz w wojnie z celem = dolaczony; R1/R2 (`interCivWarBlockedForAi`) = pominiety bez kary,
//! - honor: `should_honor_alliance_war_obligation` z kontekstem `buildAllianceWarObligationCtx` (main.ts:23761),
//!   progi z `ai-params.json` (`honor_thresholds`),
//! - dolaczenie (`joinAllyToWar` main.ts:23797): `chargeWarDeclarationCredibility` (N2 bez odwetu/obrony),
//!   `breakTreatiesOnWar` bez `bezKary` (zlamana_obietnica_ai), wojna, `zarejestrujWypowiedzenie` z
//!   `wymuszona_inna`, P5 `pomoc_sojusznikowi_realna`; zwracane jako `JoinedWar` w kolejnosci web,
//! - odmowa (`finalizeAllianceObligationRefusals`): N4 `odmowa_obowiazku_sojuszu`, meta
//!   `ostatniePrzewinienieWobecNas`, usuniecie traktatow z `treatiesBrokenByRefusal`.
//!
//! Gracz jako obowiazany sojusznik (web `pendingPlayer`, main.ts:23867-23940): honor sprawdzany przed galezia gracza
//! (dla gracza `shouldHonorAllianceWarObligation` zwraca `true`, alliance-war-obligation.ts:40). Gracz trafia do
//! `AllianceReport::pending_player` i NIE dolacza do wojny sam. Finalizacja odmow NIE jest odraczana: web wola `finalizeAllianceObligationRefusals` w tym samym, synchronicznym
//! wywolaniu (`processPlayerQueue` konczy sie wywolaniem finalizacji), wiec odmowy AI zapisuja sie od razu.
//! NIE zaimplementowane (kazdy skutek wypisany, nie pominiety po cichu; patrz `AllianceReport`):
//! - wezwanie gracza w skrzynce (`enqueueAllianceWarCall`, main.ts:23940): brak magazynu skrzynki w Rust. Web
//!   `treatiesBrokenByRefusal(obligations, joined)` (diplomacy-treaties.ts:358) nie wyklucza gracza, wiec traktat
//!   z obowiazkiem wobec gracza jest zrywany w finalizacji jeszcze przed odpowiedzia; Rust robi to samo, a web
//!   po zerwaniu wola `showHintMessage` i `syncRelationFromDeals(ME(), ally)` - tego skutku Rust nie ma,
//! - `clearTruceEndOffer` tylko w meta (wpis skrzynki nie jest czyszczony), tempo wiarygodnosci
//!   `applyDiploEventTracked` dla par z graczem (Rust: zdarzenie bez tempa),
//! - `recordWarDeclarationEvent` (main.ts:10753): karty zapisuje `playable.rs` (`PlayableState::capture_events.war_event_log`),
//!   bo `WarTurnState` nie ma dziennika zdarzen. Karta dolaczenia (`joinAllyToWar`, main.ts:23817, `recordWarDeclarationEvent(ally, must)`)
//!   idzie z `AllianceReport::joined` (`JoinedWar`), karta hamulca (main.ts:11716, powod 'Wojna z progu zaufania') po
//!   wszystkich skutkach pary; obie tylko dla par z udzialem gracza, bez barbarzyncow (jak web),
//! - bramka R1/R2 w kolejce hamulca (main.ts:11708) liczy wojny na zywo tylko z `at_war` deklaracji hamulca
//!   (`run_brake_phase_with_gate`). Dolaczenia sojusznikow z tej samej tury sa stosowane PO fazie hamulca (playable.rs),
//!   wiec nie wchodza do licznika kolejnych wpisow; web liczy je na zywo (main.ts:23797 ustawia relacje przed kolejnym wpisem).
//!   Odstepstwo swiadome, opisane w raporcie obrony r4,
//! - `pruneTributeNegotiationsBetween`, `pruneInvalidNegotiations` (main.ts:24481, 20315): brak magazynu negocjacji,
//! - `showHintMessage`, `updateDiplomacyPanel` i inne UI.

use std::collections::{BTreeMap, BTreeSet};
use std::sync::OnceLock;

use serde_json::{json, Map, Value};

use super::ai_diplomacy_turn::{pair_key, PairKey};
use super::alliance_war_obligation::{
    alliance_obligations_for_war_declaration, is_defensive_alliance_war_obligation,
    should_honor_alliance_war_obligation, treaties_broken_by_refusal, AllianceObligation,
    AllianceWarObligationInput,
};
use super::brake_inputs::{crisis_war_gate_blocked, GateFacts};
use super::credibility::{CredibilityEvent, CredibilityRegistry};
use super::diplomacy::{CivilizationPair, DiplomaticEvent, RelationStatus, TreatyKind};
use super::diplomacy_aggressor::{AggressorEngineState, WarCause};
use super::diplomacy_player_war::{
    credibility_event_opens_odwet, n2_values, read_przewinienie, KEY_OSTATNIE_PRZEWINIENIE,
    TYP_WYPOWIEDZENIE_BEZ_OSTRZEZENIA,
};
use super::diplomacy_tick_war_brake::BrakeWarOutcome;
use super::diplomacy_truce::{is_truce_active, PairMetaWeb};
use super::turn_war_dipl_steps::{note_war_declarations, read_pair_meta, KEY_PAIR_META};
use super::turn_war_inputs::web_owner_id;
use super::turn_war_pipeline::WarTurnError;
use super::war_turn_state::WarTurnState;
use super::PlayerId;
use crate::data::civilizations::parse_diplomacy;
use crate::data::economy_society_part2::parse_ai_params;

/// Klucze agresora w `opaque` (web `aggressorFlagUntilByOwner`, `casusBelliUntilByPair`).
pub(crate) const KEY_AGGRESSOR_FLAG: &str = "aggressorFlagUntilByOwner";
pub(crate) const KEY_CASUS_BELLI: &str = "casusBelliUntilByPair";

/// Fakty dla skutkow sojuszniczych (web: `buildAllianceWarObligationCtx`, `interCivWarBlockedForAi`,
/// `isPeaceLockedBetween`, `isMe`, `isHuman`, `peacefulArchetypeForOwner`, `objectivePowerForOwner`,
/// `empireEpochForOwner`). Id w Rust (gracz = 1); do `should_honor_alliance_war_obligation` ida id webowe
/// (`web_owner_id`, gracz = 0), bo tam `allyId === 0` oznacza gracza.
#[derive(Debug, Clone, PartialEq)]
pub struct AllianceFacts {
    pub me_id: i64,
    pub human_ids: BTreeSet<i64>,
    pub barbarians: BTreeSet<i64>,
    pub multiwar_enabled: bool,
    pub epochs: BTreeMap<i64, f64>,
    /// Moc obiektywna wlascicieli (web `objectivePowerForOwner`).
    pub power: BTreeMap<i64, f64>,
    /// Wlasciciele z archetypem pokojowym (web `peacefulArchetypeForOwner`).
    pub peaceful: BTreeSet<i64>,
    /// Pary zablokowane pokojem (web `isPeaceLockedBetween`), klucz kanoniczny `pair_key`.
    pub peace_locked: BTreeSet<PairKey>,
}

/// Dolaczenie sojusznika do wojny (web `joinAllyToWar`, main.ts:23797).
#[derive(Debug, Clone, PartialEq)]
pub struct JoinedWar {
    /// Dolaczajacy sojusznik (Rust id, nigdy gracz: gracz trafia do `pending_player`).
    pub ally: i64,
    /// Wlasciciel, z ktorym sojusznik wszedl w wojne (web `mustDeclareWarOn`).
    pub must: i64,
    /// Wlasciciele w relacji `War` z graczem w chwili dolaczenia (po ustawieniu wojny sojusznika), Rust id.
    /// Web liczy z nich podtytul karty; kontakty filtruje zapisujacy karte (tak jak przy karcie hamulca).
    pub at_war_with_me: Vec<i64>,
}

/// Wynik skutkow sojuszniczych dla jednej deklaracji.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct AllianceReport {
    /// Sojusznicy dolaczeni do wojny (bez stron deklaracji), w kolejnosci web. `playable.rs` zapisuje z nich
    /// karte `recordWarDeclarationEvent(ally, must)` (web `joinAllyToWar`, main.ts:23817), przed karta hamulca pary.
    pub joined: Vec<JoinedWar>,
    /// Sojusznicy pominieci przez bramke R1/R2 (bez kary, bez dolaczenia). Web traktuje ich jak odmowe
    /// (`finalizeAllianceObligationRefusals` nie wyklucza ich z odmow), wiec sa tez w `refused`.
    pub gate_skipped: Vec<i64>,
    /// Sojusznicy-odmowcy, dla ktorych zapisano N4 `odmowa_obowiazku_sojuszu` i meta przewinienia (web
    /// `finalizeAllianceObligationRefusals`), w kolejnosci obligations; jeden wpis na zdarzenie N4.
    pub refused: Vec<i64>,
    /// Gracz jest sojusznikiem obowiazanym, ktory honoruje obowiazek: web wstawia wezwanie do skrzynki
    /// (`enqueueAllianceWarCall`); Rust nie ma skrzynki, wiec wezwanie nie jest zapisywane, a gracz nie dolacza.
    pub pending_player: bool,
}

fn pid(id: i64) -> PlayerId {
    PlayerId::new(id as u64)
}

/// Zapis jednej pary w `diplomacyPairMeta` (upsert po kluczu pary, web `Map.set`).
/// Format wiersza jak w `truce_step`: `["min-max", meta]`.
pub(crate) fn write_pair_meta(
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
    let pair = CivilizationPair::new(pid(declarer), pid(victim));
    let mut meta = read_pair_meta(war)?.remove(&pair).unwrap_or_default();
    meta.wojna_od_tury = Some(turn);
    meta.n1_zastosowany = Some(false);
    write_pair_meta(war, pair, meta)
}

/// Zapis przyczyny wojny (web `zarejestrujWypowiedzenie`): tylko dwa klucze agresora w `opaque`.
fn register_declaration(war: &mut WarTurnState, declarer: i64, turn: f64, cause: WarCause) {
    let mut meta = Map::new();
    for key in [KEY_AGGRESSOR_FLAG, KEY_CASUS_BELLI] {
        if let Some(v) = war.opaque.get(key) {
            meta.insert(key.to_owned(), v.clone());
        }
    }
    let mut state = AggressorEngineState::from_save_meta(&Value::Object(meta));
    state.zarejestruj_wypowiedzenie(declarer as f64, turn, cause);
    let saved = state.to_save_meta();
    for key in [KEY_AGGRESSOR_FLAG, KEY_CASUS_BELLI] {
        if let Some(v) = saved.get(key) {
            war.opaque.insert(key.to_owned(), v.clone());
        }
    }
}

/// Wartosci N4 (odmowa obowiazku sojuszu) i P5 (pomoc sojusznikowi) z `diplomacy.json` (jedno zrodlo).
fn alliance_credibility_values() -> (f64, f64) {
    static VALUES: OnceLock<(f64, f64)> = OnceLock::new();
    *VALUES.get_or_init(|| {
        let p = parse_diplomacy().expect("diplomacy.json must parse").params;
        (
            p.wiarygodnosc_n4_odmowa_obowiazku_sojuszu as f64,
            p.wiarygodnosc_p5_pomoc_sojusznikowi as f64,
        )
    })
}

/// Dopisanie jednego zdarzenia wiarygodnosci do rejestru w `opaque` (web `appendWiarygodnoscEvent`).
fn append_credibility(
    war: &mut WarTurnState,
    owner: i64,
    typ: CredibilityEvent,
    value: f64,
    turn: f64,
) -> Result<(), WarTurnError> {
    let mut reg = CredibilityRegistry::from_meta(&war.opaque)
        .map_err(|e| WarTurnError::DiplStep(e.to_string()))?;
    let before = reg.clone();
    reg.append_event(owner, typ, value, turn);
    reg.store_changes(&before, &mut war.opaque);
    Ok(())
}

/// Liczba aktywnych wojen wlasciciela (web `countActiveWarsForOwner` / `...ExcludingBarbarians`):
/// relacje `War`; `excluded` = wlasciciele pomijani po drugiej stronie.
fn wars_of(war: &WarTurnState, owner: i64, excluded: &BTreeSet<i64>) -> i64 {
    war.diplomacy
        .relations
        .iter()
        .filter(|(_, r)| r.status == RelationStatus::War)
        .filter(|(p, _)| {
            let (a, b) = (p.first.get() as i64, p.second.get() as i64);
            if a == owner {
                !excluded.contains(&b)
            } else if b == owner {
                !excluded.contains(&a)
            } else {
                false
            }
        })
        .count() as i64
}

fn at_war_rel(war: &WarTurnState, a: i64, b: i64) -> bool {
    war.diplomacy
        .relation(pid(a), pid(b))
        .is_some_and(|r| r.status == RelationStatus::War)
}

fn gate_facts(war: &WarTurnState, facts: &AllianceFacts, owner: i64) -> GateFacts {
    GateFacts {
        era: facts.epochs.get(&owner).copied().unwrap_or(0.0) as i64,
        war_count: wars_of(war, owner, &facts.barbarians),
        is_player: facts.human_ids.contains(&owner),
    }
}

/// Web `interCivWarBlockedForAi(attackerId, targetId)` (main.ts:23739): gracz jako napastnik nie jest blokowany.
fn inter_civ_war_blocked_for_ai(
    war: &WarTurnState,
    facts: &AllianceFacts,
    attacker: i64,
    target: i64,
    turn: f64,
) -> bool {
    if attacker == facts.me_id {
        return false;
    }
    crisis_war_gate_blocked(
        facts.multiwar_enabled,
        turn,
        gate_facts(war, facts, attacker),
        gate_facts(war, facts, target),
    )
}

/// Web `militaryRatioAllyVsTarget` (main.ts:23775).
fn military_ratio(facts: &AllianceFacts, ally: i64, target: i64) -> f64 {
    let ally_power = facts.power.get(&ally).copied().unwrap_or(0.0);
    let enemy_power = facts.power.get(&target).copied().unwrap_or(0.0);
    if enemy_power <= 0.0 {
        return if ally_power > 0.0 { 2.0 } else { 1.0 };
    }
    ally_power / enemy_power
}

/// Progi honoru obowiazku sojuszu (web `aiSojuszObowiazekParam`, `gra/data/ai-params.json`), czytane z
/// `rust-port/engine/data/ai-params.json` przez `parse_ai_params` (jak `ai_turn.rs`), nie ze stalych modulu.
struct HonorThresholds {
    min_ratio: f64,
    min_ratio_peaceful: f64,
    max_wars: f64,
    min_trust: f64,
}

fn honor_thresholds() -> &'static HonorThresholds {
    static VALUES: OnceLock<HonorThresholds> = OnceLock::new();
    VALUES.get_or_init(|| {
        let p = parse_ai_params().expect("embedded ai-params.json must parse");
        HonorThresholds {
            min_ratio: p.ai_sojusz_obowiazek_min_ratio.wartosc,
            min_ratio_peaceful: p.ai_sojusz_obowiazek_min_ratio_pokojowy.wartosc,
            max_wars: p.ai_sojusz_obowiazek_max_wojny.wartosc as f64,
            min_trust: p.ai_sojusz_obowiazek_min_zaufanie.wartosc as f64,
        }
    })
}

/// Web `aiHonorsAllianceWarObligation(allyId, must, attacker, victim, buildAllianceWarObligationCtx(...))`.
/// Progi (`aiSojuszObowiazekParam`) z `ai-params.json` (`honor_thresholds`).
fn ally_honors_obligation(
    war: &WarTurnState,
    facts: &AllianceFacts,
    ally: i64,
    must: i64,
    attacker: i64,
    victim: i64,
) -> bool {
    let requesting = if must == attacker { victim } else { attacker };
    let trust = war
        .diplomacy
        .relation(pid(ally), pid(requesting))
        .map_or(0.0, |r| r.zaufanie());
    let input = AllianceWarObligationInput {
        ally_id: web_owner_id(ally) as f64,
        must_declare_war_on: web_owner_id(must) as f64,
        attacker_id: web_owner_id(attacker) as f64,
        victim_id: web_owner_id(victim) as f64,
        military_ratio: military_ratio(facts, ally, must),
        active_war_count: wars_of(war, ally, &BTreeSet::new()) as f64,
        peaceful_archetype: facts.peaceful.contains(&ally),
        min_ratio_honor: Some(honor_thresholds().min_ratio),
        min_ratio_honor_peaceful: Some(honor_thresholds().min_ratio_peaceful),
        max_wars_before_refuse: Some(honor_thresholds().max_wars),
        trust_to_requesting_ally: Some(trust),
        min_trust_honor: Some(honor_thresholds().min_trust),
    };
    should_honor_alliance_war_obligation(&input)
}

/// Web `chargeWarDeclarationCredibility(declarer, target, {skipN2AllianceDefense})` (main.ts:12176) dla sojusznika
/// dolaczajacego do wojny. Bez N2 przy odwecie i przy obronie sojuszu (`skip_n2`). Zapisuje tez P4 (`note_war_entered`)
/// i meta pary (`wojnaOdTury`, `n1Zastosowany`, przewinienie `wypowiedzenie_wojny_bez_ostrzezenia`).
fn charge_ally_declaration(
    war: &mut WarTurnState,
    facts: &AllianceFacts,
    declarer: i64,
    target: i64,
    skip_n2_arg: bool,
    turn: f64,
) -> Result<(), WarTurnError> {
    if facts.barbarians.contains(&declarer) || facts.barbarians.contains(&target) {
        return Ok(());
    }
    let n2 = n2_values();
    let pair = CivilizationPair::new(pid(declarer), pid(target));
    let mut meta = read_pair_meta(war)?.remove(&pair).unwrap_or_default();

    // web `isCredibilityRetaliation(declarer, target)`: przewinienie strony `target` wobec `declarer`, w oknie odwetu.
    let retaliation = read_przewinienie(&meta).is_some_and(|off| {
        off.by_owner_id == target as f64
            && off.against_owner_id == declarer as f64
            && turn - off.turn <= n2.odwet_okno_tur
            && credibility_event_opens_odwet(&off.typ)
    });
    let skip_n2 = retaliation || skip_n2_arg;
    // web `isTruceWindowBreach(getDiploPairMeta(declarer, target), turn)`.
    let truce_breach =
        is_truce_active(meta.truce_until_turn, turn) || meta.truce_end_offer.is_some();

    if !skip_n2 {
        let mut reg = CredibilityRegistry::from_meta(&war.opaque)
            .map_err(|e| WarTurnError::DiplStep(e.to_string()))?;
        let before = reg.clone();
        let has_alliance = war
            .diplomacy
            .deals
            .iter()
            .any(|d| d.parties == pair && d.kind.is_alliance());
        let has_nap = war
            .diplomacy
            .deals
            .iter()
            .any(|d| d.parties == pair && d.kind == TreatyKind::Nap);
        if has_alliance {
            reg.append_event(
                declarer,
                CredibilityEvent::ZlamaniePaktuSojusz,
                n2.sojusz,
                turn,
            );
        } else if has_nap {
            reg.append_event(declarer, CredibilityEvent::ZlamaniePaktuNap, n2.nap, turn);
        }
        if truce_breach {
            reg.append_event(declarer, CredibilityEvent::ZlamaniePaktuNap, n2.nap, turn);
        }
        reg.store_changes(&before, &mut war.opaque);
    }

    // web: `clearTruceEndOffer` (meta; wpis skrzynki poza zakresem), potem `setDiploPairMeta`.
    meta.truce_until_turn = None;
    meta.truce_initiator_id = None;
    meta.truce_end_offer = None;
    meta.wojna_od_tury = Some(turn);
    meta.n1_zastosowany = Some(false);
    if !retaliation {
        meta.extra.insert(
            KEY_OSTATNIE_PRZEWINIENIE.to_owned(),
            json!({
                "turn": turn,
                "typ": TYP_WYPOWIEDZENIE_BEZ_OSTRZEZENIA,
                "byOwnerId": declarer as f64,
                "againstOwnerId": target as f64,
            }),
        );
    }
    write_pair_meta(war, pair, meta)?;
    // P4 (web `chargeWarDeclarationCredibility`, koniec): licznik "bez wojny" obu stron.
    note_war_declarations(war, &[(declarer, target)], turn)
}

/// Wlasciciele w relacji `War` z `owner` (Rust id), w kolejnosci kanonicznych par.
pub(crate) fn war_partners(war: &WarTurnState, owner: i64) -> Vec<i64> {
    war.diplomacy
        .relations
        .iter()
        .filter(|(_, relation)| relation.status == RelationStatus::War)
        .filter_map(|(pair, _)| {
            let (a, b) = (pair.first.get() as i64, pair.second.get() as i64);
            if a == owner {
                Some(b)
            } else if b == owner {
                Some(a)
            } else {
                None
            }
        })
        .collect()
}

/// Web `joinAllyToWar(allyId, mustDeclareWarOn, attackerId)` (main.ts:23797).
fn join_ally_to_war(
    war: &mut WarTurnState,
    facts: &AllianceFacts,
    ally: i64,
    must: i64,
    attacker: i64,
    turn: f64,
) -> Result<JoinedWar, WarTurnError> {
    let skip_n2 = is_defensive_alliance_war_obligation(pid(must), pid(attacker));
    charge_ally_declaration(war, facts, ally, must, skip_n2, turn)?;
    // web `breakTreatiesOnWar(allyId, must, isMe(allyId))` - bez `bezKary`: zerwane traktaty = kara `zlamana_obietnica_ai`.
    let broken = war.diplomacy.break_treaties_on_war(pid(ally), pid(must));
    if !broken.is_empty() {
        war.diplomacy
            .apply_event(pid(ally), pid(must), DiplomaticEvent::BrokenPromiseByAi);
    }
    war.diplomacy
        .apply_event(pid(ally), pid(must), DiplomaticEvent::DeclareWar);
    // R-WEB-WAR-AGGRESSOR-FLAG-Q1: wejscie w wojne z obowiazku nie nadaje flagi agresora.
    register_declaration(war, ally, turn, WarCause::WymuszonaInna);
    let (_, p5) = alliance_credibility_values();
    append_credibility(
        war,
        ally,
        CredibilityEvent::PomocSojusznikowiRealna,
        p5,
        turn,
    )?;
    Ok(JoinedWar {
        ally,
        must,
        at_war_with_me: war_partners(war, facts.me_id),
    })
}

/// Web `finalizeAllianceObligationRefusals` (main.ts:23829): odmowa sojusznika AI, meta przewinienia, zerwanie traktatow.
/// Zwraca odmowcow, dla ktorych zapisano N4 (jeden wpis na zdarzenie, w kolejnosci obligations).
fn finalize_refusals(
    war: &mut WarTurnState,
    me_id: i64,
    obligations: &[AllianceObligation],
    joined: &[i64],
    attacker: i64,
    victim: i64,
    turn: f64,
) -> Result<Vec<i64>, WarTurnError> {
    let (n4, _) = alliance_credibility_values();
    let mut reg = CredibilityRegistry::from_meta(&war.opaque)
        .map_err(|e| WarTurnError::DiplStep(e.to_string()))?;
    let before = reg.clone();
    let mut refused: Vec<i64> = Vec::new();
    for ob in obligations {
        let must = ob.must_declare_war_on.get() as i64;
        for ally_id in &ob.obligated_allies {
            let ally = ally_id.get() as i64;
            if joined.contains(&ally) || ally == me_id {
                continue;
            }
            reg.append_event(ally, CredibilityEvent::OdmowaObowiazkuSojuszu, n4, turn);
            refused.push(ally);
            let betrayed = if must == attacker { victim } else { attacker };
            let pair = CivilizationPair::new(pid(ally), pid(betrayed));
            let mut meta = read_pair_meta(war)?.remove(&pair).unwrap_or_default();
            meta.extra.insert(
                KEY_OSTATNIE_PRZEWINIENIE.to_owned(),
                json!({
                    "turn": turn,
                    "typ": "odmowa_obowiazku_sojuszu",
                    "byOwnerId": ally as f64,
                    "againstOwnerId": betrayed as f64,
                }),
            );
            write_pair_meta(war, pair, meta)?;
        }
    }
    reg.store_changes(&before, &mut war.opaque);

    let joined_ids: Vec<PlayerId> = joined.iter().map(|&i| pid(i)).collect();
    let broken = treaties_broken_by_refusal(obligations, &joined_ids);
    if !broken.is_empty() {
        war.diplomacy.deals.retain(|d| !broken.contains(&d.id));
    }
    Ok(refused)
}

/// Web `applyAllianceObligationsOnWar(attackerId, victimId)` (main.ts:23867). Wywolywane po `breakTreatiesOnWar`
/// i przed ustawieniem relacji wojny miedzy deklarujacym a celem.
pub fn apply_alliance_obligations_on_war(
    war: &mut WarTurnState,
    facts: &AllianceFacts,
    declarer: i64,
    victim: i64,
    turn: f64,
) -> Result<AllianceReport, WarTurnError> {
    let mut report = AllianceReport::default();
    let raw =
        alliance_obligations_for_war_declaration(&war.diplomacy.deals, pid(declarer), pid(victim));
    // web `filterAllianceObligationsRespectingPeaceLock`: sojusznik w blokadzie pokoju wobec celu jest pomijany.
    let obligations: Vec<AllianceObligation> = raw
        .into_iter()
        .filter_map(|mut ob| {
            let must = ob.must_declare_war_on.get() as i64;
            ob.obligated_allies
                .retain(|a| !facts.peace_locked.contains(&pair_key(a.get() as i64, must)));
            (!ob.obligated_allies.is_empty()).then_some(ob)
        })
        .collect();

    let mut joined: Vec<i64> = vec![declarer, victim];
    for ob in &obligations {
        let must = ob.must_declare_war_on.get() as i64;
        let allies: Vec<i64> = ob.obligated_allies.iter().map(|a| a.get() as i64).collect();
        for ally in allies {
            if joined.contains(&ally) {
                continue;
            }
            if at_war_rel(war, ally, must) {
                joined.push(ally);
                continue;
            }
            // web: `!isMe(allyId) && interCivWarBlockedForAi(...)`; dla gracza bramka nie dziala (attacker == me).
            if inter_civ_war_blocked_for_ai(war, facts, ally, must, turn) {
                report.gate_skipped.push(ally);
                continue;
            }
            // web: `aiHonorsAllianceWarObligation` liczone takze dla gracza, PRZED galezia `isMe` (main.ts:23867+);
            // dla gracza (ally_id 0) wynik to zawsze `true`.
            if !ally_honors_obligation(war, facts, ally, must, declarer, victim) {
                continue;
            }
            // web: honorujacy gracz trafia do kolejki decyzji (`pendingPlayer`), a nie dolacza sam.
            if ally == facts.me_id {
                report.pending_player = true;
                continue;
            }
            report
                .joined
                .push(join_ally_to_war(war, facts, ally, must, declarer, turn)?);
            joined.push(ally);
        }
    }

    // web: `finalizeAllianceObligationRefusals` wywolywane zawsze (przy pustej kolejce gracza od razu, przy
    // niepustej po `processPlayerQueue`, w tym samym wywolaniu synchronicznym). Gracz jest pomijany w odmowach.
    report.refused = finalize_refusals(
        war,
        facts.me_id,
        &obligations,
        &joined,
        declarer,
        victim,
        turn,
    )?;
    sync_brake_at_war_from_relations(war);
    Ok(report)
}

/// Skutki jednej deklaracji hamulca (web `processDiploCrisisQueue`, kroki 1-5 z naglowka).
pub fn apply_brake_war_declaration(
    war: &mut WarTurnState,
    facts: &AllianceFacts,
    declarer: i64,
    victim: i64,
    turn: f64,
) -> Result<AllianceReport, WarTurnError> {
    set_war_start_meta(war, declarer, victim, turn)?;
    war.diplomacy
        .break_treaties_on_war(pid(declarer), pid(victim));
    let report = apply_alliance_obligations_on_war(war, facts, declarer, victim, turn)?;
    war.diplomacy
        .apply_event(pid(declarer), pid(victim), DiplomaticEvent::DeclareWar);
    register_declaration(war, declarer, turn, WarCause::Hamulec);
    sync_brake_at_war_from_relations(war);
    Ok(report)
}

/// Skutki wszystkich deklaracji tury, w kolejnosci kolejki hamulca.
pub fn apply_brake_war_declarations(
    war: &mut WarTurnState,
    facts: &AllianceFacts,
    declarations: &[BrakeWarOutcome],
    turn: f64,
) -> Result<(), WarTurnError> {
    for d in declarations {
        apply_brake_war_declaration(war, facts, d.declarer, d.victim, turn)?;
    }
    Ok(())
}

/// Jeden stan wojny (web: `getDiploRelation(a, b).status === 'wojna'` jest jedynym zrodlem): zbior `at_war`
/// hamulca jest odtwarzany z relacji `War` przed faza. Pokoj zdejmuje pare z `at_war`, a wojna z hamulca
/// (relacja ustawiona w `apply_brake_war_declaration`) ja dodaje.
pub fn sync_brake_at_war_from_relations(war: &mut WarTurnState) {
    let at_war: BTreeSet<PairKey> = war
        .diplomacy
        .relations
        .iter()
        .filter(|(_, r)| r.status == RelationStatus::War)
        .map(|(p, _)| pair_key(p.first.get() as i64, p.second.get() as i64))
        .collect();
    war.brake_phase.at_war = at_war;
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::diplomacy::{ActiveDeal, Relation};

    const HUMAN: i64 = 1;
    const AI: i64 = 2;
    const ALLY: i64 = 3;
    const VICTIM: i64 = 4;

    fn facts() -> AllianceFacts {
        AllianceFacts {
            me_id: HUMAN,
            human_ids: [HUMAN].into_iter().collect(),
            barbarians: BTreeSet::new(),
            multiwar_enabled: false,
            epochs: BTreeMap::new(),
            power: [(HUMAN, 100.0), (AI, 100.0), (ALLY, 100.0), (VICTIM, 10.0)]
                .into_iter()
                .collect(),
            peaceful: BTreeSet::new(),
            peace_locked: BTreeSet::new(),
        }
    }

    /// Deklarujacy AI ma pelny sojusz z graczem (`player_trust` = zaufanie gracza do AI) i z ALLY
    /// (`ally_trust` = zaufanie ALLY do AI). Obie strony sa obowiazanymi sojusznikami wobec celu VICTIM.
    fn war_with_alliances(player_trust: f64, ally_trust: f64) -> WarTurnState {
        let mut war = WarTurnState::default();
        let pair = |a: i64, b: i64| CivilizationPair::new(pid(a), pid(b));
        war.diplomacy.set_relation(
            pair(HUMAN, AI),
            Relation::new(player_trust, 100.0, RelationStatus::Neutral),
        );
        war.diplomacy.set_relation(
            pair(ALLY, AI),
            Relation::new(ally_trust, 100.0, RelationStatus::Neutral),
        );
        war.diplomacy.deals.push(ActiveDeal::new(
            TreatyKind::FullAlliance,
            pid(AI),
            pid(HUMAN),
            0,
            None,
        ));
        war.diplomacy.deals.push(ActiveDeal::new(
            TreatyKind::FullAlliance,
            pid(AI),
            pid(ALLY),
            0,
            None,
        ));
        war
    }

    /// Web `applyAllianceObligationsOnWar`: honor gracza liczony przed galezia `isMe`. Honorujacy gracz daje
    /// `pending_player`, odmowa AI idzie do `refused` i N4 zapisuje sie od razu (bez odraczania).
    #[test]
    fn honorujacy_gracz_daje_wezwanie_a_odmowa_ai_jest_zapisana() {
        let mut war = war_with_alliances(100.0, 0.0);
        let report = apply_alliance_obligations_on_war(&mut war, &facts(), AI, VICTIM, 45.0)
            .expect("skutki sojuszy");
        assert!(report.pending_player, "gracz honoruje -> wezwanie");
        assert!(report.joined.is_empty(), "gracz nie dolacza sam");
        assert_eq!(report.refused, vec![ALLY], "odmowa ALLY zapisana od razu");
        let rejestr = CredibilityRegistry::from_meta(&war.opaque).expect("rejestr czytelny");
        let n4: Vec<f64> = rejestr
            .events_of(ALLY)
            .iter()
            .filter(|e| e.typ == CredibilityEvent::OdmowaObowiazkuSojuszu)
            .map(|e| e.original_value)
            .collect();
        assert_eq!(n4, vec![-15.0], "N4 odmowy ALLY");
        assert!(
            rejestr.events_of(HUMAN).is_empty(),
            "gracz nie dostaje N4 (web: isMe -> continue)"
        );
    }

    /// Web `shouldHonorAllianceWarObligation`: `allyId === 0` (gracz) zwraca `true` przed progami
    /// (alliance-war-obligation.ts:40). Gracz z zaufaniem 0 dostaje wezwanie tak samo jak z zaufaniem 100.
    #[test]
    fn gracz_dostaje_wezwanie_niezaleznie_od_zaufania_jak_web() {
        let mut war = war_with_alliances(0.0, 0.0);
        let report = apply_alliance_obligations_on_war(&mut war, &facts(), AI, VICTIM, 45.0)
            .expect("skutki sojuszy");
        assert!(report.pending_player, "web: honor gracza = true zawsze");
        assert_eq!(report.refused, vec![ALLY], "odmowa ALLY nadal zapisana");
    }

    /// Web `zarejestrujWypowiedzenie(declarer, turn, 'hamulec')` (main.ts:11716): przyczyna `hamulec` nie daje flagi
    /// agresora. Kontrola dodatnia: ta sama rejestracja z `BezPowodu` daje flage dla tego samego wlasciciela, wiec
    /// brak flagi po hamulcu nie jest skutkiem pustego przebiegu funkcji.
    #[test]
    fn rejestracja_hamulca_bez_flagi_agresora_a_bez_powodu_z_flaga() {
        let agresor_aktywny = |war: &WarTurnState| {
            let meta = Value::Object(Map::from_iter([(
                KEY_AGGRESSOR_FLAG.to_owned(),
                war.opaque
                    .get(KEY_AGGRESSOR_FLAG)
                    .cloned()
                    .unwrap_or(Value::Null),
            )]));
            AggressorEngineState::from_save_meta(&meta).czy_agresor_aktywny(AI as f64, 40.0)
        };
        let mut hamulec = WarTurnState::default();
        register_declaration(&mut hamulec, AI, 40.0, WarCause::Hamulec);
        assert!(
            !agresor_aktywny(&hamulec),
            "przyczyna hamulec: brak flagi agresora"
        );
        let mut bez_powodu = WarTurnState::default();
        register_declaration(&mut bez_powodu, AI, 40.0, WarCause::BezPowodu);
        assert!(
            agresor_aktywny(&bez_powodu),
            "kontrola dodatnia: BezPowodu daje flage agresora"
        );
    }
}
