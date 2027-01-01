// Renders map.json with the web buildScene (bundle from build-web.sh) in
// headless Chromium and writes web.png plus web-gl.json next to it (the WebGL
// renderer and sample count that really drew the frame).
// Usage: node render-web.mjs <bundle.js> <map.json> <out.png> [w h]
// Reference rasteriser (reference.mjs): SwiftShader in medium, Mesa llvmpipe
// with MSAA 4x (none in a scene with its own lower quality) at
// WEB_COMPARE_QUALITY=high (needs the package libegl1, which
// brings libegl-mesa0 and mesa-libgallium). Anything else exits non-zero; there
// is no fallback.
// Env: WEB_COMPARE_SCENE_JSON = scene.json (fog / cities / units) of the
// Rust test; absent = map only.
// WEB_COMPARE_SCENE_NAME = scene name, for the scenes with their own quality in
// reference.mjs (absent = the rule of every other scene).
// WEB_COMPARE_ANGLE = another ANGLE backend (`swiftshader` / `gl-egl`), a
// diagnostic to tell a rasteriser artefact from a port defect
// (R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223): the frame is written, but
// compare.mjs prints its metrics and FAILs it when it is not the reference.
// Never set in CI.
// Needs `playwright-core` resolvable (NODE_PATH=<work>/gra/node_modules) and
// CHROMIUM_PATH (defaults to /usr/bin/google-chrome).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { expectedReference, referenceProblems } from './reference.mjs';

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
// WEB_COMPARE_QUALITY=high → buildScene({ renderQuality: 'high' }) (antialias, shadows).
const quality = process.env.WEB_COMPARE_QUALITY;
const sceneName = process.env.WEB_COMPARE_SCENE_NAME;
const diagnostic = process.env.WEB_COMPARE_ANGLE;
const angle = diagnostic || expectedReference(quality, sceneName).angle;
const browser = await chromium.launch({
  executablePath: exe,
  // --enable-unsafe-swiftshader (also a Playwright default argument) only for
  // SwiftShader itself: with it Chromium falls back to SwiftShader when the EGL
  // driver does not load (caught below too, by the WebGL read-back).
  args: [
    '--use-gl=angle', `--use-angle=${angle}`, '--ignore-gpu-blocklist',
    ...(angle === 'swiftshader' ? ['--enable-unsafe-swiftshader'] : []),
  ],
  ignoreDefaultArgs: angle === 'swiftshader' ? [] : ['--enable-unsafe-swiftshader'],
  // Mesa: the software rasteriser also on a machine with a GPU.
  env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe' },
});
try {
  const scenePath = process.env.WEB_COMPARE_SCENE_JSON;
  const scene = scenePath && existsSync(scenePath) ? JSON.parse(readFileSync(scenePath, 'utf8')) : {};
  // `deviceScaleFactor` of the page (`devicePixelRatio`): `hidpi.scale` of the
  // `hidpi_*` scenes, `dpr` of the `zoom_*` scenes, else 1.
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: scene.hidpi?.scale ?? scene.dpr ?? 1 });
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(`[page] ${m.text()}`);
    else if (m.text().startsWith('hidpi web:')) console.log(m.text());
  });
  await page.setContent(
    `<!doctype html><html><body style="margin:0;overflow:hidden">` +
      `<canvas id="c" style="display:block;width:${w}px;height:${h}px"></canvas></body></html>`,
  );
  await page.evaluate(
    ([m, q]) => { window.__MAP = m; window.__OPTS = q ? { renderQuality: q } : undefined; },
    [JSON.parse(readFileSync(mapPath, 'utf8')), quality],
  );
  await page.evaluate((s) => { window.__SCENE = s; }, scene);
  await page.addScriptTag({ content: readFileSync(bundle, 'utf8') });
  await page.waitForFunction(() => window.__DONE || window.__ERR, null, { timeout: 600000 });
  const err = await page.evaluate(() => window.__ERR);
  if (err) throw new Error(err);
  const { png, lit, dark, before, cam, gl, info } = await page.evaluate(() => (
    { png: window.__PNG, lit: window.__PNG_LIT, dark: window.__PNG_DARK, before: window.__PNG_BEFORE,
      cam: window.__CAM, gl: window.__GL, info: window.__INFO }));
  const save = (path, url) => writeFileSync(path, Buffer.from(url.split(',')[1], 'base64'));
  save(out, png);
  // Ends of the shadow layer (scenes with a `layer` ROI, see compare.mjs).
  if (lit) save(out.replace(/\.png$/, '_lit.png'), lit);
  if (dark) save(out.replace(/\.png$/, '_dark.png'), dark);
  // The frame before the breach (battle_breach_*), to look at.
  if (before) save(out.replace(/\.png$/, '_before.png'), before);
  console.log(`web camera ${JSON.stringify(cam)}`);
  // What the web's own rules computed (march, territory), for the log only.
  if (info) console.log(`web result ${JSON.stringify(info)}`);
  const readBack = { quality: quality || 'medium', angle, ...gl };
  writeFileSync(join(dirname(out), 'web-gl.json'), JSON.stringify(readBack, null, 2));
  console.log(`web reference quality=${readBack.quality} drawn=${gl.renderQuality} samples=${gl.samples} renderer=${gl.renderer}`);
  const problems = referenceProblems(readBack, quality, sceneName);
  if (problems.length) {
    console.error(`web reference is not ${expectedReference(quality, sceneName).name}: ${problems.join('; ')}`);
    if (!diagnostic) process.exitCode = 3;
  }
} finally {
  await browser.close();
}
