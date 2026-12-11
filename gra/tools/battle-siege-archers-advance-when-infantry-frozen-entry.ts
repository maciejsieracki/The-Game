// R-WEB-BATTLE-ENGAGEMENT-LOCK-RANGED-CORE-Q1: sonda zwarcia/zblokowania na PRAWDZIWEJ scenie bitwy (Chromium, BattleScene).
// Query: ?sc=<scenariusz>  (scenariusze kontrolowane na fixture'ach: jednostki to KOPIE wierszy units.json pod wlasnymi nazwami,
// wiec wynik nie zalezy od zmian units.json w innych paczkach)  albo  ?mode=battle&seed=N&atk=..&def=..  (cala bitwa AUTO + niezmienniki).
// Wynik: window.__fx = { done:true, ... }. Sonda owija TYLKO metody pomiarowe (_doMove, _doMeleeAttack, _doRangedAttack, _fleeStep),
// logika gry nie jest zmieniana.
import { BattleScene } from '../src/battle/battleScene.ts';
import { PRESETS, buildTestArmies } from '../src/battle/testBattle.ts';
import units from '../data/units.json';
import counters from '../data/counters.json';
import terrainCombat from '../data/terrain-combat.json';

const q = new URLSearchParams(location.search);
const sc = q.get('sc') ?? '';
const seed = Number(q.get('seed') ?? '1') >>> 0;
const rng = (s0: number) => { let s = s0 >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
Math.random = rng(seed);
const R = 75; // rzad srodkowy (jak w battle-ranged-approach)
const row = (n: string): any => (units as any[]).find(r => r['Jednostka'] === n);

/** Fixture: kopia wiersza units.json pod wlasna nazwa (Jednostka); nazwa decyduje o wyjatku rzymskim. */
const FX: Record<string, { base: string; kat: string }> = {
  FxMelee: { base: 'Wojownik tyrreński', kat: 'miecznik' },
  'Wojownik tyrreński': { base: 'Wojownik tyrreński', kat: 'miecznik' }, // kontrola: prawdziwa nazwa, bez wyjatku
  Hastati: { base: 'Wojownik tyrreński', kat: 'miecznik' },  // kopia bez zasiegu (niezalezna od units.json)
  Evocati: { base: 'Wojownik tyrreński', kat: 'miecznik' },
  Triari: { base: 'Wojownik tyrreński', kat: 'miecznik' },
  FxArcher: { base: 'Łucznik', kat: 'lucznik' },
  FxCavArcher: { base: 'Konnica łucznicza asyryjska', kat: 'konnica' },
  FxChariotArcher: { base: 'Rydwan egipski', kat: 'rydwan' },
  // R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1: kopie wierszy machin oblezniczych (units.json Typ "Siege")
  FxCatapult: { base: 'Katapulta', kat: 'katapulta' },
  FxRam: { base: 'Taran', kat: 'taran' },
  FxTower: { base: 'Wieża oblężnicza', kat: 'wieża' },
  FxWall: { base: 'Wojownik tyrreński', kat: 'miecznik' }, // obronca na murze (rozrozniany w logu od FxMelee)
};
let uid = 0;
function mkBU(side: 'atk' | 'def', fx: string, hp?: number): any {
  const f = FX[fx]!; const base = row(f.base);
  const stats = { ...base, Jednostka: fx };
  const h = hp ?? 1000;
  return { id: `${side}-${fx}-${uid++}`, nazwa: fx, kategoria: f.kat, ownerColor: side === 'atk' ? 0xffd54a : 0x4060c8, stats, hp: h, maxHp: Math.max(h, 1000) };
}

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const alive = (u: any) => !!u && !u.dead && !u.removed && !u.fadingOut && !u.routed && u.bu.hp > 0;

function makeScene(atk: any[], def: any[], opts: { manual?: boolean } = {}): any {
  const scene: any = new BattleScene({
    attacker: atk, defender: def, teren: 'Rownina', deploy: true,
    data: { units, counters, terrainCombat, cywilizacje: [] },
    attackerCivLabel: 'Rzym', defenderCivLabel: 'Grecja',
  } as any);
  scene.renderer.setPixelRatio(0.1);
  scene.renderer.render = () => {};
  scene._setSpeedIdx(9, { clamp: true });
  scene.speedMul = 8;
  scene._combatRng = rng(seed ^ 0x9e3779b9);
  scene.play(() => {});
  scene._endDeployPhase();
  scene._manualMode = !!opts.manual;
  scene._battleAwaitingOrders = false;
  scene.roundNo = 1;
  scene.finished = false;
  for (const u of [...scene.atk, ...scene.def]) {
    u.unitDoctrine = 'aggressive';
    u.playerOrder = { type: 'none' };
    u.morale = 1000; u.moraleMax = 1000;
    u.dead = false; u.fadingOut = false; u.removed = false; u.routed = false; u.acted = false;
  }
  return scene;
}
function place(scene: any, u: any, c: number, r: number): void {
  // rozstawienie: wolne pola pod cudze jednostki zwalniamy przez wczesniejsze odlozenie wszystkich na peryferia
  scene._moveDeployUnit(u, c, r);
}
function parkAll(scene: any): void {
  let i = 0;
  for (const u of [...scene.atk, ...scene.def]) scene._moveDeployUnit(u, 5 + (i % 10) * 2, 30 + Math.floor(i / 10) * 2), i++;
}

interface Ev { t: string; id: string; round: number; to?: string; from?: string; ammo?: number; }
function instrument(scene: any): { ev: Ev[]; flee: string[] } {
  const ev: Ev[] = []; const flee: string[] = [];
  const nameOf = (u: any) => u.bu.id;
  const oMove = scene._doMove.bind(scene);
  scene._doMove = (ru: any, c: number, r: number, done: () => void) => {
    if (!scene._autoBatchPlanning) ev.push({ t: 'move', id: nameOf(ru), round: scene.roundNo, from: ru.q + ',' + ru.r, to: c + ',' + r });
    return oMove(ru, c, r, done);
  };
  const oMelee = scene._doMeleeAttack.bind(scene);
  scene._doMeleeAttack = (a: any, d: any, done: () => void) => { if (!scene._autoBatchPlanning) ev.push({ t: 'melee', id: nameOf(a), to: nameOf(d), round: scene.roundNo, ammo: a.ammoLeft }); return oMelee(a, d, done); };
  const oRanged = scene._doRangedAttack.bind(scene);
  scene._doRangedAttack = (a: any, d: any, done: () => void) => { if (!scene._autoBatchPlanning) ev.push({ t: 'ranged', id: nameOf(a), to: nameOf(d), round: scene.roundNo, ammo: a.ammoLeft }); return oRanged(a, d, done); };
  const oFlee = scene._fleeStep.bind(scene);
  scene._fleeStep = (ru: any, done: () => void) => { if (!scene._autoBatchPlanning) flee.push(nameOf(ru)); return oFlee(ru, done); };
  return { ev, flee };
}

async function act(scene: any, ru: any): Promise<void> {
  await Promise.race([new Promise<void>(res => scene._activateUnit(ru, () => res())), wait(20000).then(() => { throw new Error('timeout aktywacji ' + ru.bu.id); })]);
}
/** Jedna tura: wszystkim swieza pula ruchu, potem aktywacje w podanej kolejnosci (zywe, nie ucieklinierzy sie nie pomijaja -- routed tez dzialaja). */
async function turn(scene: any, order: any[], noLatchRefresh = false): Promise<void> {
  scene.roundNo++;
  if (!noLatchRefresh) scene._refreshMeleeLatch?.();
  for (const u of order) { u.acted = false; u.moveLeft = scene._movementPointsFor(u.bu); }
  for (const u of order) { if (!u.dead && !u.fadingOut && !u.removed) await act(scene, u); }
}
const snapshot = (u: any) => ({ id: u.bu.id, q: u.q, r: u.r, hp: u.bu.hp, dead: !!u.dead || u.bu.hp <= 0, routed: !!u.routed, ammo: u.ammoLeft, eng: (u.engagedWith ?? []).map((e: any) => e.bu.id) });

const out: any = { done: false };
(window as any).__fx = out;

async function runScenario(name: string): Promise<any> {
  switch (name) {
    // S1: dwie jednostki zwiera pierwszy cios; zwarcie trwa do smierci jednej (brak odskoku/ruchu, kazda bije kazda ture).
    case 'lock-to-death': {
      const A = mkBU('atk', 'FxMelee'); const D = mkBU('def', 'FxMelee', 12);
      const scene = makeScene([A], [D]); const [a] = scene.atk; const [d] = scene.def;
      parkAll(scene); place(scene, a, 30, R); place(scene, d, 31, R);
      const { ev } = instrument(scene);
      const rounds: any[] = [];
      for (let i = 0; i < 14 && !d.dead && d.bu.hp > 0; i++) { await turn(scene, [a, d]); rounds.push({ a: snapshot(a), d: snapshot(d) }); }
      return { ev, rounds, aId: a.bu.id, dId: d.bu.id, dDead: d.dead || d.bu.hp <= 0 };
    }
    // S1b: strazник jednego ciosu zwarcia (LOCK_ONE_STRIKE) -- bez zatrzasku zwarcia, podwojna aktywacja tej samej jednostki w turze = jeden cios.
    case 'lock-one-strike-no-latch': {
      const A = mkBU('atk', 'FxMelee'); const D = mkBU('def', 'FxMelee');
      const scene = makeScene([A], [D]); const [a] = scene.atk; const [d] = scene.def;
      parkAll(scene); place(scene, a, 30, R); place(scene, d, 31, R);
      scene._meleeLatched = false;
      const { ev } = instrument(scene);
      scene._doAttack(a, d, () => {}); await wait(1500); // pierwsze zwarcie (cios a -> d)
      const mark = ev.length;
      for (let i = 0; i < 3; i++) { await turn(scene, [a, a, d, d], true); }
      return { ev: ev.slice(mark), latched: !!scene._meleeLatched, aId: a.bu.id, dId: d.bu.id };
    }
    // S2: po ciosie WRECZ jednostka spoza wyjatku STOI; Hastati/Evocati/Triari moga odskoczyc (nowy kat). Marsz + cios + reszta ruchu.
    case 'after-strike-stand-vs-roman': {
      const res: any = {};
      for (const nm of ['FxMelee', 'Wojownik tyrreński', 'Hastati', 'Evocati', 'Triari']) {
        const A = mkBU('atk', nm); const D = mkBU('def', 'FxMelee');
        const scene = makeScene([A], [D]); const [a] = scene.atk; const [d] = scene.def;
        parkAll(scene); place(scene, a, 29, R); place(scene, d, 31, R);
        scene._meleeLatched = true; // po pierwszym zderzeniu obowiazuje regula "cios, potem ruch wg reguly po ciosie"
        d.moveLeft = 0;
        const { ev } = instrument(scene);
        scene.roundNo++;
        a.acted = false; a.moveLeft = scene._movementPointsFor(a.bu); d.acted = false; d.moveLeft = scene._movementPointsFor(d.bu);
        await act(scene, a);
        const idx = ev.findIndex(e => e.t === 'melee');
        res[nm] = { ev, strikeIdx: idx, movesAfter: idx < 0 ? -1 : ev.slice(idx + 1).filter(e => e.t === 'move').length, aEng: snapshot(a).eng, dEng: snapshot(d).eng, aAbort: a.postStrikeAbort ?? null };
      }
      return res;
    }
    // S3: trzeci wrog dolacza; Q100: bije pierwszego wiazacego do jego smierci, potem najstarszego z pozostalych.
    case 'third-joins-first-engager': {
      const A = mkBU('def', 'FxMelee'); const E1 = mkBU('atk', 'FxMelee', 14); const E2 = mkBU('atk', 'FxMelee'); const E3 = mkBU('atk', 'FxMelee');
      const scene = makeScene([E1, E2, E3], [A]); const [e1, e2, e3] = scene.atk; const [a] = scene.def;
      parkAll(scene); place(scene, a, 31, R); place(scene, e1, 30, R); place(scene, e2, 31, R - 1); place(scene, e3, 31, R + 1);
      const { ev } = instrument(scene);
      const engAfterJoin: string[][] = [];
      for (let i = 0; i < 12; i++) {
        await turn(scene, [e1, e2, e3, a]);
        if (i === 0) engAfterJoin.push(snapshot(a).eng);
        if (a.dead || a.bu.hp <= 0) break;
        e2.bu.hp = Math.max(e2.bu.hp, 1000); e3.bu.hp = Math.max(e3.bu.hp, 1000);
      }
      return { ev, ids: [e1.bu.id, e2.bu.id, e3.bu.id], aId: a.bu.id, engAfterJoin, e1Dead: e1.dead || e1.bu.hp <= 0 };
    }
    // S4 (Q99): zblokowana jednostka gracza (tryb reczny) nie przyjmuje rozkazu ataku na innego i nie rusza sie wg rozkazow.
    case 'manual-order-refused': {
      const P = mkBU('atk', 'FxMelee'); const E1 = mkBU('def', 'FxMelee'); const E2 = mkBU('def', 'FxMelee');
      const scene = makeScene([P], [E1, E2], { manual: true }); const [p] = scene.atk; const [e1, e2] = scene.def;
      parkAll(scene); place(scene, p, 30, R); place(scene, e1, 31, R); place(scene, e2, 30, R - 2);
      const { ev } = instrument(scene);
      // zwarcie: wrog bije gracza (cios WRECZ wiaze obu)
      scene._doAttack(e1, p, () => {}); await wait(1500);
      const engBefore = snapshot(p).eng;
      scene._selectedUnits = new Set([p.bu.id]);
      scene._issueBattleAttack(e2.bu.id, true);
      const orderAfterOther = p.playerOrder.type;
      scene._issueBattleAttack(e1.bu.id, true);
      const orderAfterEngager = p.playerOrder.type === 'attack' ? (p.playerOrder as any).targetId : p.playerOrder.type;
      // wymuszony rozkaz ataku/ruchu mimo odmowy (np. z dyspozycji sprzed zwarcia) -- wykonanie nie przesuwa i nie zmienia celu
      const evMark = ev.length;
      p.playerOrder = { type: 'attack', targetId: e2.bu.id };
      scene.roundNo++; p.acted = false; p.moveLeft = scene._movementPointsFor(p.bu); p.struckRound = -1;
      await act(scene, p);
      const afterAtk = ev.slice(evMark);
      const evMark2 = ev.length;
      p.playerOrder = { type: 'move', col: 20, row: R };
      scene.roundNo++; p.acted = false; p.moveLeft = scene._movementPointsFor(p.bu);
      await act(scene, p);
      const afterMove = ev.slice(evMark2);
      return { engBefore, orderAfterOther, orderAfterEngager, afterAtk, afterMove, pId: p.bu.id, e1Id: e1.bu.id, e2Id: e2.bu.id, pPos: [p.q, p.r] };
    }
    // S5 (D1/D2): strzelec strzela do przylegajacego (zuzywa pociski, bez zblokowania); po ataku WRECZ nie strzela, bije wrecz bez pociskow.
    case 'ranged-d1-d2': {
      const res: any = {};
      for (const kite of [false, true]) {
        const A = mkBU('atk', 'FxArcher'); const D = mkBU('def', 'FxMelee', 1000);
        const scene = makeScene([A], [D]); const [a] = scene.atk; const [d] = scene.def;
        parkAll(scene); place(scene, a, 30, R); place(scene, d, 31, R);
        if (!kite) a.rangedKite = false;
        const { ev } = instrument(scene);
        const ammo0 = a.ammoLeft;
        await turn(scene, [a]); // D1: strzal z pola przylegajacego (gdy kite wylaczony) albo kite + strzal
        const afterShoot = { ev: ev.slice(), ammo: a.ammoLeft, eng: snapshot(a).eng, dEng: snapshot(d).eng, pos: [a.q, a.r] };
        // wrog zaatakowal wrecz
        scene._moveDeployUnit(a, 30, R); // wracamy na pole przylegle (kite mogl sie cofnac)
        scene._doAttack(d, a, () => {}); await wait(1500);
        const engAfterMelee = snapshot(a).eng;
        const evMark = ev.length; const ammoMark = a.ammoLeft;
        await turn(scene, [a, d]);
        await turn(scene, [a, d]);
        const evAfter = ev.slice(evMark);
        res[kite ? 'kite' : 'nokite'] = { ammo0, afterShoot, engAfterMelee, evAfter, ammoMark, ammoEnd: a.ammoLeft, aId: a.bu.id, dId: d.bu.id };
      }
      return res;
    }
    // S6: po WYCZERPANIU pocisków strzelec bije wrecz bez zuzycia pociskow (i nie ucieka); skladu z samymi zasiegowymi dotyczy zatrzask zwarcia.
    case 'ranged-ammo-exhausted-and-latch': {
      const A = mkBU('atk', 'FxArcher'); const D = mkBU('def', 'FxArcher');
      const scene = makeScene([A], [D]); const [a] = scene.atk; const [d] = scene.def;
      parkAll(scene); place(scene, a, 30, R); place(scene, d, 31, R);
      scene._meleeLatched = false;
      scene._refreshMeleeLatch();
      const latchWithAmmoAdjacent = !!scene._meleeLatched; // strzelcy z pociskami, nikt nie zwarty: brak zwarcia
      a.ammoLeft = 0; d.ammoLeft = 0;
      scene._refreshMeleeLatch();
      const latchAfterDry = !!scene._meleeLatched; // wyczerpane pociski = jednostka liczy sie do zwarcia
      const { ev } = instrument(scene);
      for (let i = 0; i < 3; i++) await turn(scene, [a, d]);
      return { latchWithAmmoAdjacent, latchAfterDry, ev, aId: a.bu.id, dId: d.bu.id, ammoA: a.ammoLeft, ammoD: d.ammoLeft };
    }
    // S6b: zatrzask dla skladu z samymi jednostkami z zasiegiem po WZIECIU w zwarcie (zblokowanie przy pociskach).
    case 'latch-ranged-only-engaged': {
      const A = mkBU('atk', 'FxArcher'); const D = mkBU('def', 'FxArcher');
      const scene = makeScene([A], [D]); const [a] = scene.atk; const [d] = scene.def;
      parkAll(scene); place(scene, a, 30, R); place(scene, d, 31, R);
      scene._meleeLatched = false; scene._refreshMeleeLatch();
      const before = !!scene._meleeLatched;
      a.ammoLeft = 0; // atakuje wrecz (po wyczerpaniu) -> zwiera obu, mimo ze d ma pociski
      scene._doAttack(a, d, () => {}); await wait(1500);
      scene._refreshMeleeLatch();
      return { before, after: !!scene._meleeLatched, dEng: snapshot(d).eng, aEng: snapshot(a).eng, dAmmo: d.ammoLeft };
    }
    // S7: konnica lucznicza po ataku wrecz: zblokowana (nie strzela, nie kituje, nie odskakuje, bije wrecz bez pociskow). Rydwan z lukiem (B2c): wyjatek, nie wiazany (sprawdza checkMounted).
    case 'mounted-ranged-locked': {
      const res: any = {};
      for (const nm of ['FxCavArcher', 'FxChariotArcher']) {
        const A = mkBU('atk', nm); const D = mkBU('def', 'FxMelee');
        const scene = makeScene([A], [D]); const [a] = scene.atk; const [d] = scene.def;
        parkAll(scene); place(scene, a, 30, R); place(scene, d, 31, R);
        const { ev } = instrument(scene);
        scene._doAttack(d, a, () => {}); await wait(1500); // wrog bije wrecz
        const engBefore = snapshot(a).eng; const ammo0 = a.ammoLeft; const mark = ev.length;
        await turn(scene, [a, d]); await turn(scene, [a, d]);
        res[nm] = { engBefore, ammo0, ammoEnd: a.ammoLeft, ev: ev.slice(mark), aId: a.bu.id, dId: d.bu.id, mounted: !!a.mounted, ranged: !!a.rangedBase };
      }
      return res;
    }
    // S8: zalamanie W TRAKCIE marszu po ciosie -> jednostka faktycznie oddana do _fleeStep (abort 'routed'), bez dalszego marszu po kacie.
    case 'rout-mid-march-to-flee': {
      const A = mkBU('atk', 'Hastati'); const D = mkBU('def', 'FxMelee');
      const scene = makeScene([A], [D]); const [a] = scene.atk; const [d] = scene.def;
      parkAll(scene); place(scene, a, 29, R); place(scene, d, 31, R);
      scene._meleeLatched = true; d.moveLeft = 0;
      const { ev, flee } = instrument(scene);
      const fleeIn: any[] = []; const curFlee = scene._fleeStep;
      scene._fleeStep = (ru: any, done: () => void) => { fleeIn.push({ ml: ru.moveLeft, mp: scene._movementPointsFor(ru.bu), fmp: scene._fleeMovePointsFor(ru.bu) }); return curFlee(ru, done); };
      let routAt: any = null;
      let hops = 0; const oMove = scene._doMove.bind(scene);
      scene._doMove = (ru: any, c: number, r: number, done: () => void) => {
        if (ru === a && ev.some(e => e.t === 'melee')) { hops++; return oMove(ru, c, r, () => { if (hops === 1) { routAt = { ml: a.moveLeft, mp: scene._movementPointsFor(a.bu) }; a.routed = true; } done(); }); }
        return oMove(ru, c, r, done);
      };
      scene.roundNo++; a.acted = false; a.moveLeft = scene._movementPointsFor(a.bu);
      await act(scene, a);
      return { ev, flee, hops, abort: a.postStrikeAbort ?? null, aId: a.bu.id, routed: !!a.routed, fleeIn, routAt };
    }
    // S10: sprzatanie wiazan (PRUNE / ENGAGED_RESET): wiazacy odszedl poza zasieg 1 -> znika z engagedWith; gdy nikt nie przylega -> lista pusta.
    case 'engage-prune-reset': {
      const res: any = {};
      { // P: dwoch wiazacych, E1 odchodzi -> po aktywacji zostaje tylko zyjacy w zasiegu E2 (PRUNE)
        const A = mkBU('atk', 'FxMelee'); const E1 = mkBU('def', 'FxMelee'); const E2 = mkBU('def', 'FxMelee');
        const scene = makeScene([A], [E1, E2]); const [a] = scene.atk; const [e1, e2] = scene.def;
        parkAll(scene); place(scene, a, 30, R); place(scene, e1, 31, R); place(scene, e2, 29, R);
        scene._doAttack(e1, a, () => {}); await wait(1500);
        scene._doAttack(e2, a, () => {}); await wait(1500);
        const before = snapshot(a).eng;
        scene._moveDeployUnit(e1, 40, R);
        await turn(scene, [a]);
        res.prune = { before, after: snapshot(a).eng, e1Id: e1.bu.id, e2Id: e2.bu.id };
      }
      { // R: jedyny wiazacy odszedl poza zasieg -> engagedWith pusta (ENGAGED_RESET)
        const A = mkBU('atk', 'FxMelee'); const E1 = mkBU('def', 'FxMelee');
        const scene = makeScene([A], [E1]); const [a] = scene.atk; const [e1] = scene.def;
        parkAll(scene); place(scene, a, 30, R); place(scene, e1, 31, R);
        scene._doAttack(e1, a, () => {}); await wait(1500);
        const before = snapshot(a).eng;
        scene._moveDeployUnit(e1, 40, R);
        await turn(scene, [a]);
        res.reset = { before, after: snapshot(a).eng, e1Id: e1.bu.id };
      }
      return res;
    }
    // S11 (Q99, zarzut 3): rozkaz grupowy, czesc zblokowana (odmowa) i czesc wolna (przyjeta) -- przyjeta dostaje rozkaz, zblokowana nie; komunikat mowi o obu.
    case 'manual-group-order-mixed': {
      const P = mkBU('atk', 'FxMelee'); const Q = mkBU('atk', 'FxMelee'); const E1 = mkBU('def', 'FxMelee'); const E2 = mkBU('def', 'FxMelee');
      const scene = makeScene([P, Q], [E1, E2], { manual: true }); const [p, qq] = scene.atk; const [e1, e2] = scene.def;
      parkAll(scene); place(scene, p, 30, R); place(scene, qq, 26, R); place(scene, e1, 31, R); place(scene, e2, 26, R - 3);
      scene._doAttack(e1, p, () => {}); await wait(1500);
      const msgs: string[] = []; const oFb = scene._showOrderFeedback.bind(scene);
      scene._showOrderFeedback = (m: string) => { msgs.push(m); return oFb(m); };
      scene._selectedUnits = new Set([p.bu.id, qq.bu.id]);
      scene._issueBattleAttack(e2.bu.id, true);
      return { pOrder: p.playerOrder.type, qOrder: qq.playerOrder.type, qTarget: qq.playerOrder.targetId ?? null, e2Id: e2.bu.id, pId: p.bu.id, qId: qq.bu.id, msgs };
    }
    // S9: reczny, zblokowany gracz z rozkazem RUCH: nie przesuwa sie (Z5).
    // ---- R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1 (M1/M2/P1) ----
    // Mur: kolumna WALL=40, brama w rzedzie R; kafle muru w rzedach 70..80 (HP 300). Obrona na koronie = onWallWalkway.
    case 'siege-cata-no-unit-strike': case 'siege-ram-no-unit-strike': case 'siege-tower-no-unit-strike': {
      const kind = name === 'siege-cata-no-unit-strike' ? 'FxCatapult' : name === 'siege-ram-no-unit-strike' ? 'FxRam' : 'FxTower';
      const M = mkBU('atk', kind); const D = mkBU('def', 'FxMelee', 1000);
      const scene = makeScene([M], [D]); const [m] = scene.atk; const [d] = scene.def;
      // Wszystkie kafle muru wyburzone (pusta mapa HP) i brama otwarta: machina nie ma celu murowego, wiec w bazie wpada w ogolna logike walki z jednostka obok.
      scene.siegeWallCol = 40; scene.siegeGateCol = 40; scene.siegeGateRow = R; scene.gateOpen = true;
      scene.wallTileHp = new Map();
      parkAll(scene); place(scene, m, 30, R); place(scene, d, 31, R);
      const { ev } = instrument(scene);
      const hp0 = d.bu.hp;
      for (let i = 0; i < 3; i++) await turn(scene, [m, d]);
      return { kind, hpBefore: hp0, hpAfter: d.bu.hp, dmgToUnit: hp0 - d.bu.hp, meleeEvents: ev.filter(e => e.t === 'melee' && e.id === m.bu.id).length, mEng: (m.engagedWith ?? []).length, dEng: (d.engagedWith ?? []).length };
    }
    // M1: katapulta zaatakowana wrecz ginie od pierwszego ciosu; taran i wieza nie gina od pierwszego ciosu.
    case 'siege-machine-first-blow': {
      const kind = q.get('kind') ?? 'FxCatapult';
      const A = mkBU('atk', 'FxMelee', 1000); const M = mkBU('def', kind, Number(q.get('hp') ?? '1000'));
      const scene = makeScene([A], [M]); const [a] = scene.atk; const [m] = scene.def;
      scene.siegeWallCol = 40; scene.siegeGateCol = 40; scene.siegeGateRow = R; scene.gateOpen = false;
      scene.wallTileHp = new Map(Array.from({ length: 11 }, (_, i) => [70 + i, 300]));
      parkAll(scene); place(scene, a, 30, R); place(scene, m, 31, R);
      scene._doAttack(a, m, () => {}); await wait(2500);
      return { kind, hpAfter: m.bu.hp, dead: !!m.dead || m.bu.hp <= 0, aEng: (a.engagedWith ?? []).length, mEng: (m.engagedWith ?? []).length };
    }
    // M1 (kontrola): zwykla jednostka zaatakowana wrecz nie ginie od pierwszego ciosu.
    case 'siege-unit-control-first-blow': {
      const A = mkBU('atk', 'FxMelee', 1000); const D = mkBU('def', 'FxMelee', 1000);
      const scene = makeScene([A], [D]); const [a] = scene.atk; const [d] = scene.def;
      parkAll(scene); place(scene, a, 30, R); place(scene, d, 31, R);
      scene._doAttack(a, d, () => {}); await wait(2500);
      return { hpAfter: d.bu.hp, dead: !!d.dead || d.bu.hp <= 0 };
    }
    // M2: lucznik na murze (bez amunicji, walczy wrecz) NIE wiaze sie z jednostka lądową pod murem.
    case 'siege-wall-archer-not-locked': {
      const W = mkBU('def', 'FxArcher'); const A = mkBU('atk', 'FxMelee');
      const scene = makeScene([A], [W]); const [a] = scene.atk; const [w] = scene.def;
      scene.siegeWallCol = 40; scene.siegeGateCol = 40; scene.siegeGateRow = R; scene.gateOpen = false;
      scene.wallTileHp = new Map(Array.from({ length: 11 }, (_, i) => [70 + i, 300]));
      w.onWallWalkway = true; w.ammoLeft = 0;
      parkAll(scene); place(scene, w, 40, R); place(scene, a, 39, R);
      const { ev } = instrument(scene);
      for (let i = 0; i < 3; i++) await turn(scene, [w, a]);
      return { wEng: (w.engagedWith ?? []).length, aEng: (a.engagedWith ?? []).length, wallMelee: ev.filter(e => e.t === 'melee' && e.id === w.bu.id).length, aHp: a.bu.hp };
    }
    // M2 (kontrola dodatnia): gdy wrog wszedl na mur, lucznik na murze zwiera sie.
    case 'siege-wall-archer-locked-when-climbed': {
      const W = mkBU('def', 'FxArcher'); const A = mkBU('atk', 'FxMelee');
      const scene = makeScene([A], [W]); const [a] = scene.atk; const [w] = scene.def;
      scene.siegeWallCol = 40; scene.siegeGateCol = 40; scene.siegeGateRow = R; scene.gateOpen = false;
      scene.wallTileHp = new Map(Array.from({ length: 11 }, (_, i) => [70 + i, 300]));
      w.onWallWalkway = true; w.ammoLeft = 0;
      parkAll(scene); place(scene, w, 40, R); place(scene, a, 40, R - 1); a.onWallWalkway = true;
      scene._doAttack(a, w, () => {}); await wait(2500);
      return { wEng: (w.engagedWith ?? []).length, aEng: (a.engagedWith ?? []).length };
    }
    // M2: jednostka lądowa pod murem nie uderza wrecz w obrońcę na murze, dopóki brama nie jest otwarta; po otwarciu uderza.
    case 'siege-land-wall-hold-then-gate': {
      const W = mkBU('def', 'FxWall', 1000); const A = mkBU('atk', 'FxMelee', 1000);
      const scene = makeScene([A], [W]); const [a] = scene.atk; const [w] = scene.def;
      scene.siegeWallCol = 40; scene.siegeGateCol = 40; scene.siegeGateRow = R; scene.gateOpen = false;
      scene.wallTileHp = new Map(Array.from({ length: 11 }, (_, i) => [70 + i, 300]));
      w.onWallWalkway = true;
      parkAll(scene); place(scene, w, 40, R); place(scene, a, 39, R);
      const hp0 = w.bu.hp; const aQ0 = a.q, aR0 = a.r;
      // Proby ciosu atakujacego w obronce na murze = wpisy logu "FxMelee trafia/chybia ... FxWall".
      const attemptsOnWall = () => (scene.log ?? []).filter((l: string) => /^FxMelee (trafia FxWall|chybia w FxWall)/.test(l)).length;
      for (let i = 0; i < 2; i++) await turn(scene, [a, w]);
      const hpBeforeGate = w.bu.hp;
      const attemptsBeforeGate = attemptsOnWall();
      const standsUnderWall = a.q === aQ0 && a.r === aR0;
      scene.gateOpen = true;
      for (let i = 0; i < 4; i++) await turn(scene, [a, w]);
      const attemptsAfterGate = attemptsOnWall() - attemptsBeforeGate;
      return { hp0, hpBeforeGate, hpAfterGate: w.bu.hp, standsUnderWall, attemptsBeforeGate, attemptsAfterGate };
    }
    // M2 (kontrola zwarcia): lucznik na murze z zapasem bije z dystansu; to nie jest zwarcie.
    // P1: obronca w bitwie o mury nie zuzywa amunicji; kontrola bez murow zuzywa.
    case 'siege-def-ammo-walls': case 'siege-def-ammo-nowalls': {
      const W = mkBU('def', 'FxArcher'); const T = mkBU('atk', 'FxMelee');
      const scene = makeScene([T], [W]); const [t] = scene.atk; const [w] = scene.def;
      if (name === 'siege-def-ammo-walls') {
        scene.siegeWallCol = 40; scene.siegeGateCol = 40; scene.siegeGateRow = R; scene.gateOpen = false;
        scene.wallTileHp = new Map(Array.from({ length: 11 }, (_, i) => [70 + i, 300]));
      }
      parkAll(scene); place(scene, w, 45, R); place(scene, t, 41, R);
      w.ammoLeft = 3;
      scene._doRangedAttack(w, t, () => {}, 1); await wait(1500);
      scene._doRangedAttack(w, t, () => {}, 1); await wait(1500);
      return { ammoAfterTwoShots: w.ammoLeft };
    }
    case 'siege-atk-ammo-wall': {
      // P1 (kontrola sondy): atakujacy lucznik przy murze oblezniczym NIE ma nieograniczonej amunicji (zuzywa pociski jak zwykle).
      const A = mkBU('atk', 'FxArcher'); const D = mkBU('def', 'FxMelee');
      const scene = makeScene([A], [D]); const [a] = scene.atk; const [d] = scene.def;
      scene.siegeWallCol = 40; scene.siegeGateCol = 40; scene.siegeGateRow = R; scene.gateOpen = false;
      scene.wallTileHp = new Map(Array.from({ length: 11 }, (_, i) => [70 + i, 300]));
      parkAll(scene); place(scene, a, 37, R); place(scene, d, 38, R);
      a.ammoLeft = 3;
      scene._doRangedAttack(a, d, () => {}, 1); await wait(1500);
      scene._doRangedAttack(a, d, () => {}, 1); await wait(1500);
      return { ammoAfterTwoShots: a.ammoLeft };
    }
    // R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1: piechota atakujacego zamrozona pod murem (M2, brama zamknieta),
    // lucznicy atakujacego (steady) za nia maja wyjsc na pozycje strzalu i strzelac -- nie stoja w miejscu.
    case 'siege-archers-advance-frozen': {
      const F = [mkBU('atk', 'FxMelee', 1000), mkBU('atk', 'FxMelee', 1000), mkBU('atk', 'FxMelee', 1000)];
      const X = [mkBU('atk', 'FxArcher'), mkBU('atk', 'FxArcher'), mkBU('atk', 'FxArcher')];
      const W = mkBU('def', 'FxArcher');
      const scene = makeScene([...F, ...X], [W]); const [f1, f2, f3] = scene.atk.slice(0, 3); const [x1, x2, x3] = scene.atk.slice(3); const [w] = scene.def;
      for (const x of [x1, x2, x3]) x.unitDoctrine = 'steady';
      scene.siegeWallCol = 40; scene.siegeGateCol = 40; scene.siegeGateRow = R; scene.gateOpen = false;
      scene.wallTileHp = new Map(Array.from({ length: 11 }, (_, i) => [70 + i, 300]));
      w.onWallWalkway = true; w.ammoLeft = 30;
      parkAll(scene);
      const FZ = Number(q.get('fz') ?? '38'); const AC = Number(q.get('ac') ?? '30');
      // jedna piechota pod murem na linii strzelcow (pozostale daleko, nie blokuja); strzelcy wokol niej
      place(scene, f1, FZ, R); place(scene, f2, FZ, R - 6); place(scene, f3, FZ, R + 6);
      place(scene, x1, AC, R - 1); place(scene, x2, AC, R + 1); place(scene, x3, AC, R - 2);
      place(scene, w, 40, R);
      const { ev } = instrument(scene);
      const archerIds = new Set([x1, x2, x3].map(x => x.bu.id));
      for (let i = 0; i < 8; i++) await turn(scene, [...scene.atk, ...scene.def]);
      const shots = ev.filter(e => e.t === 'ranged' && archerIds.has(e.id)).length;
      const ne = scene._nearestEnemy(x1);
      const dbg = { step: scene._bestForwardStep(x1, ne), stay36: scene._rangedFiringStepStaysBehindMelee(x1, 36), stay37: scene._rangedFiringStepStaysBehindMelee(x1, 37), moveLeft: x1.moveLeft, dead: !!x1.dead, routed: !!x1.routed, ne: ne ? [ne.q, ne.r] : null, siegeRestrFront: scene._siegeApproachRestricted(f1), log: (scene.log ?? []).slice(-6) };
      return { dbg, range: x1.range ?? x1.bu.range, archerCols: [x1, x2, x3].map(x => x.q), archerShots: shots, frontCols: [f1, f2, f3].map(f => f.q), wallDefHp: w.bu.hp };
    }
    // R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1 (kontrola galezi "niezamrozona linia"): jedna piechota atakujacego
    // jest pod murem bez zablokowania (onWallWalkway) na wierszu lucznikow; lucznicy nie maja wyjsc PRZED nia (postep kolumn <= jej kolumny).
    case 'siege-archers-mixed': {
      const F = [mkBU('atk', 'FxMelee', 1000), mkBU('atk', 'FxMelee', 1000)];
      const X = [mkBU('atk', 'FxArcher'), mkBU('atk', 'FxArcher')];
      const W = mkBU('def', 'FxArcher');
      const scene = makeScene([...F, ...X], [W]); const [f1, f2] = scene.atk.slice(0, 2); const [x1, x2] = scene.atk.slice(2); const [w] = scene.def;
      for (const x of [x1, x2]) x.unitDoctrine = 'steady';
      scene.siegeWallCol = 40; scene.siegeGateCol = 40; scene.siegeGateRow = R; scene.gateOpen = false;
      scene.wallTileHp = new Map(Array.from({ length: 11 }, (_, i) => [70 + i, 300]));
      w.onWallWalkway = true; w.ammoLeft = 30;
      parkAll(scene);
      const FL = Number(q.get('fl') ?? '33'), AX = Number(q.get('ax') ?? '28'), TURNS = Number(q.get('turns') ?? '8');
      place(scene, f1, FL, R - 1); f1.onWallWalkway = true; // niezamrozona linia na wierszu lucznikow
      place(scene, f2, 38, R + 6);
      place(scene, x1, AX, R - 1); place(scene, x2, AX, R + 1);
      place(scene, w, 40, R);
      const { ev } = instrument(scene);
      let maxExcess = -999; const cols: number[] = [];
      // static=1: niezamrozona linia (f1) nie aktywuje sie -- stoi na wierszu lucznikow (kontrola straznika, nie wyscig predkosci).
      const ORDER = q.get('static') ? [...scene.atk.slice(1), ...scene.def] : [...scene.atk, ...scene.def];
      for (let i = 0; i < TURNS; i++) {
        await turn(scene, ORDER);
        maxExcess = Math.max(maxExcess, x1.q - f1.q); cols.push(x1.q);
      }
      const shots = ev.filter(e => e.t === 'ranged' && (e.id === x1.bu.id || e.id === x2.bu.id)).length;
      return { maxExcess, x1Cols: cols, archerShots: shots, lineCol: f1.q, archerCols: [x1, x2].map(x => x.q) };
    }
    // Pelna bitwa (do konca lub 150 rund) na tym samym ustawieniu co sonda: zwyciezca i stan obroncow na koncu.
    case 'siege-full': {
      const F = [mkBU('atk', 'FxMelee', 1000), mkBU('atk', 'FxMelee', 1000), mkBU('atk', 'FxMelee', 1000)];
      const X = [mkBU('atk', 'FxArcher'), mkBU('atk', 'FxArcher'), mkBU('atk', 'FxArcher')];
      const W = mkBU('def', 'FxArcher');
      const scene = makeScene([...F, ...X], [W]); const [f1, f2, f3] = scene.atk.slice(0, 3); const [x1, x2, x3] = scene.atk.slice(3); const [w] = scene.def;
      for (const x of [x1, x2, x3]) x.unitDoctrine = 'steady';
      scene.siegeWallCol = 40; scene.siegeGateCol = 40; scene.siegeGateRow = R; scene.gateOpen = false;
      scene.wallTileHp = new Map(Array.from({ length: 11 }, (_, i) => [70 + i, 300]));
      w.onWallWalkway = true; w.ammoLeft = 30;
      parkAll(scene);
      const FZ = Number(q.get('fz') ?? '36'); const AC = Number(q.get('ac') ?? '28');
      place(scene, f1, FZ, R); place(scene, f2, FZ, R - 6); place(scene, f3, FZ, R + 6);
      place(scene, x1, AC, R - 1); place(scene, x2, AC, R + 1); place(scene, x3, AC, R - 2);
      place(scene, w, 40, R);
      const { ev } = instrument(scene);
      const archerIds = new Set([x1, x2, x3].map(x => x.bu.id));
      const maxRounds = Number(q.get('rounds') ?? '150');
      while (!scene.finished && scene.roundNo < maxRounds) {
        await turn(scene, [...scene.atk, ...scene.def]);
        scene._checkEnd?.();
      }
      const defOut = scene.def.filter((u: any) => u.dead || u.bu.hp <= 0 || u.routed || u.fadingOut || u.removed).length;
      const defAlive = scene.def.length - defOut;
      return { finished: !!scene.finished, rounds: scene.roundNo, winner: scene._endWinner ?? null, defAlive, atkAlive: scene.atk.filter((u: any) => !u.dead && !u.routed && u.bu.hp > 0).length,
        archerShots: ev.filter(e => e.t === 'ranged' && archerIds.has(e.id)).length, archerCols: [x1, x2, x3].map(x => x.q), frontCols: [f1, f2, f3].map(f => f.q) };
    }
    default: throw new Error('nieznany scenariusz ' + name);
  }
}

async function runBattle(): Promise<any> {
  const parse = (s: string) => s.split(',').filter(Boolean).map(p => { const [u, c] = p.split(':'); return { unitTypeId: u, count: Number(c) }; });
  (PRESETS as any).maly = { label: 'engagement-lock', teren: q.get('teren') ?? 'Rownina', attacker: parse(q.get('atk') ?? 'Wojownik tyrreński:6'), defender: parse(q.get('def') ?? 'Wojownik tyrreński:6') };
  const armies = buildTestArmies(units, 'maly');
  const scene: any = new BattleScene({ attacker: armies.attacker, defender: armies.defender, teren: armies.teren, data: { units, counters, terrainCombat, cywilizacje: [] }, attackerCivLabel: 'Rzym', defenderCivLabel: 'Grecja', attackerDifficultyCombatMult: 1.05, defenderDifficultyCombatMult: 1.05 } as any);
  scene._combatRng = rng(seed ^ 0x9e3779b9);
  scene.renderer.setPixelRatio(0.1); scene.renderer.render = () => {};
  const V: string[] = [];
  const stat: Record<string, any> = { lockedStrikes: 0, lockedMovesAttempted: 0, moves: 0, melee: 0, ranged: 0, romanHops: 0, latchRound: -1, rangedWhileEngaged: 0, strikesOnNonFirst: 0, postStrikeMoveNonExempt: 0, wrongTarget: 0,
    // konnica zwarciowa (Q108=B): ciosy, zwiazania przez wroga (ma byc 0) i ruchy po ciosie wrecz (ma byc > 0 przy zmianie)
    cavStrikes: 0, cavBound: 0, cavHops: 0, ctrlBound: 0, chariotBound: 0, chariotStrikes: 0, chariotHops: 0,
    // B3 (salwa hybryd): niezmienniki liczone na zdarzeniach silnika; stan kazdej jednostki hybrydowej.
    salvos: 0, salvoLog: [] as any[], hybSalvoUnits: 0, hybMeleeUnits: 0, hybEngagedNoSalvo: 0, hybNonAdj: 0, hybShotNoSpend: 0, hybMeleeBeforeSalvoRound: 0, salvoUnfollowed: 0 };
  const exemptNames = new Set(['hastati', 'evocati', 'triari']);
  // Hybrydy (Q83=A): Hastati, Evocati, Wojownik germanski, Thorakites, Gaesatae, Druznik (po nazwie, bez diakrytyki).
  const normN = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const HYB = new Set(['hastati', 'evocati', 'wojownik germanski', 'thorakites', 'gaesatae', 'druznik']);
  const isHyb = (u: any): boolean => HYB.has(normN(String(u.bu.stats?.['Jednostka'] ?? u.bu.nazwa ?? '')));
  const hexD = (a: any, b: any): number => { const dq = a.q - b.q, dr = a.r - b.r, ds = -dq - dr; return (Math.abs(dq) + Math.abs(dr) + Math.abs(ds)) / 2; };
  const pendingSalvo = new Map<string, number>(); // id -> runda salwy, dopoki nie nastapi cios wrecz tej jednostki
  const salvoIds = new Set<string>();
  const hybMeleeIds = new Set<string>();
  // R-WEB-BATTLE-CAVALRY-MELEE-HIT-AND-RUN-EXCEPTION-Q1 (Q108=B): konnica zwarciowa (bez ataku dystansowego, nie rydwan) to wyjatek
  // jak Rzymianie: nie jest wiazana przez wroga i po ciosie wrecz moze odskoczyc. Lista NIEZALEZNA od kodu gry (nazwy z units.json):
  // Konnica, Jezdziec chinski, Konnica lancowa asyryjska. Konnica strzelecka (Konnica lucznicza, Jezdziec z oszczepami) i rydwany poza lista.
  const CAV_MELEE = new Set(['konnica', 'jezdziec chinski', 'konnica lancowa asyryjska']);
  const isCav = (u: any): boolean => CAV_MELEE.has(normN(String(u.bu.stats?.['Jednostka'] ?? u.bu.nazwa ?? '')));
  // kontrola (poza wyjatkiem): konnica strzelecka i rydwany NADAL wiaza sie w zwarciu (ctrlBound > 0 w sumie)
  const CTRL_BOUND = new Set(['konnica lucznicza asyryjska', 'jezdziec z oszczepami']);
  // B2c (R-WEB-BATTLE-CHARIOT-HIT-AND-RUN-EXCEPTION-Q1, 2026-12-10): wszystkie rydwany (nazwa zaczyna sie od "rydwan") sa w wyjatku.
  const isChariot = (u: any): boolean => normN(String(u.bu.stats?.['Jednostka'] ?? u.bu.nazwa ?? '')).startsWith('rydwan');
  const isCtrl = (u: any): boolean => CTRL_BOUND.has(normN(String(u.bu.stats?.['Jednostka'] ?? u.bu.nazwa ?? '')));
  const isExempt = (u: any) => exemptNames.has(String(u.bu.stats?.['Jednostka'] ?? '').toLowerCase()) || isCav(u) || isChariot(u);
  const adjEng = (u: any) => scene._liveEngagers(u).filter((e: any) => scene._canStrikeTargetFrom(u, u.q, u.r, e));
  const oMove = scene._doMove.bind(scene);
  scene._doMove = (ru: any, c: number, r: number, done: () => void) => {
    if (!scene._autoBatchPlanning) {
      stat.moves++;
      if (!ru.routed && adjEng(ru).length > 0) { stat.lockedMovesAttempted++; V.push(`ruch zblokowanej ${ru.bu.id} r${scene.roundNo}`); }
      if (!ru.routed && ru.struckRound === scene.roundNo && ru.struckMelee && !isExempt(ru)) { stat.postStrikeMoveNonExempt++; V.push(`ruch po ciosie wrecz nie-wyjatku ${ru.bu.id} r${scene.roundNo}`); }
      if (!ru.routed && ru.struckRound === scene.roundNo && ru.struckMelee && isExempt(ru)) stat.romanHops++;
      if (!ru.routed && ru.struckRound === scene.roundNo && ru.struckMelee && isCav(ru)) stat.cavHops++;
      if (!ru.routed && ru.struckRound === scene.roundNo && ru.struckMelee && isChariot(ru)) stat.chariotHops++;
    }
    return oMove(ru, c, r, done);
  };
  const oMelee = scene._doMeleeAttack.bind(scene);
  scene._doMeleeAttack = (a: any, d: any, done: () => void) => {
    if (!scene._autoBatchPlanning) {
      stat.melee++;
      if (isCav(a)) stat.cavStrikes++;
      if (isChariot(a)) stat.chariotStrikes++;
      // atak zblokowanej jednostki idzie w pierwszego wiazacego w zasiegu (Q100); porownanie z ZYWYM stanem tuz przed ciosem (engagedWith juz zawiera d)
      const eng = (a.engagedWith ?? []).filter((e: any) => !e.dead && !e.fadingOut && !e.removed && !e.routed && scene._canStrikeTargetFrom(a, a.q, a.r, e));
      if (eng.length > 1 && eng[0] !== d) { stat.wrongTarget++; V.push(`cel nie jest pierwszym wiazacym ${a.bu.id}->${d.bu.id} (pierwszy ${eng[0].bu.id})`); }
      if (eng.length > 0) stat.lockedStrikes++;
      if (isHyb(a)) {
        hybMeleeIds.add(a.bu.id);
        const pr = pendingSalvo.get(a.bu.id);
        if (pr !== undefined) { pendingSalvo.delete(a.bu.id); if (pr !== scene.roundNo) { stat.hybMeleeBeforeSalvoRound++; V.push(`cios wrecz ${a.bu.id} w innej rundzie niz salwa (r${pr}->r${scene.roundNo})`); } }
      }
    }
    return oMelee(a, d, done);
  };
  // Zwarcie hybrydy bez zywych wiazacych = pierwsze wejscie w walke wrecz; musi byc poprzedzone salwa (zapas > 0 -> naruszenie).
  const oEngage = scene._engageMelee.bind(scene);
  scene._engageMelee = (a: any, d: any) => {
    if (!scene._autoBatchPlanning && isHyb(a) && scene._liveEngagers(a).length === 0) {
      if (a.ammoLeft > 0) { stat.hybEngagedNoSalvo++; V.push(`hybryda ${a.bu.id} zwiera sie wrecz bez salwy (zapas ${a.ammoLeft})`); }
      if (hexD(a, d) > 1) { stat.hybNonAdj++; V.push(`hybryda ${a.bu.id} zwiera sie z odleglosci ${hexD(a, d)}`); }
    }
    const res = oEngage(a, d);
    // konnica zwarciowa nie moze byc wiazana przez wroga (wyjatek Q108=B): zywy wiazacy = naruszenie
    if (!scene._autoBatchPlanning) for (const x of [a, d]) {
      if (isCav(x) && scene._liveEngagers(x).length > 0) { stat.cavBound++; V.push(`konnica zwiazana ${x.bu.id}`); }
      if (isCtrl(x) && scene._liveEngagers(x).length > 0) stat.ctrlBound++;
      if (isChariot(x) && scene._liveEngagers(x).length > 0) { stat.chariotBound++; V.push(`rydwan zwiazany ${x.bu.id}`); }
    }
    return res;
  };
  const oRanged = scene._doRangedAttack.bind(scene);
  scene._doRangedAttack = (a: any, d: any, done: () => void, spend?: number) => {
    if (!scene._autoBatchPlanning) {
      stat.ranged++;
      if (adjEng(a).length > 0) { stat.rangedWhileEngaged++; V.push(`strzal zblokowanego ${a.bu.id}`); }
      if (isHyb(a)) {
        if (spend === undefined) { stat.hybShotNoSpend++; V.push(`hybryda ${a.bu.id} strzela pojedynczo poza salwa`); }
        else {
          stat.salvos++; salvoIds.add(a.bu.id);
          const dist = hexD(a, d);
          const name = normN(String(a.bu.stats?.['Jednostka'] ?? a.bu.nazwa ?? ''));
          stat.salvoLog.push({ name, ammo: a.ammoLeft, spend, dist, round: scene.roundNo });
          if (dist > 1) { stat.hybNonAdj++; V.push(`salwa hybrydy ${a.bu.id} z odleglosci ${dist}`); }
          if (spend !== a.ammoLeft) { V.push(`salwa ${a.bu.id} nie zuzywa calej amunicji (${spend}/${a.ammoLeft})`); }
          pendingSalvo.set(a.bu.id, scene.roundNo);
        }
      }
    }
    if (spend !== undefined && isHyb(a)) {
      // salwa bez ciosu (np. cel zginal) nie jest naruszeniem: kasuj oczekiwanie przy zakonczeniu salwy bez zywego celu
      const dn = done; const dd = d;
      done = () => { if (dd.dead || dd.fadingOut || dd.removed) pendingSalvo.delete(a.bu.id); dn(); };
    }
    return oRanged(a, d, done, spend);
  };
  scene.play(() => {});
  scene._setSpeedIdx(9, { clamp: true });
  scene._manualMode && scene._toggleManualMode();
  const t0 = Date.now(); const MAX = Number(q.get('max') ?? '300000');
  while (!scene.finished && Date.now() - t0 < MAX) {
    await wait(500);
    if (stat.latchRound < 0 && scene._meleeLatched) stat.latchRound = scene.roundNo;
  }
  const a = (u: any) => !u.dead && !u.removed && u.bu.hp > 0;
  // Salwa bez nastepnego ciosu wrecz tej samej jednostki (zywej na koniec) = naruszenie "cios po salwie w tej samej turze".
  const unf = [...pendingSalvo.keys()].filter(id => { const u = [...scene.atk, ...scene.def].find((x: any) => x.bu.id === id); return !!u && a(u); });
  stat.salvoUnfollowed = unf.length;
  if (unf.length) V.push(`salwa bez ciosu wrecz (zywe): ${unf.join(',')}`);
  stat.hybSalvoUnits = salvoIds.size; stat.hybMeleeUnits = hybMeleeIds.size;
  return { stat, V: V.slice(0, 25), violations: V.length, rounds: scene.roundNo, finished: !!scene.finished, alive: { atk: scene.atk.filter(a).length, def: scene.def.filter(a).length }, latchEnd: !!scene._meleeLatched, ms: Date.now() - t0 };
}

(async () => {
  try {
    out.result = q.get('mode') === 'battle' ? await runBattle() : await runScenario(sc);
  } catch (e: any) { out.error = String(e?.stack ?? e); }
  out.done = true;
})();
(window as any).__fxReady = true;
