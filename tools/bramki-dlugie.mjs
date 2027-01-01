#!/usr/bin/env node
// Runner for the LONG gates of tools/bramki-przed-push.map.json (R-CLAUDE-D5-BRAMKI-DLUGIE-SKRYPT-20261231).
//
// One command runs every long gate (szybka: false) or only the groups chosen with --tylko, prints the
// wall time (real) and CPU time (user, sys) of each gate, and exits with a code that a script can use.
// It reuses the gate definitions and the runner of tools/bramki-przed-push.mjs (runGate), so a gate
// is defined once. Quick gates are not run here; use tools/bramki-przed-push.mjs for those.
//
// Usage:  node tools/bramki-dlugie.mjs [--lista] [--tylko <prefiks>[,<prefiks>...]] [--bramka <nazwa>] [--cel-cargo <dir>]
//   --lista               list the selected long gates (name, directory, command, description) and run nothing
//   --tylko <prefiksy>    only gates whose name starts with one of the prefixes, e.g. client,bridge,frontend
//   --bramka <nazwa>      only the gate with this exact name (repeatable; combines with --tylko by union)
//   --cel-cargo <dir>     CARGO_TARGET_DIR for cargo gates (kept after the run); default: a temporary
//                         directory that is removed at the end
//   --pomoc, -h           print this usage and exit 0
// Exit codes: 0 every selected gate green; 1 at least one gate red; 2 a gate was not checked (missing
// tool or input), nothing selected, or a usage error. Exit 2 is never green.
// Tests: node --test tools/bramki-dlugie.test.mjs
// The script never pushes, merges or deploys anything, and it never writes to gra/.

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { cargoTargetProvider, loadMap, runGate, MAP_PATH } from './bramki-przed-push.mjs';
import { installAbortCleanup } from './sprzatanie-biegu.mjs';

export const USAGE = `Uzycie: node tools/bramki-dlugie.mjs [--lista] [--tylko <prefiks>[,<prefiks>...]] [--bramka <nazwa>] [--cel-cargo <dir>]
  --lista             wypisz wybrane dlugie bramki i nic nie uruchamiaj
  --tylko <prefiksy>  tylko bramki, ktorych nazwa zaczyna sie od prefiksu (np. client,bridge,frontend)
  --bramka <nazwa>    dokladna nazwa bramki (mozna powtorzyc; sumuje sie z --tylko)
  --cel-cargo <dir>   CARGO_TARGET_DIR dla bramek cargo (zostaje po biegu); domyslnie katalog tymczasowy
  --pomoc, -h         ten opis
Kody wyjscia: 0 wszystkie wybrane zielone; 1 czerwona; 2 nie sprawdzono, nic nie wybrano albo blad uzycia.
Szybkie bramki nie sa tu uruchamiane (do tego tools/bramki-przed-push.mjs).`;

export class UsageError extends Error {}

// Long gates of the map in map order, optionally narrowed by name prefixes and exact names.
// A gate selected by name is taken even when its name matches no prefix; an unknown name is a usage error.
export function selectLongGates(map, { prefiksy = [], nazwy = [] } = {}) {
  const known = Object.keys(map.bramki);
  for (const nazwa of nazwy) {
    if (!known.includes(nazwa)) {
      throw new UsageError(`nieznana bramka: ${nazwa}`);
    }
  }
  const dlugie = known.filter((name) => map.bramki[name].szybka !== true);
  const wybrane = dlugie.filter((name) =>
    (prefiksy.length === 0 && nazwy.length === 0)
    || prefiksy.some((p) => name.startsWith(p))
    || nazwy.includes(name));
  return wybrane.map((name) => ({ nazwa: name, ...map.bramki[name] }));
}

export function parseArgs(argv) {
  const opts = { lista: false, prefiksy: [], nazwy: [], celCargo: null, pomoc: false };
  const value = (arg, i) => {
    const v = argv[i + 1];
    if (v === undefined || v.startsWith('--')) {
      throw new UsageError(`${arg} wymaga wartosci`);
    }
    return v;
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--lista') {
      opts.lista = true;
    } else if (arg === '--pomoc' || arg === '-h') {
      opts.pomoc = true;
    } else if (arg === '--tylko') {
      const prefiksy = value(arg, i).split(',').filter(Boolean);
      if (prefiksy.length === 0) {
        // Without this check an empty list would select every long gate (no filter at all).
        throw new UsageError(`${arg} wymaga co najmniej jednego prefiksu`);
      }
      opts.prefiksy.push(...prefiksy);
      i += 1;
    } else if (arg === '--bramka') {
      opts.nazwy.push(value(arg, i));
      i += 1;
    } else if (arg === '--cel-cargo') {
      opts.celCargo = path.resolve(value(arg, i));
      i += 1;
    } else {
      throw new UsageError(`nieznana opcja: ${arg}`);
    }
  }
  return opts;
}

export function formatList(gates) {
  const lines = [`Dlugie bramki (${gates.length}):`];
  for (const gate of gates) {
    lines.push(`  - ${gate.nazwa}  katalog: ${gate.katalog ?? '.'}${gate.cargo ? '  cargo' : ''}`);
    lines.push(`    polecenie: ${gate.polecenia.map((p) => p.join(' ')).join(' && ')}`);
    lines.push(`    opis: ${gate.opis}`);
  }
  return lines;
}

const fmt = (sec) => `${sec.toFixed(1)} s`;

// Exit code and summary lines for finished results: { nazwa, status, real, user, sys }.
// 0 only when every gate is ZIELONA and there is at least one result.
export function summarizeRun(results) {
  const of = (status) => results.filter((r) => r.status === status).map((r) => r.nazwa);
  const red = of('CZERWONA');
  const unchecked = of('NIE SPRAWDZONO');
  const green = of('ZIELONA');
  const real = results.reduce((sum, r) => sum + (r.real ?? 0), 0);
  const lines = [
    `Lacznie real: ${fmt(real)}`,
    `Zielone: ${green.join(', ') || '-'}`,
    `Czerwone: ${red.join(', ') || '-'}`,
    `Nie sprawdzono: ${unchecked.join(', ') || '-'}`,
  ];
  let exitCode = 0;
  if (results.length === 0) {
    exitCode = 2;
    lines.push('WYNIK: nic nie wybrano; nie traktowac jako zielone.');
  } else if (red.length > 0) {
    exitCode = 1;
    lines.push('WYNIK: CZERWONA - popraw i uruchom ponownie.');
  } else if (unchecked.length > 0) {
    exitCode = 2;
    lines.push('WYNIK: NIEPELNY - czesc bramek nie zostala sprawdzona; nie traktowac jako zielone.');
  } else {
    lines.push('WYNIK: wszystkie wybrane dlugie bramki zielone.');
  }
  return { lines, exitCode };
}

// Runs the selected gates. ctx: { root, baseSha, cargoTarget() } as for runGate; gates: from selectLongGates.
// Each gate prints its status with real, user and sys time; the run returns the summary and exit code.
export function runLongGates(gates, ctx, write = (s) => process.stdout.write(s)) {
  const results = [];
  for (const gate of gates) {
    write(`== ${gate.nazwa}\n`);
    const result = runGate(gate, ctx);
    results.push({ nazwa: gate.nazwa, ...result });
    const czas = `  czas: real ${fmt(result.real ?? 0)}, user ${fmt(result.user ?? 0)}, sys ${fmt(result.sys ?? 0)}`;
    write(`[${result.status}] ${gate.nazwa}${czas}${result.powod ? `  powod: ${result.powod}` : ''}\n`);
    if (result.status === 'CZERWONA') {
      write(`  polecenie: ${result.polecenie}  kod: ${result.kod}\n${result.ogon}\n`);
    }
  }
  return summarizeRun(results);
}

export function main(argv, { map = loadMap(MAP_PATH), root = process.cwd(), baseSha = 'HEAD' } = {}) {
  let opts;
  let gates;
  try {
    opts = parseArgs(argv);
    if (opts.pomoc) {
      process.stdout.write(`${USAGE}\n`);
      return 0;
    }
    gates = selectLongGates(map, { prefiksy: opts.prefiksy, nazwy: opts.nazwy });
  } catch (err) {
    process.stderr.write(`${err instanceof UsageError ? err.message : `blad: ${err.message}`}\n${USAGE}\n`);
    return 2;
  }
  if (gates.length === 0) {
    process.stderr.write(`nic nie wybrano (prefiksy: ${opts.prefiksy.join(',') || '-'}, bramki: ${opts.nazwy.join(',') || '-'})\n`);
    return 2;
  }
  if (opts.lista) {
    process.stdout.write(`${formatList(gates).join('\n')}\n`);
    return 0;
  }
  const cargo = cargoTargetProvider(opts.celCargo);
  const ctx = { root, baseSha, cargoTarget: () => cargo.get() };
  const started = Date.now();
  const uninstallAbort = installAbortCleanup(cargo);
  let summary;
  try {
    summary = runLongGates(gates, ctx);
  } finally {
    cargo.cleanup();
    uninstallAbort();
  }
  process.stdout.write(`Czas calego biegu (zegar): ${fmt((Date.now() - started) / 1000)}\n`);
  process.stdout.write(`${summary.lines.join('\n')}\n`);
  return summary.exitCode;
}

const isMain = process.argv[1] !== undefined && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  // Root and base come from git; a run outside a repository is a git error, reported as exit 2.
  try {
    const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
    const baseSha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    process.exitCode = main(process.argv.slice(2), { root, baseSha });
  } catch (err) {
    process.stderr.write(`blad git: ${err.message}\n`);
    process.exitCode = 2;
  }
}
