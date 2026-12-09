// R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1 r3: strona do zrzutow sceny bitwy (zywy Chromium). Tworzy PRAWDZIWA BattleScene i
// wystawia ja jako window.__scene; sterowanie (pauza, czekanie na znacznik) robi stophint-shot.cjs.
import { BattleScene } from '../src/battle/battleScene.ts';
import { setActiveHitMode } from '../src/game/hit-mode.ts';
import units from '../data/units.json';
import counters from '../data/counters.json';
import terrainCombat from '../data/terrain-combat.json';

function mulberry32(a: number): () => number {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const row = (name: string): any => (units as any[]).find(u => u['Jednostka'] === name);
function bu(id: string, name: string, color: number): any {
  const r = row(name);
  const hp = Math.max(1, Math.round(Number(r.health ?? r['Health'] ?? 10)));
  return { id, nazwa: String(r['Nazwa EN'] ?? name), kategoria: 'miecznik', ownerColor: color, stats: r, hp, maxHp: hp };
}
interface Cfg { unit: string; atkOwner: 'barb' | 'player'; seed: number; n?: number }
function mk(cfg: Cfg): void {
  setActiveHitMode('pewne');
  const atkBarb = cfg.atkOwner === 'barb';
  const n = cfg.n ?? 1;
  const As: any[] = []; const Ds: any[] = [];
  for (let k = 0; k < n; k++) { As.push(bu('a' + k, cfg.unit, 0xc84040)); Ds.push(bu('d' + k, cfg.unit, 0xffd54a)); }
  const scene: any = new BattleScene({
    attacker: As, defender: Ds, teren: 'Rownina',
    data: { units, counters, terrainCombat, cywilizacje: [] },
    attackerIsBarbarian: atkBarb, defenderIsBarbarian: !atkBarb,
    attackerCivLabel: atkBarb ? 'Barbarzyncy' : 'Gracz', defenderCivLabel: atkBarb ? 'Gracz' : 'Barbarzyncy',
    deployPlayerSide: atkBarb ? 'def' : 'atk',
    combatRng: mulberry32(cfg.seed),
  } as any);
  (window as any).__scene = scene;
  scene.play(() => {});
  if (scene.deployPhase) scene._endDeployPhase();
}
(window as any).__shot = { mk, ready: true };
