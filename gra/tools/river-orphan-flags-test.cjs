'use strict';
/**
 * R-WEB-INTEG-RIVERS-LEVEL-RIVFIX1-Q1 (r2): niezmiennik „sierot” rzek.
 *
 * Po wygenerowaniu mapy KAŻDY heks ze znacznikiem rzeki (rzeka.obecna) musi być albo na trasie rzeki (riverPaths),
 * albo osiągalny od ujścia po krawędziach rzeki (buildOceanReachableRiverHexKeys z gen-helpers.ts).
 * Heks z flagą poza tym zasięgiem to „sierota” — zostaje po generatorze, jeśli brak wywołań clearUnreachedRiverFlags
 * (gen-helpers.ts: ensureRiverOutlets, finalizeRiverArraysInPlace, enforceRiverTreeParentRatio — 3 wywołania).
 *
 * Mapy 168×120: Kontynenty i Pangea (ziarna 42 i 7) oraz Wyspy ziarno 123 — ten ostatni to przypadek, w którym
 * r1 Operatora znalazł 2 sieroty („wąsy” ujścia po ostatniej bramce ujść, zob. R-WEB-MAP-RIVER-LEVEL-REGRESSION-FIX-Q1/10-operator-claude.md).
 * Poziomy Normalnie (medium) i Dużo (high) — najwyższy testowany jako maksimum (zasada testowania właściciela).
 * Czas: ok. 12 min (10 generowań map).
 *
 * Mutacja (runs/.../mutation-proof.md): wyłączenie wywołań clearUnreachedRiverFlags (3 miejsca w gen-helpers.ts) w tymczasowej kopii
 * NIE daje FAIL: stan końcowy po generatorze nie ma sierot także bez tej funkcji (drugi mechanizm: clearStrayWaterRiverMarks).
 * Test jest więc strażnikiem niezmiennika stanu końcowego, NIE dowodem działania clearUnreachedRiverFlags. Patrz mutation-proof.md.
 *
 * Uruchomienie: node tools/river-orphan-flags-test.cjs   (wynik: „WYNIK: N pass / M fail”, exit 0 = OK)
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const GRA = path.resolve(__dirname, '..');
const BUNDLE = path.join(__dirname, `.river-orphan-flags-bundle-${process.pid}.cjs`);
const ENTRY = path.join(__dirname, `.river-orphan-flags-entry-${process.pid}.ts`);

const CASES = [
  { typ: 'kontynenty', seed: 42, tier: 'medium' },
  { typ: 'kontynenty', seed: 42, tier: 'high' },
  { typ: 'kontynenty', seed: 7, tier: 'medium' },
  { typ: 'kontynenty', seed: 7, tier: 'high' },
  { typ: 'pangea', seed: 42, tier: 'medium' },
  { typ: 'pangea', seed: 42, tier: 'high' },
  { typ: 'pangea', seed: 7, tier: 'medium' },
  { typ: 'pangea', seed: 7, tier: 'high' },
  { typ: 'wyspy', seed: 123, tier: 'medium' },
  { typ: 'wyspy', seed: 123, tier: 'high' },
];
const W = 168;
const H = 120;

let pass = 0;
let fail = 0;
function check(ok, label, detail) {
  if (ok) { pass++; console.log(`PASS ${label}${detail ? ` (${detail})` : ''}`); }
  else { fail++; console.log(`FAIL ${label}${detail ? ` (${detail})` : ''}`); }
}

function buildBundle() {
  fs.writeFileSync(ENTRY, "export { generateMap } from '../src/map/generator';\n"
    + "export { TerenBazowy } from '../src/types/hex';\n"
    + "export { buildOceanReachableRiverHexKeys } from '../src/map/gen-helpers';\n", 'utf8');
  esbuild.buildSync({
    entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    loader: { '.ts': 'ts', '.json': 'json' }, outfile: BUNDLE, absWorkingDir: GRA, logLevel: 'silent',
  });
}

/**
 * Zwraca liczbę sierot po generowaniu: heks z flagą rzeki (rzeka.obecna), który NIE leży na żadnej trasie
 * i NIE jest osiągalny od ujść (zasięg = buildOceanReachableRiverHexKeys z generatora, ten sam, którym
 * clearUnreachedRiverFlags decyduje o zdjęciu flagi). Test sprawdza stan po generowaniu, nie logikę clear.
 */
function countOrphans(map, M) {
  const hexes = map.hexes;
  const keyOf = (q, r) => `${q},${r}`;
  const paths = map.riverPaths ?? [];
  const kinds = map.riverPathKinds ?? [];
  const onPath = new Set();
  for (const p of paths) for (const c of p ?? []) onPath.add(keyOf(c.q, c.r));
  const reached = M.buildOceanReachableRiverHexKeys(hexes, paths, kinds, W, H);
  let orphans = 0;
  for (const k in hexes) {
    if (hexes[k]?.rzeka?.obecna && !onPath.has(k) && !reached.has(k)) orphans++;
  }
  return orphans;
}

buildBundle();
const M = require(BUNDLE);
let totalOrphans = 0;
for (const c of CASES) {
  const map = M.generateMap(W, H, c.seed, c.typ, {
    mapSizeMenuLabel: 'Standardowy', landFraction: 0.3,
    worldDensity: { rivers: c.tier, forest: 'medium', desert: 'medium', relief: 'medium' },
  });
  const orphans = countOrphans(map, M);
  totalOrphans += orphans;
  check(orphans === 0, `${c.typ} ${W}x${H} ziarno ${c.seed} rzeki ${c.tier}: zero sierot rzeki`, `sieroty=${orphans}`);
}
check(totalOrphans === 0, 'łącznie zero sierot na wszystkich mapach', `sum=${totalOrphans}`);

for (const f of [BUNDLE, ENTRY]) { try { fs.unlinkSync(f); } catch (_) { /* brak pliku = OK */ } }
console.log(`WYNIK: ${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
