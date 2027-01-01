//! `R-CLAUDE-D6-BADANIA-GRACZA-20261224` (D6 item 75): research of the human player driven by engine commands.
//! Web pin: `07d2fbd72`. The human seat keeps a science pool, the tech being researched (`badana`), an explicit
//! target and a FIFO queue behind it. The set of researched techs stays ONE set, in
//! `stores.researched_techs_by_owner` (shared with production and AI, no second copy).
//!
//! Web action -> function -> side effects (K1). Line numbers are of the pin `07d2fbd72`; `main.ts` is
//! `gra/src/main.ts`, `playerState.ts` is `gra/src/game/playerState.ts`.
//!
//! | action (command)            | web (pin)                                                   | web helper (pin)                                          | side effects                                                                                                  |
//! |-----------------------------|-------------------------------------------------------------|-----------------------------------------------------------|---------------------------------------------------------------------------------------------------------------|
//! | set target                  | `selectPlayerResearchSlug` main.ts:8578 (`player`, gate `researchGateForOwner(0)`) | `setPlayerResearchTarget` playerState.ts:509 (prereqs, epoch gates, `researchGatesMet`) | writes `playerResearchTargetId` only; queue and `badana` unchanged; refusal leaves state unchanged           |
//! | add to plan                 | `enqueueOrSetPlayerResearchSlug` main.ts:8630               | `enqueueResearchTarget` playerState.ts:607 (loose check, duplicates, `RESEARCH_QUEUE_MAX`) | empty plan: new item becomes the target, otherwise appended to the queue                                |
//! | remove from plan            | `dequeuePlayerResearchSlug` main.ts:8642                    | `dequeueResearchTarget` playerState.ts:640                | removing the target promotes the queue head to the target; removing a queue item keeps the FIFO order          |
//! | reorder plan                | `reorderPlayerResearchQueue` main.ts:8660; the rebuild is main.ts:8674 (`dequeueResearchTarget` for every plan item) and main.ts:8675 (`enqueueResearchTarget` in the new order) | `clearResearchQueue` playerState.ts:656 is NOT called by the web | plan = target + queue, rebuilt in the new order, so the first item becomes the target. The port clears the target and the queue, then enqueues in the new order; the vectors (K3) check that both give the same state |
//! | start of a new game         | `doStartGame` main.ts:44904 (`grantTechEpokWczesniejszych` at main.ts:44933), resets at main.ts:44935-44936 | `grantTechEpokWczesniejszych` research.ts:596 (`braz` grants `Kamień`, `zelazo` grants `Kamień` and `Brąz`, exact label match) | researched set filled once; `playerResearchTargetId`, queue and `badana` start empty                        |
//! | end of turn (human step)    | `runWorldEndTurn` main.ts:38130; the human step is main.ts:39013 (`researchStep(player, ...)`); called from `endActiveHumanTurn` main.ts:43587 (call at :43733) | `researchStep` playerState.ts:375 (doc comment from :359) | pool += city Science; tech completed: cost subtracted, tech added to the set, next target from the queue |
//! | save                        | `main.ts` :37214-37228 (`graczeSave`, no `playerResearchTargetId`) | n/a                                                | `pool`, `badana`, `queue` and researched set are saved; the explicit target is not (web behaviour)            |
//! | load                        | `restoreGameFromSave` main.ts:46225; fields main.ts:46417-46421 | n/a                                                    | `badana` and queue come back. The target is NOT reset by the web load: the primary seat keeps the live `player` object (main.ts:46415), so in the same page session the target survives. A page reload starts with an empty target. The port builds a new state on load, so its target is empty: it matches the page reload, not the same-session case |
//!
//! Order of the end-of-turn research (web `runWorldEndTurn`): AI research selection (main.ts:38990), then the human
//! step (main.ts:39013), then the AI phase with recruitment and actions (main.ts:39800 and onward). The port runs
//! the same order in `advance_turn` (`ai_turn_exec::run_ai_phase_research`, this step, then
//! `ai_turn_exec::run_ai_phase_after_research`).
//!
//! Scope and gaps of this module (see the run report for the full list): the era and money multiplier changes
//! made by `researchStep` are not stored (D6-36 `AWANS-EPOKI`: web playerState.ts:444-445, main.ts:39016 and
//! :39023-39057); the human income is the city Science (`ai_turn_research::city_economy_science`,
//! web `aiEcon.nauka`, main.ts:38956 and :38983); the
//! web credits science to every human seat (main.ts:38896-38900) but runs the research commands and the research
//! step for the primary seat only (main.ts:8580 and main.ts:39013). This module keeps the state per seat in the map
//! `economy.human_research_by_owner`, while the commands and the step act on the primary seat (`HUMAN_OWNER_ID`),
//! as in the web.
//!
//! Explicit limitation (owner's decision of 2026-12-30, dispatch item 2): the port has one human seat,
//! `HUMAN_OWNER_ID` (turn_war_inputs.rs:82). The commands, the read and the step act on that seat only. Several
//! human seats belong to D6-33 HOT-SEAT. The read-only state is exposed through the bridge query `get_human_research` (K2).
//!
//! Also not ported (K9, run report): the web messages announcing a completed tech in the human step (main.ts:39023 and
//! :39057, D6-50 `WPISY-KRONIKI-ZRODLA`), and the research plan panel (`selectPlayerResearchSlug` main.ts:8578,
//! `buildResearchPlanSnapshot` main.ts:8615, D3 screens). The port has the research commands and the read-only query only.

use std::collections::BTreeSet;
use std::fmt;
use std::sync::OnceLock;

use serde::{Deserialize, Serialize};

use crate::data::buildings_tech::{parse_tech, Technologia};
use crate::domain::ai_turn_research::{city_economy_science, empire_gate_for_owner};
use crate::domain::playable::{
    replace_difficulty_of, PlayableError, PlayableState, PlayableStores,
};
use crate::domain::player::{
    clear_research_queue, dequeue_research_target, get_research_plan_snapshot,
    research_plan_length, PlayerRules, PlayerState, ResearchCompletion,
};
use crate::domain::turn_war_inputs::HUMAN_OWNER_ID;
use crate::domain::{Difficulty, PlayerId};

/// Per-seat research state that is not a researched set (the set lives in `stores.researched_techs_by_owner`).
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct HumanResearchState {
    /// Unspent science pool (web `PlayerState.nauka`).
    #[serde(skip_serializing_if = "is_zero_pool")]
    pub pool: f64,
    /// Tech being researched (web `PlayerState.badana`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub current: Option<String>,
    /// Explicit target (web `PlayerState.playerResearchTargetId`). The web never saves it, so it is not saved here
    /// either. After a page reload the target is empty and `current` carries on. The web keeps the target across a
    /// load in the same page session (main.ts:46415, the primary seat keeps the live `player`); the port always builds
    /// a new state on load, so that same-session case is not reproduced (see the module table, row "load").
    #[serde(skip)]
    pub target: Option<String>,
    /// FIFO queue behind the target (web `PlayerState.researchQueue`).
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub queue: Vec<String>,
}

fn is_zero_pool(value: &f64) -> bool {
    *value == 0.0
}

/// Refusals of the research commands. A refused command leaves the state unchanged.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum HumanResearchError {
    /// The id is not in the tech data.
    UnknownTech(String),
    /// The tech is already researched.
    AlreadyResearched(String),
    /// Prerequisites, epoch gates or building/improvement gates are not met.
    NotAvailable(String),
    /// The tech is already the target or in the queue.
    AlreadyInPlan(String),
    /// The plan already holds `max` techs (target included).
    PlanFull { max: usize },
    /// The tech is not in the plan.
    NotInPlan(String),
    /// A plan index is outside the plan.
    IndexOutOfRange { index: u64, len: usize },
    /// The tech data or the player-state tables could not be loaded.
    DataUnavailable(String),
    /// A research cost is missing from the cost table.
    Cost(String),
}

impl fmt::Display for HumanResearchError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::UnknownTech(id) => write!(formatter, "unknown technology {id}"),
            Self::AlreadyResearched(id) => {
                write!(formatter, "technology {id} is already researched")
            }
            Self::NotAvailable(id) => {
                write!(formatter, "technology {id} is not available for research")
            }
            Self::AlreadyInPlan(id) => {
                write!(formatter, "technology {id} is already in the research plan")
            }
            Self::PlanFull { max } => write!(formatter, "research plan is full (max {max})"),
            Self::NotInPlan(id) => write!(formatter, "technology {id} is not in the research plan"),
            Self::IndexOutOfRange { index, len } => {
                write!(
                    formatter,
                    "plan index {index} is outside the plan of {len} items"
                )
            }
            Self::DataUnavailable(message) => {
                write!(formatter, "research data unavailable: {message}")
            }
            Self::Cost(message) => write!(formatter, "research cost unavailable: {message}"),
        }
    }
}

/// Read-only view of the human research (web `getResearchState` + plan snapshot + available techs).
#[derive(Debug, Clone, PartialEq)]
pub struct HumanResearchView {
    /// Unspent science (web `pula`).
    pub pool: f64,
    /// Explicit target, or `current` when there is none (web `targetId`).
    pub target_id: Option<String>,
    /// Cost of the target in science, 0 when there is no target (web `kosztCelu`).
    pub target_cost: u32,
    /// Progress toward the target in `[0, 1]` (web `postepFraction`).
    pub progress: f64,
    /// Turns to finish at the per-turn income; `None` without a target or without income (web `turnsLeft`).
    pub turns_left: Option<f64>,
    /// Target followed by the queue (web `getResearchPlanSnapshot`).
    pub plan: Vec<String>,
    /// Maximum plan length (web `RESEARCH_QUEUE_MAX`).
    pub queue_max: usize,
    /// Techs that may be started now, in data order.
    pub available: Vec<String>,
}

struct ResearchData {
    rules: PlayerRules,
    techs: Vec<Technologia>,
}

fn research_data() -> Result<&'static ResearchData, PlayableError> {
    static DATA: OnceLock<Result<ResearchData, String>> = OnceLock::new();
    DATA.get_or_init(|| {
        let rules = PlayerRules::load().map_err(|error| error.to_string())?;
        let file = parse_tech().map_err(|error| error.to_string())?;
        Ok(ResearchData {
            rules,
            techs: file.technologie,
        })
    })
    .as_ref()
    .map_err(|message| {
        PlayableError::HumanResearch(HumanResearchError::DataUnavailable(message.clone()))
    })
}

fn human_owner() -> u64 {
    HUMAN_OWNER_ID.unsigned_abs()
}

fn human_owner_id() -> PlayerId {
    PlayerId::new(human_owner())
}

fn plan_of(state: &PlayableState) -> HumanResearchState {
    state
        .economy
        .human_research_by_owner
        .get(&human_owner())
        .cloned()
        .unwrap_or_default()
}

fn researched_of(state: &PlayableState) -> BTreeSet<String> {
    state
        .stores
        .researched_techs_by_owner
        .get(&human_owner())
        .cloned()
        .unwrap_or_default()
}

/// Builds the web `PlayerState` of the human seat from the stored parts (pace fields come from the speed).
fn to_player_state(data: &ResearchData, state: &PlayableState) -> PlayerState {
    let plan = plan_of(state);
    let mut player = data
        .rules
        .create_player_state_for_speed(&state.params.speed);
    player.nauka = plan.pool;
    player.zbadane = researched_of(state);
    player.badana = plan.current;
    player.player_research_target_id = plan.target;
    player.research_queue = plan.queue;
    player
}

/// Writes the parts back. Empty entries are removed, so a seat without research leaves no key in the save.
fn store_player_state(state: &mut PlayableState, player: PlayerState) {
    let owner = human_owner();
    let plan = HumanResearchState {
        pool: player.nauka,
        current: player.badana,
        target: player.player_research_target_id,
        queue: player.research_queue,
    };
    if plan == HumanResearchState::default() {
        state.economy.human_research_by_owner.remove(&owner);
    } else {
        state.economy.human_research_by_owner.insert(owner, plan);
    }
    let researched_present = state.stores.researched_techs_by_owner.contains_key(&owner);
    if !player.zbadane.is_empty() || researched_present {
        state
            .stores
            .researched_techs_by_owner
            .insert(owner, player.zbadane);
    }
}

fn known_tech(data: &ResearchData, id: &str) -> bool {
    data.techs.iter().any(|tech| tech.technologia.trim() == id)
}

/// Reason for a refused target, read from the state after the rules refused it.
fn target_refusal(data: &ResearchData, player: &PlayerState, id: &str) -> HumanResearchError {
    if !known_tech(data, id) {
        HumanResearchError::UnknownTech(id.to_owned())
    } else if player.zbadane.contains(id) {
        HumanResearchError::AlreadyResearched(id.to_owned())
    } else {
        HumanResearchError::NotAvailable(id.to_owned())
    }
}

fn enqueue_refusal(
    data: &ResearchData,
    player: &PlayerState,
    id: &str,
) -> Option<HumanResearchError> {
    if !known_tech(data, id) {
        Some(HumanResearchError::UnknownTech(id.to_owned()))
    } else if player.zbadane.contains(id) {
        Some(HumanResearchError::AlreadyResearched(id.to_owned()))
    } else if player.player_research_target_id.as_deref() == Some(id)
        || player.research_queue.iter().any(|queued| queued == id)
    {
        Some(HumanResearchError::AlreadyInPlan(id.to_owned()))
    } else if research_plan_length(player) >= data.rules.research_queue_max() {
        Some(HumanResearchError::PlanFull {
            max: data.rules.research_queue_max(),
        })
    } else {
        None
    }
}

/// Command: set the explicit target (web `setPlayerResearchTarget`, gates from the human empire).
pub fn set_target(state: &mut PlayableState, tech_id: &str) -> Result<(), PlayableError> {
    let data = research_data()?;
    let gate = empire_gate_for_owner(state, human_owner_id());
    let mut player = to_player_state(data, state);
    if !data
        .rules
        .set_player_research_target(&mut player, tech_id, &data.techs, Some(&gate))
    {
        return Err(PlayableError::HumanResearch(target_refusal(
            data, &player, tech_id,
        )));
    }
    store_player_state(state, player);
    Ok(())
}

/// Command: add a tech to the plan (web `enqueueResearchTarget`, loose check on purpose).
pub fn enqueue(state: &mut PlayableState, tech_id: &str) -> Result<(), PlayableError> {
    let data = research_data()?;
    let mut player = to_player_state(data, state);
    if let Some(refusal) = enqueue_refusal(data, &player, tech_id) {
        return Err(PlayableError::HumanResearch(refusal));
    }
    if !data
        .rules
        .enqueue_research_target(&mut player, tech_id, &data.techs)
    {
        return Err(PlayableError::HumanResearch(
            HumanResearchError::NotAvailable(tech_id.to_owned()),
        ));
    }
    store_player_state(state, player);
    Ok(())
}

/// Command: remove a tech from the plan, target or queue (web `dequeueResearchTarget`).
pub fn dequeue(state: &mut PlayableState, tech_id: &str) -> Result<(), PlayableError> {
    let data = research_data()?;
    let mut player = to_player_state(data, state);
    if !dequeue_research_target(&mut player, tech_id) {
        return Err(PlayableError::HumanResearch(HumanResearchError::NotInPlan(
            tech_id.to_owned(),
        )));
    }
    store_player_state(state, player);
    Ok(())
}

/// Command: move the plan item at `from` to position `to` (web `reorderPlayerResearchQueue`: clear and rebuild).
/// Equal indices are a no-op, as in the web.
pub fn reorder(state: &mut PlayableState, from: u64, to: u64) -> Result<(), PlayableError> {
    let data = research_data()?;
    let mut player = to_player_state(data, state);
    let mut plan = get_research_plan_snapshot(&player);
    let len = plan.len();
    let index_of = |index: u64| -> Result<usize, PlayableError> {
        usize::try_from(index)
            .ok()
            .filter(|position| *position < len)
            .ok_or(PlayableError::HumanResearch(
                HumanResearchError::IndexOutOfRange { index, len },
            ))
    };
    let from_index = index_of(from)?;
    let to_index = index_of(to)?;
    if from_index == to_index {
        return Ok(());
    }
    let moved = plan.remove(from_index);
    plan.insert(to_index, moved);
    player.player_research_target_id = None;
    clear_research_queue(&mut player);
    for id in &plan {
        if !data
            .rules
            .enqueue_research_target(&mut player, id, &data.techs)
        {
            return Err(PlayableError::HumanResearch(
                HumanResearchError::NotAvailable(id.clone()),
            ));
        }
    }
    store_player_state(state, player);
    Ok(())
}

#[cfg(test)]
thread_local! {
    /// Test seam (F2): makes [`run_turn_step`] fail before it changes anything, to exercise the rollback of `advance_turn`.
    pub(crate) static FORCE_STEP_ERROR: std::cell::Cell<bool> = const { std::cell::Cell::new(false) };
}

#[cfg(test)]
thread_local! {
    /// Test seam (R2 village rewards): makes [`grant_village_science`] fail before it changes anything.
    pub(crate) static FORCE_VILLAGE_SCIENCE_ERROR: std::cell::Cell<bool> = const { std::cell::Cell::new(false) };
}

/// Whether `owner` is the primary human seat (`HUMAN_OWNER_ID`), where research runs. The village science reward
/// ([`grant_village_science`]) and [`current_research`] are read and written only for this seat
/// (`plan_of`/`store_player_state`), so the reward hook must gate the owner with this condition.
pub fn is_primary_human_owner(owner: PlayerId) -> bool {
    owner == human_owner_id()
}

/// End-of-turn research of the human seat (web `researchStep` on `player`, `main.ts` ~:39013).
/// Income is the shared city source (`city_economy_science`); no difficulty bonus, as in the web.
/// Atomic: on `Err` the state is unchanged. Returns the completions of this turn.
pub fn run_turn_step(state: &mut PlayableState) -> Result<Vec<ResearchCompletion>, PlayableError> {
    #[cfg(test)]
    if FORCE_STEP_ERROR.with(std::cell::Cell::get) {
        return Err(PlayableError::HumanResearch(HumanResearchError::Cost(
            "forced by a test".to_owned(),
        )));
    }
    let data = research_data()?;
    let difficulty = replace_difficulty_of(&state.params.difficulty)?;
    let gate = empire_gate_for_owner(state, human_owner_id());
    let income = city_economy_science(state, human_owner_id());
    let mut player = to_player_state(data, state);
    player.nauka += income;
    let result = data
        .rules
        .research_step(&mut player, &data.techs, Some(&gate), difficulty)
        .map_err(|error| {
            PlayableError::HumanResearch(HumanResearchError::Cost(format!("{error:?}")))
        })?;
    store_player_state(state, player);
    Ok(result.completed)
}

/// Village science reward (web `checkVillageRewardAt`, `tech` branch, `main.ts:31861-31893`): adds `amount` to
/// the owner's research pool and runs `researchStep` at once (no turn income, as in the web, where the reward does not wait
/// until the end of the turn). Atomic: on `Err` the state is unchanged. Returns the completed technologies.
/// Applies only to the primary human seat ([`is_primary_human_owner`]); the caller gates the owner.
pub fn grant_village_science(
    state: &mut PlayableState,
    amount: f64,
) -> Result<Vec<ResearchCompletion>, PlayableError> {
    #[cfg(test)]
    if FORCE_VILLAGE_SCIENCE_ERROR.with(std::cell::Cell::get) {
        return Err(PlayableError::HumanResearch(HumanResearchError::Cost(
            "forced by a test".to_owned(),
        )));
    }
    let data = research_data()?;
    let difficulty = replace_difficulty_of(&state.params.difficulty)?;
    let gate = empire_gate_for_owner(state, human_owner_id());
    let mut player = to_player_state(data, state);
    player.nauka += amount;
    let result = data
        .rules
        .research_step(&mut player, &data.techs, Some(&gate), difficulty)
        .map_err(|error| {
            PlayableError::HumanResearch(HumanResearchError::Cost(format!("{error:?}")))
        })?;
    store_player_state(state, player);
    Ok(result.completed)
}

/// Currently researched technology of the player (web `player.badana`), `None` = no active research.
pub fn current_research(state: &PlayableState, owner: PlayerId) -> Option<String> {
    state
        .economy
        .human_research_by_owner
        .get(&owner.get())
        .and_then(|plan| plan.current.clone())
}

/// Read-only view of the human research (web `getResearchState`, `getResearchPlanSnapshot`, available techs).
pub fn view(state: &PlayableState) -> Result<HumanResearchView, PlayableError> {
    let data = research_data()?;
    let difficulty: Difficulty = replace_difficulty_of(&state.params.difficulty)?;
    let gate = empire_gate_for_owner(state, human_owner_id());
    let player = to_player_state(data, state);
    let income = city_economy_science(state, human_owner_id());
    let info = data
        .rules
        .get_research_state(&player, &data.techs, income, difficulty)
        .map_err(|error| {
            PlayableError::HumanResearch(HumanResearchError::Cost(format!("{error:?}")))
        })?;
    let available = data
        .rules
        .available_techs(&data.techs, &player.zbadane, Some(&gate))
        .into_iter()
        .map(|tech| tech.technologia.clone())
        .collect();
    Ok(HumanResearchView {
        pool: info.pula,
        target_id: info.target_id,
        target_cost: info.koszt_celu,
        progress: info.postep_fraction,
        turns_left: info.turns_left,
        plan: get_research_plan_snapshot(&player),
        queue_max: data.rules.research_queue_max(),
        available,
    })
}

/// State of one technology in the research answer (read-only, criterion K2).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum HumanResearchTechState {
    /// Already researched (member of the researched set).
    Researched,
    /// Target or queue item of the plan (and not researched).
    InPlan,
    /// May be started now (prerequisites, epoch gates and building gates met).
    Available,
    /// Not researched, not in the plan and not available now.
    Locked,
}

/// One technology of the research answer.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HumanResearchTechDto {
    pub id: String,
    pub state: HumanResearchTechState,
}

/// Read-only research answer of the human seat (`get_human_research`): web `getResearchState`,
/// `getResearchPlanSnapshot` and the list of techs with their state. Pool and progress are finite (see `Eq`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HumanResearchDto {
    /// Unspent science (web `pula`).
    pub pool: f64,
    /// Explicit target, or the current tech when there is none (web `targetId`).
    pub target_id: Option<String>,
    /// Cost of the target in science, 0 without a target (web `kosztCelu`).
    pub target_cost: u32,
    /// Progress toward the target in `[0, 1]` (web `postepFraction`).
    pub progress: f64,
    /// Turns to finish at the income of the turn; `None` without a target or without income (web `turnsLeft`).
    pub turns_left: Option<f64>,
    /// Target followed by the queue (web `getResearchPlanSnapshot`).
    pub plan: Vec<String>,
    /// Maximum plan length (web `RESEARCH_QUEUE_MAX`).
    pub queue_max: usize,
    /// Every tech of the data table once, in data order, with its state.
    pub techs: Vec<HumanResearchTechDto>,
}

// The pool and the progress are finite: the engine never stores NaN or infinite science (the same rule as
// `PlayableReplaceEconomy`), so the float fields compare as total.
impl Eq for HumanResearchDto {}

/// Builds the read-only answer of `get_human_research` from the state (no state change).
pub fn dto(state: &PlayableState) -> Result<HumanResearchDto, PlayableError> {
    let data = research_data()?;
    let view = view(state)?;
    let researched = researched_of(state);
    let mut seen: BTreeSet<&str> = BTreeSet::new();
    let mut techs = Vec::new();
    for tech in &data.techs {
        let id = tech.technologia.trim();
        if id.is_empty() || !seen.insert(id) {
            continue;
        }
        let tech_state = if researched.contains(id) {
            HumanResearchTechState::Researched
        } else if view.plan.iter().any(|planned| planned == id) {
            HumanResearchTechState::InPlan
        } else if view.available.iter().any(|available| available == id) {
            HumanResearchTechState::Available
        } else {
            HumanResearchTechState::Locked
        };
        techs.push(HumanResearchTechDto {
            id: id.to_owned(),
            state: tech_state,
        });
    }
    Ok(HumanResearchDto {
        pool: view.pool,
        target_id: view.target_id,
        target_cost: view.target_cost,
        progress: view.progress,
        turns_left: view.turns_left,
        plan: view.plan,
        queue_max: view.queue_max,
        techs,
    })
}

/// Techs researched at the start of a new game (web `grantTechEpokWczesniejszych`, `research.ts:596`).
/// Exact label match on `Epoka`, as in the web: `braz` grants `Kamień`, `zelazo` grants `Kamień` and `Brąz`.
pub fn starting_researched_techs(epoch_id: &str) -> Result<BTreeSet<String>, PlayableError> {
    let labels: &[&str] = match epoch_id {
        "braz" => &["Kamień"], // i18n-allow: web tech epoch labels (research.ts:596), game data
        "zelazo" => &["Kamień", "Brąz"], // i18n-allow: web tech epoch labels (research.ts:596), game data
        _ => &[],
    };
    if labels.is_empty() {
        return Ok(BTreeSet::new());
    }
    let data = research_data()?;
    Ok(data
        .techs
        .iter()
        .filter(|tech| !tech.technologia.is_empty() && labels.contains(&tech.epoka.as_str()))
        .map(|tech| tech.technologia.clone())
        .collect())
}

/// AI owners get the same early-epoch techs as the human at the start (web `setupAiOwnerEpoch`,
/// `main.ts:2582-2586`, which calls `grantTechEpokWczesniejszych` for every AI owner of the start epoch).
/// Union into the owner's researched set, so a repeated call for the same owner changes nothing.
/// Owners get a stored entry only when the set is not empty (`kamien` grants nothing).
pub fn grant_ai_owner_start_techs(
    stores: &mut PlayableStores,
    owners: &[PlayerId],
    epoch_id: &str,
) -> Result<(), PlayableError> {
    let techs = starting_researched_techs(epoch_id)?;
    if techs.is_empty() {
        return Ok(());
    }
    for owner in owners {
        stores
            .researched_techs_by_owner
            .entry(owner.get())
            .or_default()
            .extend(techs.iter().cloned());
    }
    Ok(())
}

/// Scenario setter for tests: puts `value` into the human pool directly (not produced by a turn).
pub(crate) fn set_pool_for_scenario(state: &mut PlayableState, value: f64) {
    let owner = human_owner();
    let mut plan = plan_of(state);
    plan.pool = value;
    if plan == HumanResearchState::default() {
        state.economy.human_research_by_owner.remove(&owner);
    } else {
        state.economy.human_research_by_owner.insert(owner, plan);
    }
}
