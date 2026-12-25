/**
 * Read-only adapter for the Rust new-game catalog.
 *
 * All loads from one reader share a single request (including a rejected request).
 * An optional map-size label binds that reader to one Rust query result; use a fresh
 * reader to request a different label. This module is intentionally not installed by
 * main.ts while the wizard's remaining rule/query provider is unresolved.
 */
import { createTauriTransport } from './transport.ts';
import type { Transport } from './transport.ts';
import type { CivMatrixCellDto, CivMatrixProfileDto, DensityTierDto } from '../viewmodel/types.ts';

// The read-only envelope is intentionally local so the standalone Node test does
// not load the broad commands module and its extensionless runtime imports.
const CONTRACT_VERSION = 1;
const TAURI_ENGINE_COMMAND = 'engine_command';

export interface NewGameCatalogDto {
  civs: Readonly<Record<string, unknown>>;
  cityNamesPools: Readonly<Record<string, unknown>>;
  eStartParams: Readonly<Record<string, unknown>>;
  uiParams: Readonly<Record<string, unknown>>;
  constants: NewGameCatalogConstantsDto;
  newGameQueries?: NewGameCatalogQueriesDto;
  worldQueries?: WorldQueriesDto;
  cityStatesCountClamped?: number;
  civMatrixProfile?: CivMatrixProfileDto;
  civAvailableAtEpoch?: boolean;
  /** K2: wyniki zapytań dostępności w kolejności `civAvailabilityBatch` z żądania (jedno wywołanie IPC). */
  civAvailabilityBatch?: readonly boolean[];
}

/** Jedno zapytanie macierzy cywilizacja×epoka (te same wejścia co pojedyncze `civAvailableAtEpoch`). */
export interface CivAvailabilityQueryDto {
  startEpochs: readonly string[];
  selectedEpochId: string;
}

export interface NewGameMenuBundleDto {
  opts: readonly string[];
  descs: readonly string[];
  domyslny: number;
}

/** Read-only Rust query result for one explicit map-size label. */
export interface NewGameCatalogQueriesDto {
  mapSizeMenuLabel: string;
  miastaPanstwaMenuForMapLabel: NewGameMenuBundleDto;
  defaultMiastaPanstwaFromMapLabel: number;
  civTypes?: CivTypesMenuQueriesDto;
  /** D4 wizard limits; present only when the request carried `newGameLimits`. */
  limits?: NewGameLimitsDto;
}

/** Wizard limits request (D4, additive). Sent only together with `mapSizeMenuLabel`. */
export interface NewGameLimitsRequestDto {
  worldTypeMenuLabel: string;
  landFractionPercent: number;
  /** Chosen civilization count; the answer then carries `civTypesEffective`. */
  civTypesCount?: number;
  /** Chosen city-state count; the answer then carries `cityStatesEffective`. */
  cityStatesCount?: number;
}

/**
 * Answer of the Rust wizard-limits rule. The rule itself is computed by the engine; the frontend only
 * checks the shape and applies `civTypesEffective` / `cityStatesEffective`. Optional fields are absent
 * when the engine has no limit for them.
 */
export interface NewGameLimitsDto {
  measured: boolean;
  landFractionPercent: number;
  civTypesMax?: number;
  cityStatesMax?: number;
  civTypesEffective?: number;
  cityStatesEffective?: number;
}

/** Exact Rust civ-roster query results for one map label and start epoch. */
export interface CivTypesMenuQueriesDto {
  startEpochId: string;
  civTypesMenuForMapLabel: NewGameMenuBundleDto;
  defaultCivTypesFromMapLabel: number;
  maxCivTypesForStartEpoch: number;
}

export interface WorldDensityLabelsInput {
  resources: string;
  rivers: string;
  desert: string;
  forest: string;
  relief?: string;
}

export interface WorldGenerationPresetDto {
  resources: DensityTierDto;
  rivers: DensityTierDto;
  desert: DensityTierDto;
  forest: DensityTierDto;
  relief: DensityTierDto;
}

/** Exact Rust query result for a world-type label and its density labels. */
export interface WorldQueriesDto {
  worldTypeMenuLabel: string;
  worldDensityLabels: WorldDensityLabelsInput;
  worldType: string;
  defaultLandFractionPercent: number;
  worldGenerationPreset: WorldGenerationPresetDto;
}

/** Small mapping seam for the city-state menu; it does not install a UI provider. */
export interface CityStatesMenuSelection {
  opts: readonly string[];
  descs: readonly string[];
  defaultIndex: number;
  defaultCount: number;
  selectedIndex: number;
}

/** Exact Rust catalog constants needed by the existing new-game consumer. */
export interface NewGameCatalogConstantsDto {
  newGameDefaultPlayerCivId: string;
  newGameDefaultStartEpochId: string;
  newGameDefaultRenderQuality: string;
  maxTypyCywilizacjiMenu: number;
  landFractionPercentOpts: readonly number[];
}

export type NewGameCatalogLoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; catalog: NewGameCatalogDto }
  | { status: 'error'; error: unknown };

export interface NewGameCatalogReader {
  load(): Promise<NewGameCatalogDto>;
  getState(): NewGameCatalogLoadState;
}

type GetNewGameCatalogCommand = {
  kind: 'get_new_game_catalog';
  map_size_menu_label?: string;
  start_epoch_id?: string;
  world_type_menu_label?: string;
  world_density_labels?: WorldDensityLabelsInput;
  city_states_count_raw?: number;
  civ_matrix_civ_key?: string;
  civ_start_epochs?: readonly string[];
  civ_selected_epoch_id?: string;
  civ_availability_batch?: readonly CivAvailabilityQueryDto[];
  new_game_limits?: NewGameLimitsRequestDto;
};
interface GetNewGameCatalogRequest {
  contractVersion: number;
  requestId: string;
  command: GetNewGameCatalogCommand;
}

interface GetNewGameCatalogResponse {
  contractVersion: number;
  requestId: string;
  result: { kind: 'state'; state: unknown };
  /**
   * Celowo `unknown`: to granica zaufania (surowa odpowiedź IPC), którą `catalogFromResponse` waliduje
   * do `NewGameCatalogDto`. Typ w kontrakcie mostu: `EngineBridgeResponse.newGameCatalog` w
   * `bridgeTypes.ts` (ten moduł go nie importuje — brak cyklu i brak ładowania szerokiego grafu w teście node).
   */
  newGameCatalog?: unknown;
}

let requestSequence = 0;

function nextCatalogRequestId(): string {
  requestSequence += 1;
  return `new-game-catalog-${Date.now().toString(36)}-${requestSequence}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function menuBundleFromUnknown(value: unknown, label: string): NewGameMenuBundleDto {
  if (!isRecord(value)
    || !Array.isArray(value.opts)
    || !value.opts.every((option) => typeof option === 'string')
    || !Array.isArray(value.descs)
    || !value.descs.every((description) => typeof description === 'string')
    || value.opts.length !== value.descs.length
    || !Number.isSafeInteger(value.domyslny)
    || (value.domyslny as number) < 0
    || (value.domyslny as number) >= value.opts.length) {
    throw new Error(`get_new_game_catalog: invalid ${label}`);
  }
  return {
    opts: [...(value.opts as string[])],
    descs: [...(value.descs as string[])],
    domyslny: value.domyslny as number,
  };
}

function civMatrixCellFromUnknown(value: unknown, index: number): CivMatrixCellDto {
  const label = `civilisation matrix cell ${index}`;
  if (!isRecord(value)) throw new Error(`get_new_game_catalog: invalid ${label}`);
  for (const key of ['paramLabel', 'formatted', 'baselineFormatted', 'intensityLabel', 'parameterId', 'domain',
    'consumerStatus', 'statusLabelPl', 'statusReasonPl', 'explanationPl'] as const) {
    if (typeof value[key] !== 'string') throw new Error(`get_new_game_catalog: invalid ${label} ${key}`);
  }
  if (typeof value.intensity !== 'number' || !Number.isFinite(value.intensity)) {
    throw new Error(`get_new_game_catalog: invalid ${label} intensity`);
  }
  if (typeof value.visibleByDefault !== 'boolean') {
    throw new Error(`get_new_game_catalog: invalid ${label} visibleByDefault`);
  }
  if (value.label !== 'POZYTYWNY' && value.label !== 'NEGATYWNY' && value.label !== 'NEUTRALNY') {
    throw new Error(`get_new_game_catalog: invalid ${label} label`);
  }
  if (value.polarity !== 'beneficial' && value.polarity !== 'harmful' && value.polarity !== 'neutral/not-applicable') {
    throw new Error(`get_new_game_catalog: invalid ${label} polarity`);
  }
  return {
    paramLabel: value.paramLabel as string,
    formatted: value.formatted as string,
    intensity: value.intensity,
    visibleByDefault: value.visibleByDefault,
    baselineFormatted: value.baselineFormatted as string,
    intensityLabel: value.intensityLabel as string,
    parameterId: value.parameterId as string,
    domain: value.domain as string,
    consumerStatus: value.consumerStatus as string,
    statusLabelPl: value.statusLabelPl as string,
    statusReasonPl: value.statusReasonPl as string,
    explanationPl: value.explanationPl as string,
    label: value.label,
    polarity: value.polarity,
  };
}

function civMatrixProfileFromUnknown(value: unknown, expectedCivKey: string): CivMatrixProfileDto {
  if (!isRecord(value) || value.civilizationId !== expectedCivKey) {
    throw new Error('get_new_game_catalog: missing or stale civilisation matrix profile');
  }
  if (typeof value.civilizationName !== 'string') {
    throw new Error('get_new_game_catalog: invalid civilisation matrix profile civilizationName');
  }
  for (const key of ['parameterCount', 'activeCount', 'inactiveCount'] as const) {
    if (!nonNegativeSafeInteger(value[key])) {
      throw new Error(`get_new_game_catalog: invalid civilisation matrix profile ${key}`);
    }
  }
  if (!Array.isArray(value.cells)) throw new Error('get_new_game_catalog: invalid civilisation matrix profile cells');
  if (value.blockedReasonPl !== undefined && typeof value.blockedReasonPl !== 'string') {
    throw new Error('get_new_game_catalog: invalid civilisation matrix profile blockedReasonPl');
  }
  const profile: CivMatrixProfileDto = {
    civilizationId: value.civilizationId,
    civilizationName: value.civilizationName,
    parameterCount: value.parameterCount as number,
    activeCount: value.activeCount as number,
    inactiveCount: value.inactiveCount as number,
    cells: value.cells.map((cell, index) => civMatrixCellFromUnknown(cell, index)),
  };
  if (value.blockedReasonPl !== undefined) profile.blockedReasonPl = value.blockedReasonPl;
  return profile;
}

function nonNegativeSafeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

function worldDensityLabelsFromUnknown(value: unknown, label: string): WorldDensityLabelsInput {
  if (!isRecord(value)
    || typeof value.resources !== 'string'
    || typeof value.rivers !== 'string'
    || typeof value.desert !== 'string'
    || typeof value.forest !== 'string'
    || (value.relief !== undefined && typeof value.relief !== 'string')) {
    throw new Error(`get_new_game_catalog: invalid ${label}`);
  }
  return {
    resources: value.resources,
    rivers: value.rivers,
    desert: value.desert,
    forest: value.forest,
    ...(value.relief === undefined ? {} : { relief: value.relief as string }),
  };
}

/** Rust `DensityTier::key()` (`params.rs:94-100`): "low" | "medium" | "high". */
function isDensityTier(value: unknown): value is DensityTierDto {
  return value === 'low' || value === 'medium' || value === 'high';
}

function worldGenerationPresetFromUnknown(value: unknown): WorldGenerationPresetDto {
  if (!isRecord(value)
    || !isDensityTier(value.resources)
    || !isDensityTier(value.rivers)
    || !isDensityTier(value.desert)
    || !isDensityTier(value.forest)
    || !isDensityTier(value.relief)) {
    throw new Error('get_new_game_catalog: invalid world generation preset');
  }
  return {
    resources: value.resources,
    rivers: value.rivers,
    desert: value.desert,
    forest: value.forest,
    relief: value.relief,
  };
}

/**
 * Shape check of the engine's wizard-limits answer. `request` undefined = the answer must not carry limits.
 * Effective values are required exactly when the matching count was requested.
 */
function limitsFromUnknown(value: unknown, request: NewGameLimitsRequestDto | undefined): NewGameLimitsDto | undefined {
  if (request === undefined) {
    if (value !== undefined) throw new Error('get_new_game_catalog: unexpected wizard limits result');
    return undefined;
  }
  if (!isRecord(value)) throw new Error('get_new_game_catalog: missing wizard limits result');
  if (typeof value.measured !== 'boolean') throw new Error('get_new_game_catalog: invalid wizard limits measured flag');
  if (!nonNegativeSafeInteger(value.landFractionPercent)) {
    throw new Error('get_new_game_catalog: invalid wizard limits land fraction');
  }
  for (const key of ['civTypesMax', 'cityStatesMax'] as const) {
    if (value[key] !== undefined && !nonNegativeSafeInteger(value[key])) {
      throw new Error(`get_new_game_catalog: invalid wizard limits ${key}`);
    }
  }
  const effectiveFields = [
    ['civTypesEffective', request.civTypesCount],
    ['cityStatesEffective', request.cityStatesCount],
  ] as const;
  for (const [key, requested] of effectiveFields) {
    const present = value[key] !== undefined;
    if (present !== (requested !== undefined)) {
      throw new Error(`get_new_game_catalog: wizard limits ${key} presence does not match the request`);
    }
    if (present && !nonNegativeSafeInteger(value[key])) {
      throw new Error(`get_new_game_catalog: invalid wizard limits ${key}`);
    }
  }
  const limits: NewGameLimitsDto = {
    measured: value.measured,
    landFractionPercent: value.landFractionPercent as number,
  };
  if (value.civTypesMax !== undefined) limits.civTypesMax = value.civTypesMax as number;
  if (value.cityStatesMax !== undefined) limits.cityStatesMax = value.cityStatesMax as number;
  if (value.civTypesEffective !== undefined) limits.civTypesEffective = value.civTypesEffective as number;
  if (value.cityStatesEffective !== undefined) limits.cityStatesEffective = value.cityStatesEffective as number;
  return limits;
}

function catalogFromResponse(
  response: unknown,
  requestId: string,
  expectedMapSizeMenuLabel?: string,
  expectedStartEpochId?: string,
  expectedWorldTypeMenuLabel?: string,
  expectedWorldDensityLabels?: WorldDensityLabelsInput,
  extraQueries: {
    cityStatesCountRaw?: number;
    civMatrixCivKey?: string;
    civStartEpochs?: readonly string[];
    civSelectedEpochId?: string;
    civAvailabilityBatch?: readonly CivAvailabilityQueryDto[];
    newGameLimits?: NewGameLimitsRequestDto;
  } = {},
): NewGameCatalogDto {
  if (!isRecord(response)) throw new Error('get_new_game_catalog: invalid response envelope');
  if (response.contractVersion !== CONTRACT_VERSION) {
    throw new Error(`get_new_game_catalog: unsupported response version ${String(response.contractVersion)}`);
  }
  if (response.requestId !== requestId) throw new Error('get_new_game_catalog: response requestId mismatch');
  if (!isRecord(response.result) || response.result.kind !== 'state') {
    throw new Error('get_new_game_catalog: invalid state result');
  }

  const catalog = response.newGameCatalog;
  if (!isRecord(catalog)) throw new Error('get_new_game_catalog: missing catalogue');
  for (const key of ['civs', 'cityNamesPools', 'eStartParams', 'uiParams'] as const) {
    if (!isRecord(catalog[key])) throw new Error(`get_new_game_catalog: invalid ${key}`);
  }
  if (!isRecord(catalog.constants)) throw new Error('get_new_game_catalog: missing constants');
  const source = catalog.constants;
  const stringFields = [
    'newGameDefaultPlayerCivId',
    'newGameDefaultStartEpochId',
    'newGameDefaultRenderQuality',
  ] as const;
  for (const key of stringFields) {
    if (typeof source[key] !== 'string') {
      throw new Error(`get_new_game_catalog: invalid constants.${key}`);
    }
  }
  const maxTypyCywilizacjiMenu = source.maxTypyCywilizacjiMenu;
  if (!Number.isSafeInteger(maxTypyCywilizacjiMenu) || (maxTypyCywilizacjiMenu as number) < 0) {
    throw new Error('get_new_game_catalog: invalid constants.maxTypyCywilizacjiMenu');
  }
  const landFractionPercentOpts = source.landFractionPercentOpts;
  if (!Array.isArray(landFractionPercentOpts) || !landFractionPercentOpts.every(Number.isSafeInteger)) {
    throw new Error('get_new_game_catalog: invalid constants.landFractionPercentOpts');
  }

  const newGameQueries = catalog.newGameQueries;
  if (expectedMapSizeMenuLabel === undefined) {
    if (expectedStartEpochId !== undefined || newGameQueries !== undefined) {
      throw new Error('get_new_game_catalog: unexpected map-label query result');
    }
  } else {
    if (!isRecord(newGameQueries)) {
      throw new Error('get_new_game_catalog: missing map-label query result');
    }
    if (newGameQueries.mapSizeMenuLabel !== expectedMapSizeMenuLabel) {
      throw new Error('get_new_game_catalog: stale map-label query result');
    }
    menuBundleFromUnknown(newGameQueries.miastaPanstwaMenuForMapLabel, 'map-label city-state menu');
    if (!nonNegativeSafeInteger(newGameQueries.defaultMiastaPanstwaFromMapLabel)) {
      throw new Error('get_new_game_catalog: invalid map-label city-state default');
    }
    const civTypes = newGameQueries.civTypes;
    if (expectedStartEpochId === undefined) {
      if (civTypes !== undefined) throw new Error('get_new_game_catalog: unexpected civ-types query result');
    } else {
      if (!isRecord(civTypes)) throw new Error('get_new_game_catalog: missing civ-types query result');
      if (civTypes.startEpochId !== expectedStartEpochId) {
        throw new Error('get_new_game_catalog: stale civ-types epoch result');
      }
      menuBundleFromUnknown(civTypes.civTypesMenuForMapLabel, 'civ-types menu');
      if (!nonNegativeSafeInteger(civTypes.defaultCivTypesFromMapLabel)) {
        throw new Error('get_new_game_catalog: invalid default civ-types count');
      }
      if (!nonNegativeSafeInteger(civTypes.maxCivTypesForStartEpoch)) {
        throw new Error('get_new_game_catalog: invalid max civ-types count');
      }
    }
    if (extraQueries.newGameLimits === undefined) {
      if (newGameQueries.limits !== undefined) throw new Error('get_new_game_catalog: unexpected wizard limits result');
    } else {
      limitsFromUnknown(newGameQueries.limits, extraQueries.newGameLimits);
    }
  }

  const worldQueries = catalog.worldQueries;
  if ((expectedWorldTypeMenuLabel === undefined) !== (expectedWorldDensityLabels === undefined)) {
    throw new Error('get_new_game_catalog: world label and density labels must be supplied together');
  }
  if (expectedWorldTypeMenuLabel === undefined) {
    if (worldQueries !== undefined) throw new Error('get_new_game_catalog: unexpected world query result');
  } else {
    if (!isRecord(worldQueries)) throw new Error('get_new_game_catalog: missing world query result');
    if (worldQueries.worldTypeMenuLabel !== expectedWorldTypeMenuLabel) {
      throw new Error('get_new_game_catalog: stale world-type query result');
    }
    const returnedDensityLabels = worldDensityLabelsFromUnknown(
      worldQueries.worldDensityLabels,
      'world density labels',
    );
    const requestedDensityLabels = expectedWorldDensityLabels as WorldDensityLabelsInput;
    if (returnedDensityLabels.resources !== requestedDensityLabels.resources
      || returnedDensityLabels.rivers !== requestedDensityLabels.rivers
      || returnedDensityLabels.desert !== requestedDensityLabels.desert
      || returnedDensityLabels.forest !== requestedDensityLabels.forest
      || returnedDensityLabels.relief !== requestedDensityLabels.relief) {
      throw new Error('get_new_game_catalog: stale world-density query result');
    }
    if (typeof worldQueries.worldType !== 'string') {
      throw new Error('get_new_game_catalog: invalid world type');
    }
    if (!nonNegativeSafeInteger(worldQueries.defaultLandFractionPercent)) {
      throw new Error('get_new_game_catalog: invalid default land fraction percent');
    }
    worldGenerationPresetFromUnknown(worldQueries.worldGenerationPreset);
  }

  const clampedCount = catalog.cityStatesCountClamped;
  if (extraQueries.cityStatesCountRaw === undefined) {
    if (clampedCount !== undefined) throw new Error('get_new_game_catalog: unexpected city-state clamp result');
  } else if (!nonNegativeSafeInteger(clampedCount)) {
    throw new Error('get_new_game_catalog: invalid city-state clamp result');
  }

  const matrixProfile = catalog.civMatrixProfile;
  if (extraQueries.civMatrixCivKey === undefined) {
    if (matrixProfile !== undefined) throw new Error('get_new_game_catalog: unexpected civilisation matrix profile');
  }
  const validatedMatrixProfile = extraQueries.civMatrixCivKey === undefined
    ? undefined
    : civMatrixProfileFromUnknown(matrixProfile, extraQueries.civMatrixCivKey);

  const hasAvailabilityInput = extraQueries.civStartEpochs !== undefined
    && extraQueries.civSelectedEpochId !== undefined;
  const availableAtEpoch = catalog.civAvailableAtEpoch;
  if (!hasAvailabilityInput) {
    if (availableAtEpoch !== undefined) throw new Error('get_new_game_catalog: unexpected civilisation availability result');
  } else if (typeof availableAtEpoch !== 'boolean') {
    throw new Error('get_new_game_catalog: invalid civilisation availability result');
  }

  const requestedBatch = extraQueries.civAvailabilityBatch;
  const batchResult = catalog.civAvailabilityBatch;
  if (requestedBatch === undefined) {
    if (batchResult !== undefined) throw new Error('get_new_game_catalog: unexpected civilisation availability batch result');
  } else if (!Array.isArray(batchResult)
    || batchResult.length !== requestedBatch.length
    || !batchResult.every((value) => typeof value === 'boolean')) {
    throw new Error('get_new_game_catalog: invalid civilisation availability batch result');
  }

  const dto: NewGameCatalogDto = {
    civs: catalog.civs as Readonly<Record<string, unknown>>,
    cityNamesPools: catalog.cityNamesPools as Readonly<Record<string, unknown>>,
    eStartParams: catalog.eStartParams as Readonly<Record<string, unknown>>,
    uiParams: catalog.uiParams as Readonly<Record<string, unknown>>,
    constants: {
      newGameDefaultPlayerCivId: source.newGameDefaultPlayerCivId as string,
      newGameDefaultStartEpochId: source.newGameDefaultStartEpochId as string,
      newGameDefaultRenderQuality: source.newGameDefaultRenderQuality as string,
      maxTypyCywilizacjiMenu: maxTypyCywilizacjiMenu as number,
      landFractionPercentOpts: [...landFractionPercentOpts] as number[],
    },
  };
  if (expectedMapSizeMenuLabel !== undefined) {
    const query = newGameQueries as Record<string, unknown>;
    const menu = query.miastaPanstwaMenuForMapLabel as Record<string, unknown>;
    dto.newGameQueries = {
      mapSizeMenuLabel: query.mapSizeMenuLabel as string,
      miastaPanstwaMenuForMapLabel: menuBundleFromUnknown(
        query.miastaPanstwaMenuForMapLabel,
        'map-label city-state menu',
      ),
      defaultMiastaPanstwaFromMapLabel: query.defaultMiastaPanstwaFromMapLabel as number,
    };
    if (expectedStartEpochId !== undefined) {
      const civTypes = query.civTypes as Record<string, unknown>;
      dto.newGameQueries.civTypes = {
        startEpochId: civTypes.startEpochId as string,
        civTypesMenuForMapLabel: menuBundleFromUnknown(civTypes.civTypesMenuForMapLabel, 'civ-types menu'),
        defaultCivTypesFromMapLabel: civTypes.defaultCivTypesFromMapLabel as number,
        maxCivTypesForStartEpoch: civTypes.maxCivTypesForStartEpoch as number,
      };
    }
    if (extraQueries.newGameLimits !== undefined) {
      dto.newGameQueries.limits = limitsFromUnknown(query.limits, extraQueries.newGameLimits);
    }
  }
  if (expectedWorldTypeMenuLabel !== undefined && expectedWorldDensityLabels !== undefined) {
    const query = worldQueries as Record<string, unknown>;
    dto.worldQueries = {
      worldTypeMenuLabel: query.worldTypeMenuLabel as string,
      worldDensityLabels: worldDensityLabelsFromUnknown(query.worldDensityLabels, 'world density labels'),
      worldType: query.worldType as string,
      defaultLandFractionPercent: query.defaultLandFractionPercent as number,
      worldGenerationPreset: worldGenerationPresetFromUnknown(query.worldGenerationPreset),
    };
  }
  if (extraQueries.cityStatesCountRaw !== undefined) dto.cityStatesCountClamped = clampedCount as number;
  if (extraQueries.civMatrixCivKey !== undefined) dto.civMatrixProfile = validatedMatrixProfile as CivMatrixProfileDto;
  if (hasAvailabilityInput) dto.civAvailableAtEpoch = availableAtEpoch as boolean;
  if (requestedBatch !== undefined) dto.civAvailabilityBatch = [...(batchResult as boolean[])];
  return dto;
}

/**
 * Map the Rust result to city-state menu values for one exact label. Keep a previous
 * option only when available; this does not install NewGameQueriesProvider or mount
 * the wizard.
 */
export function cityStatesMenuSelectionFromCatalog(
  catalog: NewGameCatalogDto,
  mapSizeMenuLabel: string,
  previousOption?: string,
): CityStatesMenuSelection {
  const query = catalog.newGameQueries;
  if (!query) throw new Error('get_new_game_catalog: map-label query result is required');
  if (query.mapSizeMenuLabel !== mapSizeMenuLabel) {
    throw new Error('get_new_game_catalog: stale map-label query result');
  }
  const menu = query.miastaPanstwaMenuForMapLabel;
  const previousIndex = previousOption === undefined ? -1 : menu.opts.indexOf(previousOption);
  return {
    opts: menu.opts,
    descs: menu.descs,
    defaultIndex: menu.domyslny,
    defaultCount: query.defaultMiastaPanstwaFromMapLabel,
    selectedIndex: previousIndex >= 0 ? previousIndex : menu.domyslny,
  };
}

export function createNewGameCatalogReader(
  transport: Transport = createTauriTransport(),
  mapSizeMenuLabel?: string,
  startEpochId?: string,
  worldTypeMenuLabel?: string,
  worldDensityLabels?: WorldDensityLabelsInput,
  extraQueries: {
    cityStatesCountRaw?: number;
    civMatrixCivKey?: string;
    civStartEpochs?: readonly string[];
    civSelectedEpochId?: string;
    civAvailabilityBatch?: readonly CivAvailabilityQueryDto[];
    newGameLimits?: NewGameLimitsRequestDto;
  } = {},
): NewGameCatalogReader {
  if (startEpochId !== undefined && mapSizeMenuLabel === undefined) {
    throw new Error('get_new_game_catalog: start epoch requires map-size label');
  }
  if ((worldTypeMenuLabel === undefined) !== (worldDensityLabels === undefined)) {
    throw new Error('get_new_game_catalog: world label and density labels must be supplied together');
  }
  if (worldTypeMenuLabel !== undefined && typeof worldTypeMenuLabel !== 'string') {
    throw new Error('get_new_game_catalog: invalid request world-type label');
  }
  const requestedWorldDensityLabels = worldDensityLabels === undefined
    ? undefined
    : worldDensityLabelsFromUnknown(worldDensityLabels, 'request world density labels');
  if ((extraQueries.civStartEpochs === undefined) !== (extraQueries.civSelectedEpochId === undefined)) {
    throw new Error('get_new_game_catalog: civ start epochs and selected epoch must be supplied together');
  }
  if (extraQueries.cityStatesCountRaw !== undefined
    && (!Number.isFinite(extraQueries.cityStatesCountRaw) || !Number.isInteger(extraQueries.cityStatesCountRaw))) {
    throw new Error('get_new_game_catalog: invalid city-state count input');
  }
  if (extraQueries.civMatrixCivKey !== undefined && typeof extraQueries.civMatrixCivKey !== 'string') {
    throw new Error('get_new_game_catalog: invalid civilisation matrix key');
  }
  if (extraQueries.newGameLimits !== undefined) {
    const limitsInput = extraQueries.newGameLimits;
    if (mapSizeMenuLabel === undefined) {
      throw new Error('get_new_game_catalog: new-game limits require map-size label');
    }
    if (typeof limitsInput.worldTypeMenuLabel !== 'string'
      || !nonNegativeSafeInteger(limitsInput.landFractionPercent)
      || (limitsInput.civTypesCount !== undefined && !nonNegativeSafeInteger(limitsInput.civTypesCount))
      || (limitsInput.cityStatesCount !== undefined && !nonNegativeSafeInteger(limitsInput.cityStatesCount))) {
      throw new Error('get_new_game_catalog: invalid new-game limits input');
    }
  }
  if (extraQueries.civAvailabilityBatch !== undefined
    && !extraQueries.civAvailabilityBatch.every((query) => isRecord(query)
      && Array.isArray(query.startEpochs) && query.startEpochs.every((epoch) => typeof epoch === 'string')
      && typeof query.selectedEpochId === 'string')) {
    throw new Error('get_new_game_catalog: invalid civilisation availability batch input');
  }
  let state: NewGameCatalogLoadState = { status: 'idle' };
  let sharedRead: Promise<NewGameCatalogDto> | null = null;

  return {
    load(): Promise<NewGameCatalogDto> {
      if (sharedRead) return sharedRead;

      state = { status: 'loading' };
      const request: GetNewGameCatalogRequest = {
        contractVersion: CONTRACT_VERSION,
        requestId: nextCatalogRequestId(),
        command: {
          kind: 'get_new_game_catalog',
          ...(mapSizeMenuLabel === undefined ? {} : { map_size_menu_label: mapSizeMenuLabel }),
          ...(startEpochId === undefined ? {} : { start_epoch_id: startEpochId }),
          ...(worldTypeMenuLabel === undefined ? {} : { world_type_menu_label: worldTypeMenuLabel }),
          ...(requestedWorldDensityLabels === undefined ? {} : { world_density_labels: requestedWorldDensityLabels }),
          ...(extraQueries.cityStatesCountRaw === undefined ? {} : { city_states_count_raw: extraQueries.cityStatesCountRaw }),
          ...(extraQueries.civMatrixCivKey === undefined ? {} : { civ_matrix_civ_key: extraQueries.civMatrixCivKey }),
          ...(extraQueries.civStartEpochs === undefined ? {} : { civ_start_epochs: [...extraQueries.civStartEpochs] }),
          ...(extraQueries.civSelectedEpochId === undefined ? {} : { civ_selected_epoch_id: extraQueries.civSelectedEpochId }),
          ...(extraQueries.civAvailabilityBatch === undefined ? {} : {
            civ_availability_batch: extraQueries.civAvailabilityBatch.map((query) => ({
              startEpochs: [...query.startEpochs],
              selectedEpochId: query.selectedEpochId,
            })),
          }),
          ...(extraQueries.newGameLimits === undefined ? {} : { new_game_limits: { ...extraQueries.newGameLimits } }),
        },
      };

      sharedRead = Promise.resolve()
        .then(() => transport.invoke<GetNewGameCatalogResponse>(TAURI_ENGINE_COMMAND, { request }))
        .then((response) => catalogFromResponse(
          response,
          request.requestId,
          mapSizeMenuLabel,
          startEpochId,
          worldTypeMenuLabel,
          requestedWorldDensityLabels,
          extraQueries,
        ))
        .then(
          (catalog) => {
            state = { status: 'ready', catalog };
            return catalog;
          },
          (error: unknown) => {
            state = { status: 'error', error };
            throw error;
          },
        );
      return sharedRead;
    },
    getState(): NewGameCatalogLoadState {
      return state;
    },
  };
}
