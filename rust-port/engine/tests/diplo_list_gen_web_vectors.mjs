// R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224: generator wektorow listy dyplomacji z KODU WEBA (pin 07d2fbd72).
//
// Funkcje wykonywane z kodu weba (zrodlo tylko przez `git show <pin>:<sciezka>`, transpilacja TypeScript):
// * `relationTierDisplay` i `relationTier` z `gra/src/game/diplomacy.ts` (progi relacji, wojna, sojusz);
// * `warPartnerIdsForOwner` i `dealPartnerIdsForOwner` z `gra/src/game/diplomacy-pair-summary.ts` (partnerzy listy);
// * `formatDiploCivListLines` z `gra/src/game/diplomacy-display.ts` (linie karty, kolejnosc pol i separatory);
// * `isOwnerClusterCityState` z `gra/src/game/display-names.ts` (flaga miasta-panstwa: klaster, typ, startCityState).
// Moduly, ktorych te funkcje nie uzywaja (np. ladowanie gry), sa zastepowane atrapami; zadna funkcja nie jest
// przepisana recznie.
//
// Uruchomienie (z dowolnego katalogu; pin domyslnie 07d2fbd72):
//   node rust-port/engine/tests/diplo_list_gen_web_vectors.mjs [--pin <sha>]
// Wynik: JSON na stdout (pola `tiers`, `zaufanie`, `partners`, `lines`). Tabele w diplo_list_web_vectors.rs i w
// src-tauri/frontend-v2/src/controller/diploList.test.mjs sa przepisane z tego wyjscia.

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
const ts = require(process.env.TYPESCRIPT_MODULE ?? path.join(frontend, 'node_modules', 'typescript'));

const REAL = new Set([
  'gra/src/game/diplomacy.ts',
  'gra/src/game/diplomacy-pair-summary.ts',
  'gra/src/game/diplomacy-treaties.ts',
  'gra/src/game/diplomacy-display.ts',
  'gra/src/game/barbarians.ts',
  'gra/src/types/diplomacy.ts',
  'gra/src/ui/diploListHud.ts',
  'gra/src/game/civ-visual.ts',
  'gra/src/game/display-names.ts',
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

// Atrapa modulu: kazda nazwa to no-op, wiec ladowanie nie wymaga prawdziwych zaleznosci.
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
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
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

const web = {};
for (const rel of ['gra/src/game/diplomacy.ts', 'gra/src/game/diplomacy-pair-summary.ts', 'gra/src/game/diplomacy-display.ts', 'gra/src/ui/diploListHud.ts', 'gra/src/game/civ-visual.ts']) {
  Object.assign(web, loadRel(rel));
}
// Osobny obiekt: nazwy z display-names.ts nie mieszaja sie z reszta (np. etykiety miast-panstw).
const displayNames = loadRel('gra/src/game/display-names.ts');

// ---- wektory progow relacji (relationTierDisplay) ----
const STATUSES = ['neutralni', 'pokoj', 'sojusz', 'wojna'];
const TRUST_GRID = [0, 0.5, 10, 25, 30, 40, 50, 60, 75, 90, 100];
const RESPECT_GRID = [0, 5, 10, 20, 30, 45, 60, 80, 100];
const tiers = [];
for (const status of STATUSES) {
  for (const zaufanie of TRUST_GRID) {
    for (const respekt of RESPECT_GRID) {
      for (const hasAlliance of [false, true]) {
        const rel = { zaufanie, respekt, status };
        tiers.push({
          status,
          zaufanie,
          respekt,
          hasAlliance,
          tier: web.relationTierDisplay(rel, hasAlliance),
        });
      }
    }
  }
}

// ---- zaufanie na linii listy: Math.round(Math.max(0, Math.min(100, x))) ----
const zaufanieInputs = [-5, -0.4, 0, 0.4, 0.5, 1.5, 49.5, 99.5, 100, 120];
const zaufanie = zaufanieInputs.map(x => ({
  input: x,
  // Ten sam wzor co w `diploListHud`/`main.ts:8326` (przyciecie i zaokraglenie).
  value: Math.round(Math.max(0, Math.min(100, x))),
}));

// ---- partnerzy wojny i traktatow (warPartnerIdsForOwner / dealPartnerIdsForOwner) ----
// Relacje w kolejnosci kluczy rosnacej (jak wstawiane w tescie), zeby kolejnosc zgadzala sie z portem.
const partnerCases = [
  {
    name: 'wojny-i-sojusz-dwie-pary',
    relations: [['0_2', 'wojna'], ['1_3', 'wojna'], ['2_3', 'wojna'], ['0_1', 'pokoj']],
    deals: [['2_3', 'sojusz_pelny'], ['0_2', 'umowa_szlakow'], ['1_2', 'umowa_wymiany']],
    owner: 2,
    visible: [0, 2, 3],
  },
  {
    name: 'widocznosc-odcina-niewidocznego',
    relations: [['0_4', 'wojna'], ['4_5', 'wojna'], ['1_4', 'pokoj']],
    deals: [['4_0', 'sojusz_defensywny'], ['4_5', 'pakt_nieagresji'], ['1_4', 'umowa_szlakow']],
    owner: 4,
    visible: [0, 4],
  },
  {
    name: 'brak-relacji-i-nap',
    relations: [['1_2', 'pokoj']],
    deals: [['1_2', 'pakt_nieagresji'], ['1_3', 'umowa_handlowa']],
    owner: 1,
    visible: [1, 2, 3],
  },
];
const partners = partnerCases.map(c => {
  const relMap = new Map(c.relations.map(([k, status]) => [k, { status }]));
  const deals = c.deals.map(([k, rodzaj], i) => ({ id: `d${i}`, strony: k.split('_').map(Number), rodzaj }));
  const visible = new Set(c.visible);
  const isVisiblePartner = id => visible.has(id);
  return {
    name: c.name,
    owner: c.owner,
    visible: c.visible,
    relations: c.relations,
    deals: c.deals,
    wars: web.warPartnerIdsForOwner(relMap, c.owner, isVisiblePartner),
    alliances: web.dealPartnerIdsForOwner(deals, c.owner, 'sojusz', isVisiblePartner),
    trade: web.dealPartnerIdsForOwner(deals, c.owner, 'handel', isVisiblePartner),
  };
});

// ---- linie karty (formatDiploCivListLines) ----
const lineCases = [
  {
    name: 'pelne-dane',
    input: {
      cultureLabel: 'Kultura A',
      epochLabel: 'Epoka B',
      theirPopulation: 12.9,
      theirArmyCount: 4,
      theirRespektTowardPlayer: 37.5,
      ourRespektTowardThem: 61.2,
      zaufanie: 44.6,
      relationTierLabel: 'Neutralny',
    },
  },
  {
    name: 'bez-respektu-i-kultury',
    input: { theirPopulation: 0, theirArmyCount: 0, zaufanie: 0, relationTierLabel: 'Wrogi' },
  },
  {
    name: 'nic-nieznane',
    input: {},
  },
];
const lines = lineCases.map(c => ({ name: c.name, input: c.input, out: web.formatDiploCivListLines(c.input) }));

// ---- etykiety traktatow (treatyDisplayLabel, diplomacy-display.ts:358) ----
const TREATY_KINDS = ['pakt_nieagresji', 'sojusz_defensywny', 'sojusz_pelny', 'umowa_wymiany', 'umowa_szlakow',
  'wasalizacja', 'prawo_wojskowe_przemarszu', 'otwarte_granice', 'wspolna_walka_barbarzyncy'];
const treatyLabels = TREATY_KINDS.map(kind => ({ kind, label: web.treatyDisplayLabel(kind) }));

// ---- porzadek listy (compareDiploListEntries, diploListHud.ts:60): miasta-panstwa na koncu, potem nazwa (pl) ----
const orderInput = [
  { name: 'Zulusi · miasto-państwo', isCityState: true },
  { name: 'Żmudzini' },
  { name: 'Grecy' },
  { name: 'Chińczycy · miasto-państwo', isCityState: true },
  { name: 'Łacinicy' },
  { name: 'Ateńczycy' },
  { name: 'Rzymianie · miasto-państwo', isCityState: true },
];
const orderSorted = orderInput.slice().sort(web.compareDiploListEntries).map(e => e.name);

// ---- kolor cywilizacji (civColorHex, civ-visual.ts:34): poprawny hex z civs.json -> znormalizowany; reszta = paleta zapasowa ----
const kolorInputs = ['#abc', 'abc', 'ff0000', '#FF8800', '#aabbcc', 'ABCDEF', 'zzz', '', '#12345', '#abcd'];
const kolor = kolorInputs.map(raw => {
  const civs = { cywilizacje: [{ ikonaId: 't', kolorHex: raw }] };
  const out = web.civColorHex(civs, "t");
  return { raw, web: out };
});

// ---- flaga miasta-panstwa (isOwnerClusterCityState, display-names.ts:50): ownerId<=0; klaster; typ; miasta ze startCityState ----
// `opts` opisuje wejscie w JSON (tablice); do wywolania web zamieniane sa na Set/obiekty.
const cityStateCases = [
  { name: 'gracz-zawsze-nie', owner: 0, opts: { simplified: [0] } },
  { name: 'ujemny-id-nie', owner: -1, opts: { typCopy: [-1] } },
  { name: 'klaster-tak', owner: 2, opts: { simplified: [2] } },
  { name: 'typ-kopia-tak', owner: 3, opts: { typCopy: [3] } },
  { name: 'start-miasto-tak', owner: 4, opts: { cities: [{ ownerId: 4, startCityState: true }] } },
  { name: 'start-miasto-false-nie', owner: 5, opts: { cities: [{ ownerId: 5, startCityState: false }] } },
  { name: 'start-pole-nieobecne-nie', owner: 6, opts: { cities: [{ ownerId: 6 }] } },
  { name: 'bez-opcji-nie', owner: 7, opts: {} },
  { name: 'inny-owner-nie', owner: 8, opts: { simplified: [2], typCopy: [3], cities: [{ ownerId: 4, startCityState: true }] } },
];
const cityState = cityStateCases.map(c => {
  const call = {};
  if (c.opts.simplified) call.simplifiedOwners = new Set(c.opts.simplified);
  if (c.opts.typCopy) call.typCopyOwners = new Set(c.opts.typCopy);
  if (c.opts.cities) call.cities = c.opts.cities;
  const hasOpts = Object.keys(call).length > 0;
  return {
    name: c.name,
    owner: c.owner,
    simplified: c.opts.simplified ?? null,
    typCopy: c.opts.typCopy ?? null,
    cities: c.opts.cities ?? null,
    out: displayNames.isOwnerClusterCityState(c.owner, hasOpts ? call : undefined),
  };
});

process.stdout.write(JSON.stringify({ pin: PIN, tiers, zaufanie, partners, lines, treatyLabels, order: { input: orderInput, sorted: orderSorted }, kolor, cityState }, null, 1) + '\n');
