'use strict';
// L1: lista ofert w prawdziwym oknie negocjacji (audiencja -> "Umowa wymiany surowców").
// Usage: node live-l1.cjs <indexHtmlAbs> <outDirAbs>
const path = require('path');
const fs = require('fs');
const GRA = '/home/user/The-Game/.claude/worktrees/wf_efde6d5c-734-1/gra';
const { chromium } = require(path.join(GRA, 'node_modules', 'playwright'));
const INDEX = process.argv[2];
const OUT = process.argv[3];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    headless: true, executablePath: '/usr/bin/google-chrome',
    args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'],
  });
  const errors = [];
  const res = {};
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('file://' + INDEX + '?playtest=mapa', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__audienceRelTestDebug && !!window.__eraTestDebug
      && window.__eraTestDebug.getWorldState().citiesLen > 0 && window.__eraTestDebug.getWorldState().turn === 1,
      undefined, { timeout: 900000 });
    await wait(500);
    await page.evaluate(() => window.__audienceRelTestDebug.setupThirdParties());
    const contacts = await page.evaluate(() => window.__audienceRelTestDebug.getContacts());
    res.contacts = contacts;
    let owner = 3; res.tried = [];
    for (const o of [3, 4, 5, 2]) { owner = o; res.tried.push(o); await page.evaluate((x) => window.__audienceRelTestDebug.openAudience(x), o); await wait(400); if (await page.$("button[data-aid=\"14\"]:not([disabled])")) break; await page.evaluate(() => window.__audienceRelTestDebug.closeAudience()); }
    await page.waitForSelector("button[data-aid=\"14\"]:not([disabled])", { timeout: 30000 });
    await page.screenshot({ path: path.join(OUT, 'l1-1-audiencja.png') });
    await page.click("button[data-aid=\"14\"]:not([disabled])");
    await page.waitForSelector('.civ-diplo-basket', { timeout: 30000 });
    await wait(300);
    res.basketChips = await page.evaluate(() => Array.from(document.querySelectorAll('.civ-diplo-basket .cdb-chip'))
      .map((c) => ({ cls: c.className, text: (c.textContent || '').trim() })));
    const resChip = await page.$('.civ-diplo-basket .cdb-chip-typ[data-value="surowiec_ilosc"]');
    if (resChip) await resChip.click();
    await wait(200);
    res.resourceChipTexts = await page.evaluate(() => Array.from(document.querySelectorAll('.civ-diplo-basket .cdb-chip-resqty'))
      .map((c) => (c.textContent || '').trim()));
    res.basketText = await page.evaluate(() => (document.querySelector('.civ-diplo-basket')?.textContent || '').replace(/\s+/g, ' ').slice(0, 1500));
    res.hasHexMarker = await page.evaluate(() => (document.querySelector('.civ-diplo-basket')?.textContent || '').includes('hex.zloze'));
    await page.screenshot({ path: path.join(OUT, 'l1-2-koszyk.png') });
  } catch (e) {
    res.error = String((e && e.message) || e).slice(0, 800);
  } finally {
    res.consoleErrors = errors.slice(0, 20);
    fs.writeFileSync(path.join(OUT, 'l1-result.json'), JSON.stringify(res, null, 2));
    console.log(JSON.stringify(res, null, 2).slice(0, 6000));
    await browser.close();
  }
})();
