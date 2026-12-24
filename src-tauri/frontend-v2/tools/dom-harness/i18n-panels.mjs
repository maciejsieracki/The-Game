#!/usr/bin/env node
/**
 * i18n-panels.mjs — harness `harness:i18n` (R-CLAUDE-D5-I18N-TEST-PL-EN-20261223).
 *
 * Przełącza język PL → EN → PL na PRAWDZIWYCH modułach paneli (`i18n-panels-entry.ts`, bez kopii),
 * w jsdom (nie w natywnym Tauri ani w przeglądarce — wygląd nie jest przedmiotem). Sprawdza:
 *   K2  zero `[klucz]` i zero „missing key” z translatora, zero surowych id w DOM; teksty Fluent się zmieniają;
 *       PL → EN → PL wraca do tych samych tekstów;
 *   K3  każdy tekst polski widoczny w EN musi być na liście wyjątków (`i18n-panels.exceptions.json`
 *       z polem `reason`); wyjątek, który już nie pasuje, też czerwieni (lista nie rośnie ani nie gnije po cichu);
 *   K4  różnice kluczy pl/en wypisane (w tym data.ftl); klucz użyty w `src/` a nieobecny w en (lub pl, poza `data-*`) = czerwony.
 *       ZAKRES K4: tylko klucze LITERALNE (`t('k')`, `tryT('k')`, `tx('k')`, `i18nT('k')`); klucze dynamiczne
 *       (szablony z `${…}`, zmienne) NIE są sprawdzane.
 *   WIRING  „app odświeża” = wpięcia w tekście `src/main.ts` (tabela WIRING): sprawdzenie statyczne (odczyt źródła),
 *       NIE uruchomienie main.ts. Brak wpięcia dla sceny z `appWiring` = czerwony. Redraw modułu po zmianie języka
 *       odtwarza harness (jak wpięcie aplikacji), żeby zmierzyć teksty.
 *   K7  czas całego biegu ≤ 60 s (wall i CPU).
 *   K2 (ODSWIEZANIE-WIDOKOW) guard klasy N: SCENE_MOUNT = scena → moduł i symbole; gdy main.ts osiąga moduł i importuje
 *       symbol, a scena ma wyjątki „stale”, harness czerwieni (wyjątek wygasł: widok jest montowany).
 *       Jedyne odstępstwo: `importedNotShown` w pliku wyjątków — widok zaimportowany, ale nigdy niewywołany. Lista importerów
 *       musi być dokładna (nowy importer = czerwień), a brak wywołania dowodzi src/main.cityPanel.test.mjs na prawdziwym main.ts.
 *
 * Użycie (z katalogu `src-tauri/frontend-v2/`):
 *   node tools/dom-harness/i18n-panels.mjs [--root <katalog frontend-v2 z src/ i tools/dom-harness/>] [--niewykryte-lista]
 *   (`--niewykryte-lista` drukuje każdy niewykryty fragment pl; liczby z linii „detektor PL” są z `detectorCoverage()`.)
 * EXIT 0 ⇔ wszystkie asercje spełnione; 1 ⇔ ≥1 naruszenie; 2 ⇔ błąd harnessu.
 * `--root` służy wyłącznie mutacjom (`mutate-i18n-panels.mjs`): kopia drzewa z podmienionym kodem.
 */
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';
import { FluentResource } from '@fluent/bundle';
import { bundle } from './build.mjs';

const args = process.argv.slice(2);
const argOf = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const ROOT = resolve(argOf('--root') ?? fileURLToPath(new URL('../../', import.meta.url)));
const LOCALES = resolve(ROOT, '../../locales');
const EXCEPTIONS_FILE = fileURLToPath(new URL('./i18n-panels.exceptions.json', import.meta.url));
const ENTRY = join(ROOT, 'tools/dom-harness/i18n-panels-entry.ts');
const BUDGET_MS = 60_000;
const t0 = Date.now();
const cpu0 = process.cpuUsage();

const failures = [];
const notes = [];
const fail = (msg) => failures.push(msg);

// ─── słowniki Fluent (pl/en) ────────────────────────────────────────────────
function readCatalog(lang) {
  const dir = join(LOCALES, lang);
  const messages = new Map();
  for (const file of readdirSync(dir).filter((n) => n.endsWith('.ftl')).sort()) {
    const res = new FluentResource(readFileSync(join(dir, file), 'utf8'));
    // @fluent/bundle 0.19: wpis ma `id` (string) i `value` (wzorzec: tablica tekstów/placeholderów/select); termy mają `-`.
    for (const entry of res.body) {
      if (typeof entry.id === 'string' && !entry.id.startsWith('-') && entry.value != null) {
        messages.set(entry.id, { file, value: entry.value });
      }
    }
  }
  return messages;
}
/** Teksty wzorca (bez zmiennych): ciągi, `str` i warianty `select` — jak w i18n-visible-text.test.mjs. */
function patternText(pattern, out = []) {
  if (typeof pattern === 'string') out.push(pattern);
  else if (Array.isArray(pattern)) {
    for (const el of pattern) {
      if (typeof el === 'string') out.push(el);
      else if (el?.type === 'str') out.push(el.value);
      else if (el?.type === 'select') for (const v of el.variants) patternText(v.value, out);
    }
  }
  return out;
}
// Tokeny-identyfikatory (z myślnikiem/podkreśleniem, np. `P-PRACA-…`, `koszt_surowce`) są pomijane przy zbieraniu słów:
// inaczej polskie słowo w identyfikatorze EN maskuje prawdziwy polski tekst w katalogu pl (np. „Praca”, „Surowce”).
const IDENT_TOKEN = /[\p{L}\d]+(?:[-_][\p{L}\d]+)+/gu;
const wordsOf = (catalog) => {
  const words = new Set();
  for (const { value } of catalog.values()) {
    for (const s of patternText(value)) (s.replace(IDENT_TOKEN, ' ').toLowerCase().match(/\p{L}{3,}/gu) ?? []).forEach((w) => words.add(w));
  }
  return words;
};
const CAT = { pl: readCatalog('pl'), en: readCatalog('en') };
const EN_WORDS = wordsOf(CAT.en);
// Słowa polskie: występują w katalogu pl, nie występują w katalogu en (jak w i18n-visible-text.test.mjs).
// Wykrywanie jest ograniczone: polskie słowo, które w katalogu EN występuje jako zwykłe słowo, NIE jest flagowane
// (wtedy działa tylko diakrytyka, jeśli jest). Liczba niewykrytych fragmentów pl jest drukowana przez harness (linia „detektor PL”).
const PL_ONLY_WORDS = new Set([...wordsOf(CAT.pl)].filter((w) => !EN_WORDS.has(w)));
const MESSAGE_IDS = new Set([...CAT.pl.keys(), ...CAT.en.keys()].filter((id) => id.includes('-')));
const PL_DIACRITICS = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
const isPolish = (text) => PL_DIACRITICS.test(text)
  || (text.toLowerCase().match(/\p{L}{3,}/gu) ?? []).some((w) => PL_ONLY_WORDS.has(w));
const MISSING_MARK = /\[[a-z][a-z0-9]*(?:-[a-z0-9]+)+\]/;

/**
 * Pomiar pokrycia detektora polskiego tekstu (K3; raport rundy 2, pkt 4). Jedyna definicja liczb w raporcie —
 * powtarzalna: `npm run harness:i18n` drukuje linię „detektor PL”, a `--niewykryte-lista` listę niewykrytych.
 *   fragment = każdy niepusty (po trim) ciąg wzorca wartości wiadomości katalogu pl (`patternText`);
 *   bez słowa = fragment bez ciągu ≥3 liter (np. „→”, „12”, „%”) — detektor go nie ocenia, nie liczy się jako niewykryty;
 *   z słowem = fragment z ciągiem ≥3 liter; wykryty = `isPolish(fragment)`; niewykryty = pozostałe z słowem.
 * Pomijane: atrybuty Fluent (`.attr`) — tylko wartości wiadomości; tokeny-identyfikatory są pomijane wyłącznie
 * przy budowie słownika EN (`wordsOf`), nie przy ocenie fragmentu.
 */
function detectorCoverage() {
  const cov = { niepuste: 0, bezSlowa: 0, zeSlowem: 0, wykryte: 0, niewykryte: [] };
  for (const [id, { value }] of CAT.pl) {
    for (const raw of patternText(value)) {
      const frag = raw.trim();
      if (!frag) continue;
      cov.niepuste++;
      if (!/\p{L}{3,}/u.test(frag)) {
        cov.bezSlowa++;
        continue;
      }
      cov.zeSlowem++;
      if (isPolish(frag)) cov.wykryte++;
      else cov.niewykryte.push(`${id}: ${frag}`);
    }
  }
  return cov;
}

// ─── jsdom (jak run-level1a.mjs) ────────────────────────────────────────────
const jsdomErrors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', (e) => jsdomErrors.push(String(e?.message ?? e).split('\n')[0]));
const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {
  url: 'http://localhost/',
  pretendToBeVisual: true,
  virtualConsole: vc,
});
const W = dom.window;
for (const k of ['window', 'document', 'Node', 'NodeFilter', 'Element', 'HTMLElement', 'HTMLDivElement', 'HTMLButtonElement',
  'HTMLSpanElement', 'HTMLParagraphElement', 'HTMLSelectElement', 'HTMLOptionElement', 'HTMLDetailsElement', 'HTMLInputElement',
  'HTMLCanvasElement', 'HTMLImageElement', 'SVGElement', 'Text', 'Comment', 'DocumentFragment', 'Event', 'CustomEvent',
  'MouseEvent', 'KeyboardEvent', 'PointerEvent', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame',
  'localStorage', 'sessionStorage', 'location', 'DOMParser', 'MutationObserver']) {
  const v = k === 'window' ? W : W[k];
  if (v === undefined) continue;
  Object.defineProperty(globalThis, k, {
    value: typeof v === 'function' && k !== 'window' && /^[a-z]/.test(k) ? v.bind(W) : v,
    configurable: true,
    writable: true,
  });
}

// Ostrzeżenia translatora (`console.warn("[i18n] …")`) są błędem: brak klucza albo zepsuty plik ftl.
const i18nWarnings = [];
const realWarn = console.warn;
console.warn = (...a) => {
  const line = a.map(String).join(' ');
  if (line.includes('[i18n]')) i18nWarnings.push(line);
  else realWarn(...a);
};

// ─── tekst widoczny ─────────────────────────────────────────────────────────
const VISIBLE_ATTRS = ['title', 'aria-label', 'placeholder'];
function snapshot(root) {
  const out = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.data.replace(/\s+/g, ' ').trim();
    if (text) out.push(text);
  }
  for (const el of [root, ...root.querySelectorAll('*')]) {
    for (const attr of VISIBLE_ATTRS) {
      const v = el.getAttribute(attr);
      if (v && v.trim()) out.push(`${attr}: ${v.replace(/\s+/g, ' ').trim()}`);
    }
  }
  return out;
}
const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// ─── wiring aplikacji: sprawdzenie TEKSTU src/main.ts (nie uruchomienie) ────
// Każde wpięcie to wzorzec, który musi występować w źródle. Zmiana/usunięcie wywołania w main.ts = czerwień.
const MAIN_SRC = readFileSync(join(ROOT, 'src/main.ts'), 'utf8');
const REFRESH_TRANSLATED = (MAIN_SRC.match(/const refreshTranslatedViews = \(\) => \{[\s\S]*?\n {2}\};/) ?? [''])[0];
const SESSION_REFRESH = (MAIN_SRC.match(/refreshSessionView = \(\) => \{[\s\S]*?\n {4}\};/) ?? [''])[0];
const WIRING = new Map([
  ['lang-subscribe', { what: 'main.ts: onLanguageChange(refreshTranslatedViews)', ok: /\bonLanguageChange\(refreshTranslatedViews\);/.test(MAIN_SRC) }],
  ['lang-start-switch', { what: 'refreshTranslatedViews -> startLanguageSwitch.refresh()', ok: /\bstartLanguageSwitch\.refresh\(\);/.test(REFRESH_TRANSLATED) }],
  ['lang-session-view', { what: 'refreshTranslatedViews -> refreshSessionView()', ok: /\brefreshSessionView\(\);/.test(REFRESH_TRANSLATED) }],
  ['session-settings-refresh', { what: 'refreshSessionView -> settingsPanel.refresh()', ok: /refreshSessionView = \(\) => \{\s*settingsPanel\.refresh\(\);/.test(MAIN_SRC) }],
  ['session-redraws', { what: 'refreshSessionView -> for (const draw of redraws) draw()', ok: /refreshSessionView = \(\) => \{[\s\S]*?for \(const draw of redraws\) draw\(\);/.test(MAIN_SRC) }],
  ['found-redraw', { what: 'renderFoundFirstCityPanel(..., registerRedraw) -> redraws', ok: /renderFoundFirstCityPanel\(document,[\s\S]*?registerRedraw: \(draw\) => \{ redraws\.push\(draw\); \},/.test(MAIN_SRC) }],
  ['focus-panels-redraw', { what: 'refreshSessionView -> keepViewState(lista armii, () => focusPanels.redraw()) (przewinięcie i fokus, ODSWIEZANIE-WIDOKOW K3)', ok: /keepViewState\(document\.querySelector<HTMLElement>\('\.civ-army-list-hud'\), \(\) => focusPanels\.redraw\(\)\);/.test(SESSION_REFRESH) }],
  ['rivals-redraw', { what: 'redraws.push(() => rivalsPanel.replaceWith(renderRivalsPanel(...)))', ok: /redraws\.push\(\(\) => \{\s*const next = renderRivalsPanel\(document, state, civColors, t, tryT\);/.test(MAIN_SRC) }],
  ['city-list-redraw', { what: 'refreshSessionView -> cityList.redraw() (lista miast, D2-67)', ok: /\bcityList\.redraw\(\);/.test(SESSION_REFRESH) }],
]);

// ─── wyjątki (jawna lista, z powodem) ───────────────────────────────────────
const exceptions = JSON.parse(readFileSync(EXCEPTIONS_FILE, 'utf8'));
const usedExceptions = new Set();
const exceptionFor = (kind, scene, text) => (exceptions[kind] ?? []).find((e) => e.scene === scene && e.text === text);
for (const kind of ['stale', 'untranslated']) {
  const keys = new Set();
  for (const e of exceptions[kind] ?? []) {
    if (typeof e.reason !== 'string' || e.reason.trim().length < 20) fail(`wyjątek ${kind}/${e.scene} „${e.text}”: brak uzasadnienia (reason)`);
    const key = `${e.scene}|${e.text}`;
    if (keys.has(key)) fail(`wyjątek ${kind}/${e.scene} „${e.text}” zdublowany w pliku wyjątków — usuń duplikat`);
    keys.add(key);
  }
}
// K3 (runda 3, zarzut 2): wyjątek „stale” dla sceny BEZ appWiring nie może przetrwać wpięcia odświeżania w main.ts.
// Probe = wzorzec wywołania modułu w jedynej funkcji odświeżającej teksty po zmianie języka w main.ts
// (`refreshTranslatedViews`). Gdy wzorzec tam występuje, a scena ma nadal wyjątki „stale”, harness jest czerwony:
// wyjątek wygasł, więc scena musi dostać appWiring (i przejść WIRING). Probe dormant: dziś żaden nie występuje.
// Ograniczenie: sprawdzana jest tylko funkcja main.ts; wpięcie w innym pliku (np. hud.ts) tego nie wykryje.
const STALE_REFRESH_PROBES = new Map([
  ['hud-bottom-bar', /\bbottomBar\w*\??\.update\(/],
  ['city-list', /\bcityList\w*\??\.(?:update|show)\(/],
  ['city-exit-footer', /\brenderCityExitFooter\(/],
  ['city-section-title', /\bappendSectionTitleWithDetails\(/],
  ['city-build-list', /\brenderBuildList\(/],
  ['city-build-list-rival', /\brenderBuildList\(/],
  ['new-game-flow', /\bshowNewGameFlow\(/],
]);
const staleSceneIds = new Set((exceptions.stale ?? []).map((e) => e.scene));
for (const [sceneId, probe] of STALE_REFRESH_PROBES) {
  if (staleSceneIds.has(sceneId) && probe.test(REFRESH_TRANSLATED)) {
    fail(`${sceneId}: main.ts odświeża moduł w refreshTranslatedViews, a wyjątki „stale” nadal istnieją — usuń wyjątki i ustaw appWiring (K3)`);
  }
}

// ─── K2 (R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW): guard klasy N ───────────────
// Scena klasy N = jej moduł nie jest montowany w aplikacji. Wyjątek „stale” dla N jest uzasadniony tylko dopóki
// main.ts nie importuje symbolu z tego modułu przez łańcuch osiągalny z main.ts. Mapa: scena → plik i symbole widoku.
const SCENE_MOUNT = {
  'hud-bottom-bar': { file: 'ui/bottomBarHud.ts', symbols: ['createBottomBarHud'] },
  'city-list': { file: 'ui/cityListHud.ts', symbols: ['createCityListHud'] },
  'city-exit-footer': { file: 'ui/cityPanel/k08b-rail.ts', symbols: ['renderCityExitFooter'] },
  'city-section-title': { file: 'ui/cityPanel/k08b-title.ts', symbols: ['appendSectionTitleWithDetails'] },
  'city-build-list': { file: 'ui/cityPanel/k06b-kolejki.ts', symbols: ['renderBuildList'] },
  'city-build-list-rival': { file: 'ui/cityPanel/k06b-kolejki.ts', symbols: ['renderBuildList'] },
  'diplomacy-placeholder': { file: 'ui/diplomacyPanel.ts', symbols: ['showDiplomacyPanel', 'updateDiplomacyPanel', 'hideDiplomacyPanel'] },
  'army-status-badges': { file: 'ui/sideListHud.css.ts', symbols: ['armyStatusBadge'] },
  'stock-resource-labels': { file: 'ui/cityPanel/k04-stock.ts', symbols: ['formatResourceUpkeepSummary'] },
  'stock-cost-chips': { file: 'ui/cityPanel/k04-stock.ts', symbols: ['buildingStockCostChipsHtml'] },
  'city-resource-strip': { file: 'ui/cityPanel/k04b-stock.ts', symbols: ['appendCityResourceStockStripK04b'] },
  'recruit-resource-strip': { file: 'ui/cityPanel/k04b-stock.ts', symbols: ['appendRecruitMilitaryResourceStripK04b'] },
  'queue-missing-stock-title': { file: 'ui/cityPanel/k04b-queue.ts', symbols: ['appendBuildActionButtonsK04b'] },
  'stock-resource-k05a': { file: 'ui/cityPanel/k05a-fundament.ts', symbols: ['setK05aFromDto', 'stockResourceLabel'] },
  'stock-resource-empire': { file: 'ui/empireDetailPanel.ts', symbols: ['renderMassRecruitmentSection'] },
  'stock-resource-building-card': { file: 'ui/entityCards/buildingAdapter.ts', symbols: ['buildingAdapter'] },
};
const IMPORT_RE = /\bimport\s+(?:type\s+)?([^;'"]*?)\s*from\s*['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const SIDE_IMPORT_RE = /(?:^|[\s;])import\s*['"]([^'"]+)['"]/g;
/** Plik źródłowy z importu względnego (`./x`, `../x`) albo null (pakiet zewnętrzny). */
function resolveImport(fromFile, spec) {
  if (!spec.startsWith('.')) return null;
  const base = resolve(dirname(fromFile), spec);
  for (const cand of [base, `${base}.ts`, `${base}.tsx`, `${base}.mjs`, `${base}.js`, join(base, 'index.ts')]) {
    if (existsSync(cand) && statSync(cand).isFile()) return cand;
  }
  return null;
}
/** Domknięcie importów od main.ts (statyczne i dynamiczne `import()`), jako zbiór ścieżek bezwzględnych. */
function importClosure(entryFile) {
  const seen = new Set([entryFile]);
  const queue = [entryFile];
  while (queue.length) {
    const file = queue.shift();
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(IMPORT_RE)) {
      const next = resolveImport(file, m[2] ?? m[3]);
      if (next && !seen.has(next)) { seen.add(next); queue.push(next); }
    }
    for (const m of text.matchAll(SIDE_IMPORT_RE)) {
      const next = resolveImport(file, m[1]);
      if (next && !seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return seen;
}
/** Czy plik `from` importuje z pliku `target` któryś z symboli (nazwany import, bez komentarzy). */
function importsSymbolsFrom(from, target, symbols) {
  const text = readFileSync(from, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const m of text.matchAll(IMPORT_RE)) {
    if (m[2] === undefined) continue;
    if (resolveImport(from, m[2]) !== target) continue;
    const names = m[1] ?? '';
    if (symbols.some((sym) => new RegExp(`\\b${sym}\\b`).test(names))) return true;
  }
  return false;
}
// Widok zaimportowany, ale niepokazywany: panel miasta wczytuje moduły portu, a sekcje rysuje cityPanelSections.ts.
const importedNotShown = new Map();
for (const e of exceptions.importedNotShown ?? []) {
  if (importedNotShown.has(e.scene)) fail(`importedNotShown/${e.scene}: wpis zdublowany`);
  importedNotShown.set(e.scene, e);
  const spec = SCENE_MOUNT[e.scene];
  if (!spec || spec.file !== e.file || !sameList([...spec.symbols], e.symbols ?? [])) {
    fail(`importedNotShown/${e.scene}: plik i symbole muszą być takie jak w SCENE_MOUNT (K2)`);
  }
  if (typeof e.reason !== 'string' || e.reason.trim().length < 20) fail(`importedNotShown/${e.scene}: brak uzasadnienia (reason)`);
  if (!staleSceneIds.has(e.scene)) fail(`importedNotShown/${e.scene}: scena nie ma wyjątków „stale” — usuń wpis`);
}
{
  const reachable = importClosure(join(ROOT, 'src/main.ts'));
  for (const [sceneId, spec] of Object.entries(SCENE_MOUNT)) {
    const target = join(ROOT, 'src', spec.file);
    if (!existsSync(target)) {
      fail(`${sceneId}: mapa montażu K2 wskazuje nieistniejący plik src/${spec.file}`);
      continue;
    }
    if (!staleSceneIds.has(sceneId)) continue;
    const importers = reachable.has(target)
      ? [...reachable].filter((f) => f !== target && importsSymbolsFrom(f, target, spec.symbols)).map((f) => relative(join(ROOT, 'src'), f).split('\\').join('/'))
      : [];
    const declared = importedNotShown.get(sceneId)?.importers ?? [];
    const undeclared = importers.filter((f) => !declared.includes(f));
    if (undeclared.length) {
      fail(`${sceneId}: main.ts osiąga src/${spec.file}, a symbol (${spec.symbols.join(', ')}) jest importowany w ${undeclared.map((f) => `src/${f}`).join(', ')} — widok jest montowany; usuń wyjątki „stale” i ustaw appWiring (K2)`);
    }
    for (const f of declared.filter((x) => !importers.includes(x))) {
      fail(`importedNotShown/${sceneId}: src/${f} nie importuje już symbolu (${spec.symbols.join(', ')}) w kodzie osiągalnym z main.ts — usuń go z listy (K2)`);
    }
  }
}

// ─── bieg scen ──────────────────────────────────────────────────────────────
const outdir = mkdtempSync(join(tmpdir(), 'i18n-panels-'));
let exitCode = 0;
try {
  await bundle([ENTRY], outdir, { language: 'pl' });
  // Jedno wejście = jeden plik wyjściowy (esbuild nazywa go `.js`); translator i sceny są w tym samym module.
  const outputs = readdirSync(outdir, { recursive: true }).map(String).filter((f) => f.endsWith('.js'));
  if (outputs.length !== 1) throw new Error(`oczekiwano 1 pliku wyjściowego, jest ${outputs.length}`);
  const { scenes, setLanguage, onLanguageChange } = await import(pathToFileURL(join(outdir, outputs[0])).href);

  const rows = [];
  for (const scene of scenes) {
    const before = failures.length;
    const warnStart = i18nWarnings.length;
    setLanguage('pl');
    const container = document.createElement('div');
    container.dataset.scene = scene.id;
    document.body.append(container);
    const m = scene.mount(document);
    if (!m.root.parentNode) container.append(m.root);
    // Wiring aplikacji: wyliczany ze źródła main.ts (tabela WIRING), nie z deklaracji sceny. Brak wpięcia = czerwień.
    const missingWiring = scene.appWiring.filter((id) => !WIRING.get(id)?.ok);
    if (missingWiring.length) {
      fail(`${scene.id}: brak wpięcia aplikacji w src/main.ts: ${missingWiring.map((id) => WIRING.get(id)?.what ?? `nieznane wpięcie ${id}`).join('; ')}`);
    }
    const wired = scene.appWiring.length > 0 && missingWiring.length === 0;
    const unsubscribe = wired ? onLanguageChange(() => m.redraw()) : () => {};

    const pl1 = snapshot(m.root);
    setLanguage('en');
    const en1 = snapshot(m.root); // po przełączeniu, BEZ odczytu modułu (tyle robi sama zmiana języka)
    m.redraw();
    const en2 = snapshot(m.root); // po ponownym odczycie tekstów przez moduł
    setLanguage('pl');
    m.redraw();
    const pl2 = snapshot(m.root);
    unsubscribe();
    // K6 (runda 3): asercja PL-bajt — fragment sprzed zmiany musi występować dosłownie przed przełączeniem i po powrocie na PL.
    for (const expected of scene.plExpect ?? []) {
      for (const [stage, list] of [['PL', pl1], ['PL po powrocie', pl2]]) {
        if (!list.some((text) => text.includes(expected))) fail(`${scene.id} (${stage}): PL-bajt — brak dosłownego fragmentu „${expected}”`);
      }
    }

    // K2: teksty Fluent faktycznie się zmieniają, a PL → EN → PL wraca do tych samych tekstów.
    const changed = en2.filter((text, i) => pl1[i] !== text).length;
    if (changed === 0) fail(`${scene.id}: po przełączeniu na EN żaden tekst się nie zmienił (K2)`);
    if (!sameList(pl1, pl2)) fail(`${scene.id}: PL → EN → PL nie wraca do tych samych tekstów (K2)`);

    // K3: polski tekst po samym przełączeniu. Dla scen odświeżanych przez aplikację błąd twardy;
    // dla scen bez odświeżenia tylko wpis w wyjątkach „stale” (z uzasadnieniem).
    const staleLeft = en1.filter((text) => isPolish(text));
    for (const text of staleLeft) {
      if (wired) {
        fail(`${scene.id}: aplikacja odświeża widok, a po EN nadal polski tekst „${text}” (przełącznik bez odświeżenia)`);
      } else if (exceptionFor('stale', scene.id, text)) {
        usedExceptions.add(`stale|${scene.id}|${text}`);
      } else {
        fail(`${scene.id}: polski tekst po EN bez odświeżenia i bez wyjątku: „${text}”`);
      }
    }
    // K3: polski tekst w EN po odczycie modułu = brak tłumaczenia albo tekst na sztywno.
    for (const text of en2.filter((x) => isPolish(x))) {
      if (exceptionFor('untranslated', scene.id, text)) usedExceptions.add(`untranslated|${scene.id}|${text}`);
      else fail(`${scene.id}: polski tekst w EN po odczycie modułu, bez wyjątku: „${text}”`);
    }
    // K6 (runda 3): asercja EN po odczycie modułu — dokładny węzeł tekstu (detektor PL pomija tokeny z myślnikiem; podciąg trafiłby w tytuł wiersza).
    for (const expected of scene.enExpect ?? []) {
      if (!en2.some((text) => text === expected)) fail(`${scene.id} (EN po odczycie): brak węzła tekstu „${expected}” (dokładne dopasowanie)`);
    }
    // K2: surowe id i znaczniki braku klucza na każdym etapie.
    for (const [stage, list] of [['PL', pl1], ['EN', en1], ['EN po odczycie', en2], ['PL po powrocie', pl2]]) {
      for (const text of list) {
        if (MISSING_MARK.test(text)) fail(`${scene.id} (${stage}): znacznik braku klucza w tekście „${text}”`);
        for (const tok of text.split(/[\s,;:()[\]{}"'«»]+/).map((x) => x.replace(/\.$/, ''))) {
          if (MESSAGE_IDS.has(tok)) fail(`${scene.id} (${stage}): surowy identyfikator „${tok}” w DOM`);
        }
      }
    }
    if (i18nWarnings.length > warnStart) {
      fail(`${scene.id}: ostrzeżenia translatora: ${i18nWarnings.slice(warnStart).join(' | ')}`);
    }
    if (typeof m.destroy === 'function') m.destroy();
    container.remove();
    rows.push({
      id: scene.id,
      group: scene.group,
      appRefresh: wired ? 'tak' : 'NIE',
      texts: pl1.length,
      changed,
      staleLeft: staleLeft.length,
      ok: failures.length === before,
    });
  }

  // Nieużywane wyjątki = czerwień (lista nie gnije po cichu).
  for (const kind of ['stale', 'untranslated']) {
    for (const e of exceptions[kind] ?? []) {
      if (!usedExceptions.has(`${kind}|${e.scene}|${e.text}`)) fail(`wyjątek ${kind}/${e.scene} „${e.text}” nie pasuje do żadnego tekstu — usuń go`);
    }
  }

  // ─── K2 (ODSWIEZANIE-WIDOKOW, wariant B): kreator otwarty PO zmianie języka ─────────────
  // Wywołanie showNewGameFlow jak w main.ts (startButton), a nie odczyt sceny. Dowodzi, że kreator pokazuje
  // nowy język przy każdym otwarciu; 8 wpisów „stale” kreatora (klasa R) dotyczy wyłącznie odczytu BEZ ponownego otwarcia.
  {
    const wizard = scenes.find((s) => s.id === 'new-game-flow');
    const warnStart = i18nWarnings.length;
    const before = failures.length;
    setLanguage('pl');
    const plFirst = wizard.mount(document);
    const plBefore = snapshot(plFirst.root);
    plFirst.destroy();
    setLanguage('en');
    const reopenEn = wizard.mount(document);
    const enAfterReopen = snapshot(reopenEn.root);
    reopenEn.destroy();
    setLanguage('pl');
    const reopenPl = wizard.mount(document);
    const plAfterReopen = snapshot(reopenPl.root);
    reopenPl.destroy();
    for (const text of enAfterReopen.filter((x) => isPolish(x))) {
      fail(`kreator ponownie otwarty w EN: polski tekst „${text}” (K2, wariant B)`);
    }
    const changed = enAfterReopen.filter((x, i) => plBefore[i] !== x).length;
    if (changed === 0) fail('kreator ponownie otwarty w EN: żaden tekst nie zmienił się względem PL (K2, wariant B)');
    if (!sameList(plBefore, plAfterReopen)) fail('kreator: PL → EN → PL (ponowne otwarcie) nie wraca do tych samych tekstów (K2, wariant B)');
    if (i18nWarnings.length > warnStart) fail(`kreator (ponowne otwarcie): ostrzeżenia translatora: ${i18nWarnings.slice(warnStart).join(' | ')}`);
    const reopenOk = failures.length === before;
    console.log(`kreator — ponowne otwarcie po zmianie języka: tekstów ${enAfterReopen.length}, zmienionych EN ${changed}, polskich po EN ${enAfterReopen.filter((x) => isPolish(x)).length}, PL wraca ${sameList(plBefore, plAfterReopen) ? 'TAK' : 'NIE'} (${reopenOk ? 'OK' : 'FAIL'})`);
  }

  // ─── K4: klucze pl/en i użycie w src/ ─────────────────────────────────────
  const onlyEn = [...CAT.en.keys()].filter((k) => !CAT.pl.has(k));
  const onlyPl = [...CAT.pl.keys()].filter((k) => !CAT.en.has(k));
  const byFile = (keys, cat) => keys.reduce((acc, k) => {
    const f = cat.get(k)?.file ?? '?';
    acc[f] = (acc[f] ?? 0) + 1;
    return acc;
  }, {});
  const usedKeys = scanUsedKeys(join(ROOT, 'src'));
  const missingEn = [...usedKeys.keys()].filter((k) => !CAT.en.has(k));
  const missingPl = [...usedKeys.keys()].filter((k) => !CAT.pl.has(k) && !k.startsWith('data-'));
  for (const k of missingEn) fail(`klucz używany w src/ (${usedKeys.get(k)}) nieobecny w locales/en: ${k}`);
  for (const k of missingPl) fail(`klucz używany w src/ (${usedKeys.get(k)}) nieobecny w locales/pl: ${k}`);

  // ─── raport ───────────────────────────────────────────────────────────────
  const wall = Date.now() - t0;
  const cpu = process.cpuUsage(cpu0);
  const cpuMs = Math.round((cpu.user + cpu.system) / 1000);
  if (wall > BUDGET_MS) fail(`czas harnessu ${wall} ms > ${BUDGET_MS} ms (K7)`);

  console.log('i18n-panels — PL ↔ EN na prawdziwych panelach (jsdom)');
  console.log(`ROOT: ${relative(process.cwd(), ROOT) || '.'}`);
  console.log('');
  console.log('scena                      | grupa              | app odświeża (wiring w main.ts, statycznie) | teksty | zmienione EN | PL po EN (bez odczytu) | wynik');
  for (const r of rows) {
    console.log(`${r.id.padEnd(26)} | ${r.group.padEnd(18)} | ${r.appRefresh.padEnd(43)} | ${String(r.texts).padStart(6)} | ${String(r.changed).padStart(12)} | ${String(r.staleLeft).padStart(22)} | ${r.ok ? 'OK' : 'FAIL'}`);
  }
  console.log(`wpięcia main.ts sprawdzone statycznie: ${[...WIRING].filter(([, w]) => w.ok).length}/${WIRING.size} (tekst źródła, nie runtime)`);
  console.log('');
  console.log(`wyjątki użyte: ${usedExceptions.size} (stale: ${exceptions.stale?.length ?? 0}, untranslated: ${exceptions.untranslated?.length ?? 0} zadeklarowane)`);
  console.log(`klucze: en=${CAT.en.size} pl=${CAT.pl.size}; tylko en=${onlyEn.length}, tylko pl=${onlyPl.length}`);
  console.log(`  tylko en wg pliku: ${JSON.stringify(byFile(onlyEn, CAT.en))}`);
  console.log(`  tylko pl wg pliku: ${JSON.stringify(byFile(onlyPl, CAT.pl))}`);
  console.log('  (locales/en/data.ftl: zamierzone — nagłówek pliku: „no pl/data.ftl”, PL pokazuje dane bez zmian)');
  console.log(`klucze użyte w src/ (tylko LITERALNE t/tryT/tx/i18nT; dynamiczne nie są sprawdzane): ${usedKeys.size}; brak w en: ${missingEn.length}; brak w pl (bez data-*): ${missingPl.length}`);
  const cov = detectorCoverage();
  console.log(`detektor PL (fragmenty katalogu pl, definicja: detectorCoverage()): niepuste=${cov.niepuste}; bez słowa ≥3 liter=${cov.bezSlowa}; z słowem=${cov.zeSlowem}; wykryte=${cov.wykryte}; niewykryte=${cov.niewykryte.length}`);
  if (args.includes('--niewykryte-lista')) for (const line of cov.niewykryte) console.log(`  niewykryte: ${line}`);
  console.log(`czas: wall ${wall} ms, CPU ${cpuMs} ms (budżet ${BUDGET_MS} ms)`);
  if (jsdomErrors.length) notes.push(`jsdom zgłosił ${jsdomErrors.length} błędów (np. ${jsdomErrors[0]})`);
  for (const n of notes) console.log(`uwaga: ${n}`);
  if (failures.length === 0) {
    console.log('\nWYNIK: PASS');
    exitCode = 0;
  } else {
    console.log(`\nWYNIK: FAIL (${failures.length})`);
    for (const f of failures) console.log(`  - ${f}`);
    exitCode = 1;
  }
} catch (error) {
  realWarn(`[i18n-panels] błąd harnessu: ${error?.stack ?? error}`);
  exitCode = 2;
} finally {
  rmSync(outdir, { recursive: true, force: true });
}
process.exitCode = exitCode;

// ─── pomocnicze ─────────────────────────────────────────────────────────────
/** Klucze użyte literalnie w `src/` (`t('k')`, `tryT('k')`, `tx('k')`, `i18nT('k')`). Testy pomijane. */
function scanUsedKeys(dir) {
  const used = new Map();
  const re = /\b(?:t|tryT|tx|i18nT)\(\s*(['"`])([a-z][a-z0-9-]*)\1/g;
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(name) && !/\.test\./.test(name)) {
        const text = readFileSync(p, 'utf8');
        for (const m of text.matchAll(re)) if (!used.has(m[2])) used.set(m[2], relative(dir, p));
      }
    }
  };
  walk(dir);
  return used;
}
