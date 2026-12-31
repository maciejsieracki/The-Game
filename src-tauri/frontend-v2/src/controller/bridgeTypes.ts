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
   * `FoundFirstCity { #[serde(default, skip_serializing_if)] position }` (R-CLAUDE-SESJA-AI-B-20261220): pierwsze miasto
   * człowieka (web `tryFoundPlayerCityAt`). Brak `position` = `start_plan.playerStartHex`; klucz pomijany, gdy brak.
   */
  | { kind: 'found_first_city'; position?: PositionDto }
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
   * `GetPreBattle { unit_id: u64, target: PreBattleTarget }` (R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224): podgląd bitwy
   * przed decyzją (web `PreBattleInfo`, `ui/preBattle.ts:80`). Odpowiedź: `State` (stan bez zmian) + `preBattle`.
   * Niedozwolony cel: `engine_rejected`; dla miasta ten sam typowany błąd `siegeBattle` co `start_siege_storm`.
   */
  | { kind: 'get_pre_battle'; unit_id: number; target: PreBattleTargetBridge }
  /**
   * `GetStaticCatalog` (R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224): static catalog (game data from the engine files,
   * computed values equal to the pin, constants, labels). No parameters. Answer: `State` (light) + `staticCatalog`.
 * Gaps are listed in `staticCatalog.gaps`; they are never zeros.
   */
  | { kind: 'get_static_catalog' }
  /**
   * `GetArmyList` (R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231): army list of the active seat (web
   * `buildPlayerArmyListEntries`, `main.ts:8218`). No parameters. Answer: `State` (state unchanged) + `armyList`.
   * Gaps are listed in `gaps`, never zeroed.
   */
  | { kind: 'get_army_list' }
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
  /**
   * R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224: Rust `BridgeResponse.pre_battle: Option<PreBattleDto>` (camelCase) → `?:`.
   * Tylko odpowiedź `get_pre_battle`.
   */
  preBattle?: PreBattleBridgeDto;
  /** `GetStaticCatalog` → `static_catalog: Option<StaticCatalogDto>` (`skip_serializing_if`, so optional). */
  staticCatalog?: StaticCatalogBridgeDto;
  /**
   * R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231: Rust `BridgeResponse.army_list: Option<ArmyListDto>` (camelCase)
   * → `?:`. Only the `get_army_list` answer.
   */
  armyList?: ArmyListBridgeDto;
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

// ─── Response of GetStaticCatalog (rust-port/view-model/src/static_catalog.rs + engine domain/static_catalog_view.rs) ───

/**
 * `StaticCatalogDto` from the bridge (camelCase, fields flattened). Game data (`buildings`, `units`, `tech`, `terrainImprovements`,
 * `wonders`, `counters`, `powerParams`) is raw JSON from the engine files; differences from the web are D6 work, not a blocker.
 * `gaps` = names of the fields read by the panels that the engine does not supply (order as in Rust).
 */
export interface StaticCatalogBridgeDto {
  buildings: readonly unknown[];
  units: readonly unknown[];
  tech: { technologie: readonly unknown[]; readonly [field: string]: unknown };
  terrainImprovements: Readonly<Record<string, unknown>>;
  wonders: Readonly<Record<string, unknown>>;
  counters: readonly unknown[];
  powerParams: Readonly<Record<string, unknown>>;
  unitCategory: Readonly<Record<string, string>>;
  unitCategoryNameOnly: Readonly<Record<string, string>>;
  techTerrainUnlockLabels: Readonly<Record<string, readonly string[]>>;
  terrainImprovementWorkCost: Readonly<Record<string, number>>;
  constants: {
    handelSurowceKeys: readonly string[];
    researchQueueMax: number;
    mapGenPhaseTotal: number;
    mapGenPhaseLabels: Readonly<Record<string, string>>;
    maxProcentNauka: number;
    minPodzialPracyBudynkiPercent: number;
    maxPodzialPracyBudynkiPercent: number;
    maxProcentPuliImperium: number;
    maxUlepszeniaPracaAutoPercent: number;
    handelPctStep: number;
    wyzywienieMin: number;
    wyzywienieMax: number;
    wyzywienieStep: number;
    citizenUpkeepRatePerCitizen: number;
    barbarianCooperationDefaultDurationTurns: number;
    progDominacjiPower: number;
    tempoGry: Readonly<Record<string, number>>;
    zywnoscNaPn: number;
    progDarRelacja: number;
    handelZaufaniePerTura: number;
    audienceMultiOwnActionIds: readonly string[];
    miastoAkcjeDozwolone: readonly string[];
  };
  labels: {
    powerHudLabelPl: string;
    podzialPracyPulaLbl: string;
    podzialPracyPulaPelna: string;
    podzialPracyPulaTip: string;
    traktatHandlowyLabel: string;
    resourceAccessTradeWithdrawnReason: string;
    resourceKeyLabels: Readonly<Record<string, string>>;
    stockResourceLabels: Readonly<Record<string, string>>;
    daninaGenitive: string;
  };
  gaps: readonly string[];
}

/** `GetStaticCatalog` (R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224). No parameters. */
export function getStaticCatalog(): Extract<EngineCommand, { kind: 'get_static_catalog' }> {
  return { kind: 'get_static_catalog' };
}

// ─── GetPreBattle (view-model/src/pre_battle.rs) ─────────────────────────────

/** Cel podglądu bitwy (Rust `PreBattleTarget`): obca jednostka obok albo miasto z murem (szturm). */
export type PreBattleTargetBridge = { kind: 'unit'; unit_id: number } | { kind: 'city'; city_id: number };

/** Droga webu (Rust `PreBattleRoute`). `incoming` liczy silnik, ale komenda go dziś nie zwraca (luka `atakPrzychodzacy`). */
export type PreBattleRouteBridge = 'field' | 'incoming' | 'storm';

/** Miejsce bitwy (`PreBattlePlaceDto`); `cityName` pominięte tylko przy `field`. */
export interface PreBattlePlaceBridgeDto {
  kind: 'cityDefense' | 'cityAttack' | 'nearCity' | 'field' | 'storm';
  q: number;
  r: number;
  cityName?: string;
}

/** Jednostka składu (`PreBattleUnitDto`); pola opcjonalne są pominięte przy zerze i `false`. */
export interface PreBattleUnitBridgeDto {
  unitType: string;
  category: string;
  hp: number;
  maxHp: number;
  attack: number;
  fieldPower: number;
  veteranStars?: 1 | 2 | 3;
  veteranBonusPct?: number;
  isMilitia?: true;
}

/** Strona bitwy (`PreBattleSideDto`). `leaderName` to władca państwa, nie generał. */
export interface PreBattleSideBridgeDto {
  ownerId: number;
  civId: string;
  civLabel?: string;
  leaderName?: string;
  era: number;
  isCityState?: true;
  bonusParamIds: string[];
  units: PreBattleUnitBridgeDto[];
}

/** Modyfikator obrony (`PreBattleModifierDto`); `ownerLabel` tylko dla sojusznika broniącego miasta. */
export type PreBattleModifierBridgeDto = { ownerId: number; ownerLabel?: string } & (
  | { kind: 'garrisonFortify' | 'veteran'; pct: number; affected: number; total: number }
  | { kind: 'civBonus'; paramId: string; affected: number; total: number }
  | { kind: 'difficulty'; pct: number }
);

/** `PreBattleDto` z mostu. Teksty składa `controller/preBattleInfo.ts`. */
export interface PreBattleBridgeDto {
  route: PreBattleRouteBridge;
  viewerOwnerId: number;
  turn: number;
  terrain: string;
  place: PreBattlePlaceBridgeDto;
  attackerWinPct: number;
  canRetreat: boolean;
  attacker: PreBattleSideBridgeDto;
  defender: PreBattleSideBridgeDto;
  defenseModifiers: PreBattleModifierBridgeDto[];
  gaps: string[];
}

/** `GetPreBattle`: podgląd ataku jednostki `unitId` na `target`. Id muszą być bezpiecznymi liczbami u64. */
export function getPreBattle(
  unitId: number,
  target: PreBattleTargetBridge,
): Extract<EngineCommand, { kind: 'get_pre_battle' }> {
  for (const id of [unitId, target.kind === 'unit' ? target.unit_id : target.city_id]) {
    if (!Number.isSafeInteger(id) || id < 0) {
      throw new RangeError(`get_pre_battle: id musi być nieujemną liczbą całkowitą (u64), dostałem ${String(id)}`);
    }
  }
  return { kind: 'get_pre_battle', unit_id: unitId, target };
}

// ─── GetArmyList answer (view-model/src/army_list.rs) ────────────────────────

/**
 * Army list entry (`ArmyListEntryDto`, camelCase, `deny_unknown_fields`). The answer has no HP, garrison, fortify,
 * sentry, auto-explore or general fields (they are gaps in `gaps`), so they are not declared here.
 */
export interface ArmyListEntryBridgeDto {
  /** Id of the stack representative (first unit of the stack in engine order). */
  id: number;
  /** Unit types in the stack, each once, in order of first appearance. */
  unitTypeIds: string[];
  /** Number of units in the stack (>= 1). */
  unitCount: number;
  hexX: number;
  hexY: number;
  /** Smallest movement left in the stack (web `planningStackRuchLeft`). */
  ruchLeft: number;
  /** Largest maximum movement in the stack (web `Math.max` over `ruch`). */
  ruchMax: number;
}

/** `ArmyListDto` from the bridge: armies of the active seat and gap names in report-table order. */
export interface ArmyListBridgeDto {
  viewerOwnerId: number;
  entries: ArmyListEntryBridgeDto[];
  gaps: string[];
}

/**
 * `GetArmyList` (R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231). No parameters: the list is for the active seat.
 */
export function getArmyList(): Extract<EngineCommand, { kind: 'get_army_list' }> {
  return { kind: 'get_army_list' };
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

/** Komenda `found_first_city`; bez `position` JSON = `{kind}` (pole `position` pomijane, nie `null`). */
export function foundFirstCityCommand(position?: PositionDto): Extract<EngineCommand, { kind: 'found_first_city' }> {
  return position === undefined ? { kind: 'found_first_city' } : { kind: 'found_first_city', position };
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
