'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KEY = 'C22/MIG15/TASK03/G35/OP/OFFER-SETUP/01';
const OFFER_TYPES = [
  { kind: 'zaproponuj_pakt', id: 'pact', reason: 'PACT' },
  { kind: 'zaproponuj_audiencje', id: 'audience', reason: 'AUDIENCE' },
];

function validateSetup({ sender, recipient, offers }) {
  if (typeof sender !== 'string' || !sender.trim() || typeof recipient !== 'string' || !recipient.trim() || sender.trim() === recipient.trim()) {
    throw new Error('REJECTED: wrong recipient or sender/recipient identity is empty or equal');
  }
  if (!Array.isArray(offers) || offers.length === 0) throw new Error('REJECTED: empty offer set');
  if (offers.some(o => !o || typeof o.id !== 'string' || !o.id.trim() || typeof o.kind !== 'string' || !o.kind.trim())) {
    throw new Error('REJECTED: empty or malformed offer identifier/state');
  }
  const ids = offers.map(o => o.id);
  if (new Set(ids).size !== ids.length) throw new Error('REJECTED: duplicate offer identifiers');
  if (offers.some(o => o.recipient && o.recipient !== recipient)) throw new Error('REJECTED: wrong recipient on offer');
  return { sender: sender.trim(), recipient: recipient.trim(), offers: offers.map(o => ({ ...o })) };
}

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`BLOCK: missing ${name}`);
  return value;
}

function loadPlaywright() {
  const modulePath = process.env.C22_PLAYWRIGHT_MODULE;
  if (!modulePath || !path.isAbsolute(modulePath)) throw new Error('BLOCK: set C22_PLAYWRIGHT_MODULE to the absolute host-provided Playwright module path');
  const resolved = require.resolve(modulePath);
  return require(resolved);
}

async function uniqueVisible(page, selector, label) {
  const loc = page.locator(selector);
  const count = await loc.count();
  if (count !== 1 || !(await loc.isVisible())) throw new Error(`BLOCK: ${label} must be one visible public UI element (count=${count})`);
  return loc;
}

async function visibleRows(page) {
  return page.evaluate(() => {
    const visible = el => Boolean(el && el.getClientRects().length);
    const overlay = document.querySelector('.civ-ihd-overlay');
    return {
      inboxVisible: visible(overlay),
      headings: [...document.querySelectorAll('.civ-ihd-box h3')].filter(visible).map(el => el.textContent.trim()),
      rows: [...document.querySelectorAll('.civ-ihd-item[data-id]')].filter(visible).map(row => ({
        id: row.getAttribute('data-id'), kind: row.getAttribute('data-kind'),
        sender: row.querySelector('.civ-ihd-item-head > span:first-child')?.textContent?.trim() || '',
        detail: row.querySelector('.civ-ihd-detail')?.textContent?.trim() || '',
      })),
      activeLabel: document.querySelector('[data-active-player], .active-player-name, #active-player-name')?.textContent?.trim() || '',
    };
  });
}

function requireRecipient(snapshot, expected) {
  const addressed = snapshot.headings.filter(text => text.toLocaleLowerCase().includes('propozycj') && text.includes(expected));
  if (!snapshot.inboxVisible || addressed.length !== 1) throw new Error('REJECTED: wrong recipient; public inbox does not uniquely identify the expected recipient seat');
}

function bindOffers(rows, sender, recipient, runTag) {
  const offers = OFFER_TYPES.map(({ kind, id }) => {
    const matches = rows.filter(row => row.kind === kind && row.sender === sender && row.detail.includes(runTag));
    if (matches.length !== 1 || !matches[0].id) throw new Error(`BLOCK: expected exactly one non-empty public ${kind} ID for recipient ${recipient}`);
    return { slot: id, id: matches[0].id, kind, sender, recipient, visibleDetail: matches[0].detail };
  });
  if (offers[0].id === offers[1].id) throw new Error('BLOCK: offer IDs are not distinct');
  return validateSetup({ sender, recipient, offers });
}

function hostModule() {
  const pw = loadPlaywright();
  if (!pw.chromium || typeof pw.chromium.connectOverCDP !== 'function') throw new Error('BLOCK: host Playwright module does not expose chromium.connectOverCDP');
  return pw;
}

async function runHost() {
  const endpoint = requireEnv('C22_CDP_ENDPOINT');
  const sender = requireEnv('C22_EXPECTED_SENDER');
  const recipient = requireEnv('C22_EXPECTED_RECIPIENT');
  const runTag = requireEnv('C22_RUN_TAG');
  if (sender === recipient) throw new Error('REJECTED: wrong recipient; sender and recipient labels must differ');
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(runTag)) throw new Error('BLOCK: C22_RUN_TAG must be a unique 6-40 character safe tag');
  const pw = hostModule();
  const browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
  try {
    const pages = browser.contexts().flatMap(context => context.pages());
    const page = pages.find(candidate => /\/gra\//.test(candidate.url()));
    if (!page) throw new Error('BLOCK: no already-open public game tab matching /gra/ on host Chrome');
    if (!(await page.locator('.civ-ihd-overlay').isVisible().catch(() => false))) {
      await (await uniqueVisible(page, '.tb.inter-human[data-act="interhuman"]', 'public inter-human inbox control')).click();
      await page.waitForSelector('.civ-ihd-overlay', { state: 'visible', timeout: 10000 });
    }
    const before = await visibleRows(page);
    if (before.rows.some(row => row.detail.includes(runTag))) throw new Error('BLOCK: run tag already appears in the public inbox; do not repeat setup');
    requireRecipient(before, recipient);

    const type = await uniqueVisible(page, '.ihd-new-type', 'public offer type');
    const reason = await uniqueVisible(page, '.ihd-new-fields .ihd-f-powod', 'public offer reason');
    const submit = await uniqueVisible(page, '.ihd-new-submit', 'public offer submit');
    for (const offer of OFFER_TYPES) {
      await type.selectOption(offer.kind);
      await reason.fill(`G35-${runTag}-${offer.reason}`);
      if (offer.kind === 'zaproponuj_pakt') {
        await (await uniqueVisible(page, '.ihd-new-fields .ihd-f-turns', 'pact duration')).fill('11');
      } else {
        await (await uniqueVisible(page, '.ihd-new-fields .ihd-f-motive', 'audience motive')).fill(`G35-${runTag}-MOTIVE`);
      }
      const currentReason = (await reason.inputValue()).trim();
      if (!currentReason) throw new Error('REJECTED: empty offer was blocked before submit');
      if (await submit.isDisabled()) throw new Error(`BLOCK: public submit disabled for ${offer.kind}`);
      await submit.click();
      await page.waitForTimeout(250);
    }
    const composed = await visibleRows(page);
    if (!composed.inboxVisible) throw new Error('BLOCK: public inbox disappeared after composing offers');
    await (await uniqueVisible(page, '.civ-ihd-overlay .dip-close-btn', 'public inbox close control')).click();
    await page.waitForSelector('.civ-ihd-overlay', { state: 'hidden', timeout: 10000 });

    const handoff = await uniqueVisible(page, '[data-end]', 'ordinary end-turn handoff control');
    await handoff.click();
    await page.waitForSelector('.hot-seat-handoff-overlay', { state: 'visible', timeout: 30000 });
    const beforeSeatChange = await page.evaluate(() => {
      const overlay = document.querySelector('.hot-seat-handoff-overlay');
      const text = sel => overlay?.querySelector(sel)?.textContent?.trim() || '';
      return { from: text('.hsh-from'), to: text('.hsh-to'), continueVisible: Boolean(overlay?.querySelector('.hsh-btn')?.getClientRects().length) };
    });
    if (!beforeSeatChange.from.includes(sender) || !beforeSeatChange.to.includes(recipient) || !beforeSeatChange.continueVisible) {
      throw new Error('REJECTED: wrong recipient; ordinary handoff UI does not show the configured sender-to-recipient pair');
    }
    await (await uniqueVisible(page, '.hot-seat-handoff-overlay .hsh-btn', 'ordinary hot-seat continue')).click();
    await page.waitForSelector('.hot-seat-handoff-overlay', { state: 'hidden', timeout: 15000 });
    await (await uniqueVisible(page, '.tb.inter-human[data-act="interhuman"]', 'public inter-human inbox control')).click();
    await page.waitForSelector('.civ-ihd-overlay', { state: 'visible', timeout: 10000 });
    const after = await visibleRows(page);
    requireRecipient(after, sender);
    const bound = bindOffers(after.rows, sender, recipient, runTag);
    const result = {
      key: KEY, verdict: 'PREPARED_PENDING_BEFORE_REFUSAL', utc: new Date().toISOString(),
      source: { pageUrl: page.url(), ui: 'public inter-human diplomacy inbox and ordinary hot-seat controls' },
      state: { sender, recipient, runTag, activeSeatAfterHandoff: recipient, inboxAddressedTo: sender, handoff: beforeSeatChange,
        pending: true, refusalInvoked: false },
      offerIds: Object.fromEntries(bound.offers.map(offer => [offer.slot, offer.id])),
      offers: bound.offers,
      cityToSeats: { sender, recipient, runTag, offerIds: Object.fromEntries(bound.offers.map(offer => [offer.slot, offer.id])), state: { pending: true, activeSeat: recipient, refusalInvoked: false } },
      publicEvidence: { headings: after.headings, rows: after.rows.filter(row => row.detail.includes(runTag)) },
      limits: ['offer setup and ordinary seat handoff only', 'no offer was refused, accepted, or countered', 'host execution not inferred from offline checks'],
    };
    const output = path.resolve(process.env.C22_OFFER_SETUP_OUTPUT || path.join(__dirname, 'host-result.json'));
    fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
    process.stdout.write(JSON.stringify({ ...result, output }, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

if (process.argv.includes('--offline-check')) {
  const bad = process.argv.includes('--empty-offer')
    ? () => validateSetup({ sender: 'A', recipient: 'B', offers: [] })
    : () => requireRecipient({ inboxVisible: true, headings: ['Złoż nową propozycję do C'], rows: [] }, 'B');
  try { bad(); process.stderr.write('FAIL: negative case unexpectedly accepted\n'); process.exitCode = 1; }
  catch (error) { process.stdout.write(`${error.message}\n`); }
} else if (require.main === module) {
  if (!process.argv.includes('--host-run')) {
    process.stderr.write('Usage: node offer-setup.cjs --host-run | --offline-check [--empty-offer]\n');
    process.exitCode = 2;
  } else runHost().catch(error => {
    process.stderr.write(JSON.stringify({ key: KEY, verdict: 'BLOCK', error: error.message }) + '\n');
    process.exitCode = 2;
  });
}

module.exports = { KEY, validateSetup, requireRecipient, bindOffers };
