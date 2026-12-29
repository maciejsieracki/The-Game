'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const root = path.resolve(__dirname, '..');
const file = path.join(root, 'src', 'game', 'hard-diplomacy-policy.ts');
const out = esbuild.buildSync({
  stdin: { contents: fs.readFileSync(file, 'utf8'), resolveDir: path.dirname(file), sourcefile: file, loader: 'ts' },
  bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, require);
const p = mod.exports;

assert.equal(p.hardAllianceOfferAllowed('trudny', true, true, false), true,
  'Hard keeps a human offer at the existing maximum-trust/core condition');
assert.equal(p.hardAllianceOfferAllowed('trudny', true, false, true), true,
  'Hard permits the existing shared-threat context');
assert.equal(p.hardAllianceOfferAllowed('trudny', true, false, false), false,
  'Hard suppresses otherwise legal ordinary human alliance offers');
assert.equal(p.hardAllianceOfferAllowed('normalny', true, false, false), true,
  'Normal keeps prior offer frequency');
assert.equal(p.hardAllianceOfferAllowed('latwy', true, false, false), true,
  'Easy keeps prior offer frequency');
assert.equal(p.hardAllianceOfferAllowed('trudny', false, false, false), true,
  'Hard does not change AI-to-AI proposal eligibility');
assert.equal(p.hardSharedWarOfferAllowed('trudny', true), true,
  'Hard retains the existing AI-to-player shared-war offer against confirmed leader');
assert.equal(p.hardSharedWarOfferAllowed('trudny', false), false,
  'Hard suppresses existing offer against an ordinary target');
assert.equal(p.hardSharedWarOfferAllowed('normalny', false), true,
  'Normal keeps prior shared-war offer behavior');

const main = fs.readFileSync(path.join(root, 'src', 'main.ts'), 'utf8');
const ai = fs.readFileSync(path.join(root, 'src', 'game', 'ai.ts'), 'utf8');
assert.match(ai, /hardAllianceOfferAllowed\([\s\S]*?sojuszCoreMet && rel\.relation\.zaufanie >= 100[\s\S]*?rel\.wspolnaWojnaAktywna === true/,
  'player alliance filter uses existing acceptance core plus an existing threat flag');
assert.match(main, /const confirmedLeaderNow = getAllianceDifficulty\(\) === 'trudny'[\s\S]*?hardSharedWarOfferAllowed\(getAllianceDifficulty\(\), confirmedLeaderNow === x\)/,
  'Hard shared-war filter uses the live current-power leader preview only on the existing AI-to-player offer route');
assert.match(main, /evaluateSharedWarAcceptance\(ctx\) !== 'ok'/,
  'shared-war offer retains its existing acceptance evaluator');
assert.match(main, /const confirmedLeaderNow = getAllianceDifficulty\(\) === 'trudny'[\s\S]*?updateLeaderTrackerForTurn\(\)/,
  'existing Hard offer route refreshes leader qualification before generation');
assert.match(main, /if \(liderKoalicjiUpdatedAtTurn === turn\) return liderKoalicjiStan\.lider;/,
  'leader confirmation advances at most once per turn');
assert.match(main, /new Map<number, number>\(\[ME\(\), \.\.\.owners\]/,
  'leader power inputs use the active human seat');
assert.match(main, /liderKoalicjiStan = initLiderKoalicjiStan\(\);[\s\S]*?function restoreGameFromSave/,
  'new game starts reset ephemeral leader confirmation');
assert.match(main, /function restoreGameFromSave\(saved: SaveGame\): void \{\s*\/\/ The confirmed leader tracker is intentionally not persisted; do not carry it across loads\.\s*liderKoalicjiStan = initLiderKoalicjiStan\(\);/,
  'loading a save resets the non-persisted leader confirmation');
assert.doesNotMatch(main.slice(main.indexOf('function runAiSharedWarOffersToPlayer'), main.indexOf('function sharedWarRequestTargetsFor')),
  /wspolna_wojna_nowa/,
  'no additional new-war invitation route was added');
console.log('PASS hard diplomacy policy: exceptional alliance frequency, existing shared-war filter, lower-mode preservation');
