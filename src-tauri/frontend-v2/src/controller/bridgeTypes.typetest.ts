/**
 * controller/bridgeTypes.typetest.ts — test TYPÓW kontraktu mostu (R-RUSTPORT-P4-411-TS-TYPES-Q1).
 *
 * Plik nie jest importowany przez aplikację (brak wpływu na bundel i atrapę MOCK); sprawdza go
 * `tsc --noEmit` (`tsconfig.json` `include: ["src"]`).
 *
 * Pochodzenie fikstur (korekta po zarzucie Z4 Evaluatora r1):
 *  - KOMENDY (§1) i koperta żądania: JSON przepisany 1:1 z asercji `json!` / `from_value` testów Rust
 *    (`bridge_contract.rs:158-216`, `:391-395`, `p4_364_render_frame.rs:349-398`,
 *    `p4_save_load_bridge.rs:278-283`). WYJĄTEK: `create_session` z `params: {civId, seed}` NIE pochodzi
 *    z testu komendy — to ręczny literał z dwoma kluczami DTO `StartGameParams` wziętymi z
 *    `bridge_contract.rs:405,415` (test deserializacji samego DTO); w Rust most dostaje tam
 *    `StartGameParams::default()` (`:345`).
 *  - ODPOWIEDZI z zagnieżdżonymi DTO (§2, §4, §5): RĘCZNE minimalne literały zgodne z atrybutami serde
 *    (wartości skalarne i obecność kluczy wzięte z asercji testów wskazanych przy fiksturze), nie zrzut
 *    pełnego JSON silnika — zagnieżdżone DTO (`BattleNestedDto`, `RenderNestedDto`) są nieprzezroczyste.
 *  - Kody błędów bitwy (§3): 1:1 z `p4_1i6_dlugi.rs:573-664` (kody i nazwy pól; wartości liczbowe ręczne).
 *
 * `satisfies` na literale obiektu włącza kontrolę nadmiarowych kluczy, więc:
 *  - usunięcie pola z typu → fikstura z tym polem nie przechodzi (nadmiarowy klucz);
 *  - pole opcjonalne zmienione na wymagane → fikstura bez klucza nie przechodzi;
 *  - usunięty wariant → próbka wariantu / lista `kind` nie przechodzi.
 * Zmiany wymagane → opcjonalne, `| null`, zawężenia/poszerzenia typu pola łapie §6: asercja DOKŁADNEJ
 * równości (`Equal`) każdego rozpisanego typu i każdego wariantu `EngineCommand`.
 * Bloki `@ts-expect-error` to przypadki NEGATYWNE (JSON, który silnik odrzuca albo którego nie
 * produkuje): jeśli typ stanie się zbyt luźny, dyrektywa bez błędu sama wywali `tsc` (TS2578).
 */
import type {
  BattleNestedDto,
  FogToggleDto,
  BattleWinnerDto,
  CityCaptureRequestedDto,
  EngineBridgeResponse,
  EngineBridgeResult,
  EngineCommand,
  EngineCommandKind,
  FieldPowerQueryDto,
  UnitCardBridgeDto,
  CityPanelBridgeDto,
  TurnEventBridgeDto,
  TurnEventsBridgeDto,
  GameEndBridgeDto,
  DiploListBridgeDto,
  PowerRankingBridgeDto,
  FieldBattleOutcomeDto,
  FieldBattleWindowDto,
  FieldBattleStateFieldsDto,
  DiploListEntryBridgeDto,
  HexResourceProductionDto,
  HexYieldDeltaDto,
  HexYieldDto,
  HexYieldLineDto,
  HexYieldPartKind,
  HexYieldValuesDto,
  UnitFieldPowerDto,
  PositionDto,
  RenderUiParams,
  SiegeBattleCommand,
  SiegeBattleErrorCode,
  SiegeBattleErrorDto,
  SiegeBattleMachineKindDto,
  SiegeBattlePayload,
  SiegeBattlePhaseDto,
  SiegeBattleResultDto,
  SiegeBattleUnitRefDto,
  SiegeTowerShooterDto,
  SiegeUnitHpDto,
  StartGameParams,
  BasketSidesValidationBridgeDto,
} from './bridgeTypes';
import type { BasketItemDto } from '../viewmodel/types';
import type { NewGameCatalogDto } from './newGameCatalog';
import type { UnitContextTooltipInput } from '../ui/hexContextTooltip';
import type { BridgeError, BridgeErrorCode, BridgeRefusal, BridgeRequest, BridgeResponse, StateChangedEvent } from './commands';
import type {
  FogRevealDto,
  FogStateCode,
  FogViewDto,
  MapViewDto,
  RenderHexCoordDto,
  RenderLayersDto,
  RenderLayersPayloadDto,
  RenderNestedDto,
  TerritoryRangesDto,
  ViewerDto,
} from '../viewmodel/types';

// ─── Narzędzia równości typów ────────────────────────────────────────────────

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

// ─── 1. Komplet wariantów EngineCommand ──────────────────────────────────────

/**
 * Podzbiór `COMMAND_KINDS` z `rust-port/engine/tests/bridge_contract.rs:34` (47 rodzajów po stronie Rust).
 * Ta lista obejmuje 34 z 47 rodzajów. Brakujące 13 (dług sprzed tematu, nie regresja):
 * build_improvement, clear_selection, dequeue_research_target, enqueue_city_production,
 * enqueue_research_target, get_human_research, get_new_game_catalog, promote_city_production,
 * remove_city_production, reorder_research_plan, set_city_production_paused, set_research_target,
 * undo_improvement. Kolejność jak w tablicy poniżej.
 */
const RUST_COMMAND_KINDS = [
  'create_session',
  'add_player',
  'select_unit',
  'move_unit',
  'cancel_planned_march',
  'found_first_city',
  'advance_turn',
  'get_state',
  'declare_war',
  'get_render_layers',
  'get_render_map',
  'get_render_frame',
  'start_siege_storm',
  'step_siege_battle',
  'skip_siege_battle',
  'finish_siege_battle',
  'abort_siege_battle',
  'save_game',
  'load_game',
  'set_siege_battle_speed',
  'get_field_power',
  'get_tile_yield',
  'get_unit_card',
  'get_city_panel',
  'get_turn_events',
  'get_diplo_list',
  'get_power_ranking',
  'disband_unit',
  'resolve_field_battle',
  'cancel_field_battle',
  'validate_trade_basket_sides',
  'toggle_dev_fog_full',
  'toggle_dev_reveal_all_land',
  'get_game_end',
] as const;
export type _KindsMatchRust = Expect<Equal<EngineCommandKind, (typeof RUST_COMMAND_KINDS)[number]>>;
export type _KindsCount = Expect<Equal<(typeof RUST_COMMAND_KINDS)['length'], 34>>;

/** `is_siege_battle` (`bridge.rs:134-144`): 6 komend. */
export type _SiegeCommands = Expect<
  Equal<
    SiegeBattleCommand['kind'],
    | 'start_siege_storm'
    | 'step_siege_battle'
    | 'skip_siege_battle'
    | 'finish_siege_battle'
    | 'abort_siege_battle'
    | 'set_siege_battle_speed'
  >
>;

type CommandSamples = { [K in EngineCommandKind]: Extract<EngineCommand, { kind: K }>[] };

/** Fikstury komend: JSON z testów Rust (serializacja `to_value` albo przyjęty `from_value`). */
export const COMMAND_FIXTURES = {
  // bridge_contract.rs (`every_command`) — wariant bez params; `params` ma `#[serde(default)]`.
  // Drugi literał RĘCZNY (Z4): klucze `civId`/`seed` z testu DTO bridge_contract.rs:405,415, nie z testu komendy.
  create_session: [{ kind: 'create_session' }, { kind: 'create_session', params: { civId: 'grecy', seed: 99 } }],
  // bridge_contract.rs:394
  add_player: [{ kind: 'add_player', id: 7, name: 'Ada' }],
  select_unit: [{ kind: 'select_unit', unit_id: 1 }],
  // p4_364_render_frame.rs:397 (bez `attack_unit_id` = `None`, klucz pomijany)
  move_unit: [
    { kind: 'move_unit', unit_id: 1, destination: { x: 3, y: 1 } },
    { kind: 'move_unit', unit_id: 1, destination: { x: 3, y: 1 }, attack_unit_id: 50 },
  ],
  cancel_planned_march: [{ kind: 'cancel_planned_march', unit_id: 1, force: false }],
  // R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231: `{"kind":"disband_unit","unit_id":1}` (bridge_contract.rs `every_command`)
  disband_unit: [{ kind: 'disband_unit', unit_id: 1 }],
  resolve_field_battle: [{ kind: 'resolve_field_battle' }],
  cancel_field_battle: [{ kind: 'cancel_field_battle' }],
  // bridge_contract.rs `fog_switches_flip_through_the_bridge_and_answer_the_flags` (wire kinds of the two F/M switches)
  toggle_dev_fog_full: [{ kind: 'toggle_dev_fog_full' }],
  toggle_dev_reveal_all_land: [{ kind: 'toggle_dev_reveal_all_land' }],
  // bridge_contract.rs:163 i 1394 (`{"kind":"found_first_city"}`); `position` opcjonalne, klucz pomijany
  found_first_city: [{ kind: 'found_first_city' }, { kind: 'found_first_city', position: { x: 3, y: 1 } }],
  // bridge.rs `GetFieldPower { unit_ids }` (A1): lista id w kolejności żądania; pusta dozwolona
  get_field_power: [{ kind: 'get_field_power', unit_ids: [1, 2] }, { kind: 'get_field_power', unit_ids: [] }],
  // bridge_contract.rs `get_tile_yield_command_wire_shape_and_response`: `{"kind":"get_tile_yield","q":2,"r":3}`
  get_tile_yield: [{ kind: 'get_tile_yield', q: 2, r: 3 }],
  // bridge_contract.rs `get_unit_card_dispatch_is_read_only_and_answers_the_card`: `{"kind":"get_unit_card","unit_id":5}`
  get_unit_card: [{ kind: 'get_unit_card', unit_id: 5 }],
  // bridge_contract.rs `get_city_panel_dispatch_is_read_only_and_answers_the_panel`: `{"kind":"get_city_panel","city_id":5}`
  get_city_panel: [{ kind: 'get_city_panel', city_id: 5 }],
  // bridge.rs `handle_answers_the_turn_events_read_only` (moduł `city_panel_bridge_tests`): `{"kind":"get_turn_events"}`
  get_turn_events: [{ kind: 'get_turn_events' }],
  // bridge.rs `handle_answers_the_diplo_list_read_only` (moduł `city_panel_bridge_tests`): `{"kind":"get_diplo_list"}`
  get_diplo_list: [{ kind: 'get_diplo_list' }],
  // bridge_contract.rs `validate_trade_basket_sides_answers_over_the_bridge_without_changing_state` (tryb gift, bez pozycji)
  validate_trade_basket_sides: [
    { kind: 'validate_trade_basket_sides', mode: 'gift', give_items: [], receive_items: [] },
    { kind: 'validate_trade_basket_sides', mode: 'trade', give_items: [{ typ: 'zloto', id: 'gold', ilosc: 5 }], receive_items: [] },
  ],
  // bridge.rs `power_ranking_is_answered_read_only_for_the_active_seat` (module `city_panel_bridge_tests`): `{"kind":"get_power_ranking"}`
  get_power_ranking: [{ kind: 'get_power_ranking' }],
  // bridge.rs `handle_answers_the_game_end_read_only` (module `city_panel_bridge_tests`): `{"kind":"get_game_end"}`
  get_game_end: [{ kind: 'get_game_end' }],
  advance_turn: [{ kind: 'advance_turn' }],
  // p4_364_render_frame.rs:384
  get_state: [{ kind: 'get_state' }],
  declare_war: [{ kind: 'declare_war', declarer: 1, target: 2 }],
  // p4_364_render_frame.rs:388
  get_render_layers: [{ kind: 'get_render_layers' }, { kind: 'get_render_layers', seat: 2 }],
  // p4_364_render_frame.rs:349
  get_render_map: [{ kind: 'get_render_map' }],
  // p4_364_render_frame.rs:353, :355-359, :375
  get_render_frame: [
    { kind: 'get_render_frame' },
    { kind: 'get_render_frame', seat: 2, ui: { selectedUnitId: 1, buildModeOpen: true, activeImprovementKey: 'farma' } },
    { kind: 'get_render_frame', ui: {} },
  ],
  // bridge_contract.rs:162
  start_siege_storm: [{ kind: 'start_siege_storm', city_id: 1, unit_id: 7 }],
  // bridge_contract.rs:168
  step_siege_battle: [{ kind: 'step_siege_battle', wall_ms: 16.5 }],
  // bridge_contract.rs:172-180
  skip_siege_battle: [{ kind: 'skip_siege_battle' }],
  finish_siege_battle: [{ kind: 'finish_siege_battle' }],
  abort_siege_battle: [{ kind: 'abort_siege_battle' }],
  // p4_save_load_bridge.rs:278, :283
  save_game: [{ kind: 'save_game' }],
  load_game: [{ kind: 'load_game', save: '{}' }],
  // bridge_contract.rs:188, :195, :205 (bez `clamp` = `false`)
  set_siege_battle_speed: [
    { kind: 'set_siege_battle_speed', idx: -1, clamp: true },
    { kind: 'set_siege_battle_speed', idx: 10, clamp: false },
    { kind: 'set_siege_battle_speed', idx: 4 },
  ],
} satisfies CommandSamples;

/** Koperta żądania, bridge_contract.rs:391-395. */
export const REQUEST_FIXTURE = {
  contractVersion: 1,
  requestId: 'req-1',
  command: { kind: 'add_player', id: 7, name: 'Ada' },
  sessionGeneration: 42,
} satisfies BridgeRequest<EngineCommand>;

/** P7.4: response and event use the same Rust-owned camelCase generation as render-read envelopes. */
export const SESSION_GENERATION_RESPONSE = {
  contractVersion: 1,
  requestId: 'create-1',
  result: { kind: 'state', state: { sessionId: 'opaque-session' } },
  sessionGeneration: 42,
} satisfies EngineBridgeResponse<{ sessionId: string }>;

export const SESSION_GENERATION_STATE_EVENT = {
  kind: 'state_changed',
  contractVersion: 1,
  requestId: 'create-1',
  state: { sessionId: 'opaque-session' },
  sessionGeneration: 42,
} satisfies StateChangedEvent<{ sessionId: string }>;

// Negatywne (silnik odrzuca albo nie istnieje):
// @ts-expect-error — p4_364_render_frame.rs:378: nieznane pole `selected` w `ui` (`deny_unknown_fields`).
export const BAD_UI = { kind: 'get_render_frame', ui: { selected: 1 } } satisfies EngineCommand;
// @ts-expect-error — bridge_contract.rs:215: `set_siege_battle_speed` bez `idx` jest odrzucane.
export const BAD_SPEED = { kind: 'set_siege_battle_speed' } satisfies EngineCommand;
// @ts-expect-error — `cancel_planned_march.force` jest wymagane (brak `#[serde(default)]`).
export const BAD_CANCEL = { kind: 'cancel_planned_march', unit_id: 1 } satisfies EngineCommand;
// @ts-expect-error — pole wariantu w snake_case (`rename_all` enumu nie dotyczy pól): `wallMs` to nieznany klucz.
export const BAD_STEP = { kind: 'step_siege_battle', wallMs: 16 } satisfies EngineCommand;
// @ts-expect-error — `load_game.save` to tekst JSON, nie obiekt.
export const BAD_LOAD = { kind: 'load_game', save: {} } satisfies EngineCommand;
// @ts-expect-error — nieistniejący wariant.
export const BAD_KIND = { kind: 'get_render_frames' } satisfies EngineCommand;
// @ts-expect-error — `RenderUiParams` jest zamknięty.
export const BAD_UI_KEY: RenderUiParams = { hoverHex: { x: 1, y: 1 } };

// ─── 2. Odpowiedzi bitwy oblężniczej (siegeBattle, speedIdx/speedMul) ────────

/**
 * Odpowiedź `SetSiegeBattleSpeed` (p4_407_fq_speed_bridge.rs:245-256): `phase = running`, brak akcji,
 * ramki, wyniku, jednostek, sceny i strzelca (klucze pomijane / `actions: []`), `speedIdx = 3`,
 * `speedMul = 8.0`.
 */
export const SPEED_RESPONSE = {
  contractVersion: 1,
  requestId: 'r',
  result: { kind: 'state', state: {} },
  siegeBattle: { cityId: 19, phase: 'running', actions: [], speedIdx: 3, speedMul: 8.0 },
} satisfies EngineBridgeResponse;

/**
 * Ta sama odpowiedź przez zawężoną kopertę `BridgeResponse` (ścieżka kontrolera): przypisywalność
 * identyfikatora. UWAGA (Z2): `satisfies` na identyfikatorze NIE sprawdza nadmiarowych kluczy — to nie
 * jest dowód obecności `siegeBattle?`/`saveGame?` w kopercie; dowodem są literały i `Equal` w §6d.
 */
export const SPEED_RESPONSE_NARROW = SPEED_RESPONSE satisfies BridgeResponse;

/** Odpowiedź `AbortSiegeBattle` (p4_1i6_dlugi.rs:690-705, `SiegeBattlePayload::aborted`). */
export const ABORT_PAYLOAD = { cityId: 17, phase: 'aborted', actions: [] } satisfies SiegeBattlePayload;

/** Odpowiedź `StepSiegeBattle` (p4_407:309-312): ramka obecna, BEZ kluczy prędkości. */
export const STEP_PAYLOAD = {
  cityId: 19,
  phase: 'running',
  actions: [{ t0: 0 }],
  frame: { vNow: 16 },
} satisfies SiegeBattlePayload;

/** Odpowiedź `StartSiegeStorm`: jednostki sceny (`unitId` to napis), scena startu i strzelec wieży (p4_1i6_dlugi.rs:423). */
export const START_PAYLOAD = {
  cityId: 19,
  phase: 'running',
  units: [{ battleId: 1, unitId: '7', side: 'atk' }],
  actions: [],
  frame: {},
  setup: {},
  towerShooter: { typ: 'Distance', jednostka: 'Łucznik' },
} satisfies SiegeBattlePayload;

/** Odpowiedź `FinishSiegeBattle` z wynikiem (`SiegeBattleResultDto`, klucze opcjonalne pominięte). */
export const FINISH_PAYLOAD = {
  cityId: 19,
  phase: 'applied',
  actions: [],
  result: {
    winner: 'atakujacy',
    roundNo: 4,
    wallBreached: true,
    captureBlocked: false,
    captureRequested: { cityId: 19, attackerOwnerId: 0, anchorUnitId: 7 },
    removedUnitIds: [50],
    hp: [{ unitId: 7, hp: 3.5 }],
    consumedMachines: ['taran'],
    siegeEnded: true,
  },
} satisfies SiegeBattlePayload;

export type _Winner = Expect<Equal<BattleWinnerDto, 'atakujacy' | 'obronca' | 'remis'>>;

// @ts-expect-error — `cityId` wymagane (pole `u64` bez `default`).
export const BAD_PAYLOAD_NO_CITY = { phase: 'running', actions: [] } satisfies SiegeBattlePayload;
// @ts-expect-error — `actions` wymagane (bez `skip_serializing_if`, także pusta tablica jest wysyłana).
export const BAD_PAYLOAD_NO_ACTIONS = { cityId: 1, phase: 'running' } satisfies SiegeBattlePayload;
// @ts-expect-error — faza spoza `SiegeBattlePhaseDto`.
export const BAD_PHASE = { cityId: 1, phase: 'paused', actions: [] } satisfies SiegeBattlePayload;
// @ts-expect-error — `speedIdx` pomijane, gdy `None`; silnik nie wysyła `null`.
export const BAD_SPEED_NULL = { cityId: 1, phase: 'running', actions: [], speedIdx: null } satisfies SiegeBattlePayload;
// @ts-expect-error — klucz snake_case `speed_idx` nie istnieje w JSON (camelCase).
export const BAD_SPEED_SNAKE = { cityId: 1, phase: 'running', actions: [], speed_idx: 3 } satisfies SiegeBattlePayload;

// ─── 3. Błędy bitwy (BridgeError.siegeBattle) ────────────────────────────────

/** p4_1i6_dlugi.rs:573-664 (`kazdy_wariant_bledu_ma_kod_i_ten_sam_tekst`): wszystkie 20 kodów. */
export const SIEGE_ERROR_FIXTURES = [
  { code: 'no_active_battle' },
  { code: 'battle_in_progress', cityId: 3 },
  { code: 'not_human_besieger', unitId: 4 },
  { code: 'city_not_found', cityId: 5 },
  { code: 'unit_not_found', unitId: 6 },
  { code: 'city_tile_missing', cityId: 7 },
  { code: 'no_defenders_wall_intact', cityId: 8 },
  { code: 'no_defenders_capture_requested', cityId: 9 },
  { code: 'city_without_wall', cityId: 10 },
  { code: 'not_finished' },
  { code: 'session', detail: 'AlreadyFinished' },
  { code: 'adapter', detail: 'x' },
  { code: 'producer', detail: 'p' },
  { code: 'not_enemy_city', cityId: 10 },
  { code: 'not_adjacent', unitId: 11, cityId: 12 },
  { code: 'not_siege_anchor', unitId: 13, besiegerId: 14 },
  { code: 'anchor_cannot_attack', unitId: 15, reason: 'cywil' },
  { code: 'not_at_war', cityId: 16 },
  { code: 'aborted', cityId: 17, reason: 'r' },
  { code: 'abort_requested' },
  { code: 'abort_not_allowed', cityId: 18 },
] as const satisfies readonly SiegeBattleErrorDto[];
export type _ErrorCodesComplete = Expect<Equal<SiegeBattleErrorCode, (typeof SIEGE_ERROR_FIXTURES)[number]['code']>>;

/** bridge_contract.rs:267: błąd mostu z typowanym błędem bitwy. */
export const BRIDGE_ERROR_FIXTURE = {
  code: 'engine_rejected',
  message: 'no battle in progress',
  siegeBattle: { code: 'no_active_battle' },
} satisfies BridgeError;
/** K6 (round 1 defence): the refusal of war consent has the code `war_consent_required` (bridge_contract.rs, `move_with_attack_without_war...`). */
export const BRIDGE_ERROR_WAR_CONSENT = {
  code: 'war_consent_required',
  message: 'war consent required',
} satisfies BridgeError;
/** K7 (round 1 defence): the field battle window in the game state (`PlayableFieldBattle`, bridge_contract.rs `field_battle_bridge_answers...`). */
export const FIELD_BATTLE_WINDOW_FIXTURE = {
  attackerUnitId: 900,
  defenderUnitId: 950,
  battleQ: 2,
  battleR: 0,
  atkRosterIds: [900],
  defRosterIds: [950],
  atkStart: [[900, 0, 0]],
  terrain: 'Równina', // i18n-allow: game data terrain label (terrain-combat table)
  canRetreat: true,
  structBonusPct: 0,
  preBattleSzanseAtkPct: 50,
} satisfies FieldBattleWindowDto;
export const FIELD_BATTLE_STATE_FIELDS = { fieldBattle: FIELD_BATTLE_WINDOW_FIXTURE, fieldBattlesResolved: 1 } satisfies FieldBattleStateFieldsDto;
export type _FieldBattleWindowCamel = Expect<Equal<keyof FieldBattleWindowDto, 'attackerUnitId' | 'defenderUnitId' | 'battleQ' | 'battleR' | 'atkRosterIds' | 'defRosterIds' | 'atkStart' | 'terrain' | 'canRetreat' | 'structBonusPct' | 'preBattleSzanseAtkPct'>>;
/** Błąd spoza bitwy: bez klucza `siegeBattle` (bridge_contract.rs:269-280). */
export const BRIDGE_ERROR_PLAIN = { code: 'invalid_request', message: 'requestId must contain …' } satisfies BridgeError;

// @ts-expect-error — `city_not_found` niesie `cityId` (camelCase), nie `city_id`.
export const BAD_ERR_SNAKE = { code: 'city_not_found', city_id: 5 } satisfies SiegeBattleErrorDto;
// @ts-expect-error — `not_adjacent` wymaga obu pól.
export const BAD_ERR_PARTIAL = { code: 'not_adjacent', unitId: 11 } satisfies SiegeBattleErrorDto;

// ─── 4. Zapis (saveGame) ─────────────────────────────────────────────────────

/** p4_save_load_bridge.rs:245-272: `State` + `saveGame` (tekst JSON migawki, `version` = 2). */
export const SAVE_RESPONSE = {
  contractVersion: 1,
  requestId: 'save',
  result: { kind: 'state', state: {} },
  saveGame: '{"version":2}',
} satisfies EngineBridgeResponse;
// @ts-expect-error — `saveGame` to TEKST JSON, nie obiekt.
export const BAD_SAVE = { contractVersion: 1, requestId: 's', result: { kind: 'state', state: {} }, saveGame: { version: 2 } } satisfies EngineBridgeResponse;

// ─── 5. Ramka renderera (RenderLayersDto.reveal?) ────────────────────────────

/** 14 kluczy ramki bez `reveal` (p4_364_render_frame.rs:407-424 i :1791-1805). */
const RUST_FRAME_KEYS = [
  'contractVersion',
  'viewer',
  'turn',
  'hexState',
  'fog',
  'owners',
  'cities',
  'units',
  'stacks',
  'sieges',
  'wonders',
  'territory',
  'overlays',
  'battle',
] as const;
export type _FrameKeys = Expect<Equal<keyof RenderLayersDto, (typeof RUST_FRAME_KEYS)[number] | 'reveal'>>;
export type _RevealOptional = Expect<Equal<RenderLayersDto['reveal'], FogRevealDto | undefined>>;

const FRAME_BASE = {
  contractVersion: 1,
  viewer: { ownerId: 0, fogActive: true },
  turn: 1,
  hexState: [],
  fog: { state: [0, 1, 2] },
  owners: [],
  cities: [],
  units: [],
  stacks: {},
  sieges: [],
  wonders: [],
  territory: {},
  overlays: {},
  battle: null,
} satisfies RenderLayersDto;

/** `reveal = None` → brak klucza (r403a_json_ramki_addytywny, :1806-1817). */
export const FRAME_NO_REVEAL = { ...FRAME_BASE } satisfies RenderLayersDto;
/** Most: `GetRenderFrame` niesie `{"revealAllLand": false, "riverRevealKeys": null}` (:1838-1847). */
export const FRAME_RESPONSE = {
  contractVersion: 1,
  requestId: 'f',
  result: { kind: 'render_frame', frame: { ...FRAME_BASE, reveal: { revealAllLand: false, riverRevealKeys: null } } },
} satisfies EngineBridgeResponse;
/** `riverRevealKeys` niepuste (:1823-1826): heksy `{q, r}`. */
export const FRAME_REVEAL_KEYS = {
  ...FRAME_BASE,
  reveal: { revealAllLand: false, riverRevealKeys: [{ q: 3, r: 1 }] },
} satisfies RenderLayersDto;

/** `GetRenderLayers` → `render_layers` (`RenderLayersPayload`: `reveal` wymagane). */
export const LAYERS_RESPONSE = {
  contractVersion: 1,
  requestId: 'l',
  result: {
    kind: 'render_layers',
    layers: { fog: { state: [] }, fogActive: false, reveal: { revealAllLand: false, riverRevealKeys: null }, territory: { byOwner: [], borders: [] } },
  },
} satisfies EngineBridgeResponse;
/** `GetRenderMap` → `render_map` (`MapViewDto`, `transparent`). */
export const MAP_RESPONSE = {
  contractVersion: 1,
  requestId: 'm',
  result: { kind: 'render_map', map: { width: 2, height: 1, seed: 7, hexes: [{}, {}], rivers: [], riverRenderPaths: [] } },
} satisfies EngineBridgeResponse;

// @ts-expect-error — `reveal: null` nie jest produkowane (pole pomijane, gdy `None`).
export const BAD_REVEAL_NULL = { ...FRAME_BASE, reveal: null } satisfies RenderLayersDto;
// @ts-expect-error — `riverRevealKeys` jest zawsze obecne (bez `skip_serializing_if`).
export const BAD_REVEAL_PARTIAL = { ...FRAME_BASE, reveal: { revealAllLand: true } } satisfies RenderLayersDto;
// @ts-expect-error — kod mgły tylko 0/1/2 (`FogState::from_code`).
export const BAD_FOG_CODE = { ...FRAME_BASE, fog: { state: [3] } } satisfies RenderLayersDto;
// @ts-expect-error — `RenderLayersPayload.reveal` jest wymagane.
export const BAD_LAYERS: RenderLayersPayloadDto = { fog: { state: [] }, fogActive: false, territory: { byOwner: [], borders: [] } };
const { battle: _droppedBattle, ...FRAME_WITHOUT_BATTLE } = FRAME_BASE;
// @ts-expect-error — `battle` zawsze obecne (`null` poza bitwą).
export const BAD_NO_BATTLE = { ...FRAME_WITHOUT_BATTLE } satisfies RenderLayersDto;

// ─── 6. Pełne kształty (obrona r1, zarzuty Z1/Z2/Z3) ─────────────────────────
//
// Fikstury `satisfies` wyżej łapią usunięcie pola i zmianę opcjonalne → wymagane tylko tam, gdzie
// istnieje fikstura bez klucza; NIE łapią zmiany wymagane → opcjonalne (literał z kluczem pasuje też
// do `?:`). Dlatego każdy rozpisany typ ma tu asercję DOKŁADNEJ równości (`Equal`, relacja
// identyczności TS) z niezależnie zapisanym kształtem odczytanym z Rust @ `3f98dd284`. `Equal`
// rozróżnia `a: T` od `a?: T`, `T` od `T | null`, zawężoną/poszerzoną unię oraz każdy dodany lub
// usunięty klucz — więc każda mutacja opcjonalności, nullowalności i typu pola wywala `tsc`.
// Reguła źródłowa jak w `bridgeTypes.ts`: brak `Option`/`default` = wymagane; `Option` +
// `skip_serializing_if` = `?:`; `Option` bez `skip_serializing_if` = `| null`; `#[serde(default)]`
// na polu komendy = `?:`.

type Cmd<K extends EngineCommandKind> = Extract<EngineCommand, { kind: K }>;

// 6a. Każdy z 21 wariantów `EngineCommand` (bridge.rs:30-130; pola snake_case).
export type _CmdCreateSession = Expect<Equal<Cmd<'create_session'>, { kind: 'create_session'; params?: StartGameParams }>>;
export type _CmdAddPlayer = Expect<Equal<Cmd<'add_player'>, { kind: 'add_player'; id: number; name: string }>>;
export type _CmdSelectUnit = Expect<Equal<Cmd<'select_unit'>, { kind: 'select_unit'; unit_id: number }>>;
export type _CmdMoveUnit = Expect<
  Equal<Cmd<'move_unit'>, { kind: 'move_unit'; unit_id: number; destination: PositionDto; attack_unit_id?: number }>
>;
export type _CmdCancelMarch = Expect<
  Equal<Cmd<'cancel_planned_march'>, { kind: 'cancel_planned_march'; unit_id: number; force: boolean }>
>;
export type _CmdResolveFieldBattle = Expect<Equal<Cmd<'resolve_field_battle'>, { kind: 'resolve_field_battle' }>>;
export type _CmdCancelFieldBattle = Expect<Equal<Cmd<'cancel_field_battle'>, { kind: 'cancel_field_battle' }>>;
export type _CmdFoundFirstCity = Expect<
  Equal<Cmd<'found_first_city'>, { kind: 'found_first_city'; position?: PositionDto }>
>;
export type _CmdFieldPower = Expect<Equal<Cmd<'get_field_power'>, { kind: 'get_field_power'; unit_ids: number[] }>>;
export type _CmdTileYield = Expect<Equal<Cmd<'get_tile_yield'>, { kind: 'get_tile_yield'; q: number; r: number }>>;
export type _CmdUnitCard = Expect<Equal<Cmd<'get_unit_card'>, { kind: 'get_unit_card'; unit_id: number }>>;
export type _CmdCityPanel = Expect<Equal<Cmd<'get_city_panel'>, { kind: 'get_city_panel'; city_id: number }>>;
export type _CmdTurnEvents = Expect<Equal<Cmd<'get_turn_events'>, { kind: 'get_turn_events' }>>;
export type _CmdDiploList = Expect<Equal<Cmd<'get_diplo_list'>, { kind: 'get_diplo_list' }>>;
export type _CmdValidateTradeBasketSides = Expect<
  Equal<
    Cmd<'validate_trade_basket_sides'>,
    {
      kind: 'validate_trade_basket_sides';
      mode: 'trade' | 'gift' | 'treaty';
      give_items: BasketItemDto[];
      receive_items: BasketItemDto[];
    }
  >
>;
export type _BasketSidesValidationDto = Expect<
  Equal<BasketSidesValidationBridgeDto, { valid: boolean; reason?: string }>
>;
export type _CmdPowerRanking = Expect<Equal<Cmd<'get_power_ranking'>, { kind: 'get_power_ranking' }>>;
export type _CmdGameEnd = Expect<Equal<Cmd<'get_game_end'>, { kind: 'get_game_end' }>>;
export type _CmdAdvanceTurn = Expect<Equal<Cmd<'advance_turn'>, { kind: 'advance_turn' }>>;
export type _CmdGetState = Expect<Equal<Cmd<'get_state'>, { kind: 'get_state' }>>;
export type _CmdDeclareWar = Expect<Equal<Cmd<'declare_war'>, { kind: 'declare_war'; declarer: number; target: number }>>;
export type _CmdRenderLayers = Expect<Equal<Cmd<'get_render_layers'>, { kind: 'get_render_layers'; seat?: number }>>;
export type _CmdRenderMap = Expect<Equal<Cmd<'get_render_map'>, { kind: 'get_render_map' }>>;
export type _CmdRenderFrame = Expect<
  Equal<Cmd<'get_render_frame'>, { kind: 'get_render_frame'; seat?: number; ui?: RenderUiParams }>
>;
export type _CmdStartStorm = Expect<
  Equal<Cmd<'start_siege_storm'>, { kind: 'start_siege_storm'; city_id: number; unit_id: number }>
>;
export type _CmdStep = Expect<Equal<Cmd<'step_siege_battle'>, { kind: 'step_siege_battle'; wall_ms: number }>>;
export type _CmdSkip = Expect<Equal<Cmd<'skip_siege_battle'>, { kind: 'skip_siege_battle' }>>;
export type _CmdFinish = Expect<Equal<Cmd<'finish_siege_battle'>, { kind: 'finish_siege_battle' }>>;
export type _CmdAbort = Expect<Equal<Cmd<'abort_siege_battle'>, { kind: 'abort_siege_battle' }>>;
export type _CmdSpeed = Expect<
  Equal<Cmd<'set_siege_battle_speed'>, { kind: 'set_siege_battle_speed'; idx: number; clamp?: boolean }>
>;
export type _CmdSave = Expect<Equal<Cmd<'save_game'>, { kind: 'save_game' }>>;
export type _CmdLoad = Expect<Equal<Cmd<'load_game'>, { kind: 'load_game'; save: string }>>;

// 6b. Wejścia komend.
/** `PositionDto` (`types.rs:119`): `x`, `y` wymagane. */
export type _Position = Expect<Equal<PositionDto, { x: number; y: number }>>;
/**
 * `RenderUiParams` (`render_frame.rs:131`, `#[serde(default)]` na strukturze): wszystko `?:`;
 * `Option<T>` przyjmuje `null`, `bool` NIE przyjmuje `null` (Z3, mutant E4).
 */
export type _RenderUi = Expect<
  Equal<
    RenderUiParams,
    {
      selectedUnitId?: number | null;
      hover?: PositionDto | null;
      foundCityMode?: boolean;
      wonderActive?: boolean;
      buildModeOpen?: boolean;
      activeImprovementKey?: string | null;
      unitSelectedAfterBuildOpen?: boolean;
    }
  >
>;

// 6c. Odpowiedzi bitwy (siege_battle_apply.rs).
export type _UnitRef = Expect<Equal<SiegeBattleUnitRefDto, { battleId: number; unitId: string; side: string }>>;
export type _UnitHp = Expect<Equal<SiegeUnitHpDto, { unitId: number; hp: number }>>;
export type _CaptureRequested = Expect<
  Equal<CityCaptureRequestedDto, { cityId: number; attackerOwnerId: number; anchorUnitId: number }>
>;
/** `consumedMachines`: `Vec<PlayableSiegeMachineKind>` = dokładnie `('taran' | 'wieza')[]` (Z3, mutant E19). */
export type _MachineKind = Expect<Equal<SiegeBattleMachineKindDto, 'taran' | 'wieza'>>;
export type _Result = Expect<
  Equal<
    SiegeBattleResultDto,
    {
      winner: BattleWinnerDto;
      roundNo: number;
      wallBreached: boolean;
      captureBlocked: boolean;
      captureRequested?: CityCaptureRequestedDto;
      capture?: BattleNestedDto;
      removedUnitIds: number[];
      hp: SiegeUnitHpDto[];
      consumedMachines: ('taran' | 'wieza')[];
      siegeEnded: boolean;
    }
  >
>;
export type _TowerShooter = Expect<Equal<SiegeTowerShooterDto, { typ?: string; jednostka?: string }>>;
export type _Phase = Expect<Equal<SiegeBattlePhaseDto, 'running' | 'finished' | 'applied' | 'aborted'>>;
export type _Payload = Expect<
  Equal<
    SiegeBattlePayload,
    {
      cityId: number;
      phase: SiegeBattlePhaseDto;
      units?: SiegeBattleUnitRefDto[];
      actions: BattleNestedDto[];
      frame?: BattleNestedDto;
      result?: SiegeBattleResultDto;
      setup?: BattleNestedDto;
      towerShooter?: SiegeTowerShooterDto;
      noBattleCapture?: {
        consumedMachines: ('taran' | 'wieza')[];
        capture: BattleNestedDto;
      };
      speedIdx?: number;
      speedMul?: number;
    }
  >
>;
/** Wszystkie 20 wariantów błędu z polami (siege_battle_apply.rs:253, `rename_all_fields = camelCase`). */
export type _SiegeError = Expect<
  Equal<
    SiegeBattleErrorDto,
    | { code: 'no_active_battle' }
    | { code: 'battle_in_progress'; cityId: number }
    | { code: 'not_human_besieger'; unitId: number }
    | { code: 'city_not_found'; cityId: number }
    | { code: 'unit_not_found'; unitId: number }
    | { code: 'city_tile_missing'; cityId: number }
    | { code: 'no_defenders_wall_intact'; cityId: number }
    | { code: 'no_defenders_capture_requested'; cityId: number }
    | { code: 'city_without_wall'; cityId: number }
    | { code: 'not_finished' }
    | { code: 'session'; detail: string }
    | { code: 'adapter'; detail: string }
    | { code: 'producer'; detail: string }
    | { code: 'not_enemy_city'; cityId: number }
    | { code: 'not_adjacent'; unitId: number; cityId: number }
    | { code: 'not_siege_anchor'; unitId: number; besiegerId: number }
    | { code: 'anchor_cannot_attack'; unitId: number; reason: string }
    | { code: 'not_at_war'; cityId: number }
    | { code: 'aborted'; cityId: number; reason: string }
    | { code: 'abort_requested' }
    | { code: 'abort_not_allowed'; cityId: number }
  >
>;

// 6d. Koperty mostu (bridge.rs:190-225). Z2: zawężona `BridgeResponse` ma dokładny kształt.
// `sessionGeneration?: number` odpowiada Rust `BridgeResponse.session_generation: Option<u64>` z
// `#[serde(default, skip_serializing_if = "Option::is_none")]` (bridge.rs:661-664) → pole opcjonalne, camelCase.
export type _EngineResult = Expect<
  Equal<
    EngineBridgeResult,
    | { kind: 'state'; state: unknown }
    | { kind: 'render_layers'; layers: RenderLayersPayloadDto }
    | { kind: 'render_map'; map: MapViewDto }
    | { kind: 'render_frame'; frame: RenderLayersDto }
  >
>;
export type _EngineResponse = Expect<
  Equal<
    EngineBridgeResponse,
    {
      contractVersion: number;
      requestId: string;
      result: EngineBridgeResult;
      sessionGeneration?: number;
      siegeBattle?: SiegeBattlePayload;
      saveGame?: string;
      newGameCatalog?: NewGameCatalogDto;
      fieldPower?: FieldPowerQueryDto;
      tileYield?: HexYieldDto;
      unitCard?: UnitCardBridgeDto;
      cityPanel?: CityPanelBridgeDto;
      turnEvents?: TurnEventsBridgeDto;
      diploList?: DiploListBridgeDto;
      basketValidation?: BasketSidesValidationBridgeDto;
      powerRanking?: PowerRankingBridgeDto;
      gameEnd?: GameEndBridgeDto;
      fieldBattle?: FieldBattleOutcomeDto;
      fogToggle?: FogToggleDto;
    }
  >
>;
export type _NarrowResponse = Expect<
  Equal<
    BridgeResponse,
    {
      contractVersion: number;
      requestId: string;
      result: { kind: 'state'; state: unknown };
      sessionGeneration?: number;
      siegeBattle?: SiegeBattlePayload;
      saveGame?: string;
      newGameCatalog?: NewGameCatalogDto;
      fieldPower?: FieldPowerQueryDto;
      tileYield?: HexYieldDto;
      unitCard?: UnitCardBridgeDto;
      cityPanel?: CityPanelBridgeDto;
      turnEvents?: TurnEventsBridgeDto;
      diploList?: DiploListBridgeDto;
      basketValidation?: BasketSidesValidationBridgeDto;
      powerRanking?: PowerRankingBridgeDto;
      gameEnd?: GameEndBridgeDto;
      fieldBattle?: FieldBattleOutcomeDto;
      fogToggle?: FogToggleDto;
    }
  >
>;
/** Rust `new_game_catalog: Option<NewGameCatalogDto>` z `skip_serializing_if` → opcjonalne, nie `| null`. */
export type _EngineCatalog = Expect<Equal<EngineBridgeResponse['newGameCatalog'], NewGameCatalogDto | undefined>>;
export const CATALOG_RESPONSE_LITERAL = {
  contractVersion: 1,
  requestId: 'c',
  result: { kind: 'state', state: {} },
  newGameCatalog: {
    civs: {},
    cityNamesPools: {},
    eStartParams: {},
    uiParams: {},
    constants: {} as NewGameCatalogDto['constants'],
  },
} satisfies EngineBridgeResponse;
export type _NarrowSiege = Expect<Equal<BridgeResponse['siegeBattle'], SiegeBattlePayload | undefined>>;
export type _NarrowCatalog = Expect<Equal<BridgeResponse['newGameCatalog'], NewGameCatalogDto | undefined>>;
export type _NarrowSave = Expect<Equal<BridgeResponse['saveGame'], string | undefined>>;
export type _BridgeError = Expect<
  Equal<
    BridgeError,
    { code: BridgeErrorCode; message: string; siegeBattle?: SiegeBattleErrorDto; refusal?: BridgeRefusal }
  >
>;
/** D6-52: war refusal with a machine code (bridge.rs `BridgeRefusal`). */
export const BRIDGE_ERROR_REFUSAL = {
  code: 'engine_rejected',
  message: 'declare_war: no contact',
  refusal: 'no_contact',
} satisfies BridgeError;
export const BRIDGE_ERROR_ALREADY_AT_WAR = {
  code: 'engine_rejected',
  message: 'declare_war: already at war',
  refusal: 'already_at_war',
} satisfies BridgeError;
// @ts-expect-error — refusal code outside `peace_locked | no_contact | already_at_war`.
export const BAD_REFUSAL = { code: 'engine_rejected', message: 'x', refusal: 'war' } satisfies BridgeError;

/** Z2: literał (nie identyfikator) — `satisfies` sprawdza nadmiarowe klucze zawężonej koperty. */
export const SPEED_RESPONSE_NARROW_LITERAL = {
  contractVersion: 1,
  requestId: 'r',
  result: { kind: 'state', state: {} },
  siegeBattle: { cityId: 19, phase: 'running', actions: [], speedIdx: 3, speedMul: 8.0 },
} satisfies BridgeResponse;
export const SAVE_RESPONSE_NARROW_LITERAL = {
  contractVersion: 1,
  requestId: 'save',
  result: { kind: 'state', state: {} },
  saveGame: '{"version":2}',
} satisfies BridgeResponse;
// @ts-expect-error — zawężona koperta niesie tylko `result.kind = 'state'`.
export const BAD_NARROW_MAP = { contractVersion: 1, requestId: 'm', result: { kind: 'render_map', map: {} } } satisfies BridgeResponse;

// 6e. View-model ramki i mapy.
export type _HexCoord = Expect<Equal<RenderHexCoordDto, { q: number; r: number }>>;
export type _FogCode = Expect<Equal<FogStateCode, 0 | 1 | 2>>;
export type _FogView = Expect<Equal<FogViewDto, { state: FogStateCode[] }>>;
export type _FogReveal = Expect<
  Equal<FogRevealDto, { revealAllLand: boolean; riverRevealKeys: RenderHexCoordDto[] | null }>
>;
export type _Viewer = Expect<Equal<ViewerDto, { ownerId: number; fogActive: boolean }>>;
export type _MapView = Expect<
  Equal<
    MapViewDto,
    {
      width: number;
      height: number;
      seed: number;
      hexes: RenderNestedDto[];
      rivers: RenderNestedDto[];
      riverRenderPaths: RenderHexCoordDto[][];
    }
  >
>;
export type _Frame = Expect<
  Equal<
    RenderLayersDto,
    {
      contractVersion: number;
      viewer: ViewerDto;
      turn: number;
      hexState: RenderNestedDto[];
      fog: FogViewDto;
      owners: RenderNestedDto[];
      cities: RenderNestedDto[];
      units: RenderNestedDto[];
      stacks: RenderNestedDto;
      sieges: RenderNestedDto[];
      wonders: RenderNestedDto[];
      territory: RenderNestedDto;
      overlays: RenderNestedDto;
      battle: RenderNestedDto | null;
      reveal?: FogRevealDto;
    }
  >
>;
export type _TerritoryRanges = Expect<
  Equal<TerritoryRangesDto, { byOwner: RenderNestedDto[]; borders: RenderNestedDto[] }>
>;
export type _LayersPayload = Expect<
  Equal<
    RenderLayersPayloadDto,
    { fog: FogViewDto; fogActive: boolean; reveal: FogRevealDto; territory: TerritoryRangesDto }
  >
>;

// 6f. Negatywne dla Z3: `bool` w Rust nie przyjmuje `null` (serde odrzuca), `Option` przyjmuje.
// @ts-expect-error — `foundCityMode: null` odrzucane (`bool`, nie `Option<bool>`).
export const BAD_UI_FOUND_NULL: RenderUiParams = { foundCityMode: null };
// @ts-expect-error — `buildModeOpen: null` odrzucane (`bool`).
export const BAD_UI_BUILD_NULL: RenderUiParams = { buildModeOpen: null };
// @ts-expect-error — `wonderActive: null` odrzucane (`bool`).
export const BAD_UI_WONDER_NULL: RenderUiParams = { wonderActive: null };
// @ts-expect-error — `unitSelectedAfterBuildOpen: null` odrzucane (`bool`).
export const BAD_UI_AFTER_NULL: RenderUiParams = { unitSelectedAfterBuildOpen: null };
/** `Option<T>` przyjmuje `null` (pola `selectedUnitId`, `hover`, `activeImprovementKey`). */
export const OK_UI_OPTION_NULL = { selectedUnitId: null, hover: null, activeImprovementKey: null } satisfies RenderUiParams;
// @ts-expect-error — maszyna spoza `PlayableSiegeMachineKind` (Z3, mutant E19).
export const BAD_MACHINE: SiegeBattleResultDto['consumedMachines'] = ['katapulta'];

// ─── 8. GetFieldPower (R-CLAUDE-FIELD-POWER-DTO-B-20261221) ──────────────────

/** `fieldPower` odpowiedzi = `Option<FieldPowerQueryDto>` + `skip_serializing_if` → opcjonalne, nie `| null`. */
export type _EngineFieldPower = Expect<Equal<EngineBridgeResponse['fieldPower'], FieldPowerQueryDto | undefined>>;
export type _NarrowFieldPower = Expect<Equal<BridgeResponse['fieldPower'], FieldPowerQueryDto | undefined>>;
/** Wpis odpowiedzi trafia bez konwersji do `UnitContextTooltipInput.fieldPower` (linia „Moc pola”). */
export type _FieldPowerFeedsTooltip = Expect<
  Equal<UnitFieldPowerDto['power'], UnitContextTooltipInput['fieldPower']>
>;
export const FIELD_POWER_RESPONSE_LITERAL = {
  contractVersion: 1,
  requestId: 'fp',
  result: { kind: 'state', state: {} },
  fieldPower: { units: [{ unitId: 7, power: { attack: 12.5, defense: 8, total: 20.5 } }] },
} satisfies EngineBridgeResponse;

// ─── 9. GetTileYield (R-CLAUDE-TILE-YIELD-A2-20261222) ───────────────────────

/** `tileYield` odpowiedzi = `Option<HexYieldDto>` + `skip_serializing_if` → opcjonalne, nie `| null`. */
export type _EngineTileYield = Expect<Equal<EngineBridgeResponse['tileYield'], HexYieldDto | undefined>>;
export type _NarrowTileYield = Expect<Equal<BridgeResponse['tileYield'], HexYieldDto | undefined>>;
/** Rodzaje linii rozbicia = Rust `HexYieldPartKind` (snake_case). */
export type _PartKinds = Expect<Equal<HexYieldPartKind, 'terrain' | 'forest' | 'river' | 'improvement'>>;
/** Linia rozbicia: `key` zawsze obecny (`null` poza ulepszeniem), delta = 3 pola miasta. */
export type _LineShape = Expect<
  Equal<HexYieldLineDto, { kind: HexYieldPartKind; key: string | null; delta: HexYieldDeltaDto }>
>;
export type _ValuesKeys = Expect<
  Equal<keyof HexYieldValuesDto, 'food' | 'labor' | 'tax' | 'wood' | 'stone' | 'clay' | 'ore' | 'ironOre'>
>;
export type _ProductionKeys = Expect<
  Equal<keyof HexResourceProductionDto, 'improvementKey' | 'resourceKey' | 'amount'>
>;
// bridge_contract.rs: las = wiersz `Las (nakładka)` z terrain-yields.json (żywność −1, praca +3, podatek +2)
export const TILE_YIELD_RESPONSE_LITERAL = {
  contractVersion: 1,
  requestId: 'ty',
  result: { kind: 'state', state: {} },
  tileYield: {
    hex: { q: 2, r: 3 },
    era: 1,
    total: { food: 1, labor: 5, tax: 3, wood: 20, stone: 2, clay: 0, ore: 0, ironOre: 0 },
    parts: [
      { kind: 'terrain', key: null, delta: { food: 2, labor: 2, tax: 1 } },
      { kind: 'forest', key: null, delta: { food: -1, labor: 3, tax: 2 } },
      { kind: 'improvement', key: 'tartak', delta: { food: 0, labor: 3, tax: 3 } },
    ],
    production: [{ improvementKey: 'kamieniolom', resourceKey: 'kamien', amount: 50 }],
  },
} satisfies EngineBridgeResponse;

// ─── GetTurnEvents: wpis bez zer, `negative` tylko `true` ────────────────────
/** Rust pomija `negative`, gdy karta nie jest negatywna (nigdy `false`), więc typ to `true` albo brak. */
export type _TurnEventNegative = Expect<Equal<TurnEventBridgeDto['negative'], true | undefined>>;
/** `subtitle` pomijany, gdy brak (nigdy `null`). */
export type _TurnEventSubtitle = Expect<Equal<TurnEventBridgeDto['subtitle'], string | undefined>>;
export type _TurnEventsGaps = Expect<Equal<TurnEventsBridgeDto['gaps'], string[]>>;

// ─── GetDiploList: wpis bez zer, `isCityState` tylko `true`, poziom 0–4 ─────
/** Rust pomija `isCityState`, gdy `false` (nigdy `false`). */
export type _DiploIsCityState = Expect<Equal<DiploListEntryBridgeDto['isCityState'], true | undefined>>;
/** Poziom relacji to tylko 0–4. */
export type _DiploTier = Expect<Equal<DiploListEntryBridgeDto['tier'], 0 | 1 | 2 | 3 | 4>>;
/** Opcjonalne pola listy (`treatyKinds`) pomijane, gdy puste — nigdy `null`. */
export type _DiploTreatyKinds = Expect<Equal<DiploListEntryBridgeDto['treatyKinds'], import('./bridgeTypes').DiploTreatyKindBridge[] | undefined>>;
/** Luki odpowiedzi: lista napisów (kolejność w `diploList.ts`). */
export type _DiploGaps = Expect<Equal<DiploListBridgeDto['gaps'], string[]>>;
