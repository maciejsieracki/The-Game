// R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 3 operatora, POMIAR, zero zmian gry):
// prawdziwa bitwa 3D w Chromium. Rejestruje (a) KAZDY krok kazdej jednostki (hook na _doMove),
// (b) KAZDY plan fali AUTO kazdej jednostki (hook na _launchAutoBatchResolution), takze STOJACYCH,
// (c) PRZYCZYNE KROKU kazdego wywolania _advanceStep (liczniki wynikow helperow planera:
//     lineCap / compact / path / toward / canAtk / laCap / paceCap / doMove) -- odpowiedz na pytanie,
//     KTORA galaz zatrzymuje zwyciezce stojacego przy zywych rozbitych wrogach.
// Query: ?atk=Wojownik:14 &def=Wojownik:14 &seed=N &teren=Rownina (teren = ZIARNO ukladu pola: 'bf:'+teren)
//        &tiles=las|wzgorza  (harness: srodkowy pas pola, kafle Rownina -> Las / Wzgorza)
//        &mode=skip|watch
//        &force=Nazwa &forceRound=N  (rozbicie 1 zywej jednostki o tej nazwie od tury N przez _startRout, obie strony)
//        &mut=fullflee  (MUTACJA KONTROLNA DANYCH: combat-params ucieczka.mnoznik_ruchu 0,5 -> 1,0 w czasie
//                        wykonania, na tym samym obiekcie JSON, ktory czyta gra; plik gry nietkniety)
import { BattleScene } from '../src/battle/battleScene.ts';
import { buildTestArmies, PRESETS } from '../src/battle/testBattle.ts';
import units from '../data/units.json';
import counters from '../data/counters.json';
import terrainCombat from '../data/terrain-combat.json';
import combatParams from '../data/combat-params.json';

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

const api: any = { ready: true, done: false, result: null as any, moves: [] as any[], plans: [] as any[], adv: [] as any[],
  forced: null as any, tiles: null as any, mnoznik: null as any, tilesOverride: null as any };
(window as any).__e2e = api;
(window as any).__scene = scene;

// MUTACJA KONTROLNA (dane): ta sama wartosc, ktora gra czyta przy kazdym wywolaniu _fleeMovePointsFor.
if (q.get('mut') === 'fullflee') {
  (combatParams as any).ucieczka.mnoznik_ruchu = 1.0;
}

// NADPISANIE KAFLI (tylko harness): srodkowy pas pola (poza 20% kolumn po bokach) Rownina -> Las / Wzgorza.
const tilesMode = q.get('tiles');
if (tilesMode && scene.terrainMap?.tiles) {
  const T = scene.terrainMap;
  const to = tilesMode === 'las' ? 1 : tilesMode === 'wzgorza' ? 2 : null;
  // r4: rzeka/brod (tylko harness). 'brod' = 3 kolumny srodkowe w calosci Brod (4: przejsciowy, drogi koszt);
  // 'rzeka' = srodkowa kolumna Rzeka (3: nieprzechodnia) z brodami co 5. wiersz (wiersz%5==2).
  if (tilesMode === 'brod' || tilesMode === 'rzeka') {
    const mid = Math.floor(T.cols / 2);
    let n = 0;
    for (let r = 0; r < T.rows; r++) {
      if (tilesMode === 'brod') {
        for (let c = mid - 1; c <= mid + 1; c++) { T.tiles[r * T.cols + c] = 4; n++; }
      } else {
        T.tiles[r * T.cols + mid] = (r % 5 === 2) ? 4 : 3; n++;
      }
    }
    api.tilesOverride = { mode: tilesMode, changed: n, mid };
  }
  if (to !== null) {
    const margin = Math.floor(T.cols * 0.2);
    let n = 0;
    for (let r = 0; r < T.rows; r++) {
      for (let c = margin; c < T.cols - margin; c++) {
        const i = r * T.cols + c;
        if (T.tiles[i] === 0) { T.tiles[i] = to; n++; }
      }
    }
    api.tilesOverride = { mode: tilesMode, changed: n, margin };
  }
}

const tid = new WeakMap<object, number>();
let nextTid = 1;
const idOf = (ru: any): string => { if (!tid.has(ru)) tid.set(ru, nextTid++); return `${ru.side}#${tid.get(ru)}`; };

// Biezacy licznik wynikow helperow planera (ustawiany wewnatrz _advanceStep, null poza nim).
let trace: Record<string, number> | null = null;
const bump = (k: string): void => { if (trace) trace[k] = (trace[k] ?? 0) + 1; };
const lastAdvByKey = new Map<string, any>();

{
  const origMove = scene._doMove.bind(scene);
  scene._doMove = (ru: any, col: number, row: number, done: () => void) => {
    bump('doMove');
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

// Przyczyny: wrappery CZYSTO ODCZYTOWE wzgledem wyniku (zwracaja to, co zwrocil oryginal).
{
  const wrap = (name: string, f: (orig: any, args: any[]) => any): void => {
    const orig = scene[name].bind(scene);
    scene[name] = (...args: any[]) => f(orig, args);
  };
  wrap('_lineAdvanceWithinCap', (o, a) => { const r = o(...a); bump(`lineCap:${r}`); return r; });
  wrap('_compactAttackAllowsStep', (o, a) => { const r = o(...a); bump(`compact:${r}`); return r; });
  wrap('_firstStepAlongPathToAttack', (o, a) => { const r = o(...a); bump(`path:${r ? 'step' : 'none'}`); return r; });
  wrap('_stepToward', (o, a) => { const r = o(...a); bump(`toward:${r ? 'step' : 'none'}`); return r; });
  wrap('_canAttackFrom', (o, a) => { const r = o(...a); bump(`canAtk:${r}`); return r; });
  wrap('_lineAdvanceCap', (o, a) => { const r = o(...a); bump(`laCap:${Number.isFinite(r) ? 'fin' : 'inf'}`); return r; });
  wrap('_paceCapFor', (o, a) => { const r = o(...a); bump(`paceCap:${Number.isFinite(r) ? 'fin' : 'inf'}`); return r; });
}
// Jedna aktywacja jednostki (_activateUnit) = jeden slad: doktryna, galaz, helpery planera.
// Klucz po bu.id (stabilny miedzy klonami planowania i zywa jednostka).
{
  const origAct = scene._activateUnit.bind(scene);
  scene._activateUnit = (ru: any, done: () => void) => {
    const prev = trace;
    trace = {};
    try {
      bump('act');
      origAct(ru, done);
    } finally {
      const t = trace;
      lastAdvByKey.set(`${scene.roundNo}|${ru.bu.id}`, { trace: t, moved: !!(t && t.doMove) });
      trace = prev;
    }
  };
}
{
  const wrapDoct = (name: string): void => {
    const orig = scene[name].bind(scene);
    scene[name] = (ru: any, ...rest: any[]) => {
      bump(`doct:${scene._effectiveMetaForUnit(ru).doctrine}${ru.side}`);
      return orig(ru, ...rest);
    };
  };
  wrapDoct('_executeGroupDoctrineStep');
  const origNear = scene._advanceStep.bind(scene);
  scene._advanceStep = (ru: any, done: () => void) => { bump('advStep'); return origNear(ru, done); };
}

// Intencja planera (przed arbitrazem fali): rodzaj, liczba krokow, PIERWSZY krok i kto zajmuje to pole
// w chwili poczatku fali (occByKey czytane przy planowaniu = stan poczatku fali). Odroznia blokade
// wejscia (zajete pole) od kapu arbitrazu (cap 0 przez wyzszy priorytet) przy stojacym zwyciezcy.
const intentByKey = new Map<string, any>();
{
  const origSnap = scene._snapshotAutoBatchIntents.bind(scene);
  scene._snapshotAutoBatchIntents = (side: any, units: any[], rl?: any) => {
    const out = origSnap(side, units, rl);
    for (const it of out) {
      const src = scene._findUnitById(it.unitId);
      const first = it.steps && it.steps.length > 0 ? it.steps[0] : null;
      const occ = first ? scene.occByKey?.get?.(`${first.col},${first.row}`) : null;
      intentByKey.set(`${scene.roundNo}|${it.unitId}`, {
        kind: it.kind, steps: (it.steps || []).length, targetId: it.targetId ?? null,
        first: first ? [first.col, first.row] : null,
        firstOcc: occ ? { side: occ.side, routed: !!occ.routed, dead: !!occ.dead, nazwa: occ.bu?.nazwa } : null,
        firstOccIsSrc: occ ? occ === src : null,
      });
    }
    return out;
  };
}
// Plan kazdej jednostki w kazdej fali AUTO (takze STOJACYCH). Odczyty wylacznie czytajace stan.
{
  const origLaunch = scene._launchAutoBatchResolution.bind(scene);
  scene._launchAutoBatchResolution = (res: any, token: number) => {
    const ru = scene._findUnitById(res.unitId);
    if (ru && (scene.atk.includes(ru) || scene.def.includes(ru))) {
      const enemies = (ru.side === 'atk' ? scene.def : scene.atk).filter((e: any) => !e.dead && !e.fadingOut && !e.removed && !e.routed);
      const dists: number[] = enemies.map((e: any) => Math.abs(e.q - ru.q) + Math.abs(e.r - ru.r));
      const contactNow = !!scene._meleeContactNow();
      const latched = !!scene._meleeLatched;
      let openDir = 'brak';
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
      const act = lastAdvByKey.get(`${scene.roundNo}|${ru.bu.id}`);
      api.plans.push({
        round: scene.roundNo, id: idOf(ru), nazwa: ru.bu.nazwa, side: ru.side, routed: !!ru.routed,
        q: ru.q, r: ru.r, moveLeft: ru.moveLeft, normal: scene._movementPointsFor(ru.bu),
        kind: res.kind, planned: res.steps.length, blocked: !!res.blocked, targetId: res.targetId ?? null,
        adjEnemies: dists.filter(d => d === 1).length, dmin: dists.length ? Math.min(...dists) : -1,
        meleeLatched: latched, contactNow, openDir,
        routedEnemies: routedEnemies.length, dminRouted: dRouted.length ? Math.min(...dRouted) : -1,
        paceCapPossible: !latched && !contactNow && scene.siegeWallCol < 0 && scene._effectiveMetaForUnit(ru).doctrine === 'steady',
        doctrine: scene._effectiveMetaForUnit(ru).doctrine, mounted: !!ru.mounted, ranged: !!ru.primaryRanged,
        advTrace: act ? act.trace : null, advMoved: act ? act.moved : null,
        intent: intentByKey.get(`${scene.roundNo}|${ru.bu.id}`) ?? null,
        claim: (() => {
          // Kto w TEJ fali zaakceptowal pole pierwszego kroku tego planu (zajete przez inna jednostke -> blokada rezerwacji).
          const it = intentByKey.get(`${scene.roundNo}|${ru.bu.id}`);
          if (!it || !it.first) return null;
          const [fc, fr] = it.first;
          for (const w of (scene._autoBatchResolutions || [])) {
            if (w.unitId === ru.bu.id || !w.steps) continue;
            const at = w.steps.findIndex((s: any) => s.col === fc && s.row === fr);
            if (at >= 0) {
              const cu = scene._findUnitById(w.unitId);
              return { nazwa: cu?.bu?.nazwa ?? null, side: cu?.side ?? null, routed: !!cu?.routed, kind: w.kind, atStep: at };
            }
          }
          return null;
        })(),
      });
    }
    return origLaunch(res, token);
  };
}

function forceRout(): void {
  const name = q.get('force');
  if (!name || api.forced || !scene.started || scene.roundNo < Number(q.get('forceRound') ?? '2')) return;
  const fs0 = q.get('forceSide');
  const pool = fs0 === 'def' ? scene.def : fs0 === 'atk' ? scene.atk : [...scene.atk, ...scene.def];
  const ru = pool.find((u: any) => !u.dead && !u.fadingOut && !u.removed && !u.routed && u.bu.nazwa === name);
  if (!ru) return;
  scene._startRout(ru);
  api.forced = { side: ru.side, nazwa: name, round: scene.roundNo };
}

function finish(): void {
  const hist: Record<string, number> = {};
  const tiles = scene.terrainMap?.tiles;
  if (tiles) for (const v of tiles as Uint8Array) hist[v] = (hist[v] ?? 0) + 1;
  api.tiles = hist;
  api.mnoznik = (combatParams as any).ucieczka.mnoznik_ruchu;
  api.result = { round: scene.roundNo, winner: scene._endWinner, moves: api.moves, plans: api.plans, adv: api.adv,
    forced: api.forced, tiles: hist, mnoznik: api.mnoznik, tilesOverride: api.tilesOverride, manualInfo: api.manual ?? null, snaps };
  api.done = true;
}
// r4: migawka pozycji WSZYSTKICH zywych jednostek na poczatku kazdej rundy (takze stojacych) -- do parowania uciekinier/najblizszy zwyciezca.
// Hak na _beginTurn: migawka PRZED wywolaniem oryginalu (klucz = roundNo+1), czyli stan konca poprzedniej rundy = poczatek nowej.
const snaps: Record<number, any[]> = {};
{
  const origBegin = scene._beginTurn.bind(scene);
  scene._beginTurn = () => {
    if (!scene.finished && !scene._battleAwaitingOrders) {
      const al = (u: any) => !u.dead && !u.fadingOut && !u.removed;
      snaps[scene.roundNo + 1] = [...scene.atk, ...scene.def].filter(al).map((u: any) => ({ id: idOf(u), nazwa: u.bu.nazwa, side: u.side, routed: !!u.routed, q: u.q, r: u.r, mounted: !!u.mounted }));
    }
    return origBegin();
  };
}
function loop(): void {
  forceRout();
  if (scene.finished) { finish(); return; }
  requestAnimationFrame(loop);
}
scene.play(() => {});
scene._setSpeedIdx(9, { clamp: true });
// r4: ?manual=1 -- TRYB RECZNY z poleceniami gracza: kazda jednostka atk dostaje rozkaz attackMove przez pole na wiersz obrony
// (jak battle-sideways-entry); na poczatku kazdej tury, gdy scena czeka na rozkazy, rozkazy sa ponawiane i tura startuje (SPACE).
const alive0 = (u: any) => !u.dead && !u.fadingOut && !u.removed;
if (mode === 'manual') {
  const far = Math.max(...scene.def.map((u: any) => u.q));
  for (const u of scene.atk) u.playerOrder = { type: 'attackMove', col: far, row: u.r };
  api.manual = { orders: scene.atk.length, far, kicks: 0 };
  setInterval(() => {
    if (scene.finished) return;
    // Gracz w trybie recznym wydaje rozkaz KAZDEJ wolnej jednostce w KAZDEJ chwili (r4: wczesniej rozkazy tylko przy starcie tury => jednostki
    // po skonczonym rozkazie stały, co zaburzalo pomiar 'zwyciezca stoi').
    // Gracz goni uciekinierow: nowy rozkaz 'attack' na NAJBLIZSZEGO zywego wroga, gdy ten ucieka (rozkaz 'attackMove' omija uciekinierow);
    // w pozostalych przypadkach 'attackMove' przez pole na wiersz jednostki. Rozkaz odswiezany co tick, gdy brak albo cel zginal/zmienil stan.
    const foes = scene.def.filter((e: any) => alive0(e));
    for (const u of scene.atk) {
      if (!alive0(u) || u.routed) continue;
      let best: any = null;
      for (const e of foes) if (!best || Math.abs(e.q - u.q) + Math.abs(e.r - u.r) < Math.abs(best.q - u.q) + Math.abs(best.r - u.r)) best = e;
      const o = u.playerOrder;
      if (best && best.routed) {
        if (!o || o.type !== 'attack' || !foes.some((e: any) => e.bu.id === o.targetId && e.routed)) { u.playerOrder = { type: 'attack', targetId: best.bu.id }; api.manual.reissued = (api.manual.reissued || 0) + 1; }
      } else if (!o || o.type === 'none' || o.type === 'attack') {
        u.playerOrder = { type: 'attackMove', col: far, row: u.r }; api.manual.reissued = (api.manual.reissued || 0) + 1;
      }
    }
    if (scene._battleAwaitingOrders) {
      api.manual.kicks++;
      scene._kickoffBattleTurn();
    }
  }, 200);
} else if (mode === 'instant') scene._skipInstantFallback();
else if (mode === 'watch') { if (scene.deployPhase) scene._endDeployPhase(); scene._ffEnterAuto(); }
else scene.skip();
requestAnimationFrame(loop);
