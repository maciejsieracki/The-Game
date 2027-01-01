#!/usr/bin/env node
/**
 * prove-k08c-owned-39-rownowaznosc.mjs — proof of equivalence of mutant k08b-owned.ts:39 (K08C-MUT r1).
 * The literal mutant hits the literal 'left' in a type annotation (`const detailSide: 'left' | 'right'`). The annotation is
 * erased on transpilation, so the JS output (esbuild, same version as the harness) must be identical.
 * EXIT 0 <=> JS output of the original and of the mutant byte-for-byte identical; 1 <=> different; 2 <=> error (line does not match).
 * Usage (from directory `src-tauri/frontend-v2/`): node tools/dom-harness/prove-k08c-owned-39-rownowaznosc.mjs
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
