// Generator wektorow wycinki (R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223, K7).
//
// Zrodlo: kod web przypiety w repo (`git show <pin>:<plik>`), nie kopia z Rusta. Plik
// `gra/src/game/improvement-tech.ts` (funkcje `freshClearingState`, `tickHexClearing`, `clearingTotalPraca`)
// jest usuwany z typow przez `module.stripTypeScriptTypes` i ladowany jako modul ESM. Dwa importy sa zamieniane:
// JSON danych wczytywany z pliku z pinu oraz stub `scaleTerrainImprovementWorkCost` (funkcja kosztu budowy, ktorej
// wycinka nie wywoluje). Repo nie jest zmieniane.
//
// Uruchomienie (z katalogu tego pliku):
//   node gen.mjs [--repo /home/user/The-Game] [--pin 07d2fbd72] [--tmp <katalog roboczy>] [--out clearing.json]
//
// Wynik: `clearing.json` - dla kazdego ulepszenia wycinki stan poczatkowy (`freshClearingState`), kolejne wartosci
// `pracaGrant` z `tickHexClearing` do wygasniecia oraz `clearingTotalPraca`. Dodatkowo przypadek syntetyczny
// `_syntetyczny_3_tury` (stan z `turnsLeft: 3`), bo dane pinu maja `tury: 1` i tylko ten przypadek pokazuje
// semantyke wielu tur funkcji weba.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      out[argv[i].slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const repo = args.repo ?? '/home/user/The-Game';
const pin = args.pin ?? '07d2fbd72';
const tmp = args.tmp ?? mkdtempSync(join(tmpdir(), 'clearing-gen-'));
const outFile = args.out ?? join(HERE, 'clearing.json');

const SRC = 'gra/src/game/improvement-tech.ts';
const DATA = 'gra/data/terrain-improvements.json';

function gitShow(path) {
  return execFileSync('git', ['-C', repo, 'show', `${pin}:${path}`], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
}

const { stripTypeScriptTypes } = await import('node:module');
mkdirSync(tmp, { recursive: true });

// Moduly lancucha kosztu i wycinki z pinu. Kazdy import wzgledny jest przepisany na kopie w `tmp`
// (po nazwie pliku), a import JSON - na plik z danych pinu. Nieznany import wzgledny przerywa generator.
const MODULES = [
  { src: 'gra/src/game/r-stawki-strojenie.ts', out: 'r-stawki-strojenie.mjs', mode: 'strip' },
  { src: 'gra/src/types/hex.ts', out: 'hex.mjs', mode: 'transform' },
  { src: 'gra/src/game/terrain-improvements.ts', out: 'terrain-improvements.mjs', mode: 'transform' },
  { src: SRC, out: 'improvement-tech.mjs', mode: 'transform' },
];
const LOCAL = new Map(MODULES.map((m) => [m.src.split('/').pop().replace(/\.ts$/, ''), m.out]));

writeFileSync(join(tmp, 'terrain-improvements.json'), gitShow(DATA));

for (const module of MODULES) {
  const text = gitShow(module.src).replace(
    /import (\w+) from '(?:\.\.?\/)+data\/([^']+\.json)';/g,
    (_, name, file) => `import { readFileSync as __rf } from 'node:fs';\nconst ${name} = JSON.parse(__rf(new URL('./${file}', import.meta.url), 'utf8'));`,
  );
  // Typy (w tym `import type`) znikaja przed przepisaniem importow wzglednych.
  const js = stripTypeScriptTypes(text, { mode: module.mode });
  const rewritten = js.replace(/from '(\.[^']*)'/g, (match, spec) => {
    const base = spec.split('/').pop();
    if (!LOCAL.has(base)) throw new Error(`nieznany import wzgledny w ${module.src}: ${spec}`);
    return `from './${LOCAL.get(base)}'`;
  });
  writeFileSync(join(tmp, module.out), rewritten);
}

const tech = await import(pathToFileURL(join(tmp, 'improvement-tech.mjs')).href);

function runTicks(initial) {
  const state = { ...initial };
  const grants = [];
  for (let step = 0; step < 100; step += 1) {
    const { pracaGrant, expired } = tech.tickHexClearing(state);
    grants.push(pracaGrant);
    if (expired) return { grants, turnsLeftAfter: state.turnsLeft };
  }
  throw new Error('wycinka nie wygasa w 100 turach');
}

const cases = [];
for (const key of tech.improvementMetaKeys()) {
  const initial = tech.freshClearingState(key, 0);
  if (initial === null) continue;
  const { grants, turnsLeftAfter } = runTicks(initial);
  cases.push({
    key,
    initial,
    grants,
    turnsLeftAfter,
    totalPraca: tech.clearingTotalPraca(key),
    // Web `getImprovementMeta(key).kosztPraca` (po skalowaniu FALA2 i epoka): koszt startu wycinki.
    kosztPraca: tech.getImprovementMeta(key)?.kosztPraca ?? null,
  });
}
const syntetyczny = { turnsLeft: 3, pracaPerTurn: 20, ownerId: 0 };
const syntetycznyTicks = runTicks(syntetyczny);
cases.push({
  key: '_syntetyczny_3_tury',
  initial: syntetyczny,
  grants: syntetycznyTicks.grants,
  turnsLeftAfter: syntetycznyTicks.turnsLeftAfter,
  totalPraca: 60,
});

const document = {
  zrodlo: `${pin}:${SRC} (freshClearingState :165, tickHexClearing :176, clearingTotalPraca :152)`,
  dane: `${pin}:${DATA} (wpisy z blokiem "wycinka")`,
  generator: 'tests/p6_ulepszenia_budowa_vectors/gen.mjs',
  przypadki: cases,
};

writeFileSync(outFile, `${JSON.stringify(document, null, 2)}\n`);
console.log(`zapisano ${cases.length} przypadkow: ${outFile}`);
