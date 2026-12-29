'use strict';

const fs = require('node:fs');
const path = require('node:path');

const KEY = 'C22/MIG15/TASK03/G37/OP/TWO-HUMAN-BOOT/01';

function validateHumanSeats({ seats, aiSeats = [] }) {
  if (!Array.isArray(seats) || seats.length !== 2) throw new Error('REJECTED: configuration must contain exactly two human seats');
  const names = seats.map(value => String(value || '').trim());
  if (names.some(name => !name) || new Set(names).size !== 2) throw new Error('REJECTED: both human seats need distinct visible civilization labels');
  if (!Array.isArray(aiSeats) || aiSeats.some(value => names.includes(String(value || '').trim()))) {
    throw new Error('REJECTED: AI configuration overlaps a configured human seat');
  }
  return { humanSeats: names, aiSeats: aiSeats.map(value => String(value).trim()).filter(Boolean) };
}

function loadPlaywright() {
  const modulePath = process.env.C22_PLAYWRIGHT_MODULE;
  if (!modulePath || !path.isAbsolute(modulePath)) throw new Error('BLOCK: C22_PLAYWRIGHT_MODULE must be the absolute host-provided playwright-core path');
  const pw = require(require.resolve(modulePath));
  if (!pw.chromium || typeof pw.chromium.connectOverCDP !== 'function') throw new Error('BLOCK: host Playwright does not expose chromium.connectOverCDP');
  return pw;
}

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`BLOCK: missing ${name}`);
  return value;
}

async function oneVisible(page, selector, label) {
  const locator = page.locator(selector);
  const count = await locator.count();
  if (count !== 1 || !(await locator.isVisible())) throw new Error(`BLOCK: expected one visible ${label}, found ${count}`);
  return locator;
}

async function clickMenuNewGame(page) {
  const candidates = page.getByRole('button', { name: /^(nowa gra|rozpocznij od nowa)$/i });
  const count = await candidates.count();
  if (count === 1 && await candidates.isVisible()) await candidates.click();
  else if (!(await page.locator('.civ-newgame').isVisible().catch(() => false))) {
    throw new Error(`BLOCK: public menu did not expose a unique Nowa gra control or the new-game creator (count=${count})`);
  }
}

async function selectedCiv(page) {
  const selected = page.locator('.civ-newgame .civ-grid .card.sel .cn');
  if (await selected.count() !== 1) throw new Error('BLOCK: expected exactly one selected public civilization card');
  const label = (await selected.innerText()).trim();
  if (!label) throw new Error('BLOCK: selected civilization has no visible label');
  return label;
}

async function publicActiveSeat(page) {
  return page.evaluate(() => {
    const visible = el => !!el && el.getClientRects().length > 0;
    const selectors = ['[data-active-player]', '.active-player-name', '#active-player-name', '.civ-hud-player-name'];
    for (const selector of selectors) {
      const el = [...document.querySelectorAll(selector)].find(visible);
      if (el) return (el.textContent || '').trim();
    }
    return '';
  });
}

async function runHost() {
  const endpoint = requiredEnv('C22_CDP_ENDPOINT');
  const pw = loadPlaywright();
  const browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
  try {
    const pages = browser.contexts().flatMap(context => context.pages());
    const page = pages.find(candidate => /\/gra\//.test(candidate.url()));
    if (!page) throw new Error('BLOCK: host Chrome has no already-open public game tab matching /gra/');
    await clickMenuNewGame(page);
    const configure = page.getByRole('button', { name: /^Rozpocznij konfigurację/i });
    if (await configure.count() === 1 && await configure.isVisible()) await configure.click();
    await page.waitForSelector('.civ-newgame .nav .nb.next', { state: 'visible', timeout: 10000 });

    // Keep the build's default epoch and first civilization; advance only through the public wizard.
    const next = () => page.locator('.civ-newgame .nav .nb.next');
    if (await next().count() !== 1 || await next().isDisabled()) throw new Error('BLOCK: public epoch step is not ready to advance');
    await next().click();
    await page.waitForTimeout(100);
    if (await next().count() !== 1 || await next().isDisabled()) throw new Error('BLOCK: public first-civilization step is not ready to advance');
    const firstCiv = await selectedCiv(page);
    await next().click();
    await page.waitForSelector('.civ-newgame .seat2-toggle-btn', { state: 'visible', timeout: 10000 });
    const toggle = await oneVisible(page, '.civ-newgame .seat2-toggle-btn', 'second human hot-seat control');
    if (!/Dodaj drugiego gracza \(hot-seat\)/i.test(await toggle.innerText())) throw new Error('BLOCK: unexpected second-human control label');
    await toggle.click();
    if (!(await toggle.getAttribute('class')).includes('on')) throw new Error('REJECTED: second human hot-seat seat did not activate');

    if (await next().isDisabled()) throw new Error('BLOCK: settings step cannot advance with second human enabled');
    await next().click();
    await page.waitForSelector('.civ-newgame .epoch-navhint', { state: 'visible', timeout: 10000 });
    if (!/Fotel 2.*hot-seat/i.test(await page.locator('.civ-newgame .epoch-navhint').innerText())) throw new Error('REJECTED: creator did not enter the second human seat configuration');
    const secondOptions = page.locator('.civ-newgame .civ-grid .card:not(.disabled)');
    const optionCount = await secondOptions.count();
    if (optionCount < 1) throw new Error('REJECTED: second human seat has no available distinct civilization');
    await secondOptions.first().click();
    const secondCiv = await selectedCiv(page);
    const config = validateHumanSeats({ seats: [firstCiv, secondCiv], aiSeats: [] });
    if (firstCiv === secondCiv) throw new Error('REJECTED: both human seats resolve to the same civilization');
    const start = await oneVisible(page, '.civ-newgame .nav .nb.next', 'start game control');
    if (await start.isDisabled() || !/Rozpocznij grę/i.test(await start.innerText())) throw new Error('BLOCK: second-seat configuration is incomplete or start label is unexpected');
    await start.click();
    await page.waitForSelector('.civ-newgame', { state: 'hidden', timeout: 120000 });
    await page.waitForTimeout(1200);

    const initialActive = await publicActiveSeat(page);
    if (!initialActive || !initialActive.toLocaleLowerCase().includes(firstCiv.toLocaleLowerCase())) {
      throw new Error(`REJECTED: initial public active-seat indicator does not identify configured seat 1 (${JSON.stringify(initialActive)})`);
    }
    const endTurn = await oneVisible(page, '[data-end]', 'ordinary end-turn control');
    await endTurn.click();
    await page.waitForSelector('.hot-seat-handoff-overlay', { state: 'visible', timeout: 30000 });
    const handoff = await page.evaluate(() => {
      const overlay = document.querySelector('.hot-seat-handoff-overlay');
      return {
        from: overlay?.querySelector('.hsh-from')?.textContent?.trim() || '',
        to: overlay?.querySelector('.hsh-to')?.textContent?.trim() || '',
        continueVisible: !!overlay?.querySelector('.hsh-btn')?.getClientRects().length,
      };
    });
    if (!handoff.from || !handoff.to || !handoff.continueVisible || handoff.from === handoff.to) throw new Error('REJECTED: public handoff does not show two distinct human seats');
    if (!handoff.from.toLocaleLowerCase().includes(firstCiv.toLocaleLowerCase()) || !handoff.to.toLocaleLowerCase().includes(secondCiv.toLocaleLowerCase())) {
      throw new Error(`REJECTED: public handoff labels do not match configured civilizations (${JSON.stringify(handoff)})`);
    }
    await (await oneVisible(page, '.hot-seat-handoff-overlay .hsh-btn', 'hot-seat handoff continue')).click();
    await page.waitForSelector('.hot-seat-handoff-overlay', { state: 'hidden', timeout: 15000 });
    const secondActive = await publicActiveSeat(page);
    if (!secondActive || !secondActive.toLocaleLowerCase().includes(secondCiv.toLocaleLowerCase())) throw new Error(`REJECTED: second seat is not publicly active after handoff (${JSON.stringify(secondActive)})`);

    await (await oneVisible(page, '.tb.inter-human[data-act="interhuman"]', 'public inter-human diplomacy control')).click();
    await page.waitForSelector('.civ-ihd-overlay', { state: 'visible', timeout: 10000 });
    await oneVisible(page, '.civ-ihd-overlay .ihd-new-type', 'offer composer type selector');
    await oneVisible(page, '.civ-ihd-overlay .ihd-new-submit', 'offer composer submit control');
    const output = path.resolve(process.env.C22_TWO_HUMAN_BOOT_OUTPUT || path.join(__dirname, 'host-result.json'));
    const result = {
      key: KEY,
      verdict: 'PREPARED_AT_OFFER_COMPOSER',
      utc: new Date().toISOString(),
      source: { pageUrl: page.url(), evidence: 'public game creator, hot-seat handoff overlay, and inter-human offer composer' },
      seats: config.humanSeats,
      aiSeats: config.aiSeats,
      observed: { initialActive, handoff, secondActive, offerComposerVisible: true, offerSubmitted: false },
      limits: ['host runtime observation only if this command is run by the authorized host', 'no offer fields were changed or submitted'],
    };
    fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
    process.stdout.write(JSON.stringify({ ...result, output }, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

if (process.argv.includes('--offline-check')) {
  const badAi = process.argv.includes('--invalid-ai');
  try {
    validateHumanSeats(badAi
      ? { seats: ['Seat One', 'Seat Two'], aiSeats: ['Seat Two'] }
      : { seats: ['Seat One', 'Seat One'], aiSeats: [] });
    process.stderr.write('FAIL: negative configuration unexpectedly accepted\n');
    process.exitCode = 1;
  } catch (error) {
    process.stdout.write(`${error.message}\n`);
  }
} else if (require.main === module) {
  if (!process.argv.includes('--host-run')) {
    process.stderr.write('Usage: node two-human-boot.cjs --host-run | --offline-check [--invalid-ai]\n');
    process.exitCode = 2;
  } else {
    runHost().catch(error => {
      process.stderr.write(JSON.stringify({ key: KEY, verdict: 'BLOCK', error: error.message }) + '\n');
      process.exitCode = 2;
    });
  }
}

module.exports = { KEY, validateHumanSeats };
