'use strict';
/**
 * chrome-path-helper-test.cjs — R-WEB-TESTINFRA-PLAYWRIGHT-CHROME-PATH-FALLBACK-ALL-TESTS-Q1.
 * Regresja wspolnego wyboru binarki Chromium (_chrome-path.cjs): kolejnosc kandydatow
 * i symulacja brakujacych sciezek przez parametry (env / exists / pwRoot / readdir).
 * Nie uruchamia przegladarki. Run from gra/:  node tools/chrome-path-helper-test.cjs
 */
const assert = require('assert');
const path = require('path');
const { resolveChromePath, listPwBrowserCandidates } = require(path.join(__dirname, '_chrome-path.cjs'));

let pass = 0;
let fail = 0;
function check(name, fn) {
  try {
    fn();
    pass++;
    console.log(`PASS ${name}`);
  } catch (e) {
    fail++;
    console.log(`FAIL ${name}: ${e.message}`);
  }
}

const PW = '/opt/pw-browsers';
const pwBin = (v) => path.join(PW, `chromium-${v}`, 'chrome-linux64', 'chrome');
const readdirFake = (names) => () => names.slice();

// Zbior istniejacych plikow = tylko te podane.
function existsOnly(paths) {
  const set = new Set(paths);
  return (p) => set.has(p);
}

check('kolejnosc: PLAYWRIGHT_CHROMIUM_EXECUTABLE wygrywa ze wszystkim', () => {
  const all = [
    '/x/pw', '/x/chrome', '/x/chromium', pwBin(1243), '/usr/bin/google-chrome', '/usr/bin/chromium',
  ];
  const r = resolveChromePath({
    env: { PLAYWRIGHT_CHROMIUM_EXECUTABLE: '/x/pw', CHROME_PATH: '/x/chrome', CHROMIUM_PATH: '/x/chromium' },
    exists: existsOnly(all),
    pwRoot: PW,
    readdir: readdirFake(['chromium-1243']),
  });
  assert.strictEqual(r, '/x/pw');
});

check('kolejnosc: brak PLAYWRIGHT_* -> CHROME_PATH', () => {
  const r = resolveChromePath({
    env: { CHROME_PATH: '/x/chrome', CHROMIUM_PATH: '/x/chromium' },
    exists: existsOnly(['/x/chrome', '/x/chromium', pwBin(1243)]),
    pwRoot: PW,
    readdir: readdirFake(['chromium-1243']),
  });
  assert.strictEqual(r, '/x/chrome');
});

check('kolejnosc: env nieistniejacy plik -> pomijany, nastepny kandydat', () => {
  const r = resolveChromePath({
    env: { PLAYWRIGHT_CHROMIUM_EXECUTABLE: '/nie/ma', CHROME_PATH: '/x/chrome' },
    exists: existsOnly(['/x/chrome']),
    pwRoot: PW,
    readdir: readdirFake([]),
  });
  assert.strictEqual(r, '/x/chrome');
});

check('fallback: brak env -> /opt/pw-browsers (chromium-<wersja>) przed /usr/bin/google-chrome', () => {
  const r = resolveChromePath({
    env: {},
    exists: existsOnly([pwBin(1243), '/usr/bin/google-chrome']),
    pwRoot: PW,
    readdir: readdirFake(['chromium-1243', 'chromium_headless_shell-1243']),
  });
  assert.strictEqual(r, pwBin(1243));
});

check('fallback: wybor najnowszej wersji w /opt/pw-browsers (1243 > 1228)', () => {
  const list = listPwBrowserCandidates(PW, readdirFake(['chromium-1228', 'chromium-1243', 'chromium-999', 'chromium']));
  assert.deepStrictEqual(list, [pwBin(1243), pwBin(1228), pwBin(999)]);
});

check('fallback: brak /opt/pw-browsers -> /usr/bin/google-chrome', () => {
  const r = resolveChromePath({
    env: {},
    exists: existsOnly(['/usr/bin/google-chrome']),
    pwRoot: '/nie/ma/pw',
    readdir: () => { throw new Error('ENOENT'); },
  });
  assert.strictEqual(r, '/usr/bin/google-chrome');
});

check('fallback: brak wszystkich kandydatow -> undefined (domyslny Playwright)', () => {
  const r = resolveChromePath({
    env: {},
    exists: existsOnly([]),
    pwRoot: '/nie/ma/pw',
    readdir: () => { throw new Error('ENOENT'); },
  });
  assert.strictEqual(r, undefined);
});

check('fallback: /usr/bin/chromium jest ostatnim kandydatem', () => {
  const r = resolveChromePath({
    env: {},
    exists: existsOnly(['/usr/bin/chromium']),
    pwRoot: PW,
    readdir: readdirFake([]),
  });
  assert.strictEqual(r, '/usr/bin/chromium');
});

check('env pusty string nie jest kandydatem', () => {
  const r = resolveChromePath({
    env: { PLAYWRIGHT_CHROMIUM_EXECUTABLE: '', CHROME_PATH: '/x/chrome' },
    exists: existsOnly(['/x/chrome']),
    pwRoot: PW,
    readdir: readdirFake([]),
  });
  assert.strictEqual(r, '/x/chrome');
});

console.log(`\nSUMMARY pass=${pass} fail=${fail}`);
process.exit(fail === 0 ? 0 : 1);
