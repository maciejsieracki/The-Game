'use strict';
// Sonda: ile tur w sandboxie ?playtest=mapa da się zagrać i co blokuje. Użycie: node advance-probe.cjs <doTury>
const L = require('./lib.cjs');
(async () => {
  const target = parseInt(process.argv[2] || '5', 10);
  const { browser, page, consoleErrors, warns } = await L.launch(1);
  try {
    await L.bootPlaytest(page);
    L.LOG('pokoj z 1:', await page.evaluate(() => window.__respektMilTest.setPokoj(1)));
    const ctx = L.econ.newCtx();
    while ((await L.turnOf(page)) < target) {
      const t0 = Date.now();
      const r = await L.playTurn(page, ctx, { rejectOffers: true });
      L.LOG('tura', r, 'ms', Date.now() - t0);
      if (!r.ok) { L.LOG('STOP', await L.dumpStuck(page, warns)); await L.shot(page, '_stuck-probe.png'); break; }
    }
    L.LOG('errors', consoleErrors.slice(0, 5), 'warns', warns.slice(-3));
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
