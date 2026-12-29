'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const op = path.resolve(__dirname, '../G33-TASK03-OP-SEAT-DOM-RUN-01');
const srcPath = path.resolve(__dirname, '../../audit-civ6/c22/restart/seat3/recovered-r2/gra/src/ui/newGameFlow.ts');
const src = fs.readFileSync(srcPath, 'utf8');
const { assertTwoPlayers, exactlyOne, productionCity } = require(path.join(op, 'seat-dom-contract.cjs'));

// Contract behavior for distinct identities in either seat order.
assert.deepEqual(assertTwoPlayers(['Grecy', 'Rzymianie']), ['Grecy', 'Rzymianie']);
assert.deepEqual(assertTwoPlayers(['Rzymianie', 'Grecy']), ['Rzymianie', 'Grecy']);
assert.throws(() => assertTwoPlayers(['Grecy']), /exactly two players/);
assert.throws(() => assertTwoPlayers(['Grecy', '']), /non-empty player identity/);
assert.throws(() => assertTwoPlayers(['Grecy', ' grecy ']), /must be distinct/);
assert.throws(() => exactlyOne([], 'missing label'), /expected exactly one/);
assert.throws(() => exactlyOne(['', 'Grecy'], 'multiple labels'), /expected exactly one/);
assert.equal(productionCity('WYMAGA DECYZJI\nProdukcja: Ateny\nKolejka pusta'), 'Ateny');
assert.throws(() => productionCity('Kolejka pusta'), /production entry missing/);

// Source-level selector and handler checks. These establish correspondence, not browser execution.
assert.match(src, /const grid = el\('div', 'civ-grid'\);[\s\S]*?const card = el\('div', 'card' \+ \(selCiv === c\.id \? ' sel' : ''\)\);[\s\S]*?'<div class="cn">' \+ c\.name/);
assert.match(src, /const grid = el\('div', 'civ-grid'\);[\s\S]*?const isPlayer1Civ = c\.id === selCiv;[\s\S]*?const isSel = selCiv2 === c\.id;[\s\S]*?'<div class="cn">' \+ c\.name/);
assert.match(src, /if \(isPlayer1Civ\) \{[\s\S]*?title = 'Cywilizacja fotela 1[^']*';[\s\S]*?\} else \{\s*card\.addEventListener\('click', \(\) => \{ selCiv2 = c\.id; render\(\); \}\);/);
assert.match(src, /card\.addEventListener\('click', \(\) => \{ selCiv = c\.id; markNewGamePrefsDirtyAndSave\(\); render\(\); \}\);/);
assert.match(src, /action\.addEventListener\('click', \(\) => \{[\s\S]*?if \(showSeat2Screen\) \{[\s\S]*?selCiv2 === selCiv/);
console.log('PASS: contract accepts both identity orders; rejects missing/blank/duplicate identities and missing production city');
console.log('PASS: source maps .civ-grid/.card.sel/.cn selectors to distinct selCiv and selCiv2 render paths; seat-1 choice disabled for seat 2');
console.log('PASS: source-level click handlers write separate selCiv / selCiv2 state and start guard rejects same civilization');
console.log('LIMIT: no live DOM, selected-seat swap interaction, or runtime callback isolation was executed');
