'use strict';
/**
 * R-WEB-SAVE-BLOCKED-BATTLE-ON-SCREEN-DIAG-Q1: pomiar ŻYWY (realny bundle w Chromium) flagi
 * „bitwa na ekranie” (isSaveBlockedByBattle = isBattleSceneOpen() || isPostBattleSummaryOpen()).
 * Scenariusz: wojna AI<->gracz, jednostki AI przy stolicy gracza, ręczne bitwy (battleAlwaysManual),
 * maksymalne ustawienia (Trudny, koszty Wysoki, civTypesCount=14, jakość Wysoka) — jak w
 * autosave-retry-ai-window-live.cjs (r2).
 *
 * Warianty obsługi okna bitwy (argv[7]):
 *   auto           -- replika r2: „Auto” w oknie przedbitewnym, podsumowanie NIE zamykane (jak harness r2)
 *   auto-kontynuuj -- „Auto”, podsumowanie zamykane przyciskiem „Kontynuuj” (realny koniec UI)
 *   manual         -- ręczna bitwa: „Start” (deploy) -> „Pomiń do wyniku” -> zamknięcie ekranu końca
 *                     i podsumowania realnymi kliknięciami
 *
 * Użycie: node battle-save-flag-live.cjs <dist-dir> <out.json> [seed=4242] [war|control] [liczba-tur=8] [wariant=auto]
 * Wynik: JSON z liniami [Autosave] na turę, stanem okna/sceny przed każdym końcem tury
 * i listą pominięć z powodem „bitwa na ekranie”.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');

const DIST = process.argv[2];
const OUT = process.argv[3];
const SEED = Number(process.argv[4] || '4242');
const SCEN = process.argv[5] || 'war';
const MAX_TURNS = Number(process.argv[6] || '8');
const VARIANT = process.argv[7] || 'auto';
const ORIGIN = 'http://measure.local';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), SCEN, SEED, VARIANT, ...a);

const MAX_PARAMS = (seed) => ({
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Standardowy', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed,
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
  renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 14, cityStatesCount: 2,
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Dużo', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', battleAlwaysManual: true, victoryMode: 'moc_i_dominacja', buildingCostPace: 'niski',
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

async function pollUntil(page, fn, timeoutMs) {
  const end = Date.now() + timeoutMs; let last = null;
  while (Date.now() < end) { last = await page.evaluate(fn); if (last && last.ready) return last; await wait(400); }
  throw new Error('pollUntil timeout ' + JSON.stringify(last).slice(0, 300));
}

async function openGame(browser, logs, hints) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 300)));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  page.on('console', (m) => { const t = m.text(); if (/\[Autosave\]/.test(t)) logs.push(t.slice(0, 240)); });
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
    && !!window.__cityStateStartUnitsTestDebug && !!window.__truceTestDebug && !!window.__rebelProtectionTestDebug, undefined, { timeout: 180000 });
  await page.waitForSelector('.civ-menu', { timeout: 180000 });
  await page.evaluate((p) => window.__settingsLive.startNewGame(p), MAX_PARAMS(SEED));
  await pollUntil(page, () => {
    const dbg = window.__cityStateStartUnitsTestDebug;
    const overlay = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
    const st = dbg.dumpState();
    return { ready: !overlay && st.awaitingFirstPlayerCity === true && st.playerStartHex !== null };
  }, 900000);
  const founded = await page.evaluate(() => window.__cityStateStartUnitsTestDebug.foundPlayerStartCity());
  if (!founded) throw new Error('foundPlayerStartCity()=false');
  await pollUntil(page, () => {
    const st = window.__cityStateStartUnitsTestDebug.dumpState();
    return { ready: st.awaitingFirstPlayerCity === false && st.cities.some((c) => c.ownerId === 0) };
  }, 60000);
  await page.evaluate(() => window.__rebelProtectionTestDebug.disableVictoryCheckForTest());
  await wait(400);
  return { context, page, errors };
}

async function dismissBlockers(page, att) {
  return page.evaluate((a) => {
    const pick = (re) => [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null && re.test(x.innerText.trim()));
    if (/Odkryłeś nową cywilizację/.test(document.body.innerText || '')) { const z0 = pick(/^ZAMKNIJ$/); if (z0.length) { z0[0].click(); return 'discovery'; } }
    const opts = [['tax', /^Zwiększ podatek do 50%$/], ['own', /^Zmienię sam$/], ['wykonaj', /^WYKONAJ/], ['otworz', /^OTWÓRZ/], ['zamknij', /^ZAMKNIJ$/]];
    for (let k = 0; k < opts.length; k++) {
      const [name, re] = opts[(a + k) % opts.length]; const b = pick(re);
      if (b.length) { b[0].click(); return name; }
    }
    return 'none';
  }, att);
}

const turnOf = (page) => page.evaluate(() => window.__eraTestDebug.getWorldState().turn);

/** Stan UI bitwy widoczny dla gracza: okno przedbitewne, scena (przycisk „Pomiń do wyniku”), przyciski podsumowania. */
const uiState = (page) => page.evaluate(() => {
  const vis = (el) => !!el && el.getClientRects().length > 0;
  const btns = [...document.querySelectorAll('button')].filter(vis);
  return {
    preBattle: btns.some((b) => b.getAttribute('data-act') === 'auto'),
    scene: btns.some((b) => b.title === 'Pomin do wyniku'),
    summary: btns.some((b) => /^(kontynuuj|zamknij|← wroc do podsumowania|powrót na mapę)$/i.test(b.innerText.trim())),
    hint: /Zapis niedostępny w trakcie bitwy/.test(document.body.innerText || ''),
    // Diagnostyka: widoczne nakładki stałe (position fixed, z-index >= 100) i ich przyciski.
    overlays: [...document.body.children].filter((el) => {
      const cs = getComputedStyle(el);
      return cs.position === 'fixed' && Number(cs.zIndex) >= 1000 && el.getClientRects().length > 0;
    }).map((el) => ({
      cls: String(el.className || el.tagName).slice(0, 60),
      z: getComputedStyle(el).zIndex,
      btns: [...el.querySelectorAll('button')].filter(vis).map((b) => (b.innerText || b.title || '').trim().slice(0, 30)).slice(0, 8),
      text: (el.innerText || '').trim().slice(0, 80),
    })),
  };
});

// Jeden koniec tury: czeka na koniec fazy AI; obsługuje okno przedbitewne i (w wariancie manual / auto-kontynuuj)
// realne kliknięcia ekranu bitwy i podsumowania. Zwraca numer tury po zakończeniu.
async function endTurn(page, windows, variant, trace) {
  const t0 = await turnOf(page);
  await page.evaluate(() => window.__eraTestDebug.endTurn());
  let att = 0; let started = false; let skipped = false; let skipClicks = 0; let probed = false;
  for (let i = 0; i < 1500; i++) {
    await wait(400);
    const st = await page.evaluate(([v, allowSkip]) => {
      const vis = (el) => !!el && el.getClientRects().length > 0;
      const btns = () => [...document.querySelectorAll('button')].filter(vis);
      const clickOne = (pred) => { const b = btns().find(pred); if (b) { b.click(); return true; } return false; };
      let clicked = null;
      const pb = btns().some((b) => b.getAttribute('data-act') === 'auto');
      if (pb) {
        if (v === 'manual') { if (clickOne((b) => b.getAttribute('data-act') === 'deploy')) clicked = 'deploy'; }
        else if (clickOne((b) => b.getAttribute('data-act') === 'auto')) clicked = 'auto';
      }
      if (!pb && v !== 'auto') {
        if (allowSkip && clickOne((b) => b.title === "Pomin do wyniku")) clicked = "skip";
        else if (clickOne((b) => /^(kontynuuj|zamknij|← wroc do podsumowania|powrót na mapę)$/i.test(b.innerText.trim()))) clicked = 'close';
      }
      return {
        clicked, pb,
        ip: window.__eraTestDebug.isEndTurnInProgress(),
        aw: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting === true,
        turn: window.__eraTestDebug.getWorldState().turn,
        scene: btns().some((b) => b.title === 'Pomin do wyniku'),
        summary: btns().some((b) => /^(kontynuuj|zamknij|← wroc do podsumowania|powrót na mapę)$/i.test(b.innerText.trim())),
      };
    }, [variant, skipClicks === 0]);
    if (st.clicked) trace.push({ turn: t0, poll: i, click: st.clicked });
    // Sonda ręcznego zapisu: podsumowanie otwarte -> realny skrót Ctrl+S (menu pauzy nie otworzy się przy otwartym
    // podsumowaniu, bo Escape je zamyka). Zapisujemy, czy podpowiedź blokady się pojawiła i czy podsumowanie zostało.
    if (variant !== 'auto' && st.summary && !probed) {
      probed = true;
      await page.keyboard.press('Control+s').catch(() => {});
      await wait(700);
      const prReal = await uiState(page);
      trace.push({ turn: t0, probe: 'ctrl-s-klawiatura', hintBlockade: prReal.hint, summaryStillOpen: prReal.summary });
      log('  probe ctrl-s (klawiatura): hint=' + prReal.hint + ' summaryStillOpen=' + prReal.summary);
      // Gdy fokus klawiatury nie dociera do okna gry (overlay), to samo zdarzenie na window -- ta sama ścieżka handlera.
      if (!prReal.hint) {
        await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true })));
        await wait(700);
        const prWin = await uiState(page);
        trace.push({ turn: t0, probe: 'ctrl-s-window-dispatch', hintBlockade: prWin.hint, summaryStillOpen: prWin.summary });
        log('  probe ctrl-s (window): hint=' + prWin.hint + ' summaryStillOpen=' + prWin.summary);
      }
    }
    if (i % 15 === 0) { const u = await uiState(page); log("  poll", i, "t0", t0, "scene", u.scene, "summary", u.summary, "pb", u.preBattle, "ovl", JSON.stringify(u.overlays.map((o) => [o.z, o.btns.slice(0, 4), o.text.slice(0, 40)])).slice(0, 400)); }
    if (st.clicked === "skip") skipClicks++;
    if (st.ip || st.aw || st.pb) started = true;
    if (st.pb && (windows.length === 0 || windows[windows.length - 1].turn !== t0)) windows.push({ turn: t0 });
    if (st.scene && !skipped) skipped = true;
    // Wariant auto (replika r2) nie zamyka podsumowania -- nie czekamy na jego zamknięcie.
    const uiClear = VARIANT === 'auto' ? true : (!st.summary && !st.scene);
    if (!st.pb && !st.ip && !st.aw && (started || i > 5) && st.turn > t0 && uiClear) return st.turn;
    if (!st.pb && !st.ip && !st.aw && i > 5 && st.turn === t0 && !st.clicked) {
      await page.keyboard.press('Escape').catch(() => {});
      await dismissBlockers(page, att++);
    }
  }
  throw new Error('tura nie przechodzi (t0=' + t0 + ')');
}

async function placeWar(page) {
  return page.evaluate(() => {
    const st = window.__cityStateStartUnitsTestDebug.dumpState();
    const cap = st.cities.find((c) => c.ownerId === 0);
    const dist = (a, b) => { const dq = a.q - b.q, dr = a.r - b.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
    const civOwners = [...new Set(st.cities.filter((c) => c.ownerId > 0 && !c.startCityState).map((c) => c.ownerId))];
    if (!civOwners.length) return { error: 'brak AI-civ' };
    const target = civOwners.sort((x, y) => {
      const dx = Math.min(...st.cities.filter((c) => c.ownerId === x).map((c) => dist(c, cap)));
      const dy = Math.min(...st.cities.filter((c) => c.ownerId === y).map((c) => dist(c, cap)));
      return dx - dy;
    })[0];
    const aiMil = st.units.filter((u) => u.ownerId === target && !/osadnik|robotnik|budowniczy|kupiec|misjonarz|settler|worker/i.test(u.typeId));
    const type = (aiMil.find((u) => u.typeId !== 'Zwiadowca') || aiMil[0] || {}).typeId || null;
    const T = window.__civTest; T.setWar(0, target);
    let n = 0;
    for (const h of T.around(cap.q, cap.r, 1, false).filter((h) => !(h.q === cap.q && h.r === cap.r))) {
      for (let k = 0; k < 3; k++) { const id = type ? T.addUnit(target, h.q, h.r, false, type) : T.addUnit(target, h.q, h.r, false); if (id) n++; }
    }
    return { target, type, placed: n };
  });
}

async function main() {
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const logs = []; const windows = []; const hints = []; const trace = [];
  const res = { dist: DIST, seed: SEED, scen: SCEN, variant: VARIANT, maxTurns: MAX_TURNS, params: MAX_PARAMS(SEED).advanced, turns: [] };
  let g = null;
  try {
    g = await openGame(browser, logs, hints);
    if (SCEN === 'war') { res.placed = await placeWar(g.page); log('war', JSON.stringify(res.placed)); }
    await g.page.evaluate((sd) => window.__measureReseed(sd), (SEED * 7919 + 11) | 0);
    for (let k = 0; k < MAX_TURNS; k++) {
      const before = logs.length;
      const ui0 = await uiState(g.page);
      const t = await endTurn(g.page, windows, VARIANT, trace);
      const ui1 = await uiState(g.page);
      const autosave = logs.slice(before);
      res.turns.push({ turnAfter: t, uiBefore: ui0, uiAfter: ui1, logs: autosave });
      log('endTurn ->', t, 'ui', JSON.stringify(ui1), JSON.stringify(autosave).slice(0, 300));
    }
    res.windows = windows;
    res.trace = trace;
    res.allLogs = logs;
    res.errors = g.errors.slice(0, 10);
  } catch (e) {
    res.error = String((e && e.stack) || e).slice(0, 1200);
    res.allLogs = logs;
    res.trace = trace;
    log('BLAD', res.error.slice(0, 300));
  } finally {
    if (g) await g.context.close().catch(() => {});
    await browser.close();
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  }
}
main().catch((e) => { console.error('BLAD', (e && e.stack) || e); process.exit(2); });
