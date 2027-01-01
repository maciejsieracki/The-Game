/**
 * controller/bridgeTypes.ts — typy TS kontraktu mostu silnika (R-RUSTPORT-P4-411-TS-TYPES-Q1, #411 = 403-D).
 *
 * Lustro JSON `rust-port/engine/src/bridge.rs` @ baza `3f98dd284`:
 *  - `EngineCommand` (`#[serde(tag = "kind", rename_all = "snake_case")]`, pola wariantów snake_case,
 *    bo `rename_all` na enumie zmienia tylko nazwy wariantów): 23 warianty (21 + `get_field_power`, `get_tile_yield`), lista = `COMMAND_KINDS`
 *    w `rust-port/engine/tests/bridge_contract.rs:34-54`;
 *  - `BridgeResult` (`tag = "kind"`, 4 warianty) i `BridgeResponse` (camelCase) z polami
 *    rodzeństwa `siegeBattle?`, `saveGame?` i `newGameCatalog?` (`skip_serializing_if = Option::is_none`);
 *  - `BridgeError` z `siegeBattle?: SiegeBattleErrorDto`;
 *  - `SiegeBattlePayload` i jego DTO (`engine/src/domain/siege_battle_apply.rs`), w tym
 *    `speedIdx?` / `speedMul?` (D-407-1);
 *  - `RenderUiParams` (`engine/src/domain/render_frame.rs:131`, `deny_unknown_fields`).
 *
 * D-411-1: TYLKO typy i cienkie budowniczowie komend. Bez logiki gry, bez wołania Tauri,
 * bez zmiany frontu serwowanego przez okno (przełączenie okna i klej Tauri = #410).
 *
 * Reguła wymagane/opcjonalne: pole Rust bez `Option` i bez `#[serde(default)]` = wymagane;
 * `Option<T>` + `skip_serializing_if` = `?: T` (silnik pomija klucz); `Option<T>` bez
 * `skip_serializing_if` = `T | null` (silnik wysyła `null`); `#[serde(default)]` na polu komendy =
 * `?:` (silnik przyjmuje brak klucza). Liczby `u64`/`i64`/`f64` = `number` (identyfikatory ≤ 2^53-1).
 * Zagnieżdżone DTO bitwy (akcje, ramka, scena startu, wynik zdobycia) są nieprzezroczyste —
 * konsument to renderer Rust (`renderer/src/battle/playback.rs`), nie panele TS.
 */
import type {
  FieldPowerDto,
  HexCoord,
  MapViewDto,
  RenderLayersDto,
  RenderLayersPayloadDto,
  UnitCardBadgesDto,
  UnitCardCombatDisplayDto,
} from '../viewmodel/types';
// Tylko typ (znika po kompilacji); `newGameCatalog.ts` NIE importuje `bridgeTypes.ts`, więc brak cyklu.
import type { NewGameCatalogDto } from './newGameCatalog';

// ─── Wejścia komend ──────────────────────────────────────────────────────────

/** `PositionDto` (`engine/src/domain/types.rs:119`): `x`, `y` (`u16`), bez `rename_all`. */
export interface PositionDto {
  x: number;
  y: number;
}

/** `StartGameParams` (DTO kreatora, camelCase) — kształt poza zakresem #411 (NIE_ZMIERZONO tutaj). */
export type StartGameParams = Readonly<Record<string, unknown>>;

/**
 * `RenderUiParams` (`render_frame.rs:131`): `#[serde(default, rename_all = "camelCase",
 * deny_unknown_fields)]` — każde pole można pominąć; `Option` przyjmuje też `null`.
 * Typ zamknięty: nieznany klucz (np. `selected`) silnik odrzuca.
 */
export interface RenderUiParams {
  selectedUnitId?: number | null;
  hover?: PositionDto | null;
  foundCityMode?: boolean;
  wonderActive?: boolean;
  buildModeOpen?: boolean;
  activeImprovementKey?: string | null;
  unitSelectedAfterBuildOpen?: boolean;
}

// ─── EngineCommand: 19 wariantów (bridge.rs:30-130) ─────────────────────────

export type EngineCommand =
  /** `CreateSession { #[serde(default)] params }`. */
  | { kind: 'create_session'; params?: StartGameParams }
  /** `AddPlayer { id: u64, name: String }`. */
  | { kind: 'add_player'; id: number; name: string }
  /** `SelectUnit { unit_id: u64 }`. */
  | { kind: 'select_unit'; unit_id: number }
  /** `MoveUnit { unit_id, destination, #[serde(default, skip_serializing_if)] attack_unit_id }` (P4-1H Q6). */
  | { kind: 'move_unit'; unit_id: number; destination: PositionDto; attack_unit_id?: number }
  /** `CancelPlannedMarch { unit_id: u64, force: bool }` (oba wymagane). */
  | { kind: 'cancel_planned_march'; unit_id: number; force: boolean }
  /** `DisbandUnit { unit_id: u64 }` (R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231): disband one human unit. */
  | { kind: 'disband_unit'; unit_id: number }
  /**
      * `ResolveFieldBattle` (R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224; web `onAuto` -> `doMapAutoResolve`): resolves the
      * field battle waiting after a march attack. Answer: `State` + `fieldBattle`. Without an open window: `engine_rejected`.
   */
  | { kind: 'resolve_field_battle' }
  /**
   * `CancelFieldBattle` (web `onCancel` -> `hidePreBattle()`): closes the pre-battle window without resolving it.
   */
  | { kind: 'cancel_field_battle' }
  /**
   * `ToggleDevFogFull` (R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101; web `toggleDevFogFull`, `main.ts:13577`, F key).
   * Answer: `State` (state unchanged) + `fogToggle`; no `stateChanged`. Requires `sessionGeneration`.
   */
  | { kind: 'toggle_dev_fog_full' }
  /**
   * `ToggleDevRevealAllLand` (R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101; web `toggleDevRevealAllLand`, `main.ts:13592`, M key).
   * Answer: `State` (state unchanged) + `fogToggle`; no `stateChanged`. Requires `sessionGeneration`.
   */
  | { kind: 'toggle_dev_reveal_all_land' }
  /**
   * `FoundFirstCity { #[serde(default, skip_serializing_if)] position }` (R-CLAUDE-SESJA-AI-B-20261220): pierwsze miasto
   * człowieka (web `tryFoundPlayerCityAt`). Brak `position` = `start_plan.playerStartHex`; klucz pomijany, gdy brak.
   */
  | { kind: 'found_first_city'; position?: PositionDto }
  /**
   * `FoundCity { position }` (R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231, D6-115): found a later city of the human player
   * (web `tryFoundPlayerCityAt`, `main.ts:16451-16530`). `position` is required. A refusal is a bridge error whose
   * `refusal` is one of `FoundCityRefusal` (read it with `foundCityRefusalOf`).
   */
  | { kind: 'found_city'; position: PositionDto }
  /**
   * `GetFieldPower { unit_ids: Vec<u64> }` (R-CLAUDE-FIELD-POWER-DTO-A1-20261221): Moc pola jednostek
   * (web `fieldPower`, `game/unit-power.ts:113`). Odpowiedź: `State` (stan bez zmian) + `fieldPower`.
   */
  | { kind: 'get_field_power'; unit_ids: number[] }
  /**
   * `GetTileYield { q: i32, r: i32 }` (R-CLAUDE-TILE-YIELD-A2-20261222): plony heksa `(q, r)` do panelu kafla
   * (web `fullTileYield` / `yieldParts`, `hexContextTooltip.ts:262-279`). Odpowiedź: `State` (stan bez zmian) +
   * `tileYield`. Heks poza mapą = błąd `engine_rejected`.
   */
  | { kind: 'get_tile_yield'; q: number; r: number }
  /**
   * `GetUnitCard { unit_id: u64 }` (R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223): karta jednostki gracza-człowieka
   * (web `unitCardCombatFor`, `main.ts:33134`). Odpowiedź: `State` (stan bez zmian) + `unitCard`. Jednostka obca dostaje
   * kartę tylko wtedy, gdy silnik pokazuje ją aktywnemu fotelowi według reguły mgły (przy wyłączonej mgle każda).
   * Nieznane id i jednostka obca ukryta we mgle dają ten sam błąd `engine_rejected`. Jednostka obca bez wpisu na mapie
   * jest przy włączonej mgle ukryta tak samo (nie leży w żadnym widocznym heksie); własna jednostka aktywnego fotela
   * jest zawsze odpowiadana.
   */
  | { kind: 'get_unit_card'; unit_id: number }
  /**
   * `GetCityPanel { city_id: u64 }` (R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223): dane panelu miasta aktywnego fotela
   * (web `showCityPanel`, `ui/cityPanel.ts:12538`; otwarcie z własnego miasta, `main.ts:32635`). Odpowiedź: `State`
   * (stan bez zmian) + `cityPanel`. Obce i nieznane miasto dają ten sam błąd `engine_rejected`. Luki w `gaps`, nie zera.
   */
  | { kind: 'get_city_panel'; city_id: number }
  /**
   * `GetTurnEvents` (R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224): lista wydarzeń tury aktywnego fotela (web
   * `collectTurnEventsUncached`, `main.ts:18843`). Bez parametrów. Odpowiedź: `State` (stan bez zmian) + `turnEvents`.
   * Źródła, których silnik nie niesie, są w `gaps`.
   */
  | { kind: 'get_turn_events' }
  /**
   * `GetDiploList` (R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224): lista cywilizacji dyplomacji aktywnego fotela (web
   * `buildPlayerDiploListEntries`, `main.ts:8365`). Bez parametrów. Odpowiedź: `State` (stan bez zmian) + `diploList`.
   * Luki w `gaps`, nie zera.
   */
  | { kind: 'get_diplo_list' }
  /**
   * `GetPowerRanking` (R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231): player power components and the country ranking for
   * the power overlay (web `buildPowerOverlayData`, `main.ts` around line 19154). No parameters. Answer: `State` (state
   * unchanged) + `powerRanking`. Gaps are listed in `gaps`, never zeros.
   */
  | { kind: 'get_power_ranking' }
  /**
   * `GetGameEnd` (R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231): end of game (web `buildVictoryScreenData`, `main.ts:43488`).
   * No parameters. Answer: `State` (state unchanged) + `gameEnd`, once the game has ended.
   */
  | { kind: 'get_game_end' }
  /** `AdvanceTurn`. */
  | { kind: 'advance_turn' }
  /** `GetState`. */
  | { kind: 'get_state' }
  /** `DeclareWar { declarer: u64, target: u64 }` (kontrakt; adaptery dziś odrzucają). */
  | { kind: 'declare_war'; declarer: number; target: number }
  /** `GetRenderLayers { seat?: u64 }` → `BridgeResult::RenderLayers`. */
  | { kind: 'get_render_layers'; seat?: number }
  /** `GetRenderMap` → `BridgeResult::RenderMap`. */
  | { kind: 'get_render_map' }
  /** `GetRenderFrame { seat?, ui? }` → `BridgeResult::RenderFrame`. */
  | { kind: 'get_render_frame'; seat?: number; ui?: RenderUiParams }
  /** `StartSiegeStorm { city_id: u64, unit_id: u64 }` → `State` + `siegeBattle`. */
  | { kind: 'start_siege_storm'; city_id: number; unit_id: number }
  /** `StepSiegeBattle { wall_ms: WallMs }` (`WallMs(f64)`, `transparent`; skończone, ≥ 0). */
  | { kind: 'step_siege_battle'; wall_ms: number }
  /** `SkipSiegeBattle`. */
  | { kind: 'skip_siege_battle' }
  /** `FinishSiegeBattle` (emituje `StateChanged`). */
  | { kind: 'finish_siege_battle' }
  /** `AbortSiegeBattle`. */
  | { kind: 'abort_siege_battle' }
  /**
   * `SetSiegeBattleSpeed { idx: i64, #[serde(default)] clamp: bool }` (D-407-1). `idx` musi być
   * liczbą CAŁKOWITĄ w JSON (serde `i64` odrzuca `3.0`/`3.5`) — patrz `setSiegeBattleSpeed` (D-411-2).
   */
  | { kind: 'set_siege_battle_speed'; idx: number; clamp?: boolean }
  /** `SaveGame` → `State` + `saveGame` (tekst JSON zapisu). */
  | { kind: 'save_game' }
  /** `LoadGame { save: String }` (tekst JSON zapisu; emituje `StateChanged`). */
  | { kind: 'load_game'; save: string };

export type EngineCommandKind = EngineCommand['kind'];

/** Warianty komend bitwy oblężniczej (`EngineCommand::is_siege_battle`, `bridge.rs:134-144`). */
export type SiegeBattleCommand = Extract<
  EngineCommand,
  {
    kind:
      | 'start_siege_storm'
      | 'step_siege_battle'
      | 'skip_siege_battle'
      | 'finish_siege_battle'
      | 'abort_siege_battle'
      | 'set_siege_battle_speed';
  }
>;

// ─── Odpowiedź GetFieldPower (view-model/src/units.rs:104-127) ───────────────

/** `UnitFieldPowerDto` (camelCase, `deny_unknown_fields`): Moc pola jednej jednostki (`unitId` = `UnitId` jako liczba). */
export interface UnitFieldPowerDto {
  unitId: number;
  power: FieldPowerDto;
}

/** `FieldPowerQueryDto` (camelCase): jeden wpis na każde żądane id, w kolejności żądania. */
export interface FieldPowerQueryDto {
  units: UnitFieldPowerDto[];
}

// ─── Odpowiedź GetUnitCard (view-model/src/unit_card.rs) ─────────────────────

/**
 * `UnitCardDto` z mostu (camelCase, `deny_unknown_fields`): karta jednostki = wartości bojowe, odznaki, żywotność
 * i luki. NIE jest podzbiorem `UnitCardDto` z `viewmodel/types.ts`: ma pole `gaps`, którego tam nie ma, a nie niesie
 * pól `label`, `category`, `owner`, `power`, `status`, `displayName`, `buildingBonusLabel` (poza zakresem
 * R3D-D3-KARTA; kandydaci D6).
 */
export interface UnitCardBridgeDto {
  unitId: number;
  unitType: string;
  combat: UnitCardCombatDisplayDto;
  badges: UnitCardBadgesDto;
  vitals: UnitCardVitalsBridgeDto;
  /** Wpisy luk: wartości, których stan silnika nie niesie (dziś `pancerzBonusProc`). Pusta = pełne dane. */
  gaps: string[];
}

/** `UnitCardVitalsDto` (camelCase): żywotność i ruch karty (`mov` = `movMax` stosu, `rng` = web `zasieg`). */
export interface UnitCardVitalsBridgeDto {
  hp: number;
  hpMax: number;
  ruchLeft: number;
  ruchMax: number;
  mov: number;
  rng: number;
}

// ─── Odpowiedź GetTileYield (view-model/src/tile_yield.rs) ───────────────────

/** `HexYieldValuesDto` (camelCase): pełny plon heksa (web `TileYield`, `economy.ts:427`), każde pole `>= 0`. */
export interface HexYieldValuesDto {
  food: number;
  labor: number;
  /** web `handel` (etykieta UI „Podatek”). */
  tax: number;
  wood: number;
  stone: number;
  clay: number;
  ore: number;
  ironOre: number;
}

/** `HexYieldDeltaDto` (camelCase): ze znakiem wkład jednej linii rozbicia w żywność / pracę / podatek. */
export interface HexYieldDeltaDto {
  food: number;
  labor: number;
  tax: number;
}

/** `HexYieldPartKind` (snake_case): źródło linii rozbicia. */
export type HexYieldPartKind = 'terrain' | 'forest' | 'river' | 'improvement';

/**
 * Rust `HexYieldPartDto` (camelCase): jedna linia rozbicia (teren, las, rzeka, ulepszenie). Nazwa TS inna niż
 * `HexYieldPartDto` w `viewmodel/types.ts` (tamten niesie `label`; ten jest surowym DTO silnika).
 */
export interface HexYieldLineDto {
  kind: HexYieldPartKind;
  /** Klucz ulepszenia dla `improvement`, inaczej `null` (Rust `Option` bez `skip_serializing_if`). */
  key: string | null;
  delta: HexYieldDeltaDto;
}

/** `HexResourceProductionDto` (camelCase): zasób terytorium produkowany przez ulepszenie heksa (`> 0`). */
export interface HexResourceProductionDto {
  improvementKey: string;
  resourceKey: string;
  amount: number;
}

/**
 * `HexYieldDto` (camelCase, `deny_unknown_fields`): plony jednego heksa. `era` = epoka widza skalująca ulepszenia;
 * `parts` w kolejności weba: teren, las, rzeka, ulepszenia. „Moc pola” NIE należy do tego DTO (per jednostka:
 * `get_field_power`).
 */
export interface HexYieldDto {
  hex: HexCoord;
  era: number;
  total: HexYieldValuesDto;
  parts: HexYieldLineDto[];
  production: HexResourceProductionDto[];
}

// ─── Odpowiedzi bitwy oblężniczej (siege_battle_apply.rs) ────────────────────

/** `SiegeBattlePhaseDto` (`siege_battle_apply.rs:443`, snake_case). */
export type SiegeBattlePhaseDto = 'running' | 'finished' | 'applied' | 'aborted';

/** `view_model::BattleWinner` (`view-model/src/battle.rs:163`, lowercase). */
export type BattleWinnerDto = 'atakujacy' | 'obronca' | 'remis';

/** `PlayableSiegeMachineKind` (`playable.rs:738`, lowercase). */
export type SiegeBattleMachineKindDto = 'taran' | 'wieza';

/** Zagnieżdżone DTO bitwy nierozpisane w #411 (`BattleActionDto`, `BattleFrameDto`, `BattleSetupDto`, `CityCaptureResultDto`). */
export type BattleNestedDto = Readonly<Record<string, unknown>>;

/** `SiegeBattleUnitRefDto` (camelCase). `unitId` to NAPIS (id rosteru; milicja: id syntetyczne). */
export interface SiegeBattleUnitRefDto {
  battleId: number;
  unitId: string;
  /** `atk` / `def` (w Rust `String`). */
  side: string;
}

/** `SiegeUnitHpDto` (camelCase). */
export interface SiegeUnitHpDto {
  unitId: number;
  hp: number;
}

/** `CityCaptureRequested` (camelCase), hak T8 (#354). */
export interface CityCaptureRequestedDto {
  cityId: number;
  attackerOwnerId: number;
  anchorUnitId: number;
}

/** `CaptureReportRowDto` (camelCase): one capture report row (web `CaptureReportRow`). Texts are engine strings in Polish. */
export interface CaptureReportRowDto {
  label: string;
  value: string;
  tone?: 'gain' | 'loss' | 'info';
  group?: 'przejete' | 'lup' | 'strata';
  /** Web `collapsible: true` (stock resources in the collapsed section); absent when web does not set it. */
  collapsible?: boolean;
}

/** `CityCaptureReportDto` (camelCase), the `report` field of `CityCaptureResultDto` (R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101). */
export interface CityCaptureReportDto {
  kind: 'zwykle' | 'stolica' | 'eliminacja';
  cityId: string;
  cityName: string;
  /** City hex (q, r) for camera positioning; the camera is not part of this DTO. */
  hex: { q: number; r: number };
  eliminatedCivLabel?: string;
  rows: CaptureReportRowDto[];
  victimRows: CaptureReportRowDto[];
}

/** `SiegeNoBattleCaptureDto` (camelCase): a city taken without a battle (`StartSiegeStorm`, pin `main.ts:36830-36834`). */
export interface SiegeNoBattleCaptureDto {
  consumedMachines: SiegeBattleMachineKindDto[];
  /** `CityCaptureResultDto` (report decoder: `decodeCityCaptureReport` in `cityCaptureReport.ts`). */
  capture: BattleNestedDto;
}

/** `SiegeBattleResultDto` (camelCase): wynik `FinishSiegeBattle`. */
export interface SiegeBattleResultDto {
  winner: BattleWinnerDto;
  roundNo: number;
  wallBreached: boolean;
  captureBlocked: boolean;
  captureRequested?: CityCaptureRequestedDto;
  capture?: BattleNestedDto;
  removedUnitIds: number[];
  hp: SiegeUnitHpDto[];
  consumedMachines: SiegeBattleMachineKindDto[];
  siegeEnded: boolean;
}

/** `SiegeTowerShooterDto` (camelCase); oba pola pomijane, gdy `None`. */
export interface SiegeTowerShooterDto {
  typ?: string;
  jednostka?: string;
}

/**
 * `SiegeBattlePayload` (`siege_battle_apply.rs:523`, camelCase) — pole `siegeBattle` odpowiedzi.
 * Wymagane: `cityId`, `phase`, `actions` (może być pusta). `units` pomijane, gdy pusta tablica
 * (`Vec::is_empty`). `speedIdx`/`speedMul` tylko w odpowiedzi `SetSiegeBattleSpeed` (D-407-1).
 */
export interface SiegeBattlePayload {
  cityId: number;
  phase: SiegeBattlePhaseDto;
  units?: SiegeBattleUnitRefDto[];
  actions: BattleNestedDto[];
  frame?: BattleNestedDto;
  result?: SiegeBattleResultDto;
  setup?: BattleNestedDto;
  towerShooter?: SiegeTowerShooterDto;
  /** Capture without a battle (only the `StartSiegeStorm` response, phase `applied`, no scene). */
  noBattleCapture?: SiegeNoBattleCaptureDto;
  speedIdx?: number;
  speedMul?: number;
}

/**
 * `SiegeBattleErrorDto` (`siege_battle_apply.rs:253`): `tag = "code"`, kody snake_case,
 * pola camelCase (`rename_all_fields`). 20 wariantów.
 */
export type SiegeBattleErrorDto =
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
  | { code: 'abort_not_allowed'; cityId: number };

export type SiegeBattleErrorCode = SiegeBattleErrorDto['code'];

// ─── Koperty mostu ───────────────────────────────────────────────────────────

/**
 * `BridgeResult` (`bridge.rs:190-206`, `tag = "kind"`). `S` = `PlayableState` (kształt poza #411).
 * `render_map` / `render_frame` są `transparent` (DTO view-model 1:1).
 */
export type EngineBridgeResult<S = unknown> =
  | { kind: 'state'; state: S }
  | { kind: 'render_layers'; layers: RenderLayersPayloadDto }
  | { kind: 'render_map'; map: MapViewDto }
  | { kind: 'render_frame'; frame: RenderLayersDto };

/** `BridgeResponse` (`bridge.rs:211-225`, camelCase) z pełnym `BridgeResult`. */
export interface EngineBridgeResponse<S = unknown> {
  contractVersion: number;
  requestId: string;
  result: EngineBridgeResult<S>;
  /** Opaque Rust-owned session identity; required by the client for renderer reads. */
  sessionGeneration?: number;
  siegeBattle?: SiegeBattlePayload;
  saveGame?: string;
  /**
   * Rust `BridgeResponse.new_game_catalog: Option<NewGameCatalogDto>` (`bridge.rs:675-677`,
   * `#[serde(default, skip_serializing_if = "Option::is_none")]`, camelCase) → `?:`. Odpowiedź tylko
   * komendy katalogu kreatora; pozostałe komendy pomijają klucz.
   */
  newGameCatalog?: NewGameCatalogDto;
  /**
   * Rust `BridgeResponse.field_power: Option<FieldPowerQueryDto>` (`bridge.rs:746-750`,
   * `skip_serializing_if = "Option::is_none"`, camelCase) → `?:`. Tylko odpowiedź `get_field_power`.
   */
  fieldPower?: FieldPowerQueryDto;
  /**
   * Rust `BridgeResponse.tile_yield: Option<HexYieldDto>` (`bridge.rs`, `skip_serializing_if = "Option::is_none"`,
   * camelCase) → `?:`. Tylko odpowiedź `get_tile_yield`.
   */
  tileYield?: HexYieldDto;
  /**
   * R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223: Rust `BridgeResponse.unit_card: Option<UnitCardDto>` (camelCase)
   * → `?:`. Tylko odpowiedź `get_unit_card`.
   */
  unitCard?: UnitCardBridgeDto;
  /**
   * R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: Rust `BridgeResponse.city_panel: Option<CityPanelDto>` (camelCase)
   * → `?:`. Tylko odpowiedź `get_city_panel`.
   */
  cityPanel?: CityPanelBridgeDto;
  /**
   * R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224: Rust `BridgeResponse.turn_events: Option<TurnEventsDto>` (camelCase)
   * → `?:`. Tylko odpowiedź `get_turn_events`.
   */
  turnEvents?: TurnEventsBridgeDto;
  /**
   * R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224: Rust `BridgeResponse.diplo_list: Option<DiploListDto>` (camelCase)
   * → `?:`. Tylko odpowiedź `get_diplo_list`.
   */
  diploList?: DiploListBridgeDto;
  /** `GetPowerRanking` → `power_ranking: Option<PowerRankingDto>` (`skip_serializing_if`, so optional). */
  powerRanking?: PowerRankingBridgeDto;
  /**
   * R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231: Rust `BridgeResponse.game_end: Option<GameEndDto>` (camelCase) becomes `?:`.
   * Present on state answers once the game has ended, and in the `get_game_end` answer. Absent = the game still runs.
   */
  gameEnd?: GameEndBridgeDto;
  /**
      * R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: Rust `BridgeResponse.field_battle: Option<FieldBattleOutcome>`
      * (`skip_serializing_if = "Option::is_none"`, camelCase) → `?:`. Only the `resolve_field_battle` answer.
   */
  fieldBattle?: FieldBattleOutcomeDto;
  /**
   * R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101: Rust `BridgeResponse.fog_toggle: Option<FogToggleDto>`
   * (camelCase) → `?:`. Only the `toggle_dev_fog_full` / `toggle_dev_reveal_all_land` answers.
   */
  fogToggle?: FogToggleDto;
}

/** Rust `FogToggleDto` (camelCase): state of the session fog switches (web `fogOn`, `revealAllLand`). */
export interface FogToggleDto {
  fogOn: boolean;
  revealAllLand: boolean;
}

/** Rust `FieldBattleWinner` (`snake_case`): result of the automatic field battle resolution. */
export type FieldBattleWinnerDto = 'none' | 'tie' | 'attacker' | 'defender';

/**
 * Rust `FieldBattleOutcome` (`field_battle.rs`, camelCase): result of `resolve_field_battle`. `mAtk` / `mDef` = combat
 * strength of the sides (`rosterFieldPowerM` / `effectiveDefenderM`), straty w procentach (`resolveAutoBattleByPower`),
    * deaths by unit id.
 */
export interface FieldBattleOutcomeDto {
  winner: FieldBattleWinnerDto;
  mAtk: number;
  mDef: number;
  lossAtkPct: number;
  lossDefPct: number;
  deadAttackerIds: number[];
  deadDefenderIds: number[];
}

/**
    * Rust `PlayableFieldBattle` (`field_battle.rs`, camelCase): the `fieldBattle` field of the game STATE (field battle pre-battle
    * window waiting after a march with attack). Present only while the window is open (`skip_serializing_if`). `atkStart` = positions of
    * the attackers at the moment of opening, `[id, q, r]`. `structBonusPct` = fort 100 / outpost 50 / 0 (web `dStructBonus4`);
    * `preBattleSzanseAtkPct` = the attacker's odds in percent (web `szanse4`).
 */
export interface FieldBattleWindowDto {
  attackerUnitId: number;
  defenderUnitId: number;
  battleQ: number;
  battleR: number;
  atkRosterIds: number[];
  defRosterIds: number[];
  atkStart: [number, number, number][];
  terrain: string;
  canRetreat: boolean;
  structBonusPct: number;
  preBattleSzanseAtkPct: number;
}

/**
 * Game state fields for the field battle (additive): `fieldBattle` only while the window is open, the counter whenever > 0.
 * Not intersected into a `PlayableState` type: the state shape is outside #411 and this repo has no such TS type
 * (`EngineBridgeResult<S = unknown>` above, `S` = `PlayableState`). The shape is pinned by
 * `FIELD_BATTLE_STATE_FIELDS` in `bridgeTypes.typetest.ts`; attach it where the state type is declared.
 */
export interface FieldBattleStateFieldsDto {
  fieldBattle?: FieldBattleWindowDto;
  fieldBattlesResolved?: number;
}

// ─── Odpowiedź GetCityPanel (view-model/src/city_panel.rs) ───────────────────

/**
 * `CityPanelDto` z mostu (camelCase, `deny_unknown_fields`): tożsamość miasta, populacja ze stanu, zasięg
 * (`cityRangeForPopulation`), id zbudowanych budynków, liczba garnizonu (`unitsOnCityHexForLaw`) i nazwy luk.
 * Pól plonów, żywności, kolejki, kultury i religii NIE ma; budynki są w `gaps` jako niepełna lista (R3D-D3-PANEL-MIASTA).
 * Pole z luką nie ma wartości i nie wolno go czytać jak zera.
 */
export interface CityPanelBridgeDto {
  cityId: number;
  ownerId: number;
  name: string;
  hex: { q: number; r: number };
  population: number;
  rangeRadius: number;
  builtBuildingIds: string[];
  garrisonCount: number;
  gaps: string[];
}

// ─── Odpowiedź GetTurnEvents (view-model/src/turn_events.rs) ─────────────────

/** Rodzaj karty z webowego `SidePanelEventKind` (`gra/src/ui/sidePanelHud.ts:35`). */
export type TurnEventKindBridge = 'science' | 'culture' | 'city' | 'unit' | 'enemy' | 'info' | 'diplo';

/**
 * Wpis listy wydarzeń (`TurnEventDto`, camelCase, `deny_unknown_fields`). `subtitle` i `negative` są POMIJANE, gdy brak
 * (nigdy `null`; `negative` nigdy `false`). Pól `hex`, `cityId`, `ownerId`, `action`, `origin`, `blocking`, `important` w tym
 * typie nie ma: silnik ich nie niesie (luka `polaWpisu`).
 */
export interface TurnEventBridgeDto {
  id: string;
  icon: string;
  /** Pusty napis = karta bez własnego tytułu (jak w webie). */
  title: string;
  subtitle?: string;
  kind: TurnEventKindBridge;
  negative?: true;
  turnCreated: number;
}

/** `TurnEventsDto` z mostu: wpisy w kolejności dziennika (najnowszy pierwszy) i nazwy luk w kolejności tabeli raportu. */
export interface TurnEventsBridgeDto {
  events: TurnEventBridgeDto[];
  gaps: string[];
}

// ─── Budowniczowie komend (D-411-1, D-411-2) ─────────────────────────────────

/**
 * `GetTurnEvents` (R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224). Bez parametrów: lista dotyczy aktywnego fotela.
 */
export function getTurnEvents(): Extract<EngineCommand, { kind: 'get_turn_events' }> {
  return { kind: 'get_turn_events' };
}

// ─── Odpowiedź GetDiploList (view-model/src/diplo_list.rs) ───────────────────

/** Rodzaj traktatu w liście dyplomacji (wire, `DIPLO_LIST_TREATY_KINDS`); etykietę daje front (`treatyDisplayLabel`). */
export type DiploTreatyKindBridge =
  | 'pakt_nieagresji'
  | 'sojusz_defensywny'
  | 'sojusz_pelny'
  | 'umowa_wymiany'
  | 'umowa_szlakow'
  | 'wasalizacja'
  | 'prawo_wojskowe_przemarszu'
  | 'otwarte_granice'
  | 'wspolna_walka_barbarzyncy';

/**
 * Wpis listy dyplomacji (`DiploListEntryDto`, camelCase, `deny_unknown_fields`). `isCityState` jest POMINIĘTY, gdy
 * `false`; `treatyKinds` jest pominięty, gdy pusty. Partnerzy: pusta tablica = „brak”; id gracza to fotel odpowiedzi.
 */
export interface DiploListEntryBridgeDto {
  ownerId: number;
  name: string;
  tier: 0 | 1 | 2 | 3 | 4;
  isCityState?: true;
  /** Kolor cywilizacji `#rrggbb` (web `kolorHex`); pominięty, gdy civs.json nie ma poprawnego koloru. */
  kolorHex?: string;
  zaufanie: number;
  population: number;
  armyCount: number;
  treatyKinds?: DiploTreatyKindBridge[];
  warPartnerIds: number[];
  alliancePartnerIds: number[];
  tradePartnerIds: number[];
}

/** `DiploListDto` z mostu: wpisy (rosnąco po `ownerId`) i nazwy luk w kolejności tabeli raportu. */
export interface DiploListBridgeDto {
  viewerOwnerId: number;
  entries: DiploListEntryBridgeDto[];
  gaps: string[];
}

/**
 * `GetDiploList` (R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224). Bez parametrów: lista dotyczy aktywnego fotela.
 */
export function getDiploList(): Extract<EngineCommand, { kind: 'get_diplo_list' }> {
  return { kind: 'get_diplo_list' };
}

// ─── GetPowerRanking answer (view-model/src/power_ranking.rs) ────────────────

/** Player power component (`PowerComponentDto`, camelCase). `military` is OMITTED when `false`. The front gives the label. */
export interface PowerComponentBridgeDto {
  key: string;
  rawCount: number;
  weight: number;
  points: number;
  military?: true;
}

/** Power ranking row (`PowerRankingRowDto`). `name` and `isPlayer` are OMITTED when absent. Integer values. */
export interface PowerRankingRowBridgeDto {
  ownerId: number;
  name?: string;
  power: number;
  powerMilitary: number;
  powerEconomic: number;
  rank: number;
  isPlayer?: true;
}

/** Absolute position among all living civilizations (`AbsoluteRankDto`). */
export interface AbsoluteRankBridgeDto {
  rank: number;
  total: number;
}

/**
 * `PowerRankingDto` from the bridge: player components, ranking (descending by `power`, from 1), absolute position
 * (omitted when the player is not in the ranking), and gap names in report-table order.
 */
export interface PowerRankingBridgeDto {
  viewerOwnerId: number;
  power: number;
  components: PowerComponentBridgeDto[];
  ranking: PowerRankingRowBridgeDto[];
  absoluteRank?: AbsoluteRankBridgeDto;
  gaps: string[];
}

/**
 * `GetPowerRanking` (R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231). No parameters: the overlay applies to the active seat.
 */
export function getPowerRanking(): Extract<EngineCommand, { kind: 'get_power_ranking' }> {
  return { kind: 'get_power_ranking' };
}

/**
 * `GetGameEnd` (R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231). No parameters.
 */
export function getGameEnd(): Extract<EngineCommand, { kind: 'get_game_end' }> {
  return { kind: 'get_game_end' };
}

/** Kind of game end (Rust `GameEndKind`, `rename_all = "lowercase"`). */
export type GameEndKindBridge = 'dominacja' | 'nauka' | 'przegrana';

/**
 * `GameEndDto` from the bridge (R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231; `view-model/src/game_end.rs`). A field without
 * data is omitted, and its name is in `gaps` (in the order of `KNOWN_GAME_END_GAPS`). `udzialMocy` only for `dominacja`.
 */
export interface GameEndBridgeDto {
  rodzaj: GameEndKindBridge;
  tura?: number;
  udzialMocy?: number;
  epoka?: string;
  cywilizacja?: string;
  gaps: string[];
}

/**
 * D-411-2: `SetSiegeBattleSpeed`. `idx` musi być bezpieczną liczbą całkowitą (serde `i64` odrzuca
 * `3.0`, a ułamek nie ma znaczenia w webie `_setSpeedIdx`). Brak cichego `Math.trunc`: ułamek, NaN
 * i ±Infinity = `RangeError` po stronie klienta (jawny błąd zamiast zaokrąglenia). Zawijanie /
 * przycinanie robi silnik (`clamp`), nie klient. `clamp` pominięte = `false` (wrap, `_cycleSpeed`).
 */
export function setSiegeBattleSpeed(
  idx: number,
  clamp?: boolean,
): Extract<EngineCommand, { kind: 'set_siege_battle_speed' }> {
  if (!Number.isSafeInteger(idx)) {
    throw new RangeError(`set_siege_battle_speed: idx musi być liczbą całkowitą (i64), dostałem ${String(idx)}`);
  }
  return clamp === undefined ? { kind: 'set_siege_battle_speed', idx } : { kind: 'set_siege_battle_speed', idx, clamp };
}

/**
 * `StepSiegeBattle { wall_ms }`. JSON nie niesie NaN/±Infinity (`JSON.stringify` daje `null`,
 * które serde odrzuca), więc wartość nieskończona = `RangeError`. Wartości ujemne odrzuca silnik
 * (`InvalidData`) — klient ich nie poprawia.
 */
export function stepSiegeBattle(wallMs: number): Extract<EngineCommand, { kind: 'step_siege_battle' }> {
  if (!Number.isFinite(wallMs)) {
    throw new RangeError(`step_siege_battle: wall_ms musi być skończone, dostałem ${String(wallMs)}`);
  }
  return { kind: 'step_siege_battle', wall_ms: wallMs };
}

/** `GetRenderFrame { seat?, ui? }`: klucze pomijane, gdy brak (jak `skip_serializing_if`). */
export function getRenderFrame(
  opts: { seat?: number; ui?: RenderUiParams } = {},
): Extract<EngineCommand, { kind: 'get_render_frame' }> {
  const cmd: Extract<EngineCommand, { kind: 'get_render_frame' }> = { kind: 'get_render_frame' };
  if (opts.seat !== undefined) cmd.seat = opts.seat;
  if (opts.ui !== undefined) cmd.ui = opts.ui;
  return cmd;
}

/** `StartSiegeStorm { city_id, unit_id }`. */
export function startSiegeStorm(cityId: number, unitId: number): Extract<EngineCommand, { kind: 'start_siege_storm' }> {
  return { kind: 'start_siege_storm', city_id: cityId, unit_id: unitId };
}

/** Fog switch commands (`ToggleDevFogFull` / `ToggleDevRevealAllLand`); no parameters. */
export function fogToggleCommand(
  switchKind: 'fog' | 'land',
): Extract<EngineCommand, { kind: 'toggle_dev_fog_full' | 'toggle_dev_reveal_all_land' }> {
  return { kind: switchKind === 'fog' ? 'toggle_dev_fog_full' : 'toggle_dev_reveal_all_land' };
}

/** Komenda `found_first_city`; bez `position` JSON = `{kind}` (pole `position` pomijane, nie `null`). */
export function foundFirstCityCommand(position?: PositionDto): Extract<EngineCommand, { kind: 'found_first_city' }> {
  return position === undefined ? { kind: 'found_first_city' } : { kind: 'found_first_city', position };
}

/** Command `found_city` (D6-115): a later city of the human player at `position`; JSON always has `position`. */
export function foundCityCommand(position: PositionDto): Extract<EngineCommand, { kind: 'found_city' }> {
  return { kind: 'found_city', position };
}

/**
 * D6-115: machine code of a refused `found_city` (`bridge.rs` `BridgeRefusal`, same strings as the engine codes)
 * with the text key of its player message in `locales/*.ftl`. The keys in `FOUND_CITY_TEXT_KEYS_PENDING` have no
 * catalog entry yet (`locales/` is outside this topic): look them up with `tryT(key) ?? error.message`.
 */
export const FOUND_CITY_REFUSAL_TEXT_KEY = {
  out_of_map: 'mh-found-out-of-map',
  sea: 'mh-found-sea',
  mountains: 'mh-found-mountains',
  too_close: 'mh-found-too-close',
  outside_territory: 'mh-found-outside-territory',
  city_limit: 'mh-found-city-limit',
  first_city_start_reveal_denied: 'mh-found-outside-start',
  first_city_missing: 'mh-found-first-city-missing',
  no_start_plan: 'mh-found-no-start-plan',
  no_work: 'mh-found-no-work',
  no_source_city: 'mh-found-no-source-city',
  refused: 'mh-found-refused',
} as const;

export type FoundCityRefusal = keyof typeof FOUND_CITY_REFUSAL_TEXT_KEY;

export const FOUND_CITY_TEXT_KEYS_PENDING = [
  'mh-found-outside-territory',
  'mh-found-city-limit',
  'mh-found-first-city-missing',
  'mh-found-no-start-plan',
  'mh-found-no-work',
  'mh-found-no-source-city',
  'mh-found-refused',
] as const;

/** The `found_city` refusal of a bridge error; `undefined` for any other error. */
export function foundCityRefusalOf(error: { refusal?: string }): FoundCityRefusal | undefined {
  const code = error.refusal;
  return code !== undefined && Object.prototype.hasOwnProperty.call(FOUND_CITY_REFUSAL_TEXT_KEY, code)
    ? (code as FoundCityRefusal)
    : undefined;
}

/**
 * `GetFieldPower { unit_ids }`. Id muszą być bezpiecznymi nieujemnymi liczbami całkowitymi (serde `u64`
 * odrzuca ułamki i liczby ujemne); pusta lista jest dozwolona (silnik zwraca pustą odpowiedź).
 * Kopia tablicy — późniejsza mutacja wejścia nie zmienia komendy.
 */
export function getFieldPower(unitIds: readonly number[]): Extract<EngineCommand, { kind: 'get_field_power' }> {
  for (const id of unitIds) {
    if (!Number.isSafeInteger(id) || id < 0) {
      throw new RangeError(`get_field_power: unit_id musi być nieujemną liczbą całkowitą (u64), dostałem ${String(id)}`);
    }
  }
  return { kind: 'get_field_power', unit_ids: [...unitIds] };
}

/**
 * `GetTileYield { q, r }`. Współrzędne muszą być całkowitymi `i32` (serde odrzuca ułamki i liczby spoza zakresu);
 * heks spoza mapy odrzuca silnik (`engine_rejected`).
 */
export function getTileYield(q: number, r: number): Extract<EngineCommand, { kind: 'get_tile_yield' }> {
  for (const [name, value] of [['q', q], ['r', r]] as const) {
    if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647) {
      throw new RangeError(`get_tile_yield: ${name} musi być liczbą całkowitą (i32), dostałem ${String(value)}`);
    }
  }
  return { kind: 'get_tile_yield', q, r };
}

/**
 * `GetUnitCard { unit_id }` (R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223). `unit_id` musi być nieujemną liczbą
 * całkowitą (serde `u64`): ułamki, liczby ujemne i wartości poza bezpiecznym zakresem JS są odrzucane.
 */
export function getUnitCard(unitId: number): Extract<EngineCommand, { kind: 'get_unit_card' }> {
  if (!Number.isSafeInteger(unitId) || unitId < 0) {
    throw new RangeError(`get_unit_card: unit_id musi być nieujemną liczbą całkowitą (u64), dostałem ${String(unitId)}`);
  }
  return { kind: 'get_unit_card', unit_id: unitId };
}

/**
 * `GetCityPanel { city_id }` (R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223). `city_id` musi być nieujemną liczbą
 * całkowitą (serde `u64`): ułamki, liczby ujemne i wartości poza bezpiecznym zakresem JS są odrzucane.
 */
export function getCityPanel(cityId: number): Extract<EngineCommand, { kind: 'get_city_panel' }> {
  if (!Number.isSafeInteger(cityId) || cityId < 0) {
    throw new RangeError(`get_city_panel: city_id musi być nieujemną liczbą całkowitą (u64), dostałem ${String(cityId)}`);
  }
  return { kind: 'get_city_panel', city_id: cityId };
}

/** `LoadGame { save }` — `save` to tekst JSON zapisu (odpowiedź `saveGame` komendy `SaveGame`). */
export function loadGame(save: string): Extract<EngineCommand, { kind: 'load_game' }> {
  return { kind: 'load_game', save };
}

// ─── Ustawienie języka (R-CLAUDE-I18N-JEZYK-A-20261221) ──────────────────────
// Kontrakt komend Tauri `get_language_setting` / `set_language_setting`
// (`src-tauri/src/settings.rs`). Tylko typy, bez UI i bez wołania Tauri.
// Wartość żyje w `settings.json` w katalogu konfiguracji aplikacji (NIE localStorage, NIE sejw).

/** Kody błędu `SettingsError` (`settings.rs`): język spoza `locales/` albo błąd IO. */
export type SettingsErrorCode = 'unsupported_language' | 'io';

/** Serializacja `SettingsError` (rzucana przez `invoke` jako obiekt, nie `Error`). */
export interface SettingsError {
  code: SettingsErrorCode;
  message: string;
}

/** Odpowiedź `get_language_setting`: zapisany język (`'pl'` / `'en'`) albo `null` (brak wyboru → język systemu, fallback EN). */
export type GetLanguageSettingResponse = string | null;

/** Argumenty `set_language_setting` (Tauri mapuje camelCase; pole jednowyrazowe). */
export interface SetLanguageSettingArgs {
  language: string;
}

/** Odpowiedź `set_language_setting`: zapisany (znormalizowany) kod języka. */
export type SetLanguageSettingResponse = string;
