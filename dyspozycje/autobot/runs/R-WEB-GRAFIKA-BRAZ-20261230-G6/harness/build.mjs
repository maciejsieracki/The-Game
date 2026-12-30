// Harness zrzutów i pomiarów R-WEB-GRAFIKA-BRAZ-20261230-G6. Ścieżki są lokalne dla przebiegu.
// „przed” = czysta kopia gra/ z commita bazowego (git archive), „po” = gra/ worktree tematu; obie wersje
// budują modele przez buildUnitModel (ten sam routing co w grze), więc zrzuty obejmują też wpięcie.
// Użycie: node build.mjs <katalog-roboczy> && node run.mjs <katalog-roboczy> <katalog-wyników> sheets,po,lineup,colors,stats,map
import { build } from '/tmp/claude-0/s/652261097068/scr-braz-G6/deps/node_modules/esbuild/lib/main.js';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const WORK = resolve(process.argv[2] ?? '.');
const GRA = '/tmp/claude-0/s/652261097068/wt-braz-G6/gra/src';
const PRZED = '/tmp/claude-0/s/652261097068/scr-braz-G6/base/gra/src';
const plugin = { name: 'alias', setup(b) {
  b.onResolve({ filter: /^GRA\// }, async (a) => b.resolve('./' + a.path.slice(4), { resolveDir: GRA, kind: a.kind }));
  b.onResolve({ filter: /^PRZED\// }, async (a) => b.resolve('./' + a.path.slice(6), { resolveDir: PRZED, kind: a.kind }));
} };
await build({ entryPoints: [HERE + '/entry.ts'], bundle: true, outfile: WORK + '/bundle.js', format: 'iife', target: 'es2022',
  nodePaths: ['/tmp/claude-0/s/652261097068/scr-braz-G6/deps/node_modules'], plugins: [plugin], logLevel: 'warning',
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' } });
console.log('OK');
