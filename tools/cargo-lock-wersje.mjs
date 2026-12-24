#!/usr/bin/env node
// Strażnik spójności wersji wspólnych zależności bezpośrednich (temat
// R-CLAUDE-D5-CARGO-LOCK-UJEDNOLICENIE-20261223, K4/K6).
//
// Dla sześciu crate'ów linkowanych przez src-tauri (src-tauri, engine, renderer,
// i18n, view-model, client) bierze każdą zależność bezpośrednią niebędącą `path`
// (`[dependencies]`, `[dev-dependencies]`, `[build-dependencies]`, także tabele
// `[dependencies.NAZWA]`) i sprawdza w zapisanym Cargo.lock danego crate'a,
// w jakiej wersji jest rozwiązana. Jeśli ta sama zależność bezpośrednia ma różne
// wersje w różnych crate'ach, która używa jej bezpośrednio, to naruszenie.
// Zależności pośrednie (np. log w drzewie tauri) celowo nie są badane.
//
// Wyjątki: EXCEPTIONS niżej, każdy z obowiązkowym powodem (walidacja przy starcie).
//
// Użycie:  node tools/cargo-lock-wersje.mjs [katalog-repo]  (0 = zgodnie, 1 = rozjazd, 2 = błąd wejścia)
// Testy:   node --test tools/cargo-lock-wersje.test.mjs

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Crate'y, których lockfile'y są porównywane (ścieżki względem katalogu repo).
export const CRATE_DIRS = [
  'src-tauri',
  'rust-port/engine',
  'rust-port/renderer',
  'rust-port/i18n',
  'rust-port/view-model',
  'rust-port/client',
];

// Wyjątki: { name, reason }. `name` to nazwa pakietu zależności; `reason` obowiązkowy.
// Obecnie pusto: wszystkie wspólne zależności bezpośrednie mają jedną wersję.
export const EXCEPTIONS = [];
for (const e of EXCEPTIONS) {
  if (!e.name || !e.reason || !String(e.reason).trim()) {
    throw new Error(`Wyjątek bez powodu: ${JSON.stringify(e)}`);
  }
}

const DEP_SECTION = /^(?:target\..+\.)?(dependencies|dev-dependencies|build-dependencies)(?:\.(.+))?$/;

// Parsuje Cargo.toml na potrzeby listy zależności bezpośrednich (bez zależności spoza Node).
// Zwraca { name, deps: Map<nazwaPakietu, {dev}> }. Zależności `path` są pomijane.
export function parseCargoToml(text) {
  let name = null;
  let inPackage = false;
  let section = null;
  let table = null; // wpis w formie tabeli [dependencies.NAZWA]
  const entries = [];

  const applyKv = (entry, key, value) => {
    if (key === 'path') entry.path = true;
    if (key === 'package') entry.pkg = /"([^"]+)"/.exec(value)?.[1] ?? entry.pkg;
    if (value.trim().startsWith('{')) {
      if (/\bpath\s*=/.test(value)) entry.path = true;
      const p = /\bpackage\s*=\s*"([^"]+)"/.exec(value);
      if (p) entry.pkg = p[1];
    }
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, '').trim();
    if (!line || line.startsWith('#')) continue;

    const header = /^\[\[?\s*([^[\]]+?)\s*\]\]?$/.exec(line);
    if (header) {
      const h = header[1].replace(/"/g, '');
      table = null;
      section = null;
      inPackage = h === 'package';
      const d = DEP_SECTION.exec(h);
      if (d) {
        section = d[1];
        if (d[2]) {
          table = { key: d[2], dev: section !== 'dependencies', path: false, pkg: null };
          entries.push(table);
        }
      }
      continue;
    }

    if (inPackage) {
      const n = /^name\s*=\s*"([^"]+)"/.exec(line);
      if (n) name = n[1];
      continue;
    }

    if (table) {
      // Klucze tabeli są w kolumnie 0 (styl Cargo.toml w repo); wcięte linie to zawartość tablic.
      if (/^[A-Za-z_-]/.test(raw)) {
        const kv = /^([A-Za-z_-]+)\s*=\s*(.*)$/.exec(line);
        if (kv) applyKv(table, kv[1], kv[2]);
      }
      continue;
    }

    if (section && /^[A-Za-z0-9_"-]/.test(raw)) {
      const kv = /^"?([A-Za-z0-9_-]+)"?(?:\.([A-Za-z_-]+))?\s*=\s*(.*)$/.exec(line);
      if (!kv) continue;
      const entry = { key: kv[1], dev: section !== 'dependencies', path: false, pkg: null };
      if (kv[2]) applyKv(entry, kv[2], kv[3]);
      else applyKv(entry, '', kv[3]);
      entries.push(entry);
    }
  }

  const deps = new Map();
  for (const e of entries) {
    if (e.path) continue;
    const pkg = e.pkg ?? e.key;
    const prev = deps.get(pkg);
    deps.set(pkg, { dev: (prev ? prev.dev : true) && e.dev });
  }
  return { name, deps };
}

// Parsuje Cargo.lock: lista pakietów z nazwą, wersją, informacją o źródle i zależnościami.
export function parseCargoLock(text) {
  const blocks = text.split(/^\[\[package\]\]\s*$/m).slice(1);
  return blocks.map((block) => {
    const lines = block.split(/\r?\n/);
    const field = (key) => {
      const l = lines.find((x) => x.startsWith(`${key} = "`));
      return l ? /"([^"]*)"/.exec(l)[1] : null;
    };
    const deps = [];
    const start = lines.findIndex((x) => x.startsWith('dependencies = ['));
    if (start >= 0) {
      if (lines[start].trimEnd().endsWith(']')) {
        for (const m of lines[start].matchAll(/"([^"]+)"/g)) deps.push(m[1]);
      } else {
        for (let i = start + 1; i < lines.length && lines[i] !== ']'; i++) {
          const m = /"([^"]+)"/.exec(lines[i]);
          if (m) deps.push(m[1]);
        }
      }
    }
    return {
      name: field('name'),
      version: field('version'),
      source: lines.some((x) => x.startsWith('source = ')),
      deps,
    };
  }).filter((p) => p.name);
}

// Wersje, w jakich korzeń lockfile'a (crate) rozwiązał swoje zależności bezpośrednie.
// Wpis w lockfile to "nazwa" albo "nazwa wersja" (gdy nazwa ma wiele wersji w lockfile).
export function rootDependencyVersions(packages, rootName) {
  const root = packages.find((p) => p.name === rootName && !p.source);
  const out = new Map();
  if (!root) return out;
  for (const entry of root.deps) {
    const [n, v] = entry.split(' ');
    let version = v;
    if (!version) {
      const versions = [...new Set(packages.filter((p) => p.name === n).map((p) => p.version))];
      version = versions.length === 1 ? versions[0] : null;
    }
    if (!out.has(n)) out.set(n, new Set());
    if (version) out.get(n).add(version);
  }
  return out;
}

// Główna kontrola na gotowym modelu crate'ów:
// crates: [{ dir, name, deps: Map<pkg,{dev}>, rootVersions: Map<pkg, Set<wersja>> }]
// Zwraca { shared: [{ name, perCrate }], problems: [{ name, perCrate, reason }] }.
export function checkSharedDirectDeps(crates, exceptions = EXCEPTIONS) {
  const names = new Set();
  for (const c of crates) for (const n of c.deps.keys()) names.add(n);
  const shared = [];
  const problems = [];
  for (const name of [...names].sort()) {
    const perCrate = {};
    for (const c of crates) {
      if (!c.deps.has(name) || !c.rootVersions.has(name)) continue;
      perCrate[c.dir] = [...c.rootVersions.get(name)].sort();
    }
    const users = Object.keys(perCrate);
    if (users.length < 2) continue;
    shared.push({ name, perCrate });
    const all = new Set(Object.values(perCrate).flat());
    if (all.size > 1 && !exceptions.some((e) => e.name === name)) {
      problems.push({
        name,
        perCrate,
        reason: `zależność bezpośrednia ${name} ma różne wersje w lockfile'ach: ${users.map((u) => `${u}=${perCrate[u].join('/')}`).join('; ')}`,
      });
    }
  }
  return { shared, problems };
}

// Wczytuje crate'y z repo i uruchamia kontrolę. Zwraca { ok, error?, shared, problems }.
export function runGuard(root) {
  const crates = [];
  for (const dir of CRATE_DIRS) {
    const tomlPath = path.join(root, dir, 'Cargo.toml');
    const lockPath = path.join(root, dir, 'Cargo.lock');
    if (!existsSync(tomlPath) || !existsSync(lockPath)) {
      return { ok: false, error: `brak Cargo.toml lub Cargo.lock: ${dir}`, shared: [], problems: [] };
    }
    const toml = parseCargoToml(readFileSync(tomlPath, 'utf8'));
    if (!toml.name) return { ok: false, error: `brak [package].name w ${dir}/Cargo.toml`, shared: [], problems: [] };
    const packages = parseCargoLock(readFileSync(lockPath, 'utf8'));
    crates.push({
      dir,
      name: toml.name,
      deps: toml.deps,
      rootVersions: rootDependencyVersions(packages, toml.name),
    });
  }
  const { shared, problems } = checkSharedDirectDeps(crates);
  return { ok: problems.length === 0, shared, problems };
}

function report(result) {
  for (const s of result.shared) {
    const bad = result.problems.some((p) => p.name === s.name);
    const cols = Object.entries(s.perCrate).map(([d, v]) => `${d}=${v.join('/')}`).join('  ');
    console.log(`${bad ? 'ROZJAZD' : 'zgodnie'} ${s.name}: ${cols}`);
  }
  for (const p of result.problems) console.log(`FAIL ${p.reason}`);
  console.log(`cargo-lock-wersje: wspolnych=${result.shared.length} rozjazdow=${result.problems.length}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = process.argv[2] ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const result = runGuard(root);
  if (result.error) {
    console.error(`cargo-lock-wersje: ${result.error}`);
    process.exitCode = 2;
  } else {
    report(result);
    process.exitCode = result.ok ? 0 : 1;
  }
}
