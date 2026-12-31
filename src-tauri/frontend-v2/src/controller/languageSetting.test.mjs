// R-CLAUDE-I18N-WYBOR-JEZYKA-A-20261222: language choice (settings commands + switch + view refresh).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createI18n, sourcesFromGlob } from '../i18n/core.ts';
import { createSettingsPanel, createLanguageSwitch } from '../ui/languageSwitch.ts';
import { presentHexInfo } from './hexInfoPresenter.ts';
import { createLanguageSetting, reportSystemLanguage } from './languageSetting.ts';

// The same repo-level catalogs the app loads through Vite.
const localesDir = new URL('../../../../locales/', import.meta.url);
const glob = {};
for (const lang of readdirSync(localesDir)) {
  for (const f of readdirSync(new URL(`${lang}/`, localesDir))) {
    glob[`locales/${lang}/${f}`] = readFileSync(new URL(`${lang}/${f}`, localesDir), 'utf8');
  }
}
const sources = sourcesFromGlob(glob);

/** `src/i18n` as the app sees it, for a given system language list. */
function port(system) {
  const i18n = createI18n(sources, system);
  return {
    i18n,
    t: (key, args) => i18n.t(key, args),
    availableLanguages: () => i18n.available(),
    getLanguage: () => i18n.language,
    setLanguage: (requested) => i18n.setLanguage(requested),
  };
}

/** Fake Tauri backend of `settings.rs`; `settings` plays the role of `settings.json`. */
function backend(settings = { language: null }) {
  const calls = [];
  return {
    calls,
    settings,
    async invoke(command, args) {
      calls.push([command, args]);
      if (command === 'get_language_setting') return settings.language;
      assert.equal(command, 'set_language_setting');
      settings.language = args.language;
      return args.language;
    },
  };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

function change(win, select, value) {
  select.value = value;
  select.dispatchEvent(new win.Event('change'));
}

test('no stored choice: system language stays (EN fallback) and nothing is written', async () => {
  for (const [system, expected] of [[['pl-PL', 'en'], 'pl'], [['en-GB'], 'en'], [['de-DE'], 'en'], [[], 'en']]) {
    const transport = backend();
    assert.equal(await createLanguageSetting(transport, port(system)).load(), expected, String(system));
    assert.deepEqual(transport.calls, [['get_language_setting', {}]]);
  }
});

test('stored choice wins over the system language', async () => {
  assert.equal(await createLanguageSetting(backend({ language: 'pl' }), port(['en-US'])).load(), 'pl');
  assert.equal(await createLanguageSetting(backend({ language: 'en' }), port(['pl-PL'])).load(), 'en');
});

test('unknown stored value or failed read keeps the system language', async () => {
  const unknown = createLanguageSetting(backend({ language: 'de' }), port(['pl-PL']));
  assert.equal(await unknown.load(), 'pl');
  const warn = console.warn;
  const warnings = [];
  console.warn = (message) => warnings.push(message);
  try {
    const failing = createLanguageSetting(
      { invoke: async () => { throw { code: 'io', message: 'no config dir' }; } },
      port(['pl-PL']),
    );
    assert.equal(await failing.load(), 'pl');
  } finally {
    console.warn = warn;
  }
  assert.match(warnings.join('\n'), /no config dir/);
});

test('a choice switches at once, is stored and survives a restart', async () => {
  const transport = backend();
  const first = port(['en-US']);
  const saved = createLanguageSetting(transport, first).choose('pl');
  assert.equal(first.getLanguage(), 'pl', 'views switch before the write is confirmed');
  assert.deepEqual(await saved, { saved: true });
  assert.equal(transport.settings.language, 'pl');
  assert.deepEqual(transport.calls, [['set_language_setting', { language: 'pl' }]]);
  assert.equal(await createLanguageSetting(transport, port(['en-US'])).load(), 'pl');
});

test('writes are serialized: a slow first write cannot overwrite the last choice', async () => {
  const stored = [];
  let release;
  const gate = new Promise((r) => { release = r; });
  const transport = {
    async invoke(_command, { language }) {
      if (language === 'pl') await gate;
      stored.push(language);
      return language;
    },
  };
  const setting = createLanguageSetting(transport, port(['en']));
  const results = [setting.choose('pl'), setting.choose('en')];
  await flush();
  assert.deepEqual(stored, [], 'the second write waits for the first');
  release();
  await Promise.all(results);
  assert.deepEqual(stored, ['pl', 'en']);
});

test('failed write is reported, keeps the switch and does not block the next write', async () => {
  let fail = true;
  const transport = {
    async invoke(_command, { language }) {
      if (fail) throw { code: 'io', message: 'cannot write settings: disk full' };
      return language;
    },
  };
  const i18n = port(['en']);
  const setting = createLanguageSetting(transport, i18n);
  assert.deepEqual(await setting.choose('pl'), { saved: false, message: 'cannot write settings: disk full' });
  assert.equal(i18n.getLanguage(), 'pl');
  fail = false;
  assert.deepEqual(await setting.choose('en'), { saved: true });
});

test('unsupported language is refused without a command', async () => {
  const transport = backend();
  const i18n = port(['pl']);
  const result = await createLanguageSetting(transport, i18n).choose('de');
  assert.equal(result.saved, false);
  assert.equal(i18n.getLanguage(), 'pl');
  assert.deepEqual(transport.calls, []);
});

test('switch and settings section re-read their texts after a change', async () => {
  const { window } = new JSDOM('<!doctype html><body></body>');
  const doc = window.document;
  const i18n = port(['pl-PL']);
  const transport = backend();
  const setting = createLanguageSetting(transport, i18n);
  const options = { t: i18n.t, current: i18n.getLanguage, languages: i18n.availableLanguages(), choose: setting.choose };
  const panel = createSettingsPanel(doc, i18n.t, createLanguageSwitch(doc, options));
  i18n.i18n.onLanguageChange(() => panel.refresh());
  const select = panel.element.querySelector('[data-testid="language-select"]');
  const text = (selector) => panel.element.querySelector(selector).textContent;

  assert.equal(select.value, 'pl');
  assert.deepEqual([...select.options].map((o) => [o.value, o.textContent]), [['en', 'English'], ['pl', 'Polski']]);
  assert.equal(text('summary'), 'Ustawienia');
  assert.equal(text('label > span'), 'Język');

  change(window, select, 'en');
  await flush();
  assert.equal(text('summary'), 'Settings');
  assert.equal(text('label > span'), 'Language');
  assert.equal(select.value, 'en');
  assert.equal(transport.settings.language, 'en');
  assert.equal(text('[data-role="language-status"]'), '');
});

test('switch shows a translated save error and clears it on the next successful choice', async () => {
  const { window } = new JSDOM('<!doctype html><body></body>');
  const i18n = port(['pl']);
  let fail = true;
  const transport = {
    async invoke(_command, { language }) {
      if (fail) throw { code: 'io', message: 'disk full' };
      return language;
    },
  };
  const setting = createLanguageSetting(transport, i18n);
  const view = createLanguageSwitch(window.document, {
    t: i18n.t, current: i18n.getLanguage, languages: i18n.availableLanguages(), choose: setting.choose,
  });
  const select = view.element.querySelector('select');
  const status = view.element.querySelector('[data-role="language-status"]');
  change(window, select, 'en');
  await flush();
  assert.equal(status.textContent, 'Could not save the language choice: disk full');
  fail = false;
  change(window, select, 'pl');
  await flush();
  assert.equal(status.textContent, '');
});

test('hex panel redraws in the new language without new engine queries; stale selection is left alone', async () => {
  const { window } = new JSDOM('<!doctype html><body><div id="c"></div></body>');
  const doc = window.document;
  const container = doc.getElementById('c');
  const rendered = JSON.parse(readFileSync(new URL('../rendering/fixtures/render-session-full.json', import.meta.url), 'utf8'));
  rendered.frame.fog.state = rendered.frame.fog.state.map(() => 2);
  rendered.frame.units = [];
  const i18n = port(['pl']);
  let queries = 0;
  let current = true;
  let redraw = null;
  await presentHexInfo({
    doc, container, hex: { q: 1, r: 1 }, rendered, t: i18n.t, tryT: (key) => i18n.tryT(key),
    send: async () => { queries += 1; throw new Error('engine says no'); },
    isCurrent: () => current,
    registerRedraw: (fn) => { redraw = fn; },
  });
  const failed = () => container.querySelector('[data-role="hex-yield-error"]').textContent;
  assert.equal(failed(), 'Nie udało się pobrać plonów: engine says no');
  i18n.setLanguage('en');
  redraw();
  assert.equal(failed(), 'Could not load the yields: engine says no');
  assert.equal(queries, 1);
  current = false;
  i18n.setLanguage('pl');
  redraw();
  assert.equal(failed(), 'Could not load the yields: engine says no');
});

test('the system language is reported at start, never stored as the choice', async () => {
  const transport = backend();
  await reportSystemLanguage(transport, 'pl');
  assert.deepEqual(transport.calls, [['set_system_language', { language: 'pl' }]]);
  assert.equal(transport.settings.language, null, 'no choice is written');
});

test('a failed system-language report is only logged and never rejects', async () => {
  const failing = { invoke: async () => { throw { code: 'io', message: 'boom' }; } };
  await reportSystemLanguage(failing, 'en');
});
