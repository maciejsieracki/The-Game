// Bundles and runs gen.ts against the web sources of the pin
// (R-CLAUDE-R3D-D1-SCENA-JEDNOSTKI-KOMPLET-20261230).
//
// Usage: node build.mjs <work dir of tools/web_compare/build-web.sh> <out.json> [table.md]
//
// The web files are used unchanged; one `export { ... }` line is appended to
// `render/units.ts` at bundle time, so the generator can reach the internal
// functions.
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { copyFileSync, readFileSync } from 'node:fs';
import path from 'node:path';

const [work, out, table] = process.argv.slice(2).map((p) => path.resolve(p));
if (!work || !out) throw new Error('usage: node build.mjs <work dir> <out.json> [table.md]');
const gra = path.join(work, 'gra');
const esbuild = createRequire(path.join(gra, 'package.json'))('esbuild');
const INTERNALS = ['ownerColor', 'cultureFromName'];

copyFileSync(new URL('./gen.ts', import.meta.url), path.join(gra, 'src', '__unit_catalog_gen.ts'));
const bundle = path.join(work, 'unit_catalog_gen.mjs');
await esbuild.build({
  entryPoints: [path.join(gra, 'src', '__unit_catalog_gen.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  sourcemap: true,
  // The stack of a builder names the web function that runs.
  keepNames: true,
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.svg': 'text', '.glb': 'dataurl' },
  define: { 'import.meta.env.DEV': 'false' },
  outfile: bundle,
  logLevel: 'error',
  plugins: [{
    name: 'append-exports',
    setup(build) {
      build.onLoad({ filter: /[\\/]render[\\/]units\.ts$/ }, (args) => ({
        contents: `${readFileSync(args.path, 'utf8')}\nexport { ${INTERNALS.join(', ')} };\n`,
        loader: 'ts',
      }));
    },
  }],
});
const run = spawnSync(process.execPath, ['--enable-source-maps', bundle, out, table ?? ''], { stdio: 'inherit' });
process.exit(run.status ?? 1);
