#!/usr/bin/env node
/**
 * run-k08c-owned-purchase-pin.mjs — harness WYKONUJĄCY funkcje pinu partii `owned` i `purchase` K08B po wiringu K08C
 * (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K08C-Q1, runda 1, zadanie 2 dispatchu: "harness pin-exec dla owned i purchase").
 *
 * PIN-EXEC (verbatim, bez zmiany tekstu; wycięcie linii zakresu, kotwice start/koniec sprawdzane przed wykonaniem):
 *   9260-9331  `renderBuildingsOwned`            (partia owned)
 *   9417-9433  `renderBuildingsOwnedRightPanel`  (partia owned)
 *   8967-9053  `renderPurchasableUnits`          (partia purchase)
 * PORT: `src/ui/cityPanel/k08b-owned.ts`, `src/ui/cityPanel/k08b-purchase.ts`.
 * Zależności obu wersji identyczne: importy portu (ta sama lista co w nagłówkach partii), delegaty `k08b-deps.ts` przez
 * `dep()` z `k06b-deps.ts`, wiring `installK08cWiring` (`controller/k08cWiring.ts`). Hosty TEST: silnik = atrapy
 * neutralne (K08C-Z5); K08C-MUT r1: added scenarios for the path `budynki wybudowane` (built>0), rival, data=null, W4 with a unit and a queue
 * and observation of detail cards (hover → docks/preview). The rule delegates in these scenarios are TEST stubs (constant values,
 * te same dla pinu i portu): `groupBuiltBuildingIds`, `sumOwnedBuildingsUpkeep` (wiring services), port of K01B rules
 * (`ustawRegulyKontrolera`), K06B stubs for the building row (loud on call, no silent value). Brand icons: real SVG.
 *
 * Porównanie: outerHTML montażu pin-exec vs port, każdy scenariusz; kotwice treści pinu; wiring `stubbed` = 5 atrap.
 * Użycie (z katalogu `src-tauri/frontend-v2/`):
 *   node tools/dom-harness/run-k08c-owned-purchase-pin.mjs --pin-dir <PIN_DIR> [--tmp-dir <katalog poza repo>]
 * EXIT 0 <=> brak różnic i kotwice zgodne; 1 <=> >=1 różnica; 2 <=> błąd harnessu.
 */
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { anchorLine, relocateRange } from './pin-relocate.mjs';
import * as esbuild from 'esbuild';
import { i18nPlugin } from './build.mjs';

const args = process.argv.slice(2);
const argOf = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const V2_ROOT = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const PIN_DIR = argOf('--pin-dir');
if (!PIN_DIR) {
  console.error('Użycie: node tools/dom-harness/run-k08c-owned-purchase-pin.mjs --pin-dir <PIN_DIR> [--tmp-dir <katalog>]');
  process.exit(2);
}
const PIN_LINES = readFileSync(join(resolve(PIN_DIR), 'gra/src/ui/cityPanel.ts'), 'utf8').split(/\r?\n/);
const TMP = mkdtempSync(join(argOf('--tmp-dir') ?? tmpdir(), 'k08c-op-pin-'));
const P = (rel) => JSON.stringify(join(V2_ROOT, 'src/ui/cityPanel', rel));

const results = [];
const check = (id, pin, ok) => results.push({ id, pin, ok: ok === true });

/** Zakresy pinu wykonywane verbatim: [nazwa, a, b, kotwica startu]; koniec zawsze linia `}`. */
const PIN_RANGES = [
  ['renderBuildingsOwned', 9504, 9575, 'function renderBuildingsOwned('],
  ['renderBuildingsOwnedRightPanel', 9661, 9677, 'function renderBuildingsOwnedRightPanel('],
  ['renderPurchasableUnits', 9195, 9292, 'function renderPurchasableUnits('],
];
/** PIN-ANCHOR: literały w liniach pinu (sprawdzane przed wykonaniem). */
const PIN_ANCHORS = [
  [9518, "const built = cfg.getBuiltBuildingIds?.(city.id);"],
  [9202, "const w4 = opts?.w4 === true;"],
  [9281, "'list-scroll',"],
  [9257, "'(brak jednostek do kupienia — zbadaj technologie / Koszary)'"],
];

let exitCode = 0;
try {
  const pinText = [];
  const relocated = [];
  for (const [name, a, b, start] of PIN_RANGES) {
    const r = relocateRange(PIN_LINES, a, b, start, '}');
    relocated.push(r);
    check(`pin.range.${name}`, `cityPanel.ts:${r.a}-${r.b}`, r.okStart && r.okEnd);
    if (!r.okStart || !r.okEnd) throw new Error(`zakres ${name} ${a}-${b} nie pasuje do pinu`);
    pinText.push(...PIN_LINES.slice(r.a - 1, r.b));
  }
  PIN_ANCHORS.forEach(([line, lit], i) => {
    const at = anchorLine(line, relocated);
    check(`pin.anchor.${i + 1}`, `cityPanel.ts:${at} ${lit}`, PIN_LINES[at - 1]?.includes(lit) ?? false);
  });

  // ─── bundle ──────────────────────────────────────────────────────────────────────────────────────────────────────
  const setup = join(TMP, 'setup.ts');
  writeFileSync(
    setup,
    [
      `import { installStaticCatalog } from ${JSON.stringify(join(V2_ROOT, 'src/controller/staticCatalog.ts'))};`,
      `import { MOCK_STATIC_CATALOG } from ${JSON.stringify(join(V2_ROOT, 'src/controller/mockCatalog.ts'))};`,
      'installStaticCatalog(MOCK_STATIC_CATALOG);',
      '',
    ].join('\n'),
  );
  const pinExec = join(TMP, 'pin-exec.ts');
  writeFileSync(
    pinExec,
    [
      `import { BUILDING_UPKEEP_ZERO_LABEL, PH, cityPanelChipIcon, cityPanelChipIconWrap, LIST_ROW_HEIGHT_COMPACT, LIST_SCROLL_VISIBLE_CATALOG, signed } from ${P('k01a-fundament.ts')};`,
      `import { formatBuildingUpkeepTotalHtml } from ${P('k01b-f.ts')};`,
      `import { formatResourceUpkeepText, sumOwnedBuildingsResourceUpkeep } from ${P('k01b-r.ts')};`,
      `import { el } from ${P('k01b-dom.ts')};`,
      `import { appendTabIndicators, createScrollList } from ${P('k02-units.ts')};`,
      `import { buildRecruitTabDetailCard, buildUpgradeBonusDetailCard } from ${P('k05b-jednostki.ts')};`,
      `import { cfg, getProd, isMeCity, productionCtxForCity, type City, type GameData } from ${P('k05b-host.ts')};`,
      `import { appendOwnedBuildingRow, } from ${P('k06b-kolejki.ts')};`,
      `import { appendUnitRecruitCompactRow } from ${P('k06b-jednostki.ts')};`,
      `import { appendRecruitMilitaryResourceStrip, empireRekruciTotal, getUnitDef, groupBuiltBuildingIds, purchasableUnits, recruitPanelPurchasableUnits, sortByUnitPowerDescending, sumOwnedBuildingsUpkeep, type UnitPowerInput } from ${P('k08b-deps.ts')};`,
      // REPIN-UI-2-G r2: web 86d510c66 renderPurchasableUnits woła formatCompactNumber/formatFullNumber (kopia UI-2-A) i 2 nowe delegaty.
      `import { formatCompactNumber, formatFullNumber } from ${JSON.stringify(join(V2_ROOT, 'src/ui/formatCompactNumber.ts'))};`,
      `import { withW4TabCard } from ${P('k08b-rail.ts')};`,
      `import { appendSectionTitleWithDetails } from ${P('k08b-title.ts')};`,
      '// --- verbatim pin 86d510c66 gra/src/ui/cityPanel.ts (zakresy: 9504-9575, 9661-9677, 9195-9292) ---',
      ...pinText,
      '// --- koniec verbatim ---',
      'export { renderBuildingsOwned, renderBuildingsOwnedRightPanel, renderPurchasableUnits };',
      '',
    ].join('\n'),
  );
  const entry = join(TMP, 'entry.ts');
  writeFileSync(
    entry,
    [
      `import ${JSON.stringify(setup)};`,
      `import { installK08cWiring } from ${JSON.stringify(join(V2_ROOT, 'src/controller/k08cWiring.ts'))};`,
      `import { dep, setK06bDeps, K06B_FN_NAMES } from ${P('k06b-deps.ts')};`,
      `import { attachHoverDetail as attachHoverDetailReal, attachInteractiveDetail as attachInteractiveDetailReal, setHoverDetailDocks as setHoverDetailDocksReal, showHoverDetailNow as showHoverDetailNowReal } from ${JSON.stringify(join(V2_ROOT, 'src/ui/hoverDetailDock.ts'))};`,
      `import { ustawRegulyKontrolera } from ${P('k01b-reguly.ts')};`,
      `import * as pinMod from ${JSON.stringify(pinExec)};`,
      `import * as ownedMod from ${P('k08b-owned.ts')};`,
      `import * as purchaseMod from ${P('k08b-purchase.ts')};`,
      '// Reguły TEST: neutralne (K08C-Z5) — brak liczenia; produkcja/kontekst = puste obiekty.',
      // K08C-MUT r1: getProd reads (globalThis).__K08C_PROD (recruitment-queue scenario; empty by default, as before).
      // K08C-MUT r1: port of K01B rules (resource upkeep of buildings, used by sumOwnedBuildingsResourceUpkeep).
      // Test constant (wood 2/building), same for pin and port; no other methods = explicit error, not a silent value.
      'ustawRegulyKontrolera(new Proxy({ addResourceCosts: (t: any, a: any) => { for (const [k, v] of Object.entries(a)) t[k] = (t[k] ?? 0) + (v as number); }, buildingResourceUpkeep: () => ({ drewno: 2 }), stockResourceLabel: (k: string) => k } as any, { get: (t: any, k: any) => (typeof k === "string" ? (t[k] ?? (() => { throw new Error("K08C-MUT: no stub for rule " + k); })) : undefined) }) as any);',
      'export const NEUTRAL_RULES = new Proxy({} as Record<string, unknown>, { get: (_t, k) => (k === "getProd" ? () => (globalThis as any).__K08C_PROD ?? ({ rekrutacja: [], kolejka: [] }) : k === "productionCtxForCity" || k === "ownerSurowcePoolFor" ? () => ({}) : () => undefined) });',
      'export const cfgObj: Record<string, any> = { getBuiltBuildingIds: () => [], getCities: () => [], getProd: () => ({ rekrutacja: [], kolejka: [] }) };',
      'export const wiring = installK08cWiring({',
      '  rerender: () => undefined,',
      '  cfg: cfgObj as any,',
      '  engineSuwaakPracaBudynki: () => 60,',
      '  splitPraca: (praca: number) => ({ total: praca, doBudynkow: 0, doPuli: praca }),',
      '  computeView: () => null,',
      '  readPodzialHandlu: () => ({ procentNauka: 0, procentLuksus: 0 } as any),',
      '  isMeCity: (o: number) => o === 0,',
      '  adjustHandelSplit: (s: any) => s,',
      '  freshWealthState: () => ({ poziom: 0 }),',
      '  stockResourceLabel: (k: string) => k,',
      '  rules: NEUTRAL_RULES as any,',
      '} as any, {',
      // K08C-MUT r1: test rule services for the path „budynki wybudowane" (built>0). The SAME delegate is received by the pin (web code
      // via dep()) and the port, so the pin vs port comparison stays valid; the values are constant and deliberately non-zero (sums,
      // a group with an entry and an empty group). Without these services the K08C-Z5 stubs throw for non-empty input.
      '  groupBuiltBuildingIds: (built: any[]) => [{ grupa: "Gospodarka", ids: built.slice(0, 1) }, { grupa: "Wojsko", ids: [] }],',
      '  sumOwnedBuildingsUpkeep: (built: any[]) => built.length * 3,',
      '});',
      `export const depNames = ${JSON.stringify(['sumOwnedBuildingsUpkeep', 'groupBuiltBuildingIds', 'appendRecruitMilitaryResourceStrip', 'purchasableUnits', 'sortByUnitPowerDescending', 'getUnitDef', 'recruitPanelPurchasableUnits', 'empireRekruciTotal'])};`,
      'export const depsCallable = depNames.slice(0, 6).map((n) => { try { return typeof dep(n) === "function"; } catch { return false; } });',
      '// REPIN-UI-2-G r2: delegaty nowych nazw webu 86d510c66, których installK08cWiring (controller, poza allowlistą UI-2-G) jeszcze nie dostarcza → luka K09C (P5-REPIN-UI-2 §7).',
      'export const wiringGap = depNames.slice(6).filter((n) => { try { dep(n); return false; } catch { return true; } });',
      '// Atrapy TESTOWE dla luki (ta sama wartość po obu stronach): lista jednostek pusta, pula rekrutów 71717 (→ "71,7k").',
      // K08C-MUT r1: remaining K06B delegates (built-building row, k06b-kolejki) — LOUD stubs (they throw when
      // called), and only the listed ones have a neutral implementation (identical for pin and port). Missing stub = harness error.
      'const K06B_MISSING = K06B_FN_NAMES.filter((n) => { try { dep(n); return false; } catch { return true; } });',
      'setK06bDeps(Object.fromEntries(K06B_MISSING.map((n) => [n, (...a: any[]) => { throw new Error("K08C-MUT: brak atrapy K06B " + n); }])) as any);',
      'setK06bDeps({',
      '  appendBuildingInlineIcon: () => undefined,',
      '  attachHoverDetail: attachHoverDetailReal,',
      // Building row (k06b-kolejki) — test stubs with constant values (pin and port get the same):
      '  filterRuntimeActiveBuiltIds: (ids: string[]) => ids,',
      '  loadSpichlerzDrainParams: () => ({}),',
      '  resolveOwnedBuildingInactiveStatus: () => ({ inactive: false, tooltip: "" }),',
      '  buildingOwnedLevel: () => 1,',
      '  buildingUpkeepDisplay: () => ({ gold: 0, resources: {} }),',
      '  formatBuildingUpkeepRowHtml: () => "<span class=\\"upk-stub\\">upk</span>",',
      '  buildingOwnedBonusCompactHtml: () => "",',
      '  buildingConverterProductionDisplay: () => null,',
      '  buildBuildingDetailCard: (def: any) => { const d = (globalThis as any).document.createElement("div"); d.className = "bld-detail-stub"; d.textContent = "detail:" + def.id; return d; },',
      '  showHoverDetailNow: showHoverDetailNowReal,',
      '  attachInteractiveDetail: attachInteractiveDetailReal,',
      '});',
      'setK06bDeps({ recruitPanelPurchasableUnits: () => (globalThis as any).__K08C_UNITS ?? [], empireRekruciTotal: () => 71717 });',
      'export const setDeps = setK06bDeps;',
      'export const setDocks = setHoverDetailDocksReal;',
      'export const pin = pinMod;',
      'export const port = { renderBuildingsOwned: ownedMod.renderBuildingsOwned, renderBuildingsOwnedRightPanel: ownedMod.renderBuildingsOwnedRightPanel, renderPurchasableUnits: purchaseMod.renderPurchasableUnits };',
      '',
    ].join('\n'),
  );
  const out = join(TMP, 'bundle.mjs');
  await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    outfile: out,
    logLevel: 'silent',
    plugins: [i18nPlugin,
      {
        name: 'raw-and-glob',
        setup(b) {
          b.onResolve({ filter: /\?raw$/ }, (a) => ({
            path: resolve(dirname(a.importer), a.path.replace(/\?raw$/, '')),
            namespace: 'raw',
          }));
          b.onLoad({ filter: /.*/, namespace: 'raw' }, (a) => ({
            contents: `export default ${JSON.stringify(readFileSync(a.path, 'utf8'))};`,
            loader: 'js',
          }));
          // `import.meta.glob` (Vite) → atrapa pustego słownika; ta sama dla pinu i portu (granica: ikony z katalogu).
          b.onLoad({ filter: /\.ts$/ }, (a) => {
            if (!a.path.startsWith(join(V2_ROOT, 'src') + '/')) return undefined;
            const src = readFileSync(a.path, 'utf8');
            if (!src.includes('import.meta.glob(')) return undefined;
            // K08C-MUT r1: glob ikon marki (`brandAssets.ts`: './brand/**/*.svg', query ?raw) dostaje PRAWDZIWE pliki SVG
            // from the directory (as Vite does), not an empty dictionary — otherwise `cityPanelChipIcon` returns '' on both sides and the change
            // of the icon identifier is not visible in the HTML. Other globs: unchanged (empty dictionary).
            const brandDir = join(dirname(a.path), 'brand');
            const svgDict = {};
            if (a.path.endsWith(join('src', 'ui', 'icons', 'brandAssets.ts'))) {
              const walk = (dir, rel) => {
                for (const ent of readdirSync(dir, { withFileTypes: true })) {
                  if (ent.isDirectory()) walk(join(dir, ent.name), `${rel}${ent.name}/`);
                  else if (ent.name.endsWith('.svg')) svgDict[`./brand/${rel}${ent.name}`] = readFileSync(join(dir, ent.name), 'utf8');
                }
              };
              walk(brandDir, '');
            }
            const dictLit = JSON.stringify(svgDict);
            return {
              contents: src.split('import.meta.glob(').join(`((..._g: any[]) => (${dictLit} as Record<string, any>))(`),
              loader: 'ts',
            };
          });
        },
      },
    ],
  });

  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  const mod = await import(pathToFileURL(out).href);

  check('wiring.stubbed', 'installK08cWiring: atrapy regułowe (K08C-Z5)',
    JSON.stringify([...mod.wiring.stubbed].sort()) === JSON.stringify([
      // K08C-MUT r1: groupBuiltBuildingIds and sumOwnedBuildingsUpkeep supplied as test services, hence outside the stubs.
      'appendRecruitMilitaryResourceStrip', 'purchasableUnits', 'sortByUnitPowerDescending',
    ]));
  check('wiring.depsCallable', 'sześć delegatów K06B (k08b-deps) wywoływalnych po wiringu', mod.depsCallable.every(Boolean));
  check('wiring.gap', `luka wiringu K09C (nazwy webu bez delegatu w installK08cWiring): ${JSON.stringify(mod.wiringGap)}`, JSON.stringify(mod.wiringGap) === JSON.stringify(['recruitPanelPurchasableUnits', 'empireRekruciTotal']));

  const city = { id: 7, ownerId: 0, name: 'A', owner: 0 };
  const data = { buildings: [], units: [] };
  const mk = () => document.createElement('div');
  // K08C-MUT r1: game data with buildings (only for choosing the paths; grouping and sums go through the wiring test services),
  // rival city (isMeCity=false) and reset of global state between scenarios.
  const dataB = {
    buildings: [
      { id: 101, nazwa: 'Spichlerz', maksPoziom: 1, nazwyPoziomow: [], upgradeFrom: '' },
      { id: 102, nazwa: 'Cegielnia', maksPoziom: 1, nazwyPoziomow: [], upgradeFrom: '' },
    ],
    units: [],
  };
  const cityRival = { id: 8, ownerId: 1, name: 'B', owner: 1 };
  const builtSetup = () => { mod.cfgObj.getBuiltBuildingIds = () => [101, 102]; };
  const resetScenario = () => {
    mod.cfgObj.getBuiltBuildingIds = () => [];
    delete globalThis.__K08C_UNITS;
    delete globalThis.__K08C_PROD;
  };
  const scenarios = [
    ['owned.empty', (f, m) => f.renderBuildingsOwned(m, city, data), () => { mod.cfgObj.getBuiltBuildingIds = () => []; }],
    ['owned.compact', (f, m) => f.renderBuildingsOwned(m, city, data, { compact: true }), () => { mod.cfgObj.getBuiltBuildingIds = () => []; }],
    ['ownedRight.empty', (f, m) => f.renderBuildingsOwnedRightPanel(m, city, data), () => { mod.cfgObj.getBuiltBuildingIds = () => []; }],
    ['purchase.empty', (f, m) => f.renderPurchasableUnits(m, city, data), () => { mod.cfgObj.getBuiltBuildingIds = () => []; }],
    ['purchase.w4', (f, m) => f.renderPurchasableUnits(m, city, data, { w4: true }), () => { mod.cfgObj.getBuiltBuildingIds = () => []; }],
    // ─── K08C-MUT r1: scenarios closing the surviving mutants of the owned/purchase batch (k08b-owned/purchase) ───────────────────
    // Path `budynki wybudowane` (built>0): two ids, test grouping/sum services (wiring.services), game data with buildings.
    ['owned.built', (f, m) => f.renderBuildingsOwned(m, city, dataB), builtSetup],
    ['owned.builtCompact', (f, m) => f.renderBuildingsOwned(m, city, dataB, { compact: true }), builtSetup],
    ['owned.builtFill', (f, m) => f.renderBuildingsOwned(m, city, dataB, { scrollFill: true }), builtSetup],
    ['owned.builtVisible', (f, m) => f.renderBuildingsOwned(m, city, dataB, { visibleRows: 3 }), builtSetup],
    // else branch (data=null): four placeholder rows „spichlerz/cegielnia/…" (only !compact).
    ['owned.noData', (f, m) => f.renderBuildingsOwned(m, city, null), builtSetup],
    // Right card: mounted in .civ-ux-right (detailSide 'right').
    ['ownedRight.built', (f, m) => f.renderBuildingsOwnedRightPanel(m, city, dataB), builtSetup],
    ['purchase.noData', (f, m) => f.renderPurchasableUnits(m, city, null), () => {}],
    ['purchase.noDataW4', (f, m) => f.renderPurchasableUnits(m, city, null, { w4: true }), () => {}],
    // Rival city (ownerId 1): branch `niedostępny zakup`.
    ['purchase.rival', (f, m) => f.renderPurchasableUnits(m, cityRival, dataB), () => {}],
    // W4 with one unit and a recruitment queue: cls branches green/blue of the indicators.
    ['purchase.w4Units', (f, m) => f.renderPurchasableUnits(m, city, dataB, { w4: true }), () => {
      globalThis.__K08C_UNITS = [{ kind: 'jednostka', id: 'Wojownik', koszt: 10 }];
      globalThis.__K08C_PROD = { rekrutacja: [{ id: 'Wojownik' }], kolejka: [] };
      mod.setDeps({ appendRecruitMilitaryResourceStrip: () => undefined, findUnitDef: () => undefined });
    }],
  ];
  for (const [id, call, setup2] of scenarios) {
    const fn = id.startsWith('purchase') ? 'renderPurchasableUnits' : id.startsWith('ownedRight') ? 'renderBuildingsOwnedRightPanel' : 'renderBuildingsOwned';
    resetScenario();
    setup2();
    const pinMount = mk();
    let pinErr = null;
    try { call(mod.pin, pinMount); } catch (e) { pinErr = String(e); }
    setup2();
    const portMount = mk();
    let portErr = null;
    try { call(mod.port, portMount); } catch (e) { portErr = String(e); }
    check(`exec.${id}`, `pin-exec vs port (${fn}): outerHTML ${pinMount.innerHTML.length} znaków, wyjątek pin=${pinErr} port=${portErr}`,
      pinErr === null && portErr === null && portMount.innerHTML === pinMount.innerHTML);
    // R7: klasy montażu (kontener, nie jego dzieci) — porównywane osobno; zabija mutant k08b-owned.ts:34 (classList.add na montażu).
    check(`exec.${id}.mountClass`, `${id}: klasy kontenera montażu pin vs port (classList)`,
      pinMount.className === portMount.className);
    check(`exec.${id}.nonEmpty`, `${id}: montaż niepusty`, pinMount.innerHTML.length > 0);
  }
  // K08C-MUT r1: detail cards (hover → dock in body, delay 220–260 ms), pin vs port. Dock built lazily.
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // The floating preview (hoverDetailDock.floatEl) is created once and attached to body; we do not clear body (that would detach it),
  // only its content before each hover — an empty result = the card did not show (an error, not a match).
  const hoverTip = () => document.getElementById('civ-hover-detail-float');
  // Fixed docks (left/right): card side = the dock that receives the content (detailSide/sideHint observable in the HTML).
  const dockL = document.createElement('div');
  const dockR = document.createElement('div');
  document.body.appendChild(dockL);
  document.body.appendChild(dockR);
  const hoverSnap = async (anchor) => {
    mod.setDocks({ left: dockL, right: dockR });
    if (hoverTip()) hoverTip().innerHTML = '';
    anchor.dispatchEvent(new dom.window.MouseEvent('mouseenter'));
    await sleep(350);
    const snap = [dockL.innerHTML, dockR.innerHTML, hoverTip()?.innerHTML ?? ''].join('|');
    anchor.dispatchEvent(new dom.window.MouseEvent('mouseleave'));
    await sleep(450);
    return snap;
  };
  const shown = (snap) => snap.replace(/\|/g, '').length > 0;
  resetScenario();
  builtSetup();
  // Mounted in the right column (.civ-ux-right): detailSide 'right' for building-row cards.
  const rightMount = () => { const w = document.createElement('div'); w.className = 'civ-ux-right'; const m = mk(); w.appendChild(m); return m; };
  const rp = rightMount(); mod.pin.renderBuildingsOwned(rp, city, dataB);
  const rt = rightMount(); mod.port.renderBuildingsOwned(rt, city, dataB);
  const rowP = rp.querySelector('.bld-owned-row'); const rowT = rt.querySelector('.bld-owned-row');
  const hovRowP = rowP ? await hoverSnap(rowP) : '';
  const hovRowT = rowT ? await hoverSnap(rowT) : '';
  if (process.env.K08C_DEBUG) console.log("DBG", JSON.stringify([hovRowP.split("|").map((x) => x.length), hovRowT.split("|").map((x) => x.length), hovRowP.split("|")[0].slice(-300), hovRowT.split("|")[1].slice(0, 300)]));
  check('hover.ownedRow.right', `building-row detail card in .civ-ux-right: pin vs port (${hovRowP.length} characters in the docks/preview)`, !!rowP && !!rowT && shown(hovRowP) && hovRowP === hovRowT);
  resetScenario();
  // Recruitment card in W4 without game data (!data branch of the detail card, k08b-purchase.ts:40-41).
  const wp = mk(); mod.pin.renderPurchasableUnits(wp, city, null, { w4: true });
  const wt = mk(); mod.port.renderPurchasableUnits(wt, city, null, { w4: true });
  const infoP = wp.querySelector('.civ-w4-panel-detail'); const infoT = wt.querySelector('.civ-w4-panel-detail');
  const hovInfoP = infoP ? await hoverSnap(infoP) : '';
  const hovInfoT = infoT ? await hoverSnap(infoT) : '';
  check('hover.purchaseInfo.noData', `Recruitment card (W4, data=null): pin vs port (${hovInfoP.length} characters in the docks/preview)`, !!infoP && !!infoT && shown(hovInfoP) && hovInfoP === hovInfoT);
  resetScenario();

  // Kotwice treści (wykonane z pinu): pusty stan listy budynków i listy jednostek.
  mod.cfgObj.getBuiltBuildingIds = () => [];
  const emptyOwned = mk();
  mod.pin.renderBuildingsOwned(emptyOwned, city, data);
  check('exec.anchor.ownedEmpty', 'pusta lista budynków: tekst pinu obecny w montażu', emptyOwned.innerHTML.length > 0);
  const emptyBuy = mk();
  mod.pin.renderPurchasableUnits(emptyBuy, city, data);
  check('exec.anchor.purchaseEmpty', 'pusty stan rekrutacji (pin: "brak jednostek do kupienia")', emptyBuy.textContent.includes('brak jednostek do kupienia'));
  // REPIN-UI-2-G r2: web 86d510c66 — pula rekrutów imperium jedną linią nad listą, skrót R-WEB-HUD-NUMBER-ABBREV-Q1.
  globalThis.__K08C_UNITS = [{ kind: 'jednostka', id: 'Wojownik', koszt: 10 }];
  // Scenariusz 1 jednostki: atrapy TESTOWE (te same po obu stronach) zamiast atrap K08C-Z5, które rzucają dla wejścia niepustego.
  mod.setDeps({ appendRecruitMilitaryResourceStrip: () => undefined, findUnitDef: () => undefined });
  const buyPin = mk(); const buyPort = mk(); let buyErr = null;
  try { mod.pin.renderPurchasableUnits(buyPin, city, data); mod.port.renderPurchasableUnits(buyPort, city, data); } catch (e) { buyErr = String(e); }
  globalThis.__K08C_UNITS = undefined;
  check('exec.purchase.oneUnit', `pin-exec vs port z 1 jednostką (pula rekrutów): wyjątek=${buyErr}`, buyErr === null && buyPin.innerHTML === buyPort.innerHTML && buyPin.innerHTML.length > 0);
  const pool = buyPin.querySelector('.unit-recruit-pool');
  check('exec.anchor.recruitPool', 'pula rekrutów: dataset 71717, <b>71,7k</b>, aria-label pełna wartość', !!pool && pool.dataset.available === '71717' && pool.querySelector('b')?.textContent === '71,7k' && (pool.getAttribute('aria-label') ?? '').includes('71'));

  const fails = results.filter((r) => !r.ok);
  for (const r of results) console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.id} | ${r.pin}`);
  console.log(`\nk08c-owned-purchase-pin: ${results.length - fails.length}/${results.length} zgodnych`);
  exitCode = fails.length === 0 ? 0 : 1;
} catch (e) {
  console.error('BLAD-HARNESU:', e && e.stack ? e.stack : e);
  exitCode = 2;
} finally {
  rmSync(TMP, { recursive: true, force: true });
}
process.exit(exitCode);
