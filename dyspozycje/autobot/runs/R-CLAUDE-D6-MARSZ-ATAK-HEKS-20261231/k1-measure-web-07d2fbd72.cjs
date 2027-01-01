'use strict';
/*
 * K1 — pomiar zachowania web (pin 07d2fbd72) przy marszu z rozkazem ataku.
 * Uruchomienie:
 *   git archive 07d2fbd72 gra | tar -x -C <DIR>/pin
 *   node <DIR>/k1-measure-web-07d2fbd72.cjs <DIR>/pin/gra   (wymaga esbuild@0.24.0 w <DIR>/node_modules)
 * Skrypt czyta kod web z podanego katalogu gra/ i uruchamia executeMarchStep
 * (gra/src/game/planned-march.ts) na scenariuszach A-D z raportu operatora (runda 2: wyniki identyczne z runda 1).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const esbuild = require(path.join(__dirname, 'node_modules', 'esbuild'));

const GRA = path.resolve(process.argv[2] || path.join(__dirname, "pin", "gra"));
// Pliki robocze (wpis i bundle) trafiaja do katalogu tymczasowego poza repo
// i sa usuwane po pomiarze; katalog runu nie dostaje zadnych plikow roboczych.
const WORK = fs.mkdtempSync(path.join(process.env.K1_TMP || os.tmpdir(), 'k1-measure-'));
const ENTRY = path.join(WORK, 'entry.ts');
const BUNDLE = path.join(WORK, 'bundle.cjs');

fs.writeFileSync(
  ENTRY,
  `export { executeMarchStep } from ${JSON.stringify(path.join(GRA, 'src/game/planned-march.ts'))};`,
  'utf8',
);
esbuild.buildSync({
  entryPoints: [ENTRY],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: BUNDLE,
  logLevel: 'silent',
});
const { executeMarchStep } = require(BUNDLE);

const map = {
  hexes: {
    '0,0': { terenBazowy: 'Rownina' },
    '1,0': { terenBazowy: 'Rownina' },
    '2,0': { terenBazowy: 'Rownina' },
    '3,0': { terenBazowy: 'Rownina' },
    '1,1': { terenBazowy: 'Gory' },
  },
};

function unit(ruch) {
  return {
    id: 'u1', ownerId: 0, q: 0, r: 0, ruch, ruchLeft: ruch,
    typeId: 'zwiadowca', category: 'zwiadowca',
  };
}

// Wrog zajmuje heks celu (occupied). canOccupy jak web main.ts:31504-31506:
// wolny heks zawsze, cel ataku dopuszczony.
function run(label, enemyHex, budget, perTurn, ruch) {
  const dest = { destQ: enemyHex[0], destR: enemyHex[1], attackUnitId: 'enemy' };
  const occ = new Set([`${enemyHex[0]},${enemyHex[1]}`]);
  const canOccupy = (q, r) => !occ.has(`${q},${r}`) || (q === dest.destQ && r === dest.destR);
  const res = executeMarchStep(unit(ruch), dest, map, occ, budget, canOccupy, perTurn);
  const path = res.movePath.map(h => `${h.q},${h.r}`);
  console.log(
    `${label}: dest=${enemyHex.join(',')} budzet=${budget} perTurn=${perTurn} ruch=${ruch} ` +
    `movePath=${JSON.stringify(path)} arrived=${res.arrived} cost=${res.cost} ` +
    `ok=${res.ok} stop=${res.stopReason ?? '-'}`,
  );
  return res;
}

console.log(`# K1 pomiar web: ${GRA}/src/game/planned-march.ts (executeMarchStep)`);
console.log('# legenda: arrived = atakujacy stoi na heksie celu (wroga); movePath = heksy segmentu');
run('A  sasiad, zapas 2', [1, 0], 2, 2, 2);
run('A2 sasiad, zapas 1', [1, 0], 1, 2, 2);
run('A3 sasiad, zapas 0', [1, 0], 0, 2, 2);
run('B  dalej (2,0), zapas 4', [2, 0], 4, 4, 4);
run('B2 dalej (2,0), zapas 2', [2, 0], 2, 4, 4);
run('C  dalej (2,0), zapas 0', [2, 0], 0, 4, 4);
run('D  daleko (3,0), zapas 1', [3, 0], 1, 2, 2);
fs.rmSync(WORK, { recursive: true, force: true });
