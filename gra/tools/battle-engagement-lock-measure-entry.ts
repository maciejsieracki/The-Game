// R-WEB-BATTLE-ENGAGEMENT-LOCK-RANGED-CORE-Q1: POMIAR przed/po (ta sama sonda na bazie i na kandydacie; nie wola metod, ktorych baza nie ma).
// Query: ?scenario=<preset>&seed=N   albo   ?atk=Jednostka:n,..&def=..&seed=N . AUTO (rownolegla fala), predkosc maksymalna.
// Wynik: window.__ms = { rounds, alive0, alive, strikes{melee,ranged}, moves, postStrikeMoves, steps ... }.
import { BattleScene } from '../src/battle/battleScene.ts';
import { PRESETS, buildTestArmies } from '../src/battle/testBattle.ts';
import units from '../data/units.json';
import counters from '../data/counters.json';
import terrainCombat from '../data/terrain-combat.json';

const q = new URLSearchParams(location.search);
const seed = Number(q.get('seed') ?? '1') >>> 0;
const rng = (s0: number) => { let s = s0 >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
Math.random = rng(seed);
const parse = (s: string) => s.split(',').filter(Boolean).map(p => { const [u, c] = p.split(':'); return { unitTypeId: u, count: Number(c) }; });
let preset: any = q.get('scenario') ?? 'bitwa_duza_pole';
if (q.get('atk')) { (PRESETS as any).maly = { label: 'measure', teren: 'Rownina', attacker: parse(q.get('atk')!), defender: parse(q.get('def') ?? q.get('atk')!) }; preset = 'maly'; }
const armies = buildTestArmies(units, preset);
const scene: any = new BattleScene({
  attacker: armies.attacker, defender: armies.defender, teren: armies.teren,
  data: { units, counters, terrainCombat, cywilizacje: [] },
  attackerCivLabel: 'Rzym', defenderCivLabel: 'Grecja',
  attackerDifficultyCombatMult: 1.05, defenderDifficultyCombatMult: 1.05,
} as any);
scene._combatRng = rng(seed ^ 0x9e3779b9);
scene.renderer.setPixelRatio(0.1); scene.renderer.render = () => {};
const alive = (u: any) => !u.dead && !u.removed && u.bu.hp > 0;
const ms: any = { strikes: { melee: 0, ranged: 0 }, moves: 0, postStrikeMoves: 0, meleeBlowsByRound: {}, alive0: { atk: scene.atk.filter(alive).length, def: scene.def.filter(alive).length }, done: false };
(window as any).__ms = ms;
const oMove = scene._doMove.bind(scene);
scene._doMove = (ru: any, c: number, r: number, done: () => void) => {
  if (!scene._autoBatchPlanning) { ms.moves++; if (!ru.routed && ru.struckRound === scene.roundNo) ms.postStrikeMoves++; }
  return oMove(ru, c, r, done);
};
const oMelee = scene._doMeleeAttack.bind(scene);
scene._doMeleeAttack = (a: any, d: any, done: () => void) => { if (!scene._autoBatchPlanning) { ms.strikes.melee++; ms.meleeBlowsByRound[scene.roundNo] = (ms.meleeBlowsByRound[scene.roundNo] || 0) + 1; } return oMelee(a, d, done); };
const oRanged = scene._doRangedAttack.bind(scene);
scene._doRangedAttack = (a: any, d: any, done: () => void) => { if (!scene._autoBatchPlanning) ms.strikes.ranged++; return oRanged(a, d, done); };
scene.play(() => {});
scene._setSpeedIdx(9, { clamp: true });
if (scene._manualMode) scene._toggleManualMode();
const t0 = Date.now(); const MAX = Number(q.get('max') ?? '300000');
const iv = setInterval(() => {
  if (scene.finished || Date.now() - t0 > MAX) {
    clearInterval(iv);
    ms.finished = !!scene.finished; ms.rounds = scene.roundNo;
    ms.alive = { atk: scene.atk.filter(alive).length, def: scene.def.filter(alive).length };
    ms.winner = ms.alive.atk > 0 && ms.alive.def === 0 ? 'atk' : ms.alive.def > 0 && ms.alive.atk === 0 ? 'def' : 'none';
    ms.done = true;
  }
}, 500);
(window as any).__msReady = true;
