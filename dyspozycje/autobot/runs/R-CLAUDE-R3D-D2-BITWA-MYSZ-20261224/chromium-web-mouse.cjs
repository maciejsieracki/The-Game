// Porównanie battle-mouse.json z web w Chromium (prawdziwa BattleScene z pinu 07d2fbd72, zdarzenia myszy z przeglądarki).
// Uruchomienie: git archive 07d2fbd72 gra/src gra/data gra/package.json gra/package-lock.json do katalogu poza repo, npm ci --ignore-scripts,
// ten plik i chromium-web-mouse-entry.ts skopiowane do tamtego gra/, potem: node chromium-web-mouse.cjs <ścieżka battle-mouse.json>
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const esbuild = require('./node_modules/esbuild');
const NAMES = ['left', 'middle', 'right', 'back'];
(async () => {
  esbuild.buildSync({ entryPoints: ['chromium-web-mouse-entry.ts'], bundle: true, format: 'iife', outfile: '../b.js', logLevel: 'error',
    define: { 'import.meta.glob': '__glob', 'import.meta.env': '__env' }, banner: { js: 'var __glob=()=>({}),__env={};' },
    loader: { '.mp3': 'empty', '.png': 'empty', '.webp': 'empty', '.jpg': 'empty', '.svg': 'empty', '.ttf': 'empty', '.woff2': 'empty' } });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  console.log('Chromium', b.version());
  let bad = 0, n = 0, trusted = 0, worst = 0;
  const infos = new Set();
  for (const c of JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: c.dpr });
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('PAGEERROR', c.name, e.message));
    await p.setContent('<body style="margin:0"></body>');
    await p.addScriptTag({ path: '../b.js' });
    await p.evaluate((d) => T.start(d), c.deploy);
    const cdp = await ctx.newCDPSession(p);
    let held = 0;
    const mouse = (type, d, button, more = {}) => cdp.send('Input.dispatchMouseEvent', { type, x: d.clientX, y: d.clientY, button, buttons: held, clickCount: type === 'mouseMoved' ? 0 : 1,
      modifiers: (d.ctrlKey ? 2 : 0) | (d.shiftKey ? 8 : 0), pointerType: 'mouse', ...more });
    const bit = (i) => [1, 4, 2, 8][i];
    infos.add(JSON.stringify([c.deploy, await p.evaluate(() => M.info())]));
    let finished = false;
    for (const [i, s] of c.steps.entries()) {
      const d = s.dom;
      const press = s.event === 'pointerdown' ? d.button : s.chord?.pressed ? s.chord.button : null;
      const release = s.event === 'pointerup' ? d.button : s.chord && !s.chord.pressed ? s.chord.button : null;
      if (press !== null) { held |= bit(press); await mouse('mousePressed', d, NAMES[press]); }
      else if (release !== null) { held &= ~bit(release); await mouse('mouseReleased', d, NAMES[release]); }
      else if (s.event === 'pointermove') await mouse('mouseMoved', d, held & 1 ? 'left' : held & 2 ? 'right' : held & 4 ? 'middle' : 'none');
      // CDP podaje piksele fizyczne; `deltaY` zdarzenia jest w CSS px (Chromium dzieli przez DPR).
      else if (s.event === 'wheel') await mouse('mouseWheel', d, 'none', { deltaX: (d.deltaX || 0) * c.dpr, deltaY: d.deltaY * c.dpr });
      else if (s.event.startsWith('key')) await cdp.send('Input.dispatchKeyEvent', { type: s.event === 'keydown' ? 'rawKeyDown' : 'keyUp', key: d.key, code: d.code });
      else if (s.event === 'blur') await p.evaluate(() => window.dispatchEvent(new Event('blur')));
      else if (s.event === 'pointerleave') await p.evaluate(() => document.documentElement.dispatchEvent(new PointerEvent('pointerleave')));
      else if (s.event === 'frame') await p.evaluate((k) => M.frame(k), s.n);
      else if (s.event === 'resize') await p.setViewportSize({ width: s.size[0], height: s.size[1] });
      else if (s.event === 'finish') { await p.evaluate(() => M.finish()); finished = true; }
      const ev = await p.evaluate(() => M.events());
      if (/^(pointer(down|move|up)|wheel)$/.test(s.event)) {
        const want = [s.event, d.clientX, d.clientY];
        const e = ev.find((x) => x[0] === s.event && x[1] === want[1] && x[2] === want[2]);
        const canvas = !/^(pointerdown|wheel)$/.test(s.event) || (e && e[5] !== finished);
        const value = s.event === 'wheel' ? d.deltaY : s.event === 'pointermove' ? undefined : d.button;
        // Ruch o zero pikseli przeglądarka może pominąć; dodatkowe pointermove przed kółkiem jest nieszkodliwe.
        if (e && e[4] && canvas && (value === undefined || Math.abs(e[3] - value) < 1e-9)) trusted++;
        else { bad++; console.log('EVENT', c.name, c.dpr, i, JSON.stringify(s), JSON.stringify(ev)); }
      }
      const look = await p.evaluate(() => M.look()); n++;
      const diff = Math.max(...look.map((v, k) => Math.abs(v - s.web[k]))); worst = Math.max(worst, diff);
      if (!(diff < 1e-9)) { bad++; console.log('DIFF', c.name, c.dpr, i, JSON.stringify(d ?? s.event), 'web', look, 'fixture', s.web); }
    }
    infos.add(JSON.stringify([c.deploy, await p.evaluate(() => M.info())]));
    await ctx.close();
  }
  console.log([...infos].join('\n'));
  console.log(`${n} steps, ${trusted} trusted mouse events, ${bad} differences, largest |web - fixture| ${worst}`);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
