'use strict';
/**
 * city-panel-growth-pace-reason-test.cjs -- R-WEB-UI-POPULATION-GROWTH-PACE-REASON-TEXT-Q1
 * Run: cd gra && node tools/city-panel-growth-pace-reason-test.cjs
 *
 * Pilnuje podpowiedzi przy napisie „Tempo ×…” w sekcji WZROST ludności panelu miasta:
 * gracz ma widzieć, że mnożnik wynika z ustawienia gry „Wzrost ludności” (wspólnego dla
 * wszystkich cywilizacji), a nie z czegoś innego.
 *   1. KONTRAKT FUNKCJI -- growthPaceReasonTitle(mnożnik) dla wolny/normalny/wysoki zawiera
 *      nazwę ustawienia, mnożnik i zapis „wszystkich cywilizacji". Funkcja jest wyciągnięta
 *      z cityPanel.ts (nie przepisana w teście); jej zależność formatLiczbaPl bundlowana
 *      z formatPl.ts. Cały cityPanel.ts nie jest bundlowany (wymaga DOM przy ładowaniu).
 *   2. PRZYPIĘTY MARKUP -- wiersz „Tempo ×…” w cityPanel.ts niesie atrybut title z tą funkcją.
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA = path.resolve(__dirname, '..');
const CITY_PANEL_SRC = path.join(GRA, 'src', 'ui', 'cityPanel.ts');
const ENTRY = path.join(__dirname, '.city-panel-growth-pace-reason-entry.ts');
const BUNDLE = path.join(__dirname, '.city-panel-growth-pace-reason-bundle.cjs');

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log(`PASS ${name}`);
  else { failures++; console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`); }
}

(async () => {
  const src = fs.readFileSync(CITY_PANEL_SRC, 'utf8');

  // 2. Przypięty markup: wiersz Tempo niesie title z helpera.
  check('markup: wiersz „Tempo ×” ma atrybut title z growthPaceReasonTitle',
    /<span title="\$\{growthPaceReasonTitle\(bd\.paceMultiplier \?\? 1\)\}">Tempo ×\$\{formatLiczbaPl/.test(src));

  // 1. Wyciągnięcie funkcji z cityPanel.ts (od deklaracji do pierwszego „\n}” na poziomie zero).
  const startMarker = 'export function growthPaceReasonTitle(';
  const start = src.indexOf(startMarker);
  const end = start >= 0 ? src.indexOf('\n}\n', start) : -1;
  check('źródło: funkcja growthPaceReasonTitle istnieje w cityPanel.ts', start >= 0 && end > start);
  if (start < 0 || end < 0) {
    console.log(`${failures} FAIL(S)`);
    process.exit(1);
  }
  const fnSource = src.slice(start, end + 3).replace('export function', 'function');

  fs.writeFileSync(ENTRY, `
export { formatLiczbaPl } from '../src/ui/formatPl';
export { WZROST_LUDNOSCI_PACE } from '../src/game/population-growth-tempo';
`, 'utf8');
  await esbuild.build({
    entryPoints: [ENTRY],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    outfile: BUNDLE,
    absWorkingDir: GRA,
    logLevel: 'silent',
    resolveExtensions: ['.ts', '.js', '.json'],
  });
  const mod = require(BUNDLE);
  const { formatLiczbaPl, WZROST_LUDNOSCI_PACE } = mod;
  // eslint-disable-next-line no-new-func
  const fnJs = esbuild.transformSync(fnSource, { loader: 'ts', format: 'cjs', target: 'node18' }).code;
  const growthPaceReasonTitle = new Function('formatLiczbaPl', `${fnJs}\nreturn growthPaceReasonTitle;`)(formatLiczbaPl);

  const cases = [
    ['wolny', WZROST_LUDNOSCI_PACE.wolny, 'Wolny', '×0,5'],
    ['normalny', WZROST_LUDNOSCI_PACE.normalny, 'Normalny', '×1,0'],
    ['wysoki', WZROST_LUDNOSCI_PACE.wysoki, 'Wysoki', '×1,5'],
  ];
  for (const [key, mult, nazwa, mnoznik] of cases) {
    const txt = growthPaceReasonTitle(mult);
    check(`${key}: podpowiedź zawiera nazwę ustawienia „Wzrost ludności: ${nazwa}”`,
      txt.includes(`„Wzrost ludności: ${nazwa}”`), txt);
    check(`${key}: podpowiedź zawiera mnożnik ${mnoznik}`, txt.includes(mnoznik), txt);
    check(`${key}: podpowiedź mówi o wszystkich cywilizacjach`, txt.includes('wszystkich cywilizacji'), txt);
  }

  console.log(failures === 0 ? 'ALL PASS' : `${failures} FAIL(S)`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => {
  console.error('[city-panel-growth-pace-reason-test] error:', e && (e.stack || e.message || e));
  process.exit(1);
});
