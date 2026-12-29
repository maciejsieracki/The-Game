/* Read-only public-DOM pair status probe for pinned F1020. Connects only to the
 * host's already-open Chrome tab. It never clicks, reads app internals, or writes state. */
'use strict';

const READ_VISIBLE_PAIR_STATE = function readVisiblePairState({ expectedPlayerName, expectedOtherName }) {
  const normalize = (value) => String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLocaleUpperCase('pl-PL');
  if (!normalize(expectedPlayerName) || !normalize(expectedOtherName)) {
    throw new Error('BLOCK: expected visible player and counterpart names are required');
  }

  const isVisible = (element) => {
    if (!element || typeof element.getClientRects !== 'function' || element.getClientRects().length === 0) return false;
    for (let node = element; node; node = node.parentElement) {
      if (node.hidden || node.getAttribute?.('aria-hidden') === 'true') return false;
      if (typeof getComputedStyle === 'function') {
        const style = getComputedStyle(node);
        if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' || Number(style.opacity) === 0) return false;
      }
    }
    return true;
  };

  const visibleAudienceBoxes = [...document.querySelectorAll('.civ-diplo-aud-box')].filter(isVisible);
  if (visibleAudienceBoxes.length !== 1) {
    throw new Error(`BLOCK: expected one visible diplomacy audience, found ${visibleAudienceBoxes.length}`);
  }
  const audience = visibleAudienceBoxes[0];
  const oneVisibleText = (selector, label) => {
    const matches = [...audience.querySelectorAll(selector)].filter(isVisible);
    if (matches.length !== 1) throw new Error(`BLOCK: expected one visible ${label}, found ${matches.length}`);
    const text = matches[0].textContent?.replace(/\s+/g, ' ').trim() ?? '';
    if (!text) throw new Error(`BLOCK: visible ${label} is empty`);
    return text;
  };

  const playerName = oneVisibleText('.da-card.you .da-civname', 'player identity');
  const otherName = oneVisibleText('.da-card.them .da-civname', 'counterpart identity');
  if (normalize(playerName) !== normalize(expectedPlayerName) || normalize(otherName) !== normalize(expectedOtherName)) {
    throw new Error(`BLOCK: visible pair mismatch; observed ${JSON.stringify({ playerName, otherName })}`);
  }

  const statusText = oneVisibleText('.da-banner .da-b-lbl', 'formal status');
  const match = statusText.match(/^Stan:\s*(WOJNA|POKÓJ)$/i);
  if (!match) throw new Error(`BLOCK: visible formal status is not WOJNA or POKÓJ: ${JSON.stringify(statusText)}`);
  return {
    pair: { playerName, otherName },
    statusText,
    status: match[1].toLocaleUpperCase('pl-PL'),
    source: 'visible public diplomacy audience DOM',
  };
};

async function main() {
  const endpoint = process.env.C22_CDP_ENDPOINT;
  const expectedPlayerName = process.env.C22_PAIR_PLAYER_NAME;
  const expectedOtherName = process.env.C22_PAIR_OTHER_NAME;
  if (!endpoint) throw new Error('BLOCK: host must set C22_CDP_ENDPOINT for its already-open Chrome');
  if (!expectedPlayerName || !expectedOtherName) throw new Error('BLOCK: set C22_PAIR_PLAYER_NAME and C22_PAIR_OTHER_NAME from the intended visible pair');

  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch { ({ chromium } = require('playwright-core')); }
  const browser = await chromium.connectOverCDP(endpoint);
  try {
    const requestedUrl = process.env.C22_GAME_URL;
    const pages = browser.contexts().flatMap((context) => context.pages());
    const page = requestedUrl
      ? pages.find((candidate) => candidate.url().startsWith(requestedUrl))
      : pages.find((candidate) => /\/gra\//.test(candidate.url()));
    if (!page) throw new Error('BLOCK: no already-open pinned game page matched C22_GAME_URL or /gra/');
    const state = await page.evaluate(READ_VISIBLE_PAIR_STATE, { expectedPlayerName, expectedOtherName });
    process.stdout.write(JSON.stringify({
      key: 'C22/MIG15/TASK03/G30/OP/PUBLIC-PAIR-WAR-STATE/01',
      verdict: 'PASS',
      observation: state,
      limitations: ['pair identity uses the two visible civilization names; duplicate or ambiguous names block', 'one currently visible pair only', 'no hidden state, expiry, save/readback, or mutation is tested'],
    }, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

if (require.main === module) main().catch((error) => {
  process.stderr.write(JSON.stringify({ key: 'C22/MIG15/TASK03/G30/OP/PUBLIC-PAIR-WAR-STATE/01', verdict: 'BLOCK', error: error.message }) + '\n');
  process.exitCode = 2;
});

module.exports = { READ_VISIBLE_PAIR_STATE };
