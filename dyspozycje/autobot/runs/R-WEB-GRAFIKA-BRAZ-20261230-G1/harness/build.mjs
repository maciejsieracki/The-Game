// Harness zrzutów i pomiarów R-WEB-GRAFIKA-BRAZ-20261230-G1. Ścieżki GRA/P/esbuild są lokalne dla przebiegu;
// katalog P („przed”) = pliki braz-{miecznik,wlocznik,procarz}-opus5.ts z commita bazowego 3d8a1cb4a (git show).
// Użycie (w katalogu z tymi 3 plikami): node build.mjs && node run.mjs <katalog> sheets,po,lineup,colors,stats,map,mem
import { build } from '/tmp/claude-0/s/652261097068/scratchpad/braz-g1/deps/node_modules/esbuild/lib/main.js';
import { readFileSync } from 'node:fs';
const GRA = '/tmp/claude-0/s/652261097068/wt-braz-G1/gra/src';
const P = '/tmp/claude-0/s/652261097068/scratchpad/braz-g1/przed';
const plugin = { name: 'alias', setup(b) {
  b.onResolve({ filter: /^przed:/ }, (a) => ({ path: a.path.slice(6), namespace: 'przed' }));
  b.onLoad({ filter: /.*/, namespace: 'przed' }, (a) => ({ contents: readFileSync(`${P}/braz-${a.path}-opus5.ts`, 'utf8'), loader: 'ts', resolveDir: GRA + '/render' }));
  b.onResolve({ filter: /^GRA\// }, async (a) => b.resolve('./' + a.path.slice(4), { resolveDir: GRA, kind: a.kind }));
} };
await build({ entryPoints: ['entry.ts'], bundle: true, outfile: 'bundle.js', format: 'iife', target: 'es2022',
  nodePaths: ['/tmp/claude-0/s/652261097068/scratchpad/braz-g1/deps/node_modules'], plugins: [plugin], logLevel: 'warning',
  loader: { '.png': 'dataurl', '.jpg': 'dataurl' } });
console.log('OK');
