import { build } from '/tmp/claude-0/s/652261097068/scr-braz-G6/deps/node_modules/esbuild/lib/main.js';
const S = '/tmp/claude-0/s/652261097068/scratchpad/obrona-g6';
const GRA = '/tmp/claude-0/s/652261097068/wt-braz-G6/gra/src';
const PRZED = S + '/base146/gra/src';
const plugin = { name: 'alias', setup(b) {
  b.onResolve({ filter: /^GRA\// }, async (a) => b.resolve('./' + a.path.slice(4), { resolveDir: GRA, kind: a.kind }));
  b.onResolve({ filter: /^PRZED\// }, async (a) => b.resolve('./' + a.path.slice(6), { resolveDir: PRZED, kind: a.kind }));
} };
await build({ entryPoints: [S + '/h/entry.ts'], bundle: true, outfile: S + '/work/bundle.js', format: 'iife', target: 'es2022',
  nodePaths: ['/tmp/claude-0/s/652261097068/scr-braz-G6/deps/node_modules'], plugins: [plugin], logLevel: 'warning',
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' } });
console.log('OK');
