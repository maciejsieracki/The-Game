// R-WEB-BATTLE-FISHING-BOATS-TERRAIN-ALLOW-RED-TEST-DIAG-Q1 (r1, tylko diagnoza; zero zmian w gra/src i gra/data).
// Tabela: teren x (dane gra/data/terrain-improvements.json | TERRAIN_ALLOW w improvement-build.ts | silnik isWaterTerrain).
// Silnik jest WYKONYWANY: gra/src/units/setup.ts (isWaterTerrain) bundlowany esbuildem z gra/node_modules.
'use strict';
const fs = require('fs');
const path = require('path');

const GRA = path.resolve(__dirname, '..');
const OUT = '/tmp/q1diag';
fs.mkdirSync(OUT, { recursive: true });

const dataJson = JSON.parse(fs.readFileSync(path.join(GRA, 'data', 'terrain-improvements.json'), 'utf8'));
const ibSrc = fs.readFileSync(path.join(GRA, 'src', 'map', 'improvement-build.ts'), 'utf8');
const testSrc = fs.readFileSync(path.join(GRA, 'tools', 'oboz-lowiecki-las-znika-render-test.cjs'), 'utf8');
const hexSrc = fs.readFileSync(path.join(GRA, 'src', 'types', 'hex.ts'), 'utf8');

// 1) Dane
const dataTeren = dataJson.lodzie_rybackie.teren;

// 2) TERRAIN_ALLOW (zrodlo silnika)
const allowLine = /lodzie_rybackie:\s*new Set\(\[([^\]]*)\]\)/.exec(ibSrc);
const allowTokens = allowLine ? allowLine[1].split(',').map(s => s.trim()).filter(Boolean) : [];

// 3) Warunek testu (linia ~593): szuka tokena Wybrzeze w zbiorze TERRAIN_ALLOW
const testRegex = /!!lodzieAllow && \/Wybrzeze\/\.test\(lodzieAllow\[1\]\)/;
const testWantsWybrzeze = testRegex.test(testSrc);

// 4) Enum TerenBazowy
const enumBlock = /export enum TerenBazowy \{([\s\S]*?)\}/.exec(hexSrc)[1];
const enumMembers = [];
for (const m of enumBlock.matchAll(/(\w+)\s*=\s*'([^']+)'/g)) enumMembers.push({ name: m[1], value: m[2] });

// 5) Silnik: bundel esbuildem z units/setup.ts i types/hex.ts
const esbuild = require(path.join(GRA, 'node_modules', 'esbuild'));
const entry = path.join(OUT, 'entry.ts');
const setupPath = path.join(GRA, 'src', 'units', 'setup.ts').split(path.sep).join('/');
const hexPath = path.join(GRA, 'src', 'types', 'hex.ts').split(path.sep).join('/');
fs.writeFileSync(entry,
  "import { isWaterTerrain } from '" + setupPath + "';\n" +
  "import { TerenBazowy } from '" + hexPath + "';\n" +
  "export const run = (t: string) => isWaterTerrain(t as TerenBazowy);\n" +
  "export const all = Object.values(TerenBazowy) as string[];\n");
const outFile = path.join(OUT, 'bundle.cjs');
esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', outfile: outFile, logLevel: 'silent' });
const bundle = require(outFile);

const dataSet = new Set(['wybrzeze', 'Wybrzeże', 'morze', 'plytkie_morze', 'Morze', 'PlytkieMorze']);
console.log('DANE   lodzie_rybackie.teren = ' + JSON.stringify(dataTeren));
console.log('SILNIK TERRAIN_ALLOW.lodzie_rybackie = ' + JSON.stringify(allowTokens));
console.log('TEST   warunek /Wybrzeze/ na zbiorze TERRAIN_ALLOW wypada = ' + !testWantsWybrzeze + ' (ma tokenu Wybrzeze w zrodle: ' + /Wybrzeze/.test(ibSrc) + ')');
console.log('ENUM   TerenBazowy: ' + enumMembers.map(e => e.name + "='" + e.value + "'").join(', '));
console.log('');
console.log('teren          | enum            | TERRAIN_ALLOW lodzie | silnik isWaterTerrain (qualifies) | dane (Wybrzeze/Morze)');
const rows = [];
for (const e of enumMembers) {
  const inAllow = allowTokens.includes('TerenBazowy.' + e.name);
  const eng = bundle.run(e.value);
  const inData = e.value === 'plytkie_morze' || e.value === 'morze';
  rows.push({ value: e.value, inAllow, eng, inData });
  console.log(e.value.padEnd(14) + ' | ' + e.name.padEnd(15) + ' | ' + String(inAllow).padEnd(20) + ' | ' + String(eng).padEnd(32) + ' | ' + inData);
}
const rozjazdSilnikDane = rows.filter(r => r.eng !== r.inData).map(r => r.value);
const rozjazdAllowSilnik = rows.filter(r => r.inAllow !== r.eng).map(r => r.value);
console.log('');
console.log('ROZJAZD silnik vs dane: ' + JSON.stringify(rozjazdSilnikDane));
console.log('ROZJAZD TERRAIN_ALLOW vs silnik: ' + JSON.stringify(rozjazdAllowSilnik));
