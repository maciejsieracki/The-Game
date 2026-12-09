#!/usr/bin/env node
/**
 * R-WEB-STOCKPILE-DEFAULT-ON-NEW-GAMES-Q1 (decyzja właściciela Q110=A, 2026-12-09):
 * „Korzystaj z zapasów” (autoRationsStockpileOwners) WŁĄCZONE domyślnie w NOWEJ grze
 * dla gracza-człowieka; AI bez zmian; wczytanie zapisu nie zmienia zapisanej wartości.
 *
 * Dwie warstwy:
 *   A. Wykonawcza (obrona R1, zarzut 1): WYCINA z bieżącego źródła main.ts ciało
 *      initOwnerDefaultCityFields oraz blok wczytania (meta.autoRationsStockpileOwners)
 *      i WYKONUJE je w vm z atrapami zależności. Sprawdza: nowa gra → włączone dla
 *      człowieka, AI nie; wczytanie: zapis [] → false, [0] → true, brak pola → false.
 *   B. Mutacja wykonawcza (zarzut 2, zastępuje tautologię): z ciała inicjalizacji
 *      usuwa pętlę domyślnej i ponownie uruchamia te same asercje — MUSI czerwienić.
 *   C. Źródłowa (sondy zapisu): zapis serializuje zbiór (round-trip).
 *
 * NIE ZMIERZONO w tym teście: nowa gra w przeglądarce (Chromium) i pomiar 40 tur.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const GRA = path.resolve(__dirname, '..');
const MAIN = path.resolve(GRA, 'src', 'main.ts');

let pass = 0;
let fail = 0;
function check(label, ok, detail) {
  if (ok) { pass++; console.log('PASS ' + label); }
  else { fail++; console.log('FAIL ' + label + (detail !== undefined ? ' ' + JSON.stringify(detail) : '')); }
}

/** Wycina ciało funkcji (od pierwszego `{` po sygnaturze, dopasowanie klamer, z pominięciem komentarzy). */
function functionBody(src, marker) {
  const start = src.indexOf(marker);
  if (start < 0) return null;
  const open = src.indexOf('{', src.indexOf('):', start));
  let depth = 0;
  let i = open;
  while (i < src.length) {
    const two = src.slice(i, i + 2);
    if (two === '//') { i = src.indexOf('\n', i); continue; }
    if (two === '/*') { i = src.indexOf('*/', i) + 2; continue; }
    const c = src[i];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(open + 1, i); }
    i++;
  }
  return null;
}

/** Blok wczytania: od odczytu meta.autoRationsStockpileOwners do początku następnego bloku. */
function loadBlock(src) {
  const a = src.indexOf('autoRationsStockpileOwners.clear();\n      const savedStockpileOwners');
  const b = src.indexOf('ulepszeniaEmpireByOwner.clear();', a);
  if (a < 0 || b < 0) return null;
  return src.slice(a, b).replace(': unknown =', ' =');
}

/** Wykonuje ciało inicjalizacji nowej gry z atrapami zależności; zwraca zbiór domyślnych. */
function runInit(initBody, humanOwnerIds) {
  const ctx = {
    HUMAN_OWNER_PRIMARY: 0,
    humanOwnerIds,
    aiStartHexes: [{ ownerId: 1 }, { ownerId: 2 }],
    isBarbarian: () => false,
    AI_FIXED_PROCENT_BUDYNKI: 70,
    ownerDefaultPodzialPracy: new Map(),
    ownerDefaultOkolicaFocus: new Map(),
    ownerDefaultBudowaProfil: new Map(),
    ownerDefaultPoziomRacji: new Map(),
    autoRationsStockpileOwners: new Set(),
    freshOwnerDefaultPodzialPracy: () => ({}),
    freshOwnerDefaultOkolicaFocus: () => ({}),
    freshOwnerDefaultBudowaProfilForOwner: () => ({}),
    freshOwnerDefaultPoziomRacji: () => ({}),
    freshAiOwnerDefaultPoziomRacji: () => ({}),
  };
  vm.createContext(ctx);
  vm.runInContext('(function(){' + initBody + '\n})()', ctx);
  return ctx.autoRationsStockpileOwners;
}

/** Wykonuje blok wczytania dla podanego meta; zbiór startuje z 0 (stan „przed wczytaniem”). */
function runLoad(block, meta) {
  const ctx = {
    saved: { meta },
    humanSeats: { humanOwnerIds: [0] },
    autoRationsStockpileOwners: new Set([0]),
  };
  vm.createContext(ctx);
  vm.runInContext('(function(){' + block + '\n})()', ctx);
  return ctx.autoRationsStockpileOwners;
}

function main() {
  const src = fs.readFileSync(MAIN, 'utf8');
  const initBody = functionBody(src, 'function initOwnerDefaultCityFields(');
  check('(0) wycięto ciało initOwnerDefaultCityFields', typeof initBody === 'string' && initBody.length > 0);
  const lBlock = loadBlock(src);
  check('(0) wycięto blok wczytania autoRationsStockpileOwners', typeof lBlock === 'string' && lBlock.length > 0);
  if (!initBody || !lBlock) { console.log('\nFAILED — brak bloków'); process.exit(1); }

  // A. Nowa gra (wykonanie).
  const newGame = runInit(initBody, [0]);
  check('(A1) nowa gra: człowiek (0) domyślnie w „Korzystaj z zapasów”', newGame.has(0), [...newGame]);
  const newGameAi = runInit(initBody, [0]);
  check('(A2) nowa gra: AI (1, 2) NIE w zbiorze', !newGameAi.has(1) && !newGameAi.has(2), [...newGameAi]);
  const twoHumans = runInit(initBody, [0, 3]);
  check('(A3) dwóch ludzi: oba domyślnie włączone', twoHumans.has(0) && twoHumans.has(3), [...twoHumans]);

  // A. Wczytanie (wykonanie) — zapisana wartość wygrywa z domyślną.
  const loadFalse = runLoad(lBlock, { autoRationsStockpileOwners: [] });
  check('(A4) wczytanie zapisu z false zostaje false', !loadFalse.has(0), [...loadFalse]);
  const loadTrue = runLoad(lBlock, { autoRationsStockpileOwners: [0] });
  check('(A5) wczytanie zapisu z true zostaje true', loadTrue.has(0), [...loadTrue]);
  const loadLegacy = runLoad(lBlock, {});
  check('(A6) stary zapis bez pola = wyłączone jak dotąd', !loadLegacy.has(0), [...loadLegacy]);

  // B. Mutacja wykonawcza: cofnięcie domyślnej (usunięcie pętli add) MUSI czerwienić asercję A1.
  const addLoop = /for \(const ownerId of humanOwnerIds\) \{\s*autoRationsStockpileOwners\.add\(ownerId\);\s*\}/;
  const mutatedBody = initBody.replace(addLoop, '');
  check('(B0) mutacja: wzorzec pętli add występuje dokładnie raz',
    (initBody.match(new RegExp(addLoop.source, 'g')) || []).length === 1 && mutatedBody !== initBody);
  const mutGame = runInit(mutatedBody, [0]);
  check('(B1) mutacja (cofnięcie domyślnej) czerwieni A1', mutGame.has(0) === false, [...mutGame]);

  // C. Źródłowa sonda zapisu (round-trip).
  check('(C1) zapis gry serializuje autoRationsStockpileOwners',
    /autoRationsStockpileOwners:\s*Array\.from\(autoRationsStockpileOwners\)/.test(src));

  console.log('\n' + (fail === 0 ? 'OK' : 'FAILED') + ` — pass ${pass}, fail ${fail}`);
  process.exit(fail === 0 ? 0 : 1);
}

main();
