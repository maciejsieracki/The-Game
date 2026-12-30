// Bundluje harness zrzutow: wersje PRZED (z git, commit dispatchu) i PO (worktree).
// Uzycie (z dowolnego katalogu): node build.mjs <katalog-wyjsciowy>
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../../../..');
const GRA = path.join(REPO, 'gra');
const BASE = process.env.BASE_SHA || '723f6596d';
const OUT = path.resolve(process.argv[2] || 'out');
const esbuild = createRequire(path.join(GRA, 'package.json'))('esbuild');
mkdirSync(OUT, { recursive: true });

const przed = {};
for (const k of ['konny', 'kapadokijski', 'woly']) {
  przed[`przed:${k}`] = execFileSync('git', ['-C', REPO, 'show', `${BASE}:gra/src/render/braz-rydwan-${k}-opus5.ts`], { encoding: 'utf8', maxBuffer: 1 << 26 });
}
const plugin = {
  name: 'przed',
  setup(b) {
    b.onResolve({ filter: /^przed:/ }, (a) => ({ path: a.path, namespace: 'przed' }));
    b.onLoad({ filter: /.*/, namespace: 'przed' }, (a) => ({ contents: przed[a.path], loader: 'ts', resolveDir: path.join(GRA, 'src/render') }));
    b.onResolve({ filter: /^GRA\// }, (a) => {
      const rel = a.path.slice(4);
      return { path: path.join(GRA, 'src', rel + (rel.endsWith('.json') ? '' : '.ts')) };
    });
  },
};
await esbuild.build({
  entryPoints: [path.join(HERE, 'entry.ts')], bundle: true, format: 'iife', outfile: path.join(OUT, 'bundle.js'),
  plugins: [plugin], loader: { '.json': 'json', '.png': 'dataurl', '.jpg': 'dataurl', '.svg': 'text' }, nodePaths: [path.join(GRA, 'node_modules')],
  logLevel: 'warning',
});
writeFileSync(path.join(OUT, 'index.html'), '<!doctype html><meta charset="utf-8"><body style="margin:0"><script src="bundle.js"></script></body>');
console.log('OK', OUT);
