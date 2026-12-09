'use strict';
/**
 * hotseat-save-midround-seats-test.cjs -- bramka R-WEB-HOTSEAT-LOAD-MIDROUND-SEATS-FINISHED-RESET-FIX-Q1.
 *
 * Zapis w połowie rundy hot-seat musi nieść zbiór foteli, które już zakończyły turę
 * (`hotSeatFinishedOwnerIds`), a wczytanie musi go odtworzyć (bez resetu do fotela 1).
 *
 * Część wykonawcza (esbuild): human-owners.ts (walidacja) oraz save.ts (serializeGame /
 * deserializeGame -- round-trip pola opcjonalnego, zgodność wsteczna).
 * Część kontraktowa (źródło main.ts): zapis i przywrócenie pola są podpięte w
 * buildSaveGameSnapshot / restoreGameFromSave, a przywrócenie jest po resecie sesji.
 *
 * Run: node tools/hotseat-save-midround-seats-test.cjs   (z katalogu gra/)
 */

const fs = require('fs');
const path = require('path');

const esbuild = (() => {
  const apiPath = path.resolve(__dirname, '..', 'node_modules', 'esbuild');
  try { return require(apiPath); }
  catch (e) {
    console.error('[hotseat-save-midround-seats-test] esbuild not found. Run: npm ci --ignore-scripts (from gra/)');
    process.exit(1);
  }
})();

const ENTRY_FILE = path.resolve(__dirname, '.hotseat-save-midround-seats-entry.ts');
const BUNDLE_FILE = path.resolve(__dirname, '.hotseat-save-midround-seats-bundle.cjs');

const ENTRY_TS = `
export { sanitizeFinishedHumanSeats, nextHumanSeat } from '../src/game/human-owners';
export { serializeGame, deserializeGame } from '../src/game/save';
`;

fs.writeFileSync(ENTRY_FILE, ENTRY_TS);

try {
  esbuild.buildSync({
    entryPoints: [ENTRY_FILE],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: BUNDLE_FILE,
    logLevel: 'silent',
  });
} catch (e) {
  console.error('[hotseat-save-midround-seats-test] esbuild bundle failed:', e.message || e);
  process.exit(1);
} finally {
  try { fs.unlinkSync(ENTRY_FILE); } catch { /* best-effort */ }
}

let mod;
try {
  delete require.cache[require.resolve(BUNDLE_FILE)];
  mod = require(BUNDLE_FILE);
} catch (e) {
  console.error('[hotseat-save-midround-seats-test] require bundle failed:', e.message || e);
  process.exit(1);
} finally {
  try { fs.unlinkSync(BUNDLE_FILE); } catch { /* best-effort */ }
}

const { sanitizeFinishedHumanSeats, nextHumanSeat, serializeGame, deserializeGame } = mod;

// ---------------------------------------------------------------------------
// Asercje
// ---------------------------------------------------------------------------

let pass = 0;
let fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (detail !== undefined ? ' -- ' + detail : '')); }
}
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

// Minimalny zapis v3 (pola wymagane przez serializeGame/deserializeGame).
function minimalSave(extra) {
  return Object.assign({
    wersja: 3,
    tura: 3,
    seed: 4242,
    units: [],
    cities: [],
    exploredByHuman: [[0, []], [1, []]],
    gracze: [],
    humanOwnerIds: [0, 1],
    activeHumanOwnerId: 1,
    meta: {},
  }, extra);
}

const HUMANS = [0, 1];

console.log('(a) zapis w polowie rundy -> wczytanie: zbior odtworzony, aktywny fotel 2 nie cofa sie');
{
  // Fotel 1 (ownerId 0) skończył turę; aktywny fotel 2 (ownerId 1).
  const live = minimalSave({ hotSeatFinishedOwnerIds: [0] });
  const json = serializeGame(live);
  const loaded = deserializeGame(json);
  check('pole przezywa serializeGame->deserializeGame', eq(loaded.hotSeatFinishedOwnerIds, [0]),
    JSON.stringify(loaded.hotSeatFinishedOwnerIds));
  const restored = sanitizeFinishedHumanSeats(loaded.hotSeatFinishedOwnerIds, loaded.humanOwnerIds);
  check('zbior odtworzony po wczytaniu = [0]', eq(restored, [0]), JSON.stringify(restored));
  check('aktywny fotel (1) NIE jest w odtworzonym zbiorze', !restored.includes(loaded.activeHumanOwnerId));
  check('aktywny fotel pozostaje 1 po wczytaniu', loaded.activeHumanOwnerId === 1);
  check('kolejka: po zakonczeniu fotela 1 nastepny (2) nie jest skonczony',
    nextHumanSeat({ humanOwnerIds: HUMANS, activeHumanOwnerId: 1 }) === 0 && !restored.includes(1));
}

console.log('(b) zapis na granicy rundy (pusty zbior) -> pusty zbior po wczytaniu');
{
  const live = minimalSave({ activeHumanOwnerId: 0 });
  const json = serializeGame(live);
  const loaded = deserializeGame(json);
  check('granica rundy: brak pola w zapisie (pole dopisywane tylko przy niepustym zbiorze)',
    !('hotSeatFinishedOwnerIds' in JSON.parse(json)) || eq(JSON.parse(json).hotSeatFinishedOwnerIds, []));
  const restored = sanitizeFinishedHumanSeats(loaded.hotSeatFinishedOwnerIds, loaded.humanOwnerIds);
  check('granica rundy: zbior pusty', eq(restored, []), JSON.stringify(restored));
}

console.log('(c) stary zapis bez pola -> pusty zbior, bez wyjatku');
{
  const legacy = minimalSave({});
  delete legacy.hotSeatFinishedOwnerIds;
  let loaded = null;
  let threw = false;
  try { loaded = deserializeGame(JSON.stringify(legacy)); } catch (e) { threw = true; }
  check('deserializeGame starego zapisu nie rzuca', !threw);
  check('stary zapis: pole undefined', loaded !== null && loaded.hotSeatFinishedOwnerIds === undefined);
  const restored = loaded ? sanitizeFinishedHumanSeats(loaded.hotSeatFinishedOwnerIds, loaded.humanOwnerIds) : null;
  check('stary zapis: zbior pusty', eq(restored, []), JSON.stringify(restored));
  check('sanitize(undefined) = []', eq(sanitizeFinishedHumanSeats(undefined, HUMANS), []));
  check('sanitize(niepoprawny typ) = []', eq(sanitizeFinishedHumanSeats('0,1', HUMANS), []));
}

console.log('(d) walidacja: id spoza humanOwnerIds odrzucone, duplikaty usuniete');
{
  check('id spoza foteli odrzucone', eq(sanitizeFinishedHumanSeats([0, 7, -1, 99], HUMANS), [0]));
  check('duplikaty usuniete', eq(sanitizeFinishedHumanSeats([1, 1, 0, 0], HUMANS), [1, 0]));
  check('nie-liczby i niecałkowite ignorowane', eq(sanitizeFinishedHumanSeats([null, '1', 1.5, {}, 1], HUMANS), [1]));
  check('single-player [0]: id 1 odrzucone', eq(sanitizeFinishedHumanSeats([0, 1], [0]), [0]));
  check('aktywny fotel odrzucony z zbioru skonczonych', eq(sanitizeFinishedHumanSeats([0, 1], HUMANS, 1), [0]));
  check('bez argumentu aktywnego zachowanie bez zmian', eq(sanitizeFinishedHumanSeats([0, 1], HUMANS), [0, 1]));
}

console.log('(e) kontrakt zrodlowy main.ts: zapis i przywrocenie pola podpiete');
{
  const mainSrc = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'main.ts'), 'utf8');
  const hasWrite = mainSrc.includes('hotSeatFinishedOwnerIds: Array.from(seatsFinishedThisRound)');
  check('zapis: buildSaveGameSnapshot wypisuje pole z seatsFinishedThisRound', hasWrite);
  const restoreIdx = mainSrc.indexOf('sanitizeFinishedHumanSeats(saved.hotSeatFinishedOwnerIds, humanSeats.humanOwnerIds');
  check('przywrocenie: restoreGameFromSave odtwarza zbior z walidacja', restoreIdx > 0);
  // Wiazanie wyniku walidacji z faktycznym zbiorem: petla musi dodawac kazdy oid do seatsFinishedThisRound.
  // (Test textowy -- nie wykonuje restoreGameFromSave; patrz raport, zarzut 1 i 2.)
  const loopIdx = mainSrc.indexOf('for (const oid of sanitizeFinishedHumanSeats(saved.hotSeatFinishedOwnerIds');
  const loopBody = loopIdx > 0 ? mainSrc.slice(loopIdx, loopIdx + 220) : '';
  check('przywrocenie: petla dodaje kazdy oid do seatsFinishedThisRound (.add(oid))',
    /seatsFinishedThisRound\.add\(oid\)/.test(loopBody), loopBody.slice(0, 120));
  const clearBeforeLoop = loopIdx > 0 && mainSrc.lastIndexOf('seatsFinishedThisRound.clear();', loopIdx) > loopIdx - 800;
  check('przywrocenie: clear() przed petla odtwarzajaca zbior', clearBeforeLoop);
  check('przywrocenie: walidacja dostaje aktywny fotel z zapisu (wykluczenie)',
    loopIdx > 0 && /saved\.activeHumanOwnerId\)\)/.test(loopBody));
  const humanSeatsRestoreIdx = mainSrc.indexOf('humanSeats = {\n        humanOwnerIds: saved.humanOwnerIds.slice(),');
  check('przywrocenie: wykonywane po przypisaniu humanSeats z zapisu',
    restoreIdx > 0 && humanSeatsRestoreIdx > 0 && restoreIdx > humanSeatsRestoreIdx);
  const resetIdx = mainSrc.indexOf('function resetEndTurnBlockers');
  const resetClearIdx = mainSrc.indexOf('seatsFinishedThisRound.clear();', resetIdx);
  check('reset sesji (resetEndTurnBlockers) nadal czysci zbior przed loadem', resetIdx > 0 && resetClearIdx > resetIdx);
  check('import sanitizeFinishedHumanSeats z human-owners',
    /sanitizeFinishedHumanSeats,/.test(mainSrc.slice(0, mainSrc.indexOf("from './game/human-owners'"))));
}

console.log('');
console.log('RESULT hotseat-save-midround-seats-test: ' + pass + ' pass, ' + fail + ' fail');
process.exit(fail === 0 ? 0 : 1);
