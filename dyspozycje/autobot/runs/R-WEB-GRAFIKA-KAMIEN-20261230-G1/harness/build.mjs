import { build } from '/tmp/claude-0/s/652261097068/scratchpad/g1/node_modules/esbuild/lib/main.js';
import { readFileSync } from 'node:fs';
const GRA = '/tmp/claude-0/s/652261097068/gk-G1/gra/src';
const PRZED = '/tmp/claude-0/s/652261097068/scratchpad/g1/kamien-bazowe-opus5.PRZED.ts';
const plugin = { name: 'alias', setup(b) {
  b.onResolve({ filter: /^przed:kamien$/ }, () => ({ path: 'przed', namespace: 'przed' }));
  b.onLoad({ filter: /.*/, namespace: 'przed' }, () => ({ contents: readFileSync(PRZED, 'utf8'), loader: 'ts', resolveDir: GRA + '/render' }));
  b.onResolve({ filter: /^GRA\// }, async (a) => b.resolve('./' + a.path.slice(4), { resolveDir: GRA, kind: a.kind }));
} };
await build({ entryPoints: ['entry.ts'], bundle: true, outfile: 'bundle.js', format: 'iife', target: 'es2022',
  nodePaths: ['/tmp/claude-0/s/652261097068/scratchpad/g1/node_modules'], plugins: [plugin], logLevel: 'warning', sourcemap: false,
  loader: { '.png': 'dataurl', '.jpg': 'dataurl' } });
console.log('OK');
