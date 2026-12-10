'use strict';
// Z4 (r4, obrona): treść pozycji „ruda_zelaza ×2" w otwartej ofercie handlowej po zapisie i po wczytaniu z MENU.
// Odczyt bez zmian w gra/: skan WSZYSTKICH baz IndexedDB (indexedDB.databases + getAll) pod kątem ciągu "ruda_zelaza"
// oraz odtworzenie zapisu z pamięci (saveForTest po wczytaniu) i ponowny skan.
// Usage: node live-z4.cjs <indexHtmlAbs> <outDirAbs> <gra/node_modules>
const path = require('path'); const fs = require('fs');
const INDEX = process.argv[2], OUT = process.argv[3];
const { chromium } = require(path.join(process.argv[4], 'playwright'));
const QTY = Number(process.env.Z4_QTY || 2);
const OUTFILE = process.env.Z4_OUT || 'z4-result.json';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Skan IndexedDB: zwraca liczbę trafień i fragmenty wokół "ruda_zelaza" (w każdym rekordzie, każdej bazie).
const scanIdb = () => new Promise(async (resolve) => {
  const out = { dbs: [], hits: 0, snippets: [], errors: [] };
  try {
    const dbs = (await indexedDB.databases()) || [];
    for (const info of dbs) {
      const db = await new Promise((res, rej) => { const r = indexedDB.open(info.name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }).catch((e) => { out.errors.push(String(e)); return null; });
      if (!db) continue;
      out.dbs.push({ name: info.name, stores: Array.from(db.objectStoreNames) });
      for (const sn of Array.from(db.objectStoreNames)) {
        const all = await new Promise((res) => { try { const tx = db.transaction(sn, 'readonly'); const rq = tx.objectStore(sn).getAll(); rq.onsuccess = () => res(rq.result); rq.onerror = () => res([]); } catch (e) { res([]); } });
        for (const rec of all) {
          let s = '';
          try { s = JSON.stringify(rec, (k, v) => (v instanceof ArrayBuffer ? '[AB ' + v.byteLength + ']' : v)) || ''; } catch (e) { s = ''; }
          let idx = s.indexOf('ruda_zelaza');
          while (idx >= 0) {
            out.hits++;
            if (out.snippets.length < 6) out.snippets.push({ db: info.name, store: sn, text: s.slice(Math.max(0, idx - 160), idx + 80) });
            idx = s.indexOf('ruda_zelaza', idx + 1);
          }
          // treść pozycji: wszystkie tablice giveItems zawierające ruda_zelaza (także w zapisanym JSON-ie z escape'ami)
          const flat = s.replace(/\\\"/g, '"');
          for (const m of flat.matchAll(/"giveItems":\[[^\]]*\]/g)) if (m[0].includes('ruda_zelaza')) out.giveItemsList = (out.giveItemsList || []).concat([{ db: info.name, store: sn, key: rec && rec.key !== undefined ? String(rec.key).slice(0, 60) : null, arr: m[0] }]);
        }

      }
      db.close();
    }
  } catch (e) { out.errors.push(String((e && e.message) || e)); }
  resolve(out);
});

async function loadFromMenu(page, res, tag) {
  await page.goto('file://' + INDEX + '?civTest=1', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => (document.body.textContent || '').includes('Więcej'), undefined, { timeout: 120000 }).catch(() => {});
  await wait(1500);
  const more = page.locator('button', { hasText: 'Więcej' }).first();
  if (await more.count()) { await more.click(); await wait(500); }
  const load = page.locator('button', { hasText: 'Wczytaj grę' }).first();
  if (!(await load.count())) { res[tag + '_error'] = 'brak Wczytaj grę'; return false; }
  await load.click(); await wait(1200);
  return true;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'] });
  const errors = []; const res = {};
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('file://' + INDEX + '?playtest=mapa&civTest=1', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__truceTestDebug && !!window.__aiTradeWiringTestDebug && !!window.__audienceRelTestDebug
      && !!window.__dyploMapaOdkrycieTestDebug && window.__eraTestDebug.getWorldState().citiesLen > 0, undefined, { timeout: 900000 });
    await wait(800);
    await page.evaluate(() => { window.__audienceRelTestDebug.setupThirdParties(); });
    for (const o of [1, 2, 3, 4, 5]) await page.evaluate((x) => window.__dyploMapaOdkrycieTestDebug.prepareContact(x), o).catch(() => {});
    await page.evaluate(() => { window.__aiTradeWiringTestDebug.setStock(0, 'ruda_zelaza', 4); });
    res.stockBefore = await page.evaluate(() => window.__aiTradeWiringTestDebug.stock(0, 'ruda_zelaza'));
    res.qty = QTY;
    res.pushId = await page.evaluate((q) => window.__truceTestDebug.pushNegotiationForTest('handel', 0, 1, 1, null, null, { giveItems: [{ typ: 'surowiec_ilosc', id: 'ruda_zelaza', ilosc: q }] }), QTY);
    res.tableBefore = await page.evaluate(() => window.__truceTestDebug.tableSummaryForTest());
    res.saveId = await page.evaluate(() => window.__truceTestDebug.saveForTest('z4-r4'));
    await wait(1500);
    res.idbAfterSave = await page.evaluate(scanIdb);
    // Realne wczytanie z menu głównego (jedyny zapis w tej przeglądarce = wiersz 0)
    const ok = await loadFromMenu(page, res, 'z4');
    if (ok) {
      const rowEls = page.locator('.civ-sl').locator('text=/^Tura 1 ·/');
      res.turaRows = await rowEls.count();
      if (res.turaRows > 0) await rowEls.nth(0).click();
      await wait(300);
      await page.locator('button', { hasText: /^Wczytaj$/ }).last().click().catch(() => {});
      await wait(4000);
      await page.waitForFunction(() => !!window.__truceTestDebug, undefined, { timeout: 60000 }).catch(() => {});
      res.tableAfterLoad = await page.evaluate(() => window.__truceTestDebug.tableSummaryForTest()).catch((e) => 'ERR ' + e);
      res.stockAfterLoad = await page.evaluate(() => window.__aiTradeWiringTestDebug.stock(0, 'ruda_zelaza')).catch(() => null);
      // Odtworzenie zapisu z pamięci po wczytaniu: jeśli treść pozycji żyje w stanie, trafi do nowego rekordu.
      res.resaveId = await page.evaluate(() => window.__truceTestDebug.saveForTest('z4-r4-after')).catch((e) => 'ERR ' + e);
      await wait(1500);
      res.idbAfterLoadResave = await page.evaluate(scanIdb);
    }
  } catch (e) { res.error = String((e && e.message) || e).slice(0, 800); }
  finally {
    res.consoleErrors = errors.slice(0, 20);
    fs.writeFileSync(path.join(OUT, OUTFILE), JSON.stringify(res, null, 2));
    console.log(JSON.stringify(res, null, 2).slice(0, 6000));
    await browser.close();
  }
})();
