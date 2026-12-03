'use strict';
/**
 * elimination-window-scroll-test.cjs — R-WEB-UI-ELIMINATION-WINDOW-FIXED-HEIGHT-SCROLL-Q1
 * (rozszerzony w R-WEB-ELIMINATION-SPECTACLE-VIEWPORT-SCROLL-Q1 o: zmianę rozmiaru okna przy
 * otwartym modalu, ponowne otwarcie, realistyczne etykiety surowców z data/resources.json oraz
 * modal „ELIMINACJA!” civElimNotice.ts).
 *
 * Real render (Chromium/Playwright) modali:
 *  - `showCityCaptureNotice` (wariant widowiskowy `spectacle` i bez spectacle),
 *  - `showCaptureReportNotice` (trwały raport z panelu Wydarzenia),
 *  - `showCivElimNotice` (karta „ELIMINACJA!” z panelu Wydarzenia, cen-card).
 * Dla każdego rozmiaru okna (1280x720, 1366x768, 1920x1080, 1000x560) sprawdza:
 *  - okno modala mieści się w widoku: top >= 0 i bottom <= innerHeight;
 *  - gdy treść jest dłuższa niż okno: scrollHeight > clientHeight, a po przewinięciu do dołu
 *    przycisk zamknięcia jest w całości w widoku;
 *  - zmiana rozmiaru okna przy otwartym modalu i ponowne otwarcie mieszczą się w widoku.
 *
 * GRANICA: harness renderuje modale bezpośrednio, bez uruchamiania gry (main.ts). Pomiar w pełnej
 * grze (zdobycie ostatniego miasta miasta-państwa, ustawienia na poziomie maksymalnym) NIE jest
 * tym testem — patrz raport Operatora, sekcja NIE_ZMIERZONO.
 *
 * Maksymalna zawartość bilansu (przyjęta jako „maksimum” w tym harnessie): wszystkie 15 surowców
 * z data/resources.json w sekcji „Pokaż wszystkie surowce” (raz jako łup, raz jako zapas miasta)
 * plus pozycje strat; wersja długa = 30 rozwijanych surowców.
 *
 * Usage (z gra/): node tools/elimination-window-scroll-test.cjs
 * Zrzuty PNG: katalog z env ELIM_SCROLL_OUT (domyślnie katalog tymczasowy systemu).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const GRA = path.resolve(__dirname, '..');
const esbuild = require(path.resolve(GRA, 'node_modules', 'esbuild'));

let chromium;
try {
  ({ chromium } = require(path.resolve(GRA, 'node_modules', 'playwright')));
} catch (_e) {
  console.error('[elimination-window-scroll] playwright missing — npm ci');
  process.exit(1);
}

// Ścieżkę przeglądarki można podać przez env ELIM_CHROME (nie zakładamy stałej lokalizacji).
const FALLBACK_CHROME = process.env.ELIM_CHROME || '/opt/pw-browsers/chromium';
const SYSTEM_CHROME = (require('./_chrome-path.cjs').resolveChromePath() || '/usr/bin/chromium');
const TMPDIR = fs.mkdtempSync(path.join(os.tmpdir(), 'elim-window-scroll-'));
const OUT = process.env.ELIM_SCROLL_OUT || TMPDIR;
fs.mkdirSync(OUT, { recursive: true });
const ENTRY = path.join(TMPDIR, 'entry.ts');
const BUNDLE = path.join(TMPDIR, 'bundle.js');

const SIZES = [[1280, 720], [1366, 768], [1920, 1080], [1000, 560]];
// Prawdziwe nazwy surowców z danych gry (nie syntetyczne „Surowiec N”).
const RESOURCE_NAMES = require(path.resolve(GRA, 'data', 'resources.json'))
  .map((r) => r['Surowiec']).filter(Boolean);

let pass = 0;
let fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; console.log('  PASS:', msg); }
  else { fail++; console.error('  FAIL:', msg); }
}

async function buildBundle() {
  fs.writeFileSync(ENTRY,
    "export * from '" + path.join(GRA, 'src/ui/eliminationSpectacle.ts') + "';\n"
    + "export { showCityCaptureNotice, showCaptureReportNotice, hideCityCaptureNotice } from '"
    + path.join(GRA, 'src/ui/cityCaptureNotice.ts') + "';\n"
    + "export { showCivElimNotice, hideCivElimNotice } from '"
    + path.join(GRA, 'src/ui/civElimNotice.ts') + "';\n", 'utf8');
  const stub = {
    name: 'stub-brand',
    setup(b) {
      b.onResolve({ filter: /icons\/brandAssets$/ }, () => ({ path: 'brand-stub', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
        contents: "export function brandIconSvg(){return '<svg></svg>';}", loader: 'ts',
      }));
    },
  };
  await esbuild.build({
    entryPoints: [ENTRY], bundle: true, platform: 'browser', format: 'iife', globalName: 'M',
    target: 'es2020', outfile: BUNDLE, absWorkingDir: GRA, logLevel: 'silent', plugins: [stub],
  });
  return fs.readFileSync(BUNDLE, 'utf8');
}

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true });
  } catch (_e) {
    try {
      return await chromium.launch({ headless: true, executablePath: SYSTEM_CHROME, args: ['--no-sandbox'] });
    } catch (_e2) {
      return await chromium.launch({ headless: true, executablePath: FALLBACK_CHROME, args: ['--no-sandbox'] });
    }
  }
}

/** Wiersze bilansu zdobycia: główne pozycje + surowce (rozwijane) z realnymi nazwami. */
function reportRows(long) {
  const rows = [
    { label: 'Przejęte miasto', value: 'Elefantyna', tone: 'info', group: 'przejete' },
    { label: 'Przejęte miasta zależne', value: 'Ur, Byblos, Sydon', tone: 'info', group: 'przejete' },
    { label: 'Ludność', value: '+12', tone: 'gain', group: 'lup' },
    { label: 'Złoto (skarbiec)', value: '+3 300', tone: 'gain', group: 'lup' },
    { label: 'Praca (pula)', value: '+85', tone: 'gain', group: 'lup' },
    { label: 'Punkty nauki', value: '+1 140', tone: 'gain', group: 'lup' },
    { label: 'Budynki', value: '+4', tone: 'gain', group: 'lup' },
    { label: 'Cuda świata', value: '+1', tone: 'gain', group: 'lup' },
    { label: 'Zniszczone budynki', value: '-2', tone: 'loss', group: 'strata' },
  ];
  RESOURCE_NAMES.forEach((name, i) => {
    rows.push({ label: name, value: '+' + (120 + i * 37), tone: 'gain', group: 'lup', collapsible: true });
  });
  if (long) {
    RESOURCE_NAMES.forEach((name, i) => {
      rows.push({ label: 'Zapas miasta: ' + name, value: '+' + (40 + i * 11), tone: 'gain', group: 'lup', collapsible: true });
    });
  }
  return rows;
}

const CIV_DETAILS_LONG = Array.from({ length: 25 }, (_v, i) =>
  'Przejęto miasto ' + (i + 1) + ' (ludność +4, złoto +120, zapasy: glina 30, ruda 12, drewno 40).').join(' ');
const CIV_DETAILS_SHORT = 'Wchłonięto 1 miasto-państwo.';

// Funkcja serializowana do przeglądarki: nie może używać zmiennych domknięcia (args przez parametr).
const measureImpl = ({ sel, btnSel }) => {
  const r = (e) => {
    if (!e) return null;
    const b = e.getBoundingClientRect();
    return { top: b.top, bottom: b.bottom, h: b.height };
  };
  const box = document.querySelector(sel);
  const btn = document.querySelector(btnSel);
  const ttl = document.querySelector('.elsp-ttl');
  return {
    ih: window.innerHeight,
    box: r(box),
    btn: r(btn),
    ttl: r(ttl),
    scrollH: box ? box.scrollHeight : 0,
    clientH: box ? box.clientHeight : 0,
    scrollTop: box ? box.scrollTop : 0,
    overflowY: box ? getComputedStyle(box).overflowY : null,
  };
};
const CITY = { sel: '.civ-ccn', btnSel: '[data-stay],[data-close]' };
const CEN = { sel: '.cen-card', btnSel: '[data-act="close"]' };

/** Otwiera modal zdobycia / raportu / eliminacji w bieżącej stronie (ta sama ścieżka co w teście). */
async function openModal(page, bundle, opts) {
  await page.evaluate(({ spectacle, rows, mode, details, civ }) => {
    const M = window.M;
    if (mode === 'civelim') {
      M.showCivElimNotice({ civLabel: 'Egipt', details, cause: 'podboj' });
      return;
    }
    const d = spectacle ? M.buildEliminationSpectacle({
      civLabel: 'Egipt',
      iconSvg: '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>',
      era: 2, fallTurn: 120, elimOwner: 1, captorOwner: 0, captorLabel: 'Ty', captorIsPlayer: true,
      chronicles: new Map(), currentCities: 3, currentPopulation: 40, wonders: 1, techs: 20,
      elimPower: 50, captorPower: 80, captorMaxCities: 9, rulerName: 'Ramzes', capitalName: 'Memfis',
    }) : undefined;
    if (mode === 'report') {
      M.showCaptureReportNotice({
        title: 'Miasto zdobyte', cityName: 'Elefantyna', rowsTitle: 'Bilans zdobycia',
        rows, spectacle: d,
      });
    } else {
      M.showCityCaptureNotice('Elefantyna', {
        eliminatedCivLabel: 'Egipt', reportRows: rows, spectacle: d,
      });
    }
  }, { spectacle: opts.spectacle, rows: reportRows(opts.long), mode: opts.mode || 'city',
    details: opts.details || '', civ: 'Egipt' });
  void bundle;
}

async function newPage(browser, bundle, w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent('<!doctype html><html><head><meta name="viewport" content="width=device-width"></head>'
    + '<body style="background:#345"></body></html>');
  await page.addScriptTag({ content: bundle });
  return page;
}

async function runCase(browser, bundle, label, w, h, opts) {
  const page = await newPage(browser, bundle, w, h);
  await openModal(page, bundle, opts);
  // Animacje wejścia (opacity/transform) mają się skończyć przed pomiarem.
  await page.waitForTimeout(800);
  if (opts.openMore) {
    await page.evaluate(() => { const d = document.querySelector('.civ-ccn-more'); if (d) d.open = true; });
    await page.waitForTimeout(100);
  }
  const m = await page.evaluate(measureImpl, CITY);
  const tag = label + ' ' + w + 'x' + h;
  console.log('[' + tag + ']', JSON.stringify(m));
  ok(m.box && m.box.top >= 0, tag + ': górna krawędź modala >= 0 (nagłówek nie przycięty)');
  ok(m.box && m.box.bottom <= m.ih + 0.5, tag + ': dolna krawędź modala <= innerHeight');
  ok(m.box && m.box.h <= m.ih, tag + ': wysokość modala <= wysokości widoku');
  if (opts.spectacle) {
    ok(m.ttl && m.ttl.top >= 0 && m.ttl.bottom <= m.ih, tag + ': nagłówek ELIMINACJA! w pełni widoczny');
  }
  const longContent = m.scrollH > m.clientH;
  ok(longContent, tag + ': treść dłuższa niż okno -> przewijanie włączone (overflow-y ' + m.overflowY + ')');
  // Przewiń do samego dołu wewnątrz okna i sprawdź, że przycisk zamknięcia jest dostępny.
  await page.evaluate(() => { const b = document.querySelector('.civ-ccn'); if (b) b.scrollTop = b.scrollHeight; });
  const end = await page.evaluate(measureImpl, CITY);
  ok(end.btn && end.btn.bottom <= end.ih + 0.5 && end.btn.top >= 0,
    tag + ': po przewinięciu do końca przycisk zamknięcia (Wróć na mapę / Zamknij) w widoku');
  if (opts.screenshot) {
    await page.evaluate(() => { const b = document.querySelector('.civ-ccn'); if (b) b.scrollTop = 0; });
    await page.screenshot({ path: path.join(OUT, opts.screenshot + '-' + w + 'x' + h + '.png') });
  }
  await page.close();
}

/** Zmiana rozmiaru okna przy otwartym modalu, potem zamknięcie i ponowne otwarcie w nowym rozmiarze. */
async function runResizeCase(browser, bundle, label, w1, h1, w2, h2) {
  const page = await newPage(browser, bundle, w1, h1);
  const opts = { spectacle: true, long: true, openMore: true, mode: 'city' };
  await openModal(page, bundle, opts);
  await page.waitForTimeout(800);
  await page.evaluate(() => { const d = document.querySelector('.civ-ccn-more'); if (d) d.open = true; });
  await page.setViewportSize({ width: w2, height: h2 });
  await page.waitForTimeout(400);
  const after = await page.evaluate(measureImpl, CITY);
  const tag = label + ' ' + w1 + 'x' + h1 + ' -> ' + w2 + 'x' + h2 + ' (otwarty)';
  console.log('[' + tag + ']', JSON.stringify(after));
  ok(after.box && after.box.top >= 0 && after.box.bottom <= after.ih + 0.5,
    tag + ': po zmianie rozmiaru modal w widoku (top >= 0, bottom <= innerHeight)');
  await page.evaluate(() => { const b = document.querySelector('.civ-ccn'); if (b) b.scrollTop = b.scrollHeight; });
  const endResized = await page.evaluate(measureImpl, CITY);
  ok(endResized.btn && endResized.btn.bottom <= endResized.ih + 0.5 && endResized.btn.top >= 0,
    tag + ': po zmianie rozmiaru przycisk zamknięcia osiągalny po przewinięciu');
  // Zamknij (przycisk „Wróć na mapę”) i otwórz ponownie w nowym rozmiarze.
  await page.click('[data-stay]');
  await page.waitForTimeout(100);
  await openModal(page, bundle, opts);
  await page.waitForTimeout(800);
  await page.evaluate(() => { const d = document.querySelector('.civ-ccn-more'); if (d) d.open = true; });
  const reopened = await page.evaluate(measureImpl, CITY);
  const tag2 = label + ' ponowne otwarcie ' + w2 + 'x' + h2;
  console.log('[' + tag2 + ']', JSON.stringify(reopened));
  ok(reopened.box && reopened.box.top >= 0 && reopened.box.bottom <= reopened.ih + 0.5,
    tag2 + ': modal w widoku po ponownym otwarciu');
  await page.evaluate(() => { const b = document.querySelector('.civ-ccn'); if (b) b.scrollTop = b.scrollHeight; });
  const endReopened = await page.evaluate(measureImpl, CITY);
  ok(endReopened.btn && endReopened.btn.bottom <= endReopened.ih + 0.5 && endReopened.btn.top >= 0,
    tag2 + ': przycisk zamknięcia osiągalny po przewinięciu');
  await page.close();
}

/** Modal „ELIMINACJA!” (civElimNotice.ts, karta .cen-card) — długie i krótkie szczegóły. */
async function runCivElimCase(browser, bundle, label, w, h, details) {
  const page = await newPage(browser, bundle, w, h);
  await openModal(page, bundle, { mode: 'civelim', details });
  await page.waitForTimeout(800);
  const m = await page.evaluate(measureImpl, CEN);
  const tag = label + ' ' + w + 'x' + h;
  console.log('[' + tag + ']', JSON.stringify(m));
  ok(m.box && m.box.top >= 0, tag + ': górna krawędź karty ELIMINACJA! >= 0');
  ok(m.box && m.box.bottom <= m.ih + 0.5, tag + ': dolna krawędź karty ELIMINACJA! <= innerHeight');
  ok(m.box && m.box.h <= m.ih, tag + ': wysokość karty <= wysokości widoku');
  // Gdy treść mieści się w widoku, przewijanie nie jest potrzebne; gdy nie mieści się — musi przewijać.
  const fitsWithoutScroll = m.scrollH <= m.clientH + 0.5;
  ok(fitsWithoutScroll || m.overflowY === 'auto',
    tag + ': treść mieści się bez przewijania albo karta przewija (overflow-y ' + m.overflowY + ', mieści się: ' + fitsWithoutScroll + ')');
  await page.evaluate(() => { const b = document.querySelector('.cen-card'); if (b) b.scrollTop = b.scrollHeight; });
  const end = await page.evaluate(measureImpl, CEN);
  ok(end.btn && end.btn.bottom <= end.ih + 0.5 && end.btn.top >= 0,
    tag + ': po przewinięciu przycisk OK w widoku');
  if (details.length > 200) {
    await page.evaluate(() => { const b = document.querySelector('.cen-card'); if (b) b.scrollTop = 0; });
    await page.screenshot({ path: path.join(OUT, 'after-civelim-long-' + w + 'x' + h + '.png') });
  }
  await page.close();
}

async function main() {
  console.log('elimination-window-scroll-test (R-WEB-UI-ELIMINATION-WINDOW-FIXED-HEIGHT-SCROLL-Q1 + R-WEB-ELIMINATION-SPECTACLE-VIEWPORT-SCROLL-Q1)\n');
  const bundle = await buildBundle();
  const browser = await launchBrowser();
  try {
    console.log('[1] wariant widowiskowy (spectacle), treść długa, rozwinięty „Pokaż wszystkie surowce”');
    for (const [w, h] of SIZES) {
      await runCase(browser, bundle, 'spectacle', w, h,
        { spectacle: true, long: true, openMore: true, screenshot: 'after-spectacle-long' });
    }
    console.log('\n[2] wariant bez spectacle (bilans zdobycia z wierszami), treść długa');
    for (const [w, h] of SIZES) {
      await runCase(browser, bundle, 'nospec', w, h,
        { spectacle: false, long: true, openMore: true, screenshot: 'after-nospec-long' });
    }
    console.log('\n[3] trwały raport zdobycia (showCaptureReportNotice, panel Wydarzenia): wariant widowiskowy i bez spectacle');
    for (const [w, h] of SIZES) {
      await runCase(browser, bundle, 'report-spectacle', w, h,
        { spectacle: true, long: true, openMore: true, mode: 'report', screenshot: 'after-report-spectacle-long' });
      await runCase(browser, bundle, 'report-nospec', w, h,
        { spectacle: false, long: true, openMore: true, mode: 'report' });
    }
    console.log('\n[4] zmiana rozmiaru okna przy otwartym modalu (spectacle, długa treść) i ponowne otwarcie');
    await runResizeCase(browser, bundle, 'spectacle', 1280, 720, 1000, 560);
    await runResizeCase(browser, bundle, 'spectacle', 1920, 1080, 1366, 768);
    console.log('\n[5] modal ELIMINACJA! (civElimNotice, karta .cen-card) — długie i krótkie szczegóły');
    for (const [w, h] of SIZES) {
      await runCivElimCase(browser, bundle, 'civelim-long', w, h, CIV_DETAILS_LONG);
      await runCivElimCase(browser, bundle, 'civelim-short', w, h, CIV_DETAILS_SHORT);
    }
  } finally {
    await browser.close();
  }
  console.log('\n' + pass + ' PASS / ' + fail + ' FAIL');
  if (fail > 0) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
