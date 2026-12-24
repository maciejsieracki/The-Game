/**
 * localizedError.test.mjs: every controller error shown to the player has the same English text in its `message` (a log text)
 * and in `locales/en/ui-errors.ftl`, and a Polish text (R-CLAUDE-I18N-TEKSTY-UI-B-20261222).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createI18n, sourcesFromGlob } from '../i18n/core.ts';
import { decodeFieldPowerResponse, fieldPowerOf } from './fieldPower.ts';
import { createFoundFirstCityAction } from './foundFirstCity.ts';
import { errorMessage, LocalizedError } from './localizedError.ts';
import { createSaveLoadActions, createSaveStore } from './saveLoad.ts';

const locales = new URL('../../../../locales/', import.meta.url);
const sources = sourcesFromGlob(Object.fromEntries(['pl', 'en'].map((lang) =>
  [`locales/${lang}/ui-errors.ftl`, readFileSync(new URL(`${lang}/ui-errors.ftl`, locales), 'utf8')])));
const pl = createI18n(sources, ['pl']);
const en = createI18n(sources, ['en']);

const caught = (run) => {
  try { run(); } catch (error) { return error; }
  return assert.fail('expected an error');
};
const rejected = async (promise) => promise.then(() => assert.fail('expected a rejection'), (error) => error);

/**
 * Keys whose player text differs from `message`: the log (`message`) carries the technical path (`units[0].power`),
 * and the player text has it replaced by words ("jednostka nr 1", unit no. 1) — R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224, T10.
 */
const LOG_PATH_KEYS = new Set(['err-field-power-fields', 'err-field-power-finite', 'err-field-power-entry',
  'err-field-power-unit-id', 'err-field-power-order', 'err-field-power-not-number']);

const power = { attack: 1, defense: 2, total: 3 };
const entry = { unitId: 5, power };
const fieldPowerErrors = [
  [null, [5]],
  [{}, [5]],
  [{ fieldPower: {} }, [5]],
  [{ fieldPower: { units: [] } }, [5]],
  [{ fieldPower: { units: [{}] } }, [5]],
  [{ fieldPower: { units: [{ unitId: -1, power }] } }, [5]],
  [{ fieldPower: { units: [entry] } }, [6]],
  [{ fieldPower: { units: [{ unitId: 5, power: {} }] } }, [5]],
  [{ fieldPower: { units: [{ unitId: 5, power: { ...power, total: NaN } }] } }, [5]],
].map(([response, ids]) => caught(() => decodeFieldPowerResponse(response, ids)));
fieldPowerErrors.push(caught(() => fieldPowerOf({ units: [] }, 9)));

const noCity = { cities: [], startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'A' } };
const found = (state, response, frame) => createFoundFirstCityAction({
  send: async () => response,
  renderSession: async () => frame,
}).run(state, 1);
const saves = (response, stored = null) => {
  const store = createSaveStore(null);
  if (stored !== null) store.set(stored);
  return createSaveLoadActions({ send: async () => response, renderSession: async () => ({ sessionGeneration: 9 }), store });
};

test('every controller error: EN message of the key = error.message, PL exists', async () => {
  const errors = [
    ...fieldPowerErrors,
    await rejected(found(null, {}, {})),
    await rejected(found({ cities: [{ ownerId: 1 }] }, {}, {})),
    await rejected(found({ cities: [] }, {}, {})),
    await rejected(found(noCity, { result: {} }, {})),
    await rejected(found(noCity, { result: { state: {} }, sessionGeneration: 2 }, {})),
    await rejected(saves({ result: {} }).load()),
    await rejected(saves({ result: {} }).save()),
    await rejected(saves({ result: {} }, 'x').load()),
    await rejected(saves({ result: { state: {} } }, 'x').load()),
  ];
  for (const error of errors) {
    assert.ok(error instanceof LocalizedError, String(error));
    const englishText = errorMessage(error, en.t);
    if (LOG_PATH_KEYS.has(error.textKey)) {
      assert.match(error.message, /units\[|\.power/, error.textKey);
      assert.doesNotMatch(englishText, /units\[|\.power|unitId/, error.textKey);
    } else {
      assert.equal(englishText, error.message, error.textKey);
    }
    const polishText = errorMessage(error, pl.t);
    assert.notEqual(polishText, error.message, error.textKey);
    assert.doesNotMatch(error.message, /[ąćęłńóśźż]/i, error.textKey);
  }
  // Every key of the file is reached by the cases above, except the frame checks that need a decoded frame.
  const keys = [...readFileSync(new URL('pl/ui-errors.ftl', locales), 'utf8').matchAll(/^([a-z0-9-]+) =/gm)].map((m) => m[1]);
  const reached = new Set(errors.map((e) => e.textKey));
  assert.deepEqual(keys.filter((k) => !reached.has(k)),
    ['err-field-power-not-number', 'err-found-city-frame', 'err-load-frame']);
});

test('an error without a key is shown as it arrives', () => {
  assert.equal(errorMessage(new Error('engine_rejected'), pl.t), 'engine_rejected');
  assert.equal(errorMessage('boom', en.t), 'boom');
});
