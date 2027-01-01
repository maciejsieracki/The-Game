'use strict';
/*
 * K3 - pomiar zachowania web (pin 07d2fbd72) po rozstrzygnieciu bitwy w polu:
 * applyPostBattleMap (gra/src/game/post-battle-map.ts:431-467) dla trzech galezi
 * (atakujacy / obronca / remis) na korytarzu r=0: kotwica ATK na (1,0), obrona na (2,0), straty 0.
 * Uruchomienie (wymaga esbuild@0.24.0 w <katalog skryptu>/node_modules):
 *   git archive 07d2fbd72 gra | tar -x -C <DIR>/pin
 *   node k3-measure-web-07d2fbd72.cjs <DIR>/pin/gra
 * Pliki robocze trafiaja do katalogu tymczasowego i sa usuwane po pomiarze.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const esbuild = require(path.join(__dirname, 'node_modules', 'esbuild'));

const GRA = path.resolve(process.argv[2]);
const WORK = fs.mkdtempSync(path.join(process.env.K1_TMP || os.tmpdir(), 'k3-measure-'));
const ENTRY = path.join(WORK, 'entry.ts');
const BUNDLE = path.join(WORK, 'bundle.cjs');
fs.writeFileSync(ENTRY,
  `export { applyPostBattleMap, snapshotRosterPositions } from ${JSON.stringify(path.join(GRA, 'src/game/post-battle-map.ts'))};`);
esbuild.buildSync({ entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', outfile: BUNDLE, logLevel: 'silent' });
const { applyPostBattleMap, snapshotRosterPositions } = require(BUNDLE);
fs.rmSync(WORK, { recursive: true, force: true });

const passable = (q, r) => r === 0 && q >= 0 && q <= 3;
function mk(id, ownerId, q, r) {
  return { id, ownerId, q, r, ruch: 2, ruchLeft: 2, typeId: 'piechota', category: 'piechota', hp: 10, battlesSurvived: 0 };
}
function run(label, winner) {
  const A = mk('A', 0, 1, 0), D = mk('D', 1, 2, 0);
  const units = [A, D];
  const input = {
    units, map: { hexes: {} }, cities: [], battleQ: 2, battleR: 0,
    atkAnchor: A, atkRoster: [A], defRoster: [D], atkStart: snapshotRosterPositions([A]),
    winner, lossAtkPct: 0, lossDefPct: 0,
    getDef: () => ({ atk: 1, def: 1, hp: 10 }), maxHpOf: () => 10,
    isPassableHex: passable,
    isUnitAt: (q, r, ex) => units.some(u => u.id !== ex && u.q === q && u.r === r),
    cityOnBattleHex: null,
  };
  applyPostBattleMap(input);
  console.log(`${label}: winner=${winner} A=(${A.q},${A.r}) D=(${D.q},${D.r}) ruchA=${A.ruchLeft}`);
}
console.log(`# K3 pomiar web: ${GRA}/src/game/post-battle-map.ts (applyPostBattleMap)`);
console.log('# korytarz r=0, q=0..3 przechodni; A start (1,0), obrona na (2,0), straty 0');
run('W1 atakujacy wygrywa', 'atakujacy');
run('W2 obronca wygrywa', 'obronca');
run('W3 remis', 'remis');
