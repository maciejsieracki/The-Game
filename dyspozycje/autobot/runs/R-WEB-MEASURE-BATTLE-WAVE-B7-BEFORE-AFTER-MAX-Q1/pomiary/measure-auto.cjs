'use strict';
// Pomiar AUTO bitwy (playtest bitwa-duza) na jednej dystrybucji.
// Usage: node measure.cjs <distDir> <label> <seeds csv> <speedIdx> <outJson>
const fs = require('fs'); const path = require('path'); const http = require('http');
const { chromium } = require('/home/user/vb-bmeas-cand/gra/node_modules/playwright');
const [, , distDir, label, seedsCsv, speedIdxS, outJson] = process.argv;
const seeds = seedsCsv.split(',').map(Number);
const speedIdx = parseInt(speedIdxS, 10);
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(distDir, p);
  if (!f.startsWith(distDir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
function initDet(seed) {
  let s = seed >>> 0;
  Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__fakeNow = 1000; window.__rafQ = [];
  window.requestAnimationFrame = (cb) => { window.__rafQ.push(cb); return window.__rafQ.length; };
  window.cancelAnimationFrame = () => {};
  window.__pnBump = 0; performance.now = () => { window.__pnBump += 0.01; return window.__fakeNow + window.__pnBump; };
  window.__framesRun = 0;
  window.__pumpFrames = (n) => { const bs = window.__lastBattleScene; for (let i = 0; i < n && !(bs && bs.finished); i++) { window.__framesRun++; const q = window.__rafQ; window.__rafQ = []; window.__fakeNow += 16; for (const cb of q) cb(window.__fakeNow); } return !!(bs && bs.finished); };
}
async function runOne(browser, base, seed) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(initDet, seed);
  await page.goto(base + '?playtest=bitwa-duza', { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 400; i++) { const ready = await page.evaluate(() => { window.__pumpFrames(5); return !!window.__lastBattleScene; }); if (ready) break; await page.waitForTimeout(50); }
  await page.evaluate((si) => {
    const bs = window.__lastBattleScene; if (!bs) throw new Error('brak sceny');
    bs.renderer.render = () => {};
    window.__wskipT0 = bs.vNow;
    bs._setSpeedIdx(si, { clamp: true });
    if (bs.deployPhase) bs._endDeployPhase();
    if (bs._manualMode) bs._toggleManualMode();
  }, speedIdx);
  const t0w = Date.now(); let fin = false;
  while (!fin) { fin = await page.evaluate(() => window.__pumpFrames(200)); if (Date.now() - t0w > 480000) throw new Error('timeout'); }
  const res = await page.evaluate(() => {
    const bs = window.__lastBattleScene; const sa = bs._sideEndStats('atk'); const sd = bs._sideEndStats('def');
    return { winner: bs._endWinner, round: bs.roundNo, virtMs: Math.round(bs.vNow - window.__wskipT0), speedMul: bs.speedMul,
      atk: { total: sa.total, lost: sa.lost, remaining: sa.remaining, hp: Math.round(sa.hp) }, def: { total: sd.total, lost: sd.lost, remaining: sd.remaining, hp: Math.round(sd.hp) } };
  });
  await page.close();
  return { seed, errors: errors.slice(0, 3), ...res };
}
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox', '--headless=new'] });
  const out = [];
  for (const seed of seeds) {
    const t0 = Date.now();
    try { const r = await runOne(browser, base, seed); out.push({ label, wallS: (Date.now() - t0) / 1000, ...r }); }
    catch (e) { out.push({ label, seed, error: String(e) }); }
    fs.writeFileSync(outJson, JSON.stringify(out, null, 1));
    console.log(JSON.stringify(out[out.length - 1]));
  }
  await browser.close(); server.close();
})();
