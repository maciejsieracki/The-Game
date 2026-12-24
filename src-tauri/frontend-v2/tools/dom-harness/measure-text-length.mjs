#!/usr/bin/env node
/**
 * measure-text-length.mjs — manual text-length measurement for the UI (R-CLAUDE-D5-I18N-DLUGOSC-TEKSTU-20261224).
 * Manual script, not a blocking CI gate (D5).
 *
 * Runs the REAL src/main.ts in Chromium (Playwright) against the Rust stub in text-length-backend.mjs and walks the screens
 * wired in main.ts: start, new-game wizard (every step), game view, diplomacy list and army list (toolbar buttons).
 * On every screen each visible text node is checked for:
 *   outside-viewport            text outside the viewport and not reachable by scrolling;
 *   outside-element             text rect leaves its own element;
 *   outside-control             text rect leaves the nearest button/card/tile box;
 *   clipped-box                 scrollWidth/scrollHeight exceed the visible box (overflow hidden/clip, line clamp);
 *   ellipsis                    text-overflow: ellipsis with truncated text;
 *   hidden-text                 the topmost element at the centre of a text fragment is not that text (cut or covered);
 *   overlap                     two text elements overlap each other.
 * Text inside a scroll container is readable by scrolling: such hits are reported as `*-scrollable`, not as loss.
 *
 * Usage (from src-tauri/frontend-v2/):
 *   node tools/dom-harness/measure-text-length.mjs [--lang pl,en] [--viewport 1280x720,360x640] [--out <file.json>]
 *        [--shots <dir>] [--full] [--mutate] [--no-city] [--chromium <path>] [--playwright <dir>]
 * City pass (3D view, skipped by --no-city): the city panel with every tab of the player (drawer tabs and both icon
 * rails) for the empty city and the city with units (src/cityPanel.fixture.mjs), then the city-attack choice
 * (testdata/city-attack.json) and the city list (toolbar "Miasta"). The screens are named `city-*`.
 * --mutate: on the start screen, injects a deliberately overlong label and checks that the measurement reports it
 * (EXIT 1 when it does not). EXIT 0 = measurement ran; EXIT 2 = harness error.
 */
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, resolve, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from './build.mjs';
import { detectChromium } from './chromium-path.mjs';
import { createRustStub } from './text-length-backend.mjs';
import { CITY_WITH_UNITS, EMPTY_CITY } from '../../src/cityPanel.fixture.mjs';

const V2_ROOT = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const args = process.argv.slice(2);
const argOf = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const LANGS = (argOf('--lang') ?? 'pl,en').split(',');
const VIEWPORTS = (argOf('--viewport') ?? '1280x720,360x640').split(',').map((s) => s.split('x').map(Number));
const OUT = argOf('--out');
const SHOTS = argOf('--shots');
const FULL = args.includes('--full');
const MUTATE = args.includes('--mutate');
const CITY = !args.includes('--no-city');
// The attack choice as the 3D window sends it (testdata/city-attack.json, the same event the city-attack test plays).
const CITY_ATTACK = JSON.parse(readFileSync(new URL('../../../src/gpu3d/testdata/city-attack.json', import.meta.url), 'utf8')).event;
const PW_DIR = argOf('--playwright') ?? process.env.PLAYWRIGHT_DIR ?? '/opt/node-tools/node_modules/playwright';

/** Measurement run inside the browser (self-contained: passed to page.evaluate as source). */
function probePage(opts) {
  const scopeSel = (opts && opts.scopeSel) || null;
  const BOX_SEL = 'button,a,label,[role="button"],[role="tab"],[class*="card"],[class*="btn"],[class*="button"],[class*="chip"],'
    + '[class*="tile"],[class*="pill"],[class*="nb"],th,td,li';
  const hiddenChain = (el) => {
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.display === 'none' || cs.visibility === 'hidden') return true;
    }
    return false;
  };
  const selOf = (el) => {
    if (!el) return '';
    const cls = (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 3);
    return el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + (cls.length ? `.${cls.join('.')}` : '');
  };
  const titled = (el) => {
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      if (a.getAttribute('title') || a.getAttribute('aria-label')) return true;
    }
    return false;
  };
  const nearestScroller = (el) => {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (['auto', 'scroll'].includes(cs.overflowY) || ['auto', 'scroll'].includes(cs.overflowX)) return a;
    }
    return null;
  };
  const r1 = (v) => Math.round(v * 10) / 10;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const TOL = 1;
  const hits = new Map();
  const leaves = [];
  let checked = 0;
  const add = (type, text, el, box, over, rc, fullText) => {
    const key = `${type}|${text}|${selOf(el)}`;
    if (hits.has(key)) { hits.get(key).count += 1; return; }
    hits.set(key, {
      type, text: text.slice(0, 200), el: selOf(el), box: box ? selOf(box) : null, overflowPx: r1(over), count: 1,
      fullText, rect: { l: r1(rc.l), t: r1(rc.t), r: r1(rc.r), b: r1(rc.b) },
    });
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = (n.textContent || '').replace(/\s+/g, ' ').trim();
    const el = n.parentElement;
    if (!text || !el || el.closest('script,style,template,noscript') || hiddenChain(el)) continue;
    if (scopeSel && !el.closest(scopeSel)) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    if (rects.length === 0) continue;
    checked += 1;
    const tb = {
      l: Math.min(...rects.map((r) => r.left)), r: Math.max(...rects.map((r) => r.right)),
      t: Math.min(...rects.map((r) => r.top)), b: Math.max(...rects.map((r) => r.bottom)),
    };
    leaves.push({ el, tb, text });
    const fullText = titled(el);
    const rep = (type, box, over) => add(type, text, el, box, over, tb, fullText);
    const scroller = nearestScroller(el);
    const overViewport = Math.max(tb.r - vw, -tb.l, tb.b - vh, -tb.t);
    if (overViewport > TOL) {
      // A document that scrolls in that direction also makes the text readable (page scroll).
      const se = document.scrollingElement;
      const vertOnly = (tb.b - vh > TOL || -tb.t > TOL) && !(tb.r - vw > TOL || -tb.l > TOL);
      const docOk = (vertOnly && se.scrollHeight > vh + TOL) || (!vertOnly && se.scrollWidth > vw + TOL);
      rep(scroller || docOk ? 'outside-viewport-scrollable' : 'outside-viewport', scroller, overViewport);
    }
    const box = el.closest(BOX_SEL) || el;
    const br = box.getBoundingClientRect();
    const overBox = Math.max(br.left - tb.l, tb.r - br.right, br.top - tb.t, tb.b - br.bottom);
    if (overBox > TOL) rep(box === el ? 'outside-element' : 'outside-control', box, overBox);
    // Hit test: the topmost element at the centre of each visible fragment must be this text (or a descendant).
    const sr = scroller ? scroller.getBoundingClientRect() : null;
    for (const r of rects.slice(0, 4)) {
      const cx = (r.left + r.right) / 2;
      const cy = (r.top + r.bottom) / 2;
      if (cx < 0 || cy < 0 || cx > vw || cy > vh) continue;
      if (sr && (cx < sr.left || cx > sr.right || cy < sr.top || cy > sr.bottom)) continue;
      const top = document.elementsFromPoint(cx, cy)[0];
      if (!(top && (top === el || el.contains(top)))) { rep('hidden-text', null, 0); break; }
    }
  }
  // Text boxes that cut their content: scrollWidth/scrollHeight larger than the visible box.
  for (const box of document.body.querySelectorAll('*')) {
    const cs = getComputedStyle(box);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.display === 'inline') continue;
    const ownText = Array.from(box.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
    if (!ownText || box.closest('script,style,template,noscript')) continue;
    const r = box.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || hiddenChain(box)) continue;
    const clipX = ['hidden', 'clip'].includes(cs.overflowX);
    const clipY = ['hidden', 'clip'].includes(cs.overflowY);
    const clamp = !!cs.webkitLineClamp && cs.webkitLineClamp !== 'none';
    const ellipsis = cs.textOverflow === 'ellipsis';
    const overX = clipX || ellipsis ? box.scrollWidth - box.clientWidth : 0;
    const overY = clipY || clamp ? box.scrollHeight - box.clientHeight : 0;
    if (overX <= TOL && overY <= TOL) continue;
    const type = ellipsis && overX > TOL ? 'ellipsis' : 'clipped-box';
    add(type, ownText, box, box, Math.max(overX, overY), { l: r.left, t: r.top, r: r.right, b: r.bottom }, titled(box));
  }
  // Overlap of two text elements that do not contain each other: intersection above 16 px2 after the tolerance.
  for (let i = 0; i < leaves.length; i += 1) {
    for (let j = i + 1; j < leaves.length; j += 1) {
      const A = leaves[i];
      const B = leaves[j];
      if (A.el === B.el || A.el.contains(B.el) || B.el.contains(A.el)) continue;
      const w = Math.min(A.tb.r, B.tb.r) - Math.max(A.tb.l, B.tb.l) - 2 * TOL;
      const h = Math.min(A.tb.b, B.tb.b) - Math.max(A.tb.t, B.tb.t) - 2 * TOL;
      const key = `overlap|${A.text}|${B.text}`;
      if (w > 0 && h > 0 && w * h > 16 && !hits.has(key)) {
        hits.set(key, {
          type: 'overlap', text: `${A.text.slice(0, 100)} <> ${B.text.slice(0, 100)}`, el: selOf(A.el), box: selOf(B.el),
          overflowPx: r1(Math.min(w, h)), count: 1, fullText: false,
          rect: { l: r1(Math.max(A.tb.l, B.tb.l)), t: r1(Math.max(A.tb.t, B.tb.t)), r: r1(Math.min(A.tb.r, B.tb.r)), b: r1(Math.min(A.tb.b, B.tb.b)) },
        });
      }
    }
  }
  return { checked, hits: [...hits.values()] };
}

const CONTENT_TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webm': 'video/webm', '.json': 'application/json' };
const INDEX_HTML = `<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"><title>text-length</title></head>
<body style="margin:0"><div id="app"></div>
<script>
const handlers = new Map();
window.__emit = (name, payload) => { for (const h of handlers.get(name) ?? []) h({ payload }); };
window.__TAURI__ = { event: { listen: async (name, h) => { handlers.set(name, [...(handlers.get(name) ?? []), h]); return () => {}; } }, core: { invoke: async (command, args) => {
  const r = await fetch('/invoke', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ command, args }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j.value;
} } };
</script>
<script type="module" src="./main.js"></script></body></html>`;
// Start-button labels in both languages (the app's own text; matched, not translated).
const NEW_GAME = ['Nowa gra', 'New game'];
const MUTANT_TEXT = 'Very long test label that cannot wrap and does not fit the start button of the screen at all';

const tmp = mkdtempSync(join(tmpdir(), 'text-length-'));
let browser = null;
let server = null;
let exitCode = 0;
try {
  const out = join(tmp, 'bundle');
  await bundle([join(V2_ROOT, 'src/main.ts'), join(V2_ROOT, 'src/i18n/index.ts')], out, { language: null, alias: [] });
  if (!existsSync(join(out, 'main.js'))) throw new Error('no main.js after bundling');
  writeFileSync(join(out, 'index.html'), INDEX_HTML);
  let stub = null; // Rust stub of the current language combination
  server = createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/invoke') {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => {
        try {
          const { command, args: a } = JSON.parse(body);
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ value: stub.respond(command, a) }));
        } catch (e) {
          res.writeHead(500, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ error: String(e && e.message ? e.message : e) }));
        }
      });
      return;
    }
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^\/+/, '');
    const file = join(out, path || 'index.html');
    if (!file.startsWith(out) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  const { chromium } = createRequire(join(PW_DIR, 'package.json'))(PW_DIR);
  browser = await chromium.launch({
    executablePath: detectChromium(argOf('--chromium')),
    args: ['--no-sandbox', '--font-render-hinting=none', '--disable-gpu'],
  });
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const report = { generated: new Date().toISOString(), combos: [], mutation: null };

  // Screenshots: optional full page (--full) and up to two crops per screen around the first hits.
  const shoot = async (page, tag, hits, [w, h]) => {
    if (FULL) await page.screenshot({ path: join(SHOTS, `${tag}-full.png`) });
    let shot = 0;
    for (const hit of hits) {
      if (shot >= 2) break;
      const pad = 12;
      const x = Math.max(0, Math.floor(hit.rect.l - pad));
      const y = Math.max(0, Math.floor(hit.rect.t - pad));
      const cw = Math.min(w - x, Math.ceil(hit.rect.r - hit.rect.l + 2 * pad));
      const ch = Math.min(h - y, Math.ceil(hit.rect.b - hit.rect.t + 2 * pad));
      if (cw < 2 || ch < 2) continue;
      shot += 1;
      await page.screenshot({ path: join(SHOTS, `${tag}-${hit.type}-${shot}.png`), clip: { x, y, width: cw, height: ch } });
    }
  };

  /** City pass (3D view): the city panel in each tab, the city-attack choice and the city list. */
  const cityScreens = async (page, screen) => {
    for (const [name, game] of [['city-empty', EMPTY_CITY.game], ['city-units', CITY_WITH_UNITS.game]]) {
      stub.setScene(game);
      await page.evaluate((gen) => window.__emit('map3d://city-panel', { kind: 'open', sessionGeneration: gen, cityId: 1 }), stub.generation);
      await page.waitForSelector('.civ-ux-frame', { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(250);
      const counts = await page.evaluate(() => ({
        drawer: document.querySelectorAll('.civ-ux-frame .civ-cs-tab[data-tab]').length,
        rail: document.querySelectorAll('.civ-ux-frame .civ-v-icon-btn').length,
      }));
      await screen(`${name} panel`, '.civ-ux-frame');
      for (let i = 0; i < counts.drawer; i += 1) {
        const label = await page.evaluate((k) => {
          const b = document.querySelectorAll('.civ-ux-frame .civ-cs-tab[data-tab]')[k];
          if (b) b.click();
          return b ? b.dataset.tab : '';
        }, i);
        await page.waitForTimeout(150);
        await screen(`${name} drawer ${label}`, '.civ-ux-frame');
      }
      for (let i = 0; i < counts.rail; i += 1) {
        const label = await page.evaluate((k) => {
          const b = document.querySelectorAll('.civ-ux-frame .civ-v-icon-btn')[k];
          if (b) b.click();
          return b ? b.getAttribute('title') : '';
        }, i);
        await page.waitForTimeout(150);
        await screen(`${name} rail ${label}`, '.civ-ux-frame');
      }
      await page.evaluate(() => document.querySelector('#civ-v-map-close')?.click());
      await page.waitForTimeout(200);
    }
    // The attack choice of a foreign walled city (the event of the city-attack test) on the units scene.
    await page.evaluate((ev) => window.__emit('map3d://city-attack', ev), CITY_ATTACK);
    await page.waitForSelector('.civ-cac-overlay', { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(250);
    await screen('city-attack', '.civ-cac-overlay');
    await page.evaluate(() => document.querySelector('.civ-cac [data-act="cancel"]')?.click());
    await page.waitForTimeout(200);
    // The city list of the player (toolbar medallion "Miasta").
    await page.evaluate(() => document.querySelector('.civ-map-toolbar [data-act="cities"]')?.click());
    await page.waitForSelector('.civ-city-list-hud.open', { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(250);
    await screen('city-list', '.civ-city-list-hud.open');
  };

  const runCombo = async (lang, [w, h], mutate, view = '2d') => {
    stub = createRustStub(lang, view);
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const combo = { lang, view, viewport: `${w}x${h}`, screens: [], pageErrors: [] };
    page.on('pageerror', (e) => combo.pageErrors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') combo.pageErrors.push(`console: ${m.text()}`); });
    const fonts = () => page.evaluate(() => document.fonts.ready.then(() => true));
    const screen = async (name, scope) => {
      const r = await page.evaluate(probePage, { scopeSel: scope ?? (name.startsWith('wizard') ? '.civ-newgame' : null) });
      combo.screens.push({ name, checked: r.checked, hits: r.hits });
      if (SHOTS) await shoot(page, `${lang}-${w}x${h}-${name}`, r.hits, [w, h]);
    };

    await page.goto(`${base}/index.html`);
    await page.waitForSelector('[data-testid="language-select"]', { timeout: 20000 });
    await fonts();
    if (mutate) {
      await page.evaluate(([labels, t]) => {
        const b = [...document.querySelectorAll('button')].find((x) => labels.includes(x.textContent.trim()));
        if (b) { b.textContent = t; b.style.whiteSpace = 'nowrap'; b.style.width = '90px'; }
      }, [NEW_GAME, MUTANT_TEXT]);
      const r = await page.evaluate(probePage, { scopeSel: null });
      const mine = r.hits.filter((h) => h.text.startsWith('Very long test label'));
      report.mutation = { lang, viewport: `${w}x${h}`, detected: mine.length > 0, hitTypes: mine.map((h) => h.type) };
      await page.close();
      return combo;
    }
    await screen('start');
    await page.evaluate((labels) => {
      const b = [...document.querySelectorAll('button')].find((x) => labels.includes(x.textContent.trim()));
      if (b) b.click();
    }, NEW_GAME);
    await page.waitForFunction(() => {
      const el = document.querySelector('.civ-newgame');
      return el && getComputedStyle(el).display !== 'none';
    }, null, { timeout: 15000 }).catch(() => {});
    await page.waitForSelector('.civ-newgame .cta-hero', { timeout: 8000 }).catch(() => {});
    await fonts();
    await screen('wizard-intro');
    const hero = await page.evaluate(() => {
      const b = document.querySelector('.civ-newgame .cta-hero');
      if (b) b.click();
      return !!b;
    });
    if (hero) {
      await page.waitForTimeout(150);
      await fonts();
      await screen('wizard-1');
    }
    for (let step = 2; step <= 8; step += 1) {
      const next = await page.evaluate(() => {
        const all = [...document.querySelectorAll('.civ-newgame button.nb.next:not([disabled])')];
        const b = all[all.length - 1];
        if (!b) return false;
        b.click();
        return true;
      });
      if (!next) break;
      await page.waitForTimeout(150);
      const open = await page.evaluate(() => {
        const el = document.querySelector('.civ-newgame');
        return !!el && getComputedStyle(el).display !== 'none';
      });
      if (!open) break;
      await fonts();
      await screen(`wizard-${step}`);
    }
    await page.waitForFunction(() => {
      const el = document.querySelector('.civ-newgame');
      return !el || getComputedStyle(el).display === 'none';
    }, null, { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(400);
    await fonts();
    await screen('game');
    if (view === '3d') {
      // The 3D pass measures the city screens only; the toolbar panels are measured in the 2D pass.
      if (CITY) await cityScreens(page, screen);
      await page.close();
      return combo;
    }
    // Panels opened from the map toolbar (mapToolbarHud.ts): diplomacy list and army list.
    for (const [name, act] of [['diplomacy', 'diplo'], ['army', 'army']]) {
      const clicked = await page.evaluate((a) => {
        const b = document.querySelector(`[data-act="${a}"]`);
        if (b) b.click();
        return !!b;
      }, act);
      if (!clicked) { combo.screens.push({ name, checked: 0, hits: [], note: 'no toolbar button' }); continue; }
      await page.waitForTimeout(300);
      await fonts();
      await screen(name);
    }
    await page.close();
    return combo;
  };

  for (const view of ['2d', '3d']) {
    if (view === '3d' && !CITY) continue;
    for (const lang of LANGS) {
      for (const vp of VIEWPORTS) {
        const combo = await runCombo(lang, vp, false, view);
        report.combos.push(combo);
        console.log(`[${view} ${lang} ${combo.viewport}] ${combo.screens.map((s) => `${s.name}: ${s.checked} txt, ${s.hits.length} hits${s.note ? ` (${s.note})` : ''}`).join(' | ')}`);
        for (const e of combo.pageErrors) console.log(`  page error: ${e.slice(0, 200)}`);
      }
    }
  }
  if (MUTATE) {
    await runCombo(LANGS[0], VIEWPORTS[0], true);
    console.log(`mutation: detected=${report.mutation.detected} types=${JSON.stringify(report.mutation.hitTypes)}`);
    if (!report.mutation.detected) exitCode = 1;
  }
  if (OUT) writeFileSync(OUT, JSON.stringify(report, null, 2));
} catch (e) {
  console.error(`measure-text-length: harness error: ${e && e.stack ? e.stack : e}`);
  exitCode = 2;
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) server.close();
  rmSync(tmp, { recursive: true, force: true });
}
process.exit(exitCode);
