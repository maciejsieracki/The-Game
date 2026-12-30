// Buduje bundle.js harnessu (PRZED = pliki z commita bazowego przez `git show`, PO = drzewo robocze).
// Uruchomienie (z dowolnego katalogu): node build.mjs <katalog-wyjściowy>
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = execFileSync('git', ['-C', HERE, 'rev-parse', '--show-toplevel']).toString().trim();
const GRA = path.join(ROOT, 'gra', 'src');
const esbuild = createRequire(path.join(ROOT, 'gra', 'package.json'))('esbuild');
const BASE = '1fb7d8a1a';
const OUT = path.resolve(process.argv[2] ?? 'out');
mkdirSync(OUT, { recursive: true });
const plugin = { name: 'alias', setup(b) {
  b.onResolve({ filter: /^przed:/ }, (a) => ({ path: a.path.slice(6), namespace: 'przed' }));
  b.onLoad({ filter: /.*/, namespace: 'przed' }, (a) => ({
    contents: execFileSync('git', ['-C', ROOT, 'show', `${BASE}:gra/src/render/${a.path}.ts`]).toString(),
    loader: 'ts', resolveDir: path.join(GRA, 'render'),
  }));
  b.onResolve({ filter: /^GRA\// }, (a) => b.resolve('./' + a.path.slice(4), { resolveDir: GRA, kind: a.kind }));
} };
await esbuild.build({ entryPoints: [path.join(HERE, 'entry.ts')], bundle: true, outfile: path.join(OUT, 'bundle.js'), format: 'iife',
  target: 'es2022', nodePaths: [path.join(ROOT, 'gra', 'node_modules')], plugins: [plugin], logLevel: 'warning',
  loader: { '.png': 'dataurl', '.jpg': 'dataurl' } });
console.log('OK', OUT);
