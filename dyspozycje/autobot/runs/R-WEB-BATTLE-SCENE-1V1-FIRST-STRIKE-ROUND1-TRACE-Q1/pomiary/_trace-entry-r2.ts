// TEMPORARY probe (R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1, runda 2). NOT committed; removed after measurements.
// Sonda sceny 1 na 1 z kontrolami: dist (odleglosc startowa), ctrl 'defFirst' (wymuszona kolejnosc fal AUTO: obronca pierwszy),
// latch (wymuszony zatrzask wzwarcia przed runda 1). Kolejnosc fal AUTO = _beginTurn -> _beginAutoBatchPhase('atk') ... (battleScene.ts ok. l.5798, 6276).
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
function bu(id: string, name: string, color: number, extra: Record<string, unknown> = {}): any {
  const r = row(name);
  const hp = Math.max(1, Math.round(Number(r.health ?? r['Health'] ?? 10)));
  return { id, nazwa: String(r['Nazwa EN'] ?? name), kategoria: 'miecznik', ownerColor: color, stats: r, hp, maxHp: hp, ...extra };
}
interface Cfg {
  unit: string; atkOwner: 'barb' | 'player'; hit: 'losowe' | 'pewne'; fortDef: boolean; fortAtk?: boolean;
  path: 'pomin'; seed: number; terrain?: string; dist?: number; ctrl?: 'none' | 'defFirst'; latch?: boolean; label?: string;
}
async function run(cfg: Cfg): Promise<any> {
  setActiveHitMode(cfg.hit);
  const atkBarb = cfg.atkOwner === 'barb';
  const A = bu('a0', cfg.unit, 0xc84040, { fortifiedInField: cfg.fortAtk === true });
  const D = bu('d0', cfg.unit, 0xffd54a, { fortifiedInField: cfg.fortDef === true });
  const scene: any = new BattleScene({
    attacker: [A], defender: [D], teren: cfg.terrain ?? 'Rownina',
    data: { units, counters, terrainCombat, cywilizacje: [] },
    attackerIsBarbarian: atkBarb, defenderIsBarbarian: !atkBarb,
    attackerCivLabel: atkBarb ? 'Barbarzyncy' : 'Gracz', defenderCivLabel: atkBarb ? 'Gracz' : 'Barbarzyncy',
    deployPlayerSide: atkBarb ? 'def' : 'atk',
    combatRng: mulberry32(cfg.seed),
  } as any);
  scene.renderer.setPixelRatio(0.1);

  const ctl: string[] = [];
  const startPosBefore = { atk: [scene.atk[0].q, scene.atk[0].r], def: [scene.def[0].q, scene.def[0].r] };
  // Kontrola odleglosci: przesuniecie atakujacego o 1 kratke w strone obroncy (dist 5 -> 4). Logika (q/r, occByKey) bez mesh.
  if (cfg.dist === 4) {
    const ru = scene.atk[0];
    scene.occByKey.delete(`${ru.q},${ru.r}`);
    ru.q = ru.q + 1;
    scene.occByKey.set(`${ru.q},${ru.r}`, ru);
    ctl.push('dist4: atk przesuniety o 1 kratke');
  }

  const live = (u: any): boolean => !u.dead && !u.fadingOut && !u.removed && !u.acted;
  const phases: any[] = [];
  let swapState = 0;
  const origBAP = scene._beginAutoBatchPhase.bind(scene);
  const origFAP = scene._finishAutoBatchPhase.bind(scene);
  scene._beginAutoBatchPhase = (side: string, units2: any[]) => {
    if (cfg.ctrl === 'defFirst' && scene.roundNo === 1 && side === 'atk' && swapState === 0) {
      swapState = 1; ctl.push('BAP: atk -> ZAMIENIONO na def (obronca pierwszy)');
      const defs = scene.def.filter(live);
      phases.push({ round: 1, side: 'def', ids: defs.map((u: any) => u.bu.id), swapped: true });
      return origBAP('def', defs);
    }
    if (scene.roundNo === 1) phases.push({ round: 1, side, ids: units2.map((u: any) => u.bu.id), swapped: false });
    return origBAP(side, units2);
  };
  scene._finishAutoBatchPhase = (token: number) => {
    if (cfg.ctrl === 'defFirst' && scene.roundNo === 1 && swapState === 1 && scene._autoBatchPhase === 'def' && token === scene._autoBatchToken) {
      swapState = 2; ctl.push('FIN def -> BAP atk (druga fala)');
      const atks = scene.atk.filter(live);
      phases.push({ round: 1, side: 'atk', ids: atks.map((u: any) => u.bu.id), swapped: true });
      return origBAP('atk', atks);
    }
    return origFAP(token);
  };

  const blowEvents: any[] = [];
  const blows: Record<string, number> = { atk: 0, def: 0 };
  const origBlow = scene._singleBlow.bind(scene);
  scene._singleBlow = (a: any, d: any, r: boolean) => {
    blows[a.side]++;
    const hb = d.bu.hp; const mAtt = a.morale; const mDef = d.morale; const roundNow = scene.roundNo;
    const dmg = origBlow(a, d, r);
    if (roundNow === 1 && blowEvents.length < 30) blowEvents.push({ n: blowEvents.length + 1, att: a.side, attQ: a.q, attR: a.r, defQ: d.q, defR: d.r, ranged: !!r, dmg, defHpBefore: hb, defHpAfter: d.bu.hp, moraleAttBefore: mAtt, moraleDefBefore: mDef, attMovLeft: a.moveLeft });
    return dmg;
  };
  const startHp = { a: A.hp, d: D.hp };
  const startPos = { atk: [scene.atk[0]?.q, scene.atk[0]?.r], def: [scene.def[0]?.q, scene.def[0]?.r] };
  const dist0 = Math.abs(scene.atk[0].q - scene.def[0].q) + Math.abs(scene.atk[0].r - scene.def[0].r);
  let winner: string;
  const t0 = performance.now();
  const deadline = performance.now() + Number((window as any).__probeTimeoutMs || 120000);
  scene.play(() => {});
  scene._setSpeedIdx(9, { clamp: true });
  if (scene._manualMode) scene._toggleManualMode();
  // Zatrzask ustawiany PO play(): _startBattle() zeruje _meleeLatched (battleScene.ts ok. l.3658).
  if (cfg.latch) { scene._meleeLatched = true; ctl.push('latch: _meleeLatched=true przed runda 1 (po _startBattle)'); }
  scene.skip();
  await new Promise<void>((res) => {
    const iv = setInterval(() => { if (scene.finished || performance.now() > deadline) { clearInterval(iv); res(); } }, 25);
  });
  winner = scene._endWinner;
  const res = {
    cfg, winner, finished: scene.finished, ms: Math.round(performance.now() - t0),
    startPosBefore, startPos, dist0, startHp, ctl, swapState, latchAtEnd: scene._meleeLatched === true,
    phases: phases.slice(0, 12), blowEvents, rounds: scene.roundNo, blows,
    firstBlowRound1: blowEvents[0] ? blowEvents[0].att : null,
    pos: { atk: [scene.atk[0]?.q, scene.atk[0]?.r], def: [scene.def[0]?.q, scene.def[0]?.r] },
  };
  try { scene.dispose(); } catch { /* */ }
  return res;
}
(window as any).__probe = { run, ready: true };
