'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { chromium } = require('../../../gpu-check/node_modules/playwright-core');
const observer = require('../G31-TASK04-OP-DOM-MARKER-OBSERVER-01/dom-marker-observer.cjs');
const { assertTwoPlayers, selectProductionMarker, assertPostProductionTurn } = require('./scenario-contract.cjs');

const ROOT = path.resolve(__dirname, '../..');
const BUILD = path.join(ROOT, 'scratch/host-task14-cfbe3ae0-02');
const PINS = [
  ['index.html', 21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  ['audio-pack-1.js', 39803262, '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
  ['audio-pack-2.js', 39999512, '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
  ['audio-pack-3.js', 11556324, '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
];

function exactText(values, label) {
  if (!Array.isArray(values) || values.length !== 1 || typeof values[0] !== 'string' || !values[0].trim()) throw new Error(`${label}: expected exactly one non-empty text value`);
  return values[0].trim();
}

function domAdapter(records) {
  const nodes = records.map(record => {
    const ancestors = (record.ancestors || []).map(item => ({
      innerText: item.text || '', textContent: item.text || '', parentElement: null,
      getAttribute: name => name === 'data-city-name' ? item.explicitCity : null,
    }));
    for (let i = 0; i + 1 < ancestors.length; i += 1) ancestors[i].parentElement = ancestors[i + 1];
    return { index: record.index, parentElement: ancestors[0] || null,
      getAttribute: name => name === 'data-sp-open' ? record.id : null,
      closest: selector => selector === '[data-city-name]' ? ancestors.find(a => a.getAttribute('data-city-name')) || null : null,
      getClientRects: () => record.hidden ? [] : [{}] };
  });
  return { querySelectorAll: selector => selector === '[data-sp-open]' ? nodes : [] };
}

(async () => {
  const output = path.resolve(process.argv[2] || path.join(__dirname, 'capture.json'));
  const files = new Map();
  for (const [name, bytes, sha] of PINS) {
    const data = fs.readFileSync(path.join(BUILD, name));
    if (data.length !== bytes || crypto.createHash('sha256').update(data).digest('hex') !== sha) throw new Error(`build pin mismatch: ${name}`);
    files.set('/' + name, data);
  }
  const server = http.createServer((req, res) => {
    const key = String(req.url || '').split('?')[0];
    if (!files.has(key)) return res.writeHead(404).end();
    res.setHeader('Content-Type', key.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript');
    res.end(files.get(key));
  });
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
    const player1 = exactText(await page.locator('.civ-newgame .civ-grid:not(.ai-civ-grid) .card.sel .cn').evaluateAll(es => es.map(e => e.textContent.trim()).filter(Boolean)), 'seat 1 identity');
    await page.locator('.civ-newgame .nb.next').first().click({ timeout: 8000 });
    await page.getByRole('button', { name: /dodaj drugiego gracza/i }).click({ timeout: 8000 });
    await page.getByRole('button', { name: /dalej/i }).click({ timeout: 8000 });
    await page.getByRole('heading', { name: /fotel 2/i }).waitFor({ timeout: 8000 });
    const seat2Grid = page.locator('.civ-newgame .civ-grid').filter({ has: page.locator('.card.sel') });
    const player2 = exactText(await seat2Grid.locator('.card.sel .cn').evaluateAll(es => es.map(e => e.textContent.trim()).filter(Boolean)), 'seat 2 identity');
    const players = assertTwoPlayers([player1, player2]);
    await page.getByRole('button', { name: /blisko/i }).click({ timeout: 8000 });
    await page.locator('.civ-newgame button.nb.next').click({ timeout: 8000 });
    await page.waitForFunction(() => /ZAŁ[ÓO]Ż MIASTO/i.test(document.body.innerText) && document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.tagName === 'CANVAS', null, { timeout: 120000 });
    const { width, height } = page.viewportSize();
    let founded = false;
    for (const [dx, dy] of [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40], [70, 35], [-70, -35]]) {
      if (!await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', [width / 2 + dx, height / 2 + dy])) continue;
      await page.mouse.click(width / 2 + dx, height / 2 + dy);
      await page.waitForTimeout(700);
      if (!/ZAŁ[ÓO]Ż MIASTO/i.test(await page.locator('body').innerText())) { founded = true; break; }
    }
    if (!founded) throw new Error('could not finish the required first city action');
    const records = await page.locator('[data-sp-open]').evaluateAll(elements => elements.map((element, index) => {
      const ancestors = [];
      for (let node = element, depth = 0; node && depth < 8; node = node.parentElement, depth += 1) ancestors.push({ explicitCity: node.getAttribute('data-city-name'), text: String(node.textContent || '') });
      return { index, id: element.getAttribute('data-sp-open'), hidden: !(element.getClientRects?.().length), ancestors };
    }));
    const inventory = observer.inventoryDataSpOpen(domAdapter(records));
    const firstCityMarker = selectProductionMarker(inventory.markers.map(m => ({ id: m.id, city: m.city })), inventory.markers.find(m => m.id === 'prod-empty-city0')?.city);
    const selected = inventory.markers.find(marker => marker.id === firstCityMarker.id);
    if (!selected || selected.hidden) throw new Error('BLOCK: selected city production marker is hidden');
    const before = observer.resolveUniqueCity(inventory, selected.city);
    if (before.id !== firstCityMarker.id) throw new Error('BLOCK: data-sp-open identity changed during observation');
    const marker = page.locator('[data-sp-open]').nth(before.index);
    if (await marker.getAttribute('data-sp-open') !== before.id) throw new Error('BLOCK: marker changed before click');
    await marker.click({ timeout: 8000 });
    const cityPanelText = await page.locator('body').innerText();
    const panelIdentity = observer.resolveUniqueCity({ count: 1, markers: [{ index: 0, id: before.id, city: selected.city, hidden: false }] }, selected.city);
    if (!cityPanelText.toLocaleUpperCase('pl-PL').includes(selected.city.toLocaleUpperCase('pl-PL'))) throw new Error('BLOCK: production panel does not identify observed city');
    const palaceLabel = page.getByText('Pałac', { exact: true });
    const palaceRow = palaceLabel.locator('xpath=ancestor::*[.//button[normalize-space(.)="Buduj"]][1]');
    const build = palaceRow.getByRole('button', { name: /^buduj$/i });
    if (await build.count() !== 1 || !(await build.isEnabled())) throw new Error('Palace production button missing, ambiguous, or disabled');
    await build.click({ timeout: 8000 });
    await page.waitForFunction(city => document.body.innerText.includes(city) && /Pałac/.test(document.body.innerText) && /Zebrana Praca/i.test(document.body.innerText), selected.city, { timeout: 15000 });
    await page.getByRole('button', { name: /wróć na mapę/i }).click({ timeout: 8000 });
    const postProduction = await page.locator('body').innerText();
    const turnMatch = postProduction.match(/TURA\s+(\d+)/i);
    if (!turnMatch) throw new Error('BLOCK: post-production turn number absent');
    const result = {
      utc: new Date().toISOString(), scope: 'host diagnostic; offer refusal itself requires an actual offer and is not triggered by this deterministic first-turn fixture',
      creator: { seats: players, selector: '.civ-newgame .civ-grid:not(.ai-civ-grid) .card.sel .cn' },
      production: { markerId: before.id, city: selected.city, panelIdentityMatched: true, selectedItem: 'Pałac', postProductionTurn: Number(turnMatch[1]), productionVisibleAfterReturn: postProduction.includes(selected.city) },
      offerRefusal: { status: 'NOT EXERCISED', reason: 'no deterministic offer is present in the new-game first-turn fixture' },
      buildSha256: PINS[0][2], markerObservation: { count: inventory.count, selected: { id: panelIdentity.id, city: panelIdentity.city } },
    };
    fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
    console.log(`WROTE ${output}`);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(err => { console.error(err.stack || err); process.exitCode = 1; });
