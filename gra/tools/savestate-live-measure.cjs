'use strict';
/**
 * savestate-live-measure.cjs -- R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1: pomiar NA ŻYWO wznowienia tury AI po wczytaniu.
 * Realny bundle (vite build do katalogu tymczasowego POZA repo, serwowany przez page.route pod http://measure.local),
 * realny Chromium (headless). Zero zmian w gra/src i gra/data. Ustawienia: MAKSYMALNE (patrz MAX_PARAMS).
 *
 * Tryby (argv[2]):
 *   smoke              -- start, zakład stolicy, kilka tur; sprawdza hooki, czas tury, brak pageerror.
 *   ab                 -- (A) kontrola bez zapisu vs. zapis+wczytanie w turze T (ten sam seed, ten sam reseed RNG
 *                         w tym samym punkcie w obu przebiegach); porównanie stanu AI przez N tur po wczytaniu.
 *   battle-control     -- (B) przebieg kontrolny: szuka okna przedbitewnego w turze AI (aiTurnAwaitingBattle), bez zapisu.
 *   battle-save        -- (B) ten sam seed; zapis przez realny persistSaveToSlot w oknie przedbitewnym, wczytanie, dalej.
 *
 * Usage (z gra/): node tools/savestate-live-measure.cjs <tryb> <seed> [T] [N] [outJsonAbs]
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');

const DIST = process.env.SAVESTATE_DIST || '/tmp/savestate-live-q1/dist';
const ORIGIN = 'http://measure.local';
const MODE = process.argv[2] || 'smoke';
const SEED = Number(process.argv[3] || '4242');
const T_ARG = Number(process.argv[4] || '5');
const N_ARG = Number(process.argv[5] || '6');
const OUT = process.argv[6] || null;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), MODE, SEED, ...a);

// MAKSYMALNY poziom ustawień (dispatch: Trudny, Koszty jednostek Wysoki x4, kultura trudny, dyplomacja trudna,
// barbarzyńcy Trudny, rzeki najwyższy poziom 'Dużo', civTypesCount 14).
const MAX_PARAMS = (seed) => ({
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Standardowy', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed,
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
  renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 14, cityStatesCount: 2,
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Dużo', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', battleAlwaysManual: false, victoryMode: 'moc_i_dominacja', buildingCostPace: 'niski',
    kosztJednostekPace: 'wysoki', wzrostLudnosciPace: 'wysoki', ruchSwiataPace: 'krotki', landFractionPercent: 30,
    landFractionCustom: false, cityStateDifficultyOverride: 'normal', cityLimitBase: 10,
    diplomacyWarLevel: 'trudna', kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'trudny',
  },
  villageRewardsEnabled: true,
});

// Seeded Math.random (ta sama procedura co w ai-army-live-measure.cjs) + reseed na żądanie.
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
  page.on('console', (m) => { const t = m.text(); if (/\[EndTurn\]/.test(t)) errors.push('[endturn-gate] ' + t.slice(0, 200)); });
  await page.addInitScript(SEED_SCRIPT, (0x9e3779b9 ^ seed) | 0);
  await page.route(ORIGIN + '/**', (route) => {
    const u = new URL(route.request().url());
    const rel = u.pathname === '/' ? 'index.html' : u.pathname.replace(/^\//, '');
    const abs = path.join(DIST, rel);
    if (!abs.startsWith(DIST) || !fs.existsSync(abs)) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ path: abs });
  });
  await page.goto(ORIGIN + '/index.html?civTest=1', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !!window.__settingsLive && !!window.__eraTestDebug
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

// Jeden koniec tury (ta sama procedura co ai-army-live-measure.cjs): zwraca numer tury po zakończeniu.
async function endTurnOnce(page) {
  let retries = 0;
  for (;;) {
    const r = await page.evaluate(() => new Promise((resolve) => {
      const dbg = window.__eraTestDebug; const turn0 = dbg.getWorldState().turn; const t0 = performance.now();
      dbg.endTurn(); let saw = dbg.isEndTurnInProgress();
      const tick = () => {
        const ip = dbg.isEndTurnInProgress(); if (ip) saw = true;
        if (!ip && (saw || performance.now() - t0 > 2000)) { resolve({ ms: performance.now() - t0, turn0, turn1: dbg.getWorldState().turn }); return; }
        if (performance.now() - t0 > 400000) { resolve({ ms: -1, turn0, turn1: dbg.getWorldState().turn }); return; }
        setTimeout(tick, 4);
      };
      setTimeout(tick, 0);
    }));
    if (r.turn1 > r.turn0) return r;
    if (++retries > 6) throw new Error('tura nie przechodzi: ' + JSON.stringify(r));
    await page.keyboard.press('Escape').catch(() => {});
    await page.evaluate(() => {
      const re = /^(OK|Zamknij|Wróć|Rozumiem|Kontynuuj|Pomiń|Zamknij kartę|Wróć na mapę)$/i;
      for (const b of [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null && re.test(x.innerText.trim())).slice(0, 3)) b.click();
    });
    await wait(300);
  }
}

const snap = (page) => page.evaluate(() => {
  const st = window.__cityStateStartUnitsTestDebug.dumpState();
  return { turn: st.turn, cities: st.cities, units: st.units, awaiting: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting };
});

function save(obj) {
  if (!OUT) return;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(obj, null, 1));
}

async function modeAb(browser, res) {
  // (A): kontrola (bez zapisu) i przebieg z zapisem w turze T; ten sam reseed RNG w punkcie T w obu.
  const T = T_ARG; const N = N_ARG;
  const runOne = async (withSave) => {
    const g = await openGame(browser, SEED);
    const perTurn = {};
    try {
      let s = await snap(g.page);
      while (s.turn < T) { await endTurnOnce(g.page); s = await snap(g.page); }
      let saveInfo = null;
      if (withSave) {
        const rt = await g.page.evaluate(() => window.__settingsLive.saveRoundTrip());
        saveInfo = { saved: rt.saved };
      }
      await g.page.evaluate((sd) => window.__measureReseed(sd), (SEED * 7919 + T) | 0);
      s = await snap(g.page);
      perTurn[s.turn] = s;
      saveInfo && (saveInfo.turnAfterLoad = s.turn);
      for (let i = 0; i < N; i++) { await endTurnOnce(g.page); s = await snap(g.page); perTurn[s.turn] = s; log(withSave ? 'save' : 'control', 'T' + s.turn, 'units=' + s.units.length); }
      return { perTurn, saveInfo, errors: g.errors.slice(0, 10) };
    } finally { await g.context.close(); }
  };
  const probe = await openGame(browser, SEED); res.settingsAfterStart = probe.settings; await probe.context.close();
  res.control = await runOne(false); save(res);
  res.save = await runOne(true); save(res);
  const keys = Object.keys(res.control.perTurn).filter((k) => res.save.perTurn[k]);
  res.compare = keys.map((k) => {
    const a = res.control.perTurn[k]; const b = res.save.perTurn[k];
    const sa = JSON.stringify({ c: a.cities, u: a.units }); const sb = JSON.stringify({ c: b.cities, u: b.units });
    return { turn: Number(k), zgodne: sa === sb, units: [a.units.length, b.units.length], cities: [a.cities.length, b.cities.length] };
  });
  res.summary = { porownanie: res.compare.length, zgodne: res.compare.filter((x) => x.zgodne).length };
  save(res);
}

async function modeBattle(browser, res, withSave) {
  // (B): szukaj okna przedbitewnego (aiTurnAwaitingBattle) w turze AI; w trybie save zapisz w tym oknie.
  const MAX_T = T_ARG;
  let attempt = 0;
  const tOpen = Date.now(); const g = await openGame(browser, SEED); res.openMs = Date.now() - tOpen;
  res.windows = []; res.errorsCollected = [];
  try {
    let s = await snap(g.page);
    while (s.turn < MAX_T) {
      const pollResult = await g.page.evaluate((doSave) => new Promise((resolve) => {
        const dbg = window.__eraTestDebug; const diag = window.__truceTestDebug;
        const turn0 = dbg.getWorldState().turn; const t0 = performance.now();
        let seenAwait = false; let savePromise = null; let saveRes = null;
        dbg.endTurn(); let saw = dbg.isEndTurnInProgress();
        const tick = () => {
          let aw = false; try { aw = diag.wearDiagForTest(0, 1).awaiting === true; } catch (e) { window.__measureTickErr = String(e); }
          if (aw && !seenAwait) { seenAwait = true; if (doSave) savePromise = window.__settingsLive.saveRoundTrip().then((r) => { saveRes = { saved: r.saved, afterTurn: window.__eraTestDebug.getWorldState().turn }; }); }
          const ip = dbg.isEndTurnInProgress(); if (ip) saw = true;
          if (!ip && (saw || performance.now() - t0 > 2000)) {
            const fin = () => resolve({ ms: performance.now() - t0, turn0, turn1: dbg.getWorldState().turn, seenAwait, saveRes, pendingSave: !!savePromise && !saveRes });
            if (savePromise) savePromise.then(fin, fin); else fin();
            return;
          }
          if (performance.now() - t0 > 240000) { resolve({ ms: -1, turn0, turn1: dbg.getWorldState().turn, seenAwait, saveRes, timeout: true, tickErr: window.__measureTickErr || null }); return; }
          setTimeout(tick, 2);
        };
        setTimeout(tick, 0);
      }), withSave);
      s = await snap(g.page);
      log('endTurn', JSON.stringify(pollResult));
      if (pollResult.seenAwait) res.windows.push({ turn0: pollResult.turn0, turn1: pollResult.turn1, saveRes: pollResult.saveRes });
      if (pollResult.turn1 <= pollResult.turn0) {
        const vis = await g.page.evaluate(() => ({
          buttons: [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null).map((x) => x.innerText.trim()).filter(Boolean).slice(0, 25),
          dom: [...document.querySelectorAll('[class*="audien"],[id*="audien"],[class*="modal"],[class*="hint"]')].filter((x) => x.offsetParent !== null).map((x) => (x.id || '') + '|' + String(x.className).slice(0, 60) + '|' + (x.innerText || '').slice(0, 120)).slice(0, 8),
          awaiting: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting,
          endInProgress: window.__eraTestDebug.isEndTurnInProgress(),
          panel: (() => { const el = [...document.querySelectorAll('div,section,aside,dialog')].filter((x) => x.offsetParent !== null && /Zwi.kszy podatek|Zmieni. sam/.test(x.innerText || '')).sort((a, b) => (a.innerText || '').length - (b.innerText || '').length)[0]; return el ? el.innerText.slice(0, 700) : null; })(),
        }));
        log('NO-PROGRESS', JSON.stringify(vis).slice(0, 900));
        res.noProgress = res.noProgress || []; res.noProgress.push({ turn: pollResult.turn0, vis });
        await g.page.keyboard.press('Escape').catch(() => {});
        // Decyzja ekonomiczna blokująca koniec tury (panel „Zwiększ podatek do 50%” / „Zmienię sam”): wybór gracza
        // przez REALNY przycisk; ta sama reguła w obu przebiegach (kontrola i zapis), więc porównanie pozostaje uczciwe.
        const clk = await g.page.evaluate((att) => {
          const pick = (re) => [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null && re.test(x.innerText.trim()));
          // R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 r3: blokada końca tury = otwarta decyzja (panel „Ważne”) albo
          // okno audiencji (hintEndTurnBlocked). Kolejność rotuje per próba (att), by nie utknąć na jednym
          // przycisku; ta sama reguła w obu przebiegach (kontrola i zapis) -- porównanie pozostaje uczciwe.
          // Modal „Odkryłeś nową cywilizację” (ZAMKNIJ / AUDIENCJA) zasłania ekran i blokuje koniec tury
          // (zrzut r3 seed 2, tura 20): zamykamy go ZAMKNIJ przed resztą opcji.
          if (/Odkryłeś nową cywilizację/.test(document.body.innerText || '')) { const z0 = pick(/^ZAMKNIJ$/); if (z0.length) { z0[0].click(); return 'discovery-zamknij'; } }
          const opts = [
            ['tax', /^Zwiększ podatek do 50%$/], ['own', /^Zmienię sam$/], ['wykonaj', /^WYKONAJ/],
            ['otworz', /^OTWÓRZ/], ['zamknij', /^ZAMKNIJ$/],
          ];
          for (let k = 0; k < opts.length; k++) {
            const [name, re] = opts[(att + k) % opts.length];
            const b = pick(re);
            if (b.length) { b[0].click(); return name; }
          }
          const ok = pick(/^(OK|Zamknij|Wróć|Rozumiem|Kontynuuj|Pomiń|Zamknij kartę|Wróć na mapę|Zamknij wszystkie informacyjne)$/i).slice(0, 3);
          ok.forEach((b) => b.click()); return 'ok' + ok.length;
        }, attempt++);
        await wait(400);
        const clk2 = await g.page.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null && /^(WYKONAJ|ZAKOŃCZ TURĘ)/.test(x.innerText.trim())).map((x) => x.innerText.trim()));
        log('recovery', clk, JSON.stringify(clk2));
        await wait(300);
        if (res.noProgress.length > 40) throw new Error('stall: ' + pollResult.turn0);
      }
      res.trace = res.trace || []; res.trace.push({ turn: s.turn, awaitingAfter: s.awaiting, seenAwait: pollResult.seenAwait });
      save(res);
      if (res.windows.length >= 1 && withSave) break;
    }
    res.finalTurn = (await snap(g.page)).turn;
    if (OUT) { try { await g.page.screenshot({ path: OUT.replace(/\.json$/, '') + '-koniec.png' }); res.screenshot = OUT.replace(/\.json$/, '') + '-koniec.png'; } catch (e) { res.screenshotErr = String(e).slice(0, 200); } }
    res.errorsCollected = g.errors.slice(0, 10);
  } finally { await g.context.close(); save(res); }
}

async function main() {
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const res = { mode: MODE, seed: SEED, T: T_ARG, N: N_ARG, startedAt: new Date().toISOString(), params: MAX_PARAMS(SEED).advanced };
  try {
    if (MODE === 'smoke') {
      const g = await openGame(browser, SEED);
      try {
        const t0 = Date.now();
        for (let i = 0; i < T_ARG; i++) { await endTurnOnce(g.page); const s = await snap(g.page); log('T' + s.turn, 'units=' + s.units.length, 'cities=' + s.cities.length, 'awaiting=' + s.awaiting); }
        res.smokeMs = Date.now() - t0; res.errors = g.errors;
      } finally { await g.context.close(); }
      save(res);
    } else if (MODE === 'ab') {
      await modeAb(browser, res);
    } else if (MODE === 'battle-control') {
      await modeBattle(browser, res, false);
    } else if (MODE === 'battle-save') {
      await modeBattle(browser, res, true);
    } else throw new Error('nieznany tryb ' + MODE);
    res.finishedAt = new Date().toISOString();
    save(res);
    console.log('RESULT ' + JSON.stringify(res.summary || res.windows || res.finalTurn || 'ok').slice(0, 800));
  } finally { await browser.close(); }
}
main().catch((e) => { console.error('BLAD', (e && e.stack) || e); save({ mode: MODE, seed: SEED, error: String((e && e.stack) || e).slice(0, 1500) }); process.exit(2); });
