import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodeFieldPowerResponse,
  fetchFieldPower,
  FieldPowerError,
  fieldPowerOf,
} from './fieldPower.ts';
import { getFieldPower } from './bridgeTypes.ts';

const okResponse = (units) => ({ contractVersion: 1, requestId: 'r', result: { kind: 'state', state: {} }, fieldPower: { units } });
const entry = (unitId, attack, defense, total) => ({ unitId, power: { attack, defense, total } });

/** Atrapa silnika: odwzorowuje kontrakt `GetFieldPower` (kolejność żądania, nieznane id = engine_rejected). */
function fakeEngine(known) {
  const log = [];
  return {
    log,
    send: async (command) => {
      log.push(command);
      assert.equal(command.kind, 'get_field_power');
      const units = command.unit_ids.map((id) => {
        if (!known.has(id)) throw new Error(`engine_rejected: get_field_power: unit ${id} does not exist`);
        return { unitId: id, power: known.get(id) };
      });
      return okResponse(units);
    },
  };
}

test('komenda: kształt JSON jak w Rust i kopia tablicy', () => {
  const ids = [3, 5];
  const cmd = getFieldPower(ids);
  ids.push(9);
  assert.deepEqual(cmd, { kind: 'get_field_power', unit_ids: [3, 5] });
  assert.deepEqual(getFieldPower([]), { kind: 'get_field_power', unit_ids: [] });
  assert.throws(() => getFieldPower([1.5]), RangeError);
  assert.throws(() => getFieldPower([-1]), RangeError);
  assert.throws(() => getFieldPower([Number.NaN]), RangeError);
});

test('fetch: jedna komenda, kolejność żądania, odczyt per jednostka', async () => {
  const eng = fakeEngine(new Map([[7, { attack: 12.5, defense: 8, total: 20.5 }], [4, { attack: 3, defense: 4.5, total: 7.5 }]]));
  const q = await fetchFieldPower(eng, [7, 4]);
  assert.equal(eng.log.length, 1);
  assert.deepEqual(eng.log[0], { kind: 'get_field_power', unit_ids: [7, 4] });
  assert.deepEqual(q.units.map((u) => u.unitId), [7, 4]);
  assert.deepEqual(fieldPowerOf(q, 4), { attack: 3, defense: 4.5, total: 7.5 });
  assert.throws(() => fieldPowerOf(q, 99), (e) => e instanceof FieldPowerError && /99/.test(e.message));
});

test('fetch: nieznane id = czytelny błąd silnika, bez ponowień', async () => {
  const eng = fakeEngine(new Map());
  await assert.rejects(fetchFieldPower(eng, [42]), /unit 42 does not exist/);
  assert.equal(eng.log.length, 1);
});

test('dekoder: odrzuca brak pola, zły kształt, liczby nieskończone, złą kolejność i długość', () => {
  const bad = (resp, ids, re) => assert.throws(() => decodeFieldPowerResponse(resp, ids), (e) => e instanceof FieldPowerError && re.test(e.message));
  bad(null, [1], /nie jest obiektem/);
  bad({}, [1], /nie zawiera danych o sile pola/);
  bad({ fieldPower: [] }, [1], /listę jednostek/);
  bad({ fieldPower: { units: [], extra: 1 } }, [], /listę jednostek/);
  bad(okResponse([]), [1], /żądano 1/);
  bad(okResponse([entry(2, 1, 1, 2)]), [1], /oczekiwano 1/);
  bad(okResponse([entry(1, 1, 1, 2), entry(2, 1, 1, 2)]), [2, 1], /oczekiwano 2/);
  bad(okResponse([{ unitId: 1, power: { attack: 1, defense: 1 } }]), [1], /dokładnie pola: atak/);
  bad(okResponse([{ unitId: 1, power: { attack: 1, defense: 1, total: 2, x: 0 } }]), [1], /dokładnie pola: atak/);
  bad(okResponse([{ unitId: 1, power: { attack: '1', defense: 1, total: 2 } }]), [1], /attack musi być skończoną/);
  bad(okResponse([{ unitId: 1, power: { attack: null, defense: 1, total: 2 } }]), [1], /attack musi być skończoną/);
  bad(okResponse([{ unitId: -1, power: { attack: 1, defense: 1, total: 2 } }]), [-1], /nieujemną/);
  bad(okResponse([{ unitId: 1, power: { attack: 1, defense: 1, total: 2 }, extra: 1 }]), [1], /identyfikator jednostki i siła/);
  assert.deepEqual(decodeFieldPowerResponse(okResponse([]), []), { units: [] });
});

test('komunikat liczby jednostek = tekst PL klucza err-field-power-count (formy wpisane ręcznie, jak w locales/pl/ui-errors.ftl)', () => {
  // CLDR pl: one = jednostkę (1), few = jednostki (2-4, 22-24), many/other = jednostek (0, 5-21, 25).
  const forms = { 0: 'jednostek', 1: 'jednostkę', 2: 'jednostki', 5: 'jednostek', 12: 'jednostek', 21: 'jednostek', 22: 'jednostki', 25: 'jednostek' };
  for (const [n, noun] of Object.entries(forms)) {
    const count = Number(n);
    const ids = Array.from({ length: count }, (_, i) => i + 1);
    const units = Array.from({ length: count + 1 }, (_, i) => entry(i + 1, 1, 1, 2));
    assert.throws(() => decodeFieldPowerResponse(okResponse(units), ids),
      (e) => e instanceof FieldPowerError && e.message === `Siła pola: żądano ${count} ${noun}, silnik zwrócił ${count + 1}.`, `n=${n}`);
  }
});

test('T10: tekst dla gracza nie niesie ścieżki z kodu (units[i], .power); ścieżka zostaje w message (log)', () => {
  // Pole power bez `total`: błąd kształtu pola, argument where = „siła jednostki nr 2”.
  assert.throws(() => decodeFieldPowerResponse(okResponse([entry(1, 1, 1, 2), { unitId: 2, power: { attack: 1, defense: 1 } }]), [1, 2]),
    (e) => e instanceof FieldPowerError && e.textKey === 'err-field-power-fields' && e.textArgs.where === '2'
      && e.message.includes('units[1].power'));
  // Pole nie-liczbowe: nazwa pola słowami („atak”), numer jednostki zamiast ścieżki.
  assert.throws(() => decodeFieldPowerResponse(okResponse([{ unitId: 1, power: { attack: '1', defense: 1, total: 2 } }]), [1]),
    (e) => e instanceof FieldPowerError && e.textKey === 'err-field-power-finite' && e.textArgs.where === '1'
      && e.textArgs.value === '1' && e.message.includes('units[0].power.attack'));
  // Kolejność żądania: wpis nr 1 zamiast units[0].
  assert.throws(() => decodeFieldPowerResponse(okResponse([entry(2, 1, 1, 2)]), [1]),
    (e) => e instanceof FieldPowerError && e.textKey === 'err-field-power-order' && e.textArgs.where === '1'
      && e.textArgs.got === '2' && e.textArgs.expected === '1');
  // Żaden argument tekstu nie zawiera ścieżki ani nazwy klucza DTO.
  for (const [units, ids] of [[[{ unitId: 1, power: null }], [1]], [[entry(1, 1, 1, 2), entry(1, 1, 1, 2)], [1, 2]]]) {
    try { decodeFieldPowerResponse(okResponse(units), ids); } catch (e) {
      for (const v of Object.values(e.textArgs ?? {})) assert.doesNotMatch(String(v), /units\[|\.power|unitId/);
    }
  }
});
