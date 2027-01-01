#!/usr/bin/env node
// Pre-push gate selector and runner (R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224).
//
// The script reads the changed files (tracked changes against the base, staged or not, plus
// untracked files), selects gates from tools/bramki-przed-push.map.json by file rules, by the
// Cargo path-dependency graph (a changed crate selects the gates of the crates that depend on it)
// and lists the CI-only parts from the workflow map, and prints the plan with the file that selected each gate. It then runs
// the quick gates and reports red, not-checked and not-run gates separately. Long gates (full engine
// tests, clippy, browser harnesses, Tauri probe) are listed as NOT RUN and run only with --pelne.
// Workflow parts that run only in CI are listed under "Tylko CI" as NOT RUN, never as green.
// Cargo gates use a private target directory (temporary, removed at the end, unless --cel-cargo is
// given), and the script never pushes, merges or deploys anything.
//
// Usage:  node tools/bramki-przed-push.mjs [--base <ref>] [--plan] [--pelne] [--wszystkie [--bez-dlugich]] [--cel-cargo <dir>]
//   --base <ref>      diff against merge-base(HEAD, ref); default origin/rust-port-wip/civ3-claude-20261220
//   --plan            print the plan only, run nothing
//   --pelne           also run the long gates
//   --wszystkie       run EVERY gate of the map (quick and long), not only the gates the changed files select;
//                     the changed files are still listed for information
//   --bez-dlugich     with --wszystkie: skip the long gates, shown as POMINIETE (explicit, never green);
//                     the run then exits 2 (not a full green result)
//   --cel-cargo <dir> CARGO_TARGET_DIR for cargo gates (kept after the run)
// Exit codes: 0 every run gate green; 1 at least one red gate; 2 a gate was not checked
// (missing tool or input), or a usage or git error.
// Tests: node --test tools/bramki-przed-push.test.mjs

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRunTracker, installAbortCleanup } from './sprzatanie-biegu.mjs';

export const DEFAULT_BASE_REF = 'origin/rust-port-wip/civ3-claude-20261220';
// Prefix of a line a gate prints to say what its green result does not cover (see runGate).
export const GATE_NOTE = 'UWAGA-BRAMKI: ';
export const MAP_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), 'bramki-przed-push.map.json');
const OUTPUT_TAIL_LINES = 40;
const MAX_LISTED_FILES = 30;
const MAX_LISTED_REASONS = 2;

export class UsageError extends Error {}

export function loadMap(file = MAP_PATH) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

// Glob to RegExp. "**/" matches zero or more directories, "**" any text, "*" one path segment,
// "?" one character. Everything else is literal.
export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i += 1) {
    const ch = glob[i];
    if (ch === '*') {
      if (glob[i + 1] === '*') {
        i += 1;
        if (glob[i + 1] === '/') {
          i += 1;
          re += '(?:.*/)?';
        } else {
          re += '.*';
        }
      } else {
        re += '[^/]*';
      }
    } else if (ch === '?') {
      re += '[^/]';
    } else {
      re += ch.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`^${re}$`);
}

export function matchesAny(file, globs) {
  return globs.some((glob) => globToRegExp(glob).test(file));
}

const DEP_SECTION = /(^|\.)(?:dev-|build-)?dependencies(?:\.|$)/;

// Returns the relative `path = "..."` values of dependency entries in a Cargo.toml text.
// Covers inline tables (name = { path = "..." }) and table form ([dependencies.name] path = "...").
export function parseCargoPathDeps(text) {
  const found = [];
  let section = '';
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) {
      continue;
    }
    const header = line.match(/^\[\s*([^\]]+?)\s*\]\s*$/);
    if (header) {
      section = header[1];
      continue;
    }
    if (!DEP_SECTION.test(section)) {
      continue;
    }
    if (/dependencies\./.test(section)) {
      const single = line.match(/^path\s*=\s*"([^"]+)"/);
      if (single) {
        found.push(single[1]);
        continue;
      }
    }
    for (const m of line.matchAll(/\bpath\s*=\s*"([^"]+)"/g)) {
      found.push(m[1]);
    }
  }
  return found;
}

// cargoTexts: Map(crate dir -> Cargo.toml text). Dir is repo-relative, posix, "." for the root.
export function buildGraph(cargoTexts) {
  const dirs = [...cargoTexts.keys()].sort();
  const deps = new Map();
  const dependents = new Map(dirs.map((dir) => [dir, new Set()]));
  for (const dir of dirs) {
    const targets = new Set();
    for (const rel of parseCargoPathDeps(cargoTexts.get(dir))) {
      const target = path.posix.normalize(path.posix.join(dir, rel));
      if (target !== dir && dependents.has(target)) {
        targets.add(target);
        dependents.get(target).add(dir);
      }
    }
    deps.set(dir, targets);
  }
  return { dirs, deps, dependents };
}

// All crates that depend on `dir`, directly or through other crates, sorted.
export function dependentClosure(dir, dependents) {
  const seen = new Set();
  const queue = [dir];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const parent of dependents.get(current) ?? []) {
      if (parent !== dir && !seen.has(parent)) {
        seen.add(parent);
        queue.push(parent);
      }
    }
  }
  return [...seen].sort();
}

// The crate that owns a file: the deepest crate dir containing it (nested crates win).
export function nearestCrate(file, dirs) {
  let best = null;
  for (const dir of dirs) {
    const inside = dir === '.' || file === dir || file.startsWith(`${dir}/`);
    if (inside && (best === null || dir.length > best.length)) {
      best = dir;
    }
  }
  return best;
}

export function sampleFromGlob(glob) {
  return glob
    .replace(/\*\*\//g, 'd/')
    .replace(/\*\*/g, 'd')
    .replace(/[*?]/g, 'x');
}

// Literal (non-negated) entries of the `paths:` lists of one workflow file.
export function parseWorkflowPaths(text) {
  const globs = [];
  let inPaths = false;
  let keyIndent = -1;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, '');
    const key = line.match(/^(\s*)paths:$/);
    if (key) {
      inPaths = true;
      keyIndent = key[1].length;
      continue;
    }
    if (!inPaths) {
      continue;
    }
    if (line.trim() === '') {
      continue;
    }
    const item = line.match(/^(\s*)-\s*"?([^"]+?)"?$/);
    if (item && item[1].length > keyIndent) {
      globs.push(item[2]);
      continue;
    }
    inPaths = false;
  }
  return [...new Set(globs.filter((glob) => !glob.startsWith('!')))];
}

// Selects gates for the changed files. Returns the gates in map order (quick first) with the
// reasons (file and rule or crate), the files that have no code gate (only general rules such as
// "git diff --check" apply to them, or their crate has an empty gate list), the subset of those that
// are code files (by extension; documentation is not counted) and notes.
// Rules marked "ogolna" (general) add a gate but do not count as a code gate for a file.
const CODE_EXTENSIONS = /\.(rs|toml|lock|mjs|cjs|js|ts|tsx|jsx|json|ya?ml|sh|ps1|wgsl)$/i;

export function planGates(files, map, graph) {
  const byGate = new Map();
  const coded = new Set();
  const notes = [];
  const add = (gate, reason) => {
    if (!byGate.has(gate)) {
      byGate.set(gate, []);
    }
    byGate.get(gate).push(reason);
  };
  for (const file of files) {
    for (const rule of map.reguly) {
      if (matchesAny(file, rule.wzorce)) {
        for (const gate of rule.bramki) {
          add(gate, `${file}: ${rule.opis}`);
        }
        if (rule.ogolna !== true && rule.bramki.length > 0) {
          coded.add(file);
        }
      }
    }
    if (matchesAny(file, map.pozaCrate ?? [])) {
      continue;
    }
    const crate = nearestCrate(file, graph.dirs);
    if (crate === null) {
      continue;
    }
    for (const dir of [crate, ...dependentClosure(crate, graph.dependents)]) {
      if (!map.crate[dir]) {
        notes.push(`crate ${dir} nie ma wpisu w mapie (dodaj go do sekcji crate)`);
      } else if ((map.crate[dir].bramki ?? []).length === 0) {
        // Reported for the owner of the file and for every dependent crate: the change reaches a
        // dependent through its Cargo.toml path= and it has no code gate to catch the breakage.
        const via = dir === crate ? '' : ` (zalezy od ${crate})`;
        notes.push(`crate ${dir}${via} bez bramki kodowej: ${map.crate[dir].powod ?? 'brak powodu w mapie'}`);
      }
      const why = dir === crate
        ? `${file}: plik w crate ${dir}`
        : `${file}: crate ${dir} zalezy od ${crate} (Cargo.toml path=)`;
      for (const gate of map.crate[dir]?.bramki ?? []) {
        add(gate, why);
        coded.add(file);
      }
    }
  }
  const known = Object.keys(map.bramki);
  const selected = known.filter((name) => byGate.has(name));
  const ordered = [...selected.filter((n) => map.bramki[n].szybka), ...selected.filter((n) => !map.bramki[n].szybka)];
  const gates = ordered.map((name) => ({ nazwa: name, ...map.bramki[name], powody: byGate.get(name) }));
  const bezBramki = files.filter((file) => !coded.has(file));
  const codeWithoutGate = bezBramki.filter((file) => CODE_EXTENSIONS.test(file));
  return { gates, bezBramki, codeWithoutGate, notes: [...new Set(notes)] };
}

// Every gate of the map, quick gates first, in map order (--wszystkie). The file rules are not used:
// the list is the whole map, so a gate that the changed files do not select still runs.
export function selectAllGates(map) {
  const known = Object.keys(map.bramki);
  const gates = known.map((name) => ({ nazwa: name, ...map.bramki[name], powody: ['--wszystkie: cala mapa'] }));
  return [...gates.filter((g) => g.szybka), ...gates.filter((g) => !g.szybka)];
}

// Workflow parts that run only in CI are listed with NOT RUN status (K5), so the plan never hides them.
// A workflow is relevant when one of its paths matches a changed file and it has a CI-only reason
// (`tylkoCI`), or when a changed file matches one of its excepted paths (`wyjatki.sciezki`).
// Pure: the paths of each workflow are passed in as a map (file name -> globs).
export function planCiOnly(files, map, workflowPaths) {
  const entries = [];
  for (const [name, entry] of Object.entries(map.workflowy ?? {})) {
    const globs = workflowPaths.get(name) ?? [];
    const excepted = entry.wyjatki?.sciezki ?? [];
    const pliki = files.filter((file) => (entry.tylkoCI && matchesAny(file, globs)) || matchesAny(file, excepted));
    if (pliki.length > 0) {
      entries.push({ workflow: name, powod: entry.tylkoCI ?? entry.wyjatki?.powod ?? 'brak powodu w mapie', pliki });
    }
  }
  return entries;
}

export function loadWorkflowPaths(root) {
  const dir = path.join(root, '.github', 'workflows');
  const paths = new Map();
  if (!existsSync(dir)) {
    return paths;
  }
  for (const name of readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).sort()) {
    paths.set(name, parseWorkflowPaths(readFileSync(path.join(dir, name), 'utf8')));
  }
  return paths;
}

// Pure summary of the run. Never claims a full green unless nothing was skipped or left out.
// `gaps` (optional): codeWithoutGate = code files without a code gate, notes = map notes from the plan.
// Either one blocks the words "wszystkie wybrane bramki zielone"; the exit code is not changed by them.
export function summarize(results, gaps = {}) {
  const of = (status) => results.filter((r) => r.status === status);
  const red = of('CZERWONA');
  const green = of('ZIELONA');
  const unchecked = of('NIE SPRAWDZONO');
  const notRun = of('NIE URUCHOMIONO');
  const skipped = of('POMINIETE');
  const noCodeGate = gaps.codeWithoutGate ?? [];
  const notes = gaps.notes ?? [];
  const hasGap = noCodeGate.length > 0 || notes.length > 0;
  const lines = [];
  const names = (list) => list.map((r) => (r.powod ? `${r.nazwa} (${r.powod})` : r.nazwa)).join(', ') || '-';
  lines.push(`Zielone: ${names(green)}`);
  lines.push(`Czerwone: ${names(red)}`);
  lines.push(`Nie sprawdzono: ${names(unchecked)}`);
  // In --wszystkie the long gates run (or are POMINIETE), so NIE URUCHOMIONO holds only CI-only entries.
  lines.push(gaps.wszystkie
    ? `Nie uruchomiono (tylko CI; zrobi CI): ${names(notRun)}`
    : `Nie uruchomiono (dlugie i tylko CI; zrobi CI, --pelne uruchamia dlugie): ${names(notRun)}`);
  lines.push(`Pominiete jawnie (--bez-dlugich): ${names(skipped)}`);
  // Per gate: status and wall time (real, seconds); "-" when the gate did not run.
  lines.push('Bramki (status, real):');
  for (const r of results) {
    const time = r.real > 0 ? `${r.real.toFixed(1)} s` : '-';
    lines.push(`  [${r.status}] ${r.nazwa}  real ${time}`);
  }
  if (noCodeGate.length > 0) {
    lines.push(`bez bramki kodowej: ${noCodeGate.length} (patrz plan)`);
  }
  if (notes.length > 0) {
    lines.push(`uwagi mapy: ${notes.length} (patrz plan)`);
  }
  let exitCode = 0;
  if (red.length > 0) {
    exitCode = 1;
    lines.push('WYNIK: CZERWONA - nie pushowac, popraw i uruchom ponownie.');
  } else if (unchecked.length > 0) {
    exitCode = 2;
    lines.push('WYNIK: NIEPELNY - czesc bramek nie zostala sprawdzona (patrz wyzej); nie traktowac jako zielone.');
  } else if (skipped.length > 0) {
    // An explicit skip (--bez-dlugich) is visible and never green, even when every other gate passed.
    exitCode = 2;
    lines.push('WYNIK: NIEPELNY - dlugie bramki POMINIETE jawnie (--bez-dlugich); to nie jest pelny zielony wynik.');
  } else if (notRun.length > 0 && green.length === 0) {
    lines.push('WYNIK: nic nie zostalo uruchomione lokalnie (wybrane bramki sa dlugie albo tylko CI); nie traktowac jako zielone.');
  } else if (notRun.length > 0 && gaps.wszystkie) {
    // --wszystkie ran every gate of the map (long ones included); only the CI-only entries were not run here.
    lines.push('WYNIK: wszystkie bramki z mapy uruchomione zielone; wpisy tylko-CI NIE URUCHOMIONO (zrobi CI). To nie jest zielony zestaw pelny.');
  } else if (notRun.length > 0) {
    lines.push('WYNIK: szybkie bramki zielone; dlugie i tylko-CI bramki NIE URUCHOMIONO (zrobi CI). To nie jest zielony zestaw pelny.');
  } else if (results.length === 0 && gaps.wszystkie) {
    // --wszystkie promises to run every gate of the map; an empty run is "nieuruchomienie" (K2), never green.
    exitCode = 2;
    lines.push('WYNIK: --wszystkie nie uruchomilo zadnej bramki (pusta mapa); nie traktowac jako zielone.');
  } else if (results.length === 0) {
    lines.push('WYNIK: brak bramek dla tych zmian.');
  } else if (hasGap) {
    lines.push('WYNIK: uruchomione bramki zielone, ale czesc zmian nie ma bramki kodowej albo mapa zglasza uwagi (patrz plan); to nie jest pelny zielony wynik.');
  } else {
    lines.push('WYNIK: wszystkie wybrane bramki zielone.');
  }
  return { lines, exitCode };
}

function gitRaw(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
}

function gitLine(args, cwd) {
  return gitRaw(args, cwd).replace(/\r?\n$/, '');
}

export function resolveBase(root, ref) {
  const target = ref ?? DEFAULT_BASE_REF;
  try {
    return gitLine(['merge-base', 'HEAD', target], root);
  } catch {
    if (ref === null) {
      throw new UsageError(`brak ${DEFAULT_BASE_REF} - wykonaj: git fetch origin rust-port-wip/civ3-claude-20261220`);
    }
    throw new UsageError(`nie znaleziono wspolnej bazy dla HEAD i ${target}`);
  }
}

export function changedFiles(root, baseSha) {
  // --no-renames: with rename detection (the git default) a moved file shows only its new path,
  // so the crate it left would not be planned.
  const tracked = gitRaw(['diff', '--name-only', '--no-renames', '-z', baseSha], root).split('\0').filter(Boolean);
  const untracked = gitRaw(['ls-files', '--others', '--exclude-standard', '-z'], root).split('\0').filter(Boolean);
  return {
    files: [...new Set([...tracked, ...untracked])].sort(),
    untrackedCount: new Set(untracked).size,
  };
}

// Cargo.toml files of the repo (tracked or new, not gra/), keyed by their posix directory.
export function loadCrateTexts(root) {
  const texts = new Map();
  const names = gitRaw(['ls-files', '--cached', '--others', '--exclude-standard', '-z'], root)
    .split('\0')
    .filter((f) => (f === 'Cargo.toml' || f.endsWith('/Cargo.toml')) && !f.startsWith('gra/'));
  for (const name of names) {
    const abs = path.join(root, name);
    if (existsSync(abs)) {
      texts.set(path.posix.dirname(name), readFileSync(abs, 'utf8'));
    }
  }
  return texts;
}

export function missingTools(names) {
  return names.filter((name) => {
    const probe = spawnSync(name, ['--version'], { stdio: 'ignore' });
    return probe.error !== undefined && probe.error.code === 'ENOENT';
  });
}

// Runs argv and measures wall time and CPU time (user, sys) through bash `time -p` on POSIX.
export function runTimed(argv, { cwd, env }) {
  const posix = process.platform !== 'win32';
  const result = posix
    ? spawnSync('bash', ['-c', 'time -p "$@"', 'bash', ...argv], { cwd, env, encoding: 'utf8', maxBuffer: 1 << 28 })
    : spawnSync(argv[0], argv.slice(1), { cwd, env, encoding: 'utf8', maxBuffer: 1 << 28 });
  const stdout = result.stdout ?? '';
  const stderr = result.stderr ?? '';
  const timing = posix ? stderr.match(/^real\s+([\d.]+)\nuser\s+([\d.]+)\nsys\s+([\d.]+)\s*$/m) : null;
  const output = (stdout + stderr).replace(/^real\s+[\d.]+\nuser\s+[\d.]+\nsys\s+[\d.]+\s*$/m, '');
  return {
    code: result.error ? 127 : (result.status ?? 1),
    error: result.error,
    output,
    real: timing ? Number(timing[1]) : 0,
    user: timing ? Number(timing[2]) : 0,
    sys: timing ? Number(timing[3]) : 0,
  };
}

function tail(text, lines) {
  return text.split(/\r?\n/).slice(-lines).join('\n');
}

// The last line of the output that matches the pattern, trimmed; null when none does.
export function lastLineMatching(text, pattern) {
  const matching = text.split(/\r?\n/).filter((line) => pattern.test(line));
  return matching.length > 0 ? matching[matching.length - 1].trim() : null;
}

export function lastNonEmptyLine(text) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  return lines.length > 0 ? lines[lines.length - 1].trim() : 'brak wyjscia';
}

// Private Cargo target directory for one run. With --cel-cargo the given directory is used and kept;
// otherwise a temporary directory is created on first use and removed by cleanup(). Only the
// directory this run created is registered with the tracker, so cleanup() never touches others.
export function cargoTargetProvider(celCargo, makeTemp = null, tracker = createRunTracker()) {
  const createTemp = makeTemp ?? (() => tracker.mkTemp('bramki-cargo-'));
  let dir = null;
  let own = false;
  return {
    get() {
      if (dir === null) {
        own = celCargo === null;
        dir = own ? tracker.adopt(createTemp()) : celCargo;
      }
      return dir;
    },
    cleanup() {
      if (own && dir !== null) {
        tracker.cleanup();
      }
      own = false;
      dir = null;
    },
  };
}

// Commits the gate needs (e.g. the web pins of frontend-v2.yml) that are absent from the local object
// database. Only checked, never fetched: the reason and the fetch command are reported instead.
export function missingGitObjects(root, shas) {
  return shas.filter((sha) => spawnSync('git', ['cat-file', '-e', `${sha}^{commit}`], { cwd: root, stdio: 'ignore' }).status !== 0);
}

// ctx: { root, baseSha, cargoTarget(): string }. Returns the gate result.
// A gate with missing inputs is NOT CHECKED with a hint on what to run, never green. The hint has two
// sources: gate.podpowiedz (the inputs of the gate, e.g. node_modules) and gate.podpowiedziNarzedzi
// (one entry per tool, shown only for a tool that is really missing). A gate whose tools are present
// gets no tool hint at all.
export function runGate(gate, ctx) {
  const missingPins = missingGitObjects(ctx.root, gate.wymagaObiektowGit ?? []);
  const narzedzia = missingTools(gate.narzedzia ?? []);
  const missing = [
    ...narzedzia.map((t) => `brak narzedzia ${t}`),
    ...(gate.wymagaSciezek ?? []).filter((p) => !existsSync(path.join(ctx.root, p))).map((p) => `brak ${p}`),
    ...(missingPins.length > 0
      ? [`brak obiektow commitow: ${missingPins.map((sha) => sha.slice(0, 9)).join(', ')} (git fetch --no-tags --depth=1 origin <pelny sha>)`]
      : []),
  ];
  if (missing.length > 0) {
    const hints = [
      ...(gate.podpowiedz ? [gate.podpowiedz] : []),
      ...narzedzia.filter((t) => gate.podpowiedziNarzedzi?.[t]).map((t) => `${t}: ${gate.podpowiedziNarzedzi[t]}`),
    ];
    const hint = hints.length > 0 ? `; co uruchomic: ${hints.join('; ')}` : '';
    return { status: 'NIE SPRAWDZONO', powod: `${missing.join(', ')}${hint}`, real: 0, user: 0, sys: 0 };
  }
  const cwd = path.join(ctx.root, gate.katalog ?? '.');
  const env = gate.cargo
    ? {
        ...process.env,
        CARGO_INCREMENTAL: '0',
        CARGO_PROFILE_DEV_DEBUG: '0',
        CARGO_PROFILE_TEST_DEBUG: '0',
        CARGO_TARGET_DIR: ctx.cargoTarget(),
      }
    : process.env;
  const total = { real: 0, user: 0, sys: 0 };
  const notes = [];
  for (const polecenie of gate.polecenia) {
    const argv = polecenie.map((arg) => arg.replaceAll('{BAZA}', ctx.baseSha));
    const run = runTimed(argv, { cwd, env });
    // A green gate can say what its green does not cover (e.g. a local browser that differs from CI):
    // such lines are passed on as the note of the result, so the summary shows them.
    for (const line of run.output.split(/\r?\n/)) {
      if (line.startsWith(GATE_NOTE)) {
        notes.push(line.slice(GATE_NOTE.length).trim());
      }
    }
    total.real += run.real;
    total.user += run.user;
    total.sys += run.sys;
    if (run.error) {
      return { status: 'NIE SPRAWDZONO', powod: `nie uruchomiono ${argv[0]} (${run.error.code})`, ...total };
    }
    // Exit 127 is either the shell's "command not found" (the program is missing) or a program run
    // inside the command (e.g. a tool called by an npm script) that exited 127. Both leave the gate
    // NOT CHECKED; only the message differs, so the reader knows where to look.
    if (run.code === 127) {
      const missing = missingTools([argv[0]]).length > 0;
      const powod = missing
        ? `brak polecenia ${argv[0]} (kod 127)`
        : `kod 127 od programu uruchomionego przez ${argv[0]} (program istnieje; sprawdz wynik recznie)`;
      return { status: 'NIE SPRAWDZONO', powod, ...total };
    }
    // A gate may declare the exit code that means "the check did not finish" (kodNieSprawdzono):
    // a failure of the clone or of git, not a defect in the code. It is NOT CHECKED with the reason
    // and the hint, never red.
    if (gate.kodNieSprawdzono !== undefined && run.code === gate.kodNieSprawdzono) {
      const reason = lastLineMatching(run.output, /^(error: |nie sprawdzono: )/) ?? lastNonEmptyLine(run.output);
      // A program that already names what to run (its own "co uruchomic:") is not given a second one.
      const hint = gate.podpowiedz && !reason.includes('co uruchomic:') ? `; co uruchomic: ${gate.podpowiedz}` : '';
      return { status: 'NIE SPRAWDZONO', powod: `${reason}${hint}`, ...total };
    }
    if (run.code !== 0) {
      return {
        status: 'CZERWONA',
        polecenie: argv.join(' '),
        kod: run.code,
        ogon: tail(run.output, OUTPUT_TAIL_LINES),
        ...total,
      };
    }
  }
  return { status: 'ZIELONA', ...total, ...(notes.length > 0 ? { powod: `uwaga: ${notes.join('; ')}` } : {}) };
}

function describeCpu() {
  const [load1] = os.loadavg();
  return `rdzenie ${os.cpus().length}, obciazenie 1 min ${load1.toFixed(2)}`;
}

function formatFiles(files) {
  const shown = files.slice(0, MAX_LISTED_FILES).map((f) => `  ${f}`);
  if (files.length > MAX_LISTED_FILES) {
    shown.push(`  ... i ${files.length - MAX_LISTED_FILES} wiecej`);
  }
  return shown;
}

export function parseArgs(argv) {
  const opts = { ref: null, plan: false, pelne: false, wszystkie: false, bezDlugich: false, celCargo: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--plan') {
      opts.plan = true;
    } else if (arg === '--pelne') {
      opts.pelne = true;
    } else if (arg === '--wszystkie') {
      opts.wszystkie = true;
    } else if (arg === '--bez-dlugich') {
      opts.bezDlugich = true;
    } else if (arg === '--base' || arg === '--cel-cargo') {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) {
        throw new UsageError(`${arg} wymaga wartosci`);
      }
      i += 1;
      if (arg === '--base') {
        opts.ref = value;
      } else {
        opts.celCargo = path.resolve(value);
      }
    } else {
      throw new UsageError(`nieznana opcja: ${arg}`);
    }
  }
  if (opts.bezDlugich && !opts.wszystkie) {
    throw new UsageError('--bez-dlugich wymaga --wszystkie');
  }
  if (opts.bezDlugich && opts.pelne) {
    throw new UsageError('--bez-dlugich i --pelne wykluczaja sie');
  }
  return opts;
}

// Which gates run and which are left out, and with which status: pure, from the options and the gate lists.
// chosen: the gates of the run (plan or whole map, quick first); fast / long: its quick and long parts.
export function runSets(opts, { chosen, fast, long }) {
  if (opts.wszystkie) {
    return opts.bezDlugich
      ? { toRun: fast, toSkip: long, skipStatus: 'POMINIETE' }
      : { toRun: chosen, toSkip: [], skipStatus: 'NIE URUCHOMIONO' };
  }
  if (opts.pelne) {
    return { toRun: chosen, toSkip: [], skipStatus: 'NIE URUCHOMIONO' };
  }
  return { toRun: fast, toSkip: long, skipStatus: 'NIE URUCHOMIONO' };
}

export function main(argv) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    process.stderr.write(`${err.message}\n`);
    return 2;
  }
  let root;
  let baseSha;
  try {
    root = gitLine(['rev-parse', '--show-toplevel'], process.cwd());
    baseSha = resolveBase(root, opts.ref);
  } catch (err) {
    process.stderr.write(`${err instanceof UsageError ? err.message : `blad git: ${err.message}`}\n`);
    return 2;
  }
  const map = loadMap();
  const graph = buildGraph(loadCrateTexts(root));
  const { files, untrackedCount } = changedFiles(root, baseSha);
  const plan = planGates(files, map, graph);
  const ciOnly = planCiOnly(files, map, loadWorkflowPaths(root));
  // --wszystkie replaces the file-selected gates by every gate of the map; the changed files stay informational.
  const chosen = opts.wszystkie ? selectAllGates(map) : plan.gates;
  const selectedFast = chosen.filter((g) => g.szybka);
  const selectedLong = chosen.filter((g) => !g.szybka);

  const out = [];
  out.push('PLAN bramek przed pushem');
  out.push(`baza: ${baseSha.slice(0, 9)} (${opts.ref ?? DEFAULT_BASE_REF}); ${describeCpu()}`);
  out.push(`zmienione pliki: ${files.length} (w tym niezacommitowane lub nowe: ${untrackedCount})`);
  if (opts.wszystkie) {
    out.push(`tryb --wszystkie: ${chosen.length} bramek z calej mapy (nie tylko wybranych przez pliki)${opts.bezDlugich ? '; --bez-dlugich: dlugie POMINIETE' : ''}`);
  }
  out.push(...formatFiles(files));
  out.push('Szybkie bramki:');
  if (selectedFast.length === 0) {
    out.push('  (brak)');
  }
  for (const gate of selectedFast) {
    out.push(`  - ${gate.nazwa}  katalog: ${gate.katalog ?? '.'}`);
    out.push(`    polecenie: ${gate.polecenia.map((p) => p.join(' ')).join(' && ').replaceAll('{BAZA}', baseSha.slice(0, 9))}`);
    out.push(`    powod: ${gate.powody.slice(0, MAX_LISTED_REASONS).join('; ')}${gate.powody.length > MAX_LISTED_REASONS ? ` (+${gate.powody.length - MAX_LISTED_REASONS})` : ''}`);
  }
  out.push('Dlugie bramki:');
  if (selectedLong.length === 0) {
    out.push('  (brak)');
  }
  for (const gate of selectedLong) {
    const state = opts.wszystkie
      ? (opts.bezDlugich ? 'POMINIETE (--bez-dlugich)' : 'uruchomi (--wszystkie)')
      : opts.pelne ? 'uruchomi --pelne' : 'NIE URUCHOMIONO (dluga; zrobi CI albo --pelne)';
    out.push(`  - ${gate.nazwa}  katalog: ${gate.katalog ?? '.'}  status: ${state}`);
    out.push(`    powod: ${gate.powody.slice(0, MAX_LISTED_REASONS).join('; ')}`);
  }
  out.push('Tylko CI (NIE URUCHOMIONO; te czesci sprawdza CI, lokalnie ich nie da sie uruchomic):');
  if (ciOnly.length === 0) {
    out.push('  (brak)');
  }
  for (const entry of ciOnly) {
    const more = entry.pliki.length > MAX_LISTED_REASONS ? ` (+${entry.pliki.length - MAX_LISTED_REASONS})` : '';
    out.push(`  - ${entry.workflow}  status: NIE URUCHOMIONO (tylko CI)`);
    out.push(`    powod: ${entry.powod}`);
    out.push(`    pliki: ${entry.pliki.slice(0, MAX_LISTED_REASONS).join(', ')}${more}`);
  }
  if (plan.bezBramki.length > 0) {
    out.push('Bez bramki (sprawdz recznie, jesli to kod):');
    out.push(...plan.bezBramki.slice(0, MAX_LISTED_FILES).map((f) => `  ${f}`));
  }
  for (const note of plan.notes) {
    out.push(`UWAGA: ${note}`);
  }
  if (opts.plan) {
    out.push('(--plan: nic nie uruchomiono)');
    process.stdout.write(`${out.join('\n')}\n`);
    return 0;
  }
  process.stdout.write(`${out.join('\n')}\n`);

  const { toRun, toSkip, skipStatus } = runSets(opts, { chosen, fast: selectedFast, long: selectedLong });
  const skipPowod = opts.bezDlugich ? 'flaga --bez-dlugich' : undefined;
  const cargo = cargoTargetProvider(opts.celCargo);
  const ctx = { root, baseSha, cargoTarget: () => cargo.get() };
  const results = [];
  const uninstallAbort = installAbortCleanup(cargo);
  try {
    for (const gate of toRun) {
      process.stdout.write(`== ${gate.nazwa}\n`);
      const result = runGate(gate, ctx);
      results.push({ nazwa: gate.nazwa, ...result });
      const cpu = result.real || result.user
        ? `  czas: real ${result.real.toFixed(1)} s, user ${result.user.toFixed(1)} s, sys ${result.sys.toFixed(1)} s (${describeCpu()})`
        : '';
      process.stdout.write(`[${result.status}] ${gate.nazwa}${cpu}${result.powod ? `  powod: ${result.powod}` : ''}\n`);
      if (result.status === 'CZERWONA') {
        process.stdout.write(`  polecenie: ${result.polecenie}  kod: ${result.kod}\n${result.ogon}\n`);
      }
    }
  } finally {
    cargo.cleanup();
    uninstallAbort();
  }
  for (const gate of toSkip) {
    results.push({ nazwa: gate.nazwa, status: skipStatus, ...(skipPowod ? { powod: skipPowod } : {}) });
  }
  for (const entry of ciOnly) {
    results.push({ nazwa: `${entry.workflow} (tylko CI)`, status: 'NIE URUCHOMIONO', powod: entry.powod });
  }
  const summary = summarize(results, { codeWithoutGate: plan.codeWithoutGate, notes: plan.notes, wszystkie: opts.wszystkie });
  process.stdout.write(`${summary.lines.join('\n')}\n`);
  return summary.exitCode;
}

const isMain = process.argv[1] !== undefined && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  process.exitCode = main(process.argv.slice(2));
}
