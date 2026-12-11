// R-WEB-BATTLE-DEFEAT-SURVIVOR-RETREAT-TWO-HEX-Q1: prawdziwa bitwa 3D (pole / oblezenie, Skip)
// w Chromium; wynik (_endWinner/_endSurvivors) trafia do prawdziwego applyPostBattleMap.
// Query: ?siege=1 &mode=skip|auto|instant|cap
// instant = _skipInstantFallback (computeInstantResult), cap = _ffRoundCapResult (sufit przewijania, wymuszony werdykt).
import { BattleScene } from '../src/battle/battleScene.ts';
import { buildTestArmies, PRESETS } from '../src/battle/testBattle.ts';
import { applyPostBattleMap } from '../src/game/post-battle-map';
import units from '../data/units.json';
import counters from '../data/counters.json';
import terrainCombat from '../data/terrain-combat.json';

const q = new URLSearchParams(location.search);
// Determinizm: stale ziarno PRNG (Math.random) -- ten sam przebieg przy kazdym uruchomieniu (?seed=N).
{
  let a = (Number(q.get('seed') ?? '12345') >>> 0) || 1;
  Math.random = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
(globalThis as any).__MUT = Object.fromEntries((q.get('mut') ?? '').split(',').filter(Boolean).map(k => [k, true]));
const siege = q.has('siege');
const mode = q.get('mode') ?? 'skip';
// r3: ?scenario=<nazwa presetu> (domyslnie 28v28 'bitwa_duza_pole' albo 'oblezenie_duze' przy siege) -- pomiar wielkosci bitwy.
// K4 (r3): ?scenario=oblezenie_machiny -- ten sam preset co 'oblezenie_duze' + katapulty, taran i wieze (wstrzykniety do PRESETS jak w r3 mk-preset.py).
if (q.get('scenario') === 'oblezenie_machiny') {
  (PRESETS as any).oblezenie_machiny = {
    label: 'R3 K4: duze oblezenie Z MACHINAMI (katapulty + taran + wieze)', teren: 'Rownina', attackerCivLabel: 'Rzym', defenderCivLabel: 'Grecja',
    attacker: [{ unitTypeId: 'Hastati', count: 10 }, { unitTypeId: 'Łucznik', count: 10 }, { unitTypeId: 'Konnica', count: 8 },
      { unitTypeId: 'Katapulta', count: 3 }, { unitTypeId: 'Taran', count: 1 }, { unitTypeId: 'Wieża oblężnicza', count: 2 }],
    defender: [{ unitTypeId: 'Falanga', count: 10 }, { unitTypeId: 'Łucznik', count: 10 }, { unitTypeId: 'Konnica', count: 8 }],
  };
}
const armies = buildTestArmies(units, (q.get('scenario') as any) ?? (siege ? 'oblezenie_duze' : 'bitwa_duza_pole'));
// Slabe armie: bitwa konczy sie lamaniem morale -> przegrani z HP>0 (rout) obecni w wyniku.
const atkMul = Number(q.get('atkhp') ?? '0.35');
for (const [side, mul] of [[armies.attacker, atkMul], [armies.defender, Number(q.get('defhp') ?? '0.35')]] as const) {
  for (const bu of side as any[]) { bu.hp = Math.max(1, Math.round(bu.maxHp * mul)); }
}
const scene: any = new BattleScene({
  attacker: armies.attacker, defender: armies.defender, teren: armies.teren,
  data: { units, counters, terrainCombat, cywilizacje: [] },
  attackerCivLabel: 'Rzym', defenderCivLabel: 'Grecja',
  ...(siege ? { siege: { defCiv: 'grecy' as const, builtBuildingIds: ['mury'] } } : {}),
} as any);
scene.renderer.setPixelRatio(0.1);


// R3 TRACER (kopia poza repo): log galezi aktywacji dla wybranych jednostek w rundach TR_FROM..TR_TO.
const TR_FROM = Number(q.get('trfrom') ?? '28'), TR_TO = Number(q.get('trto') ?? '50');
const WATCH = new Set((q.get('watch') ?? 'atk10,atk11,atk12').split(','));
const trace: any[] = [];
(window as any).__trace = trace;
const idOf = (u: any) => String(u?.bu?.id);
const watching = (u: any) => WATCH.has(idOf(u)) && scene.roundNo >= TR_FROM && scene.roundNo <= TR_TO;
const pos = (u: any) => u.q + ',' + u.r;
function wrap(name: string, fmtArgs?: (a: any[]) => any, fmtRet?: (r: any) => any) {
  const orig = scene[name];
  if (typeof orig !== 'function') { trace.push({ missing: name }); return; }
  scene[name] = function (this: any, ...args: any[]) {
    const ru = args[0];
    const w = ru && ru.bu && watching(ru);
    if (w) trace.push({ rn: scene.roundNo, u: idOf(ru), fn: name, at: pos(ru), ml: ru.moveLeft, ...(fmtArgs ? { a: fmtArgs(args) } : {}) });
    const r = orig.apply(this, args);
    if (w && fmtRet) trace.push({ rn: scene.roundNo, u: idOf(ru), fn: name + ':ret', r: fmtRet(r) });
    return r;
  };
}
wrap('_activateUnit');
wrap('_engagedLockStep', undefined, r => r);
wrap('_executeGroupDoctrineStep', undefined, r => r);
wrap('_trySiegeTowerClimb', undefined, r => r);
wrap('_siegeInfantryToTowerStep', undefined, r => r);
wrap('_rangedAction');
wrap('_rangedForwardStep');
wrap('_bestForwardStep', a => ({ nearest: idOf(a[1]) + '@' + pos(a[1]) }), r => r);
wrap('_rangedFiringStepStaysBehindMelee', a => {
  const ru = a[0];
  const allies = (ru.side === 'atk' ? scene.atk : scene.def).filter((u: any) => !u.dead && !u.fadingOut && !u.removed && !u.routed && !u.mounted && !u.rangedBase);
  return { col: a[1], doctrine: scene._effectiveMetaForUnit(ru).doctrine, rangedBase: ru.rangedBase, mounted: ru.mounted,
    allies: allies.map((u: any) => idOf(u) + '@' + pos(u)).join(' ') };
}, r => r);
// zdarzenia ataku (kto kogo) dla wszystkich jednostek
const attacks: any[] = [];
(window as any).__attacks = attacks;
{
  const origAtk = scene._doAttack;
  scene._doAttack = function (this: any, atk: any, tgt: any, done: any, ...rest: any[]) {
    attacks.push({ rn: scene.roundNo, a: idOf(atk), aq: pos(atk), ammo: atk.ammoLeft, t: idOf(tgt), tq: pos(tgt), thp: tgt.bu.hp, d: Math.abs(atk.q - tgt.q) + Math.abs(atk.r - tgt.r) });
    return origAtk.call(this, atk, tgt, done, ...rest);
  };
}
wrap('_compactAttackAllowsStep', a => ({ col: a[1] }), r => r);
wrap('_firstStepAlongPathToAttack', undefined, r => r);
wrap('_doMove', a => ({ to: a[1] + ',' + a[2] }));
wrap('_doAttack', a => ({ tgt: idOf(a[1]) + '@' + pos(a[1]) }));
wrap('_nearestEnemy', undefined, r => r ? idOf(r) + '@' + pos(r) : null);
wrap('_fullMoveRuleActive', undefined, r => r);
wrap('_siegeMoveRefused', a => ({ c: a[1], r: a[2] }), r => r);

const api: any = { ready: true, done: false, result: null as any };
(window as any).__e2e = api;

function finish(): void {
  const winner: 'atakujacy' | 'obronca' | 'remis' = scene._endWinner;
  const survivors = scene._endSurvivors as Array<{ id: string; hp: number }>;
  const atkIds: string[] = scene.atk.map((u: any) => String(u.bu.id));
  const defIds: string[] = scene.def.map((u: any) => String(u.bu.id));
  const mk = (id: string, owner: number, qq: number, rr: number) =>
    ({ id, ownerId: owner, typeId: 'Wojownik', q: qq, r: rr, ruchLeft: 2, hp: 100 }) as any;
  const world = [...atkIds.map(id => mk(id, 0, 11, 23)), ...defIds.map(id => mk(id, 1, 11, 22))];
  const atkRoster = world.filter(u => u.ownerId === 0);
  const defRoster = world.filter(u => u.ownerId === 1);
  const survivorIds = new Set(survivors.map(s => String(s.id)));
  applyPostBattleMap({
    units: world, map: { hexes: {} } as any,
    // Oblezenie = bitwa W MIESCIE (miasto obroncy na heksie bitwy): przegrani gina (decyzja wlasciciela).
    cities: siege ? [{ id: 'cD', ownerId: 1, q: 11, r: 22, name: 'D' }] as any : [],
    cityOnBattleHex: siege ? ({ id: 'cD', ownerId: 1, q: 11, r: 22, name: 'D' } as any) : null,
    battleQ: 11, battleR: 22,
    atkAnchor: atkRoster[0], atkRoster, defRoster,
    atkStart: new Map(atkRoster.map(u => [u.id, { q: 11, r: 23 }])),
    winner, manualSurvivors: survivors.map(s => ({ id: String(s.id), hp: s.hp })),
    getDef: () => ({ health: 100 }) as any, maxHpOf: () => 100,
    isPassableHex: () => true,
    isUnitAt: (qq: number, rr: number, ex?: any) => world.some(u => u.id !== ex && u.q === qq && u.r === rr),
  } as any);
  const isDraw = winner === 'remis'; // remis nie jest przegrana: brak przegranych, nic nie wymaga odwrotu
  const loserOwner = isDraw ? -1 : winner === 'atakujacy' ? 1 : 0;
  const hd = (a: any, b: any) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
  const loserIds = isDraw ? [] : (loserOwner === 1 ? defIds : atkIds);
  const loserSurvivorIds = loserIds.filter(id => survivorIds.has(id));
  const loserOnMap = world.filter(u => u.ownerId === loserOwner);
  const loserDeadIds = loserIds.filter(id => !survivorIds.has(id));
  api.result = {
    siege, winner, isDraw, atkOnMap: world.filter(u => u.ownerId === 0).length, defOnMap: world.filter(u => u.ownerId === 1).length,
    exportedIds: survivors.map(s => String(s.id)), worldIds: world.map(u => u.id),
    rosterSizes: [atkIds.length, defIds.length],
    rounds: scene.roundNo,
    exportedSurvivors: survivors.length,
    loserSurvivorsExported: loserSurvivorIds.length,
    loserDead: loserDeadIds.length,
    loserOnMap: loserOnMap.length,
    loserRetreatDistances: loserOnMap.map(u => hd(u, { q: 11, r: 22 })),
    loserDeadStillOnMap: loserOnMap.filter(u => loserDeadIds.includes(u.id)).length,
  };
  api.trace = trace; (api as any).attacks = attacks;
  try {
    api.extraAttacks = attacks; const row = (u: any) => ({ id: String(u.bu.id), t: String(u.bu.stats?.Jednostka ?? u.bu.nazwa), q: u.q, r: u.r, hp: u.bu.hp, ammo: u.ammoLeft, dead: !!u.dead, routed: !!u.routed, wall: !!u.onWallWalkway, range: u.range });
    api.extra = { atk: scene.atk.map(row), def: scene.def.map(row), wallEverBreached: scene.wallEverBreached, gateOpen: scene.gateOpen, wallCol: scene.siegeWallCol };
  } catch (e) { api.extra = { err: String(e) }; }
  api.done = true;
}

function loop(): void {
  if (scene.finished) { finish(); return; }
  requestAnimationFrame(loop);
}
scene.play(() => {});
scene._setSpeedIdx(9, { clamp: true });
if (mode === 'instant') scene._skipInstantFallback();
else if (mode === 'cap') {
  scene._roundCapVerdict = () => ({ winner: 'atakujacy', reason: 'test', cap: 1 });
  scene._ffRoundCapResult();
}
else if (mode === 'skip') scene.skip();
else if (scene._manualMode) scene._toggleManualMode();
requestAnimationFrame(loop);
