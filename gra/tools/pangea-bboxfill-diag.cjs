'use strict';
/**
 * R-WEB-MAPGEN-PANGEA-BBOXFILL-PREEXISTING-FAIL-DIAG-Q1: narzędzie pomiarowe (bez asercji).
 * Liczy metryki kształtu Pangei (bboxFill, coast/√A, udział lądu, masy) dla podanych ziaren
 * w izolowanym bundle generatora. Metryki IDENTYCZNE z sekcją `pangea` /
 * `metryki:pangea` w map-gen-regression-sections.cjs (ten sam wzór, te same ustawienia gęstości).
 *
 * Użycie (z katalogu repo, wymaga esbuild dostępnego dla node):
 *   node gra/tools/pangea-bboxfill-diag.cjs 42,123,777,7,2026
 *   DUMP=/abs/prefix node gra/tools/pangea-bboxfill-diag.cjs 42   (zrzut heksów: <prefix>-<seed>.json)
 * Wynik: linia `PM_JSON [...]`. Pliki tymczasowe generatora usuwane po zakończeniu.
 */
const fs = require('fs');
const path = require('path');

const GRA = path.resolve(__dirname, '..');
const SEEDS = (process.argv[2] || '42,123,777,7,2026').split(',').map(Number);
const TYP = process.argv[3] || 'pangea';
const SIZE = process.argv[4] || 'standardowy';
const DENSITY = { rivers: 'medium', forest: 'medium', desert: 'medium', relief: 'medium' };
const ENTRY = path.join(__dirname, `.pangea-diag-entry-${process.pid}.ts`);
const BUNDLE = path.join(__dirname, `.pangea-diag-bundle-${process.pid}.cjs`);

function loadGenerator() {
  const esbuild = require('esbuild');
  fs.writeFileSync(
    ENTRY,
    `export { generujSwiat } from '../src/map/generator';
export { groupLandMassKeys } from '../src/map/gen-helpers';
export { isWaterTerrain } from '../src/units/setup';\n`,
    'utf8',
  );
  esbuild.buildSync({
    entryPoints: [ENTRY],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    outfile: BUNDLE,
    absWorkingDir: GRA,
    loader: { '.ts': 'ts', '.json': 'json' },
    logLevel: 'silent',
  });
  return require(BUNDLE);
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];

function shapeMetrics(M, hexes) {
  const masses = M.groupLandMassKeys(hexes);
  const landKeys = masses.flat();
  const landCount = landKeys.length;
  let qMin = Infinity, qMax = -Infinity, rMin = Infinity, rMax = -Infinity, coast = 0;
  for (const k of landKeys) {
    const [q, r] = k.split(',').map(Number);
    qMin = Math.min(qMin, q); qMax = Math.max(qMax, q);
    rMin = Math.min(rMin, r); rMax = Math.max(rMax, r);
    for (const [dq, dr] of DIRS) {
      const nh = hexes[`${q + dq},${r + dr}`];
      if (!nh || M.isWaterTerrain(nh.terenBazowy)) { coast++; break; }
    }
  }
  const area = (qMax - qMin + 1) * (rMax - rMin + 1);
  const sizes = masses.map((m) => m.length).sort((a, b) => b - a);
  return {
    masy: masses.length,
    dominant: +(sizes[0] / landCount).toFixed(4),
    bboxFill: +(landCount / area).toFixed(4),
    coastRatio: +(coast / Math.sqrt(landCount)).toFixed(4),
    ladHexy: landCount,
    hexy: Object.keys(hexes).length,
  };
}

function main() {
  let M;
  try {
    M = loadGenerator();
    const out = [];
    for (const seed of SEEDS) {
      const map = M.generujSwiat(seed, SIZE, TYP, { worldDensity: DENSITY });
      out.push(Object.assign({ seed }, shapeMetrics(M, map.hexes)));
      if (process.env.DUMP) {
        const rows = Object.entries(map.hexes).map(([k, h]) => [k, h.terenBazowy]);
        fs.writeFileSync(`${process.env.DUMP}-${seed}.json`, JSON.stringify(rows));
      }
    }
    console.log(`PM_JSON ${JSON.stringify(out)}`);
  } finally {
    for (const f of [ENTRY, BUNDLE]) {
      try { fs.unlinkSync(f); } catch (_) { /* brak pliku = OK */ }
    }
  }
}

main();
