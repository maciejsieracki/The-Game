// Znaczniki pauzy, liczby obrażeń i karta oddziału w Chromium: cała scena BattleScene z pinu 07d2fbd72 (prawdziwy DOM,
// konstruktor i metody pinu, bez WebGL) obok zbudowanej strony battle-panels.html portu, w tych samych chwilach
// prawdziwych szturmów. Porównuje prostokąty, style, teksty i piksele, mysz pod warstwą i koszt ruchu liczb.
// Z katalogu głównego worktree:
//   node dyspozycje/autobot/runs/<ID>/chromium-warstwa.mjs KATALOG_DIST STORMS_JSON KATALOG_PAKIETOW
// STORMS_JSON i KATALOG_PAKIETOW: jak w src-tauri/src/gpu3d/testdata/gen-battle-layer.mjs.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cpus, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const top = resolve('.');
const [dist, stormsFile, packages] = process.argv.slice(2).map((p) => resolve(p));
const { detectChromium } = await import(join(top, 'src-tauri/frontend-v2/tools/dom-harness/chromium-path.mjs'));
const { bundlePin, driver } = await import(join(top, 'src-tauri/src/gpu3d/testdata/gen-battle-layer.mjs'));
const { chromium } = createRequire(import.meta.url)(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'playwright'));
const work = mkdtempSync(join(tmpdir(), 'chromium-warstwa-'));
process.on('exit', () => rmSync(work, { recursive: true, force: true }));
const data = await bundlePin(packages, work, join(work, 'web.js'), true);
const index = execFileSync('git', ['show', '07d2fbd72:gra/index.html'], { cwd: top, encoding: 'utf8' });
const webPage = index.replace(/<script type="module"[^>]*><\/script>/, '<script src="/web.js"></script>');
const http = createServer((q, r) => {
  const body = q.url === '/web.html' ? webPage : q.url === '/web.js' ? readFileSync(join(work, 'web.js'))
    : existsSync(join(dist, q.url)) ? readFileSync(join(dist, q.url)) : null;
  if (body === null) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': q.url.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }).end(body);
}).listen(0);
const url = (path) => `http://127.0.0.1:${http.address().port}${path}`;
const { storms } = JSON.parse(readFileSync(stormsFile, 'utf8'));
// Kamera portu liczona jest dla okna testu 480 x 300; proporcje innych okien liczy web, a port dostaje jego macierz.
const browser = await chromium.launch({ executablePath: detectChromium() });
const errors = [];
let bad = 0;
const differ = (...what) => { bad += 1; if (bad < 12) console.log('ROZNICA', ...what); };

const STYLES = ['color', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'textShadow', 'backgroundColor', 'backgroundImage',
  'border', 'borderRadius', 'padding', 'boxShadow', 'zIndex', 'position', 'pointerEvents', 'whiteSpace', 'transform', 'opacity', 'overflow'];
const box = (el) => {
  const b = el.getBoundingClientRect(); const s = getComputedStyle(el);
  return { text: el.childElementCount ? '' : el.textContent, rect: [b.x, b.y, b.width, b.height], style: window.STYLES.map((k) => s[k]) };
};
async function pages(width, height, scale) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: 'pl-PL' });
  const [web, port] = [await context.newPage(), await context.newPage()];
  for (const p of [web, port]) p.on('pageerror', (e) => errors.push(String(e)));
  await web.goto(url('/web.html'));
  await web.waitForFunction(() => window.WEB);
  await port.addInitScript(() => {
    window.calls = [];
    window.__TAURI__ = { core: { invoke: async (c, a) => { window.calls.push(a.input); return null; } }, event: { listen: async (_n, f) => { window.show = f; return () => {}; } } };
  });
  await port.goto(url('/battle-panels.html'));
  await port.waitForFunction(() => window.calls.length === 1);
  for (const p of [web, port]) {
    await p.addStyleTag({ content: 'html, body { background: #5a8a6a !important; }' });
    await p.evaluate(([names, text]) => { window.STYLES = names; window.box = new Function(`return ${text}`)(); }, [STYLES, box.toString()]);
  }
  await web.evaluate(([text, d]) => { window.requestAnimationFrame = () => 0; window.drv = new Function(`return ${text}`)()(window.WEB, d); }, [driver.toString(), data]);
  return { context, web, port };
}
let seq = 0;
const send = (port, panels) => port.evaluate(([n, p]) => {
  const start = performance.now();
  window.show({ payload: { seq: n, language: 'pl', panels: p } });
  return [performance.now() - start, window.calls.at(-1)];
}, [seq += 1, panels]);

for (const [width, height, scale] of [[1280, 800, 1], [1920, 1080, 1], [900, 600, 1.5], [640, 400, 2]]) {
  const { context, web, port } = await pages(width, height, scale);
  let [states, labelsSeen, most, worst] = [0, 0, 0, 0];
  for (const storm of storms) {
    await web.evaluate((given) => {
      window.s?.overlay.remove();
      document.querySelectorAll('body > *').forEach((el) => { if (el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE') el.remove(); });
      window.s = window.drv.open(given);
      const { s } = window;
      Object.assign(s.canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%' });
      s._syncRendererSize();
      s.overlay.style.background = 'none';
      for (const el of [...s.overlay.children, ...document.body.children]) if (el !== s.overlay) el.style.visibility = 'hidden';
      for (const el of [s.pauseHud, s._topPauseBadge, s._hoverTooltip]) el.style.visibility = 'visible';
    }, storm);
    for (const [i, m] of storm.moments.entries()) {
      const paused = i % 2 === 0;
      const speed = 2 ** (i % 10);
      const cursor = [Math.round(width * (m.labels.list.length > 3 ? 0.15 : 0.1 + 0.07 * (i % 9))), Math.round(height * 0.3) + i];
      const want = await web.evaluate(([mm, pause, mul, [x, y], turn]) => {
        const { s, drv } = window;
        drv.stand(s, mm);
        s.started = true; s.deployPhase = false; s._manualMode = false; s.roundNo = turn;
        s._setSpeedIdx(Math.log2(mul));
        if (s.paused !== pause) s._togglePause();
        s._updateArmyMoraleBars();
        const labels = drv.labels(s, mm);
        for (const el of labels) el.style.visibility = 'visible';
        s._showHoverTooltip(drv.unitOf(s, mm.card.unit), x, y);
        const view = s.camera.projectionMatrix.clone().multiply(s.camera.matrixWorldInverse).elements;
        return { hud: window.box(s.pauseHud), badge: window.box(s._topPauseBadge), labels: labels.map(window.box),
          tip: [s._hoverTooltip, ...s._hoverTooltip.querySelectorAll('*')].map(window.box), view: [...view] };
      }, [m, paused, speed, cursor, i + 1]);
      // Zegar strony stoi, żeby wiek liczb był ten sam co w web.
      await port.evaluate(() => { performance.now = () => 1e6; window.requestAnimationFrame = () => 1; });
      const [, answer] = await send(port, {
        siege: null, battle: seq, tempo: { paused, speedIdx: i % 10, speedMax: 9, speedMul: speed }, turn: i + 1,
        labels: { now: m.wallNow, list: m.labels.list }, camera: want.view, card: m.card.port, cursor,
      });
      const got = await port.evaluate(() => {
        const overlay = document.body.querySelector(':scope > div');
        const text = (t) => [...overlay.querySelectorAll('div, span')].find((el) => !el.childElementCount && el.textContent === t);
        const tip = document.body.lastElementChild;
        return { hud: window.box(text('|| PAUZA (P)')), badge: window.box(text('|| PAUZA')),
          labels: [...overlay.children].filter((el) => el.style.transform === 'translate(-50%, -50%)').map(window.box),
          tip: [tip, ...tip.querySelectorAll('*')].map(window.box) };
      });
      const all = (o) => [o.hud, o.badge, ...o.labels, ...o.tip];
      const [a, b] = [all(want), all(got)];
      if (a.length !== b.length) differ(width, storm.name, i, a.length, b.length);
      a.forEach((x, k) => {
        const y = b[k];
        const off = Math.max(...x.rect.map((v, n) => Math.abs(v - y.rect[n])));
        worst = Math.max(worst, off);
        if (off > 0.02 || x.text !== y.text || JSON.stringify(x.style) !== JSON.stringify(y.style)) differ(width, storm.name, i, k, x, y);
      });
      const quiet = answer.rects.filter((r) => !r.input).length;
      if (quiet !== (paused ? 3 : 1)) differ('prostokaty', answer.rects);
      // Piksele: cała warstwa bez reszty paneli.
      await port.evaluate(() => { document.querySelector('canvas').parentElement.parentElement.style.visibility = 'hidden'; });
      const [x, y] = [await web.screenshot(), await port.screenshot()];
      writeFileSync(join(work, 'a.png'), x); writeFileSync(join(work, 'b.png'), y);
      let pixels = 0;
      if (!x.equals(y)) {
        try { execFileSync('compare', ['-metric', 'AE', '-fuzz', '2%', join(work, 'a.png'), join(work, 'b.png'), 'null:'], { stdio: 'pipe' }); }
        catch (e) { pixels = parseFloat(String(e.stderr)); }
      }
      if (pixels > 0) differ('piksele', width, storm.name, i, pixels);
      if (width === 1280 && m.labels.list.length > 3 && paused && !existsSync(join(work, 'done'))) {
        execFileSync('convert', [join(work, 'a.png'), join(work, 'b.png'), '-crop', '900x460+140+0', '+repage', '+append', '-strip', '-colors', '64', join(import.meta.dirname, 'zrzuty/web-lewo-port-prawo.png')]);
        writeFileSync(join(work, 'done'), '');
      }
      states += 1; labelsSeen += got.labels.length; most = Math.max(most, got.labels.length);
    }
  }
  console.log(`${width}x${height} DPI ${scale}: ${states} chwil, ${labelsSeen} liczb (najwiecej naraz ${most}); najwieksza roznica polozenia ${worst.toFixed(4)} px`);
  await context.close();
}

// Klik, kółko i ruch przez warstwę na prawdziwej stronie: żaden element warstwy ich nie dostaje.
{
  const { context, port } = await pages(900, 600, 1);
  const m = storms[1].moments.find((x) => x.labels.list.length > 2);
  await send(port, { siege: null, battle: 1, tempo: { paused: true, speedIdx: 0, speedMax: 9, speedMul: 1 }, turn: 1, labels: { now: m.wallNow, list: m.labels.list }, camera: m.view, card: m.card.port, cursor: [200, 200] });
  await port.evaluate(() => { window.hit = []; for (const t of ['pointerdown', 'wheel', 'pointermove', 'keydown']) window.addEventListener(t, (e) => window.hit.push(`${t}:${e.target.tagName}`), true); });
  await port.mouse.move(240, 230); await port.mouse.down(); await port.mouse.up(); await port.mouse.wheel(0, 50);
  await port.mouse.move(450, 120); await port.mouse.down(); await port.mouse.up();
  const hit = [...new Set(await port.evaluate(() => window.hit))];
  if (hit.some((h) => !/:(HTML|BODY|DIV)$/.test(h))) differ('zdarzenia', hit);
  const own = await port.evaluate(() => [[240, 230], [450, 120]].map(([x, y]) => {
    const el = document.elementFromPoint(x, y);
    return el === document.documentElement || el === document.body || el === document.body.querySelector(':scope > div');
  }));
  console.log(`mysz nad karta i znacznikiem trafia w tlo strony: ${own.join(', ')}; zdarzenia: ${hit.join(' ')}`);
  if (own.includes(false)) bad += 1;
  await context.close();
}

// Koszt: 240 klatek przegladarki z N liczbami; kamera stoi albo rusza sie co klatke.
// a) polozenia z Rust co klatke = wiadomosc co klatke; b) liczba raz, strona rusza nia sama (rozwiazanie portu).
{
  const { context, port } = await pages(1280, 800, 1);
  const m = storms[1].moments.find((x) => x.view);
  for (const n of [5, 20, 60]) {
    for (const [name, every] of [['b) kamera stoi, bez wiadomosci', false], ['kamera w ruchu, wiadomosc co klatke (tak dzialaloby a) zawsze)', true]]) {
      const r = await port.evaluate(async ([view, count, move, first]) => {
        const list = Array.from({ length: count }, (_, id) => ({ id: id + first, kind: 'enemy', loss: `-${id}`, at: [20 + (id % 30), 1, 60 + (id % 25)], start: 0 }));
        let s = first; const cost = []; const gaps = [];
        const real = window.requestAnimationFrame.bind(window);
        let inside = 0;
        window.requestAnimationFrame = (f) => real((t) => { const a = performance.now(); f(t); inside += performance.now() - a; });
        window.show({ payload: { seq: s += 1, language: 'pl', panels: { siege: null, battle: s, tempo: { paused: false, speedIdx: 0, speedMax: 9, speedMul: 1 }, turn: 1, labels: { now: 0, list }, camera: view, card: null, cursor: null } } });
        window.calls.length = 0;
        let last = 0; let bytes = 0;
        for (let i = 0; i < 110; i += 1) {
          const t = await new Promise((done) => { real(done); });
          if (last) gaps.push(t - last); last = t;
          const a = performance.now();
          if (move) {
            const text = JSON.stringify({ seq: s += 1, language: 'pl', panels: { camera: view.map((v, k) => (k === 12 ? v + i * 0.01 : v)) } });
            bytes += text.length;
            window.show({ payload: JSON.parse(text) });
          }
          cost.push(performance.now() - a + inside); inside = 0;
        }
        window.requestAnimationFrame = real;
        const mid = (v) => v.sort((x, y) => x - y)[Math.floor(v.length / 2)];
        return { mid: mid([...cost]), max: Math.max(...cost), gap: mid(gaps), messages: window.calls.length, bytes, left: document.querySelectorAll('div').length };
      }, [m.view, n, every, (seq += 1000)]);
      console.log(`${n} liczb, ${name}: skrypt i pomiar ukladu mediana ${r.mid.toFixed(2)} ms, maks. ${r.max.toFixed(2)} ms na klatke; odstep klatek ${r.gap.toFixed(1)} ms; wiadomosci ${r.messages}, ${r.bytes} B`);
    }
  }
  await context.close();
}
await browser.close();
http.close();
console.log(`maszyna: ${cpus()[0].model}, ${cpus().length} rdzenie (kontener bez karty graficznej)`);
console.log(`bledy stron: ${errors.length}; roznice: ${bad}`);
for (const e of errors.slice(0, 3)) console.log(e);
process.exitCode = errors.length || bad ? 1 : 0;
