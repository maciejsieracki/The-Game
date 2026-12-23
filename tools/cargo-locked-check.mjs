#!/usr/bin/env node
// Strażnik `--locked` dla CI (temat R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223).
//
// Dwa sprawdzenia, bez zależności spoza Node i Cargo:
//  1. Każda komenda `cargo` w .github/workflows/*.yml(aml), która rozwiązuje
//     zależności, musi mieć `--locked` (lub `--frozen`, który go implikuje).
//     - zwykłe `cargo <podkomenda>`: `--locked` PRZED pierwszym `--`
//       (po `--` cargo go nie widzi: idzie do testów/clippy/binarki);
//     - `cargo tauri <podkomenda>`: argumenty dla cargo idą PO pierwszym `--`
//       (tauri-cli 2.11.5: src/build.rs `options.args`, src/interface/rust/desktop.rs
//       `build_cmd.args(&options.args)`), więc `--locked` musi stać po `--`.
//  2. Każdy śledzony Cargo.lock z sąsiednim Cargo.toml przechodzi
//     `cargo metadata --locked` (nieaktualny lockfile => kod != 0).
//
// Pomijane celowo: `cargo fmt` (nie rozwiązuje zależności), `cargo --version`.
//
// Użycie:  node tools/cargo-locked-check.mjs            (kod 0 = czysto, 1 = naruszenia)
// Testy:   node --test tools/cargo-locked-check.test.mjs

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Podkomendy cargo, które rozwiązują zależności i wymagają --locked.
export const RESOLVING = new Set([
  'build', 'check', 'clippy', 'test', 'bench', 'run', 'doc', 'install',
  'metadata', 'tree', 'fetch', 'package', 'publish', 'rustc', 'tauri',
]);

// Wyjątki: { file, line, reason }. `reason` jest obowiązkowy (walidacja niżej).
// Obecnie pusto: żadna komenda w repo nie jest zwolniona z --locked.
export const EXCEPTIONS = [];
for (const e of EXCEPTIONS) {
  if (!e.file || !e.reason || !String(e.reason).trim()) {
    throw new Error(`Wyjątek bez powodu: ${JSON.stringify(e)}`);
  }
}

const LOCKED_FLAGS = new Set(['--locked', '--frozen']);
const SHELL_PREFIX_WORDS = new Set(['if', 'then', 'do', 'else', 'elif', '!', '{', '(']);
// Globalne opcje cargo przed podkomendą, które przyjmują wartość w następnym tokenie.
const CARGO_VALUE_FLAGS = new Set(['-C', '-Z', '--color', '--config', '--explain']);
// Flagi, po których cargo tylko wypisuje informację (nie rozwiązuje zależności).
const CARGO_INFO_FLAGS = new Set(['--version', '-V', '--help', '-h']);
// Wrappery, które uruchamiają komendę podaną dalej: `timeout 600 cargo test`, `time cargo build`.
const WRAPPERS = new Set(['timeout', 'time', 'nice']);
const WRAPPER_VALUE_FLAGS = new Set(['-s', '-k', '-n', '--signal', '--kill-after', '--adjustment']);

// Wyciąga logiczne linie komend z `run:` (pojedyncze i bloki `|` / `>`).
// Zwraca [{ line, body }] — `line` to numer fizycznej linii, w której zaczyna się komenda.
export function logicalCommands(text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\s*)(- +)?run:\s*(.*)$/.exec(lines[i]);
    if (!m) continue;
    const keyCol = m[1].length + (m[2] ? m[2].length : 0);
    const rest = m[3].trim();
    const physical = [];
    if (rest === '' || /^[|>][-+0-9]*$/.test(rest)) {
      // Blok skalarny: kolejne linie wcięte głębiej niż klucz `run`.
      let j = i + 1;
      while (j < lines.length) {
        const l = lines[j];
        if (l.trim() === '') {
          physical.push({ n: j + 1, s: '' });
          j++;
          continue;
        }
        const ind = /^ */.exec(l)[0].length;
        if (ind <= keyCol) break;
        physical.push({ n: j + 1, s: l.slice(ind) });
        j++;
      }
      i = j - 1;
    } else {
      physical.push({ n: i + 1, s: rest });
    }

    // Usuń komentarze shellowe (`#` na początku słowa) i sklej kontynuacje `\`.
    let buf = null;
    let start = 0;
    for (const p of physical) {
      const s = p.s.replace(/(^|\s)#.*$/, '$1');
      if (buf === null) {
        buf = '';
        start = p.n;
      }
      if (/\\\s*$/.test(s)) {
        buf += s.replace(/\\\s*$/, ' ');
      } else {
        buf += s;
        out.push({ line: start, body: buf });
        buf = null;
      }
    }
    if (buf !== null) out.push({ line: start, body: buf });
  }
  return out;
}

// Zdejmuje wrappery (`timeout <czas>`, `time`, `nice`) z początku komendy.
function unwrap(toks) {
  while (toks.length && WRAPPERS.has(toks[0])) {
    toks = toks.slice(1);
    while (toks.length && (toks[0].startsWith('-') || /^[0-9.]+[smhd]?$/.test(toks[0]))) {
      toks = toks.slice(WRAPPER_VALUE_FLAGS.has(toks[0]) ? 2 : 1);
    }
  }
  return toks;
}

// Zwraca powód naruszenia dla jednego segmentu komendy albo null.
export function checkSegment(segment) {
  let toks = segment.trim().split(/\s+/).filter(Boolean);
  while (toks.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(toks[0]) || SHELL_PREFIX_WORDS.has(toks[0]))) {
    toks.shift();
  }
  toks = unwrap(toks);
  // Ścieżka do binarki: `/usr/bin/cargo build` => `cargo`.
  if (!toks.length || path.basename(toks[0]) !== 'cargo') return null;

  // Globalne opcje cargo przed podkomendą: `+toolchain`, `-v`, `--quiet`, `--color WHEN`, `-C DIR`.
  const rest = toks.slice(1);
  let i = 0;
  if (i < rest.length && rest[i].startsWith('+')) i++;
  while (i < rest.length && rest[i].startsWith('-')) {
    if (CARGO_INFO_FLAGS.has(rest[i])) return null; // `cargo --version` itd.
    i += CARGO_VALUE_FLAGS.has(rest[i]) ? 2 : 1;
  }
  if (i >= rest.length) return null;
  const sub = rest[i];
  if (!RESOLVING.has(sub)) return null;

  const args = rest.slice(i + 1);
  const sep = args.indexOf('--');
  if (sub === 'tauri') {
    const after = sep === -1 ? [] : args.slice(sep + 1);
    if (after.some((t) => LOCKED_FLAGS.has(t))) return null;
    return 'cargo tauri: brak --locked po `--` (argumenty po `--` trafiają do cargo build)';
  }
  const before = [...rest.slice(0, i), ...(sep === -1 ? args : args.slice(0, sep))];
  if (before.some((t) => LOCKED_FLAGS.has(t))) return null;
  if (sep !== -1 && args.slice(sep + 1).some((t) => LOCKED_FLAGS.has(t))) {
    return 'brak --locked przed `--` (po `--` cargo go nie widzi)';
  }
  return 'brak --locked';
}

function isExcepted(f) {
  return EXCEPTIONS.some((e) => e.file === f.file && (e.line === undefined || e.line === f.line));
}

// Skanuje treść jednego pliku workflow. Zwraca listę naruszeń [{file,line,command,reason}].
export function scanWorkflowText(text, file) {
  const findings = [];
  for (const { line, body } of logicalCommands(text)) {
    for (const seg of body.split(/\s*(?:&&|\|\||;|\|)\s*/)) {
      const reason = checkSegment(seg);
      if (reason) findings.push({ file, line, command: seg.trim(), reason });
    }
  }
  return findings.filter((f) => !isExcepted(f));
}

// `cargo metadata --locked` w katalogu z Cargo.toml i Cargo.lock. Nie kompiluje.
export function checkLockfileDir(dir) {
  const r = spawnSync('cargo', ['metadata', '--locked', '--format-version', '1'], {
    cwd: dir,
    stdio: ['ignore', 'ignore', 'pipe'],
    encoding: 'utf8',
  });
  if (r.error) return { ok: false, detail: `nie uruchomiono cargo: ${r.error.message}` };
  const tail = (r.stderr || '').trim().split('\n').slice(-3).join(' | ');
  return { ok: r.status === 0, detail: tail };
}

function git(root, args) {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} nieudane: ${r.stderr}`);
  return r.stdout;
}

export function runGuard(root) {
  const problems = [];
  const workflows = git(root, ['ls-files', '-z', '--', '.github/workflows/*.yml', '.github/workflows/*.yaml'])
    .split('\0')
    .filter(Boolean);
  if (workflows.length === 0) throw new Error('nie znaleziono workflow w .github/workflows (zła ścieżka?)');

  let cargoCommands = 0;
  for (const wf of workflows) {
    const text = readFileSync(path.join(root, wf), 'utf8');
    for (const { body } of logicalCommands(text)) {
      for (const seg of body.split(/\s*(?:&&|\|\||;|\|)\s*/)) {
        if (/\bcargo\b/.test(seg)) cargoCommands++;
      }
    }
    for (const f of scanWorkflowText(text, wf)) {
      problems.push(`FAIL ${f.file}:${f.line}: ${f.reason}\n     ${f.command}`);
    }
  }

  const locks = git(root, ['ls-files', '-z', '--', '*Cargo.lock'])
    .split('\0')
    .filter((f) => f && !f.startsWith('gra/'))
    .filter((f) => existsSync(path.join(root, path.dirname(f), 'Cargo.toml')));
  if (locks.length === 0) throw new Error('nie znaleziono śledzonych Cargo.lock z Cargo.toml');
  for (const lock of locks) {
    const res = checkLockfileDir(path.join(root, path.dirname(lock)));
    if (!res.ok) problems.push(`FAIL ${lock}: cargo metadata --locked: ${res.detail}`);
  }

  return { workflows: workflows.length, cargoCommands, locks: locks.length, problems };
}

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const r = runGuard(repoRoot);
    for (const p of r.problems) console.error(p);
    console.log(
      `cargo-locked-check: workflow=${r.workflows} komend-cargo=${r.cargoCommands} ` +
        `Cargo.lock=${r.locks} naruszeń=${r.problems.length}`,
    );
    process.exitCode = r.problems.length ? 1 : 0;
  } catch (err) {
    console.error(`cargo-locked-check: błąd narzędzia: ${err.message}`);
    process.exitCode = 2;
  }
}
