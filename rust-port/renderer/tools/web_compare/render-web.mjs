// Renders map.json with the web buildScene (bundle from build-web.sh) in
// headless Chromium (SwiftShader WebGL) and writes web.png.
// Usage: node render-web.mjs <bundle.js> <map.json> <out.png> [w h]
// Env: WEB_COMPARE_SCENE_JSON = scene.json (fog / cities / units) of the
// Rust test; absent = map only.
// WEB_COMPARE_ANGLE = ANGLE backend (default `swiftshader`, the reference of
// the thresholds). `gl-egl` renders the same page with Mesa llvmpipe: a
// diagnostic to tell a rasteriser artefact from a port defect
// (R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223); never set in CI.
// Needs `playwright-core` resolvable (NODE_PATH=<work>/gra/node_modules) and
// CHROMIUM_PATH (defaults to /usr/bin/google-chrome).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const [bundle, mapPath, out, w = '640', h = '400'] = process.argv.slice(2);
if (!bundle || !mapPath || !out) {
  console.error('usage: render-web.mjs <bundle.js> <map.json> <out.png> [w h]');
  process.exit(2);
}
const exe = process.env.CHROMIUM_PATH ?? '/usr/bin/google-chrome';
if (!existsSync(exe)) {
  console.error(`CHROMIUM_PATH not found: ${exe}`);
  process.exit(2);
}
const require = createRequire(process.env.NODE_PATH ? `${process.env.NODE_PATH}/` : import.meta.url);
const { chromium } = require('playwright-core');
const angle = process.env.WEB_COMPARE_ANGLE ?? 'swiftshader';
const browser = await chromium.launch({
  executablePath: exe,
  args: ['--use-gl=angle', `--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error') console.error(`[page] ${m.text()}`); });
  await page.setContent(
    `<!doctype html><html><body style="margin:0;overflow:hidden">` +
      `<canvas id="c" style="display:block;width:${w}px;height:${h}px"></canvas></body></html>`,
  );
  // WEB_COMPARE_QUALITY=high → buildScene({ renderQuality: 'high' }) (antialias, shadows).
  const quality = process.env.WEB_COMPARE_QUALITY;
  await page.evaluate(
    ([m, q]) => { window.__MAP = m; window.__OPTS = q ? { renderQuality: q } : undefined; },
    [JSON.parse(readFileSync(mapPath, 'utf8')), quality],
  );
  const scenePath = process.env.WEB_COMPARE_SCENE_JSON;
  const scene = scenePath && existsSync(scenePath) ? JSON.parse(readFileSync(scenePath, 'utf8')) : {};
  await page.evaluate((s) => { window.__SCENE = s; }, scene);
  await page.addScriptTag({ content: readFileSync(bundle, 'utf8') });
  await page.waitForFunction(() => window.__DONE || window.__ERR, null, { timeout: 600000 });
  const err = await page.evaluate(() => window.__ERR);
  if (err) throw new Error(err);
  const { png, cam } = await page.evaluate(() => ({ png: window.__PNG, cam: window.__CAM }));
  writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
  console.log(`web camera ${JSON.stringify(cam)}`);
} finally {
  await browser.close();
}
