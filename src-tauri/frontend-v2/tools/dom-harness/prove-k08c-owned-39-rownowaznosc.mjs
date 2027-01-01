#!/usr/bin/env node
/**
 * prove-k08c-owned-39-rownowaznosc.mjs — dowód równoważności mutanta k08b-owned.ts:39 (K08C-MUT r1).
 * Mutant literalowy trafia w literał 'left' w adnotacji typu (`const detailSide: 'left' | 'right'`). Adnotacja jest
 * usuwana przy transpilacji, więc wyjście JS (esbuild, ta sama wersja co harness) musi być identyczne.
 * EXIT 0 <=> wyjście JS oryginału i mutanta bajt w bajt identyczne; 1 <=> różne; 2 <=> błąd (linia nie pasuje).
 * Użycie (z katalogu `src-tauri/frontend-v2/`): node tools/dom-harness/prove-k08c-owned-39-rownowaznosc.mjs
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const HERE = dirname(fileURLToPath(import.meta.url));
const FILE = resolve(HERE, '../../src/ui/cityPanel/k08b-owned.ts');
const orig = readFileSync(FILE, 'utf8');
const lines = orig.split('\n');
const i = 38;
const needle = "const detailSide: 'left' | 'right'";
if (!lines[i] || !lines[i].includes(needle)) {
  console.error(`linia 39 nie zawiera „${needle}”`);
  process.exit(2);
}
lines[i] = lines[i].replace("'left' | 'right'", "'left~' | 'right'");
const mutant = lines.join('\n');
const a = await esbuild.transform(orig, { loader: 'ts', format: 'esm' });
const b = await esbuild.transform(mutant, { loader: 'ts', format: 'esm' });
const same = a.code === b.code;
console.log(JSON.stringify({ plik: 'src/ui/cityPanel/k08b-owned.ts:39', zrodloRozne: orig !== mutant, jsIdentyczne: same, jsBajty: a.code.length }));
process.exit(same ? 0 : 1);
