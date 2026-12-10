'use strict';
// Z3+Z4 (r3): (Z3) zasłona hot-seat po wczytaniu zapisu Z MENU GŁÓWNEGO (realny UI: menu -> Więcej -> Wczytaj grę -> slot -> Wczytaj),
// kontrola jednoosobowa bez zasłony; zmiana aktywnego fotela w zapisie. (Z4) otwarta oferta z ruda_zelaza w koszyku przez zapis->wczytanie z menu.
// Usage: node live-z3.cjs <indexHtmlAbs> <outDirAbs> <gra/node_modules> [explore]
const path = require('path'); const fs = require('fs');
const INDEX = process.argv[2], OUT = process.argv[3];
const { chromium } = require(path.join(process.argv[4], 'playwright'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const veil = (page) => page.evaluate(() => {
  const st = window.__hotSeatTestDebug ? window.__hotSeatTestDebug.snapshotVisibleState() : {};
  const txt = (document.body.textContent || '');
  return { hotSeatHandoffOpen: st.hotSeatHandoffOpen, domKliknij: txt.includes('Kliknij aby kontynuować') };
});
async function loadFromMenu(page, res, tag, slotLabelHint) {
  // wejście na stronę BEZ ?playtest=mapa -> menu główne (zapisy w tym samym kontekście przeglądarki)
  await page.goto('file://' + INDEX + '?civTest=1', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !!document.querySelector('.civ-main-menu, [class*="main-menu"], [class*="mainMenu"]') || (document.body.textContent || '').includes('Więcej'), undefined, { timeout: 120000 }).catch(() => {});
  await wait(1500);
  res[tag + '_menuButtons'] = await page.evaluate(() => Array.from(document.querySelectorAll('button')).map((b) => (b.textContent || '').trim()).filter(Boolean).slice(0, 40));
  const more = page.locator('button', { hasText: 'Więcej' }).first();
  if (await more.count()) { await more.click(); await wait(500); }
  res[tag + '_afterMore'] = await page.evaluate(() => Array.from(document.querySelectorAll('button')).map((b) => (b.textContent || '').trim()).filter(Boolean).slice(0, 40));
  const load = page.locator('button', { hasText: 'Wczytaj grę' }).first();
  res[tag + '_loadBtnCount'] = await load.count();
  if (!(await load.count())) return false;
  await load.click(); await wait(1200);
  res[tag + '_dialog'] = await page.evaluate(() => Array.from(document.querySelectorAll('button')).map((b) => (b.textContent || '').trim()).filter(Boolean).slice(0, 40));
  return true;
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'] });
  const errors = []; const res = {};
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      window.scanStore = () => {
        const out = { ls: [] };
        try {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i); const v = localStorage.getItem(k) || '';
            out.ls.push({ k: k.slice(0, 60), len: v.length, ruda_zelaza: (v.match(/ruda_zelaza/g) || []).length, negotiationTable: v.includes('negotiationTable'), handel: (v.match(/"actionId":"handel"/g) || []).length });
          }
        } catch (e) { out.err = String(e); }
        return out;
      };
    });
    page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('file://' + INDEX + '?playtest=mapa&civTest=1', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__hotSeatTestDebug && !!window.__truceTestDebug && !!window.__aiTradeWiringTestDebug && !!window.__audienceRelTestDebug
      && window.__eraTestDebug.getWorldState().citiesLen > 0, undefined, { timeout: 900000 });
    await wait(800);
    // --- sloty ---
    // S1: jednoosobowa + otwarta oferta z ruda_zelaza (Z4 przygotowanie robimy w koszyku, patrz niżej) -> najpierw czysty zapis jednoosobowy
    res.single_save = await page.evaluate(() => window.__truceTestDebug.saveForTest('z3-single'));
    res.single_veil_before = await veil(page);
    // S2: hot-seat 2 ludzi (fotel 0 aktywny)
    const aiCityId = await page.evaluate(() => (window.__cityStateStartUnitsTestDebug.dumpState().cities.find((c) => c.ownerId === 1) || {}).id || null);
    res.reassigned = aiCityId;
    await page.evaluate((cid) => window.__hotSeatTestDebug.seedSecondSeat(7, cid ? { reassignCityId: cid } : {}), aiCityId);
    res.hs_snapshot = await page.evaluate(() => window.__hotSeatTestDebug.snapshotVisibleState());
    res.hs_save = await page.evaluate(() => window.__truceTestDebug.saveForTest('z3-hs'));
    // Z4: oferta z ruda_zelaza w koszyku (hot-seat zapis, fotel 0)
    await page.evaluate(() => { window.__audienceRelTestDebug.setupThirdParties(); });
    for (const o of [1, 2, 3, 4, 5]) await page.evaluate((x) => window.__dyploMapaOdkrycieTestDebug.prepareContact(x), o).catch(() => {});
    await page.evaluate(() => { window.__aiTradeWiringTestDebug.setStock(0, 'ruda_zelaza', 4); });
    res.z4_stockBefore = await page.evaluate(() => window.__aiTradeWiringTestDebug.stock(0, 'ruda_zelaza'));
    res.z4_push = await page.evaluate(() => window.__truceTestDebug.pushNegotiationForTest('handel', 0, 1, 1, null, null, { giveItems: [{ typ: 'surowiec_ilosc', id: 'ruda_zelaza', ilosc: 2 }] }));
    res.z4_tableBefore = await page.evaluate(() => window.__truceTestDebug.tableSummaryForTest());
    res.z4_save = await page.evaluate(() => window.__truceTestDebug.saveForTest('z4-ruda'));
    res.z4_blobScan = await page.evaluate(() => scanStore());
    // zmiana aktywnego fotela: REALNY koniec tury fotela 0 -> przekazanie do fotela 7
    res.seat_before = await page.evaluate(() => window.__hotSeatTestDebug.snapshotVisibleState().activeHumanOwnerId);
    await page.evaluate(() => window.__eraTestDebug.endTurn());
    await wait(3000);
    for (let i = 0; i < 3; i++) {
      const b = await page.$('text=Kliknij aby kontynuować'); if (b) { await b.click().catch(() => {}); await wait(1500); }
    }
    res.seat_after = await page.evaluate(() => window.__hotSeatTestDebug.snapshotVisibleState().activeHumanOwnerId);
    res.seat_world = await page.evaluate(() => window.__eraTestDebug.getWorldState());
    res.seat_save = await page.evaluate(() => window.__truceTestDebug.saveForTest('z3-seat7'));
    await page.screenshot({ path: path.join(OUT, 'z3-0-przed.png') }).catch(() => {});
    // Realne wczytanie z menu głównego: wiersze listy (najnowszy pierwszy): z4-ruda, z3-hs, z3-single.
    for (const [tag, rowIdx] of [['seat7', 0], ['single', 3], ['hs', 2], ['z4', 1]]) {
      const ok = await loadFromMenu(page, res, tag);
      if (!ok) { res[tag + '_error'] = 'brak przycisku Wczytaj grę'; continue; }
      const rows = page.locator('.civ-save-row, [class*="save-row"], [class*="saveRow"], [class*="slot"]');
      res[tag + '_rowCount'] = await rows.count();
      // klik w wiersz: tekst "Tura 1" jest w każdym; wybierz n-ty element z tekstem "ostatnio grane"/"Tura 1"
      const rowEls = page.locator('.civ-sl').locator('text=/^Tura 1 ·/');
      const cnt = await rowEls.count();
      res[tag + '_turaRows'] = cnt;
      await rowEls.nth(rowIdx).click();
      await wait(300);
      await page.screenshot({ path: path.join(OUT, 'z3-' + tag + '-dialog.png') }).catch(() => {});
      await page.locator('button', { hasText: /^Wczytaj$/ }).last().click();
      await wait(4000);
      await page.waitForFunction(() => !!window.__hotSeatTestDebug && !!window.__truceTestDebug, undefined, { timeout: 60000 }).catch(() => {});
      res[tag + '_veil'] = await veil(page);
      res[tag + '_hs'] = await page.evaluate(() => { const s = window.__hotSeatTestDebug.snapshotVisibleState(); return { activeHumanOwnerId: s.activeHumanOwnerId, hotSeatHandoffOpen: s.hotSeatHandoffOpen }; });
      res[tag + '_world'] = await page.evaluate(() => window.__eraTestDebug.getWorldState()).catch(() => null);
      await page.screenshot({ path: path.join(OUT, 'z3-' + tag + '-po-wczytaniu.png') }).catch(() => {});
      if (tag === 'hs' || tag === 'single' || tag === 'seat7') {
        res[tag + '_dismiss'] = null;
        if (res[tag + '_veil'].hotSeatHandoffOpen) {
          const b = await page.$('text=Kliknij aby kontynuować'); if (b) { await b.click().catch(() => {}); await wait(500); }
          res[tag + '_veilAfterClick'] = await veil(page);
        }
      }
      if (tag === 'z4') {
        res.z4_tableAfter = await page.evaluate(() => window.__truceTestDebug.tableSummaryForTest());
        res.z4_stockAfter = await page.evaluate(() => window.__aiTradeWiringTestDebug.stock(0, 'ruda_zelaza'));
        res.z4_resave = await page.evaluate(() => window.__truceTestDebug.saveForTest('z4-after'));
        res.z4_blobScanAfter = await page.evaluate(() => scanStore());
      }
    }
  } catch (e) { res.error = String((e && e.message) || e).slice(0, 800); }
  finally {
    res.consoleErrors = errors.slice(0, 20);
    fs.writeFileSync(path.join(OUT, 'z3-result.json'), JSON.stringify(res, null, 2));
    console.log(JSON.stringify(res, null, 2).slice(0, 7000));
    await browser.close();
  }
})();
