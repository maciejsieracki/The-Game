'use strict';
/**
 * defeat-end-turn-feedback-live-test.cjs — R-WEB-DEFEAT-END-TURN-FEEDBACK-Q1 (dowód na żywo).
 *
 * Realny headless Chromium na bundle Vite (?playtest=mapa) zbudowanym do katalogu tymczasowego.
 * Dla każdego rozmiaru okna (1280x720, 1366x768, 1920x1080):
 *  R1. Barbarzyńcy zdobywają jedyne miasto gracza; realny endTurn -> ekran porażki.
 *  F0. Po „Wróć na mapę” przycisk „Zakończ turę” jest pod kursorem (klik myszą).
 *  F1. Klik „Zakończ turę” po porażce pokazuje komunikat w DOM (#civ-hint-toast), widoczny, o treści
 *      „Gra zakończona. Otwórz Menu, aby zapisać grę lub rozpocząć nową.” (tekst neutralny: gameOver
 *      jest ustawiane też po zwycięstwie)
 *  F2. Ten klik nie zmienia tury ani stanu porażki (gameOver pozostaje true).
 *  C.  Zero pageerror / console.error.
 *
 * Usage (z gra/): node tools/defeat-end-turn-feedback-live-test.cjs [scratchDirAbs]
 */
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execSync } = require('child_process');

const GRA_DIR = path.resolve(__dirname, '..');
const SCRATCH = process.argv[2] || path.join(os.tmpdir(), 'civ-defeat-return-live-' + process.pid);
const OUT_HTML = 'file://' + path.join(SCRATCH, 'index.html') + '?playtest=mapa';
const FALLBACK_CHROME = (require('./_chrome-path.cjs').resolveChromePath() || '/usr/bin/chromium');
const PLAYER = 0;
const OVERLAY_LOSE = '#__victory_screen__.vsc-overlay.lose';
const SIZES = [[1280, 720], [1366, 768], [1920, 1080]];

let pass = 0;
let fail = 0;
function assert(label, cond, detail) {
  if (cond) { pass++; console.log(`  OK  ${label}`); }
  else {
    fail++;
    console.error(` FAIL ${label}` + (detail !== undefined ? ' -- ' + JSON.stringify(detail) : ''));
  }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function buildBundle() {
  console.log('[feedback-live] vite build do katalogu tymczasowego:', SCRATCH);
  execSync(
    `node ./node_modules/vite/bin/vite.js build --outDir ${JSON.stringify(SCRATCH)} --emptyOutDir`,
    { cwd: GRA_DIR, stdio: 'pipe' },
  );
  if (!fs.existsSync(path.join(SCRATCH, 'index.html'))) throw new Error('Build bez index.html');
}

async function launchBrowser(chromium) {
  try { return await chromium.launch({ headless: true }); }
  catch (e) {
    return await chromium.launch({
      headless: true,
      executablePath: FALLBACK_CHROME,
      args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
    });
  }
}

async function gotoPlaytestMapa(page) {
  await page.goto(OUT_HTML, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('.civ-hud, .civ-ux-frame, .civ-cs', { timeout: 120000 });
  for (let i = 0; i < 900; i++) {
    if ((await page.locator('text=Tworzenie świata').count()) === 0) break;
    await wait(1000);
  }
  await page.waitForFunction(
    () => !!window.__eraTestDebug && !!window.__defeatTestDebug
      && window.__eraTestDebug.getWorldState().citiesLen > 0
      && window.__eraTestDebug.getWorldState().turn === 1,
    undefined,
    { timeout: 900000 },
  );
  await page.evaluate(() => window.__defeatTestDebug.setPlayerEraForTest(1));
  await wait(300);
}

async function endTurnAndSettle(page, timeoutMs = 45000) {
  const before = await page.evaluate(() => window.__eraTestDebug.getWorldState().turn);
  await page.evaluate(() => window.__eraTestDebug.endTurn());
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const overlay = await page.locator(OVERLAY_LOSE).count();
    const inProg = await page.evaluate(() => window.__eraTestDebug.isEndTurnInProgress());
    const turnNow = await page.evaluate(() => window.__eraTestDebug.getWorldState().turn);
    if (overlay > 0) break;
    if (!inProg && turnNow > before) break;
    await wait(150);
  }
  await wait(400);
  return {
    turnBefore: before,
    turnAfter: await page.evaluate(() => window.__eraTestDebug.getWorldState().turn),
    overlay: (await page.locator(OVERLAY_LOSE).count()) > 0,
    gameOver: await page.evaluate(() => window.__defeatTestDebug.isGameOver()),
  };
}

async function loseOnlyCity(page) {
  const cities0 = await page.evaluate((o) => window.__defeatTestDebug.ownerCityIds(o), PLAYER);
  assert('gracz ma dokładnie 1 miasto przed porażką', cities0.length === 1, cities0);
  const cap = await page.evaluate((cid) => window.__defeatTestDebug.captureCityByBarbarians(cid), cities0[0]);
  assert('miasto przejęte przez barbarzyńców', cap.ownerIdAfter === -1, cap);
  return endTurnAndSettle(page);
}

async function runSize(browser, errors, [vw, vh]) {
  const label = `${vw}x${vh}`;
  console.log(`\n== rozmiar okna ${label} ==`);
  const page = await browser.newPage({ viewport: { width: vw, height: vh } });
  page.on('pageerror', (e) => errors.push(`[${label}] pageerror: ` + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[${label}] console.error: ` + m.text());
  });
  try {
    await gotoPlaytestMapa(page);
    const r1 = await loseOnlyCity(page);
    assert(`${label} R1 ekran porażki po realnym endTurn`, r1.overlay && r1.gameOver === true, r1);
    await page.locator('#vsc-return-map').click();
    await wait(400);
    const before = await page.evaluate(() => ({
      turn: window.__eraTestDebug.getWorldState().turn,
      gameOver: window.__defeatTestDebug.isGameOver(),
      endBtn: (() => {
        const b = document.querySelector('[data-end]');
        if (!b) return null;
        return { cls: b.className, disabled: b.disabled, ariaDisabled: b.getAttribute('aria-disabled'), title: b.getAttribute('title') };
      })(),
      toastBefore: (document.getElementById('civ-hint-toast')?.textContent || '').trim(),
    }));
  
    const endBtn = page.locator('[data-end]').first();
    const box = await endBtn.boundingBox();
    const hit = await page.evaluate(({ x, y }) => {
      const h = document.elementFromPoint(x, y);
      return h ? (h.closest('[data-end]') ? 'end-button' : h.tagName + '.' + h.className) : null;
    }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    assert(`${label} F0 przycisk „Zakończ turę” pod kursorem (trafienie w przycisk)`, hit === 'end-button', { box, hit });
    // Klik „jak człowiek”: współrzędne przycisku (Playwright odmawia click() na aria-disabled).
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await wait(500);
    const after = await page.evaluate(() => {
      const t = document.getElementById('civ-hint-toast');
      return {
        turn: window.__eraTestDebug.getWorldState().turn,
        gameOver: window.__defeatTestDebug.isGameOver(),
        toastText: t ? (t.textContent || '').trim() : null,
        toastVisible: !!t && getComputedStyle(t).display !== 'none' && getComputedStyle(t).opacity !== '0',
        toastOpacity: t ? getComputedStyle(t).opacity : null,
      };
    });
    const TOAST_EXPECT = 'Gra zakończona. Otwórz Menu, aby zapisać grę lub rozpocząć nową.';
    assert(`${label} F1 klik „Zakończ turę” po porażce pokazuje komunikat (DOM, widoczny)`,
      after.toastText === TOAST_EXPECT && after.toastVisible, after);
    assert(`${label} F2 klik po porażce nie zmienia tury ani stanu porażki`,
      after.turn === before.turn && after.gameOver === true, { before, after });
    await page.screenshot({ path: path.join(SCRATCH, `feedback-${label}.png`) });
    console.log(`      ${label} zrzut=${path.join(SCRATCH, `feedback-${label}.png`)}`);
  } finally {
    await page.close();
  }
}

async function main() {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.error('[feedback-live] playwright nie znaleziony'); process.exit(1); }
  buildBundle();
  const browser = await launchBrowser(chromium);
  const errors = [];
  try {
    for (const size of SIZES) await runSize(browser, errors, size);
  } finally {
    await browser.close();
  }
  assert('C zero pageerror / console.error', errors.length === 0, errors.slice(0, 5));
  console.log(`\nWYNIK: pass=${pass} fail=${fail}`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((e) => { console.error('[feedback-live] błąd:', (e && e.stack) || e); process.exit(2); });
