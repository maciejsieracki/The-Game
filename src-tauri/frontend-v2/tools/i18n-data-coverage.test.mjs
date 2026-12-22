// Lives in tools/ (not src/): it reads the Rust catalog data, which the front sources must not import.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createI18n } from '../src/i18n/core.ts';
import { localeSources } from '../src/i18n/testTranslator.mjs';
import { settingDescId, settingLabelId, settingOptionId } from '../src/ui/dataText.ts';

test('every Rust catalog new-game setting string has an EN data translation', () => {
  const params = JSON.parse(readFileSync(new URL('../../../rust-port/engine/data/ui-params.json', import.meta.url), 'utf8'));
  const i18n = createI18n(localeSources(), 'en');
  const missing = [];
  const need = (id) => { if (i18n.tryT(id) === undefined) missing.push(id); };
  for (const s of params.nowa_gra.ustawienia) {
    need(settingLabelId(s.key));
    // Numeric options and their Rust-side descriptions are not data translations.
    if (s.key === 'city_states_count' || s.key === 'civ_types_count') continue;
    for (const opt of s.opts) {
      need(settingOptionId(s.key, opt));
      // Difficulty descriptions are UI texts (`ng-difficulty-desc-*`), not catalog data.
      if (s.key !== 'difficulty') need(settingDescId(s.key, opt));
    }
  }
  assert.deepEqual(missing, []);
});
