'use strict';
/**
 * battle-first-strike-stop-hint-test.cjs
 * R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1 (Q113=B)
 *
 * Test strukturalny battleScene.ts (bez przegladarki, bez npm):
 *   H1 -- KAZDE miejsce, ktore po _strikeOnArrival (zwrot false) konczy ruch jednostki bez ciosu
 *         (4 wywolania: zasieg glowny, manewr na flanke, dwie sciezki konnicy), wola
 *         _noteStrikeNextTurn PRZED done() -- inaczej oznaczenie nie pojawi sie w tym przypadku.
 *   H2 -- _noteStrikeNextTurn ma straz: nie dziala przy planowaniu auto, po zatrzasku
 *         (_meleeLatched) i dla strzelcow (canShoot).
 *   H3 -- znacznik jest trwaly (duration: Infinity, riseRate: 0, stopHint: true) i jest
 *         usuwany w _tickFloatLabels po zatrzasku lub smierci/zejsciu jednostki.
 *   H4 -- wpis w logu bitwy i napis „Cios w następnej turze” sa obecne.
 * Mutacje:
 *   --scene <battleScene.ts>  podmienia zrodlo (np. usuniety hook w jednym miejscu) -> MUSI dac FAIL.
 *
 * Usage (z katalogu gra/): node tools/battle-first-strike-stop-hint-test.cjs [--scene <s.ts>]
 */
const fs = require('fs');
const path = require('path');

const GRA = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
const sceneArg = argv.includes('--scene') ? argv[argv.indexOf('--scene') + 1] : null;
const scenePath = sceneArg ? path.resolve(sceneArg) : path.join(GRA, 'src/battle/battleScene.ts');
const src = fs.readFileSync(scenePath, 'utf8');
const lines = src.split('\n');

let pass = 0;
let fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (detail ? ' -- ' + detail : '')); }
}

// H1: kazde wywolanie _strikeOnArrival w pozycji "if (...) return;" -> nastepna linia to hook albo
// (w pierwszym przypadku) hook jest przed done() w tym samym bloku.
const strikeCallIdx = [];
lines.forEach((l, i) => {
  if (/if \(this\._strikeOnArrival\(/.test(l)) strikeCallIdx.push(i);
});
check('H1a znaleziono 4 miejsca _strikeOnArrival (zasieg, manewr, 2x konnica)', strikeCallIdx.length === 4,
  'znaleziono ' + strikeCallIdx.length);
let hookSites = 0;
const missing = [];
for (const i of strikeCallIdx) {
  // szukamy w oknie 3 linii: hook zanim wystapi done()
  let ok = false;
  for (let j = i + 1; j <= i + 3 && j < lines.length; j++) {
    if (/_noteStrikeNextTurn\(ru, /.test(lines[j])) { ok = true; break; }
    if (/\bdone\(\)/.test(lines[j])) break;
  }
  if (ok) hookSites++; else missing.push(i + 1);
}
check('H1b hook _noteStrikeNextTurn przed done() w KAZDYM z 4 miejsc', hookSites === strikeCallIdx.length,
  'brak hooka przy liniach: ' + missing.join(', '));

// H2: straz w definicji hooka
const defIdx = lines.findIndex(l => /private _noteStrikeNextTurn\(ru: RuntimeBattleUnit, pick: \(\) => RuntimeBattleUnit \| null\): void \{/.test(l));
check('H2a definicja _noteStrikeNextTurn istnieje', defIdx >= 0);
if (defIdx >= 0) {
  const guardEnd = lines.findIndex((l, i) => i > defIdx && /\) return;\s*$/.test(l));
  const guard = lines.slice(defIdx + 1, guardEnd + 1).join('\n');
  // H2b: kazdy z ponizszych warunkow MUSI byc w strazy (kazdy usuniety = FAIL, patrz mutacje w raporcie)
  const tokens = [
    ['_autoBatchPlanning', /_autoBatchPlanning/],
    ['_meleeLatched', /_meleeLatched/],
    ['siegeWallCol >= 0', /this\.siegeWallCol >= 0/],
    ['canShoot(ru)', /canShoot\(ru\)/],
    ['ru.routed', /ru\.routed/],
    ['ru.dead', /ru\.dead/],
    ['ru.removed', /ru\.removed/],
    ['ru.struckRound === roundNo', /ru\.struckRound === this\.roundNo/],
    ['!pick() (brak celu)', /!pick\(\)/],
  ];
  for (const [name, re] of tokens) check('H2b straz zawiera: ' + name, re.test(guard));
  check('H2c straz konczy sie zwrotem (return), zanim powstanie znacznik', guardEnd > defIdx && guardEnd - defIdx < 12, guard.trim());
}

// H3: trwaly znacznik + usuwanie
const defBody = defIdx >= 0 ? lines.slice(defIdx, defIdx + 40).join('\n') : '';
check('H3a znacznik: duration Infinity, riseRate 0, stopHint true',
  /duration:\s*Infinity/.test(defBody) && /riseRate:\s*0,/.test(defBody) && /stopHint:\s*true/.test(defBody));
const tickIdx = lines.findIndex(l => /private _tickFloatLabels\(t: number\): void/.test(l));
const tickBody = tickIdx >= 0 ? lines.slice(tickIdx, tickIdx + 16).join('\n') : '';
check('H3b _tickFloatLabels usuwa znacznik po zatrzasku, smierci lub zejsciu',
  /fl\.stopHint/.test(tickBody) && /this\._meleeLatched/.test(tickBody) &&
  /fl\.owner\.dead/.test(tickBody) && /fl\.owner\.removed/.test(tickBody) && /fl\.owner\.fadingOut/.test(tickBody),
  tickBody ? '' : 'brak _tickFloatLabels');

// H4: tresc napisu i wpis w logu
check('H4a napis „Cios w następnej turze”', /Cios w następnej turze/.test(src));
// H4b (KROK 2): ciało hooka NIE zmienia logu bitwy (zero this.log.push w definicji _noteStrikeNextTurn)
const hookEnd = lines.findIndex((l, i) => i > defIdx && /^  \}\s*$/.test(l));
const hookBody = defIdx >= 0 && hookEnd > defIdx ? lines.slice(defIdx, hookEnd + 1).join('\n') : '';
check('H4b hook nie pisze do this.log (tylko warstwa wyswietlania)', hookBody.length > 0 && !/this\.log\.push/.test(hookBody));

console.log('');
console.log('RESULT: ' + pass + ' pass / ' + fail + ' fail');
if (fail > 0) { console.log('FAIL'); process.exit(1); }
console.log('OK');
