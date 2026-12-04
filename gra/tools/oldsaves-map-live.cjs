'use strict';
/**
 * oldsaves-map-live.cjs -- R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1 (runda 2, eksperyment (b)).
 *
 * Narzedzie zywe (Chromium, Playwright), tylko pomiar; zero zmian w gra/src i gra/data.
 *
 * Faza "save" (--dist <bundle BAZY> --out <plik>):
 *   Nowa gra na ziarnie --seed (domyslnie 4242), zalozenie stolicy, quickSave
 *   (ta sama funkcja co "Zapisz gre": persistSaveToSlot -> IndexedDB 'thegame-saves'/'kv'/'thegame.save.<slot>').
 *   Zapis zawiera mapSnapshot (zapis v3 z obecnego pisarza).
 *
 * Faza "load" (--dist <bundle>, --save-in <plik>, [--strip] --out <json wynikowy>):
 *   --strip: z JSON zapisu USUWANE jest pole mapSnapshot (symulacja zapisu sprzed pola / bez pola).
 *   Swiezy page (= wczytanie Z MENU, nie z pauzy): zapis wstawiany do IndexedDB, loadSlot
 *   (loadGameFromSlot -> loadMapForSave). Po wczytaniu: dump miast/jednostek, komunikaty na ekranie,
 *   zrzut ekranu, ponowny quickSave -> <out>.resave.json (mapa ZYWA po wczytaniu, zapisana tym samym
 *   serializerem serializeMapForSave) do porownania heksow.
 *
 * Uzycie (z gra/, port domyslny 8781/8782):
 *   node tools/oldsaves-map-live.cjs --phase save --dist <dir> --out <plik.json>
 *   node tools/oldsaves-map-live.cjs --phase load --dist <dir> --save-in <plik.json> [--strip] --out <wynik.json>
 */
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require(path.resolve(__dirname, '..', 'node_modules', 'playwright'));

const args = process.argv.slice(2);
const argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const hasFlag = (k) => args.indexOf(k) >= 0;
const PHASE = argOf('--phase', '');
const DIST = argOf('--dist', '');
const OUT = argOf('--out', '');
const SAVE_IN = argOf('--save-in', '');
const SEED = parseInt(argOf('--seed', '4242'), 10);
const PORT = parseInt(argOf('--port', PHASE === 'save' ? '8781' : '8782'), 10);
const STRIP = hasFlag('--strip');
const SLOT = 'oldsaves-map';
const SHOT = argOf('--shot', '');
const FALLBACK_CHROME = '/usr/bin/google-chrome';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const GAME_URL = (port) => `http://127.0.0.1:${port}/index.html?civTest=1&civSeed=${SEED}`;
const HOOKS_OK = () => !!window.__aiTradeWiringTestDebug && !!window.__nnsMeasureDebug && !!window.__truceTestDebug && !!window.__truceSaveLoadTestDebug;

async function launch() {
  const flags = ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'];
  try { return await chromium.launch({ headless: true, args: flags }); } catch {
    return chromium.launch({ headless: true, executablePath: FALLBACK_CHROME, args: flags });
  }
}
function startServer(dir) {
  return spawn('python3', ['-m', 'http.server', String(PORT), '--directory', dir, '--bind', '127.0.0.1'], { stdio: 'ignore' });
}

async function idbReadSlot(page, slot) {
  return page.evaluate(async (key) => new Promise((resolve, reject) => {
    const req = indexedDB.open('thegame-saves', 1);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction('kv', 'readonly');
      const g = tx.objectStore('kv').get(key);
      g.onsuccess = () => { db.close(); resolve(typeof g.result === 'string' ? g.result : null); };
      g.onerror = () => reject(g.error);
    };
  }), 'thegame.save.' + slot);
}
async function idbWriteSlot(page, slot, text) {
  await page.evaluate(async ([key, val]) => new Promise((resolve, reject) => {
    const req = indexedDB.open('thegame-saves', 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('kv')) req.result.createObjectStore('kv'); };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(val, key);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
  }), ['thegame.save.' + slot, text]);
}

async function phaseSave() {
  if (!DIST || !OUT) throw new Error('faza save: wymagane --dist i --out');
  const srv = startServer(DIST);
  const browser = await launch();
  const info = {};
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push('PAGEERR ' + String(e).slice(0, 160)));
    await page.goto(GAME_URL(PORT), { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(HOOKS_OK, undefined, { timeout: 180000 });
    await page.evaluate(([s]) => window.__nnsMeasureDebug.startGame({ seed: s }), [SEED]);
    await page.waitForFunction(() => { try { return window.__aiTradeWiringTestDebug.state().turn >= 1; } catch { return false; } }, undefined, { timeout: 180000 });
    await page.waitForFunction(() => {
      const ov = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
      return !ov && window.__nnsMeasureDebug.awaitingFirstCity() === true;
    }, undefined, { timeout: 600000, polling: 500 });
    info.founded = await page.evaluate(() => window.__aiTradeWiringTestDebug.foundFirstCity());
    await page.evaluate(() => window.__truceTestDebug.suppressVictoryForTest());
    info.quickSave = await page.evaluate((s) => window.__truceSaveLoadTestDebug.quickSave(s), SLOT);
    const text = await idbReadSlot(page, SLOT);
    info.bytes = text ? text.length : null;
    info.hasMapSnapshot = !!(text && JSON.parse(text).mapSnapshot);
    info.pageErrors = errs.slice(0, 5);
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, text);
    await ctx.close();
  } finally {
    await browser.close().catch(() => {});
    srv.kill('SIGKILL');
  }
  console.log(JSON.stringify({ phase: 'save', seed: SEED, out: OUT, ...info }));
}

async function phaseLoad() {
  if (!DIST || !SAVE_IN || !OUT) throw new Error('faza load: wymagane --dist, --save-in i --out');
  const raw = fs.readFileSync(SAVE_IN, 'utf8');
  const obj = JSON.parse(raw);
  const hadSnapshot = !!obj.mapSnapshot;
  if (STRIP) delete obj.mapSnapshot;
  const saveText = JSON.stringify(obj);
  const srv = startServer(DIST);
  const browser = await launch();
  const res = { phase: 'load', dist: DIST, saveIn: SAVE_IN, stripped: STRIP, hadSnapshotInFile: hadSnapshot, seed: SEED };
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push('PAGEERR ' + String(e).slice(0, 200)));
    page.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 200)); });
    await page.goto(GAME_URL(PORT), { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(HOOKS_OK, undefined, { timeout: 180000 });
    await wait(800);
    await idbWriteSlot(page, SLOT, saveText);
    await page.evaluate((s) => window.__truceSaveLoadTestDebug.loadSlot(s), SLOT);
    await page.waitForFunction(() => { try { return window.__aiTradeWiringTestDebug.state().turn >= 1; } catch { return false; } }, undefined, { timeout: 300000 });
    await wait(3000);
    res.turnAfterLoad = await page.evaluate(() => window.__aiTradeWiringTestDebug.state().turn);
    res.dump = await page.evaluate(() => {
      const d = window.__cityStateStartUnitsTestDebug.dumpState();
      return { cities: d.cities, units: d.units };
    });
    res.messages = await page.evaluate(() => {
      const re = /mapa|niezgod|zapis|wczyt|błąd|blad|generator|ziarn/i;
      const out = [];
      for (const el of Array.from(document.querySelectorAll('body *'))) {
        if (el.children.length) continue;
        const t = (el.textContent || '').trim();
        if (t && t.length < 300 && re.test(t) && el.offsetParent !== null) out.push(t.slice(0, 200));
      }
      return Array.from(new Set(out)).slice(0, 20);
    });
    if (SHOT) await page.screenshot({ path: SHOT });
    await page.evaluate(() => window.__truceTestDebug.suppressVictoryForTest());
    res.resaveOk = await page.evaluate((s) => window.__truceSaveLoadTestDebug.quickSave(s), SLOT + '-resave');
    const re2 = await idbReadSlot(page, SLOT + '-resave');
    if (re2) fs.writeFileSync(OUT + '.resave.json', re2);
    res.errors = errs.slice(0, 10);
    res.errorCount = errs.length;
    await ctx.close();
  } finally {
    await browser.close().catch(() => {});
    srv.kill('SIGKILL');
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(res, null, 2));
  console.log(JSON.stringify({ phase: 'load', stripped: STRIP, hadSnapshotInFile: hadSnapshot, turnAfterLoad: res.turnAfterLoad,
    cities: res.dump && res.dump.cities.length, units: res.dump && res.dump.units.length, errorCount: res.errorCount, resaveOk: res.resaveOk, messages: res.messages }));
}


/** Faza pause: wczytanie zapisu Z PAUZY (w trwajacej grze), produkcyjna loadGameFromSlot(slot, true) przez hak civTest. */
async function phasePause() {
  if (!DIST || !SAVE_IN || !OUT) throw new Error('faza pause: wymagane --dist, --save-in i --out');
  const raw = fs.readFileSync(SAVE_IN, 'utf8');
  const obj = JSON.parse(raw);
  const hadSnapshot = !!obj.mapSnapshot;
  if (STRIP) delete obj.mapSnapshot;
  const saveText = JSON.stringify(obj);
  const srv = startServer(DIST);
  const browser = await launch();
  const res = { phase: 'pause', dist: DIST, saveIn: SAVE_IN, stripped: STRIP, hadSnapshotInFile: hadSnapshot, seed: SEED };
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push('PAGEERR ' + String(e).slice(0, 200)));
    await page.goto(GAME_URL(PORT), { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(HOOKS_OK, undefined, { timeout: 180000 });
    await page.evaluate(([s]) => window.__nnsMeasureDebug.startGame({ seed: s }), [SEED]);
    await page.waitForFunction(() => { try { return window.__aiTradeWiringTestDebug.state().turn >= 1; } catch { return false; } }, undefined, { timeout: 180000 });
    await page.waitForFunction(() => {
      const ov = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
      return !ov && window.__nnsMeasureDebug.awaitingFirstCity() === true;
    }, undefined, { timeout: 600000, polling: 500 });
    await page.evaluate(() => window.__aiTradeWiringTestDebug.foundFirstCity());
    await page.evaluate(() => window.__truceTestDebug.suppressVictoryForTest());
    await wait(1000);
    res.liveMapBeforeHasHexes = await page.evaluate(() => window.__cityStateStartUnitsTestDebug.dumpState().cities.length);
    const rep = await page.evaluate(async ([t, sl]) => window.__detHarness.loadJsonAsPauseLoad(t, sl), [saveText, SLOT]).catch((e) => ({ error: String(e).slice(0, 300) }));
    res.decision = rep;
    await page.waitForFunction(() => { try { return window.__aiTradeWiringTestDebug.state().turn >= 1; } catch { return false; } }, undefined, { timeout: 300000 });
    await wait(3000);
    res.dump = await page.evaluate(() => { const d = window.__cityStateStartUnitsTestDebug.dumpState(); return { cities: d.cities, units: d.units }; });
    await page.evaluate(() => window.__truceTestDebug.suppressVictoryForTest());
    res.resaveOk = await page.evaluate((s) => window.__truceSaveLoadTestDebug.quickSave(s), SLOT + '-resave');
    const re2 = await idbReadSlot(page, SLOT + '-resave');
    if (re2) fs.writeFileSync(OUT + '.resave.json', re2);
    res.errorCount = errs.length; res.errors = errs.slice(0, 10);
    await ctx.close();
  } finally {
    await browser.close().catch(() => {});
    srv.kill('SIGKILL');
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(res, null, 2));
  console.log(JSON.stringify({ phase: 'pause', stripped: STRIP, decision: res.decision, cities: res.dump && res.dump.cities.length, units: res.dump && res.dump.units.length, errorCount: res.errorCount, resaveOk: res.resaveOk }));
}

(async () => {
  if (PHASE === 'save') await phaseSave();
  else if (PHASE === 'load') await phaseLoad();
  else if (PHASE === 'pause') await phasePause();
  else throw new Error('nieznana faza: ' + PHASE);
})().catch((e) => { console.error('FATAL ' + String(e && e.stack || e).slice(0, 800)); process.exit(1); });
