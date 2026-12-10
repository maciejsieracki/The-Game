'use strict';
/**
 * R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 r4: TEST reguly ruchu PO CIOSIE (decyzja wlasciciela Q64=A + modyfikacja, 2026-12-05)
 * na PRAWDZIWEJ scenie bitwy (Chromium, BattleScene): jednostka po ciosie STOI, chyba ze moze stanac na polu z korzystniejszym katem
 * uderzenia w tego samego wroga (front -> bok/tyl, bok -> tyl, tyl -> brak ruchu). Ta sama regula dla obu stron (atk i def).
 * Asercje dla kazdej kontynuacji po ciosie, osobno dla atk i def:
 *   A1 ruch konczy sie na polu o WYZSZYM kacie (zero zawracan i krokow bez poprawy kata), z boku tylko na tyl,
 *   A2 start z tylu => 0 krokow, A3 uderzony wrog martwy/zalamany => 0 krokow,
 *   A4 zero krokow "ku nastepnemu wrogowi" bez poprawy kata, A5 obie strony maja >= 1 kontynuacje (pokrycie).
 * Uruchom z gra/: node tools/battle-after-strike-test.cjs     AS_SEEDS=1,2,3  AS_SCENARIOS=bitwa_duza_pole,konnica,rzym_grecja  AS_MANUAL=0|1
 * AS_JSON=<plik>: zapis surowych wynikow (do pomiaru przed/po).
 * BRAMKA = DOMYSLNY zestaw (AS_SEEDS i AS_SCENARIOS nieustawione). Zawezenie do jednego ziarna/scenariusza (np. AS_SEEDS=1 AS_SCENARIOS=konnica)
 * jest TYLKO narzedziem diagnostycznym: wykrywanie mutacji `rk >= curRank` (zarzut 6 Evaluatora) zmierzone na domyslnym zestawie: rc 1
 * (mutacja wykryta, komunikat 'brak poprawy kata (flank -> flank)'); na zawezonym zestawie rc 0 -- nie uzywac jako dowodu.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const { resolveChromePath } = require('./_chrome-path.cjs');
const root = path.resolve(__dirname, '..');
const SEEDS = (process.env.AS_SEEDS || '1,2,3').split(',').map(Number);
const SCENARIOS = (process.env.AS_SCENARIOS || 'bitwa_duza_pole,konnica,rzym_grecja').split(',');
const MANUAL = process.env.AS_MANUAL === '2' ? 2 : process.env.AS_MANUAL === '1' ? 1 : 0; // 2 = reczny z rozkazami ataku gracza (r5)
const MAX_MS = Number(process.env.AS_MAX_MS || 400000);
const RANK = { front: 0, flank: 1, rear: 2 };

async function runOne(server, browser, scenario, seed) {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/battle-sideways-afterstrike-entry.html?scenario=${scenario}&seed=${seed}&manual=${MANUAL}`, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => window.__asReady === true, undefined, { timeout: 60000 });
  let timedOut = false;
  try { await page.waitForFunction(() => window.__asFinished === true, undefined, { timeout: MAX_MS, polling: 1000 }); } catch { timedOut = true; }
  const r = await page.evaluate(() => JSON.parse(JSON.stringify(window.__as)));
  await page.close();
  assert.deepEqual(errors, [], 'bledy strony: ' + errors.join('; '));
  return { ...r, timedOut };
}

function check(r, label, tot) {
  const fails = [];
  const need = (cond, msg) => { if (!cond) fails.push(`${label}: ${msg}`); };
  for (const c of r.conts) {
    const k = c.side;
    tot[k].conts++;
    // r5: jednostka z ROZKAZEM gracza (tryb reczny) idzie wg rozkazu -- _continueAfterStrike nie powinno byc dla niej wolane (wyjatek rozkazu, nie asymetria reguly).
    if (MANUAL === 2 && k === 'atk') need(!c.ordered, `atk: kontynuacja po ciosie dla jednostki Z ROZKAZEM gracza (powinna isc wg rozkazu)`);
    if (c.startArc === 'rear') { tot[k].rearStart++; need(c.steps.length === 0, `${k}: start z tylu, a ${c.steps.length} krokow`); }
    if (!c.struckAlive) need(c.steps.length === 0, `${k}: uderzony nie zyje, a ${c.steps.length} krokow`);
    // Zalamanie w trakcie marszu: ucieczka (_fleeStep) przejmuje jednostke, asercja kata nie dotyczy marszu po ciosie (abort 'routed').
    if (c.abort === 'routed') { tot[k].routedMid = (tot[k].routedMid || 0) + 1; continue; }
    if (c.steps.length) {
      tot[k].moved++; tot[k].steps += c.steps.length;
      // Uderzony wrog moze zginac/zalamac sie (endArc null) albo przestawic sie/obrocic w trakcie marszu (inne jednostki dzialaja w tej samej turze):
      // wtedy kat koncowy nie jest miarodajny (liczone osobno w SUMA.targetGone / targetMoved), wazne by nie byl GORSZY niz start.
      const targetGone = c.endArc === null;
      const targetMoved = !targetGone && (c.sFace1 !== c.sFace0 || c.sPos1[0] !== c.sPos0[0] || c.sPos1[1] !== c.sPos0[1]);
      if (targetGone) tot[k].targetGone = (tot[k].targetGone || 0) + 1;
      else if (targetMoved) tot[k].targetMoved = (tot[k].targetMoved || 0) + 1;
      if (c.abort) tot[k].aborted = (tot[k].aborted || 0) + 1;
      if (!targetGone && !targetMoved) {
        // r3 (zarzut Evaluatora 1): przerwanie 'drift' (krok zblizajacy do innego wroga bez zysku kata) musi zostawic jednostke na kacie
        // WYZSZYM niz start. Przerwanie 'blocked' (pole zajete przez inna jednostke w trakcie marszu) dopuszcza kat ROWNY, ale nie gorszy:
        // zmierzone na 10 ziarnach x 3 sceny: drift 4/4 przypadkow z poprawa (delta +1/+1/+1/+2), blocked-rowny: liczony osobno w SUMA.blockedEqual.
        if (c.abort === 'drift') need(RANK[c.endArc] > RANK[c.startArc], `${k}: przerwany marsz (drift) bez poprawy kata`);
        else if (c.abort) need(RANK[c.endArc] >= RANK[c.startArc], `${k}: przerwany marsz (${c.abort}) pogorszyl kat`);
        if (c.abort === 'blocked' && RANK[c.endArc] === RANK[c.startArc]) tot[k].blockedEqual = (tot[k].blockedEqual || 0) + 1;
        else need(RANK[c.endArc] > RANK[c.startArc], `${k}: brak poprawy kata (${c.startArc} -> ${c.endArc}) po ${c.steps.length} krokach ${JSON.stringify(c)}`);
        if (c.startArc === 'flank' && !c.abort) need(c.endArc === 'rear', `${k}: z boku wolno tylko na tyl (${c.endArc})`);
      }
      const seen = new Set([c.start.join(',')]);
      if (!c.abort) for (const s of c.steps) { const t = s.to.join(','); need(!seen.has(t), `${k}: zawracanie na pole ${t}`); seen.add(t); }
    }
  }
  for (const k of ['atk', 'def']) {
    tot[k].towardNextNoGain += r.postStepsTowardNext[k];
    // A4: zero krokow ku nastepnemu wrogowi bez poprawy kata (sonda liczy tylko kroki bez poprawy kata).
    need(r.postStepsTowardNext[k] === 0, `${k}: ${r.postStepsTowardNext[k]} krokow ku nastepnemu wrogowi bez poprawy kata`);
  }
  return fails;
}

(async () => {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath(), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const mk = () => ({ conts: 0, moved: 0, steps: 0, rearStart: 0, towardNextNoGain: 0 });
  const tot = { atk: mk(), def: mk() };
  const rows = []; const allFails = []; const raw = [];
  try {
    for (const sc of SCENARIOS) for (const seed of SEEDS) {
      const r = await runOne(server, browser, sc, seed);
      const label = `${sc}/seed${seed}${MANUAL ? '/reczny' : ''}`;
      allFails.push(...check(r, label, tot));
      raw.push({ label, ...r });
      rows.push({ label, rounds: r.rounds, winner: r.winner, timedOut: r.timedOut, conts: { atk: r.conts.filter(c => c.side === 'atk').length, def: r.conts.filter(c => c.side === 'def').length }, postSteps: r.postSteps, turnarounds: r.turnarounds, steps: r.steps, blowsByArc: r.blowsByArc });
      console.log(JSON.stringify(rows[rows.length - 1]));
    }
  } finally { await browser.close(); await server.close(); }
  if (process.env.AS_JSON) fs.writeFileSync(process.env.AS_JSON, JSON.stringify(raw));
  console.log('SUMA ' + JSON.stringify(tot));
  if (!((MANUAL === 2 || tot.atk.conts > 0) && tot.def.conts > 0)) allFails.push('brak kontynuacji po ciosie po jednej ze stron (brak pokrycia)'); // MANUAL=2: wszystkie jednostki gracza maja rozkaz => 0 kontynuacji atk jest oczekiwane
  if (allFails.length) { console.log('FAIL ' + allFails.length + '\n' + allFails.slice(0, 20).join('\n')); process.exitCode = 1; return; }
  console.log('OK battle-after-strike-test');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
