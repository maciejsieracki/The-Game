// R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: generator wektorow zasiegu miasta z KODU WEBA (`cityRangeForPopulation`,
// `gra/src/game/okolica.ts:46` @ pin `07d2fbd72`).
//
// Uruchomienie (z dowolnego katalogu; pin domyslnie 07d2fbd72):
//   node rust-port/engine/tests/city_panel_gen_web_vectors.mjs [--pin <sha>] > /dev/null
// Wynik (JSON na stdout):
// * `cases`: `cityRangeForPopulation(pop)` dla kazdego przypadku z `POPULATIONS` oraz stale `CITY_RANGE_MIN` /
//   `CITY_RANGE_CAP` z `gra/data/miasto-params.json`;
// * `garrison`: liczba `unitsOnCityHexForLaw(units, q, r, owner).length` (web `gCount`, `cityPanel.ts:3490`, użycie `:3495`, hak
//   `getUnitsAt`, `main.ts:9335`) dla kazdego przypadku z `GARRISON_CASES`; funkcja wyciagnieta z
//   `gra/src/game/armyMerge.ts:1207` (AST, transpilacja, wykonanie w Node).
//
// Zrodla weba: WYLACZNIE `git show <pin>:<sciezka>` (nic z dysku roboczego). Parser i transpilacja TS pakietem
// `typescript` z src-tauri/frontend-v2/node_modules (albo katalog z TYPESCRIPT_MODULE).
// Tabela w rust-port/engine/tests/city_panel_web_vectors.rs jest przepisana z tego wyjscia; test porownuje
// z nia `civ_engine::domain::terrain::city_range_for_population`. Zadna liczba nie jest wpisana recznie.

import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..', '..');
const frontend = path.join(repo, 'src-tauri', 'frontend-v2');
const require = createRequire(import.meta.url);

const pinFlag = process.argv.indexOf('--pin');
const PIN = pinFlag >= 0 ? process.argv[pinFlag + 1] : '07d2fbd72';
const tsModule = process.env.TYPESCRIPT_MODULE ?? path.join(frontend, 'node_modules', 'typescript');
const ts = require(tsModule);

function show(rel) {
  return execFileSync('git', ['-C', repo, 'show', `${PIN}:${rel}`], { maxBuffer: 1 << 28 }).toString('utf8');
}

// Z pliku weba bierzemy WYLACZNIE deklaracje `CITY_RANGE_MIN`, `CITY_RANGE_CAP` i funkcje
// `cityRangeForPopulation` (AST TypeScript, tekst zrodlowy bez przeksztalcen). Modul nie jest ladowany w calosci:
// jego importy ciagnaly by DOM i reszte gry, a zasieg nie korzysta z niczego poza miasto-params.json.
const src = show('gra/src/game/okolica.ts');
const sf = ts.createSourceFile('okolica.ts', src, ts.ScriptTarget.ES2020, true);
const WANTED_VARS = new Set(['CITY_RANGE_MIN', 'CITY_RANGE_CAP']);
const kept = sf.statements.filter(st => {
  if (ts.isFunctionDeclaration(st)) return st.name?.text === 'cityRangeForPopulation';
  if (ts.isVariableStatement(st)) return st.declarationList.declarations.some(d => WANTED_VARS.has(d.name.getText(sf)));
  return false;
});
if (kept.length !== 3) throw new Error(`okolica.ts: expected 3 declarations, found ${kept.length}`);
const tsCode = kept.map(st => st.getText(sf).replace(/^export /, '')).join('\n');
const jsCode = ts.transpileModule(tsCode, {
  compilerOptions: { module: ts.ModuleKind.None, target: ts.ScriptTarget.ES2020 },
}).outputText;
const params = JSON.parse(show('gra/data/miasto-params.json'));
const miastoParams = params;
const okolica = new Function('miastoParams', `${jsCode}\nreturn { cityRangeForPopulation, CITY_RANGE_MIN, CITY_RANGE_CAP };`)(miastoParams);

// Ten sam zestaw, ktorego uzywa test Rust: 0, 1, 4, 5, 10, 15 i powyzej limitu, plus ulamki i wartosci ujemne.
const POPULATIONS = [0, 1, 2, 4, 5, 6, 9, 10, 11, 14, 15, 16, 20, 40, 3.7, 4.999, -1, -0.5];

const cases = POPULATIONS.map(pop => ({ population: pop, web: okolica.cityRangeForPopulation(pop) }));

// Funkcja `unitsOnCityHexForLaw` (`armyMerge.ts:1207`): czysta, bez importow poza typem `RuntimeUnit`.
const armySrc = show('gra/src/game/armyMerge.ts');
const armySf = ts.createSourceFile('armyMerge.ts', armySrc, ts.ScriptTarget.ES2020, true);
const lawFn = armySf.statements.find(st => ts.isFunctionDeclaration(st) && st.name?.text === 'unitsOnCityHexForLaw');
if (!lawFn) throw new Error('armyMerge.ts: unitsOnCityHexForLaw not found');
const lawJs = ts.transpileModule(lawFn.getText(armySf).replace(/^export /, ''), {
  compilerOptions: { module: ts.ModuleKind.None, target: ts.ScriptTarget.ES2020 },
}).outputText;
const unitsOnCityHexForLaw = new Function(`${lawJs}\nreturn unitsOnCityHexForLaw;`)();

// Przypadki garnizonu: miasta na heksach o wspolrzednych nieujemnych (port trzyma pozycje jako u16). Jednostka:
// [ownerId, q, r, oblegaCityId] - `oblegaCityId` `undefined` albo napis (`''` = falsy, jak w webie).
const u = (ownerId, q, r, oblegaCityId) => (oblegaCityId === undefined ? { ownerId, q, r } : { ownerId, q, r, oblegaCityId });
const GARRISON_CASES = [
  { name: 'wlasne-miasto-z-oblegajacym', cityQ: 3, cityR: 4, ownerId: 1, units: [
    u(1, 3, 4), u(1, 3, 4), u(1, 3, 4, 'c9'), u(2, 3, 4), u(1, 3, 5),
  ] },
  { name: 'miasto-drugiego-wlasciciela', cityQ: 10, cityR: 2, ownerId: 2, units: [
    u(2, 10, 2), u(2, 10, 2), u(2, 10, 2), u(2, 10, 2, 'c4'), u(1, 10, 2),
  ] },
  { name: 'pusty-heks', cityQ: 0, cityR: 0, ownerId: 1, units: [u(1, 1, 0), u(2, 0, 0)] },
  { name: 'pusty-napis-i-brak-oblegania', cityQ: 7, cityR: 9, ownerId: 1, units: [
    u(1, 7, 9, ''), u(1, 7, 9),
  ] },
];
const garrison = GARRISON_CASES.map(c => ({
  name: c.name,
  cityQ: c.cityQ,
  cityR: c.cityR,
  ownerId: c.ownerId,
  units: c.units,
  web: unitsOnCityHexForLaw(c.units, c.cityQ, c.cityR, c.ownerId).length,
}));
process.stdout.write(
  `${JSON.stringify(
    {
      pin: PIN,
      cityRangeMin: okolica.CITY_RANGE_MIN,
      cityRangeCap: okolica.CITY_RANGE_CAP,
      paramsBaza: params.zasieg_okolicy_baza?.wartosc,
      paramsMax: params.zasieg_okolicy_max?.wartosc,
      cases,
      garrison,
    },
    null,
    1,
  )}\n`,
);
