'use strict';
const { chromium } = require('/workspace/The-Game/gra/node_modules/playwright');
const BUNDLE_URL = 'http://127.0.0.1:4175/Gra-ROBOCZA.html';
const SEED = 4242;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true,
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('pageerror', e => console.error('[pageerror]', e.message));
    page.on('requestfailed', r => console.error('[requestfailed]', r.url(), r.failure()?.errorText));
    page.on('response', r => { if (r.status() >= 400) console.error('[http]', r.status(), r.url()); });
    page.on('console', m => {
      const t = m.text();
      if (m.type() === 'error' || /\[NewGame\] AI nacje|\[NewGame\] Tech|\[ClusterStart\]/.test(t)) console.log('[browser]', m.type(), t.slice(0, 350));
    });
    await page.goto(`${BUNDLE_URL}?civTest=1&civSeed=${SEED}&mapQuality=low`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => !!window.__nnsMeasureDebug && !!window.__civTest, null, { timeout: 60000 });
    console.log(JSON.stringify({ event: 'hooks-ready', release: 'FALA947-30TURN-REPEAT', seed: SEED }));
    await page.evaluate(() => window.__nnsMeasureDebug.startGame({ seed: 4242, mapSize: 'Maly', civTypes: 15, cityStates: 6,
      epochId: 'kamien', difficulty: 'normal', kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'latwy' }));

    const startupAt = Date.now();
    let ready = false;
    while (Date.now() - startupAt < 90000) {
      const progress = await page.evaluate(() => {
        const overlay = Array.from(document.querySelectorAll('.civ-map-load-panel')).find(el => el.offsetParent !== null);
        const t = window.__nnsMeasureDebug;
        return { overlay: overlay?.innerText?.replace(/\s+/g,' ').slice(0,160) ?? null,
          waitingFirstCity: t?.awaitingFirstCity?.() ?? null, turn: window.__civTest?.state()?.turn ?? null,
          cities: window.__civTest?.state()?.cities?.length ?? null };
      });
      console.log(JSON.stringify({ event: 'map-progress', elapsedMs: Date.now() - startupAt, ...progress }));
      if (!progress.overlay && progress.waitingFirstCity === true) { ready = true; break; }
      await wait(5000);
    }
    if (!ready) {
      console.log(JSON.stringify({ event: 'stopped-before-found', phase: 'map-generation', capMs: 90000 }));
      return;
    }

    const founded = await page.evaluate(() => window.__nnsMeasureDebug.foundFirstCity());
    if (!founded) throw new Error('foundFirstCity=false after map-ready');
    await page.evaluate(() => window.__nnsMeasureDebug.setFast(true));
    const collect = () => page.evaluate(() => {
      const state = window.__civTest.state();
      const civ = window.__musicEraTestDebug;
      const byCiv = {};
      for (const city of state.cities) {
        const key = civ?.civKeyOfOwner?.(city.ownerId) ?? `owner-${city.ownerId}`;
        (byCiv[key] ??= []).push(city.pop);
      }
      const summary = Object.fromEntries(Object.entries(byCiv).map(([key,pops]) => {
        pops.sort((a,b)=>a-b);
        return [key,{cities:pops.length, mean:+(pops.reduce((a,b)=>a+b,0)/pops.length).toFixed(3), median:pops[Math.floor(pops.length/2)], max:pops.at(-1), distribution:pops.reduce((d,p)=>(d[p]=(d[p]||0)+1,d),{})}];
      }));
      return { turn: state.turn, civs: summary };
    });
    const records = [await collect()];
    for (let i=0; i<30; i++) {
      const before = await page.evaluate(() => window.__civTest.state().turn);
      const gate = await page.evaluate(() => {
        const d=window.__nnsMeasureDebug; const g=d.gateInfo();
        if (!d.canEnd()) { d.setPlayerTreasury(Math.max(5000,g.treasury)); d.setPlayerGranary(Math.max(999,g.granary)); }
        return { before:d.canEnd(), after:d.gateInfo().canEnd, bypassed:!g.canEnd };
      });
      if (!gate.after) throw new Error(`blocked end-turn at ${before}: ${JSON.stringify(gate)}`);
      await page.evaluate(() => window.__nnsMeasureDebug.endTurn());
      await page.waitForFunction(t => window.__civTest.state().turn > t && !window.__nnsMeasureDebug.isEndTurnInProgress(), before,
        { timeout: 30000, polling: 250 });
      records.push({ ...(await collect()), gateBypass: gate.bypassed });
      console.log(JSON.stringify({ event:'turn-sample', index:i+1, ...records[records.length-1] }));
    }
    console.log(JSON.stringify({ event:'cohort-complete', seed:SEED, release:'FALA947-30TURN-REPEAT', settings:{map:'Maly',epoch:'Stone',difficulty:'normal',humanCulture:'hard',aiCulture:'easy'}, records }));
  } finally {
    await browser.close();
    console.log(JSON.stringify({ event:'browser-closed' }));
  }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
