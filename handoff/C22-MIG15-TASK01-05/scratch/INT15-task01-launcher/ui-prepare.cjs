'use strict';

const crypto = require('node:crypto');
const { validateAndNormalize } = require('../int12/prepare.cjs');

const BUILD_ID = 'cfbe-task14-6d5853d1';
const BUILD_PINS = Object.freeze([
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
]);
const TASK_CASES = ['I-IDENTITY', 'T-TRADE', 'C-CESSION', 'R-REJECTION', 'E-EXPIRY'];
const UI = Object.freeze({
  openDiplomacy: 'button[data-act="diplo"]',
  audience: '.civ-diplo-aud',
  audienceBack: '.civ-diplo-aud .civ-diplo-aud-back',
  quickDeal: '.civ-diplo-aud .da-quickdeal',
  incomingOffer: '.civ-diplo-aud .da-negot-inbox[data-inbox-id]',
  openIncomingOffer: '.civ-diplo-aud button.da-open-inbox-offer[data-inbox-open]',
  negotiation: '.civ-diplo-aud .da-negot[data-negot-id]',
  packageAccept: '.civ-diplo-aud [data-negot-act="accept-package"]',
  packageReject: '.civ-diplo-aud [data-negot-act="reject-package"]',
  pendingModal: '.civ-dip-pend',
  pendingAccept: '.civ-dip-pend .civ-dip-acc',
  pendingReject: '.civ-dip-pend .civ-dip-rej',
  pauseMenu: '.civ-pause',
  openMenu: 'button[data-act="menu"]',
  pauseSave: '.civ-pause button[data-act="save"]',
  pauseLoad: '.civ-pause button[data-act="load"]',
  saveDialog: '.civ-sl[aria-label="Zapisz grę"]',
  loadDialog: '.civ-sl[aria-label="Wczytaj grę"]',
  saveLabel: '.civ-sl #civ-sl-name',
  saveCommit: '.civ-sl .civ-sl-primary',
  loadRow: '.civ-sl-row[data-slot]',
  endTurn: 'button.end[data-act="end"]',
});

function block(message) { throw new Error(`BLOCK: ${message}`); }
function sha256(value) { return crypto.createHash('sha256').update(value, 'utf8').digest('hex'); }

const selectorTokens = {
  main: ['showDiplomacyPendingModal', 'openSaveGameDialog', 'openLoadGameDialog'],
  hud: ['data-act="diplo"', 'class="end" data-act="end"'],
  audience: ['civ-diplo-aud', 'civ-diplo-aud-back', 'da-quickdeal', 'data-inbox-open=', 'data-negot-id=', 'data-negot-act="accept-package"', 'data-negot-act="reject-package"'],
  pending: ['civ-dip-pend', 'civ-dip-acc', 'civ-dip-rej'],
  pause: ["className = 'civ-pause'", 'data-act="save"', 'data-act="load"'],
  saveLoad: ['civ-sl-name', 'civ-sl-primary', 'civ-sl-row', 'row.dataset.slot'],
  basket: ['civ-diplo-basket', 'cdb-add-btn', 'cdb-submit'],
  storage: ["const DB_NAME = 'thegame-saves'", "const STORE_NAME = 'kv'"],
  save: ["export const SAVE_PREFIX = 'thegame.save.'"],
  bundle: [
    'civ-dip-pend', 'civ-dip-acc', 'civ-dip-rej', 'da-negot-inbox', 'data-inbox-open=',
    'data-negot-act="accept-package"', 'data-negot-act="reject-package"', 'data-act="diplo"',
    'data-act="end"', 'civ-pause', 'data-act="save"', 'data-act="load"', 'civ-sl-name',
    'civ-sl-primary', 'civ-sl-row', 'cdb-add-btn', 'cdb-submit', 'thegame-saves', 'thegame.save.',
  ],
};
function verifySourceSelectors(sourceTexts) {
  for (const [file, tokens] of Object.entries(selectorTokens)) {
    if (typeof sourceTexts?.[file] !== 'string') block(`source selector file ${file} is missing`);
    for (const token of tokens) if (!sourceTexts[file].includes(token)) block(`source selector token ${JSON.stringify(token)} absent from ${file}`);
  }
  const bundleBytes = Buffer.byteLength(sourceTexts.bundle, 'utf8');
  const bundleSha = sha256(sourceTexts.bundle);
  if (bundleBytes !== BUILD_PINS[0].bytes || bundleSha !== BUILD_PINS[0].sha256) block('selector bundle does not match the pinned frozen index.html');
  return { status: 'READY', selectorCount: Object.values(selectorTokens).flat().length };
}

function validateIsolationAndInputs(snapshot) {
  validateIsolationProof(snapshot);
  if (!snapshot.cases || typeof snapshot.cases !== 'object') block('real task input state missing');
  for (const taskCase of TASK_CASES) {
    const item = snapshot.cases[taskCase];
    if (!item || !Array.isArray(item.offerIds) || item.offerIds.length === 0 || item.offerIds.some(id => typeof id !== 'string' || !id)) {
      block(`missing observed case ${taskCase}`);
    }
    if (new Set(item.offerIds).size !== item.offerIds.length) block(`duplicate observed IDs in ${taskCase}`);
  }
  return { status: 'READY', inputStateDigest: sha256(JSON.stringify(snapshot.cases)) };
}

function validateIsolationProof(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') block('read-only CFBE UI observer is absent');
  if (typeof snapshot.observerId !== 'string' || !snapshot.observerId) block('observer identity missing');
  if (snapshot.buildId !== BUILD_ID) block('observer build pin mismatch');
  const iso = snapshot.isolation;
  if (!iso || iso.verified !== true || iso.disposable !== true) block('isolation proof missing or not verified');
  if (typeof iso.baseSlotId !== 'string' || !iso.baseSlotId) block('base slot identity missing');
  if (!/^[a-f0-9]{64}$/i.test(iso.baseSaveSha256 || '')) block('base save hash must pin raw IDB save bytes');
  if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(iso.isolatedOrigin || '')) block('isolated loopback origin proof missing');
  if (!Array.isArray(snapshot.sourceHooks)) block('source-hook readback missing');
  const requiredHooks = [
    '__aiTradeWiringTestDebug.info', '__truceTestDebug.negotiationEntries',
    '__tradeEraSaveLoadTestDebug.dumpTradeOffers', '__cityCessionTestDebug.ownerCityIds',
    '__CFBE_TASK_INPUT_EVIDENCE__.snapshotInputs',
  ];
  for (const name of requiredHooks) if (!snapshot.sourceHooks.includes(name)) block(`source hook readback missing: ${name}`);
  if (!Number.isSafeInteger(snapshot.turn) || !Number.isSafeInteger(snapshot.activeSeat)) block('real turn/active-seat observation missing');
  return { status: 'READY', baseSlotId: iso.baseSlotId, expectedSaveSha256: iso.baseSaveSha256.toLowerCase() };
}

async function readIndexedDbSave(page, slotId) {
  const raw = await page.evaluate(async slot => {
    if (typeof indexedDB.databases !== 'function') throw new Error('BLOCK: IndexedDB database-list preflight unavailable');
    const existing = await indexedDB.databases();
    if (!existing.some(db => db.name === 'thegame-saves')) throw new Error('BLOCK: save database is absent; refusing an IndexedDB open that could create it');
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('thegame-saves');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error(`BLOCK: IndexedDB open failed (${request.error?.name || 'unknown'})`));
      request.onblocked = () => reject(new Error('IndexedDB open blocked'));
      request.onupgradeneeded = () => {
        try { request.transaction?.abort(); }
        finally { reject(new Error('BLOCK: IndexedDB database creation race detected; upgrade transaction aborted')); }
      };
    });
    try {
      if (!db.objectStoreNames.contains('kv')) throw new Error('save object store kv missing');
      const value = await new Promise((resolve, reject) => {
        const tx = db.transaction('kv', 'readonly');
        const request = tx.objectStore('kv').get(`thegame.save.${slot}`);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(new Error('save read failed'));
      });
      if (typeof value !== 'string') throw new Error('slot does not contain serialized save bytes');
      return value;
    } finally { db.close(); }
  }, slotId);
  return { raw, bytes: Buffer.byteLength(raw, 'utf8'), sha256: sha256(raw) };
}

async function readObserver(page, observerName) {
  const result = await page.evaluate(name => {
    const observer = window[name];
    if (!observer || typeof observer.snapshot !== 'function' || typeof observer.events !== 'function') return null;
    return { snapshot: observer.snapshot(), events: observer.events() };
  }, observerName);
  if (!result) block(`read-only observer ${observerName} is unavailable`);
  return result;
}

async function readSourceHooks(page) {
  return page.evaluate(() => {
    const wiring = window.__aiTradeWiringTestDebug;
    const truce = window.__truceTestDebug;
    const trade = window.__tradeEraSaveLoadTestDebug;
    const cession = window.__cityCessionTestDebug;
    const taskEvidence = window.__CFBE_TASK_INPUT_EVIDENCE__;
    if (!wiring || typeof wiring.info !== 'function' || !truce || typeof truce.negotiationEntries !== 'function'
      || typeof truce.turn !== 'function' || !trade || typeof trade.dumpTradeOffers !== 'function'
      || !cession || typeof cession.ownerCityIds !== 'function' || !taskEvidence || typeof taskEvidence.snapshotInputs !== 'function') {
      return { available: false, reason: 'complete source task-field evidence hook is unavailable' };
    }
    const game = wiring.info();
    if (!Number.isSafeInteger(game.me) || !Number.isSafeInteger(game.ai)) return { available: false, reason: 'invalid owner IDs from source API' };
    return {
      available: true,
      sourceHooks: ['__aiTradeWiringTestDebug.info', '__truceTestDebug.negotiationEntries', '__tradeEraSaveLoadTestDebug.dumpTradeOffers', '__cityCessionTestDebug.ownerCityIds'],
      turn: truce.turn(),
      game,
      negotiations: truce.negotiationEntries(),
      tradeOffers: trade.dumpTradeOffers(),
      cities: { human: cession.ownerCityIds(game.me), ai: cession.ownerCityIds(game.ai) },
      taskCases: taskEvidence.snapshotInputs(),
    };
  });
}

function sameInputState(a, b) { return JSON.stringify(a.cases) === JSON.stringify(b.cases); }
async function selectorCount(page, selector) { return page.locator(selector).count(); }

async function verifyBuildOnPage(page) {
  const got = await page.evaluate(async pins => {
    const out = [];
    for (const pin of pins) {
      const url = new URL(pin.name, location.href);
      const response = await fetch(url, { cache: 'no-store', credentials: 'same-origin' });
      if (!response.ok) throw new Error(`fetch ${pin.name} returned ${response.status}`);
      const bytes = await response.arrayBuffer();
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const sha256 = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
      out.push({ name: pin.name, bytes: bytes.byteLength, sha256 });
    }
    return out;
  }, BUILD_PINS);
  if (!Array.isArray(got) || got.length !== BUILD_PINS.length) block('live build pin readback incomplete');
  for (let i = 0; i < BUILD_PINS.length; i += 1) {
    if (got[i].name !== BUILD_PINS[i].name || got[i].bytes !== BUILD_PINS[i].bytes || got[i].sha256 !== BUILD_PINS[i].sha256) {
      block(`live build byte pin mismatch for ${BUILD_PINS[i].name}`);
    }
  }
  return got;
}

async function saveAndReadbackThroughUi(page, before, observerName, nonce) {
  if (!nonce) nonce = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
  if (!/^[A-Za-z0-9-]{8,56}$/.test(nonce)) block('save branch nonce must be unique alphanumeric text');
  const label = `C22-INT12-${nonce}`;
  await page.locator(UI.openMenu).click();
  await page.locator(UI.pauseSave).click();
  await page.locator(UI.saveDialog).waitFor({ state: 'visible' });
  await page.locator(UI.saveLabel).fill(label);
  await page.locator(UI.saveCommit).click();
  await page.locator(UI.saveDialog).waitFor({ state: 'hidden' });
  await page.locator(UI.pauseLoad).click();
  await page.locator(UI.loadDialog).waitFor({ state: 'visible' });
  const rows = await page.locator(UI.loadRow).evaluateAll((els, wanted) => els
    .filter(el => el.querySelector('.civ-sl-row-title')?.textContent?.trim() === wanted)
    .map(el => ({ slotId: el.getAttribute('data-slot') })), label);
  if (rows.length !== 1 || typeof rows[0].slotId !== 'string' || !rows[0].slotId) block('unique UI-created save slot is missing or ambiguous');
  const slotId = rows[0].slotId;
  if (slotId === before.snapshot.isolation.baseSlotId) block('UI save slot aliases the base slot');
  const persisted = await readIndexedDbSave(page, slotId);
  if (!persisted.raw.length || !/^[a-f0-9]{64}$/i.test(persisted.sha256)) block('UI-created save bytes not readable');
  const row = page.locator(`${UI.loadRow}[data-slot="${slotId.replace(/["\\]/g, '')}"]`);
  await row.dblclick();
  await page.locator(UI.loadDialog).waitFor({ state: 'hidden' });
  const after = await readObserver(page, observerName);
  if (!sameInputState(before.snapshot, after.snapshot)) block('UI save/load readback drifted from observed TASK01–03 inputs');
  if (after.snapshot.currentSlotId !== slotId) block('observer currentSlotId missing or differs after normal UI load');
  const beforeDigest = sha256(JSON.stringify(before.snapshot.cases));
  const afterDigest = sha256(JSON.stringify(after.snapshot.cases));
  const reread = await readIndexedDbSave(page, slotId);
  if (persisted.sha256 !== reread.sha256 || persisted.bytes !== reread.bytes) block('saved slot bytes changed across UI load/readback');
  return { slotId, label, bytes: persisted.bytes, sha256: persisted.sha256, before: beforeDigest, after: afterDigest };
}

function hasAllCaseGroups(snapshot) {
  return !!snapshot?.cases && TASK_CASES.every(key => snapshot.cases[key] && typeof snapshot.cases[key] === 'object');
}

function validateObservedCases(snapshot) {
  const proof = validateIsolationProof(snapshot);
  return validateAndNormalize({
    provenance: {
      buildId: snapshot.buildId,
      saveId: proof.baseSlotId,
      saveSha256: proof.expectedSaveSha256,
      observedAtUtc: snapshot.observedAtUtc || new Date().toISOString(),
      captureMode: 'normal-ui',
      observerId: snapshot.observerId,
    },
    cases: snapshot.cases,
  });
}

function caseUiIds(cases) {
  const ident = cases['I-IDENTITY'].records.map(row => row.id);
  return [
    ...ident,
    cases['T-TRADE'].proposalId,
    cases['T-TRADE'].controlId,
    cases['C-CESSION'].proposalId,
    cases['C-CESSION'].controlInboxId,
    cases['R-REJECTION'].offerId,
    cases['R-REJECTION'].siblingProposalId,
    cases['R-REJECTION'].unrelatedDealId,
    cases['E-EXPIRY'].offerId,
    ...cases['E-EXPIRY'].unrelatedPendingIds,
  ];
}

function exactCaseIds(cases) {
  return {
    'I-IDENTITY': cases['I-IDENTITY'].records.map(row => row.id),
    'T-TRADE': [cases['T-TRADE'].proposalId, cases['T-TRADE'].controlId],
    'C-CESSION': [cases['C-CESSION'].proposalId, cases['C-CESSION'].controlInboxId],
    'R-REJECTION': [cases['R-REJECTION'].offerId, cases['R-REJECTION'].siblingProposalId, cases['R-REJECTION'].unrelatedDealId],
    'E-EXPIRY': [cases['E-EXPIRY'].offerId, ...cases['E-EXPIRY'].unrelatedPendingIds],
  };
}

function validateSourceBinding(snapshot, actualSource) {
  const binding = snapshot?.sourceBinding;
  if (!binding || typeof binding !== 'object') block('observer sourceBinding is absent');
  if (binding.turn !== snapshot.turn || actualSource.turn !== snapshot.turn) block('source, observer, and final input turns do not match');
  if (binding.sourceDigest !== sha256(JSON.stringify(actualSource))) block('observer source digest does not match the final source-hook readback');
  const expected = exactCaseIds(snapshot.cases);
  if (JSON.stringify(binding.caseIds) !== JSON.stringify(expected)) block('observer sourceBinding case IDs differ from exact normalized input IDs');
  if (!actualSource || !actualSource.taskCases || typeof actualSource.taskCases !== 'object') block('source hooks do not expose complete task-field evidence');
  if (stableJson(actualSource.taskCases) !== stableJson(snapshot.cases)) block('one or more task fields or IDs lack matching independent source evidence');
  return { turn: snapshot.turn, sourceDigest: binding.sourceDigest, caseIds: expected };
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}

function redactSourceReadback(sourceState) {
  return { available: sourceState.available === true, turn: sourceState.turn, readbackSha256: sha256(JSON.stringify(sourceState)) };
}

async function waitForUiProducedCases(page, observerName, initialSnapshot, maxPreparationTurns) {
  if (!Number.isSafeInteger(maxPreparationTurns) || maxPreparationTurns < 0 || maxPreparationTurns > 40) block('maxPreparationTurns must be between 0 and 40');
  let latest = initialSnapshot;
  let turnsAdvanced = 0;
  while (true) {
    if (await selectorCount(page, UI.pendingModal)) block('incoming offer modal has only accept/reject controls; no safe normal-UI dismiss exists for preparation');
    if (hasAllCaseGroups(latest)) {
      validateObservedCases(latest);
      return { snapshot: latest, turnsAdvanced };
    }
    if (turnsAdvanced >= maxPreparationTurns) block(`UI preparation reached ${turnsAdvanced} end-turns without all real TASK01–03 inputs`);
    const endTurn = page.locator(UI.endTurn);
    if (!(await endTurn.count())) block('normal end-turn control missing; cannot advance CFBE AI through UI');
    if (typeof endTurn.isEnabled === 'function' && !(await endTurn.isEnabled())) block('normal end-turn control is disabled; refusing to bypass its gate');
    const oldTurn = latest.turn;
    const oldDigest = sha256(JSON.stringify(latest.cases || {}));
    await endTurn.click();
    let advanced = false;
    for (let poll = 0; poll < 120; poll += 1) {
      await page.waitForTimeout(500);
      const current = await readObserver(page, observerName);
      latest = current.snapshot;
      validateIsolationProof(latest);
      if (await selectorCount(page, UI.pendingModal)) block('AI opened an unresolved offer modal; preparation cannot continue or save without resolving the tested offer');
      const digest = sha256(JSON.stringify(latest.cases || {}));
      if (latest.turn !== oldTurn || digest !== oldDigest) { advanced = true; break; }
    }
    if (!advanced) block('normal end-turn UI produced no observed turn/input-state change within the deadline');
    turnsAdvanced += 1;
  }
}

async function prepareUiBranch({ page, observerName = '__CFBE_UI_INPUT_OBSERVER__', sourceTexts, nonce, maxPreparationTurns = 8 }) {
  verifySourceSelectors(sourceTexts);
  const first = await readObserver(page, observerName);
  const gate = validateIsolationProof(first.snapshot);
  const origin = new URL(page.url()).origin;
  if (origin !== first.snapshot.isolation.isolatedOrigin) block('active page origin does not match the verified isolated origin');
  const buildFiles = await verifyBuildOnPage(page);
  const pinnedBase = await readIndexedDbSave(page, gate.baseSlotId);
  if (pinnedBase.sha256 !== gate.expectedSaveSha256) block('actual IndexedDB base save bytes do not match observer proof');
  const sourceState = await readSourceHooks(page);
  if (!sourceState.available) block('required read-only CFBE source hooks are unavailable');
  if (sourceState.turn !== first.snapshot.turn) block('CFBE source turn differs from observer turn');
  for (const selector of [UI.openDiplomacy, UI.openMenu]) if (!(await selectorCount(page, selector))) block(`normal UI control missing: ${selector}`);

  const prepared = await waitForUiProducedCases(page, observerName, first.snapshot, maxPreparationTurns);
  const readyState = prepared.snapshot;
  const finalSourceState = await readSourceHooks(page);
  if (!finalSourceState.available) block('final read-only source-hook readback unavailable');
  const sourceBinding = validateSourceBinding(readyState, finalSourceState);

  // Only after isolation, exact save bytes, source hooks, observed task inputs,
  // and visible normal controls pass, open the diplomacy panel (navigation only).
  await page.locator(UI.openDiplomacy).click();
  await page.locator(UI.audience).waitFor({ state: 'visible' });
  const visible = await page.locator(`${UI.incomingOffer}, ${UI.negotiation}`).evaluateAll(els => els.map(el => ({
    id: el.getAttribute('data-inbox-id') || el.getAttribute('data-negot-id'),
  })).filter(x => x.id));
  const visibleIds = new Set(visible.map(x => x.id));
  const checked = validateObservedCases(readyState);
  const requiredIds = new Set(caseUiIds(checked.cases));
  const missingVisible = [...requiredIds].filter(id => !visibleIds.has(id));
  if (missingVisible.length) block(`real observer IDs lack corresponding visible diplomacy rows: ${missingVisible.join(',')}`);

  await page.locator(UI.audienceBack).click();
  await page.locator(UI.audience).waitFor({ state: 'hidden' });
  // Save/load is performed only on the unique UI-created slot after all gates.
  const saveReadback = await saveAndReadbackThroughUi(page, { snapshot: readyState }, observerName, nonce);
  const postReadback = await readObserver(page, observerName);
  if (postReadback.snapshot.currentSlotId !== saveReadback.slotId) block('final observer currentSlotId missing or differs from UI-loaded slot');
  if (postReadback.snapshot.turn !== readyState.turn) block('final observer turn changed across save/load');
  if (sha256(JSON.stringify(postReadback.snapshot.cases)) !== sha256(JSON.stringify(readyState.cases))) block('final observer cases changed across save/load');
  const postSourceState = await readSourceHooks(page);
  if (!postSourceState.available) block('post-load read-only source-hook readback unavailable');
  const postSourceBinding = validateSourceBinding(postReadback.snapshot, postSourceState);
  if (postSourceBinding.sourceDigest !== sourceBinding.sourceDigest || JSON.stringify(postSourceBinding.caseIds) !== JSON.stringify(sourceBinding.caseIds)) block('source readback or exact input IDs changed across save/load');
  const provenance = {
    buildId: postReadback.snapshot.buildId,
    saveId: saveReadback.slotId,
    saveSha256: saveReadback.sha256,
    observedAtUtc: new Date().toISOString(),
    captureMode: 'normal-ui',
    observerId: postReadback.snapshot.observerId,
    observedTurn: postReadback.snapshot.turn,
    caseInputSha256: sha256(JSON.stringify(postReadback.snapshot.cases)),
    sourceReadbackSha256: postSourceBinding.sourceDigest,
  };
  const normalized = validateAndNormalize({ provenance, cases: postReadback.snapshot.cases });
  return {
    status: 'INPUT_BRANCH_READY',
    observerId: postReadback.snapshot.observerId,
    buildId: postReadback.snapshot.buildId,
    sourceReadback: redactSourceReadback(postSourceState),
    sourceBinding: postSourceBinding,
    buildFiles,
    visibleOfferIds: [...visibleIds],
    inputCases: normalized.cases,
    turnsAdvanced: prepared.turnsAdvanced,
    provenance,
    saveReadback,
    disclaimer: 'Prepared by visible UI navigation and save/load of observed state. Does not resolve offers or prove TASK01–03 behavior.',
  };
}

module.exports = { UI, BUILD_PINS, verifySourceSelectors, validateIsolationProof, validateIsolationAndInputs, validateObservedCases, caseUiIds, exactCaseIds, validateSourceBinding, prepareUiBranch, readIndexedDbSave, verifyBuildOnPage, waitForUiProducedCases };
