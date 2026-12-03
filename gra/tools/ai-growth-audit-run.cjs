'use strict';
/**
 * ai-growth-audit-run.cjs -- R-WEB-AI-DEVELOPMENT-GROWTH-WORK-IRRIGATION-AUDIT-Q1 (runda 1, pomiar na zywo).
 * Pomiar PELNEJ GRY tura po turze: realny bundle, headless Chromium, realne `startNewGame`, realne
 * `endTurn` (`__eraTestDebug.endTurn`). Bundle budowany z KOPII `gra/` poza repo (patrz raport 10-operator-claude.md):
 * kopia ma wylacznie hak odczytu `window.__growthAudit.dump()` (miasta, racje, wzrost ulamkowy, ulepszenia na heksach,
 * Nauka/zbadane gracza, pula Pracy AI) oraz `setOwnerRation` (suwak Zywnosci na poziomie wlasciciela, ta sama sciezka
 * co `onCityRationChange` -> `broadcastPoziomRacjiToOwnerCities`). Repo gra/src i gra/data NIE sa zmieniane.
 *
 *   node tools/ai-growth-audit-run.cjs --pw <gra/node_modules> --dist <katalog dist kopii> --out <katalog>
 *        --seed 4242 --turns 30 [--difficulty Trudny] [--mapSize Standardowy] [--chrome /usr/bin/google-chrome]
 *
 * Ustawienia maksymalne (zasada testowania 2026-11-26): suwak Zywnosci = 6 (WYZYWIENIE_MAX) dla kazdego wlasciciela;
 * pula Pracy na ulepszenia (pracaAutoPercent) = 100% dla kazdego wlasciciela; trudnosc = „Trudny” (najwyzszy poziom
 * nazwany w grze; dla gracza daje 0 pp bonusu wzrostu, bonus „Łatwy” = +2 pp NIE jest mierzony).
 * Wynik: <out>/run-<seed>.json (checkpoint co turę) + stdout: podsumowanie (liczby z surowych danych).
 */
const fs = require('fs');
const path = require('path');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def;
}
const PW = arg('pw'); const DIST = arg('dist'); const OUTD = arg('out');
const SEED = Number(arg('seed', '4242')); const TURNS = Number(arg('turns', '30'));
const DIFF = arg('difficulty', 'Trudny'); const SIZE = arg('mapSize', 'Standardowy');
const CHROME = arg('chrome', '/usr/bin/google-chrome');
const HUMAN_TRYB = arg('humanTryb', ''); // '' = domyslnie gry (reczny); 'auto' = wariant z automatem ulepszen dla gracza
const LABEL = HUMAN_TRYB ? `run-human-${HUMAN_TRYB}` : 'run';
const RATION_MAX = 6; const PRACA_MAX = 100;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), 'seed', SEED, ...a);
const OUT = path.join(OUTD, `${LABEL}-${SEED}.json`);

async function pollUntil(page, fn, timeoutMs, what) {
  const deadline = Date.now() + timeoutMs; let last = null;
  while (Date.now() < deadline) { last = await page.evaluate(fn); if (last && last.ready) return last; await wait(500); }
  throw new Error(`pollUntil(${what}) timeout, last=` + JSON.stringify(last));
}

async function main() {
  fs.mkdirSync(OUTD, { recursive: true });
  const { chromium } = require(path.join(path.resolve(PW), 'playwright'));
  const res = { seed: SEED, turns: TURNS, difficulty: DIFF, mapSize: SIZE, settings: { ration: RATION_MAX, pracaPercent: PRACA_MAX },
    startedAt: new Date().toISOString(), perTurn: [], decisions: [], done: false };
  const save = () => fs.writeFileSync(OUT, JSON.stringify(res));
  const browser = await chromium.launch({
    headless: true, executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
    args: ['--no-sandbox', '--headless=new', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 200)));
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.addInitScript((s0) => {
      let s = s0 | 0;
      Math.random = function () {
        s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }, (0x9e3779b9 ^ SEED) | 0);
    await page.goto('file://' + path.join(path.resolve(DIST), 'index.html') + '?civTest=1', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__cityStateStartUnitsTestDebug && !!window.__eraTestDebug
      && !!window.__aiBuildingsTestDebug && !!window.__growthAudit && !!window.__civTest, undefined, { timeout: 180000 });
    await page.waitForSelector('.civ-menu', { timeout: 180000 });
    await page.evaluate((o) => window.__aiBuildingsTestDebug.startNewGame(o), { seed: SEED, mapSize: SIZE, difficulty: DIFF });
    await pollUntil(page, () => {
      const overlay = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
      const st = window.__cityStateStartUnitsTestDebug.dumpState();
      return { ready: !overlay && st.awaitingFirstPlayerCity === true && st.playerStartHex !== null };
    }, 1500000, 'awaitingFirstPlayerCity');
    if (!(await page.evaluate(() => window.__cityStateStartUnitsTestDebug.foundPlayerStartCity()))) throw new Error('foundPlayerStartCity() = false');
    await pollUntil(page, () => {
      const st = window.__cityStateStartUnitsTestDebug.dumpState();
      return { ready: st.awaitingFirstPlayerCity === false && st.cities.some((c) => c.ownerId === 0) };
    }, 60000, 'playerCity');
    await page.evaluate(() => window.__rebelProtectionTestDebug.disableVictoryCheckForTest());
    await wait(500);
    // Ustawienia maksymalne: racje (suwak Zywnosci) i pula Pracy na ulepszenia, dla kazdego wlasciciela miast.
    const owners = await page.evaluate(() => [...new Set(window.__growthAudit.dump().cities.map((c) => c.ownerId))]);
    res.owners = owners;
    for (const o of owners) {
      await page.evaluate(([oid, lvl]) => window.__growthAudit.setOwnerRation(oid, lvl), [o, RATION_MAX]);
      await page.evaluate(([oid, pct]) => window.__civTest.setPolicy(oid, { pracaAutoPercent: pct }), [o, PRACA_MAX]);
      if (HUMAN_TRYB && o === 0) await page.evaluate((tr) => window.__civTest.setPolicy(0, { tryb: tr }), HUMAN_TRYB);
    }
    res.humanTryb = HUMAN_TRYB || 'domyslny';
    res.policyAfter = await page.evaluate(() => window.__civTest.state().policyMe);
    await page.evaluate(() => { window.__civTest.debugOn(); });
    const d0 = await page.evaluate(() => ({ turn: window.__eraTestDebug.getWorldState().turn, dump: window.__growthAudit.dump() }));
    res.startDump = d0.dump; res.startTurn = d0.turn;
    let turn = d0.turn;
    const rec = async (t) => {
      const snap = await page.evaluate(() => ({
        dump: window.__growthAudit.dump(),
        praca: window.__civTest.state().praca,
        decisions: window.__civTest.drainDecisions(),
      }));
      res.decisions.push(...snap.decisions.map((e) => Object.assign({ t }, e)));
      res.perTurn.push({ turn: t, praca: snap.praca, dump: snap.dump });
      res.errors = errors.slice(0, 5);
      save();
    };
    await rec(turn);
    while (turn < TURNS) {
      let r = null; let retries = 0;
      for (;;) {
        r = await page.evaluate(() => new Promise((resolve) => {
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
        if (r.turn1 > r.turn0) break;
        if (++retries > 6) throw new Error('tura nie przechodzi: ' + JSON.stringify(r));
        await page.keyboard.press('Escape').catch(() => {});
        await page.evaluate(() => {
          const re = /^(OK|Zamknij|Wróć|Rozumiem|Kontynuuj|Pomiń|Zamknij kartę|Wróć na mapę)$/i;
          for (const b of [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null && re.test(x.innerText.trim())).slice(0, 3)) b.click();
        });
        await wait(300);
      }
      turn = r.turn1;
      await rec(turn);
      if (turn % 5 === 0) log(`T${turn} endTurnMs=${Math.round(r.ms)}`);
    }
    res.errors = errors.slice(0, 5); res.done = true; res.finishedAt = new Date().toISOString(); save();
    log('DONE', res.perTurn.length, 'snapshots');
  } catch (e) {
    res.error = String((e && e.stack) || e).slice(0, 800); save();
    log('ERROR', res.error.slice(0, 300));
  } finally { await browser.close().catch(() => {}); }
}
main().then(() => process.exit(0));
