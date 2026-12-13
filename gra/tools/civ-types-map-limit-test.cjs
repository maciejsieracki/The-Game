'use strict';

// R-WEB-MAPA-LIMIT-CYWILIZACJI-Q1 — exercises the production menu-limit API
// against the exact civ roster and Panel-E data at the target commit.
// Run from gra/: node tools/civ-types-map-limit-test.cjs

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));

const GRA = path.resolve(__dirname, '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'civ-types-map-limit-'));
const entry = path.join(TMP, 'entry.cjs');
const output = path.join(TMP, 'bundle.cjs');

fs.writeFileSync(entry, `
const { civTypesMenuForMapLabel, maxCivTypesForStartEpoch } = require(${JSON.stringify(path.join(GRA, 'src/map/newGameMapDefaults.ts'))});
const civData = require(${JSON.stringify(path.join(GRA, 'data/civs.json'))});
module.exports = { civTypesMenuForMapLabel, maxCivTypesForStartEpoch, civs: civData.cywilizacje };
`);

async function main() {
  try {
    esbuild.buildSync({
      entryPoints: [entry],
      bundle: true,
      platform: 'node',
      format: 'cjs',
      target: 'node18',
      outfile: output,
      logLevel: 'silent',
    });
    const { civTypesMenuForMapLabel, maxCivTypesForStartEpoch, civs } = require(output);
    const stoneCount = maxCivTypesForStartEpoch('kamien', civs);
    assert.equal(stoneCount, 8, 'F997 roster has 8 unique civs available in Stone Age, including the player');

    const expectations = [
      ['Malenki', 'kamien', '5'], // below Standard: retain Panel-E limit
      ['Mały', 'kamien', '6'], // below Standard: retain Panel-E limit
      ['Standardowy', 'kamien', String(stoneCount)],
      ['Duży', 'kamien', String(stoneCount)],
      ['Standardowy', 'braz', '14'],
      ['Standardowy', 'zelazo', '15'],
    ];
    for (const [map, epoch, expectedMax] of expectations) {
      const { opts } = civTypesMenuForMapLabel(map, epoch, civs);
      assert.equal(opts.at(-1), expectedMax, `${map}/${epoch} maximum option`);
    }
    console.log(`PASS ${expectations.length} production menu-limit cases; Stone roster count=${stoneCount}`);
  } finally {
    fs.rmSync(TMP, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
