'use strict';
/**
 * R-WEB-SAVE-AFTER-CAPITAL-FLAKY-Q1: repeated live write/readback probe.
 *
 * Usage (from gra/):
 *   node tools/test-hook-setcitylimit-live-bundle.cjs /tmp/save-after-capital-live
 *   node tools/save-after-capital-repeat-live-test.cjs /tmp/save-after-capital-live/Gra-LIVE.html
 *
 * Calls the same persistSaveToSlot -> saveToLocal -> IndexedDB path used by
 * the manual-save dialog, then independently reads each saved body and meta
 * record from native IndexedDB. This avoids mistaking a UI/harness click issue
 * for a failed persistence operation.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');

const HTML = path.resolve(process.argv[2] || '');
const ATTEMPTS = Math.max(10, Number(process.env.SAVEFLAKY_ATTEMPTS || 10));
const PARAMS = {
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz',
  difficulty: 'Trudny', mapSize: 'Maly', rivals: '3', speed: 'Normalna',
  worldType: 'Kontynenty', typSwiata: 'kontynenty', seed: 4242,
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka',
  mapDetailQualityLabel: 'Wysoka', renderQuality: 'high', mapDetailQuality: 'high',
  civTypesCount: 4, cityStatesCount: 2,
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Normalnie', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', battleAlwaysManual: false, victoryMode: 'moc_i_dominacja',
    buildingCostPace: 'niski', kosztJednostekPace: 'wysoki', wzrostLudnosciPace: 'wysoki',
    ruchSwiataPace: 'krotki', landFractionPercent: 30, landFractionCustom: false,
    cityStateDifficultyOverride: 'normal', cityLimitBase: 10,
    diplomacyWarLevel: 'trudna', kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'trudny',
  },
  villageRewardsEnabled: true,
};

function mime(file) {
  if (file.endsWith('.html')) return 'text/html; charset=utf-8';
  if (file.endsWith('.js')) return 'text/javascript; charset=utf-8';
  if (file.endsWith('.css')) return 'text/css; charset=utf-8';
  return 'application/octet-stream';
}

async function main() {
  assert.ok(HTML && fs.existsSync(HTML), 'podaj istniejący Gra-LIVE.html');
  const root = path.dirname(HTML);
  if (!fs.existsSync(path.join(root, 'main.css'))) fs.writeFileSync(path.join(root, 'main.css'), '');
  const server = http.createServer((req, res) => {
    const urlPath = new URL(req.url, 'http://localhost').pathname;
    if (urlPath === '/favicon.ico') { res.writeHead(204); return res.end(); }
    const target = path.resolve(root, '.' + decodeURIComponent(urlPath));
    if (!target.startsWith(root + path.sep) && target !== root) { res.writeHead(403); return res.end(); }
    fs.createReadStream(target).on('error', () => { res.writeHead(404); res.end(); }).pipe(res);
    res.setHeader('Content-Type', mime(target));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}/${path.basename(HTML)}?civTest=1`;
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath(), args: ['--no-sandbox'] });
  const report = { url, attemptsRequested: ATTEMPTS, console: [], pageErrors: [], attempts: [] };
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('console', msg => report.console.push({ type: msg.type(), text: msg.text() }));
    page.on('pageerror', err => report.pageErrors.push(err.message));
    await page.goto(url, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!window.__settingsLive && !!window.__nnsMeasureDebug, null, { timeout: 120000 });
    await page.evaluate(params => window.__settingsLive.startNewGame(params), PARAMS);
    await page.waitForFunction(() => window.__nnsMeasureDebug.worldReady(), null, { timeout: 600000, polling: 500 });
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity(), null, { timeout: 600000, polling: 500 });
    const founded = await page.evaluate(() => window.__nnsMeasureDebug.foundFirstCity());
    assert.equal(founded, true, 'pierwsze miasto (stolica) założone');
    await page.waitForFunction(() => !window.__nnsMeasureDebug.awaitingFirstCity(), null, { timeout: 60000, polling: 250 });
    report.capitalFounded = founded;

    const samples = await page.evaluate(async count => {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('thegame-saves', 1);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const read = key => new Promise((resolve, reject) => {
        const tx = db.transaction('kv', 'readonly');
        const req = tx.objectStore('kv').get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => reject(req.error);
      });
      const rows = [];
      for (let i = 1; i <= count; i++) {
        const slot = 'saveflaky-after-capital-' + String(i).padStart(2, '0');
        const ok = await window.__nnsMeasureDebug.quickSave(slot);
        const raw = await read('thegame.save.' + slot);
        const metaRaw = await read('thegame.savemeta.' + slot);
        let body = null; let meta = null;
        try { body = typeof raw === 'string' ? JSON.parse(raw) : null; } catch { /* reported below */ }
        try { meta = typeof metaRaw === 'string' ? JSON.parse(metaRaw) : null; } catch { /* reported below */ }
        rows.push({
          attempt: i, slot, ok,
          bodyPresent: typeof raw === 'string' && raw.length > 0,
          bodyBytes: typeof raw === 'string' ? raw.length : 0,
          bodyParseable: body !== null,
          savedCities: Array.isArray(body?.cities) ? body.cities.length : 0,
          metaPresent: meta !== null,
          metaTurn: typeof meta?.tura === 'number' ? meta.tura : null,
        });
      }
      db.close();
      return rows;
    }, ATTEMPTS);
    report.attempts = samples;
    assert.equal(samples.length, ATTEMPTS);
    for (const row of samples) {
      assert.equal(row.ok, true, `zapis ${row.attempt} zwrócił ok=true`);
      assert.equal(row.bodyPresent, true, `zapis ${row.attempt} istnieje w IndexedDB`);
      assert.equal(row.bodyParseable, true, `zapis ${row.attempt} jest poprawnym JSON-em`);
      assert.ok(row.savedCities >= 1, `zapis ${row.attempt} zawiera stolicę`);
      assert.equal(row.metaPresent, true, `metadane zapisu ${row.attempt} istnieją w IndexedDB`);
    }
    assert.deepEqual(report.pageErrors, [], 'brak pageerror');
    report.result = 'PASS';
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    report.result = 'FAIL';
    report.error = error && error.stack || String(error);
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = 1;
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error('INFRA: ' + (error && error.stack || error)); process.exit(2); });
