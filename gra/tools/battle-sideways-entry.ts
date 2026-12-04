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
type Bucket = { pre: number; fwd: number; lat: number; bwd: number };
const st = {
  steps: 0, pre: 0, fwd: 0, lat: 0, bwd: 0,
  byRole: {} as Record<string, Bucket>,
  latSamples: [] as any[],
};
(window as any).__sw = st;
const origMove = scene._doMove.bind(scene);
scene._doMove = function (ru: any, col: number, row: number, done: () => void) {
  const [before, gapBefore] = nearest(ru, ru.q, ru.r);
  const [after, gapAfter] = nearest(ru, col, row);
  st.steps++;
  if (before >= 2) {
    const role = (ru.mounted ? 'konnica' : 'piech/inne') + '/' + ru.side + (ru.bu.id ? '' : '');
    const R: Bucket = (st.byRole[role] ??= { pre: 0, fwd: 0, lat: 0, bwd: 0 });
    st.pre++; R.pre++;
    // Classification by the column (q) axis gap to the nearest enemy: a step that does not close the
    // column gap and only changes the row is SIDEWAYS (lateral); a step that increases the gap is BACKWARD.
    if (gapAfter < gapBefore) { st.fwd++; R.fwd++; }
    else if (gapAfter === gapBefore && row !== ru.r) {
      st.lat++; R.lat++;
      if (st.latSamples.length < 40) st.latSamples.push({ id: ru.bu.id, role, from: [ru.q, ru.r], to: [col, row], mBefore: before, mAfter: after, gap: gapBefore, round: scene.roundNo, stack: (!ru.mounted && ru.side === 'atk' && st.latSamples.filter((x: any) => x.stack).length < 4) ? String(new Error().stack).split('\n').slice(2, 6).map(x => x.trim().replace(/\(http[^)]*\)/, '')) : undefined, nb: st.latSamples.length < 12 ? [[1,0],[-1,0],[0,1],[0,-1]].map(([dc, dr]) => {
          const c2 = ru.q + dc, r2 = ru.r + dr;
          const occ = scene.occByKey.get(c2 + ',' + r2);
          const tg = nearest(ru, c2, r2)[0];
          return [dc, dr, occ ? (occ.side === ru.side ? 'ally' : 'enemy') : 'free', tg - before, scene._passableForUnit(ru, c2, r2) ? 1 : 0, ru.cavTrail?.has(c2 + ',' + r2) ? 1 : 0];
        }) : undefined });
    } else if (gapAfter > gapBefore) { st.bwd++; R.bwd++; }
    else { st.fwd++; R.fwd++; }
  }
  return origMove(ru, col, row, done);
};

scene.play(() => {});
scene._setSpeedIdx(9, { clamp: true });
if (scene._manualMode) scene._toggleManualMode();
setInterval(() => { if (scene.finished) (window as any).__swFinished = true; }, 500);
(window as any).__swReady = true;
