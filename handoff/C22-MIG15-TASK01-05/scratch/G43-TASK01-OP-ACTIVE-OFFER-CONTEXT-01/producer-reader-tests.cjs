'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { observeCallerPage } = require('./inputs/offer-page-reader.cjs');

const folder = __dirname;
const repo = path.join(folder, 'integration-9403-check');
const readHead = (relative) => execFileSync('git', ['-C', repo, 'show', `HEAD:${relative}`], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
const beforeAudience = readHead('gra/src/ui/diplomacyAudience.ts');
const beforeMain = readHead('gra/src/main.ts');
const beforeHud = readHead('gra/src/ui/diplomacyPendingHud.ts');
const afterAudience = fs.readFileSync(path.join(repo, 'gra/src/ui/diplomacyAudience.ts'), 'utf8');
const afterMain = fs.readFileSync(path.join(repo, 'gra/src/main.ts'), 'utf8');
const readerSource = fs.readFileSync(path.join(folder, 'inputs/offer-page-reader.cjs'), 'utf8');

function makeNode({ attrs = {}, classes = [], text = '', children = {}, disabled = false } = {}) {
  return {
    innerText: text,
    disabled,
    getAttribute(name) { return Object.hasOwn(attrs, name) ? String(attrs[name]) : null; },
    getClientRects() { return [{}]; },
    classList: { contains(name) { return classes.includes(name); } },
    querySelectorAll(selector) { return children[selector] ?? []; },
  };
}

function pageFor({ activeOwnerId, currentTurn, selectedInboxId, modalOwnerId = activeOwnerId, modalTurn = 9 } = {}) {
  const inboxIds = ['diplo-truce-end-2-9-0', 'diplo-truce-end-2-9-1'];
  const rows = inboxIds.map((id) => makeNode({ attrs: { 'data-inbox-id': id } }));
  const civName = makeNode({ text: activeOwnerId === 0 ? 'Fotel aktywny' : 'Inny fotel' });
  const ownerAttrs = activeOwnerId === undefined ? {} : { 'data-owner-id': activeOwnerId };
  const playerCard = makeNode({
    attrs: ownerAttrs,
    classes: ['da-card', 'you'],
    children: { '.da-civname': [civName] },
  });
  const turnAttrs = currentTurn === undefined ? {} : { 'data-current-turn': currentTurn };
  const turnNode = makeNode({ attrs: turnAttrs, text: currentTurn === undefined ? '' : `Tura ${currentTurn}` });
  const audience = makeNode({
    classes: ['civ-diplo-aud'],
    children: {
      '.da-card.you': [playerCard],
      '.da-negot-inbox[data-inbox-id]': rows,
    },
  });
  const modal = makeNode({
    attrs: {
      'data-inbox-id': selectedInboxId,
      'data-from-owner-id': 2,
      'data-to-owner-id': 0,
      'data-active-owner-id': modalOwnerId,
      'data-payer-owner-id': 2,
      'data-offer-amount': 10,
      'data-offer-currency': 'surowce',
      'data-offer-turn': modalTurn,
      'data-terms-revision': 1,
    },
    classes: ['civ-dip-pend'],
    children: {
      '.civ-dip-acc, .civ-dip-rej': [
        makeNode({ classes: ['civ-dip-acc'], text: 'Akceptuj' }),
        makeNode({ classes: ['civ-dip-rej'], text: 'Odrzuć' }),
      ],
    },
  });
  const document = {
    querySelectorAll(selector) {
      if (selector === '.civ-diplo-aud') return [audience];
      if (selector === '.civ-dip-pend') return [modal];
      if (selector === '.civ-diplo-aud-box[data-current-turn]') return currentTurn === undefined ? [] : [turnNode];
      return [];
    },
  };
  return {
    url() { return 'https://fixture.invalid/game?hotseat=1'; },
    async title() { return 'Offline producer-reader fixture'; },
    async evaluate(fn, argument) {
      const oldDocument = global.document;
      const oldStyle = global.getComputedStyle;
      global.document = document;
      global.getComputedStyle = () => ({ display: 'block', visibility: 'visible' });
      try { return fn(argument); }
      finally {
        if (oldDocument === undefined) delete global.document; else global.document = oldDocument;
        if (oldStyle === undefined) delete global.getComputedStyle; else global.getComputedStyle = oldStyle;
      }
    },
  };
}

function readOptions(selectedInboxId) {
  return {
    expectedPageUrl: 'https://fixture.invalid/game?hotseat=1',
    selectedInboxId,
    currentTurnSelector: '.civ-diplo-aud-box[data-current-turn]',
    action: 'accept',
  };
}

function verifyProducerContracts() {
  assert.match(beforeMain, /pendingDiplomacyInbox\s*\.filter\(p => p\.ownerId === ownerId/);
  assert.match(beforeMain, /offer\.toOwnerId === ME\(\)/);
  assert.match(beforeMain, /isPendingDiplomacyForActiveSeat\(p\)/);
  assert.match(beforeMain, /baseId = 'diplo-truce-end-' \+ ownerId \+ '-' \+ turn \+ '-' \+ pendingDiplomacyInbox\.length/);
  assert.match(beforeAudience, /data-inbox-id="' \+ esc\(r\.id\)/);
  assert.match(beforeAudience, /data-inbox-open="' \+ esc\(r\.id\)/);
  assert.match(beforeMain, /identity: selectedOfferIdentity/);
  assert.match(beforeHud, /root\.dataset\.inboxId = identity\.inboxId/);
  assert.match(beforeHud, /root\.dataset\.activeOwnerId = String\(identity\.activeOwnerId\)/);
  assert.match(beforeHud, /root\.dataset\.offerTurn = String\(identity\.offerTurn\)/);
  assert.match(beforeMain, /currentTurn: turn/);
  assert.doesNotMatch(beforeAudience, /data-owner-id=/);
  assert.doesNotMatch(beforeAudience, /data-current-turn=/);

  assert.match(afterMain, /activeOwnerId: ME\(\),\s*currentTurn: turn/);
  assert.match(afterAudience, /data-owner-id="' \+ String\(st\.activeOwnerId\)/);
  assert.match(afterAudience, /data-current-turn="' \+ String\(st\.currentTurn\)/);
  assert.match(afterMain, /turn\+\+;\s*pendingDiplomacyModalTokens\.clear\(\);\s*hideDiplomacyPendingModal\(\);\s*if \(isDiplomacyAudienceOpen\(\)\) updateDiplomacyAudience\(\);/);
  assert.match(afterMain, /if \(isDiplomacyAudienceOpen\(\)\) hideDiplomacyAudience\(\);\s*pendingDiplomacyModalTokens\.clear\(\);\s*hideDiplomacyPendingModal\(\);/);
  assert.match(readerSource, /pageActiveOwnerId/);
  assert.match(readerSource, /currentTurnEvidenceCount/);
}

async function main() {
  verifyProducerContracts();
  const selected = 'diplo-truce-end-2-9-1';
  const red = await observeCallerPage(pageFor({ selectedInboxId: selected, modalOwnerId: 0 }), readOptions(selected));
  assert.equal(red.verdict, 'BLOCK');
  assert.equal(red.code, 'DIPLOMACY_VIEW_ACTIVE_OWNER_ID_MISSING');

  const green = await observeCallerPage(pageFor({ activeOwnerId: 0, currentTurn: 9, selectedInboxId: selected }), readOptions(selected));
  assert.equal(green.verdict, 'READ_ONLY_BINDING_OBSERVED');
  assert.equal(green.offer.inboxId, selected);
  assert.equal(green.offer.currentTurn, 9);

  const noSelectedId = await observeCallerPage(pageFor({ activeOwnerId: 0, currentTurn: 9 }), { ...readOptions(null), selectedInboxId: null });
  assert.equal(noSelectedId.code, 'SIMILAR_OFFERS_HAVE_NO_AUTHENTIC_SELECTED_ID');

  const pageSubstitutionPage = pageFor({ activeOwnerId: 0, currentTurn: 9, selectedInboxId: selected });
  pageSubstitutionPage.url = () => 'https://substituted.invalid/game?hotseat=1';
  const pageSubstitution = await observeCallerPage(pageSubstitutionPage, readOptions(selected));
  assert.equal(pageSubstitution.code, 'PAGE_SUBSTITUTION');

  const playerSubstitution = await observeCallerPage(
    pageFor({ activeOwnerId: 1, currentTurn: 9, selectedInboxId: selected, modalOwnerId: 0 }), readOptions(selected));
  assert.equal(playerSubstitution.code, 'ACTIVE_PLAYER_OR_PAGE_SUBSTITUTION');

  const turnExpired = await observeCallerPage(
    pageFor({ activeOwnerId: 0, currentTurn: 10, selectedInboxId: selected, modalTurn: 9 }), readOptions(selected));
  assert.equal(turnExpired.code, 'OFFER_EXPIRED');

  process.stdout.write(`${JSON.stringify({ verdict: 'RED_GREEN_SOURCE_BACKED_READER_TESTS_PASS', red: red.code, green: green.verdict, cases: ['two similar offers with exact selected ID', 'missing selected ID', 'page URL substitution', 'active player substitution', 'turn expiry'], sourceContracts: 'pass' }, null, 2)}\n`);
}

main().catch((error) => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });
