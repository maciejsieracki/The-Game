// Harness zrzutow i pomiarow R-WEB-GRAFIKA-BRAZ-20261230-G5 (sciezki liczone wzgledem katalogu runu).
// Uzycie: node build.mjs <katalog-roboczy> [commit-bazowy] && node run.mjs <katalog-roboczy> <wyjscie> <co>
// „przed” = gra/src + gra/data z commita bazowego (git archive), „po” = gra/src z worktree. Wymaga gra/node_modules.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../../../../..');
const WORK = resolve(process.argv[2] ?? '/tmp/braz-g5-harness');
const BASE_SHA = process.argv[3] ?? '80969a463';
const GRA = resolve(REPO, 'gra/src');
const BASE = resolve(WORK, 'base/gra/src');
mkdirSync(resolve(WORK, 'base'), { recursive: true });
execFileSync('bash', ['-c', `git -C "${REPO}" archive ${BASE_SHA} gra/src gra/data | tar -x -C "${resolve(WORK, 'base')}"`]);
const require = createRequire(resolve(REPO, 'gra/package.json'));
const { build } = require('esbuild');
const plugin = { name: 'alias', setup(b) {
  b.onResolve({ filter: /^GRA\// }, (a) => b.resolve('./' + a.path.slice(4), { resolveDir: GRA, kind: a.kind }));
  b.onResolve({ filter: /^BASE\// }, (a) => b.resolve('./' + a.path.slice(5), { resolveDir: BASE, kind: a.kind }));
} };
await build({ entryPoints: [resolve(HERE, 'entry.ts')], bundle: true, outfile: resolve(WORK, 'bundle.js'), format: 'iife', target: 'es2022',
  nodePaths: [resolve(REPO, 'gra/node_modules')], plugins: [plugin], logLevel: 'error',
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' } });
writeFileSync(resolve(WORK, 'index.html'), '<!doctype html><meta charset="utf-8"><body><script src="bundle.js"></script></body>');
console.log('OK', WORK);
