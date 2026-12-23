// R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223: generator wektorow karty jednostki z KODU WEBA.
//
// Uruchomienie (z dowolnego katalogu; pin domyslnie 07d2fbd72):
//   node rust-port/engine/tests/unit_card_gen_web_vectors.mjs [--pin <sha>] > /dev/null
// Wynik (JSON na stdout): przypadki i efektywne wartosci `unitCardCombatDisplay` (gra/src/game/unit-card-stats.ts).
//
// Zrodla weba: WYLACZNIE `git show <pin>:<sciezka>` (nic z dysku roboczego). Transpilacja TS->CJS pakietem
// `typescript`: domyslnie src-tauri/frontend-v2/node_modules/typescript, albo katalog z TYPESCRIPT_MODULE.
// Tabela `WEB_CASES` w rust-port/engine/tests/unit_card_web_vectors.rs jest przepisana z tego wyjscia; test
// porownuje z nia silnik (`civ_engine::domain::unit_card`). Zadna liczba nie jest wpisana recznie.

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

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'unit-card-web-'));
// Katalog roboczy (transpilacja weba) usuwany także przy błędzie: exit działa po throw i po normalnym końcu.
process.on('exit', () => fs.rmSync(outDir, { recursive: true, force: true }));
const seen = new Set();

function show(rel) {
  return execFileSync('git', ['-C', repo, 'show', `${PIN}:${rel}`], { maxBuffer: 1 << 28 }).toString('utf8');
}

function write(rel, text) {
  const dst = path.join(outDir, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, text);
}

// Domkniecie importow `unit-card-stats.ts` (tylko gra/src/, zadne sciezki spoza weba).
function visit(rel) {
  if (seen.has(rel)) return;
  seen.add(rel);
  const txt = show(rel);
  if (rel.endsWith('.json')) {
    write(rel, txt);
    return;
  }
  const js = ts.transpileModule(txt, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  write(rel.replace(/\.ts$/, '.js'), js);
  const re = /(?:from|import)\s*['"](\.[^'"]+)['"]/g;
  let m;
  while ((m = re.exec(txt)) !== null) {
    const spec = m[1];
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec));
    if (spec.endsWith('.json')) {
      visit(target);
      continue;
    }
    const withExt = target.endsWith('.ts') ? target : `${target}.ts`;
    if (!withExt.startsWith('gra/src/')) throw new Error(`closure escapes gra/src: ${withExt}`);
    visit(withExt);
  }
}

visit('gra/src/game/unit-card-stats.ts');

// Reguly `normFieldVal` (main.ts, wariant ze sciezki karty) i mapowanie baz `unitCardCombatFor` (main.ts:33134-33148).
function normFieldVal(v, fallback) {
  if (v === null || v === undefined || v === '---' || v === '\u2014' || v === '') return fallback;
  const n = typeof v === 'string' ? parseFloat(v) : v;
  return Number.isNaN(n) ? fallback : n;
}

function unitHealth(def) {
  return normFieldVal(def['health'] ?? def['Health'], 30);
}

const units = JSON.parse(show('gra/data/units.json'));
const byName = Object.fromEntries(units.map(u => [u['Jednostka'], u]));
const { unitCardCombatDisplay } = require(path.join(outDir, 'gra/src/game/unit-card-stats.js'));

function basesFor(def, typeId) {
  return {
    atak: normFieldVal(def['meleeAttack'], 0),
    obrona: normFieldVal(def['meleeDefence'], 0),
    hpMax: unitHealth(def),
    pancerz: normFieldVal(def['armor'] ?? def['Pancerz'], 0),
    weaponDamage: normFieldVal(def['weaponDamage'], 0),
    piercing: normFieldVal(def['piercing'], 0),
    chargeBonus: normFieldVal(def['chargeBonus'], 0),
    missileAttack: normFieldVal(def['missileAttack'], 0),
    Typ: String(def['Typ'] ?? ''),
    Jednostka: String(def['Jednostka'] ?? typeId),
  };
}

// Przypadki: nazwa, jednostka (Jednostka z units.json), postep (null = brak pol).
// Falanga pominieta celowo: engine/data/units.json rozni sie od pinu (raport rundy 1, D4).
const CASES = [
  ['bez-premii', 'Wojownik', null],
  ['tylko-budynki-parametry', 'Wojownik', { parametryBonusProc: 20 }],
  ['tylko-weteran-1', 'Wojownik', { battlesSurvived: 1 }],
  ['tylko-weteran-2', 'Wojownik', { battlesSurvived: 2 }],
  ['tylko-weteran-3', 'Wojownik', { battlesSurvived: 3 }],
  ['weteran-4-clamp', 'Wojownik', { battlesSurvived: 4 }],
  ['budynki+weteran', 'Wojownik', { parametryBonusProc: 20, battlesSurvived: 2 }],
  ['premia-pancerza', 'Wojownik', { pancerzBonusProc: 30 }],
  ['pancerz+parametry+weteran', 'Wojownik', { pancerzBonusProc: 15, parametryBonusProc: 33, battlesSurvived: 3 }],
  ['strzelec-procarz', 'Procarz', { parametryBonusProc: 16, battlesSurvived: 2 }],
  ['strzelec-lucznik-weteran', 'Łucznik', { battlesSurvived: 3, parametryBonusProc: 10 }],
  ['zaokraglenie-0.1', 'Wojownik', { parametryBonusProc: 7, battlesSurvived: 1 }],
  ['ujemne-i-nan', 'Wojownik', { parametryBonusProc: -5, pancerzBonusProc: NaN, battlesSurvived: -2 }],
];

const out = [];
for (const [name, jed, prog] of CASES) {
  const def = byName[jed];
  if (!def) throw new Error(`unit missing in web data: ${jed}`);
  const bases = basesFor(def, jed);
  const web = unitCardCombatDisplay(bases, prog);
  out.push({
    name,
    jednostka: jed,
    bases,
    progress: prog === null ? null : Object.fromEntries(Object.entries(prog).map(([k, v]) => [k, Number.isNaN(v) ? 'NaN' : v])),
    web,
  });
}

process.stdout.write(`${JSON.stringify({ pin: PIN, cases: out }, null, 1)}\n`);
