// R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 1, POMIAR, zero zmian gry): prawdziwa bitwa 3D
// w Chromium. Rejestruje KAZDY ruch kazdej jednostki (hook na _doMove): runda, strona, nazwa, czy zrootowana
// w tym momencie, pozycja przed/po, pula ruchu przed krokiem, normalny zasieg i zasieg ucieczki.
// Query: ?atk=Wojownik:14 &def=Wojownik:14 &seed=N &teren=Rownina &mode=skip|watch
import { BattleScene } from '../src/battle/battleScene.ts';
import { buildTestArmies, PRESETS } from '../src/battle/testBattle.ts';
import units from '../data/units.json';
import counters from '../data/counters.json';
import terrainCombat from '../data/terrain-combat.json';

const q = new URLSearchParams(location.search);
{
  let a = (Number(q.get('seed') ?? '1') >>> 0) || 1;
  Math.random = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const parse = (s: string) => s.split(',').filter(Boolean).map(p => { const [u, c] = p.split(':'); return { unitTypeId: u, count: Number(c) }; });
(PRESETS as any).maly = {
  label: 'flee-vs-pursuer', teren: q.get('teren') ?? 'Rownina',
  attacker: parse(q.get('atk') ?? 'Wojownik:14'), defender: parse(q.get('def') ?? 'Wojownik:14'),
};
const mode = q.get('mode') ?? 'skip';
const armies = buildTestArmies(units, 'maly');
const scene: any = new BattleScene({
  attacker: armies.attacker, defender: armies.defender, teren: armies.teren,
  data: { units, counters, terrainCombat, cywilizacje: [] },
  attackerCivLabel: 'Rzym', defenderCivLabel: 'Grecja',
} as any);
scene.renderer.setPixelRatio(Number(q.get('pr') ?? '0.1'));

type Move = { round: number; id: string; nazwa: string; side: string; routed: boolean; from: [number, number]; to: [number, number]; moveLeft: number; normal: number; fleeCap: number };
const api: any = { ready: true, done: false, result: null as any, moves: [] as Move[] };
(window as any).__e2e = api;
(window as any).__scene = scene;

{
  const tid = new WeakMap<object, number>();
  let nextTid = 1;
  const origMove = scene._doMove.bind(scene);
  scene._doMove = (ru: any, col: number, row: number, done: () => void) => {
    if (ru.mats && ru.mats.length > 0) {
      if (!tid.has(ru)) tid.set(ru, nextTid++);
      api.moves.push({
        round: scene.roundNo, id: `${ru.side}#${tid.get(ru)}`, nazwa: ru.bu.nazwa, side: ru.side,
        routed: !!ru.routed, from: [ru.q, ru.r], to: [col, row], moveLeft: ru.moveLeft,
        normal: scene._movementPointsFor(ru.bu), fleeCap: scene._fleeMovePointsFor(ru.bu),
      });
    }
    return origMove(ru, col, row, done);
  };
}

function finish(): void {
  api.result = { round: scene.roundNo, winner: scene._endWinner, moves: api.moves };
  api.done = true;
}
function loop(): void {
  if (scene.finished) { finish(); return; }
  requestAnimationFrame(loop);
}
scene.play(() => {});
scene._setSpeedIdx(9, { clamp: true });
if (mode === 'instant') scene._skipInstantFallback();
else if (mode === 'watch') { if (scene.deployPhase) scene._endDeployPhase(); scene._ffEnterAuto(); }
else scene.skip();
requestAnimationFrame(loop);
