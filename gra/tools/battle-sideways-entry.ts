// battle-sideways-probe (R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1): live AUTO battle in Chromium.
// Records every logical step (_doMove choke point) and classifies it by the distance to the nearest living
// enemy before/after the step, while no contact has been made yet (distance >= 2 before the step).
// Query: ?scenario=<name of a buildTestArmies scenario>; results land in window.__sw.
import { BattleScene } from '../src/battle/battleScene.ts';
import { buildTestArmies } from '../src/battle/testBattle.ts';
import units from '../data/units.json';
import counters from '../data/counters.json';
import terrainCombat from '../data/terrain-combat.json';

const q = new URLSearchParams(location.search);
const scenario = q.get('scenario') ?? 'bitwa_duza_pole';
// Seeded PRNG for Math.random (mulberry32). Same seed => same AI/tie-break draws; the
// remaining nondeterminism (timers, frame pacing) is not seeded and is reported as such.
const seed = Number(q.get('seed') ?? '1') >>> 0;
{
  let s = seed;
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const armies = buildTestArmies(units, scenario as any);
const scene: any = new BattleScene({
  attacker: armies.attacker, defender: armies.defender, teren: armies.teren,
  data: { units, counters, terrainCombat, cywilizacje: [] },
  attackerCivLabel: 'Rzym', defenderCivLabel: 'Grecja',
  attackerDifficultyCombatMult: 1.05, defenderDifficultyCombatMult: 1.05,
} as any);
scene.renderer.setPixelRatio(0.1);
scene.renderer.render = () => {};

const alive = (u: any) => !u.dead && !u.removed && u.bu.hp > 0;
// Nearest living enemy to (c,r) by manhattan; returns [manhattanDist, |enemy.q - c| (axis gap along the column axis)].
const nearest = (ru: any, c: number, r: number): [number, number] => {
  const foes = (ru.side === 'atk' ? scene.def : scene.atk).filter(alive);
  let best: [number, number] = [Infinity, Infinity];
  for (const f of foes) {
    const m = Math.abs(f.q - c) + Math.abs(f.r - r);
    if (m < best[0]) best = [m, Math.abs(f.q - c)];
  }
  return best;
};

const unitList: any[] = [];
let unitSeq = 0;
function unitRec(ru: any): any {
  if (!ru.__swRec) {
    ru.__swRec = { idx: ++unitSeq, role: null, steps: 0, toward: 0, flat: 0, away: 0, osc: 0, retargets: 0,
      nearestChanges: 0, contactSteps: null, contactRound: null, firstDist: null, target: null,
      lastNearest: null, hist: [] as string[] };
    unitList.push(ru.__swRec);
  }
  return ru.__swRec;
}
function roleOf(ru: any): string {
  return (ru.mounted ? 'konnica' : ru.ranged ? 'lucznik' : 'piechota') + '/' + ru.side;
}
const nearestObj = (ru: any, c: number, r: number): [number, any] => {
  const foes = (ru.side === 'atk' ? scene.def : scene.atk).filter(alive);
  let best: [number, any] = [Infinity, null];
  for (const f of foes) {
    const m = Math.abs(f.q - c) + Math.abs(f.r - r);
    if (m < best[0]) best = [m, f];
  }
  return best;
};
type Bucket = { pre: number; fwd: number; lat: number; bwd: number };
const st = {
  planCalls: 0, steps: 0, pre: 0, fwd: 0, lat: 0, bwd: 0,
  byRole: {} as Record<string, Bucket>,
  latSamples: [] as any[],
  units: [] as any[],
  // r3: every step by (role, routed flag, caller function): pre-contact steps vs nearest living enemy.
  byCaller: {} as Record<string, { n: number; fwd: number; lat: number; bwd: number; osc: number }>,
  // r3: decision trace of oscillating steps (A->B->A within 4 steps) of non-routed infantry attackers/defenders.
  oscTrace: [] as any[],
  // r3: steps taken by _continueAfterStrike (post-strike continuation, introduced 2026-11-15 by FULL-MOVE-THEN-STRIKE-AT-END).
  // Measured vs the struck enemy (A) and vs the nearest OTHER living enemy (B = candidate of the continuation).
  postStrike: { n: 0, awayFromStruck: 0, flatStruck: 0, towardStruck: 0, towardNext: 0, flatNext: 0, awayNext: 0, noNext: 0, nextChanged: 0, samples: [] as any[] },
};
st.units = unitList;
(window as any).__sw = st;
const origMove = scene._doMove.bind(scene);
scene._doMove = function (ru: any, col: number, row: number, done: () => void) {
  // r3: the AUTO batch planner (_snapshotAutoBatchIntents) calls _doMove on hypothetical positions (it moves
  // ru.q/ru.r and later restores them). Those are NOT visible steps: counting them double-counted every step and
  // faked A->B->A "oscillations" (r2 metric artifact). Only REAL steps (outside planning) are measured.
  if (scene._autoBatchPlanning) { st.planCalls++; return origMove(ru, col, row, done); }
  const [before, gapBefore] = nearest(ru, ru.q, ru.r);
  const [after, gapAfter] = nearest(ru, col, row);
  st.steps++;
  if (before >= 2) {
    const role = (ru.mounted ? 'konnica' : 'piech/inne') + '/' + ru.side + (ru.bu.id ? '' : '');
    const R: Bucket = (st.byRole[role] ??= { pre: 0, fwd: 0, lat: 0, bwd: 0 });
    st.pre++; R.pre++;
    // Classification by MANHATTAN distance to the nearest living enemy, before vs after the step
    // (the one-step manhattan change is always +-1 for the same enemy, so equal distance only arises
    // when the nearest enemy itself changes): closer = FORWARD, farther = BACKWARD, equal = SIDEWAYS.
    // (Replaces the earlier column-gap rule, which counted a row change that shortened manhattan
    // distance as lateral and skipped backward steps.)
    if (after < before) { st.fwd++; R.fwd++; }
    else if (after > before) { st.bwd++; R.bwd++; }
    else {
      st.lat++; R.lat++;
      // Per-role sample quota so every unit class gets stack samples (not only the first role seen).
      const sk = role;
      const quota = (st.latSamples.filter((x: any) => x.role === sk).length);
      if (quota < 12) st.latSamples.push({ id: ru.bu.id, role, from: [ru.q, ru.r], to: [col, row], mBefore: before, mAfter: after, gapCol: gapBefore, round: scene.roundNo, stack: (quota < 4) ? String(new Error().stack).split('\n').slice(2, 8).map(x => x.trim().replace(/\(http[^)]*\)/, '')) : undefined, nb: quota < 4 ? [[1,0],[-1,0],[0,1],[0,-1]].map(([dc, dr]) => {
          const c2 = ru.q + dc, r2 = ru.r + dr;
          const occ = scene.occByKey.get(c2 + ',' + r2);
          const tg = nearest(ru, c2, r2)[0];
          return [dc, dr, occ ? (occ.side === ru.side ? 'ally' : 'enemy') : 'free', tg - before, scene._passableForUnit(ru, c2, r2) ? 1 : 0, ru.cavTrail?.has(c2 + ',' + r2) ? 1 : 0];
        }) : undefined });
    }
  }
  // Per-unit trajectory metrics (R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1, r3):
  // target FIXED at the first move of the unit (nearest living enemy then); a dead target is replaced
  // (counted as retarget, not as a move). Steps are classified vs that fixed target by manhattan distance.
  // osc = destination equals one of the 4 previous origins (A->B->A within <=4 steps).
  // nearestChanges = times the nearest living enemy identity differed from the previous move's nearest.
  const U = unitRec(ru);
  {
    const fr = String(new Error().stack).split('\n').slice(2, 7).map(x => (x.trim().match(/at (?:\S+\.)?([\w$]+)/) || [])[1] || '?');
    const cat = roleOf(ru) + (ru.routed ? '/ROUTED' : '') + '/' + fr[0] + (before >= 2 ? '' : '/contact');
    const B = (st.byCaller[cat] ??= { n: 0, fwd: 0, lat: 0, bwd: 0, osc: 0 });
    B.n++;
    if (after < before) B.fwd++; else if (after > before) B.bwd++; else B.lat++;
    const occ = (c: number, r: number) => { const o = scene.occByKey.get(c + ',' + r); return o ? (o.side === ru.side ? 'ally' : 'enemy') : 'free'; };
    const destK = col + ',' + row;
    const isOsc = U.hist.slice(-4).includes(destK);
    if (isOsc) B.osc++;
    if (fr[0] === 'stepOn' && fr[1] === '_continueAfterStrike') {
      const P = st.postStrike;
      P.n++;
      const A = ru.struckTargetId ? scene._findUnitById?.(ru.struckTargetId) : null;
      if (A && alive(A)) {
        const dB = Math.abs(A.q - ru.q) + Math.abs(A.r - ru.r), dA = Math.abs(A.q - col) + Math.abs(A.r - row);
        if (dA > dB) P.awayFromStruck++; else if (dA < dB) P.towardStruck++; else P.flatStruck++;
      }
      const foes = (ru.side === 'atk' ? scene.def : scene.atk).filter((e: any) => alive(e) && e !== A);
      let bestE: any = null, bestD = Infinity;
      for (const e of foes) { const m = Math.abs(e.q - ru.q) + Math.abs(e.r - ru.r); if (m < bestD) { bestD = m; bestE = e; } }
      if (!bestE) P.noNext++;
      else {
        const dA2 = Math.abs(bestE.q - col) + Math.abs(bestE.r - row);
        if (dA2 < bestD) P.towardNext++; else if (dA2 > bestD) P.awayNext++; else P.flatNext++;
      }
      if (P.samples.length < 60) P.samples.push({ unit: U.idx, role: roleOf(ru), round: scene.roundNo, from: [ru.q, ru.r], to: [col, row],
        struck: A ? [A.q, A.r] : null, next: bestE ? [bestE.q, bestE.r] : null, moveLeft: ru.moveLeft,
        nb: [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => [dc, dr, occ(ru.q + dc, ru.r + dr), scene._passableForUnit(ru, ru.q + dc, ru.r + dr) ? 1 : 0]) });
    }
    if (isOsc && !ru.routed && !ru.mounted && !ru.ranged && st.oscTrace.length < 400) {
      const [, nObj] = nearestObj(ru, ru.q, ru.r);
      st.oscTrace.push({ unit: U.idx, role: roleOf(ru), round: scene.roundNo, from: [ru.q, ru.r], to: [col, row], hist: U.hist.slice(),
        near: nObj ? [nObj.q, nObj.r, nObj.mounted ? 'M' : nObj.ranged ? 'R' : 'I'] : null, mBefore: before, mAfter: after,
        frames: fr, moveLeft: ru.moveLeft, order: ru.playerOrder?.type, doctrine: ru.autoPlay ?? undefined,
        nb: [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => [dc, dr, occ(ru.q + dc, ru.r + dr), nearest(ru, ru.q + dc, ru.r + dr)[0] - before, scene._passableForUnit(ru, ru.q + dc, ru.r + dr) ? 1 : 0]) });
    }
  }
  const [, nearObj] = nearestObj(ru, ru.q, ru.r);
  if (U.steps === 0) { U.firstDist = before; U.role = roleOf(ru); }
  if (U.lastNearest && nearObj !== U.lastNearest) U.nearestChanges++;
  U.lastNearest = nearObj;
  if (!U.target || !alive(U.target.ru)) {
    if (U.target) U.retargets++;
    U.target = nearObj ? { ru: nearObj } : null;
  }
  if (before <= 1 && U.contactSteps === null) { U.contactSteps = U.steps; U.contactRound = scene.roundNo; }
  if (U.target) {
    const tg = U.target.ru;
    const dB = Math.abs(tg.q - ru.q) + Math.abs(tg.r - ru.r);
    const dA = Math.abs(tg.q - col) + Math.abs(tg.r - row);
    if (dA < dB) U.toward++; else if (dA > dB) U.away++; else U.flat++;
  }
  const dest = col + ',' + row;
  if (U.hist.slice(-4).includes(dest)) U.osc++;
  U.hist.push(ru.q + ',' + ru.r);
  if (U.hist.length > 4) U.hist.shift();
  U.steps++;
  return origMove(ru, col, row, done);
};

scene.play(() => {});
scene._setSpeedIdx(9, { clamp: true });
// r3 (E): ?manual=1 keeps MANUAL mode (the player side = atk obeys orders): every atk unit gets an attack-move order
// straight across the field to the far (defender) edge on its own row; enemy units use the manual-mode fallback logic.
if (q.get('manual') === '1') {
  const far = Math.max(...scene.def.map((u: any) => u.q));
  for (const u of scene.atk) u.playerOrder = { type: 'attackMove', col: far, row: u.r };
  (window as any).__swManual = true;
  // Manual mode waits for the player at the start of every turn (SPACE): re-issue the attack-move order to atk units whose
  // order was consumed, then start the turn (same call as the SPACE key).
  const driveManual = () => {
    if (scene.finished) return;
    if (scene._battleAwaitingOrders) {
      for (const u of scene.atk) if (alive(u) && !u.routed && (!u.playerOrder || u.playerOrder.type === 'none')) u.playerOrder = { type: 'attackMove', col: far, row: u.r };
      scene._kickoffBattleTurn();
    }
  };
  setInterval(driveManual, 200);
} else if (scene._manualMode) scene._toggleManualMode();
setInterval(() => { if (scene.finished) { (st as any).rounds = scene.roundNo; (st as any).alive = { atk: scene.atk.filter(alive).length, def: scene.def.filter(alive).length }; (window as any).__swFinished = true; } }, 500);
(window as any).__swReady = true;
