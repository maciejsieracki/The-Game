'use strict';
/**
 * R-WEB-SAVE-IN-AI-BATTLE-WINDOW-BLOCK-IMPL-Q1 (decyzja Q51=A): test strukturalny bramki
 * zapisu w oknie przedbitewnym ataku AI. Sprawdza, że każda ścieżka zapisu ma bramkę
 * isSaveBlockedByAiAttackWindow, oraz że usunięcie każdej bramki czerwieni test (mutacje).
 * / EN: structural test -- every save path carries the AI-attack-window gate; each mutation must fail.
 */
const fs = require('fs');
const path = require('path');

const GRA = path.resolve(__dirname, '..');
const SRC = fs.readFileSync(path.join(GRA, 'src', 'main.ts'), 'utf8');
const PB = fs.readFileSync(path.join(GRA, 'src', 'ui', 'preBattle.ts'), 'utf8');

// Zwraca liczbę porażek dla danego źródła main.ts + preBattle.ts (bez wypisywania).
function evaluate(src, pb) {
  const results = [];
  const ok = (name, cond) => results.push([name, !!cond]);
  ok('definicja predykatu', /function isSaveBlockedByAiAttackWindow\(\): boolean \{\s*return aiTurnAwaitingBattle \|\| aiCmdResume != null;/.test(src));
  ok('bramka w persistSaveToSlot', /async function persistSaveToSlot[\s\S]*?\n      if \(isSaveBlockedByAiAttackWindow\(\)\) \{\n        notifySaveBlockedByAiAttackWindow\(\);\n        return \{ ok: false, reason: 'other' \};/.test(src));
  ok('bramka w doQuickSave', /async function doQuickSave[\s\S]*?\n      if \(isSaveBlockedByAiAttackWindow\(\)\) \{\n        notifySaveBlockedByAiAttackWindow\(\);\n        return false;/.test(src));
  ok('bramka w autozapisie', /if \(isSaveBlockedByAiAttackWindow\(\)\) \{\n        console\.warn\('\[Autosave\] pomijam -- okno ataku AI otwarte/.test(src));
  ok('bramka w openSaveGameDialog', /function openSaveGameDialog[\s\S]*?\n      if \(isSaveBlockedByAiAttackWindow\(\)\) \{\n        notifySaveBlockedByAiAttackWindow\(\);\n        return;/.test(src));
  ok('bramka w dialogu zapisu', /\} else if \(isSaveBlockedByAiAttackWindow\(\)\) \{/.test(src));
  ok('przyciski okna dostają saveBlockedNote', /saveBlockedNote: preBattleSaveBlockedNote/.test(src));
  ok('preBattle: wyszarzony Zapisz', /data-act="save" disabled>Zapisz/.test(pb));
  ok('preBattle: wyjaśnienie przy blokadzie', /saveNoteHtml = hasSave/.test(pb));
  return results;
}

const real = evaluate(SRC, PB);
let realFail = 0;
for (const [name, ok] of real) {
  if (!ok) realFail++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name);
}
console.log(realFail === 0 ? 'REAL: strukturalne OK' : 'REAL: porazki=' + realFail);

// Mutacje: każda MUSI czerwienić test (co najmniej jedna porażka).
const MUTANTS = [
  ['brak definicji predykatu', (s, p) => [s.replace('return aiTurnAwaitingBattle || aiCmdResume != null;', 'return false;'), p]],
  ['brak bramki w persistSaveToSlot', (s, p) => [s.replace("      if (isSaveBlockedByAiAttackWindow()) {\n        notifySaveBlockedByAiAttackWindow();\n        return { ok: false, reason: 'other' };\n      }\n", ''), p]],
  ['brak bramki w doQuickSave (Ctrl+S)', (s, p) => [s.replace("      if (isSaveBlockedByAiAttackWindow()) {\n        notifySaveBlockedByAiAttackWindow();\n        return false;\n      }\n", ''), p]],
  ['brak bramki w autozapisie', (s, p) => [s.replace("      if (isSaveBlockedByAiAttackWindow()) {\n        console.warn('[Autosave] pomijam -- okno ataku AI otwarte, tura=' + turn);\n        return;\n      }\n", ''), p]],
  ['brak bramki w menu pauzy', (s, p) => [s.replace("      if (isSaveBlockedByAiAttackWindow()) {\n        notifySaveBlockedByAiAttackWindow();\n        return;\n      }\n", ''), p]],
  ['brak bramki w dialogu zapisu', (s, p) => [s.replace('} else if (isSaveBlockedByAiAttackWindow()) {', '} else if (false) {'), p]],
  ['brak saveBlockedNote w przyciskach okna', (s, p) => [s.split('saveBlockedNote: preBattleSaveBlockedNote').join('saveBlockedNote: undefined'), p]],
  ['brak wyszarzenia w preBattle', (s, p) => [s, p.replace('data-act="save" disabled>Zapisz', 'data-act="save">Zapisz')]],
];

let mutFail = 0;
for (const [label, mutate] of MUTANTS) {
  const [ms, mp] = mutate(SRC, PB);
  if (ms === SRC && mp === PB) { console.log('FAIL MUTANT ' + label + ': mutacja nie zmieniła źródła'); mutFail++; continue; }
  const bad = evaluate(ms, mp).filter(([, ok]) => !ok).length;
  if (bad > 0) console.log('PASS MUTANT ' + label + ': czerwono (porazki=' + bad + ')');
  else { console.log('FAIL MUTANT ' + label + ': test zielony'); mutFail++; }
}

const total = realFail + mutFail;
console.log('save-block-ai-attack-window: REAL_FAIL=' + realFail + ' MUTANT_FAIL=' + mutFail);
process.exit(total === 0 ? 0 : 1);
