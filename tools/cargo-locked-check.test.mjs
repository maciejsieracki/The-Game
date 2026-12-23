// Testy strażnika --locked (tools/cargo-locked-check.mjs). Uruchom: node --test tools/cargo-locked-check.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { scanWorkflowText, checkLockfileDir, checkSegment } from './cargo-locked-check.mjs';

const wf = (...runLines) => `name: t\non: push\njobs:\n  j:\n    runs-on: ubuntu-latest\n    steps:\n${runLines.join('\n')}\n`;

test('poprawna komenda z --locked przed --', () => {
  assert.deepEqual(scanWorkflowText(wf('      - run: cargo test --locked --all-targets'), 'w.yml'), []);
});

test('jednoliniowa komenda bez --locked (clippy z --)', () => {
  const f = scanWorkflowText(wf('      - name: c', '        run: cargo clippy --all-targets -- -D warnings'), 'w.yml');
  assert.equal(f.length, 1);
  assert.equal(f[0].line, 8);
  assert.match(f[0].reason, /brak --locked/);
});

test('blok wieloliniowy bez --locked (kontynuacja \\)', () => {
  const f = scanWorkflowText(
    wf('      - name: b', '        run: |', '          cargo build \\', '            --release', '          echo ok'),
    'w.yml',
  );
  assert.equal(f.length, 1);
  assert.equal(f[0].line, 9);
});

test('blok wieloliniowy z --locked w drugiej linii kontynuacji jest poprawny', () => {
  assert.deepEqual(
    scanWorkflowText(wf('      - run: |', '          cargo build \\', '            --locked --release'), 'w.yml'),
    [],
  );
});

test('--locked tylko w komentarzu nie liczy się (bez separatora --, więc tylko usuwanie komentarza ratuje)', () => {
  const f = scanWorkflowText(wf('      - run: cargo clippy --all-targets # --locked'), 'w.yml');
  assert.equal(f.length, 1);
  assert.match(f[0].reason, /brak --locked/);
});

test('--locked tylko w komentarzu pełnej linii bloku nie liczy się', () => {
  const f = scanWorkflowText(wf('      - run: |', '          # cargo test --locked', '          cargo test'), 'w.yml');
  assert.equal(f.length, 1);
  assert.equal(f[0].command, 'cargo test');
});

test('--locked w komentarzu końcowym bloku nie liczy się', () => {
  const f = scanWorkflowText(wf('      - run: |', '          cargo test --all-targets  # --locked'), 'w.yml');
  assert.equal(f.length, 1);
});

test('--locked po -- (dla zwykłego cargo) nie działa i jest błędem', () => {
  const f = scanWorkflowText(wf('      - run: cargo test -- --locked'), 'w.yml');
  assert.equal(f.length, 1);
  assert.match(f[0].reason, /przed `--`/);
});

test('cargo tauri build: --locked przed -- jest błędem, po -- jest poprawny', () => {
  assert.equal(scanWorkflowText(wf('      - run: cargo tauri build --bundles msi --ci'), 'w.yml').length, 1);
  assert.equal(scanWorkflowText(wf('      - run: cargo tauri build --bundles msi --locked'), 'w.yml').length, 1);
  assert.deepEqual(scanWorkflowText(wf('      - run: cargo tauri build --bundles msi,nsis --ci -- --locked'), 'w.yml'), []);
});

test('cargo fmt, cargo --version i cargo install --locked nie są naruszeniem', () => {
  assert.deepEqual(
    scanWorkflowText(
      wf('      - run: cargo fmt --all -- --check', '      - run: cargo --version', '      - run: cargo install tauri-cli --version 2.11.5 --locked'),
      'w.yml',
    ),
    [],
  );
});

test('łańcuch && i | jest rozbijany na segmenty', () => {
  const f = scanWorkflowText(wf('      - run: cargo test --locked 2>&1 | tee log && cargo bench --no-run'), 'w.yml');
  assert.equal(f.length, 1);
  assert.equal(f[0].command, 'cargo bench --no-run');
});

test('checkSegment: podkomenda spoza listy rozwiązującej zależności', () => {
  assert.equal(checkSegment('cargo fmt --all'), null);
  assert.equal(checkSegment('cargo build'), 'brak --locked');
  assert.equal(checkSegment('echo cargo build'), null);
});

test('globalne opcje cargo przed podkomendą nie omijają kontroli (-v, --quiet, --color, -C)', () => {
  assert.equal(checkSegment('cargo -v build'), 'brak --locked');
  assert.equal(checkSegment('cargo --quiet test --all-targets'), 'brak --locked');
  assert.equal(checkSegment('cargo --color always clippy -- -D warnings'), 'brak --locked');
  assert.equal(checkSegment('cargo -C rust-port/engine build'), 'brak --locked');
  assert.equal(checkSegment('cargo +stable -v test --locked'), null);
  assert.equal(checkSegment('cargo -v build --locked'), null);
  assert.equal(checkSegment('cargo --version'), null);
  assert.equal(checkSegment('cargo -v fmt --all -- --check'), null);
});

test('ścieżka do binarki cargo i wrappery (timeout, time, nice) nie omijają kontroli', () => {
  assert.equal(checkSegment('/usr/bin/cargo build'), 'brak --locked');
  assert.equal(checkSegment('timeout 600 cargo test'), 'brak --locked');
  assert.equal(checkSegment('time cargo bench --no-run'), 'brak --locked');
  assert.equal(checkSegment('nice -n 10 cargo check'), 'brak --locked');
  assert.equal(checkSegment('timeout -s KILL 600 cargo test --locked'), null);
  assert.equal(checkSegment('timeout 600 node tools/cargo-locked-check.mjs'), null);
});

test('cargo tauri z globalną flagą: --locked wymagany po --', () => {
  assert.match(checkSegment('cargo -v tauri build --bundles msi'), /cargo tauri/);
  assert.equal(checkSegment('cargo -v tauri build -- --locked'), null);
});

test('workflow z wariantami omijającymi (globalna flaga, wrapper, ścieżka) daje naruszenia z plik:linia', () => {
  const f = scanWorkflowText(
    wf('      - run: cargo -v build', '      - run: timeout 600 cargo test', '      - run: /usr/bin/cargo clippy'),
    'w.yml',
  );
  assert.deepEqual(f.map((x) => x.line), [7, 8, 9]);
});

function makeCrate(dir, extraDep) {
  mkdirSync(path.join(dir, 'src'), { recursive: true });
  writeFileSync(path.join(dir, 'src', 'lib.rs'), '');
  const deps = extraDep ? `itoa = "1"\n${extraDep}` : 'itoa = "1"';
  writeFileSync(
    path.join(dir, 'Cargo.toml'),
    `[package]\nname = "lockprobe"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\n${deps}\n`,
  );
}

test('lockfile: aktualny Cargo.lock przechodzi cargo metadata --locked (kontrola dodatnia)', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cargo-locked-ok-'));
  try {
    makeCrate(dir);
    const gen = runCargo(dir, ['generate-lockfile']);
    assert.equal(gen.status, 0, gen.stderr);
    const res = checkLockfileDir(dir);
    assert.equal(res.ok, true, res.detail);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('lockfile: nieaktualny Cargo.lock (dodana zależność) daje błąd cargo metadata --locked', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cargo-locked-stale-'));
  try {
    makeCrate(dir);
    const gen = runCargo(dir, ['generate-lockfile']);
    assert.equal(gen.status, 0, gen.stderr);
    // Kopia tymczasowa: dopisujemy zależność, której nie ma w Cargo.lock.
    makeCrate(dir, 'ryu = "1"');
    const res = checkLockfileDir(dir);
    assert.equal(res.ok, false);
    assert.match(res.detail, /lock|locked/i);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// Uruchomienie cargo w katalogu testowego crate'a (generowanie lockfile).
function runCargo(cwd, args) {
  return spawnSync('cargo', args, { cwd, encoding: 'utf8' });
}
