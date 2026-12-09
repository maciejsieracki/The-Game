'use strict';
/**
 * world-detail-wizard-live-test.cjs -- R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1 (obrona r3, pkt 4 / Q69).
 * Przegladarka (Chromium, Playwright) na zbudowanym bundlu kreatora nowej gry:
 *  1. swiezo: „Szczegółowość świata” = Średnia, brak oznaczen i brak napisu „Ustawienia z ostatniej gry”;
 *  2. zmiana na Wysoka: złote obramowanie bez plakietki przy tej pozycji, wpis w pamieci v4 (settingLabels);
 *  3. ponowne otwarcie kreatora (ten sam kontekst): pamiec v4 przywraca Wysoka;
 *  4. „Przywróć domyślne”: wraca Średnia, oznaczenia gasna;
 *  5. zapis z Niska w pamieci v4: napis „Ustawienia z ostatniej gry” + wartosc Niska.
 * Zrzuty ekranu trafiaja do katalogu WD_EVIDENCE_DIR (domyslnie katalog tymczasowy; nie do repo).
 * Wymaga: PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome (lub zainstalowany Chromium Playwright).
 * Uzycie (z katalogu gra/): node tools/world-detail-wizard-live-test.cjs
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));

const GRA = path.resolve(__dirname, '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-live-'));
const EVIDENCE_DIR = process.env.WD_EVIDENCE_DIR || path.join(os.tmpdir(), 'wd-live-evidence');
const PREFS_KEY = 'civ-new-game-prefs-v1';
const LABEL = 'Szczegółowość świata';
let pass = 0;
let fail = 0;
function check(label, cond, detail) {
  if (cond) { pass++; console.log(`  OK   ${label}`); }
  else { fail++; console.log(`  FAIL ${label}${detail !== undefined ? ` [zmierzone: ${JSON.stringify(detail)}]` : ''}`); }
}
function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function buildBundle(bundle) {
  const entry = path.join(TMP, 'entry.ts');
  fs.writeFileSync(entry, `
import { showNewGameFlow, hideNewGameFlow } from ${JSON.stringify(path.join(GRA, 'src/ui/newGameFlow.ts'))};
import { DEFAULT_PLAYER_CIV_ID, DEFAULT_START_EPOCH_ID } from ${JSON.stringify(path.join(GRA, 'src/map/newGameMapDefaults.ts'))};
const civ = { id: DEFAULT_PLAYER_CIV_ID, name: 'Grecy', epokiStartowe: [DEFAULT_START_EPOCH_ID], epokaWejscia: DEFAULT_START_EPOCH_ID };
const config = { getCivs: () => [civ], onStart: p => { window.__params = p; } };
window.__openWizard = () => showNewGameFlow(config);
window.__closeWizard = () => hideNewGameFlow();
window.__openWizard();
`);
  await esbuild.build({
    entryPoints: [entry], bundle: true, platform: 'browser', format: 'iife', target: 'es2020',
    outfile: bundle, absWorkingDir: GRA, logLevel: 'silent',
    plugins: [{ name: 'browser-asset-stubs', setup(build) {
      build.onResolve({ filter: /data\/loader$/ }, () => ({ path: 'loader', namespace: 'stub' }));
      build.onLoad({ filter: /.*/, namespace: 'stub' }, args => {
        if (args.path === 'loader') return { contents: 'export const loadGameData=()=>null;', loader: 'js' };
        if (args.path === 'brands') return { contents: 'export const civIconSvg=()=>""; export const epochIconSvg=()=>""; export const newGameIntroEmblemSvg=()=>""; export const settingIconSvg=()=>"";', loader: 'js' };
        if (args.path === 'tokens') return { contents: 'export const CIV_BRAND_SCOPE_VARS=""; export const ensureBrandRootTokens=()=>{};', loader: 'js' };
        if (args.path === 'tooltip') return { contents: 'export const installHudTitleTooltips=()=>{};', loader: 'js' };
        return null;
      });
      build.onResolve({ filter: /icons\/brandAssets$/ }, () => ({ path: 'brands', namespace: 'stub' }));
      build.onResolve({ filter: /brandTokenVars$/ }, () => ({ path: 'tokens', namespace: 'stub' }));
      build.onResolve({ filter: /hero-intro\.png\?url$/ }, () => ({ path: 'hero', namespace: 'asset-stub' }));
      build.onLoad({ filter: /.*/, namespace: 'asset-stub' }, () => ({ contents: 'export default "";', loader: 'js' }));
      build.onResolve({ filter: /hudTitleTooltip$/ }, () => ({ path: 'tooltip', namespace: 'stub' }));
    } }],
  });
}

function launchBrowser() {
  const args = ['--no-sandbox', '--disable-dev-shm-usage'];
  // Kolejność jak w _chrome-path.cjs; brak kandydata -> domyślny Chromium Playwrighta.
  const exe = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || require(path.join(__dirname, '_chrome-path.cjs')).resolveChromePath();
  return exe
    ? chromium.launch({ executablePath: exe, headless: true, args })
    : chromium.launch({ headless: true, args });
}

async function openWizard(page, origin, bundle, seed) {
  await page.goto(origin, { waitUntil: 'load' });
  if (seed) {
    await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [PREFS_KEY, seed]);
  }
  await page.addScriptTag({ path: bundle });
  await page.locator('.civ-newgame .cta-hero').click();
  await page.locator('.civ-newgame .nav .next').click();
  await page.locator('.civ-newgame .nav .next').click();
  await page.waitForSelector('.civ-newgame .sett-grid');
  await wait(150);
}

/** Wiersz „Szczegółowość świata” leży w oknie „Zaawansowane opcje” (lista adv-row). */
function wdRow(page) {
  return page.locator('.civ-newgame .adv-modal .adv-row')
    .filter({ has: page.locator('.adv-lbl', { hasText: LABEL }) }).first();
}
async function withAdv(page, fn) {
  await page.locator('.civ-newgame .btn-adv').click();
  await page.waitForSelector('.civ-newgame .adv-overlay.open');
  await wait(150);
  try {
    return await fn();
  } finally {
    await page.locator('.civ-newgame .adv-modal .adv-close').click();
    await wait(150);
  }
}
async function wdValue(page) {
  return withAdv(page, async () => ((await wdRow(page).locator('.sv').textContent()) || '').trim());
}
async function wdHasBorderWithoutBadge(page) {
  return withAdv(page, async () => wdRow(page).evaluate(e =>
    e.classList.contains('np-changed') && !e.querySelector('.np-badge') && !e.textContent.includes('inne niż standard')));
}
async function badgeCount(page) {
  return page.locator('.civ-newgame .np-badge').count();
}
async function setWdValue(page, target) {
  await withAdv(page, async () => {
    for (let i = 0; i < 4 && ((await wdRow(page).locator('.sv').textContent()) || '').trim() !== target; i++) {
      await wdRow(page).locator('.arr').last().click();
      await wait(120);
    }
  });
  await wait(150);
  return wdValue(page);
}
async function readStoredLabel(page) {
  return page.evaluate((k) => {
    try {
      const raw = localStorage.getItem(k);
      return raw ? (JSON.parse(raw).settingLabels || {}).world_detail ?? null : null;
    } catch (_e) { return null; }
  }, PREFS_KEY);
}

function lastGamePrefs(wdLabel) {
  return {
    v: 4,
    selEpoch: 'kamien',
    selCiv: null,
    settings: {},
    settingLabels: { world_detail: wdLabel },
    advanced: {},
    selAiCivIds: [],
  };
}

(async () => {
  const bundle = path.join(TMP, 'bundle.js');
  const server = http.createServer((_req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><head></head><body></body></html>');
  });
  let browser = null;
  try {
    await buildBundle(bundle);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}/`;
    browser = await launchBrowser();
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
    const vp = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 };

    console.log('\n[1] swieza instalacja');
    const ctx1 = await browser.newContext(vp);
    const page1 = await ctx1.newPage();
    const errs1 = [];
    page1.on('pageerror', (e) => errs1.push(e.message));
    try {
      await openWizard(page1, origin, bundle, null);
      const v = await wdValue(page1);
      check(`„${LABEL}” ma wartosc Średnia (zmierzone: ${v})`, v === 'Średnia', v);
      check('brak oznaczen na siatce (swieza instalacja)', (await badgeCount(page1)) === 0, await badgeCount(page1));
      check('brak napisu „Ustawienia z ostatniej gry”', (await page1.locator('.civ-newgame .np-title').count()) === 0);
      check('brak bledow JS (swieza)', errs1.length === 0, errs1.slice(0, 3));

      console.log('\n[2] zmiana na Wysoka: oznaczenie + zapis w pamieci v4');
      const after = await setWdValue(page1, 'Wysoka');
      check(`po zmianie wartosc Wysoka (zmierzone: ${after})`, after === 'Wysoka', after);
      check(`„${LABEL}”: pozostaje obramowanie, bez plakietki tekstowej`, await wdHasBorderWithoutBadge(page1));
      await page1.screenshot({ path: path.join(EVIDENCE_DIR, 'wd-wysoka-kreator.png') });
      const stored = await readStoredLabel(page1);
      check(`pamiec v4 zapisuje world_detail = Wysoka (zmierzone: ${stored})`, stored === 'Wysoka', stored);

      console.log('\n[3] ponowne otwarcie (ten sam kontekst): pamiec przywraca Wysoka');
      const page2 = await ctx1.newPage();
      await openWizard(page2, origin, bundle, null);
      const v2 = await wdValue(page2);
      check(`po ponownym otwarciu wartosc Wysoka (zmierzone: ${v2})`, v2 === 'Wysoka', v2);

      console.log('\n[4] „Przywróć domyślne” wraca do Średniej i gasi oznaczenie');
      await page2.locator('.civ-newgame .np-reset').click();
      await wait(250);
      const v3 = await wdValue(page2);
      check(`po resecie wartosc Średnia (zmierzone: ${v3})`, v3 === 'Średnia', v3);
      check('po resecie brak oznaczen na siatce', (await badgeCount(page2)) === 0, await badgeCount(page2));
      await page2.screenshot({ path: path.join(EVIDENCE_DIR, 'wd-po-resecie-kreator.png') });
      check('brak bledow JS (reset)', errs1.length === 0, errs1.slice(0, 3));
    } finally { await ctx1.close(); }

    console.log('\n[5] zapis z Niska: napis „Ustawienia z ostatniej gry” i wartosc Niska');
    const ctx3 = await browser.newContext(vp);
    const page3 = await ctx3.newPage();
    const errs3 = [];
    page3.on('pageerror', (e) => errs3.push(e.message));
    try {
      await openWizard(page3, origin, bundle, lastGamePrefs('Niska'));
      const title = await page3.locator('.civ-newgame .np-title').textContent().catch(() => null);
      check(`napis „Ustawienia z ostatniej gry” widoczny (zmierzone: ${title})`, title === 'Ustawienia z ostatniej gry', title);
      const v5 = await wdValue(page3);
      check(`wartosc z zapisu = Niska (zmierzone: ${v5})`, v5 === 'Niska', v5);
      check('brak bledow JS (zapis z Niska)', errs3.length === 0, errs3.slice(0, 3));
    } finally { await ctx3.close(); }
  } catch (e) {
    console.error('FATAL', e);
    fail++;
  } finally {
    if (browser) await browser.close().catch(() => {});
    await new Promise((resolve) => server.close(() => resolve())).catch(() => {});
    fs.rmSync(TMP, { recursive: true, force: true });
  }
  console.log(`\nWYNIK: ${pass} OK, ${fail} FAIL`);
  process.exitCode = fail !== 0 ? 1 : 0;
})();
