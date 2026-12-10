'use strict';
// R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 r5: slad jednostek uciekajacych (routed) w scenariuszu neverRout-hold:
// pozycja per runda + ciosy w uciekajacych (kto, skad, runda). Uzycie z gra/: SEED=1 CASE=chaska-atk node tools/battle-sideways-neverrout-trace.cjs
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const root = path.resolve(__dirname, '..');
const exe = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
const CH = 'Wojownik z maczugą (Chaska)';
const seed = Number(process.env.SEED || 1);
const c = process.env.CASE === 'chaska-def'
  ? { atk: 'Hastati:16', def: `${CH}:4,Wojownik:6` }
  : { atk: `${CH}:4,Wojownik:6`, def: 'Hastati:16' };
(async () => {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/battle-rout-pursuit-browser-entry.html?mode=watch&seed=${seed}&atk=${encodeURIComponent(c.atk)}&def=${encodeURIComponent(c.def)}`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => window.__e2e?.ready === true, undefined, { timeout: 60000 });
    await page.evaluate(() => {
      const s = window.__scene; const T = (window.__trace = { pos: {}, blows: [], routedAt: {} });
      const alive = (u) => !u.dead && !u.fadingOut && !u.removed;
      const snap = () => {
        for (const u of [...s.atk, ...s.def]) {
          if (!u.routed) continue;
          const k = u.side + ':' + u.bu.id;
          const a = (T.pos[k] = T.pos[k] || []);
          const last = a[a.length - 1];
          const cur = [s.roundNo, u.q, u.r, alive(u) ? 1 : 0];
          if (!last || last[0] !== cur[0] || last[1] !== cur[1] || last[2] !== cur[2] || last[3] !== cur[3]) a.push(cur);
        }
      };
      setInterval(snap, 100);
      const ob = s._singleBlow.bind(s);
      s._singleBlow = function (attacker, defender, ranged) {
        if (defender.routed) T.blows.push({ round: s.roundNo, att: attacker.side + ':' + attacker.bu.id + '@' + attacker.q + ',' + attacker.r, def: defender.side + ':' + defender.bu.id + '@' + defender.q + ',' + defender.r, ranged: !!ranged });
        return ob(attacker, defender, ranged);
      };
    });
    await page.waitForFunction(() => window.__e2e.done === true, undefined, { timeout: 280000, polling: 500 });
    const t = await page.evaluate(() => ({ trace: window.__trace, res: window.__e2e.result }));
    console.log(JSON.stringify({ seed, winner: t.res.winner, round: t.res.round, atk: t.res.atk, def: t.res.def }));
    for (const [k, v] of Object.entries(t.trace.pos)) console.log('POS', k, JSON.stringify(v));
    for (const b of t.trace.blows) console.log('BLOW', JSON.stringify(b));
    await page.close();
  } finally { await browser.close(); await server.close(); }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
