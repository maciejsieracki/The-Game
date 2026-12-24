// i18n-dto-marker.test.mjs — guard for class b and the fixed class d (R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224, round 2, L5).
// Runs the REAL scenes (new game wizard, hex tile panel) without a marker, in EN and PL, and checks:
//   - EN: translations present (start epoch "Stone Age" via EPOCH_TEXT_KEYS = class b; civilization names, styles and
//     special units from civs.json = class d fixed in newGameFlow.ts; "Farm" and "+1 Wood/turn" from hexTileYieldSection.ts = class b);
//   - EN: no Polish civilization names from civs.json in the visible wizard text;
//   - PL: the same fields show the PL data unchanged (character for character).
// Mutations (they must turn this test red): in newGameFlow.ts `civDisplayName` returns the PL value; in
// hexTileYieldSection.ts `named` returns the key; in newGameFlow.ts `epochName` returns the id. Each must fail this test.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const V2 = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const RUNNER = join(V2, 'tools/dom-harness/i18n-dto-marker.mjs');
const dir = mkdtempSync(join(tmpdir(), 'd5-marker-test-'));
test.after(() => rmSync(dir, { recursive: true, force: true }));

function dump(lang) {
  const file = join(dir, `${lang}.json`);
  const r = spawnSync(process.execPath, [RUNNER, '--baseline-only', '--lang', lang, '--dump-baseline', file], {
    cwd: V2, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 170_000,
  });
  assert.equal(r.status, 0, `runner ${lang} exit ${r.status}: ${(r.stderr || r.stdout || '').slice(0, 400)}`);
  return JSON.parse(readFileSync(file, 'utf8'));
}

const texts = (scenes, scene) => scenes[scene].flatMap((snap) => snap.texts);

test('EN: klasa b (epoka, heks) pokazuje tłumaczenia', () => {
  const en = dump('en');
  const wizard = texts(en, 'runWizard');
  const hex = texts(en, 'runHex');
  assert.ok(wizard.includes('Stone Age — civilizations available: 15'), 'epoka startowa przetłumaczona (EPOCH_TEXT_KEYS)');
  assert.ok(hex.includes('Farm'), 'nazwa ulepszenia heksa przetłumaczona (named tile-improvement)');
  assert.ok(hex.some((t) => t === '+1 Wood/turn'), 'zasób heksa przetłumaczony (named tile-resource-drewno)');
});

test('EN: klasa d (cywilizacje z civs.json) nie pokazuje polskich nazw, stylów ani jednostek', () => {
  const en = dump('en');
  const wizard = texts(en, 'runWizard');
  for (const name of ['Greeks', 'Romans', 'Harappa']) assert.ok(wizard.includes(name), `nazwa EN „${name}”`);
  assert.ok(wizard.includes('Style: offensive infantry + engineering'), 'styl cywilizacji EN');
  assert.ok(wizard.includes('Legion (Legionary)'), 'jednostka specjalna EN');
  assert.ok(wizard.includes('aria-label: Normal civilization parameters: Greeks'), 'profil macierzy: nazwa EN');
  for (const pl of ['Grecy', 'Rzymianie', 'Słowianie']) {
    assert.ok(!wizard.some((t) => t.includes(pl)), `w EN nie ma polskiej nazwy „${pl}”`);
  }
});

test('PL: te same pola pokazują dane PL bez zmian', () => {
  const pl = dump('pl');
  const wizard = texts(pl, 'runWizard');
  const hex = texts(pl, 'runHex');
  assert.ok(wizard.includes('Grecy'), 'nazwa PL bez zmian');
  assert.ok(wizard.includes('Rzymianie'), 'nazwa PL bez zmian (2)');
  assert.ok(wizard.some((t) => t.endsWith('ofensywna piechota + inżynieria')), 'styl PL bez zmian (wartość z civs.json)');
  assert.ok(wizard.includes('Legion (Legionista)'), 'jednostka PL bez zmian');
  assert.ok(hex.includes('Farma'), 'ulepszenie PL bez zmian');
  assert.ok(hex.some((t) => t.includes('Drewno')), 'zasób PL bez zmian');
});
