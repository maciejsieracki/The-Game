'use strict';
/**
 * newgame-stone-age-opponents-notice-test.cjs — R-WEB-NEWGAME-WIZARD-STONE-AGE-OPPONENTS-LIMIT-NOTICE-Q1
 * (decyzja właściciela Q104=C, 2026-12-07).
 *
 * W Epoce Kamienia liczba rywali zostaje bez zmian (pula 8 cywilizacji epoki, maks. 7 rywali).
 * Kreator ma pokazać napis „W Epoce Kamienia jest tylko N cywilizacji, więc rywali może być
 * najwyżej M.” — tylko wtedy, gdy limit wynika z puli epoki, a nie z menu mapy. N i M liczone
 * z danych (gra/data/civs.json przez maxCivTypesForStartEpoch), bez zaszytych 8/7.
 *
 * Funkcja `stoneAgeRivalsLimitNotice` żyje w src/ui/newGameFlow.ts (moduł UI z importami
 * SVG/PNG, nieładowalny w Node). Test wyciąga JEJ ŹRÓDŁO z pliku, kompiluje esbuildem i uruchamia
 * z zależnościami z src/map/newGameMapDefaults.ts — testuje więc kod, który trafia do kreatora.
 *
 * Sprawdza:
 *   1. Kamień + Ogromny (limit mapy 8 = pula epoki): napis z N = liczba nacji startowych z danych, M = N − 1.
 *   2. Kamień + Standardowy (limit mapy 7 < pula 8): brak napisu (limit nie wynika z epoki).
 *   3. Brąz + Ogromny oraz Żelazo + Ogromny: brak napisu.
 *   4. Liczba rywali bez zmian: menu typów Kamienia/Ogromny (newGameMapDefaults.ts) kończy się na N.
 *
 * Uruchomienie z gra/:  node tools/newgame-stone-age-opponents-notice-test.cjs
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));

const GRA = path.resolve(__dirname, '..');
const SRC_FLOW = path.join(GRA, 'src', 'ui', 'newGameFlow.ts');
const SRC_DEFAULTS = path.join(GRA, 'src', 'map', 'newGameMapDefaults.ts');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'stone-notice-'));

function bundle(entry, name) {
  const out = path.join(TMP, name + '.cjs');
  esbuild.buildSync({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: out,
    logLevel: 'silent',
  });
  return require(out);
}

/** Wyciąga źródło `export function stoneAgeRivalsLimitNotice` (do domknięcia `}` na początku linii) i kompiluje do JS. */
function loadNoticeFn(defaults) {
  const src = fs.readFileSync(SRC_FLOW, 'utf8');
  const start = src.indexOf('export function stoneAgeRivalsLimitNotice(');
  assert.ok(start >= 0, 'brak funkcji stoneAgeRivalsLimitNotice w newGameFlow.ts');
  const end = src.indexOf('\n}\n', start);
  assert.ok(end > start, 'nie znaleziono końca funkcji stoneAgeRivalsLimitNotice');
  const ts = src.slice(start, end + 3).replace(/^export /, '');
  const js = esbuild.transformSync(ts, { loader: 'ts' }).code;
  // eslint-disable-next-line no-new-func
  const factory = new Function(
    'maxCivTypesForStartEpoch',
    'civTypesTripleForMapLabel',
    js + '\nreturn stoneAgeRivalsLimitNotice;',
  );
  return factory(defaults.maxCivTypesForStartEpoch, defaults.civTypesTripleForMapLabel);
}

try {
  const defaults = bundle(SRC_DEFAULTS, 'defaults');
  const notice = loadNoticeFn(defaults);
  assert.strictEqual(typeof notice, 'function');

  const civs = JSON.parse(fs.readFileSync(path.join(GRA, 'data', 'civs.json'), 'utf8'));
  const roster = civs.cywilizacje;
  const nKamien = defaults.maxCivTypesForStartEpoch('kamien', roster);
  assert.ok(nKamien >= 2, 'pula Kamienia z danych musi być >= 2, jest ' + nKamien);
  assert.strictEqual(nKamien, 8, 'pula Kamienia wg danych ma być 8 (Q93/Q104)');

  // 1. Kamień + Ogromny — napis z danymi.
  const text = notice('Ogromny', 'kamien', roster);
  assert.strictEqual(
    text,
    `W Epoce Kamienia jest tylko ${nKamien} cywilizacji, więc rywali może być najwyżej ${nKamien - 1}.`,
    'napis Kamień/Ogromny: ' + text,
  );

  // 2. Kamień + Standardowy — limit z mapy, brak napisu.
  assert.strictEqual(notice('Standardowy', 'kamien', roster), null, 'Kamień/Standardowy: napis niepotrzebny');

  // 3. Brąz i Żelazo — brak napisu.
  assert.strictEqual(notice('Ogromny', 'braz', roster), null, 'Brąz/Ogromny: napis niewidoczny');
  assert.strictEqual(notice('Ogromny', 'zelazo', roster), null, 'Żelazo/Ogromny: napis niewidoczny');

  // 4. Liczba rywali bez zmian: menu typów Kamienia na Ogromnym kończy się na N.
  const menu = defaults.civTypesMenuForMapLabel('Ogromny', 'kamien', roster);
  assert.strictEqual(Number(menu.opts[menu.opts.length - 1]), nKamien, 'max typów Kamienia/Ogromny ma pozostać N');

  console.log(`newgame-stone-age-opponents-notice-test: OK (N=${nKamien}, M=${nKamien - 1}, 4 grupy asercji)`);
} finally {
  fs.rmSync(TMP, { recursive: true, force: true });
}
