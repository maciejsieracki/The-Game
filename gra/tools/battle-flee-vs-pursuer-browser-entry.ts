// R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 2 operatora, POMIAR, zero zmian gry):
// prawdziwa bitwa 3D w Chromium. Rejestruje (a) KAZDY krok kazdej jednostki (hook na _doMove),
// (b) KAZDY plan fali AUTO kazdej jednostki (hook na _launchAutoBatchResolution), takze STOJACYCH
// (kind 'hold', 0 krokow) -- runda 1 ich nie widziala.
// Query: ?atk=Wojownik:14 &def=Wojownik:14 &seed=N &teren=Rownina (teren = ZIARNO ukladu pola: 'bf:'+teren)
//        &mode=skip|watch
//        &force=Nazwa &forceRound=N  (rozbicie 1 zywej jednostki o tej nazwie od tury N przez _startRout, obie strony)
//        &mut=fullflee               (MUTACJA KONTROLNA w czasie wykonania: ucieczka dostaje PELNY ruch)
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

if (q.get('mut') === 'fullflee') {
  // Mutacja kontrolna (tylko w harnessie, nie w gra/src): uciekinier dostaje pelny zasieg ruchu.
  scene._fleeMovePointsFor = (bu: any): number => scene._movementPointsFor(bu);
}

type Move = { round: number; id: string; nazwa: string; side: string; routed: boolean; from: [number, number]; to: [number, number]; moveLeft: number; normal: number; fleeCap: number };
type Plan = { round: number; id: string; nazwa: string; side: string; routed: boolean; q: number; r: number; moveLeft: number; normal: number;
  kind: string; planned: number; blocked: boolean; targetId: string | null; adjEnemies: number; dmin: number; meleeLatched: boolean;
  contactNow: boolean; paceCapPossible: boolean; openDir: string; routedEnemies: number; dminRouted: number };
const api: any = { ready: true, done: false, result: null as any, moves: [] as Move[], plans: [] as Plan[], forced: null as any, tiles: null as any };
(window as any).__e2e = api;
(window as any).__scene = scene;

// Wspolny identyfikator jednostki (kroki _doMove i plany fal AUTO) -- ten sam ru = to samo id.
const tid = new WeakMap<object, number>();
let nextTid = 1;
const idOf = (ru: any): string => { if (!tid.has(ru)) tid.set(ru, nextTid++); return `${ru.side}#${tid.get(ru)}`; };
{
  const origMove = scene._doMove.bind(scene);
  scene._doMove = (ru: any, col: number, row: number, done: () => void) => {
    if (ru.mats && ru.mats.length > 0) {
      api.moves.push({
        round: scene.roundNo, id: idOf(ru), nazwa: ru.bu.nazwa, side: ru.side,
        routed: !!ru.routed, from: [ru.q, ru.r], to: [col, row], moveLeft: ru.moveLeft,
        normal: scene._movementPointsFor(ru.bu), fleeCap: scene._fleeMovePointsFor(ru.bu),
      });
    }
    return origMove(ru, col, row, done);
  };
}

// Plan kazdej jednostki w kazdej fali AUTO (takze STOJACYCH). Odczyty wylacznie czytajace stan
// (_meleeContactNow, _meleeLatched, pozycje wrogow). _paceCapFor / _lineAdvanceCap NIE sa wywolywane
// (maja skutki uboczne: cache, stall) -- zamiast tego paceCapPossible = warunek sufitu bez wywolania.
{
  const origLaunch = scene._launchAutoBatchResolution.bind(scene);
  scene._launchAutoBatchResolution = (res: any, token: number) => {
    const ru = scene._findUnitById(res.unitId);
    if (ru && (scene.atk.includes(ru) || scene.def.includes(ru))) {
      const enemies = (ru.side === 'atk' ? scene.def : scene.atk).filter((e: any) => !e.dead && !e.fadingOut && !e.removed && !e.routed);
      const dists: number[] = enemies.map((e: any) => Math.abs(e.q - ru.q) + Math.abs(e.r - ru.r));
      const contactNow = !!scene._meleeContactNow();
      const latched = !!scene._meleeLatched;
      // Czy jest krok przyblizajacy do NAJBLIZSZEGO wroga (4-sasiedztwo): 'open' = wolna kratka, 'teren' = nieprzejezdna,
      // 'jednostka' = zajeta przez jednostke, 'brak' = brak kroku zmniejszajacego dystans (np. wrog na kontakcie lub brak wroga).
      let openDir = 'brak';
      // Wrogowie ROZBICI (routed, zywi) -- osobno: ruch zwyciezcy wobec nich nie jest czescia 'enemies'.
      const routedEnemies = (ru.side === 'atk' ? scene.def : scene.atk).filter((e: any) => !e.dead && !e.fadingOut && !e.removed && e.routed);
      const dRouted = routedEnemies.map((e: any) => Math.abs(e.q - ru.q) + Math.abs(e.r - ru.r));
      if (enemies.length === 0) openDir = 'brak-zywych-niebitych-wrogow';
      if (enemies.length > 0) {
        let near: any = enemies[0];
        for (const e of enemies) if (Math.abs(e.q - ru.q) + Math.abs(e.r - ru.r) < Math.abs(near.q - ru.q) + Math.abs(near.r - ru.r)) near = e;
        const d0 = Math.abs(near.q - ru.q) + Math.abs(near.r - ru.r);
        const seen = new Set<string>();
        for (const [dq, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const c = ru.q + dq, rr = ru.r + dr;
          if (Math.abs(near.q - c) + Math.abs(near.r - rr) >= d0) continue;
          let v: string;
          const occ = scene.occByKey?.get?.(`${c},${rr}`);
          const pass = scene.terrainMap.passable(c, rr);
          if (!pass) v = 'teren';
          else if (occ && occ !== ru) v = 'jednostka';
          else v = 'open';
          seen.add(v);
        }
        openDir = seen.has('open') ? 'open' : seen.has('jednostka') ? 'jednostka' : seen.has('teren') ? 'teren' : 'brak';
      }
      api.plans.push({
        round: scene.roundNo, id: idOf(ru), nazwa: ru.bu.nazwa, side: ru.side, routed: !!ru.routed,
        q: ru.q, r: ru.r, moveLeft: ru.moveLeft, normal: scene._movementPointsFor(ru.bu),
        kind: res.kind, planned: res.steps.length, blocked: !!res.blocked, targetId: res.targetId ?? null,
        adjEnemies: dists.filter(d => d === 1).length, dmin: dists.length ? Math.min(...dists) : -1,
        meleeLatched: latched, contactNow: contactNow, openDir,
        routedEnemies: routedEnemies.length, dminRouted: dRouted.length ? Math.min(...dRouted) : -1,
        paceCapPossible: !latched && !contactNow && scene.siegeWallCol < 0 && scene._effectiveMetaForUnit(ru).doctrine === 'steady',
      } as Plan);
    }
    return origLaunch(res, token);
  };
}

function forceRout(): void {
  const name = q.get('force');
  if (!name || api.forced || !scene.started || scene.roundNo < Number(q.get('forceRound') ?? '2')) return;
  const ru = [...scene.atk, ...scene.def].find((u: any) => !u.dead && !u.fadingOut && !u.removed && !u.routed && u.bu.nazwa === name);
  if (!ru) return;
  scene._startRout(ru);
  api.forced = { side: ru.side, nazwa: name, round: scene.roundNo };
}

function finish(): void {
  const hist: Record<string, number> = {};
  const tiles = scene.terrainMap?.tiles;
  if (tiles) for (const v of tiles as Uint8Array) hist[v] = (hist[v] ?? 0) + 1;
  api.tiles = hist;
  api.result = { round: scene.roundNo, winner: scene._endWinner, moves: api.moves, plans: api.plans, forced: api.forced, tiles: hist };
  api.done = true;
}
function loop(): void {
  forceRout();
  if (scene.finished) { finish(); return; }
  requestAnimationFrame(loop);
}
scene.play(() => {});
scene._setSpeedIdx(9, { clamp: true });
if (mode === 'instant') scene._skipInstantFallback();
else if (mode === 'watch') { if (scene.deployPhase) scene._endDeployPhase(); scene._ffEnterAuto(); }
else scene.skip();
requestAnimationFrame(loop);
