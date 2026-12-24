/**
 * controller/unitCard.ts — karta jednostki z mostu (`GetUnitCard`, R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223).
 *
 * Web (pin `07d2fbd72`): `unitCardCombatFor` (`gra/src/main.ts:33134`) i `unitCardCombatDisplay`
 * (`gra/src/game/unit-card-stats.ts:97`). Liczy to Rust (`bridge.rs` `GetUnitCard` → `BridgeResponse.unitCard`);
 * front wysyła komendę i waliduje odpowiedź w runtime. Bez logiki gry i bez rzutowań `as unknown as`.
 * HUD nie jest podłączony w tej rundzie (D2).
 */
import type { UnitCardBadgesDto, UnitCardCombatDisplayDto } from '../viewmodel/types.ts';
import type { UnitCardBridgeDto, UnitCardVitalsBridgeDto } from './bridgeTypes.ts';

/** Nazwa luki: premia pancerza (`pancerzBonusProc`) nie jest w stanie silnika; patrz `view-model/src/unit_card.rs`. */
export const GAP_PANCERZ_BONUS_PROC = 'pancerzBonusProc';
/** Znane nazwy luk. Nieznana nazwa oznacza rozjazd kontraktu. */
const KNOWN_GAPS: readonly string[] = [GAP_PANCERZ_BONUS_PROC];

/** Błąd dekodowania odpowiedzi `unitCard` (rozjazd kontraktu albo złe id). */
export class UnitCardDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnitCardDecodeError';
  }
}

const UNIT_CARD_KEYS = ['unitId', 'unitType', 'combat', 'badges', 'vitals', 'gaps'] as const;
const COMBAT_NUMBER_KEYS = [
  'atakBase', 'atakEffective', 'obronaBase', 'obronaEffective',
  'hpMaxBase', 'hpMaxEffective', 'pancerzBase', 'pancerzEffective',
  'weaponDamageBase', 'weaponDamageEffective', 'piercingBase', 'piercingEffective',
  'chargeBonusBase', 'chargeBonusEffective', 'missileAttackBase', 'missileAttackEffective',
  'rangedDamageMult',
] as const;
const COMBAT_KEYS = [...COMBAT_NUMBER_KEYS, 'typ', 'jednostka'] as const;
const BADGE_KEYS = ['softPath', 'armorPath', 'veteranStars'] as const;
const VITALS_KEYS = ['hp', 'hpMax', 'ruchLeft', 'ruchMax', 'mov', 'rng'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Dokładnie te klucze, bez nadmiarowych (Rust: `deny_unknown_fields`). */
function hasExactKeys(obj: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(obj);
  return own.length === keys.length && keys.every((k) => Object.prototype.hasOwnProperty.call(obj, k));
}

function finiteNumber(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new UnitCardDecodeError(`unitCard: ${where} musi być skończoną liczbą, dostałem ${String(value)}.`);
  }
  return value;
}

function badgeLevel(value: unknown, where: string): 0 | 1 | 2 | 3 {
  if (value === 0 || value === 1 || value === 2 || value === 3) return value;
  throw new UnitCardDecodeError(`unitCard: ${where} musi być całkowitym poziomem 0-3, dostałem ${String(value)}.`);
}

function decodeCombat(raw: unknown): UnitCardCombatDisplayDto {
  if (!isRecord(raw) || !hasExactKeys(raw, COMBAT_KEYS)) {
    throw new UnitCardDecodeError('unitCard: combat musi mieć dokładnie pola z UnitCardCombatDisplayDto.');
  }
  const { typ, jednostka } = raw;
  if (typeof typ !== 'string' || typeof jednostka !== 'string') {
    throw new UnitCardDecodeError('unitCard: combat.typ i combat.jednostka muszą być napisami.');
  }
  return {
    atakBase: finiteNumber(raw.atakBase, 'combat.atakBase'),
    atakEffective: finiteNumber(raw.atakEffective, 'combat.atakEffective'),
    obronaBase: finiteNumber(raw.obronaBase, 'combat.obronaBase'),
    obronaEffective: finiteNumber(raw.obronaEffective, 'combat.obronaEffective'),
    hpMaxBase: finiteNumber(raw.hpMaxBase, 'combat.hpMaxBase'),
    hpMaxEffective: finiteNumber(raw.hpMaxEffective, 'combat.hpMaxEffective'),
    pancerzBase: finiteNumber(raw.pancerzBase, 'combat.pancerzBase'),
    pancerzEffective: finiteNumber(raw.pancerzEffective, 'combat.pancerzEffective'),
    weaponDamageBase: finiteNumber(raw.weaponDamageBase, 'combat.weaponDamageBase'),
    weaponDamageEffective: finiteNumber(raw.weaponDamageEffective, 'combat.weaponDamageEffective'),
    piercingBase: finiteNumber(raw.piercingBase, 'combat.piercingBase'),
    piercingEffective: finiteNumber(raw.piercingEffective, 'combat.piercingEffective'),
    chargeBonusBase: finiteNumber(raw.chargeBonusBase, 'combat.chargeBonusBase'),
    chargeBonusEffective: finiteNumber(raw.chargeBonusEffective, 'combat.chargeBonusEffective'),
    missileAttackBase: finiteNumber(raw.missileAttackBase, 'combat.missileAttackBase'),
    missileAttackEffective: finiteNumber(raw.missileAttackEffective, 'combat.missileAttackEffective'),
    typ,
    jednostka,
    rangedDamageMult: finiteNumber(raw.rangedDamageMult, 'combat.rangedDamageMult'),
  };
}

function decodeBadges(raw: unknown): UnitCardBadgesDto {
  if (!isRecord(raw) || !hasExactKeys(raw, BADGE_KEYS)) {
    throw new UnitCardDecodeError('unitCard: badges musi mieć dokładnie pola softPath, armorPath, veteranStars.');
  }
  return {
    softPath: badgeLevel(raw.softPath, 'badges.softPath'),
    armorPath: badgeLevel(raw.armorPath, 'badges.armorPath'),
    veteranStars: badgeLevel(raw.veteranStars, 'badges.veteranStars'),
  };
}

function decodeVitals(raw: unknown): UnitCardVitalsBridgeDto {
  if (!isRecord(raw) || !hasExactKeys(raw, VITALS_KEYS)) {
    throw new UnitCardDecodeError('unitCard: vitals musi mieć dokładnie pola hp, hpMax, ruchLeft, ruchMax, mov, rng.');
  }
  return {
    hp: finiteNumber(raw.hp, 'vitals.hp'),
    hpMax: finiteNumber(raw.hpMax, 'vitals.hpMax'),
    ruchLeft: finiteNumber(raw.ruchLeft, 'vitals.ruchLeft'),
    ruchMax: finiteNumber(raw.ruchMax, 'vitals.ruchMax'),
    mov: finiteNumber(raw.mov, 'vitals.mov'),
    rng: finiteNumber(raw.rng, 'vitals.rng'),
  };
}

/**
 * Waliduje `unitCard` odpowiedzi `GetUnitCard` względem żądanego id. Brak pola, obce id, nadmiarowe klucze,
 * nieskończone liczby, poziomy odznak spoza 0-3 i nieznane nazwy luk są błędem `UnitCardDecodeError`.
 */
export function decodeUnitCardResponse(response: unknown, requestedUnitId: number): UnitCardBridgeDto {
  if (!isRecord(response)) throw new UnitCardDecodeError('unitCard: odpowiedź mostu nie jest obiektem.');
  const raw = response.unitCard;
  if (raw === undefined) {
    throw new UnitCardDecodeError('unitCard: odpowiedź mostu nie zawiera pola unitCard (silnik bez GetUnitCard?).');
  }
  if (!isRecord(raw) || !hasExactKeys(raw, UNIT_CARD_KEYS)) {
    throw new UnitCardDecodeError('unitCard: pole unitCard musi mieć dokładnie pola z UnitCardDto.');
  }
  const unitId = raw.unitId;
  if (typeof unitId !== 'number' || !Number.isSafeInteger(unitId) || unitId < 0) {
    throw new UnitCardDecodeError(`unitCard: unitId musi być nieujemną liczbą całkowitą, dostałem ${String(unitId)}.`);
  }
  if (unitId !== requestedUnitId) {
    throw new UnitCardDecodeError(`unitCard: odpowiedź dotyczy jednostki ${unitId}, żądano ${requestedUnitId}.`);
  }
  const unitType = raw.unitType;
  if (typeof unitType !== 'string') throw new UnitCardDecodeError('unitCard: unitType musi być napisem.');
  const gaps = raw.gaps;
  if (!Array.isArray(gaps) || !gaps.every((g): g is string => typeof g === 'string')) {
    throw new UnitCardDecodeError('unitCard: gaps musi być tablicą napisów.');
  }
  for (const gap of gaps) {
    if (!KNOWN_GAPS.includes(gap)) throw new UnitCardDecodeError(`unitCard: nieznana luka "${gap}".`);
  }
  return {
    unitId,
    unitType,
    combat: decodeCombat(raw.combat),
    badges: decodeBadges(raw.badges),
    vitals: decodeVitals(raw.vitals),
    gaps: [...gaps],
  };
}
