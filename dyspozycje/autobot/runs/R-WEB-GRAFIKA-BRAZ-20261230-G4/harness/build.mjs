// Uzycie: node build.mjs <gra PO> <gra PRZED> <node_modules z esbuild/three> <katalog wyjsciowy>
// PRZED = czysta kopia bazy (git archive commita sprzed tematu) w katalogu poza repo.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [gra, baza, deps, out] = process.argv.slice(2).map((p) => resolve(p));
const { build } = createRequire(join(deps, 'x.js'))('esbuild');
mkdirSync(out, { recursive: true });
const here = dirname(fileURLToPath(import.meta.url));

const plugin = { name: 'alias', setup(b) {
  b.onResolve({ filter: /^(GRA|BASE)\// }, async (a) => {
    const root = a.path.startsWith('GRA/') ? gra : baza;
    return b.resolve('./' + a.path.slice(a.path.indexOf('/') + 1), { resolveDir: join(root, 'src'), kind: a.kind });
  });
  // zaslepki jak w ambush-deploy-scene-test: ikony/portrety/muzyka (import.meta.glob Vite)
  let n = 0;
  const stub = (filter, contents) => {
    const namespace = 'stub-' + n++;
    b.onResolve({ filter }, () => ({ path: namespace, namespace }));
    b.onLoad({ filter: /.*/, namespace }, () => ({ contents, loader: 'js' }));
  };
  stub(/brandAssets/, 'export const civIconSvg = () => ""; export const brandIconSvg = () => "";');
  stub(/leaderPortraits/, 'export const leaderPortraitUrl = () => ""; export const leaderName = () => ""; export const civIconIdFromCivLabel = () => "";');
  stub(/muzyka-antyczna/, 'export const startVictoryMusic = () => {}; export const startDefeatMusic = () => {}; export const startBattleMusic = () => {};');
  stub(/brandTokenVars/, 'export const CIV_BRAND_SCOPE_VARS = {}; export const ensureBrandRootTokens = () => {};');
} };

await build({
  entryPoints: [join(here, 'entry.ts')], bundle: true, outfile: join(out, 'bundle.js'), format: 'iife', target: 'es2022',
  nodePaths: [deps], plugins: [plugin], logLevel: 'warning',
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.svg': 'dataurl', '.mp3': 'dataurl', '.css': 'empty' },
});
writeFileSync(join(out, 'index.html'), '<!doctype html><meta charset="utf-8"><body style="margin:0"><script src="bundle.js"></script></body>');
console.log('OK', out);
