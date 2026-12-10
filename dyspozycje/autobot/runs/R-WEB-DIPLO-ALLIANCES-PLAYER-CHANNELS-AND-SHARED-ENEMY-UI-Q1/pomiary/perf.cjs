'use strict';
/**
 * perf.cjs — KROK 5 pkt (3): czas renderu okna dyplomacji z sharedWarRequestTargetsFor przy dużej liczbie AI.
 * Prawdziwa nowa gra (__nnsMeasureDebug.startGame, Epoka Żelaza, civTypes 15 = maksimum kreatora), potem wojny AI↔AI
 * przez istniejący hak __civTest.setWar i otwarcie audiencji (REALNE openDiplomacyAudience). Mierzy performance.now()
 * wokół openAudience (render synchroniczny) — dla N przycisków „Zaproponuj wspólną wojnę”.
 *   ALLYUI_DIST=/home/user/allyui-dist node perf.cjs [Standardowy|Duzy|Ogromny]
 */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const { wait, LOG } = L;
const SIZE = process.argv[2] || 'Standardowy';
(async () => {
  const { browser, page, consoleErrors } = await L.launch(1);
  const res = { mapSize: SIZE, bezWojen: !!process.env.NOWARS };
  if (process.env.NOWARS) await page.addInitScript(() => { window.__NOWARS = true; });
  try {
    await page.goto('file://' + L.DIST + '/index.html?civTest=1&civSeed=4242', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__nnsMeasureDebug && !!window.__aiTradeWiringTestDebug, null, { timeout: 180000 });
    await page.evaluate((s) => window.__nnsMeasureDebug.startGame({ seed: 4242, mapSize: s, civTypes: 15, cityStates: 2, epochId: 'zelazo', difficulty: 'trudny' }), SIZE);
    await page.waitForFunction(() => {
      const ov = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
      return !ov && window.__nnsMeasureDebug.awaitingFirstCity() === true;
    }, null, { timeout: 900000, polling: 1000 });
    await page.evaluate(() => window.__aiTradeWiringTestDebug.foundFirstCity());
    await page.evaluate(() => { const t = window.__truceTestDebug; if (t && t.suppressVictoryForTest) t.suppressVictoryForTest(); });
    await L.closeCivWelcome(page);
    const snap = await page.evaluate(() => window.__nnsMeasureDebug.snapshot());
    const ai = snap.owners.filter((o) => !o.cityState).map((o) => o.oid);
    res.aiOwners = ai.length; res.turn = snap.turn;
    LOG('AI (bez miast-panstw):', ai.length);
    // kontakty + pokój z wszystkimi AI (gracz zna wszystkich), AI[0] w wojnie ze wszystkimi pozostałymi
    for (const o of ai) await page.evaluate((x) => window.__respektMilTest.setPokoj(x), o);
    await L.closeCivWelcome(page);
    const A = ai[0];
    await page.evaluate(([a, others]) => { if (!window.__NOWARS) for (const x of others) window.__civTest.setWar(a, x); }, [A, ai.slice(1)]);
    const times = [];
    let buttons = 0;
    for (let i = 0; i < 12; i++) {
      const t = await page.evaluate((a) => {
        const t0 = performance.now();
        window.__audienceRelTestDebug.openAudience(a);
        const dt = performance.now() - t0;
        return { dt, n: document.querySelectorAll('.civ-diplo-aud button[data-sw-x]').length };
      }, A);
      await wait(400);
      times.push(Math.round(t.dt * 10) / 10); buttons = t.n;
      await page.evaluate(() => window.__audienceRelTestDebug.closeAudience());
      await wait(300);
    }
    res.przyciski = buttons; res.openAudienceMs = times;
    res.medianaMs = [...times].sort((x, y) => x - y)[Math.floor(times.length / 2)];
    res.maxMs = Math.max(...times);

    res.bledy_konsoli = consoleErrors;
  } catch (e) { res.wyjatek = String(e && e.stack || e).slice(0, 600); }
  finally {
    LOG('RES', res);
    fs.writeFileSync(path.join(L.OUT, 'pomiary', 'perf-wynik-' + SIZE + (process.env.NOWARS ? '-bez-wojen' : '') + '.json'), JSON.stringify(res, null, 1));
    await browser.close();
  }
})();
