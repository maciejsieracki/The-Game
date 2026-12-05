'use strict';
/**
 * seed-world-sort-browser.cjs -- R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1 (runda 3).
 * To samo co seed-world-sort-test.cjs, ale w Chromium (strona + dedykowany Worker), bo A/B wystepuje tylko w Chromium.
 * Uzycie: node tools/seed-world-sort-browser.cjs [iteracje]   (JS_FLAGS=... -> --js-flags)
 */
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');
const N = Number(process.argv[2] || 300000);
const BODY = `
function mulberry32(seed) { let s = seed >>> 0; return () => { s += 0x6d2b79f5; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function run(N) {
  const base = []; for (let i = 0; i < 8; i++) base.push({ q: 10 + i, r: 20 + (i % 3), d: 1 + (i % 2) });
  function once(seed) { const rand = mulberry32(seed); const arr = base.map((o) => ({ ...o })); let calls = 0; arr.sort((a, b) => { calls++; return a.d - b.d || rand() * 2 - 1; }); return calls + ':' + arr.map((o) => o.q).join(','); }
  // WZORZEC POPRAWIONY (sortByKeyWithRandomTiebreak z gen-helpers.ts): jeden klucz losowy na element PRZED sortem,
  // komparator spojny (a.p - b.p || a.t - b.t || a.i - b.i) -> wynik nie zalezy od implementacji/tieru sortowania.
  function onceFixed(seed) { const rand = mulberry32(seed); const keyed = base.map((o, i) => ({ x: { ...o }, p: o.d, t: rand(), i })); keyed.sort((a, b) => a.p - b.p || a.t - b.t || a.i - b.i); return keyed.map((k) => k.x.q).join(','); }
  const ref = once(12345); let mism = 0; const seen = {};
  for (let i = 0; i < N; i++) { const r = once(12345); if (r !== ref) { mism++; seen[r] = (seen[r] || 0) + 1; } }
  const refF = onceFixed(12345); let mismF = 0; const seenF = {};
  for (let i = 0; i < N; i++) { const r = onceFixed(12345); if (r !== refF) { mismF++; seenF[r] = (seenF[r] || 0) + 1; } }
  return { N, old: { ref, mism, seen }, fixed: { ref: refF, mism: mismF, seen: seenF }, ua: (typeof navigator !== 'undefined' ? navigator.userAgent : '') };
}
`;
(async () => {
  const args = ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'].concat(process.env.JS_FLAGS ? ['--js-flags=' + process.env.JS_FLAGS] : []);
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/google-chrome', args });
  const page = await browser.newPage();
  await page.goto('about:blank');
  const main = await page.evaluate(new Function(BODY + 'return run(' + N + ');'));
  const worker = await page.evaluate(async ([body, n]) => {
    const blob = new Blob([body + 'self.onmessage = () => self.postMessage(run(' + n + '));'], { type: 'text/javascript' });
    const w = new Worker(URL.createObjectURL(blob));
    return await new Promise((res) => { w.onmessage = (e) => res(e.data); w.postMessage(1); });
  }, [BODY, N]);
  console.log(JSON.stringify({ main, worker }));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(2); });
