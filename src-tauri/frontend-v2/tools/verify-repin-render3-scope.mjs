#!/usr/bin/env node
// R-RUSTPORT-REPIN-WEB-RENDER-3-Q1: scope verifier for the REPIN of 3D render-3 (read-only).
//
// Checks (repo = git root directory):
//   C1  frontend-v2 has no 3D render layer: no src/render/**, no 'three' import in src/**,
//       no three dependency in package.json, so changes to gra/src/render/** have NO target
//       in the frontend-v2 allowlist (target = rust-port/renderer, P5-REPIN-WEB-RENDER-3.md §1).
//   C2  blob SHA of the web files at base and target = tools/repin-render3-scope.json (no scope drift);
//       and git diff --name-only base..target -- gra/src/render = exactly the manifest list.
//       If the web ref is not available locally -> SKIP (explicit), never PASS.
//   C3  gap anchors in rust-port/renderer (L1 pixel_ratio_max medium 1.5, L2 non-indexed merge)
//       are still present; if a gap is closed in Rust the verifier reports it (plan update needed).
//       R-RUSTPORT-REPIN-WEB-UI-3-INTEGRACJA-Q1: anchors carry a `status`: ZAMKNIETA (L1, L2 - closed in
//       R-RUSTPORT-REPIN-WEB-RENDER-3-RUST-Q1 `460705906`; the closed state must be present and the gap state absent,
//       regression = FAIL), ODLOZONA (L3 - smallPartLod port patterns absent in rust-port/renderer/src; their
//       appearance = FAIL, update the plan), no status = OTWARTA (previous semantics).
//       For ODLOZONA only code lines count: lines starting with `//` are ignored (codeOnly);
//       block comments (slash-star form) and trailing comments after code are NOT ignored (over-strict: FAIL, never a bypass).
//       ODLOZONA also checks wiring (`wiringCalls` in wiringDirs): the port functions of gpu/part_lod.rs
//       (small_part_cutoff, unit_batches_lod, city_batches_lod) must NOT be referenced from production code,
//       except for the calls listed in `wired`. A `wired` entry is one port call the frame does make
//       (R-CLAUDE-R3D-D2-ZNACZKI-ZETONU-20261231: the window cuts off the unit token stars with
//       small_part_cutoff). It exempts only `call` in `path`, and only while all of these hold, else FAIL:
//       `then` follows `after` in `path` (the call is still there), `path` holds exactly `occurrences`
//       references (a new one is a new wiring), and `caller.contains` is in `caller.path` (the frame still
//       reaches it). Every other file and every other port function stays forbidden.
//       wiringDirs = rust-port/renderer/src, src-tauri/src and the production src of the crates that depend
//       on the renderer (rust-port/client, view-model, i18n, spike-gpu-embed). ONLY these dirs are scanned;
//       other crates are not checked for wiring.
//       A reference = any occurrence of the identifier outside its definition `fn name`: calls, path-qualified
//       calls, value aliases (`let f = name;`) and `use ... name as x` renames. A single-line `use` / `pub use`
//       import or re-export without `as` is not a call and is not counted. A name on its own line of a
//       multi-line `use x::{ ... };` block IS counted (over-strict: FAIL, never a bypass).
//       Test code is exempt ONLY under rust-port/renderer/tests/ and src-tauri/tests/ (outside the scanned
//       src dirs). Test-named files inside src (tests.rs, *_tests.rs, tests/ subdirectory) are NOT exempt.
//       Known limitations (lexical check, not a compiler): inline #[cfg(test)] blocks inside production files,
//       trailing comments and block comments are counted (over-strict: FAIL); a port reached through a macro
//       expansion or a name built at compile time is NOT detected.
//       A single-line `use` on the same line as code (`use x::f; fn w() { f(..) }`) is checked for the code
//       part, so the call is counted. codeOnly drops every line that starts with `//`, including such lines
//       inside a multi-line raw string literal (lenient only for text that is not compiled Rust code).
//
// Usage: node tools/verify-repin-render3-scope.mjs [--self-test]
// --self-test: mutates the manifest/anchors in memory; each mutation MUST yield FAIL (result: killed/total).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const fe = resolve(here, '..');
const repo = resolve(fe, '..', '..');
const manifest = JSON.parse(readFileSync(join(here, 'repin-render3-scope.json'), 'utf8'));

function git(args) {
  try {
    return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

/**
 * Drops whole-line Rust comments (`//`, `///`, `//!`); keeps code lines unchanged.
 * Known limitation (over-strict, never a bypass): block comments (slash-star form)
 * and trailing comments after code are NOT stripped, so a pattern inside them still
 * counts as code and yields FAIL. A line that starts with `//` is never Rust code,
 * so the filter cannot hide real code.
 */
function codeOnly(src) {
  return src
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');
}

/** True only for test code outside the scanned src dirs: rust-port/renderer/tests/ and src-tauri/tests/. */
function isTestPath(p) {
  return /^(rust-port\/renderer|src-tauri)\/tests\//.test(p);
}

/**
 * True if identifier `name` is referenced in production code (src is already codeOnly-filtered):
 * any occurrence outside its definition `fn name`. A single-line plain `use`/`pub use` import
 * or re-export counts only when it renames the item (`name as x`); that rename is the alias case.
 * Name lines of a multi-line use block are ordinary lines here and count (over-strict).
 */
function isWired(src, name) {
  const occ = new RegExp(`(?<!\\bfn\\s+)\\b${name}\\b`);
  const plainUse = /^(pub(\([^)]*\))?\s+)?use\s/;
  const useStmt = /^(pub(\([^)]*\))?\s+)?use\s[^;]*;/;
  const renamed = new RegExp(`\\b${name}\\s+as\\b`);
  return src.split('\n').some((line) => {
    const t = line.trim();
    if (!plainUse.test(t)) return occ.test(line);
    // Strip the single-line import first, so code after its `;` on the same line is still checked.
    const rest = t.replace(useStmt, '');
    return renamed.test(t) || occ.test(rest);
  });
}

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|js|mjs)$/.test(n)) out.push(p);
  }
  return out;
}

/** Errors of one `wired` entry of an ODLOZONA anchor (empty = the listed call is wired exactly as stated). */
function wiredErrors(w, wiringCalls, env) {
  if (!w.path || !w.call || !w.after || !w.then || !Number.isInteger(w.occurrences) || !w.caller?.path || !w.caller?.contains) {
    return ['wired entry needs path, call, occurrences, after, then and caller {path, contains}'];
  }
  const errs = [];
  if (!wiringCalls.includes(w.call)) errs.push(`wired call "${w.call}" is not listed in wiringCalls`);
  if (!w.then.includes(`${w.call}(`)) errs.push(`wired "then" does not contain the call "${w.call}("`);
  const raw = env.read(w.path);
  if (raw == null) return [...errs, `missing ${w.path} (wired)`];
  const src = codeOnly(raw);
  const i = src.indexOf(w.after);
  if (i < 0 || !src.slice(i, i + 400).includes(w.then)) {
    errs.push(`${w.path}: "${w.then}" missing after "${w.after}" (wired call removed? update plan/manifest)`);
  }
  const found = (src.match(new RegExp(`(?<!\\bfn\\s+)\\b${w.call}\\b`, 'g')) ?? []).length;
  if (found !== w.occurrences) {
    errs.push(`${w.path}: ${found} references of "${w.call}", expected ${w.occurrences} (new wiring? update plan/manifest)`);
  }
  if (!codeOnly(env.read(w.caller.path) ?? '').includes(w.caller.contains)) {
    errs.push(`${w.caller.path}: "${w.caller.contains}" missing (the frame no longer reaches the wired call)`);
  }
  return errs;
}

/** Returns the list of errors (empty = OK) and the list of skips. */
export function verify(m, env) {
  const errs = [];
  const skips = [];
  // C1
  if (env.hasRenderDir) errs.push('C1: src-tauri/frontend-v2/src/render istnieje');
  if (env.threeImports.length) errs.push(`C1: import three w ${env.threeImports.join(', ')}`);
  if (env.threeDep) errs.push('C1: zależność three w package.json');
  // C2
  const baseOk = env.blob(m.webBase, 'gra/src/render/units.ts') !== undefined;
  const targetOk = env.blob(m.webTarget, 'gra/src/render/units.ts') !== undefined;
  if (!baseOk || !targetOk) {
    skips.push('C2: ref webu niedostępny (git fetch origin main)');
  } else {
    for (const f of m.files) {
      const b = env.blob(m.webBase, f.path) ?? null;
      const t = env.blob(m.webTarget, f.path) ?? null;
      if (b !== f.base) errs.push(`C2: ${f.path} base ${b} != ${f.base}`);
      if (t !== f.target) errs.push(`C2: ${f.path} target ${t} != ${f.target}`);
    }
    const changed = env.changed(m.webBase, m.webTarget).slice().sort();
    const listed = m.files.map((f) => f.path).sort();
    if (JSON.stringify(changed) !== JSON.stringify(listed)) {
      errs.push(`C2: diff --name-only != manifest (${changed.length} vs ${listed.length})`);
    }
  }
  // C3 — R-RUSTPORT-REPIN-WEB-UI-3-INTEGRACJA-Q1: anchors with status (ZAMKNIETA / ODLOZONA; no status = OTWARTA, as before)
  const ids = new Set();
  for (const a of m.rustAnchors) {
    const tag = a.id ? `${a.id} ` : '';
    if (a.id) {
      if (ids.has(a.id)) errs.push(`C3: ${tag}duplikat id kotwicy`);
      ids.add(a.id);
    }
    const status = a.status ?? 'OTWARTA';
    if (status === 'ODLOZONA') {
      if (!a.absentDir || !Array.isArray(a.absentPatterns) || !a.absentPatterns.length) {
        errs.push(`C3: ${tag}ODLOZONA bez absentDir/absentPatterns`);
        continue;
      }
      const files = env.list(a.absentDir);
      if (files == null) { errs.push(`C3: ${tag}brak katalogu ${a.absentDir}`); continue; }
      for (const f of files) {
        // Only code counts: doc comments that cite the web source (e.g. `smallPartLod.ts:19`) are not a port.
        const src = codeOnly(env.read(f) ?? '');
        for (const p of a.absentPatterns) {
          if (src.includes(p)) errs.push(`C3: ${tag}ODLOZONA, ale ${f} zawiera "${p}" (luka podjęta? zaktualizuj plan/manifest)`);
        }
      }
      // Wired calls: the port calls the frame does make. Each must still be there, no more and no less.
      const wired = a.wired ?? [];
      for (const w of wired) {
        errs.push(...wiredErrors(w, a.wiringCalls ?? [], env).map((e) => `C3: ${tag}${e}`));
      }
      // Wiring check: a port function that is called from production code means the frame is wired (update plan).
      for (const dir of a.wiringDirs ?? []) {
        const wfiles = env.list(dir);
        if (wfiles == null) { errs.push(`C3: ${tag}missing directory ${dir} (wiringDirs)`); continue; }
        for (const f of wfiles) {
          if (isTestPath(f)) continue;
          const src = codeOnly(env.read(f) ?? '');
          for (const name of a.wiringCalls ?? []) {
            if (wired.some((w) => w.path === f && w.call === name)) continue;
            if (isWired(src, name)) errs.push(`C3: ${tag}ODLOZONA, but ${f} references "${name}" outside its definition and import (port wired in production? update plan/status)`);
          }
        }
      }
      if (!(a.wiringDirs?.length) || !(a.wiringCalls?.length)) errs.push(`C3: ${tag}ODLOZONA bez wiringDirs/wiringCalls`);
      continue;
    }
    if (status !== 'OTWARTA' && status !== 'ZAMKNIETA') { errs.push(`C3: ${tag}nieznany status ${status}`); continue; }
    const src = env.read(a.path);
    if (src == null) { errs.push(`C3: ${tag}brak ${a.path}`); continue; }
    const i = src.indexOf(a.contains);
    if (i < 0) { errs.push(`C3: ${tag}${a.path}: brak kotwicy "${a.contains}"`); continue; }
    const tail = src.slice(i, i + 400);
    if (a.then && !tail.includes(a.then)) {
      errs.push(`C3: ${tag}${a.path}: po kotwicy brak "${a.then}" (${status === 'ZAMKNIETA' ? 'regres zamkniętej luki?' : 'luka zamknięta? zaktualizuj plan'})`);
    }
    if (status === 'ZAMKNIETA') {
      if (!a.then && !a.notThen && !a.notContains) errs.push(`C3: ${tag}ZAMKNIETA bez warunku stanu (then/notThen/notContains)`);
      if (a.notThen && tail.includes(a.notThen)) errs.push(`C3: ${tag}${a.path}: po kotwicy nadal "${a.notThen}" (luka otwarta — regres)`);
      if (a.notContains && src.includes(a.notContains)) errs.push(`C3: ${tag}${a.path}: nadal zawiera "${a.notContains}" (luka otwarta — regres)`);
    }
  }
  return { errs, skips };
}

function realEnv() {
  const srcDir = join(fe, 'src');
  const threeImports = walk(srcDir)
    .filter((p) => /from\s+['"]three['"]|import\(\s*['"]three['"]\s*\)|require\(\s*['"]three['"]\s*\)/.test(readFileSync(p, 'utf8')))
    .map((p) => p.slice(repo.length + 1));
  const pkg = JSON.parse(readFileSync(join(fe, 'package.json'), 'utf8'));
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  return {
    hasRenderDir: existsSync(join(srcDir, 'render')),
    threeImports,
    threeDep: Object.keys(deps).some((d) => d === 'three' || d.startsWith('@types/three')),
    blob: (ref, path) => {
      const r = git(['rev-parse', '-q', '--verify', `${ref}:${path}`]);
      if (r) return r;
      // distinguish: missing ref (undefined) vs missing file in ref (null)
      return git(['rev-parse', '-q', '--verify', `${ref}^{commit}`]) ? null : undefined;
    },
    changed: (a, b) => (git(['diff', '--name-only', a, b, '--', 'gra/src/render']) ?? '').split('\n').filter(Boolean),
    read: (p) => { const f = join(repo, p); return existsSync(f) ? readFileSync(f, 'utf8') : null; },
    list: (d) => {
      const dir = join(repo, d);
      if (!existsSync(dir)) return null;
      const out = [];
      const rec = (x) => {
        for (const n of readdirSync(x)) {
          const p = join(x, n);
          if (statSync(p).isDirectory()) rec(p);
          else if (n.endsWith('.rs')) out.push(p.slice(repo.length + 1));
        }
      };
      rec(dir);
      return out.sort();
    },
  };
}

/** Env with the file rust-port/renderer/src/<rel> patched in memory: `from` -> `to` (`from` must occur). */
function readPatch(env, rel, from, to, after = '') {
  return patchFile(env, `rust-port/renderer/src/${rel}`, from, to, after);
}

/** Env with the repo file `target` patched in memory: `from` -> `to` (`from` must occur). */
function patchFile(env, target, from, to, after = '') {
  const orig = env.read(target);
  const a = orig == null ? -1 : orig.indexOf(after);
  const i = a < 0 ? -1 : orig.indexOf(from, a);
  if (i < 0) throw new Error(`self-test: missing "${from}" (after "${after}") in ${target}`);
  const patched = orig.slice(0, i) + to + orig.slice(i + from.length);
  return { ...env, read: (p) => (p === target ? patched : env.read(p)) };
}

/** Env with an extra file `rel` (content `text`) listed in directory `dir`; other files unchanged. */
function addFile(env, dir, rel, text) {
  const path = `${dir}/${rel}`;
  return {
    ...env,
    list: (d) => { const l = env.list(d); return d === dir && l ? [...l, path].sort() : l; },
    read: (p) => (p === path ? text : env.read(p)),
  };
}

function selfTest(env) {
  const clone = () => JSON.parse(JSON.stringify(manifest));
  // The wired star cut-off (src-tauri): the file with the call and the file of the window that reaches it.
  const scene = 'src-tauri/src/gpu3d/scene.rs';
  const runtime = 'src-tauri/src/gpu3d/runtime.rs';
  const inScene = (text) => patchFile(env, scene, 'pub fn set_sign_lod(', `${text}\n    pub fn set_sign_lod(`);
  // Negative controls (each MUST yield no FAIL): comments, definitions, plain re-exports and
  // test code outside the scanned src dirs are not wiring.
  const negatives = [
    ['comment citing smallPartLod (not a port)',(m) => [m, readPatch(env, 'gpu/part_lod.rs', 'pub const BUCKET_BASE', '// cites smallPartLod.ts\npub const BUCKET_BASE')]],
    ['indented /// doc comment citing apply_small_part_lod (not a port)', (m) => [m, readPatch(env, 'core/merge_decor.rs', 'pub fn build_merged_mesh', '    /// cites apply_small_part_lod\npub fn build_merged_mesh')]],
    ['port name only in a // comment in src (not a reference)', (m) => [m, readPatch(env, 'core/merge_decor.rs', 'pub fn build_merged_mesh', '// see unit_batches_lod(&u, 1.0)\npub fn build_merged_mesh')]],
    ['port definition only (fn small_part_cutoff, not a reference)', (m) => [m, addFile(env, 'rust-port/renderer/src', 'gpu/probe_def.rs', 'pub fn small_part_cutoff(d: f64) -> f64 { d }')]],
    ['plain pub use re-export in src (exposes the port, no call)', (m) => [m, addFile(env, 'rust-port/renderer/src', 'gpu/probe_reexport.rs', 'pub use super::part_lod::{unit_batches_lod, city_batches_lod};')]],
    ['port call in tests/ outside the scanned src dirs (test code, not scanned)', (m) => [m, addFile(env, 'rust-port/renderer/tests', 'probe.rs', 'fn t() { let _ = unit_batches_lod(&u, 1.0); }')]],
    ['comment naming small_part_cutoff in the wired file (not a reference)', (m) => [m, inScene('// small_part_cutoff(1.0, 60.0, 900.0)')]],
  ];
  let negOk = 0;
  for (const [name, f] of negatives) {
    const [m, e] = f(clone());
    const { errs } = verify(m, e);
    const ok = errs.length === 0;
    if (ok) negOk++;
    console.log(`${ok ? 'OK     ' : 'ERR    '}  ${name} (expected: no FAIL)`);
  }
  const muts = [
    ['base SHA zmieniony', (m) => { m.files[0].base = '0'.repeat(40); return [m, env]; }],
    ['target SHA zmieniony', (m) => { m.files[8].target = '0'.repeat(40); return [m, env]; }],
    ['new file marked as existing in base', (m) => { m.files[1].base = m.files[1].target; return [m, env]; }],
    ['file removed from manifest', (m) => { m.files.pop(); return [m, env]; }],
    ['foreign file added to manifest', (m) => { m.files.push({ path: 'gra/src/render/fogDim.ts', base: null, target: null }); return [m, env]; }],
    ['anchor L1 different value', (m) => { m.rustAnchors[0].then = 'pixel_ratio_max: 1.75,'; return [m, env]; }],
    ['anchor L2 nonexistent', (m) => { m.rustAnchors[1].contains = 'ONE indexed mesh'; return [m, env]; }],
    ['anchor file nonexistent', (m) => { m.rustAnchors[0].path = 'rust-port/renderer/src/core/missing.rs'; return [m, env]; }],
    // R-RUSTPORT-REPIN-WEB-UI-3-INTEGRACJA-Q1: regression of closed gaps L1/L2 (Rust code returns to the gap state) and L3 taken
    ['regression L1: medium 1.5 in Rust', (m) => [m, readPatch(env, 'core/map_style.rs', 'pixel_ratio_max: 2.0,', 'pixel_ratio_max: 1.5,', 'QualityTier::Medium => ResolvedRenderPreset {')]],
    ['regression L2: build_merged_mesh non-indexed', (m) => [m, readPatch(env, 'core/merge_decor.rs', 'let ix = index_identical_vertices(positions, colors);', 'let ix = (positions, colors);')]],
    ['regression L2: ONE non-indexed mesh comment returned', (m) => [m, readPatch(env, 'core/merge_decor.rs', 'pub fn build_merged_mesh', '/// ONE non-indexed mesh\npub fn build_merged_mesh')]],
    ['L3 taken in Rust (small_part_lod)', (m) => [m, readPatch(env, 'core/merge_decor.rs', 'pub fn build_merged_mesh', 'pub fn apply_small_part_lod() {}\npub fn build_merged_mesh')]],
    ['L1 marked as OTWARTA (old state)', (m) => { delete m.rustAnchors[0].status; m.rustAnchors[0].then = 'pixel_ratio_max: 1.5,'; return [m, env]; }],
    ['ZAMKNIETA without state condition', (m) => { delete m.rustAnchors[1].then; delete m.rustAnchors[1].notContains; return [m, env]; }],
    ['L3 without patterns', (m) => { m.rustAnchors[2].absentPatterns = []; return [m, env]; }],
    // ODLOZONA wiring: a production call of a port function (renderer src, path-qualified call, src-tauri src) MUST fail
    ['L3 wiring: production call unit_batches_lod (renderer src)', (m) => [m, readPatch(env, 'core/merge_decor.rs', 'pub fn build_merged_mesh', 'pub fn wiring_probe() { let _ = unit_batches_lod(&u, 1.0); }\npub fn build_merged_mesh')]],
    ['L3 wiring: path-qualified call small_part_cutoff (renderer src)', (m) => [m, readPatch(env, 'core/merge_decor.rs', 'pub fn build_merged_mesh', 'pub fn wiring_probe() { let _ = crate::gpu::part_lod::small_part_cutoff(1.0, 60.0, 900.0); }\npub fn build_merged_mesh')]],
    ['L3 wiring: production call city_batches_lod (src-tauri src)', (m) => [m, addFile(env, 'src-tauri/src', 'probe_wiring.rs', 'fn w() { let _ = city_batches_lod(&c, 1.0); }')]],
    ['L3 wiring: production call in src tests.rs-named file (not exempt)', (m) => [m, addFile(env, 'rust-port/renderer/src', 'scene/probe_tests.rs', 'fn t() { let _ = unit_batches_lod(&u, 1.0); }')]],
    ['L3 wiring: production call under src tests/ directory (not exempt)', (m) => [m, addFile(env, 'rust-port/renderer/src', 'tests/probe.rs', 'fn t() { let _ = small_part_cutoff(1.0, 60.0, 900.0); }')]],
    ['L3 wiring: production call in src-tauri *_tests.rs file (not exempt)', (m) => [m, addFile(env, 'src-tauri/src', 'probe_tests.rs', 'fn t() { let _ = city_batches_lod(&c, 1.0); }')]],
    ['L3 wiring: alias by value reference (let f = path::unit_batches_lod)', (m) => [m, addFile(env, 'rust-port/renderer/src', 'gpu/alias_probe.rs', 'fn a() { let f = crate::gpu::part_lod::unit_batches_lod; let _ = f(&u, 1.0); }')]],
    ['L3 wiring: alias by use-rename (use ... as ulod)', (m) => [m, addFile(env, 'rust-port/renderer/src', 'gpu/rename_probe.rs', 'use crate::gpu::part_lod::unit_batches_lod as ulod;')]],
    ['L3 wiring: one-line use + call on the same line (use ...; fn w() { unit_batches_lod(..) })', (m) => [m, addFile(env, 'rust-port/renderer/src', 'gpu/oneline_probe.rs', 'use crate::gpu::part_lod::unit_batches_lod; fn w(u: &MapUnitRenderer) { let _ = unit_batches_lod(u, 1.0); }')]],
    ['L3 wiring: wiringCalls removed from manifest', (m) => { m.rustAnchors[2].wiringCalls = []; return [m, env]; }],
    // Wired star cut-off: removing it, widening it or mis-stating it in the manifest MUST fail.
    ['L3 wired: star cut-off call removed from set_sign_lod', (m) => [m, patchFile(env, scene, 'Some(small_part_cutoff(dist, FOV_DEG, viewport_h))', 'None')]],
    ['L3 wired: star cut-off call moved out of set_sign_lod', (m) => {
      const moved = inScene('fn moved() { let _ = small_part_cutoff(1.0, 60.0, 900.0); }');
      return [m, patchFile(moved, scene, 'Some(small_part_cutoff(dist, FOV_DEG, viewport_h))', 'None')];
    }],
    ['L3 wired: window no longer calls set_sign_lod', (m) => [m, patchFile(env, runtime, 'scene.set_sign_lod(', 'scene.sign_batches(')]],
    ['L3 wired: second small_part_cutoff reference in the wired file', (m) => [m, inScene('fn wiring_probe() { let _ = small_part_cutoff(1.0, 60.0, 900.0); }')]],
    ['L3 wired: unit_batches_lod call in the wired file', (m) => [m, inScene('fn wiring_probe() { let _ = unit_batches_lod(&u, 1.0); }')]],
    ['L3 wired: city_batches_lod call in the wired file', (m) => [m, inScene('fn wiring_probe() { let _ = city_batches_lod(&c, 1.0); }')]],
    ['L3 wired: small_part_cutoff call in another src-tauri file', (m) => [m, addFile(env, 'src-tauri/src', 'probe_cutoff.rs', 'fn w() { let _ = small_part_cutoff(1.0, 60.0, 900.0); }')]],
    ['L3 wired: entry removed from manifest', (m) => { delete m.rustAnchors[2].wired; return [m, env]; }],
    ['L3 wired: call not listed in wiringCalls', (m) => { m.rustAnchors[2].wiringCalls = ['unit_batches_lod', 'city_batches_lod']; return [m, env]; }],
    ['L3 wired: entry without then', (m) => { delete m.rustAnchors[2].wired[0].then; return [m, env]; }],
    ['L3 wired: then without the call', (m) => { m.rustAnchors[2].wired[0].then = 'self.sign_cutoff = Some('; return [m, env]; }],
    ['L3 wired: nonexistent wired file', (m) => { m.rustAnchors[2].wired[0].path = 'src-tauri/src/gpu3d/missing.rs'; return [m, env]; }],
    ['unknown status', (m) => { m.rustAnchors[2].status = 'ZAMKNIETA?'; return [m, env]; }],
    ['render dir in frontend-v2', (m) => [m, { ...env, hasRenderDir: true }]],
    ['three import in src', (m) => [m, { ...env, threeImports: ['x.ts'] }]],
    ['three dependency', (m) => [m, { ...env, threeDep: true }]],
    ['changed web diff', (m) => [m, { ...env, changed: (a, b) => env.changed(a, b).slice(1) }]],
  ];
  let killed = 0;
  for (const [name, f] of muts) {
    const [m, e] = f(clone());
    const { errs } = verify(m, e);
    const ok = errs.length > 0;
    if (ok) killed++;
    console.log(`${ok ? 'ZABITY ' : 'PRZEŻYŁ'}  ${name}${ok ? '' : ''}`);
  }
  console.log(`self-test: ${killed}/${muts.length} zabitych, negatywy ${negOk}/${negatives.length}`);
  return killed === muts.length && negOk === negatives.length;
}

const env = realEnv();
if (process.argv.includes('--self-test')) {
  const base = verify(manifest, env);
  if (base.errs.length || base.skips.length) {
    console.error('self-test wymaga czystego przebiegu bazowego (C2 bez SKIP):', [...base.errs, ...base.skips].join('; '));
    process.exit(2);
  }
  process.exit(selfTest(env) ? 0 : 1);
}
const { errs: errsRaw, skips } = verify(manifest, env);
// --require-web (CI): a missing web ref is a FAIL, never a SKIP (the pins of the job must be fetched first).
const requireWeb = process.argv.includes('--require-web');
const errs = requireWeb && skips.length ? [...errsRaw, ...skips.map((s) => `${s} (--require-web: SKIP = FAIL)`)] : errsRaw;
for (const s of skips) console.log(`SKIP ${s}`);
for (const e of errs) console.log(`FAIL ${e}`);
console.log(errs.length ? `verify-repin-render3-scope: FAIL (${errs.length})` : `verify-repin-render3-scope: OK (${manifest.files.length} plików webu, ${manifest.rustAnchors.length} kotwic Rust${skips.length ? ', C2 SKIP' : ''})`);
process.exit(errs.length ? 1 : 0);
