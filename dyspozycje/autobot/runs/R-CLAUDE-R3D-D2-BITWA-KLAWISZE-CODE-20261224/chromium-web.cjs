// Porównanie key-layouts.json z web w Chromium (prawdziwe BattleScene i CameraController z pinu 07d2fbd72).
// Uruchomienie: git archive 07d2fbd72 gra/src gra/data gra/package.json gra/package-lock.json do katalogu poza repo, npm ci --ignore-scripts,
// ten plik i chromium-web-entry.ts skopiowane do tamtego gra/, potem: node chromium-web.cjs <ścieżka key-layouts.json>
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const esbuild = require('./node_modules/esbuild');
(async () => {
  esbuild.buildSync({ entryPoints: ['chromium-web-entry.ts'], bundle: true, format: 'iife', outfile: '../b.js', logLevel: 'error',
    define: { 'import.meta.glob': '__glob', 'import.meta.env': '__env' }, banner: { js: 'var __glob=()=>({}),__env={};' },
    loader: { '.mp3': 'empty', '.png': 'empty', '.webp': 'empty', '.jpg': 'empty', '.svg': 'empty', '.ttf': 'empty', '.woff2': 'empty' } });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  console.log('Chromium', b.version());
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.setContent('<body></body>');
  await p.addScriptTag({ path: '../b.js' });
  await p.evaluate(() => T.start());
  const seen = await p.evaluate(() => { window.LOG = []; for (const t of ['keydown', 'keyup']) window.addEventListener(t, (e) => LOG.push([t, e.key, e.code, e.repeat, e.isTrusted, e.ctrlKey, e.altKey, e.shiftKey]), true); return M.look(); });
  console.log('start', JSON.stringify(seen));
  const cdp = await p.context().newCDPSession(p);
  const cases = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  let bad = 0, n = 0, trusted = 0, prev = seen;
  for (const c of cases) for (const [i, s] of c.steps.entries()) {
    const d = s.dom;
    if (s.event === 'blur') await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    else {
      await cdp.send('Input.dispatchKeyEvent', { type: s.event === 'keydown' ? 'rawKeyDown' : 'keyUp', key: d.key, code: d.code, autoRepeat: !!d.repeat,
        modifiers: (d.altKey ? 1 : 0) | (d.ctrlKey ? 2 : 0) | (d.shiftKey ? 8 : 0) });
      const e = await p.evaluate(() => LOG.splice(0));
      const want = [s.event, d.key, d.code, !!d.repeat, true, !!d.ctrlKey, !!d.altKey, !!d.shiftKey];
      if (JSON.stringify(e) !== JSON.stringify([want])) { console.log('EVENT', c.name, i, JSON.stringify(e), JSON.stringify(want)); bad++; } else trusted++;
    }
    const l = await p.evaluate(() => M.look());
    const acts = [l.speed !== prev.speed && 'speed', l.bars !== prev.bars && 'bars', l.paused !== prev.paused && 'pause'].filter(Boolean);
    prev = l; n++;
    const got = { battle: l.battle.map((x) => x || 0), map: l.map.map((x) => x || 0), zoom: l.zoom || 0, acts };
    const want = { battle: s.webBattle ?? s.battle, map: s.webMap ?? s.map, zoom: s.zoom ?? 0, acts: s.acts ?? [] };
    if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('DIFF', c.name, i, JSON.stringify(d), 'web', JSON.stringify(got), 'fixture', JSON.stringify(want)); }
  }
  console.log(`${cases.length} cases, ${n} steps, ${trusted} trusted key events, ${bad} differences`);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
