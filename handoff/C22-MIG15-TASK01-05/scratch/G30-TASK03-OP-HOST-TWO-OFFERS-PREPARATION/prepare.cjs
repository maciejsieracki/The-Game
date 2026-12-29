'use strict';

/* Prepare two real hot-seat offers through visible controls, then pass the seat and read both IDs. */
const READ_VISIBLE = async function readVisibleOffers({ sender, recipient, runTag }) {
  const visible = (node) => Boolean(node && node.getClientRects().length);
  const overlay = document.querySelector('.civ-ihd-overlay');
  return {
    inboxVisible: visible(overlay),
    headings: [...document.querySelectorAll('.civ-ihd-box h3')].filter(visible).map((node) => node.textContent?.trim() ?? ''),
    rows: [...document.querySelectorAll('.civ-ihd-item[data-id]')].filter(visible).map((row) => ({
      id: row.getAttribute('data-id'),
      kind: row.getAttribute('data-kind'),
      sender: row.querySelector('.civ-ihd-item-head > span:first-child')?.textContent?.trim() ?? '',
      detail: row.querySelector('.civ-ihd-detail')?.textContent?.trim() ?? '',
    })),
    handoff: (() => {
      const el = document.querySelector('.hot-seat-handoff-overlay');
      if (!visible(el)) return null;
      return {
        from: el.querySelector('.hsh-from')?.textContent?.trim() ?? '',
        to: el.querySelector('.hsh-to')?.textContent?.trim() ?? '',
        continueVisible: visible(el.querySelector('.hsh-btn')),
      };
    })(),
    expectation: { sender, recipient, runTag },
  };
};

function uniqueExpectedPair(snapshot, sender, runTag) {
  const pacts = snapshot.rows.filter((row) => row.kind === 'zaproponuj_pakt' && row.sender === sender && row.detail.includes(runTag));
  const audiences = snapshot.rows.filter((row) => row.kind === 'zaproponuj_audiencje' && row.sender === sender && row.detail.includes(runTag));
  if (pacts.length !== 1) return { ok: false, reason: 'run-tagged pact offer must occur exactly once for the expected sender' };
  if (audiences.length !== 1) return { ok: false, reason: 'run-tagged audience offer must occur exactly once for the expected sender' };
  if (!pacts[0].id || !audiences[0].id || pacts[0].id === audiences[0].id) return { ok: false, reason: 'two offers must have nonempty distinct IDs' };
  return { ok: true, first: pacts[0], second: audiences[0] };
}

function validatePairByIds(rows, firstId, secondId, sender, runTag) {
  if (!firstId || !secondId || firstId === secondId) return { ok: false, reason: 'duplicate or empty ID' };
  const first = rows.filter((row) => row.id === firstId);
  const second = rows.filter((row) => row.id === secondId);
  if (first.length !== 1 || second.length !== 1) return { ok: false, reason: 'one expected ID was replaced, duplicated, or vanished' };
  if (first[0].kind !== 'zaproponuj_pakt' || second[0].kind !== 'zaproponuj_audiencje') {
    return { ok: false, reason: 'offer IDs no longer bind to their original distinct kinds' };
  }
  if (first[0].sender !== sender || second[0].sender !== sender) return { ok: false, reason: 'offer sender changed' };
  if (!first[0].detail.includes(runTag) || !second[0].detail.includes(runTag)) return { ok: false, reason: 'run tag missing from visible offer details' };
  return { ok: true, first: first[0], second: second[0] };
}

function serializable(callback) {
  const source = callback.toString();
  const revived = Function(`return (${source})`)();
  if (revived.toString() !== source) throw new Error('callback serialization changed source');
  return { bytes: Buffer.byteLength(source), roundTrip: true };
}

async function clickUnique(page, selector) {
  const locator = page.locator(selector);
  if (await locator.count() !== 1 || !(await locator.isVisible())) throw new Error(`BLOCK: missing or ambiguous public control ${selector}`);
  await locator.click();
}

async function openInbox(page) {
  if (await page.locator('.civ-ihd-overlay').isVisible().catch(() => false)) return;
  await clickUnique(page, '.tb.inter-human[data-act="interhuman"]');
  await page.waitForSelector('.civ-ihd-overlay', { state: 'visible', timeout: 10000 });
}

async function main() {
  const endpoint = process.env.C22_CDP_ENDPOINT;
  const sender = process.env.C22_EXPECTED_SENDER;
  const recipient = process.env.C22_EXPECTED_RECIPIENT;
  const runTag = process.env.C22_RUN_TAG;
  if (!endpoint) throw new Error('BLOCK: set host-owned C22_CDP_ENDPOINT');
  if (!sender || !recipient || sender === recipient) throw new Error('BLOCK: set distinct visible sender and recipient labels');
  if (!runTag || !/^[A-Za-z0-9_-]{6,40}$/.test(runTag)) throw new Error('BLOCK: set a unique C22_RUN_TAG (6-40 safe characters)');
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('playwright-core')); }
  const browser = await chromium.connectOverCDP(endpoint);
  try {
    const pages = browser.contexts().flatMap((context) => context.pages());
    const urlPrefix = process.env.C22_GAME_URL;
    const page = urlPrefix ? pages.find((candidate) => candidate.url().startsWith(urlPrefix)) : pages.find((candidate) => /\/gra\//.test(candidate.url()));
    if (!page) throw new Error('BLOCK: no already-open product tab matched C22_GAME_URL or /gra/');
    const callbackSerialization = [serializable(READ_VISIBLE)];
    await openInbox(page);
    let before = await page.evaluate(READ_VISIBLE, { sender, recipient, runTag });
    if (!before.headings.some((text) => text.includes('Złóż nową propozycję do') && text.includes(recipient))) {
      throw new Error('BLOCK: inbox is addressed to a different visible recipient');
    }
    if (before.rows.some((row) => row.detail.includes(runTag))) throw new Error('BLOCK: this run tag already exists; do not repeat or reuse this preparation');

    const type = page.locator('.ihd-new-type');
    const reason = page.locator('.ihd-new-fields .ihd-f-powod');
    const submit = page.locator('.ihd-new-submit');
    if (await type.count() !== 1 || await submit.count() !== 1) throw new Error('BLOCK: public offer composer controls missing or ambiguous');
    await type.selectOption('zaproponuj_pakt');
    await page.locator('.ihd-new-fields .ihd-f-powod').fill(`HOST-${runTag}-PAKT`);
    const turns = page.locator('.ihd-new-fields .ihd-f-turns');
    if (await turns.count() !== 1) throw new Error('BLOCK: pact duration field is absent');
    await turns.fill('11');
    await submit.click();

    await page.waitForFunction((wanted) => {
      const head = [...document.querySelectorAll('.civ-ihd-box h3')].find((node) => node.textContent?.includes('Złóż nową propozycję do'));
      return Boolean(head && head.textContent?.includes(wanted) && document.querySelector('.ihd-new-type'));
    }, recipient, { timeout: 10000 });
    await page.locator('.ihd-new-type').selectOption('zaproponuj_audiencje');
    await page.locator('.ihd-new-fields .ihd-f-powod').fill(`HOST-${runTag}-AUDIENCJA`);
    await page.locator('.ihd-new-fields .ihd-f-motive').fill(`HOST-${runTag}-MOTYW`);
    await page.locator('.ihd-new-submit').click();

    const closeInbox = page.locator('.civ-ihd-overlay .dip-close-btn');
    if (await closeInbox.count() !== 1) throw new Error('BLOCK: close the public inbox through its unique ordinary control before passing the seat');
    await closeInbox.click();
    await page.waitForSelector('.civ-ihd-overlay', { state: 'hidden', timeout: 10000 });
    await clickUnique(page, '[data-end]');
    await page.waitForSelector('.hot-seat-handoff-overlay', { state: 'visible', timeout: 30000 });
    const beforeHandoff = await page.evaluate(READ_VISIBLE, { sender, recipient, runTag });
    if (!beforeHandoff.handoff || !beforeHandoff.handoff.from.includes(sender) || !beforeHandoff.handoff.to.includes(recipient)) {
      throw new Error('BLOCK: visible handoff is not from expected sender to expected recipient');
    }
    if (!beforeHandoff.handoff.continueVisible) throw new Error('BLOCK: ordinary hot-seat handoff continuation control missing');
    await page.locator('.hot-seat-handoff-overlay .hsh-btn').click();
    await page.waitForSelector('.hot-seat-handoff-overlay', { state: 'hidden', timeout: 10000 });
    await openInbox(page);
    const afterHandoff = await page.evaluate(READ_VISIBLE, { sender, recipient, runTag });
    if (!afterHandoff.headings.some((text) => text.includes('Złóż nową propozycję do') && text.includes(sender))) {
      throw new Error('BLOCK: after handoff the visible inbox is not on the expected recipient seat');
    }
    const pair = uniqueExpectedPair(afterHandoff, sender, runTag);
    if (!pair.ok) throw new Error(`FAIL: prepared offer pair missing/ambiguous after handoff: ${pair.reason}`);
    const byIds = validatePairByIds(afterHandoff.rows, pair.first.id, pair.second.id, sender, runTag);
    if (!byIds.ok) throw new Error(`FAIL: post-handoff IDs do not bind to two independent offers: ${byIds.reason}`);
    process.stdout.write(JSON.stringify({
      key: 'C22/MIG15/TASK03/G30/OP/HOST-TWO-OFFERS-PREPARATION/01', verdict: 'PASS',
      sender, recipient, runTag, offerIds: { pact: pair.first.id, audience: pair.second.id },
      visibleBeforeHandoff: beforeHandoff, visibleAfterHandoff: afterHandoff, callbackSerialization,
      limitations: ['public UI and ordinary handoff only', 'offers remain unanswered', 'no expiry, rejection, acceptance or save/load test'],
    }, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

if (require.main === module) main().catch((error) => {
  process.stderr.write(JSON.stringify({ key: 'C22/MIG15/TASK03/G30/OP/HOST-TWO-OFFERS-PREPARATION/01', verdict: 'BLOCK', error: error.message }) + '\n');
  process.exitCode = 2;
});

module.exports = { READ_VISIBLE, uniqueExpectedPair, validatePairByIds, serializable };
