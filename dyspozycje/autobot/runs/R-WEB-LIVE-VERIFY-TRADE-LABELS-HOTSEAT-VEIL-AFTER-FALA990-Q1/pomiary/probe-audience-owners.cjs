const { chromium } = require('/home/user/The-Game/.claude/worktrees/wf_efde6d5c-734-1/gra/node_modules/playwright');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await p.goto('file:///home/user/vb-live-out/index.html?playtest=mapa', { waitUntil: 'load', timeout: 180000 });
  await p.waitForFunction(() => !!window.__audienceRelTestDebug && !!window.__eraTestDebug && window.__eraTestDebug.getWorldState().citiesLen > 0 && window.__eraTestDebug.getWorldState().turn === 1, undefined, { timeout: 900000 });
  await wait(500);
  await p.evaluate(() => window.__audienceRelTestDebug.setupThirdParties());
  for (const o of [3, 2]) {
    await p.evaluate((x) => window.__audienceRelTestDebug.openAudience(x), o);
    await wait(1500);
    const info = await p.evaluate(() => Array.from(document.querySelectorAll('button[data-aid]')).map((x) => x.getAttribute('data-aid') + (x.disabled ? '|disabled' : '') + '|' + (x.getAttribute('title') || '').slice(0, 120)));
    console.log('owner', o, JSON.stringify(info));
    await p.screenshot({ path: `/home/user/vb-live-out/diag/owner-${o}.png` });
    await p.evaluate(() => window.__audienceRelTestDebug.closeAudience());
    await wait(300);
  }
  await b.close();
})().catch((e) => { console.error('ERR', e.message.slice(0, 400)); process.exit(1); });
