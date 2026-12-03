'use strict';
/**
 * fortring-perf-run.cjs -- R-WEB-MEASURE-FORTRING-PERF-Q2 (pomiar, BEZ zmian gry).
 *
 * Wariant ON (regula gry) albo OFF (__settingsLive.setFortRingOff(true), ustawiane PRZED startem), ten sam seed,
 * MAKSYMALNE ustawienia nowej gry (startNewGame, jak vlive3-fortring-live.cjs): difficulty Trudny, kosztJednostekPace
 * wysoki, diplomacyWarLevel trudna, kulturaReligiaLevel trudny, barbariansLevel trudny, civTypesCount 14.
 * SETUP (nie zmienia reguly): forceFortLive(0) po zalozeniu miasta gracza -> fort na wolnym heksie (fortCount >= 1).
 * Pomiar: czas endTurn (ms) na ture, fortCount po turze, skrot stanu (__detHarness.snapshotJson) w t30 i t60,
 * round-trip zapisu (__settingsLive.saveRoundTrip) w t30 (skrot przed/po) i w t60.
 * Wznawianie miedzy wywolaniami (limit 590 s na polecenie): quickSave co chunk + loadSlot; rzedy tur po ostatnim
 * zapisanym slocie sa odrzucane, jak w fortring-measure.cjs.
 *
 * Usage (z gra/): node tools/fortring-perf-run.cjs --variant on|off --seed 4242 --turns 60 --dist <abs> --scratch <abs> --out <abs> [--budget-sec 440]
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');
const { closeCivWelcome, prepareEndTurnGate } = require('./_live-ready.cjs');
const { TECH_SIDE_CLOSE_SEL, TECH_MAIN_CLOSE_SEL } = require('./measure-close-modals.cjs');
const { rejectAwaitingAiOffers } = require('./measure-reject-offers.cjs');
const { acceptForcedPeace } = require('./measure-forced-peace.cjs');

const GRA_DIR = path.resolve(__dirname, '..');
const TECH_SEL = { side: TECH_SIDE_CLOSE_SEL, main: TECH_MAIN_CLOSE_SEL };
const CHROME = process.env.CHROME_PATH || resolveChromePath() || '/usr/bin/chromium';
const wait = ms => new Promise(r => setTimeout(r, ms));

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def;
}
const VARIANT = arg('variant', null);
const DIST = arg('dist', null) ? path.resolve(arg('dist', null)) : null;
const SCRATCH = arg('scratch', null) ? path.resolve(arg('scratch', null)) : null;
const OUT = arg('out', null) ? path.resolve(arg('out', null)) : null;
if (!DIST || !SCRATCH || !OUT) { console.error('wymagane: --dist --scratch --out (absolutne, poza repo)'); process.exit(2); }
if (VARIANT !== 'on' && VARIANT !== 'off') { console.error('--variant on|off'); process.exit(2); }
const SEED = parseInt(arg('seed', '4242'), 10);
const TURNS = parseInt(arg('turns', '60'), 10);
const BUDGET_SEC = parseInt(arg('budget-sec', '440'), 10);
const HASH_AT = [30, TURNS];
const SLOT = `fortring-perf-${VARIANT}-seed${SEED}`;
const BYPASS_GOLD = 200;
const BYPASS_FOOD = 200;

const MAX_PARAMS = {
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Maly', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed: SEED,
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
  renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 14, cityStatesCount: 2,
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Normalnie', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', battleAlwaysManual: false, victoryMode: 'moc_i_dominacja', buildingCostPace: 'niski',
    kosztJednostekPace: 'wysoki', wzrostLudnosciPace: 'wysoki', ruchSwiataPace: 'krotki', landFractionPercent: 30,
    landFractionCustom: false, cityStateDifficultyOverride: 'normal', cityLimitBase: 10,
    diplomacyWarLevel: 'trudna', kulturaReligiaLevel: 'trudny',
  },
  villageRewardsEnabled: true,
};

const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');
/** Diagnostyka round-trip: klucze najwyzszego poziomu rozne przed/po (pierwsza roznica + kontekst). */
function diffTopKeys(a, b) {
  const A = JSON.parse(a); const B = JSON.parse(b); const out = [];
  for (const k of [...new Set([...Object.keys(A), ...Object.keys(B)])]) {
    const ja = JSON.stringify(A[k]); const jb = JSON.stringify(B[k]);
    if (ja === jb) continue;
    let i = 0; while (i < ja.length && i < jb.length && ja[i] === jb[i]) i++;
    out.push({ key: k, firstDiffAt: i, beforeCtx: ja.slice(Math.max(0, i - 80), i + 120), afterCtx: jb.slice(Math.max(0, i - 80), i + 120) });
  }
  return out;
}
const median = arr => { const s = arr.slice().sort((a, b) => a - b); if (!s.length) return null; const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const percentile = (arr, p) => { const s = arr.slice().sort((a, b) => a - b); if (!s.length) return null; return s[Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1))]; };

/** Skrot stanu znormalizowany jak w fortring-measure.cjs (stateJson). */
async function stateJson(page) {
  return page.evaluate(() => {
    const o = JSON.parse(window.__detHarness.snapshotJson());
    delete o.meta;
    if (Array.isArray(o.units)) for (const u of o.units) { if (u && 'stackGroupId' in u) u.stackGroupId = null; }
    if (Array.isArray(o.cities)) for (const c of o.cities) {
      if (!c) continue;
      if (Array.isArray(c.budowaLista) && c.budowaLista.length === 0) delete c.budowaLista;
      if (c.magazynZywnosci === 0) delete c.magazynZywnosci;
      if (c.postepBudynkowUsuniete && typeof c.postepBudynkowUsuniete === 'object' && Object.keys(c.postepBudynkowUsuniete).length === 0) delete c.postepBudynkowUsuniete;
    }
    delete o.resourceLedgerHistory;
    return JSON.stringify(o);
  });
}

function closeModalsInPage({ side, main }) {
  const closed = [];
  const aud = document.querySelector('.civ-diplo-aud');
  if (aud && aud.style.display !== 'none') { const b = aud.querySelector('.civ-diplo-aud-back'); if (b) { b.click(); closed.push('aud'); } }
  if (document.getElementById('civ-amp-title')) { const b = document.querySelector('.civ-amp-btn-sep'); if (b) { b.click(); closed.push('amp'); } }
  const tn = document.getElementById('civ-tech-discovery-notice-host');
  if (tn) { const b = tn.querySelector(side) || tn.querySelector(main); if (b) { b.click(); closed.push('tech'); } }
  return closed.length;
}
async function closeEndTurnModals(page) {
  let total = 0;
  for (let k = 0; k < 20; k++) {
    const n = await page.evaluate(closeModalsInPage, TECH_SEL);
    if (n === 0) break;
    total += n;
    await wait(300);
  }
  return total;
}
async function clearBattles(page) {
  let n = 0; let clean = 0;
  for (let k = 0; k < 400; k++) {
    await closeEndTurnModals(page);
    const bs = await page.evaluate(() => window.__aiTradeWiringTestDebug.battleState());
    if (!bs.preBattleOpen && !bs.pendingAuto && !bs.sceneOpen && !bs.summaryOpen && !bs.resolving) { if (++clean >= 2) break; await wait(150); continue; }
    clean = 0;
    const act = await page.evaluate(() => {
      const h = window.__aiTradeWiringTestDebug;
      const b = document.querySelector('.pb-overlay [data-act="auto"]');
      if (b) { b.click(); return 'auto'; }
      if (h.closeBattleSummary()) return 'summary';
      if (h.flushBattles()) return 'flush';
      return 'wait';
    });
    if (act === 'auto') n++;
    await wait(act === 'wait' ? 300 : 150);
  }
  return n;
}
const turnOf = page => page.evaluate(() => window.__aiTradeWiringTestDebug.state().turn);

/** Jedna tura jak fortring-measure.cjs (blokady, oferty, przymusowy pokoj, bramka; bypass zlota/zywnosci tylko gdy bramka blokuje). */
async function playOneTurn(page, counters) {
  const before = await turnOf(page);
  await closeEndTurnModals(page);
  counters.battlesAuto += await clearBattles(page);
  const seen = new Set();
  counters.offersRejected += (await rejectAwaitingAiOffers(page, seen)).confirmed;
  await acceptForcedPeace(page, counters, wait);
  // Bramka NNS (prognoza skarbca/spichlerza): jak vlive3-fortring-live.cjs -- harness podnosi skarbiec/spichlerz do progow,
  // gdy gra zglasza canEnd=false (surowe ustawienie stanu, ta sama procedura przy ON i OFF); licznik gateBypass = liczba takich podbic.
  let gate = await prepareEndTurnGate(page);
  if (gate.changed) counters.gateBypass++;
  for (let k = 0; k < 6 && !gate.canEnd; k++) {
    await closeEndTurnModals(page);
    await clearBattles(page);
    await rejectAwaitingAiOffers(page, seen);
    await acceptForcedPeace(page, counters, wait);
    await wait(500);
    gate = await prepareEndTurnGate(page);
  }
  let canEnd = gate.canEnd && await page.evaluate(() => window.__aiTradeWiringTestDebug.canEnd());
  if (!canEnd) {
    const info = await page.evaluate(() => ({ g: window.__nnsMeasureDebug.gateInfo(), battle: window.__aiTradeWiringTestDebug.battleState() }));
    return { stop: 'cannot-end', why: info, cityDiag: (await page.evaluate(() => { const o = JSON.parse(window.__detHarness.snapshotJson()); return { gameOver: (window.__defeatTestDebug && window.__defeatTestDebug.isGameOver) ? window.__defeatTestDebug.isGameOver() : null, nCities: (o.cities || []).filter(Boolean).length, owners: (o.cities || []).filter(Boolean).map(c => c.ownerId ?? c.owner ?? c.wlasciciel ?? null), keys: Object.keys((o.cities || []).find(Boolean) || {}).slice(0, 30) }; })) };
  }
  await closeEndTurnModals(page);
  const t0 = await page.evaluate(() => performance.now());
  await page.evaluate(() => window.__aiTradeWiringTestDebug.endTurn());
  const deadline = Date.now() + 240000;
  let advanced = false;
  while (!advanced && Date.now() < deadline) {
    advanced = await page.evaluate(t => window.__aiTradeWiringTestDebug.state().turn > t && !window.__aiTradeWiringTestDebug.isEndTurnInProgress(), before);
    if (!advanced) { await closeEndTurnModals(page); await wait(100); }
  }
  const t1 = await page.evaluate(() => performance.now());
  if (!advanced) {
    const diag = await page.evaluate(() => ({ turn: window.__aiTradeWiringTestDebug.state().turn, inProgress: window.__aiTradeWiringTestDebug.isEndTurnInProgress(), battle: window.__aiTradeWiringTestDebug.battleState(), gate: window.__nnsMeasureDebug.gateInfo() }));
    return { stop: 'endturn-timeout', diag, cityDiag: (await page.evaluate(() => { const o = JSON.parse(window.__detHarness.snapshotJson()); return { gameOver: (window.__defeatTestDebug && window.__defeatTestDebug.isGameOver) ? window.__defeatTestDebug.isGameOver() : null, nCities: (o.cities || []).filter(Boolean).length, owners: (o.cities || []).filter(Boolean).map(c => c.ownerId ?? c.owner ?? c.wlasciciel ?? null), keys: Object.keys((o.cities || []).find(Boolean) || {}).slice(0, 30) }; })) };
  }
  return { ms: Math.round((t1 - t0) * 10) / 10, turn: await turnOf(page) };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(SCRATCH, { recursive: true });
  const base = `fortring-perf-${VARIANT}-seed${SEED}`;
  const statePath = path.join(SCRATCH, base + '.state.json');
  const rowsPath = path.join(SCRATCH, base + '.rows.jsonl');
  const profileDir = path.join(SCRATCH, 'profile-' + VARIANT + '-seed' + SEED);
  const state = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : null;
  if (state && state.done) { console.log('[fortring-perf] bieg juz zakonczony; nic do zrobienia'); return; }
  const resumed = !!state;
  const counters = state ? state.counters : { gateBypass: 0, battlesAuto: 0, offersRejected: 0, forcedPeaceAccepted: 0 };
  const t0 = Date.now();
  const errors = [];
  const ctx = await chromium.launchPersistentContext(profileDir, { headless: true, executablePath: CHROME, viewport: { width: 1280, height: 800 },
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
  const page = ctx.pages()[0] || await ctx.newPage();
  page.on('pageerror', e => errors.push(String(e && e.message).slice(0, 300)));
  const endTurnBlocks = [];
  page.on('console', m => { if (/\[EndTurn\] blocked/.test(m.text())) endTurnBlocks.push(m.text().slice(0, 240)); });
  let stopReason = null; let roundTrip = []; let done = false; let partial = false;
  let savedTurn = state ? state.lastTurn : 0;
  let savedCounters = state ? { ...state.counters } : { ...counters };
  try {
    await page.goto('file://' + path.join(DIST, 'index.html') + '?civTest=1', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__aiTradeWiringTestDebug && !!window.__nnsMeasureDebug && !!window.__detHarness && !!window.__settingsLive, null, { timeout: 180000 });
    const ringRead = await page.evaluate((off) => { window.__settingsLive.setFortRingOff(off); return window.__settingsLive.fortRingOff(); }, VARIANT === 'off');
    if (ringRead !== (VARIANT === 'off')) throw new Error('odczyt przelacznika nie zgadza sie z wariantem: ' + ringRead);
    await page.evaluate((p) => window.__settingsLive.startNewGame(p), MAX_PARAMS);
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity() === true, null, { timeout: 600000, polling: 500 });
    if (!resumed) {
      const founded = await page.evaluate(() => window.__nnsMeasureDebug.foundFirstCity());
      if (!founded) throw new Error('foundFirstCity=false');
      // Po zalozeniu miasta flaga awaitingFirstCity bywa zwalniana z opoznieniem (rep 4: blokada „awaitingFirstPlayerCity” w t1): czekaj do 30 s.
      for (let k = 0; k < 60; k++) { if (await page.evaluate(() => window.__nnsMeasureDebug.awaitingFirstCity() === false)) break; await page.waitForTimeout(500); }
      if (await page.evaluate(() => window.__nnsMeasureDebug.awaitingFirstCity() !== false)) throw new Error('awaitingFirstCity nie zwolnione po 30 s');
      await page.waitForTimeout(4000);
      await closeCivWelcome(page);
      // --no-force-fort: kontrola bez wymuszonego fortu (diagnoza utraty miasta, nie wchodzi do pomiaru czasu).
      if (!process.argv.includes('--no-force-fort')) {
        const forced = await page.evaluate(() => window.__settingsLive.forceFortLive(0));
        if (!forced) throw new Error('forceFortLive: brak wolnego heksu');
      }
    } else {
      const kept = fs.readFileSync(rowsPath, 'utf8').trim().split('\n').map(l => JSON.parse(l))
        .filter(r => r.kind !== 'turn' || r.turn <= state.lastTurn)
        .filter(r => !(r.kind === 'roundtrip' && r.turn > state.lastTurn));
      fs.writeFileSync(rowsPath, kept.map(r => JSON.stringify(r)).join('\n') + '\n');
      const loaded = await page.evaluate(slot => window.__aiTradeWiringTestDebug.loadSlot(slot), SLOT);
      if (loaded === false) throw new Error('loadSlot zwrocil false (slot ' + SLOT + ')');
      await closeCivWelcome(page);
      fs.appendFileSync(rowsPath, JSON.stringify({ kind: 'resume', fromTurn: state.lastTurn, turnAfterLoad: await turnOf(page), forts: await page.evaluate(() => window.__settingsLive.fortCount()) }) + '\n');
    }
    await page.evaluate(() => { const t = window.__truceTestDebug; if (t && t.suppressVictoryForTest) t.suppressVictoryForTest(); });
    if (!resumed) {
      fs.writeFileSync(rowsPath, JSON.stringify({ kind: 'start', variant: VARIANT, seed: SEED, ringOff: ringRead, settings: await page.evaluate(() => window.__settingsLive.getSettings()), turn: await turnOf(page), forts: await page.evaluate(() => window.__settingsLive.fortCount()) }) + '\n');
    }
    let turnNow = await turnOf(page);
    while (turnNow < TURNS) {
      if ((Date.now() - t0) / 1000 > BUDGET_SEC) { partial = true; break; }
      const r = await playOneTurn(page, counters);
      if (r.stop) { stopReason = { tura: turnNow, ...r }; break; }
      const forts = await page.evaluate(() => window.__settingsLive.fortCount());
      // Diagnostyka utraty miasta (odczyt tylko do odczytu): liczba miast i ich wlasciciele po turze.
      const cityInfo = await page.evaluate(() => { const o = JSON.parse(window.__detHarness.snapshotJson()); const cs = (o.cities || []).filter(Boolean); return { n: cs.length, owners: cs.map(c => c.ownerId ?? c.owner ?? c.wlasciciel ?? null), awaiting: window.__nnsMeasureDebug.awaitingFirstCity() }; });
      const row = { kind: 'turn', turn: r.turn, ms: r.ms, forts, cities: cityInfo };
      if (HASH_AT.includes(r.turn)) row.stateSha256 = sha256(await stateJson(page));
      fs.appendFileSync(rowsPath, JSON.stringify(row) + '\n');
      console.log(`[fortring-perf ${VARIANT} s${SEED}] tura ${r.turn} ${r.ms} ms forty=${forts}`);
      turnNow = r.turn;
      if (r.turn === 30 || r.turn === TURNS) {
        // Round-trip zapisu w tej samej stronie (persistSaveToSlot + loadGameFromSlot): skrot przed i po.
        const jb = await stateJson(page);
        const fb = await page.evaluate(() => window.__settingsLive.fortCount());
        const rt = await page.evaluate(() => window.__settingsLive.saveRoundTrip());
        const ja = await stateJson(page);
        const fa = await page.evaluate(() => window.__settingsLive.fortCount());
        const item = { kind: 'roundtrip', turn: r.turn, saved: rt.saved, shaBefore: sha256(jb), shaAfter: sha256(ja), identical: jb === ja, fortsBefore: fb, fortsAfter: fa, diff: jb === ja ? [] : diffTopKeys(jb, ja).slice(0, 8) };
        fs.appendFileSync(rowsPath, JSON.stringify(item) + '\n');
        roundTrip.push(item);
      }
    }
    if (!stopReason && !partial && turnNow >= TURNS) done = true;
    if (partial && !stopReason) {
      const ok = await page.evaluate(slot => window.__aiTradeWiringTestDebug.quickSave(slot), SLOT);
      if (ok === false) throw new Error('quickSave zwrocil false');
      savedTurn = turnNow;
      savedCounters = { ...counters };
    }
  } catch (e) {
    stopReason = stopReason || { blad: String(e && e.message).slice(0, 4000) };
  } finally {
    await ctx.close().catch(() => {});
  }
  if (stopReason) stopReason.endTurnBlocks = endTurnBlocks.slice(-8);
  const lastTurn = done ? TURNS : savedTurn;
  fs.writeFileSync(statePath, JSON.stringify({ variant: VARIANT, seed: SEED, lastTurn, counters: done ? counters : savedCounters, done: done && !stopReason, stopReason, errors: errors.slice(0, 10) }, null, 1));
  console.log(`[fortring-perf ${VARIANT} s${SEED}] chunk: lastTurn=${lastTurn} partial=${partial} done=${done} stop=${JSON.stringify(stopReason)} sec=${Math.round((Date.now() - t0) / 1000)}`);
  if (!(done && !stopReason)) { process.exitCode = stopReason ? 1 : 0; return; }
  const rows = fs.readFileSync(rowsPath, 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const turnRows = rows.filter(r => r.kind === 'turn' && typeof r.ms === 'number');
  const msList = turnRows.map(r => r.ms);
  const summary = {
    schema: 'fortring-perf-run-v1', variant: VARIANT, seed: SEED, turnsRequested: TURNS, turnsDone: turnRows.length,
    maxSettings: MAX_PARAMS.advanced, difficulty: MAX_PARAMS.difficulty, civTypesCount: MAX_PARAMS.civTypesCount,
    ringOff: VARIANT === 'off', msMedian: median(msList), msP95: percentile(msList, 95), msMax: Math.max(...msList),
    msTotal: msList.reduce((a, b) => a + b, 0),
    fortsFirst: turnRows[0].forts, fortsLast: turnRows[turnRows.length - 1].forts, fortsMax: Math.max(...turnRows.map(r => r.forts)),
    hashes: rows.filter(r => r.stateSha256).map(r => ({ turn: r.turn, sha256: r.stateSha256 })),
    roundTrip: rows.filter(r => r.kind === 'roundtrip'), counters, resumedChunks: rows.filter(r => r.kind === 'resume').length,
    pageErrors: errors.slice(0, 10),
  };
  const jsonl = rows.map(r => JSON.stringify(r)).concat([JSON.stringify({ kind: 'summary', ...summary })]).join('\n') + '\n';
  const gz = zlib.gzipSync(Buffer.from(jsonl));
  fs.writeFileSync(path.join(OUT, base + '.jsonl.gz'), gz);
  fs.writeFileSync(path.join(OUT, base + '.summary.json'), JSON.stringify(summary, null, 1) + '\n');
  console.log(JSON.stringify(summary, null, 1));
  console.log(`zapisano: ${base}.jsonl.gz sha256=${crypto.createHash('sha256').update(gz).digest('hex')}`);
}

main().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
