// The views translate localized errors: in English, and again in Polish after a language change
// (R-CLAUDE-I18N-TEKSTY-UI-B-20261222).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { LocalizedError } from '../controller/localizedError.ts';
import { renderSaveLoadPanel } from './saveLoadPanel.ts';
import { renderFoundFirstCityPanel } from './foundFirstCityPanel.ts';
import { renderHexInfoPanel } from './hexInfoPanel.ts';
import { localeSources, translator } from '../i18n/testTranslator.mjs';
import { createI18n } from '../i18n/core.ts';

const { document } = new JSDOM('<!doctype html><body></body>').window;
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const error = () => new LocalizedError(
  'Silnik zwrócił odpowiedź wczytania gry bez stanu; nie ponawiamy polecenia.', 'err-load-no-state');
const byLanguage = { en: translator('en'), pl: translator('pl') };
const tryTFor = (lang) => { const i18n = createI18n(localeSources(), lang); return (key) => i18n.tryT(key); };
const PL = 'Silnik zwrócił odpowiedź wczytania gry bez stanu; nie ponawiamy polecenia.';
const EN = byLanguage.en('err-load-no-state');

test('the fixture message differs between the languages', () => {
  assert.notEqual(EN, PL);
  assert.equal(byLanguage.pl('err-load-no-state'), PL);
});

function switchable() {
  let language = 'en';
  const redraws = [];
  return {
    t: (key, args) => byLanguage[language](key, args),
    registerRedraw: (redraw) => redraws.push(redraw),
    toPolish() {
      language = 'pl';
      for (const redraw of redraws) redraw();
    },
  };
}

for (const [action, prefix] of [['save-game', 'save-failed'], ['load-game', 'load-failed']]) {
  test(`save/load panel, ${action}: the error follows the language`, async () => {
    const view = switchable();
    const panel = renderSaveLoadPanel(document, {
      actions: {
        busy: false, hasSave: () => true,
        save: () => Promise.reject(error()), load: () => Promise.reject(error()),
      },
      isCurrent: () => true, onLoaded: () => assert.fail('no load'), t: view.t, registerRedraw: view.registerRedraw,
    });
    panel.querySelector(`[data-action="${action}"]`).click();
    await tick();
    const status = panel.querySelector('[data-role="save-load-status"]');
    assert.equal(status.textContent, ` ${byLanguage.en(prefix, { message: EN })}`);
    view.toPolish();
    assert.equal(status.textContent, ` ${byLanguage.pl(prefix, { message: PL })}`);
  });
}

test('found-first-city panel: the error follows the language', async () => {
  const view = switchable();
  const panel = renderFoundFirstCityPanel(document, {
    state: { cities: [], startPlan: { playerStartHex: { x: 4, y: 3 }, playerStartCityName: 'Ateny' }, params: {} },
    sessionGeneration: 1,
    action: { busy: false, run: () => Promise.reject(error()) },
    isCurrent: () => true, onFounded: () => assert.fail('no city'), t: view.t, registerRedraw: view.registerRedraw,
  });
  panel.querySelector('button').click();
  await tick();
  const status = () => panel.textContent;
  assert.ok(status().includes(byLanguage.en('found-city-failed', { message: EN })), status());
  view.toPolish();
  assert.ok(status().includes(byLanguage.pl('found-city-failed', { message: PL })), status());
});

test('hex panel: the field power error is drawn in the language of the draw', () => {
  const rendered = JSON.parse(readFileSync(new URL('../rendering/fixtures/render-session-full.json', import.meta.url), 'utf8'));
  rendered.sessionGeneration = 1;
  rendered.frame.fog.state = rendered.frame.fog.state.map(() => 2);
  rendered.frame.units = [{ id: 1, ownerId: 1, typeId: 'wojownik', hex: { q: 2, r: 1 } }];
  for (const [language, message] of [['en', EN], ['pl', PL]]) {
    const t = byLanguage[language];
    // main.ts draws the panel again after a language change.
    const panel = renderHexInfoPanel(document, {
      t, tryT: tryTFor(language), hex: { q: 2, r: 1 }, rendered, state: { cities: [] },
      fieldPower: { status: 'error', message: PL, error: error() },
    });
    assert.equal(panel.querySelector('[data-role="hex-field-power-error"]').textContent,
      t('hex-field-power-failed', { message }));
  }
});
