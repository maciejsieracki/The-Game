// R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115, K3): generator wektorow zakladania kolejnego miasta z KODU WEBA
// (`gra/src/game/city-founding.ts` @ pin `07d2fbd72`: `foundCityWorkCost`, `foundCityPopulationCost`,
// `pickSourceCityForFounding`, `evaluateFoundCityAffordance`).
//
// Uruchomienie (z dowolnego katalogu; pin domyslnie 07d2fbd72):
//   node rust-port/engine/tests/found_city_gen_web_vectors.mjs [--pin <sha>] > rust-port/engine/tests/found_city_web_vectors.json
// Wynik (JSON na stdout):
// * `costs`: `foundCityWorkCost()` i `foundCityPopulationCost()` z `gra/data/miasto-params.json` (pin);
// * `cases`: dla kazdego scenariusza - wynik `evaluateFoundCityAffordance` (dopuszczalnosc: ok / reason, koszt,
//   miasto-zrodlo) oraz stan po zalozeniu wg webowej kolejnosci `tryFoundPlayerCityAt` (`main.ts:16451-16530`):
//   `praca_after` = pula - kosztPraca, `source_pop_after` = max(1, pop - kosztLudnosc) (web `main.ts:16472`).
//
// Zrodla weba: WYLACZNIE `git show <pin>:<sciezka>` (nic z dysku roboczego). Modul `city-founding.ts` jest
// transpilowany calosci pakietem `typescript` (z src-tauri/frontend-v2/node_modules albo TYPESCRIPT_MODULE); jedyny
// import (`miasto-params.json`) jest podstawiany tekstem z pinu. Losowanie remisu: web `Math.random`; generator
// podaje `rand = () => 0` (ten sam wybor co port: pierwsze miasto z remisu) - to jawne zalozenie, nie brak danych.

import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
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

const params = JSON.parse(show('gra/data/miasto-params.json'));
const src = show('gra/src/game/city-founding.ts');
const js = ts.transpileModule(src, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
}).outputText;

// Jedyny import modulu: `miasto-params.json` (tekst z pinu, bez dysku).
const fakeRequire = (id) => {
  if (id.endsWith('miasto-params.json')) return params;
  throw new Error(`city-founding.ts: unexpected import ${id}`);
};
const moduleObj = { exports: {} };
new Function('require', 'module', 'exports', js)(fakeRequire, moduleObj, moduleObj.exports);
const web = moduleObj.exports;

const rand = () => 0;

// Scenariusze: pula Pracy wlasciciela, miasta (id, ownerId, population), ownerId. Web: gracz = 0 (HUMAN_OWNER_PRIMARY).
const SCENARIOS = [
  { name: 'pierwsze-miasto-darmo', praca: 0, owner: 0, cities: [] },
  { name: 'za-malo-pracy-19', praca: 19, owner: 0, cities: [{ id: 'c1', ownerId: 0, population: 5 }] },
  { name: 'dokladnie-20-pracy', praca: 20, owner: 0, cities: [{ id: 'c1', ownerId: 0, population: 5 }] },
  { name: 'zrodlo-pop-1-za-malo', praca: 20, owner: 0, cities: [{ id: 'c1', ownerId: 0, population: 1 }] },
  { name: 'zrodlo-pop-2-granica', praca: 20, owner: 0, cities: [{ id: 'c1', ownerId: 0, population: 2 }] },
  { name: 'najwieksze-miasto', praca: 50, owner: 0, cities: [
    { id: 'c1', ownerId: 0, population: 4 }, { id: 'c2', ownerId: 0, population: 9 }, { id: 'c3', ownerId: 0, population: 6 },
  ] },
  { name: 'remis-pierwsze-z-listy', praca: 50, owner: 0, cities: [
    { id: 'c1', ownerId: 0, population: 3 }, { id: 'c2', ownerId: 0, population: 7 }, { id: 'c3', ownerId: 0, population: 7 },
  ] },
  { name: 'obce-miasta-nie-sa-zrodlem', praca: 50, owner: 0, cities: [{ id: 'x1', ownerId: 1, population: 9 }] },
  { name: 'ai-prog-3', praca: 50, owner: 1, cities: [{ id: 'a1', ownerId: 1, population: 2 }, { id: 'a2', ownerId: 1, population: 3 }] },
  { name: 'ai-za-malo-pop', praca: 50, owner: 1, cities: [{ id: 'a1', ownerId: 1, population: 2 }] },
];

const cases = SCENARIOS.map((s) => {
  const aff = web.evaluateFoundCityAffordance(s.praca, s.cities.map((c) => ({ ...c })), s.owner, { rand });
  const praca_after = aff.ok ? s.praca - aff.kosztPraca : null;
  let source_pop_after = null;
  if (aff.ok && aff.sourceCityId) {
    const src0 = s.cities.find((c) => c.id === aff.sourceCityId);
    source_pop_after = Math.max(1, src0.population - aff.kosztLudnosc);
  }
  return {
    name: s.name,
    praca: s.praca,
    owner: s.owner,
    cities: s.cities,
    web: {
      ok: aff.ok,
      reason: aff.reason ?? null,
      kosztPraca: aff.kosztPraca,
      kosztLudnosc: aff.kosztLudnosc,
      sourceCityId: aff.sourceCityId ?? null,
      praca_after,
      source_pop_after,
    },
  };
});

const out = {
  pin: PIN,
  costs: { workCost: web.foundCityWorkCost(), populationCost: web.foundCityPopulationCost() },
  cases,
};
process.stdout.write(JSON.stringify(out, null, 2) + '\n');
