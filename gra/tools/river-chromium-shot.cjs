'use strict';
/**
 * R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (r5): zrzut RENDEROWANEJ gry (Chromium) z mapą i rzekami.
 * Użycie: node river-chromium-shot.cjs --dist <abs-dist> --out <png-prefix> --seed 42 --size Standardowy --typ kontynenty [--zoom N] [--wait ms]
 * Hak: ?civTest=1 + __nnsMeasureDebug.startGame (prawdziwa nowa gra), klawisz F = pełne wyłączenie mgły (dev).
 * Ograniczenie haka: gęstość świata = domyślna (rzeki „Normalnie"), udział lądu 30% (hak nie przyjmuje worldDensity).
 */
const fs = require('fs');
const path = require('path');
const { resolveChromePath } = require('./_chrome-path.cjs');
const { chromium } = require(path.resolve(__dirname, '..', 'node_modules', 'playwright'));

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def;
}
const DIST = path.resolve(arg('dist', ''));
const OUT = arg('out', '/tmp/q47b-shot');
const SEED = parseInt(arg('seed', '42'), 10);
const SIZE = arg('size', 'Standardowy');
const TYP = arg('typ', 'kontynenty');
const ZOOM = parseInt(arg('zoom', '12'), 10);
const WAIT = parseInt(arg('wait', '8000'), 10);

(async () => {
  const profile = fs.mkdtempSync('/tmp/q47b-prof-');
  const ctx = await chromium.launchPersistentContext(profile, {
    headless: true,
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
    viewport: { width: 1600, height: 1000 },
    executablePath: resolveChromePath(),
  });
  const page = ctx.pages()[0] || await ctx.newPage();
  page.on('pageerror', (e) => console.log('pageerror', String(e && e.message).slice(0, 200)));
  await page.goto('file://' + path.join(DIST, 'index.html') + '?civTest=1&civSeed=' + SEED, { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !!window.__nnsMeasureDebug && !!window.__aiTradeWiringTestDebug, null, { timeout: 180000 });
  await page.evaluate(([seed, size, typ]) => window.__nnsMeasureDebug.startGame({ seed, mapSize: size, typSwiata: typ, difficulty: 'trudny' }), [SEED, SIZE, TYP]);
  await page.waitForFunction(() => { try { return window.__aiTradeWiringTestDebug.state().turn >= 1; } catch (_) { return false; } }, null, { timeout: 280000 });
  await page.waitForTimeout(4000);
  await page.waitForFunction(() => !document.body.innerText.includes('Tworzenie świata'), null, { timeout: 600000 });
  await page.evaluate(() => { try { window.__nnsMeasureDebug.setFast(false); } catch (_) {} });
  await page.waitForTimeout(WAIT);
  try { await page.getByText('Wyjdź').first().click({ timeout: 3000 }); } catch (_) {}
  await page.keyboard.press('Escape');
  await page.waitForTimeout(800);
  // baton pełnego wyłączenia mgły obok minimapy (pierwszy z dwóch) — fallback klawisz F
  await page.mouse.move(800, 500); await page.keyboard.press('m');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: OUT + '-krok1.png' });
  const pts = (arg('mini', '') || '').split(';').filter(Boolean).map((x) => x.split(',').map(Number));
  let i = 0;
  for (const [mx, my] of pts) {
    await page.mouse.click(mx, my);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: OUT + '-mini' + (i++) + '.png' });
  }
  await page.waitForTimeout(WAIT);
  await page.screenshot({ path: OUT + '-przegląd.png' });
  console.log('zrzut', OUT + '-przegląd.png');
  await ctx.close();
  fs.rmSync(profile, { recursive: true, force: true });
})().catch((e) => { console.error('BLAD', e && e.message); process.exit(1); });
