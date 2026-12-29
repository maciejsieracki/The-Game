'use strict';

const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const pair = require('./action-bound-click.cjs');

const expected = Object.freeze({
  offerId: 'diplo-pend-7-rome-7-7', turn: 7, playerLabel: 'Rome',
  inboxDetail: 'Rome proposes a trade', diplomacyDetail: 'Rome proposes a trade'
});

class Element {
  constructor({ text = '', id = null, connected = true, visible = true, disabled = false } = {}) {
    this.innerText = text; this.attrs = new Map(); this.children = []; this.parent = null;
    this.isConnected = connected; this.visible = visible; this.disabled = disabled; this.clicks = 0;
    if (id !== null) this.attrs.set('data-id', id);
  }
  append(child) { child.parent = this; this.children.push(child); return child; }
  getClientRects() { return this.visible && this.isConnected ? [{}] : []; }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  click() { this.clicks++; }
  querySelectorAll(selector) {
    const all = [];
    const walk = e => { for (const c of e.children) { all.push(c); walk(c); } };
    walk(this);
    if (selector === '.da-card.you .da-civname') return all.filter(e => e.kind === 'player');
    if (selector === '.da-negot[data-negot-id]') return all.filter(e => e.kind === 'row');
    if (selector === '.approve' || selector === '.decline') return all.filter(e => e.kind === selector.slice(1));
    throw new Error(`unexpected selector: ${selector}`);
  }
}

function makePage({ misplaced = null, duplicateRow = false, duplicateButton = null } = {}) {
  const aud = new Element();
  const playerCard = aud.append(new Element());
  const player = playerCard.append(new Element({ text: expected.playerLabel })); player.kind = 'player';
  const row = aud.append(new Element({ text: expected.diplomacyDetail }));
  row.kind = 'row'; row.setAttribute('data-negot-id', expected.offerId);
  const accept = new Element(); accept.kind = 'approve';
  const decline = new Element(); decline.kind = 'decline';
  if (!misplaced) { row.append(accept); row.append(decline); }
  const inbox = new Element({ text: expected.inboxDetail, id: expected.offerId });
  const doc = {
    querySelector: s => s === '.civ-diplo-aud' ? aud : null,
    querySelectorAll: s => s === '.sp-event[data-id]' ? [inbox] : []
  };
  if (duplicateRow) {
    const r2 = aud.append(new Element({ text: expected.diplomacyDetail }));
    r2.kind = 'row'; r2.setAttribute('data-negot-id', expected.offerId);
    r2.append(new Element()).kind = 'approve'; r2.append(new Element()).kind = 'decline';
  }
  if (duplicateButton) row.append(new Element()).kind = duplicateButton;
  if (misplaced) {
    const outside = new Element(); outside.kind = misplaced;
    doc.outside = outside;
    const prior = doc.querySelectorAll;
    doc.querySelectorAll = s => s === '.sp-event[data-id]' ? prior(s) : s === '.approve' || s === '.decline' ? [outside] : [];
  }
  let serialized = false;
  const page = { evaluate(fn, arg) {
    const cloned = structuredClone(arg);
    serialized = cloned !== arg && cloned.expected !== arg.expected;
    const context = vm.createContext({ document: doc, Array, Number, Object, String, RegExp });
    const remoteFn = vm.runInContext(`(${fn.toString()})`, context);
    return Promise.resolve(remoteFn(cloned));
  } };
  return { page, accept, decline, get serialized() { return serialized; } };
}

async function runCase(name, setup, action, selector, expectedStatus, clicks) {
  const s = setup();
  const result = await pair.clickFresh(s.page, expected, action, selector);
  assert.equal(result.status, expectedStatus, `${name}: status`);
  assert.equal(s.accept.clicks, clicks.accept, `${name}: accept clicks`);
  assert.equal(s.decline.clicks, clicks.decline, `${name}: decline clicks`);
  assert.equal(s.serialized, true, `${name}: Page.evaluate argument was not structured-cloned`);
  return { name, status: result.status, acceptClicks: s.accept.clicks, declineClicks: s.decline.clicks };
}

async function main() {
  const rows = [];
  rows.push(await runCase('valid accept', () => makePage(), 'accept', undefined, 'CLICKED', { accept: 1, decline: 0 }));
  rows.push(await runCase('valid decline', () => makePage(), 'decline', undefined, 'CLICKED', { accept: 0, decline: 1 }));
  rows.push(await runCase('accept selector substituted with decline', () => makePage(), 'accept', '.decline', 'BLOCK', { accept: 0, decline: 0 }));
  rows.push(await runCase('decline selector substituted with accept', () => makePage(), 'decline', '.approve', 'BLOCK', { accept: 0, decline: 0 }));
  rows.push(await runCase('accept button outside matched row', () => makePage({ misplaced: 'approve' }), 'accept', undefined, 'BLOCK', { accept: 0, decline: 0 }));
  rows.push(await runCase('decline button outside matched row', () => makePage({ misplaced: 'decline' }), 'decline', undefined, 'BLOCK', { accept: 0, decline: 0 }));
  rows.push(await runCase('duplicate accept controls in matched row', () => makePage({ duplicateButton: 'approve' }), 'accept', undefined, 'BLOCK', { accept: 0, decline: 0 }));
  rows.push(await runCase('duplicate decline controls in matched row', () => makePage({ duplicateButton: 'decline' }), 'decline', undefined, 'BLOCK', { accept: 0, decline: 0 }));
  rows.push(await runCase('duplicate matching diplomacy rows', () => makePage({ duplicateRow: true }), 'accept', undefined, 'BLOCK', { accept: 0, decline: 0 }));

  const html = fs.readFileSync('./index.html', 'utf8');
  const publicTemplateChecks = {
    inboxEventSelector: html.includes('.sp-event[data-id]'),
    inboxEventMarkupOrHandler: html.includes('sp-event[data-id]') && html.includes('getAttribute("data-id")'),
    diplomacyRowIdentity: html.includes('data-negot-id'),
    activePlayerNameClass: html.includes('.da-civname') && html.includes('class="da-civname'),
    actionAcceptClass: html.includes('class="approve"') || html.includes("class='approve'") || html.includes('class=\\"approve\\"'),
    actionDeclineClass: html.includes('class="decline"') || html.includes("class='decline'") || html.includes('class=\\"decline\\"'),
    publicAcceptButtonClass: html.includes('class="acc"') && html.includes('data-negot-act="accept-package"'),
    publicDeclineButtonClass: html.includes('class="rej"') && html.includes('data-negot-act="reject-package"'),
    publicButtonsAreInPackageActionbar: html.includes('class="da-negot-actionbar da-negot-actionbar--package"') && html.includes('class="da-btnrow"><button'),
    wrapperActionSelectorsPresentInBuild: html.includes('.approve') && html.includes('.decline')
  };
  assert.equal(publicTemplateChecks.inboxEventSelector, true);
  assert.equal(publicTemplateChecks.diplomacyRowIdentity, true);
  assert.equal(publicTemplateChecks.activePlayerNameClass, true);

  process.stdout.write(JSON.stringify({
    verdict: 'CONTROLLED-DOM ACTION-BOUND PASS; PUBLIC-TEMPLATE COMPATIBILITY FAIL',
    cases: rows,
    publicTemplateChecks,
    limit: 'Fresh structured-clone callback cases use a controlled DOM. Static public-build templates expose package action buttons with classes acc/rej and data-negot-act, while the wrapper selects approve/decline inside one matched diplomacy row. This does not establish a usable live page action.'
  }, null, 2) + '\n');
}

main().catch(e => { console.error(e); process.exitCode = 1; });
