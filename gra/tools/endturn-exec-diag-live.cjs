'use strict';
/**
 * endturn-exec-diag-live.cjs — R-WEB-ENDTURN-EXEC-TEST-PREEXISTING-FAILS-DIAG-Q1, punkt (3).
 *
 * Żywy Chromium na bundle Vite (?playtest=mapa&civTest=1&civSeed=4242): sprawdza, czy
 * PRAWDZIWY przycisk „Zakończ turę” (.civ-bottom-bar .end-turn) przechodzi bramkę i kończy turę
 * w normalnym stanie (kolejka bitew pusta), bez wyjątków strony. To jest ta sama ścieżka
 * advanceSeat() -> endActiveHumanTurn(), którą asercje B2/D/G5 w endturn-battle-deadlock-exec-test.cjs
 * wykonują na fałszywym sandboxie.
 *
 * Nie odtwarza kolejki bitew (brak publicznego haka w live); wynik dotyczy wyłącznie tego, czy
 * klik po przejściu bramki kończy turę i czy w silniku nie ma ReferenceError.
 *
 * Usage (z gra/):  node tools/endturn-exec-diag-live.cjs <distAbs> <outJsonAbs>
 */
const path = require('path');
const fs = require('fs');

const GRA_DIR = path.resolve(__dirname, '..');
const DIST = process.argv[2];
const OUT_JSON = process.argv[3];
const SEED = 4242;
const FALLBACK_CHROME = '/usr/bin/google-chrome';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  if (!DIST || !fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('Brak bundle (index.html) w: ' + DIST);
  const { chromium } = require(path.join(GRA_DIR, 'node_modules', 'playwright'));
  let browser;
  try { browser = await chromium.launch({ headless: true }); }
  catch (e) {
    browser = await chromium.launch({
      headless: true, executablePath: FALLBACK_CHROME,
      args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
    });
  }
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  const warns = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); if (m.type() === 'warning' || m.text().startsWith('[EndTurn]') || m.text().startsWith('[PreBattle]')) warns.push(m.text().slice(0, 200)); });

  const url = 'file://' + path.join(DIST, 'index.html') + `?playtest=mapa&civTest=1&civSeed=${SEED}`;
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('.civ-bottom-bar .end-turn', { timeout: 300000 });
  await page.waitForFunction(
    () => !!window.__eraTestDebug && window.__eraTestDebug.getWorldState().citiesLen > 0,
    undefined, { timeout: 600000, polling: 500 },
  );
  const turnOf = () => page.evaluate(() => window.__eraTestDebug.getWorldState().turn);
  const t0 = await turnOf();
  const clicks = [];
  for (let i = 0; i < 4; i++) {
    const before = await turnOf();
    const hintBefore = await page.evaluate(() => (document.body.innerText || '').includes('Zakończ ekran bitwy'));
    await page.locator('.civ-bottom-bar .end-turn').first().click({ timeout: 10000, force: true }).catch((e) => errors.push('click: ' + e.message));
    let after = before;
    for (let w = 0; w < 120; w++) {
      await wait(500);
      after = await turnOf();
      const busy = await page.evaluate(() => window.__eraTestDebug.isEndTurnInProgress());
      if (after !== before && !busy) break;
    }
    const hintAfter = await page.evaluate(() => (document.body.innerText || '').includes('Zakończ ekran bitwy'));
    const btn = await page.evaluate(() => { const b = document.querySelector('.civ-bottom-bar .end-turn'); return b ? { cls: b.className, disabled: b.disabled, text: b.textContent } : null; });
    const busyNow = await page.evaluate(() => window.__eraTestDebug.isEndTurnInProgress());
    const probe = await page.evaluate(() => {
      const b = document.querySelector('.civ-bottom-bar .end-turn');
      if (!b) return null;
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { hasDataEnd: b.hasAttribute('data-end'), topTag: top ? top.tagName : null, topCls: top ? String(top.className).slice(0, 120) : null, topInButton: !!(top && b.contains(top)), rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] };
    });
    console.log('probe', JSON.stringify(probe));
    clicks.push({ i, turnBefore: before, turnAfter: after, blockHintBefore: hintBefore, blockHintAfter: hintAfter, btn, busyNow, warnsTail: warns.slice(-4) });
    console.log(`[click ${i}] tura ${before} -> ${after}, podpowiedź blokady: ${hintAfter}, busy=${busyNow}, btn=${JSON.stringify(btn)}, warns=${JSON.stringify(warns.slice(-3))}`);
  }
  const out = { seed: SEED, t0, clicks, errors, warns: warns.slice(-30) };
  if (OUT_JSON) fs.writeFileSync(OUT_JSON, JSON.stringify(out, null, 2), 'utf8');
  console.log('errors:', JSON.stringify(errors.slice(0, 10)));
  console.log('RESULT turnsAdvanced=' + clicks.filter(c => c.turnAfter > c.turnBefore).length + '/' + clicks.length);
  await browser.close();
}

main().catch((e) => { console.error('FATAL', e && e.stack || e); process.exit(1); });
