'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const REPO = path.join(ROOT, 'scratch', 'candidate-mig15');
const BUILD = path.join(ROOT, 'scratch', 'host-task14-cfbe3ae0-02');
const COMMIT = 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
const PINS = [
  ['index.html', 21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  ['audio-pack-1.js', 39803262, '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
  ['audio-pack-2.js', 39999512, '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
  ['audio-pack-3.js', 11556324, '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
];

function check(ok, message) { if (!ok) throw new Error('BLOCK: ' + message); }
function sha(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
function git(args, encoding = 'utf8') {
  const r = spawnSync('git', ['-C', REPO, ...args], { encoding, maxBuffer: 128 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`BLOCK: git ${args.join(' ')} failed: ${String(r.stderr).trim()}`);
  return r.stdout;
}
function source(rel) { return git(['show', `${COMMIT}:${rel}`]); }

function main() {
  const buildLog = fs.readFileSync(path.join(BUILD, 'build.log'), 'utf8');
  const wikiLog = fs.readFileSync(path.join(BUILD, 'wiki.log'), 'utf8');
  check(buildLog.includes(`TYPECHECK_OK ${COMMIT}`), 'build log does not bind source commit');
  const files = [];
  for (const [name, expectedBytes, expectedSha] of PINS) {
    const bytes = fs.readFileSync(path.join(BUILD, name));
    check(bytes.length === expectedBytes, `${name} byte count mismatch`);
    const actualSha = sha(bytes);
    check(actualSha === expectedSha, `${name} SHA-256 mismatch`);
    files.push({ name, bytes: bytes.length, sha256: actualSha });
  }
  const bundle = fs.readFileSync(path.join(BUILD, 'index.html'), 'utf8');
  const renderer = source('gra/src/render/cities.ts');
  const badge = source('gra/src/render/cityMapStatChip.ts');
  const empire = source('gra/src/ui/empireDetailPanel.ts');
  const mainTs = source('gra/src/main.ts');
  const types = source('gra/src/ui/empireDetailTypes.ts');
  const pools = JSON.parse(source('gra/data/city-names-pools.json'));

  check(!bundle.includes('data-city-name'), 'pinned bundle unexpectedly contains data-city-name');
  check(!renderer.includes('data-city-name') && !badge.includes('data-city-name'), 'renderer unexpectedly creates data-city-name');
  check(renderer.includes('makeCityMapBadgeSprite(badge, this.statTexCache)') && renderer.includes("sprite.userData['cityId'] = cityId"), 'renderer no longer shows sprite creation/id binding');
  check(badge.includes('CanvasTexture'), 'badge renderer does not show CanvasTexture backing');
  check(types.includes('city names are not unique within one') || types.includes('nazwy miast NIE są unikalne'), 'source no longer documents duplicate-name risk');
  check(empire.includes('data-miasto-scope=') && empire.includes('miastoScopeCityId = next'), 'public city scope selector not found');
  check(mainTs.includes('openCityPanelForPlayer(clickedCity)'), 'public map-click city-panel route not found');
  check(!empire.includes('data-city-name'), 'city list unexpectedly has data-city-name marker');

  const nameOwners = new Map();
  for (const [civ, pool] of Object.entries(pools)) {
    for (const name of (pool.miasta_cywilizacji || [])) {
      const owners = nameOwners.get(name) || [];
      owners.push(civ);
      nameOwners.set(name, owners);
    }
  }
  const duplicates = [...nameOwners].filter(([, owners]) => owners.length > 1);
  check(duplicates.length > 0, 'expected duplicate names across city pools were not found');

  const listFunctionStart = empire.indexOf('function wireMiastoScopeButtons');
  const listFunctionEnd = empire.indexOf('function wireMiastoResFilter', listFunctionStart);
  const listFunction = empire.slice(listFunctionStart, listFunctionEnd);
  check(listFunctionStart >= 0 && listFunctionEnd > listFunctionStart && !listFunction.includes('openCityPanelForPlayer'), 'city list selector route changed; inspect manually');

  const sourceProof = {};
  for (const rel of ['gra/src/render/cities.ts', 'gra/src/render/cityMapStatChip.ts', 'gra/src/ui/empireDetailPanel.ts', 'gra/src/ui/empireDetailTypes.ts', 'gra/src/main.ts', 'gra/data/city-names-pools.json']) {
    const bytes = Buffer.from(source(rel), 'utf8');
    sourceProof[rel] = { bytes: bytes.length, sha256: sha(bytes), gitBlob: git(['rev-parse', `${COMMIT}:${rel}`]).trim() };
  }
  process.stdout.write(JSON.stringify({ result: 'OFFLINE_STATIC_LINK_OK', buildSourceCommit: COMMIT, buildFiles: files, sourceProof, duplicateCityNamesAcrossPools: duplicates.length, duplicateExamples: duplicates.slice(0, 5), wikiLog: wikiLog.trim(), publicCityList: 'data-miasto-scope buttons filter the detail view by cityId; no city-panel entry in that click handler', mapEntry: 'public map click opens city panel for the clicked City', dataCityNameOnBundle: false, runtime: 'NOT RUN' }, null, 2) + '\n');
}

try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
