#!/usr/bin/env node
/**
 * mutate-k07a-keys.mjs — mutacje KLUCZY tekstu K07A (R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231, obrona R4, zarzut 3).
 * Dla każdego klucza `t('k07a-…')` z `src/ui/cityPanel/k07a-fundament.ts` dopisuje znak ⁂ na końcu wartości
 * w `locales/pl/*.ftl` (dokładnie jedna definicja klucza), uruchamia `run-k07a-units.mjs --pin-dir <PIN>`
 * i przywraca plik bajt w bajt. ZABITY = harness EXIT 1; PRZEŻYŁ = EXIT 0; EXIT 2 / brak definicji = NIE_ZMIERZONO.
 *
 * Użycie (z katalogu `src-tauri/frontend-v2/`): node tools/dom-harness/mutate-k07a-keys.mjs --pin-dir <PIN_DIR> [--out <plik.json>]
 * EXIT 0 ⇔ wszystkie klucze zabite; 1 ⇔ przeżył albo nie zmierzono co najmniej jeden klucz.
 */
import { readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const FRONT = resolve(HERE, '../..');
const LOC_PL = resolve(FRONT, '../../locales/pl');
const PORT = join(FRONT, 'src/ui/cityPanel/k07a-fundament.ts');
const HARNESS = join(HERE, 'run-k07a-units.mjs');

const args = process.argv.slice(2);
const argOf = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const PIN_DIR = argOf('--pin-dir');
if (!PIN_DIR) {
  console.error('Użycie: node tools/dom-harness/mutate-k07a-keys.mjs --pin-dir <PIN_DIR> [--out <plik>]');
  process.exit(2);
}
const OUT = argOf('--out');

const keys = [...new Set([...readFileSync(PORT, 'utf8').matchAll(/t\('(k07a-[a-z0-9-]+)'/g)].map((m) => m[1]))].sort();

const ftlFiles = readdirSync(LOC_PL).filter((f) => f.endsWith('.ftl')).map((f) => join(LOC_PL, f));
const backups = new Map(ftlFiles.map((f) => [f, readFileSync(f, 'utf8')]));

const results = [];
try {
  for (const key of keys) {
    const defRe = new RegExp(`^${key} =`, 'm');
    const hits = ftlFiles.filter((f) => defRe.test(backups.get(f)));
    if (hits.length !== 1) {
      results.push({ key, status: 'NIE_ZMIERZONO', reason: `definicji w pl: ${hits.length}` });
      continue;
    }
    const file = hits[0];
    const orig = backups.get(file);
    const lines = orig.split('\n');
    const idx = lines.findIndex((l) => l.startsWith(`${key} =`));
    lines[idx] = `${lines[idx]} ⁂`;
    writeFileSync(file, lines.join('\n'));
    let r;
    try {
      r = spawnSync(process.execPath, [HARNESS, '--pin-dir', PIN_DIR], { cwd: FRONT, encoding: 'utf8', timeout: 300000 });
    } finally {
      writeFileSync(file, orig);
    }
    const status = r.status === 1 ? 'ZABITY' : r.status === 0 ? 'PRZEZYL' : 'NIE_ZMIERZONO';
    results.push({ key, status, exit: r.status, file: file.replace(LOC_PL, 'locales/pl') });
  }
} finally {
  for (const [f, text] of backups) writeFileSync(f, text);
}
const count = (s) => results.filter((x) => x.status === s).length;
const summary = { kluczy: keys.length, zabite: count('ZABITY'), przezyte: count('PRZEZYL'), nieZmierzone: count('NIE_ZMIERZONO'), wyniki: results };
if (OUT) writeFileSync(resolve(OUT), JSON.stringify(summary, null, 1) + '\n');
console.log(JSON.stringify({ kluczy: summary.kluczy, zabite: summary.zabite, przezyte: summary.przezyte, nieZmierzone: summary.nieZmierzone, przezyleKlucze: results.filter((x) => x.status !== 'ZABITY').map((x) => x.key) }, null, 1));
process.exit(count('ZABITY') === keys.length ? 0 : 1);
