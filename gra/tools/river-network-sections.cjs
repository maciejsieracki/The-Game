'use strict';
/**
 * R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (r5): sekcje "Sieć rzek + dopływy" i "Pangea nieregularna"
 * z map-gen-regression-test uruchamiane OSOBNO (wynik jako JSONL), dla dowolnego drzewa gra/.
 * Użycie: node river-network-sections.cjs <katalog-gra> <net|pangea> <default|noB> [seedy] [typy]
 * default = domyślne zachowanie drzewa; noB = setRiverCoastStreamsLargeOverride(false) (tylko kandydat).
 * Siatka 'standardowy', gęstość rzek medium i high (jak w map-gen-regression-test).
 */
const fs = require('fs');
const path = require('path');
const GRA = path.resolve(process.argv[2]);
const section = process.argv[3];
const mode = process.argv[4] || 'default';
const SEEDS = (process.argv[5] || '42,123,777,7,2026').split(',').map(Number);
const TYPES = (process.argv[6] || 'kontynenty,pangea,wyspy,ziemia').split(',');
const esbuild = require(path.join(GRA, 'node_modules', 'esbuild'));
const tag = `${process.pid}`;
const ENTRY = path.join(GRA, 'tools', `.river-network-sections-entry-${tag}.ts`);
const BUNDLE = path.join(GRA, 'tools', `.river-network-sections-bundle-${tag}.cjs`);
const swPath = path.join(GRA, 'src/map/riverGenSwitch.ts');
const hasSwitch = fs.existsSync(swPath)
  && /setRiverCoastStreamsLargeOverride/.test(fs.readFileSync(swPath, 'utf8'));
fs.writeFileSync(ENTRY, `export { generujSwiat } from '../src/map/generator';
export { verifyRiverNetworkConnectivity, checkTributaryJunctions, groupLandMassKeys } from '../src/map/gen-helpers';
export { isWaterTerrain } from '../src/units/setup';
${hasSwitch ? "export { setRiverCoastStreamsLargeOverride } from '../src/map/riverGenSwitch';" : ''}
`, 'utf8');
esbuild.buildSync({
  entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  outfile: BUNDLE, absWorkingDir: GRA, loader: { '.ts': 'ts', '.json': 'json' }, logLevel: 'silent',
});
const M = require(BUNDLE);
fs.unlinkSync(ENTRY);
if (mode === 'noB') {
  if (!M.setRiverCoastStreamsLargeOverride) { console.error('brak przelacznika B'); process.exit(2); }
  M.setRiverCoastStreamsLargeOverride(false);
}
const DENSITY = { rivers: 'medium', forest: 'medium', desert: 'medium', relief: 'medium' };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
function pangeaShapeMetrics(map) {
  const hexes = map.hexes;
  const masses = M.groupLandMassKeys(hexes);
  const landKeys = masses.flat();
  const landCount = landKeys.length;
  let qMin = Infinity, qMax = -Infinity, rMin = Infinity, rMax = -Infinity, coast = 0;
  for (const k of landKeys) {
    const [q, r] = k.split(',').map(Number);
    qMin = Math.min(qMin, q); qMax = Math.max(qMax, q); rMin = Math.min(rMin, r); rMax = Math.max(rMax, r);
    for (const [dq, dr] of DIRS) {
      const nh = hexes[`${q + dq},${r + dr}`];
      if (!nh || M.isWaterTerrain(nh.terenBazowy)) { coast++; break; }
    }
  }
  const sizes = masses.map((m) => m.length).sort((a, b) => b - a);
  return {
    massCount: masses.length, dominantRatio: sizes[0] / landCount,
    bboxFill: landCount / ((qMax - qMin + 1) * (rMax - rMin + 1)), coastRatio: coast / Math.sqrt(landCount),
  };
}
if (section === 'net') {
  for (const rivers of (process.env.RIVERS ? process.env.RIVERS.split(',') : ['medium', 'high'])) {
    for (const seed of SEEDS) {
      for (const typ of TYPES) {
        const t0 = Date.now();
        const map = M.generujSwiat(seed, 'standardowy', typ, { worldDensity: { ...DENSITY, rivers } });
        const W = map.szerokoscQ, H = map.wysokoscR;
        const paths = map.riverPaths ?? [], kinds = map.riverPathKinds ?? [];
        const net = M.verifyRiverNetworkConnectivity(map.hexes, paths, kinds, W, H);
        const j = M.checkTributaryJunctions(paths, kinds, map.hexes, W, H);
        console.log(JSON.stringify({
          section, mode, seed, typ, rivers, paths: paths.length,
          orphans: net.orphanCount, riverHex: net.riverHexCount, tribJunction: j.violations, ms: Date.now() - t0,
        }));
      }
    }
  }
} else if (section === 'pangea') {
  for (const seed of SEEDS) {
    const map = M.generujSwiat(seed, 'standardowy', 'pangea', { worldDensity: DENSITY });
    const pm = pangeaShapeMetrics(map);
    const ok = pm.massCount === 1 && pm.dominantRatio >= 0.97 && pm.bboxFill < 0.87 && pm.coastRatio > 3.72;
    console.log(JSON.stringify({ section, mode, seed, ...pm, ok }));
  }
}
fs.unlinkSync(BUNDLE);
