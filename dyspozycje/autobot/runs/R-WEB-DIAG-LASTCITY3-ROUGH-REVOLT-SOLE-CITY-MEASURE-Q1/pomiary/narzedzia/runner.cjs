'use strict';
/**
 * egypt-growth-audit-run.cjs -- R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1 (runda 1, pomiar na zywo).
 * Pomiar PELNEJ GRY tura po turze: zbudowana KOPIA gra/ (patrz egypt-growth-audit-patch.cjs, poza repo),
 * headless Chromium, REALNY doStartGame przez __cityStateStartUnitsTestDebug.startNewGame, REALNE endTurn
 * (__eraTestDebug.endTurn). Jedyna zmienna miedzy wariantami: civId gracza (egipt / grecy) i seed.
 *
 *   node tools/egypt-growth-audit-run.cjs --pw <gra/node_modules> --dist <katalog dist> --out <katalog>
 *        --civ egipt|grecy --seed 4242 --turns 30 [--chrome /usr/bin/google-chrome]
 *
 * Ustawienia maksymalne (zasada testowania 2026-11-26): suwak Zywnosci = 6 (WYZYWIENIE_MAX) dla kazdego wlasciciela;
 * pula Pracy na ulepszenia = 100% dla kazdego wlasciciela; trudnosc gry = 'hard' (Trudny);
 * trudnosc miast-panstw = 'hard'. Wynik: <out>/run-<civ>-<seed>.json (checkpoint co ture).
 */
const fs = require('fs');
const path = require('path');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def;
}
const PW = arg('pw');
const DIST = arg('dist');
const OUTD = arg('out');
const CIV = arg('civ', 'egipt');
const SEED = Number(arg('seed', '4242'));
const TURNS = Number(arg('turns', '30'));
const CHROME = arg('chrome', '/usr/bin/google-chrome');
const CIV_NAME = { egipt: 'Egipt', grecy: 'Grecy' }[CIV] || CIV;
const RATION_MAX = 6;
const PRACA_MAX = 100;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), CIV, 'seed', SEED, ...a);
const PACE = arg('pace', 'normalny');
const DIFF = arg('diff', 'hard');
const UPACE = arg('upace', 'wysoki');
const GIVE = arg('give', '').split(',').filter(Boolean);
const OUT = path.join(OUTD, `run-${process.env.LABEL||"x"}-${CIV}-${SEED}-${DIFF_ARG()}.json`);
function DIFF_ARG(){ return arg("diff","hard"); }

async function pollUntil(page, fn, timeoutMs, what) {
  const deadline = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < deadline) {
    last = await page.evaluate(fn);
    if (last && last.ready) return last;
    await wait(500);
  }
  throw new Error(`pollUntil(${what}) timeout, last=` + JSON.stringify(last).slice(0, 300));
}

async function main() {
  fs.mkdirSync(OUTD, { recursive: true });
  const { chromium } = require(path.join(path.resolve(PW), 'playwright'));
  const res = {
    civ: CIV, civName: CIV_NAME, seed: SEED, turns: TURNS,
    // Ustawienia MAKSYMALNE ustawiane w KOPII przez egypt-growth-audit-patch.cjs (obrona r1, zarzut 3).
    settings: { gameDifficulty: DIFF, csDifficulty: DIFF, ration: RATION_MAX, pracaPercent: PRACA_MAX, wzrostLudnosciPace: PACE,
      kosztJednostekPace: UPACE, barbariansLevel: 'trudny', kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'trudny', civTypesCount: 14 },
    startedAt: new Date().toISOString(), perTurn: [], done: false,
  };
  const save = () => fs.writeFileSync(OUT, JSON.stringify(res));
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
    args: ['--no-sandbox', '--headless=new', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 200)));
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.addInitScript(([civ, civName, seed, pace, upace]) => {
      window.__growthPace = pace;
      window.__growthCiv = civ;
      window.__growthCivName = civName;
      window.__growthSeed = seed;
      window.__growthUnitPace = upace;
    }, [CIV, CIV_NAME, SEED, PACE, UPACE]);
    if (!process.env.STRICT) await page.addInitScript(() => { window.__nnsBypassForTest = true; });
    await page.goto('file://' + path.join(path.resolve(DIST), 'index.html') + '?civTest=1', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__cityStateStartUnitsTestDebug && !!window.__eraTestDebug
      && !!window.__aiBuildingsTestDebug && !!window.__growthAudit && !!window.__civTest && !!window.__rebelProtectionTestDebug,
    undefined, { timeout: 180000 });
    await page.waitForSelector('.civ-menu', { timeout: 180000 });
    await page.evaluate((d) => window.__cityStateStartUnitsTestDebug.startNewGame(d, 3, d, false), DIFF);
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
    const owners = await page.evaluate(() => [...new Set(window.__growthAudit.dump().cities.map((c) => c.ownerId))]);
    res.owners = owners;
    for (const o of owners) {
      await page.evaluate(([oid, lvl]) => window.__growthAudit.setOwnerRation(oid, lvl), [o, RATION_MAX]);
      await page.evaluate(([oid, pct]) => window.__civTest.setPolicy(oid, { pracaAutoPercent: pct }), [o, PRACA_MAX]);
    }
    res.policyAfter = await page.evaluate(() => window.__civTest.state().policyMe);
    await page.evaluate(() => { window.__civTest.debugOn(); });
    if (process.env.TAX) { const [p,n,l]=process.env.TAX.split(",").map(Number); res.taxSet = await page.evaluate(([a,b,c]) => window.__nnsMeasureDebug.setTaxSplit(a,b,c), [p,n,l]); res.taxGetAfter = await page.evaluate(() => window.__nnsMeasureDebug.getTaxSplit ? window.__nnsMeasureDebug.getTaxSplit() : null); }
    const d0 = await page.evaluate(() => ({ turn: window.__eraTestDebug.getWorldState().turn, dump: window.__growthAudit.dump() }));
    res.startUnits = await page.evaluate(() => { const st = window.__cityStateStartUnitsTestDebug.dumpState(); return (st.units || []).filter((u) => u.ownerId === 0).map((u) => { const o = {}; for (const k of Object.keys(u)) { const v = u[k]; if (v === null || typeof v !== 'object') o[k] = v; } return o; }); });
    res.startTurn = d0.turn;
    if (process.env.GARR) {
      res.garrisonAdded = await page.evaluate((tid) => { const c = window.__growthAudit.dump().cities.find((x) => x.ownerId === 0); return c ? !!window.__civTest.addUnit(0, c.q, c.r, false, tid) : 'no-city'; }, process.env.GARR);
    }
    let turn = d0.turn;
    const rec = async (t) => {
      const snap = await page.evaluate(() => ({ dump: window.__growthAudit.dump(), praca: window.__civTest.state().praca }));
      const ul = await page.evaluate(() => { const u = window.__unitLog || []; window.__unitLog = []; return u; });
      const uf = await page.evaluate(() => (window.__aiEconomyMeasure ? window.__aiEconomyMeasure.unitFlowTurn() : null));
      const enemies = await page.evaluate(() => { const st = window.__cityStateStartUnitsTestDebug.dumpState(); const cc = window.__growthAudit.dump().cities.find((x) => x.ownerId === 0); if (!cc) return null; return { cq: cc.q, cr: cc.r, near: (st.units || []).filter((u) => u.ownerId !== 0 && Math.abs(u.q - cc.q) <= 7 && Math.abs(u.r - cc.r) <= 7).map((u) => ({ ownerId: u.ownerId, typeId: u.typeId, q: u.q, r: u.r })) }; });
      const lc3 = await page.evaluate(() => ({ garr: window.__lc3.garrison(), bodyWarn: /grozi bunt|ostatnia szansa/i.test(document.body.innerText), bodyKryt: /KRYTYCZNE/.test(document.body.innerText) }));
      res.perTurn.push({ lc3, forced: res.lastForce || null, cleared: res.lastClear || 0, enemies, humanCities: await page.evaluate(() => (window.__cityOwnerChangeLogDebug ? window.__cityOwnerChangeLogDebug.humanCities() : null)), units: await page.evaluate(() => { const st = window.__cityStateStartUnitsTestDebug.dumpState(); return (st.units || []).filter((u) => u.ownerId === 0).map((u) => ({ id: u.id, typeId: u.typeId, q: u.q, r: u.r })); }), turn: t, praca: snap.praca, dump: snap.dump, unitLog: ul, unitFlow: uf, owner: await page.evaluate(() => (window.__cityOwnerChangeLogDebug ? window.__cityOwnerChangeLogDebug.log() : null)), pbLoss: await page.evaluate(() => { const v = (window.__pbLoss || []).slice(); window.__pbLoss = []; return v; }) });
      res.errors = errors.slice(0, 5);
      save();
    };
    await rec(turn);
    while (turn < TURNS) {
      if (process.env.FORCEPOP) { const [fn, ft] = process.env.FORCEPOP.split(',').map(Number); if (turn >= ft) { res.lastForce = await page.evaluate((n) => window.__lc3.forcePop(n), fn); if (process.env.CLEARG) res.lastClear = await page.evaluate(() => window.__lc3.clearGarrison()); if (process.env.REGARR && turn >= ft) res.lastRegarr = await page.evaluate((tid) => { const c = window.__growthAudit.dump().cities.find((x) => x.ownerId === 0); return c ? !!window.__civTest.addUnit(0, c.q, c.r, false, tid) : "no-city"; }, process.env.REGARR); } }
      if (GIVE.length && turn >= 3) await page.evaluate((ids) => window.__growthAudit.giveBuildings(0, ids), GIVE);
      let r = null;
      let retries = 0;
      for (;;) {
        if (process.env.BYPASS) await page.evaluate(() => window.__nnsMeasureDebug.setPlayerTreasury(500));
        r = await page.evaluate(() => new Promise((resolve) => {
          const dbg = window.__eraTestDebug;
          const turn0 = dbg.getWorldState().turn;
          const t0 = performance.now();
          dbg.endTurn();
          let saw = dbg.isEndTurnInProgress();
          const tick = () => {
            const ip = dbg.isEndTurnInProgress();
            if (ip) saw = true;
            if (!ip && (saw || performance.now() - t0 > 2000)) { resolve({ ms: performance.now() - t0, turn0, turn1: dbg.getWorldState().turn }); return; }
            if (performance.now() - t0 > 400000) { resolve({ ms: -1, turn0, turn1: dbg.getWorldState().turn }); return; }
            setTimeout(tick, 4);
          };
          setTimeout(tick, 0);
        }));
        if (r.turn1 > r.turn0) break;
        if (++retries > 12) throw new Error('tura nie przechodzi: ' + JSON.stringify(r));
        // Diagnostyka zatrzymania (obrona r1): zapisz widoczne przyciski i teksty nakladek, zeby bylo wiadomo, co blokuje.
        res.stalls = res.stalls || [];
        if (res.stalls.length < 20) {
          res.stalls.push({ turn, retry: retries, ctx: await page.evaluate(() => { const i = document.body.innerText.indexOf('WYKONAJ'); return i < 0 ? '' : document.body.innerText.slice(Math.max(0, i - 400), i + 60); }), visibleButtons: await page.evaluate(() => [...document.querySelectorAll('button')]
            .filter((x) => x.offsetParent !== null).map((x) => x.innerText.trim()).filter(Boolean).slice(0, 25)) });
          save();
        }
        // R2 (harness): zatrzymanie przez propozycje dyplomatyczne AI („Dyplomacja: X → Rozpatrz”, „WYMAGAJĄ DECYZJI”).
        // Od 2. ponowienia: otwórz „Rozpatrz”, potem odrzuć propozycję (Odrzuć/Nie/Odmów/Anuluj). Zapis w res.actions.
        if (retries >= 2) {
          // „Rozpatrz →” bywa elementem nie-<button> (np. <span>/<div>): szukamy najmniejszego widocznego elementu z tym tekstem.
          const rozp = await page.evaluate(() => { const els = [...document.querySelectorAll('body *')].filter((x) => x.offsetParent !== null && x.childElementCount === 0 && /^Rozpatrz/.test((x.textContent || '').trim())); const b = els[0]; if (!b) return null; const t = b.textContent.trim(); (b.closest('button,[role=button],a') || b).click(); return t; });
          if (rozp) { res.actions = res.actions || []; res.actions.push({ turn, action: 'diplo-rozpatrz', label: rozp }); save(); await wait(500); }
          const odm = await page.evaluate(() => { const els = [...document.querySelectorAll('body *')].filter((x) => x.offsetParent !== null && x.childElementCount === 0 && /^(Odrzuć|Odrzuc|Nie|Odmów|Anuluj)$/i.test((x.textContent || '').trim())); const b = els[0]; if (!b) return null; const t = b.textContent.trim(); (b.closest('button,[role=button],a') || b).click(); return t; });
          if (odm) { res.actions = res.actions || []; res.actions.push({ turn, action: 'diplo-odrzuc', label: odm }); save(); await wait(400); }
        }
        // Blokada bramki skarbca (NNS: „Nie można zakończyć tury”, zasób skarbiec): gracz zwieksza podatek do
        // propozycji gry (przycisk „Zwiększ podatek do X%”) -- ta sama akcja w obu wariantach; zapis w res.actions.
        const taxLabel = await page.evaluate(() => {
          const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent !== null && /^Zwiększ podatek do \d+%$/.test(x.innerText.trim()));
          if (!b) return null;
          const t = b.innerText.trim(); b.click(); return t;
        });
        if (taxLabel) { res.actions = res.actions || []; res.actions.push({ turn, action: 'tax-raise', label: taxLabel }); save(); await wait(400); }
        await page.keyboard.press('Escape').catch(() => {});
        await page.evaluate(() => {
          // „Zmienię sam” = zamknięcie ważnego powiadomienia BEZ zmiany ustawień gracza (podatek zostaje); patrz stalls w JSON.
          const re = /^(OK|Zamknij|Wróć|Rozumiem|Kontynuuj|Pomiń|Zamknij kartę|Wróć na mapę|Zmienię sam|ZAMKNIJ|Zamknij wszystkie informacyjne)$/i;
          for (const b of [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null && re.test(x.innerText.trim())).slice(0, 3)) { b.click(); }
        });
        await wait(300);
      }
      turn = r.turn1;
      await rec(turn);
      log(`T${turn} endTurnMs=${Math.round(r.ms)}`);
    }
    res.errors = errors.slice(0, 5);
    res.done = true;
    res.finishedAt = new Date().toISOString();
    save();
    log('DONE', res.perTurn.length, 'snapshots');
  } catch (e) {
    res.error = String((e && e.stack) || e).slice(0, 800);
    save();
    log('ERROR', res.error.slice(0, 300));
  } finally {
    await browser.close().catch(() => {});
  }
}
process.on('SIGTERM', () => process.exit(0));
main().then(() => process.exit(0));
