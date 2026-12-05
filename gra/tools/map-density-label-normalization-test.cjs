'use strict';
/**
 * node tools/map-density-label-normalization-test.cjs
 * Regresja: etykiety PL z ż/ś/ć/ń/ź (np. „Dużo”, „Duży”, „Średnia”) muszą mapować się
 * na właściwe tiery silnika. Bundluje PRAWDZIWY gra/src/map/newGameMapDefaults.ts (bez regex na źródle).
 */

const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');
const os = require('os');

const GRA = path.resolve(__dirname, '..');
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'map-density-label-'));
const bundle = path.join(outDir, 'bundle.cjs');

try {
  esbuild.buildSync({
    stdin: {
      contents: `export * from '../src/map/newGameMapDefaults';`,
      resolveDir: path.join(GRA, 'tools'),
      sourcefile: 'entry.ts',
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    loader: { '.ts': 'ts', '.json': 'json' },
    outfile: bundle,
    absWorkingDir: GRA,
    logLevel: 'silent',
  });

  const M = require(bundle);

  let passed = 0;
  let failed = 0;
  function assert(c, msg) {
    if (c) { passed++; console.log('PASS:', msg); }
    else { failed++; console.error('FAIL:', msg); }
  }

  console.log('map-density-label-normalization-test\n');

  // Oczekiwane mapowanie dla każdej etykiety menu gęstości (DENSITY_MENU_LABELS).
  const densityExpect = { 'Mało': 'low', 'Normalnie': 'medium', 'Dużo': 'high' };
  for (const label of M.DENSITY_MENU_LABELS) {
    const want = densityExpect[label];
    const got = M.densityTierFromLabel(label);
    assert(want !== undefined, `DENSITY_MENU_LABELS zawiera znany wpis: ${label}`);
    assert(got === want, `densityTierFromLabel('${label}') = ${got} (oczekiwano ${want})`);
  }

  // Oczekiwane mapowanie dla każdej etykiety jakości (QUALITY_MENU_LABELS).
  const qualityExpect = { 'Niska': 'low', 'Średnia': 'medium', 'Wysoka': 'high' };
  for (const label of M.QUALITY_MENU_LABELS) {
    const want = qualityExpect[label];
    const got = M.qualityTierFromLabel(label);
    assert(want !== undefined, `QUALITY_MENU_LABELS zawiera znany wpis: ${label}`);
    assert(got === want, `qualityTierFromLabel('${label}') = ${got} (oczekiwano ${want})`);
  }

  // Duży / Ogromny (isLargeMapMenuLabel) z polskimi znakami.
  assert(M.isLargeMapMenuLabel('Duży') === true, "isLargeMapMenuLabel('Duży') = true");
  assert(M.isLargeMapMenuLabel('Ogromny') === true, "isLargeMapMenuLabel('Ogromny') = true");
  assert(M.isLargeMapMenuLabel('Mały') === false, "isLargeMapMenuLabel('Mały') = false");
  assert(M.isLargeMapMenuLabel('Standardowy') === false, "isLargeMapMenuLabel('Standardowy') = false");

  // Pokrycie każdego składnika normalizacji (ż/ź/ś/ć/ń): etykieta z danym znakiem
  // musi po złożeniu trafić w klucz. Bez danej gałęzi wynik się zmienia.
  // ż: 'Duży' i 'Dużo' (test wyżej). ź: 'Duźy'. ś: 'Niśka'. ń: 'Ogromńy'.
  // ć: brak klucza z literą c w publicznym API, więc ć nie da się sprawdzić bez zmiany źródła (zapisane w raporcie).
  assert(M.isLargeMapMenuLabel('Duźy') === true, "isLargeMapMenuLabel('Duźy') = true (ź→z)");
  assert(M.qualityTierFromLabel('Niśka') === 'low', "qualityTierFromLabel('Niśka') = low (ś→s)");
  assert(M.isLargeMapMenuLabel('Ogromńy') === true, "isLargeMapMenuLabel('Ogromńy') = true (ń→n)");

  // Ścieżka kreatora: worldGenerationPresetFromLabels przyjmuje etykiety z ui-params.
  const preset = M.worldGenerationPresetFromLabels({
    resources: 'Dużo',
    rivers: 'Mało',
    desert: 'Normalnie',
    forest: 'Dużo',
    relief: 'Dużo',
  });
  assert(preset.resources === 'high', `worldGenerationPresetFromLabels resources 'Dużo' = ${preset.resources} (oczekiwano high)`);
  assert(preset.rivers === 'low', `worldGenerationPresetFromLabels rivers 'Mało' = ${preset.rivers} (oczekiwano low)`);
  assert(preset.forest === 'high', `worldGenerationPresetFromLabels forest 'Dużo' = ${preset.forest} (oczekiwano high)`);
  assert(preset.relief === 'high', `worldGenerationPresetFromLabels relief 'Dużo' = ${preset.relief} (oczekiwano high)`);

  console.log(`\nWynik: ${passed} PASS, ${failed} FAIL`);
  if (failed > 0) process.exitCode = 1;
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}
