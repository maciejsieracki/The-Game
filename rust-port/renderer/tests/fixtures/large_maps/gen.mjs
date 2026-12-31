// R-CLAUDE-R3D-D1-MAPA-DUZA-UPROSZCZENIA-20261230: writes vectors.json from
// the web `buildScene` of the pin (see README.md).
// usage: node gen.mjs <work-dir of build-web.sh> <maps-dir> <out vectors.json>
// Env: CHROMIUM_PATH (default /usr/bin/google-chrome).
import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [work, maps, out] = process.argv.slice(2);
if (!work || !maps || !out) {
  console.error('usage: node gen.mjs <work-dir> <maps-dir> <vectors.json>');
  process.exit(2);
}
const here = dirname(fileURLToPath(import.meta.url));
const gra = join(work, 'gra');
copyFileSync(join(here, 'gen_entry.ts'), join(gra, 'src', '__large_map_gen_entry.ts'));
const bundle = join(work, 'large_map_gen.js');
execFileSync(join(gra, 'node_modules/.bin/esbuild'), [
  'src/__large_map_gen_entry.ts', '--bundle', '--format=iife', `--outfile=${bundle}`,
  '--loader:.png=dataurl', '--loader:.jpg=dataurl', '--loader:.svg=text', '--loader:.glb=dataurl',
  '--define:import.meta.env.DEV=false', '--log-level=error',
], { cwd: gra, stdio: 'inherit' });

const require = createRequire(`${gra}/node_modules/`);
const { chromium } = require('playwright-core');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const cases = {};
try {
  for (const { name, detail } of JSON.parse(readFileSync(join(maps, 'cases.json'), 'utf8'))) {
    const page = await browser.newPage({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 1 });
    await page.setContent('<!doctype html><html><body style="margin:0"><canvas id="c" '
      + 'style="display:block;width:640px;height:400px"></canvas></body></html>');
    await page.evaluate(([m, d]) => { window.__MAP = m; window.__DETAIL = d; },
      [JSON.parse(readFileSync(join(maps, `${name}.json`), 'utf8')), detail]);
    await page.addScriptTag({ content: readFileSync(bundle, 'utf8') });
    await page.waitForFunction(() => window.__DONE || window.__ERR, null, { timeout: 600000 });
    const err = await page.evaluate(() => window.__ERR);
    if (err) throw new Error(`${name}: ${err}`);
    cases[name] = await page.evaluate(() => window.__OUT);
    console.log(`${name}: ${cases[name].hexes} hexes`);
    await page.close();
  }
} finally {
  await browser.close();
}
// One case per line.
const body = Object.entries(cases).map(([n, v]) => `${JSON.stringify(n)}:${JSON.stringify(v)}`).join(',\n');
writeFileSync(out, `{"generator":"tests/fixtures/large_maps/gen.mjs","pin":"07d2fbd72","cases":{\n${body}\n}}\n`);
