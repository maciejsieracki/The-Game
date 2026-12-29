/**
 * manpower.ts — ludność absolutna i pula Manpower per miasto (EKONOMIA).
 *
 * Model (Maciej 2026):
 *   - city.population = liczba „ludków” (1–10), bez zmian semantyki wzrostu.
 *   - epoka imperium (1–10) → mnożniki z epoka-ludnosc-manpower.json.
 *   - ludnoscAbs = ludki × ludekNaLudka[epoka]
 *   - manpowerMax = ludki × manpowerNaLudka[epoka]  (= 10% ludnoscAbs)
 *   - koszt 1 jednostki = manpowerNaJednostke[epoka] (ep1: pełny manpowerNaLudka = 1000, tak jak ep2+;
 *     test z 2026-08-03 „połowa" 500 COFNIĘTY 2026-08-10 — R-MANPOWER-EPOKA1-500-VS-1000=A)
 *
 * Faza 2: odejmowanie przy rekrutacji z puli imperium (tryDeductUnitSpawnCostsEmpire).
 * Faza 2b: odnowa co turę (tickManpowerRegen) — parametry w miasto-params.json.
 * Faza 3: uzupełnianie HP jednostek z puli imperium (tickManpowerUnitReplenishment) —
 *          po regen, przed końcem tury; parametry manpower_uzupelnienie_hp_proc_max_tura.
 *
 * Decyzje B-MP-Q1 (Maciej):
 *   Q1a=B — leczenie % maxHP/turę (wartości zastąpione decyzją `R-MANPOWER-LECZENIE-PROC-TRUDNOSC`
 *           2026-08-16: łatwy 40 / normalny 30 / trudny 20 — pierwotnie łatwy 25 / normalny 20 /
 *           trudny 15).
 *   Q1b=A — częściowe leczenie gdy brak MP (proporcjonalnie do puli).
 *   Q1c  — brak uzupełnienia w oblężonym mieście (hex miasta lub garnizon).
 */

import type { City } from './cities';
import { isCivilianUnit } from '../units/setup';
import epokaTable from '../../data/epoka-ludnosc-manpower.json';
import miastoParams from '../../data/miasto-params.json';
import { civMatrixParam } from './civ-matrix';
import { formatCompactNumber } from '../ui/formatCompactNumber';

export interface EpokaManpowerRow {
  epoka: number;
  ludekNaLudka: number;
  manpowerNaLudka: number;
  manpowerNaJednostke: number;
}

export interface CityManpowerSnapshot {
  epoka: number;
  ludki: number;
  ludnoscAbsolutna: number;
  manpowerMax: number;
  manpowerBiezacy: number;
  kosztJednostki: number;
  /** Szacowana odnowa co turę (przy aktualnym max). */
  regenPerTurn: number;
  /** Ile jednostek można werbować przy pełnej puli (floor). */
  werbMaxPrzyPelnejPuli: number;
  /** Owner-wide ledger values (provided by the product caller when available). */
  empireAvailable?: number;
  empireOccupiedLiving?: number;
  empireReservedOrders?: number;
  empireMaximum?: number;
  empireOverLimit?: number;
}

const ROWS: readonly EpokaManpowerRow[] = (epokaTable as { epoki: EpokaManpowerRow[] }).epoki;

const MAX_EPOKA = 10;

type ParamRow = { wartosc?: number };

export interface ManpowerRegenParams {
  /** Procent manpowerMax dodawany co turę (0–100). Domyślnie 2. */
  regenProcMaxPerTurn: number;
  /** Gdy true — brak regen podczas oblężenia. */
  blockWhenBesieged: boolean;
}

const DEFAULT_REGEN: ManpowerRegenParams = {
  regenProcMaxPerTurn: 2,
  blockWhenBesieged: true,
};

export type ManpowerDifficulty = 'easy' | 'normal' | 'hard';

export interface ManpowerReplenishParams {
  /** Procent maxHP leczony co turę (0–100). Łatwy 40 / Normalny 30 / Trudny 20. */
  healPctMaxPerTurn: number;
}

const DEFAULT_REPLENISH_PCT: Record<ManpowerDifficulty, number> = {
  easy: 40,
  normal: 30,
  hard: 20,
};

/** Parametry uzupełniania HP z miasto-params.json (per trudność). */
export function loadManpowerReplenishParams(
  difficulty: ManpowerDifficulty = 'normal',
  raw: typeof miastoParams = miastoParams,
): ManpowerReplenishParams {
  const row = (raw as Record<string, unknown>).manpower_uzupelnienie_hp_proc_max_tura as
    | Record<string, unknown>
    | undefined;
  const pick = (key: ManpowerDifficulty): number => {
    const v = row?.[key];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) return v;
    const fb = row?.normal;
    if (typeof fb === 'number' && Number.isFinite(fb) && fb >= 0) return fb;
    return DEFAULT_REPLENISH_PCT[key];
  };
  return { healPctMaxPerTurn: Math.min(100, pick(difficulty)) };
}

export interface ManpowerHealUnit {
  id: string;
  ownerId: number;
  typeId: string;
  category: string;
  hp?: number;
  /** Canonical effective max HP cache; old saves may omit or contain a stale raw value. */
  hpMax?: number;
  /** Persistent building-path health bonus source (fraction is derived by the caller). */
  parametryBonusProc?: number;
  /** Persistent veteran health bonus source. */
  battlesSurvived?: number;
  q?: number;
  r?: number;
  inGarnizon?: boolean;
}

/** A queue entry whose MP was deducted when the order was paid. */
export interface ManpowerPaidOrder {
  ownerId: number;
  typeId: string;
  /** Historical MP deducted at purchase. Missing legacy entries keep current-cost behavior. */
  manpowerCostPaid?: number;
}

export interface EmpireManpowerLedger {
  maximum: number;
  /** Raw persisted free MP before applying the B cap. */
  available: number;
  occupiedLiving: number;
  reservedOrders: number;
  /** Maximum room for available MP after honoring every live/order reservation. */
  availableRoom: number;
  /** Free MP that can be clamped without deleting or repricing any unit/order. */
  availableOverLimit: number;
  /** Obligations alone exceed the current population/era maximum. */
  occupiedOverLimit: number;
  /** Explicitly surfaced legacy/transition overage; never clamped out of the report. */
  overLimit: number;
}

/** Free MP that can actually be spent after live and paid-order reservations. */
export function empireManpowerSpendable(ledger: EmpireManpowerLedger): number {
  if (ledger.overLimit > 0) return 0;
  return Math.min(ledger.available, ledger.availableRoom);
}

/**
 * One source of truth for the B invariant. Costs are evaluated at the current
 * owner era/matrix, and paid queue entries are reservations just like live units.
 * This is intentionally a read-only projection: callers must persist only the
 * available amount they actually spend or regenerate.
 */
export function empireManpowerLedger(
  cities: ReadonlyArray<Pick<City, 'ownerId' | 'population' | 'manpower'>>,
  liveUnits: ReadonlyArray<Pick<ManpowerHealUnit, 'ownerId' | 'typeId' | 'hp'>>,
  paidOrders: ReadonlyArray<ManpowerPaidOrder>,
  ownerId: number,
  epoka: number,
  maxMult = 1,
  costMult = maxMult,
): EmpireManpowerLedger {
  const maximum = cities.reduce((sum, city) => city.ownerId === ownerId
    ? sum + cityManpowerMax(city.population, epoka, maxMult) : sum, 0);
  const available = empireManpowerCurrent(cities, ownerId, epoka, maxMult);
  // Keep saved/legacy units without an HP value as living. Only an explicit
  // finite zero-or-lower HP confirms death and releases its ledger reservation.
  const occupiedLiving = liveUnits.reduce((sum, unit) => unit.ownerId === ownerId
    && (unit.hp == null || !Number.isFinite(unit.hp) || unit.hp > 0)
    ? sum + unitManpowerCostForType(unit.typeId, epoka, maxMult, costMult) : sum, 0);
  const reservedOrders = paidOrders.reduce((sum, order) => {
    if (order.ownerId !== ownerId) return sum;
    const currentCost = unitManpowerCostForType(order.typeId, epoka, maxMult, costMult);
    const recordedCost = Number.isSafeInteger(order.manpowerCostPaid) && (order.manpowerCostPaid ?? -1) >= 0
      ? order.manpowerCostPaid!
      : currentCost;
    // Keep at least the current live-unit requirement reserved until completion.
    // For legacy entries with no recorded purchase amount, preserve the old current-cost behavior.
    return sum + Math.max(currentCost, recordedCost);
  }, 0);
  const occupiedTotal = occupiedLiving + reservedOrders;
  const occupiedOverLimit = Math.max(0, occupiedTotal - maximum);
  const availableRoom = Math.max(0, maximum - occupiedTotal);
  const availableOverLimit = Math.max(0, available - availableRoom);
  const overLimit = occupiedOverLimit + availableOverLimit;
  return {
    maximum,
    available,
    occupiedLiving,
    reservedOrders,
    availableRoom,
    availableOverLimit,
    occupiedOverLimit,
    overLimit,
  };
}

export interface ManpowerAvailableClamp {
  before: number;
  after: number;
  removedFreeExcess: number;
  availableRoom: number;
  occupiedOverLimit: number;
}

/** Clamp only excess free MP; keeps all living units and paid orders intact. */
export function clampEmpireManpowerAvailable(
  cities: Array<Pick<City, 'id' | 'ownerId' | 'population' | 'manpower'>>,
  ownerId: number,
  epoka: number,
  occupied: number,
  maxMult = 1,
): ManpowerAvailableClamp {
  const ownerCities = cities.filter(city => city.ownerId === ownerId);
  const maximum = ownerCities.reduce((sum, city) => sum + cityManpowerMax(city.population, epoka, maxMult), 0);
  const before = ownerCities.reduce((sum, city) => sum + cityManpowerCurrent(city, epoka, maxMult), 0);
  const occupiedOverLimit = Math.max(0, occupied - maximum);
  const availableRoom = Math.max(0, maximum - occupied);
  let excess = Math.max(0, before - availableRoom);
  const removedFreeExcess = excess;
  const ordered = [...ownerCities].sort((a, b) => {
    const diff = cityManpowerCurrent(b, epoka, maxMult) - cityManpowerCurrent(a, epoka, maxMult);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });
  for (const city of ordered) {
    if (excess <= 0) break;
    const current = cityManpowerCurrent(city, epoka, maxMult);
    const take = Math.min(current, excess);
    city.manpower = current - take;
    excess -= take;
  }
  const after = ownerCities.reduce((sum, city) => sum + cityManpowerCurrent(city, epoka, maxMult), 0);
  return { before, after, removedFreeExcess, availableRoom, occupiedOverLimit };
}

/** Synchronizuje wynik leczenia z żywym obiektem RuntimeUnit przed zapisem gry. */
export function syncLiveUnitHp(
  units: Array<Pick<ManpowerHealUnit, 'id' | 'hp' | 'hpMax'>>,
  unitId: string,
  hp: number,
  hpMax: number,
): void {
  const live = units.find(unit => unit.id === unitId);
  if (!live) return;
  live.hp = hp;
  live.hpMax = hpMax;
}

type CityReplenishFields = Pick<City, 'id' | 'ownerId' | 'population' | 'manpower' | 'q' | 'r' | 'oblegane'>;

/** Jednostka w oblężonym mieście (hex własnego miasta z oblegane=true lub garnizon takiego miasta). */
export function isUnitInBesiegedLocation(
  unit: Pick<ManpowerHealUnit, 'ownerId' | 'q' | 'r' | 'inGarnizon'>,
  cities: ReadonlyArray<Pick<City, 'ownerId' | 'q' | 'r' | 'oblegane'>>,
): boolean {
  if (unit.q == null || unit.r == null) return false;
  const city = cities.find(c => c.q === unit.q && c.r === unit.r);
  if (!city || city.ownerId !== unit.ownerId) return false;
  return city.oblegane === true;
}

/** Klucz historyczny zachowany dla kompatybilności testów/narzędzi; leczenie nie jest już kolejkowane priorytetem. */
export function replenishmentUnitSortKey(
  unit: ManpowerHealUnit,
  cities: ReadonlyArray<Pick<City, 'ownerId' | 'q' | 'r' | 'oblegane'>>,
): number {
  if (isUnitInBesiegedLocation(unit, cities)) return 2;
  if (unit.inGarnizon === true) return 0;
  return 1;
}

export interface ManpowerReplenishResult {
  healedCount: number;
  totalMpSpent: number;
}

/** Ile HP można uleczyć w tej turze (cap wg trudności, bez kosztu MP). */
export function manpowerHealCapForTurn(
  maxHp: number,
  curHp: number,
  params: ManpowerReplenishParams,
): number {
  if (maxHp <= 0 || curHp <= 0 || curHp >= maxHp) return 0;
  const cap = Math.floor(maxHp * params.healPctMaxPerTurn / 100);
  return Math.max(0, Math.min(cap, maxHp - curHp));
}

/** Koszt Manpower za wskazane leczenie (proporcjonalnie do kosztu rekrutacji). */
export function manpowerCostForHeal(
  healHp: number,
  maxHp: number,
  unitCost: number,
): number {
  if (healHp <= 0 || maxHp <= 0 || unitCost <= 0) return 0;
  return Math.min(unitCost, Math.ceil((healHp / maxHp) * unitCost));
}

/** Maks. HP do uleczenia przy ograniczonej puli Manpower (częściowe leczenie). */
export function maxAffordableManpowerHeal(
  desiredHeal: number,
  maxHp: number,
  unitCost: number,
  availableMp: number,
): number {
  if (desiredHeal <= 0 || maxHp <= 0 || unitCost <= 0 || availableMp <= 0) return 0;
  return Math.min(desiredHeal, Math.floor(availableMp * maxHp / unitCost));
}

interface ReplenishmentCandidate {
  unit: ManpowerHealUnit;
  maxHp: number;
  curHp: number;
  unitCost: number;
  desiredHeal: number;
  desiredMp: number;
  allocatedMp: number;
  healHp: number;
}

/**
 * Rozdziela ograniczoną pulę MP proporcjonalnie do kosztu docelowego leczenia.
 * Zaokrąglenia pozostają domenowe: koszt leczenia używa ceil, a HP z budżetu floor.
 * Reszta po zaokrągleniach trafia do jednostki z największym niedoborem względem
 * jej proporcjonalnego udziału, dzięki czemu kolejność tablicy nie daje priorytetu.
 */
function allocateProportionalReplenishment(
  candidates: ReplenishmentCandidate[],
  availableMp: number,
): void {
  const totalDesiredMp = candidates.reduce((sum, candidate) => sum + candidate.desiredMp, 0);
  if (totalDesiredMp <= 0 || availableMp <= 0) return;

  if (totalDesiredMp <= availableMp) {
    for (const candidate of candidates) {
      candidate.allocatedMp = candidate.desiredMp;
      candidate.healHp = candidate.desiredHeal;
    }
    return;
  }

  for (const candidate of candidates) {
    candidate.allocatedMp = Math.floor(availableMp * candidate.desiredMp / totalDesiredMp);
    candidate.healHp = maxAffordableManpowerHeal(
      candidate.desiredHeal,
      candidate.maxHp,
      candidate.unitCost,
      candidate.allocatedMp,
    );
    candidate.allocatedMp = manpowerCostForHeal(
      candidate.healHp,
      candidate.maxHp,
      candidate.unitCost,
    );
  }

  let usedMp = candidates.reduce(
    (sum, candidate) => sum + manpowerCostForHeal(candidate.healHp, candidate.maxHp, candidate.unitCost),
    0,
  );
  let remainingMp = Math.max(0, availableMp - usedMp);
  const idealMp = (candidate: ReplenishmentCandidate): number =>
    availableMp * candidate.desiredMp / totalDesiredMp;

  while (remainingMp > 0) {
    const eligible = candidates
      .map((candidate, index) => ({ candidate, index }))
      .filter(({ candidate }) => candidate.healHp < candidate.desiredHeal)
      .sort((a, b) => {
        const gapDiff = (idealMp(b.candidate) - b.candidate.allocatedMp)
          - (idealMp(a.candidate) - a.candidate.allocatedMp);
        return gapDiff !== 0 ? gapDiff : a.candidate.unit.id.localeCompare(b.candidate.unit.id);
      });
    let advanced = false;
    for (const { candidate } of eligible) {
      const nextCost = manpowerCostForHeal(candidate.healHp + 1, candidate.maxHp, candidate.unitCost);
      const incrementalCost = nextCost - candidate.allocatedMp;
      if (incrementalCost <= remainingMp) {
        candidate.healHp += 1;
        candidate.allocatedMp = nextCost;
        usedMp += incrementalCost;
        remainingMp -= incrementalCost;
        advanced = true;
        break;
      }
    }
    if (!advanced) break;
  }
}

/**
 * Koniec tury (po tickManpowerRegen): leczy jednostki wojskowe z puli imperium.
 * Parytet gracz + AI. HP nigdy nie spada od tego mechanizmu — tylko wzrost (bitwa osobno).
 */
export function tickManpowerUnitReplenishment(
  cities: CityReplenishFields[],
  units: ManpowerHealUnit[],
  difficulty: ManpowerDifficulty,
  resolveOwnerEra: (ownerId: number) => number,
  resolveOwnerBonusy: (ownerId: number) => readonly CivBonusPoborLite[] | undefined,
  /**
   * Resolve the current effective max HP. The second argument is optional so
   * existing callers that only know a type id remain compatible, while the
   * live RuntimeUnit path can include persistent unit-specific bonuses.
   */
  getMaxHp: (typeId: string, unit?: ManpowerHealUnit) => number,
  rawMiastoParams?: typeof miastoParams,
  onUnitHpChanged?: (unitId: string, hp: number, hpMax: number) => void,
  resolveOwnerMatrix?: (ownerId: number) => ManpowerMatrixOverrides | undefined,
  availableCapByOwner?: ReadonlyMap<number, number>,
): ManpowerReplenishResult {
  const params = loadManpowerReplenishParams(difficulty, rawMiastoParams);
  if (params.healPctMaxPerTurn <= 0 || units.length === 0) {
    return { healedCount: 0, totalMpSpent: 0 };
  }

  const byOwner = new Map<number, ManpowerHealUnit[]>();
  for (const u of units) {
    if (isCivilianUnit(u)) continue;
    const list = byOwner.get(u.ownerId) ?? [];
    list.push(u);
    byOwner.set(u.ownerId, list);
  }

  let healedCount = 0;
  let totalMpSpent = 0;

  for (const [ownerId, ownerUnits] of byOwner) {
    const epoka = resolveOwnerEra(ownerId);
    const legacyMults = civManpowerMults(resolveOwnerBonusy(ownerId));
    const matrixMults = civManpowerMatrixMults(undefined, resolveOwnerMatrix?.(ownerId), legacyMults);
    const maxMult = matrixMults.maxMult;
    const costMult = matrixMults.costMult;
    let empireMp = empireManpowerCurrent(cities, ownerId, epoka, maxMult);
    if (availableCapByOwner?.has(ownerId)) {
      empireMp = Math.min(empireMp, Math.max(0, availableCapByOwner.get(ownerId) ?? 0));
    }

    const candidates: ReplenishmentCandidate[] = [];
    for (const u of ownerUnits) {
      if (isUnitInBesiegedLocation(u, cities)) continue;

      const resolvedMaxHp = getMaxHp(u.typeId, u);
      const maxHp = Number.isFinite(resolvedMaxHp) && resolvedMaxHp > 0
        ? resolvedMaxHp
        : (typeof u.hpMax === 'number' && Number.isFinite(u.hpMax) ? u.hpMax : 0);
      if (maxHp <= 0) continue;
      // Backfill old saves and overwrite stale raw/base caches before applying
      // the cap. This is what prevents a persistent +HP bonus from producing
      // the visible raw-max plateau.
      u.hpMax = maxHp;
      const curHp = u.hp == null
        ? maxHp
        : (Number.isFinite(u.hp) ? Math.max(0, Math.min(maxHp, u.hp)) : maxHp);
      // Normalize the live HP as well: old saves may contain a raw/stale value
      // above the canonical effective maximum, which must not suppress the
      // clamp or leak an impossible value into the next save.
      u.hp = curHp;
      if (curHp <= 0 || curHp >= maxHp) continue;

      const unitCost = unitManpowerCostForType(u.typeId, epoka, maxMult, costMult);
      if (isScoutTypeId(u.typeId)) continue;

      const desiredHeal = manpowerHealCapForTurn(maxHp, curHp, params);
      if (desiredHeal <= 0) continue;
      if (unitCost === 0) {
        u.hp = Math.min(maxHp, curHp + desiredHeal);
        onUnitHpChanged?.(u.id, u.hp, maxHp);
        healedCount++;
        continue;
      }

      const desiredMp = manpowerCostForHeal(desiredHeal, maxHp, unitCost);
      if (desiredMp <= 0) continue;
      candidates.push({
        unit: u,
        maxHp,
        curHp,
        unitCost,
        desiredHeal,
        desiredMp,
        allocatedMp: 0,
        healHp: 0,
      });
    }

    allocateProportionalReplenishment(candidates, empireMp);
    for (const candidate of candidates) {
      const { unit: u, maxHp, curHp, unitCost, healHp } = candidate;
      if (healHp <= 0) continue;
      const mpCost = manpowerCostForHeal(healHp, maxHp, unitCost);
      if (mpCost <= 0) continue;
      if (!deductManpowerFromEmpire(cities, ownerId, epoka, mpCost, maxMult)) continue;

      empireMp -= mpCost;
      totalMpSpent += mpCost;
      u.hp = Math.min(maxHp, curHp + healHp);
      onUnitHpChanged?.(u.id, u.hp, maxHp);
      healedCount++;
    }
  }

  return { healedCount, totalMpSpent };
}

/** Parametry odnowy Manpower z miasto-params.json (Panel-B). */
export function loadManpowerRegenParams(
  raw: typeof miastoParams = miastoParams,
): ManpowerRegenParams {
  const pct = (raw as Record<string, ParamRow>).manpower_regen_proc_max_tura?.wartosc;
  const block = (raw as Record<string, ParamRow>).manpower_regen_blok_oblezenie?.wartosc;
  return {
    regenProcMaxPerTurn: typeof pct === 'number' && pct >= 0 ? pct : DEFAULT_REGEN.regenProcMaxPerTurn,
    blockWhenBesieged: block === undefined ? true : block !== 0,
  };
}

/** Bonus cywilizacji wpływający na odnowę poboru (civs.json). */
export interface CivBonusPoborLite {
  typ?: string;
  /** jednostka_specjalna: string[] (tokeny-fix); inne typy bonusow: number. */
  wartosc?: number | string | string[];
  realizuje?: string;
}

export interface ManpowerMatrixOverrides {
  mp_regen_proc?: number;
  mp_max_proc?: number;
  mp_koszt_jednostki_proc?: number;
}

export interface CivManpowerMultipliers {
  regenMult: number;
  maxMult: number;
  costMult: number;
}

/** Legacy civ-bonus compatibility helper; matrix-only source makes it neutral. */
export function civManpowerRegenMult(
  _bonusy?: readonly CivBonusPoborLite[],
): number {
  return 1;
}

/** Legacy civ-bonus compatibility helper; matrix-only source makes it neutral. */
export function civManpowerMaxMult(
  _bonusy?: readonly CivBonusPoborLite[],
): number {
  return 1;
}

/** Legacy civ-bonus compatibility API; all fields are neutral. */
export function civManpowerMults(
  _bonusy?: readonly CivBonusPoborLite[],
): CivManpowerMultipliers {
  return { regenMult: 1, maxMult: 1, costMult: 1 };
}

function matrixMultiplier(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, 1 + value)
    : 1;
}

/**
 * Resolve the exact civilization-matrix manpower fields. `overrides` is used by
 * focused tests and keeps test fixtures independent from civ-matrix.json.
 * The legacy fallback parameter is retained for call compatibility only and is
 * intentionally ignored; a missing owner/matrix field is neutral.
 */
export function civManpowerMatrixMults(
  civKey: string | undefined,
  overrides?: ManpowerMatrixOverrides,
  _legacyFallback: CivManpowerMultipliers = { regenMult: 1, maxMult: 1, costMult: 1 },
): CivManpowerMultipliers {
  const read = (field: keyof ManpowerMatrixOverrides): number | undefined => {
    if (overrides && overrides[field] !== undefined) return overrides[field];
    if (!civKey) return undefined;
    return civMatrixParam(civKey, field);
  };
  return {
    regenMult: matrixMultiplier(read('mp_regen_proc')),
    maxMult: matrixMultiplier(read('mp_max_proc')),
    costMult: matrixMultiplier(read('mp_koszt_jednostki_proc')),
  };
}

function scaledManpower(base: number, maxMult: number): number {
  return Math.floor(base * Math.max(0, Number.isFinite(maxMult) ? maxMult : 1));
}

/** Ile MP miasto odzyska w tej turze (przed limitem cap). */
export function manpowerRegenGain(
  ludki: number,
  epoka: number,
  params: ManpowerRegenParams = DEFAULT_REGEN,
  regenMult = 1,
  maxMult = 1,
): number {
  const max = cityManpowerMax(ludki, epoka, maxMult);
  if (max <= 0 || params.regenProcMaxPerTurn <= 0) return 0;
  const pct = Math.min(100, params.regenProcMaxPerTurn) / 100;
  return Math.floor(max * pct * Math.max(0, regenMult));
}

/**
 * Koniec tury: uzupełnij Manpower w kierunku max.
 * Model domyślny: +regenProcMaxPerTurn% max/turę (np. 2% → pełna pula w ~50 turach od zera).
 */
export function tickManpowerRegen(
  city: Pick<City, 'population' | 'manpower' | 'oblegane'>,
  epoka: number,
  params: ManpowerRegenParams = DEFAULT_REGEN,
  regenMult = 1,
  maxMult = 1,
  sharedAvailableRoom = Number.POSITIVE_INFINITY,
): number {
  const max = cityManpowerMax(city.population, epoka, maxMult);
  const cur = cityManpowerCurrent(city, epoka, maxMult);
  if (cur >= max) return max;
  if (params.blockWhenBesieged && city.oblegane) return cur;
  const gain = manpowerRegenGain(city.population, epoka, params, regenMult, maxMult);
  if (gain <= 0) return cur;
  return Math.min(max, cur + gain, cur + Math.max(0, sharedAvailableRoom));
}

/** Epoka imperium → wiersz tabeli (clamp 1..10). */
export function epokaManpowerRow(epoka: number): EpokaManpowerRow {
  const e = Math.max(1, Math.min(MAX_EPOKA, Math.floor(epoka) || 1));
  return ROWS.find(r => r.epoka === e) ?? ROWS[0]!;
}

export function clampLudki(population: number): number {
  return Math.max(1, Math.floor(population) || 1);
}

/** Ludność absolutna miasta (ludzie). */
export function cityLudnoscAbsolutna(ludki: number, epoka: number): number {
  const row = epokaManpowerRow(epoka);
  return clampLudki(ludki) * row.ludekNaLudka;
}

/** Etykieta UI: slot populacji miasta → obywatel(e). */
export function formatObywateleLabel(count: number): string {
  const n = Math.max(0, Math.floor(count));
  if (n === 1) return '1 obywatel';
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) return `${n} obywatele`;
  return `${n} obywateli`;
}

/** Maksymalna pula Manpower przy danej liczbie ludków i epoce. */
export function cityManpowerMax(ludki: number, epoka: number, maxMult = 1): number {
  const row = epokaManpowerRow(epoka);
  return scaledManpower(clampLudki(ludki) * row.manpowerNaLudka, maxMult);
}

/** typeId z units.json (pole Jednostka) — zwiadowca nie zużywa puli Manpower. */
export const SCOUT_TYPE_ID = 'Zwiadowca';

export function isScoutTypeId(typeId: string | undefined): boolean {
  return typeId === SCOUT_TYPE_ID;
}

/** Koszt Manpower jednej jednostki wojskowej (= pełny slot manpower w epoce × bonus cyw.). */
export function unitManpowerCost(epoka: number, maxMult = 1): number {
  return scaledManpower(epokaManpowerRow(epoka).manpowerNaJednostke, maxMult);
}

/** Koszt Manpower per typ jednostki (Zwiadowca = 0; reszta jak unitManpowerCost). */
export function unitManpowerCostForType(
  typeId: string | undefined,
  epoka: number,
  maxMult = 1,
  costMult = maxMult,
): number {
  if (isScoutTypeId(typeId)) return 0;
  return unitManpowerCost(epoka, costMult);
}

/** Bieżąca pula: zapisana w city.manpower lub domyślnie max. */
export function cityManpowerCurrent(
  city: Pick<City, 'population' | 'manpower'>,
  epoka: number,
  maxMult = 1,
): number {
  const max = cityManpowerMax(city.population, epoka, maxMult);
  if (city.manpower === undefined || !Number.isFinite(city.manpower)) return max;
  return Math.max(0, Math.min(max, Math.floor(city.manpower)));
}

/** Sumy imperium do wpływu (Pobór = ludność abs. + rekruci). */
export interface EmpirePoborTotals {
  sumaLudkow: number;
  ludnoscAbsolutna: number;
  rekruci: number;
  poborRaw: number;
}

export function empireSumaLudkow(
  cities: ReadonlyArray<Pick<City, 'ownerId' | 'population'>>,
  ownerId: number,
): number {
  let suma = 0;
  for (const c of cities) {
    if (c.ownerId !== ownerId) continue;
    suma += clampLudki(c.population);
  }
  return suma;
}

/** Ekwiwalent jednostek z bieżącej puli rekrutów (kanon P-A Power). */
export function rekrutUnitEquivalents(rekruci: number, epoka: number, maxMult = 1): number {
  const cost = unitManpowerCost(epoka, maxMult);
  if (cost <= 0) return 0;
  return Math.floor(Math.max(0, rekruci) / cost);
}

export function empirePoborTotals(
  cities: ReadonlyArray<Pick<City, 'ownerId' | 'population' | 'manpower'>>,
  ownerId: number,
  epoka: number,
  maxMult = 1,
): EmpirePoborTotals {
  let sumaLudkow = 0;
  let ludnoscAbsolutna = 0;
  let rekruci = 0;
  for (const c of cities) {
    if (c.ownerId !== ownerId) continue;
    sumaLudkow += clampLudki(c.population);
    ludnoscAbsolutna += cityLudnoscAbsolutna(c.population, epoka);
    rekruci += cityManpowerCurrent(c, epoka, maxMult);
  }
  return { sumaLudkow, ludnoscAbsolutna, rekruci, poborRaw: ludnoscAbsolutna + rekruci };
}

export function cityManpowerSnapshot(
  city: Pick<City, 'population' | 'manpower'>,
  epoka: number,
  regenMult = 1,
  maxMult = 1,
  costMult = maxMult,
): CityManpowerSnapshot {
  const ludki = clampLudki(city.population);
  const row = epokaManpowerRow(epoka);
  const ludnoscAbsolutna = ludki * row.ludekNaLudka;
  const manpowerMax = scaledManpower(ludki * row.manpowerNaLudka, maxMult);
  const kosztJednostki = scaledManpower(row.manpowerNaJednostke, costMult);
  const manpowerBiezacy = cityManpowerCurrent(city, epoka, maxMult);
  const regenParams = loadManpowerRegenParams();
  return {
    epoka: row.epoka,
    ludki,
    ludnoscAbsolutna,
    manpowerMax,
    manpowerBiezacy,
    kosztJednostki,
    regenPerTurn: manpowerRegenGain(ludki, epoka, regenParams, regenMult, maxMult),
    werbMaxPrzyPelnejPuli: kosztJednostki > 0
      ? Math.floor(manpowerMax / kosztJednostki)
      : 0,
  };
}

export function canAffordUnitManpower(
  city: Pick<City, 'population' | 'manpower'>,
  epoka: number,
  maxMult = 1,
  typeId?: string,
  costMult = maxMult,
): boolean {
  const cost = unitManpowerCostForType(typeId, epoka, maxMult, costMult);
  if (cost <= 0) return true;
  return cityManpowerCurrent(city, epoka, maxMult) >= cost;
}

/** Suma bieżącej puli rekrutów imperium (wszystkie miasta ownera). */
export function empireManpowerCurrent(
  cities: ReadonlyArray<Pick<City, 'ownerId' | 'population' | 'manpower'>>,
  ownerId: number,
  epoka: number,
  maxMult = 1,
): number {
  return empirePoborTotals(cities, ownerId, epoka, maxMult).rekruci;
}

type CityRecruitFields = Pick<City, 'id' | 'ownerId' | 'population' | 'manpower'>;

/** Ściąga Manpower z puli imperium (suma city.manpower) — bez wiązania z miastem rekrutującym. */
export function deductManpowerFromEmpire(
  cities: CityRecruitFields[],
  ownerId: number,
  epoka: number,
  amount: number,
  maxMult = 1,
): boolean {
  if (amount <= 0) return true;
  if (empireManpowerCurrent(cities, ownerId, epoka, maxMult) < amount) return false;
  let remaining = amount;
  const ownerCities = cities.filter(c => c.ownerId === ownerId);
  const sorted = [...ownerCities].sort((a, b) => {
    const curDiff = cityManpowerCurrent(b, epoka, maxMult) - cityManpowerCurrent(a, epoka, maxMult);
    return curDiff !== 0 ? curDiff : a.id.localeCompare(b.id);
  });
  for (const c of sorted) {
    if (remaining <= 0) break;
    const cur = cityManpowerCurrent(c, epoka, maxMult);
    const take = Math.min(cur, remaining);
    if (take > 0) {
      c.manpower = cur - take;
      remaining -= take;
    }
  }
  return remaining <= 0;
}

/** Zwraca Manpower do puli imperium (rozdziela po miastach z wolnym cap). */
export function refundManpowerToEmpire(
  cities: CityRecruitFields[],
  ownerId: number,
  epoka: number,
  amount: number,
  maxMult = 1,
): void {
  if (amount <= 0) return;
  let remaining = amount;
  const ownerCities = cities.filter(c => c.ownerId === ownerId);
  const sorted = [...ownerCities].sort((a, b) => {
    const roomA = cityManpowerMax(a.population, epoka, maxMult)
      - cityManpowerCurrent(a, epoka, maxMult);
    const roomB = cityManpowerMax(b.population, epoka, maxMult)
      - cityManpowerCurrent(b, epoka, maxMult);
    const roomDiff = roomB - roomA;
    return roomDiff !== 0 ? roomDiff : a.id.localeCompare(b.id);
  });
  for (const c of sorted) {
    if (remaining <= 0) break;
    const max = cityManpowerMax(c.population, epoka, maxMult);
    const cur = cityManpowerCurrent(c, epoka, maxMult);
    const room = max - cur;
    if (room <= 0) continue;
    const add = Math.min(room, remaining);
    c.manpower = cur + add;
    remaining -= add;
  }
}

/**
 * Werb jednostki: koszt tylko z puli Manpower imperium (suma po miastach).
 * Ludność miasta (obywatele) NIE maleje przy rekrutacji — spada wyłącznie przy zakładaniu miasta.
 */
export function canAffordUnitManpowerEmpire(
  cities: ReadonlyArray<CityRecruitFields>,
  ownerId: number,
  _recruitingCity: CityRecruitFields,
  epoka: number,
  _popCost = 0,
  maxMult = 1,
  typeId?: string,
  costMult = maxMult,
  ledger?: EmpireManpowerLedger,
): boolean {
  const kosztManpower = unitManpowerCostForType(typeId, epoka, maxMult, costMult);
  if (ledger && ledger.overLimit > 0) return false;
  if (kosztManpower <= 0) return true;
  const spendable = Math.min(
    empireManpowerCurrent(cities, ownerId, epoka, maxMult),
    ledger?.availableRoom ?? Number.POSITIVE_INFINITY,
  );
  return spendable >= kosztManpower;
}

/** Odejmuje koszt rekrutów z puli imperium. Mutuje `cities`. */
export function tryDeductUnitSpawnCostsEmpire(
  cities: CityRecruitFields[],
  recruitingCityId: string,
  ownerId: number,
  epoka: number,
  _popCost = 0,
  maxMult = 1,
  typeId?: string,
  costMult = maxMult,
  ledger?: EmpireManpowerLedger,
): UnitSpawnDeduction {
  const recruitingCity = cities.find(c => c.id === recruitingCityId && c.ownerId === ownerId);
  const kosztManpower = unitManpowerCostForType(typeId, epoka, maxMult, costMult);
  const recruitingMp = recruitingCity
    ? cityManpowerCurrent(recruitingCity, epoka, maxMult)
    : 0;
  const recruitingPop = recruitingCity?.population ?? 0;
  if (!recruitingCity) {
    return {
      ok: false,
      population: 0,
      manpower: 0,
      kosztManpower,
      reason: 'brak_manpower',
    };
  }
  const spendable = Math.min(
    empireManpowerCurrent(cities, ownerId, epoka, maxMult),
    ledger?.availableRoom ?? Number.POSITIVE_INFINITY,
  );
  if (kosztManpower > 0 && ((ledger?.overLimit ?? 0) > 0 || spendable < kosztManpower
    || !deductManpowerFromEmpire(cities, ownerId, epoka, kosztManpower, maxMult))) {
    return {
      ok: false,
      population: recruitingPop,
      manpower: recruitingMp,
      kosztManpower,
      reason: 'brak_manpower',
    };
  }

  return {
    ok: true,
    population: recruitingPop,
    manpower: cityManpowerCurrent(recruitingCity, epoka, maxMult),
    kosztManpower,
  };
}

export type UnitSpawnBlockReason = 'brak_manpower' | 'brak_ludnosci';

export interface UnitSpawnDeduction {
  ok: boolean;
  population: number;
  manpower: number;
  kosztManpower: number;
  reason?: UnitSpawnBlockReason;
}

/**
 * Werb jednostki (pojedyncze miasto — testy / legacy): tylko −koszt Manpower z puli miasta.
 * W grze używaj tryDeductUnitSpawnCostsEmpire (pula imperium).
 */
export function tryDeductUnitSpawnCosts(
  city: Pick<City, 'population' | 'manpower'>,
  epoka: number,
  popCost = 0,
  maxMult = 1,
  typeId?: string,
  costMult = maxMult,
): UnitSpawnDeduction {
  const kosztManpower = unitManpowerCostForType(typeId, epoka, maxMult, costMult);
  const cur = cityManpowerCurrent(city, epoka, maxMult);
  if (cur < kosztManpower) {
    return {
      ok: false,
      population: city.population,
      manpower: cur,
      kosztManpower,
      reason: 'brak_manpower',
    };
  }
  if (popCost > 0 && city.population <= popCost) {
    return {
      ok: false,
      population: city.population,
      manpower: cur,
      kosztManpower,
      reason: 'brak_ludnosci',
    };
  }
  return {
    ok: true,
    population: city.population - popCost,
    manpower: cur - kosztManpower,
    kosztManpower,
  };
}

/**
 * Odwrotność werbu — zwrot kosztu przy rozwiązaniu jednostki (disband).
 * Ludność wraca do miasta docelowego; Manpower — do puli (clamp do max).
 */
export function refundUnitSpawnToCity(
  city: Pick<City, 'population' | 'manpower'>,
  epoka: number,
  popCost = 1,
  popCap?: number,
  maxMult = 1,
  typeId?: string,
  costMult = maxMult,
): { population: number; manpower: number } {
  const mpRefund = unitManpowerCostForType(typeId, epoka, maxMult, costMult);
  const rawPop = city.population + popCost;
  const population = popCap != null ? Math.min(popCap, rawPop) : rawPop;
  const max = cityManpowerMax(population, epoka, maxMult);
  const manpower = Math.min(max, cityManpowerCurrent(city, epoka, maxMult) + mpRefund);
  return { population, manpower };
}

/**
 * Po wzroście ludności: dokład do puli różnicę max; przy spadku — clamp do nowego max.
 */
export function refreshManpowerAfterPopChange(
  city: Pick<City, 'population' | 'manpower'>,
  epoka: number,
  previousPop?: number,
  maxMult = 1,
): number {
  const max = cityManpowerMax(city.population, epoka, maxMult);
  const cur = cityManpowerCurrent(city, epoka, maxMult);
  if (previousPop !== undefined && previousPop !== city.population) {
    const oldMax = cityManpowerMax(previousPop, epoka, maxMult);
    if (city.population > previousPop) {
      return Math.min(max, cur + (max - oldMax));
    }
    return Math.min(cur, max);
  }
  return max;
}

/** Po rekrutacji / uzupełnieniu — zwraca nową wartość puli (nie mutuje city). */
export function spendManpower(
  city: Pick<City, 'population' | 'manpower'>,
  epoka: number,
  amount?: number,
  maxMult = 1,
  costMult = maxMult,
): number {
  const cost = amount ?? unitManpowerCost(epoka, costMult);
  const cur = cityManpowerCurrent(city, epoka, maxMult);
  return Math.max(0, cur - cost);
}

/** Skrócony zapis do UI (PL). */
export function formatPopulationAbs(n: number): string {
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return (m >= 10 ? Math.round(m) : Math.round(m * 10) / 10) + ' mln';
  }
  if (n >= 1_000) {
    const t = n / 1_000;
    return (t >= 100 ? Math.round(t) : Math.round(t * 10) / 10) + ' tys.';
  }
  return String(n);
}

export function formatManpower(n: number): string {
  return formatPopulationAbs(n);
}

/**
 * R-WEB-MANPOWER-ABBREV-PANELS-Q1 — prezentacja Manpower/ludności w panelach UI: wspólny
 * format k/M (`formatCompactNumber`), jak w HUD. Tylko prezentacja; `formatManpower`
 * („tys./mln") zostaje bez zmian dla testów i logów.
 */
export function formatManpowerCompact(n: number): string {
  return formatCompactNumber(n);
}

/** Eksport tabeli (testy / narzędzia). */
export function allEpokaManpowerRows(): readonly EpokaManpowerRow[] {
  return ROWS;
}
