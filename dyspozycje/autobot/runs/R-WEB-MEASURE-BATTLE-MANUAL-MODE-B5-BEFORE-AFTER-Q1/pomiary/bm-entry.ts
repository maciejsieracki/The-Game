// R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1 (pomiar; kopia poza repo, zero zmian gry).
// Ta sama bitwa, to samo ziarno i te same rozkazy gracza w obu wersjach (baza 1a571aee1, kandydat ed46bfefe).
// Query: mode=move|attack (rozkazy gracza atk; move = marsz 6 kolumn do przodu raz, attack = atak na najblizszego
// zywego wroga), atk/def = sklad (Typ:liczba,...), seed, cap (max tur), speed (mnoznik zegara wirtualnego),
// shim=1 -> strona def aktywowana jak AUTO w _activateUnit (obejscie braku doktryny komputera w RECZNYM na bazie,
// ten sam wzorzec co w repro); shim=0 -> bez obejscia (produkcyjna sciezka kandydata B5; na bazie: stall do capa).
import { BattleScene } from '../src/battle/battleScene.ts';
import { buildTestArmies, PRESETS } from '../src/battle/testBattle.ts';
import units from '../data/units.json';
import counters from '../data/counters.json';
import terrainCombat from '../data/terrain-combat.json';

const q = new URLSearchParams(location.search);
const mode = q.get('mode') ?? 'move';
const CAP = Number(q.get('cap') ?? '8');
const SHIM = q.get('shim') === '1';
const seed = Number(q.get('seed') ?? '1');
{
  let a = (seed >>> 0) || 1;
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
  label: 'bm-manual', teren: q.get('teren') ?? 'Rownina',
  attacker: parse(q.get('atk') ?? 'Hastati:6'), defender: parse(q.get('def') ?? 'Hastati:6'),
};
const armies = buildTestArmies(units, 'maly');
const scene: any = new BattleScene({
  attacker: armies.attacker, defender: armies.defender, teren: armies.teren,
  data: { units, counters, terrainCombat, cywilizacje: [] },
  attackerCivLabel: 'Rzym', defenderCivLabel: 'Grecja',
} as any);
{
  let c = ((seed >>> 0) ^ 0x9E3779B9) >>> 0 || 1;
  scene._combatRng = () => {
    c = (c + 0x6D2B79F5) >>> 0;
    let t = c;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
scene.renderer.setPixelRatio(Number(q.get('pr') ?? '0.1'));
scene.play(() => {});
scene.speedMul = Number(q.get('speed') ?? '8');

const api: any = {
  ready: true, done: false, result: null as any, rows: [] as any[], ends: [] as any[], rounds: [] as any[],
  orders: [] as any[], attackLog: [] as any[], blows: [] as any[], shim: SHIM, mode,
};
(window as any).__bm = api;
(window as any).__scene = scene;

const alive = (u: any) => !u.dead && !u.fadingOut && !u.removed;
let curRound = -1;
let curRows = new Map<string, any>();

function snapshot(): void {
  const r = scene.roundNo;
  if (r === curRound) return;
  curRound = r;
  curRows = new Map();
  for (const side of ['atk', 'def']) {
    for (const ru of (side === 'atk' ? scene.atk : scene.def)) {
      if (!alive(ru)) continue;
      const row = { round: r, side, id: ru.bu.id, nazwa: ru.bu.nazwa, q0: ru.q, r0: ru.r, q1: ru.q, steps: 0, attacks: 0 };
      curRows.set(ru.bu.id, row);
      api.rows.push(row);
    }
  }
  api.rounds.push({ round: r, nAtk: scene.atk.filter(alive).length, nDef: scene.def.filter(alive).length });
}

// Rozkazy gracza: "move" = marsz o 6 kolumn do przodu (raz); "attack" = atak na najblizszego zywego wroga.
function assignOrders(): void {
  const enemies = scene.def.filter(alive);
  if (enemies.length === 0) return;
  const avgDefQ = enemies.reduce((s: number, u: any) => s + u.q, 0) / enemies.length;
  for (const ru of scene.atk.filter(alive)) {
    if (ru.routed) continue;
    if (mode === 'move' && ru.playerOrder.type === 'none' && !ru.marchAssigned) {
      const dir = avgDefQ >= ru.q ? 1 : -1;
      const col = Math.max(0, Math.min(ru.q + 6 * dir, (scene.cols ?? 40) - 1));
      ru.playerOrder = { type: 'move', col, row: ru.r };
      ru.marchAssigned = true;
      api.orders.push({ round: scene.roundNo, id: ru.bu.id, type: 'move', col, row: ru.r });
    } else if (mode === 'attack') {
      const tgtOk = ru.playerOrder.type === 'attack' && enemies.some((e: any) => e.bu.id === ru.playerOrder.targetId);
      if (!tgtOk) {
        const near = [...enemies].sort((a: any, b: any) =>
          (Math.abs(a.q - ru.q) + Math.abs(a.r - ru.r)) - (Math.abs(b.q - ru.q) + Math.abs(b.r - ru.r)))[0];
        ru.playerOrder = { type: 'attack', targetId: near.bu.id };
        api.orders.push({ round: scene.roundNo, id: ru.bu.id, type: 'attack', targetId: near.bu.id });
      }
    }
  }
}

{
  const origBegin = scene._beginTurn.bind(scene);
  scene._beginTurn = (...args: any[]) => {
    if (!scene.finished && !scene._battleAwaitingOrders) {
      assignOrders();
      snapshot();
      if (scene.roundNo > CAP && !api.done) {
        api.done = true;
        api.endAlive = { atk: scene.atk.filter(alive).length, def: scene.def.filter(alive).length }; // stan przy limicie tur
        api.endHp = endHpSnapshot(); // R2: HP przy limicie tur
        api.result = { timedOut: false, capped: true, roundNo: scene.roundNo, finished: !!scene.finished };
        return undefined;
      }
    }
    return origBegin(...args);
  };
  const origMove = scene._doMove.bind(scene);
  scene._doMove = (ru: any, col: number, row: number, done: any) => {
    const rec = curRows.get(ru.bu.id);
    if (rec && !scene._autoBatchPlanning) { rec.steps++; rec.q1 = col; }
    return origMove(ru, col, row, done);
  };
  // Cios gracza w rozkazie recznym idzie przez _manualOrderStrike -> _doAttack (nie przez _doMeleeAttack), wiec
  // liczymy na poziomie _doAttack i pozostalych. Licznik zagniezdzony (depth): kazdy cios liczony raz, na zewnatrz.
  let strikeDepth = 0;
  for (const fn of ['_doAttack', '_doMeleeAttack', '_doRangedAttack']) {
    const orig = scene[fn].bind(scene);
    scene[fn] = (attacker: any, defender: any, done: any) => {
      if (strikeDepth === 0 && !scene._autoBatchPlanning) {
        const rec = curRows.get(attacker.bu.id);
        if (rec) rec.attacks++;
        api.attackLog.push({ round: scene.roundNo, id: attacker.bu.id, side: attacker.side, target: defender.bu.id, ranged: fn === '_doRangedAttack', via: fn });
      }
      strikeDepth++;
      try { return orig(attacker, defender, done); } finally { strikeDepth--; }
    };
  }

  // R2: HP i obrazenia. Kazdy wywolany cios _singleBlow: dmg=0 => chybienie (rzut > hitPct), dmg>0 => trafienie.
  // Rejestrujemy HP obrońcy PRZED i PO (stan po ciosie), flage zabicia i zadane obrazenia po stronie.
  {
    const origBlow = scene._singleBlow.bind(scene);
    scene._singleBlow = (attacker: any, defender: any, ranged: boolean) => {
      const hpBefore = defender.bu.hp;
      const dmg = origBlow(attacker, defender, ranged);
      api.blows.push({
        round: scene.roundNo, side: attacker.side, att: attacker.bu.id, def: defender.bu.id,
        ranged: !!ranged, dmg, hit: dmg > 0, hpBefore, hpAfter: defender.bu.hp,
        killed: !!(defender.dead || defender.fadingOut || defender.removed) && hpBefore > 0,
      });
      return dmg;
    };
  }
  if (SHIM) {
    const origAct = scene._activateUnit.bind(scene);
    scene._activateUnit = (ru: any, done: any) => {
      if (ru.side === 'atk' || !scene._manualMode) return origAct(ru, done);
      scene._manualMode = false;
      try { origAct(ru, done); } finally { scene._manualMode = true; }
    };
  }
}

function endHpSnapshot(): any[] {
  return [...scene.atk, ...scene.def].map((u: any) => ({
    side: u.side, id: u.bu.id, nazwa: u.bu.nazwa, hp: u.bu.hp, maxHp: u.bu.maxHp,
    alive: alive(u), routed: !!u.routed, dead: !!u.dead,
  }));
}

function finish(): void {
  if (!api.result) api.result = { timedOut: false, capped: false, roundNo: scene.roundNo, finished: !!scene.finished, winner: scene._endWinner ?? null };
  // Stan KONCOWY (rundy 2): zywi po zakonczeniu bitwy, a nie z poczatku ostatniej rundy.
  api.endAlive = { atk: scene.atk.filter(alive).length, def: scene.def.filter(alive).length };
  // R2: HP na koncu bitwy (stan koncowy): per jednostka id, hp, maxHp, zywa/martwa, rozbita.
  api.endHp = endHpSnapshot();
  api.done = true;
}

if (scene.deployPhase) scene._endDeployPhase();
assignOrders();
scene._kickoffBattleTurn();
const watcher = setInterval(() => {
  if (api.done) { clearInterval(watcher); return; }
  if (scene.finished) { finish(); clearInterval(watcher); }
}, 200);
