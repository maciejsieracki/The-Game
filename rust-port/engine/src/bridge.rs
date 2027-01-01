//! Stable boundary between the Tauri shell and the first playable Rust slice.
//!
//! The bridge owns the versioned request/response/event envelope.  The engine
//! owns the map, entities, movement rules, and turn phase queue; the frontend
//! never maintains a second game state machine.

use civ_engine::domain::diplomacy::BasketItem;
use civ_engine::domain::diplomacy_basket_validation::BasketTradeMode;
pub use civ_engine::domain::dto_bridge::RenderLayersPayload;
use civ_engine::domain::field_battle::FieldBattleOutcome;
pub use civ_engine::domain::render_frame::{RenderFramePayload, RenderMapPayload, RenderUiParams};
use civ_engine::domain::siege_battle_apply::SiegeBattleError;
pub use civ_engine::domain::siege_battle_apply::{SiegeBattleErrorDto, SiegeBattlePayload, WallMs};
pub use civ_engine::StartGameParams;
use civ_engine::{PlayableGame, PlayablePlayer, PlayableState, PositionDto};
use civ_view_model::{
    BasketSidesValidationDto, CityPanelDto, DiploListDto, FieldPowerDto, FieldPowerQueryDto,
    GameEndDto, HexYieldDto, PowerRankingDto, TurnEventsDto, UnitCardDto, UnitFieldPowerDto,
    UnitId as VmUnitId,
};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::fmt;
use std::sync::atomic::{AtomicU64, Ordering};

/// Version of the request/response/event payloads shared with the frontend.
pub const CONTRACT_VERSION: u16 = 1;
/// The Tauri command exposed by the shell.
pub const TAURI_COMMAND: &str = "engine_command";
/// Event emitted after a mutating command has produced a new snapshot.
pub const EVENT_STATE_CHANGED: &str = "engine_state_changed";

/// Process-wide monotonic IDs distinguish session instances even when separate bridge owners
/// create the same civilization and seed.
static NEXT_SESSION_GENERATION: AtomicU64 = AtomicU64::new(1);

fn allocate_session_generation() -> Result<u64, BridgeError> {
    next_session_generation(&NEXT_SESSION_GENERATION)
}

/// Returns the counter's current value and advances it by one.
///
/// When the counter already holds `u64::MAX` it is left unchanged and an error
/// is returned, so the counter never wraps around.
///
/// Written as a compare-exchange loop on purpose: `try_update` needs Rust 1.95
/// (the port MSRV is 1.88) and its older name `fetch_update` is deprecated on
/// current stable, so neither builds cleanly on both.
fn next_session_generation(counter: &AtomicU64) -> Result<u64, BridgeError> {
    let mut current = counter.load(Ordering::Relaxed);
    loop {
        let next = current
            .checked_add(1)
            .ok_or_else(|| BridgeError::internal("session generation counter is exhausted"))?;
        match counter.compare_exchange_weak(current, next, Ordering::Relaxed, Ordering::Relaxed) {
            Ok(previous) => return Ok(previous),
            Err(seen) => current = seen,
        }
    }
}

/// Commands accepted by [`TAURI_COMMAND`].
// `CreateSession` carries the full wizard DTO by value; boxing it would change
// the constructor contract used by the root `tests/bridge_contract.rs`, which is
// outside this topic's allowlist, so the size lint is accepted here.
#[allow(clippy::large_enum_variant)]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum EngineCommand {
    /// Start a fresh deterministic session from the wizard DTO.
    CreateSession {
        #[serde(default)]
        params: StartGameParams,
    },
    /// Compatibility command for bridge probes that add a non-human player.
    AddPlayer { id: u64, name: String },
    /// Select the human unit that the next map click should move.
    SelectUnit { unit_id: u64 },
    /// R-CLAUDE-R3D-ZAZNACZENIE-B: deselect the human unit (web `clearPlayerUnitSelection()`,
    /// `main.ts:7090-7106` @ `07d2fbd72`: Escape, click on an empty spot of the map). Keeps a
    /// planned march-then-attack order (`force = false`).
    ClearSelection,
    /// P4-1H Q6: order a march of the selected human unit (web `planMarchTo(destQ, destR,
    /// attackUnitId?)`, `main.ts:31213-31298` @ `07d2fbd72`): the destination may be any hex with a
    /// route; the first segment runs at once, the rest stays as a planned march. `attack_unit_id`
    /// marks an enemy target (march-then-attack; the battle itself is outside this command). An
    /// absent field keeps the previous JSON shape (`{unit_id, destination}`).
    MoveUnit {
        unit_id: u64,
        destination: PositionDto,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        attack_unit_id: Option<u64>,
    },
    /// P4-1H: cancel the planned march of one human unit (web `clearPlannedMarch(unitId, force)`,
    /// `main.ts:31051-31056` @ `07d2fbd72`). `force=false` keeps a march-then-attack plan; no plan is
    /// `Ok` without changes; an unknown or foreign unit is rejected (`UnitNotFound` / `UnitNotOwned`).
    CancelPlannedMarch { unit_id: u64, force: bool },
    /// R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231: web `disbandPlayerUnit` (`main.ts:7327`) of one human unit.
    /// The unit leaves the state and its manpower returns to the empire pool; an unknown or foreign unit is
    /// rejected with `UnitNotFound` / `UnitNotOwned` and the state is unchanged.
    DisbandUnit { unit_id: u64 },
    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: web `addItem` (`ui/cityPanel.ts:6454`) dla miasta gracza
    /// `city_id`: dodaje do kolejki budowy pozycje `id` rodzaju `item_kind` (`budynek`; `jednostka` jest odrzucana).
    /// Klient podaje tylko rodzaj i id; dozwolone pozycje i koszt liczy silnik (`available_production`).
    /// Odmowa (nieistniejace / obce miasto, niedozwolona pozycja, brak surowcow) zostawia stan bez zmian.
    EnqueueCityProduction {
        city_id: u64,
        item_kind: civ_engine::domain::city_capture_apply::PlayableProductionKind,
        id: String,
    },
    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: web `cancelQueueItem` (`ui/cityPanel.ts:6314`): usuwa pozycje
    /// `index` (front lub oczekujaca) i zwraca surowce budynku do puli panstwa; postep budynku zostaje zbankowany.
    RemoveCityProduction { city_id: u64, index: u64 },
    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: web `promoteToFront` (`game/production.ts:1862`): pozycja
    /// `index` zamienia sie miejscami z frontem kolejki (postep zbankowany na itemie, nie przeskakuje).
    PromoteCityProduction { city_id: u64, index: u64 },
    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: web `setPaused` (`ui/cityPanel.ts:9005`): wstrzymuje (`true`)
    /// albo wznawia (`false`) produkcje miasta gracza; kolejka i postep bez zmian.
    SetCityProductionPaused { city_id: u64, paused: bool },
    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: web `selectPlayerResearchSlug` (`gra/src/main.ts:8578`): sets the explicit
    /// research target of the human seat. A refusal (unknown, researched, unavailable) leaves the state unchanged.
    /// The client passes only the id.
    SetResearchTarget { tech_id: String },
    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: web `enqueueOrSetPlayerResearchSlug` (`main.ts:8630`): adds a tech to the
    /// research plan (on an empty plan the tech becomes the target).
    EnqueueResearchTarget { tech_id: String },
    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: web `dequeuePlayerResearchSlug` (`main.ts:8642`): removes an item from the plan.
    DequeueResearchTarget { tech_id: String },
    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: web `reorderPlayerResearchQueue` (`main.ts:8660`): moves a plan item
    /// from index `from_index` to index `to_index` (0 = target); the plan is rebuilt in the new order.
    ReorderResearchPlan { from_index: u64, to_index: u64 },
    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224` (criterion K2): read-only research view of the human seat (web
    /// `getResearchState`, `getResearchPlanSnapshot` and the available techs): pool, target, cost, progress, turns
    /// left, plan and every tech with its state (researched, in plan, available, locked). Answered with `State`
    /// (unchanged state) plus `humanResearch`; no `StateChanged`. Additive: `CONTRACT_VERSION` stays 1.
    GetHumanResearch,
    /// R-CLAUDE-SESJA-AI-B-20261220: found the human player's FIRST city (web `tryFoundPlayerCityAt`,
    /// `main.ts:16445-16530` @ `07d2fbd72`): the capital goes to `position` (absent = `start_plan.playerStartHex`),
    /// the start units (scout + difficulty warriors) and the cities of city-states and AI civilisations from
    /// the session start plan are spawned. Rejected without a start plan, after the first city exists and on a
    /// hex that `canFoundCity` refuses. Additive: an absent field keeps the JSON `{kind}` shape.
    FoundFirstCity {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        position: Option<PositionDto>,
    },
    /// R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223 (K1-K2): budowa ulepszenia `key` na heksie `(q, r)` (web
    /// `applyBuildRequest`, `main.ts:16637` @ `07d2fbd72`). Wpis tej samej tury oznacza cofniecie (web toggle).
    /// Odmowa (kwalifikacja, technologia, pula Pracy, warstwy) nie zmienia stanu.
    BuildImprovement { key: String, q: i32, r: i32 },
    /// R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223 (K1-K2): cofniecie wpisu biezacej tury (web
    /// `undoPendingBuildRequest`, `main.ts:16548`). Po `AdvanceTurn` wpisy sa zatwierdzone i cofniecie jest odrzucane.
    UndoImprovement { key: String, q: i32, r: i32 },
    /// Resolve the current turn through the canonical phase queue.
    AdvanceTurn,
    /// Read the current state without emitting a state-change event.
    GetState,
    /// Player `declarer` declares war on `target` (web `playerDeclareWarOnOwner`). Contract-only in this
    /// topic: the adapters reject it until the diplomacy state is wired into the session.
    DeclareWar { declarer: u64, target: u64 },
    /// R-RUSTPORT-P4-364-BRIDGE-LAYERS-R2 (D-364-2): query the renderer layers (fog, fog reveal, territory
    /// ranges) of seat `seat`; absent `seat` = the active human seat (web `ME()`). Answered with
    /// [`BridgeResult::RenderLayers`] and NO [`BridgeEvent::StateChanged`]. It never changes
    /// [`EngineState`], but - like web `refreshFog()` (`main.ts:13475-13513`) - it accumulates the seat's
    /// exploration (`exploredByHuman`) inside the session, outside the state DTO, save and replay.
    /// Additive: the JSON of every other command is unchanged and `CONTRACT_VERSION` stays 1.
    GetRenderLayers {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        seat: Option<u64>,
    },
    /// R-CLAUDE-FIELD-POWER-DTO-A1-20261221: field power ("Moc pola", web `fieldPower`, `game/unit-power.ts:113`
    /// @ `07d2fbd72`; tooltip line `ui/hexContextTooltip.ts:827-857`) of the listed units - one id for a unit,
    /// the members of a stack for a stack. Answered with `State` (unchanged state) plus `fieldPower`
    /// (one entry per requested id, request order); no `StateChanged`, no session generation required.
    /// An unknown id is rejected. Additive: `CONTRACT_VERSION` stays 1.
    GetFieldPower { unit_ids: Vec<u64> },
    /// R-CLAUDE-TILE-YIELD-A2-20261222: yields of the hex `(q, r)` for the tile panel (web `fullTileYield` /
    /// `yieldParts` / `formatTerritoryMagazynPart`, `ui/hexContextTooltip.ts:262-279,135` @ `07d2fbd72`):
    /// the full yield, the breakdown lines (terrain, forest, river, improvements) and the resource
    /// production of the improvements, scaled by the era of the primary human seat. Unlike the web tooltip
    /// the forest and river rows come from `terrain-yields.json` (the web constants `RIVER_BONUS` /
    /// `FOREST_BONUS` disagree with the data file; reported as an R-WEB item). "Moc pola" is a per-unit value
    /// and stays on [`EngineCommand::GetFieldPower`]. Answered with `State` (unchanged state) plus `tileYield`;
    /// no `StateChanged`, no session generation required. A hex off the map is rejected. Additive:
    /// `CONTRACT_VERSION` stays 1.
    GetTileYield { q: i32, r: i32 },
    /// R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223: the unit card (web `unitCardCombatFor` + `unitCardCombatDisplay`,
    /// `main.ts:33134`, `game/unit-card-stats.ts:97` @ `07d2fbd72`) of one unit of the human seat. Answered with
    /// `State` (unchanged state) plus `unitCard`; no `StateChanged`, no session generation required. A unit of the
    /// active human seat gets its card; a foreign unit gets it only while the fog rule of the engine shows it to that
    /// seat (fog off: every unit). An unknown id and a hidden foreign unit get the same rejection (`engine_rejected`,
    /// one answer for both). A foreign unit without a map entry is in no visible hex, so with fog on it is hidden in
    /// the same way; with fog off it is answered like any unit of the state. A unit of the active seat is always
    /// answered (`units_visible_on_map` keeps the owner's units). Additive: `CONTRACT_VERSION` stays 1.
    GetUnitCard { unit_id: u64 },
    /// R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: data of the city panel of one city of the human seat (web
    /// `showCityPanel`, `ui/cityPanel.ts:12538`, opened by `openCityPanelForPlayer`, `main.ts:7195`). The owner rule is
    /// the result of the web CLICK path, not of that function: `openCityPanelForPlayer` itself does not check the owner
    /// (its callers at `main.ts:17253`, `:27074`, `:27083` find the city by id only); the click path
    /// `main.ts:32607` (`isMe(clickedCity.ownerId)`) opens the panel at `main.ts:32635`, and a foreign city goes to
    /// `resolveEnemyCityClick` (`main.ts:32639`). Answered with `State` (unchanged state) plus `cityPanel`; no
    /// `StateChanged`, no session generation required. Only a city of the ACTIVE human seat is answered (web `isMe`,
    /// `main.ts:13748`). An unknown id and a foreign city get the same rejection (`engine_rejected`, one answer for
    /// both). Fields the state does not carry are listed in `gaps`, never zeroed. Additive: `CONTRACT_VERSION` stays 1.
    GetCityPanel { city_id: u64 },
    /// R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224: lista wydarzeń tury (web `collectTurnEventsUncached`,
    /// `gra/src/main.ts:18843` @ pin `07d2fbd72`). Odpowiedź: `State` (stan bez zmian) + `turnEvents`; bez `StateChanged`,
    /// bez wymogu generacji sesji. Wpisy pochodzą z dziennika zdobyczy silnika, najnowszy pierwszy, tylko z bieżącej tury,
    /// najwyżej osiem. Dzienniki i karty, których stan nie niesie, są w `gaps` (nigdy zero ani pusta lista jako dowód).
    /// Dziennik jest wspólny dla gry (web nie filtruje go po właścicielu), więc każdy aktywny fotel dostaje tę samą listę.
    /// Addytywne: `CONTRACT_VERSION` zostaje 1.
    GetTurnEvents,
    /// R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224: lista cywilizacji dyplomacji dla aktywnego fotela (web
    /// `buildPlayerDiploListEntries`, `gra/src/main.ts:8365` @ pin `07d2fbd72`). Odpowiedź: `State` (stan bez zmian)
    /// oraz pole `diploList`; bez `StateChanged`. Fotel: `fog_session().active_seat` (jak `GetCityPanel`). Luki w `gaps`.
    /// Addytywne: `CONTRACT_VERSION` zostaje 1.
    GetDiploList,
    /// R-CLAUDE-R3D-D3-DYPLOMACJA-KOSZYK-ZAPYTANIA-20270101: validation of the trade basket sides (web
    /// `validateTradeBasketSides`, `gra/src/game/diplomacy-trade-validation.ts:15-36` @ pin `07d2fbd72`). Answer:
    /// `State` (state unchanged) and the `basketValidation` field; no `StateChanged`. Read-only, no seat change.
    /// Addytywne: `CONTRACT_VERSION` zostaje 1.
    ValidateTradeBasketSides {
        mode: BasketTradeMode,
        give_items: Vec<BasketItem>,
        receive_items: Vec<BasketItem>,
    },
    /// R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231: player power components and the country ranking for the power
    /// overlay (web `buildPowerOverlayData`, `gra/src/main.ts` around line 19154 @ pin `07d2fbd72`). Answer: `State`
    /// (state unchanged) plus the `powerRanking` field; no `StateChanged`. Seat: `fog_session().active_seat`. Gaps in
    /// `gaps`. Additive: `CONTRACT_VERSION` stays 1.
    GetPowerRanking,
    /// R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231: end of game (web `showVictoryScreen` / `buildVictoryScreenData`,
    /// `gra/src/main.ts:43488-43494` @ pin `07d2fbd72`). Answer: `State` (state unchanged) + `gameEnd`, once the game has
    /// ended; without `gameEnd` the game still runs. Read-only: no `StateChanged`, no session generation needed.
    /// Gaps are listed in `gaps`.
    /// Additive: `CONTRACT_VERSION` stays 1.
    GetGameEnd,
    /// R-RUSTPORT-P4-364-RENDER-FRAME-R1 (D-R3-1): static renderer map (`MapViewDto`, once per game).
    /// Requires `BridgeRequest.sessionGeneration`; answered with [`BridgeResult::RenderMap`] and NO
    /// [`BridgeEvent::StateChanged`]. The response echoes the exact generation; read-only.
    GetRenderMap,
    /// R-RUSTPORT-P4-364-RENDER-FRAME-R1 (D-R3-1): full dynamic renderer frame (`RenderLayersDto`) of seat
    /// `seat` (absent = active human seat, web `ME()`) with the client UI state `ui` (D-R3-2; absent = no
    /// selection, no build mode). Answered with [`BridgeResult::RenderFrame`] and NO
    /// [`BridgeEvent::StateChanged`]; like [`EngineCommand::GetRenderLayers`] it accumulates the seat
    /// exploration in the session only. Requires `BridgeRequest.sessionGeneration`, which is echoed by
    /// the response. Additive: `CONTRACT_VERSION` stays 1.
    GetRenderFrame {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        seat: Option<u64>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        ui: Option<RenderUiParams>,
    },
    /// R-RUSTPORT-P6-K5LOOP-WIRING-B-Q1 (#369): the human besieger storms walled city `city_id` from unit
    /// `unit_id` (web `launchSiegeStormFromMap` -> `onBattlefield` -> `new BattleScene` -> `bs.play`,
    /// `main.ts:36799-37019` @ `07d2fbd72`). The battle lives in the session (outside `EngineState`); the
    /// answer is `State` (unchanged state) plus `siegeBattle` (scene units, start actions, frame); no
    /// `StateChanged`. Additive: `CONTRACT_VERSION` stays 1.
    StartSiegeStorm { city_id: u64, unit_id: u64 },
    /// Real-time step of the running siege battle by `wall_ms` of wall clock (D-WIR-3, 16 ms frames):
    /// `siegeBattle` carries the actions of the step and the frame; no `StateChanged`.
    StepSiegeBattle { wall_ms: WallMs },
    /// Web `skip()` after start (`battleScene.ts:3680-3707`): fast-forward to the result; no `StateChanged`.
    SkipSiegeBattle,
    /// Apply the finished battle to the game state (web `consumeReadyMachines` + `finishSiegeStormBattle`
    /// without the city capture, which is returned as `captureRequested` for #354); emits `StateChanged`.
    FinishSiegeBattle,
    /// R-RUSTPORT-P4-1I6-DLUGI-Q1 (D-1I6D-3, debts D-1I6-ORPHAN / D-1I6-ABORT-E2E): close the battle without a result
    /// at any moment before its end: the caller could not open the scene after `StartSiegeStorm`, or the player
    /// withdrew (web: the scene's top-bar button "Wycofaj się z bitwy", `battleScene.ts:3359`, `dispose()` +
    /// `onCancel` -> `setMood('mapa')`, `main.ts:37023`, visible through the whole battle). The game state is unchanged
    /// (machines not consumed, no `finishSiegeStormBattle`); `siegeBattle.phase = aborted`; no `StateChanged`. Without
    /// a battle: `noActiveBattle`; after the end of the battle (phase `finished`): `abortNotAllowed` (D-1I6D-4: the pin
    /// then only offers "Zakończ bitwę", which delivers the result). Additive: `CONTRACT_VERSION` stays 1.
    AbortSiegeBattle,
    /// R-RUSTPORT-P4-407-FQ-SPEED-BRIDGE-Q1 (D-407-1): the player's battle speed, web `_setSpeedIdx(idx, { clamp })`
    /// (`battleScene.ts:9518-9527` @ `07d2fbd72`): `clamp = false` wraps `((idx % 10) + 10) % 10` (the speed button
    /// `_cycleSpeed` = `speedIdx + 1`, `:9536`, 512x -> 1x), `clamp = true` clamps to `0..=9` (the tempo panel ±
    /// `_adjustSpeedIdx` = `speedIdx ± 1`, `:9531-9533`); `speedMul = SPEED_STEPS[idx]` (`:2551`). Safe at any moment of
    /// a running battle ("Safe to call mid-battle", `:9535`). The answer is `State` (unchanged state) plus `siegeBattle`
    /// with `speedIdx` / `speedMul` and no actions or frame; no `StateChanged` (D-407-3). The speed lives in the battle
    /// session only (D-407-2). Without a battle (also after `Finish` / `Abort`): `noActiveBattle`. Additive:
    /// `CONTRACT_VERSION` stays 1.
    SetSiegeBattleSpeed {
        idx: i64,
        #[serde(default)]
        clamp: bool,
    },
    /// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: save the session (web `buildSaveGameSnapshot`, `main.ts:37171` @
    /// `07d2fbd72`). Answered with `State` (unchanged state) plus `saveGame` (the snapshot JSON text,
    /// `PlayableGame::save_json`); no `StateChanged`. Rejected during a siege battle (debt DL-SLB-1). Additive:
    /// `CONTRACT_VERSION` stays 1.
    SaveGame,
    /// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: replace the session with the save `save` (web `restoreGameFromSave`,
    /// `main.ts:46225`), loaded only through `zapis_loader::load_save_snapshot` (migrations inside). Emits
    /// `StateChanged`; a rejected save leaves the current session untouched. Additive: `CONTRACT_VERSION` stays 1.
    LoadGame { save: String },
    /// Read the authoritative, compile-time Rust catalog/settings used to initialize the new-game wizard.
    /// This query does not create or mutate a game session and emits no state-change event.
    /// When a map-size menu label is supplied, the response also includes the confirmed city-state
    /// menu/default helper results for that label.
    /// World queries require both an explicit world-type menu label and explicit density labels.
    GetNewGameCatalog {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        map_size_menu_label: Option<String>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        start_epoch_id: Option<String>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        world_type_menu_label: Option<String>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        world_density_labels: Option<WorldDensityLabelsInput>,
        /// Raw count passed to the normal wizard's `clampMiastaPanstwaCount(raw)` query.
        /// This provider contract has no `allowZero` input and uses the canonical default `false`.
        #[serde(default, skip_serializing_if = "Option::is_none")]
        city_states_count_raw: Option<serde_json::Number>,
        /// Explicit civilization key for the existing semantic matrix-profile helper.
        #[serde(default, skip_serializing_if = "Option::is_none")]
        civ_matrix_civ_key: Option<String>,
        /// Explicit start epochs supplied to `civAvailableAtEpoch` by the new-game provider.
        #[serde(default, skip_serializing_if = "Option::is_none")]
        civ_start_epochs: Option<Vec<String>>,
        /// Selected game epoch for the paired availability query.
        #[serde(default, skip_serializing_if = "Option::is_none")]
        civ_selected_epoch_id: Option<String>,
        /// R-CLAUDE-KATALOG-K2-A-20261221 (K2): batch of availability queries (the same rule as the single
        /// `civ_start_epochs` + `civ_selected_epoch_id` pair, only one IPC call instead of N). The answer is
        /// `civAvailabilityBatch`: booleans in the order of the queries. Independent of the single pair.
        #[serde(default, skip_serializing_if = "Option::is_none")]
        civ_availability_batch: Option<Vec<CivAvailabilityQueryInput>>,
        /// D4 wizard limits (additive): input with the world type, land share and chosen counts.
        /// Without the field the answer is as before (menus as in web). Requires `map_size_menu_label`.
        #[serde(default, skip_serializing_if = "Option::is_none")]
        new_game_limits: Option<NewGameLimitsInput>,
    },
    /// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: resolves the pending field battle automatically (web `onAuto` ->
    /// `doMapAutoResolve`, `main.ts:33558`). The result (winner, losses, deaths) is in the `fieldBattle` field of the response.
    /// Without an open battle: `engine_rejected`.
    ResolveFieldBattle,
    /// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: closing the pre-battle window without a resolution (web `onCancel`,
    /// `hidePreBattle()`, `main.ts:33630`); the state is unchanged apart from the battle session.
    CancelFieldBattle,
    /// R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101: web `toggleDevFogFull` (`main.ts:13577`, F key).
    /// `fogOn = !fogOn`; turning the fog off also clears `revealAllLand`. Answer: `fogToggle`; no `StateChanged`
    /// (the fog state lives in the session, outside `EngineState`). Requires `sessionGeneration`.
    /// The web guard `if (galleryOn) return;` (`main.ts:13578`) is NOT modelled here: it is UI-side (D2), and the UI
    /// must not send this command while the gallery is open. The engine switches unconditionally.
    ToggleDevFogFull,
    /// R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101: web `toggleDevRevealAllLand` (`main.ts:13592`, M key).
    /// `revealAllLand = !revealAllLand`; turning it on forces `fogOn = true`. Answer: `fogToggle`; no `StateChanged`.
    /// The web guard `if (galleryOn) return;` (`main.ts:13593`) is NOT modelled here: it is UI-side (D2), and the UI
    /// must not send this command while the gallery is open. The engine switches unconditionally.
    ToggleDevRevealAllLand,
}

impl EngineCommand {
    /// R-RUSTPORT-P6-K5LOOP-WIRING-B-Q1: commands of the siege battle session (answered with `siegeBattle`).
    pub const fn is_siege_battle(&self) -> bool {
        matches!(
            self,
            Self::StartSiegeStorm { .. }
                | Self::StepSiegeBattle { .. }
                | Self::SkipSiegeBattle
                | Self::FinishSiegeBattle
                | Self::AbortSiegeBattle
                | Self::SetSiegeBattleSpeed { .. }
        )
    }
}

/// JSON request envelope sent by the frontend through Tauri `invoke`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BridgeRequest {
    pub contract_version: u16,
    pub request_id: String,
    pub command: EngineCommand,
    /// The exact session instance a renderer read is intended to observe.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub session_generation: Option<u64>,
}

impl BridgeRequest {
    pub fn new(request_id: impl Into<String>, command: EngineCommand) -> Self {
        Self {
            contract_version: CONTRACT_VERSION,
            request_id: request_id.into(),
            command,
            session_generation: None,
        }
    }

    /// Bind a session-scoped render query to the generation returned by a successful session start.
    pub fn with_session_generation(mut self, session_generation: u64) -> Self {
        self.session_generation = Some(session_generation);
        self
    }

    fn validate(&self) -> Result<(), BridgeError> {
        if self.contract_version != CONTRACT_VERSION {
            return Err(BridgeError::unsupported_version(self.contract_version));
        }
        if self.request_id.trim().is_empty() {
            return Err(BridgeError::invalid_request(
                "requestId must contain at least one non-whitespace character",
            ));
        }
        Ok(())
    }
}

/// Frontend-safe projection of the complete playable state.
pub type EngineState = PlayableState;
pub type EnginePlayer = PlayablePlayer;

/// R-CLAUDE-KATALOG-PAYLOAD-B-20261220 (K4, ECHO-ABC-20261220-D pkt 3): the wire form of `EngineState` carries
/// `map` WITHOUT `tiles` and with `tileCount` (+ `width`/`height`, which stay). The tiles reach the frontend
/// through `render_session`; the save (`save_game`) is a separate full text, so wire != save. In-process
/// consumers keep the full `EngineState` (the Rust type is unchanged).
fn serialize_state_wire<S: serde::Serializer>(
    state: &EngineState,
    serializer: S,
) -> Result<S::Ok, S::Error> {
    let mut value = serde_json::to_value(state).map_err(serde::ser::Error::custom)?;
    if let Some(map) = value.get_mut("map").and_then(Value::as_object_mut) {
        let tile_count = match map.remove("tiles") {
            Some(Value::Array(tiles)) if !tiles.is_empty() => tiles.len() as u64,
            // Light state (catalog answer clears the tiles): the count follows from the dimensions.
            _ => u64::from(state.map.width) * u64::from(state.map.height),
        };
        map.insert("tileCount".to_owned(), Value::from(tile_count));
        // R-CLAUDE-MAPGEN-D2-A-20261222: rivers, villages and deposits reach the frontend through
        // `render_session` (like the tiles); the save keeps them.
        map.remove("features");
    }
    value.serialize(serializer)
}

/// Inverse of [`serialize_state_wire`]: a wire `map` without `tiles` loads with an empty tile list
/// (`tileCount` is derived data and is ignored).
fn deserialize_state_wire<'de, D: serde::Deserializer<'de>>(
    deserializer: D,
) -> Result<EngineState, D::Error> {
    let mut value = Value::deserialize(deserializer)?;
    if let Some(map) = value.get_mut("map").and_then(Value::as_object_mut) {
        map.entry("tiles")
            .or_insert_with(|| Value::Array(Vec::new()));
        map.remove("tileCount");
    }
    serde_json::from_value(value).map_err(serde::de::Error::custom)
}

/// Successful command result.
// R-RUSTPORT-P4-364-BRIDGE-LAYERS-R2: `State` carries the full state DTO by value; boxing it would
// change the `BridgeResult::State { state }` pattern used by the bridge consumers (root
// `tests/bridge_contract.rs`, outside this topic's allowlist), so the size lint is accepted here as for
// `EngineCommand`.
#[allow(clippy::large_enum_variant)]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum BridgeResult {
    State {
        #[serde(
            serialize_with = "serialize_state_wire",
            deserialize_with = "deserialize_state_wire"
        )]
        state: EngineState,
    },
    /// R-RUSTPORT-P4-364-BRIDGE-LAYERS-R2: answer to [`EngineCommand::GetRenderLayers`].
    RenderLayers { layers: RenderLayersPayload },
    /// R-RUSTPORT-P4-364-RENDER-FRAME-R1: answer to [`EngineCommand::GetRenderMap`].
    RenderMap { map: RenderMapPayload },
    /// R-RUSTPORT-P4-364-RENDER-FRAME-R1: answer to [`EngineCommand::GetRenderFrame`].
    RenderFrame { frame: RenderFramePayload },
}

/// The subset of authoritative Rust data directly needed by the new-game creator.
/// Values retain the source JSON shape after deserialization through the existing Rust data types.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewGameCatalogDto {
    pub civs: Value,
    pub city_names_pools: Value,
    pub e_start_params: Value,
    pub ui_params: Value,
    pub constants: NewGameCatalogConstantsDto,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub new_game_queries: Option<NewGameQueriesDto>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub world_queries: Option<WorldQueriesDto>,
    /// Result of an explicit read-only city-state count clamp request.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub city_states_count_clamped: Option<i64>,
    /// Canonical matrix profile for the explicitly requested civilization key.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub civ_matrix_profile: Option<Value>,
    /// Result of the provider's legacy start-epoch-list availability query.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub civ_available_at_epoch: Option<bool>,
    /// K2: results of the availability batch, in the order of the queries.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub civ_availability_batch: Option<Vec<bool>>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct CivMatrixProfileDto {
    civilization_id: String,
    civilization_name: String,
    parameter_count: usize,
    active_count: usize,
    inactive_count: usize,
    cells: Vec<CivMatrixCellDto>,
    #[serde(skip_serializing_if = "Option::is_none")]
    blocked_reason_pl: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct CivMatrixCellDto {
    param_label: String,
    formatted: String,
    intensity: f64,
    visible_by_default: bool,
    baseline_formatted: String,
    intensity_label: String,
    parameter_id: String,
    domain: String,
    consumer_status: String,
    status_label_pl: String,
    status_reason_pl: String,
    explanation_pl: String,
    label: String,
    polarity: String,
}

impl CivMatrixProfileDto {
    fn from_canonical_profile(
        profile: civ_engine::domain::civ_matrix::semantic::SemanticProfile,
    ) -> Self {
        use civ_engine::domain::civ_matrix::semantic;

        let cells = profile
            .cells
            .into_iter()
            .map(|cell| CivMatrixCellDto {
                param_label: semantic::civ_matrix_parameter_label_pl(&cell.parameter_id),
                formatted: semantic::civ_matrix_formatted_value(cell.raw_value, &cell.unit),
                intensity: cell.signed_intensity,
                visible_by_default: semantic::status_allows_default_visibility(
                    cell.consumer_status,
                ),
                baseline_formatted: semantic::civ_matrix_formatted_value(
                    cell.baseline_value,
                    &cell.unit,
                ),
                intensity_label: semantic::civ_matrix_intensity_label(cell.signed_intensity),
                parameter_id: cell.parameter_id,
                domain: cell.domain,
                consumer_status: cell.consumer_status.name().to_owned(),
                status_label_pl: cell.status_label_pl,
                status_reason_pl: cell.status_reason_pl,
                explanation_pl: cell.explanation_pl,
                label: cell.label.name().to_owned(),
                polarity: cell.polarity.name().to_owned(),
            })
            .collect();
        Self {
            civilization_id: profile.civilization_id,
            civilization_name: profile.civilization_name,
            parameter_count: profile.parameter_count,
            active_count: profile.active_count,
            inactive_count: profile.inactive_count,
            cells,
            blocked_reason_pl: profile.blocked_reason_pl,
        }
    }
}

/// One availability query of the K2 batch: the legacy start-epoch list of a civilization and the selected
/// game epoch (same inputs as the single `civAvailableAtEpoch` query).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CivAvailabilityQueryInput {
    pub start_epochs: Vec<String>,
    pub selected_epoch_id: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorldDensityLabelsInput {
    pub resources: String,
    pub rivers: String,
    pub desert: String,
    pub forest: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub relief: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorldGenerationPresetDto {
    pub resources: String,
    pub rivers: String,
    pub desert: String,
    pub forest: String,
    pub relief: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorldQueriesDto {
    pub world_type_menu_label: String,
    pub world_density_labels: WorldDensityLabelsInput,
    pub world_type: String,
    pub default_land_fraction_percent: i64,
    pub world_generation_preset: WorldGenerationPresetDto,
}

impl WorldQueriesDto {
    fn from_labels(
        world_type_menu_label: String,
        world_density_labels: WorldDensityLabelsInput,
    ) -> Self {
        use civ_engine::domain::mapgen::params;

        let world_type = params::typ_swiata_from_menu_label(&world_type_menu_label);
        let preset = params::world_generation_preset_from_labels(
            &world_density_labels.resources,
            &world_density_labels.rivers,
            &world_density_labels.desert,
            &world_density_labels.forest,
            world_density_labels.relief.as_deref(),
        );
        Self {
            world_type_menu_label,
            world_density_labels,
            world_type: world_type.to_string(),
            default_land_fraction_percent: params::default_land_fraction_percent_for_typ(
                world_type,
            ),
            world_generation_preset: WorldGenerationPresetDto {
                resources: preset.resources.key().to_owned(),
                rivers: preset.rivers.key().to_owned(),
                desert: preset.desert.key().to_owned(),
                forest: preset.forest.key().to_owned(),
                relief: preset.relief.key().to_owned(),
            },
        }
    }
}

/// The five authoritative Rust values consumed by `StaticCatalogConstantsDto` in the new-game UI.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewGameCatalogConstantsDto {
    pub new_game_default_player_civ_id: String,
    pub new_game_default_start_epoch_id: String,
    pub new_game_default_render_quality: String,
    pub max_typy_cywilizacji_menu: i64,
    pub land_fraction_percent_opts: Vec<i64>,
}

impl NewGameCatalogConstantsDto {
    fn from_rust_sources() -> Self {
        use civ_engine::domain::mapgen::params;

        Self {
            new_game_default_player_civ_id: params::default_player_civ_id().to_owned(),
            new_game_default_start_epoch_id: params::default_start_epoch_id().to_owned(),
            new_game_default_render_quality: params::default_render_quality().key().to_owned(),
            max_typy_cywilizacji_menu: params::max_typy_cywilizacji_menu(),
            land_fraction_percent_opts: params::land_fraction_percent_opts().to_vec(),
        }
    }
}

/// A single, explicit-label result group from the confirmed Rust new-game query helpers.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewGameMenuBundleDto {
    pub opts: Vec<String>,
    pub descs: Vec<String>,
    pub domyslny: usize,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewGameQueriesDto {
    pub map_size_menu_label: String,
    pub miasta_panstwa_menu_for_map_label: NewGameMenuBundleDto,
    pub default_miasta_panstwa_from_map_label: i64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub civ_types: Option<CivTypesMenuQueriesDto>,
    /// D4 wizard limits: present only when the query carried `newGameLimits`.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub limits: Option<NewGameLimitsDto>,
}

/// Input of the wizard limits (D4, additive). `world_type_menu_label` = world-type label from the menu,
/// `land_fraction_percent` = land share in percent (rule 5 rounds down to the measured value).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewGameLimitsInput {
    pub world_type_menu_label: String,
    pub land_fraction_percent: i64,
    /// Chosen civilization count. Without it `city_states_max` is `None` (no city-state limit);
    /// the front always sends it, so this path is not reached by the current wizard.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub civ_types_count: Option<i64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub city_states_count: Option<i64>,
}

/// Result of the wizard limits (D4): `measured = false` = not measured (Pangea, Ziemia, sizes from
/// Standardowy upwards); then all limits are `None` and the menus are as in web.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewGameLimitsDto {
    pub measured: bool,
    /// Land share after rule 5 (in percent, measured value 20..80).
    pub land_fraction_percent: i64,
    /// Largest allowed civilization count (`None` = no limit).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub civ_types_max: Option<i64>,
    /// Largest allowed city-state count for the chosen civ count (`None` = no limit).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub city_states_max: Option<i64>,
    /// Civilization count lowered to the limit (only when `civ_types_count` was given).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub civ_types_effective: Option<i64>,
    /// City-state count lowered to the limit (only when `city_states_count` was given).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub city_states_effective: Option<i64>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CivTypesMenuQueriesDto {
    pub start_epoch_id: String,
    pub civ_types_menu_for_map_label: NewGameMenuBundleDto,
    pub default_civ_types_from_map_label: i64,
    pub max_civ_types_for_start_epoch: i64,
}

impl NewGameQueriesDto {
    fn for_map_size_menu_label(
        map_size_menu_label: String,
        start_epoch_id: Option<String>,
        limits_input: Option<&NewGameLimitsInput>,
    ) -> Result<Self, BridgeError> {
        use civ_engine::domain::{mapgen::params, new_game_limits};

        // D4 wizard limits: the engine computes the rule (new_game_limits); without input the menus are as before.
        let world = limits_input
            .map(|input| params::typ_swiata_from_menu_label(&input.world_type_menu_label));
        let land_percent = limits_input.map_or(0, |input| input.land_fraction_percent);
        let civ_max = world
            .and_then(|w| new_game_limits::civ_types_max(&map_size_menu_label, w, land_percent));
        let measured = world
            .is_some_and(|w| new_game_limits::measured_scope(&map_size_menu_label, w).is_some());

        let civ_types_block = if let Some(start_epoch_id) = start_epoch_id.clone() {
            use civ_engine::data::civilizations::{CivsFile, CIVS_JSON};
            use civ_engine::domain::unit_epoch::{parse_game_epoch_id, CivEntryRow};

            if parse_game_epoch_id(&start_epoch_id).is_none() {
                return Err(BridgeError::engine_rejected(format!(
                    "get_new_game_catalog: unsupported start epoch id: {start_epoch_id}"
                )));
            }
            let civs: CivsFile = serde_json::from_str(CIVS_JSON).map_err(|error| {
                BridgeError::engine_rejected(format!(
                    "get_new_game_catalog: invalid embedded civs.json: {error}"
                ))
            })?;
            if civs.cywilizacje.is_empty() {
                return Err(BridgeError::engine_rejected(
                    "get_new_game_catalog: embedded civs.json contains no civilizations",
                ));
            }
            let start_epochs: Vec<Vec<&str>> = civs
                .cywilizacje
                .iter()
                .map(|civ| civ.epoki_startowe.iter().map(String::as_str).collect())
                .collect();
            let civ_roster: Vec<CivEntryRow<'_>> = civs
                .cywilizacje
                .iter()
                .zip(start_epochs.iter())
                .map(|(civ, legacy_epochs)| CivEntryRow {
                    ikona_id: Some(civ.ikona_id.as_str()),
                    epoka_wejscia: Some(civ.epoka_wejscia.as_str()),
                    epoki_startowe: Some(legacy_epochs.as_slice()),
                })
                .collect();
            let civ_menu = params::civ_types_menu_for_map_label_capped(
                &map_size_menu_label,
                Some(&start_epoch_id),
                Some(&civ_roster),
                civ_max,
            );
            let kept_civ = parse_menu_values(&civ_menu.opts);
            let default_civ = params::value_under_cap(
                params::default_civ_types_from_map_label(
                    &map_size_menu_label,
                    Some(&start_epoch_id),
                    Some(&civ_roster),
                ),
                &kept_civ,
                civ_max,
            );
            Some((
                CivTypesMenuQueriesDto {
                    start_epoch_id: start_epoch_id.clone(),
                    civ_types_menu_for_map_label: NewGameMenuBundleDto {
                        opts: civ_menu.opts,
                        descs: civ_menu.descs,
                        domyslny: civ_menu.domyslny,
                    },
                    default_civ_types_from_map_label: default_civ,
                    max_civ_types_for_start_epoch: params::max_civ_types_for_start_epoch(
                        &start_epoch_id,
                        &civ_roster,
                    ),
                },
                kept_civ,
            ))
        } else {
            None
        };
        let kept_civ = match &civ_types_block {
            Some((_, kept)) => kept.clone(),
            None => parse_menu_values(
                &params::civ_types_menu_for_map_label_capped(
                    &map_size_menu_label,
                    None,
                    None,
                    civ_max,
                )
                .opts,
            ),
        };
        let civ_types = civ_types_block.map(|(block, _)| block);

        // Civ count lowered to the limit -> city-state limit for that count (rule 2).
        let civ_effective = limits_input
            .and_then(|input| input.civ_types_count)
            .map(|count| params::value_under_cap(count, &kept_civ, civ_max));
        let city_states_max = match (world, civ_effective) {
            (Some(w), Some(count)) => {
                new_game_limits::city_states_max(&map_size_menu_label, w, land_percent, count)
            }
            _ => None,
        };
        let cs_menu =
            params::miasta_panstwa_menu_for_map_label_capped(&map_size_menu_label, city_states_max);
        let kept_cs = parse_menu_values(&cs_menu.opts);
        let city_states_effective = limits_input
            .and_then(|input| input.city_states_count)
            .map(|count| params::value_under_cap(count, &kept_cs, city_states_max));
        let default_miasta = params::value_under_cap(
            params::default_miasta_panstwa_from_map_label(&map_size_menu_label),
            &kept_cs,
            city_states_max,
        );

        let limits = limits_input.map(|input| NewGameLimitsDto {
            measured,
            land_fraction_percent: new_game_limits::snap_land_percent(input.land_fraction_percent),
            civ_types_max: civ_max,
            city_states_max,
            civ_types_effective: civ_effective,
            city_states_effective,
        });
        Ok(Self {
            map_size_menu_label: map_size_menu_label.clone(),
            miasta_panstwa_menu_for_map_label: NewGameMenuBundleDto {
                opts: cs_menu.opts,
                descs: cs_menu.descs,
                domyslny: cs_menu.domyslny,
            },
            default_miasta_panstwa_from_map_label: default_miasta,
            civ_types,
            limits,
        })
    }
}

/// Numeric values of the menu options (the options are text in the DTO); an invalid option is left out.
fn parse_menu_values(opts: &[String]) -> Vec<i64> {
    opts.iter().filter_map(|o| o.parse::<i64>().ok()).collect()
}

impl NewGameCatalogDto {
    fn to_value<T: Serialize>(source: &str, value: &T) -> Result<Value, BridgeError> {
        serde_json::to_value(value).map_err(|error| {
            BridgeError::engine_rejected(format!(
                "new_game_catalog: cannot serialize {source}: {error}"
            ))
        })
    }

    fn from_embedded_sources() -> Result<Self, BridgeError> {
        use civ_engine::data::civilizations::{CITY_NAMES_POOLS_JSON, CIVS_JSON};

        Self::from_sources(
            CIVS_JSON,
            CITY_NAMES_POOLS_JSON,
            include_str!("../data/e-start-params.json"),
            include_str!("../data/ui-params.json"),
        )
    }

    fn from_sources(
        civs_json: &str,
        city_names_pools_json: &str,
        start_params_json: &str,
        ui_params_json: &str,
    ) -> Result<Self, BridgeError> {
        use civ_engine::data::civilizations::{CityNamesPoolsFile, CivsFile};
        use civ_engine::data::economy_society_part2::{EStartParams, UiParams};

        let civs: CivsFile = serde_json::from_str(civs_json).map_err(|error| {
            BridgeError::engine_rejected(format!("new_game_catalog: invalid civs.json: {error}"))
        })?;
        if civs.cywilizacje.is_empty() {
            return Err(BridgeError::engine_rejected(
                "new_game_catalog: civs.json contains no civilizations",
            ));
        }
        let city_names_pools: CityNamesPoolsFile = serde_json::from_str(city_names_pools_json)
            .map_err(|error| {
                BridgeError::engine_rejected(format!(
                    "new_game_catalog: invalid city-names-pools.json: {error}"
                ))
            })?;
        if city_names_pools.is_empty() {
            return Err(BridgeError::engine_rejected(
                "new_game_catalog: city-names-pools.json contains no pools",
            ));
        }
        let missing_city_pools = civs
            .cywilizacje
            .iter()
            .filter(|civ| !city_names_pools.contains_key(&civ.ikona_id))
            .map(|civ| civ.ikona_id.as_str())
            .collect::<Vec<_>>();
        if !missing_city_pools.is_empty() {
            return Err(BridgeError::engine_rejected(format!(
                "new_game_catalog: city-names-pools.json is missing civilization keys: {}",
                missing_city_pools.join(", ")
            )));
        }
        if city_names_pools
            .values()
            .any(|pool| pool.miasta_cywilizacji.is_empty())
        {
            return Err(BridgeError::engine_rejected(
                "new_game_catalog: city-names-pools.json contains an empty city-name pool",
            ));
        }
        let start_params: EStartParams =
            serde_json::from_str(start_params_json).map_err(|error| {
                BridgeError::engine_rejected(format!(
                    "new_game_catalog: invalid e-start-params.json: {error}"
                ))
            })?;
        let ui_params: UiParams = serde_json::from_str(ui_params_json).map_err(|error| {
            BridgeError::engine_rejected(format!(
                "new_game_catalog: invalid ui-params.json: {error}"
            ))
        })?;

        Ok(Self {
            civs: Self::to_value("civs.json", &civs)?,
            city_names_pools: Self::to_value("city-names-pools.json", &city_names_pools)?,
            e_start_params: Self::to_value("e-start-params.json", &start_params)?,
            ui_params: Self::to_value("ui-params.json", &ui_params)?,
            constants: NewGameCatalogConstantsDto::from_rust_sources(),
            new_game_queries: None,
            world_queries: None,
            city_states_count_clamped: None,
            civ_matrix_profile: None,
            civ_available_at_epoch: None,
            civ_availability_batch: None,
        })
    }
}

/// JSON response returned by the Tauri command.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BridgeResponse {
    pub contract_version: u16,
    pub request_id: String,
    pub result: BridgeResult,
    /// Opaque identity of the current engine session, present after a successful create/load.
    /// This is bridge/session metadata and is deliberately not persisted in `EngineState` or saves.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub session_generation: Option<u64>,
    /// R-RUSTPORT-P6-K5LOOP-WIRING-B-Q1 (D-WIRB-5): answer of the siege battle commands next to `result`
    /// (`State`). Absent for every other command, so their JSON is unchanged. A sibling field instead of a
    /// new `BridgeResult` variant: the consumers outside the engine (`rust-port/client` tests) match
    /// `BridgeResult` exhaustively, so a new variant would break their build.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub siege_battle: Option<SiegeBattlePayload>,
    /// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: snapshot JSON text of [`EngineCommand::SaveGame`] next to `result`
    /// (`State`), like `siegeBattle` (D-WIRB-5: no new `BridgeResult` variant). Absent for every other command.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub save_game: Option<String>,
    /// Read-only Rust catalog/settings; absent for every other command so existing response JSON is unchanged.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub new_game_catalog: Option<NewGameCatalogDto>,
    /// R-CLAUDE-FIELD-POWER-DTO-A1-20261221: answer of [`EngineCommand::GetFieldPower`] next to `result`
    /// (`State`); a sibling field like `siegeBattle` (no new `BridgeResult` variant, which would break the
    /// exhaustive matches of the `client` tests). Absent for every other command.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub field_power: Option<FieldPowerQueryDto>,
    /// R-CLAUDE-TILE-YIELD-A2-20261222: answer of [`EngineCommand::GetTileYield`] next to `result` (`State`);
    /// a sibling field like `fieldPower`. Absent for every other command.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tile_yield: Option<HexYieldDto>,
    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: answer of [`EngineCommand::GetHumanResearch`] next to `result` (`State`);
    /// a sibling field like `tileYield`. Absent for every other command.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub human_research: Option<civ_engine::domain::player_research::HumanResearchDto>,
    /// R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223: answer of [`EngineCommand::GetUnitCard`] next to `result`
    /// (`State`); a sibling field like `tileYield`. Absent for every other command.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub unit_card: Option<UnitCardDto>,
    /// R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: answer of [`EngineCommand::GetCityPanel`] next to `result`
    /// (`State`); a sibling field like `unitCard`. Absent for every other command.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub city_panel: Option<CityPanelDto>,
    /// R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224: answer of [`EngineCommand::GetTurnEvents`] next to `result`
    /// (`State`); a sibling field like `cityPanel`. Absent for every other command.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub turn_events: Option<TurnEventsDto>,
    /// R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224: answer of [`EngineCommand::GetDiploList`] next to `result`
    /// (`State`); a sibling field like `turnEvents`. Absent for every other command.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub diplo_list: Option<DiploListDto>,
    /// R-CLAUDE-R3D-D3-DYPLOMACJA-KOSZYK-ZAPYTANIA-20270101: answer of [`EngineCommand::ValidateTradeBasketSides`]
    /// next to `result` (`State`); a sibling field like `diploList`. Absent for every other command.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub basket_validation: Option<BasketSidesValidationDto>,
    /// R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231: answer of [`EngineCommand::GetPowerRanking`] next to `result`
    /// (`State`); a sibling field like `diploList`. Absent for every other command.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub power_ranking: Option<PowerRankingDto>,
    /// R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231: end of game (`gameEnd`). Present on every state answer once the game has
    /// ended (also after the turn that decided it), and as the answer to `GetGameEnd`. Absent = the game still runs.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub game_end: Option<GameEndDto>,
    /// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: the `ResolveFieldBattle` result next to `result` (`State`); absent for
    /// the other commands, so their JSON is unchanged.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub field_battle: Option<FieldBattleOutcome>,
    /// R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101: the fog flags after `ToggleDevFogFull` /
    /// `ToggleDevRevealAllLand` next to `result` (`State`); absent for the other commands.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fog_toggle: Option<FogToggleDto>,
}

/// R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101: state of the two session fog switches (web `fogOn`, `revealAllLand`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FogToggleDto {
    pub fog_on: bool,
    pub reveal_all_land: bool,
}

/// Events produced by a successful mutating command.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum BridgeEvent {
    StateChanged {
        #[serde(rename = "contractVersion")]
        contract_version: u16,
        #[serde(rename = "requestId")]
        request_id: String,
        #[serde(
            serialize_with = "serialize_state_wire",
            deserialize_with = "deserialize_state_wire"
        )]
        state: EngineState,
        /// The session instance that produced this snapshot.
        #[serde(
            default,
            rename = "sessionGeneration",
            skip_serializing_if = "Option::is_none"
        )]
        session_generation: Option<u64>,
    },
}

impl BridgeEvent {
    /// Return the Tauri event channel for this event payload.
    pub const fn channel(&self) -> &'static str {
        match self {
            Self::StateChanged { .. } => EVENT_STATE_CHANGED,
        }
    }
}

/// An engine refusal as a bridge error: [`PlayableError::WarConsentRequired`] gets its own code
/// [`BridgeErrorCode::WarConsentRequired`]; the rest stays `engine_rejected` with the same text.
fn playable_rejected(error: civ_engine::domain::playable::PlayableError) -> BridgeError {
    match error {
        civ_engine::domain::playable::PlayableError::WarConsentRequired { .. } => {
            BridgeError::war_consent_required(error.to_string())
        }
        other => BridgeError::engine_rejected(other.to_string()),
    }
}

/// Stable, serializable error returned when the command cannot be completed.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BridgeErrorCode {
    InvalidRequest,
    UnsupportedVersion,
    EngineRejected,
    /// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (K6, round 1 defence): an attack on another owner without war. Web asks for consent
    /// (`withPlayerWarConsent`, `main.ts:33397`); the port refuses with a machine code and the state is unchanged. The code is additive.
    WarConsentRequired,
    EventEmission,
    Internal,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BridgeError {
    pub code: BridgeErrorCode,
    pub message: String,
    /// R-RUSTPORT-P4-1I6-DLUGI-Q1 (D-1I6-ERR): the siege battle error as a type (code + data) next to its text, only
    /// for rejected siege battle commands (`code = engine_rejected`, `message` = the same `Display` as before).
    /// Absent for every other error, so their JSON is unchanged.
    #[serde(
        default,
        rename = "siegeBattle",
        skip_serializing_if = "Option::is_none"
    )]
    pub siege_battle: Option<SiegeBattleErrorDto>,
    /// D6-52: machine code of a `declare_war` refusal (web: peace or no contact),
    /// next to the `message` text. Absent for every other error, so their JSON does not change.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub refusal: Option<BridgeRefusal>,
}

/// Kod maszynowy odmowy wypowiedzenia wojny (`declare_war`), addytywny w `BridgeError::refusal`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BridgeRefusal {
    /// Web `isPeaceLockedBetween` (traktat pokoju / karencja / wojna epoki).
    PeaceLocked,
    /// Web `pre_contact`: no diplomatic contact with the owner.
    NoContact,
    /// The pair is already at war; the command changes no state.
    AlreadyAtWar,
}

impl From<civ_engine::domain::player_war_session::PlayerWarError> for BridgeError {
    fn from(error: civ_engine::domain::player_war_session::PlayerWarError) -> Self {
        use civ_engine::domain::player_war_session::{PlayerWarError, PlayerWarRefusal};
        let refusal = match &error {
            PlayerWarError::Refused(PlayerWarRefusal::PeaceLocked) => {
                Some(BridgeRefusal::PeaceLocked)
            }
            PlayerWarError::Refused(PlayerWarRefusal::NoContact) => Some(BridgeRefusal::NoContact),
            PlayerWarError::Refused(PlayerWarRefusal::AlreadyAtWar) => {
                Some(BridgeRefusal::AlreadyAtWar)
            }
            PlayerWarError::Rejected(_) => None,
        };
        Self {
            code: BridgeErrorCode::EngineRejected,
            message: error.to_string(),
            siege_battle: None,
            refusal,
        }
    }
}

impl BridgeError {
    pub fn invalid_request(message: impl Into<String>) -> Self {
        Self {
            code: BridgeErrorCode::InvalidRequest,
            message: message.into(),
            siege_battle: None,
            refusal: None,
        }
    }

    pub fn unsupported_version(actual: u16) -> Self {
        Self {
            code: BridgeErrorCode::UnsupportedVersion,
            message: format!(
                "unsupported bridge contract version {actual}; expected {CONTRACT_VERSION}"
            ),
            siege_battle: None,
            refusal: None,
        }
    }

    pub fn engine_rejected(message: impl Into<String>) -> Self {
        Self {
            code: BridgeErrorCode::EngineRejected,
            message: message.into(),
            siege_battle: None,
            refusal: None,
        }
    }

    /// K6 (round 1 defence): refusal of war consent, a separate machine code instead of `engine_rejected`.
    pub fn war_consent_required(message: impl Into<String>) -> Self {
        Self {
            code: BridgeErrorCode::WarConsentRequired,
            message: message.into(),
            siege_battle: None,
            refusal: None,
        }
    }

    pub fn event_emission(message: impl Into<String>) -> Self {
        Self {
            code: BridgeErrorCode::EventEmission,
            message: message.into(),
            siege_battle: None,
            refusal: None,
        }
    }

    /// D-1I6-ERR: a rejected siege battle command: `engine_rejected` with the error's `Display` and its typed form.
    pub fn from_siege_battle(error: &SiegeBattleError) -> Self {
        Self {
            code: BridgeErrorCode::EngineRejected,
            message: error.to_string(),
            siege_battle: Some(SiegeBattleErrorDto::from(error)),
            refusal: None,
        }
    }

    pub fn internal(message: impl Into<String>) -> Self {
        Self {
            code: BridgeErrorCode::Internal,
            message: message.into(),
            siege_battle: None,
            refusal: None,
        }
    }
}

impl fmt::Display for BridgeError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(formatter, "{:?}: {}", self.code, self.message)
    }
}

impl std::error::Error for BridgeError {}

/// Adapter seam used by the versioned dispatcher.
pub trait EnginePort {
    fn execute(&mut self, command: EngineCommand) -> Result<EngineState, BridgeError>;

    /// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: the result of the last [`EngineCommand::ResolveFieldBattle`] (the answer
    /// `fieldBattle`). Engine adapters without a game session: `None`.
    fn last_field_battle_outcome(&self) -> Option<FieldBattleOutcome> {
        None
    }

    /// R-RUSTPORT-P4-364-BRIDGE-LAYERS-R2: renderer layers of seat `seat` (`None` = active human seat).
    /// Adapters without a session fog state reject the query.
    fn render_layers(&mut self, seat: Option<u64>) -> Result<RenderLayersPayload, BridgeError> {
        let _ = seat;
        Err(BridgeError::engine_rejected(
            "get_render_layers: this adapter does not provide renderer layers",
        ))
    }

    /// R-RUSTPORT-P4-364-RENDER-FRAME-R1: static renderer map. Adapters without a session reject it.
    fn render_map(&mut self) -> Result<RenderMapPayload, BridgeError> {
        Err(BridgeError::engine_rejected(
            "get_render_map: this adapter does not provide the renderer map",
        ))
    }

    /// R-RUSTPORT-P4-364-RENDER-FRAME-R1: full renderer frame of seat `seat` (`None` = active human seat)
    /// with the UI state `ui`. Adapters without a session reject it.
    fn render_frame(
        &mut self,
        seat: Option<u64>,
        ui: Option<RenderUiParams>,
    ) -> Result<RenderFramePayload, BridgeError> {
        let _ = (seat, ui);
        Err(BridgeError::engine_rejected(
            "get_render_frame: this adapter does not provide the renderer frame",
        ))
    }

    /// R-CLAUDE-FIELD-POWER-DTO-A1-20261221: [`EngineCommand::GetFieldPower`]: the unchanged state and the field
    /// power of the listed units. Adapters without a game session reject it.
    fn field_power(
        &mut self,
        unit_ids: &[u64],
    ) -> Result<(EngineState, FieldPowerQueryDto), BridgeError> {
        let _ = unit_ids;
        Err(BridgeError::engine_rejected(
            "get_field_power: this adapter does not provide a game session",
        ))
    }

    /// R-CLAUDE-TILE-YIELD-A2-20261222: [`EngineCommand::GetTileYield`]: the unchanged state and the yields of the
    /// hex `(q, r)`. Adapters without a game session reject it.
    fn tile_yield(&mut self, q: i32, r: i32) -> Result<(EngineState, HexYieldDto), BridgeError> {
        let _ = (q, r);
        Err(BridgeError::engine_rejected(
            "get_tile_yield: this adapter does not provide a game session",
        ))
    }

    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: [`EngineCommand::GetHumanResearch`]: the unchanged state and the research
    /// view of the human seat. Adapters without a game session reject it.
    fn human_research(
        &mut self,
    ) -> Result<
        (
            EngineState,
            civ_engine::domain::player_research::HumanResearchDto,
        ),
        BridgeError,
    > {
        Err(BridgeError::engine_rejected(
            "get_human_research: this adapter does not provide a game session",
        ))
    }

    /// R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: [`EngineCommand::GetCityPanel`]: the unchanged state and the city
    /// panel. Adapters without a game session reject it.
    fn city_panel(&mut self, city_id: u64) -> Result<(EngineState, CityPanelDto), BridgeError> {
        let _ = city_id;
        Err(BridgeError::engine_rejected(
            "get_city_panel: this adapter does not provide a game session",
        ))
    }

    /// R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224: [`EngineCommand::GetTurnEvents`]: the unchanged state and the
    /// turn event list. Adapters without a game session reject it.
    fn turn_events(&mut self) -> Result<(EngineState, TurnEventsDto), BridgeError> {
        Err(BridgeError::engine_rejected(
            "get_turn_events: this adapter does not provide a game session",
        ))
    }

    /// R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101: flip one of the session fog switches (`command` is
    /// [`EngineCommand::ToggleDevFogFull`] or [`EngineCommand::ToggleDevRevealAllLand`]) and answer the new flags.
    /// Adapters without a session fog state reject it.
    fn toggle_dev_fog(
        &mut self,
        command: &EngineCommand,
    ) -> Result<(EngineState, FogToggleDto), BridgeError> {
        let _ = command;
        Err(BridgeError::engine_rejected(
            "toggle_dev_fog: this adapter does not provide a fog session",
        ))
    }

    /// R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224: [`EngineCommand::GetDiploList`]: the unchanged state and the
    /// diplomacy list. Adapters without a game session reject it.
    fn diplo_list(&mut self) -> Result<(EngineState, DiploListDto), BridgeError> {
        Err(BridgeError::engine_rejected(
            "get_diplo_list: this adapter does not provide a game session",
        ))
    }

    /// R-CLAUDE-R3D-D3-DYPLOMACJA-KOSZYK-ZAPYTANIA-20270101: [`EngineCommand::ValidateTradeBasketSides`]: the
    /// unchanged state and the validation answer. Does not need a game session.
    fn validate_trade_basket_sides(
        &mut self,
        mode: BasketTradeMode,
        give_items: &[BasketItem],
        receive_items: &[BasketItem],
    ) -> Result<(EngineState, BasketSidesValidationDto), BridgeError> {
        let _ = (mode, give_items, receive_items);
        Err(BridgeError::engine_rejected(
            "validate_trade_basket_sides: this adapter does not provide a game session",
        ))
    }

    /// R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231: [`EngineCommand::GetPowerRanking`]: the unchanged state and the
    /// power overlay. Adapters without a game session reject it.
    fn power_ranking(&mut self) -> Result<(EngineState, PowerRankingDto), BridgeError> {
        Err(BridgeError::engine_rejected(
            "get_power_ranking: this adapter does not provide a game session",
        ))
    }

    /// R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231: [`EngineCommand::GetGameEnd`]: the unchanged state and the end of game
    /// (`None` while the game runs). Adapters without a game session reject it.
    fn game_end(&mut self) -> Result<(EngineState, Option<GameEndDto>), BridgeError> {
        Err(BridgeError::engine_rejected(
            "get_game_end: this adapter does not provide a game session",
        ))
    }

    /// R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223: [`EngineCommand::GetUnitCard`]: the unchanged state and the
    /// unit card. Adapters without a game session reject it.
    fn unit_card(&mut self, unit_id: u64) -> Result<(EngineState, UnitCardDto), BridgeError> {
        let _ = unit_id;
        Err(BridgeError::engine_rejected(
            "get_unit_card: this adapter does not provide a game session",
        ))
    }

    /// Read the authoritative wizard catalog/settings. Test and mock adapters reject this rather than
    /// silently substituting fixture data.
    fn new_game_catalog(&mut self) -> Result<NewGameCatalogDto, BridgeError> {
        Err(BridgeError::engine_rejected(
            "get_new_game_catalog: this adapter does not provide the Rust catalog",
        ))
    }

    /// R-RUSTPORT-P6-K5LOOP-WIRING-B-Q1: siege battle commands ([`EngineCommand::is_siege_battle`]). Adapters
    /// without a game session reject them.
    fn siege_battle(
        &mut self,
        command: &EngineCommand,
    ) -> Result<(EngineState, SiegeBattlePayload), BridgeError> {
        let _ = command;
        Err(BridgeError::engine_rejected(
            "siege battle: this adapter does not provide a game session",
        ))
    }

    /// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: [`EngineCommand::SaveGame`]: the current state and the save text.
    /// Adapters without a game session reject it.
    fn save_game(&mut self) -> Result<(EngineState, String), BridgeError> {
        Err(BridgeError::engine_rejected(
            "save_game: this adapter does not provide a game session",
        ))
    }

    /// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: [`EngineCommand::LoadGame`]: replace the session with the loaded save.
    /// Adapters without a game session reject it.
    fn load_game(&mut self, save: &str) -> Result<EngineState, BridgeError> {
        let _ = save;
        Err(BridgeError::engine_rejected(
            "load_game: this adapter does not provide a game session",
        ))
    }
}

/// R-CLAUDE-FIELD-POWER-DTO-A1-20261221: builder of [`FieldPowerQueryDto`] - web `fieldPower(...)`
/// (`game/unit-power.ts:113` @ `07d2fbd72`) fed with the stats the unit tooltip reads
/// (`ui/hexContextTooltip.ts:827-857`). The stats are the definition from `units.json` scaled like the web
/// `combatPowerFullDisplayDefFor` (`main.ts:33936-33962`; the same definition `StackVitalsDto.fieldPowerM`
/// is built from in `render_frame::full_display_def`): veteran fraction on attack/defence/weapon/piercing/
/// charge/health/missile, then the difficulty multiplier of an AI owner on attack/defence/missile.
/// KNOWN GAP (kept explicit): building bonuses of the tooltip `*Effective` values (armour/soft path,
/// `unit-building-bonuses.ts`) are not applied here - the state has no per-unit building progress for the
/// bridge; the same gap exists in `StackVitalsDto.fieldPowerM`.
fn field_power_for_units(
    state: &EngineState,
    unit_ids: &[u64],
) -> Result<FieldPowerQueryDto, BridgeError> {
    use civ_engine::data::economy_society_part2::parse_ai_params;
    use civ_engine::data::units_combat::parse_units;
    use civ_engine::domain::brake_power_army::ArmyUnitDef;
    use civ_engine::domain::playable_movement::ruch_jednostki_from_state;
    use civ_engine::domain::turn_war_inputs::HUMAN_OWNER_ID;
    use civ_engine::domain::unit_health::veteran_combat_bonus_frac;
    use civ_engine::domain::unit_power::{field_power, UnitPowerCoeffs};

    let records = parse_units()
        .map_err(|e| BridgeError::internal(format!("get_field_power: units.json: {e}")))?;
    let coeffs = UnitPowerCoeffs::from_params();
    let ruch = ruch_jednostki_from_state(state);
    let mut units = Vec::with_capacity(unit_ids.len());
    for &id in unit_ids {
        let unit = state
            .units
            .iter()
            .find(|u| u.id.get() == id)
            .ok_or_else(|| {
                BridgeError::engine_rejected(format!("get_field_power: unit {id} does not exist"))
            })?;
        let type_id = ruch
            .iter()
            .find(|rj| rj.id == id.to_string())
            .and_then(|rj| rj.type_id.as_deref())
            .ok_or_else(|| {
                BridgeError::engine_rejected(format!("get_field_power: unit {id} has no unit type"))
            })?;
        let record = records
            .iter()
            .find(|r| r.jednostka == type_id)
            .ok_or_else(|| {
                BridgeError::engine_rejected(format!(
                    "get_field_power: unknown unit type {type_id}"
                ))
            })?;
        let mut def = ArmyUnitDef::from_unit_record(record).power;
        // `if (!frac) return def` (veteran.ts / main.ts:33065).
        let frac = veteran_combat_bonus_frac(
            state
                .economy
                .units
                .get(&id)
                .and_then(|r| r.battles_survived),
        );
        if frac != 0.0 && !frac.is_nan() {
            let up = 1.0 + frac;
            def.melee_attack *= up;
            def.melee_defence *= up;
            def.weapon_damage *= up;
            def.piercing *= up;
            def.charge_bonus *= up;
            def.health *= up;
            def.missile_attack *= up;
        }
        // `difficultyCombatMultForOwner` (main.ts:9506-9511): 1 for the primary human seat.
        let owner = i64::try_from(unit.owner_id.get())
            .map_err(|_| BridgeError::internal("get_field_power: owner id out of range"))?;
        if owner != HUMAN_OWNER_ID {
            let p = parse_ai_params().map_err(|e| {
                BridgeError::internal(format!("get_field_power: ai-params.json: {e}"))
            })?;
            let bonus = match state.params.difficulty.as_str() {
                "Łatwy" | "easy" => p.trudnosc_poziom1_bonus_walka.wartosc,
                #[allow(clippy::cast_precision_loss)]
                "Normalny" | "normal" => p.trudnosc_poziom2_bonus_walka.wartosc as f64,
                "Trudny" | "hard" => p.trudnosc_poziom3_bonus_walka.wartosc,
                other => {
                    return Err(BridgeError::engine_rejected(format!(
                        "get_field_power: unknown difficulty {other}"
                    )))
                }
            };
            let mult = 1.0 + if bonus.is_finite() { bonus } else { 0.0 };
            if mult != 1.0 {
                def.melee_attack *= mult;
                def.melee_defence *= mult;
                def.missile_attack *= mult;
            }
        }
        let power = field_power(&def, &coeffs);
        units.push(UnitFieldPowerDto {
            unit_id: VmUnitId::try_new(id).map_err(|_| {
                BridgeError::invalid_request("get_field_power: unit id out of range")
            })?,
            power: FieldPowerDto {
                attack: power.attack,
                defense: power.defense,
                total: power.total,
            },
        });
    }
    let query = FieldPowerQueryDto { units };
    civ_view_model::validate_field_power(&query)
        .map_err(|e| BridgeError::internal(format!("get_field_power: {e:?}")))?;
    Ok(query)
}

/// R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224: answer of [`EngineCommand::GetTurnEvents`] (web
/// `collectTurnEventsUncached`, `main.ts:18843`). The list is built by the engine
/// (`civ_engine::domain::turn_events_view::turn_events_dto`); the answer is checked by `validate_turn_events` before it leaves.
fn turn_events_for_state(state: &EngineState) -> Result<TurnEventsDto, BridgeError> {
    let dto = civ_engine::domain::turn_events_view::turn_events_dto(state);
    civ_view_model::validate_turn_events(&dto)
        .map_err(|e| BridgeError::internal(format!("get_turn_events: {e:?}")))?;
    Ok(dto)
}

/// R-CLAUDE-R3D-D3-DYPLOMACJA-KOSZYK-ZAPYTANIA-20270101: answer of [`EngineCommand::ValidateTradeBasketSides`]
/// (engine rule `civ_engine::domain::diplomacy_basket_validation`); the answer is checked by
/// `validate_basket_validation` before it leaves.
fn basket_validation_for(
    mode: BasketTradeMode,
    give_items: &[BasketItem],
    receive_items: &[BasketItem],
) -> Result<BasketSidesValidationDto, BridgeError> {
    let result = civ_engine::domain::diplomacy_basket_validation::validate_trade_basket_sides(
        mode,
        give_items,
        receive_items,
    );
    let dto = BasketSidesValidationDto {
        valid: result.valid,
        reason: result.reason.map(|r| r.key().to_owned()),
    };
    civ_view_model::validate_basket_validation(&dto)
        .map_err(|e| BridgeError::internal(format!("validate_trade_basket_sides: {e}")))?;
    Ok(dto)
}

/// R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231: end of game of the state (`None` = the game still runs), checked by
/// `civ_view_model::validate_game_end` before it leaves the bridge.
fn game_end_answer(state: &EngineState) -> Result<Option<GameEndDto>, BridgeError> {
    let Some(dto) = civ_engine::domain::game_end_view::game_end_dto(state) else {
        return Ok(None);
    };
    civ_view_model::validate_game_end(&dto)
        .map_err(|e| BridgeError::internal(format!("get_game_end: {e:?}")))?;
    Ok(Some(dto))
}

/// R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224: answer of [`EngineCommand::GetDiploList`] for the ACTIVE seat
/// (web `buildPlayerDiploListEntries`, `main.ts:8365`). The list is built by the engine
/// (`civ_engine::domain::diplo_list_view::diplo_list_dto`); the answer is checked by `validate_diplo_list` before it leaves.
/// A malformed contacts entry in the save (`diplomaticallyDiscoveredOwners`) is a named internal error, not an empty list.
fn diplo_list_for_state(
    state: &EngineState,
    viewer: civ_engine::domain::PlayerId,
) -> Result<DiploListDto, BridgeError> {
    let dto = civ_engine::domain::diplo_list_view::diplo_list_dto(state, viewer)
        .map_err(|e| BridgeError::internal(format!("get_diplo_list: {e}")))?;
    civ_view_model::validate_diplo_list(&dto)
        .map_err(|e| BridgeError::internal(format!("get_diplo_list: {e:?}")))?;
    Ok(dto)
}

/// R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231: answer of [`EngineCommand::GetPowerRanking`] for the ACTIVE seat (web
/// `buildPowerOverlayData`, `main.ts` around line 19154). Built by the engine (`civ_engine::domain::power_ranking_view`),
/// checked by `validate_power_ranking` before it leaves. A failing power input is a named internal error, not zero.
fn power_ranking_for_state(
    state: &EngineState,
    viewer: civ_engine::domain::PlayerId,
) -> Result<PowerRankingDto, BridgeError> {
    let dto = civ_engine::domain::power_ranking_view::power_ranking_dto(state, viewer)
        .map_err(|e| BridgeError::internal(format!("get_power_ranking: {e}")))?;
    civ_view_model::validate_power_ranking(&dto)
        .map_err(|e| BridgeError::internal(format!("get_power_ranking: {e:?}")))?;
    Ok(dto)
}

/// R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: answer of [`EngineCommand::GetCityPanel`] (web `openCityPanelForPlayer`,
/// `main.ts:7195`; web `isMe`, `main.ts:13748`). `openCityPanelForPlayer` does not check the owner itself; the own-city
/// rule comes from the web click path (`main.ts:32607` -> `main.ts:32635`, foreign city -> `main.ts:32639`). Only a city of
/// the ACTIVE human seat ([`civ_engine::domain::playable::PlayableFogSession::active_seat`]) is answered. A foreign city
/// and an unknown id get the same rejection, so the answer does not tell them apart. The data is built by the engine
/// (`civ_engine::domain::city_panel::city_panel_dto`); the answer is checked by `validate_city_panel` before it leaves.
fn city_panel_for_seat(
    state: &EngineState,
    fog: &civ_engine::domain::playable::PlayableFogSession,
    city_id: u64,
) -> Result<CityPanelDto, BridgeError> {
    use civ_engine::domain::city_panel::{city_panel_dto, CityPanelError};

    let unavailable = move || {
        BridgeError::engine_rejected(format!("get_city_panel: city {city_id} is not available"))
    };
    let owner = state
        .cities
        .iter()
        .find(|c| c.id.get() == city_id)
        .map(|c| c.owner_id)
        .ok_or_else(unavailable)?;
    if owner != fog.active_seat {
        return Err(unavailable());
    }
    let panel = city_panel_dto(state, city_id).map_err(|e| match e {
        CityPanelError::UnknownCity(_) => unavailable(),
        CityPanelError::IdOutOfRange(_) => BridgeError::engine_rejected(format!(
            "get_city_panel: city id {city_id} is out of range"
        )),
    })?;
    civ_view_model::validate_city_panel(&panel)
        .map_err(|e| BridgeError::internal(format!("get_city_panel: {e:?}")))?;
    Ok(panel)
}

/// R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223: builder of the [`UnitCardDto`] answer of
/// [`EngineCommand::GetUnitCard`] (web `unitCardCombatFor`, `main.ts:33134`, and `unitCardCombatDisplay`,
/// `game/unit-card-stats.ts:97` @ `07d2fbd72`). The definition is the units.json record of the unit type (the lookup of
/// [`field_power_for_units`]); the progress is the persisted unit state (`parametryBonusProc`, `battlesSurvived`, `hp`,
/// `ruchLeft`, `ruch`).
///
/// Who may see a card: the units of the active human seat (web `ME()`,
/// [`civ_engine::domain::playable::PlayableFogSession::active_seat`]) always. A foreign unit only while the engine's fog
/// rule shows it to that seat: [`units_visible_on_map`] over [`current_visible`] with fog on (web `visibleUnitsList` =
/// `unitsVisibleOnMap`, `main.ts:13431`, used as `fogOn ? visibleUnitsList(...) : units`, `main.ts:14452`); with fog off
/// every unit is shown. The gate is the existing engine rule, not a second copy. An unknown id and a hidden foreign unit
/// get the same rejection, so the answer does not reveal that a hidden unit exists. A foreign unit without a map entry
/// is in no visible hex: with fog on it is hidden the same way, with fog off it is answered (web `units`).
///
/// DELIBERATE DEVIATION FROM WEB, NOT PARITY (owner decision of 2026-12-23, karta jednostki w mgle: the card of a foreign
/// unit is shown only when the unit is visible; the web shows it after a click, which reveals the fog of war): on the web
/// click path a foreign unit is not gated by fog. `main.ts:32384` takes the clicked hex from `pickMapTarget` (`main.ts:2184-2190`, no fog check),
/// `main.ts:32671` takes `unitAtRepresentative(hit.q, hit.r, units, ...)` on the full unit list, and with no unit selected
/// `main.ts:32713` calls `offerForeignUnitInteraction` (`main.ts:13308`) -> `onInfo` `inspectForeignUnit` (`main.ts:13322`,
/// `main.ts:7073`) -> `buildUnitContextPanelMessage` (`main.ts:6993`) without a visibility check. So the web shows the card
/// of a foreign unit standing in fog after a click; this port rejects it.
fn unit_card_for_unit(
    state: &EngineState,
    fog: &civ_engine::domain::playable::PlayableFogSession,
    unit_id: u64,
) -> Result<UnitCardDto, BridgeError> {
    use civ_engine::data::units_combat::parse_units;
    use civ_engine::domain::combat::unit_building_bonuses::UnitBuildingProgress;
    use civ_engine::domain::dto_bridge::fog_inputs_of;
    use civ_engine::domain::playable_movement::{ruch_jednostki_from_state, ruch_mapa_from_state};
    use civ_engine::domain::terrain::visibility::fog_view::current_visible;
    use civ_engine::domain::terrain::visibility::units_visible_on_map;
    use civ_engine::domain::unit_card::{unit_card_dto, UnitCardBases, UnitCardRuntime};

    let unavailable = move || {
        BridgeError::engine_rejected(format!("get_unit_card: unit {unit_id} is not available"))
    };
    let records = parse_units()
        .map_err(|e| BridgeError::internal(format!("get_unit_card: units.json: {e}")))?;
    let seat = fog.active_seat;
    let unit = state
        .units
        .iter()
        .find(|u| u.id.get() == unit_id)
        .ok_or_else(unavailable)?;
    let ruch = ruch_jednostki_from_state(state);
    let rj = ruch
        .iter()
        .find(|rj| rj.id == unit_id.to_string())
        .ok_or_else(unavailable)?;
    if fog.fog_on {
        let me = i64::try_from(seat.get())
            .map_err(|_| BridgeError::internal("get_unit_card: seat id out of range"))?;
        let map = ruch_mapa_from_state(state);
        let visible = current_visible(state, &map, &fog_inputs_of(fog, seat));
        if units_visible_on_map(std::slice::from_ref(rj), &visible, Some(me)).is_empty() {
            return Err(unavailable());
        }
    }
    let type_id = rj.type_id.clone().ok_or_else(|| {
        BridgeError::engine_rejected(format!("get_unit_card: unit {unit_id} has no unit type"))
    })?;
    let record = records
        .iter()
        .find(|r| r.jednostka == type_id)
        .ok_or_else(|| {
            BridgeError::engine_rejected(format!("get_unit_card: unknown unit type {type_id}"))
        })?;
    let economy = state.economy.units.get(&unit_id);
    // The armour progress (`pancerzBonusProc`) is not in the persisted state: `None` marks it as unknown (a gap).
    let progress = UnitBuildingProgress {
        pancerz_bonus_proc: None,
        parametry_bonus_proc: economy.and_then(|u| u.parametry_bonus_proc),
    };
    let runtime = UnitCardRuntime {
        hp: economy.and_then(|u| u.hp),
        ruch_left: unit.movement.get(),
        ruch_max: unit.movement_max.get(),
    };
    let vm_id = VmUnitId::try_new(unit_id).map_err(|_| {
        BridgeError::engine_rejected(format!("get_unit_card: unit id {unit_id} is out of range"))
    })?;
    let card = unit_card_dto(
        vm_id,
        &type_id,
        &UnitCardBases::from_record(record),
        Some(&progress),
        economy.and_then(|u| u.battles_survived),
        runtime,
    );
    civ_view_model::validate_unit_card(&card)
        .map_err(|e| BridgeError::internal(format!("get_unit_card: {e:?}")))?;
    Ok(card)
}

/// R-CLAUDE-TILE-YIELD-A2-20261222: builder of the [`HexYieldDto`] answer of [`EngineCommand::GetTileYield`]
/// (`domain::tile_yield_view::tile_yield_view`, web `hexContextTooltip.ts` `fullTileYield`/`yieldParts`).
/// The hex `(q, r)` is the engine `PositionDto(x = q, y = r)` (contract 1.4); coordinates that do not fit
/// the map position type are off the map.
fn tile_yield_for_hex(state: &EngineState, q: i32, r: i32) -> Result<HexYieldDto, BridgeError> {
    use civ_engine::domain::tile_yield_view::{tile_yield_view, TileYieldError};

    let position = match (u16::try_from(q), u16::try_from(r)) {
        (Ok(x), Ok(y)) => PositionDto::new(x, y),
        _ => {
            return Err(BridgeError::engine_rejected(format!(
                "get_tile_yield: hex ({q},{r}) is not on the map"
            )))
        }
    };
    tile_yield_view(state, position, None).map_err(|error| match error {
        TileYieldError::UnknownHex(..) => BridgeError::engine_rejected(error.to_string()),
        TileYieldError::SeatOutOfRange(_) => BridgeError::invalid_request(error.to_string()),
        TileYieldError::Data(_) | TileYieldError::Era(_) => {
            BridgeError::internal(error.to_string())
        }
    })
}

/// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: builder of the research answer of [`EngineCommand::GetHumanResearch`]
/// (`PlayableGame::human_research_dto`, web `getResearchState` and the plan snapshot). Engine failures are internal.
fn human_research_for_game(
    game: &PlayableGame,
) -> Result<civ_engine::domain::player_research::HumanResearchDto, BridgeError> {
    game.human_research_dto()
        .map_err(|error| BridgeError::internal(format!("get_human_research: {error}")))
}

/// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: save of a game session (shared by the real and the mock adapter).
fn save_game_text(game: &PlayableGame) -> Result<String, BridgeError> {
    game.save_json()
        .map_err(|error| BridgeError::engine_rejected(error.to_string()))
}

/// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: a game loaded from a save through the production loader (shared by both
/// adapters). The load report (migrations, skipped entries) stays engine-side: the bridge answers with the state.
fn load_game_text(save: &str) -> Result<PlayableGame, BridgeError> {
    PlayableGame::load_json(save)
        .map(|(game, _report)| game)
        .map_err(|error| BridgeError::engine_rejected(error.to_string()))
}

/// Runs one siege battle command on a game (shared by the real and the mock adapter).
fn siege_battle_on_game(
    game: &mut PlayableGame,
    command: &EngineCommand,
) -> Result<SiegeBattlePayload, BridgeError> {
    let result = match command {
        EngineCommand::StartSiegeStorm { city_id, unit_id } => {
            // K5 (round 1 defence): the field pre-battle window is modal (web `showPreBattle`); a storm from the map waits.
            game.ensure_no_field_battle()
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
            game.start_siege_storm(*city_id, *unit_id)
        }
        EngineCommand::StepSiegeBattle { wall_ms } => game.step_siege_battle(wall_ms.0),
        EngineCommand::SkipSiegeBattle => game.skip_siege_battle(),
        EngineCommand::FinishSiegeBattle => game.finish_siege_battle(),
        EngineCommand::AbortSiegeBattle => abort_siege_battle(game),
        EngineCommand::SetSiegeBattleSpeed { idx, clamp } => {
            game.set_siege_battle_speed(*idx, *clamp)
        }
        _ => {
            return Err(BridgeError::internal(
                "siege battle dispatcher called with a non-battle command",
            ))
        }
    };
    result.map_err(|error| BridgeError::from_siege_battle(&error))
}

/// D-1I6D-3: `AbortSiegeBattle` through the D-WIRB-8 exit of `FinishSiegeBattle`: the battle is flagged
/// (`ActiveSiegeBattle::request_abort`), `finish` turns the flag into `Aborted`, which closes the battle without touching
/// the game state. That expected `Aborted` is the success of this command.
fn abort_siege_battle(game: &mut PlayableGame) -> Result<SiegeBattlePayload, SiegeBattleError> {
    let battle = game
        .siege_battle()
        .ok_or(SiegeBattleError::NoActiveBattle)?;
    battle.request_abort()?;
    match game.finish_siege_battle() {
        Err(SiegeBattleError::Aborted { city_id, .. }) if game.siege_battle().is_none() => {
            Ok(SiegeBattlePayload::aborted(city_id))
        }
        Err(other) => Err(other),
        Ok(_) => Err(SiegeBattleError::Producer(
            "abort: the battle was applied instead of aborted".to_owned(),
        )),
    }
}

/// Result of dispatching one request, including events the Tauri shell emits.
#[derive(Debug, Clone, PartialEq)]
pub struct BridgeDispatch {
    pub response: BridgeResponse,
    pub events: Vec<BridgeEvent>,
}

/// Versioned command dispatcher shared by the Tauri command and tests.
pub struct EngineBridge<A> {
    adapter: A,
    session_generation: Option<u64>,
}

impl<A> EngineBridge<A>
where
    A: EnginePort,
{
    pub fn new(adapter: A) -> Self {
        Self {
            adapter,
            session_generation: None,
        }
    }

    pub fn adapter(&self) -> &A {
        &self.adapter
    }

    pub fn adapter_mut(&mut self) -> &mut A {
        &mut self.adapter
    }

    /// [`EngineBridge::handle`] with the map generation progress of this call (D4 POSTEP-GENERACJI): every
    /// report the generator makes while the request runs (CreateSession and the other map generations) goes to
    /// `progress` on the calling thread. The receiver is removed when the call returns or unwinds; `handle`
    /// alone reports nothing, and the response is the same as without a receiver.
    ///
    /// A successful `CreateSession` that reported nothing was answered from the faithful map cache
    /// (`playable_map_gen.rs`), so the generator did not run. Such a call reports one `Done 100` instead.
    /// A `CreateSession` that generated the map ends with the generator's own `Done 100` (`generate_inner`),
    /// also when the call fails after generation has finished. A call that fails before generation sends no
    /// `Done`, and other commands send `Done` only when they generate a map.
    ///
    /// The receiver only forwards the event. It must not call this bridge or the generator on the same thread:
    /// the report is made from inside the generator while the receiver is borrowed, so a re-entrant call panics.
    pub fn handle_with_progress(
        &mut self,
        request: BridgeRequest,
        progress: civ_engine::domain::map_gen_progress::MapGenProgressSink,
    ) -> Result<BridgeDispatch, BridgeError> {
        let creates_session = matches!(request.command, EngineCommand::CreateSession { .. });
        let reports = std::rc::Rc::new(std::cell::Cell::new(0_u64));
        let counter = std::rc::Rc::clone(&reports);
        let mut progress = progress;
        let _scope =
            civ_engine::domain::map_gen_progress::install_progress_sink(Box::new(move |event| {
                counter.set(counter.get() + 1);
                progress(event);
            }));
        let result = self.handle(request);
        if creates_session && result.is_ok() && reports.get() == 0 {
            civ_engine::domain::map_gen_progress::report_generation_done();
        }
        result
    }

    pub fn handle(&mut self, request: BridgeRequest) -> Result<BridgeDispatch, BridgeError> {
        request.validate()?;
        let request_id = request.request_id;
        let requested_session_generation = request.session_generation;
        let command = request.command;
        if let EngineCommand::GetRenderLayers { seat } = command {
            // Read-only query: no `StateChanged` event (the session exploration it accumulates is not
            // part of `EngineState`).
            let layers = self.adapter.render_layers(seat)?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::RenderLayers { layers },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if matches!(command, EngineCommand::GetRenderMap) {
            let requested_session_generation = require_session_generation(
                requested_session_generation,
                self.session_generation,
                "get_render_map",
            )?;
            // Read-only query: no `StateChanged` event.
            let map = self.adapter.render_map()?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::RenderMap { map },
                    session_generation: Some(requested_session_generation),
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if let EngineCommand::GetRenderFrame { seat, ui } = command {
            let requested_session_generation = require_session_generation(
                requested_session_generation,
                self.session_generation,
                "get_render_frame",
            )?;
            // Read-only query: no `StateChanged` event (the exploration it accumulates is session-only).
            let frame = self.adapter.render_frame(seat, ui)?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::RenderFrame { frame },
                    session_generation: Some(requested_session_generation),
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if let EngineCommand::GetFieldPower { unit_ids } = &command {
            // Read-only query: no `StateChanged` event; the state in `result` is unchanged.
            let (state, field_power) = self.adapter.field_power(unit_ids)?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: Some(field_power),
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if let EngineCommand::GetUnitCard { unit_id } = &command {
            // Read-only query: no `StateChanged` event; the state in `result` is unchanged.
            let (state, unit_card) = self.adapter.unit_card(*unit_id)?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: Some(unit_card),
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if let EngineCommand::GetCityPanel { city_id } = &command {
            // Read-only query: no `StateChanged` event; the state in `result` is unchanged.
            let (state, city_panel) = self.adapter.city_panel(*city_id)?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: Some(city_panel),
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if matches!(command, EngineCommand::GetTurnEvents) {
            // Read-only query: no `StateChanged` event; the state in `result` is unchanged.
            let (state, turn_events) = self.adapter.turn_events()?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: Some(turn_events),
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if matches!(command, EngineCommand::GetGameEnd) {
            // Read-only query: no `StateChanged` event; the state in `result` is unchanged.
            let (state, game_end) = self.adapter.game_end()?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    power_ranking: None,
                    game_end,
                    basket_validation: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if matches!(command, EngineCommand::GetDiploList) {
            // Read-only query: no `StateChanged` event; the state in `result` is unchanged.
            let (state, diplo_list) = self.adapter.diplo_list()?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: Some(diplo_list),
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if let EngineCommand::ValidateTradeBasketSides {
            mode,
            give_items,
            receive_items,
        } = &command
        {
            // Read-only query: no `StateChanged` event; the state in `result` is unchanged.
            let (state, basket_validation) =
                self.adapter
                    .validate_trade_basket_sides(*mode, give_items, receive_items)?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: Some(basket_validation),
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if matches!(command, EngineCommand::GetPowerRanking) {
            // Read-only query: no `StateChanged` event; the state in `result` is unchanged.
            let (state, power_ranking) = self.adapter.power_ranking()?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: Some(power_ranking),
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if matches!(
            command,
            EngineCommand::ToggleDevFogFull | EngineCommand::ToggleDevRevealAllLand
        ) {
            // Session-only switch (web `toggleDevFogFull` / `toggleDevRevealAllLand`): the state is unchanged and
            // no `StateChanged` is emitted; the flags travel in `fogToggle`.
            let requested_session_generation = require_session_generation(
                requested_session_generation,
                self.session_generation,
                "toggle_dev_fog",
            )?;
            let (state, fog_toggle) = self.adapter.toggle_dev_fog(&command)?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: Some(requested_session_generation),
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: Some(fog_toggle),
                },
                events: Vec::new(),
            });
        }
        if let EngineCommand::GetHumanResearch = &command {
            // Read-only query: no `StateChanged` event; the state in `result` is unchanged.
            let (state, research) = self.adapter.human_research()?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: Some(research),
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if let EngineCommand::GetTileYield { q, r } = &command {
            // Read-only query: no `StateChanged` event; the state in `result` is unchanged.
            let (state, tile_yield) = self.adapter.tile_yield(*q, *r)?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: Some(tile_yield),
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if let EngineCommand::GetNewGameCatalog {
            map_size_menu_label,
            start_epoch_id,
            world_type_menu_label,
            world_density_labels,
            city_states_count_raw,
            civ_matrix_civ_key,
            civ_start_epochs,
            civ_selected_epoch_id,
            civ_availability_batch,
            new_game_limits,
        } = command
        {
            if start_epoch_id.is_some() && map_size_menu_label.is_none() {
                return Err(BridgeError::engine_rejected(
                    "get_new_game_catalog: start_epoch_id requires map_size_menu_label",
                ));
            }
            if world_type_menu_label.is_some() != world_density_labels.is_some() {
                return Err(BridgeError::engine_rejected(
                    "get_new_game_catalog: world_type_menu_label and world_density_labels must be supplied together",
                ));
            }
            if civ_start_epochs.is_some() != civ_selected_epoch_id.is_some() {
                return Err(BridgeError::engine_rejected(
                    "get_new_game_catalog: civ_start_epochs and civ_selected_epoch_id must be supplied together",
                ));
            }
            if new_game_limits.is_some() && map_size_menu_label.is_none() {
                return Err(BridgeError::engine_rejected(
                    "get_new_game_catalog: new_game_limits requires map_size_menu_label",
                ));
            }
            let mut catalog = self.adapter.new_game_catalog()?;
            if let Some(map_size_menu_label) = map_size_menu_label {
                catalog.new_game_queries = Some(NewGameQueriesDto::for_map_size_menu_label(
                    map_size_menu_label.clone(),
                    start_epoch_id,
                    new_game_limits.as_ref(),
                )?);
            }
            if let (Some(world_type_menu_label), Some(world_density_labels)) =
                (world_type_menu_label, world_density_labels)
            {
                catalog.world_queries = Some(WorldQueriesDto::from_labels(
                    world_type_menu_label,
                    world_density_labels,
                ));
            }
            if let Some(raw) = city_states_count_raw {
                use civ_engine::domain::mapgen::params;
                catalog.city_states_count_clamped = Some(params::clamp_miasta_panstwa_count(
                    raw.as_f64().unwrap_or(f64::NAN),
                    false,
                ));
            }
            if let Some(civ_key) = civ_matrix_civ_key {
                use civ_engine::domain::civ_matrix::{load_civ_matrix, semantic};
                let context = semantic::SemanticContext::new(load_civ_matrix());
                let profile = semantic::build_civ_matrix_semantic_profile(&context, &civ_key);
                catalog.civ_matrix_profile = Some(
                    serde_json::to_value(CivMatrixProfileDto::from_canonical_profile(profile))
                        .map_err(|error| {
                            BridgeError::engine_rejected(format!(
                                "get_new_game_catalog: cannot serialize civ matrix profile: {error}"
                            ))
                        })?,
                );
            }
            if let (Some(start_epochs), Some(selected_epoch_id)) =
                (civ_start_epochs, civ_selected_epoch_id)
            {
                use civ_engine::domain::unit_epoch::{is_civ_available_at_game_epoch, CivEntryRow};
                let epoch_refs: Vec<&str> = start_epochs.iter().map(String::as_str).collect();
                catalog.civ_available_at_epoch = Some(is_civ_available_at_game_epoch(
                    CivEntryRow {
                        ikona_id: None,
                        epoka_wejscia: None,
                        epoki_startowe: Some(&epoch_refs),
                    },
                    &selected_epoch_id,
                ));
            }
            if let Some(queries) = civ_availability_batch {
                use civ_engine::domain::unit_epoch::{is_civ_available_at_game_epoch, CivEntryRow};
                catalog.civ_availability_batch = Some(
                    queries
                        .iter()
                        .map(|query| {
                            let epoch_refs: Vec<&str> =
                                query.start_epochs.iter().map(String::as_str).collect();
                            is_civ_available_at_game_epoch(
                                CivEntryRow {
                                    ikona_id: None,
                                    epoka_wejscia: None,
                                    epoki_startowe: Some(&epoch_refs),
                                },
                                &query.selected_epoch_id,
                            )
                        })
                        .collect(),
                );
            }
            // R-CLAUDE-KATALOG-PAYLOAD-A-20261220 (K1): the wizard reads the catalog, not the map tiles, so the
            // `state` of the catalog answer is light (`map.tiles` empty; width/height and the rest stay). The
            // contract (`result.kind == "state"`) is unchanged; other commands still return the full state.
            let mut state = self.adapter.execute(EngineCommand::GetState)?;
            state.map.tiles = Vec::new();
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: None,
                    new_game_catalog: Some(catalog),
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if matches!(command, EngineCommand::SaveGame) {
            // R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: saving does not change `EngineState`: no event.
            let (state, save) = self.adapter.save_game()?;
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: None,
                    save_game: Some(save),
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events: Vec::new(),
            });
        }
        if command.is_siege_battle() {
            // Start/Step/Skip/Abort/SetSpeed leave `EngineState` unchanged (the battle lives in the session, web map is
            // untouched until the scene result): no event. Finish applies the result: `StateChanged`.
            let (state, battle) = self.adapter.siege_battle(&command)?;
            let events = if matches!(command, EngineCommand::FinishSiegeBattle) {
                vec![BridgeEvent::StateChanged {
                    contract_version: CONTRACT_VERSION,
                    request_id: request_id.clone(),
                    state: state.clone(),
                    session_generation: self.session_generation,
                }]
            } else {
                Vec::new()
            };
            return Ok(BridgeDispatch {
                response: BridgeResponse {
                    contract_version: CONTRACT_VERSION,
                    request_id,
                    result: BridgeResult::State { state },
                    session_generation: self.session_generation,
                    siege_battle: Some(battle),
                    save_game: None,
                    new_game_catalog: None,
                    field_power: None,
                    tile_yield: None,
                    human_research: None,
                    unit_card: None,
                    city_panel: None,
                    turn_events: None,
                    diplo_list: None,
                    basket_validation: None,
                    power_ranking: None,
                    game_end: None,
                    field_battle: None,
                    fog_toggle: None,
                },
                events,
            });
        }
        let replaces_session = matches!(
            &command,
            EngineCommand::CreateSession { .. } | EngineCommand::LoadGame { .. }
        );
        // Reserve before the adapter mutates so exhaustion cannot produce a new game without an ID.
        // A rejected create/load may consume an unused process counter value, but leaves the active
        // session generation and game unchanged.
        let next_session_generation = if replaces_session {
            Some(allocate_session_generation()?)
        } else {
            None
        };
        let state = self.adapter.execute(command.clone())?;
        if let Some(next_session_generation) = next_session_generation {
            self.session_generation = Some(next_session_generation);
        }
        let field_battle = if matches!(command, EngineCommand::ResolveFieldBattle) {
            self.adapter.last_field_battle_outcome()
        } else {
            None
        };
        let response = BridgeResponse {
            contract_version: CONTRACT_VERSION,
            request_id: request_id.clone(),
            result: BridgeResult::State {
                state: state.clone(),
            },
            session_generation: self.session_generation,
            siege_battle: None,
            save_game: None,
            new_game_catalog: None,
            field_power: None,
            tile_yield: None,
            human_research: None,
            unit_card: None,
            city_panel: None,
            turn_events: None,
            diplo_list: None,
            basket_validation: None,
            power_ranking: None,
            game_end: game_end_answer(&state)?,
            field_battle,
            fog_toggle: None,
        };
        let events = if matches!(command, EngineCommand::GetState) {
            Vec::new()
        } else {
            vec![BridgeEvent::StateChanged {
                contract_version: CONTRACT_VERSION,
                request_id,
                state,
                session_generation: self.session_generation,
            }]
        };

        Ok(BridgeDispatch { response, events })
    }
}

fn require_session_generation(
    requested: Option<u64>,
    current: Option<u64>,
    command: &str,
) -> Result<u64, BridgeError> {
    let requested = requested.ok_or_else(|| {
        BridgeError::engine_rejected(format!("{command}: sessionGeneration is required"))
    })?;
    if current != Some(requested) {
        return Err(BridgeError::engine_rejected(format!(
            "{command}: stale or foreign sessionGeneration"
        )));
    }
    Ok(requested)
}

/// Adapter over the deterministic first-slice engine.
#[derive(Debug, Clone)]
pub struct CivEngineAdapter {
    game: PlayableGame,
    /// Fixture testowy: `CreateSession` buduje stara mape 8x5 (`fixture_session_map`) zamiast mapy
    /// z generatora. Domyslnie `false` (sciezka produkcyjna).
    fixture_map: bool,
    /// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: the result of the last `ResolveFieldBattle` (outside the state, outside the save).
    last_field_battle: Option<FieldBattleOutcome>,
}

impl Default for CivEngineAdapter {
    fn default() -> Self {
        Self {
            game: PlayableGame::new(StartGameParams::default())
                .expect("default playable scenario must be valid"),
            fixture_map: false,
            last_field_battle: None,
        }
    }
}

impl CivEngineAdapter {
    /// R-RUSTPORT-P6-K5LOOP-WIRING-B-Q1: adapter over an existing game (scenario or loaded game; the first
    /// slice `CreateSession` has no enemy city to storm).
    pub fn from_game(game: PlayableGame) -> Self {
        Self {
            game,
            fixture_map: false,
            last_field_battle: None,
        }
    }

    /// Adapter testowy z malym, znanym fixture 8x5 (domyslna sesja i kazde `CreateSession`) zamiast mapy
    /// z generatora - dla testow logiki ruchu / mgly / zapisu na jawnie zadanej siatce.
    pub fn with_fixture_map() -> Self {
        let params = StartGameParams::default();
        let plan = civ_engine::domain::playable_map_gen::fixture_session_map(
            &params.map_size,
            params.seed,
        );
        Self {
            game: PlayableGame::new_with_session_map(params, plan)
                .expect("fixture playable scenario must be valid"),
            fixture_map: true,
            last_field_battle: None,
        }
    }

    pub fn state(&self) -> &PlayableState {
        self.game.state()
    }

    /// R-CLAUDE-R3D-RUCH-SCIEZKA-20261223: the last executed `MoveUnit` segment (web `movePath` of
    /// `startAnimatedMove`, `main.ts:31542` @ `07d2fbd72`) for the map window move glide.
    pub fn last_player_move(&self) -> Option<&civ_engine::domain::playable::PlayerMoveRecord> {
        self.game.last_player_move()
    }

    /// R-RUSTPORT-P4-364-BRIDGE-LAYERS-R2: session fog state (exploration per seat), outside `EngineState`.
    pub fn fog_session(&self) -> &civ_engine::domain::playable::PlayableFogSession {
        self.game.fog_session()
    }
}

impl EnginePort for CivEngineAdapter {
    fn last_field_battle_outcome(&self) -> Option<FieldBattleOutcome> {
        self.last_field_battle.clone()
    }

    fn execute(&mut self, command: EngineCommand) -> Result<EngineState, BridgeError> {
        match command {
            EngineCommand::CreateSession { params } => {
                self.game = if self.fixture_map {
                    let plan = civ_engine::domain::playable_map_gen::fixture_session_map(
                        &params.map_size,
                        params.seed,
                    );
                    PlayableGame::new_with_session_map(params, plan)
                } else {
                    PlayableGame::new(params)
                }
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
            }
            EngineCommand::AddPlayer { id, name } => self
                .game
                .add_player(id, name)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::SelectUnit { unit_id } => self
                .game
                .select_unit(unit_id)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::ClearSelection => self.game.clear_selection(),
            EngineCommand::MoveUnit {
                unit_id,
                destination,
                attack_unit_id,
            } => self
                .game
                .move_unit_with_attack(unit_id, destination, attack_unit_id)
                .map_err(playable_rejected)?,
            EngineCommand::CancelPlannedMarch { unit_id, force } => self
                .game
                .cancel_planned_march(unit_id, force)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::DisbandUnit { unit_id } => self
                .game
                .disband_unit(unit_id)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::EnqueueCityProduction {
                city_id,
                item_kind,
                id,
            } => self
                .game
                .enqueue_city_production(city_id, item_kind, &id)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::RemoveCityProduction { city_id, index } => self
                .game
                .remove_city_production(city_id, index)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::PromoteCityProduction { city_id, index } => self
                .game
                .promote_city_production(city_id, index)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::SetCityProductionPaused { city_id, paused } => self
                .game
                .set_city_production_paused(city_id, paused)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::SetResearchTarget { tech_id } => self
                .game
                .set_research_target(&tech_id)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::EnqueueResearchTarget { tech_id } => self
                .game
                .enqueue_research_target(&tech_id)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::DequeueResearchTarget { tech_id } => self
                .game
                .dequeue_research_target(&tech_id)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::ReorderResearchPlan {
                from_index,
                to_index,
            } => self
                .game
                .reorder_research_plan(from_index, to_index)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::FoundFirstCity { position } => self
                .game
                .found_first_city(position)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::BuildImprovement { key, q, r } => self
                .game
                .build_improvement(&key, q, r)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::UndoImprovement { key, q, r } => self
                .game
                .undo_improvement(&key, q, r)
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::AdvanceTurn => self
                .game
                .advance_turn()
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::GetState => {}
            EngineCommand::GetNewGameCatalog { .. } => {
                return Err(BridgeError::internal(
                    "get_new_game_catalog must be handled as a read-only bridge query",
                ));
            }
            EngineCommand::GetRenderLayers { seat } => {
                self.render_layers(seat)?;
            }
            EngineCommand::GetFieldPower { unit_ids } => {
                self.field_power(&unit_ids)?;
            }
            EngineCommand::GetTileYield { q, r } => {
                self.tile_yield(q, r)?;
            }
            EngineCommand::GetHumanResearch => {
                self.human_research()?;
            }
            EngineCommand::GetUnitCard { unit_id } => {
                self.unit_card(unit_id)?;
            }
            EngineCommand::GetCityPanel { city_id } => {
                self.city_panel(city_id)?;
            }
            EngineCommand::GetTurnEvents => {
                self.turn_events()?;
            }
            EngineCommand::GetDiploList => {
                self.diplo_list()?;
            }
            EngineCommand::ValidateTradeBasketSides {
                mode,
                give_items,
                receive_items,
            } => {
                self.validate_trade_basket_sides(mode, &give_items, &receive_items)?;
            }
            EngineCommand::ToggleDevFogFull | EngineCommand::ToggleDevRevealAllLand => {
                // Answered by `handle` (with `fogToggle` and `sessionGeneration`) before `execute` is reached; a
                // direct call here would mutate the fog state without the answer, so it is rejected.
                return Err(BridgeError::engine_rejected(
                    "toggle_dev_fog: handled before execute",
                ));
            }
            EngineCommand::GetPowerRanking => {
                self.power_ranking()?;
            }
            EngineCommand::GetGameEnd => {
                self.game_end()?;
            }
            EngineCommand::GetRenderMap => {
                self.render_map()?;
            }
            EngineCommand::GetRenderFrame { seat, ui } => {
                self.render_frame(seat, ui)?;
            }
            EngineCommand::DeclareWar { declarer, target } => {
                self.game.declare_war(declarer, target)?;
            }
            EngineCommand::StartSiegeStorm { .. }
            | EngineCommand::StepSiegeBattle { .. }
            | EngineCommand::SkipSiegeBattle
            | EngineCommand::FinishSiegeBattle
            | EngineCommand::AbortSiegeBattle
            | EngineCommand::SetSiegeBattleSpeed { .. } => {
                return self.siege_battle(&command).map(|(state, _)| state);
            }
            EngineCommand::SaveGame => {
                return self.save_game().map(|(state, _)| state);
            }
            EngineCommand::ResolveFieldBattle => {
                let outcome = self
                    .game
                    .resolve_field_battle_auto()
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.last_field_battle = Some(outcome);
            }
            EngineCommand::CancelFieldBattle => self
                .game
                .cancel_field_battle()
                .map_err(|error| BridgeError::engine_rejected(error.to_string()))?,
            EngineCommand::LoadGame { save } => return self.load_game(&save),
        }

        Ok(self.game.state().clone())
    }

    fn save_game(&mut self) -> Result<(EngineState, String), BridgeError> {
        let save = save_game_text(&self.game)?;
        Ok((self.game.state().clone(), save))
    }

    fn load_game(&mut self, save: &str) -> Result<EngineState, BridgeError> {
        self.game = load_game_text(save)?;
        Ok(self.game.state().clone())
    }

    fn siege_battle(
        &mut self,
        command: &EngineCommand,
    ) -> Result<(EngineState, SiegeBattlePayload), BridgeError> {
        let battle = siege_battle_on_game(&mut self.game, command)?;
        Ok((self.game.state().clone(), battle))
    }

    fn field_power(
        &mut self,
        unit_ids: &[u64],
    ) -> Result<(EngineState, FieldPowerQueryDto), BridgeError> {
        let power = field_power_for_units(self.game.state(), unit_ids)?;
        Ok((self.game.state().clone(), power))
    }

    fn toggle_dev_fog(
        &mut self,
        command: &EngineCommand,
    ) -> Result<(EngineState, FogToggleDto), BridgeError> {
        match command {
            EngineCommand::ToggleDevFogFull => self.game.toggle_dev_fog_full(),
            EngineCommand::ToggleDevRevealAllLand => self.game.toggle_dev_reveal_all_land(),
            _ => {
                return Err(BridgeError::engine_rejected(
                    "toggle_dev_fog: not a fog switch command",
                ));
            }
        }
        let fog = self.game.fog_session();
        let toggle = FogToggleDto {
            fog_on: fog.fog_on,
            reveal_all_land: fog.reveal_all_land,
        };
        Ok((self.game.state().clone(), toggle))
    }

    fn unit_card(&mut self, unit_id: u64) -> Result<(EngineState, UnitCardDto), BridgeError> {
        let card = unit_card_for_unit(self.game.state(), self.game.fog_session(), unit_id)?;
        Ok((self.game.state().clone(), card))
    }

    fn city_panel(&mut self, city_id: u64) -> Result<(EngineState, CityPanelDto), BridgeError> {
        let panel = city_panel_for_seat(self.game.state(), self.game.fog_session(), city_id)?;
        Ok((self.game.state().clone(), panel))
    }

    fn turn_events(&mut self) -> Result<(EngineState, TurnEventsDto), BridgeError> {
        let dto = turn_events_for_state(self.game.state())?;
        Ok((self.game.state().clone(), dto))
    }

    fn diplo_list(&mut self) -> Result<(EngineState, DiploListDto), BridgeError> {
        let viewer = self.game.fog_session().active_seat;
        let dto = diplo_list_for_state(self.game.state(), viewer)?;
        Ok((self.game.state().clone(), dto))
    }

    fn validate_trade_basket_sides(
        &mut self,
        mode: BasketTradeMode,
        give_items: &[BasketItem],
        receive_items: &[BasketItem],
    ) -> Result<(EngineState, BasketSidesValidationDto), BridgeError> {
        let dto = basket_validation_for(mode, give_items, receive_items)?;
        Ok((self.game.state().clone(), dto))
    }

    fn power_ranking(&mut self) -> Result<(EngineState, PowerRankingDto), BridgeError> {
        let viewer = self.game.fog_session().active_seat;
        let dto = power_ranking_for_state(self.game.state(), viewer)?;
        Ok((self.game.state().clone(), dto))
    }

    fn game_end(&mut self) -> Result<(EngineState, Option<GameEndDto>), BridgeError> {
        let dto = game_end_answer(self.game.state())?;
        Ok((self.game.state().clone(), dto))
    }

    fn tile_yield(&mut self, q: i32, r: i32) -> Result<(EngineState, HexYieldDto), BridgeError> {
        let dto = tile_yield_for_hex(self.game.state(), q, r)?;
        Ok((self.game.state().clone(), dto))
    }

    fn human_research(
        &mut self,
    ) -> Result<
        (
            EngineState,
            civ_engine::domain::player_research::HumanResearchDto,
        ),
        BridgeError,
    > {
        let dto = human_research_for_game(&self.game)?;
        Ok((self.game.state().clone(), dto))
    }

    fn render_layers(&mut self, seat: Option<u64>) -> Result<RenderLayersPayload, BridgeError> {
        // D6-52 (r2, defence objection 7): the layers query does NOT refresh
        // contacts. Web drawing does not call `refreshFog`; contacts arise only at the moments listed below.
        // (move, founding and capture of a city, end of turn, load, start). See the report (round 2, objection 7).
        civ_engine::domain::dto_bridge::session_render_layers(&mut self.game, seat)
            .map_err(|error| BridgeError::engine_rejected(error.to_string()))
    }

    fn render_map(&mut self) -> Result<RenderMapPayload, BridgeError> {
        civ_engine::domain::render_frame::render_map(self.game.state())
            .map(RenderMapPayload)
            .map_err(|error| BridgeError::engine_rejected(error.to_string()))
    }

    fn render_frame(
        &mut self,
        seat: Option<u64>,
        ui: Option<RenderUiParams>,
    ) -> Result<RenderFramePayload, BridgeError> {
        let ui = ui.unwrap_or_default();
        // D6-52 (r2, defence objection 7): the frame does NOT refresh contacts
        // (as web: drawing does not call `refreshFog`). See the comment in `render_layers`.
        civ_engine::domain::render_frame::session_render_frame(&mut self.game, seat, &ui)
            .map(RenderFramePayload)
            .map_err(|error| BridgeError::engine_rejected(error.to_string()))
    }

    fn new_game_catalog(&mut self) -> Result<NewGameCatalogDto, BridgeError> {
        NewGameCatalogDto::from_embedded_sources()
    }
}

/// Deterministic adapter used by bridge contract tests and shell integration.
#[derive(Debug, Clone)]
pub struct MockEngineAdapter {
    state: EngineState,
    game: Option<PlayableGame>,
    calls: Vec<EngineCommand>,
}

impl Default for MockEngineAdapter {
    fn default() -> Self {
        Self {
            state: EngineState::empty(),
            game: None,
            calls: Vec::new(),
        }
    }
}

impl MockEngineAdapter {
    /// Mock whose session is the given game (the mock counterpart of [`CivEngineAdapter::from_game`]).
    pub fn from_game(game: PlayableGame) -> Self {
        Self {
            state: game.state().clone(),
            game: Some(game),
            calls: Vec::new(),
        }
    }

    pub fn calls(&self) -> &[EngineCommand] {
        &self.calls
    }

    pub fn state(&self) -> &EngineState {
        &self.state
    }
}

impl EnginePort for MockEngineAdapter {
    fn execute(&mut self, command: EngineCommand) -> Result<EngineState, BridgeError> {
        self.calls.push(command.clone());
        match command {
            EngineCommand::CreateSession { params } => {
                let game = PlayableGame::new(params)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
                self.game = Some(game);
            }
            EngineCommand::AddPlayer { id, name } => {
                if name.trim().is_empty() {
                    return Err(BridgeError::engine_rejected("player name cannot be empty"));
                }
                if self
                    .state
                    .players
                    .iter()
                    .any(|player| player.id.get() == id)
                {
                    return Err(BridgeError::engine_rejected(format!(
                        "player {id} already exists"
                    )));
                }
                // Fallible game call first: a rejected player must not leave a
                // trace in the mock state (the mock is compiled into production).
                if let Some(game) = &mut self.game {
                    game.add_player(id, name)
                        .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                    self.state = game.state().clone();
                } else {
                    self.state.players.push(PlayablePlayer {
                        id: civ_engine::domain::PlayerId::new(id),
                        name,
                        civilization: format!("player-{id}"),
                        is_human: false,
                    });
                }
            }
            EngineCommand::SelectUnit { unit_id } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before selecting a unit")
                })?;
                game.select_unit(unit_id)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::ClearSelection => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before clearing the selection")
                })?;
                game.clear_selection();
                self.state = game.state().clone();
            }
            EngineCommand::MoveUnit {
                unit_id,
                destination,
                attack_unit_id,
            } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before moving a unit")
                })?;
                game.move_unit_with_attack(unit_id, destination, attack_unit_id)
                    .map_err(playable_rejected)?;
                self.state = game.state().clone();
            }
            EngineCommand::CancelPlannedMarch { unit_id, force } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before cancelling a march")
                })?;
                game.cancel_planned_march(unit_id, force)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::DisbandUnit { unit_id } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before disbanding a unit")
                })?;
                game.disband_unit(unit_id)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::EnqueueCityProduction {
                city_id,
                item_kind,
                id,
            } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before queueing production")
                })?;
                game.enqueue_city_production(city_id, item_kind, &id)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::RemoveCityProduction { city_id, index } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before editing production")
                })?;
                game.remove_city_production(city_id, index)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::PromoteCityProduction { city_id, index } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before editing production")
                })?;
                game.promote_city_production(city_id, index)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::SetCityProductionPaused { city_id, paused } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before editing production")
                })?;
                game.set_city_production_paused(city_id, paused)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::SetResearchTarget { tech_id } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before choosing research")
                })?;
                game.set_research_target(&tech_id)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::EnqueueResearchTarget { tech_id } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before editing research")
                })?;
                game.enqueue_research_target(&tech_id)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::DequeueResearchTarget { tech_id } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before editing research")
                })?;
                game.dequeue_research_target(&tech_id)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::ReorderResearchPlan {
                from_index,
                to_index,
            } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before editing research")
                })?;
                game.reorder_research_plan(from_index, to_index)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::FoundFirstCity { position } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before founding the first city")
                })?;
                game.found_first_city(position)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::BuildImprovement { key, q, r } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before building an improvement")
                })?;
                game.build_improvement(&key, q, r)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::UndoImprovement { key, q, r } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before undoing an improvement")
                })?;
                game.undo_improvement(&key, q, r)
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::AdvanceTurn => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before advancing the turn")
                })?;
                game.advance_turn()
                    .map_err(|error| BridgeError::engine_rejected(error.to_string()))?;
                self.state = game.state().clone();
            }
            EngineCommand::GetState => {
                if let Some(game) = &self.game {
                    self.state = game.state().clone();
                }
            }
            EngineCommand::GetNewGameCatalog { .. } => {
                return Err(BridgeError::engine_rejected(
                    "get_new_game_catalog: mock adapter does not provide the Rust catalog",
                ));
            }
            // D6-52 (r2, defence objection 6): mock wired as in production
            // (`CivEngineAdapter`), ta sama odmowa z kodem maszynowym. Bez sesji odmowa jawna.
            EngineCommand::DeclareWar { declarer, target } => {
                let game = self.game.as_mut().ok_or_else(|| {
                    BridgeError::engine_rejected("create session before declaring war")
                })?;
                game.declare_war(declarer, target)?;
                self.state = game.state().clone();
            }
            EngineCommand::GetRenderLayers { seat } => {
                return self.render_layers(seat).map(|_| self.state.clone());
            }
            EngineCommand::GetFieldPower { unit_ids } => {
                return self.field_power(&unit_ids).map(|(state, _)| state);
            }
            EngineCommand::GetTileYield { q, r } => {
                return self.tile_yield(q, r).map(|(state, _)| state);
            }
            EngineCommand::GetHumanResearch => {
                return self.human_research().map(|(state, _)| state);
            }
            EngineCommand::GetUnitCard { unit_id } => {
                return self.unit_card(unit_id).map(|(state, _)| state);
            }
            EngineCommand::GetCityPanel { city_id } => {
                return self.city_panel(city_id).map(|(state, _)| state);
            }
            EngineCommand::GetGameEnd => {
                return self.game_end().map(|(state, _)| state);
            }
            EngineCommand::GetTurnEvents => {
                return self.turn_events().map(|(state, _)| state);
            }
            EngineCommand::GetDiploList => {
                return self.diplo_list().map(|(state, _)| state);
            }
            EngineCommand::ValidateTradeBasketSides {
                mode,
                give_items,
                receive_items,
            } => {
                return self
                    .validate_trade_basket_sides(mode, &give_items, &receive_items)
                    .map(|(state, _)| state);
            }
            EngineCommand::ToggleDevFogFull | EngineCommand::ToggleDevRevealAllLand => {
                return Err(BridgeError::engine_rejected(
                    "toggle_dev_fog: mock adapter has no fog session",
                ));
            }
            EngineCommand::GetPowerRanking => {
                return self.power_ranking().map(|(state, _)| state);
            }
            EngineCommand::GetRenderMap => {
                return self.render_map().map(|_| self.state.clone());
            }
            EngineCommand::GetRenderFrame { seat, ui } => {
                return self.render_frame(seat, ui).map(|_| self.state.clone());
            }
            EngineCommand::StartSiegeStorm { .. }
            | EngineCommand::StepSiegeBattle { .. }
            | EngineCommand::SkipSiegeBattle
            | EngineCommand::FinishSiegeBattle
            | EngineCommand::AbortSiegeBattle
            | EngineCommand::SetSiegeBattleSpeed { .. } => {
                return self.siege_battle_on_mock(&command).map(|(state, _)| state);
            }
            EngineCommand::SaveGame => {
                return self.save_game_on_mock().map(|(state, _)| state);
            }
            EngineCommand::ResolveFieldBattle | EngineCommand::CancelFieldBattle => {
                return Err(BridgeError::engine_rejected(
                    "field battle: mock adapter has no game session",
                ));
            }
            EngineCommand::LoadGame { save } => {
                let game = load_game_text(&save)?;
                self.state = game.state().clone();
                self.game = Some(game);
            }
        }

        Ok(self.state.clone())
    }

    fn field_power(
        &mut self,
        unit_ids: &[u64],
    ) -> Result<(EngineState, FieldPowerQueryDto), BridgeError> {
        self.calls.push(EngineCommand::GetFieldPower {
            unit_ids: unit_ids.to_vec(),
        });
        let game = self.game.as_ref().ok_or_else(|| {
            BridgeError::engine_rejected("get_field_power: mock adapter has no game session")
        })?;
        let power = field_power_for_units(game.state(), unit_ids)?;
        Ok((self.state.clone(), power))
    }

    fn unit_card(&mut self, unit_id: u64) -> Result<(EngineState, UnitCardDto), BridgeError> {
        self.calls.push(EngineCommand::GetUnitCard { unit_id });
        let game = self.game.as_ref().ok_or_else(|| {
            BridgeError::engine_rejected("get_unit_card: mock adapter has no game session")
        })?;
        let card = unit_card_for_unit(game.state(), game.fog_session(), unit_id)?;
        Ok((self.state.clone(), card))
    }

    fn city_panel(&mut self, city_id: u64) -> Result<(EngineState, CityPanelDto), BridgeError> {
        self.calls.push(EngineCommand::GetCityPanel { city_id });
        let game = self.game.as_ref().ok_or_else(|| {
            BridgeError::engine_rejected("get_city_panel: mock adapter has no game session")
        })?;
        let panel = city_panel_for_seat(game.state(), game.fog_session(), city_id)?;
        Ok((self.state.clone(), panel))
    }

    fn game_end(&mut self) -> Result<(EngineState, Option<GameEndDto>), BridgeError> {
        self.calls.push(EngineCommand::GetGameEnd);
        let game = self.game.as_ref().ok_or_else(|| {
            BridgeError::engine_rejected("get_game_end: mock adapter has no game session")
        })?;
        let dto = game_end_answer(game.state())?;
        Ok((self.state.clone(), dto))
    }

    fn turn_events(&mut self) -> Result<(EngineState, TurnEventsDto), BridgeError> {
        self.calls.push(EngineCommand::GetTurnEvents);
        let game = self.game.as_ref().ok_or_else(|| {
            BridgeError::engine_rejected("get_turn_events: mock adapter has no game session")
        })?;
        let dto = turn_events_for_state(game.state())?;
        Ok((self.state.clone(), dto))
    }

    fn diplo_list(&mut self) -> Result<(EngineState, DiploListDto), BridgeError> {
        self.calls.push(EngineCommand::GetDiploList);
        let game = self.game.as_ref().ok_or_else(|| {
            BridgeError::engine_rejected("get_diplo_list: mock adapter has no game session")
        })?;
        let viewer = game.fog_session().active_seat;
        let dto = diplo_list_for_state(game.state(), viewer)?;
        Ok((self.state.clone(), dto))
    }

    fn validate_trade_basket_sides(
        &mut self,
        mode: BasketTradeMode,
        give_items: &[BasketItem],
        receive_items: &[BasketItem],
    ) -> Result<(EngineState, BasketSidesValidationDto), BridgeError> {
        self.calls.push(EngineCommand::ValidateTradeBasketSides {
            mode,
            give_items: give_items.to_vec(),
            receive_items: receive_items.to_vec(),
        });
        let dto = basket_validation_for(mode, give_items, receive_items)?;
        Ok((self.state.clone(), dto))
    }

    fn power_ranking(&mut self) -> Result<(EngineState, PowerRankingDto), BridgeError> {
        self.calls.push(EngineCommand::GetPowerRanking);
        let game = self.game.as_ref().ok_or_else(|| {
            BridgeError::engine_rejected("get_power_ranking: mock adapter has no game session")
        })?;
        let viewer = game.fog_session().active_seat;
        let dto = power_ranking_for_state(game.state(), viewer)?;
        Ok((self.state.clone(), dto))
    }

    fn tile_yield(&mut self, q: i32, r: i32) -> Result<(EngineState, HexYieldDto), BridgeError> {
        self.calls.push(EngineCommand::GetTileYield { q, r });
        let game = self.game.as_ref().ok_or_else(|| {
            BridgeError::engine_rejected("get_tile_yield: mock adapter has no game session")
        })?;
        let dto = tile_yield_for_hex(game.state(), q, r)?;
        Ok((self.state.clone(), dto))
    }

    fn human_research(
        &mut self,
    ) -> Result<
        (
            EngineState,
            civ_engine::domain::player_research::HumanResearchDto,
        ),
        BridgeError,
    > {
        self.calls.push(EngineCommand::GetHumanResearch);
        let game = self.game.as_ref().ok_or_else(|| {
            BridgeError::engine_rejected("get_human_research: mock adapter has no game session")
        })?;
        let dto = human_research_for_game(game)?;
        Ok((self.state.clone(), dto))
    }

    fn siege_battle(
        &mut self,
        command: &EngineCommand,
    ) -> Result<(EngineState, SiegeBattlePayload), BridgeError> {
        self.calls.push(command.clone());
        self.siege_battle_on_mock(command)
    }

    fn save_game(&mut self) -> Result<(EngineState, String), BridgeError> {
        self.calls.push(EngineCommand::SaveGame);
        self.save_game_on_mock()
    }

    fn load_game(&mut self, save: &str) -> Result<EngineState, BridgeError> {
        self.execute(EngineCommand::LoadGame {
            save: save.to_owned(),
        })
    }
}

impl MockEngineAdapter {
    /// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: save of the mock session (no session = rejected).
    fn save_game_on_mock(&mut self) -> Result<(EngineState, String), BridgeError> {
        let game = self
            .game
            .as_ref()
            .ok_or_else(|| BridgeError::engine_rejected("create session before saving the game"))?;
        let save = save_game_text(game)?;
        self.state = game.state().clone();
        Ok((self.state.clone(), save))
    }

    fn siege_battle_on_mock(
        &mut self,
        command: &EngineCommand,
    ) -> Result<(EngineState, SiegeBattlePayload), BridgeError> {
        let game = self
            .game
            .as_mut()
            .ok_or_else(|| BridgeError::engine_rejected("create session before a siege battle"))?;
        let battle = siege_battle_on_game(game, command)?;
        self.state = game.state().clone();
        Ok((self.state.clone(), battle))
    }
}

#[cfg(test)]
mod add_player_atomicity_tests {
    use super::*;

    #[test]
    fn add_player_leaves_mock_state_untouched_when_the_game_rejects_it() {
        let mut adapter = MockEngineAdapter::default();
        adapter
            .execute(EngineCommand::CreateSession {
                params: StartGameParams::default(),
            })
            .expect("session starts");
        adapter
            .execute(EngineCommand::AddPlayer {
                id: 77,
                name: "Alpha".to_owned(),
            })
            .expect("first add succeeds");
        // Make the mock mirror drift: the game still holds player 77, the mock does not.
        adapter.state.players.retain(|player| player.id.get() != 77);
        let before = adapter.state.players.clone();

        let error = adapter
            .execute(EngineCommand::AddPlayer {
                id: 77,
                name: "Beta".to_owned(),
            })
            .expect_err("the game rejects the duplicate id");
        assert_eq!(error.code, BridgeErrorCode::EngineRejected);
        assert_eq!(
            adapter.state.players, before,
            "a rejected AddPlayer must not leave a player in the mock state"
        );
    }
}

#[cfg(test)]
mod new_game_catalog_bridge_tests {
    use super::*;

    #[test]
    fn get_new_game_catalog_returns_rust_sources_without_mutating_or_emitting() {
        let adapter = CivEngineAdapter::default();
        let before = adapter.state().clone();
        let mut bridge = EngineBridge::new(adapter);
        let dispatch = bridge
            .handle(BridgeRequest::new(
                "catalog-read",
                EngineCommand::GetNewGameCatalog {
                    map_size_menu_label: None,
                    start_epoch_id: None,
                    world_type_menu_label: None,
                    world_density_labels: None,
                    city_states_count_raw: None,
                    civ_matrix_civ_key: None,
                    civ_start_epochs: None,
                    civ_selected_epoch_id: None,
                    civ_availability_batch: None,
                    new_game_limits: None,
                },
            ))
            .expect("embedded Rust wizard catalog is complete");

        let response_json = serde_json::to_value(&dispatch.response).expect("response serializes");
        assert!(
            dispatch.events.is_empty(),
            "catalog reads emit no game event"
        );
        assert_eq!(
            bridge.adapter().state(),
            &before,
            "catalog reads do not mutate the game"
        );
        let Some(catalog) = dispatch.response.new_game_catalog else {
            panic!("catalog query returns the newGameCatalog payload");
        };
        assert!(matches!(
            dispatch.response.result,
            BridgeResult::State { .. }
        ));
        assert!(!catalog.civs["cywilizacje"].as_array().unwrap().is_empty());
        assert!(!catalog.city_names_pools.as_object().unwrap().is_empty());
        assert!(catalog.e_start_params["defaulty"].is_object());
        assert!(catalog.ui_params["nowa_gra"].is_object());
        assert_eq!(response_json["requestId"], "catalog-read");
        assert_eq!(response_json["result"]["kind"], "state");
        assert!(response_json["newGameCatalog"]
            .get("newGameQueries")
            .is_none());
        assert!(response_json["newGameCatalog"]
            .get("worldQueries")
            .is_none());
        assert!(response_json["newGameCatalog"]
            .get("cityStatesCountClamped")
            .is_none());
        assert!(response_json["newGameCatalog"]
            .get("civMatrixProfile")
            .is_none());
        assert!(response_json["newGameCatalog"]
            .get("civAvailableAtEpoch")
            .is_none());
        assert_eq!(
            response_json["newGameCatalog"]["civs"]["cywilizacje"]
                .as_array()
                .unwrap()
                .len(),
            catalog.civs["cywilizacje"].as_array().unwrap().len()
        );
    }

    #[test]
    fn get_new_game_catalog_returns_the_five_canonical_new_game_constants() {
        use civ_engine::domain::mapgen::params;

        let mut bridge = EngineBridge::new(CivEngineAdapter::default());
        let dispatch = bridge
            .handle(BridgeRequest::new(
                "catalog-constants",
                EngineCommand::GetNewGameCatalog {
                    map_size_menu_label: None,
                    start_epoch_id: None,
                    world_type_menu_label: None,
                    world_density_labels: None,
                    city_states_count_raw: None,
                    civ_matrix_civ_key: None,
                    civ_start_epochs: None,
                    civ_selected_epoch_id: None,
                    civ_availability_batch: None,
                    new_game_limits: None,
                },
            ))
            .expect("embedded Rust wizard catalog is complete");
        let response_json = serde_json::to_value(&dispatch.response).expect("response serializes");
        let constants = &response_json["newGameCatalog"]["constants"];

        assert_eq!(
            constants["newGameDefaultPlayerCivId"],
            params::default_player_civ_id()
        );
        assert_eq!(
            constants["newGameDefaultStartEpochId"],
            params::default_start_epoch_id()
        );
        assert_eq!(
            constants["newGameDefaultRenderQuality"],
            params::default_render_quality().key()
        );
        assert_eq!(
            constants["maxTypyCywilizacjiMenu"],
            params::max_typy_cywilizacji_menu()
        );
        assert_eq!(
            constants["landFractionPercentOpts"],
            serde_json::to_value(params::land_fraction_percent_opts())
                .expect("land fraction options serialize")
        );
    }

    #[test]
    fn incomplete_catalog_source_is_an_explicit_error() {
        let error = NewGameCatalogDto::from_sources("{}", "{}", "{}", "{}")
            .expect_err("incomplete source documents must not become an empty catalog");

        assert_eq!(error.code, BridgeErrorCode::EngineRejected);
        assert!(error
            .message
            .starts_with("new_game_catalog: invalid civs.json:"));
    }

    #[test]
    fn catalog_source_with_missing_civilization_pool_is_an_explicit_error() {
        use civ_engine::data::civilizations::CIVS_JSON;

        let error = NewGameCatalogDto::from_sources(
            CIVS_JSON,
            r#"{"grecy":{"nazwa_pl":"Grecy","miasta_cywilizacji":["Ateny"]}}"#,
            include_str!("../data/e-start-params.json"),
            include_str!("../data/ui-params.json"),
        )
        .expect_err("every civilization needs its source city-name pool");

        assert!(error
            .message
            .starts_with("new_game_catalog: city-names-pools.json is missing civilization keys:"));
    }
}

#[cfg(test)]
mod field_power_scaling_tests {
    use super::*;

    /// Vectors computed by hand from web `fieldPower` (`unit-power.ts:113` @ `07d2fbd72`) of the start Wojownik
    /// (meleeAttack 4, weaponDamage 4, piercing 1, chargeBonus 2/2, melee defence 4, armor 2, health 22/2) with
    /// `combatPowerFullDisplayDefFor` scaling (`main.ts:33936-33962`): veteran fraction on all seven fields, then
    /// the AI difficulty multiplier on meleeAttack/meleeDefence/missileAttack only; totals use the unrounded sum.
    fn power_of(state: &EngineState, id: u64) -> (f64, f64, f64) {
        let q = field_power_for_units(state, &[id]).expect("field power");
        let p = &q.units[0].power;
        (p.attack, p.defense, p.total)
    }

    fn base_state() -> (EngineState, u64) {
        let adapter = CivEngineAdapter::with_fixture_map();
        let state = adapter.state().clone();
        let id = state.units[0].id.get();
        (state, id)
    }

    #[test]
    fn veteran_scaling_and_ai_difficulty_multiplier_match_web_vectors() {
        let (mut state, id) = base_state();
        assert_eq!(power_of(&state, id), (10.0, 17.0, 27.0), "human, no stars");

        // 3 battles = 3 stars = +20% on attack/defence/weapon/piercing/charge/health (armor untouched):
        // attack 4.8+4.8+1.2+1.2 = 12.0, defense 4.8+2+13.2 = 20.0.
        state.economy.units.entry(id).or_default().battles_survived = Some(3.0);
        assert_eq!(power_of(&state, id), (12.0, 20.0, 32.0), "human veteran");

        // AI owner (id != human 1): difficulty multiplier on meleeAttack/meleeDefence only.
        state.units[0].owner_id = civ_engine::domain::PlayerId::new(2);
        // Hard = +5%: attack 4.8*1.05+4.8+1.2+1.2 = 12.24, defense 4.8*1.05+2+13.2 = 20.24, total 32.48.
        state.params.difficulty = "hard".to_owned();
        assert_eq!(power_of(&state, id), (12.2, 20.2, 32.5), "AI hard veteran");
        // Easy = -5%: attack 4.8*0.95+7.2 = 11.76, defense 4.8*0.95+15.2 = 19.76, total 31.52.
        state.params.difficulty = "easy".to_owned();
        assert_eq!(power_of(&state, id), (11.8, 19.8, 31.5), "AI easy veteran");
        // Normal = +0%.
        state.params.difficulty = "normal".to_owned();
        assert_eq!(
            power_of(&state, id),
            (12.0, 20.0, 32.0),
            "AI normal veteran"
        );

        // No veteran: hard AI Wojownik: attack 4.2+6 = 10.2, defense 4.2+2+11 = 17.2, total 27.4.
        state.economy.units.entry(id).or_default().battles_survived = None;
        state.params.difficulty = "hard".to_owned();
        assert_eq!(power_of(&state, id), (10.2, 17.2, 27.4), "AI hard rookie");

        state.params.difficulty = "bogus".to_owned();
        assert!(field_power_for_units(&state, &[id]).is_err());
    }
}

/// R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223: the unit card answer on a real session (`CivEngineAdapter`).
#[cfg(test)]
mod unit_card_bridge_tests {
    use super::*;
    use civ_engine::domain::playable::PlayableFogSession;
    use civ_view_model::{UnitCardBadgesDto, GAP_PANCERZ_BONUS_PROC};

    fn start_unit(state: &EngineState) -> u64 {
        state.units[0].id.get()
    }

    /// The card of `state` as the adapter's session sees it (its fog session, read-only).
    fn card_of(
        state: &EngineState,
        adapter: &CivEngineAdapter,
        id: u64,
    ) -> Result<UnitCardDto, BridgeError> {
        unit_card_for_unit(state, adapter.fog_session(), id)
    }

    /// A map tile that the active seat does not see (the fog rule of the engine, the same call the gate uses).
    fn hidden_tile_for_active_seat(state: &EngineState, fog: &PlayableFogSession) -> PositionDto {
        use civ_engine::domain::playable_movement::{klucz_of, ruch_mapa_from_state};
        use civ_engine::domain::terrain::visibility::fog_view::current_visible;
        let map = ruch_mapa_from_state(state);
        let visible = current_visible(
            state,
            &map,
            &civ_engine::domain::dto_bridge::fog_inputs_of(fog, fog.active_seat),
        );
        state
            .map
            .tiles
            .iter()
            .map(|t| t.position)
            .find(|p| !visible.contains(&klucz_of(*p)))
            .expect("fixture map has a hex outside the seat's sight")
    }

    /// A map tile that the active seat sees (the start hex of its sight, the same call the gate uses).
    fn visible_tile_for_active_seat(state: &EngineState, fog: &PlayableFogSession) -> PositionDto {
        use civ_engine::domain::playable_movement::{klucz_of, ruch_mapa_from_state};
        use civ_engine::domain::terrain::visibility::fog_view::current_visible;
        let map = ruch_mapa_from_state(state);
        let visible = current_visible(
            state,
            &map,
            &civ_engine::domain::dto_bridge::fog_inputs_of(fog, fog.active_seat),
        );
        state
            .map
            .tiles
            .iter()
            .map(|t| t.position)
            .find(|p| visible.contains(&klucz_of(*p)))
            .expect("fixture map has a hex inside the seat's sight")
    }

    /// The start Wojownik of the fixture map without progress: the web card (`unitCardCombatDisplay` of the pin, the
    /// vector "bez-premii" of `engine/tests/unit_card_web_vectors.rs`). Only the armour progress is a gap.
    #[test]
    fn start_unit_card_is_the_web_card_of_a_plain_wojownik() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let state = adapter.state().clone();
        let id = start_unit(&state);
        let card = card_of(&state, &adapter, id).expect("card");
        assert_eq!(card.unit_type, "Wojownik");
        assert_eq!(card.combat.atak_base, 4.0);
        assert_eq!(card.combat.atak_effective, 4.0);
        assert_eq!(card.combat.hp_max_effective, 22.0);
        assert_eq!(card.combat.weapon_damage_effective, 4.0);
        assert_eq!(card.combat.ranged_damage_mult, 1.0);
        assert_eq!(
            card.vitals.hp, card.vitals.hp_max,
            "no hp field: full health"
        );
        assert_eq!(
            card.vitals.rng, 0.0,
            "web zasieg: no Zasięg key in units.json"
        );
        assert_eq!(
            card.badges,
            UnitCardBadgesDto {
                soft_path: 0,
                armor_path: 0,
                veteran_stars: 0
            }
        );
        assert_eq!(card.gaps, vec![GAP_PANCERZ_BONUS_PROC.to_owned()]);
    }

    /// Persisted progress feeds the card like the web vector "budynki+weteran" (parametry 20, battlesSurvived 2).
    #[test]
    fn persisted_progress_changes_the_card_like_the_web_vector() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let mut state = adapter.state().clone();
        let id = start_unit(&state);
        let entry = state.economy.units.entry(id).or_default();
        entry.parametry_bonus_proc = Some(20.0);
        entry.battles_survived = Some(2.0);
        let card = card_of(&state, &adapter, id).expect("card");
        assert_eq!(card.combat.atak_effective, 5.4);
        assert_eq!(card.combat.hp_max_effective, 29.7);
        assert_eq!(card.combat.weapon_damage_effective, 4.6, "veteran only");
        assert_eq!(card.combat.piercing_effective, 1.2, "veteran only");
        assert_eq!(card.combat.charge_bonus_effective, 2.7);
        assert_eq!(card.badges.veteran_stars, 2);
    }

    /// `hp` is clamped to `[0, hpMaxEffective]`, as `syncRuntimeUnitHpState` does on the web.
    #[test]
    fn hp_is_clamped_to_the_effective_maximum() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let mut state = adapter.state().clone();
        let id = start_unit(&state);
        for (stored, expected) in [(Some(9999.0), 22.0), (Some(-3.0), 0.0), (Some(10.0), 10.0)] {
            state.economy.units.entry(id).or_default().hp = stored;
            let card = card_of(&state, &adapter, id).expect("card");
            assert_eq!(card.vitals.hp, expected, "stored hp {stored:?}");
        }
    }

    /// A foreign unit on a hex the active seat does not see is rejected with the SAME answer as an unknown id, so the
    /// rejection does not reveal that the hidden unit exists (web: a hidden unit has no token, `unitsVisibleOnMap`).
    /// This is the owner decision of 2026-12-23 (karta obcej jednostki tylko wtedy, gdy jest widoczna): a conscious
    /// deviation from the web click path (see the doc of `unit_card_for_unit`), not a parity claim.
    #[test]
    fn hidden_foreign_and_unknown_units_get_the_same_rejection() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let fog = adapter.fog_session().clone();
        let mut state = adapter.state().clone();
        let id = start_unit(&state);
        // The SAME id, but no such unit in the state: the answer echoes the requested id, so only the id is equal.
        let mut without = state.clone();
        without.units.remove(0);
        let unknown = card_of(&without, &adapter, id).expect_err("unknown id");
        assert!(
            unknown.to_string().contains("is not available"),
            "{unknown}"
        );

        state.units[0].owner_id = civ_engine::domain::PlayerId::new(2);
        state.units[0].position = hidden_tile_for_active_seat(&state, &fog);
        let hidden = card_of(&state, &adapter, id).expect_err("hidden foreign unit");
        assert_eq!(
            hidden.to_string(),
            unknown.to_string(),
            "same answer as unknown"
        );
    }

    /// A unit without a map entry is in no visible hex: a foreign one is hidden with fog on and gets the same rejection
    /// as an unknown id. The same unit of the active seat is still answered (`units_visible_on_map` keeps the owner's
    /// units), and with fog off a foreign one is answered (web `units`).
    #[test]
    fn unit_without_a_map_entry_is_hidden_with_fog_when_foreign() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let fog = adapter.fog_session().clone();
        assert!(fog.fog_on, "fixture fog is on");
        let mut state = adapter.state().clone();
        let id = start_unit(&state);
        let mut without = state.clone();
        without.units.remove(0);
        let unknown = card_of(&without, &adapter, id).expect_err("unknown id");

        state.units[0].position = PositionDto::new(9_000, 9_000);
        state.units[0].owner_id = civ_engine::domain::PlayerId::new(2);
        let foreign = card_of(&state, &adapter, id).expect_err("foreign unit off the map");
        assert_eq!(
            foreign.to_string(),
            unknown.to_string(),
            "same answer as unknown"
        );

        state.units[0].owner_id = fog.active_seat;
        assert!(
            card_of(&state, &adapter, id).is_ok(),
            "own unit is answered off the map"
        );

        let mut fog_off = fog.clone();
        fog_off.fog_on = false;
        state.units[0].owner_id = civ_engine::domain::PlayerId::new(2);
        assert!(
            unit_card_for_unit(&state, &fog_off, id).is_ok(),
            "fog off: every unit is answered"
        );
    }

    /// A foreign unit on a hex the active seat sees is answered like the web card (`unitsVisibleOnMap` shows it).
    #[test]
    fn visible_foreign_unit_gets_its_card() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let fog = adapter.fog_session().clone();
        let mut state = adapter.state().clone();
        let id = start_unit(&state);
        state.units[0].owner_id = civ_engine::domain::PlayerId::new(2);
        state.units[0].position = visible_tile_for_active_seat(&state, &fog);
        let card = card_of(&state, &adapter, id).expect("visible foreign unit");
        assert_eq!(card.unit_type, "Wojownik");
        assert_eq!(card.combat.atak_base, 4.0);
    }

    /// With fog off every unit is shown (web `fogOn ? visibleUnitsList(...) : units`), so a hidden foreign unit is answered.
    #[test]
    fn fog_off_answers_a_foreign_unit_like_the_web_unit_list() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let mut fog = adapter.fog_session().clone();
        fog.fog_on = false;
        let mut state = adapter.state().clone();
        let id = start_unit(&state);
        state.units[0].owner_id = civ_engine::domain::PlayerId::new(2);
        state.units[0].position =
            hidden_tile_for_active_seat(&state, &adapter.fog_session().clone());
        assert!(unit_card_for_unit(&state, &fog, id).is_ok());
    }

    /// The owner of a card is the ACTIVE human seat (web `isMe`/`ME()`), not the id 1. With seat 2 active, a unit of seat 2
    /// on a hex that seat 2 does not see is its own card; the same unit is hidden to seat 1.
    #[test]
    fn owner_of_the_card_is_the_active_human_seat() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let fog_seat1 = adapter.fog_session().clone();
        let mut fog_seat2 = fog_seat1.clone();
        fog_seat2.active_seat = civ_engine::domain::PlayerId::new(2);
        let mut state = adapter.state().clone();
        let id = start_unit(&state);
        state.units[0].owner_id = civ_engine::domain::PlayerId::new(2);
        state.units[0].position = hidden_tile_for_active_seat(&state, &fog_seat1);

        assert!(
            unit_card_for_unit(&state, &fog_seat2, id).is_ok(),
            "seat 2 owns the unit"
        );
        let as_seat1 =
            unit_card_for_unit(&state, &fog_seat1, id).expect_err("seat 1 does not own it");
        assert!(
            as_seat1.to_string().contains("is not available"),
            "{as_seat1}"
        );
    }

    /// Wire kind and field names of the command and the answer (camelCase, like the front types).
    #[test]
    fn get_unit_card_wire_shape() {
        let command: EngineCommand =
            serde_json::from_str(r#"{"kind":"get_unit_card","unit_id":7}"#).expect("wire");
        assert_eq!(command, EngineCommand::GetUnitCard { unit_id: 7 });

        let adapter = CivEngineAdapter::with_fixture_map();
        let state = adapter.state().clone();
        let id = start_unit(&state);
        let card = card_of(&state, &adapter, id).expect("card");
        let v = serde_json::to_value(&card).expect("json");
        assert_eq!(v["unitId"], serde_json::json!(id));
        assert_eq!(v["unitType"], "Wojownik");
        assert!(v["combat"]["hpMaxEffective"].is_number());
        assert!(v["combat"]["weaponDamageEffective"].is_number());
        assert!(v["combat"]["rangedDamageMult"].is_number());
        assert_eq!(v["vitals"]["mov"], v["vitals"]["ruchMax"]);
        assert!(v["badges"]["armorPath"].is_number());
        assert_eq!(v["gaps"], serde_json::json!(["pancerzBonusProc"]));
    }
}

#[cfg(test)]
mod session_generation_tests {
    use super::*;

    #[test]
    fn generations_increase_by_one_from_the_stored_value() {
        let counter = AtomicU64::new(1);

        assert_eq!(next_session_generation(&counter), Ok(1));
        assert_eq!(next_session_generation(&counter), Ok(2));
        assert_eq!(next_session_generation(&counter), Ok(3));
        assert_eq!(counter.load(Ordering::Relaxed), 4);
    }

    #[test]
    fn last_representable_generation_is_handed_out_once() {
        let counter = AtomicU64::new(u64::MAX - 1);

        assert_eq!(next_session_generation(&counter), Ok(u64::MAX - 1));
        assert_eq!(counter.load(Ordering::Relaxed), u64::MAX);
    }

    #[test]
    fn exhausted_counter_reports_an_error_and_does_not_wrap() {
        let counter = AtomicU64::new(u64::MAX);

        let error = next_session_generation(&counter).expect_err("counter is exhausted");
        assert_eq!(
            error,
            BridgeError::internal("session generation counter is exhausted")
        );
        assert!(next_session_generation(&counter).is_err());
        assert_eq!(counter.load(Ordering::Relaxed), u64::MAX);
    }
}

/// R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: tests of the city panel answer through the bridge builder
/// [`city_panel_for_seat`] on the fixture session (the same fixture as the unit card tests).
#[cfg(test)]
mod city_panel_bridge_tests {
    use super::*;
    use civ_engine::domain::playable::PlayableFogSession;
    use civ_engine::domain::terrain::city_range_for_population;
    use civ_view_model::{
        GAP_BUDYNKI_BUDOWA, GAP_KOLEJKA_PRODUKCJI, GAP_KULTURA, GAP_PLONY_BILANS,
        GAP_POPULACJA_W_TURZE, GAP_RELIGIA, GAP_ZYWNOSC_WZROST,
    };

    /// The panel of `state` as the adapter's session sees it (its fog session, read-only).
    fn panel_of(
        state: &EngineState,
        adapter: &CivEngineAdapter,
        id: u64,
    ) -> Result<CityPanelDto, BridgeError> {
        city_panel_for_seat(state, adapter.fog_session(), id)
    }

    /// The fixture city, owned by the active seat (the fixture gives it to the seat; the test does not rely on it).
    fn own_city(state: &mut EngineState, fog: &PlayableFogSession) -> u64 {
        state.cities[0].owner_id = fog.active_seat;
        state.cities[0].id.get()
    }

    /// The panel carries the engine's own values: identity, population, the range of
    /// `city_range_for_population`, and the buildings in the order of the state.
    #[test]
    fn own_city_panel_carries_identity_population_range_and_buildings() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let fog = adapter.fog_session().clone();
        let mut state = adapter.state().clone();
        let id = own_city(&mut state, &fog);
        state.cities[0].population = 4;
        state
            .stores
            .buildings_by_city
            .insert(id, vec!["koszary".to_owned(), "mur".to_owned()]);
        let panel = panel_of(&state, &adapter, id).expect("own city");
        assert_eq!(panel.city_id.get(), id);
        assert_eq!(panel.owner_id.get(), fog.active_seat.get());
        assert_eq!(panel.name, state.cities[0].name);
        assert_eq!(panel.hex.q, i32::from(state.cities[0].position.x()));
        assert_eq!(panel.hex.r, i32::from(state.cities[0].position.y()));
        assert_eq!(panel.population, 4.0);
        assert_eq!(panel.range_radius, city_range_for_population(4.0));
        assert_eq!(panel.range_radius, 5.0, "web cityRangeForPopulation(4) = 5");
        assert_eq!(panel.built_building_ids, vec!["koszary", "mur"]);
    }

    /// A city without an entry in `buildings_by_city` has no buildings: the web `cityBuilt.get(id) ?? []` is an empty list,
    /// not a gap, so the answer is an empty list.
    #[test]
    fn city_without_building_entry_has_an_empty_list() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let fog = adapter.fog_session().clone();
        let mut state = adapter.state().clone();
        let id = own_city(&mut state, &fog);
        state.stores.buildings_by_city.remove(&id);
        let panel = panel_of(&state, &adapter, id).expect("own city");
        assert!(panel.built_building_ids.is_empty());
    }

    /// Web vectors of the garrison count (`city_panel_gen_web_vectors.mjs`, field `garrison`): `unitsOnCityHexForLaw`
    /// (`armyMerge.ts:1207`, the web `gCount`, `cityPanel.ts:3490`, użycie `:3495`) run on these units. Row: (case, city q, city r,
    /// city owner, units (owner, q, r, oblegaCityId), web count). Generated from the web code, not typed by hand.
    /// One unit of a garrison vector: (owner id, q, r, `oblegaCityId`; `Some("")` is falsy as on the web).
    type GarrisonUnit = (u64, u16, u16, Option<&'static str>);
    /// One garrison vector: (case, city q, city r, city owner, units, web count).
    type GarrisonCase = (&'static str, u16, u16, u64, &'static [GarrisonUnit], u32);
    const WEB_GARRISON: &[GarrisonCase] = &[
        (
            "wlasne-miasto-z-oblegajacym",
            3,
            4,
            1,
            &[
                (1, 3, 4, None),
                (1, 3, 4, None),
                (1, 3, 4, Some("c9")),
                (2, 3, 4, None),
                (1, 3, 5, None),
            ],
            2,
        ),
        (
            "miasto-drugiego-wlasciciela",
            10,
            2,
            2,
            &[
                (2, 10, 2, None),
                (2, 10, 2, None),
                (2, 10, 2, None),
                (2, 10, 2, Some("c4")),
                (1, 10, 2, None),
            ],
            3,
        ),
        (
            "pusty-heks",
            0,
            0,
            1,
            &[(1, 1, 0, None), (2, 0, 0, None)],
            0,
        ),
        (
            "pusty-napis-i-brak-oblegania",
            7,
            9,
            1,
            &[(1, 7, 9, Some("")), (1, 7, 9, None)],
            2,
        ),
    ];

    /// The garrison count equals the web count on every vector. The state is rebuilt from the vector: the city on its
    /// hex with its owner, the units with their owners and positions, and the besieging ones (non-empty
    /// `oblegaCityId`, web `!u.oblegaCityId`) in `oblega_city_by_unit`.
    #[test]
    fn garrison_count_matches_the_web_vectors() {
        let adapter = CivEngineAdapter::with_fixture_map();
        for &(name, city_q, city_r, owner, units, web) in WEB_GARRISON {
            let mut state = adapter.state().clone();
            let template = state.units[0].clone();
            state.cities[0].position = PositionDto::new(city_q, city_r);
            state.cities[0].owner_id = civ_engine::domain::PlayerId::new(owner);
            let city_id = state.cities[0].id;
            state.units.clear();
            state.oblega_city_by_unit.clear();
            for (index, &(unit_owner, q, r, oblega)) in units.iter().enumerate() {
                let mut unit = template.clone();
                unit.id = civ_engine::domain::UnitId::new(
                    1000 + u64::try_from(index).expect("small index"),
                );
                unit.owner_id = civ_engine::domain::PlayerId::new(unit_owner);
                unit.position = PositionDto::new(q, r);
                if oblega.is_some_and(|city| !city.is_empty()) {
                    state.oblega_city_by_unit.insert(unit.id, city_id);
                }
                state.units.push(unit);
            }
            let panel = civ_engine::domain::city_panel::city_panel_dto(&state, city_id.get())
                .expect("the vector city is in the state");
            assert_eq!(panel.garrison_count, f64::from(web), "case {name}");
        }
    }

    /// Through the bridge: an own unit on the city hex is counted; a foreign unit on that hex and an own unit on
    /// another hex are not.
    #[test]
    fn panel_garrison_counts_only_own_units_on_the_city_hex() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let fog = adapter.fog_session().clone();
        let mut state = adapter.state().clone();
        let id = own_city(&mut state, &fog);
        let city_position = state.cities[0].position;
        let other_hex = PositionDto::new(city_position.x() + 1, city_position.y());
        let mut own_on_city = state.units[0].clone();
        own_on_city.owner_id = fog.active_seat;
        own_on_city.position = city_position;
        let mut foreign_on_city = own_on_city.clone();
        foreign_on_city.id = civ_engine::domain::UnitId::new(own_on_city.id.get() + 1);
        foreign_on_city.owner_id = civ_engine::domain::PlayerId::new(2);
        let mut own_elsewhere = own_on_city.clone();
        own_elsewhere.id = civ_engine::domain::UnitId::new(own_on_city.id.get() + 2);
        own_elsewhere.position = other_hex;
        state.units = vec![own_on_city, foreign_on_city, own_elsewhere];
        let panel = panel_of(&state, &adapter, id).expect("own city");
        assert_eq!(panel.garrison_count, 1.0);
    }

    /// The gaps are exactly the seven named fields the state does not carry; none of them is a value.
    #[test]
    fn panel_names_every_field_the_state_does_not_carry() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let fog = adapter.fog_session().clone();
        let mut state = adapter.state().clone();
        let id = own_city(&mut state, &fog);
        let panel = panel_of(&state, &adapter, id).expect("own city");
        assert_eq!(
            panel.gaps,
            vec![
                GAP_KOLEJKA_PRODUKCJI,
                GAP_PLONY_BILANS,
                GAP_ZYWNOSC_WZROST,
                GAP_POPULACJA_W_TURZE,
                GAP_KULTURA,
                GAP_RELIGIA,
                GAP_BUDYNKI_BUDOWA,
            ]
        );
        civ_view_model::validate_city_panel(&panel).expect("answer is valid");
    }

    /// The owner is the ACTIVE human seat, not the id 1: with seat 2 active, its city is answered and seat 1 gets the
    /// rejection of an unknown id for the same city.
    #[test]
    fn owner_of_the_panel_is_the_active_human_seat() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let fog_seat1 = adapter.fog_session().clone();
        let mut fog_seat2 = fog_seat1.clone();
        fog_seat2.active_seat = civ_engine::domain::PlayerId::new(2);
        let mut state = adapter.state().clone();
        state.cities[0].owner_id = civ_engine::domain::PlayerId::new(2);
        let id = state.cities[0].id.get();

        let panel = city_panel_for_seat(&state, &fog_seat2, id).expect("seat 2 owns the city");
        assert_eq!(panel.owner_id.get(), 2);
        let as_seat1 =
            city_panel_for_seat(&state, &fog_seat1, id).expect_err("seat 1 does not own it");
        assert!(
            as_seat1.to_string().contains("is not available"),
            "{as_seat1}"
        );
    }

    /// A foreign city and an unknown id get the same rejection (the answer does not tell them apart). The web click path
    /// opens the panel only for an own city (`main.ts:32607` -> `main.ts:32635`); a foreign city goes to
    /// `resolveEnemyCityClick` (`main.ts:32639`). `openCityPanelForPlayer` itself (`main.ts:7195`) does not check the owner.
    #[test]
    fn foreign_city_and_unknown_id_get_the_same_rejection() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let mut state = adapter.state().clone();
        let id = state.cities[0].id.get();
        state.cities[0].owner_id = civ_engine::domain::PlayerId::new(2);
        let foreign = panel_of(&state, &adapter, id).expect_err("foreign city");
        let unknown = panel_of(&state, &adapter, u64::MAX - 7).expect_err("unknown id");
        assert!(
            foreign.to_string().contains("is not available"),
            "{foreign}"
        );
        assert!(
            unknown.to_string().contains("is not available"),
            "{unknown}"
        );
        assert_eq!(foreign.code, unknown.code, "one rejection code for both");
    }

    /// The range follows the web rule at the edges: 0 without population, 5 at the floor, 15 at the cap, and 15 above it.
    #[test]
    fn range_matches_the_web_rule_at_the_edges() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let fog = adapter.fog_session().clone();
        let mut state = adapter.state().clone();
        let id = own_city(&mut state, &fog);
        for (pop, expected) in [
            (0_u32, 0.0),
            (1, 5.0),
            (5, 5.0),
            (10, 10.0),
            (15, 15.0),
            (16, 15.0),
            (40, 15.0),
        ] {
            state.cities[0].population = pop;
            let panel = panel_of(&state, &adapter, id).expect("own city");
            assert_eq!(panel.range_radius, expected, "population {pop}");
        }
    }

    /// The COMMAND path (`EngineBridge::handle`, not the helper): with seat 2 active, its own city is answered with
    /// owner 2, read-only (no `StateChanged`, the state is unchanged).
    #[test]
    fn handle_answers_the_city_of_the_second_active_seat() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let mut state = adapter.state().clone();
        let city_id = state.cities[0].id.get();
        state.cities[0].owner_id = civ_engine::domain::PlayerId::new(2);
        let mut game = PlayableGame::from_state(state);
        game.fog_session_parts().1.active_seat = civ_engine::domain::PlayerId::new(2);
        let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(game));
        let before = bridge.adapter().state().clone();

        let dispatch = bridge
            .handle(BridgeRequest::new(
                "cp-seat2",
                EngineCommand::GetCityPanel { city_id },
            ))
            .expect("the active seat 2 owns the city");
        let panel = dispatch.response.city_panel.expect("panel of the own city");
        assert_eq!(panel.city_id.get(), city_id);
        assert_eq!(
            panel.owner_id.get(),
            2,
            "owner is the active seat, not id 1"
        );
        assert!(dispatch.events.is_empty(), "read-only: no StateChanged");
        assert_eq!(bridge.adapter().state(), &before, "state unchanged");
    }

    /// The COMMAND path, seat 1 active: a city of seat 2 is rejected with the same error and code as an unknown id, and
    /// the state stays unchanged (web: a foreign city never opens the own-city panel, `main.ts:32635`).
    #[test]
    fn handle_rejects_a_foreign_city_like_an_unknown_id() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let mut state = adapter.state().clone();
        let foreign_id = state.cities[0].id.get();
        state.cities[0].owner_id = civ_engine::domain::PlayerId::new(2);
        let mut bridge =
            EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(state)));
        let before = bridge.adapter().state().clone();

        let foreign = bridge
            .handle(BridgeRequest::new(
                "cp-foreign",
                EngineCommand::GetCityPanel {
                    city_id: foreign_id,
                },
            ))
            .expect_err("a foreign city is not answered");
        let unknown = bridge
            .handle(BridgeRequest::new(
                "cp-unknown",
                EngineCommand::GetCityPanel {
                    city_id: u64::MAX - 7,
                },
            ))
            .expect_err("an unknown id is not answered");
        assert_eq!(foreign.code, unknown.code, "one rejection code for both");
        assert!(
            foreign.to_string().contains("is not available"),
            "{foreign}"
        );
        assert!(
            unknown.to_string().contains("is not available"),
            "{unknown}"
        );
        assert_eq!(
            bridge.adapter().state(),
            &before,
            "state unchanged after the rejections"
        );
    }

    /// Wire kind and field names of the command and the answer (camelCase, like the front types).
    #[test]
    fn get_city_panel_wire_shape() {
        let command: EngineCommand =
            serde_json::from_str(r#"{"kind":"get_city_panel","city_id":7}"#).expect("wire");
        assert_eq!(command, EngineCommand::GetCityPanel { city_id: 7 });

        let adapter = CivEngineAdapter::with_fixture_map();
        let fog = adapter.fog_session().clone();
        let mut state = adapter.state().clone();
        let id = own_city(&mut state, &fog);
        let panel = panel_of(&state, &adapter, id).expect("own city");
        let v = serde_json::to_value(&panel).expect("json");
        assert_eq!(v["cityId"], serde_json::json!(id));
        assert!(v["ownerId"].is_number());
        assert!(v["name"].is_string());
        assert!(v["hex"]["q"].is_number());
        assert!(v["population"].is_number());
        assert!(v["rangeRadius"].is_number());
        assert!(v["builtBuildingIds"].is_array());
        assert!(v["garrisonCount"].is_number());
        assert_eq!(v["gaps"].as_array().map(Vec::len), Some(7));
    }

    /// R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224: one entry of the capture log (web `warEventLog`, `SidePanelEvent`).
    fn turn_event_entry(
        id: &str,
        turn_created: i64,
        negative: bool,
    ) -> civ_engine::domain::city_capture_apply::PlayableSidePanelEvent {
        civ_engine::domain::city_capture_apply::PlayableSidePanelEvent {
            id: id.to_owned(),
            icon: "\u{1F3F0}".to_owned(),
            title: format!("Zdobycie: {id}"),
            subtitle: "Podtytuł".to_owned(),
            kind: if negative { "enemy" } else { "city" }.to_owned(),
            negative,
            turn_created,
        }
    }

    /// The COMMAND path: the list is the capture log of the state for the current turn, newest first, expired entries
    /// left out; read-only (no `StateChanged`, the state is unchanged).
    #[test]
    fn handle_answers_the_turn_events_read_only() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let mut state = adapter.state().clone();
        state.turn = 5;
        state.capture_events.war_event_log = vec![
            turn_event_entry("capture-5-1-0-1", 5, false),
            turn_event_entry("elim-cs-5-2", 5, true),
            turn_event_entry("capture-4-9-1-0", 4, true),
        ];
        let mut bridge =
            EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(state)));
        let before = bridge.adapter().state().clone();

        let dispatch = bridge
            .handle(BridgeRequest::new("te-1", EngineCommand::GetTurnEvents))
            .expect("turn events are answered");
        let turn_events = dispatch.response.turn_events.expect("turnEvents answer");
        let ids: Vec<&str> = turn_events.events.iter().map(|e| e.id.as_str()).collect();
        assert_eq!(
            ids,
            vec!["capture-5-1-0-1", "elim-cs-5-2"],
            "expired entry is left out"
        );
        assert!(
            turn_events.events[0].negative.is_none(),
            "not negative: field omitted"
        );
        assert_eq!(turn_events.events[1].negative, Some(true));
        assert_eq!(
            turn_events.gaps.len(),
            21,
            "every source the state does not carry is named"
        );
        assert!(dispatch.events.is_empty(), "read-only: no StateChanged");
        assert!(dispatch.response.city_panel.is_none());
        assert_eq!(bridge.adapter().state(), &before, "state unchanged");
    }

    /// R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224: `GetDiploList` is read-only: no event, the state is unchanged,
    /// the answer carries the diplomacy list and all eleven gaps (`turnEvents` stays absent).
    #[test]
    fn handle_answers_the_diplo_list_read_only() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let mut state = adapter.state().clone();
        // Discovered owner 2 (port) = web 1; the player seat = web 0: stored in web shape `[[0,[1]]]`.
        civ_engine::domain::player_war_session::merge_discovered(
            &mut state.war.opaque,
            1,
            &std::collections::BTreeSet::from([2_i64]),
        )
        .expect("seat 1 contacts");
        let mut bridge =
            EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(state)));
        let before = bridge.adapter().state().clone();

        let dispatch = bridge
            .handle(BridgeRequest::new("dl-1", EngineCommand::GetDiploList))
            .expect("diplo list is answered");
        let list = dispatch.response.diplo_list.expect("diploList answer");
        assert_eq!(
            list.viewer_owner_id, 1,
            "the active seat of the fixture game"
        );
        assert_eq!(
            list.gaps.len(),
            11,
            "every source the state does not carry is named"
        );
        assert!(dispatch.events.is_empty(), "read-only: no StateChanged");
        assert!(dispatch.response.turn_events.is_none());
        assert_eq!(bridge.adapter().state(), &before, "state unchanged");
    }

    /// R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231: `GetPowerRanking` is read-only: no event, the state is unchanged,
    /// the answer carries the overlay for the active seat and the six named gaps.
    #[test]
    fn power_ranking_is_answered_read_only_for_the_active_seat() {
        let game =
            civ_engine::PlayableGame::new(civ_engine::StartGameParams::default()).expect("start");
        let state = game.state().clone();
        let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(
            state.clone(),
        )));
        let dispatch = bridge
            .handle(BridgeRequest::new("pr-1", EngineCommand::GetPowerRanking))
            .expect("power ranking is answered");
        assert!(dispatch.events.is_empty(), "read-only query emits no event");
        let BridgeResult::State { state: answered } = &dispatch.response.result else {
            panic!("GetPowerRanking answers with the State result");
        };
        assert_eq!(answered, &state, "the state is unchanged");
        let ranking = dispatch
            .response
            .power_ranking
            .expect("powerRanking answer");
        assert_eq!(
            ranking.viewer_owner_id,
            game.fog_session().active_seat.get(),
            "the active seat of the game"
        );
        assert_eq!(
            ranking.gaps.len(),
            civ_view_model::KNOWN_POWER_RANKING_GAPS.len()
        );
        assert!(dispatch.response.diplo_list.is_none());
        assert!(dispatch.response.turn_events.is_none());
    }

    /// R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231: `GetGameEnd` is read-only (no event, state unchanged). While the game
    /// runs it answers no `gameEnd`; a game that has ended answers the stored result with its stats (web
    /// `showVictoryScreen` data, `gra/src/main.ts:43488-43494`).
    #[test]
    fn handle_answers_the_game_end_read_only() {
        use civ_engine::domain::game_end_view::GameEndStats;
        use civ_engine::domain::victory::{VictoryKind, VictoryResult};

        let wire: EngineCommand = serde_json::from_str(r#"{"kind":"get_game_end"}"#).expect("wire");
        assert_eq!(wire, EngineCommand::GetGameEnd);

        let mut state = CivEngineAdapter::with_fixture_map().state().clone();
        let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(
            state.clone(),
        )));
        let before = bridge.adapter().state().clone();
        let dispatch = bridge
            .handle(BridgeRequest::new("ge-1", EngineCommand::GetGameEnd))
            .expect("game end is answered");
        assert!(dispatch.response.game_end.is_none(), "game still runs");
        assert!(dispatch.events.is_empty(), "read-only: no StateChanged");
        assert_eq!(bridge.adapter().state(), &before, "state unchanged");

        state.koniec_gry = Some(VictoryResult {
            winner: 1,
            rodzaj: VictoryKind::Przegrana,
        });
        state.koniec_gry_stats = Some(GameEndStats {
            tura: 7,
            udzial_mocy: 0.0,
            epoka: Some(1),
            cywilizacja: "Rzym".to_owned(),
        });
        let mut bridge =
            EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(state)));
        let dispatch = bridge
            .handle(BridgeRequest::new("ge-2", EngineCommand::GetGameEnd))
            .expect("ended game is answered");
        let end = dispatch.response.game_end.expect("gameEnd after the end");
        assert_eq!(end.rodzaj, civ_view_model::GameEndKind::Przegrana);
        assert_eq!(end.tura, Some(7));
        assert_eq!(end.udzial_mocy, None);
        assert_eq!(end.epoka.as_deref(), Some("Kamień")); // i18n-allow: game era label from the web table
        assert_eq!(end.cywilizacja.as_deref(), Some("Rzym"));
        assert!(end.gaps.is_empty());
        assert!(dispatch.response.diplo_list.is_none());
    }

    /// The list is built for the ACTIVE seat (web `ME()`), and the perspective reaches the bridge answer. Owners 2 and 3
    /// are at war with each other; seat 1 is at war with owner 3. Seat 1 sees both war partners of owner 3; seat 2 is itself a contact
    /// (not listed to itself) and sees only its own war with owner 3, because owner 1 is neither seat 2 nor a contact.
    /// So the war partners of owner 3 differ per seat: `[1, 2]` for seat 1 and `[2]` for seat 2.
    #[test]
    fn diplo_list_follows_the_active_seat() {
        let mut state = civ_engine::PlayableGame::new(civ_engine::StartGameParams::default())
            .expect("start")
            .state()
            .clone();
        // Discovered contacts per seat (web-shaped save): seats 1 and 2 both see owners 2 and 3, as the former shared set did.
        for seat in [1_i64, 2] {
            civ_engine::domain::player_war_session::merge_discovered(
                &mut state.war.opaque,
                seat,
                &std::collections::BTreeSet::from([2_i64, 3]),
            )
            .expect("seat contacts");
        }
        for (a, b) in [(1, 3), (2, 3)] {
            state.war.diplomacy.set_relation(
                civ_engine::domain::diplomacy::CivilizationPair::new(
                    civ_engine::domain::PlayerId::new(a),
                    civ_engine::domain::PlayerId::new(b),
                ),
                civ_engine::domain::diplomacy::Relation::new(
                    100.0,
                    100.0,
                    civ_engine::domain::diplomacy::RelationStatus::War,
                ),
            );
        }
        let seat1 = PlayableGame::from_state(state.clone());
        let mut seat2_game = PlayableGame::from_state(state);
        seat2_game.fog_session_parts().1.active_seat = civ_engine::domain::PlayerId::new(2);

        let answer = |game: PlayableGame| {
            let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(game));
            bridge
                .handle(BridgeRequest::new("dl-seat", EngineCommand::GetDiploList))
                .expect("answered")
                .response
                .diplo_list
                .expect("diploList answer")
        };
        let seat1_list = answer(seat1);
        let seat2_list = answer(seat2_game);
        assert_eq!(seat1_list.viewer_owner_id, 1);
        assert_eq!(seat2_list.viewer_owner_id, 2);
        assert!(
            seat2_list.entries.iter().all(|e| e.owner_id != 2),
            "seat 2 is not listed to itself"
        );
        let war_partners_of_3 = |list: &civ_view_model::DiploListDto| {
            list.entries
                .iter()
                .find(|e| e.owner_id == 3)
                .expect("owner 3 is listed")
                .war_partner_ids
                .clone()
        };
        assert_eq!(war_partners_of_3(&seat1_list), vec![1, 2]);
        assert_eq!(war_partners_of_3(&seat2_list), vec![2]);
    }

    /// Wire kind of the command (camelCase answer field `diploList`).
    #[test]
    fn get_diplo_list_wire_shape() {
        let command: EngineCommand =
            serde_json::from_str(r#"{"kind":"get_diplo_list"}"#).expect("wire");
        assert_eq!(command, EngineCommand::GetDiploList);
    }

    /// Seat 2 is the active seat: the war log is one list for the game (web `warEventLog` is not filtered by owner in
    /// `collectTurnEventsUncached`), so seat 2 gets the same entries as seat 1 and the answer does not change with the seat.
    #[test]
    fn turn_events_are_the_same_list_for_every_active_seat() {
        let adapter = CivEngineAdapter::with_fixture_map();
        let mut state = adapter.state().clone();
        state.turn = 3;
        state.capture_events.war_event_log = vec![turn_event_entry("elim-cs-3-2", 3, true)];
        let seat1 = PlayableGame::from_state(state.clone());
        let mut seat2_game = PlayableGame::from_state(state);
        seat2_game.fog_session_parts().1.active_seat = civ_engine::domain::PlayerId::new(2);

        let answer = |game: PlayableGame| {
            let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(game));
            bridge
                .handle(BridgeRequest::new("te-seat", EngineCommand::GetTurnEvents))
                .expect("answered")
                .response
                .turn_events
                .expect("turnEvents answer")
        };
        assert_eq!(answer(seat1), answer(seat2_game));
    }

    /// Wire kind and field names of the command and the answer (camelCase, like the front types).
    #[test]
    fn get_turn_events_wire_shape() {
        let command: EngineCommand =
            serde_json::from_str(r#"{"kind":"get_turn_events"}"#).expect("wire");
        assert_eq!(command, EngineCommand::GetTurnEvents);

        let adapter = CivEngineAdapter::with_fixture_map();
        let mut state = adapter.state().clone();
        state.turn = 2;
        state.capture_events.war_event_log = vec![turn_event_entry("capture-2-1-0-1", 2, false)];
        let mut bridge =
            EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(state)));
        let dto = bridge
            .handle(BridgeRequest::new("te-wire", EngineCommand::GetTurnEvents))
            .expect("answered")
            .response
            .turn_events
            .expect("turnEvents");
        let v = serde_json::to_value(&dto).expect("json");
        let event = &v["events"][0];
        assert_eq!(event["id"], serde_json::json!("capture-2-1-0-1"));
        assert_eq!(event["turnCreated"], serde_json::json!(2));
        assert!(event.get("negative").is_none(), "omitted, never false");
        assert!(event.get("subtitle").is_some());
        assert!(event.get("hex").is_none() && event.get("cityId").is_none());
        assert_eq!(v["gaps"].as_array().map(Vec::len), Some(21));
    }
}
