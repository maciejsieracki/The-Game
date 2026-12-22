// Compares two equally sized PNG frames (web.png vs rust.png) and writes a
// diff image. Metrics (RGB, 0–255):
// - MAE: mean |Δ| over channels and pixels;
// - RMSE;
// - BAD%: share of pixels whose max-channel |Δ| > BAD_DELTA;
// - SSIM: mean SSIM of the luminance over 8×8 windows (C1/C2 of Wang 2004);
// each reported for the whole frame and with the web sky decor (clouds)
// masked out: a pixel is "cloud" when the web pixel is a light, unsaturated
// grey (min channel ≥ 170, max−min ≤ 30) and the Rust pixel is not.
// Exit 1 when the masked metrics break the thresholds (see README).
// Usage: node compare.mjs <web.png> <rust.png> <diff.png> [--json out.json]
// Needs `pngjs` resolvable (NODE_PATH=<work>/gra/node_modules).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const BAD_DELTA = 48;
// Set from the measurement of R-CLAUDE-R3D-OFFSCREEN-B (masked: MAE 5.71,
// BAD% 9.16, SSIM 0.9243 on 24×16 / 640×400) with a margin; web→web is 0.
const THRESHOLDS = { maeMax: 8, badPctMax: 12, ssimMin: 0.9 };

const args = process.argv.slice(2);
const [webPath, rustPath, diffPath] = args;
if (!webPath || !rustPath || !diffPath) {
  console.error('usage: compare.mjs <web.png> <rust.png> <diff.png> [--json out.json]');
  process.exit(2);
}
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;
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
const mask = new Uint8Array(N);
for (let p = 0; p < N; p++) mask[p] = isCloud(a.data, p * 4) && !isCloud(b.data, p * 4) ? 1 : 0;

const luma = (d, p) => 0.299 * d[p * 4] + 0.587 * d[p * 4 + 1] + 0.114 * d[p * 4 + 2];

function metrics(useMask) {
  let sum = 0, sq = 0, bad = 0, n = 0;
  for (let p = 0; p < N; p++) {
    if (useMask && mask[p]) continue;
    n++;
    let m = 0;
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(a.data[p * 4 + c] - b.data[p * 4 + c]);
      sum += d; sq += d * d; m = Math.max(m, d);
    }
    if (m > BAD_DELTA) bad++;
  }
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2;
  let ssimSum = 0, windows = 0;
  for (let y = 0; y + 8 <= H; y += 8) {
    for (let x = 0; x + 8 <= W; x += 8) {
      let skip = false, ma = 0, mb = 0;
      const la = [], lb = [];
      for (let j = 0; j < 8 && !skip; j++) {
        for (let i = 0; i < 8; i++) {
          const p = (y + j) * W + x + i;
          if (useMask && mask[p]) { skip = true; break; }
          la.push(luma(a.data, p)); lb.push(luma(b.data, p));
        }
      }
      if (skip) continue;
      for (let k = 0; k < 64; k++) { ma += la[k]; mb += lb[k]; }
      ma /= 64; mb /= 64;
      let va = 0, vb = 0, cov = 0;
      for (let k = 0; k < 64; k++) {
        va += (la[k] - ma) ** 2; vb += (lb[k] - mb) ** 2; cov += (la[k] - ma) * (lb[k] - mb);
      }
      va /= 63; vb /= 63; cov /= 63;
      ssimSum += ((2 * ma * mb + C1) * (2 * cov + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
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
  };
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
  `MAE=${m.mae.toFixed(2)} RMSE=${m.rmse.toFixed(2)} BAD%(>${BAD_DELTA})=${m.badPct.toFixed(2)} SSIM=${m.ssim.toFixed(4)} (px=${m.pixels}, windows=${m.windows})`;
console.log(`frame ${W}x${H}`);
console.log(`FULL   ${fmt(full)}`);
console.log(`MASKED ${fmt(masked)} cloud mask=${maskedPct.toFixed(2)}%`);
const pass =
  masked.mae <= THRESHOLDS.maeMax && masked.badPct <= THRESHOLDS.badPctMax && masked.ssim >= THRESHOLDS.ssimMin;
console.log(`THRESHOLDS ${JSON.stringify(THRESHOLDS)} → ${pass ? 'PASS' : 'FAIL'}`);
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ full, masked, maskedPct, thresholds: THRESHOLDS, pass }, null, 2));
process.exit(pass ? 0 : 1);
