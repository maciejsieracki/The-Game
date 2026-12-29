'use strict';

// Safe public-UI city-list probe. It never clicks a map, city row, or turn control.
const TASK_KEY = 'C22/MIG15/TASK04/G41/OP/CITY-COUNT-UI/01';
const OPEN_BUTTON = 'button[data-act="cities"]';
const PANEL = '.civ-city-list-hud.open';
const CLOSE_BUTTON = `${PANEL} button[aria-label="Zamknij listę miast"]`;
const ROWS = `${PANEL} .sl-item`;
const EMPTY_COPY = 'Brak miast w imperium — załóż pierwsze miasto na mapie.';

function turnFromText(text) {
  if (typeof text !== 'string') return null;
  const found = [...text.matchAll(/(?:^|\n)\s*TURA\s+(\d+)\b/giu)].map(m => Number(m[1]));
  return found.length === 1 ? found[0] : null;
}
function classifyList({ panelVisible, emptyCopy, rowCount, panelText }) {
  if (!panelVisible) return { ok: false, reason: 'city list panel is not visibly rendered' };
  if (typeof emptyCopy === 'string' && emptyCopy.trim() === EMPTY_COPY && rowCount === 0) {
    return { ok: true, state: 'empty', count: 0, clue: emptyCopy.trim() };
  }
  if (!Number.isInteger(rowCount) || rowCount < 0) return { ok: false, reason: 'city row count unavailable' };
  if (rowCount === 0) return { ok: false, reason: 'visible list has neither explicit empty state nor city rows' };
  const summary = typeof panelText === 'string' ? panelText.match(/(?:^|\n)\s*(\d+)\s+miast(?:o|a)?\b/iu) : null;
  if (summary && Number(summary[1]) !== rowCount) return { ok: false, reason: 'summary count disagrees with visible city rows', summaryCount: Number(summary[1]), rowCount };
  return { ok: true, state: 'count', count: rowCount, clue: summary ? summary[0].trim() : `${rowCount} visible city row${rowCount === 1 ? '' : 's'}` };
}
async function visible(locator) {
  if (await locator.count() !== 1) return false;
  return await locator.isVisible();
}
async function inspectPanel(page) {
  const panel = page.locator(PANEL);
  const panelVisible = await visible(panel);
  if (!panelVisible) return { panelVisible: false };
  const empty = page.locator(`${PANEL} .sl-empty-msg`);
  const emptyCopy = await visible(empty) ? await empty.innerText() : null;
  const rows = page.locator(ROWS);
  const rowCount = await rows.count();
  return { panelVisible: true, emptyCopy, rowCount, panelText: await panel.innerText() };
}
async function readTurn(page) {
  return turnFromText(await page.locator('body').innerText());
}
async function openReadReturnCityList(page) {
  const beforeTurn = await readTurn(page);
  if (beforeTurn == null) return { verdict: 'BLOCK', phase: 'preflight', reason: 'unique visible TURA number unavailable; no UI action taken', changedTurn: null };
  const panel = page.locator(PANEL);
  let openedHere = false;
  try {
    if (!await visible(panel)) {
      const opener = page.locator(OPEN_BUTTON);
      if (!await visible(opener)) return { verdict: 'BLOCK', phase: 'open', reason: 'unique visible public city-list button unavailable', changedTurn: null };
      await opener.click();
      openedHere = true;
    }
    const opened = await inspectPanel(page);
    const reading = classifyList(opened);
    if (!reading.ok) return { verdict: 'BLOCK', phase: 'read', reason: reading.reason, details: reading, changedTurn: null };
    return { verdict: 'READ', phase: 'read', reading, changedTurn: null };
  } finally {
    if (openedHere || await visible(panel)) {
      const closer = page.locator(CLOSE_BUTTON);
      if (await visible(closer)) await closer.click();
      else await page.keyboard.press('Escape');
    }
  }
}
async function runCityListStep(page) {
  const beforeTurn = await readTurn(page);
  if (beforeTurn == null) return { taskKey: TASK_KEY, verdict: 'BLOCK', reason: 'unique visible TURA number unavailable; no UI action taken', turnBefore: null, turnAfter: null };
  let step;
  try {
    step = await openReadReturnCityList(page);
  } catch (error) {
    step = { verdict: 'BLOCK', phase: 'exception', reason: String(error && error.message || error) };
  }
  const panelStillVisible = await visible(page.locator(PANEL)).catch(() => true);
  const afterTurn = await readTurn(page).catch(() => null);
  const returnedToMap = !panelStillVisible;
  const turnUnchanged = afterTurn === beforeTurn;
  return {
    taskKey: TASK_KEY,
    verdict: step.verdict === 'READ' && returnedToMap && turnUnchanged ? 'READ_RETURNED' : 'BLOCK',
    reading: step.reading || null,
    phase: step.phase,
    reason: step.reason || (!returnedToMap ? 'city list remained open; map return not verified' : !turnUnchanged ? 'visible turn number changed' : null),
    turnBefore: beforeTurn,
    turnAfter: afterTurn,
    returnedToMap,
    turnUnchanged,
    mapClicked: false,
  };
}
module.exports = { TASK_KEY, OPEN_BUTTON, PANEL, CLOSE_BUTTON, ROWS, EMPTY_COPY, turnFromText, classifyList, inspectPanel, openReadReturnCityList, runCityListStep };
