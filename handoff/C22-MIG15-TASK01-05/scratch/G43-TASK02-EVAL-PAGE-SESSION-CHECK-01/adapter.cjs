'use strict';

const KEY = 'C22/MIG15/TASK02/G43/OP/HOTSEAT-PAGE-SESSION/01';
const norm = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '');

function forbiddenSelector(selector) {
  return /(?:canvas|map|data-act\s*=\s*["']?(?:end|send|commit)|button\.end|end-turn|endturn|ihd-new-submit|ihd-accept|ihd-reject|counter-submit)/i.test(String(selector));
}

function validateMapEvidence(proof) {
  if (!proof?.wizardHidden) return 'WIZARD_NOT_CLOSED';
  if (proof.fullMapCanvasCount !== 1 || !proof.mapUncovered) return 'MAP_COVERED_OR_AMBIGUOUS';
  if (!/^tura\s+\d+/i.test(String(proof.turnText || ''))) return 'TURN_EVIDENCE_EMPTY_OR_INVALID';
  if (proof.hotseatOverlayVisible) return 'HOTSEAT_HANDOFF_OVERLAY_VISIBLE';
  return null;
}

function validateSeatEvidence(proof) {
  return !!proof && proof.selected?.some(label => norm(label) === 'rzymianie')
    && proof.disabled?.some(label => norm(label) === 'grecy')
    && proof.distance?.some(label => norm(label) === 'blisko')
    && Number(proof.aiGridCards || 0) === 0;
}

function block(reason, stage, report) {
  const error = new Error(`${reason}${stage ? `:${stage}` : ''}`);
  error.reason = reason;
  error.stage = stage;
  error.report = report;
  throw error;
}

async function uniqueVisible(page, selector, stage, { enabled = true, timeoutMs = 12000 } = {}) {
  const end = Date.now() + timeoutMs;
  while (Date.now() <= end) {
    const loc = page.locator(`${selector}:visible`);
    const count = await loc.count();
    if (count > 1) block('AMBIGUOUS_VISIBLE_CONTROL', stage, { selector, count });
    if (count === 1) {
      const visible = await loc.isVisible();
      const disabled = enabled && typeof loc.isDisabled === 'function' ? await loc.isDisabled() : false;
      if (visible && !disabled) return loc;
      block(disabled ? 'VISIBLE_CONTROL_DISABLED' : 'CONTROL_NOT_VISIBLE', stage, { selector, count });
    }
    await page.waitForTimeout(100);
  }
  block('VISIBLE_CONTROL_MISSING', stage, { selector });
}

async function clickGuarded(page, report, stage, selector) {
  if (forbiddenSelector(selector)) block('FORBIDDEN_ACTION_SELECTOR', stage, { selector });
  const loc = await uniqueVisible(page, selector, stage);
  await loc.click();
  report.actions.push({ stage, selector });
  return loc;
}

async function visibleHeadings(page) {
  return page.evaluate(() => [...document.querySelectorAll('.civ-newgame h1,.civ-newgame h2,.civ-newgame h3,.civ-newgame .sh,.civ-newgame .epoch-navhint')]
    .filter(el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; })
    .map(el => String(el.innerText || '').trim()).filter(Boolean));
}

async function requireHeading(page, predicate, expected, report) {
  const headings = await visibleHeadings(page);
  if (!headings.some(text => predicate(norm(text)))) block('WIZARD_HEADING_MISMATCH', expected, { expected, headings });
  report.headings.push({ expected, visible: headings });
}

async function visibleButton(page, predicate, stage, timeoutMs = 12000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() <= until) {
    const buttons = page.locator('button:visible');
    const hits = [];
    for (let i = 0, n = await buttons.count(); i < n; i++) {
      const button = buttons.nth(i);
      if (predicate(norm(await button.innerText()))) hits.push(button);
    }
    if (hits.length > 1) block('AMBIGUOUS_VISIBLE_BUTTON_LABEL', stage, { count: hits.length });
    if (hits.length === 1) {
      if (await hits[0].isDisabled()) block('VISIBLE_BUTTON_DISABLED', stage);
      return hits[0];
    }
    await page.waitForTimeout(100);
  }
  block('VISIBLE_BUTTON_LABEL_MISSING', stage);
}

async function clickNamedCard(page, report, stage, civLabel) {
  const target = norm(civLabel);
  const cards = page.locator('.civ-newgame .civ-layout .civ-grid:not(.ai-civ-grid) > .card');
  const matches = [];
  for (let i = 0, n = await cards.count(); i < n; i++) {
    const card = cards.nth(i);
    if (!(await card.isVisible())) continue;
    const labels = card.locator('.cn');
    if (await labels.count() === 1 && norm(await labels.innerText()) === target) matches.push(card);
  }
  if (matches.length !== 1) block(matches.length ? 'AMBIGUOUS_CIVILIZATION_LABEL' : 'CIVILIZATION_LABEL_MISSING', stage, { civLabel, count: matches.length });
  if (await matches[0].evaluate(el => el.classList.contains('disabled'))) block('CIVILIZATION_CARD_DISABLED', stage, { civLabel });
  await matches[0].click();
  report.actions.push({ stage, selector: '.civ-newgame .civ-layout .civ-grid:not(.ai-civ-grid) > .card .cn', selectedVisibleLabel: civLabel });
}

async function parkAtInterHumanDiplomacy(page, report) {
  const mapProof = await page.evaluate(() => {
    const wizard = document.querySelector('.civ-newgame');
    const hidden = !wizard || getComputedStyle(wizard).display === 'none' || getComputedStyle(wizard).visibility === 'hidden';
    const canvases = [...document.querySelectorAll('canvas')].filter(el => { const r = el.getBoundingClientRect(); return r.width >= innerWidth * .8 && r.height >= innerHeight * .8; });
    const turn = document.querySelector('.turn');
    const turnText = turn && getComputedStyle(turn).display !== 'none' && turn.getBoundingClientRect().width > 0 ? String(turn.innerText || '').trim() : '';
    const handoff = [...document.querySelectorAll('#hot-seat-handoff,.hot-seat-handoff-overlay,.civ-ihd-overlay')]
      .some(el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; });
    let mapUncovered = false;
    if (canvases.length === 1) {
      const r = canvases[0].getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width * .37, r.top + r.height * .52);
      mapUncovered = top === canvases[0] || canvases[0].contains(top);
    }
    return { wizardHidden: hidden, fullMapCanvasCount: canvases.length, mapUncovered, turnText, hotseatOverlayVisible: handoff };
  });
  const mapFailure = validateMapEvidence(mapProof);
  if (mapFailure) block(mapFailure, 'first-map', mapProof);
  report.firstMap = mapProof;

  await clickGuarded(page, report, 'open-seat-diplomacy', 'button[data-act="interhuman"]');
  const diplomacy = await page.evaluate(() => {
    const overlay = document.querySelector('.civ-ihd-overlay');
    const box = overlay?.querySelector('.civ-ihd-box');
    const visible = !!overlay && (() => { const r = overlay.getBoundingClientRect(), s = getComputedStyle(overlay); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; })();
    const text = box ? String(box.innerText || '').trim() : '';
    const submit = box?.querySelector('.ihd-new-submit');
    return { visible, heading: box?.querySelector('h2')?.innerText.trim() || '', otherSeatLabel: box?.querySelector('h3:nth-of-type(2)')?.innerText.trim() || '', text,
      submitPresent: !!submit, submitClicked: false };
  });
  if (!diplomacy.visible || !norm(diplomacy.heading).includes('dyplomacjamiedzyfotelami')) block('INTERHUMAN_DIPLOMACY_NOT_VISIBLE', 'diplomacy', diplomacy);
  if (!diplomacy.submitPresent) block('NEW_PROPOSAL_CONTROL_MISSING', 'diplomacy', diplomacy);
  report.diplomacy = diplomacy;
}

/** Use only with a page the caller already owns. The same open page is returned on success and block. */
async function establishTwoHumanDiplomacySession(page, options = {}) {
  if (!page || typeof page.locator !== 'function' || typeof page.evaluate !== 'function') throw new TypeError('PLAYWRIGHT_PAGE_REQUIRED');
  const report = { taskKey: KEY, status: 'BLOCK', actions: [], headings: [], selectedSeats: [], sendClicked: false, commitClicked: false, mapClicked: false, turnChanged: false, pageClosed: false };
  try {
    const start = await visibleButton(page, label => label.startsWith('rozpocznijgr'), 'separate-start-readiness');
    report.startControl = { visible: true, enabled: true, label: await start.innerText() };
    if (options.startOnly === true) { report.status = 'START_CONTROL_READY'; return { page, report }; }
    await start.click();
    report.actions.push({ stage: 'main-menu-start', selector: 'visible button label: Rozpocznij grę' });

    await clickGuarded(page, report, 'wizard-configure', '.civ-newgame .cta-hero');
    await requireHeading(page, text => text.includes('epokastartowa'), 'Epoka Startowa', report);
    await clickGuarded(page, report, 'wizard-epoch-next-to-civilization', '.civ-newgame .nb.next');
    await requireHeading(page, text => text.includes('wyborcywilizacji'), 'Wybór Cywilizacji', report);
    await clickNamedCard(page, report, 'seat-1-select-grecy', 'Grecy');
    report.selectedSeats.push({ seat: 1, civilization: 'Grecy', type: 'human' });
    await clickGuarded(page, report, 'wizard-civilization-next-to-settings', '.civ-newgame .nb.next');
    await requireHeading(page, text => text.includes('ustawieniarozgrywki'), 'Ustawienia Rozgrywki', report);
    await clickGuarded(page, report, 'enable-second-human-seat', '.civ-newgame .seat2-toggle-btn');
    await clickGuarded(page, report, 'open-seat-2-civilization', '.civ-newgame .nb.next');
    await requireHeading(page, text => text.includes('fotel2drugigracz'), 'Fotel 2 — Drugi Gracz', report);
    await clickNamedCard(page, report, 'seat-2-select-rzymianie', 'Rzymianie');
    const distance = await visibleButton(page, label => label === 'blisko', 'seat-2-distance-blisko');
    await distance.click();
    report.actions.push({ stage: 'seat-2-distance-blisko', selector: '.civ-newgame .seat2-dist-opt', visibleLabel: 'Blisko' });
    const seat2State = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.civ-newgame .civ-layout .civ-grid:not(.ai-civ-grid) > .card')];
      return { selected: cards.filter(el => el.classList.contains('sel')).map(el => el.querySelector('.cn')?.innerText.trim()).filter(Boolean),
        disabled: cards.filter(el => el.classList.contains('disabled')).map(el => el.querySelector('.cn')?.innerText.trim()).filter(Boolean),
        distance: [...document.querySelectorAll('.civ-newgame .seat2-dist-opt.sel')].map(el => el.innerText.trim()),
        aiGridCards: [...document.querySelectorAll('.civ-newgame .ai-civ-grid > .card')].filter(el => el.classList.contains('sel')).length };
    });
    if (!validateSeatEvidence(seat2State)) {
      block('TWO_HUMAN_SEAT_SELECTION_NOT_PROVEN', 'seat-2', seat2State);
    }
    report.selectedSeats.push({ seat: 2, civilization: 'Rzymianie', type: 'human', disabledFirstSeatLabel: 'Grecy', distance: 'Blisko' });
    report.selectionEvidence = seat2State;
    await requireHeading(page, text => text.includes('fotel2drugigracz'), 'Fotel 2 — Drugi Gracz', report);
    const gameStart = await visibleButton(page, label => label === 'rozpocznijgre', 'start-two-human-game');
    await gameStart.click();
    report.actions.push({ stage: 'start-two-human-game', selector: 'visible button label: Rozpocznij grę' });
    await page.waitForFunction(() => {
      const w = document.querySelector('.civ-newgame');
      const hidden = !w || getComputedStyle(w).display === 'none' || getComputedStyle(w).visibility === 'hidden';
      const c = [...document.querySelectorAll('canvas')].some(el => { const r = el.getBoundingClientRect(); return r.width >= innerWidth * .8 && r.height >= innerHeight * .8; });
      return hidden && c;
    }, null, { timeout: 90000 });
    await page.waitForTimeout(250);
    await parkAtInterHumanDiplomacy(page, report);
    report.status = 'TWO_HUMAN_DIPLOMACY_PARKED_BEFORE_OFFER';
    return { page, report };
  } catch (error) {
    report.reason = error.reason || String(error?.message || error);
    report.diagnostics = error.report || null;
    return { page, report };
  }
}

module.exports = { KEY, establishTwoHumanDiplomacySession, forbiddenSelector, norm, validateMapEvidence, validateSeatEvidence };
