// Bundles the pin generator: web-plain.mjs and web-instr.mjs (phase CPU timers; extra source patches from INSTR json).
import path from 'node:path'; import fs from 'node:fs';
import { createRequire } from 'node:module';
const S = path.dirname(new URL(import.meta.url).pathname);
const esbuild = createRequire(S + '/tool/x.js')('esbuild');
const src = S + '/web/gra/src';
const patches = fs.existsSync(S + '/patches.json') ? JSON.parse(fs.readFileSync(S + '/patches.json')) : [];
const helpers = src + '/map/gen-helpers.ts';
const mk = (kind, instr = kind !== 'plain') => ({ name: 'x', setup(b) {
  b.onResolve({ filter: /^\.\/gen-helpers$/ }, (a) => a.importer === src + '/map/generator.ts' ? { path: 'counted', namespace: 'c' } : undefined);
  b.onLoad({ filter: /.*/, namespace: 'c' }, () => ({ contents: `export * from ${JSON.stringify(helpers)};
import { mulberry32 as real } from ${JSON.stringify(helpers)};
export function mulberry32(s){ const n=real(s); return ()=>{ globalThis.__d4rand++; return n(); }; }`, loader: 'js', resolveDir: src }));
  if (!instr) return;
  b.onLoad({ filter: /map\/(gen-helpers|mapGenProgress)\.ts$/ }, (a) => {
    let t = fs.readFileSync(a.path, 'utf8');
    if (a.path.endsWith('mapGenProgress.ts')) {
      const f = (x, y) => { if (!t.includes(x)) throw new Error(x); t = t.replace(x, y); };
      f('begin(key: MapGenPhaseKey) {', 'begin(key: MapGenPhaseKey) { (globalThis as any).__phase(key);');
      f('finish() {', 'finish() { (globalThis as any).__phase("end");');
    } else if (kind === 'count') for (const [x, y] of patches) { if (t.split(x).length !== 2) throw new Error('patch: ' + x); t = t.replace(x, () => y); }
    return { contents: t, loader: 'ts' };
  });
} });
for (const kind of ['plain', 'phase', 'count']) await esbuild.build({
  stdin: { contents: `export { generujSwiat, rozmiarFromMenuLabel } from './map/generator'; export * from './map/newGameMapDefaults';`, resolveDir: src, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: `${S}/web-${kind}.mjs`, logLevel: 'error', plugins: [mk(kind)],
  define: { 'import.meta.env': '{}', 'import.meta.glob': '__v' }, banner: { js: 'const __v = () => ({});' } });
