'use strict';

const KEY = 'C22/MIG15/TASK02/G43/DEFENSE/VISIBLE-TURN/01';
const norm = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const DEFAULTS = Object.freeze({ controlTimeoutMs: 12000, worldTimeoutMs: 120000, pollMs: 250, stableForMs: 750 });

function forbiddenActionTarget(selector) {
  return /(?:canvas|\bmap\b|data-act\s*=\s*["']?(?:end|send|commit)|button\.end|end-turn|endturn|ihd-new-submit|ihd-accept|ihd-reject|counter-submit)/i.test(String(selector));
}

/** Parse the frozen bottom-bar's visible noninteractive turn label, never its end-turn button. */
function classifyVisibleTurn(count, node = {}) {
  if (count === 0) return { ok: false, reason: 'TURN_LABEL_NOT_VISIBLE', count };
  if (count !== 1) return { ok: false, reason: 'TURN_LABEL_AMBIGUOUS', count };
  const tagName = String(node.tagName || '').toUpperCase();
  if (tagName !== 'DIV' || node.insideButton || String(node.role || '').toLowerCase() === 'button') {
    return { ok: false, reason: 'TURN_LABEL_INTERACTIVE_OR_WRONG_NODE', count, tagName, insideButton: !!node.insideButton, role: node.role || null };
  }
  const text = String(node.text || '').trim();
  const match = text.match(/^tura\s+(\d+)\b/i);
  if (!match) return { ok: false, reason: 'TURN_LABEL_TEXT_INVALID', count, tagName, text };
  return { ok: true, reason: null, count, tagName, interactive: false, text, turnNumber: Number(match[1]) };
}

async function readVisibleTurnLabel(page) {
  const selector = '.civ-bottom-bar > .et-turn-lbl:visible';
  const locator = page.locator(selector);
  const count = await locator.count();
  if (count !== 1) return classifyVisibleTurn(count);
  if (!(await locator.isVisible())) return { ok: false, reason: 'TURN_LABEL_NOT_VISIBLE', count };
  const node = await locator.evaluate(el => {
    return {
      tagName: el.tagName,
      role: el.getAttribute('role'),
      insideButton: !!el.closest('button'),
      text: String(el.innerText || '').trim(),
    };
  });
  return classifyVisibleTurn(count, node);
}

function getOptions(options) {
  const config = { ...DEFAULTS, ...options };
  if (!Number.isFinite(config.controlTimeoutMs) || config.controlTimeoutMs < 50 || config.controlTimeoutMs > 60000) throw new RangeError('controlTimeoutMs out of range');
  if (!Number.isFinite(config.worldTimeoutMs) || config.worldTimeoutMs < 100 || config.worldTimeoutMs > 300000) throw new RangeError('worldTimeoutMs out of range');
  if (!Number.isFinite(config.pollMs) || config.pollMs < 10 || config.pollMs > 5000) throw new RangeError('pollMs out of range');
  if (!Number.isFinite(config.stableForMs) || config.stableForMs < 100 || config.stableForMs > 10000) throw new RangeError('stableForMs out of range');
  return config;
}

function stop(reason, stage, details) {
  const error = new Error(`${reason}${stage ? `:${stage}` : ''}`);
  error.reason = reason;
  error.stage = stage;
  error.details = details;
  throw error;
}

async function oneVisible(page, selector, stage, timeoutMs, { enabled = true } = {}) {
  const deadline = Date.now() + timeoutMs;
  let count = 0;
  while (Date.now() <= deadline) {
    const locator = page.locator(`${selector}:visible`);
    count = await locator.count();
    if (count > 1) stop('AMBIGUOUS_VISIBLE_CONTROL', stage, { selector, count });
    if (count === 1) {
      const visible = await locator.isVisible();
      const isEnabled = !enabled || await locator.isEnabled();
      if (!visible || !isEnabled) stop(!visible ? 'CONTROL_NOT_VISIBLE' : 'CONTROL_DISABLED', stage, { selector, count, visible, enabled: isEnabled });
      return locator;
    }
    await page.waitForTimeout(Math.min(100, Math.max(1, deadline - Date.now())));
  }
  stop('VISIBLE_CONTROL_MISSING', stage, { selector, count });
}

async function visibleButtonByText(page, stage, predicate, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    const buttons = page.locator('button:visible');
    const hits = [];
    for (let i = 0, count = await buttons.count(); i < count; i++) {
      const button = buttons.nth(i);
      const text = String(await button.innerText()).trim();
      if (predicate(norm(text))) hits.push({ button, text });
    }
    if (hits.length > 1) stop('AMBIGUOUS_VISIBLE_BUTTON_LABEL', stage, { count: hits.length, labels: hits.map(hit => hit.text) });
    if (hits.length === 1) {
      if (!(await hits[0].button.isEnabled())) stop('CONTROL_DISABLED', stage, { label: hits[0].text });
      return hits[0];
    }
    await page.waitForTimeout(Math.min(100, Math.max(1, deadline - Date.now())));
  }
  stop('VISIBLE_BUTTON_LABEL_MISSING', stage);
}

async function hitTest(locator, stage, timeoutMs) {
  try { await locator.click({ trial: true, timeout: timeoutMs }); }
  catch (error) { stop('CONTROL_HIT_TEST_FAILED', stage, { detail: String(error?.message || error) }); }
}

async function evaluateWithinBudget(page, timeoutMs) {
  let timer;
  try {
    return await Promise.race([
      page.evaluate(() => {
        const visible = el => {
          if (!el) return false;
          const r = el.getBoundingClientRect(), s = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity || 1) > 0;
        };
        const handoff = [...document.querySelectorAll('#hot-seat-handoff,.hot-seat-handoff-overlay,[class*="hot-seat-handoff"]')].find(visible);
        if (handoff) return { phase: 'HOTSEAT_HANDOFF', overlayText: String(handoff.innerText || '').trim() };
        const loading = [...document.querySelectorAll('.civ-map-load-overlay')].filter(visible);
        if (loading.length) {
          const title = String(loading[0].querySelector('.civ-map-load-title')?.innerText || '').trim();
          const phaseText = String(loading[0].querySelector('#civ-map-load-phase')?.innerText || '').trim();
          const elapsedText = String(loading[0].querySelector('#civ-map-load-elapsed')?.innerText || '').trim();
          return { phase: 'LOADING_OVERLAY', title, phaseText, elapsedText, overlayCount: loading.length };
        }
        const foreign = [...document.querySelectorAll('[role="dialog"],[aria-modal="true"],[class*="overlay"],[class*="modal"]')]
          .filter(visible)
          .map(el => ({ selector: el.id ? `#${el.id}` : `.${String(el.className || '').trim().replace(/\s+/g, '.')}`, text: String(el.innerText || '').trim().slice(0, 160) }))
          .filter(item => item.selector && item.selector !== '.');
        if (foreign.length) return { phase: 'FOREIGN_OVERLAY', overlays: foreign.slice(0, 10) };
        const canvases = [...document.querySelectorAll('canvas')].filter(el => {
          if (!visible(el)) return false;
          const r = el.getBoundingClientRect();
          return r.width >= innerWidth * .8 && r.height >= innerHeight * .8;
        });
        let uncovered = false;
        if (canvases.length === 1) {
          const canvas = canvases[0], r = canvas.getBoundingClientRect();
          uncovered = [[.38,.48],[.62,.48],[.50,.68]].every(([x,y]) => {
            const top = document.elementFromPoint(r.left + r.width*x, r.top + r.height*y);
            return top === canvas || canvas.contains(top);
          });
        }
        return { phase: 'MAP_EVIDENCE', fullMapCanvasCount: canvases.length, mapUncovered: uncovered };
      }),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('WORLD_OBSERVATION_TIMEOUT')), timeoutMs); }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function clickControl(page, report, stage, selector, options) {
  if (forbiddenActionTarget(selector)) stop('FORBIDDEN_ACTION_TARGET', stage, { selector });
  const locator = await oneVisible(page, selector, stage, report.config.controlTimeoutMs, options);
  await hitTest(locator, stage, report.config.controlTimeoutMs);
  try { await locator.click({ timeout: report.config.controlTimeoutMs }); }
  catch (error) { stop('CONTROL_CLICK_FAILED', stage, { detail: String(error?.message || error) }); }
  report.actions.push({ stage, selector, trialHitTest: true });
  return locator;
}

async function clickButtonByText(page, report, stage, predicate) {
  const { button, text } = await visibleButtonByText(page, stage, predicate, report.config.controlTimeoutMs);
  await hitTest(button, stage, report.config.controlTimeoutMs);
  try { await button.click({ timeout: report.config.controlTimeoutMs }); }
  catch (error) { stop('CONTROL_CLICK_FAILED', stage, { label: text, detail: String(error?.message || error) }); }
  report.actions.push({ stage, selector: 'visible button text', label: text, trialHitTest: true });
  return button;
}

async function requireHeading(page, predicate, expected, report) {
  const deadline = Date.now() + report.config.controlTimeoutMs;
  let headings = [];
  while (Date.now() <= deadline) {
    headings = await page.evaluate(() => [...document.querySelectorAll('.civ-newgame .sh h2,.civ-newgame .epoch-navhint')]
      .filter(el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; })
      .map(el => String(el.innerText || '').trim()).filter(Boolean));
    if (headings.some(text => predicate(norm(text)))) {
      report.headings.push({ expected, visible: headings });
      return;
    }
    await page.waitForTimeout(Math.min(100, Math.max(1, deadline - Date.now())));
  }
  stop('WIZARD_HEADING_NOT_VISIBLE', expected, { expected, headings });
}

async function clickCivByLabel(page, report, stage, civLabel) {
  const expected = norm(civLabel);
  const cards = page.locator('.civ-newgame .civ-layout .civ-grid:not(.ai-civ-grid) > .card');
  const matches = [];
  for (let i = 0, count = await cards.count(); i < count; i++) {
    const card = cards.nth(i);
    if (!(await card.isVisible())) continue;
    const label = card.locator('.cn');
    if (await label.count() === 1 && norm(await label.innerText()) === expected) matches.push(card);
  }
  if (matches.length !== 1) stop(matches.length ? 'AMBIGUOUS_CIVILIZATION_LABEL' : 'CIVILIZATION_LABEL_MISSING', stage, { civLabel, count: matches.length });
  if (await matches[0].evaluate(el => el.classList.contains('disabled'))) stop('CIVILIZATION_CARD_DISABLED', stage, { civLabel });
  await hitTest(matches[0], stage, report.config.controlTimeoutMs);
  await matches[0].click({ timeout: report.config.controlTimeoutMs });
  report.actions.push({ stage, selector: '.civ-newgame .civ-layout .civ-grid:not(.ai-civ-grid) > .card .cn', label: civLabel, trialHitTest: true });
}

async function clickDistanceByLabel(page, report, stage, labelText) {
  const wanted = norm(labelText);
  const items = page.locator('.civ-newgame .seat2-dist-opt:visible');
  const matches = [];
  for (let i = 0, count = await items.count(); i < count; i++) {
    const item = items.nth(i);
    if (norm(await item.innerText()) === wanted) matches.push(item);
  }
  if (matches.length !== 1) stop(matches.length ? 'AMBIGUOUS_DISTANCE_LABEL' : 'DISTANCE_LABEL_MISSING', stage, { labelText, count: matches.length });
  await hitTest(matches[0], stage, report.config.controlTimeoutMs);
  await matches[0].click({ timeout: report.config.controlTimeoutMs });
  report.actions.push({ stage, selector: '.civ-newgame .seat2-dist-opt', label: labelText, trialHitTest: true });
}

async function waitForStableWorld(page, report) {
  const started = Date.now();
  let stableSince = null;
  let stableSignature = null;
  while (Date.now() - started <= report.config.worldTimeoutMs) {
    const remaining = report.config.worldTimeoutMs - (Date.now() - started);
    if (remaining <= 0) break;
    let proof;
    try {
      proof = await evaluateWithinBudget(page, remaining);
    } catch (error) {
      report.reason = error?.message === 'WORLD_OBSERVATION_TIMEOUT' ? 'WORLD_READINESS_TIMEOUT' : 'WORLD_OBSERVATION_FAILED';
      report.lastObservedPhase ||= { phase: 'OBSERVATION_TIMEOUT', detail: String(error?.message || error) };
      report.elapsedMs = Date.now() - started;
      return false;
    }
    if (proof.phase === 'MAP_EVIDENCE') {
      const turn = await readVisibleTurnLabel(page);
      proof.turnLabelCount = turn.count;
      proof.turnLabelNodeTag = turn.tagName || null;
      proof.turnLabelInteractive = turn.interactive ?? !!(turn.insideButton || String(turn.role || '').toLowerCase() === 'button' || turn.tagName === 'BUTTON');
      proof.turnText = turn.text || '';
      proof.turnNumber = turn.turnNumber ?? null;
      proof.turnError = turn.ok ? null : turn.reason;
      proof.turnValid = turn.ok;
    }
    report.lastObservedPhase = proof;
    if (proof.phase === 'HOTSEAT_HANDOFF') stop('HOTSEAT_HANDOFF_OVERLAY_VISIBLE', 'map-ready', proof);
    if (proof.phase === 'FOREIGN_OVERLAY') stop('FOREIGN_OVERLAY_VISIBLE', 'map-ready', proof);
    if (proof.phase === 'LOADING_OVERLAY') {
      const title = norm(proof.title);
      if (proof.overlayCount !== 1 || title !== 'tworzenieswiata') stop('UNEXPECTED_LOADING_OVERLAY', 'map-ready', proof);
      stableSince = null;
      stableSignature = null;
      report.lastObservedPhase = { ...proof, phase: 'WORLD_GENERATION_WAIT' };
    } else {
      const ready = proof.phase === 'MAP_EVIDENCE' && proof.fullMapCanvasCount === 1 && proof.mapUncovered && proof.turnValid;
      if (ready) {
        const signature = JSON.stringify({ canvasCount: proof.fullMapCanvasCount, mapUncovered: proof.mapUncovered, turnText: proof.turnText });
        if (signature !== stableSignature) { stableSignature = signature; stableSince = Date.now(); }
        if (stableSince !== null && Date.now() - stableSince >= report.config.stableForMs) {
          report.worldReady = proof;
          report.stableObservationMs = Date.now() - stableSince;
          report.elapsedMs = Date.now() - started;
          return true;
        }
      } else {
        stableSince = null;
        stableSignature = null;
        report.lastObservedPhase = { ...proof, phase: 'MAP_NOT_READY' };
      }
    }
    const delay = Math.min(report.config.pollMs, report.config.worldTimeoutMs - (Date.now() - started));
    if (delay > 0) await page.waitForTimeout(delay);
  }
  report.reason = report.lastObservedPhase?.phase === 'WORLD_GENERATION_WAIT' ? 'WORLD_GENERATION_TIMEOUT' : 'WORLD_READINESS_TIMEOUT';
  report.elapsedMs = Date.now() - started;
  return false;
}

async function hitTestOfferControl(page, report) {
  const selector = '.civ-ihd-overlay .ihd-new-submit';
  const button = await oneVisible(page, selector, 'offer-control-visible', report.config.controlTimeoutMs);
  await hitTest(button, 'offer-control-hit-test-only', report.config.controlTimeoutMs);
  report.hitTests.push({ stage: 'offer-control-hit-test-only', selector, trialOnly: true });
  report.offerClicked = false;
}

/**
 * Run from an already-open startup page. Returns the same caller-owned page on success or block.
 * The offer submit control is only trial-hit-tested; no proposal is sent.
 */
async function guideExistingPageToDiplomacy(existingPage, options = {}) {
  if (!existingPage || typeof existingPage.locator !== 'function' || typeof existingPage.evaluate !== 'function' || typeof existingPage.waitForTimeout !== 'function') {
    throw new TypeError('EXISTING_PLAYWRIGHT_PAGE_REQUIRED');
  }
  const config = getOptions(options);
  const report = {
    taskKey: KEY, status: 'BLOCK', reason: null, config,
    actions: [], hitTests: [], headings: [], selectedSeats: [], lastObservedPhase: null,
    mapClicked: false, offerClicked: false, sendClicked: false, commitClicked: false, turnChanged: false, pageClosed: false,
  };
  try {
    const start = await visibleButtonByText(existingPage, 'menu-start', label => label.startsWith('rozpocznijgre'), config.controlTimeoutMs);
    await hitTest(start.button, 'menu-start', config.controlTimeoutMs);
    await start.button.click({ timeout: config.controlTimeoutMs });
    report.actions.push({ stage: 'menu-start', selector: 'visible start button label', label: start.text, trialHitTest: true });

    await clickControl(existingPage, report, 'configure-cta-enters-era', '.civ-newgame .cta-hero');
    await requireHeading(existingPage, text => text.includes('epokastartowa'), 'Epoka Startowa', report);
    await clickControl(existingPage, report, 'era-next-to-civilization-once', '.civ-newgame .nb.next');
    await requireHeading(existingPage, text => text.includes('wyborcywilizacji'), 'Wybór Cywilizacji', report);
    await clickCivByLabel(existingPage, report, 'seat-1-select-grecy', 'Grecy');
    report.selectedSeats.push({ seat: 1, civilization: 'Grecy', type: 'human' });

    await clickControl(existingPage, report, 'civilization-next-to-settings', '.civ-newgame .nb.next');
    await requireHeading(existingPage, text => text.includes('ustawieniarozgrywki'), 'Ustawienia Rozgrywki', report);
    await clickControl(existingPage, report, 'enable-second-human-hotseat-seat', '.civ-newgame .seat2-toggle-btn');
    const hotseatEnabled = await existingPage.evaluate(() => {
      const el = document.querySelector('.civ-newgame .seat2-toggle-btn');
      return !!el && el.classList.contains('on') && getComputedStyle(el).display !== 'none';
    });
    if (!hotseatEnabled) stop('HOTSEAT_TOGGLE_NOT_ENABLED', 'settings');
    await clickControl(existingPage, report, 'settings-next-to-seat-2', '.civ-newgame .nb.next');
    await requireHeading(existingPage, text => text.includes('fotel2drugigracz'), 'Fotel 2 — Drugi Gracz', report);
    await clickCivByLabel(existingPage, report, 'seat-2-select-rzymianie', 'Rzymianie');
    await clickDistanceByLabel(existingPage, report, 'seat-2-distance-blisko', 'Blisko');

    const seat2Proof = await existingPage.evaluate(() => {
      const cards = [...document.querySelectorAll('.civ-newgame .civ-layout .civ-grid:not(.ai-civ-grid) > .card')];
      return {
        selected: cards.filter(el => el.classList.contains('sel')).map(el => el.querySelector('.cn')?.innerText.trim()).filter(Boolean),
        disabled: cards.filter(el => el.classList.contains('disabled')).map(el => el.querySelector('.cn')?.innerText.trim()).filter(Boolean),
        selectedAiCards: [...document.querySelectorAll('.civ-newgame .ai-civ-grid > .card.sel')].length,
        distance: [...document.querySelectorAll('.civ-newgame .seat2-dist-opt.sel')].map(el => el.innerText.trim()),
      };
    });
    const hasRoman = seat2Proof.selected.some(label => norm(label) === 'rzymianie');
    const greekDisabled = seat2Proof.disabled.some(label => norm(label) === 'grecy');
    const close = seat2Proof.distance.some(label => norm(label) === 'blisko');
    if (!hasRoman || !greekDisabled || seat2Proof.selectedAiCards !== 0 || !close) stop('TWO_HUMAN_SEAT_EVIDENCE_FAILED', 'seat-2', seat2Proof);
    report.selectionEvidence = seat2Proof;
    report.selectedSeats.push({ seat: 2, civilization: 'Rzymianie', type: 'human', distance: 'Blisko' });

    await requireHeading(existingPage, text => text.includes('fotel2drugigracz'), 'Fotel 2 — Drugi Gracz', report);
    await clickButtonByText(existingPage, report, 'start-two-human-game', label => label === 'rozpocznijgre');
    report.steps = ['startup', 'era', 'seat-1-civilization', 'settings-hotseat', 'seat-2-civilization', 'world-generation'];
    const worldReady = await waitForStableWorld(existingPage, report);
    if (!worldReady) return { page: existingPage, report };
    report.steps.push('stable-uncovered-map-with-turn');

    await clickControl(existingPage, report, 'open-interhuman-diplomacy-toolbar', 'button[data-act="interhuman"]');
    const diplomacy = await existingPage.evaluate(() => {
      const visible = el => {
        if (!el) return false;
        const r = el.getBoundingClientRect(), s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden';
      };
      const overlay = document.querySelector('.civ-ihd-overlay');
      const box = overlay?.querySelector('.civ-ihd-box');
      const heading = box?.querySelector('.civ-ihd-head h2');
      const submit = box?.querySelector('.ihd-new-submit');
      const addressee = [...(box?.querySelectorAll('h3') || [])].map(el => String(el.innerText || '').trim()).filter(Boolean);
      return { visible: visible(overlay) && visible(box), heading: String(heading?.innerText || '').trim(), addresseeHeadings: addressee,
        offerControlVisible: visible(submit), offerControlEnabled: !!submit && !submit.disabled };
    });
    if (!diplomacy.visible || !norm(diplomacy.heading).includes('dyplomacjamiedzyfotelami')) stop('INTERHUMAN_DIPLOMACY_NOT_VISIBLE', 'diplomacy', diplomacy);
    if (!diplomacy.offerControlVisible || !diplomacy.offerControlEnabled) stop('OFFER_CONTROL_NOT_VISIBLE_OR_DISABLED', 'diplomacy', diplomacy);
    await hitTestOfferControl(existingPage, report);
    report.diplomacy = diplomacy;
    report.status = 'TWO_HUMAN_DIPLOMACY_OPEN_BEFORE_OFFER';
    return { page: existingPage, report };
  } catch (error) {
    report.status = 'BLOCK';
    report.reason = error.reason || String(error?.message || error);
    report.stage = error.stage || null;
    report.diagnostics = error.details || null;
    return { page: existingPage, report };
  }
}

module.exports = { DEFAULTS, KEY, classifyVisibleTurn, forbiddenActionTarget, guideExistingPageToDiplomacy, norm, readVisibleTurnLabel };
