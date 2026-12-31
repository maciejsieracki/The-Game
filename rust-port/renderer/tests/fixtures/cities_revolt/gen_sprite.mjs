// Writes (or with --check verifies) sprite_vectors.json, the web values of the revolt sprite.
// Usage: node gen_sprite.mjs <work-dir> [--check]
// The work dir is that of tools/web_compare/build-web.sh (pin 07d2fbd72, gra/ extracted with
// git archive, never the working tree). CHROMIUM_PATH defaults to /usr/bin/google-chrome.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const [work, flag] = process.argv.slice(2);
if (!work) {
  console.error('usage: gen_sprite.mjs <work-dir> [--check]');
  process.exit(2);
}
execFileSync(join(HERE, '../../../tools/web_compare/build-web.sh'), [work], { stdio: ['ignore', 'ignore', 'inherit'] });
const gra = join(work, 'gra');
copyFileSync(join(HERE, 'gen_sprite.ts'), join(gra, 'src/__gen_revolt_sprite.ts'));
const bundle = join(work, 'revolt_sprite.js');
execFileSync(join(gra, 'node_modules/.bin/esbuild'), [
  'src/__gen_revolt_sprite.ts', '--bundle', '--format=iife', `--outfile=${bundle}`,
  '--loader:.png=dataurl', '--loader:.jpg=dataurl', '--loader:.svg=text', '--loader:.glb=dataurl',
  '--define:import.meta.env.DEV=false', '--log-level=error',
], { cwd: gra, stdio: 'inherit' });

const require = createRequire(`${gra}/node_modules/`);
const { chromium } = require('playwright-core');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/google-chrome' });
let data;
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setContent('<!doctype html><html><body></body></html>');
  await page.addScriptTag({ content: readFileSync(bundle, 'utf8') });
  if (errors.length) throw new Error(errors.join('; '));
  data = await page.evaluate(() => window.__RUN());
} finally {
  await browser.close();
}
const sources = {};
for (const file of ['src/render/cities.ts', 'src/render/cityMapStatChip.ts']) {
  sources[`gra/${file}`] = createHash('sha256').update(readFileSync(join(gra, file))).digest('hex');
}
const text = `${JSON.stringify({ pin: '07d2fbd72', sources, ...data }, null, 1)}\n`;
const out = join(HERE, 'sprite_vectors.json');
if (flag === '--check') {
  if (readFileSync(out, 'utf8') !== text) {
    console.error('sprite_vectors.json differs from the web of the pin');
    process.exit(1);
  }
  console.log('sprite_vectors.json matches the pin');
} else {
  writeFileSync(out, text);
  console.log(`written ${out}`);
}
