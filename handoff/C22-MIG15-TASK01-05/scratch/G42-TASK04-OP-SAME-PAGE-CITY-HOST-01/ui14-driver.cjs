'use strict';

// UI14 first-turn route copied into a reusable page driver. It stops at the
// first-turn city-placement prompt and never clicks the map or changes turns.
async function runUi14FirstTurn(page) {
  const milestones = [];
  const mark = async name => milestones.push({ name, url: page.url() });
  await page.waitForLoadState('domcontentloaded', { timeout: 45000 });
  await page.waitForTimeout(5000);
  await page.getByRole('button', { name: /rozpocznij grę/i }).first().click({ timeout: 8000 });
  await page.waitForTimeout(900);
  await page.locator('.civ-newgame .cta-hero').first().click({ timeout: 8000 });
  await page.waitForTimeout(500);
  await page.locator('.civ-newgame .nb.next').first().click({ timeout: 8000 });
  await page.waitForTimeout(500);
  await page.locator('.civ-newgame .civ-grid .card:not(.disabled)').first().click({ timeout: 8000 });
  await page.waitForTimeout(500);
  await page.locator('.civ-newgame .nb.next').first().click({ timeout: 8000 });
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: /dodaj drugiego gracza/i }).first().click({ timeout: 8000 });
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: /dalej/i }).first().click({ timeout: 8000 });
  await page.waitForTimeout(900);
  await page.locator('.civ-newgame .civ-grid .card:not(.disabled)').first().click({ timeout: 8000 });
  await page.getByRole('button', { name: /blisko/i }).first().click({ timeout: 8000 });
  await page.waitForTimeout(900);
  await page.locator('.civ-newgame button.nb.next').click({ timeout: 8000 });
  await page.waitForFunction(() => document.body.innerText.includes('ZAŁÓŻ MIASTO') && document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.tagName === 'CANVAS', null, { timeout: 95000 });
  await mark('first-turn-city-placement-prompt');
  return { reachedFirstTurn: true, turnBoundary: 'initial-game-to-first-turn-city-placement', milestones };
}

module.exports = { runUi14FirstTurn };
