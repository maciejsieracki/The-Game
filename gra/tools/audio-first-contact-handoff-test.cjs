'use strict';
/**
 * audio-first-contact-handoff-test.cjs — R-WEB-AUDIO-FIRST-CONTACT-INTRO-STOP-ON-AUDIENCE-Q1
 *
 * Realny headless Chromium. Bundle Vite z malego wejscia (w katalogu scratch, poza repo)
 * wola PRAWDZIWE moduly muzyka-antyczna.ts i civWelcomeScreen.ts. Instrumentacja
 * window.Audio liczy elementy <audio>, ktore REALNIE graja (oś czasu co 40 ms).
 *
 * Scenariusze (stan graniczny = JEDNA muzyka naraz):
 *  S1 przywitanie grecy -> audiencja grecy: przywitanie zatrzymane (zniknie z osi czasu
 *     <1,0 s po kliknieciu), gra negocjacje grecy; max 1 grajacy; bez muzyki gry.
 *  S2 szybkie klikniecie w trakcie fade-in przywitania (300 ms): po 4,5 s sam utwor negocjacji.
 *  S3 zamkniecie ekranu przywitania bez wejscia w audiencje: wraca muzyka gry.
 *  S4 ponowne startDiplomacyMusic(ta sama cywilizacja) przy grajacych negocjacjach: bez restartu
 *     przywitania (zadnej probki z 'grecy_przywitanie' w 2,5 s), max 1 grajacy.
 *  S5 wiele cywilizacji pod rzad (rzymianie -> grecy -> audiencja grecy): max 1 grajacy w calym
 *     przebiegu; koncowy stan poprawny.
 *  S6 muzyka gry nie byla wlaczona: przywitanie + audiencja = cisza.
 *  W5 zero pageerror / console.error (poza 404).
 *
 * Wariant (--variant=): orig = biezacy kod (oczekiwane 0 FAIL); base = muzyka-antyczna.ts z
 * origin/main e3463095e (oczekiwane FAIL — blad odtworzony); mutacje na kodzie biezacym
 * (oczekiwane FAIL — dowod, ze test je wykrywa):
 *   m1  przywitanie nie cichnie (audiencja startuje od razu obok niego)
 *   m2  callback zatrzymania nigdy nie wywolany (audiencja nie startuje)
 *   m3  brak przekazania przywitanie->negocjacje (stara sciezka: przywitanie gra dalej)
 *   m4  brak wczesnego no-op dla negocjacji tej samej cywilizacji (przywitanie od nowa)
 *
 * Usage (z gra/): node tools/audio-first-contact-handoff-test.cjs [--variant=orig] [scratchDirAbs]
 * Wymaga: vite (env VITE_DIR = katalog pakietu vite; domyslnie gra/node_modules/vite),
 *         playwright (require albo /opt/node22/lib/node_modules/playwright), chromium.
 * Wariant base wymaga repozytorium z obiektem BASE_SHA.
 */
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const { execFileSync, execSync } = require('child_process');

const GRA_DIR = path.resolve(__dirname, '..');
const BASE_SHA = 'e3463095e16619133f7e09ba83816f4103404f39';
const variantArg = (process.argv.find((a) => a.startsWith('--variant=')) || '--variant=orig').slice('--variant='.length);
const positional = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const SCRATCH = positional[0] || path.join(os.tmpdir(), 'audio-first-contact-' + variantArg + '-' + process.pid);
const DIST = path.join(SCRATCH, 'dist');
const VITE_DIR = process.env.VITE_DIR || path.join(GRA_DIR, 'node_modules', 'vite');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.css': 'text/css', '.json': 'application/json' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const toPosix = (p) => p.split(path.sep).join('/');

let pass = 0;
let fail = 0;
function assert(label, cond, detail) {
  if (cond) { pass++; console.log(`  OK  ${label}`); }
  else {
    fail++;
    console.error(` FAIL ${label}` + (detail !== undefined ? ' -- ' + JSON.stringify(detail) : ''));
  }
}

/** Zrodlo muzyka-antyczna.ts dla wariantu. */
function variantSource() {
  let src = variantArg === 'base'
    ? execFileSync('git', ['-C', GRA_DIR, 'show', `${BASE_SHA}:gra/src/audio/muzyka-antyczna.ts`], { encoding: 'utf8' })
    : fs.readFileSync(path.join(GRA_DIR, 'src', 'audio', 'muzyka-antyczna.ts'), 'utf8');
  if (variantArg === 'orig') return src;
  // Importy wzgledne -> absolutne (kopia lezy w scratch, nie obok filePlayer.ts).
  src = src.replace(/from '(\.\.?\/[^']+)'/g, (_, p) => `from '${toPosix(path.resolve(GRA_DIR, 'src', 'audio', p))}'`);
  if (variantArg === 'base') return src;
  const rep = (a, b) => {
    const n = src.split(a).length - 1;
    if (n !== 1) throw new Error(`mutacja ${variantArg}: wzorzec wystepuje ${n}x`);
    src = src.replace(a, b);
  };
  const followBlock = [
    '    greet.stop(() => {',
    '      if (overlayActive !== follow) return; // w międzyczasie zatrzymano dyplomację',
    '      follow.setVolume(volume);',
    '      follow.startWithFadeIn(DIPLOMACY_FADE_IN_MS);',
    '    });',
  ].join('\n');
  const body = [
    '      if (overlayActive !== follow) return; // w międzyczasie zatrzymano dyplomację',
    '      follow.setVolume(volume);',
    '      follow.startWithFadeIn(DIPLOMACY_FADE_IN_MS);',
  ].join('\n');
  if (variantArg === 'm1') rep(followBlock, ['    (() => {', body, '    })();'].join('\n'));
  else if (variantArg === 'm2') rep(followBlock, ['    greet.stop(() => {});', '    const _nigdy = () => {', body, '    };'].join('\n'));
  else if (variantArg === 'm3') rep('  if (follow !== null && overlayActive !== null) {', '  if (false) {');
  else if (variantArg === 'm4') rep('  if (isCivNegotiationPlaylist(overlayActive, civId)) {', '  if (false) {');
  else throw new Error('nieznany wariant: ' + variantArg);
  return src;
}

function writeHarness() {
  fs.rmSync(SCRATCH, { recursive: true, force: true });
  fs.mkdirSync(SCRATCH, { recursive: true });
  const mutFile = path.join(SCRATCH, 'mut', 'muzyka-antyczna.ts');
  const mutActive = variantArg !== 'orig';
  if (mutActive) {
    fs.mkdirSync(path.dirname(mutFile), { recursive: true });
    fs.writeFileSync(mutFile, variantSource());
  }
  fs.writeFileSync(path.join(SCRATCH, 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>handoff</title></head>\n' +
    '<body><script type="module" src="./entry.ts"></script></body></html>\n');
  const m = (f) => toPosix(path.join(GRA_DIR, 'src', f));
  fs.writeFileSync(path.join(SCRATCH, 'entry.ts'), [
    `import { startMusic, startDiplomacyMusic, stopDiplomacyMusic, isMusicPlaying } from '${m('audio/muzyka-antyczna')}';`,
    `import { showCivWelcomeScreen } from '${m('ui/civWelcomeScreen')}';`,
    'const Orig = window.Audio;',
    'const all: HTMLAudioElement[] = [];',
    'function A(...a: any[]) { const e = new (Orig as any)(...a); all.push(e); return e; }',
    '(A as any).prototype = (Orig as any).prototype;',
    '(window as any).Audio = A;',
    'const probe = () => all.filter((e) => !e.paused && e.hasAttribute("src")).map((e) => ({',
    '  t: e.currentTime, vol: e.volume, src: e.src.slice(-60),',
    '}));',
    '(window as any).__probe = probe;',
    '(window as any).__music = () => isMusicPlaying();',
    '(window as any).__startGameMusic = () => startMusic("mapa");',
    '(window as any).__openWelcome = (civ: string, otherCiv: string) => {',
    '  showCivWelcomeScreen({',
    '    ownerId: 1, civKey: civ, friendly: true, seed: 1, era: 1, leaderName: null, playMusic: true,',
    '    onAudience: () => { startDiplomacyMusic(otherCiv); },',
    '    onClose: () => {},',
    '  } as any);',
    '};',
    '(window as any).__clickAudience = () => (document.querySelector(\'[data-cww="audience"]\') as HTMLElement | null)?.click();',
    '(window as any).__clickClose = () => (document.querySelector(\'[data-cww="close"]\') as HTMLElement | null)?.click();',
    '(window as any).__closeAudience = () => stopDiplomacyMusic();',
    '(window as any).__startSame = (civ: string) => startDiplomacyMusic(civ);',
    '(window as any).__ready = true;',
    '',
  ].join('\n'));
  // Plugin: kazdy import konczacy sie na muzyka-antyczna trafia do kopii wariantu (jeden modul w bundle).
  fs.writeFileSync(path.join(SCRATCH, 'vite.config.mjs'),
    `import { defineConfig } from ${JSON.stringify(toPosix(path.join(VITE_DIR, 'dist', 'node', 'index.js')))};\n` +
    `const MUT = ${JSON.stringify(mutActive ? toPosix(mutFile) : null)};\n` +
    'export default defineConfig({ root: ' + JSON.stringify(toPosix(SCRATCH)) + ', logLevel: "warn",\n' +
    '  plugins: [{ name: "mut-variant", enforce: "pre", resolveId(src) {\n' +
    '    if (MUT && /(^|\\/)muzyka-antyczna(\\.ts)?$/.test(src)) return MUT;\n' +
    '    return null;\n' +
    '  } }],\n' +
    '  build: { outDir: ' + JSON.stringify(toPosix(DIST)) + ', emptyOutDir: true, modulePreload: false } });\n');
}

function buildBundle() {
  writeHarness();
  console.log(`[handoff] wariant=${variantArg}; vite build harnessu -> ${DIST}`);
  const viteBin = path.join(VITE_DIR, 'bin', 'vite.js');
  execSync(`node ${JSON.stringify(viteBin)} build --config ${JSON.stringify(path.join(SCRATCH, 'vite.config.mjs'))}`,
    { cwd: SCRATCH, stdio: 'pipe' });
}

function serve() {
  const srv = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const p = path.join(DIST, rel);
    fs.readFile(p, (err, buf) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
      res.end(buf);
    });
  });
  return new Promise((resolve) => srv.listen(0, '127.0.0.1', () => resolve(srv)));
}

/** Oś czasu: probka co ~40 ms przez ms milisekund. Zwraca [{t, n, music, names}]. */
async function trace(page, ms) {
  const out = [];
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await page.evaluate(() => {
      const p = window.__probe();
      return { n: p.length, music: window.__music(), names: p.map((x) => x.src) };
    });
    out.push({ t: Date.now() - t0, n: s.n, music: s.music, names: s.names });
    await wait(40);
  }
  return out;
}
const maxN = (tr) => Math.max(0, ...tr.map((s) => s.n));
/** Liczba utworow cywilizacji (przywitanie/negocjacje/utwory dyplomacji) grajacych naraz. */
const civN = (s) => s.names.filter((x) => /przywitanie|negocjacje|Imperial|Portico/.test(x)).length;
const maxCiv = (tr) => Math.max(0, ...tr.map(civN));
const hasName = (tr, part) => tr.some((s) => s.names.some((x) => x.includes(part)));
const lastOf = (tr) => (tr.length ? tr[tr.length - 1] : { names: [], music: false, n: 0, t: 0 });

async function main() {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) {
    try { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
    catch (e2) { console.error('[handoff] playwright nie znaleziony'); process.exit(1); }
  }
  buildBundle();
  const srv = await serve();
  const port = srv.address().port;

  const errors = [];
  const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 404/.test(m.text())) errors.push('console.error: ' + m.text()); });

  try {
    await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__ready, undefined, { timeout: 60000 });

    console.log('S6 muzyka gry nie byla wlaczona: przywitanie + audiencja = cisza');
    await page.evaluate(() => window.__openWelcome('grecy', 'grecy'));
    await wait(1200);
    await page.evaluate(() => window.__clickAudience());
    const tr6 = await trace(page, 3000);
    assert('S6a brak jakiegokolwiek grajacego utworu (max=' + maxN(tr6) + ')', maxN(tr6) === 0, maxN(tr6));
    await page.evaluate(() => window.__closeAudience());
    await wait(300);

    console.log('S1 przywitanie grecy -> audiencja grecy (ta sama cywilizacja)');
    await page.evaluate(() => window.__startGameMusic());
    await wait(1200);
    await page.evaluate(() => window.__openWelcome('grecy', 'grecy'));
    await wait(3500); // pelny fade-in przywitania (3 s) + zapas
    const before1 = lastOf(await trace(page, 100));
    assert('S1a przed audiencja gra wylacznie przywitanie grecy', before1.n === 1 && before1.names[0].includes('grecy_przywitanie') && !before1.music, before1);
    await page.evaluate(() => window.__clickAudience());
    const tr1 = await trace(page, 4500);
    assert('S1b w calym przejsciu co najwyzej 1 grajacy (max=' + maxN(tr1) + ')', maxN(tr1) <= 1, maxN(tr1));
    const greetSeen = tr1.filter((s) => s.names.some((x) => x.includes('grecy_przywitanie')));
    const lastGreetT = greetSeen.length ? greetSeen[greetSeen.length - 1].t : 0;
    assert('S1c przywitanie zatrzymane: ostatnia probka z przywitaniem w <1000 ms po kliku (t=' + lastGreetT + ' ms)', lastGreetT < 1000, { lastGreetT });
    const endS1 = lastOf(tr1);
    assert('S1d po przejsciu gra negocjacje grecy, bez muzyki gry', endS1.n === 1 && endS1.names[0].includes('negocjacje') && !endS1.music, endS1);

    console.log('S4 ponowne startDiplomacyMusic(ta sama cywilizacja) przy grajacych negocjacjach');
    await page.evaluate(() => window.__startSame('grecy'));
    const tr4 = await trace(page, 2500);
    assert('S4a bez restartu przywitania (zadnej probki z przywitaniem)', !hasName(tr4, 'grecy_przywitanie'), tr4.slice(0, 3));
    assert('S4b max 1 grajacy (max=' + maxN(tr4) + ')', maxN(tr4) <= 1, maxN(tr4));
    assert('S4c nadal negocjacje grecy', lastOf(tr4).n === 1 && lastOf(tr4).names[0].includes('negocjacje'), lastOf(tr4));

    console.log('S3 zamkniecie przywitania bez audiencji -> muzyka gry');
    await page.evaluate(() => window.__closeAudience());
    await wait(1200);
    await page.evaluate(() => window.__openWelcome('grecy', 'grecy'));
    await wait(1500);
    await page.evaluate(() => window.__clickClose());
    const tr3 = await trace(page, 1500);
    const end3 = lastOf(tr3);
    assert('S3a po zamknieciu wraca muzyka gry, brak utworow cywilizacji', end3.music && end3.n === 1 && !hasName(tr3.slice(-10), 'przywitanie') && !hasName(tr3.slice(-10), 'negocjacje'), end3);
    assert('S3b max 1 grajacy w calym zamknieciu (max=' + maxN(tr3) + ')', maxN(tr3) <= 1, tr3.filter((s) => s.n > 1).slice(0, 2));

    console.log('S2 szybkie klikniecie w trakcie fade-in przywitania (300 ms)');
    await page.evaluate(() => window.__closeAudience());
    await wait(1200);
    await page.evaluate(() => window.__openWelcome('grecy', 'grecy'));
    await wait(300);
    await page.evaluate(() => window.__clickAudience());
    const tr2 = await trace(page, 4500);
    // Muzyka gry gasnie po starcie overlayu (przejscie w startOverlay, pre-existing) — tu liczymy tylko utwory cywilizacji.
    assert('S2a najwyzej 1 utwor cywilizacji naraz (max=' + maxCiv(tr2) + ')', maxCiv(tr2) <= 1, tr2.filter((s) => civN(s) > 1).slice(0, 2));
    const end2 = lastOf(tr2);
    assert('S2b po 4,5 s sam utwor negocjacji grecy, bez muzyki gry', end2.n === 1 && end2.names[0].includes('negocjacje') && !end2.music, end2);
    await page.evaluate(() => window.__closeAudience());
    await wait(1200);

    console.log('S5 wiele cywilizacji pod rzad: rzymianie -> grecy -> audiencja grecy');
    await page.evaluate(() => window.__openWelcome('rzymianie', 'rzymianie'));
    await wait(3500);
    await page.evaluate(() => window.__clickAudience());
    const tr5a = await trace(page, 4500);
    assert('S5a rzymianie przywitanie->audiencja: max 1 (max=' + maxN(tr5a) + ')', maxN(tr5a) <= 1, maxN(tr5a));
    await page.evaluate(() => window.__closeAudience());
    await wait(1200);
    await page.evaluate(() => window.__openWelcome('grecy', 'rzymianie'));
    await wait(3500);
    await page.evaluate(() => window.__clickAudience());
    const tr5b = await trace(page, 4500);
    assert('S5b grecy przywitanie->audiencja rzymian (inna cywilizacja): max 1 (max=' + maxN(tr5b) + ')', maxN(tr5b) <= 1, maxN(tr5b));
    await page.evaluate(() => window.__openWelcome('grecy', 'grecy'));
    await wait(1500);
    await page.evaluate(() => window.__clickAudience());
    const tr5c = await trace(page, 4500);
    assert('S5c audiencja grecy po audiencji rzymian: max 1 (max=' + maxN(tr5c) + ')', maxN(tr5c) <= 1, maxN(tr5c));
    const end5 = lastOf(tr5c);
    assert('S5d koncowo negocjacje grecy, bez muzyki gry', end5.n === 1 && end5.names[0].includes('negocjacje') && !end5.music, end5);
    await page.evaluate(() => window.__closeAudience());
    await wait(1200);
    const endAll = lastOf(await trace(page, 100));
    assert('S5e po zamknieciu wraca muzyka gry (1 element, bez utworow cywilizacji)', endAll.n === 1 && endAll.music, endAll);

    assert('W5 zero pageerror / console.error', errors.length === 0, errors);
  } catch (e) {
    fail++;
    console.error(' FAIL wyjatek:', e && e.stack || e);
  } finally {
    await browser.close();
    srv.close();
  }
  console.log(`\n[handoff] wariant=${variantArg}: ${pass} OK, ${fail} FAIL`);
  process.exit(fail === 0 ? 0 : 1);
}

main();
