'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

const workspace = path.resolve(__dirname, '../..');
const active = path.join(workspace, 'scratch/G43-TASK01-OP-ACTIVE-OFFER-CONTEXT-01');
const identity = path.join(workspace, 'scratch/G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01');
const readerSource = path.join(workspace, 'scratch/G43-TASK01-OP-OFFER-PAGE-BINDING-01/offer-page-reader.cjs');
const copiedReader = path.join(active, 'inputs/offer-page-reader.cjs');
const patch9403 = path.join(active, 'inputs/public-offer-identity.patch');
const patchActive = path.join(active, 'active-offer-context.patch');
const integration = path.join(active, 'integration-9403-check');
const reader = require(copiedReader);
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const pin = (file, bytes, digest) => {
  const data = fs.readFileSync(file);
  assert.equal(data.length, bytes, `size pin: ${file}`);
  assert.equal(sha(data), digest, `SHA-256 pin: ${file}`);
  return data;
};
const gitText = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
const gitBytes = (args, cwd) => execFileSync('git', args, { cwd, maxBuffer: 8 * 1024 * 1024 });

const pins = [
  [path.join(active, 'active-offer-context.patch'), 3427, '5809d1a2e6e3f8e4ab8285375399df7fed958ffa059a43c793a24b0df09c1a32'],
  [path.join(active, 'producer-reader-tests.cjs'), 7938, '3a665ad36beb7bc394477c1bcdc9260ab5f21f441152ac2036a5baacc2fe1b50'],
  [path.join(active, 'README.md'), 2152, 'fb380ebf2dcd0364f676e865c9a2b022f9fc59ec94312781eb06214678f99d75'],
  [path.join(active, 'RESULT.md'), 1423, '4f21c1771b796f8bf0d82e9c1d19e0b8a82b1388694bf382ddf8a3af2a3b563e'],
  [path.join(active, 'SHA256SUMS.txt'), 1548, '5dbc65b9e469c81921e2ae906c5b3185be7e86a7bed9c4f16e03b006f35ee96b'],
  [copiedReader, 12007, 'dd9bab39ab2cb41634ebaa5c7ab5db74f3545f0e87736d5f59c332a152dbbad0'],
  [readerSource, 12007, 'dd9bab39ab2cb41634ebaa5c7ab5db74f3545f0e87736d5f59c332a152dbbad0'],
  [patch9403, 8660, '3f58cb0717a1dc50152ba25c170adb0f2eb6b7d39d80c70cec28407baf89cf3c'],
  [path.join(identity, 'public-offer-identity.patch'), 8660, '3f58cb0717a1dc50152ba25c170adb0f2eb6b7d39d80c70cec28407baf89cf3c'],
  [path.join(workspace, 'scratch/G43-TASK01-OP-OFFER-PAGE-BINDING-01/negative-tests.cjs'), 6073, '364c7df880f4a9578c10aac3bdb56fd1d4eb37c16b647ae1955f5605f56426ef'],
];
for (const [file, bytes, digest] of pins) pin(file, bytes, digest);

const gameRepo = path.join(workspace, 'The-Game');
assert.equal(gitText(['-C', gameRepo, 'rev-parse', 'cfbe3ae0'], workspace).trim(), 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81');
const frozen = {
  'gra/src/main.ts': ['7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7', 3118332],
  'gra/src/ui/diplomacyAudience.ts': ['6f1e63f1dc49a1884466e3a732d6d95077dd64bbe35c8fd687d113a07bd67d55', 149638],
  'gra/src/ui/diplomacyPendingHud.ts': ['56aa1f85274ac2b6b4cde5a3da5a83014bf51db76bdf6dc7886d41e61cef2c81', 3264],
};
const frozenBytes = {};
for (const [rel, [digest, bytes]] of Object.entries(frozen)) {
  const data = gitBytes(['-C', gameRepo, 'show', `cfbe3ae0:${rel}`], workspace);
  assert.equal(data.length, bytes, `cfbe source size ${rel}`);
  assert.equal(sha(data), digest, `cfbe source pin ${rel}`);
  frozenBytes[rel] = data;
}
assert.equal(sha(fs.readFileSync(path.join(active, 'frozen-gra/gra/src/main.ts'))), frozen['gra/src/main.ts'][0]);
assert.equal(sha(fs.readFileSync(path.join(active, 'frozen-gra/gra/src/ui/diplomacyAudience.ts'))), frozen['gra/src/ui/diplomacyAudience.ts'][0]);
assert.equal(sha(fs.readFileSync(path.join(active, 'frozen-gra/gra/src/ui/diplomacyPendingHud.ts'))), frozen['gra/src/ui/diplomacyPendingHud.ts'][0]);

const baseMain = frozenBytes['gra/src/main.ts'].toString('utf8');
const baseAudience = frozenBytes['gra/src/ui/diplomacyAudience.ts'].toString('utf8');
const baseHud = frozenBytes['gra/src/ui/diplomacyPendingHud.ts'].toString('utf8');
const afterMain = fs.readFileSync(path.join(integration, 'gra/src/main.ts'), 'utf8');
const afterAudience = fs.readFileSync(path.join(integration, 'gra/src/ui/diplomacyAudience.ts'), 'utf8');
const afterHud = fs.readFileSync(path.join(integration, 'gra/src/ui/diplomacyPendingHud.ts'), 'utf8');
assert.match(afterMain, /activeOwnerId: ME\(\),\s*currentTurn: turn/);
assert.match(afterAudience, /data-owner-id="' \+ String\(st\.activeOwnerId\)/);
assert.match(afterAudience, /data-current-turn="' \+ String\(st\.currentTurn\)/);
assert.match(afterMain, /identity: selectedOfferIdentity/);
assert.match(afterMain, /inboxId: p\.id,[\s\S]{0,400}fromOwnerId: p\.ownerId,[\s\S]{0,400}toOwnerId: recipientOwnerId,[\s\S]{0,400}activeOwnerId: ME\(\)/);
for (const selector of ['root.dataset.inboxId = identity.inboxId', 'root.dataset.fromOwnerId = String(identity.fromOwnerId)', 'root.dataset.toOwnerId = String(identity.toOwnerId)', 'root.dataset.activeOwnerId = String(identity.activeOwnerId)', 'root.dataset.payerOwnerId = String(identity.payerOwnerId)', 'root.dataset.offerAmount = String(identity.amount)', 'root.dataset.offerCurrency = identity.currency', 'root.dataset.offerTurn = String(identity.offerTurn)', 'root.dataset.termsRevision = String(identity.termsRevision)']) {
  assert.ok(afterHud.includes(selector), `selected-offer field emitted: ${selector}`);
}
assert.match(afterMain, /turn\+\+;\s*pendingDiplomacyModalTokens\.clear\(\);\s*hideDiplomacyPendingModal\(\);\s*if \(isDiplomacyAudienceOpen\(\)\) updateDiplomacyAudience\(\);/);
assert.match(afterMain, /if \(isDiplomacyAudienceOpen\(\)\) hideDiplomacyAudience\(\);\s*pendingDiplomacyModalTokens\.clear\(\);\s*hideDiplomacyPendingModal\(\);/);
assert.match(baseAudience, /data-inbox-id=/);
assert.doesNotMatch(baseAudience, /data-owner-id=|data-current-turn=/);
assert.ok(afterHud.length > baseHud.length, '9403 modal identity fields remain after audience-context patch');

function node({ attrs = {}, classes = [], text = '', children = {}, disabled = false } = {}) {
  return {
    innerText: text,
    disabled,
    getAttribute(name) { return Object.hasOwn(attrs, name) && attrs[name] != null ? String(attrs[name]) : null; },
    getClientRects() { return [{}]; },
    classList: { contains(name) { return classes.includes(name); } },
    querySelectorAll(selector) { return children[selector] ?? []; },
  };
}
function fixture({
  pageUrl = 'https://fixture.invalid/game?hotseat=1', activeOwnerId = 0, currentTurn = 9,
  selectedId = 'diplo-truce-end-2-9-1', rows = ['diplo-truce-end-2-9-0', 'diplo-truce-end-2-9-1'],
  modalId = selectedId, modal = {}, duplicateTurn = false, duplicateActiveCard = false,
} = {}) {
  const ownerAttrs = activeOwnerId === null ? {} : { 'data-owner-id': activeOwnerId };
  const playerName = activeOwnerId === null ? 'Active' : `Player-${activeOwnerId}`;
  const playerCard = node({ attrs: ownerAttrs, classes: ['da-card', 'you'], children: { '.da-civname': [node({ text: playerName })] } });
  const cards = duplicateActiveCard ? [playerCard, node({ attrs: ownerAttrs, classes: ['da-card','you'], children: { '.da-civname': [node({ text: playerName })] } })] : [playerCard];
  const rowNodes = rows.map(id => node({ attrs: { 'data-inbox-id': id }, classes: ['da-negot-inbox'] }));
  const audience = node({ classes: ['civ-diplo-aud'], children: { '.da-card.you': cards, '.da-negot-inbox[data-inbox-id]': rowNodes } });
  const turnNode = node({ attrs: currentTurn === null ? {} : { 'data-current-turn': currentTurn }, text: currentTurn === null ? '' : `Tura ${currentTurn}` });
  const buttons = [node({ classes: ['civ-dip-acc'], text: 'Akceptuj' }), node({ classes: ['civ-dip-rej'], text: 'Odrzuć' })];
  const modalAttrs = {
    'data-inbox-id': modalId,
    'data-from-owner-id': 2,
    'data-to-owner-id': 0,
    'data-active-owner-id': 0,
    'data-payer-owner-id': 2,
    'data-offer-amount': 10,
    'data-offer-currency': 'surowce',
    'data-offer-turn': 9,
    'data-terms-revision': 1,
    ...modal,
  };
  const modalNode = node({ attrs: modalAttrs, classes: ['civ-dip-pend'], children: { '.civ-dip-acc, .civ-dip-rej': buttons } });
  const document = {
    querySelectorAll(selector) {
      if (selector === '.civ-diplo-aud') return [audience];
      if (selector === '.civ-dip-pend') return [modalNode];
      if (selector === '.civ-diplo-aud-box[data-current-turn]') return currentTurn === null ? [] : (duplicateTurn ? [turnNode, turnNode] : [turnNode]);
      return [];
    },
  };
  return {
    url() { return pageUrl; },
    async title() { return 'Offline source-backed fixture'; },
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
const options = selectedInboxId => ({ expectedPageUrl: 'https://fixture.invalid/game?hotseat=1', selectedInboxId, currentTurnSelector: '.civ-diplo-aud-box[data-current-turn]', action: 'accept' });
async function observe(overrides = {}, selected = 'diplo-truce-end-2-9-1') {
  return reader.observeCallerPage(fixture({ ...overrides, selectedId: selected }), options(selected));
}
async function checkReaderCases() {
  const selected = 'diplo-truce-end-2-9-1';
  const green = await observe();
  assert.equal(green.verdict, 'READ_ONLY_BINDING_OBSERVED');
  assert.equal(green.offer.inboxId, selected);
  assert.deepEqual([green.offer.fromOwnerId, green.offer.toOwnerId, green.offer.payerOwnerId, green.offer.amount, green.offer.currency, green.offer.offerTurn, green.offer.currentTurn, green.offer.termsRevision], [2,0,2,10,'surowce',9,9,1]);
  assert.equal((await observe({}, null)).code, 'SIMILAR_OFFERS_HAVE_NO_AUTHENTIC_SELECTED_ID');
  assert.equal((await observe({ rows: ['diplo-truce-end-2-9-0'] })).code, 'SELECTED_ROW_MISSING_DUPLICATED_OR_MISMATCHED');
  assert.equal((await observe({ modalId: 'diplo-truce-end-2-9-0' })).code, 'MODAL_ROW_ID_MISMATCH');
  assert.equal((await observe({ modal: { 'data-inbox-id': null } })).code, 'BUILD_UNMODIFIED_OR_MODAL_SHARED_ID_MISSING');
  assert.equal((await observe({ pageUrl: 'https://substitute.invalid/game?hotseat=1' })).code, 'PAGE_SUBSTITUTION');
  assert.equal((await observe({ activeOwnerId: 1 })).code, 'ACTIVE_PLAYER_OR_PAGE_SUBSTITUTION');
  assert.equal((await observe({ activeOwnerId: null })).code, 'DIPLOMACY_VIEW_ACTIVE_OWNER_ID_MISSING');
  assert.equal((await observe({ modal: { 'data-active-owner-id': undefined } })).code, 'DIPLOMACY_VIEW_ACTIVE_OWNER_ID_MISSING');
  assert.equal((await observe({ currentTurn: null })).code, 'FRESHNESS_TURN_OR_REVISION_MISSING');
  assert.equal((await observe({ duplicateTurn: true })).code, 'FRESHNESS_TURN_OR_REVISION_MISSING');
  assert.equal((await observe({ modal: { 'data-offer-turn': undefined } })).code, 'FRESHNESS_TURN_OR_REVISION_MISSING');
  assert.equal((await observe({ modal: { 'data-terms-revision': undefined } })).code, 'FRESHNESS_TURN_OR_REVISION_MISSING');
  for (const [field, expected] of [['data-from-owner-id','OFFER_PARTY_OR_PRICE_FIELDS_MISSING'],['data-to-owner-id','ACTIVE_PLAYER_OR_PAGE_SUBSTITUTION'],['data-payer-owner-id','OFFER_PARTY_OR_PRICE_FIELDS_MISSING'],['data-offer-amount','OFFER_PARTY_OR_PRICE_FIELDS_MISSING'],['data-offer-currency','OFFER_PARTY_OR_PRICE_FIELDS_MISSING']]) {
    assert.equal((await observe({ modal: { [field]: undefined } })).code, expected, `missing ${field}`);
  }
  assert.equal((await observe({ currentTurn: 10 })).code, 'OFFER_EXPIRED');
  assert.equal((await observe({ duplicateActiveCard: true })).code, 'DIPLOMACY_VIEW_ACTIVE_OWNER_ID_MISSING');
  return { selectedId: green.offer.inboxId, boundActiveOwnerId: green.offer.toOwnerId, currentTurn: green.offer.currentTurn, negativeCaseCount: 19 };
}

function apply9403ThenActivePatch() {
  const temp = fs.mkdtempSync(path.join(__dirname, '_patch-order-'));
  try {
    const root = path.resolve(temp);
    assert.ok(root.startsWith(path.resolve(__dirname) + path.sep));
    for (const rel of Object.keys(frozen)) {
      const target = path.join(root, rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, frozenBytes[rel]);
    }
    execFileSync('git', ['init','-q'], { cwd: root, stdio: 'ignore' });
    for (const patchFile of [patch9403, patchActive]) {
      execFileSync('git', ['apply','--check'], { cwd: root, input: fs.readFileSync(patchFile), stdio: ['pipe','pipe','pipe'] });
      execFileSync('git', ['apply'], { cwd: root, input: fs.readFileSync(patchFile), stdio: ['pipe','pipe','pipe'] });
    }
    const final = {};
    for (const rel of Object.keys(frozen)) final[rel] = fs.readFileSync(path.join(root, rel));
    assert.equal(final['gra/src/main.ts'].length, 3178488);
    assert.equal(sha(final['gra/src/main.ts']), 'dd829c360aad1c1ead018a647df08678ac955ef3cd968ca13ceadfbad5536076');
    assert.equal(sha(final['gra/src/ui/diplomacyAudience.ts']), 'aed2eade1fbfa0183ac92553d23024d66cb811370c5393dfa0499c807d78c6da');
    assert.equal(sha(final['gra/src/ui/diplomacyPendingHud.ts']), 'a9bf71fd5f7af0ecc964086f8cff7ec7d6e11e4c2ad2f5d24cc94496951dd097');
    return { main: { bytes: final['gra/src/main.ts'].length, sha256: sha(final['gra/src/main.ts']) }, audience: sha(final['gra/src/ui/diplomacyAudience.ts']), modal: sha(final['gra/src/ui/diplomacyPendingHud.ts']) };
  } finally {
    const resolved = path.resolve(temp);
    assert.ok(resolved.startsWith(path.resolve(__dirname) + path.sep));
    fs.rmSync(resolved, { recursive: true, force: true });
  }
}

(async () => {
  const readerCases = await checkReaderCases();
  const patchOrder = apply9403ThenActivePatch();
  process.stdout.write(JSON.stringify({ result: 'PASS_INDEPENDENT_PRODUCER_READER_FIXTURE_CHECKS', readerCases, patchOrder: '9403_then_active_context_apply_check_pass', resultingMain: patchOrder.main, activeAudienceSha256: patchOrder.audience, modalHudSha256: patchOrder.modal, limitations: ['offline fixture DOM; no producer runtime/live UI qualification', 'producer fields and invalidation are statically checked against pinned source'], productApplied: false, browserUsed: false, hostUsed: false }, null, 2) + '\n');
})().catch(error => { process.stderr.write((error.stack || String(error)) + '\n'); process.exitCode = 1; });
