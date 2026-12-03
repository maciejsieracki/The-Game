'use strict';
/**
 * defeat-screen-return-live-test.cjs — R-WEB-DEFEAT-SCREEN-RETURN-TO-MAP-Q1 (dowód na żywo).
 *
 * Realny headless Chromium na bundle Vite (?playtest=mapa) zbudowanym do katalogu tymczasowego.
 * Dla każdego rozmiaru okna (1280x720, 1366x768, 1920x1080):
 *  R1. Barbarzyńcy zdobywają jedyne miasto gracza; realny endTurn -> ekran porażki.
 *  R2. Ekran porażki ma przycisk „Wróć na mapę”, klikalny i widoczny bez przewijania.
 *  R3. Klik „Wróć na mapę” chowa overlay; gameOver zostaje true (reguła przegranej bez zmian).
 *  R4. Po powrocie na mapę endTurn jest zablokowany (tura się nie zmienia).
 *  R5. Po powrocie środek ekranu nie trafia w overlay porażki.
 *  R4. (patrz wyżej) Po powrocie endTurn zablokowany.
 *  M1. Po powrocie menu pauzy (HUD „Menu”) się otwiera; „Zapisz grę” aktywne.
 *  M2. „Zapisz grę” z menu pauzy otwiera dialog zapisu.
 *  C.  Zero pageerror / console.error.
 *
 * Usage (z gra/): node tools/defeat-screen-return-live-test.cjs [scratchDirAbs]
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
  console.log('[defeat-return-live] vite build do katalogu tymczasowego:', SCRATCH);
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
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${label}] console.error: ` + m.text()); });
  try {
    await gotoPlaytestMapa(page);
    const r1 = await loseOnlyCity(page);
    assert(`${label} R1 ekran porażki po realnym endTurn`, r1.overlay && r1.gameOver === true, r1);

    const btnTexts = await page.locator(`${OVERLAY_LOSE} button`).evaluateAll((ns) => ns.map((n) => (n.textContent || '').trim()));
    assert(`${label} R2 przycisk „Wróć na mapę” jest na ekranie porażki`, btnTexts.includes('Wróć na mapę'), btnTexts);
    const fit = await page.evaluate(() => {
      const ov = document.querySelector('#__victory_screen__');
      const b = document.getElementById('vsc-return-map');
      if (!ov || !b) return null;
      const r = b.getBoundingClientRect();
      const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        noScroll: ov.scrollHeight <= ov.clientHeight + 1,
        inViewport: r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth,
        hitIsButton: !!h && (h === b || b.contains(h)),
      };
    });
    assert(`${label} R2 przycisk widoczny, klikalny, ekran bez przewijania`,
      !!fit && fit.noScroll && fit.inViewport && fit.hitIsButton, fit);

    await page.locator('#vsc-return-map').click();
    await wait(400);
    const after = await page.evaluate(() => ({
      overlayCount: document.querySelectorAll('#__victory_screen__').length,
      gameOver: window.__defeatTestDebug.isGameOver(),
      turn: window.__eraTestDebug.getWorldState().turn,
      centerHitOverlay: (() => {
        const h = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
        return !!h && !!h.closest('#__victory_screen__');
      })(),
    }));
    assert(`${label} R3 overlay porażki zamknięty po „Wróć na mapę”`, after.overlayCount === 0, after);
    assert(`${label} R3 gameOver pozostaje true (porażka nie cofnięta)`, after.gameOver === true, after);
    assert(`${label} R5 środek ekranu nie trafia w overlay porażki`, after.centerHitOverlay === false, after);

    const endAgain = await endTurnAndSettle(page, 8000);
    assert(`${label} R4 endTurn po powrocie na mapę zablokowany (tura bez zmian)`,
      endAgain.turnAfter === endAgain.turnBefore, endAgain);
    // M1/M2: po powrocie na mapę menu pauzy (HUD „Menu”) się otwiera, „Zapisz grę” jest aktywne
    // i otwiera dialog zapisu. (Dostęp do menu po porażce to cel tematu; test to zabezpiecza.)
    await page.locator('[data-act="menu"]').first().click();
    await wait(400);
    const menu = await page.evaluate(() => {
      const box = document.querySelector('.civ-pause-box');
      const labels = box ? Array.from(box.querySelectorAll('button')).map((b) => (b.textContent || '').trim()) : [];
      const saveBtn = box ? box.querySelector('[data-act="save"]') : null;
      return { open: !!box, labels, saveEnabled: !!saveBtn && !saveBtn.disabled };
    });
    assert(`${label} M1 menu pauzy otwiera się po „Wróć na mapę” i ma „Zapisz grę” aktywne`,
      menu.open && menu.saveEnabled && menu.labels.some((l) => l.includes('Zapisz grę')), menu);
    await page.locator('.civ-pause-box [data-act="save"]').first().click();
    await wait(400);
    const saveDialogOpen = (await page.locator('.civ-sl-box').count()) > 0;
    assert(`${label} M2 „Zapisz grę” z menu pauzy otwiera dialog zapisu`, saveDialogOpen);
    console.log(`      ${label} przyciski=${JSON.stringify(btnTexts)} fit=${JSON.stringify(fit)} po=${JSON.stringify(after)}`);
  } finally {
    await page.close();
  }
}

async function main() {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.error('[defeat-return-live] playwright nie znaleziony'); process.exit(1); }

  buildBundle();
  const browser = await launchBrowser(chromium);
  const errors = [];
  try {
    for (const size of SIZES) await runSize(browser, errors, size);
    assert('C zero pageerror / console.error', errors.length === 0, errors.slice(0, 5));
  } finally {
    await browser.close();
  }
  console.log(`\nWYNIK: pass=${pass} fail=${fail}`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((e) => { console.error('[defeat-return-live] błąd:', (e && e.stack) || e); process.exit(2); });
