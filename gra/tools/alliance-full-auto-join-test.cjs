'use strict';
/**
 * alliance-full-auto-join-test.cjs — ALLY1B CZĘŚĆ 2 (Q114=B): sojusz PEŁNY = automatyczne wejście
 * sojusznika do wojny sojusznika; sojusz OBRONNY bez zmian (heurystyka N4).
 * Test wykonawczy: esbuild na realnych modułach (diplomacy-treaties.ts, alliance-war-obligation.ts)
 * + kontrola wiringu w main.ts. Run from gra/:  node tools/alliance-full-auto-join-test.cjs
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ENTRY = path.resolve(__dirname, '.alliance-full-auto-join-entry.ts');
const BUNDLE = path.resolve(__dirname, '.alliance-full-auto-join-bundle.cjs');

fs.writeFileSync(
  ENTRY,
  `export { shouldHonorAllianceWarObligation } from '../src/game/alliance-war-obligation';
export { allianceObligationsForWarDeclaration } from '../src/game/diplomacy-treaties';`,
  'utf8',
);
esbuild.buildSync({
  entryPoints: [ENTRY],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: BUNDLE,
  absWorkingDir: path.resolve(__dirname, '..'),
  logLevel: 'silent',
});
const { shouldHonorAllianceWarObligation, allianceObligationsForWarDeclaration } = require(BUNDLE);

let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; console.log('  OK:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function eq(a, b, msg) {
  assert(a === b, `${msg} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`);
}

// Słaby, wielowojenny, nieufny sojusznik — N4 odmówiłby wszędzie poza sojuszem pełnym.
const WEAK = {
  allyId: 3, mustDeclareWarOn: 2, attackerId: 1, victimId: 4,
  militaryRatio: 0.2, activeWarCount: 3, peacefulArchetype: true,
  trustToRequestingAlly: 0,
};

console.log('\n--- 1: sojusz PEŁNY + flaga włączona → zawsze wchodzi (słaby/wielowojenny/nieufny) ---');
eq(shouldHonorAllianceWarObligation({ ...WEAK, sojuszPelny: true, pelnyAutomatyczny: true }), true, 'pełny+auto, słaby');
eq(shouldHonorAllianceWarObligation({ ...WEAK, sojuszPelny: true, pelnyAutomatyczny: true, militaryRatio: 2 }), true, 'pełny+auto, silny');

console.log('\n--- 2: sojusz OBRONNY (sojuszPelny=false) → N4 bez zmian ---');
eq(shouldHonorAllianceWarObligation({ ...WEAK, sojuszPelny: false, pelnyAutomatyczny: true }), false, 'obronny+auto, słaby odmawia');
eq(shouldHonorAllianceWarObligation({ ...WEAK, pelnyAutomatyczny: true }), false, 'brak flagi sojuszPelny, słaby odmawia');
eq(shouldHonorAllianceWarObligation({ ...WEAK, sojuszPelny: false, militaryRatio: 2, activeWarCount: 0, trustToRequestingAlly: 50, pelnyAutomatyczny: true }), true, 'obronny silny honoruje');

console.log('\n--- 3: sojusz PEŁNY przy wyłączonej fladze → dawna heurystyka N4 (kompatybilność) ---');
eq(shouldHonorAllianceWarObligation({ ...WEAK, sojuszPelny: true, pelnyAutomatyczny: false }), false, 'pełny bez flagi auto odmawia słabego');
eq(shouldHonorAllianceWarObligation({ ...WEAK, sojuszPelny: true }), false, 'pełny bez pelnyAutomatyczny odmawia słabego');

console.log('\n--- 4: obowiązek z realnych traktatów niesie sojuszPelny ---');
const pelny = { id: 'p1', rodzaj: 'sojusz_pelny', strony: [1, 2], wygasaTura: null };
const obronny = { id: 'o1', rodzaj: 'sojusz_defensywny', strony: [1, 2], wygasaTura: null };
const obPelnyDecl = allianceObligationsForWarDeclaration([pelny], 2, 5);
eq(obPelnyDecl.length, 1, 'declared_war przez pełny: 1 obowiązek');
eq(obPelnyDecl[0].sojuszPelny, true, 'declared_war pełny → sojuszPelny=true');
const obObronnyAtt = allianceObligationsForWarDeclaration([obronny], 2, 1);
eq(obObronnyAtt.length, 1, 'attacked przez obronny: 1 obowiązek');
eq(obObronnyAtt[0].sojuszPelny, false, 'attacked obronny → sojuszPelny=false');
const obPelnyAtt = allianceObligationsForWarDeclaration([pelny], 5, 1);
eq(obPelnyAtt[0] && obPelnyAtt[0].sojuszPelny, true, 'attacked przez pełny → sojuszPelny=true');

console.log('\n--- 5: wiring (kontrola obecności przekazania flagi w źródle) ---');
const root = path.resolve(__dirname, '..');
const mainSrc = fs.readFileSync(path.join(root, 'src', 'main.ts'), 'utf8');
assert(/sojuszPelny:\s*ob\.sojuszPelny === true/.test(mainSrc), 'wiring obecny: M1 ctx flagi w main.ts');
// ALLY1B r3: flaga przeniesiona do data/diplomacy-alliance-war-params.json (plik objęty allowlistą diplomacy*.json).
assert(/pelnyAutomatyczny:\s*isAutoAllianceJoinEnabled\(\)/.test(mainSrc), 'wiring obecny: M2 parametr w main.ts (flaga z diplomacy-alliance-war-params.json)');
const honorSrc = fs.readFileSync(path.join(root, 'src', 'game', 'alliance-war-obligation.ts'), 'utf8');
assert(/if \(inp\.sojuszPelny && inp\.pelnyAutomatyczny\) return true;/.test(honorSrc), 'wiring obecny: M3 skrót pełnego sojuszu w shouldHonor');
const diplSrc = fs.readFileSync(path.join(root, 'src', 'game', 'diplomacy-treaties.ts'), 'utf8');
assert((diplSrc.match(/sojuszPelny: /g) || []).length >= 2, 'wiring obecny: M4 sojuszPelny w allianceObligations (2 miejsca)');

console.log(`\n========================================\nalliance-full-auto-join-test: ${passed} passed, ${failed} failed`);
try { fs.unlinkSync(ENTRY); fs.unlinkSync(BUNDLE); } catch (_) { /* sprzątanie */ }
process.exit(failed > 0 ? 1 : 0);
