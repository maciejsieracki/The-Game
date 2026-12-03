'use strict';
/**
 * savestate-live-r3.cjs -- R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 runda 3: pomiar NA ŻYWO.
 * Realny bundle (vite build do /tmp, serwowany przez page.route pod http://measure.local), realny Chromium.
 * ZERO zmian w gra/src (wszystkie haki z ?civTest=1 już istnieją w main: __settingsLive, __eraTestDebug,
 * __cityStateStartUnitsTestDebug, __truceTestDebug, __civTest, __rebelProtectionTestDebug).
 *
 * Tryby (argv[2]):
 *   a2  <seed> <T> <N> <out>  -- (A2) kontrola bez zapisu vs zapis+wczytanie w turze T; N tur po wczytaniu;
 *                                porównanie: miasta, jednostki, skarb KAŻDEJ AI, (licznik cudu: NIE_ZMIERZONO -- brak odczytu).
 *   war <seed> <control|save> <T0> <out>  -- (B) scenografia wojny AI<->gracz (hak setWar + jednostki AI przy stolicy gracza),
 *                                szukanie okna przedbitewnego w turze AI; w trybie save: klik "Zapisz" w oknie + saveRoundTrip.
 *
 * Maksymalny poziom ustawień (MAX_PARAMS) jak w rundach 1-2.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');

const DIST = process.env.SAVESTATE_DIST || '/tmp/savestate-live-r3/dist';
const ORIGIN = 'http://measure.local';
const MODE = process.argv[2] || 'a2';
const SEED = Number(process.argv[3] || '4242');
const ARG4 = process.argv[4];
const ARG5 = process.argv[5];
const OUT = process.argv[6] || null;
if (MODE === 'war' && (!Number.isFinite(Number(ARG5)) || !OUT)) {
  console.error('usage: node savestate-live-r3.cjs war <seed> <control|save> <T0> <out.json>');
  process.exit(2);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), MODE, SEED, ...a);

const MAX_PARAMS = (seed) => ({
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Standardowy', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed,
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
  renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 14, cityStatesCount: 2,
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Dużo', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', battleAlwaysManual: process.env.BATTLE_MANUAL === 'false' ? false : MODE === 'war', victoryMode: 'moc_i_dominacja', buildingCostPace: 'wysoki',
    kosztJednostekPace: 'wysoki', wzrostLudnosciPace: 'wysoki', ruchSwiataPace: 'krotki', landFractionPercent: 30,
    landFractionCustom: false, cityStateDifficultyOverride: 'normal', cityLimitBase: 10,
    diplomacyWarLevel: 'trudna', kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'trudny',
  },
  villageRewardsEnabled: true,
});

const SEED_SCRIPT = (s0) => {
  window.__measureReseed = (s) => {
    let st = s | 0;
    Math.random = function () {
      st = (st + 0x6d2b79f5) | 0; let t = Math.imul(st ^ (st >>> 15), 1 | st);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  window.__measureReseed(s0);
};

async function pollUntil(page, label, fn, timeoutMs) {
  const end = Date.now() + timeoutMs; let last = null;
  while (Date.now() < end) { last = await page.evaluate(fn); if (last && last.ready) return last; await wait(400); }
  throw new Error('pollUntil(' + label + ') timeout ' + JSON.stringify(last).slice(0, 300));
}

async function openGame(browser, seed) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 300)));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  page.on('console', (m) => { const t = m.text(); if (/\[EndTurn\]|\[Save\]|resetEndTurn/.test(t)) errors.push('[console] ' + t.slice(0, 220)); });
  await page.addInitScript(SEED_SCRIPT, (0x9e3779b9 ^ seed) | 0);
  await page.route(ORIGIN + '/**', (route) => {
    const u = new URL(route.request().url());
    const rel = u.pathname === '/' ? 'index.html' : u.pathname.replace(/^\//, '');
    const abs = path.join(DIST, rel);
    if (!abs.startsWith(DIST) || !fs.existsSync(abs)) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ path: abs });
  });
  await page.goto(ORIGIN + '/index.html?civTest=1', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !!window.__settingsLive && !!window.__eraTestDebug && !!window.__civTest
    && !!window.__cityStateStartUnitsTestDebug && !!window.__truceTestDebug && !!window.__rebelProtectionTestDebug, undefined, { timeout: 180000 });
  await page.waitForSelector('.civ-menu', { timeout: 180000 });
  await page.evaluate((p) => window.__settingsLive.startNewGame(p), MAX_PARAMS(seed));
  await pollUntil(page, 'awaitingFirstPlayerCity', () => {
    const dbg = window.__cityStateStartUnitsTestDebug;
    const overlay = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
    const st = dbg.dumpState();
    return { ready: !overlay && st.awaitingFirstPlayerCity === true && st.playerStartHex !== null };
  }, 900000);
  const founded = await page.evaluate(() => window.__cityStateStartUnitsTestDebug.foundPlayerStartCity());
  if (!founded) throw new Error('foundPlayerStartCity()=false');
  await pollUntil(page, 'capital', () => {
    const st = window.__cityStateStartUnitsTestDebug.dumpState();
    return { ready: st.awaitingFirstPlayerCity === false && st.cities.some((c) => c.ownerId === 0) };
  }, 60000);
  await page.evaluate(() => window.__rebelProtectionTestDebug.disableVictoryCheckForTest());
  await wait(400);
  const settings = await page.evaluate(() => window.__settingsLive.getSettings());
  return { context, page, errors, settings };
}

// Zamykanie przeszkadzających okien (modal odkrycia cywilizacji, panel "Ważne"), rotacja przycisków.
async function dismissBlockers(page, att) {
  return page.evaluate((a) => {
    const pick = (re) => [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null && re.test(x.innerText.trim()));
    if (/Odkryłeś nową cywilizację/.test(document.body.innerText || '')) { const z0 = pick(/^ZAMKNIJ$/); if (z0.length) { z0[0].click(); return 'discovery-zamknij'; } }
    const opts = [['tax', /^Zwiększ podatek do 50%$/], ['own', /^Zmienię sam$/], ['wykonaj', /^WYKONAJ/], ['otworz', /^OTWÓRZ/], ['zamknij', /^ZAMKNIJ$/]];
    for (let k = 0; k < opts.length; k++) {
      const [name, re] = opts[(a + k) % opts.length]; const b = pick(re);
      if (b.length) { b[0].click(); return name; }
    }
    const ok = pick(/^(OK|Zamknij|Wróć|Rozumiem|Kontynuuj|Pomiń|Zamknij kartę|Wróć na mapę|Zamknij wszystkie informacyjne)$/i).slice(0, 3);
    ok.forEach((b) => b.click()); return 'ok' + ok.length;
  }, att);
}

const preBattleOpen = (page) => page.evaluate(() => [...document.querySelectorAll('.pb-btn')].some((b) => b.getClientRects().length > 0));

// Jeden koniec tury z obsługą blokad. opts.onAwait(page) wołane gdy pojawi się aiTurnAwaitingBattle (okno przedbitewne).
async function endTurnOnce(page, opts = {}) {
  let att = 0; let seenAwait = false; let awaitInfo = null;
  for (;;) {
    const r = await page.evaluate(() => new Promise((resolve) => {
      const dbg = window.__eraTestDebug; const diag = window.__truceTestDebug;
      const turn0 = dbg.getWorldState().turn; const t0 = performance.now();
      dbg.endTurn(); let saw = dbg.isEndTurnInProgress(); let aw = false;
      const tick = () => {
        try { aw = diag.wearDiagForTest(0, 1).awaiting === true; } catch (e) { /* */ }
        if (aw) { resolve({ status: 'await', turn0, turn1: dbg.getWorldState().turn, ms: performance.now() - t0 }); return; }
        const ip = dbg.isEndTurnInProgress(); if (ip) saw = true;
        if (!ip && (saw || performance.now() - t0 > 2000)) { resolve({ status: 'done', ms: performance.now() - t0, turn0, turn1: dbg.getWorldState().turn }); return; }
        if (performance.now() - t0 > 400000) { resolve({ status: 'timeout', ms: -1, turn0, turn1: dbg.getWorldState().turn }); return; }
        setTimeout(tick, 2);
      };
      setTimeout(tick, 0);
    }));
    if (r.status === 'await') {
      seenAwait = true;
      await wait(500); // dopuść otwarcie okna
      const pb = await preBattleOpen(page);
      const btns = await page.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length > 0).map((x) => (x.className || '').slice(0, 20) + '|' + x.innerText.trim().slice(0, 30)).slice(0, 25));
      awaitInfo = { turn0: r.turn0, preBattleOpen: pb, btns };
      if (OUT) { try { await page.screenshot({ path: OUT.replace(/\.json$/, '') + '-await-T' + r.turn0 + '.png' }); } catch (e) { /* */ } }
      if (opts.onAwait) await opts.onAwait(page, awaitInfo);
      // Rozstrzygnij okno przyciskiem Auto (jeśli otwarte), potem czekaj na koniec fazy AI.
      for (let i = 0; i < 40; i++) {
        const clicked = await page.evaluate(() => { const b = document.querySelector('.pb-btn[data-act="auto"]'); if (b && b.getClientRects().length > 0) { b.click(); return true; } return false; });
        await wait(clicked ? 1200 : 500);
        const st = await page.evaluate(() => ({ ip: window.__eraTestDebug.isEndTurnInProgress(), aw: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting, turn: window.__eraTestDebug.getWorldState().turn }));
        if (!st.ip && !st.aw) break;
        if (!clicked && !(await preBattleOpen(page))) await dismissBlockers(page, i);
      }
      const turn = await page.evaluate(() => window.__eraTestDebug.getWorldState().turn);
      if (turn > r.turn0) return { turn0: r.turn0, turn1: turn, seenAwait, awaitInfo };
      continue;
    }
    if (r.turn1 > r.turn0) return { ...r, seenAwait, awaitInfo };
    if (++att > 40) throw new Error('tura nie przechodzi: ' + JSON.stringify(r));
    await dismissBlockers(page, att);
    await wait(350);
  }
}

const snap = (page) => page.evaluate(() => {
  const st = window.__cityStateStartUnitsTestDebug.dumpState();
  const owners = [...new Set(st.cities.map((c) => c.ownerId).concat(st.units.map((u) => u.ownerId)))].sort((a, b) => a - b);
  const treasury = {}; for (const o of owners) { try { treasury[o] = Math.round(window.__settingsLive.ownerTreasuryLive(o) * 100) / 100; } catch (e) { treasury[o] = null; } }
  return { turn: st.turn, cities: st.cities, units: st.units, treasury, awaiting: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting, endTurnInProgress: window.__eraTestDebug.isEndTurnInProgress() };
});

function save(obj) {
  if (!OUT) return;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(obj, null, 1));
}
const fingerprint = (s) => JSON.stringify({ c: s.cities, u: s.units });


// Odczyt slotu zapisu z IndexedDB (thegame-saves/kv, klucz thegame.save.<slot>) -- meta.aiWonderStuckTurnsByOwner (licznik cudu AI).
const readSlotMeta = (page) => page.evaluate(() => new Promise((resolve) => {
  const rq = indexedDB.open('thegame-saves', 1);
  rq.onerror = () => resolve({ err: 'open' });
  rq.onsuccess = () => {
    try {
      const g = rq.result.transaction('kv', 'readonly').objectStore('kv').get('thegame.save.civtest-settings-live-roundtrip');
      g.onsuccess = () => { try { const o = JSON.parse(g.result); resolve({ turn: o.turn ?? o.meta?.turn ?? null, wonderStuck: o.meta?.aiWonderStuckTurnsByOwner ?? null, metaKeys: Object.keys(o.meta || {}).length }); } catch (e) { resolve({ err: String(e).slice(0, 100) }); } };
      g.onerror = () => resolve({ err: 'get' });
    } catch (e) { resolve({ err: String(e).slice(0, 100) }); }
  };
}));

async function modeCounter(browser, res) {
  const TS = String(ARG4 || '8,12,16,20').split(',').map(Number);
  const g = await openGame(browser, SEED); res.points = [];
  try {
    let s = await snap(g.page);
    for (const T of TS) {
      while (s.turn < T) { await endTurnOnce(g.page); s = await snap(g.page); }
      const rt1 = await g.page.evaluate(() => window.__settingsLive.saveRoundTrip().then((r) => ({ saved: r.saved })));
      const m1 = await readSlotMeta(g.page);
      const rt2 = await g.page.evaluate(() => window.__settingsLive.saveRoundTrip().then((r) => ({ saved: r.saved })));
      const m2 = await readSlotMeta(g.page);
      const pt = { T, turn: s.turn, rt1, m1, rt2, m2, zgodny: JSON.stringify(m1.wonderStuck) === JSON.stringify(m2.wonderStuck) };
      res.points.push(pt); log('counter', JSON.stringify(pt)); save(res);
    }
    res.errors = g.errors.slice(0, 10);
  } finally { await g.context.close(); }
}

// ---------------------------------------------------------------------------------------------- A2
async function modeA2(browser, res) {
  const T = Number(ARG4 || 5); const N = Number(ARG5 || 6);
  const runOne = async (withSave) => {
    const g = await openGame(browser, SEED);
    const perTurn = {}; let saveInfo = null;
    try {
      let s = await snap(g.page);
      while (s.turn < T) { await endTurnOnce(g.page); s = await snap(g.page); }
      const before = s;
      if (withSave) {
        const rt = await g.page.evaluate(() => window.__settingsLive.saveRoundTrip());
        saveInfo = { saved: rt.saved };
      }
      await g.page.evaluate((sd) => window.__measureReseed(sd), (SEED * 7919 + T) | 0);
      s = await snap(g.page);
      perTurn[s.turn] = s; if (saveInfo) { saveInfo.turnAfterLoad = s.turn; saveInfo.treasuryBefore = before.treasury; saveInfo.treasuryAfter = s.treasury; saveInfo.awaitingAfterLoad = s.awaiting; }
      for (let i = 0; i < N; i++) { await endTurnOnce(g.page); s = await snap(g.page); perTurn[s.turn] = s; log(withSave ? 'save' : 'control', 'T' + s.turn, 'units=' + s.units.length, 'tr=' + JSON.stringify(s.treasury)); }
      return { perTurn, saveInfo, errors: g.errors.slice(0, 10) };
    } finally { await g.context.close(); }
  };
  res.control = await runOne(false); save(res);
  res.save = await runOne(true); save(res);
  const keys = Object.keys(res.control.perTurn).filter((k) => res.save.perTurn[k]);
  res.compare = keys.map((k) => {
    const a = res.control.perTurn[k]; const b = res.save.perTurn[k];
    const trSame = JSON.stringify(a.treasury) === JSON.stringify(b.treasury);
    return { turn: Number(k), miastaJednostkiZgodne: fingerprint(a) === fingerprint(b), skarbZgodny: trSame, units: [a.units.length, b.units.length], cities: [a.cities.length, b.cities.length], treasuryControl: a.treasury, treasurySave: b.treasury };
  });
  res.summary = { T, N, seed: SEED, porownanie: res.compare.length, miastaJednostkiZgodne: res.compare.filter((x) => x.miastaJednostkiZgodne).length, skarbZgodny: res.compare.filter((x) => x.skarbZgodny).length };
  save(res);
}

// ---------------------------------------------------------------------------------------------- B (wojna)
// Scenografia: po turze T0 wymuś wojnę AI<->gracz (istniejący hak __civTest.setWar = status 'wojna' w getDiploRelation),
// ustaw silne jednostki AI na sąsiednich heksach stolicy gracza; potem zwykły koniec tury => AI atakuje (okno przedbitewne).
async function setupWar(page, T0) {
  return page.evaluate(() => {
    const st = window.__cityStateStartUnitsTestDebug.dumpState();
    const cap = st.cities.find((c) => c.ownerId === 0);
    const aiMil = st.units.filter((u) => u.ownerId !== 0 && !/osadnik|robotnik|budowniczy|kupiec|misjonarz|settler|worker/i.test(u.typeId));
    // AI-civ (nie miasto-państwo): właściciel z miastem niebędącym startCityState, najbliższy stolicy.
    const dist = (a, b) => { const dq = a.q - b.q, dr = a.r - b.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
    const civOwners = [...new Set(st.cities.filter((c) => c.ownerId > 0 && !c.startCityState).map((c) => c.ownerId))];
    const target = civOwners.length ? civOwners.sort((x, y) => {
      const dx = Math.min(...st.cities.filter((c) => c.ownerId === x).map((c) => dist(c, cap)));
      const dy = Math.min(...st.cities.filter((c) => c.ownerId === y).map((c) => dist(c, cap)));
      return dx - dy;
    })[0] : null;
    return { cap, target, civOwners, aiTypes: [...new Set(aiMil.filter((u) => u.ownerId === target).map((u) => u.typeId))], cities: st.cities.length };
  });
}

async function modeWar(browser, res) {
  const kind = ARG4 || 'control'; // control | save
  const T0 = Number(ARG5 || 3);
  const g = await openGame(browser, SEED); res.settingsAfterStart = g.settings; res.windows = []; res.log = [];
  const L = (m, o) => { res.log.push({ t: Date.now(), m, o }); log(m, o ? JSON.stringify(o).slice(0, 300) : ''); };
  try {
    let s = await snap(g.page);
    while (s.turn < T0) { await endTurnOnce(g.page); s = await snap(g.page); }
    const info = await setupWar(g.page, T0); res.setup = info; L('setup', info);
    if (!info.target) { res.verdict = 'NIEKWALIFIKOWANA: brak AI-civ'; return; }
    info.unitOverride = process.env.UNIT || null; info.perHex = Number(process.env.PERHEX || 3);
    const placed = await g.page.evaluate((i) => {
      const T = window.__civTest; const out = { war: null, ids: [], tries: [] };
      T.setWar(0, i.target); out.war = true; out.status = null;
      const type = (i.unitOverride || i.aiTypes.find((x) => x !== 'Zwiadowca') || i.aiTypes[0] || null); out.type = type;
      const around = T.around(i.cap.q, i.cap.r, 1, false).filter((h) => !(h.q === i.cap.q && h.r === i.cap.r));
      for (const h of around) {
        for (let k = 0; k < i.perHex; k++) {
          const id = type ? T.addUnit(i.target, h.q, h.r, false, type) : T.addUnit(i.target, h.q, h.r, false);
          out.tries.push([h.q, h.r, h.teren, id]); if (id) out.ids.push(id);
        }
      }
      return out;
    }, info);
    res.placed = placed; L('placed', { n: placed.ids.length, type: placed.type });
    await g.page.evaluate((sd) => window.__measureReseed(sd), (SEED * 104729 + T0) | 0);
    const pre = await snap(g.page); res.preTurn = { turn: pre.turn, units: pre.units.length, treasury: pre.treasury };
    let savedInfo = null;
    const hintsNow = (page) => page.evaluate(() => [...document.querySelectorAll('div,span')].filter((x) => x.children.length === 0 && (x.textContent || '').length < 120 && /Zapis niedostępny|Szybki zapis|Gra zapisana|Zapisano|Zapis nieudany|Zapis na dysk|Brak zapisów|Zapis po porażce/.test(x.textContent || '') && x.getClientRects().length > 0).map((x) => x.textContent.trim()).slice(0, 3));
    // Kanały zapisu (Ctrl+S, Menu->Zapisz grę) mierzone klawiaturą/klikiem; zwraca wyniki z widocznym komunikatem.
    const measureChannels = async (page, label) => {
      const out = { label };
      if (process.env.NOCH) return { label, skipped: true };
      // Po bitwie: podsumowanie bitwy zamykamy PRAWDZIWYM klikiem przycisku „Kontynuuj” (nie sztucznie).
      if (!/^window/.test(label)) {
        out.summaryKontynuuj = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent !== null && /^KONTYNUUJ$/i.test((x.innerText || '').trim())); if (b) { const t = b.innerText.trim(); b.click(); return t; } return false; });
        out.btnsPost = await page.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length > 0).map((x) => (x.className || '').toString().slice(0, 24) + '|' + x.innerText.trim().slice(0, 24)).slice(0, 40));
        await wait(1200);
      }
      await page.keyboard.press('Control+s'); await wait(1200); out.ctrlS = await hintsNow(page);
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent !== null && /^MENU$/.test((x.innerText || '').trim())); if (b) b.click(); });
      await wait(600);
      out.menuOpened = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null && /Zapisz grę/.test((x.innerText || '').trim())); if (b.length) { b[0].click(); return true; } return false; });
      await wait(1200); out.menuSave = await hintsNow(page);
      // Bez klawisza Escape (zamyka okno przedbitewne): zamknięcie menu kliknięciem przycisku MENU.
      out.menuClose = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent !== null && /^MENU$/.test((x.innerText || '').trim())); if (b) { b.click(); return true; } return false; });
      await wait(600);
      out.pbSave = await page.evaluate(() => { const b = document.querySelector('.pb-btn[data-act="save"]'); if (b && b.getClientRects().length > 0) { b.click(); return true; } return null; });
      await wait(1200); out.pbSaveMsg = await hintsNow(page);
      // Round-trip NIE w oknie (żeby okno nie zostało zmienione wczytaniem); pomiar zapisu/wczytania po bitwie w measureChannels poniżej.
      const rt = /^window/.test(label) || process.env.NORT ? { skipped: 'okno-lub-NORT' } : await page.evaluate(() => window.__settingsLive.saveRoundTrip().then((r) => ({ saved: r.saved })));
      out.roundTrip = rt; out.snapAfter = await snap(page).then((x) => ({ turn: x.turn, units: x.units.length, awaiting: x.awaiting }));
      return out;
    };
    res.channels = res.channels || [];
    const onAwait = async (page, ai) => {
      L('AWAIT', ai);
      res.windows.push({ turn: ai.turn0, preBattleOpen: ai.preBattleOpen });
      if (!res.atWindow) res.atWindow = await snap(page);
      if (res.channels.filter((c) => /^window/.test(c.label)).length < 2) { const ch = await measureChannels(page, 'window-turn' + ai.turn0); res.channels.push(ch); L('CHANNELS', ch); }
      if (kind !== 'save' || savedInfo) { if (kind !== 'save' && !res.reseeded) { res.reseeded = true; await page.evaluate((sd) => window.__measureReseed(sd), (SEED * 1299709 + 7) | 0); } return; }
      const before = await snap(page);
      try { await page.screenshot({ path: OUT.replace(/\.json$/, '') + '-okno-przedbitewne.png' }); } catch (e) { /* */ }
      // 1) realny przycisk "Zapisz" okna przedbitewnego (doQuickSave)
      const clicked = await page.evaluate(() => { const b = document.querySelector('.pb-btn[data-act="save"]'); if (b && b.getClientRects().length > 0) { b.click(); return true; } return false; });
      await wait(1500);
      const toast = await page.evaluate(() => [...document.querySelectorAll('div,span')].filter((x) => x.children.length === 0 && (x.textContent || '').length < 80 && /Zapisano · tura|Zapis nieudany/.test(x.textContent || '')).map((x) => x.textContent.trim()).slice(0, 2));
      // 2) zapis + wczytanie (persistSaveToSlot/loadGameFromSlot) w TYM SAMYM oknie
      const rt = { skipped: 'okno-symetria' }; // w oknie nie wczytujemy (symetria z kontrolą)
      await wait(1200);
      const after = await snap(page);
      const pbAfter = await preBattleOpen(page);
      res.afterLoadSnap = after;
      savedInfo = { clickedSaveBtn: clicked, toast, roundTrip: rt, before: { turn: before.turn, awaiting: before.awaiting, endTurnInProgress: before.endTurnInProgress, units: before.units.length, treasury: before.treasury }, after: { turn: after.turn, awaiting: after.awaiting, endTurnInProgress: after.endTurnInProgress, units: after.units.length, treasury: after.treasury, preBattleOpen: pbAfter } };
      res.savedInfo = savedInfo; L('SAVED+LOADED', savedInfo);
      try { await page.screenshot({ path: OUT.replace(/\.json$/, '') + '-po-wczytaniu.png' }); } catch (e) { /* */ }
      await page.evaluate((sd) => window.__measureReseed(sd), (SEED * 1299709 + 7) | 0);
    };
    res.perTurn = {};
    // Pierwszy koniec tury (z wojną i jednostkami AI przy stolicy). Przy save: po wczytaniu gra wraca do tury gracza.
    const e1 = await endTurnOnce(g.page, { onAwait });
    L('endTurn#1', e1);
    s = await snap(g.page); res.perTurn['after1'] = s;
    if (!process.env.NOPOST) { const ch = await measureChannels(g.page, 'post-battle-or-no-window-turn' + s.turn); res.channels.push(ch); L('CHANNELS-POST', ch); }
    // W trybie save po wczytaniu tura gracza = ta sama tura, więc gracz kończy turę drugi raz.
    for (let i = 0; i < 7; i++) {
      const e = await endTurnOnce(g.page, { onAwait });
      s = await snap(g.page); res.perTurn['k' + (i + 2)] = s; L('endTurn#' + (i + 2), { turn: s.turn, units: s.units.length, seenAwait: e.seenAwait });
      save(res);
    }
    res.errors = g.errors.slice(0, 20);
  } finally { await g.context.close(); res.finishedAt = new Date().toISOString(); save(res); }
}

async function main() {
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const res = { mode: MODE, seed: SEED, arg4: ARG4, arg5: ARG5, startedAt: new Date().toISOString(), params: MAX_PARAMS(SEED).advanced };
  try {
    if (MODE === 'a2') await modeA2(browser, res);
    else if (MODE === 'war') await modeWar(browser, res);
    else if (MODE === 'counter') await modeCounter(browser, res);
    else throw new Error('nieznany tryb ' + MODE);
    console.log('RESULT ' + JSON.stringify(res.summary || res.windows || 'ok').slice(0, 800));
  } finally { await browser.close(); }
}
main().catch((e) => { console.error('BLAD', (e && e.stack) || e); save({ mode: MODE, seed: SEED, error: String((e && e.stack) || e).slice(0, 1500) }); process.exit(2); });
