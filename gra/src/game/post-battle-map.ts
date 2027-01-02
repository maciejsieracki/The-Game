/**
 * post-battle-map.ts — wspólne skutki walki na mapie (auto + ręczna 3D).
 * Werdykt/straty: auto = M v2b; ręczna = survivors z bitwy.
 * Ruch po walce: identyczny kanon §14 AUTO-WALKA-MOC-ALGORYTM.
 */

import type { GameMap } from '../types/map';
import type { City } from './cities';
import { wasIndependentCityStateBeforeCapture, applyCapturePopulationLoss } from './cities';
import { isBarbarian } from './barbarians';
import { onCityCapturedCulture } from './conquest-stability';
import { applyPostCaptureLawOnCapture } from './post-capture-law';
import type { RuntimeUnit } from '../units/setup';
import type { BattleEventLog } from '../units/battleRoster';
import { hexNeighborCoords, isCivilianUnit } from '../units/setup';
import { syncStackRuchLeft, allDefendersFortifiedInGarnizon, stackGroupIdOf, freshStackGroupId } from './armyMerge';
import { stackFreeSlots } from './army-stack-limit';
import { recordRetreatOnRoster } from './battle-retreat-limit';
import { applyLossPctToRoster, isFieldBattleUnit } from './auto-battle-power';
import type { UnitPowerInput } from './unit-power';
import { registerBattleWon } from './veteran';

export type MapBattleWinner = 'atakujacy' | 'obronca' | 'remis';

export interface BattleStartPos {
  q: number;
  r: number;
}

export interface ManualSurvivor {
  id: string;
  hp?: number;
}

export interface PostBattleMapInput {
  units: RuntimeUnit[];
  map: GameMap;
  cities: City[];
  /** Production uses the single armyStackLimit(); absent legacy callers may only move a whole stack to an empty hex. */
  stackLimit?: number;
  battleQ: number;
  battleR: number;
  atkAnchor: RuntimeUnit;
  atkRoster: RuntimeUnit[];
  defRoster: RuntimeUnit[];
  atkStart: Map<string | number, BattleStartPos>;
  winner: MapBattleWinner;
  lossAtkPct?: number;
  lossDefPct?: number;
  /**
   * R-WEB-BATTLE-RETREAT-LIMIT-3-PER-TURN-THEN-DESTROYED-Q1: licznik odwrotów obrony
   * wyczerpany (main.ts: retreatBudgetExhausted(defRoster)). Gdy atakujący wygrywa w
   * polu, a obrona już wykonała limit odwrotów w tej turze -> ocalali giną (unicestwienie
   * armii) zamiast odwrotu. W mieście nie dotyczy (przegrani giną jak dotąd).
   */
  defRetreatBudgetExhausted?: boolean;
  /**
   * R-WEB-BATTLE-RETREAT-LIMIT-3-PER-TURN-THEN-DESTROYED-Q1 (lustrzane do obrony): licznik
   * odwrotów ATAKUJĄCEGO rosteru wyczerpany w tej turze (main.ts: retreatBudgetExhausted(atkRoster)).
   * Gdy obrona wygrywa w polu, a atakujący przegrywa -> ocalali atakującego giną (unicestwienie
   * armii) zamiast odwrotu o 2 heksy. W mieście nie dotyczy.
   */
  atkRetreatBudgetExhausted?: boolean;
  /** Unit identity emitted by the battle/event log for this resolution. */
  battleEventLog?: BattleEventLog;
  manualSurvivors?: ManualSurvivor[];
  getDef: (u: RuntimeUnit) => UnitPowerInput & Record<string, unknown>;
  maxHpOf: (def: UnitPowerInput) => number;
  isPassableHex: (q: number, r: number) => boolean;
  isUnitAt: (q: number, r: number, exceptId?: string | number) => boolean;
  rng?: () => number;
  cityOnBattleHex?: City | null;
  /** R1 (obwarowanie bez wylomu): wygrana atakujacego NIE czysci miasta ani nie wchodzi na heks bitwy. */
  holdPositionAfterWin?: boolean;
}

/**
 * R-WEB-BATTLE-UNDEPLOYED-UNITS-LOST-Q1: komunikat przed bitwa ręczną o jednostkach
 * w rezerwie (ponad limit pola bitwy -- nie wejda do walki, wracaja nietkniete).
 * Czysta funkcja tekstowa; zwraca '' gdy nikt nie jest w rezerwie.
 */
export function battleReserveNotice(
  atkCount: number,
  defCount: number,
  maxPerSide: number,
  playerSide: 'atk' | 'def' | null,
): string {
  const parts: string[] = [];
  const atkRes = Math.max(0, atkCount - maxPerSide);
  const defRes = Math.max(0, defCount - maxPerSide);
  if (playerSide === 'atk' && atkRes > 0) parts.push(atkRes + ' jednostek w rezerwie (nie wejd\u0105 do bitwy)');
  else if (playerSide === 'def' && defRes > 0) parts.push(defRes + ' jednostek w rezerwie (nie wejd\u0105 do bitwy)');
  else if (playerSide === null && (atkRes > 0 || defRes > 0)) {
    parts.push('W rezerwie (nie wejd\u0105 do bitwy): ' + atkRes + ' / ' + defRes);
  }
  return parts.join('');
}

export interface CoherentRetreatPath {
  unitId: RuntimeUnit['id'];
  ownerId: number;
  pathHexes: ReadonlyArray<{ q: number; r: number }>;
}

export interface PostBattleMapResult {
  removedIds: string[];
  /** Exact traversed fallback paths; separate from historical two-hex cascade IDs. */
  coherentRetreatPaths: CoherentRetreatPath[];
  /**
   * R-WEB-BATTLE-DEFEAT-SURVIVOR-RETREAT-TWO-HEX-Q1: ocalali PRZEGRANEJ strony, ktorzy
   * cofneli sie o 2 heksy (id), oraz ci, dla ktorych nie bylo legalnej trasy 2 heksow
   * (zostaje dotychczasowe zachowanie: 1 heks / start / miejsce -- brak kasacji i teleportu).
   */
  retreatedTwoHexIds: string[];
  retreatNoTwoHexRouteIds: string[];
  /** R-WEB-BATTLE-RETREAT-LIMIT-3-PER-TURN-THEN-DESTROYED-Q1: true = ocalali obrony zginęli (wyczerpany limit odwrotów). */
  defenderAnnihilatedByRetreatLimit: boolean;
  /** R-WEB-BATTLE-RETREAT-LIMIT-3-PER-TURN-THEN-DESTROYED-Q1: true = ocalali atakującego zginęli (wyczerpany limit). */
  attackerAnnihilatedByRetreatLimit: boolean;
  /** LINIA-UNICESTWIENIE: ile jednostek obrony zginęło przez unicestwienie (0 = brak). */
  defenderAnnihilatedUnitCount: number;
  /** LINIA-UNICESTWIENIE: ile jednostek atakującego zginęło przez unicestwienie (0 = brak). */
  attackerAnnihilatedUnitCount: number;
}

function removeUnitById(units: RuntimeUnit[], id: string | number): void {
  const idx = units.findIndex(u => u.id === id);
  if (idx >= 0) units.splice(idx, 1);
}

function liveUnit(units: RuntimeUnit[], id: string | number): RuntimeUnit | undefined {
  return units.find(u => u.id === id);
}

function loggedIdsForSide(
  input: PostBattleMapInput,
  side: 'attacker' | 'defender',
): Set<string> | null {
  // Keep the legacy direct-helper contract for callers that predate the event
  // seam. All production battle paths pass a log; once present, an omitted ID
  // is deliberately not inferred from roster order or position.
  if (!input.battleEventLog) return null;
  const ids = side === 'attacker'
    ? input.battleEventLog.attackerUnitIds
    : input.battleEventLog.defenderUnitIds;
  return new Set((ids ?? []).map(String));
}

function loggedIdsForBattle(input: PostBattleMapInput): Set<string> | null {
  if (!input.battleEventLog) return null;
  return new Set([
    ...(input.battleEventLog.attackerUnitIds ?? []),
    ...(input.battleEventLog.defenderUnitIds ?? []),
  ].map(String));
}

function applyAutoLosses(input: PostBattleMapInput): Set<string> {
  const dead = new Set<string>();
  // A battle roster may contain units that participate in the encounter but
  // are outside field AUTO combat (siege/civilian or zero-power rows). They
  // must not receive the field loss percentage; use the same target predicate
  // as M-power calculation before entering the HP-loss helper.
  const toRows = (roster: RuntimeUnit[], loggedIds: Set<string> | null) => {
    const rows: Array<{
      id: string;
      typeId: string;
      def: UnitPowerInput;
      hp?: number;
    }> = [];
    for (const u of roster) {
      if (loggedIds && !loggedIds.has(String(u.id))) continue;
      const def = input.getDef(u);
      if (!isFieldBattleUnit(u.typeId, def)) continue;
      rows.push({ id: String(u.id), typeId: u.typeId, def, hp: u.hp });
    }
    return rows;
  };

  if (input.lossAtkPct != null && input.lossAtkPct > 0) {
    for (const row of applyLossPctToRoster(
      toRows(input.atkRoster, loggedIdsForSide(input, 'attacker')),
      input.lossAtkPct,
      input.maxHpOf,
    )) {
      const u = liveUnit(input.units, row.id);
      if (!u) continue;
      if (row.dead) dead.add(row.id);
      else u.hp = row.hpAfter;
    }
  }

  if (input.lossDefPct != null && input.lossDefPct > 0) {
    for (const row of applyLossPctToRoster(
      toRows(input.defRoster, loggedIdsForSide(input, 'defender')),
      input.lossDefPct,
      input.maxHpOf,
    )) {
      const u = liveUnit(input.units, row.id);
      if (!u) continue;
      if (row.dead) dead.add(row.id);
      else u.hp = row.hpAfter;
    }
  }

  for (const id of dead) removeUnitById(input.units, id);
  return dead;
}

function applyManualSurvivors(input: PostBattleMapInput): void {
  const live = new Set((input.manualSurvivors ?? []).map(s => String(s.id)));
  const loggedIds = loggedIdsForBattle(input);
  const hpMap = new Map(
    (input.manualSurvivors ?? []).map(s => [String(s.id), s.hp] as const),
  );
  for (const u of [...input.atkRoster, ...input.defRoster]) {
    // A partial event log is a partial result, not proof that an unlogged unit
    // died. Complete manual BattleScene results log every radius-1 roster unit.
    if (loggedIds && !loggedIds.has(String(u.id))) continue;
    if (!live.has(String(u.id))) {
      removeUnitById(input.units, u.id);
      continue;
    }
    const hp = hpMap.get(String(u.id));
    const run = liveUnit(input.units, u.id);
    if (run && hp != null) {
      if (hp <= 0) removeUnitById(input.units, u.id);
      else run.hp = hp;
    }
  }
}

function wipeDefenderOnCityCenter(input: PostBattleMapInput): void {
  const city = input.cityOnBattleHex;
  if (!city) return;
  for (const u of input.defRoster) {
    if (u.q === city.q && u.r === city.r) {
      removeUnitById(input.units, u.id);
    }
  }
}

function centroidOfRoster(roster: RuntimeUnit[]): { q: number; r: number } {
  if (roster.length === 0) return { q: 0, r: 0 };
  let sq = 0;
  let sr = 0;
  for (const u of roster) {
    sq += u.q;
    sr += u.r;
  }
  return { q: sq / roster.length, r: sr / roster.length };
}

/** Heks 1 krok od bitwy — najdalej od atakujących (ucieczka obrońcy). */
export function pickRetreatTargetAwayFromAttacker(input: PostBattleMapInput): { q: number; r: number } {
  const atk = centroidOfRoster(input.atkRoster);
  const neighbors = hexNeighborCoords(input.battleQ, input.battleR);
  const passable = neighbors.filter(n => input.isPassableHex(n.q, n.r));
  if (passable.length === 0) return { q: input.battleQ, r: input.battleR };

  passable.sort((a, b) => {
    const da = (a.q - atk.q) ** 2 + (a.r - atk.r) ** 2;
    const db = (b.q - atk.q) ** 2 + (b.r - atk.r) ** 2;
    return db - da;
  });
  return passable[0]!;
}

/** Heks 1 krok od bitwy — w stronę atakujących (remis / cofnięcie ATK). */
export function pickRetreatTargetTowardAttackerSide(input: PostBattleMapInput): { q: number; r: number } {
  const atk = centroidOfRoster(input.atkRoster);
  const neighbors = hexNeighborCoords(input.battleQ, input.battleR);
  const passable = neighbors.filter(n => input.isPassableHex(n.q, n.r));
  if (passable.length === 0) return { q: input.battleQ, r: input.battleR };

  passable.sort((a, b) => {
    const da = (a.q - atk.q) ** 2 + (a.r - atk.r) ** 2;
    const db = (b.q - atk.q) ** 2 + (b.r - atk.r) ** 2;
    return da - db;
  });
  return passable[0]!;
}

export interface DefenderPreBattleRetreatInput {
  units: RuntimeUnit[];
  cities?: City[];
  stackLimit?: number;
  battleQ: number;
  battleR: number;
  atkRoster: RuntimeUnit[];
  defRoster: RuntimeUnit[];
  isPassableHex: (q: number, r: number) => boolean;
  isUnitAt: (q: number, r: number, exceptId?: string | number) => boolean;
}

/** Taktyczne wycofanie obrońcy przed bitwą — spójny stos od atakującego, bez strat HP. */
export function applyDefenderPreBattleRetreat(input: DefenderPreBattleRetreatInput): CoherentRetreatPath[] {
  const defAlive = input.defRoster
    .map(r => liveUnit(input.units, r.id))
    .filter((u): u is RuntimeUnit => !!u);
  if (defAlive.length === 0) return [];

  const pbInput: PostBattleMapInput = {
    units: input.units,
    map: {} as GameMap,
    cities: input.cities ?? [],
    stackLimit: input.stackLimit,
    battleQ: input.battleQ,
    battleR: input.battleR,
    atkAnchor: input.atkRoster[0]!,
    atkRoster: input.atkRoster,
    defRoster: input.defRoster,
    atkStart: new Map(),
    winner: 'remis',
    getDef: () => ({} as UnitPowerInput & Record<string, unknown>),
    maxHpOf: () => 1,
    isPassableHex: input.isPassableHex,
    isUnitAt: input.isUnitAt,
  };

  const lead = pickLiveDefLead(pbInput, defAlive) ?? defAlive[0]!;
  const dir = pickRetreatTargetAwayFromAttacker(pbInput);
  const paths: CoherentRetreatPath[] = [];
  placeFanOutGroup(pbInput, defAlive, lead, dir, paths, false);
  return paths;
}


/** Odleglosc heksow (axial). */
function axialDist(aq: number, ar: number, bq: number, br: number): number {
  const dq = aq - bq;
  const dr = ar - br;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

/**
 * R-WEB-BATTLE-DEFEAT-SURVIVOR-RETREAT-TWO-HEX-Q1: czy heks jest legalnym polem odwrotu
 * dla grupy (stosu) przegranych: przechodni, bez jednostek spoza grupy, bez cudzego miasta.
 * Jednostki wlasnej grupy nie blokuja (stos cofa sie razem).
 */
function retreatHexFreeForGroup(
  input: PostBattleMapInput,
  q: number,
  r: number,
  group: ReadonlySet<string | number>,
  ownerId: number,
  strictEmpty: boolean,
): boolean {
  if (!input.isPassableHex(q, r)) return false;
  for (const x of input.units) {
    if (x.q !== q || x.r !== r || group.has(x.id)) continue;
    if (strictEmpty || x.ownerId !== ownerId) return false;
  }
  const city = input.cities.find(c => c.q === q && c.r === r);
  if (city && city.ownerId !== ownerId) return false;
  return true;
}

/**
 * Odwrot przegranych o DOKLADNIE 2 heksy po kierunku (dq,dr) -- grupami wg heksu wyjsciowego
 * (stos zostaje razem). Pierwszy heks musi byc przechodni i nie zajety przez obcych, drugi
 * (cel) calkiem wolny. Zwraca id jednostek, ktore sie cofnely; reszta zostaje nietknieta
 * (wolajacy stosuje dotychczasowe zachowanie -- bez nowej kasacji/teleportu).
 */
function tryTwoHexRetreat(
  input: PostBattleMapInput,
  members: RuntimeUnit[],
  dq: number,
  dr: number,
  steps: 1 | 2 = 2,
): Set<string | number> {
  const done = new Set<string | number>();
  if (dq === 0 && dr === 0) return done;
  const groups = new Map<string, RuntimeUnit[]>();
  for (const u of members) {
    const k = u.ownerId + '|' + u.q + ',' + u.r;
    const g = groups.get(k);
    if (g) g.push(u); else groups.set(k, [u]);
  }
  for (const g of groups.values()) {
    const head = g[0]!;
    // Same 2/1 cascade, but never relocate an oversized group past the actual army limit.
    if (input.stackLimit != null && (!Number.isSafeInteger(input.stackLimit) || input.stackLimit < g.length)) continue;
    const ids = new Set<string | number>(g.map(x => x.id));
    const q1 = head.q + dq;
    const r1 = head.r + dr;
    const q2 = head.q + dq * steps;
    const r2 = head.r + dr * steps;
    if (steps === 2 && !retreatHexFreeForGroup(input, q1, r1, ids, head.ownerId, false)) continue;
    if (!retreatHexFreeForGroup(input, q2, r2, ids, head.ownerId, true)) continue;
    for (const u of g) {
      u.q = q2;
      u.r = r2;
      done.add(u.id);
    }
  }
  return done;
}

/**
 * R-WEB-BATTLE-DEFEATED-UNIT-STAYS-ON-BATTLE-HEX-Q1: kierunki odwrotu przegranej grupy w polu.
 * Kolejnosc: kierunek wprost (dotychczasowy wybor `direct`), potem 2 sasiednie heksy heksu bitwy
 * najdalsze od zwyciezcy (malejaca odleglosc hex, potem kwadrat euklidesowy). Zwraca heksy
 * docelowe-sasiadow (wspolrzedne bezwzgledne); duplikaty i heks bitwy pomijane.
 */
function retreatDirectionCascade(
  input: PostBattleMapInput,
  direct: { q: number; r: number },
): { q: number; r: number }[] {
  const atk = centroidOfRoster(input.atkRoster);
  const ranked = hexNeighborCoords(input.battleQ, input.battleR)
    .map(n => ({
      q: n.q,
      r: n.r,
      hd: axialDist(n.q, n.r, atk.q, atk.r),
      sq: (n.q - atk.q) ** 2 + (n.r - atk.r) ** 2,
    }))
    .sort((a, b) => b.hd - a.hd || b.sq - a.sq)
    .slice(0, 3);
  const out: { q: number; r: number }[] = [];
  const seen = new Set<string>();
  for (const c of [direct, ...ranked]) {
    const k = c.q + ',' + c.r;
    if (seen.has(k) || (c.q === input.battleQ && c.r === input.battleR)) continue;
    seen.add(k);
    out.push({ q: c.q, r: c.r });
  }
  return out;
}

/**
 * R-WEB-BATTLE-DEFEATED-UNIT-STAYS-ON-BATTLE-HEX-Q1: kaskada odwrotu przegranej grupy w polu.
 * Najpierw 2 heksy we wszystkich kierunkach (wg kolejnosci), potem 1 heks w tych kierunkach.
 * Legalnosc heksow (przechodni, obca jednostka, cudze miasto) jak w retreatHexFreeForGroup.
 * Brak wolnego heksu w zadnym kierunku -> grupa nie jest ruszona (wolajacy: dotychczasowy fallback).
 */
function tryRetreatCascade(
  input: PostBattleMapInput,
  movable: RuntimeUnit[],
  dirs: { q: number; r: number }[],
): Set<string | number> {
  const done = new Set<string | number>();
  for (const steps of [2, 1] as const) {
    for (const d of dirs) {
      const rest = movable.filter(u => !done.has(u.id));
      if (rest.length === 0) return done;
      const got = tryTwoHexRetreat(input, rest, d.q - input.battleQ, d.r - input.battleR, steps);
      for (const id of got) done.add(id);
    }
  }
  return done;
}

type RetreatTile = { q: number; r: number; room: number; order: number; path: ReadonlyArray<{ q: number; r: number }> };
type RetreatPart = { tile: RetreatTile; members: RuntimeUnit[] };

/** Reachable ring, not a jump along an occupied line. Keep the requested direction first. */
function coherentRetreatTiles(
  input: PostBattleMapInput, group: RuntimeUnit[], dq: number, dr: number,
): RetreatTile[] {
  const head = group[0]!;
  if (dq === 0 && dr === 0) return [];
  const ids = new Set(group.map(x => x.id));
  const order = hexNeighborCoords(0, 0).sort((a, b) =>
    axialDist(a.q, a.r, dq, dr) - axialDist(b.q, b.r, dq, dr));
  const visited = new Set<string>([head.q + ',' + head.r]);
  const queue = [{ q: head.q, r: head.r, depth: 0, path: [{ q: head.q, r: head.r }] }];
  const tiles: RetreatTile[] = [];
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const cur = queue[cursor]!;
    if (cur.depth >= 3) continue;
    for (const d of order) {
      const q = cur.q + d.q, r = cur.r + d.r, key = q + ',' + r;
      if (visited.has(key)) continue;
      visited.add(key);
      // A retreat never crosses a foreign unit/city or impassable terrain, including #23 field fallback restriction.
      if ((q === input.battleQ && r === input.battleR) || !retreatHexFreeForGroup(input, q, r, ids, head.ownerId, false)) continue;
      const path = [...cur.path, { q, r }];
      queue.push({ q, r, depth: cur.depth + 1, path });
      const limit = input.stackLimit;
      const room = limit === undefined
        ? (retreatHexFreeForGroup(input, q, r, ids, head.ownerId, true) ? group.length : 0)
        : Number.isSafeInteger(limit) && limit > 0 ? stackFreeSlots(input.units, head.ownerId, q, r, limit, ids) : 0;
      if (room > 0) tiles.push({ q, r, room, order: tiles.length, path });
    }
  }
  return tiles;
}

/** Whole group preferred. Only if impossible, find a complete adjacent capacity split before moving anybody. */
function planCoherentRetreat(input: PostBattleMapInput, group: RuntimeUnit[], dq: number, dr: number): RetreatPart[] | null {
  const tiles = coherentRetreatTiles(input, group, dq, dr);
  const together = tiles.find(t => t.room >= group.length);
  if (together) return [{ tile: together, members: group }];
  if (input.stackLimit === undefined) return null;
  // Largest connected capacity first. Commander stays in the primary subset.
  const sorted = [...tiles].sort((a, b) => b.room - a.room || a.order - b.order);
  const ordered = [...group].sort((a, b) => Number(b.isGeneral === true) - Number(a.isGeneral === true));
  for (const seed of sorted) {
    const selected = [seed];
    let room = seed.room;
    while (room < group.length) {
      const next = sorted.find(t => !selected.includes(t) &&
        selected.some(s => axialDist(s.q, s.r, t.q, t.r) === 1));
      if (!next) break;
      selected.push(next);
      room += next.room;
    }
    if (room < group.length) continue;
    let offset = 0;
    const plan: RetreatPart[] = [];
    for (const t of selected) {
      const members = ordered.slice(offset, offset + t.room);
      if (members.length > 0) plan.push({ tile: t, members });
      offset += members.length;
      if (offset === group.length) return plan;
    }
  }
  return null; // No complete coherent legal plan: leave all survivors in place, no teleport/destruction.
}

function applyCoherentRetreat(input: PostBattleMapInput, group: RuntimeUnit[], plan: RetreatPart[], paths: CoherentRetreatPath[]): void {
  const originalId = stackGroupIdOf(group[0]!);
  const groupIds = new Set(group.map(u => u.id));
  const hadExplicitId = group.some(u => u.stackGroupId != null && u.stackGroupId !== '');
  for (const [i, part] of plan.entries()) {
    const { q, r } = part.tile;
    const sharesWithOther = input.units.some(u => u.q === q && u.r === r && !groupIds.has(u.id));
    // Preserve original explicit identity on the commander/primary subset. Distinct reserve parts or
    // legacy groups sharing a hex acquire their own group id, never an implicit unrelated merge.
    const id = i > 0 ? freshStackGroupId(group[0]!.ownerId)
      : hadExplicitId ? originalId : (plan.length > 1 || sharesWithOther) ? freshStackGroupId(group[0]!.ownerId) : undefined;
    for (const u of part.members) {
      u.q = q;
      u.r = r;
      if (id !== undefined) u.stackGroupId = id;
      paths.push({ unitId: u.id, ownerId: u.ownerId, pathHexes: part.tile.path.map(h => ({ q: h.q, r: h.r })) });
    }
  }
}

function placeFanOutGroup(
  input: PostBattleMapInput,
  roster: RuntimeUnit[],
  lead: RuntimeUnit,
  direction: { q: number; r: number },
  paths: CoherentRetreatPath[],
  stayOnCityCenter = false,
  twoHex?: { retreated: string[]; noRoute: string[] },
): void {
  const dq = direction.q - input.battleQ;
  const dr = direction.r - input.battleR;
  const order = [lead, ...roster.filter(u => u.id !== lead.id)];
  const seen = new Set<string>();
  const movable = order
    .map(ref => liveUnit(input.units, ref.id))
    .filter((u): u is RuntimeUnit => !!u)
    .filter(u => {
      if (seen.has(u.id)) return false;
      seen.add(u.id);
      return !(stayOnCityCenter && input.cityOnBattleHex
        && u.q === input.cityOnBattleHex.q && u.r === input.cityOnBattleHex.r);
    });
  let twoHexDone = new Set<string | number>();
  if (twoHex) {
    twoHexDone = tryRetreatCascade(input, movable, retreatDirectionCascade(input, direction));
    for (const id of twoHexDone) twoHex.retreated.push(String(id));
    for (const u of movable) if (!twoHexDone.has(u.id)) twoHex.noRoute.push(String(u.id));
  }

  // Group by original position AND actual stack identity; never re-merge distinct armies merely because they share a hex.
  const groups = new Map<string, RuntimeUnit[]>();
  for (const u of movable) {
    if (twoHexDone.has(u.id)) continue;
    const k = JSON.stringify([u.ownerId, u.q, u.r, stackGroupIdOf(u)]);
    const g = groups.get(k);
    if (g) g.push(u); else groups.set(k, [u]);
  }
  for (const g of groups.values()) {
    const plan = planCoherentRetreat(input, g, dq, dr);
    if (plan) applyCoherentRetreat(input, g, plan, paths);
    else for (const u of g) u.defLossesThisTurn = (u.defLossesThisTurn ?? 0) + 1;
  }
}

function pickLiveDefLead(
  input: PostBattleMapInput,
  defAlive: RuntimeUnit[],
): RuntimeUnit | null {
  if (defAlive.length === 0) return null;
  const onBattle = defAlive.find(u => u.q === input.battleQ && u.r === input.battleR);
  return onBattle ?? defAlive[0]!;
}

/** Ocalali obrońcy odwrót o 2 heksy od zwycięzcy (R-WEB-BATTLE-DEFEAT-SURVIVOR-RETREAT-TWO-HEX-Q1; bez trasy 2 heksów: dawny fan-out). Pierwotnie −1 heks (pole i miasto — Maciej B 2026-06-26). Centrum miasta = wipe przed fan-out. */
function retreatDefendersAfterAtkWin(
  input: PostBattleMapInput,
  paths: CoherentRetreatPath[],
  twoHex?: { retreated: string[]; noRoute: string[] },
): void {
  const defAlive = input.defRoster
    .map(r => liveUnit(input.units, r.id))
    .filter((u): u is RuntimeUnit => !!u);
  const lead = pickLiveDefLead(input, defAlive);
  if (!lead) return;

  const dir = pickRetreatTargetAwayFromAttacker(input);
  placeFanOutGroup(input, defAlive, lead, dir, paths, !!input.cityOnBattleHex, twoHex);
}

function retreatDefendersOnTie(input: PostBattleMapInput, paths: CoherentRetreatPath[]): void {
  const defAlive = input.defRoster
    .map(r => liveUnit(input.units, r.id))
    .filter((u): u is RuntimeUnit => !!u);
  const lead = pickLiveDefLead(input, defAlive);
  if (!lead) return;

  const dir = pickRetreatTargetAwayFromAttacker(input);
  placeFanOutGroup(input, defAlive, lead, dir, paths, !!input.cityOnBattleHex);
}

/**
 * Po wygranej ATK: kotwica (i ewentualny stos na jej hexie startowym) wchodzi na heks bitwy.
 * Wspierający z sąsiednich hexów zostają — §13b / §14 AUTO-WALKA-MOC-ALGORYTM.
 */
function moveAtkRosterOntoBattleHex(input: PostBattleMapInput): void {
  const anchor = input.atkAnchor;
  // No legal group retreat can leave surviving field defenders on the contested hex. Do not stack opponents there.
  if (!input.cityOnBattleHex && input.defRoster.some(ref => {
    const u = liveUnit(input.units, ref.id);
    return u && u.ownerId !== anchor.ownerId && u.q === input.battleQ && u.r === input.battleR;
  })) return;
  const anchorStart = input.atkStart.get(anchor.id);
  const liveAtk = input.atkRoster
    .map(r => liveUnit(input.units, r.id))
    .filter((u): u is RuntimeUnit => !!u);
  if (liveAtk.length === 0) return;

  const moved: RuntimeUnit[] = [];
  for (const u of liveAtk) {
    if (isCivilianUnit(u) && u.id !== anchor.id) continue;
    const start = input.atkStart.get(u.id);
    const onAnchorStartHex =
      u.id === anchor.id
      || (anchorStart != null && start != null && start.q === anchorStart.q && start.r === anchorStart.r);
    if (!onAnchorStartHex) continue;
    u.q = input.battleQ;
    u.r = input.battleR;
    moved.push(u);
  }
  if (moved.length > 1) syncStackRuchLeft(moved);
}

function retreatAtkRosterToStart(
  input: PostBattleMapInput,
  twoHex?: { retreated: string[]; noRoute: string[] },
): void {
  const back: RuntimeUnit[] = [];
  for (const ref of input.atkRoster) {
    const u = liveUnit(input.units, ref.id);
    if (!u) continue;
    const start = input.atkStart.get(ref.id);
    if (start) {
      u.q = start.q;
      u.r = start.r;
    }
    back.push(u);
  }
  if (!twoHex) return; // bitwa o miasto/oblezenie: bez odwrotu 2 heksy (dotychczasowe zachowanie)
  // Odwrot o 2 heksy od obroncy: dalej wzdluz kierunku bitwa -> start (tylko gdy start
  // sasiaduje z heksem bitwy). Oblegajacy (oblegaCityId) zostaja na pozycji blokady --
  // zachowanie ograniczen oblezenia bez zmian.
  const groups = new Map<string, RuntimeUnit[]>();
  for (const u of back) {
    if (u.oblegaCityId) { twoHex.noRoute.push(String(u.id)); continue; }
    if (axialDist(u.q, u.r, input.battleQ, input.battleR) !== 1) {
      twoHex.noRoute.push(String(u.id));
      continue;
    }
    const k = u.q + ',' + u.r;
    const g = groups.get(k);
    if (g) g.push(u); else groups.set(k, [u]);
  }
  for (const g of groups.values()) {
    const head = g[0]!;
    // Start sasiaduje z heksem bitwy: 2 heksy od bitwy = 1 krok dalej od startu.
    const done = tryTwoHexRetreat(input, g, head.q - input.battleQ, head.r - input.battleR, 1);
    for (const u of g) (done.has(u.id) ? twoHex.retreated : twoHex.noRoute).push(String(u.id));
  }
}

function spendAttackMpOnLive(
  units: RuntimeUnit[],
  atkRoster: RuntimeUnit[],
  anchorId: string | number | undefined,
): void {
  for (const ref of atkRoster) {
    if (isCivilianUnit(ref) && ref.id !== anchorId) continue;
    const u = units.find(x => x.id === ref.id);
    if (u) u.ruchLeft = Math.max(0, u.ruchLeft - 1);
  }
}

/**
 * TRZECI SYSTEM (weterani, 2026-07-25, game/veteran.ts) -- JEDYNY wspólny
 * punkt zliczania wygranej bitwy dla WSZYSTKICH trybów starć w grze
 * (auto + ręczna 3D + oblężenie). Każda żywa jednostka ze ZWYCIĘSKIEJ strony
 * dostaje +1 do licznika wygranych (pole battlesSurvived, sufit 3).
 * Przegrani (nawet ocalali), remis i cywile — bez przyrostu. PARYTET AI.
 */
function registerVeteranProgressAfterBattle(input: PostBattleMapInput): void {
  if (input.winner === 'remis') return;

  const winningRoster = input.winner === 'atakujacy' ? input.atkRoster : input.defRoster;
  // R-WEB-BATTLE-UNDEPLOYED-UNITS-LOST-Q1: jednostki w rezerwie (poza limitem pola
  // bitwy) nie walczyly -- nie dostaja wygranej (log zdarzen = kto realnie wystapil).
  const logged = loggedIdsForSide(input, input.winner === 'atakujacy' ? 'attacker' : 'defender');
  const ids = new Set<string | number>();
  for (const ref of winningRoster) {
    if (logged && !logged.has(String(ref.id))) continue;
    ids.add(ref.id);
  }

  for (const id of ids) {
    const u = liveUnit(input.units, id);
    if (!u || isCivilianUnit(u)) continue;
    u.battlesSurvived = registerBattleWon(u);
  }
}

export function applyPostBattleMap(input: PostBattleMapInput): PostBattleMapResult {
  const removedIds: string[] = [];
  const twoHex = { retreated: [] as string[], noRoute: [] as string[] };
  const coherentRetreatPaths: CoherentRetreatPath[] = [];
  let defenderAnnihilated = false;
  let attackerAnnihilated = false;
  let defenderAnnihilatedUnitCount = 0;
  let attackerAnnihilatedUnitCount = 0;

  // DECYZJA WLASCICIELA 2026-11-11: odwrot ocalalych przegranej dotyczy TYLKO walki w polu.
  // W MIESCIE (heks bitwy = miasto: szturm, obrona miasta, oblezenie) przegrani gina jak dotad.
  const cityBattle = !!input.cityOnBattleHex;
  const fieldTwoHex = cityBattle ? undefined : twoHex;
  if (input.manualSurvivors !== undefined) {
    if (cityBattle && input.winner !== 'remis') {
      // Ocalali PRZEGRANEJ strony nie wracaja na mape (zachowanie bazy: eksport tylko zwyciezcow).
      const loserIds = new Set(
        (input.winner === 'atakujacy' ? input.defRoster : input.atkRoster).map(u => String(u.id)),
      );
      input.manualSurvivors = input.manualSurvivors.filter(s => !loserIds.has(String(s.id)));
    }
    applyManualSurvivors(input);
  } else {
    const dead = applyAutoLosses(input);
    dead.forEach(id => removedIds.push(id));
  }

  registerVeteranProgressAfterBattle(input);

  if (input.winner === 'atakujacy' && input.holdPositionAfterWin === true) {
    // R1: mur/palisada stoi -- atakujacy zostaja pod murami, miasto nie pada.
  } else if (input.winner === 'atakujacy') {
    if (input.cityOnBattleHex) wipeDefenderOnCityCenter(input);
    if (!input.cityOnBattleHex && input.defRetreatBudgetExhausted === true) {
      // R-WEB-BATTLE-RETREAT-LIMIT-3-PER-TURN-THEN-DESTROYED-Q1: limit odwrotów wyczerpany
      // w tej turze -> przegrana = unicestwienie armii (żaden ocalały nie wycofuje się).
      for (const ref of input.defRoster) {
        const u = liveUnit(input.units, ref.id);
        if (!u) continue;
        removeUnitById(input.units, u.id);
        removedIds.push(String(u.id));
        defenderAnnihilatedUnitCount += 1;
      }
      defenderAnnihilated = true;
    } else {
      retreatDefendersAfterAtkWin(input, coherentRetreatPaths, fieldTwoHex);
      // Każdy odwrót ocalałych liczy się do limitu tury (wspólny licznik rosteru);
      // przy garnizonie nie ma odwrotu, więc nic nie liczymy (bez zmian).
      const survivorsLeft = input.defRoster
        .map(r => liveUnit(input.units, r.id))
        .filter((u): u is RuntimeUnit => !!u);
      if (survivorsLeft.length > 0 && !allDefendersFortifiedInGarnizon(survivorsLeft)) {
        recordRetreatOnRoster(survivorsLeft);
      }
    }
    moveAtkRosterOntoBattleHex(input);
  } else if (input.winner === 'obronca') {
    if (!cityBattle && input.atkRetreatBudgetExhausted === true) {
      // R-WEB-BATTLE-RETREAT-LIMIT-3-PER-TURN-THEN-DESTROYED-Q1: przegrana atakującego po
      // wyczerpaniu limitu odwrotów w tej turze = unicestwienie armii (żaden ocalały nie cofa się).
      for (const ref of input.atkRoster) {
        const u = liveUnit(input.units, ref.id);
        if (!u) continue;
        removeUnitById(input.units, u.id);
        removedIds.push(String(u.id));
        attackerAnnihilatedUnitCount += 1;
      }
      attackerAnnihilated = true;
    } else {
      retreatAtkRosterToStart(input, fieldTwoHex);
      // Odwrót ocalałych atakującego (pole) liczy się do limitu tury; w mieście nie ma odwrotu.
      if (!cityBattle) {
        const survivorsLeft = input.atkRoster
          .map(r => liveUnit(input.units, r.id))
          .filter((u): u is RuntimeUnit => !!u);
        if (survivorsLeft.length > 0) recordRetreatOnRoster(survivorsLeft);
      }
    }
    for (const ref of input.defRoster) {
      const u = liveUnit(input.units, ref.id);
      if (u) u.defLossesThisTurn = (u.defLossesThisTurn ?? 0) + 1;
    }
  } else {
    const atkDir = pickRetreatTargetTowardAttackerSide(input);
    const stayCity = !!input.cityOnBattleHex;
    const atkAlive = input.atkRoster.map(r => liveUnit(input.units, r.id)).filter(Boolean) as RuntimeUnit[];
    if (atkAlive.length > 0) {
      placeFanOutGroup(input, atkAlive, input.atkAnchor, atkDir, coherentRetreatPaths, stayCity);
    }
    retreatDefendersOnTie(input, coherentRetreatPaths);
  }

  spendAttackMpOnLive(input.units, input.atkRoster, input.atkAnchor.id);
  return {
    removedIds,
    coherentRetreatPaths,
    retreatedTwoHexIds: twoHex.retreated,
    retreatNoTwoHexRouteIds: twoHex.noRoute,
    defenderAnnihilatedByRetreatLimit: defenderAnnihilated,
    attackerAnnihilatedByRetreatLimit: attackerAnnihilated,
    defenderAnnihilatedUnitCount,
    attackerAnnihilatedUnitCount,
  };
}

export function snapshotRosterPositions(roster: RuntimeUnit[]): Map<string | number, BattleStartPos> {
  const m = new Map<string | number, BattleStartPos>();
  for (const u of roster) m.set(u.id, { q: u.q, r: u.r });
  return m;
}

export function findCityOnHex(cities: City[], q: number, r: number): City | undefined {
  return cities.find(c => c.q === q && c.r === r);
}

export interface CityCaptureOpts {
  civKeyForOwner?: (ownerId: number) => string;
  /**
   * R-MIASTO-USTAWIENIA-GLOBALNE-VS-LOKALNE=A, B2 (Maciej 2026-08-09, Evaluator RUNDA 1:
   * FAIL): zdobycie miasta w bitwie zmienia ownerId, ale bez tego callbacku
   * okolicaFocus/budowaFocus/budowaTryb/podzialPracy zostają przy wartościach
   * POPRZEDNIEGO właściciela (silnik czyta city.* bezpośrednio — panel pokazywałby co
   * innego niż robi silnik). main.ts przekazuje tu seedCityOwnerDefaults(city), która
   * resetuje override=false i synchronizuje pola z globalnym defaultem NOWEGO właściciela
   * (patrz empire-city-defaults.ts).
   */
  onOwnerChanged?: (city: City) => void;
}

export function applyCityCaptureAfterBattle(
  city: City,
  atkRoster: RuntimeUnit[],
  atkOwner: number,
  units: RuntimeUnit[],
  anchorId: string | number = atkRoster[0]?.id ?? '',
  captureOpts?: CityCaptureOpts,
): RuntimeUnit | null {
  const prevOwner = city.ownerId;
  // R-MIASTA-LIMIT-PODBOJ-PROWENIENCJA-CYWILIZACJA-Q1: odczyt PRZED clearCityStateFlagOnCapture
  // (wołane niżej z main.ts przez captureOpts.onOwnerChanged, PO ustawieniu city.ownerId) —
  // patrz cities.ts, wasIndependentCityStateBeforeCapture.
  const wasIndependentCityState = wasIndependentCityStateBeforeCapture(city);
  // R-WEB-CITY-MILITIA-NO-POPULATION-LOSS-Q1: zdobycie obcego miasta = -1 obywatel (min. 1);
  // odzyskanie własnego bez straty. Wspólny punkt wszystkich zbrojnych ścieżek zdobycia.
  applyCapturePopulationLoss(city, atkOwner, prevOwner, city.rebelPreviousOwnerId);
  for (let i = units.length - 1; i >= 0; i--) {
    const u = units[i]!;
    if (u.ownerId === city.ownerId && u.q === city.q && u.r === city.r) {
      units.splice(i, 1);
    }
  }

  const anchorLive = units.find(x => x.id === anchorId);
  const anchorQ = anchorLive?.q;
  const anchorR = anchorLive?.r;

  let lead: RuntimeUnit | null = null;
  for (const ref of atkRoster) {
    const live = units.find(x => x.id === ref.id);
    if (!live) continue;
    const isAnchor = ref.id === anchorId;
    const coStackedWithAnchor =
      anchorQ !== undefined && anchorR !== undefined
      && live.q === anchorQ && live.r === anchorR;
    if (!isCivilianUnit(live) && (isAnchor || coStackedWithAnchor)) {
      live.q = city.q;
      live.r = city.r;
      if (isAnchor) lead = live;
    }
    if (isCivilianUnit(live) && !isAnchor) continue;
    live.ruchLeft = Math.max(0, live.ruchLeft - 1);
    if (live.inGarnizon) delete live.inGarnizon;
    if (live.oblegaCityId === city.id) delete live.oblegaCityId;
  }

  // P-BARB-CAPTURE-GUARD RUNDA 2 (Evaluator, punkt 4): "Prawo po podboju" (banner UI
  // "Po podboju — Prawo 100% (5 tur)", revoltRisk=0) nie ma sensu dla frakcji bez rządu
  // -- barbarzyńcy nie mają Prawa/rewolt, więc dla nich cała funkcja jest pomijana.
  // KOREKTA RUNDY 3 (poprzedni opis był błędny, wykonaniem zweryfikowane 2026-08-12):
  // guard NIE chroni żadnego "10-turowego bonusu po odbiciu od barbarzyńców" -- taki
  // bonus dziś w ogóle nie istnieje. `rebelPreviousOwnerId` faktycznie PRZEŻYWA to
  // przejęcie (guard pomija `delete city.rebelPreviousOwnerId` wewnątrz
  // applyPostCaptureLawOnCapture), ale to przetrwanie jest bez znaczenia: gdy
  // WŁAŚCIWY właściciel później odbija miasto OD barbarzyńcy, `prevOwner` w TYM
  // wywołaniu to `BARBARIAN_OWNER_ID` (-1), nie `REBEL_FACTION_OWNER_ID` (-99) --
  // `isRebellionReconquest` sprawdza wyłącznie `prevOwner===REBEL_FACTION_OWNER_ID`,
  // więc zwraca `false`, miasto dostaje zwykłe 5 tur (nie 10), a `rebelPreviousOwnerId`
  // zostaje i tak skasowane przy TYM wywołaniu (guard go już nie chroni, bo `atkOwner`
  // nie jest barbarzyńcą). Zachowana wartość nigdy nie jest konsumowana. Czy łańcuch
  // bunt->barbarzyńca->odbicie MA dawać 10-turowy bonus, to osobna decyzja produktowa
  // (nie rozstrzygana tym guardem) -- guard tu jedynie chroni przed przedwczesnym
  // `delete` przy SAMYM przejęciu barbarzyńskim, nic więcej.
  // / EN: "post-conquest Law" (the "Post-conquest — Law 100% (5 turns)" UI banner,
  // revoltRisk=0) makes no sense for a government-less faction -- barbarians have no
  // Law/revolt concept, so the whole function is skipped for them.
  // ROUND 3 CORRECTION (the previous description was wrong, verified by execution
  // 2026-08-12): this guard does NOT protect any "10-turn bonus after reclaiming from
  // barbarians" -- no such bonus exists today. `rebelPreviousOwnerId` DOES survive this
  // capture (the guard skips `delete city.rebelPreviousOwnerId` inside
  // applyPostCaptureLawOnCapture), but that survival is inert: when the RIGHTFUL owner
  // later reclaims the city FROM the barbarian, `prevOwner` in THAT call is
  // `BARBARIAN_OWNER_ID` (-1), not `REBEL_FACTION_OWNER_ID` (-99) --
  // `isRebellionReconquest` only checks `prevOwner===REBEL_FACTION_OWNER_ID`, so it
  // returns `false`, the city gets the ordinary 5 turns (not 10), and
  // `rebelPreviousOwnerId` gets deleted anyway on THAT call (the guard no longer
  // applies, since `atkOwner` isn't a barbarian there). The preserved value is never
  // consumed. Whether the rebellion->barbarian->reclaim chain SHOULD grant the 10-turn
  // bonus is a separate product decision (not settled by this guard) -- this guard only
  // prevents a premature `delete` at the barbarian capture step itself, nothing more.
  if (!isBarbarian(atkOwner)) applyPostCaptureLawOnCapture(city, atkOwner, prevOwner);
  city.ownerId = atkOwner;
  // R-MIASTA-LIMIT-PODBOJ-SILA-LICZY-SIE-Q1: przejęte siłą miasto domyślnie LICZY SIĘ
  // do limitu miast danej epoki nowego właściciela (odwrócenie wcześniejszej decyzji
  // R-MIASTA-LIMIT-PODBÓJ-Q1=A, na wyraźne życzenie właściciela) — `foundedByOwner`
  // pozostaje więc niezmieniony (zwykle `true`), CHYBA że poniższy podprzypadek mówi
  // inaczej.
  // R-MIASTA-LIMIT-PODBOJ-PROWENIENCJA-CYWILIZACJA-Q1 (ECHO właściciela 2026-09-07,
  // odwraca CZĘŚCIOWO powyższą regułę): jeśli poprzedni właściciel to już była PEŁNOPRAWNA
  // CYWILIZACJA (miasto NIE było w momencie tego podboju niezależnym, nigdy wcześniej
  // nieprzejętym miastem-państwem — patrz wasIndependentCityStateBeforeCapture), zdobyte
  // miasto NIE liczy się do limitu zdobywcy, bo jest wynikiem wojny z inną cywilizacją, nie
  // organicznej ekspansji. Podbój niezależnego miasta-państwa (wasIndependentCityState===true)
  // zostaje BEZ ZMIAN — nadal liczy się.
  if (!wasIndependentCityState) city.foundedByOwner = false;
  city.oblegane = false;
  if (city.rebelState) city.rebelState = false;
  // B2 (Evaluator RUNDA 1: FAIL) — patrz komentarz przy CityCaptureOpts.onOwnerChanged wyżej.
  captureOpts?.onOwnerChanged?.(city);
  onCityCapturedCulture(city, atkOwner, prevOwner, {
    civKeyForOwner: captureOpts?.civKeyForOwner,
  });
  return lead;
}
