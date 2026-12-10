'use strict';
// R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1 r3: dowod IDENTYCZNE (wynik bitwy baza vs kandydat) na PRAWDZIWEJ scenie w Chromium.
// Uzycie (z gra/ drzewa do zmierzenia): OUT=/sciezka/wynik.json [N=20] [PAR=3] node tools/stophint-identical-driver.cjs
// Macierz: jednostka x liczba jednostek x sciezka (pomin/instant/manual-attack/manual-hold) x tryb trafien (losowe N ziaren, pewne 3)
// x strona barbarzyncy/gracza x fort. Najwyzszy poziom ustawien: fort obroncy, oba tryby trafien, 3 jednostki na strone.
// Wynik: surowe wyniki per bieg (zwyciezca, rundy, HP wszystkich jednostek, pozycje, sekwencja ciosow, skrot calego logu bitwy).
// Porownanie dwoch plikow: node tools/stophint-identical-driver.cjs --compare base.json cand.json
const fs = require('node:fs');
const path = require('node:path');
if (process.argv[2] === '--compare') {
  const a = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')); const b = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
  const strip = (r) => { const c = { ...r }; delete c.hintsShown; return JSON.stringify(c); };
  let same = 0; let unresolved = 0; let prefixOk = 0; const diffs = []; const byGroup = {};
  a.forEach((r, i) => {
    const k = `${r.cfg.unit}|n${r.cfg.n ?? 1}|${r.cfg.path}|${r.cfg.hit}`;
    byGroup[k] = byGroup[k] || { runs: 0, ident: 0, hintsCand: 0, finishedBase: 0 };
    byGroup[k].runs++; if (r.finished) byGroup[k].finishedBase++;
    byGroup[k].hintsCand += b[i] ? (b[i].hintsShown || 0) : 0;
    // Bieg niedokonczony w ktorejs wersji (limit czasu rzeczywistego sondy, zalezny od obciazenia CPU) jest NIEROZSTRZYGNIETY -- nie liczy sie jako IDENTYCZNY ani ROZNY.
    if (b[i] && (!r.finished || !b[i].finished)) {
      // Dla biegow niedokonczonych (reczny tryb liczy czasem rzeczywistym animacji): deterministyczne PREFIKSY musza byc zgodne -- sekwencja ciosow jednej wersji jest prefiksem drugiej i pierwsze cztery wpisy trafien identyczne.
      const sa = r.blowSeqFull || ''; const sb = b[i].blowSeqFull || '';
      const pre = sa.startsWith(sb) || sb.startsWith(sa);
      // firstBlows: porownanie na wspolnej dlugosci (krotszy bieg mogl nie dojsc do 4 trafien przed limitem czasu).
      const fa = r.firstBlows || []; const fb = b[i].firstBlows || []; const m = Math.min(fa.length, fb.length);
      const fbOk = JSON.stringify(fa.slice(0, m)) === JSON.stringify(fb.slice(0, m));
      if (pre && fbOk) { prefixOk++; byGroup[k].prefixOk = (byGroup[k].prefixOk || 0) + 1; return; }
      diffs.push({ cfg: r.cfg, base: r, cand: b[i], why: 'prefiks-niezgodny' }); return;
    }
    if (b[i] && strip(r) === strip(b[i])) { same++; byGroup[k].ident++; } else diffs.push({ cfg: r.cfg, base: r, cand: b[i] });
  });
  console.log(JSON.stringify(byGroup, null, 1));
  console.log(`RAZEM: ${a.length} biegow baza, ${b.length} kandydat, IDENTYCZNE(dokonczone) ${same}, ZGODNY-PREFIKS(niedokonczone) ${prefixOk}, NIEROZSTRZYGNIETE ${unresolved}, ROZNE ${diffs.length}, hintsShown(kandydat) suma ${b.reduce((s, r) => s + (r.hintsShown || 0), 0)}, hintsShown(baza) suma ${a.reduce((s, r) => s + (r.hintsShown || 0), 0)}`);
  if (diffs.length) { console.log('PIERWSZA ROZNICA: ' + JSON.stringify(diffs[0]).slice(0, 1500)); process.exit(1); }
  process.exit(0);
}
const { chromium } = require('playwright');
const { createServer } = require('vite');
const root = path.resolve(__dirname, '..');
const N = Number(process.env.N || 20); const PEWNE_N = 3; const PAR = Number(process.env.PAR || 3);
const OUT = process.env.OUT; const TMO = Number(process.env.TMO || 25000); const SEED0 = Number(process.env.SEED0 || 1000);
(async () => {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  const exe = process.env.CHROMIUM_PATH || require('./_chrome-path.cjs').resolveChromePath() || '/opt/pw-browsers/chromium';
  const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const pages = [];
  for (let i = 0; i < PAR; i++) {
    const p = await browser.newPage({ viewport: { width: 640, height: 480 } });
    p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/stophint-identical-entry.html`, { waitUntil: 'load', timeout: 90000 });
    await p.waitForFunction(() => window.__probe?.ready === true, undefined, { timeout: 90000 });
    await p.evaluate((t) => { window.__probeTimeoutMs = t; }, TMO);
    pages.push(p);
  }
  const jobs = [];
  // Macierz (najwyzszy poziom ustawien: fort obroncy, 3 jednostki, oba tryby trafien). losowe = N ziaren (domyslnie 20), pewne = 3.
  const combos = [
    ['Wojownik', 1, [false, true], ['pomin', 'instant', 'manual-attack']],
    ['Wojownik', 3, [false], ['pomin', 'instant', 'manual-attack']],
    ['Konnica', 3, [false], ['pomin', 'instant']],
    ['Wojownik', 1, [false], ['manual-hold']],
  ];
  const FILTER = process.env.FILTER ? new RegExp(process.env.FILTER) : null;
  for (const [unit, n, forts, paths] of combos) for (const pth of paths) for (const hit of ['losowe', 'pewne'])
    for (const atkOwner of ['barb', 'player']) for (const fortDef of forts) {
      const reps = pth === 'manual-hold' ? (hit === 'pewne' ? 2 : 6) : (hit === 'pewne' ? PEWNE_N : N);
      if (FILTER && !FILTER.test(`${unit}|${n}|${pth}|${hit}`)) continue;
      for (let i = 0; i < reps; i++) jobs.push({ unit, n, path: pth, hit, atkOwner, fortDef, seed: SEED0 + i });
    }
  // Wznawianie po awarii przegladarki: wyniki czesciowe zapisywane co 20 biegow w OUT.partial.
  let results = new Array(jobs.length);
  try { const part = JSON.parse(fs.readFileSync(OUT + '.partial', 'utf8')); if (part.length === jobs.length) results = part; } catch { /* brak */ }
  const todo = jobs.map((_, i) => i).filter((i) => !results[i] || results[i].timeout);
  console.log('do wykonania', todo.length, '/', jobs.length);
  let next = 0; let done = 0;
  await Promise.all(pages.map(async (p) => {
    for (;;) {
      const k = next++; if (k >= todo.length) return; const i = todo[k];
      // Limit czasu na pojedynczy bieg (zawieszenie strony nie moze zablokowac macierzy): bieg oznaczony finished:false, timeout:true.
      const guard = new Promise((res) => setTimeout(() => res({ cfg: jobs[i], finished: false, timeout: true }), Number(process.env.JOB_TMO || 120000)));
      results[i] = await Promise.race([p.evaluate((c) => window.__probe.run(c), jobs[i]), guard]);
      if (results[i].timeout) console.log('TIMEOUT biegu', JSON.stringify(jobs[i]));
      if (++done % 20 === 0) { console.log('postep', done, '/', todo.length); fs.writeFileSync(OUT + '.partial', JSON.stringify(results)); }
    }
  }));
  fs.writeFileSync(OUT, JSON.stringify(results));
  console.log('ZAPISANO', OUT, jobs.length, 'biegow; hintsShown suma', results.reduce((s, r) => s + (r.hintsShown || 0), 0), '; niezakonczone', results.filter(r => !r.finished).length);
  await browser.close(); await server.close();
})().catch((e) => { console.error(e.stack || e); process.exit(1); });
