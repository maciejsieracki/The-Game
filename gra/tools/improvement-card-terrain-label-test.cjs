'use strict';
/**
 * improvement-card-terrain-label-test.cjs
 *
 * TEMAT: R-WEB-UI-SALT-WORKS-TERRAIN-FIELD-DEVKEY-Q1 (#459, SALTKEYTXT).
 *
 * Gracz nie może widzieć kluczy deweloperskich (np. "(hex.zloze=sol)") w etykietach
 * kart ulepszeń. Test wyciąga PRAWDZIWĄ funkcję `sanitizeTerrainProse` z
 * `src/ui/entityCards/improvementAdapter.ts` (bez bundlowania całego grafu zależności
 * — adapter importuje moduły Vite, np. import.meta.glob) i sprawdza:
 *  [1] dla KAŻDEGO ulepszenia z `terrain-improvements.json` etykiety "teren" i "warunek"
 *      po sanitizacji nie zawierają "=", "hex." ani "legacy";
 *  [2] konkretne przypadki (sól, miedź) dają oczekiwany tekst bez dopisków;
 *  [3] zwykła nazwa bez dopisków pozostaje bez zmian.
 * Dane źródłowe nie są zmieniane (test tylko czyta JSON).
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ADAPTER = path.join(ROOT, 'src', 'ui', 'entityCards', 'improvementAdapter.ts');
const DATA = path.join(ROOT, 'data', 'terrain-improvements.json');

let pass = 0;
let fail = 0;
function check(name, cond, detail) {
  if (cond) {
    pass++;
    console.log('PASS ' + name);
  } else {
    fail++;
    console.log('FAIL ' + name + (detail ? ' :: ' + detail : ''));
  }
}

function loadSanitizer() {
  const src = fs.readFileSync(ADAPTER, 'utf8');
  const start = src.indexOf('export function sanitizeTerrainProse(');
  if (start < 0) return null;
  const end = src.indexOf('\n}\n', start);
  if (end < 0) return null;
  const tsBody = src.slice(start, end + 3).replace('export function', 'function');
  const esbuild = require(path.resolve(ROOT, 'node_modules', 'esbuild'));
  const js = esbuild.transformSync(tsBody, { loader: 'ts' }).code;
  // eslint-disable-next-line no-new-func
  return new Function(js + '\nreturn sanitizeTerrainProse;')();
}

function finish() {
  console.log(pass + ' pass / ' + fail + ' fail');
  process.exit(fail === 0 ? 0 : 1);
}

const sanitize = loadSanitizer();
check('funkcja sanitizeTerrainProse wyekstrahowana z adaptera', typeof sanitize === 'function');
if (typeof sanitize !== 'function') {
  finish();
} else {
  const data = JSON.parse(fs.readFileSync(DATA, 'utf8'));
  const bad = /=|hex\.|legacy/;
  let checked = 0;
  for (const key of Object.keys(data)) {
    const row = data[key];
    if (!row || typeof row !== 'object' || key.startsWith('_')) continue;
    for (const field of ['teren', 'warunek']) {
      if (typeof row[field] !== 'string') continue;
      checked++;
      const out = sanitize(row[field]);
      check('[1] ' + key + '.' + field + ' bez kluczy technicznych', !bad.test(out), JSON.stringify(out));
    }
  }
  check('[1] sprawdzono pola teren/warunek', checked > 0, 'checked=' + checked);

  const salOut = sanitize('Płytkie morze, złoże soli (hex.zloze=sol)');
  check('[2] sól: teren bez dopisku', salOut === 'Płytkie morze, złoże soli', JSON.stringify(salOut));
  const salWar = sanitize('sól — wyłącznie wybrzeże morskie (kanon: złoża soli przy brzegu) lub hex.zloze=sol');
  check(
    '[2] sól: warunek bez "lub hex.zloze=sol"',
    salWar === 'sól — wyłącznie wybrzeże morskie (kanon: złoża soli przy brzegu)',
    JSON.stringify(salWar),
  );
  const cuOut = sanitize('Wzgórza, Góry, złoże miedzi (hex.zloze=miedz) lub legacy ZlozeRudy');
  check('[2] miedź: bez dopisków', cuOut === 'Wzgórza, Góry, złoże miedzi', JSON.stringify(cuOut));

  const plain = 'Wybrzeże, złoże soli';
  check('[3] zwykła nazwa bez zmian', sanitize(plain) === plain, JSON.stringify(sanitize(plain)));
  check('[3] pusty tekst', sanitize('') === '');

  // [4] dowód podłączenia: adapter faktycznie woła sanitizer dla wierszy Teren i Warunek
  // (testy wyżej dowodzą tylko funkcji; usunięcie wywołania w adapterze musi być czerwone).
  const adapterSrc = fs.readFileSync(ADAPTER, 'utf8');
  check(
    '[4] adapter: wiersz Teren woła sanitizeTerrainProse',
    adapterSrc.includes("{ label: 'Teren', ...proseRowFields(sanitizeTerrainProse(text(improvement.teren))) }"),
  );
  check(
    '[4] adapter: wiersz Warunek woła sanitizeTerrainProse',
    adapterSrc.includes(': sanitizeTerrainProse(text(improvement.warunek)),'),
  );

  finish();
}
