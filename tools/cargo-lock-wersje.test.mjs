// Testy strażnika spójności wersji (tools/cargo-lock-wersje.mjs). Uruchom: node --test tools/cargo-lock-wersje.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  parseCargoToml,
  parseCargoLock,
  rootDependencyVersions,
  checkSharedDirectDeps,
  runGuard,
  CRATE_DIRS,
} from './cargo-lock-wersje.mjs';

const lock = (...blocks) => blocks.map((b) => `[[package]]\n${b}\n`).join('\n') + '\n[metadata]\n';
const root = (name, version, deps) =>
  `name = "${name}"\nversion = "${version}"\ndependencies = [\n${deps.map((d) => `  "${d}",`).join('\n')}\n]`;
const dep = (name, version) => `name = "${name}"\nversion = "${version}"\nsource = "registry+https://x"\n`;

test('Cargo.toml: zależności bezpośrednie, pomijane path, rename, tabele i dev/build', () => {
  const toml = parseCargoToml([
    '[package]',
    'name = "civ-x"',
    'version = "0.1.0"',
    '',
    '[dependencies]',
    'log = "0.4"',
    'serde = { version = "1.0", features = ["derive"] }',
    'civ-engine = { package = "civ-engine", path = "../engine" }',
    'json = { package = "serde_json", version = "1.0" }',
    '',
    '[dependencies.tracing]',
    'version = "0.1"',
    '',
    '[dev-dependencies]',
    'pollster = "0.4"',
    '',
    '[target.\'cfg(windows)\'.dependencies]',
    'windows = "0.62"',
    '',
    '[[bin]]',
    'name = "nie-zaleznosc"',
    '',
  ].join('\n'));
  assert.equal(toml.name, 'civ-x');
  assert.deepEqual([...toml.deps.keys()].sort(), ['log', 'pollster', 'serde', 'serde_json', 'tracing', 'windows']);
  assert.equal(toml.deps.has('civ-engine'), false);
});

test('Cargo.lock: pakiety, źródło i zależności (także wieloliniowe)', () => {
  const pkgs = parseCargoLock(lock(
    root('civ-x', '0.1.0', ['log', 'serde 1.0.2']),
    dep('log', '0.4.35'),
    dep('serde', '1.0.1'),
    dep('serde', '1.0.2'),
  ));
  assert.equal(pkgs.length, 4);
  assert.equal(pkgs[0].source, false);
  assert.deepEqual(pkgs[0].deps, ['log', 'serde 1.0.2']);
  assert.equal(pkgs[1].source, true);
});

test('rootDependencyVersions: wpis bez wersji rozwiązuje się przez jedyną wersję w lockfile', () => {
  const pkgs = parseCargoLock(lock(
    root('civ-x', '0.1.0', ['log', 'serde 1.0.2']),
    dep('log', '0.4.35'),
    dep('serde', '1.0.1'),
    dep('serde', '1.0.2'),
  ));
  const rv = rootDependencyVersions(pkgs, 'civ-x');
  assert.deepEqual([...rv.get('log')], ['0.4.35']);
  assert.deepEqual([...rv.get('serde')], ['1.0.2']);
});

const crate = (dir, tomlText, lockText) => {
  const t = parseCargoToml(tomlText);
  return { dir, name: t.name, deps: t.deps, rootVersions: rootDependencyVersions(parseCargoLock(lockText), t.name) };
};
const tomlOf = (name, deps) => `[package]\nname = "${name}"\n\n[dependencies]\n${deps.map((d) => `${d[0]} = "${d[1]}"`).join('\n')}\n`;

test('rozjazd wspólnej zależności bezpośredniej jest wykrywany', () => {
  const a = crate('src-tauri', tomlOf('civ-a', [['log', '0.4']]), lock(root('civ-a', '1', ['log']), dep('log', '0.4.34')));
  const b = crate('i18n', tomlOf('civ-b', [['log', '0.4']]), lock(root('civ-b', '1', ['log']), dep('log', '0.4.35')));
  const r = checkSharedDirectDeps([a, b], []);
  assert.equal(r.shared.length, 1);
  assert.equal(r.problems.length, 1);
  assert.equal(r.problems[0].name, 'log');
  assert.match(r.problems[0].reason, /src-tauri=0\.4\.34; i18n=0\.4\.35/);
});

test('ta sama wersja we wszystkich crate\'ach: brak naruszeń', () => {
  const a = crate('src-tauri', tomlOf('civ-a', [['serde_json', '1']]), lock(root('civ-a', '1', ['serde_json']), dep('serde_json', '1.0.154')));
  const b = crate('engine', tomlOf('civ-b', [['serde_json', '1']]), lock(root('civ-b', '1', ['serde_json']), dep('serde_json', '1.0.154')));
  const r = checkSharedDirectDeps([a, b], []);
  assert.equal(r.shared.length, 1);
  assert.equal(r.problems.length, 0);
});

test('wersja transitywna (niebezpośrednia) w jednym lockfile nie jest naruszeniem', () => {
  const a = crate('src-tauri', tomlOf('civ-a', [['log', '0.4']]), lock(root('civ-a', '1', ['log']), dep('log', '0.4.35')));
  // civ-b nie ma log jako zależności bezpośredniej; jego lockfile może mieć inną wersję pośrednio.
  const b = crate('renderer', tomlOf('civ-b', [['serde', '1']]), lock(root('civ-b', '1', ['serde']), dep('serde', '1.0.1'), dep('log', '0.4.34')));
  const r = checkSharedDirectDeps([a, b], []);
  assert.equal(r.shared.length, 0);
  assert.equal(r.problems.length, 0);
});

test('wyjątek z powodem wycisza naruszenie tylko dla tej zależności', () => {
  const a = crate('src-tauri', tomlOf('civ-a', [['log', '0.4']]), lock(root('civ-a', '1', ['log']), dep('log', '0.4.34')));
  const b = crate('i18n', tomlOf('civ-b', [['log', '0.4']]), lock(root('civ-b', '1', ['log']), dep('log', '0.4.35')));
  assert.equal(checkSharedDirectDeps([a, b], [{ name: 'log', reason: 'test' }]).problems.length, 0);
  assert.equal(checkSharedDirectDeps([a, b], [{ name: 'serde', reason: 'test' }]).problems.length, 1);
});

test('runGuard: brakujący lockfile daje błąd wejścia, nie zgodność', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'lock-wersje-'));
  try {
    const r = runGuard(dir);
    assert.equal(r.ok, false);
    assert.match(r.error, /brak Cargo.toml lub Cargo.lock/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('runGuard na katalogu z dwoma crate\'ami: wykrywa rozjazd i potwierdza zgodność', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'lock-wersje-'));
  try {
    const put = (rel, text) => {
      mkdirSync(path.join(dir, rel), { recursive: true });
      writeFileSync(path.join(dir, rel, 'Cargo.toml'), text);
    };
    const putLock = (rel, text) => writeFileSync(path.join(dir, rel, 'Cargo.lock'), text);
    const dirs = CRATE_DIRS;
    // Reszta katalogów w tym samym stanie zgodnym; src-tauri i i18n rozjeżdżają log.
    dirs.forEach((rel, i) => {
      const v = rel === 'src-tauri' ? '0.4.34' : '0.4.35';
      put(rel, tomlOf(`civ-${i}`, [['log', '0.4']]));
      putLock(rel, lock(root(`civ-${i}`, '1', ['log']), dep('log', v)));
    });
    const bad = runGuard(dir);
    assert.equal(bad.ok, false);
    assert.equal(bad.problems.length, 1);
    assert.equal(bad.problems[0].name, 'log');

    putLock('src-tauri', lock(root('civ-0', '1', ['log']), dep('log', '0.4.35')));
    const good = runGuard(dir);
    assert.equal(good.ok, true);
    assert.equal(good.problems.length, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
