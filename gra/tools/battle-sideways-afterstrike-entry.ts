// R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 r4: sonda ruchu PO CIOSIE (regula Q64=A z modyfikacja) na prawdziwej scenie bitwy.
// Query: ?scenario=<preset>&seed=<n>&manual=0|1. Wynik w window.__as. Kazda kontynuacja po ciosie (_continueAfterStrike) jest zapisana
// ze strona (atk/def), katem startowym i koncowym wzgledem uderzonego wroga oraz krokami.
import { BattleScene, relativeHit } from '../src/battle/battleScene.ts';
import { buildTestArmies } from '../src/battle/testBattle.ts';
import units from '../data/units.json';
import counters from '../data/counters.json';
import terrainCombat from '../data/terrain-combat.json';

const q = new URLSearchParams(location.search);
const scenario = q.get('scenario') ?? 'bitwa_duza_pole';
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

const alive = (u: any) => !!u && !u.dead && !u.removed && !u.fadingOut && !u.routed && u.bu.hp > 0;
const RANK: Record<string, number> = { front: 0, flank: 1, rear: 2 };
const arcOf = (struck: any, c: number, r: number): string => relativeHit(struck.facing, c, r, struck.q, struck.r);
const st: any = {
  conts: [] as any[],
  postSteps: { atk: 0, def: 0 },
  postStepsTowardNext: { atk: 0, def: 0 },
  blowsByArc: { atk: { front: 0, flank: 0, rear: 0 }, def: { front: 0, flank: 0, rear: 0 } },
  turnarounds: { atk: 0, def: 0 }, steps: { atk: 0, def: 0 },
  violations: [] as string[],
};
(window as any).__as = st;

const origCAS = scene._continueAfterStrike.bind(scene);
scene._continueAfterStrike = function (ru: any, struck: any, done: () => void) {
  if (scene._autoBatchPlanning) return origCAS(ru, struck, done);
  const rec: any = { side: ru.side, ordered: !!(ru.playerOrder && ru.playerOrder.type !== 'none'), mounted: !!ru.mounted, ranged: !!ru.ranged, round: scene.roundNo, moveLeft: ru.moveLeft,
    start: [ru.q, ru.r], sFace0: struck.facing, sPos0: [struck.q, struck.r], startArc: alive(struck) ? arcOf(struck, ru.q, ru.r) : null, struckAlive: alive(struck), steps: [] as any[], endArc: null };
  st.conts.push(rec);
  ru.__cas = { rec, struck };
  const wrapped = () => {
    ru.__cas = null;
    rec.abort = ru.postStrikeAbort ?? null;
    rec.sFace1 = struck.facing; rec.sPos1 = [struck.q, struck.r]; rec.sAlive1 = alive(struck);
    rec.endArc = alive(struck) ? arcOf(struck, ru.q, ru.r) : null;
    done();
  };
  return origCAS(ru, struck, wrapped);
};

const origMove = scene._doMove.bind(scene);
const hist = new WeakMap<object, string[]>();
scene._doMove = function (ru: any, col: number, row: number, done: () => void) {
  if (scene._autoBatchPlanning) return origMove(ru, col, row, done);
  const h = hist.get(ru) ?? []; hist.set(ru, h);
  st.steps[ru.side]++;
  if (h.slice(-4).includes(col + ',' + row)) st.turnarounds[ru.side]++;
  h.push(ru.q + ',' + ru.r); if (h.length > 4) h.shift();
  const cas = ru.routed ? null : ru.__cas; // ucieczka po zlamaniu w marszu (abort 'routed' -> _fleeStep) to nie marsz po kacie: nie liczymy jej krokow
  if (cas) {
    const { rec, struck } = cas;
    st.postSteps[ru.side]++;
    const arcB = alive(struck) ? arcOf(struck, ru.q, ru.r) : null;
    const arcA = alive(struck) ? arcOf(struck, col, row) : null;
    const foes = (ru.side === 'atk' ? scene.def : scene.atk).filter((e: any) => alive(e) && e !== struck);
    let bestD = Infinity, bestE: any = null;
    for (const e of foes) { const m = Math.abs(e.q - ru.q) + Math.abs(e.r - ru.r); if (m < bestD) { bestD = m; bestE = e; } }
    const towardNext = bestE ? (Math.abs(bestE.q - col) + Math.abs(bestE.r - row)) < bestD : false;
    if (towardNext && !(arcA && arcB && RANK[arcA] > RANK[arcB])) st.postStepsTowardNext[ru.side]++;
    rec.steps.push({ from: [ru.q, ru.r], to: [col, row], arcB, arcA, towardNext });
    if (!alive(struck)) st.violations.push('krok po ciosie przy martwym/zalamanym uderzonym wrogu');
  }
  return origMove(ru, col, row, done);
};

const origBlow = scene._singleBlow.bind(scene);
scene._singleBlow = function (attacker: any, defender: any, ranged: boolean) {
  const arc = relativeHit(defender.facing, attacker.q, attacker.r, defender.q, defender.r);
  st.blowsByArc[attacker.side][arc]++;
  return origBlow(attacker, defender, ranged);
};

scene.play(() => {});
scene._setSpeedIdx(9, { clamp: true });
if (q.get('manual') === '1' || q.get('manual') === '2') {
  // Reczny: bez rozkazow gracza obie strony (gracz atk bez rozkazu i AI def) stosuja te sama regule po ciosie.
  (window as any).__asManual = true;
  setInterval(() => { if (!scene.finished && scene._battleAwaitingOrders) scene._kickoffBattleTurn(); }, 200);
  if (q.get('manual') === '2') {
    // r5: reczny z ROZKAZAMI gracza -- kazda jednostka gracza (atk) dostaje rozkaz ataku na najblizszego zywego wroga (jak w manual-orders-repro).
    const origBegin = scene._beginTurn.bind(scene);
    scene._beginTurn = (...args: any[]) => {
      if (!scene.finished && !scene._battleAwaitingOrders) {
        const enemies = scene.def.filter(alive);
        for (const ru of scene.atk.filter(alive)) {
          if (ru.routed || enemies.length === 0) continue;
          const ok = ru.playerOrder && ru.playerOrder.type === 'attack' && enemies.some((e: any) => e.bu.id === ru.playerOrder.targetId);
          if (ok) continue;
          const near = [...enemies].sort((a: any, b: any) => (Math.abs(a.q - ru.q) + Math.abs(a.r - ru.r)) - (Math.abs(b.q - ru.q) + Math.abs(b.r - ru.r)))[0];
          ru.playerOrder = { type: 'attack', targetId: near.bu.id };
        }
      }
      return origBegin(...args);
    };
  }
} else if (scene._manualMode) scene._toggleManualMode();
setInterval(() => {
  if (scene.finished) {
    st.rounds = scene.roundNo;
    const a = (u: any) => !u.dead && !u.removed && u.bu.hp > 0;
    st.alive = { atk: scene.atk.filter(a).length, def: scene.def.filter(a).length };
    st.winner = st.alive.atk > 0 && st.alive.def === 0 ? 'atk' : st.alive.def > 0 && st.alive.atk === 0 ? 'def' : 'none';
    (window as any).__asFinished = true;
  }
}, 500);
(window as any).__asReady = true;
