// Testy strażnika kompletności (node --test). Część czysta (findUncovered) działa bez git; część na drzewie repo wymaga git.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findUncovered, collectSrc, collectWeb, collectCovered, EXCEPTIONS } from './verify-port-completeness.mjs';
import { ZAKRES_PIN_RESZTA } from './verify-repin-r4-exclusions.mjs';

const webOf = (...paths) => new Map(paths.map((p) => [p, '07d2fbd72']));

test('czysta definicja: plik z odpowiednikiem w webie bez wpisu = błąd z nazwą pliku', () => {
  const r = findUncovered({
    srcFiles: ['src/a.ts', 'src/b.ts'],
    web: webOf('src/a.ts', 'src/b.ts'),
    covered: new Set(['src/a.ts']),
    exceptions: {},
  });
  assert.deepEqual(r.uncovered, [{ path: 'src/b.ts', pin: '07d2fbd72' }]);
});

test('czysta definicja: plik bez odpowiednika w webie jest poza zakresem (np. nowy moduł portu)', () => {
  const r = findUncovered({ srcFiles: ['src/nowy.ts'], web: new Map(), covered: new Set(), exceptions: {} });
  assert.deepEqual(r.uncovered, []);
});

test('czysta definicja: wyjątek z powodem zwalnia plik; wyjątek bez pliku jest błędem', () => {
  const r = findUncovered({
    srcFiles: ['src/main.ts'],
    web: webOf('src/main.ts'),
    covered: new Set(),
    exceptions: { 'src/main.ts': 'powód', 'src/usuniety.ts': 'powód' },
  });
  assert.deepEqual(r.uncovered, []);
  assert.deepEqual(r.staleExceptions, ['src/usuniety.ts']);
});

// D5-33 r2 (zarzut 6): brak obiektów git dla pinu = CZERWIEŃ z nazwą pinu, a nie cichy zwrot (jak CLI: EXIT 1).
const gitWebOrFail = () => {
  const { web, missing } = collectWeb();
  assert.deepEqual(missing, [], `brak obiektów git dla pinów ${missing.join(', ')}: bramka kompletności NIE zmierzona (git fetch / pełny klon)`);
  return web;
};

test('K3 na drzewie repo: 0 plików bez wpisu, jedyny wyjątek to main.ts (wymaga git)', () => {
  const web = gitWebOrFail();
  const r = findUncovered({ srcFiles: collectSrc(), web, covered: collectCovered() });
  assert.deepEqual(r.uncovered, []);
  assert.deepEqual(r.staleExceptions, []);
  assert.deepEqual(Object.keys(EXCEPTIONS), ['src/main.ts']);
});

test('K3 czerwony na BAZIE: bez wpisów D5-33 w ledgerze strażnik nazywa 21 plików', () => {
  const web = gitWebOrFail();
  const cov = collectCovered();
  for (const p of ZAKRES_PIN_RESZTA) cov.delete(p);
  const r = findUncovered({ srcFiles: collectSrc(), web, covered: cov });
  assert.equal(r.uncovered.length, ZAKRES_PIN_RESZTA.length);
  for (const p of ZAKRES_PIN_RESZTA) assert.ok(r.uncovered.some((u) => u.path === p), `brak nazwy ${p}`);
});

test('K3 mutacja: nowy plik z odpowiednikiem w webie dopisany do src/ bez wpisu czerwieni bramkę', () => {
  const web = gitWebOrFail();
  const mutant = 'src/ui/mutacjaK3Bez.ts';
  web.set(mutant, '07d2fbd72'); // symulacja: plik istnieje w webie, a port go dopisał bez wpisu
  const r = findUncovered({ srcFiles: [...collectSrc(), mutant], web, covered: collectCovered() });
  assert.ok(r.uncovered.some((u) => u.path === mutant), 'mutacja K3 nie została wykryta');
});
