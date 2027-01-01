// Compares two equally sized PNG frames (web.png vs rust.png) and writes a
// diff image. Metrics (RGB, 0–255):
// - MAE: mean |Δ| over channels and pixels;
// - RMSE;
// - BAD%: share of pixels whose max-channel |Δ| > BAD_DELTA;
// - SSIM: mean SSIM of the luminance over 8×8 windows (C1/C2 of Wang 2004);
// each reported for the whole frame and with the web sky decor (clouds)
// masked out: a pixel is "cloud" when the web pixel is a light, unsaturated
// grey (min channel ≥ 170, max−min ≤ 30) and the Rust pixel is not, and the
// web pixel lies inside a light blob: at least CLOUD_MIN_NEIGHBOURS of its 8
// neighbours are light grey in the web frame too (R-CLAUDE-R3D-ROI-SSIM-OKNA:
// sky puffs are blobs; one-pixel light edge / anti-aliasing lines of objects,
// e.g. the sand rim of a border band, are not clouds and stay measured).
// SSIM windows: a window with at most SSIM_MAX_MASKED masked pixels is
// measured on its unmasked pixels; a window with more is skipped. A measured
// rectangle with 0 SSIM windows is an explicit FAIL ("no SSIM window").
// Exit 1 when the masked metrics break the thresholds (see README).
// ROI gate (R-CLAUDE-R3D-WEB-COMPARE-ROI-20261222): `--roi scene.json` reads
// its `roi` list ({label, x, y, w, h} pixel rectangles around the scene
// objects, projected by tests/gpu_web_compare.rs) and measures every ROI with
// the same masked metrics and thresholds; any ROI over them → exit 1, even
// when the whole frame passes (objects are < 1% of the frame).
// A ROI with `cloudMask: false` is measured on every pixel
// (R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231, the terrain scenes): polar land
// (0xeef2f8) is itself a light grey blob, so the cloud mask would cut every
// dark Rust error on it out of the ROI. The scene must keep clouds off such a
// ROI itself.
// Shadow layer (R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223): a ROI with
// `layer: "shadow"` is measured, with the same metrics and thresholds, on the
// sun visibility instead of the frame. Per pixel, sums over RGB:
// 255 * (1 - (lit - frame) / max(lit - dark, SUN_MIN)), `lit` = the same frame
// without shadows, `dark` = the same frame with the sun light at 0; 255 = in
// the sun, 0 = in full shadow, always from frames of ONE renderer. Files next
// to the frames: <name>_lit.png, <name>_dark.png; a missing one is an error. A
// ROI with `casts: true` where the web layer shows no shadow is a FAIL (it
// would prove nothing).
// `--require-roi` (object scenes cities/units, R-CLAUDE-R3D-AA-PRESETY-20261222):
// a scene.json without a non-empty `roi` list is an explicit FAIL, not a
// silent frame-only PASS.
// Reference check (R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223):
// `--web-gl web-gl.json --quality <q> [--scene <name>]` compares the WebGL renderer and sample
// count read back from the page that drew web.png with reference.mjs
// (medium: SwiftShader, high: llvmpipe + MSAA 4x, without MSAA for the scenes
// with their own quality listed there); anything else, also a
// missing file, → FAIL. The read-back is stored in metrics.json `reference`.
// Usage: node compare.mjs <web.png> <rust.png> <diff.png> [--json out.json] [--roi scene.json] [--require-roi] [--web-gl web-gl.json --quality q [--scene name]]
// Needs `pngjs` resolvable (NODE_PATH=<work>/gra/node_modules).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expectedReference, referenceProblems } from './reference.mjs';

const BAD_DELTA = 48;
// Set from the measurement of R-CLAUDE-R3D-OFFSCREEN-B (masked: MAE 5.71,
// BAD% 9.16, SSIM 0.9243 on 24×16 / 640×400) with a margin; web→web is 0.
const THRESHOLDS = { maeMax: 8, badPctMax: 12, ssimMin: 0.9 };
// Method constants (not thresholds): cloud blob neighbourhood and the share of
// an 8×8 SSIM window that may be masked (16 of 64 = 25 %).
const CLOUD_MIN_NEIGHBOURS = 6;
const SSIM_MAX_MASKED = 16;
// Shadow layer: smallest sun contribution (sum of RGB, 8 levels per channel)
// used as the divisor, so faces turned away from the sun do not turn rounding
// into shadow. The ground of the scenes has 45-68.
const SUN_MIN = 24;

const args = process.argv.slice(2);
const [webPath, rustPath, diffPath] = args;
if (!webPath || !rustPath || !diffPath) {
  console.error('usage: compare.mjs <web.png> <rust.png> <diff.png> [--json out.json]');
  process.exit(2);
}
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const jsonOut = opt('--json');
const roiPath = opt('--roi');
const requireRoi = args.includes('--require-roi');
const require = createRequire(process.env.NODE_PATH ? `${process.env.NODE_PATH}/` : import.meta.url);
const { PNG } = require('pngjs');

const a = PNG.sync.read(readFileSync(webPath));
const b = PNG.sync.read(readFileSync(rustPath));
if (a.width !== b.width || a.height !== b.height) {
  console.error(`size mismatch: web ${a.width}x${a.height} rust ${b.width}x${b.height}`);
  process.exit(2);
}
const { width: W, height: H } = a;
const N = W * H;

const isCloud = (d, i) => {
  const mn = Math.min(d[i], d[i + 1], d[i + 2]);
  const mx = Math.max(d[i], d[i + 1], d[i + 2]);
  return mn >= 170 && mx - mn <= 30;
};
const webLight = new Uint8Array(N);
for (let p = 0; p < N; p++) webLight[p] = isCloud(a.data, p * 4) ? 1 : 0;
const lightNeighbours = (p) => {
  const x = p % W, y = (p - x) / W;
  let n = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if ((dx || dy) && x + dx >= 0 && x + dx < W && y + dy >= 0 && y + dy < H) n += webLight[p + dy * W + dx];
    }
  }
  return n;
};
const mask = new Uint8Array(N);
for (let p = 0; p < N; p++) {
  mask[p] = webLight[p] && !isCloud(b.data, p * 4) && lightNeighbours(p) >= CLOUD_MIN_NEIGHBOURS ? 1 : 0;
}

const luma = (d, p) => 0.299 * d[p * 4] + 0.587 * d[p * 4 + 1] + 0.114 * d[p * 4 + 2];

// `rect` = {x, y, w, h} (default: the whole frame).
function metrics(useMask, rect = { x: 0, y: 0, w: W, h: H }, da = a.data, db = b.data) {
  const X0 = rect.x, Y0 = rect.y, X1 = rect.x + rect.w, Y1 = rect.y + rect.h;
  const inRect = (p) => { const x = p % W, y = (p - x) / W; return x >= X0 && x < X1 && y >= Y0 && y < Y1; };
  let sum = 0, sq = 0, bad = 0, n = 0;
  for (let p = 0; p < N; p++) {
    if (!inRect(p)) continue;
    if (useMask && mask[p]) continue;
    n++;
    let m = 0;
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(da[p * 4 + c] - db[p * 4 + c]);
      sum += d; sq += d * d; m = Math.max(m, d);
    }
    if (m > BAD_DELTA) bad++;
  }
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2;
  let ssimSum = 0, windows = 0, partialWindows = 0;
  for (let y = Y0; y + 8 <= Y1; y += 8) {
    for (let x = X0; x + 8 <= X1; x += 8) {
      let ma = 0, mb = 0, masked = 0;
      const la = [], lb = [];
      for (let j = 0; j < 8; j++) {
        for (let i = 0; i < 8; i++) {
          const p = (y + j) * W + x + i;
          if (useMask && mask[p]) { masked++; continue; }
          la.push(luma(da, p)); lb.push(luma(db, p));
        }
      }
      if (masked > SSIM_MAX_MASKED) continue;
      const k0 = la.length;
      for (let k = 0; k < k0; k++) { ma += la[k]; mb += lb[k]; }
      ma /= k0; mb /= k0;
      let va = 0, vb = 0, cov = 0;
      for (let k = 0; k < k0; k++) {
        va += (la[k] - ma) ** 2; vb += (lb[k] - mb) ** 2; cov += (la[k] - ma) * (lb[k] - mb);
      }
      va /= k0 - 1; vb /= k0 - 1; cov /= k0 - 1;
      ssimSum += ((2 * ma * mb + C1) * (2 * cov + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
      if (masked) partialWindows++;
      windows++;
    }
  }
  return {
    pixels: n,
    mae: sum / (n * 3),
    rmse: Math.sqrt(sq / (n * 3)),
    badPct: (100 * bad) / n,
    ssim: windows ? ssimSum / windows : NaN,
    windows,
    partialWindows,
  };
}

// Sun visibility of the frame `framePath` (see the header).
function shadowLayer(framePath, frame) {
  const [lit, dark] = ['_lit', '_dark'].map((s) => {
    const f = framePath.replace(/\.png$/, `${s}.png`);
    if (!existsSync(f)) {
      console.error(`shadow layer: ${f} is missing`);
      process.exit(2);
    }
    return PNG.sync.read(readFileSync(f));
  });
  if ([lit, dark].some((i) => i.width !== W || i.height !== H)) {
    console.error(`shadow layer of ${framePath}: size mismatch`);
    process.exit(2);
  }
  const out = Buffer.alloc(N * 4, 255);
  const sum = (d, p) => d[p * 4] + d[p * 4 + 1] + d[p * 4 + 2];
  for (let p = 0; p < N; p++) {
    const drop = (sum(lit.data, p) - sum(frame, p)) / Math.max(sum(lit.data, p) - sum(dark.data, p), SUN_MIN);
    out.fill(Math.round(255 * Math.min(1, Math.max(0, 1 - drop))), p * 4, p * 4 + 3);
  }
  return out;
}

const full = metrics(false);
const masked = metrics(true);
const maskedPct = (100 * mask.reduce((s, v) => s + v, 0)) / N;

const diff = new PNG({ width: W, height: H });
for (let p = 0; p < N; p++) {
  let m = 0;
  for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(a.data[p * 4 + c] - b.data[p * 4 + c]));
  const v = Math.min(255, m * 2);
  diff.data.set(mask[p] ? [0, 0, 255, 255] : [v, v > 2 * BAD_DELTA ? 0 : v, v > 2 * BAD_DELTA ? 0 : v, 255], p * 4);
}
writeFileSync(diffPath, PNG.sync.write(diff));

const fmt = (m) =>
  `MAE=${m.mae.toFixed(2)} RMSE=${m.rmse.toFixed(2)} BAD%(>${BAD_DELTA})=${m.badPct.toFixed(2)} SSIM=${m.ssim.toFixed(4)} (px=${m.pixels}, windows=${m.windows}, partial=${m.partialWindows})${m.windows ? '' : ' no SSIM window'}`;
console.log(`frame ${W}x${H}`);
console.log(`FULL   ${fmt(full)}`);
console.log(`MASKED ${fmt(masked)} cloud mask=${maskedPct.toFixed(2)}%`);
const within = (m) =>
  m.pixels > 0 && m.windows > 0 &&
  m.mae <= THRESHOLDS.maeMax && m.badPct <= THRESHOLDS.badPctMax && m.ssim >= THRESHOLDS.ssimMin;
const framePass = within(masked);
console.log(`THRESHOLDS ${JSON.stringify(THRESHOLDS)} → FRAME ${framePass ? 'PASS' : 'FAIL'}`);
let roi = [];
let roiMissing = false;
if (requireRoi && !roiPath) {
  console.error('--require-roi without --roi scene.json');
  roiMissing = true;
}
if (roiPath) {
  const rects = JSON.parse(readFileSync(roiPath, 'utf8')).roi ?? [];
  if (requireRoi && (!Array.isArray(rects) || rects.length === 0)) {
    console.error(`ROI required but ${roiPath} has no \`roi\` rectangles → FAIL`);
    roiMissing = true;
  }
  const layers = rects.some((r) => r.layer === 'shadow')
    ? [shadowLayer(webPath, a.data), shadowLayer(rustPath, b.data)] : null;
  // Pixels of a ROI in shadow (visibility drop over BAD_DELTA).
  const shadowed = (layer, r) => {
    let n = 0;
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) if (layer[(y * W + x) * 4] < 255 - BAD_DELTA) n++;
    }
    return n;
  };
  for (const r of rects) {
    const ok = Number.isInteger(r.x) && Number.isInteger(r.y) && Number.isInteger(r.w) && Number.isInteger(r.h) &&
      r.x >= 0 && r.y >= 0 && r.w >= 8 && r.h >= 8 && r.x + r.w <= W && r.y + r.h <= H;
    if (!ok) {
      console.error(`bad ROI ${JSON.stringify(r)} (frame ${W}x${H})`);
      process.exit(2);
    }
    if (r.layer !== undefined && r.layer !== 'shadow') {
      console.error(`unknown ROI layer ${JSON.stringify(r)}`);
      process.exit(2);
    }
    if (r.cloudMask !== undefined && typeof r.cloudMask !== 'boolean') {
      console.error(`bad ROI cloudMask ${JSON.stringify(r)}`);
      process.exit(2);
    }
    const m = r.layer ? metrics(false, r, ...layers) : metrics(r.cloudMask !== false, r);
    const px = r.layer ? { webShadowPx: shadowed(layers[0], r), rustShadowPx: shadowed(layers[1], r) } : {};
    const p = within(m) && !(r.casts && px.webShadowPx === 0);
    roi.push({ ...r, ...px, masked: m, pass: p });
    const note = r.layer ? ` shadow px web=${px.webShadowPx} rust=${px.rustShadowPx}` : '';
    console.log(`ROI ${r.label} [${r.x},${r.y} ${r.w}x${r.h}] ${fmt(m)}${note} → ${p ? 'PASS' : 'FAIL'}`);
  }
  console.log(`ROI ${rects.length} rectangle(s) → ${roi.every((r) => r.pass) ? 'PASS' : 'FAIL'}`);
}
const roiPass = !roiMissing && roi.every((r) => r.pass);
let reference = null;
if (args.includes('--web-gl')) {
  const quality = opt('--quality');
  const scene = opt('--scene');
  const glPath = opt('--web-gl');
  const gl = glPath && existsSync(glPath) ? JSON.parse(readFileSync(glPath, 'utf8')) : null;
  const problems = referenceProblems(gl, quality, scene);
  const want = expectedReference(quality, scene);
  reference = { expected: want.name, expectedSamples: want.samples, ...gl, problems, pass: problems.length === 0 };
  console.log(`REFERENCE ${gl ? `${gl.renderer}, samples=${gl.samples}` : 'unknown'} (expected ${want.name}, samples=${want.samples}) → ${reference.pass ? 'PASS' : `FAIL: ${problems.join('; ')}`}`);
}
const referencePass = !reference || reference.pass;
const pass = framePass && roiPass && referencePass;
console.log(`RESULT frame=${framePass ? 'PASS' : 'FAIL'} roi=${roiPath || requireRoi ? (roiPass ? 'PASS' : 'FAIL') : 'n/a'} reference=${reference ? (referencePass ? 'PASS' : 'FAIL') : 'n/a'} → ${pass ? 'PASS' : 'FAIL'}`);
if (jsonOut) {
  writeFileSync(jsonOut, JSON.stringify({ full, masked, maskedPct, thresholds: THRESHOLDS, framePass, roi, roiMissing, roiPass, reference, pass }, null, 2));
}
process.exit(pass ? 0 : 1);
