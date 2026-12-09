'use strict';
// R-WEB-NEWGAME-HOTSEAT-SECOND-SEAT-LIVE-MEASURE-Q1 — pomiar na zywo (headless Chromium), bez zmian gra/.
const path = require('path');
const fs = require('fs');
const { createRequire } = require('module');
const GRA = '/home/user/The-Game/.claude/worktrees/wf_be19e7fb-e79-1/gra';
const req = createRequire(path.join(GRA, 'package.json'));
const { chromium } = req('playwright');
const { resolveChromePath } = require(path.join(GRA, 'tools', '_chrome-path.cjs'));
const { closeCivWelcome, prepareEndTurnGate } = require(path.join(GRA, 'tools', '_live-ready.cjs'));

const BUILD = '/tmp/hs-q1/build/index.html';
const OUT = '/tmp/hs-q1/out';
fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + BUILD + '?civTest=1&civSeed=4242';
const TURNS = 6;
const steps = [];
const consoleErr = [];
const pageErr = [];
const warns = [];
const rec = (krok, status, dane) => { steps.push({ krok, status, dane }); console.log(JSON.stringify({ krok, status, dane })); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function pollUntil(page, fn, arg, timeoutMs) {
  const dl = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < dl) {
    last = await page.evaluate(fn, arg).catch((e) => ({ err: String(e) }));
    if (last && last.ready) return last;
    await wait(500);
  }
  return { ready: false, last };
}

async function hsState(page) {
  return page.evaluate(() => {
    const h = window.__hotSeatTestDebug;
    const t = window.__cityStateStartUnitsTestDebug;
    const st = t ? t.dumpState() : null;
    const seats = h ? h.snapshotHumanSeatsForTest() : null;
    const active = seats ? seats.activeHumanOwnerId : null;
    const cities = st ? st.cities : [];
    const units = st ? st.units : [];
    const byOwner = {};
    for (const c of cities) byOwner[c.ownerId] = byOwner[c.ownerId] || { cities: 0, units: 0 };
    for (const c of cities) byOwner[c.ownerId].cities += 1;
    for (const u of units) { byOwner[u.ownerId] = byOwner[u.ownerId] || { cities: 0, units: 0 }; byOwner[u.ownerId].units += 1; }
    const overlay = document.querySelector('.hot-seat-handoff-overlay');
    const endBtn = document.querySelector('.civ-bottom-bar .end-turn');
    return {
      turn: st ? st.turn : null,
      humanOwnerIds: seats ? seats.humanOwnerIds : null,
      active,
      capitalHex: seats ? seats.startHexByOwner : null,
      civIdByOwner: seats ? seats.civIdByOwner : null,
      byOwner,
      handoffOpen: !!overlay,
      handoffText: overlay ? overlay.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) : null,
      endTurnEnabled: !!endBtn && endBtn.getAttribute('aria-disabled') !== 'true',
      endTurnLabel: endBtn ? endBtn.textContent.replace(/\s+/g, ' ').trim() : null,
    };
  });
}

async function wizard(page) {
  await page.locator('.civ-menu button', { hasText: 'Rozpocznij gr' }).first().click();
  await page.waitForSelector('.civ-newgame', { timeout: 60000 });
  await wait(150);
  await page.locator('.civ-newgame .cta-hero').click(); await wait(150);
  await page.locator('.civ-newgame .nb.next').click(); await wait(150);
  const p1 = await page.evaluate(() => {
    const c = Array.from(document.querySelectorAll('.civ-newgame .civ-grid .card')).find((x) => (x.querySelector('.cn')?.textContent || '').trim() === 'Grecy');
    if (!c) return false; c.click(); return true;
  });
  await wait(150);
  await page.locator('.civ-newgame .nb.next').click(); await wait(150);
  await page.waitForSelector('.civ-newgame .seat2-toggle-row', { timeout: 30000 });
  await page.locator('.civ-newgame .seat2-toggle-btn').click(); await wait(120);
  await page.locator('.civ-newgame .nb.next').click(); await wait(200);
  await page.waitForSelector('.civ-newgame .seat2-dist-row', { timeout: 30000 }); await wait(150);
  const p2 = await page.evaluate(() => {
    const c = Array.from(document.querySelectorAll('.civ-newgame .civ-grid .card:not(.disabled)')).find((x) => (x.querySelector('.cn')?.textContent || '').trim() === 'Rzymianie');
    if (!c) return false; c.click(); return true;
  });
  await wait(120);
  await page.locator('.civ-newgame .seat2-dist-opt', { hasText: 'Blisko' }).click(); await wait(120);
  await page.locator('.civ-newgame .nb.next').click(); await wait(200);
  await wait(300);
  const btns = await page.evaluate(() => Array.from(document.querySelectorAll('.civ-newgame button')).map((b) => (b.className + ' | ' + b.textContent.trim()).slice(0, 80)));
  console.log('DEBUG_BTNS', JSON.stringify(btns));
  const hasStart = await page.evaluate(() => !!document.querySelector('.civ-newgame .start'));
  if (hasStart) await page.locator('.civ-newgame .start').click();
  else await page.evaluate(() => { const b = Array.from(document.querySelectorAll('.civ-newgame button')).find((x) => /Rozpocz/.test(x.textContent || '')); if (b) b.click(); });
  return { p1, p2 };
}

(async () => {
  const exe = resolveChromePath();
  const browser = await chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : {}), args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('console', (m) => { if (m.type() === 'error') consoleErr.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => pageErr.push(String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'warning' && /EndTurn|blocked/i.test(m.text())) warns.push(m.text().slice(0, 200)); });
  try {
    await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!window.__hotSeatTestDebug && !!window.__cityStateStartUnitsTestDebug, undefined, { timeout: 120000 });
    await page.waitForSelector('.civ-menu', { timeout: 120000 });
    await wait(200);
    const w = await wizard(page);
    rec('K1 kreator: fotel 1 Grecy, hot-seat wlaczony, fotel 2 Rzymianie, Blisko', w.p1 && w.p2 ? 'OK' : 'BLAD', w);
    const gen = await pollUntil(page, () => {
      const overlayVisible = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
      const st = window.__cityStateStartUnitsTestDebug.dumpState();
      return { ready: !overlayVisible && st.awaitingFirstPlayerCity === true && st.playerStartHex !== null };
    }, null, 900000);
    rec('K2 swiat wygenerowany, oczekiwanie na stolice', gen.ready ? 'OK' : 'BLAD', { ready: gen.ready });
    await closeCivWelcome(page).catch(() => {});
    const s0 = await hsState(page);
    rec('K3 stan po starcie', 'OK', { turn: s0.turn, humanOwnerIds: s0.humanOwnerIds, active: s0.active, civIdByOwner: s0.civIdByOwner, startHex: s0.capitalHex });
    await page.evaluate(() => window.__cityStateStartUnitsTestDebug.foundPlayerStartCity());
    await wait(300);
    await page.evaluate((oid) => window.__hotSeatTestDebug.switchActiveHuman(oid), s0.humanOwnerIds.find((x) => x !== 0));
    await wait(150);
    const f2 = await page.evaluate(() => window.__hotSeatTestDebug.foundPlayerCityForActiveSeat());
    await wait(300);
    const s1 = await hsState(page);
    const ownCities = (oid) => (s1.byOwner[oid] || {}).cities || 0;
    rec('K4 stolice obu foteli zalozone', f2 && ownCities(0) > 0 && ownCities(s0.humanOwnerIds.find((x) => x !== 0)) > 0 ? 'OK' : 'BLAD', { byOwner: s1.byOwner, active: s1.active });
    // Przywroc fotel 1 jako aktywny przed petla tur.
    await page.evaluate(() => window.__hotSeatTestDebug.switchActiveHuman(0));
    await wait(200);
    await closeCivWelcome(page).catch(() => {});

    let saved = false;
    for (let t = 1; t <= TURNS; t += 1) {
      for (let seatIdx = 0; seatIdx < 2; seatIdx += 1) {
        await closeCivWelcome(page).catch(() => {});
        const before = await hsState(page);
        const tag = `T${before.turn}-fotel${before.active}`;
        await page.screenshot({ path: path.join(OUT, `${tag}-przed.png`) }).catch(() => {});
        const gate = await prepareEndTurnGate(page).catch((e) => ({ err: String(e) }));
        const tytul = await page.evaluate(() => { const b = document.querySelector('.civ-bottom-bar .end-turn'); return b ? (b.getAttribute('title') || '').slice(0, 200) : null; });
        warns.length = 0;
        const clicked = await page.evaluate(() => {
          const b = document.querySelector('.civ-bottom-bar .end-turn');
          if (!b) return 'brak-przycisku';
          if (b.getAttribute('aria-disabled') === 'true') return 'zablokowany';
          b.click(); return 'klik';
        });
        await wait(600);
        const ov = await page.evaluate(() => {
          const o = document.querySelector('.hot-seat-handoff-overlay');
          return o ? { text: o.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) } : null;
        });
        let handoffRec = null;
        if (ov) {
          await page.screenshot({ path: path.join(OUT, `${tag}-handoff.png`) }).catch(() => {});
          await page.locator('.hot-seat-handoff-overlay .hsh-btn').click().catch(() => {});
          await wait(400);
          handoffRec = ov;
        }
        const after = await pollUntil(page, () => {
          const o = document.querySelector('.hot-seat-handoff-overlay');
          const b = document.querySelector('.civ-bottom-bar .end-turn');
          const st = window.__cityStateStartUnitsTestDebug.dumpState();
          const seats = window.__hotSeatTestDebug.snapshotHumanSeatsForTest();
          return { ready: !o && !!b && b.getAttribute('aria-disabled') !== 'true' && !document.querySelector('.hot-seat-handoff-overlay'),
            turn: st.turn, active: seats.activeHumanOwnerId };
        }, null, 240000);
        const a = await hsState(page);
        const changed = a.active !== before.active || a.turn !== before.turn;
        rec(`T${t}.${seatIdx + 1} koniec tury ${tag}`, after.ready && clicked === 'klik' && changed ? 'OK' : 'BLAD', {
          bramka: gate && gate.canEnd, gateSzczegoly: gate, tytulPrzycisku: tytul, ostrzezenia: warns.slice(0, 5), klik: clicked, handoffZrodlo: handoffRec, przed: { turn: before.turn, active: before.active, myCities: (before.byOwner[before.active] || {}).cities, myUnits: (before.byOwner[before.active] || {}).units },
          po: { turn: a.turn, active: a.active, myCities: (a.byOwner[a.active] || {}).cities, myUnits: (a.byOwner[a.active] || {}).units, endTurnLabel: a.endTurnLabel, handoffOpen: a.handoffOpen },
          pollReady: after.ready,
        });
        await page.screenshot({ path: path.join(OUT, `T${a.turn}-fotel${a.active}-po.png`) }).catch(() => {});
        if (!saved && t === 3 && seatIdx === 0) {
          saved = true;
          const beforeSave = await hsState(page);
          const okSave = await page.evaluate(() => window.__truceTestDebug.saveForTest('hs-q1-slot')).catch((e) => 'ERR ' + e);
          rec('Z1 zapis w srodku tury (fotel 2, tura 3)', okSave === true ? 'OK' : 'BLAD', { okSave, turn: beforeSave.turn, active: beforeSave.active, humanOwnerIds: beforeSave.humanOwnerIds, myCities: (beforeSave.byOwner[beforeSave.active] || {}).cities });
          await page.evaluate(() => window.__truceTestDebug.loadForTest('hs-q1-slot')).catch((e) => rec('Z2 wczytanie wyjatek', 'BLAD', String(e)));
          await wait(1500);
          const ld = await pollUntil(page, () => ({ ready: !!window.__hotSeatTestDebug && !document.querySelector('.hot-seat-handoff-overlay') }), null, 120000);
          const l = await hsState(page);
          const same = l.turn === beforeSave.turn && l.active === beforeSave.active && JSON.stringify(l.humanOwnerIds) === JSON.stringify(beforeSave.humanOwnerIds);
          rec('Z2 wczytanie: fotel, tura, lista foteli zachowane', ld.ready && same ? 'OK' : 'BLAD', { po: { turn: l.turn, active: l.active, humanOwnerIds: l.humanOwnerIds, myCities: (l.byOwner[l.active] || {}).cities }, przed: { turn: beforeSave.turn, active: beforeSave.active } });
        }
      }
    }
  } catch (e) {
    rec('WYJATEK', 'BLAD', String(e).slice(0, 400));
  } finally {
    const errs = { console: consoleErr.slice(0, 60), pageerror: pageErr.slice(0, 30), liczbaConsole: consoleErr.length, liczbaPageerror: pageErr.length };
    fs.writeFileSync(path.join(OUT, 'wynik.json'), JSON.stringify({ steps, errs }, null, 2));
    console.log('DONE', JSON.stringify(errs).slice(0, 600));
    await browser.close().catch(() => {});
  }
})();
