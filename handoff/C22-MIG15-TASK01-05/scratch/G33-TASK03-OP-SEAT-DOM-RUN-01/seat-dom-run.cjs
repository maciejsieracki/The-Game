'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { chromium } = require('../../gpu-check/node_modules/playwright-core');
const { assertTwoPlayers, exactlyOne, productionCity } = require('./seat-dom-contract.cjs');

const ROOT = path.resolve(__dirname, '../..');
const BUILD_DIR = path.join(ROOT, 'scratch/host-task14-cfbe3ae0-02');
const PINS = [
  ['index.html', 21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  ['audio-pack-1.js', 39803262, '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
  ['audio-pack-2.js', 39999512, '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
  ['audio-pack-3.js', 11556324, '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
];
const files = new Map();
for (const [name, bytes, sha] of PINS) {
  const data = fs.readFileSync(path.join(BUILD_DIR, name));
  if (data.length !== bytes || crypto.createHash('sha256').update(data).digest('hex') !== sha) throw new Error(`build pin mismatch: ${name}`);
  files.set('/' + name, data);
}
const server = http.createServer((req, res) => {
  const key = String(req.url || '').split('?')[0];
  if (!files.has(key)) return res.writeHead(404).end();
  res.setHeader('Content-Type', key.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript');
  res.end(files.get(key));
});
const oneText = async (locator, label) => exactlyOne(await locator.evaluateAll(es => es.map(e => (e.innerText || e.textContent || '').trim()).filter(Boolean)), label);
const selectFirstVisible = async (page, selector, name, label) => {
  const loc = page.locator(selector).filter({ hasText: name });
  if (await loc.count() !== 1) throw new Error(`${label}: expected unique ${name}`);
  await loc.click({ timeout: 8000 });
};

(async () => {
  const output = path.resolve(process.argv[2] || path.join(__dirname, 'capture.json'));
  let browser;
  try {
    await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
    const origin = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true, args: ['--mute-audio'], ignoreDefaultArgs: ['--disable-gpu', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox'] });
    const page = await browser.newPage();
    await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
    await page.goto(origin + '/index.html', { timeout: 45000 });
    await page.getByRole('button', { name: /rozpocznij gr/i }).first().click({ timeout: 8000 });
    await page.locator('.civ-newgame .cta-hero').first().click({ timeout: 8000 });
    await page.locator('.civ-newgame .nb.next').first().click({ timeout: 8000 });
    await page.locator('.civ-newgame .civ-grid .card:not(.disabled)').first().click({ timeout: 8000 });
    const player1 = await oneText(page.locator('.civ-newgame .civ-grid:not(.ai-civ-grid) .card.sel .cn'), 'creator seat 1 selected civilization');
    await page.locator('.civ-newgame .nb.next').first().click({ timeout: 8000 });
    await page.getByRole('button', { name: /dodaj drugiego gracza/i }).click({ timeout: 8000 });
    await page.getByRole('button', { name: /dalej/i }).click({ timeout: 8000 });
    await page.getByRole('heading', { name: /fotel 2/i }).waitFor({ timeout: 8000 });
    const seat2Grid = page.locator('.civ-newgame .civ-grid').filter({ has: page.locator('.card.sel') });
    const player2 = await oneText(seat2Grid.locator('.card.sel .cn'), 'creator seat 2 selected civilization');
    const players = assertTwoPlayers([player1, player2]);
    await page.getByRole('button', { name: /blisko/i }).click({ timeout: 8000 });
    await page.locator('.civ-newgame button.nb.next').click({ timeout: 8000 });
    await page.waitForFunction(() => document.body.innerText.includes('ZAŁÓŻ MIASTO') || document.body.innerText.includes('ZAŁOŻ MIASTO'), null, { timeout: 120000 });
    await page.waitForFunction(() => document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.tagName === 'CANVAS', null, { timeout: 120000 });
    await page.waitForTimeout(1000);
    const { width, height } = page.viewportSize();
    let founded = false;
    for (const [dx, dy] of [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40], [70, 35], [-70, -35]]) {
      if (await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', [width / 2 + dx, height / 2 + dy])) {
        await page.mouse.click(width / 2 + dx, height / 2 + dy);
        await page.waitForTimeout(700);
        if (!/ZAŁ[ÓO]Ż MIASTO/i.test(await page.locator('body').innerText())) { founded = true; break; }
      }
    }
    if (!founded) throw new Error('could not finish the required first city action');
    const entry = page.locator('button[data-sp-open^="prod-empty-city"]');
    if (await entry.count() !== 1) throw new Error(`production entry selector missing or ambiguous: ${await entry.count()}`);
    const entryText = await entry.innerText();
    const city = productionCity(entryText);
    await entry.click({ timeout: 8000 });
    const title = page.locator('.civ-newgame');
    if (await title.count()) throw new Error('creator still visible after production entry opened');
    const cityHeading = page.getByText(city, { exact: true });
    if (await cityHeading.count() < 1) throw new Error(`production panel does not identify city ${city}`);
    const palaceLabel = page.getByText('Pałac', { exact: true });
    if (await palaceLabel.count() !== 1) throw new Error(`Palace label missing or ambiguous: ${await palaceLabel.count()}`);
    const palaceRow = palaceLabel.locator('xpath=ancestor::*[.//button[normalize-space(.)="Buduj"]][1]');
    const build = palaceRow.getByRole('button', { name: /^buduj$/i });
    if (await build.count() !== 1 || !(await build.isEnabled())) throw new Error('Palace production button missing, ambiguous, or disabled');
    await build.click({ timeout: 8000 });
    await page.waitForTimeout(900);
    const postProduction = await page.locator('body').innerText();
    if (!postProduction.includes(city) || !/Pałac/.test(postProduction) || !/Zebrana Praca/i.test(postProduction)) throw new Error('post-production DOM lacks city, selected item, or progress');
    const result = { utc: new Date().toISOString(), scope: 'host-only diagnostic; not executed in this operator turn', creator: { selector: '.civ-newgame .civ-grid:not(.ai-civ-grid) .card.sel .cn', players }, afterProduction: { entrySelector: 'button[data-sp-open^="prod-empty-city"]', city, selectedItem: 'Pałac', evidence: postProduction.match(/Pałac[\s\S]{0,180}Zebrana Praca[^\n]*/)?.[0] || 'city production panel contains Pałac and Zebrana Praca' }, buildSha256: PINS[0][2] };
    fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
    console.log(`WROTE ${output}`);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(err => { console.error(err.stack || err); process.exitCode = 1; });

