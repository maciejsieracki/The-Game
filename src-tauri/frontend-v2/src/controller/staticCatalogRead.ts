/**
 * controller/staticCatalogRead.ts — reading the static catalog from the bridge (`GetStaticCatalog`,
 * R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224; Rust: `rust-port/engine/src/domain/static_catalog_view.rs`).
 *
 * The decoder checks the shape of the answer and the number ranges. A shape error is visible (an exception; `main.ts` shows
 * the error screen as for the new-game catalog), it never replaces a field with a placeholder. Rust computes the numbers and texts.
 *
 * One IPC call at start (the result is cached; after an error the next `load()` retries the request).
 */
import type { StaticCatalogBridgeDto } from './bridgeTypes.ts';
import type { Transport } from './transport.ts';

// Envelope as in `newGameCatalog.ts` (this module does not load `commands.ts`, because its imports do not work in Node tests).
const CONTRACT_VERSION = 1;
const TAURI_ENGINE_COMMAND = 'engine_command';

/** Keys of `constants.mapGenPhaseLabels` in phase order (web `MAP_GEN_PHASE_LABELS`, pin `07d2fbd72`). */
export const STATIC_CATALOG_MAP_GEN_PHASE_KEYS = [
  'prep',
  'terrain',
  'landSea',
  'relief',
  'coast',
  'riversMain',
  'riversFill',
  'forest',
  'deposits',
  'starts',
] as const;

/** Number `constants` of the static catalog (constants and data values; pin `07d2fbd72`). */
export const STATIC_CATALOG_CONSTANT_NUMBERS = [
  'maxProcentNauka',
  'minPodzialPracyBudynkiPercent',
  'maxPodzialPracyBudynkiPercent',
  'maxProcentPuliImperium',
  'maxUlepszeniaPracaAutoPercent',
  'handelPctStep',
  'wyzywienieMin',
  'wyzywienieMax',
  'wyzywienieStep',
  'citizenUpkeepRatePerCitizen',
  'barbarianCooperationDefaultDurationTurns',
  'progDominacjiPower',
  'zywnoscNaPn',
  'progDarRelacja',
  'handelZaufaniePerTura',
] as const;

/** Text `labels` of the static catalog (`powerHudLabelPl` and the other labels of the pin). */
export const STATIC_CATALOG_LABEL_TEXTS = [
  'powerHudLabelPl',
  'podzialPracyPulaLbl',
  'podzialPracyPulaPelna',
  'podzialPracyPulaTip',
  'traktatHandlowyLabel',
  'resourceAccessTradeWithdrawnReason',
  'daninaGenitive',
] as const;

/** Shape error of the `GetStaticCatalog` answer (the message starts with `get_static_catalog:`). */
export class StaticCatalogDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StaticCatalogDecodeError';
  }
}

export interface StaticCatalogReader {
  load(): Promise<StaticCatalogBridgeDto>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalid(field: string): never {
  throw new StaticCatalogDecodeError(`get_static_catalog: invalid ${field}`);
}

function requireStringRecord(value: unknown, field: string): void {
  if (!isRecord(value) || !Object.values(value).every((item) => typeof item === 'string')) invalid(field);
}

function requireStringListRecord(value: unknown, field: string): void {
  if (!isRecord(value)) invalid(field);
  for (const item of Object.values(value)) {
    if (!Array.isArray(item) || !item.every((text) => typeof text === 'string')) invalid(field);
  }
}

function requireNonNegativeCostRecord(value: unknown, field: string): void {
  if (!isRecord(value)) invalid(field);
  for (const item of Object.values(value)) {
    if (typeof item !== 'number' || !Number.isFinite(item) || item < 0) invalid(field);
  }
}

/**
 * Checks the `BridgeResponse` of `GetStaticCatalog` and returns its `staticCatalog`.
 * Checked: the envelope; the top-level type of each data section (`buildings`, `units`, `counters` are lists;
 * `terrainImprovements`, `wonders`, `powerParams` are records; `tech` has a `technologie` list); the computed
 * values (`unitCategory`, `unitCategoryNameOnly`, `techTerrainUnlockLabels`, `terrainImprovementWorkCost`);
 * `constants`, `labels`, `gaps`.
 * Not checked: the records inside the data sections (`buildings`, `units`, `counters`, `tech`, `terrainImprovements`,
 * `wonders`, `powerParams`). The return value is a cast, so those records reach the panels as the engine sent them.
 */
export function decodeStaticCatalogResponse(response: unknown, requestId: string): StaticCatalogBridgeDto {
  if (!isRecord(response)) throw new StaticCatalogDecodeError('get_static_catalog: invalid response envelope');
  if (response.contractVersion !== CONTRACT_VERSION) {
    throw new StaticCatalogDecodeError(`get_static_catalog: unsupported response version ${String(response.contractVersion)}`);
  }
  if (response.requestId !== requestId) throw new StaticCatalogDecodeError('get_static_catalog: response requestId mismatch');
  if (!isRecord(response.result) || response.result.kind !== 'state') {
    throw new StaticCatalogDecodeError('get_static_catalog: invalid state result');
  }

  const catalog = response.staticCatalog;
  if (!isRecord(catalog)) throw new StaticCatalogDecodeError('get_static_catalog: missing staticCatalog');

  for (const key of ['buildings', 'units', 'counters'] as const) {
    if (!Array.isArray(catalog[key])) invalid(key);
  }
  for (const key of ['terrainImprovements', 'wonders', 'powerParams'] as const) {
    if (!isRecord(catalog[key])) invalid(key);
  }
  const tech = catalog.tech;
  if (!isRecord(tech) || !Array.isArray(tech.technologie)) invalid('tech');

  requireStringRecord(catalog.unitCategory, 'unitCategory');
  requireStringRecord(catalog.unitCategoryNameOnly, 'unitCategoryNameOnly');
  requireStringListRecord(catalog.techTerrainUnlockLabels, 'techTerrainUnlockLabels');
  requireNonNegativeCostRecord(catalog.terrainImprovementWorkCost, 'terrainImprovementWorkCost');

  const constants = catalog.constants;
  if (!isRecord(constants)) invalid('constants');
  if (!Array.isArray(constants.handelSurowceKeys) || !constants.handelSurowceKeys.every((key) => typeof key === 'string')) {
    invalid('constants.handelSurowceKeys');
  }
  for (const key of ['researchQueueMax', 'mapGenPhaseTotal'] as const) {
    const value = constants[key];
    if (!Number.isSafeInteger(value) || (value as number) < 0) invalid(`constants.${key}`);
  }
  const labels = constants.mapGenPhaseLabels;
  if (!isRecord(labels)) invalid('constants.mapGenPhaseLabels');
  const labelKeys = Object.keys(labels);
  if (labelKeys.length !== STATIC_CATALOG_MAP_GEN_PHASE_KEYS.length
    || !STATIC_CATALOG_MAP_GEN_PHASE_KEYS.every((key, index) => labelKeys[index] === key)
    || !Object.values(labels).every((text) => typeof text === 'string')) {
    invalid('constants.mapGenPhaseLabels');
  }

  for (const key of STATIC_CATALOG_CONSTANT_NUMBERS) {
    const value = constants[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) invalid(`constants.${key}`);
  }
  const tempo = constants.tempoGry;
  if (!isRecord(tempo) || !Object.values(tempo).every((value) => typeof value === 'number' && Number.isFinite(value))) {
    invalid('constants.tempoGry');
  }
  for (const key of ['audienceMultiOwnActionIds', 'miastoAkcjeDozwolone'] as const) {
    const list = constants[key];
    if (!Array.isArray(list) || !list.every((item) => typeof item === 'string')) invalid(`constants.${key}`);
  }

  const staticLabels = catalog.labels;
  if (!isRecord(staticLabels)) invalid('labels');
  for (const key of STATIC_CATALOG_LABEL_TEXTS) {
    if (typeof staticLabels[key] !== 'string') invalid(`labels.${key}`);
  }
  for (const key of ['resourceKeyLabels', 'stockResourceLabels'] as const) {
    requireStringRecord(staticLabels[key], `labels.${key}`);
  }

  if (!Array.isArray(catalog.gaps) || !catalog.gaps.every((gap) => typeof gap === 'string')) invalid('gaps');

  // Final cast: the checks above cover the envelope, the top-level type of each data section, the computed values,
  // `constants`, `labels` and `gaps`. Records inside the data sections pass through unvalidated (see the doc above).
  return catalog as unknown as StaticCatalogBridgeDto;
}

let requestSequence = 0;

function nextStaticCatalogRequestId(): string {
  requestSequence += 1;
  return `static-catalog-${Date.now().toString(36)}-${requestSequence}`;
}

/** Reader with a cache: all `load()` calls in one session share one request; after an error the cache is cleared. */
export function createStaticCatalogReader(transport: Transport): StaticCatalogReader {
  let shared: Promise<StaticCatalogBridgeDto> | null = null;
  return {
    load(): Promise<StaticCatalogBridgeDto> {
      if (shared) return shared;
      const requestId = nextStaticCatalogRequestId();
      const request = {
        contractVersion: CONTRACT_VERSION,
        requestId,
        command: { kind: 'get_static_catalog' },
      };
      const promise = Promise.resolve()
        .then(() => transport.invoke<unknown>(TAURI_ENGINE_COMMAND, { request }))
        .then((response) => decodeStaticCatalogResponse(response, requestId));
      shared = promise;
      promise.catch(() => {
        if (shared === promise) shared = null;
      });
      return promise;
    },
  };
}
