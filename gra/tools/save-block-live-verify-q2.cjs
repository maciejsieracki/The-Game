'use strict';
/**
 * save-block-live-verify-q2.cjs -- R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1, runda 2 (pomiar na zywo).
 * Realny bundle (vite build do /tmp, serwowany przez page.route), realny Chromium, ZERO zmian w gra/src.
 *
 * Uzycie: node save-block-live-verify-q2.cjs <seed> <manual|default> <tury> <out.json>
 *   manual  -> battleAlwaysManual=true  (okno przedbitewne ataku AI)
 *   default -> battleAlwaysManual=false (bitwy automatyczne, bez okna)
 *
 * Zapis weryfikowany STANEM SLOTU (klucze thegame.savemeta.* w IndexedDB i localStorage),
 * nie toastem. Kanaly: Ctrl+S (slot autosave), Menu->Zapisz gre (nowy slot z etykieta),
 * przycisk Zapisz w oknie przedbitewnym (slot autosave przez doQuickSave), autozapis EOT
 * (slot autosave-N). Dodatkowo sonda: gdy flaga aiTurnAwaitingBattle jest ustawiona przez
 * >=3 probki z rzedu BEZ okna przedbitewnego, bez sceny i bez podsumowania -- Ctrl+S (max 3 na ture).
 *
 * Ustawienia maksymalne jak w rundzie 1: Trudny, koszty budynkow/jednostek/wzrost Wysoki,
 * civTypesCount=14, mapa Wysoka, rzeki Dużo.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');

const SEED = Number(process.argv[2] || '4242');
const BATTLE = process.argv[3] || 'manual';
const TURNS = Number(process.argv[4] || '8');
const OUT = process.argv[5];
if (!OUT || !/^(manual|default)$/.test(BATTLE)) {
  console.error('usage: node save-block-live-verify-q2.cjs <seed> <manual|default> <tury> <out.json>');
  process.exit(2);
}
const BAM = BATTLE === 'manual';
const DIST = process.env.SAVESTATE_DIST || '/tmp/q2-save-block/dist';
const ORIGIN = 'http://measure.local';
const TAG = 'S' + SEED + '-' + BATTLE;
const SAVE_META = 'thegame.savemeta.';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), TAG, ...a);

const MAX_PARAMS = (seed) => ({
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Standardowy', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed,
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
  renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 14, cityStatesCount: 2,
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Dużo', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', battleAlwaysManual: BAM, victoryMode: 'moc_i_dominacja', buildingCostPace: 'wysoki',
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

async function openGame(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 300)));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  page.on('console', (m) => { const t = m.text(); if (/\[Save\]|\[Autosave\]|resetEndTurn|Clearing stale/.test(t)) errors.push('[console] ' + t.slice(0, 200)); });
  await page.addInitScript(SEED_SCRIPT, (0x9e3779b9 ^ SEED) | 0);
  await page.route(ORIGIN + '/**', (route) => {
    const u = new URL(route.request().url());
    const rel = u.pathname === '/' ? 'index.html' : u.pathname.replace(/^\//, '');
    const abs = path.join(DIST, rel);
    if (!abs.startsWith(DIST) || !fs.existsSync(abs)) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ path: abs });
  });
  await page.goto(ORIGIN + '/index.html?civTest=1', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !!window.__settingsLive && !!window.__eraTestDebug && !!window.__civTest
    && !!window.__cityStateStartUnitsTestDebug && !!window.__truceTestDebug && !!window.__rebelProtectionTestDebug
    && !!window.__aiTradeWiringTestDebug, undefined, { timeout: 180000 });
  await page.waitForSelector('.civ-menu', { timeout: 180000 });
  await page.evaluate((p) => window.__settingsLive.startNewGame(p), MAX_PARAMS(SEED));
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

// Zamykanie przeszkadzajacych okien prawdziwymi klikami (rotacja przyciskow).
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

// Jeden koniec tury z obsluga blokad (okno przedbitewne rozstrzygane przyciskiem Auto).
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
      await wait(500);
      const pb = await preBattleOpen(page);
      awaitInfo = { turn0: r.turn0, preBattleOpen: pb };
      if (opts.onAwait) await opts.onAwait(page, awaitInfo);
      for (let i = 0; i < 40; i++) {
        const clicked = await page.evaluate(() => { const b = document.querySelector('.pb-btn[data-act="auto"]'); if (b && b.getClientRects().length > 0) { b.click(); return true; } return false; });
        await wait(clicked ? 1200 : 500);
        const st = await page.evaluate(() => ({ ip: window.__eraTestDebug.isEndTurnInProgress(), aw: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting }));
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
  return { turn: st.turn, units: st.units.length, cities: st.cities.length, awaiting: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting, endTurnInProgress: window.__eraTestDebug.isEndTurnInProgress() };
});

// ---- Stan slotow: wszystkie klucze thegame.savemeta.* (IndexedDB 'thegame-saves'/kv oraz localStorage).
const readSlots = (page) => page.evaluate((prefix) => new Promise((resolve) => {
  const out = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(prefix) === 0) out['ls:' + k.slice(prefix.length)] = localStorage.getItem(k); } } catch (e) { /* */ }
  let rq;
  try { rq = indexedDB.open('thegame-saves'); } catch (e) { resolve({ err: 'open-throw', out }); return; }
  rq.onerror = () => resolve({ err: 'open', out });
  rq.onsuccess = () => {
    try {
      const db = rq.result;
      if (!db.objectStoreNames.contains('kv')) { resolve({ err: 'nostore', out }); return; }
      const st = db.transaction('kv', 'readonly').objectStore('kv');
      const rk = st.getAllKeys();
      rk.onerror = () => resolve({ err: 'keys', out });
      rk.onsuccess = () => {
        const keys = (rk.result || []).filter((k) => typeof k === 'string' && k.indexOf(prefix) === 0);
        if (!keys.length) { resolve({ out }); return; }
        let left = keys.length;
        keys.forEach((k) => {
          const g = st.get(k);
          const done = () => { if (--left === 0) resolve({ out }); };
          g.onsuccess = () => { out['idb:' + k.slice(prefix.length)] = typeof g.result === 'string' ? g.result : JSON.stringify(g.result); done(); };
          g.onerror = done;
        });
      };
    } catch (e) { resolve({ err: String(e).slice(0, 120), out }); }
  };
}), SAVE_META);

const slotInfo = (raw) => { try { const o = JSON.parse(raw); return { label: o.label ?? null, tura: o.tura ?? null, savedAt: o.savedAt ?? null }; } catch (e) { return { raw: String(raw).slice(0, 80) }; } };
function diffSlots(a, b) {
  const added = []; const changed = [];
  const ao = (a && a.out) || {}; const bo = (b && b.out) || {};
  for (const k of Object.keys(bo)) {
    if (!(k in ao)) added.push(k); else if (ao[k] !== bo[k]) changed.push(k);
  }
  const brief = (k) => ({ key: k, ...slotInfo(bo[k]) });
  return { added: added.map(brief), changed: changed.map(brief) };
}
const isAutosaveQuick = (d) => d.added.concat(d.changed).some((x) => /:autosave$/.test(x.key));
const isAnySlot = (d) => d.added.length + d.changed.length > 0;

const hintsNow = (page) => page.evaluate(() => [...document.querySelectorAll('div,span')].filter((x) => x.children.length === 0 && (x.textContent || '').length < 120 && /Zapis niedostępny|Szybki zapis|Gra zapisana|Zapis nieudany|Zapis po porażce|Zapisano/.test(x.textContent || '') && x.getClientRects().length > 0).map((x) => x.textContent.trim()).slice(0, 3));

async function pressCtrlS(page) { await page.keyboard.press('Control+s'); await wait(900); return hintsNow(page); }

async function menuSave(page, label) {
  const out = {};
  out.menuOpened = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent !== null && /^MENU$/.test((x.innerText || '').trim())); if (b) { b.click(); return true; } return false; });
  await wait(500);
  out.saveItem = await page.evaluate(() => { const b = document.querySelector('[data-act="save"]'); if (b && b.getClientRects().length > 0) { b.click(); return true; } return false; });
  // Dialog powstaje po asynchronicznym odczycie slotow (IndexedDB): czekamy na niego, max 6 s.
  const t0 = Date.now();
  while (Date.now() - t0 < 6000) {
    const there = await page.evaluate(() => !!document.querySelector('[aria-label="Zapisz grę"]'));
    if (there) break;
    await wait(150);
  }
  out.dialogWaitMs = Date.now() - t0;
  out.dialogInput = await page.evaluate((lab) => {
    const root = document.querySelector('[aria-label="Zapisz grę"]'); if (!root) return 'brak-dialogu';
    const inp = root.querySelector('input'); if (!inp) return 'brak-pola';
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(inp, lab); inp.dispatchEvent(new Event('input', { bubbles: true }));
    const sb = [...root.querySelectorAll('button')].find((b) => /^Zapisz$/.test(b.textContent.trim()));
    if (!sb) return 'brak-przycisku';
    sb.click(); return 'klik';
  }, label);
  // Zapis wykonuje sie asynchronicznie (odczyt slotow + zapis IDB): czekamy, az dialog sie zamknie (max 15 s).
  const t1 = Date.now();
  if (out.dialogInput === 'klik') {
    while (Date.now() - t1 < 15000) {
      const open = await page.evaluate(() => !!document.querySelector('[aria-label="Zapisz grę"]'));
      if (!open) break;
      await wait(200);
    }
  }
  out.dialogCloseMs = Date.now() - t1;
  await wait(600);
  out.hints = await hintsNow(page);
  return out;
}

async function closeMenu(page) {
  return page.evaluate(() => {
    const r = document.querySelector('[data-act="resume"]');
    if (r && r.getClientRects().length > 0) { r.click(); return 'resume'; }
    const m = [...document.querySelectorAll('button')].find((x) => x.offsetParent !== null && /^MENU$/.test((x.innerText || '').trim()));
    if (m) { m.click(); return 'menu'; }
    return null;
  });
}

// Scenografia wojny (jak w rundzie 1, tylko istniejace haki ?civTest=1): wojna AI<->gracz + jednostki AI przy stolicy gracza.
async function warScenario(page) {
  const info = await page.evaluate(() => {
    const st = window.__cityStateStartUnitsTestDebug.dumpState();
    const cap = st.cities.find((c) => c.ownerId === 0);
    const aiMil = st.units.filter((u) => u.ownerId !== 0 && !/osadnik|robotnik|budowniczy|kupiec|misjonarz|settler|worker/i.test(u.typeId));
    const dist = (a, b) => { const dq = a.q - b.q, dr = a.r - b.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
    const civOwners = [...new Set(st.cities.filter((c) => c.ownerId > 0 && !c.startCityState).map((c) => c.ownerId))];
    const target = civOwners.length ? civOwners.sort((x, y) => {
      const dx = Math.min(...st.cities.filter((c) => c.ownerId === x).map((c) => dist(c, cap)));
      const dy = Math.min(...st.cities.filter((c) => c.ownerId === y).map((c) => dist(c, cap)));
      return dx - dy;
    })[0] : null;
    const pm = st.units.find((u) => u.ownerId === 0 && !/osadnik|robotnik|budowniczy|kupiec|misjonarz|settler|worker/i.test(u.typeId));
    return { cap, target, playerType: pm ? pm.typeId : null, aiTypes: [...new Set(aiMil.filter((u) => u.ownerId === target).map((u) => u.typeId))] };
  });
  if (info.target == null || !info.cap) return { error: 'brak AI-civ', target: info.target };
  info.perHex = Number(process.env.PERHEX || '3');
  info.pgarrison = process.env.PGARRISON === '1';
  const placed = await page.evaluate((i) => {
    const T = window.__civTest; const out = { ids: [], tries: [] };
    T.setWar(0, i.target);
    const type = i.aiTypes.find((x) => x !== 'Zwiadowca') || i.aiTypes[0] || null;
    const around = T.around(i.cap.q, i.cap.r, 1, false).filter((h) => !(h.q === i.cap.q && h.r === i.cap.r));
    for (const h of around) {
      for (let k = 0; k < i.perHex; k++) {
        const id = type ? T.addUnit(i.target, h.q, h.r, false, type) : T.addUnit(i.target, h.q, h.r, false);
        out.tries.push([h.q, h.r, id]); if (id) out.ids.push(id);
      }
    }
    out.type = type;
    if (i.pgarrison && i.playerType) {
      out.player = [];
      for (const h of [{ q: i.cap.q, r: i.cap.r }, ...around]) { for (let k = 0; k < 2; k++) out.player.push(T.addUnit(0, h.q, h.r, false, i.playerType)); }
    }
    return out;
  }, info);
  return { target: info.target, aiTypes: info.aiTypes, placedIds: placed.ids.length, type: placed.type, playerType: info.playerType, playerPlaced: placed.player ? placed.player.filter(Boolean).length : 0 };
}

const battleState = (page) => page.evaluate(() => {
  const bs = window.__aiTradeWiringTestDebug.battleState();
  return { aw: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting === true, pb: bs.preBattleOpen === true, pend: bs.pendingAuto === true, scene: bs.sceneOpen === true, summary: bs.summaryOpen === true, res: bs.resolving === true };
});

// Pelna proba kanalow zapisu. window=true: okno przedbitewne otwarte (oczekiwane: odrzucone, slot bez zmian).
async function channels(page, label, turn, window) {
  const rec = { label, turn, window };
  if (!window) {
    rec.kontynuuj = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent !== null && /^KONTYNUUJ$/i.test((x.innerText || '').trim())); if (b) { b.click(); return true; } return false; });
    if (rec.kontynuuj) await wait(1200);
  }
  rec.stateBefore = await battleState(page);
  const s0 = await readSlots(page);
  rec.ctrlS = { hints: await pressCtrlS(page) };
  const s1 = await readSlots(page);
  rec.ctrlS.diff = diffSlots(s0, s1); rec.ctrlS.saved = isAnySlot(rec.ctrlS.diff);
  if (window) {
    const s2 = await readSlots(page);
    rec.pbSave = await page.evaluate(() => { const b = document.querySelector('.pb-btn[data-act="save"]'); if (b && b.getClientRects().length > 0) { b.click(); return true; } return null; });
    await wait(1200); rec.pbSave = { clicked: rec.pbSave, hints: await hintsNow(page) };
    const s3 = await readSlots(page);
    rec.pbSave.diff = diffSlots(s2, s3); rec.pbSave.saved = isAnySlot(rec.pbSave.diff);
  }
  const s4 = await readSlots(page);
  rec.menu = await menuSave(page, 'Q2 ' + TAG + ' T' + turn + ' ' + label + ' ' + (Date.now() % 100000));
  const s5 = await readSlots(page);
  rec.menu.diff = diffSlots(s4, s5); rec.menu.saved = isAnySlot(rec.menu.diff);
  rec.menu.close = await closeMenu(page);
  await wait(500);
  rec.stateAfter = await battleState(page);
  return rec;
}

// Sonda w tle: liczy probki flagi bez okna/sceny; gdy flaga trwa (>=3 probki z rzedu) bez widocznego powodu, probuje Ctrl+S.
function startPoller(page) {
  const st = { trans: [], probes: [], stop: false, sceneSeen: false, awSeen: false, samples: 0, bareSamples: 0 };
  let last = null; let streak = 0;
  const loop = (async () => {
    while (!st.stop) {
      let x = null;
      try {
        x = await page.evaluate(() => {
          const bs = window.__aiTradeWiringTestDebug.battleState();
          return { aw: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting === true, pb: bs.preBattleOpen === true, scene: bs.sceneOpen === true, summary: bs.summaryOpen === true, res: bs.resolving === true, pend: bs.pendingAuto === true };
        });
      } catch (e) { x = null; }
      if (x) {
        st.samples++;
        const key = JSON.stringify(x);
        if (key !== last) { st.trans.push({ t: Date.now(), ...x }); last = key; if (st.trans.length > 300) st.trans.shift(); }
        if (x.scene || x.summary) st.sceneSeen = true;
        if (x.aw) st.awSeen = true;
        const bare = x.aw && !x.pb && !x.scene && !x.summary && !x.res;
        if (bare) st.bareSamples++;
        streak = bare ? streak + 1 : 0;
        if (streak === 3 && st.probes.length < 3) {
          streak = 0;
          const b0 = await readSlots(page);
          const hints = await pressCtrlS(page);
          const b1 = await readSlots(page);
          st.probes.push({ state: x, hints, diff: diffSlots(b0, b1), saved: isAnySlot(diffSlots(b0, b1)) });
        }
      }
      await wait(110);
    }
  })();
  return { st, stop: async () => { st.stop = true; await loop; return st; } };
}

async function main() {
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const res = { tag: TAG, seed: SEED, battle: BATTLE, turns: TURNS, startedAt: new Date().toISOString(), params: MAX_PARAMS(SEED).advanced, records: [] };
  const save = () => { fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); };
  let windowCh = 0;
  let g = null;
  try {
    g = await openGame(browser);
    res.settingsAfterStart = g.settings;
    let s = await snap(g.page);
    log('start', JSON.stringify(s).slice(0, 200));
    if (process.env.WAR === '1') {
      const WAR_T0 = Number(process.env.WAR_T0 || '3');
      while (s.turn < WAR_T0) { await endTurnOnce(g.page); s = await snap(g.page); }
      res.war = await warScenario(g.page);
      res.preWarTurn = s.turn;
      log('WAR', JSON.stringify(res.war).slice(0, 300));
      s = await snap(g.page);
    }
    for (let k = 0; k < TURNS; k++) {
      const turn0 = s.turn;
      if (process.env.WAR === '1' && process.env.WAR_REPLACE === '1') {
        // Scenografia: ponowne ustawienie jednostek AI przy stolicy gracza przed kazda tura (zeby byly bitwy).
        res.warReplaced = res.warReplaced || [];
        res.warReplaced.push({ turn: turn0, placed: (await warScenario(g.page)).placedIds });
      }
      const slotsBefore = await readSlots(g.page);
      const poll = startPoller(g.page);
      let windowRec = null;
      const e = await endTurnOnce(g.page, {
        onAwait: async (page, ai) => {
          if (windowCh >= 2) return;
          windowCh++;
          windowRec = await channels(page, 'window', ai.turn0, true);
          res.records.push({ kind: 'window-channels', turn: ai.turn0, rec: windowRec });
          save();
          log('WINDOW', ai.turn0, JSON.stringify({ ctrlS: windowRec.ctrlS.saved, menu: windowRec.menu.saved, pb: windowRec.pbSave && windowRec.pbSave.saved }));
        },
      });
      const poll2 = await poll.stop();
      const slotsAfterEot = await readSlots(g.page);
      const eotDiff = diffSlots(slotsBefore, slotsAfterEot);
      s = await snap(g.page);
      const diplo = res.war && res.war.target != null ? await g.page.evaluate((t) => { const w = window.__truceTestDebug.wearDiagForTest(0, t); const st = window.__cityStateStartUnitsTestDebug.dumpState(); const cap = st.cities.find((c) => c.ownerId === 0); const near = cap ? st.units.filter((u) => u.ownerId === t && Math.max(Math.abs(u.q - cap.q), Math.abs(u.r - cap.r)) <= 2).length : null; return { status: w.status, turnsAtWar: w.turnsAtWar, aiNearCapital: near, aiUnitsTotal: st.units.filter((u) => u.ownerId === t).length }; }, res.war.target).catch((e) => ({ err: String(e).slice(0, 80) })) : null;
      const rec = { turn0, turn1: s.turn, diplo, seenAwait: e.seenAwait, awaitInfo: e.awaitInfo, sceneSeen: poll2.sceneSeen, awSeen: poll2.awSeen, samples: poll2.samples, bareSamples: poll2.bareSamples, transitions: poll2.trans.slice(0, 60), probes: poll2.probes, eotAutosave: eotDiff.added.concat(eotDiff.changed).filter((x) => /:autosave(-\d+)?$/.test(x.key)), eotQuickChanged: eotDiff.added.concat(eotDiff.changed).some((x) => /:autosave$/.test(x.key)), awaitingAtEnd: s.awaiting, endTurnInProgressAtEnd: s.endTurnInProgress };
      res.records.push({ kind: 'turn', ...rec });
      log('turn', turn0, '->', s.turn, 'await=' + e.seenAwait, 'scene=' + poll2.sceneSeen, 'bare=' + poll2.bareSamples, 'probes=' + poll2.probes.length, 'eot=' + JSON.stringify(rec.eotAutosave.map((x) => x.key)));
      // Kanaly zapisu w granicy tury (gracz ma sterowanie) -- tylko gdy zadnego okna/sceny/flagi.
      const bnd = await battleState(g.page);
      if (!bnd.aw && !bnd.pb && !bnd.pend && !bnd.res) {
        const ch = await channels(g.page, 'boundary', s.turn, false);
        res.records.push({ kind: 'boundary-channels', turn: s.turn, rec: ch });
        log('BOUNDARY', s.turn, JSON.stringify({ ctrlS: ch.ctrlS.saved, menu: ch.menu.saved, menuLabel: ch.menu.diff.added.map((x) => x.label) }));
      } else {
        res.records.push({ kind: 'boundary-skipped', turn: s.turn, state: bnd });
        log('BOUNDARY-SKIP', s.turn, JSON.stringify(bnd));
      }
      save();
    }
    res.errors = g.errors.slice(0, 30);
  } catch (err) {
    res.error = String((err && err.stack) || err).slice(0, 1500);
    log('BLAD', res.error.slice(0, 300));
  } finally {
    res.finishedAt = new Date().toISOString();
    try { fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); } catch (e) { /* */ }
    if (g) await g.context.close().catch(() => {});
    await browser.close();
  }
}
main().catch((e) => { console.error('BLAD', (e && e.stack) || e); process.exit(2); });
