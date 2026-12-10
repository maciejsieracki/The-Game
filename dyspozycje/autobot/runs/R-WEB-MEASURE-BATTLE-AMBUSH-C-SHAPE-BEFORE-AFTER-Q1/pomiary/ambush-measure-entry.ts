// R-WEB-MEASURE-BATTLE-AMBUSH-C-SHAPE-BEFORE-AFTER-Q1: lekka sonda POMIAROWA bitwy z zasadzka (kopia, poza repo).
// Ta sama tresc pliku kopiowana do gra/tools/ w kopii BAZA (1a571aee1) i KANDYDAT (ed46bfefe). Nie zmienia logiki gry.
// Query: ?seed=N&atk=Typ:n,...&def=Typ:n,...&teren=Rownina&amb=atk|def|none&max=ms
// amb=none -> bitwa bez zasadzki (kontrola); amb=atk|def -> deploy:true + ambush:{surprisedSide} (zaskoczony = wskazana strona).
// Wynik: window.__fx = { done, result | error }. Pozycje startowe po rozstawieniu zapisane w start[] (side,q,r).
import { BattleScene } from '../src/battle/battleScene.ts';
import { PRESETS, buildTestArmies } from '../src/battle/testBattle.ts';
import units from '../data/units.json';
import counters from '../data/counters.json';
import terrainCombat from '../data/terrain-combat.json';

const q = new URLSearchParams(location.search);
const seed = Number(q.get('seed') ?? '1') >>> 0;
const amb = q.get('amb') ?? 'none';
const rng = (s0: number) => { let s = s0 >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
Math.random = rng(seed);

const out: any = { done: false };
(window as any).__fx = out;

const parse = (s: string) => s.split(',').filter(Boolean).map(p => { const [u, c] = p.split(':'); return { unitTypeId: u, count: Number(c) }; });

async function run(): Promise<any> {
  (PRESETS as any).maly = { label: 'ambush-measure', teren: q.get('teren') ?? 'Rownina', attacker: parse(q.get('atk') ?? 'Wojownik tyrreński:6'), defender: parse(q.get('def') ?? 'Wojownik tyrreński:6') };
  const armies = buildTestArmies(units, 'maly');
  const opts: any = {
    attacker: armies.attacker, defender: armies.defender, teren: armies.teren,
    data: { units, counters, terrainCombat, cywilizacje: [] },
    attackerCivLabel: 'Rzym', defenderCivLabel: 'Grecja',
    attackerDifficultyCombatMult: 1.05, defenderDifficultyCombatMult: 1.05,
  };
  const ambushOn = amb === 'atk' || amb === 'def';
  if (ambushOn) { opts.deploy = true; opts.ambush = { surprisedSide: amb }; }
  const scene: any = new BattleScene(opts);
  scene._combatRng = rng(seed ^ 0x9e3779b9);
  scene.renderer.setPixelRatio(0.1); scene.renderer.render = () => {};
  scene.play(() => {});
  if (ambushOn) scene._endDeployPhase();
  scene._setSpeedIdx(9, { clamp: true });
  if (scene._manualMode) scene._toggleManualMode();
  const start = [...scene.atk, ...scene.def].map((u: any) => ({ side: u.side, name: String(u.bu?.stats?.['Jednostka'] ?? u.bu?.nazwa ?? ''), q: u.q, r: u.r }));
  const t0 = Date.now(); const MAX = Number(q.get('max') ?? '300000');
  while (!scene.finished && Date.now() - t0 < MAX) await new Promise(r => setTimeout(r, 500));
  const alive = (u: any) => !u.dead && !u.removed && u.bu.hp > 0;
  return {
    amb, seed, finished: !!scene.finished, rounds: scene.roundNo, ms: Date.now() - t0,
    alive: { atk: scene.atk.filter(alive).length, def: scene.def.filter(alive).length },
    totals: { atk: scene.atk.length, def: scene.def.length },
    start,
  };
}

run().then(r => { out.result = r; out.done = true; })
  .catch(e => { out.error = String((e && e.stack) || e); out.done = true; });
