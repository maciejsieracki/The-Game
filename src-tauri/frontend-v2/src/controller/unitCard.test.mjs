import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeUnitCardResponse, GAP_PANCERZ_BONUS_PROC, UnitCardDecodeError } from './unitCard.ts';
import { getUnitCard } from './bridgeTypes.ts';

/**
 * Odpowiedź mostu w kształcie `BridgeResponse.unitCard` (camelCase). Wartości z wektora weba „budynki+weteran”
 * (`unitCardCombatDisplay`, pin 07d2fbd72: parametry 20, battlesSurvived 2, Wojownik): atak 5.4, hpMax 29.7,
 * weaponDamage/piercing tylko weteran (4.6 / 1.2), charge 2.7; luka pancerza.
 */
const unitCard = (overrides = {}) => ({
  unitId: 7,
  unitType: 'Wojownik',
  combat: {
    atakBase: 4, atakEffective: 5.4, obronaBase: 4, obronaEffective: 5.4,
    hpMaxBase: 22, hpMaxEffective: 29.7, pancerzBase: 2, pancerzEffective: 2,
    weaponDamageBase: 4, weaponDamageEffective: 4.6, piercingBase: 1, piercingEffective: 1.2,
    chargeBonusBase: 2, chargeBonusEffective: 2.7, missileAttackBase: 0, missileAttackEffective: 0,
    typ: 'Swordsman', jednostka: 'Wojownik', rangedDamageMult: 1,
  },
  badges: { softPath: 1, armorPath: 0, veteranStars: 2 },
  vitals: { hp: 29.7, hpMax: 29.7, ruchLeft: 2, ruchMax: 2, mov: 2, rng: 0 },
  gaps: [GAP_PANCERZ_BONUS_PROC],
  ...overrides,
});
const response = (uc) => ({ contractVersion: 1, requestId: 'r', result: { kind: 'state', state: {} }, unitCard: uc });

test('getUnitCard buduje komendę get_unit_card z id u64', () => {
  assert.deepEqual(getUnitCard(5), { kind: 'get_unit_card', unit_id: 5 });
  assert.deepEqual(getUnitCard(0), { kind: 'get_unit_card', unit_id: 0 });
});

test('getUnitCard odrzuca id, które nie jest nieujemną liczbą całkowitą bezpiecznego zakresu', () => {
  for (const bad of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53]) {
    assert.throws(() => getUnitCard(bad), RangeError, `powinno odrzucić ${String(bad)}`);
  }
});

test('decodeUnitCardResponse przyjmuje kształt z mostu i zwraca te same pola', () => {
  const decoded = decodeUnitCardResponse(response(unitCard()), 7);
  assert.deepEqual(decoded, unitCard());
  assert.equal(decoded.combat.weaponDamageEffective, 4.6, 'bonus budynków nie wchodzi do obrażeń');
});

test('decodeUnitCardResponse odrzuca odpowiedź bez unitCard', () => {
  assert.throws(() => decodeUnitCardResponse({ contractVersion: 1, result: {} }, 7), UnitCardDecodeError);
});

test('decodeUnitCardResponse odrzuca obce albo inne id niż żądane', () => {
  assert.throws(() => decodeUnitCardResponse(response(unitCard({ unitId: 8 })), 7), /żądano 7/);
});

test('decodeUnitCardResponse odrzuca nadmiarowe i brakujące klucze', () => {
  assert.throws(() => decodeUnitCardResponse(response(unitCard({ status: {} })), 7), UnitCardDecodeError);
  const { gaps, ...withoutGaps } = unitCard();
  assert.throws(() => decodeUnitCardResponse(response(withoutGaps), 7), UnitCardDecodeError);
  const { typ, ...combatWithoutTyp } = unitCard().combat;
  assert.throws(() => decodeUnitCardResponse(response(unitCard({ combat: combatWithoutTyp })), 7), UnitCardDecodeError);
});

test('decodeUnitCardResponse odrzuca liczby nieskończone i poziomy odznak spoza 0-3', () => {
  const nan = unitCard();
  nan.combat.pancerzEffective = Number.NaN;
  assert.throws(() => decodeUnitCardResponse(response(nan), 7), /combat\.pancerzEffective/);
  assert.throws(() => decodeUnitCardResponse(response(unitCard({ badges: { softPath: 1, armorPath: 0, veteranStars: 4 } })), 7), /veteranStars/);
  assert.throws(() => decodeUnitCardResponse(response(unitCard({ badges: { softPath: 1.5, armorPath: 0, veteranStars: 0 } })), 7), /softPath/);
});

test('decodeUnitCardResponse odrzuca nieznaną nazwę luki (rozjazd kontraktu)', () => {
  assert.throws(() => decodeUnitCardResponse(response(unitCard({ gaps: ['nieznana'] })), 7), /nieznana luka/);
  assert.deepEqual(decodeUnitCardResponse(response(unitCard({ gaps: [] })), 7).gaps, []);
});
