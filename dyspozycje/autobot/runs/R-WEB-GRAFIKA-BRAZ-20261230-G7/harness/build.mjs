// Budowa harnessu (NIE jest to build gry). Env: GRA = gra/src worktree, PRZED = gra/src z commita bazowego
// (git archive <baza> gra/src gra/data), OUT = katalog na bundle.js. Wymaga `npm ci` w gra/.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const here = new URL('.', import.meta.url).pathname;
const GRA = process.env.GRA ?? resolve(here, '../../../../../gra/src');
const PRZED = process.env.PRZED;
const OUT = process.env.OUT ?? '.';
if (!PRZED) throw new Error('brak PRZED=<kopia gra/src z bazy>');
const NM = resolve(GRA, '../node_modules');
const { build } = await import(`${NM}/esbuild/lib/main.js`);
const plugin = { name: 'alias', setup(b) {
  b.onResolve({ filter: /^GRA\// }, (a) => b.resolve('./' + a.path.slice(4), { resolveDir: GRA, kind: a.kind }));
  b.onResolve({ filter: /^PRZED\// }, (a) => b.resolve('./' + a.path.slice(6), { resolveDir: PRZED, kind: a.kind }));
} };
await build({ entryPoints: [resolve(here, 'entry.ts')], bundle: true, outfile: `${OUT}/bundle.js`, format: 'iife', target: 'es2022',
  nodePaths: [NM], plugins: [plugin], logLevel: 'warning', loader: { '.png': 'dataurl', '.jpg': 'dataurl' } });
console.log('OK');
