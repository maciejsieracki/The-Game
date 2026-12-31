// R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224: generator of the static catalog vectors from the WEB CODE (pin 07d2fbd72).
//
// Functions executed from the web code (source only through `git show <pin>:<path>`, TypeScript transpilation):
// * `categoryOf` from `gra/src/units/setup.ts` (unit category, normalization of diacritics);
// * `terrainUnlockLabelsForTech` from `gra/src/game/improvement-tech.ts` (names of the improvements unlocked by a tech);
// * `scaleImprovementWorkCost` from `gra/src/game/r-stawki-strojenie.ts`;
// * `scaleTerrainImprovementWorkCost`, `terrainImprovementConstructionEraMultiplier` from `gra/src/game/terrain-improvements.ts`;
// * `RESEARCH_QUEUE_MAX` from `gra/src/game/playerState.ts`; `MAP_GEN_PHASE_TOTAL`, `MAP_GEN_PHASE_LABELS` from `gra/src/map/mapGenProgress.ts`;
// * `diplomacyHandelSurowceCatalog` from `gra/src/game/diplomacy-value-catalog.ts`; `mocLabel` from `gra/src/ui/power-labels.ts`.
// Modules that these functions do not use are replaced with stubs; no function is rewritten by hand.
//
// In addition: table of diacritic decompositions (NFD) for U+00C0..U+017F, FNV-1a 64 hash of the canonical JSON of the data
// files that are equal to the engine data on the pin (buildings, wonders, power-params); full records from the pin for the data
// that differ (pinData: units, counters, tech, terrain-improvements), compared record by record in the Rust test.
//
// How to run (from any directory; the pin defaults to 07d2fbd72):
//   node rust-port/engine/tests/static_catalog_gen_web_vectors.mjs [--pin <sha>] > rust-port/engine/tests/static_catalog_web_vectors.json
// Result: JSON on stdout. The file static_catalog_web_vectors.json is its saved copy; the Rust test reads it without running Node.

import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..', '..');
const frontend = path.join(repo, 'src-tauri', 'frontend-v2');
const require = createRequire(import.meta.url);

const pinFlag = process.argv.indexOf('--pin');
const PIN = pinFlag >= 0 ? process.argv[pinFlag + 1] : '07d2fbd72';
const ts = require(process.env.TYPESCRIPT_MODULE ?? path.join(frontend, 'node_modules', 'typescript'));

const REAL = new Set([
  'gra/src/units/setup.ts',
  'gra/src/game/improvement-tech.ts',
  'gra/src/game/terrain-improvements.ts',
  'gra/src/game/r-stawki-strojenie.ts',
  'gra/src/map/mapGenProgress.ts',
  'gra/src/game/playerState.ts',
  'gra/src/game/diplomacy-value-catalog.ts',
  'gra/src/game/power-options.ts',
  'gra/src/ui/power-labels.ts',
  'gra/src/game/cities.ts',
  'gra/src/game/population-growth-v85.ts',
  'gra/src/game/citizen-resource-upkeep.ts',
  'gra/src/game/diplomacy-barbarian-cooperation.ts',
  'gra/src/data/e-start-params-loader.ts',
  'gra/src/game/tech-tempo.ts',
  'gra/src/game/diplomacy.ts',
  'gra/src/game/diplomacy-display.ts',
  'gra/src/game/diplomacy-proposals.ts',
  'gra/src/game/diplomacy-audience-actions.ts',
  'gra/src/game/building-stock-cost.ts',
  'gra/src/game/danina-nazwa.ts',
]);

function show(rel) {
  return execFileSync('git', ['-C', repo, 'show', `${PIN}:${rel}`], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8');
}

function exists(rel) {
  try {
    show(rel);
    return true;
  } catch {
    return false;
  }
}

// Module stub: every name is a no-op, so loading does not require the real dependencies.
function stubModule() {
  const noop = () => undefined;
  return new Proxy({}, { get: (_t, prop) => (prop === '__esModule' ? true : noop) });
}

const cache = new Map();

function resolveRel(fromRel, spec) {
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), spec));
  for (const cand of [base, `${base}.ts`, `${base}/index.ts`]) {
    if (exists(cand)) return cand;
  }
  return null;
}

function loadRel(rel) {
  if (cache.has(rel)) return cache.get(rel).exports;
  const mod = { exports: {} };
  cache.set(rel, mod);
  const js = ts.transpileModule(show(rel), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  const req = (spec) => {
    if (spec.endsWith('.json')) return JSON.parse(show(path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec))));
    if (spec.startsWith('.')) {
      const target = resolveRel(rel, spec);
      if (target && REAL.has(target)) return loadRel(target);
    }
    return stubModule();
  };
  new Function('require', 'module', 'exports', js)(req, mod, mod.exports);
  return mod.exports;
}

const setup = loadRel('gra/src/units/setup.ts');
const improvementTech = loadRel('gra/src/game/improvement-tech.ts');
const terrainImprovements = loadRel('gra/src/game/terrain-improvements.ts');
const stawki = loadRel('gra/src/game/r-stawki-strojenie.ts');
const mapGen = loadRel('gra/src/map/mapGenProgress.ts');
const playerState = loadRel('gra/src/game/playerState.ts');
const diploValue = loadRel('gra/src/game/diplomacy-value-catalog.ts');
const powerLabels = loadRel('gra/src/ui/power-labels.ts');

// ---- unit category (categoryOf) ----
// Inputs: unit rows from the ENGINE DATA (only as the source of names and roles; the expected result is computed by the web code)
// and a synthetic set covering every branch of the function and the diacritics.
const engineUnits = JSON.parse(fs.readFileSync(path.join(repo, 'rust-port', 'engine', 'data', 'units.json'), 'utf8'));
const categoryInputs = [];
for (const row of engineUnits) {
  categoryInputs.push({
    name: row.Jednostka,
    role: row['Rola (linia)'] ?? '',
    isSuper: row['Super-jednostka'] === 'TAK',
    typ: row.Typ ?? null,
  });
}
const SYNTHETIC = [
  ['Osadnik', '', false, null], ['Robotnik', '', false, null], ['Budowniczy', '', false, null],
  ['Zwiadowca', '', false, null], ['Galera', '', false, null], ['Okręt wojenny', '', false, null],  // i18n-allow: test input: unit names of the game data
  ['Rydwan', '', false, null], ['Wóz bojowy', 'Rydwan', false, null], ['Jeździec', '', false, null],  // i18n-allow: test input: unit names of the game data
  ['Kawalerzysta', '', false, null], ['Falanga Hoplitów', '', false, null], ['Legion Rzymski', '', false, null],  // i18n-allow: test input: unit names of the game data
  ['Hastati', '', false, null], ['Wloczniarz', '', false, null], ['Pikinier', '', false, null],
  ['Miecznik', '', false, null], ['Gladiator', '', false, null], ['Łucznik', '', false, null],  // i18n-allow: test input: unit names of the game data
  ['Kusznik', '', false, null], ['Procarz', '', false, null], ['Oszczepnik', '', false, null],
  ['Maczuga gwiazdzista', '', false, null], ['Topór', '', false, null], ['Taran', '', false, null],  // i18n-allow: test input: unit names of the game data
  ['Katapulta', '', false, null], ['Wojownik tyrreński', '', false, null], ['Żołnierz', '', false, null],  // i18n-allow: test input: unit names of the game data
  ['Zółty stwór', '', false, null], ['Mąż', 'Ślusarz', false, null], ['Nieznana jednostka', '', false, null],  // i18n-allow: test input: unit names of the game data
  ['', '', false, null], ['Bez nazwy', '', true, 'Swordsman'], ['Jednostka X', 'Oblężnicza', false, null],  // i18n-allow: test input: unit names of the game data
  ['Jednostka Y', 'Morska', false, null], ['Jednostka Z', 'Rola: miecznik', false, null],
  ['Jednostka A', '', false, 'Swordsman'], ['Jednostka B', '', false, 'Spearman'],
  ['Jednostka C', '', false, 'Falangite'], ['Jednostka D', '', false, 'Mount'],
  ['Jednostka E', '', false, 'Distance'], ['Jednostka F', '', false, 'Slinger'],
  ['Jednostka G', '', false, 'Naval'], ['Jednostka H', '', false, 'Siege'],
  ['Jednostka I', '', false, 'Offensive'], ['Jednostka J', '', false, 'Cokolwiek'],
  ['Super Jednostka', '', true, null], ['Osadnik', 'Miecznik', true, 'Swordsman'],
  ['KONNICA', '', false, null], ['MACZUGA', '', false, null],
];
for (const [name, role, isSuper, typ] of SYNTHETIC) {
  categoryInputs.push({ name, role, isSuper, typ });
}
const categoryOf = categoryInputs.map((input) => ({
  ...input,
  expected: setup.categoryOf(input.name, input.role, input.isSuper, input.typ),
}));
const categoryOfNameOnly = [...new Set(engineUnits.map((row) => row.Jednostka))].sort().map((name) => ({
  name,
  expected: setup.categoryOf(name, '', false, undefined),
}));

// ---- decomposition of diacritics as in NFD (U+00C0..U+017F -> ASCII base) ----
const diacritics = [];
for (let cp = 0x00c0; cp <= 0x017f; cp++) {
  const ch = String.fromCodePoint(cp);
  const nfd = ch.normalize('NFD');
  if (nfd.length > 1 && /^[A-Za-z]$/.test(nfd[0]) && /^[\u0300-\u036f]+$/.test(nfd.slice(1))) {
    diacritics.push({ cp, base: nfd[0] });
  }
}

// ---- scaling of improvement costs (FALA2 x2) and the construction era multiplier ----
const scaleInputs = [0, -1, 0.4, 0.5, 1, 1.5, 2, 3, 5, 9, 10, 20, 40, 50.5, 99, 150, 1000];
const scaleImprovementWorkCost = scaleInputs.map((base) => ({ base, expected: stawki.scaleImprovementWorkCost(base) }));
const eraInputs = [null, 0, 0.5, 1, 1.5, 2, 2.9, 3, 4, 5, 6, 8];
const constructionEraMultiplier = eraInputs.map((era) => ({
  era,
  expected: terrainImprovements.terrainImprovementConstructionEraMultiplier(era ?? undefined),
}));
const scaleTerrainPairs = [];
for (const base of [0, 1, 3, 7, 12, 20, 45, 60]) {
  for (const era of eraInputs) {
    scaleTerrainPairs.push({
      base,
      era,
      expected: terrainImprovements.scaleTerrainImprovementWorkCost(base, era ?? undefined),
    });
  }
}

// ---- constants: order and values (RESEARCH_QUEUE_MAX, MAP_GEN_*, resource trade, the power label) ----
const researchQueueMax = playerState.RESEARCH_QUEUE_MAX;
const mapGenPhaseTotal = mapGen.MAP_GEN_PHASE_TOTAL;
const mapGenPhaseLabels = Object.entries(mapGen.MAP_GEN_PHASE_LABELS).map(([key, value]) => [key, value]);
const handelSurowceKeys = Object.keys(diploValue.diplomacyHandelSurowceCatalog());
const powerHudLabelPl = powerLabels.mocLabel();

// ---- technology names and the improvements unlocked by technologies (terrainUnlockLabelsForTech) ----
function showJson(rel) {
  return JSON.parse(show(rel));
}
const pinTech = showJson('gra/data/tech.json');
const pinTerrain = showJson('gra/data/terrain-improvements.json');
const techNames = new Set();
for (const row of pinTech.technologie ?? []) {
  if (typeof row.Technologia === 'string') techNames.add(row.Technologia);
}
for (const row of JSON.parse(fs.readFileSync(path.join(repo, 'rust-port', 'engine', 'data', 'tech.json'), 'utf8')).technologie ?? []) {
  if (typeof row.Technologia === 'string') techNames.add(row.Technologia);
}
for (const [key, row] of Object.entries(pinTerrain)) {
  if (key.startsWith('_')) continue;
  if (typeof row.tech === 'string' && row.tech !== '' && row.tech !== '-') techNames.add(row.tech);
}
for (const list of Object.values(improvementTech.IMPROVEMENT_MULTI_TECH_REQ)) {
  for (const name of list) techNames.add(name);
}
const techUnlockLabels = [...techNames].sort().map((tech) => ({
  tech,
  expected: improvementTech.terrainUnlockLabelsForTech(tech),
}));

// ---- Work cost of an improvement on the card (improvementAdapter: scaleTerrainImprovementWorkCost(koszt_praca, epoka)) ----
const terrainWorkCost = {};
for (const [key, row] of Object.entries(pinTerrain)) {
  if (key.startsWith('_')) continue;
  if (typeof row.koszt_praca !== 'number') continue;
  terrainWorkCost[key] = terrainImprovements.scaleTerrainImprovementWorkCost(row.koszt_praca, row.epoka);
}

// ---- FNV-1a 64 hash of the canonical JSON (keys sorted); for data equal to the engine ----
function canonical(value) {
  if (value === null || typeof value === 'boolean') return String(value);
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
}
function fnv1a64(text) {
  let h = 0xcbf29ce484222325n;
  for (const byte of Buffer.from(text, 'utf8')) {
    h ^= BigInt(byte);
    h = (h * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return h.toString(16).padStart(16, '0');
}
const EQUAL_DATA_FILES = ['buildings.json', 'wonders.json', 'power-params.json'];
const pinHashes = {};
for (const file of EQUAL_DATA_FILES) {
  pinHashes[file] = fnv1a64(canonical(showJson(`gra/data/${file}`)));
}

// ---- data that differ between the pin and the engine (R4, finding A of Final Control r3): FULL records from the pin ----
// No hash: the Rust test compares record by record with an explicit list of known divergences (static_catalog_contract.rs).
const DIFFERENT_DATA_FILES = ['units.json', 'counters.json', 'tech.json', 'terrain-improvements.json'];
const pinData = {};
for (const file of DIFFERENT_DATA_FILES) {
  pinData[file] = showJson(`gra/data/${file}`);
}

// ---- constants and supplementary labels (web code at the pin; values from functions and constants, not a hand-made transcription) ----
const cities = loadRel('gra/src/game/cities.ts');
const popGrowth = loadRel('gra/src/game/population-growth-v85.ts');
const citizenUpkeep = loadRel('gra/src/game/citizen-resource-upkeep.ts');
const barbarianCoop = loadRel('gra/src/game/diplomacy-barbarian-cooperation.ts');
const eStart = loadRel('gra/src/data/e-start-params-loader.ts');
const tempo = loadRel('gra/src/game/tech-tempo.ts');
const diplomacy = loadRel('gra/src/game/diplomacy.ts');
const diplomacyDisplay = loadRel('gra/src/game/diplomacy-display.ts');
const diplomacyProposals = loadRel('gra/src/game/diplomacy-proposals.ts');
const audienceActions = loadRel('gra/src/game/diplomacy-audience-actions.ts');
const stockCost = loadRel('gra/src/game/building-stock-cost.ts');
const danina = loadRel('gra/src/game/danina-nazwa.ts');
const valueCatalog = loadRel('gra/src/game/diplomacy-value-catalog.ts');

// RESOURCE_KEY_LABEL is not exported: an object literal from the pin (the same text as in the file), without a manual transcription.
function nonExportedObjectLiteral(rel, constName) {
  const source = show(rel);
  const start = source.indexOf(`const ${constName}`);
  if (start < 0) throw new Error(`${constName} not found in ${rel}`);
  const open = source.indexOf('{', source.indexOf('=', start));
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return new Function(`return ${source.slice(open, i + 1)};`)();
    }
  }
  throw new Error(`unterminated ${constName}`);
}
const resourceKeyLabels = nonExportedObjectLiteral('gra/src/game/diplomacy-display.ts', 'RESOURCE_KEY_LABEL');

// Action ids for which the web returns true (uiActionAllowsMultipleOwnOnTable): a set determined by the calls.
const audienceMultiOwnActionIds = [];
for (let id = 0; id <= 200; id += 1) {
  if (audienceActions.uiActionAllowsMultipleOwnOnTable(String(id))) audienceMultiOwnActionIds.push(String(id));
}

const constantsExtra = {
  maxProcentNauka: cities.MAX_PROCENT_NAUKA,
  minPodzialPracyBudynkiPercent: cities.MIN_PODZIAL_PRACY_BUDYNKI_PERCENT,
  maxPodzialPracyBudynkiPercent: cities.MAX_PODZIAL_PRACY_BUDYNKI_PERCENT,
  maxProcentPuliImperium: cities.MAX_PROCENT_PULI_IMPERIUM,
  maxUlepszeniaPracaAutoPercent: cities.MAX_ULEPSZENIA_PRACA_AUTO_PERCENT,
  handelPctStep: cities.HANDEL_PCT_STEP,
  wyzywienieMin: popGrowth.WYZYWIENIE_MIN,
  wyzywienieMax: popGrowth.WYZYWIENIE_MAX,
  wyzywienieStep: popGrowth.WYZYWIENIE_STEP,
  citizenUpkeepRatePerCitizen: citizenUpkeep.CITIZEN_UPKEEP_RATE_PER_CITIZEN,
  barbarianCooperationDefaultDurationTurns: barbarianCoop.BARBARIAN_COOPERATION_DEFAULT_DURATION_TURNS,
  progDominacjiPower: eStart.eStartProgDominacjiPower(),
  tempoGry: { szybka: tempo.TEMPO_GRY.szybka, standardowa: tempo.TEMPO_GRY.standardowa, dluga: tempo.TEMPO_GRY.dluga },
  zywnoscNaPn: valueCatalog.diplomacyZywnoscNaPn(),
  progDarRelacja: valueCatalog.diplomacyProgDarRelacja(),
  handelZaufaniePerTura: valueCatalog.diplomacyHandelZaufaniePerTura(),
  audienceMultiOwnActionIds,
  miastoAkcjeDozwolone: [...valueCatalog.MIASTO_AKCJE_DOZWOLONE],
};
const labelsExtra = {
  podzialPracyPulaLbl: cities.PODZIAL_PRACY_PULA_LBL,
  podzialPracyPulaPelna: cities.PODZIAL_PRACY_PULA_LBL_PELNA,
  podzialPracyPulaTip: cities.PODZIAL_PRACY_PULA_TIP,
  traktatHandlowyLabel: diplomacyDisplay.TRAKTAT_HANDLOWY_LABEL,
  resourceAccessTradeWithdrawnReason: diplomacyProposals.RESOURCE_ACCESS_TRADE_WITHDRAWN_REASON,
  resourceKeyLabels,
  stockResourceLabels: { ...stockCost.STOCK_RESOURCE_LABEL },
  daninaGenitive: danina.daninaLabelGenitive(),
};

const out = {
  pin: PIN,
  constantsExtra,
  labelsExtra,
  generator: 'rust-port/engine/tests/static_catalog_gen_web_vectors.mjs',
  categoryOf,
  categoryOfNameOnly,
  diacritics,
  scaleImprovementWorkCost,
  constructionEraMultiplier,
  scaleTerrainImprovementWorkCost: scaleTerrainPairs,
  techUnlockLabels,
  terrainWorkCost,
  researchQueueMax,
  mapGenPhaseTotal,
  mapGenPhaseLabels,
  handelSurowceKeys,
  powerHudLabelPl,
  pinHashes,
  pinData,
};
process.stdout.write(`${JSON.stringify(out, null, 1)}\n`);
