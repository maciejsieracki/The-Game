// i18n-dto-marker-entry.ts — scene that measures DTO text fields with a MARKER (R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224,
// round 2, criterion L2). It runs the REAL modules (`ui/newGameFlow.ts`, `controller/newGameQueries.ts`, `ui/hexTileYieldSection.ts`)
// and real game data (`rust-port/engine/data/civs.json`, `e-start-params.json`, `units.json`). The only change against production:
// the value of one DTO field gets the marker `⟦Owner.field⟧` (set by `tools/dom-harness/i18n-dto-marker.mjs` before the scene is imported).
// Without a marker (`__D5_MARK__` empty) the scene returns the same values unchanged: the "real values" run.
import { civsMarked, F, type Globals } from './i18n-dto-marker-catalog.ts';
import { createMockNewGameQueries, installNewGameQueries } from '../../src/controller/newGameQueries.ts';
import type { NewGameQueriesProvider } from '../../src/controller/newGameQueries.ts';
import { showNewGameFlow, hideNewGameFlow } from '../../src/ui/newGameFlow.ts';
import type { NewGameFlowConfig } from '../../src/ui/newGameFlow.ts';
import { setLanguage, t as tr } from '../../src/i18n/index.ts';
import { renderTileYieldSection } from '../../src/ui/hexTileYieldSection.ts';
import { buildingIconSvg, unitIconSvg } from '../../src/ui/icons/brandAssets.ts';
import unitsJson from '../../../../rust-port/engine/data/units.json';
import buildingsJson from '../../../../rust-port/engine/data/buildings.json';

/** Wizard query provider: a stub with the same DTO shapes as the engine, with markers on the text fields. */
function provider(): NewGameQueriesProvider {
  const base = createMockNewGameQueries();
  const menu = (owner: string, opts: string[], descs: string[]) => ({
    opts: opts.map((o) => F(owner, 'opts', o)),
    descs: descs.map((d) => F(owner, 'descs', d)),
    domyslny: 0,
  });
  return {
    ...base,
    // R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224 (runda 3): opisy menu i wartości komórki macierzy to prawdziwe
    // wartości silnika (civ-matrix-semantic.json, mapgen-nowa-gra.json, zrzut katalogu), nie atrapy.
    miastaPanstwaMenuForMapLabel: () => menu('NewGameMenuBundleDto', ['1', '2', '3'], ['Mniej miast w klastrze', 'Zalecane dla tej mapy (np. Sparta, Kapua) — min 3 hex', 'Więcej miast w klastrze']),
    civTypesMenuForMapLabel: () => menu('NewGameMenuBundleDto', ['1', '2'], ['Mniej frakcji na mapie', 'Zalecane dla tej mapy (obce klastry ≥5 hex od stolicy)']),
    buildStartPreview: (input) => ({
      summaryRows: [[F('StartPreviewDto', 'summaryRows', 'Podsumowanie'), 'x']],
      playerCivId: input.playerCivId,
      playerCapitalName: F('StartPreviewDto', 'playerCapitalName', 'Ateny'),
      sameTypeRivalNames: [F('StartPreviewDto', 'sameTypeRivalNames', 'Sparta')],
      sameTypeRivalCount: 1,
      activeTypesOnMap: 1,
      foreignTypesCount: 0,
      modelLine: F('StartPreviewDto', 'modelLine', 'Model linii'),
      modelDetail: 'szczegół',
    }),
    civMatrixProfile: (civKey) => ({
      civilizationId: F('CivMatrixProfileDto', 'civilizationId', civKey),
      civilizationName: F('CivMatrixProfileDto', 'civilizationName', 'Grecy'),
      parameterCount: 1,
      activeCount: 1,
      inactiveCount: 0,
      blockedReasonPl: F('CivMatrixProfileDto', 'blockedReasonPl', ''),
      cells: [{
        paramLabel: F('CivMatrixCellDto', 'paramLabel', 'Meta · mnożnik · waluty'),
        formatted: F('CivMatrixCellDto', 'formatted', '+2'),
        intensity: 0.5,
        visibleByDefault: true,
        baselineFormatted: F('CivMatrixCellDto', 'baselineFormatted', '+1'),
        intensityLabel: F('CivMatrixCellDto', 'intensityLabel', '+5'),
        parameterId: F('CivMatrixCellDto', 'parameterId', 'meta_mnoznik_waluta'),
        domain: F('CivMatrixCellDto', 'domain', 'gospodarka'),
        consumerStatus: F('CivMatrixCellDto', 'consumerStatus', 'REAL_GAMEPLAY'),
        statusLabelPl: F('CivMatrixCellDto', 'statusLabelPl', 'AKTYWNE'),
        statusReasonPl: F('CivMatrixCellDto', 'statusReasonPl', 'Wartość ma potwierdzony konsument produkcyjny; badge opisuje kierunek względem mediany, nie dodatkowy efekt.'),
        explanationPl: F('CivMatrixCellDto', 'explanationPl', 'wyjaśnienie'),
        label: 'POZYTYWNY',
        polarity: 'beneficial',
      }],
    }),
    civAvailableAtEpoch: () => true,
  } as NewGameQueriesProvider;
}

export type Snapshot = { step: number; texts: string[] };

const VISIBLE_ATTRS = ['title', 'aria-label', 'placeholder'];
/** Visible text under the wizard root: text nodes plus the title/aria-label/placeholder attributes. */
function snapshot(root: HTMLElement): string[] {
  const out: string[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = (n as Text).data.replace(/\s+/g, ' ').trim();
    if (text) out.push(text);
  }
  for (const el of [root, ...Array.from(root.querySelectorAll('*'))]) {
    for (const attr of VISIBLE_ATTRS) {
      const v = el.getAttribute(attr);
      if (v && v.trim()) out.push(`${attr}: ${v.replace(/\s+/g, ' ').trim()}`);
    }
  }
  return out;
}

/** Walks the wizard step by step (steps 1-4) and returns the visible text after each step (EN unless `__D5_LANG__` says otherwise). */
export function runWizard(): { snapshots: Snapshot[]; errors: string[] } {
  const lang = (globalThis as unknown as Globals).__D5_LANG__ ?? 'en';
  setLanguage(lang as 'en' | 'pl');
  installNewGameQueries(provider());
  const errors: string[] = [];
  const config: NewGameFlowConfig = {
    data: { civs: civsMarked as never, cityNamesPools: {} },
    previewAvailable: true,
    hotSeatSupported: false,
    onStart: () => undefined,
    onCancel: () => undefined,
  };
  const snapshots: Snapshot[] = [];
  const root = document.createElement('div');
  document.body.appendChild(root);
  try {
    showNewGameFlow(config);
  } catch (err) {
    errors.push(`showNewGameFlow: ${(err as Error).message}`);
    return { snapshots, errors };
  }
  const rootEl = document.querySelector('.civ-newgame') as HTMLElement | null;
  if (!rootEl) return { snapshots, errors: [...errors, 'brak .civ-newgame'] };
  // Step 1: the "start" button (.cta-hero); steps 2-3: "next" (.nb.next); step 4: settings (the game is not started).
  for (let step = 1; step <= 4; step++) {
    if (step === 3) {
      const toggle = rootEl.querySelector('.civ-profile-toggle') as HTMLButtonElement | null;
      if (toggle) toggle.click();
      else errors.push('brak .civ-profile-toggle na kroku 3');
    }
    snapshots.push({ step, texts: snapshot(rootEl) });
    const next = (step === 1 ? rootEl.querySelector('.cta-hero') : rootEl.querySelector('.nb.next')) as HTMLButtonElement | null;
    if (!next) {
      errors.push(`brak przycisku „dalej” na kroku ${step}`);
      break;
    }
    if (next.disabled) {
      errors.push(`przycisk „dalej” wyłączony na kroku ${step}`);
      break;
    }
    next.click();
  }
  hideNewGameFlow();
  root.remove();
  return { snapshots, errors };
}

/** Snapshot of the visible text and attributes under the root (same as `runWizard`). */
const snapshotOf = (root: HTMLElement): string[] => snapshot(root);

/** Hex scene: `renderTileYieldSection` (hexTileYieldSection.ts) on the real module; HexYieldDto data with markers. */
export function runHex(): { snapshots: Snapshot[]; errors: string[] } {
  const lang = (globalThis as unknown as Globals).__D5_LANG__ ?? 'en';
  setLanguage(lang as 'en' | 'pl');
  const improvement = 'farma'; // real key: terrain-improvements.json
  const data = {
    hex: { q: 0, r: 0 },
    era: 1,
    total: { food: 3, labor: 0, tax: 0, wood: 0, stone: 0, clay: 0, ore: 0, iron_ore: 0, tin_ore: 0, horse: 0, salt: 0, gold: 0, brick: 0, ceramics: 0, bronze: 0, iron: 0, steel: 0 },
    parts: [
      { kind: 'terrain', key: null, delta: { food: 2, labor: 0, tax: 0 } },
      { kind: 'improvement', key: F('HexYieldLineDto', 'key', improvement), delta: { food: 1, labor: 0, tax: 0 } },
    ],
    production: [{ improvementKey: F('HexResourceProductionDto', 'improvementKey', improvement), resourceKey: F('HexResourceProductionDto', 'resourceKey', 'drewno'), amount: 1 }], // real key: terrain-improvements.json
  };
  const host = document.createElement('div');
  document.body.appendChild(host);
  const errors: string[] = [];
  try {
    const section = renderTileYieldSection(document, {
      data: data as never,
      t: (key, args) => tr(key, args),
      improvementKeys: [improvement],
      cityCenter: true,
    });
    host.appendChild(section);
  } catch (err) {
    errors.push(`renderTileYieldSection: ${(err as Error).message}`);
  }
  const texts = snapshotOf(host);
  host.remove();
  return { snapshots: [{ step: 1, texts }], errors };
}

/** Unit and building scene: DTO-driven icons (brandAssets.ts) and the catalog category (MOCK plus values from units.json). */
export function runUnits(): { snapshots: Snapshot[]; errors: string[] } {
  const lang = (globalThis as unknown as Globals).__D5_LANG__ ?? 'en';
  setLanguage(lang as 'en' | 'pl');
  const unit0 = (unitsJson as unknown as Record<string, unknown>[])[0] ?? {};
  const bld0 = (buildingsJson as unknown as Record<string, unknown>[])[0] ?? {};
  const unit = { ...unit0, Jednostka: F('UnitDefDto', 'Jednostka', String(unit0.Jednostka)) };
  const bld = { ...bld0, id: F('BuildingDefDto', 'id', String(bld0.id)), kategoria: F('BuildingDefDto', 'kategoria', String(bld0.kategoria)) };
  const host = document.createElement('div');
  document.body.appendChild(host);
  const errors: string[] = [];
  try {
    host.insertAdjacentHTML('beforeend', unitIconSvg(unit as never));
    host.insertAdjacentHTML('beforeend', buildingIconSvg(bld as never, undefined));
  } catch (err) {
    errors.push(`ikony: ${(err as Error).message}`);
  }
  const texts = snapshotOf(host);
  host.remove();
  return { snapshots: [{ step: 1, texts }], errors };
}
