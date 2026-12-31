// Bundles and runs gen.ts against the web sources of the pin
// (R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230).
//
// Usage: node build.mjs <work dir of tools/web_compare/build-web.sh> <out.json>
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { copyFileSync } from 'node:fs';
import path from 'node:path';

const [work, out] = process.argv.slice(2).map((p) => path.resolve(p));
if (!work || !out) throw new Error('usage: node build.mjs <work dir> <out.json>');
const gra = path.join(work, 'gra');
const esbuild = createRequire(path.join(gra, 'package.json'))('esbuild');

copyFileSync(new URL('./gen.ts', import.meta.url), path.join(gra, 'src', '__wonder_ruins_gen.ts'));
const bundle = path.join(work, 'wonder_ruins_gen.mjs');
await esbuild.build({
  entryPoints: [path.join(gra, 'src', '__wonder_ruins_gen.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.svg': 'text', '.glb': 'dataurl' },
  define: { 'import.meta.env.DEV': 'false' },
  outfile: bundle,
  logLevel: 'error',
});
const run = spawnSync(process.execPath, [bundle, out], { stdio: 'inherit' });
process.exit(run.status ?? 1);
