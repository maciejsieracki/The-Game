#!/usr/bin/env node
/**
 * run-newgame-rust-path.mjs — test DOM ścieżki Start Rust kreatora „Nowa gra” (R-CLAUDE-CIV1-UI-FIX-A-20261220).
 * Sprawdza, że `el(tag, cls, html)` dostaje argumenty we właściwej kolejności: tekst w `textContent`, klasa w `className`
 * (nie odwrotnie) w miejscach: sekcja ładowania, sekcja błędu odczytu (komunikat + „Ponów odczyt danych”/„Wróć”),
 * komunikaty kroku 5 (podgląd niedostępny, startNotice, startBlockedReason, przycisk startu) oraz notatka ustawienia
 * niedostępnego przy Starcie Rust (krok 4). Nie porównuje z pinem — tylko asercje (pin = źródło DTO jak w run-newgame.mjs).
 * Użycie: node tools/dom-harness/run-newgame-rust-path.mjs --pin-dir <PIN_DIR> [--json <plik>]
 * EXIT 0 ⇔ wszystkie asercje spełnione; 1 ⇔ ≥1 niespełniona; 2 ⇔ błąd harnessu.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';
import { FluentBundle, FluentResource } from '@fluent/bundle';
import { bundle } from './build.mjs';

const args = process.argv.slice(2);
const argOf = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const PIN_DIR = argOf('--pin-dir');
const JSON_OUT = argOf('--json');
if (!PIN_DIR) {
  console.error('Użycie: node tools/dom-harness/run-newgame-rust-path.mjs --pin-dir <katalog z gra/src i gra/data z edb8fb56>');
  process.exit(2);
}
const V2_ROOT = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const PIN_SRC = resolve(PIN_DIR, 'gra/src');
const PIN_DATA = resolve(PIN_DIR, 'gra/data');
// Missing inputs are a harness error (exit 2 with a clear message), never a silent pass or skip.
for (const [label, dir] of [['pin: gra/src', PIN_SRC], ['pin: gra/data', PIN_DATA]]) {
  if (!existsSync(dir)) {
    console.error(`run-newgame-rust-path: missing input ${label} (${dir}); pass --pin-dir with gra/src and gra/data from edb8fb56.`);
    process.exit(2);
  }
}
// Copy texts come from the Polish Fluent sources the port itself loads (locales/pl/*.ftl), not from literals.
const LOCALES_PL = resolve(V2_ROOT, '../../locales/pl');
if (!existsSync(LOCALES_PL)) {
  console.error(`run-newgame-rust-path: locales/pl directory not found (${LOCALES_PL}); the harness must run inside the repo tree.`);
  process.exit(2);
}
// Same formatter setup as src/i18n/core.ts (useIsolating: false), so placeholders carry no bidi marks.
const plBundle = new FluentBundle('pl', { useIsolating: false });
for (const f of readdirSync(LOCALES_PL).filter((n) => n.endsWith('.ftl')).sort()) {
  plBundle.addResource(new FluentResource(readFileSync(join(LOCALES_PL, f), 'utf8')));
}
/** Formats a locale message; a missing key returns a visible marker so the dependent assertion fails. */
const ftl = (key, vars) => {
  const msg = plBundle.getMessage(key);
  if (!msg || !msg.value) return `<brak klucza: ${key}>`;
  return plBundle.formatPattern(msg.value, vars);
};

const MODS = ['newGameFlow.ts'];
/** Moduły pinu używane przez harness jako „Rust”. */
const PIN_REF = ['data/loader.ts', 'map/newGameMapDefaults.ts', 'game/start-preview.ts', 'game/civ-matrix-semantic.ts', 'ui/uiParams.ts'];
const V2_CTRL = ['controller/staticCatalog.ts', 'controller/newGameQueries.ts'];

// ─── jsdom ───────────────────────────────────────────────────────────────────
const jsdomErrors = [];
const vc = new VirtualConsole();
let curCase = '';
vc.on('jsdomError', (e) => jsdomErrors.push(String(e?.message ?? e).split('\n')[0] + ' @' + curCase));
const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {
  url: 'http://localhost/',
  pretendToBeVisual: true,
  virtualConsole: vc,
});
const W = dom.window;
const GLOBALS = [
  'window', 'document', 'Node', 'Element', 'HTMLElement', 'HTMLDivElement', 'HTMLCanvasElement', 'HTMLButtonElement',
  'HTMLParagraphElement', 'HTMLPreElement', 'HTMLInputElement', 'HTMLSelectElement', 'HTMLTextAreaElement',
  'HTMLSpanElement', 'HTMLImageElement', 'HTMLVideoElement', 'HTMLMediaElement', 'HTMLAudioElement', 'Audio', 'Event',
  'MouseEvent', 'KeyboardEvent', 'CustomEvent', 'PointerEvent', 'WheelEvent', 'FocusEvent', 'getComputedStyle',
  'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'sessionStorage', 'location', 'DOMParser', 'SVGElement',
  'navigator', 'matchMedia', 'ResizeObserver', 'HTMLDetailsElement',
];
for (const k of GLOBALS) {
  const v = k === 'window' ? W : W[k];
  if (v === undefined) continue;
  Object.defineProperty(globalThis, k, { value: typeof v === 'function' && k !== 'window' && /^[a-z]/.test(k) ? v.bind(W) : v, configurable: true, writable: true });
}
W.Element.prototype.scrollIntoView = function scrollIntoView() {};
W.Element.prototype.scrollTo = function scrollTo() {};
W.HTMLMediaElement.prototype.play = function play() { return Promise.resolve(); };
W.HTMLMediaElement.prototype.pause = function pause() {};
W.HTMLMediaElement.prototype.load = function load() {};
// Pobieranie pliku (`perfReport.downloadTextFile`): klik w link = wpis do logu akcji (nazwa pliku + URL blob); sam węzeł
// `<a download>` usuwany od razu po kliku (moduł usuwa go timerem 200 ms — zależność od obciążenia pętli zdarzeń, nie
// od kodu; późniejsze `a.remove()` modułu = no-op po obu stronach).
let onDownload = () => {};
W.HTMLAnchorElement.prototype.click = function click() { if (this.hasAttribute('download')) { onDownload(this); this.remove(); } };
let blobSeq = 0;
URL.createObjectURL = () => `blob:harness/${++blobSeq}`;
URL.revokeObjectURL = () => {};
W.URL.createObjectURL = URL.createObjectURL;
W.URL.revokeObjectURL = URL.revokeObjectURL;
const FIXED = Date.UTC(2026, 9, 22, 10, 30, 15);
const RealDate = Date;
class FrozenDate extends RealDate {
  constructor(...a) { if (a.length === 0) super(FIXED); else super(...a); }
  static now() { return FIXED; }
}
globalThis.Date = FrozenDate;
W.Date = FrozenDate;
const origWarn = console.warn;
const origError = console.error;
const origLog = console.log;
const origInfo = console.info;
console.warn = () => {};
console.info = () => {};
const consoleErrors = [];
console.error = (...a) => { consoleErrors.push(a.map(String).join(' ').slice(0, 200)); };

const tmp = mkdtempSync(join(tmpdir(), 'civ1-ui-fix-a-'));
const pinOut = join(tmp, 'pin');
const v2Out = join(tmp, 'v2');
let exitCode = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = { cases: [], failures: [] };
try {
  await bundle(PIN_REF.map((m) => join(PIN_SRC, m)), pinOut, { urlAsHash: true });
  await bundle([...V2_CTRL.map((m) => join(V2_ROOT, 'src', m)), ...MODS.map((m) => join(V2_ROOT, 'src/ui', m)), join(V2_ROOT, 'src/i18n/index.ts')], v2Out, { urlAsHash: true });
  const imp = (base, rel) => import(pathToFileURL(join(base, rel.replace(/\.ts$/, '.js'))).href);
  const pin = {};
  for (const m of PIN_REF) pin[m] = await imp(pinOut, m);
  const json = (f) => JSON.parse(readFileSync(join(PIN_DATA, f), 'utf8'));
  const ND = pin['map/newGameMapDefaults.ts'];
  const SP = pin['game/start-preview.ts'];
  const CM = pin['game/civ-matrix-semantic.ts'];
  const pinData = pin['data/loader.ts'].loadGameData();

  // „Rust”: StaticCatalogDto (pola czytane przez kreator) z danych i stałych pinu.
  const catalog = {
    contentHash: 'harness-pin-edb8fb56',
    buildings: [], units: [], tech: { technologie: [] }, terrainImprovements: {}, wonders: { cuda: [] }, counters: {},
    civs: pinData.civs, cityNamesPools: pinData.cityNamesPools, powerParams: {},
    uiParams: json('ui-params.json'), wiki: { poradnik: [], encyklopedia: [] },
    constants: {
      newGameDefaultPlayerCivId: ND.DEFAULT_PLAYER_CIV_ID,
      newGameDefaultStartEpochId: ND.DEFAULT_START_EPOCH_ID,
      newGameDefaultRenderQuality: ND.DEFAULT_RENDER_QUALITY,
      maxTypyCywilizacjiMenu: ND.MAX_TYPY_CYWILIZACJI_MENU,
      landFractionPercentOpts: [...ND.LAND_FRACTION_PERCENT_OPTS],
    },
    labels: {}, unitCategory: {}, unitCategoryNameOnly: {}, techTerrainUnlockLabels: {},
  };
  // Transkrypcja pinu `newGameFlow.ts:509-521,580-582` (reguła dostępności cywilizacji w epoce startu).
  const START_EPOCH_ORDER = ['kamien', 'braz', 'zelazo'];
  const startEpochIndex = (id) => { const i = START_EPOCH_ORDER.indexOf(id); return i >= 0 ? i : START_EPOCH_ORDER.length; };
  const civMinStartEpochIndex = (ep) => (ep.length === 0 ? 0 : Math.min(...ep.map(startEpochIndex)));
  const queryLog = [];
  const q = (name, fn) => (...a) => { queryLog.push(name); return fn(...a); };
  const provider = {
    miastaPanstwaMenuForMapLabel: q('miastaPanstwaMenuForMapLabel', (l) => ND.miastaPanstwaMenuForMapLabel(l)),
    civTypesMenuForMapLabel: q('civTypesMenuForMapLabel', (l, e, r) => ND.civTypesMenuForMapLabel(l, e, r)),
    defaultMiastaPanstwaFromMapLabel: q('defaultMiastaPanstwaFromMapLabel', (l) => ND.defaultMiastaPanstwaFromMapLabel(l)),
    defaultCivTypesFromMapLabel: q('defaultCivTypesFromMapLabel', (l, e, r) => ND.defaultCivTypesFromMapLabel(l, e, r)),
    maxCivTypesForStartEpoch: q('maxCivTypesForStartEpoch', (e, r) => ND.maxCivTypesForStartEpoch(e, r)),
    clampMiastaPanstwaCount: q('clampMiastaPanstwaCount', (n) => ND.clampMiastaPanstwaCount(n)),
    typSwiataFromMenuLabel: q('typSwiataFromMenuLabel', (l) => ND.typSwiataFromMenuLabel(l)),
    defaultLandFractionPercentForTyp: q('defaultLandFractionPercentForTyp', (t) => ND.defaultLandFractionPercentForTyp(t)),
    worldGenerationPresetFromLabels: q('worldGenerationPresetFromLabels', (x) => ND.worldGenerationPresetFromLabels(x)),
    buildStartPreview: q('buildStartPreview', (input) => {
      const p = SP.buildStartPreview(input);
      return { ...p, summaryRows: SP.startPreviewSummaryRows(p) };
    }),
    civMatrixProfile: q('civMatrixProfile', (civKey) => {
      const pr = CM.buildCivMatrixSemanticProfile(civKey);
      return {
        civilizationId: pr.civilizationId, civilizationName: pr.civilizationName, parameterCount: pr.parameterCount,
        activeCount: pr.activeCount, inactiveCount: pr.inactiveCount, blockedReasonPl: pr.blockedReasonPl,
        cells: pr.cells.map((c) => ({
          paramLabel: CM.civMatrixParameterLabelPl(c.parameterId),
          formatted: CM.civMatrixFormattedValue(c.rawValue, c.unit),
          baselineFormatted: CM.civMatrixFormattedValue(c.baselineValue, c.unit),
          intensity: c.signedIntensity,
          intensityLabel: CM.civMatrixIntensityLabel(c.signedIntensity),
          visibleByDefault: CM.statusAllowsDefaultVisibility(c.consumerStatus),
          parameterId: c.parameterId, domain: c.domain, consumerStatus: c.consumerStatus, statusLabelPl: c.statusLabelPl,
          statusReasonPl: c.statusReasonPl, explanationPl: c.explanationPl, label: c.label, polarity: c.polarity,
        })),
      };
    }),
    civAvailableAtEpoch: q('civAvailableAtEpoch', (ep, epochId) => civMinStartEpochIndex(ep) <= startEpochIndex(epochId)),
  };
  const v2 = {};
  for (const m of V2_CTRL) v2[m] = await imp(v2Out, m);
  v2['controller/staticCatalog.ts'].installStaticCatalog(catalog);
  // Port texts come from locales/*.ftl; the pin is Polish, so the harness runs the port in PL.
  (await imp(v2Out, 'i18n/index.ts')).setLanguage('pl');
  const S = await imp(v2Out, 'ui/newGameFlow.ts');
  Math.random = () => 0.4242;

  const snap = (n) => n ? { tag: n.tagName.toLowerCase(), className: n.className, textContent: n.textContent, role: n.getAttribute('role'), type: n.type ?? null, disabled: n.disabled ?? null, children: n.children.length } : null;
  // kind: 'locale' = expected copy read from locales/pl (behavior under test, not wording);
  //       'brzmienie' = literal copy on purpose (a copy change must turn red for review);
  //       'dane' = expected value is the input passed in (no copy involved);
  //       'strukturalne' = classes, roles, types, counts, disabled state (no copy involved).
  const check = (name, cond, detail, kind = 'strukturalne') => { report.cases.push({ name, ok: !!cond, detail, kind }); if (!cond) report.failures.push(name); };
  const root = () => document.querySelector('.civ-newgame');
  // A missing element is a failed assertion (exit 1), not a harness crash: a broken step order or a removed control shows up as red.
  const click = async (sel) => {
    const e = document.querySelector('.civ-newgame ' + sel);
    if (!e) { check(`click: missing element ${sel}`, false, sel); return; }
    e.dispatchEvent(new W.MouseEvent('click', { bubbles: true })); await sleep(5);
  };
  const reset = () => { S.hideNewGameFlow(); localStorage.clear(); };

  // 1) sekcja ładowania (synchronicznie po show) + sekcja błędu odczytu (prepareQueries odrzuca = brak IPC Rust)
  reset();
  S.showNewGameFlow({ prepareQueries: () => Promise.reject(new Error('IPC Rust unavailable (test)')), onStart: () => {}, onCancel: () => { report.cancelled = true; } });
  const loading = snap(root().querySelector('section'));
  check('ładowanie: className=v2-new-game-loading', loading.className === 'v2-new-game-loading', loading);
  check('loading: text is non-empty and is not the class', loading.textContent === ftl('ng-loading'), loading, 'locale');
  await sleep(50);
  const fail = root().querySelector('section');
  const failSnap = snap(fail);
  const pEl = fail.querySelector('p');
  const btns = [...fail.querySelectorAll('button')].map(snap);
  report.errorSection = { section: failSnap, p: snap(pEl), buttons: btns };
  check('błąd: section.className=v2-new-game-query-error', failSnap.className === 'v2-new-game-query-error', failSnap);
  check('błąd: role=alert', failSnap.role === 'alert', failSnap);
  check('error: message in textContent', pEl.textContent === ftl('ng-load-error', { message: 'IPC Rust unavailable (test)' }), snap(pEl), 'locale');
  check('błąd: komunikat nie jest className', pEl.className === '', snap(pEl));
  check('błąd: dwa przyciski', btns.length === 2, btns);
  check('error: retry button text, type=button, class differs from text', btns[0].textContent === ftl('ng-retry') && btns[0].type === 'button' && btns[0].className === 'nb next', btns[0], 'locale');
  check('error: back button text, type=button, class differs from text', btns[1].textContent === ftl('ng-return') && btns[1].type === 'button' && btns[1].className === 'nb back', btns[1], 'locale');
  fail.querySelectorAll('button')[1].dispatchEvent(new W.MouseEvent('click', { bubbles: true }));
  check('błąd: „Wróć” wywołuje onCancel', report.cancelled === true);

  // 1b) komunikaty dynamiczne z `<`/`&` — dosłowny tekst, brak elementów potomnych (textContent, nie innerHTML)
  const MALICIOUS = '<b>x</b>&amp;';
  reset();
  S.showNewGameFlow({ prepareQueries: () => Promise.reject(new Error(MALICIOUS)), onStart: () => {}, onCancel: () => {} });
  await sleep(50);
  const xp = root().querySelector('section[role="alert"] > p');
  check('error message with HTML: literal textContent', xp.textContent === ftl('ng-load-error', { message: MALICIOUS }), snap(xp), 'locale');
  check('komunikat błędu z HTML: brak elementów potomnych', xp.children.length === 0 && root().querySelector('section[role="alert"] b') === null, xp.innerHTML);

  // 2) krok 4 z ustawieniem niedostępnym przy Starcie Rust + krok 5 z komunikatami
  reset();
  v2['controller/newGameQueries.ts'].installNewGameQueries(provider);
  const cfg = { data: pinData, prepareQueries: async () => provider, previewAvailable: false, startNotice: 'Uwaga <b>x</b>&amp; startNotice', startBlockedReason: 'Powod <b>x</b>&amp; blokady', onStart: () => { report.started = true; }, onCancel: () => {} };
  S.showNewGameFlow(cfg);
  await sleep(50);
  await click('.cta-hero'); await click('.nb.next'); await click('.nb.next');
  const notes = [...document.querySelectorAll('.civ-newgame p.v2-query-warning[role="note"]')].map(snap);
  report.unsupportedNotes = notes;
  // ustawienia nieobsługiwane mogą być w modalu zaawansowanych — otwórz, jeśli brak w głównej siatce
  let allNotes = notes;
  if (allNotes.length === 0) { await click('.btn-adv'); allNotes = [...document.querySelectorAll('.civ-newgame p.v2-query-warning[role="note"]')].map(snap); report.unsupportedNotes = allNotes; await click('.adv-close'); }
  // Wording check (brzmienie): literal on purpose. The disclaimer states a product limitation, so a copy change
  // in newgame.ftl must turn this case red and be reviewed, instead of being absorbed by a locale lookup.
  check('unsupported-setting note: class v2-query-warning + text', allNotes.length > 0 && allNotes.every((n) => n.className === 'v2-query-warning' && n.textContent.startsWith('Niedostępne w tej wersji: ')), allNotes, 'brzmienie');
  const disabledArrows = [...document.querySelectorAll('.civ-newgame .srow button.arr, .civ-newgame .adv-row button.arr')].filter((b) => b.disabled).length;
  report.disabledArrows = disabledArrows;
  check('strzałki niedostępnych ustawień disabled', disabledArrows > 0 || allNotes.length === 0, disabledArrows);
  // krok 5: seat2 przycisk lub „Rozpocznij grę”
  const nav = document.querySelector('.civ-newgame .nav .nb.next[data-seat-ready]');
  if (nav) { nav.dispatchEvent(new W.MouseEvent('click', { bubbles: true })); await sleep(20); }
  const warn = [...document.querySelectorAll('.civ-newgame p.v2-query-warning:not([role="note"])')].map(snap);
  const errP = snap(document.querySelector('.civ-newgame p.v2-query-error'));
  const startLabels = [ftl('ng-start-blocked'), ftl('ng-create-session')];
  const startBtn = [...document.querySelectorAll('.civ-newgame button')].find((b) => startLabels.some((l) => b.textContent.includes(l)));
  report.step5 = { warn, errP, startBtn: snap(startBtn) };
  // Wording check (brzmienie): literal on purpose, as for the unsupported-setting note above.
  check('step 5: preview-unavailable warning', warn.some((w) => w.className === 'v2-query-warning' && w.textContent === 'Podgląd startu niedostępny w tej wersji gry.'), warn, 'brzmienie');
  check('krok 5: startNotice jako tekst', warn.some((w) => w.className === 'v2-query-warning' && w.textContent === 'Uwaga <b>x</b>&amp; startNotice' && w.children === 0), warn, 'dane');
  check('step 5: startBlockedReason as text, role=alert', errP && errP.className === 'v2-query-error' && errP.textContent === 'Powod <b>x</b>&amp; blokady' && errP.children === 0 && errP.role === 'alert', errP, 'dane');
  check('krok 5: przycisk „Start zablokowany”, type=button, disabled, klasa ≠ tekst', startBtn && startBtn.textContent === ftl('ng-start-blocked') && startBtn.type === 'button' && startBtn.disabled === true && startBtn.className === 'nb next', snap(startBtn), 'locale');
  // 3) dane katalogu Rust z `<b>x</b>` (nazwa cywilizacji, wiersze podsumowania startu) — dosłowny tekst, nie HTML
  //    (R-CLAUDE-CIV1-UI-FIX-B: innerHTML w ścieżce Start Rust). Ścieżka tylko-asercje (bez porównania z pinem).
  const EVIL = '<b>x</b>';
  reset();
  const evilData = { ...pinData, civs: { ...pinData.civs, cywilizacje: pinData.civs.cywilizacje.map((c) => ({ ...c, ikonaId: c.ikonaId ?? c.Cywilizacja, Cywilizacja: EVIL + ' ' + c.Cywilizacja, 'Jednostka specjalna': EVIL + ' unit' })) } };
  const evilProvider = {
    ...provider,
    buildStartPreview: (input) => ({ ...provider.buildStartPreview(input), summaryRows: [['<i>K</i>', EVIL + '&amp;']] }),
  };
  v2['controller/newGameQueries.ts'].installNewGameQueries(evilProvider);
  S.showNewGameFlow({ data: evilData, prepareQueries: async () => evilProvider, onStart: () => {}, onCancel: () => {} });
  await sleep(50);
  await click('.cta-hero'); await click('.nb.next');
  const evilNames = [...document.querySelectorAll('.civ-newgame .card .cn')];
  check('kreator: nazwy cywilizacji obecne (krok 3)', evilNames.length > 0, evilNames.length);
  check('wizard: civ name with <b> is literal text, no <b> element', evilNames.every((n) => n.textContent.startsWith(EVIL) && n.querySelector('b') === null), evilNames.slice(0, 2).map((n) => n.innerHTML), 'dane');
  await click('.card');
  const dn = document.querySelector('.civ-newgame .dn');
  const su = document.querySelector('.civ-newgame .su .v');
  check('wizard: name in details panel (.dn) is literal', dn && dn.textContent.startsWith(EVIL) && dn.querySelector('b') === null, dn?.innerHTML, 'dane');
  check('wizard: special unit is literal', !su || (su.textContent.startsWith(EVIL) && su.querySelector('b') === null), su?.innerHTML, 'dane');
  await click('.nb.next'); await click('.nb.next');
  const prRows = [...document.querySelectorAll('.civ-newgame .gp .pr')];
  const evilRow = prRows.find((r) => r.querySelector('.k')?.textContent === '<i>K</i>');
  report.step5Rows = prRows.map((r) => r.innerHTML);
  check('summary: startPreview.summaryRows row is literal (key and value)', evilRow && evilRow.querySelector('.v').textContent === EVIL + '&amp;' && evilRow.querySelector('b, i') === null, evilRow?.innerHTML, 'dane');
  // Unblocked start (no startBlockedReason, preview available): the create button is enabled and reads its copy from
  // locales/pl. Added in R-CLAUDE-D5-HARNESS-RUST-PATH-CI so that a create button wrongly blocked on the normal path turns red.
  const createBtn = [...document.querySelectorAll('.civ-newgame button')].find((b) => b.textContent.includes(ftl('ng-create-session')));
  check('wizard: create-game button is enabled without a block', createBtn && createBtn.textContent === ftl('ng-create-session') && createBtn.type === 'button' && createBtn.disabled === false, snap(createBtn), 'locale');
  // 6) D4 wizard limits (ZADANIA item 28): Malenki, continents. The stand-in engine computes the menus from the table
  //    `rust-port/engine/data/new-game-limits.json` (generated from the measurement CSV); the expected values come from that table.
  const LIMITS = JSON.parse(readFileSync(join(V2_ROOT, '../../rust-port/engine/data/new-game-limits.json'), 'utf8'));
  const limitsSize = 'Malenki'; // i18n-allow: game data label of the map-size menu
  // World-type menu labels mapped to the measurement keys of new-game-limits.json (the two measured types).
  const WORLD_KEY = { Kontynenty: 'kontynenty', Wyspy: 'wyspy' }; // i18n-allow: game data labels (world type, measurement keys)
  const limitsRef = LIMITS.reference_menu_stone[limitsSize];
  const sortedOf = (vals) => [...vals].sort((a, b) => a - b);
  const keptOf = (vals, cap) => vals.filter((v, i) => i === 0 || cap === null || v <= cap);
  const highestOf = (opts, cap) => { const ok = opts.filter((v) => v <= cap); return ok.length > 0 ? Math.max(...ok) : opts[0]; };
  const underCapOf = (v, opts, cap) => (cap !== null && v > cap ? highestOf(opts, cap) : v);
  const limitsRule = (input) => {
    const land = Math.floor(Math.min(80, Math.max(20, input.landFractionPercent)) / 10) * 10;
    const row = LIMITS.table.find((r) => r.size === limitsSize && r.world_type === WORLD_KEY[input.worldTypeLabel] && r.land === land);
    const civT = sortedOf(limitsRef.civ);
    const csT = sortedOf(limitsRef.city_states);
    const civMax = row.civ_max;
    const civKept = keptOf(civT, civMax);
    const civDefault = underCapOf(civT[1], civKept, civMax);
    const civEffective = input.civTypesCount === undefined ? undefined : underCapOf(input.civTypesCount, civKept, civMax);
    const csMax = civEffective === undefined ? null : (row.city_states_max[String(civEffective)] ?? null);
    const csKept = keptOf(csT, csMax);
    const csDefault = underCapOf(csT[1], csKept, csMax);
    const limits = { measured: true, landFractionPercent: land };
    if (civMax !== null) limits.civTypesMax = civMax;
    if (csMax !== null) limits.cityStatesMax = csMax;
    if (civEffective !== undefined) limits.civTypesEffective = civEffective;
    limits.cityStatesEffective = underCapOf(input.cityStatesCountRaw, csKept, csMax);
    return { civKept, civDefault, csKept, csDefault, limits };
  };
  const limitedProvider = (input) => {
    if (input.mapSizeLabel !== limitsSize || !(input.worldTypeLabel in WORLD_KEY)) return provider;
    const r = limitsRule(input);
    const menu = (vals, def) => ({ opts: vals.map(String), descs: vals.map(() => ''), domyslny: vals.indexOf(def) });
    return {
      ...provider,
      civTypesMenuForMapLabel: () => menu(r.civKept, r.civDefault),
      defaultCivTypesFromMapLabel: () => r.civDefault,
      miastaPanstwaMenuForMapLabel: () => menu(r.csKept, r.csDefault),
      defaultMiastaPanstwaFromMapLabel: () => r.csDefault,
      newGameLimits: () => r.limits,
    };
  };
  reset();
  localStorage.setItem('civ-new-game-prefs-v1', JSON.stringify({ v: 1, settingLabels: { map_size: limitsSize, world_type: 'Kontynenty' }, settings: {}, advanced: { landFractionPercent: 30, landFractionCustom: true } })); // i18n-allow: game data labels (map size, world type)
  S.showNewGameFlow({ data: pinData, prepareQueries: async (input) => limitedProvider(input), previewAvailable: false, onStart: () => {}, onCancel: () => {} });
  await sleep(50);
  await click('.cta-hero'); await click('.nb.next'); await click('.nb.next');
  const uiRows = json('ui-params.json').nowa_gra.ustawienia;
  const labelOf = (key) => uiRows.find((s) => s.key === key).label;
  const landLabel = ftl('ng-land-share');
  const rowOf = (label) => [...document.querySelectorAll('.civ-newgame .srow')].find((r) => r.textContent.includes(label));
  const valueOfRow = (label) => rowOf(label)?.querySelector('.sv')?.textContent ?? null;
  const arrow = async (label, dir) => {
    const a = rowOf(label)?.querySelectorAll('.arr')[dir === 'right' ? 1 : 0];
    if (!a) { check(`limits: missing arrow in row ${label}`, false, label); return; }
    a.dispatchEvent(new W.MouseEvent('click', { bubbles: true })); await sleep(40);
  };
  // 30%: continents have no civilization cap, so 5 civilizations can be chosen; city-states follow the cap of 5 (4).
  for (let i = 0; i < 3 && valueOfRow(labelOf('civ_types_count')) !== '5'; i += 1) await arrow(labelOf('civ_types_count'), 'right');
  check('limits: Malenki continents 30%: 5 civilizations selectable', valueOfRow(labelOf('civ_types_count')) === '5', valueOfRow(labelOf('civ_types_count')));
  check('limits: Malenki continents 30%, 5 civilizations: city-states capped at 4 (table)', valueOfRow(labelOf('city_states_count')) === String(LIMITS.table.find((r) => r.size === limitsSize && r.world_type === 'kontynenty' && r.land === 30).city_states_max['5']), valueOfRow(labelOf('city_states_count'))); // i18n-allow: game data label (measurement key)
  // 20%: civ cap 4, so 5 is lowered to 3; city-states cap for 3 civilizations is 3. Changed on this step, not on next.
  const landBefore = valueOfRow(landLabel);
  await arrow(landLabel, 'right'); // the pinned web land options run from 80 down to 20: right = 20%
  await sleep(60);
  check('limits: land share after the change is 20%', (valueOfRow(landLabel) ?? '').includes('20'), valueOfRow(landLabel));
  check('limits: Malenki continents 20%: 5 civilizations lowered to 3 (table)', valueOfRow(labelOf('civ_types_count')) === '3', valueOfRow(labelOf('civ_types_count')));
  check('limits: Malenki continents 20%, 3 civilizations: city-states at 3 (table)', valueOfRow(labelOf('city_states_count')) === '3', valueOfRow(labelOf('city_states_count')));
  report.limitsScenario = { map: valueOfRow(labelOf('map_size')), world: valueOfRow(labelOf('world_type')), civ: valueOfRow(labelOf('civ_types_count')), cityStates: valueOfRow(labelOf('city_states_count')), land: valueOfRow(landLabel), landBefore, limitedQueries: queryLog.filter((n) => n === 'newGameLimits').length };
  // Malenki, wyspy (islands), 20%: the civilization cap is 4 (table civ_max), so 5 is not in the menu; the city-states
  // menu follows the cap of the chosen count (table city_states_max). The menus are read by walking each arrow to its
  // end, so the length and the values are those the wizard offers.
  reset();
  localStorage.setItem('civ-new-game-prefs-v1', JSON.stringify({ v: 1, settingLabels: { map_size: limitsSize, world_type: 'Wyspy' }, settings: {}, advanced: { landFractionPercent: 20, landFractionCustom: true } })); // i18n-allow: game data labels (map size, world type)
  S.showNewGameFlow({ data: pinData, prepareQueries: async (input) => limitedProvider(input), previewAvailable: false, onStart: () => {}, onCancel: () => {} });
  await sleep(50);
  await click('.cta-hero'); await click('.nb.next'); await click('.nb.next');
  // The arrows may wrap around, so each direction stops at the first value already seen (the menu's end or the start again).
  const walkMenu = async (label) => {
    const seen = new Set([valueOfRow(label)]);
    for (const dir of ['left', 'right']) {
      for (let i = 0; i < 8; i += 1) {
        await arrow(label, dir);
        const v = valueOfRow(label);
        if (seen.has(v)) break;
        seen.add(v);
      }
    }
    return [...seen].sort((a, b) => Number(a) - Number(b));
  };
  const islandRow = LIMITS.table.find((r) => r.size === limitsSize && r.world_type === 'wyspy' && r.land === 20); // i18n-allow: game data labels (measurement key)
  const civIslandLabel = labelOf('civ_types_count');
  const cityIslandLabel = labelOf('city_states_count');
  const civDefaultIsland = valueOfRow(civIslandLabel);
  const civMenuIsland = await walkMenu(civIslandLabel);
  for (let i = 0; i < 8 && valueOfRow(civIslandLabel) !== '3'; i += 1) await arrow(civIslandLabel, 'right'); // the city-states menu is read at 3 civilizations
  const civNowIsland = Number(valueOfRow(civIslandLabel));
  const civExpectedIsland = keptOf(sortedOf(limitsRef.civ), islandRow.civ_max).map(String);
  const cityExpectedIsland = keptOf(sortedOf(limitsRef.city_states), islandRow.city_states_max[String(civNowIsland)] ?? null).map(String);
  const cityMenuIsland = await walkMenu(cityIslandLabel);
  report.limitsIslands = { civDefault: civDefaultIsland, civMenu: civMenuIsland, civExpected: civExpectedIsland, cityMenu: cityMenuIsland, cityExpected: cityExpectedIsland, civNow: civNowIsland, land: valueOfRow(landLabel) };
  check('limits: Malenki islands 20%: default civilization is 3 (table)', civDefaultIsland === '3', civDefaultIsland, 'dane');
  check('limits: Malenki islands 20%: civilization menu is 2, 3 (table civ_max 4; 5 removed)', JSON.stringify(civMenuIsland) === JSON.stringify(civExpectedIsland), civMenuIsland, 'dane');
  check('limits: Malenki islands 20%: city-states menu follows the cap of the chosen count (table)', JSON.stringify(cityMenuIsland) === JSON.stringify(cityExpectedIsland), cityMenuIsland, 'dane');
  check('limits: Malenki islands 20%: land share is 20%', (valueOfRow(landLabel) ?? '').includes('20'), valueOfRow(landLabel));
  reset();
  report.jsdomErrors = jsdomErrors;
  if (report.failures.length) exitCode = 1;
} catch (e) {
  origError(e);
  exitCode = 2;
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(report, null, 1));
// Counts per expectation kind (see `check`): locale = copy read from locales/pl, brzmienie = literal copy on purpose.
const kindCounts = report.cases.reduce((acc, c) => ({ ...acc, [c.kind]: (acc[c.kind] ?? 0) + 1 }), {});
origLog(`run-newgame-rust-path: exit=${exitCode} przypadków=${report.cases.length} niespełnionych=${report.failures.length}${report.failures.length ? ' → ' + report.failures.join(' | ') : ''}`);
origLog(`run-newgame-rust-path: expectation kinds: ${Object.entries(kindCounts).map(([k, v]) => `${k}=${v}`).join(' ')}`);
process.exit(exitCode);
