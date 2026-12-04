'use strict';
/**
 * ai-war-noattack-diag-live.cjs -- R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 (Chromium, zywa gra).
 *
 * Tryby:
 *   scen  -- scenariusz sztuczny: od tury 3 setWar(gracz, AI) + addUnit dwoch jednostek AI przy stolicy
 *            gracza (jak w FALI 955 verify), potem endTurn do --turns.
 *   ctrl  -- kontrola naturalna: BEZ setWar i BEZ addUnit, endTurn do --turns; zapisuje status pary
 *            (wojna powstaje naturalnie lub nie).
 *
 * Na kazdym endTurn zapisuje: status pary gracz<->AI (__respektMilTest.stan), jednostki AI w promieniu
 * RAD od stolicy gracza (typ, hp, pozycja), jednostki gracza w tym promieniu, liczbe spadkow hp
 * (bitwy) miedzy turami per strona, oraz rozkazy move/attack zwrocone przez decideAITurn dla kazdego
 * wlasciciela AI (hak w kopii bundla: patch-ai-war-noattack-bundle.cjs, poza repo).
 *
 * Uruchomienie (z gra/): node tools/ai-war-noattack-diag-live.cjs <Gra-LIVE.html> <scen|ctrl> <seed> <turns> <wyjscie.json>
 * Kod wyjscia: 0 = dane zapisane; 2 = blad infrastruktury.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');
// r3: wiszaca oferta handlowa AI->gracz blokuje koniec tury (przyczyna zatrzymania 4242 T12 w r2) -- pasywny gracz odrzuca.
const { rejectAwaitingAiOffers } = require('./measure-reject-offers.cjs');

const HTML = path.resolve(process.argv[2] || '');
const MODE = process.argv[3] || 'scen';
const SEED = Number(process.argv[4] || 777);
const TURNS = Number(process.argv[5] || 12);
const OUT = path.resolve(process.argv[6] || path.join(process.cwd(), `noattack-${MODE}-${SEED}.json`));
const RAD = 3;
const SETUP_TURN = 3;

// Poziom MAKSYMALNY (ZASADA TESTOWANIA 2026-11-26): Trudny, koszty jednostek Wysoki x4, dyplomacja trudna,
// kultura trudna, barbarzyncy trudni, rzeki Duzo (najwyzszy dostepny poziom gestosci), civTypesCount 14.
const MAX_PARAMS = {
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brazu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Maly', rivals: '9', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed: SEED,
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
};

const hexDist = (a, b) => {
  const dq = a.q - b.q; const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
};

async function snapshot(page, me, cap, aiOwners) {
  return page.evaluate(({ me, cap, aiOwners, RAD }) => {
    const st = window.__civTest.state();
    const units = window.__dbgUnits || [];
    const dist = (a, b) => { const dq = a.q - b.q; const dr = a.r - b.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
    const near = (u) => cap && dist(u, cap) <= RAD;
    const pack = (u) => ({ id: u.id, owner: u.ownerId, typ: u.typeId ?? u.category ?? null, q: u.q, r: u.r, hp: Math.round((u.hp ?? 0) * 100) / 100, ruchLeft: u.ruchLeft ?? null, gen: !!u.isGeneral, garnizon: !!u.inGarnizon });
    const aiNear = units.filter(u => aiOwners.includes(u.ownerId) && near(u)).map(pack);
    const meNear = units.filter(u => u.ownerId === me && near(u)).map(pack);
    const status = {};
    for (const o of aiOwners) status[o] = window.__respektMilTest ? window.__respektMilTest.stan(me, o).status : null;
    const allAi = units.filter(u => aiOwners.includes(u.ownerId)).map(pack);
    const allMe = units.filter(u => u.ownerId === me).map(pack);
    // r2: stan miast -- stolica (owner) i liczba miast gracza; zwyciestwo/porazka (gameOver) widoczna po zatrzymaniu tury.
    const capOwner = (st.cities.find(c => c.id === cap.id) || {}).ownerId ?? null;
    const meCities = st.cities.filter(c => c.ownerId === me).length;
    return { turn: st.turn, status, cap, capOwner, meCities, aiNear, meNear, aiTotal: allAi.length, meTotal: allMe.length, allAi, allMe };
  }, { me, cap, aiOwners, RAD });
}

/** Zlicza spadki hp (bitwy/obrazenia) miedzy kolejnymi zrzutami jednostek o tym samym id. */
function hpDrops(prev, cur) {
  if (!prev) return { me: 0, ai: 0, kills: { me: 0, ai: 0 } };
  const pm = new Map(prev.map(u => [u.id, u]));
  const cm = new Map(cur.map(u => [u.id, u]));
  let me = 0; let ai = 0; let kMe = 0; let kAi = 0;
  for (const [id, p] of pm) {
    const c = cm.get(id);
    if (!c) { if (p.owner === 0) kMe++; else kAi++; continue; }
    if (c.hp < p.hp) { if (p.owner === 0) me++; else ai++; }
  }
  return { me, ai, kills: { me: kMe, ai: kAi } };
}

async function main() {
  if (!HTML) throw new Error('brak sciezki do Gra-LIVE.html');
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const report = { mode: MODE, seed: SEED, turns: TURNS, rad: RAD, rows: [], errors: [] };
  try {
    const page = await (await browser.newContext()).newPage();
    page.on('pageerror', e => { report.errors.push(String(e.message)); if (process.env.NOATTACK_DEBUG) console.error('PAGEERR', String(e.message).slice(0, 300)); });
    page.on('crash', () => console.error('CRASH'));
    // r2: zbieraj ostrzezenia bramki konca tury ([EndTurn] blocked: ...) -- przyczyna zatrzymania tury.
    const endTurnWarn = [];
    page.on('console', m => { const t = m.text(); if (t.includes('[EndTurn] blocked')) endTurnWarn.push(t.slice(0, 300)); });
    await page.goto('file://' + HTML + `?civTest=1&civSeed=${SEED}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!window.__settingsLive && !!window.__nnsMeasureDebug && !!window.__eraTestDebug, null, { timeout: 120000 });
    await page.evaluate((p) => window.__settingsLive.startNewGame(p), MAX_PARAMS);
    // Swiat jest tworzony po starcie: czekaj na koniec overlayu "Tworzenie swiata" (jak ai-rebel-verify-max-live.cjs).
    await page.waitForFunction(() => { try { return window.__eraTestDebug.getWorldState().turn >= 1; } catch (_) { return false; } }, null, { timeout: 240000 });
    await page.waitForFunction(() => {
      const ov = Array.from(document.querySelectorAll('*')).some(el => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
      return !ov && window.__nnsMeasureDebug.awaitingFirstCity() === true;
    }, null, { timeout: 600000, polling: 500 });
    const foundOk = await page.evaluate(() => window.__nnsMeasureDebug.foundFirstCity());
    if (!foundOk) throw new Error('foundFirstCity=false');
    await page.waitForFunction(() => { const st = window.__civTest.state(); return st.cities.some(c => c.ownerId === st.me) && window.__respektMilTest.owners().length > 0; }, null, { timeout: 300000, polling: 500 });
    await page.waitForTimeout(3000);

    const s0 = await page.evaluate(() => window.__civTest.state());
    const me = s0.me;
    // Wlasciciele AI z haka __respektMilTest.owners() (lista AI bez gracza, barbarzyncow i miast-panstw).
    const aiOwners = await page.evaluate(() => window.__respektMilTest.owners());
    report.me = me; report.aiOwners = aiOwners;
    // Stolica gracza = jego pierwsze miasto (po id), jak w harnessie wojny.
    const myCity = s0.cities.filter(c => c.ownerId === me).sort((a, b) => (a.id < b.id ? -1 : 1))[0];
    const cap = { q: myCity.q, r: myCity.r, id: myCity.id };
    report.cap = cap;

    let prevAll = null;
    let setupDone = false;
    for (let step = 0; step < TURNS + 2; step++) {
      const snap = await snapshot(page, me, cap, aiOwners);
      if (snap.turn > TURNS) break;
      if (MODE === 'scen' && !setupDone && snap.turn >= SETUP_TURN) {
        // Scenariusz: wojna gracz<->AI (pierwszy AI) + dwie jednostki AI przy stolicy gracza.
        const ai = aiOwners[0];
        await page.evaluate(({ me, ai }) => window.__civTest.setWar(me, ai), { me, ai });
        const placed = [];
        for (const [dq, dr] of [[2, 0], [-2, 0]]) {
          const id = await page.evaluate(({ ai, q, r }) => window.__civTest.addUnit(ai, q, r, false, 'Wojownik'), { ai, q: cap.q + dq, r: cap.r + dr });
          placed.push({ id, dq, dr });
        }
        report.setup = { turn: snap.turn, ai, placed };
        setupDone = true;
      }
      const hpd = hpDrops(prevAll, snap.allAi.concat(snap.allMe));
      report.rows.push({ turn: snap.turn, status: snap.status, capOwner: snap.capOwner, meCities: snap.meCities, aiTotal: snap.aiTotal, meTotal: snap.meTotal, aiNear: snap.aiNear, meNear: snap.meNear, hpDrops: hpd });
      prevAll = snap.allAi.concat(snap.allMe);

      await page.evaluate(() => { window.__dbgCmdLog = []; window.__dbgCapLog = []; window.__dbgExecLog = []; window.__dbgDecideLog = []; window.__dbgPhaseLog = []; window.__dbgPushLog = []; });
      try { const o = await rejectAwaitingAiOffers(page, new Set()); if (o.attempts) report.offersRejected = (report.offersRejected || 0) + o.confirmed; } catch (_) { /* brak haka -- pomijamy */ }
      const before = snap.turn;
      // R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 r2: regula gry "prognoza skarbca < 0 blokuje koniec tury"
      // (K2 z SAVEMAT Q2 r3) zatrzymywala tury w T6/T17. Doladowanie skarbca gracza do 300 przed kazdym
      // koncem tury (jak MATRIX_TOPUP=300 w saveload-matrix-q2-runner.cjs); licznik w report.topups.
      const topped = await page.evaluate((me) => {
        try {
          const g = window.__settingsLive.ownerTreasuryLive(me);
          if (g < 300) { window.__ledgerRealPathDebug.setTreasury(me, 300); return { from: g, to: 300 }; }
          return null;
        } catch (e) { return { err: String(e && e.message) }; }
      }, me);
      if (topped) { report.topups = (report.topups || 0) + 1; }
      await page.evaluate(() => window.__eraTestDebug.endTurn());
      const t0 = Date.now();
      for (;;) {
        const inProg = await page.evaluate(() => window.__eraTestDebug.isEndTurnInProgress());
        const now = await page.evaluate(() => window.__eraTestDebug.getWorldState().turn);
        if (!inProg && now > before) break;
        try { const o = await rejectAwaitingAiOffers(page, new Set()); if (o.confirmed) report.offersRejected = (report.offersRejected || 0) + o.confirmed; } catch (_) { /* brak haka */ }
        if (Date.now() - t0 > 120000) {
          // Zawieszenie endTurn: zrzut stanu oczekiwania (flaga awaiting = aiTurnAwaitingBattle, jak w __truceTestDebug.wearDiagForTest).
          report.stall = await page.evaluate(({ me, owners, capId }) => {
            const out = { turn: window.__eraTestDebug.getWorldState().turn, inProg: window.__eraTestDebug.isEndTurnInProgress(), pary: {} };
            const stc = window.__civTest.state();
            out.capOwner = (stc.cities.find(c => c.id === capId) || {}).ownerId ?? null;
            out.meCities = stc.cities.filter(c => c.ownerId === me).length;
            for (const o of owners) {
              try { out.pary[o] = window.__truceTestDebug.wearDiagForTest(me, o); } catch (e) { out.pary[o] = String(e && e.message); }
            }
            out.ostatnieRozkazy = (window.__dbgCmdLog || []).slice(-3);
            return out;
          }, { me, owners: aiOwners, capId: cap.id });
          report.stallEndTurnWarn = endTurnWarn.slice(-10);
          throw new Error('endTurn zawieszony (>120 s) przy turze ' + before + ' -- zrzut w report.stall');
        }
        await new Promise(r => setTimeout(r, 150));
      }
      const cmds = await page.evaluate(() => window.__dbgCmdLog || []);
      report.rows[report.rows.length - 1].aiCmds = cmds;
      // r3: logi przejmowania miast (haki r3-patch-bundle; puste w starszym bundlu).
      const dbg = await page.evaluate(() => ({ cap: window.__dbgCapLog || [], exec: window.__dbgExecLog || [], dec: window.__dbgDecideLog || [], ph: window.__dbgPhaseLog || [], push: window.__dbgPushLog || [] }));
      report.rows[report.rows.length - 1].capLog = dbg.cap;
      report.rows[report.rows.length - 1].execLog = dbg.exec;
      report.rows[report.rows.length - 1].decideLog = dbg.dec; report.rows[report.rows.length - 1].phaseLog = dbg.ph; report.rows[report.rows.length - 1].pushLog = dbg.push;
    }
    const last = await snapshot(page, me, cap, aiOwners);
    report.rows.push({ turn: last.turn, status: last.status, aiTotal: last.aiTotal, meTotal: last.meTotal, aiNear: last.aiNear, meNear: last.meNear, hpDrops: hpDrops(prevAll, last.allAi.concat(last.allMe)) });
    report.ok = true;
  } catch (e) {
    report.ok = false;
    report.blad = String((e && e.stack) || e);
  } finally {
    await browser.close();
    fs.writeFileSync(OUT, JSON.stringify(report, null, 1));
    console.log(JSON.stringify({ ok: report.ok, mode: MODE, seed: SEED, rows: report.rows.length, out: OUT, blad: report.blad || null, errors: report.errors.slice(0, 3) }));
  }
  process.exitCode = report.ok ? 0 : 2;
}

main().catch((e) => { console.error('INFRA: ' + (e && e.stack || e)); process.exit(2); });
