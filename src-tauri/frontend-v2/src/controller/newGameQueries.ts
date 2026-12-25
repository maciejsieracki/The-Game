/**
 * controller/newGameQueries.ts — zapytania kreatora nowej gry (P5.7 r2, `R-RUSTPORT-P5-7-PORT-HUD-CITYPANEL-Q1`).
 *
 * Zastępuje w `newGameFlow.ts` importy logiki z `map/newGameMapDefaults.ts`, `game/start-preview.ts`,
 * `game/civ-matrix-semantic.ts` (pin `newGameFlow.ts:27-48,49,63-70`) oraz regułę dostępności cywilizacji w epoce
 * (pin `:509-521,580-582`, bez importu). Kreator nie liczy reguł (P5.13): pyta silnik o menu skalowane do mapy
 * i epoki (P5-0 §6.10 `menus_by_map_label`), o podgląd startu (zapytanie `new_game_preview`, §6.10) i o profil
 * macierzy cywilizacji (§6.10 `civs[].matrix`). Parametry startu wychodzą jak na pinie — callback `onStart`
 * (komenda `create_session`, P5-0 §7).
 *
 * ZAŁOŻENIE P5.7-Z4 (forma): zapytania SYNCHRONICZNE, jak `empireQueries` (P5.7-Z2) i `diplomacyQueries` (P5.6-Z5) —
 * kreator przelicza menu w tym samym takcie co klik strzałki (pin). Sygnatury = funkcje pinu (wiersze rostera
 * cywilizacji jako dane z katalogu, jak na pinie), żeby wyniki były porównywalne harnessem 1:1. Transport do Rust
 * (asynchroniczny `invoke` + pamięć podręczna) = `NIE_ZMIERZONO`. Dostawca wstrzykiwany (`installNewGameQueries`);
 * odczyt bez instalacji rzuca jawny błąd.
 */
import type {
  CivDefDto,
  CivMatrixProfileDto,
  NewGameMenuBundleDto,
  StartPreviewDto,
  StartPreviewInputDto,
  TypSwiataDto,
  WorldGenerationPresetDto,
} from '../viewmodel/types';
import type { CivAvailabilityQueryDto, NewGameCatalogDto, NewGameLimitsDto } from './newGameCatalog.ts';

/** Odczytowy katalog Rust (`readonly`) → mutowalny `NewGameMenuBundleDto` interfejsu kreatora (kopia, bez zmiany wartości). */
function menuBundle(bundle: { readonly opts: readonly string[]; readonly descs: readonly string[]; readonly domyslny: number }): NewGameMenuBundleDto {
  return { opts: [...bundle.opts], descs: [...bundle.descs], domyslny: bundle.domyslny };
}

export interface NewGameQueriesProvider {
  /** Web `miastaPanstwaMenuForMapLabel(mapLabel)` (`map/newGameMapDefaults.ts:695-703`). */
  miastaPanstwaMenuForMapLabel(mapLabel: string): NewGameMenuBundleDto;
  /** Web `civTypesMenuForMapLabel(mapLabel, epochId, roster)` (`:724-740`). */
  civTypesMenuForMapLabel(mapLabel: string, epochId: string, roster: readonly CivDefDto[]): NewGameMenuBundleDto;
  /** Web `defaultMiastaPanstwaFromMapLabel(mapLabel)` (`:689-693`). */
  defaultMiastaPanstwaFromMapLabel(mapLabel: string): number;
  /** Web `defaultCivTypesFromMapLabel(mapLabel, epochId, roster)` (`:712-722`). */
  defaultCivTypesFromMapLabel(mapLabel: string, epochId: string, roster: readonly CivDefDto[]): number;
  /** Web `maxCivTypesForStartEpoch(epochId, roster)` (`:543-548`, kaskada D-CYW-EPOKA-WEJSCIA). */
  maxCivTypesForStartEpoch(epochId: string, roster: readonly CivDefDto[]): number;
  /** Web `clampMiastaPanstwaCount(raw)` (`:532-537`, sufit `MAX_MIAST_PANSTWA`). */
  clampMiastaPanstwaCount(raw: number): number;
  /** Web `typSwiataFromMenuLabel(label)` (`:125-128`). */
  typSwiataFromMenuLabel(label: string): TypSwiataDto;
  /** Web `defaultLandFractionPercentForTyp(typ)` (`:464-470`). */
  defaultLandFractionPercentForTyp(typ: TypSwiataDto): number;
  /** Web `worldGenerationPresetFromLabels(labels)` (`:227-242`). */
  worldGenerationPresetFromLabels(labels: { resources: string; rivers: string; desert: string; forest: string; relief?: string }): WorldGenerationPresetDto;
  /** Zapytanie `new_game_preview` = web `buildStartPreview(input)` + `startPreviewSummaryRows` (`game/start-preview.ts:58-128`). */
  buildStartPreview(input: StartPreviewInputDto): StartPreviewDto;
  /** §6.10 `civs[].matrix` = web `buildCivMatrixSemanticProfile(civKey)` (`game/civ-matrix-semantic.ts:531-572`) z gotowymi tekstami. */
  civMatrixProfile(civKey: string): CivMatrixProfileDto;
  /**
   * §6.10 `civs[].available_at_epoch`: czy cywilizacja (jej `epokiStartowe` z katalogu) jest dostępna przy starcie
   * w epoce `epochId` — reguła pinu `newGameFlow.ts:509-521,580-582` (najwcześniejsza epoka startu ≤ wybrana).
   */
  civAvailableAtEpoch(epokiStartowe: readonly string[], epochId: string): boolean;
  /**
   * D4 wizard limits of the Rust snapshot (`newGameQueries.limits`): the engine's answer for the chosen
   * world, land share and counts. `undefined` = the snapshot was read without limits (MOCK, older requests).
   * The frontend does not compute the rule; it applies `civTypesEffective` / `cityStatesEffective`.
   * Optional: providers built elsewhere (harnesses, older mocks) do not carry limits.
   */
  newGameLimits?(): NewGameLimitsDto | undefined;
}

/** Klucz komórki macierzy cywilizacja×epoka w mapie dostępności dostawcy (`createRustNewGameQueriesProvider`). */
export function civAvailabilityKey(epochs: readonly string[], epoch: string): string {
  return `${JSON.stringify(epochs)}\u0000${epoch}`;
}

/**
 * K2: plan JEDNEGO wywołania `get_new_game_catalog` dla całej macierzy cywilizacja×epoka. Zapytania są
 * unikalne po (startEpochs, epoka); `keys[i]` opisuje `queries[i]`.
 */
export function planCivAvailabilityBatch(
  civilizations: readonly { readonly startEpochs: readonly string[] }[],
  epochIds: readonly string[],
): { queries: CivAvailabilityQueryDto[]; keys: string[] } {
  const queries: CivAvailabilityQueryDto[] = [];
  const keys: string[] = [];
  const seen = new Set<string>();
  for (const civ of civilizations) {
    for (const epoch of epochIds) {
      const key = civAvailabilityKey(civ.startEpochs, epoch);
      if (seen.has(key)) continue;
      seen.add(key);
      keys.push(key);
      queries.push({ startEpochs: [...civ.startEpochs], selectedEpochId: epoch });
    }
  }
  return { queries, keys };
}

/** K2: odpowiedź `civAvailabilityBatch` (kolejność zapytań) → mapa dla dostawcy; brak/niezgodna długość = jawny błąd. */
export function availabilityMapFromBatch(keys: readonly string[], results: readonly boolean[] | undefined): Map<string, boolean> {
  if (!results || results.length !== keys.length) {
    throw new Error('Rust catalogue returned no complete civilisation availability batch');
  }
  const map = new Map<string, boolean>();
  keys.forEach((key, index) => map.set(key, results[index]!));
  return map;
}

/**
 * Creates a synchronous view over already fetched Rust answers for one exact wizard snapshot.
 * It deliberately does not reproduce Web rules: every rule-shaped value must be present in
 * the matching Rust DTO, otherwise the consumer gets an explicit error.
 */
export function createRustNewGameQueriesProvider(
  catalog: NewGameCatalogDto,
  expected: {
    mapSizeLabel: string;
    epochId: string;
    worldTypeLabel: string;
    worldDensityLabels: { resources: string; rivers: string; desert: string; forest: string; relief?: string };
    cityStatesCountRaw: number;
    civKey: string;
  },
  availability: ReadonlyMap<string, boolean>,
): NewGameQueriesProvider {
  const mapQueries = catalog.newGameQueries;
  const civTypes = mapQueries?.civTypes;
  const world = catalog.worldQueries;
  const matrix = catalog.civMatrixProfile;
  if (!mapQueries || mapQueries.mapSizeMenuLabel !== expected.mapSizeLabel || !civTypes
    || civTypes.startEpochId !== expected.epochId) {
    throw new Error('Rust new-game catalogue is missing the exact map/epoch query result');
  }
  if (!world || world.worldTypeMenuLabel !== expected.worldTypeLabel
    || world.worldDensityLabels.resources !== expected.worldDensityLabels.resources
    || world.worldDensityLabels.rivers !== expected.worldDensityLabels.rivers
    || world.worldDensityLabels.desert !== expected.worldDensityLabels.desert
    || world.worldDensityLabels.forest !== expected.worldDensityLabels.forest
    || world.worldDensityLabels.relief !== expected.worldDensityLabels.relief) {
    throw new Error('Rust new-game catalogue is missing the exact world query result');
  }
  if (catalog.cityStatesCountClamped === undefined || !Number.isSafeInteger(catalog.cityStatesCountClamped)) {
    throw new Error('Rust new-game catalogue is missing the city-state clamp result');
  }
  if (!matrix || matrix.civilizationId !== expected.civKey) {
    throw new Error('Rust new-game catalogue is missing the selected civilisation matrix profile');
  }
  return {
    miastaPanstwaMenuForMapLabel(label) {
      if (label !== expected.mapSizeLabel) throw new Error(`Rust catalogue not loaded for map size: ${label}`);
      return menuBundle(mapQueries.miastaPanstwaMenuForMapLabel);
    },
    civTypesMenuForMapLabel(label, epoch) {
      if (label !== expected.mapSizeLabel || epoch !== expected.epochId) throw new Error('Rust catalogue not loaded for requested map/epoch');
      return menuBundle(civTypes.civTypesMenuForMapLabel);
    },
    defaultMiastaPanstwaFromMapLabel(label) {
      if (label !== expected.mapSizeLabel) throw new Error(`Rust catalogue not loaded for map size: ${label}`);
      return mapQueries.defaultMiastaPanstwaFromMapLabel;
    },
    defaultCivTypesFromMapLabel(label, epoch) {
      if (label !== expected.mapSizeLabel || epoch !== expected.epochId) throw new Error('Rust catalogue not loaded for requested map/epoch');
      return civTypes.defaultCivTypesFromMapLabel;
    },
    maxCivTypesForStartEpoch(epoch) {
      if (epoch !== expected.epochId) throw new Error(`Rust catalogue not loaded for epoch: ${epoch}`);
      return civTypes.maxCivTypesForStartEpoch;
    },
    clampMiastaPanstwaCount(raw) {
      if (raw !== expected.cityStatesCountRaw) throw new Error('Rust catalogue not loaded for this city-state count');
      return catalog.cityStatesCountClamped!;
    },
    typSwiataFromMenuLabel(label) {
      if (label !== expected.worldTypeLabel) throw new Error(`Rust catalogue not loaded for world type: ${label}`);
      const value = world.worldType;
      if (value !== 'kontynenty' && value !== 'pangea' && value !== 'wyspy' && value !== 'ziemia') {
        throw new Error(`Rust returned an unknown world type: ${value}`);
      }
      return value;
    },
    defaultLandFractionPercentForTyp(type) {
      if (type !== world.worldType) throw new Error(`Rust catalogue not loaded for world type: ${type}`);
      return world.defaultLandFractionPercent;
    },
    worldGenerationPresetFromLabels(labels) {
      if (labels.resources !== expected.worldDensityLabels.resources || labels.rivers !== expected.worldDensityLabels.rivers
        || labels.desert !== expected.worldDensityLabels.desert || labels.forest !== expected.worldDensityLabels.forest
        || (labels.relief ?? '') !== (expected.worldDensityLabels.relief ?? '')) {
        throw new Error('Rust catalogue not loaded for these world-density labels');
      }
      return world.worldGenerationPreset;
    },
    buildStartPreview() {
      throw new Error('Rust start preview is unavailable in this bridge contract');
    },
    civMatrixProfile(civKey) {
      if (civKey !== expected.civKey) throw new Error(`Rust catalogue not loaded for civilisation matrix: ${civKey}`);
      return matrix;
    },
    civAvailableAtEpoch(epochs, epoch) {
      const value = availability.get(civAvailabilityKey(epochs, epoch));
      if (value === undefined) throw new Error(`Rust catalogue missing civilisation availability for ${epoch}`);
      return value;
    },
    newGameLimits() {
      return mapQueries.limits;
    },
  };
}

let current: NewGameQueriesProvider | null = null;

export function installNewGameQueries(provider: NewGameQueriesProvider | null): void {
  current = provider;
}

export function hasNewGameQueries(): boolean {
  return current !== null;
}

export function newGameQueries(): NewGameQueriesProvider {
  if (current === null) {
    throw new Error('frontend-v2: NewGameQueriesProvider nie zainstalowany (installNewGameQueries przed otwarciem kreatora, ZAŁOŻENIE P5.7-Z4)');
  }
  return current;
}

/**
 * Atrapa MOCK: niczego nie liczy (P5.13) — jedna opcja menu „MOCK”, stałe liczby, pusty profil macierzy, każda
 * cywilizacja dostępna; podgląd startu oznaczony „MOCK”.
 */
export function createMockNewGameQueries(): NewGameQueriesProvider {
  const bundle = (): NewGameMenuBundleDto => ({ opts: ['1'], descs: ['MOCK'], domyslny: 0 });
  return {
    miastaPanstwaMenuForMapLabel: bundle,
    civTypesMenuForMapLabel: bundle,
    defaultMiastaPanstwaFromMapLabel: () => 1,
    defaultCivTypesFromMapLabel: () => 1,
    maxCivTypesForStartEpoch: () => 1,
    clampMiastaPanstwaCount: (raw) => raw,
    typSwiataFromMenuLabel: () => 'kontynenty',
    defaultLandFractionPercentForTyp: () => 50,
    worldGenerationPresetFromLabels: () => ({ resources: 'medium', rivers: 'medium', desert: 'medium', forest: 'medium', relief: 'medium' }),
    buildStartPreview: (input) => ({
      summaryRows: [['MOCK', 'MOCK']],
      playerCivId: input.playerCivId,
      playerCapitalName: 'MOCK-Stolica',
      sameTypeRivalNames: [],
      sameTypeRivalCount: 0,
      activeTypesOnMap: 1,
      foreignTypesCount: 0,
      modelLine: 'MOCK',
      modelDetail: 'MOCK',
    }),
    civMatrixProfile: (civKey) => ({
      civilizationId: civKey, civilizationName: 'MOCK', parameterCount: 0, activeCount: 0, inactiveCount: 0, cells: [],
    }),
    civAvailableAtEpoch: () => true,
    newGameLimits: () => undefined,
  };
}
