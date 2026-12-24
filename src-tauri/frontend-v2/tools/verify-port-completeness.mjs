#!/usr/bin/env node
/**
 * verify-port-completeness.mjs — strażnik kompletności (R-CLAUDE-D5-I18N-PIN-RESZTA-20261223, K3).
 *
 * Plik portu `src/**` (bez testów), który ma odpowiednik w webie (`gra/src/<ta sama ścieżka>` w którymś z pinów),
 * MUSI być objęty przynajmniej jednym rejestrem: wpisem w manifeście `tools/*.json` (klucze `path`/`src`/`file`)
 * albo wpisem ledgera `tools/repin-r4-exclusions.json`. Wyjątki są jawne, z powodem, w `EXCEPTIONS` poniżej.
 * Plik bez wpisu czerwieni bramkę z nazwą pliku (zasada „nowa różnica bez wpisu czerwieni check”).
 *
 * Definicja jest pojedyncza (czysta funkcja `findUncovered`); CLI tylko zbiera dane z drzewa i z git.
 *
 * Użycie (z `src-tauri/frontend-v2/`): node tools/verify-port-completeness.mjs
 *   EXIT 0 — wszystkie pliki z odpowiednikiem w webie są objęte albo mają wyjątek z powodem;
 *   EXIT 1 — są pliki bez wpisu (lista z nazwami) albo wyjątek nie wskazuje istniejącego pliku.
 *   Brak obiektów git dla pinów = EXIT 1 z komunikatem (bez git bramka nie jest zmierzona).
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = fileURLToPath(new URL('../', import.meta.url));
/** Piny webu, z którymi port jest porównywany (ten sam zbiór co w verify-repin-r4-exclusions / manifestach). */
export const PINS = ['07d2fbd72', '9b019a7d8', '86d510c6', 'edb8fb56'];
/** Wyjątki jawne: ścieżka portu → powód. Każdy wyjątek musi wskazywać istniejący plik src/**. */
export const EXCEPTIONS = {
  'src/main.ts':
    'główny plik bootstrapu portu (Tauri, kontroler v2, start aplikacji): to inny program niż web main.ts, nie ma modułu web do przypięcia 1:1.',
};
const SRC_RE = /\.(ts|tsx|mjs|js)$/;
const TEST_RE = /\.(test|spec)\.|\.d\.ts$/;

/** Ścieżki `src/**` portu (względem katalogu frontend-v2), bez testów. */
export function collectSrc(rootDir = ROOT) {
  const out = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir)) {
      const p = join(dir, e);
      if (statSync(p).isDirectory()) walk(p);
      else if (SRC_RE.test(e) && !TEST_RE.test(e)) out.push(relative(rootDir, p).split('\\').join('/'));
    }
  };
  walk(join(rootDir, 'src'));
  return out.sort();
}

/** Mapa `src/...` → pin, dla którego istnieje `gra/src/...` (pierwszy pin z listy wygrywa). Brak git = błąd. */
export function collectWeb(pins = PINS, repoDir = join(ROOT, '..', '..')) {
  const web = new Map();
  const missing = [];
  for (const pin of pins) {
    let list;
    try {
      list = execFileSync('git', ['ls-tree', '-r', '--name-only', pin, 'gra/src'], { cwd: repoDir, maxBuffer: 64 * 1024 * 1024 })
        .toString('utf8')
        .split('\n')
        .filter(Boolean);
    } catch {
      missing.push(pin);
      continue;
    }
    for (const w of list) {
      const rel = w.replace(/^gra\//, '');
      if (!web.has(rel)) web.set(rel, pin);
    }
  }
  return { web, missing };
}

/** Zbiór ścieżek `src/...` objętych manifestami i ledgerem (klucze path/src/file w tools/*.json). */
export function collectCovered(toolsDir = join(ROOT, 'tools')) {
  const cov = new Set();
  const scan = (o) => {
    if (o && typeof o === 'object') {
      if (Array.isArray(o)) o.forEach(scan);
      else
        for (const [k, v] of Object.entries(o)) {
          if ((k === 'path' || k === 'src' || k === 'file') && typeof v === 'string') cov.add(v.replace(/^gra\//, ''));
          else scan(v);
        }
    }
  };
  for (const f of readdirSync(toolsDir)) {
    if (!f.endsWith('.json')) continue;
    try {
      scan(JSON.parse(readFileSync(join(toolsDir, f), 'utf8')));
    } catch {
      // plik niejsonowy pomijany; ledger i manifesty są JSON-em
    }
  }
  return cov;
}

/**
 * Czysta definicja: plik src z odpowiednikiem w webie, nieobjęty `covered` i bez wyjątku = błąd.
 * Zwraca { uncovered: [{path, pin}], staleExceptions: [path] }.
 */
export function findUncovered({ srcFiles, web, covered, exceptions = EXCEPTIONS }) {
  const srcSet = new Set(srcFiles);
  const uncovered = [];
  for (const path of srcFiles) {
    const pin = web.get(path);
    if (!pin) continue; // brak odpowiednika w webie: poza zakresem strażnika
    if (covered.has(path)) continue;
    if (Object.prototype.hasOwnProperty.call(exceptions, path)) continue;
    uncovered.push({ path, pin });
  }
  const staleExceptions = Object.keys(exceptions).filter((p) => !srcSet.has(p));
  return { uncovered, staleExceptions };
}

function main() {
  const srcFiles = collectSrc();
  const { web, missing } = collectWeb();
  if (missing.length > 0) {
    console.error(`verify-port-completeness: brak obiektów git dla pinów ${missing.join(', ')} (git fetch / pełny klon); bramka NIE zmierzona`);
    process.exitCode = 1;
    return;
  }
  const covered = collectCovered();
  const { uncovered, staleExceptions } = findUncovered({ srcFiles, web, covered });
  const withWeb = srcFiles.filter((p) => web.has(p)).length;
  for (const u of uncovered) console.error(`BRAK WPISU ${u.path}: ma odpowiednik w webie (pin ${u.pin}), nieobjęty żadnym manifestem ani ledgerem`);
  for (const p of staleExceptions) console.error(`WYJĄTEK ${p}: wskazuje plik, którego nie ma w src/`);
  console.log(
    `verify-port-completeness: src=${srcFiles.length} z_odpowiednikiem_w_webie=${withWeb} bez_wpisu=${uncovered.length} wyjątków=${Object.keys(EXCEPTIONS).length}`,
  );
  process.exitCode = uncovered.length === 0 && staleExceptions.length === 0 ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
