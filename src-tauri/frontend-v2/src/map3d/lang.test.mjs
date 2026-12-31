// R-CLAUDE-D5-I18N-OKNA-3D-20261230: the language of the 3D map page (public/map3d/index.html)
// in jsdom, run from the real inline script. The choice of the player comes from the init script
// of the window (`settings::document_lang_init_script`, `data-civ-lang`); without a choice the page
// takes the first PL/EN language of the system, else EN.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const html = readFileSync(fileURLToPath(new URL('../../public/map3d/index.html', import.meta.url)), 'utf8');
const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
assert.equal(inline.length, 1, 'one inline script in the map page');

/** The page as the window shows it: `choice` is the stored language (null: none), `languages` the system's. */
function page(choice, languages) {
  const dom = new JSDOM(html.replace(/<script src[^>]*><\/script>/, ''), { url: 'http://localhost/', runScripts: 'outside-only' });
  const W = dom.window;
  Object.defineProperty(W.navigator, 'languages', { value: languages, configurable: true });
  if (choice) {
    // The init script of the window runs first (`document_lang_init_script(Some(choice))` in settings.rs).
    W.eval(`document.documentElement.lang = ${JSON.stringify(choice)};`
      + " document.documentElement.setAttribute('data-civ-lang', document.documentElement.lang);");
  }
  W.eval(inline[0]);
  return W.document.documentElement.lang;
}

test('no choice: the system language PL gives PL on the map page', () => {
  assert.equal(page(null, ['pl-PL', 'en-US']), 'pl');
});

test('no choice: the first PL/EN language of the system counts', () => {
  assert.equal(page(null, ['de-DE', 'pl']), 'pl');
  assert.equal(page(null, ['fr-FR', 'en-GB']), 'en');
});

test('no choice: any other system language gives EN', () => {
  assert.equal(page(null, ['de-DE']), 'en');
  assert.equal(page(null, []), 'en');
});

test('a stored choice wins over the system language, in both directions', () => {
  assert.equal(page('en', ['pl-PL']), 'en');
  assert.equal(page('pl', ['en-US']), 'pl');
  assert.equal(page('pl', ['de-DE']), 'pl');
});
