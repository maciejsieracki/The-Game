'use strict';
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('/workspace/scratch/civ-web-chargebonus-candidate/gra/node_modules/esbuild');
const ROOT = '/workspace/scratch/civ6-stadnina-r44-f999/gra';
const SRC = path.join(ROOT, 'src');
const ENTRY = path.join(__dirname, '.r44-stadnina-build-request-entry.ts');
const BUNDLE = path.join(__dirname, '.r44-stadnina-build-request.cjs');
fs.writeFileSync(ENTRY, `
export { createImprovementBuildApi } from ${JSON.stringify(path.join(SRC, 'map/improvement-build'))};
export { TerenBazowy, Nakladka } from ${JSON.stringify(path.join(SRC, 'types/hex'))};
`, 'utf8');
try {
  esbuild.buildSync({ entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    outfile: BUNDLE, resolveExtensions: ['.ts', '.js', '.json'], loader: { '.ts': 'ts', '.json': 'json' }, logLevel: 'silent' });
  const { createImprovementBuildApi, TerenBazowy: T, Nakladka: N } = require(BUNDLE);
  let pass = 0, fail = 0;
  function check(actual, expected, label) {
    if (actual === expected) { pass++; console.log(`PASS ${label}`); }
    else { fail++; console.error(`FAIL ${label}: expected ${expected}, got ${actual}`); }
  }
  function hex(q, r, terrain, overlay = N.Brak) {
    return { coords: { q, r }, terenBazowy: terrain, nakladka: overlay, ulepszenie: 'brak',
      rzeka: { obecna: false, krawedzie: [] }, wioska: { istnieje: false, ludnosc: 0 }, wlasciciel: null };
  }
  function api({ depositAtTarget = false, forestAtTarget = false, era = 3, stock = 50, researched = true, builtNeighbor = true }) {
    const center = hex(0, 0, T.Rownina, depositAtTarget ? N.Brak : N.ZlozeKonia);
    const target = hex(1, 0, T.Laka, forestAtTarget ? N.Las : (depositAtTarget ? N.ZlozeKonia : N.Brak));
    const map = { hexes: { '0,0': center, '1,0': target }, riverPaths: [], startPositions: [{ q: 0, r: 0 }] };
    const territoryNodes = [{ q: 0, r: 0, pop: 10, level: 1, ownerId: 0 }, { q: 1, r: 0, pop: 10, level: 1, ownerId: 0 }];
    const placedImprovements = builtNeighbor ? new Map([['0,0', ['stadnina']]]) : new Map();
    return createImprovementBuildApi({ map, cityNodes: [{ q: 0, r: 0, pop: 10, level: 1 }], territoryNodes,
      playerOwnerIdNum: 0, playerCivArchetype: 'rzym', playerEra: era,
      researchedTechs: researched ? new Set(['Jeździectwo']) : new Set(), horseStockAvailable: stock,
      tradeRouteKonUnlocked: false, placedImprovements }).createBuildRequest('stadnina', depositAtTarget ? 1 : 1, 0);
  }
  check(api({ depositAtTarget: true, era: 1, stock: 0, researched: true, builtNeighbor: false })?.type, 'buildImprovement',
    'złoże konia: Jeździectwo daje produkcyjne żądanie budowy bez kosztu koni w Kamieniu');
  check(api({ depositAtTarget: true, era: 1, stock: 0, researched: false, builtNeighbor: false }), null,
    'bez Jeździectwa żądanie budowy na złożu nie powstaje');
  check(api({ era: 3, stock: 49, researched: true, builtNeighbor: true }), null,
    'Żelazo poza złożem: 49 koni poniżej progu, brak żądania');
  check(api({ era: 3, stock: 50, researched: true, builtNeighbor: true })?.type, 'buildImprovement',
    'Żelazo poza złożem: sąsiednia własna Stadnina + 50 koni + Jeździectwo daje żądanie');
  check(api({ era: 3, stock: 50, researched: true, builtNeighbor: true, forestAtTarget: true }), null,
    'Las blokuje żądanie nawet z sąsiednią własną Stadniną i 50 końmi');
  console.log(`r44-stadnina-build-request-test: ${pass} passed, ${fail} failed`);
  process.exitCode = fail ? 1 : 0;
} finally {
  try { fs.unlinkSync(ENTRY); } catch {}
  try { fs.unlinkSync(BUNDLE); } catch {}
}
