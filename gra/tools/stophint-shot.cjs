'use strict';
// R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1 r3: zrzuty z ZYWEGO Chromium 1920x1080, deviceScaleFactor 2 (vite dev server, prawdziwa BattleScene).
// Dla kazdego scenariusza: (1) PRZED zblizeniem (brak oznaczenia), (2) PO zatrzymaniu przed pierwszym ciosem (oznaczenie widoczne),
// (3) PO ciosie (oznaczenie zniknelo). Scenariusze: auto-atk-gracza, auto-atk-AI (symetria), manual-attack (tryb reczny).
// Uzycie (z gra/): OUT=<katalog> node tools/stophint-shot.cjs [scenariusz...]   (domyslnie wszystkie)
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const root = path.resolve(__dirname, '..');
const OUT = process.env.OUT || path.join(root, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const SC = {
  'auto-atk-barb':  { atkOwner: 'barb', manual: false },
  'auto-atk-player': { atkOwner: 'player', manual: false },
  'manual-attack-player-atk': { atkOwner: 'player', manual: true },
  'manual-attack-barb-atk': { atkOwner: 'barb', manual: true },
  // Tryb reczny, gracz trzyma pozycje, a komputer podchodzi i zatrzymuje sie przed pierwszym ciosem (hint przy jednostce KOMPUTERA).
  'manual-hold-ai-atk': { atkOwner: 'barb', manual: true, hold: true },   // komputer = atakujacy
  'manual-hold-ai-def': { atkOwner: 'player', manual: true, hold: true }, // komputer = obronca (symetria stron)
};
// Domyslnie tylko scenariusze reczne: w AUTO czasu rzeczywistego (fala planowana na klonach + zasada pelnego ruchu) jednostka po dojsciu
// uderza w tej samej turze -- zatrzymania z reguly pierwszego zblizenia nie ma, wiec oznaczenia tez nie (zmierzone: dbg + sonda).
const want = process.argv.slice(2).length ? process.argv.slice(2) : ['manual-hold-ai-atk', 'manual-hold-ai-def'];
(async () => {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  const exe = process.env.CHROMIUM_PATH || require('./_chrome-path.cjs').resolveChromePath() || '/opt/pw-browsers/chromium';
  const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const report = [];
  for (const name of want) {
    const sc = SC[name];
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/stophint-shot-entry.html`, { waitUntil: 'load', timeout: 90000 });
    await p.waitForFunction(() => window.__shot?.ready === true, undefined, { timeout: 90000 });
    await p.evaluate((c) => { window.__shot.mk({ unit: 'Wojownik', atkOwner: c.atkOwner, seed: 1000 }); const s = window.__scene; s.paused = true; }, sc);
    await p.waitForTimeout(1500);
    // PRZED zblizeniem: pauza, nic nie ruszone.
    const hintCount = () => p.evaluate(() => window.__scene.floatLabels.filter((f) => f.stopHint).length);
    const domHint = () => p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.textContent === 'Cios w następnej turze' && d.isConnected).length);
    const state = () => p.evaluate(() => { const s = window.__scene; return { round: s.roundNo, latched: s._meleeLatched, atk: [s.atk[0].q, s.atk[0].r], def: [s.def[0].q, s.def[0].r], blows: (s.log || []).filter((l) => /trafia|chybia/.test(l)).length, manual: s._manualMode }; });
    const r = { name, before: { hints: await hintCount(), dom: await domHint(), state: await state() } };
    await p.screenshot({ path: path.join(OUT, `${name}-1-przed.png`) });
    await p.evaluate((c) => {
      const s = window.__scene; s.paused = false; s._setSpeedIdx(Number(window.__speedIdx ?? 5), { clamp: true });
      if (c.manual) {
        // tryb reczny: gracz (strona gracza) dostaje rozkaz ataku na jedyna jednostke wroga; start tury po rozkazie jak w sondzie.
        const playerSide = c.atkOwner === 'barb' ? 'def' : 'atk';
        const player = s[playerSide][0]; const enemy = s[playerSide === 'atk' ? 'def' : 'atk'][0];
        window.__manualIv = setInterval(() => {
          if (s.finished) { clearInterval(window.__manualIv); return; }
          if (s._battleAwaitingOrders && !s.busy) { player.playerOrder = c.hold ? { type: 'hold' } : { type: 'attack', targetId: enemy.bu.id }; s._kickoffBattleTurn(); }
        }, 20);
      } else if (s._manualMode) { s._toggleManualMode(); }
    }, sc);
    // Czekaj na oznaczenie (zatrzymanie przed pierwszym ciosem).
    // Wykrycie po stronie strony (interwal 4 ms) -- polling z Node przy renderze swiftshader 1920x1080 dpr 2 jest za wolny.
    await p.evaluate(() => { window.__hintSeen = false; window.__hivA = setInterval(() => { const s = window.__scene; if (s.floatLabels.some((f) => f.stopHint)) { s.paused = true; window.__hintSeen = true; clearInterval(window.__hivA); } }, 4); });
    let seen = false;
    try { await p.waitForFunction(() => window.__hintSeen === true, undefined, { timeout: Number(process.env.WAIT_MS || 240000), polling: 100 }); seen = true; } catch { seen = false; }
    r.hintSeen = seen;
    if (seen) {
      await p.waitForTimeout(250); // kilka klatek, zeby etykieta dostala pozycje ekranowa
      await p.evaluate(() => { window.__scene.paused = true; });
      await p.waitForTimeout(300);
      r.stopped = { hints: await hintCount(), dom: await domHint(), state: await state() };
      await p.screenshot({ path: path.join(OUT, `${name}-2-po-zatrzymaniu.png`) });
      // Zblizony kadr przy jednostce (clip w px CSS, dpr 2 => ostre).
      const pos = await p.evaluate(() => { const l = window.__scene.floatLabels.find((f) => f.stopHint); const el = l.elem.getBoundingClientRect(); return { x: el.x, y: el.y, w: el.width, h: el.height, text: l.elem.textContent, color: l.elem.style.color, ownerSide: l.owner && l.owner.side }; });
      r.labelBox = pos;
      const cx = Math.max(0, Math.min(1920 - 480, pos.x + pos.w / 2 - 240)); const cy = Math.max(0, Math.min(1080 - 300, pos.y - 120));
      await p.screenshot({ path: path.join(OUT, `${name}-2b-po-zatrzymaniu-kadr.png`), clip: { x: cx, y: cy, width: 480, height: 300 } });
      await p.evaluate(() => { window.__scene.paused = false; });
      // Czekaj na pierwszy cios i zniknięcie oznaczenia.
      await p.evaluate(() => { window.__gone = false; window.__hivB = setInterval(() => { const s = window.__scene; const bl = (s.log || []).filter((l) => /trafia|chybia/.test(l)).length; if (!s.floatLabels.some((f) => f.stopHint) && bl > 0) { s.paused = true; window.__gone = true; clearInterval(window.__hivB); } }, 4); });
      let gone = false;
      try { await p.waitForFunction(() => window.__gone === true, undefined, { timeout: Number(process.env.WAIT_MS || 240000), polling: 100 }); gone = true; } catch { gone = false; }
      r.hintGoneAfterBlow = gone;
      await p.waitForTimeout(200);
      await p.evaluate(() => { window.__scene.paused = true; });
      await p.waitForTimeout(300);
      r.afterBlow = { hints: await hintCount(), dom: await domHint(), state: await state() };
      await p.screenshot({ path: path.join(OUT, `${name}-3-po-ciosie.png`) });
      await p.screenshot({ path: path.join(OUT, `${name}-3b-po-ciosie-kadr.png`), clip: { x: cx, y: cy, width: 480, height: 300 } });
    }
    report.push(r);
    console.log(JSON.stringify(r));
    await ctx.close();
  }
  fs.writeFileSync(path.join(OUT, 'raport-zrzutow.json'), JSON.stringify(report, null, 2));
  await browser.close(); await server.close();
})().catch((e) => { console.error(e.stack || e); process.exit(1); });
