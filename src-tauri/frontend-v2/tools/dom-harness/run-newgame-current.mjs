#!/usr/bin/env node
/**
 * run-newgame-current.mjs — `npm run harness:newgame` (R-CLAUDE-HARNESS-NEWGAME-A-20261220).
 *
 * Kreator nowej gry `newGameFlow.ts` porównywany z AKTUALNYM pinem weba `86d510c66` (REPIN UI-2-F), nie ze starym
 * `edb8fb56` (ten daje stale 1194/1194 różnic — patrz R-CLAUDE-HARNESS-1194-ROZPOZNANIE-20261220; historyczny harness:
 * `npm run harness:newgame:edb8fb56`). Nakładka na `run-repin-ui2f.mjs` (Chromium/Playwright) bez ręcznych argumentów:
 *   - katalog weba = `git archive <PIN> gra/src gra/data` do `<tmp>/civ-newgame-pin-<PIN>` (cache; `--web-dir` je nadpisuje),
 *   - Chromium wykrywany automatycznie (`chromium-path.mjs`; `--chromium`/`CHROMIUM_PATH`/`PLAYWRIGHT_BROWSERS_PATH`),
 *   - `--mutate` uruchamia `mutate-repin-ui2f.mjs` zamiast porównania (`npm run harness:newgame:mutate`).
 * Pozostałe argumenty są przekazywane dalej (np. `--no-png`, `--only <scenariusz>`, `--out <plik>`).
 * Baza oczekiwanych różnic (R-CLAUDE-HARNESS-NEWGAME-B-20261220): `expected-newgame-diffs.json` (domyślnie; `--raw` = bez bazy).
 * EXIT: 0 = tylko różnice oczekiwane (lub KNOWN_BUG — raportowane osobno; `--fail-on-known-bug` daje 3); 1 = ≥ 1 różnica NIEOCZEKIWANA
 * albo nieaktualny wpis bazy; 2 = błąd harnessu. Z `--raw`: 0 = brak różnic, 1 = różnice. `--mutate` liczy mutację jako wykrytą tylko, gdy jest różnica nieoczekiwana.
 */
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectChromium } from './chromium-path.mjs';

const PIN = process.env.NEWGAME_PIN ?? '86d510c66';
const V2_ROOT = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const args = process.argv.slice(2);
const mutate = args.includes('--mutate');
const raw = args.includes('--raw');
const rest = args.filter((a) => a !== '--mutate' && a !== '--raw');
const has = (k) => rest.includes(k);

function ensureWebDir() {
  const dir = join(tmpdir(), `civ-newgame-pin-${PIN}`);
  if (existsSync(join(dir, 'gra/src/ui/newGameFlow.ts')) && existsSync(join(dir, 'gra/data/ui-params.json'))) return dir;
  const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: V2_ROOT, encoding: 'utf8' });
  if (top.status !== 0) { console.error('git rev-parse nie powiódł się; podaj --web-dir'); process.exit(2); }
  const stage = `${dir}.part-${process.pid}`;
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(stage, { recursive: true });
  const r = spawnSync('sh', ['-c', `git -C "${top.stdout.trim()}" archive ${PIN} gra/src gra/data | tar -x -C "${stage}"`], { encoding: 'utf8' });
  if (r.status !== 0) { console.error(`git archive ${PIN} nie powiódł się (brak commita w repo? użyj git fetch): ${r.stderr}`); rmSync(stage, { recursive: true, force: true }); process.exit(2); }
  rmSync(dir, { recursive: true, force: true });
  renameSync(stage, dir);
  return dir;
}

const out = [];
const EXPECTED = join(V2_ROOT, 'tools/dom-harness/expected-newgame-diffs.json');
if (!has('--web-dir')) out.push('--web-dir', ensureWebDir());
if (!mutate) {
  if (!has('--chromium')) out.push('--chromium', detectChromium());
}
// Baza oczekiwanych różnic (część B): domyślnie porównanie z bazą; `--raw` = surowe porównanie bez bazy (jak w części A).
if (!raw && !has('--expected')) out.push('--expected', EXPECTED);
const script = mutate ? 'mutate-repin-ui2f.mjs' : 'run-repin-ui2f.mjs';
const r = spawnSync(process.execPath, [join(V2_ROOT, 'tools/dom-harness', script), ...out, ...rest], { stdio: 'inherit', cwd: V2_ROOT });
process.exit(r.status ?? 2);
