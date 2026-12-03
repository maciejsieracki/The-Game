'use strict';
/**
 * ai-war-noattack-patch-bundle.cjs -- R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1.
 * Kopiuje bundle zywej gry (main.js z test-hook-setcitylimit-live-bundle.cjs) do katalogu POZA repo
 * i dodaje dwa haki ODCZYTOWE (zadnej zmiany zrodel gry):
 *   1. window.__dbgUnits -- zywa tablica jednostek (przez istniejacy getUnits haka __civTest);
 *   2. window.__dbgCmdLog -- rozkazy move/attack zwrocone przez decideAITurn dla kazdego wlasciciela.
 * Uzycie (z gra/): node tools/ai-war-noattack-patch-bundle.cjs <katalog-z-main.js> <katalog-wyjsciowy>
 * Kazdy wzorzec musi wystapic DOKLADNIE raz, inaczej blad (zadnych cichych pominiec).
 */
const fs = require('node:fs');
const path = require('node:path');

const [srcDir, outDir] = process.argv.slice(2);
if (!srcDir || !outDir) { console.error('uzycie: <katalog-z-main.js> <katalog-wyjsciowy>'); process.exit(2); }
const src = path.resolve(srcDir);
const out = path.resolve(outDir);
if (out === src) { console.error('katalog wyjsciowy musi byc inny niz zrodlowy'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });

let js = fs.readFileSync(path.join(src, 'main.js'), 'utf8');
const PATCHES = [
  ['getUnits: () => units,', 'getUnits: () => (window.__dbgUnits = units, units),'],
  [
    'commands = decideAITurn(ownerId, units, cities, map, data2, opts);',
    'commands = decideAITurn(ownerId, units, cities, map, data2, opts);'
      + ' (window.__dbgCmdLog ??= []).push({ owner: ownerId, cmds: (commands || []).filter(c => c.type === "move" || c.type === "attack").map(c => ({ t: c.type, u: c.unitId, tg: c.targetUnitId ?? null, q: c.toQ ?? null, r: c.toR ?? null })) });',
  ],
];
for (const [from, to] of PATCHES) {
  const n = js.split(from).length - 1;
  if (n !== 1) { console.error(`wzorzec wystapil ${n} razy: ${from}`); process.exit(2); }
  js = js.replace(from, to);
}
fs.writeFileSync(path.join(out, 'main.js'), js);
fs.copyFileSync(path.join(src, 'Gra-LIVE.html'), path.join(out, 'Gra-LIVE.html'));
console.log('OK ' + path.join(out, 'Gra-LIVE.html'));
