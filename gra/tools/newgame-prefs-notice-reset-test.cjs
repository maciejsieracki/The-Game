'use strict';
/**
 * newgame-prefs-notice-reset-test.cjs — R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-NOTICE-RESET-Q1 (Q69=A):
 *  (1) świeża instalacja (brak zapisu): brak napisu „Ustawienia z ostatniej gry” i brak oznaczeń „inne niż standard”;
 *  (2) zapis z „Wzrost ludności: Wolny”, „Barbarzyńcy: Trudny” i „Rzeki: Dużo”: napis widoczny, oznaczenia przy
 *      każdym z trzech ustawień (Barbarzyńcy w głównej siatce, Wzrost ludności i Rzeki w „Zaawansowane opcje”);
 *  (3) „Przywróć domyślne”: wszystkie pola wracają do wartości ze świeżej instalacji, oznaczenia i napis znikają,
 *      zapis w localStorage odzwierciedla standard (kolejne otwarcie nie wraca do starych wartości).
 *  (4) decyzja właściciela 2026-12-05 („napis tylko przy odchyleniach”): zapamiętane wartości w całości standardowe
 *      = BRAK napisu; napis pojawia się/znika na żywo przy zmianie ustawienia na odchylenie / z powrotem na standard.
 *
 * Harness jak w newgame-adv-apply-btn-test.cjs: realny kod gra/src/ui/newGameFlow.ts (esbuild IIFE, te same stuby),
 * headless Chromium, prawdziwe kliki (Playwright). Zrzuty do evidence/ (desktop 1280x720, wąski 390x844).
 *
 * Run from gra/:  node tools/newgame-prefs-notice-reset-test.cjs
 * Mutacja / porównanie: GAME_ROOT=<abs path do gra/ z innym src> — test czyta src/ui/newGameFlow.ts z GAME_ROOT.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));

const GRA = process.env.GAME_ROOT || path.resolve(__dirname, '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'newgame-prefs-notice-'));
const EVIDENCE_DIR = process.env.NOTICE_EVIDENCE_DIR
  || path.resolve(__dirname, '..', '..', 'dyspozycje', 'autobot', 'runs', 'R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-NOTICE-RESET-Q1', 'evidence');
const PREFS_KEY = 'civ-new-game-prefs-v1';
const UI_PARAMS_JSON = JSON.parse(fs.readFileSync(path.join(GRA, 'data', 'ui-params.json'), 'utf8'));

let pass = 0;
let fail = 0;
function check(label, cond, detail) {
  if (cond) { pass++; console.log(`  OK   ${label}`); }
  else { fail++; console.log(`  FAIL ${label}${detail !== undefined ? ` [zmierzone: ${JSON.stringify(detail)}]` : ''}`); }
}
function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

/**
 * Ręczna zmiana Barbarzyńców z ustawienia standardowego na odchylone (strzałka w głównej siatce kroku 4).
 * Zwraca liczbę wierszy z obramowaniem po zmianie.
 */
async function manualBarbariansOffStandard(page) {
  const row = page.locator('.civ-newgame .sett-grid .srow', { has: page.locator('.sl', { hasText: 'Barbarzyńcy' }) }).first();
  for (let i = 0; i < 3 && (await row.locator('.sv').textContent())?.trim() === 'Normalny'; i++) {
    await row.locator('.arr').last().click();
    await wait(120);
  }
  await wait(150);
  return changedCount(page);
}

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

async function launchBrowser() {
  const args = ['--no-sandbox', '--disable-dev-shm-usage'];
  const exe = (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || require('./_chrome-path.cjs').resolveChromePath());
  return exe
    ? chromium.launch({ executablePath: exe, headless: true, args })
    : chromium.launch({ headless: true, args });
}

/** Zapis „ostatniej gry” (format v4, jak zapisuje saveNewGamePrefs). */
function lastGamePrefs() {
  const riversLabel = UI_PARAMS_JSON.nowa_gra.ustawienia.find((s) => s.key === 'rivers_density').opts[2]; // „Dużo”
  return {
    v: 4,
    selEpoch: 'kamien',
    selCiv: null,
    settings: {},
    settingLabels: { rivers_density: riversLabel },
    advanced: { wzrostLudnosciPace: 'wolny', barbariansLevel: 'trudny' },
    selAiCivIds: [],
  };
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

/** Odczyt wszystkich wartości (główna siatka + modal) jako tekst „etykieta=wartość”. */
async function readAllValues(page) {
  const main = await page.$$eval('.civ-newgame .sett-grid .srow', (rows) => rows.map((r) => {
    const l = r.querySelector('.sl')?.textContent?.trim() ?? '';
    const v = r.querySelector('.sv')?.textContent?.trim() ?? '';
    return `${l}=${v}`;
  }));
  await page.locator('.civ-newgame .btn-adv').click();
  await page.waitForSelector('.civ-newgame .adv-overlay.open');
  await wait(150);
  const adv = await page.$$eval('.civ-newgame .adv-modal .adv-row', (rows) => rows.map((r) => {
    const l = r.querySelector('.adv-lbl')?.textContent?.trim() ?? '';
    const v = r.querySelector('.sv')?.textContent?.trim() ?? '';
    return `${l}=${v}`;
  }));
  const modalBadges = await page.locator('.civ-newgame .adv-modal .np-badge').count();
  await page.locator('.civ-newgame .adv-modal .adv-close').click();
  await wait(150);
  return { main, adv, modalBadges };
}

async function badgeLabels(page) {
  return page.$$eval('.civ-newgame .np-badge', (els) => els.map((e) => {
    const row = e.closest('.srow, .adv-row');
    const lbl = row ? row.querySelector('.sl, .adv-lbl') : null;
    return ((lbl && lbl.textContent) || '?') + ': ' + e.textContent;
  }));
}
async function changedCount(page) {
  return page.locator('.civ-newgame .srow.np-changed, .civ-newgame .adv-row.np-changed').count();
}
async function badgeCount(page) {
  return page.locator('.civ-newgame .np-badge').count();
}

async function readStoredAdvanced(page) {
  return page.evaluate((k) => {
    try {
      const raw = localStorage.getItem(k);
      return raw ? JSON.parse(raw).advanced ?? null : null;
    } catch (_e) { return null; }
  }, PREFS_KEY);
}

async function scenarioFresh(browser, origin, bundle) {
  console.log('\n[scenariusz 1] świeża instalacja (brak zapisu)');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await openWizard(page, origin, bundle, null);
    check('brak napisu „Ustawienia z ostatniej gry”', (await page.locator('.civ-newgame .np-title').count()) === 0);
    check('brak oznaczeń „inne niż standard” na siatce', (await badgeCount(page)) === 0, await badgeLabels(page));
    const summaryVisible = await page.locator('.civ-newgame .np-summary').evaluate((e) => e.style.display !== 'none' && e.textContent.trim() !== '');
    check('brak podsumowania odstępstw', !summaryVisible);
    check('przycisk „Przywróć domyślne” jest widoczny', await page.locator('.civ-newgame .np-reset').isVisible());
    const values = await readAllValues(page);
    check('brak oznaczeń w oknie „Zaawansowane opcje”', values.modalBadges === 0, values.modalBadges);
    fs.writeFileSync(path.join(TMP, 'fresh-values.json'), JSON.stringify(values));
    // Ręczna zmiana bez zapisu (świeża instalacja): oznaczenie tak, napis „z ostatniej gry” NIE (strażnik prefsFromStorage).
    const freshChanged = await manualBarbariansOffStandard(page);
    check(`świeża instalacja + ręczna zmiana Barbarzyńców: oznaczenie pojawia się (zmierzone: ${freshChanged})`, freshChanged >= 1, freshChanged);
    check('świeża instalacja + ręczna zmiana: napis „Ustawienia z ostatniej gry” NIE pojawia się', (await page.locator('.civ-newgame .np-title').count()) === 0, await page.locator('.civ-newgame .np-title').count());
    check('brak błędów JS (świeża instalacja)', errors.length === 0, errors.slice(0, 3));
    return values;
  } finally { await ctx.close(); }
}

async function scenarioLastGame(browser, origin, bundle, freshValues) {
  console.log('\n[scenariusz 2] zapis z Wzrost ludności: Wolny, Barbarzyńcy: Trudny, Rzeki: Dużo');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await openWizard(page, origin, bundle, lastGamePrefs());
    const title = await page.locator('.civ-newgame .np-title').textContent().catch(() => null);
    check(`napis „Ustawienia z ostatniej gry” widoczny (zmierzone: ${title})`, title === 'Ustawienia z ostatniej gry', title);
    const summary = (await page.locator('.civ-newgame .np-summary').textContent())?.trim() ?? '';
    check(`podsumowanie odstępstw podaje liczbę (zmierzone: „${summary}”)`, /Ustawień innych niż standard: [1-9]/.test(summary), summary);

    // Barbarzyńcy — w głównej siatce kroku 4.
    const barbRow = page.locator('.civ-newgame .sett-grid .srow', { has: page.locator('.sl', { hasText: 'Barbarzyńcy' }) }).first();
    check('Barbarzyńcy (główna siatka): pozostaje obramowanie, bez plakietki tekstowej', await barbRow.evaluate(e => e.classList.contains('np-changed') && !e.querySelector('.np-badge') && !e.textContent.includes('inne niż standard')));

    // Wzrost ludności i Rzeki — w oknie „Zaawansowane opcje”.
    await page.locator('.civ-newgame .btn-adv').click();
    await page.waitForSelector('.civ-newgame .adv-overlay.open');
    await wait(150);
    const growthRow = page.locator('.civ-newgame .adv-modal .adv-row', { has: page.locator('.adv-lbl', { hasText: 'Wzrost ludności' }) }).first();
    const growthVal = (await growthRow.locator('.sv').textContent())?.trim();
    check(`Wzrost ludności = Wolny w oknie (zmierzone: ${growthVal})`, growthVal === 'Wolny', growthVal);
    check('Wzrost ludności: pozostaje obramowanie, bez plakietki tekstowej', await growthRow.evaluate(e => e.classList.contains('np-changed') && !e.querySelector('.np-badge') && !e.textContent.includes('inne niż standard')));
    const riversRow = page.locator('.civ-newgame .adv-modal .adv-row', { has: page.locator('.adv-lbl', { hasText: 'Rzeki' }) }).first();
    check('Rzeki (gęstość): pozostaje obramowanie, bez plakietki tekstowej', await riversRow.evaluate(e => e.classList.contains('np-changed') && !e.querySelector('.np-badge') && !e.textContent.includes('inne niż standard')));
    const normalRow = page.locator('.civ-newgame .adv-modal .adv-row', { has: page.locator('.adv-lbl', { hasText: 'Koszty budynków' }) }).first();
    check('ustawienie w standardzie („Koszty budynków”) NIE ma oznaczenia', !(await normalRow.evaluate(e => e.classList.contains('np-changed'))));
    await page.locator('.civ-newgame .adv-modal').screenshot({ path: path.join(EVIDENCE_DIR, 'prefs-notice-modal-wolny-1280.png') });
    await page.locator('.civ-newgame .adv-modal .adv-close').click();
    await wait(150);
    await page.locator('.civ-newgame .np-bar').screenshot({ path: path.join(EVIDENCE_DIR, 'prefs-notice-bar-wolny-1280.png') });
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'prefs-notice-step4-wolny-1280.png') });

    // Wąski ekran (telefon) — układ paska i siatki bez poziomego przewijania.
    await page.setViewportSize({ width: 390, height: 844 });
    await wait(200);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    check('wąski ekran 390 px: brak poziomego przewijania strony', !overflow);
    check('390 px, siatka: złote oznaczenie i brak tekstowej plakietki', (await changedCount(page)) >= 1 && (await badgeCount(page)) === 0);
    await page.locator('.civ-newgame .btn-adv').click();
    await page.waitForSelector('.civ-newgame .adv-overlay.open');
    check('390 px, opcje zaawansowane: pozostaje obramowanie, brak plakietek', (await page.locator('.adv-modal .np-changed').count()) >= 2 && (await badgeCount(page)) === 0);
    await page.locator('.civ-newgame .adv-modal').screenshot({ path: path.join(EVIDENCE_DIR, 'prefs-notice-modal-wolny-390.png') });
    await page.locator('.civ-newgame .adv-modal .adv-close').click();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'prefs-notice-step4-wolny-390.png'), fullPage: true });
    await page.setViewportSize({ width: 1280, height: 720 });
    await wait(150);

    check('brak błędów JS (zapis z ostatniej gry)', errors.length === 0, errors.slice(0, 3));
  } finally { await ctx.close(); }
}

async function scenarioRememberedStandard(browser, origin, bundle) {
  console.log('\n[scenariusz 4] zapamiętane wartości w całości standardowe = brak napisu');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    const standardPrefs = { v: 4, selEpoch: 'kamien', selCiv: null, settings: {}, settingLabels: {}, advanced: { wzrostLudnosciPace: 'normalny', barbariansLevel: 'normalny' }, selAiCivIds: [] };
    await openWizard(page, origin, bundle, standardPrefs);
    check('zapis zgodny ze standardem: brak napisu „Ustawienia z ostatniej gry”', (await page.locator('.civ-newgame .np-title').count()) === 0);
    check('zapis zgodny ze standardem: brak oznaczeń „inne niż standard”', (await badgeCount(page)) === 0, await badgeLabels(page));
    const summaryVisible = await page.locator('.civ-newgame .np-summary').evaluate((e) => e.style.display !== 'none' && e.textContent.trim() !== '');
    check('zapis zgodny ze standardem: brak podsumowania odstępstw', !summaryVisible);
    check('brak błędów JS (zapis zgodny ze standardem)', errors.length === 0, errors.slice(0, 3));
  } finally { await ctx.close(); }
}

async function scenarioLiveNotice(browser, origin, bundle) {
  console.log('\n[scenariusz 5] napis na żywo: znika po powrocie do standardu, wraca po odchyleniu');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const growthRowLoc = () => page.locator('.civ-newgame .adv-modal .adv-row', { has: page.locator('.adv-lbl', { hasText: 'Wzrost ludności' }) }).first();
  try {
    await openWizard(page, origin, bundle, lastGamePrefs());
    check('start (Wolny): napis widoczny', (await page.locator('.civ-newgame .np-title').count()) === 1);
    await page.locator('.civ-newgame .btn-adv').click();
    await page.waitForSelector('.civ-newgame .adv-overlay.open');
    await wait(150);
    for (let i = 0; i < 3 && (await growthRowLoc().locator('.sv').textContent())?.trim() !== 'Normalny'; i++) {
      await growthRowLoc().locator('.arr').first().click();
      await wait(80);
    }
    const toNormal = (await growthRowLoc().locator('.sv').textContent())?.trim();
    check(`Wzrost ludności przestawiony na Normalny (zmierzone: ${toNormal})`, toNormal === 'Normalny', toNormal);
    await page.locator('.civ-newgame .adv-modal .adv-close').click();
    await wait(150);
    check('po powrocie do standardu (Barbarzyńcy i Rzeki nadal odchylone): napis nadal widoczny', (await page.locator('.civ-newgame .np-title').count()) === 1);
    // Przestawienie Barbarzyńców na standard w głównej siatce kroku 4 — pasek ma się odświeżyć na żywo.
    const barbMain = page.locator('.civ-newgame .sett-grid .srow', { has: page.locator('.sl', { hasText: 'Barbarzyńcy' }) }).first();
    const barbMainVal = (await barbMain.locator('.sv').textContent())?.trim();
    if (barbMainVal !== 'Normalny') {
      for (let i = 0; i < 4; i++) {
        const now = (await barbMain.locator('.sv').textContent())?.trim();
        if (now === 'Normalny') break;
        await barbMain.locator('.arr').first().click();
        await wait(80);
      }
    }
    await wait(150);
    check('Barbarzyńcy na standardzie: brak oznaczenia na siatce', !(await barbMain.evaluate(e => e.classList.contains('np-changed'))));
    // Rzeki (Dużo) — ostatnie odchylenie: przestawienie na Normalnie w oknie „Zaawansowane opcje”.
    await page.locator('.civ-newgame .btn-adv').click();
    await page.waitForSelector('.civ-newgame .adv-overlay.open');
    await wait(150);
    const riversLoc = () => page.locator('.civ-newgame .adv-modal .adv-row', { has: page.locator('.adv-lbl', { hasText: 'Rzeki' }) }).first();
    for (let i = 0; i < 3 && (await riversLoc().locator('.sv').textContent())?.trim() !== 'Normalnie'; i++) {
      await riversLoc().locator('.arr').first().click();
      await wait(80);
    }
    await page.locator('.civ-newgame .adv-modal .adv-close').click();
    await wait(150);
    check('po powrocie wszystkich odchyleń do standardu (ręcznie): napis znika na żywo', (await page.locator('.civ-newgame .np-title').count()) === 0, await badgeLabels(page));
    // Odchylenie z powrotem: Wzrost ludności = Wolny (prawa strzałka z Normalnego).
    await page.locator('.civ-newgame .btn-adv').click();
    await page.waitForSelector('.civ-newgame .adv-overlay.open');
    await wait(150);
    for (let i = 0; i < 3 && (await growthRowLoc().locator('.sv').textContent())?.trim() !== 'Wolny'; i++) {
      await growthRowLoc().locator('.arr').last().click();
      await wait(80);
    }
    await page.locator('.civ-newgame .adv-modal .adv-close').click();
    await wait(150);
    check('po odchyleniu (Wzrost ludności = Wolny): napis wraca na żywo', (await page.locator('.civ-newgame .np-title').count()) === 1);
    check('brak błędów JS (napis na żywo)', errors.length === 0, errors.slice(0, 3));
  } finally { await ctx.close(); }
}

async function scenarioReset(browser, origin, bundle, freshValues) {
  console.log('\n[scenariusz 3] „Przywróć domyślne” przywraca standard i gasi oznaczenia');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await openWizard(page, origin, bundle, lastGamePrefs());
    // Na ekranie głównym widoczne jest oznaczenie Barbarzyńców; Wzrost i Rzeki są w zamkniętym oknie (sprawdzone w scenariuszu 2).
    check('przed resetem: oznaczenie Barbarzyńców na siatce', (await changedCount(page)) >= 1, await changedCount(page));
    await page.locator('.civ-newgame .np-reset').click();
    await wait(250);
    check('po resecie: brak napisu „Ustawienia z ostatniej gry”', (await page.locator('.civ-newgame .np-title').count()) === 0);
    check('po resecie: brak oznaczeń „inne niż standard”', (await badgeCount(page)) === 0, await badgeCount(page));
    check('po resecie: brak obramowań odstępstw', (await changedCount(page)) === 0);
    const values = await readAllValues(page);
    const freshOk = JSON.stringify(values.main) === JSON.stringify(freshValues.main)
      && JSON.stringify(values.adv) === JSON.stringify(freshValues.adv);
    check('po resecie: brak oznaczeń w oknie „Zaawansowane opcje”', values.modalBadges === 0, values.modalBadges);
    check('po resecie: wszystkie wartości identyczne jak na świeżej instalacji', freshOk, {
      diffMain: values.main.filter((x, i) => x !== freshValues.main[i]),
      diffAdv: values.adv.filter((x, i) => x !== freshValues.adv[i]),
      freshCivAndCity: freshValues.main.filter((x) => /Liczba cywilizacji|Miasta-pa/.test(x)),
    });
    const stored = await readStoredAdvanced(page);
    check(`zapis localStorage po resecie = standard (zmierzone wzrost: ${stored?.wzrostLudnosciPace}, barbarzyńcy: ${stored?.barbariansLevel})`,
      stored?.wzrostLudnosciPace === 'normalny' && stored?.barbariansLevel === 'normalny', stored);

    // Kolejne otwarcie kreatora (nowe wczytanie strony, zapis już standardowy) nie wraca do starych wartości.
    const reopened = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const page2 = await reopened.newPage();
    try {
      await page2.goto(origin, { waitUntil: 'load' });
      await page2.evaluate(([k, v]) => localStorage.setItem(k, v), [PREFS_KEY, await page.evaluate((k) => localStorage.getItem(k), PREFS_KEY)]);
      await openWizard(page2, origin, bundle, null);
      const again = await readAllValues(page2);
      check('kolejne otwarcie po resecie: wartości nadal standardowe', JSON.stringify(again.main) === JSON.stringify(freshValues.main)
        && JSON.stringify(again.adv) === JSON.stringify(freshValues.adv));
    } finally { await reopened.close(); }

    // Po resecie ręczna zmiana (bez nowego zapisu) pokazuje oznaczenie, ale NIE napis „z ostatniej gry”.
    const resetChanged = await manualBarbariansOffStandard(page);
    check(`po resecie + ręczna zmiana Barbarzyńców: oznaczenie pojawia się (zmierzone: ${resetChanged})`, resetChanged >= 1, resetChanged);
    check('po resecie + ręczna zmiana: napis „Ustawienia z ostatniej gry” NIE pojawia się', (await page.locator('.civ-newgame .np-title').count()) === 0, await page.locator('.civ-newgame .np-title').count());
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'prefs-notice-step4-after-reset-1280.png') });
    check('brak błędów JS (reset)', errors.length === 0, errors.slice(0, 3));
  } finally { await ctx.close(); }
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
    const fresh = await scenarioFresh(browser, origin, bundle);
    await scenarioLastGame(browser, origin, bundle, fresh);
    await scenarioReset(browser, origin, bundle, fresh);
    await scenarioRememberedStandard(browser, origin, bundle);
    await scenarioLiveNotice(browser, origin, bundle);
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
