/* Public-DOM turn/war probe for the pinned F1020 game. Run only against the host's
 * already-open product tab. It never calls product internals or injects fixture data. */
'use strict';

const OBSERVE = async function observeVisibleState() {
  const turnText = document.querySelector('.et-turn-lbl')?.textContent?.trim() ?? null;
  const statusText = [...document.querySelectorAll('.da-b-lbl')]
    .map((el) => el.textContent?.trim() ?? '')
    .find((text) => /^Stan:\s*/i.test(text)) ?? null;
  const warButton = document.querySelector('.da-abtn[data-aid="11"]');
  const peaceButton = document.querySelector('.da-abtn[data-aid="10"]');
  return {
    turnText,
    turn: turnText ? Number(turnText.match(/\bTura\s+(\d+)/i)?.[1] ?? NaN) : null,
    statusText,
    status: statusText?.replace(/^Stan:\s*/i, '').trim().toLocaleUpperCase('pl-PL') ?? null,
    warActionVisible: Boolean(warButton && warButton.getClientRects().length),
    warActionDisabled: warButton ? warButton.disabled : null,
    peaceActionVisible: Boolean(peaceButton && peaceButton.getClientRects().length),
    peaceActionDisabled: peaceButton ? peaceButton.disabled : null,
    confirmWarVisible: Boolean(document.querySelector('.cd-war-consent-modal .cd-war-declare-only')),
  };
};

const WAIT_FOR_NEXT_TURN = async function waitForNextTurn({ expectedTurn, timeoutMs }) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const text = document.querySelector('.et-turn-lbl')?.textContent?.trim() ?? '';
    const turn = Number(text.match(/\bTura\s+(\d+)/i)?.[1] ?? NaN);
    if (turn === expectedTurn) return { turnText: text, turn };
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Turn label did not reach ${expectedTurn} within ${timeoutMs}ms`);
};

function assertSerializableWithoutClosure(callback, name) {
  const source = callback.toString();
  const revived = Function(`return (${source})`)();
  if (revived.toString() !== source) throw new Error(`${name}: callback did not survive source round-trip`);
  return { name, sourceBytes: Buffer.byteLength(source, 'utf8'), roundTrip: true };
}

async function main() {
  const endpoint = process.env.C22_CDP_ENDPOINT;
  if (!endpoint) throw new Error('BLOCK: set C22_CDP_ENDPOINT to the host-owned Chrome CDP endpoint');
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch { ({ chromium } = require('playwright-core')); }
  const browser = await chromium.connectOverCDP(endpoint);
  try {
    const contexts = browser.contexts();
    const pages = contexts.flatMap((context) => context.pages());
    const requestedUrl = process.env.C22_GAME_URL;
    const page = requestedUrl ? pages.find((candidate) => candidate.url().startsWith(requestedUrl)) : pages.find((candidate) => /\/gra\//.test(candidate.url()));
    if (!page) throw new Error('BLOCK: no already-open game page matched C22_GAME_URL or /gra/');
    const callbacks = [
      assertSerializableWithoutClosure(OBSERVE, 'observeVisibleState'),
      assertSerializableWithoutClosure(WAIT_FOR_NEXT_TURN, 'waitForNextTurn'),
    ];
    const before = await page.evaluate(OBSERVE);
    if (!Number.isInteger(before.turn)) throw new Error('BLOCK: visible .et-turn-lbl turn number is absent/unparseable');
    if (!before.statusText) throw new Error('BLOCK: open the ordinary diplomacy audience for the test opponent first; no public formal-status label found');
    if (before.status === 'WOJNA') throw new Error('BLOCK: test needs a peaceful opponent at turn N so the ordinary war control can be exercised');
    if (!before.warActionVisible || before.warActionDisabled) throw new Error('BLOCK: the ordinary diplomacy war action is absent or disabled at N');

    await page.locator('.da-abtn[data-aid="11"]').click();
    const confirm = page.locator('.cd-war-consent-modal .cd-war-declare-only');
    if (await confirm.count()) await confirm.click();
    await page.waitForFunction(() => [...document.querySelectorAll('.da-b-lbl')]
      .some((el) => /^Stan:\s*WOJNA$/i.test(el.textContent?.trim() ?? '')), null, { timeout: 10000 });
    const afterWarAtN = await page.evaluate(OBSERVE);
    if (afterWarAtN.status !== 'WOJNA') throw new Error('FAIL: public formal status did not show war at N after the ordinary war action');

    await page.locator('[data-end]').click();
    const afterTurn = await page.evaluate(WAIT_FOR_NEXT_TURN, { expectedTurn: before.turn + 1, timeoutMs: 120000 });
    const afterWarAtN1 = await page.evaluate(OBSERVE);
    if (afterWarAtN1.turn !== before.turn + 1) throw new Error('FAIL: visible turn did not advance exactly once from N to N+1');
    if (afterWarAtN1.status !== 'WOJNA') throw new Error('FAIL: visible war status did not persist across N to N+1');

    process.stdout.write(JSON.stringify({
      key: 'C22/MIG15/TASK03/G30/OP/PUBLIC-TURN-WAR-PROBE/01',
      verdict: 'PASS',
      observation: 'visible DOM only; ordinary diplomacy war button and ordinary end-turn button',
      states: { before, afterWarAtN, afterTurn, afterWarAtN1 },
      callbackSerialization: callbacks,
      limitations: ['single initialized opponent at N', 'checks war persistence over one N→N+1 transition', 'does not establish proposal expiry, save/load, or any hidden model state'],
    }, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

if (require.main === module) main().catch((error) => {
  process.stderr.write(JSON.stringify({ key: 'C22/MIG15/TASK03/G30/OP/PUBLIC-TURN-WAR-PROBE/01', verdict: 'BLOCK', error: error.message }) + '\n');
  process.exitCode = 2;
});

module.exports = { OBSERVE, WAIT_FOR_NEXT_TURN, assertSerializableWithoutClosure };
