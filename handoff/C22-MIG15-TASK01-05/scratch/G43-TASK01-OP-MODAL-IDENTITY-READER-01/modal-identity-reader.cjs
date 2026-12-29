'use strict';

// Read-only Playwright adapter for an already-open decision window.
// It attaches through CDP only when explicitly invoked by the approved host wrapper.
// It does not navigate, click, dispatch events, or read page globals.

const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');

const KEY = 'C22/MIG15/TASK01/G43/OP/MODAL-IDENTITY-READER/01';
const PINNED_BUILD = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02', 'index.html');
const BUILD_BYTES = 21656369;
const BUILD_SHA256 = '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26';

function pinFile(file) {
  const bytes = fs.readFileSync(file);
  return {
    path: path.resolve(file),
    bytes: bytes.length,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
  };
}

function verifyFrozenBuild(file = PINNED_BUILD) {
  const pin = pinFile(file);
  if (pin.bytes !== BUILD_BYTES || pin.sha256 !== BUILD_SHA256) {
    throw new Error(`BLOCK: frozen build pin mismatch ${JSON.stringify(pin)}`);
  }
  return pin;
}

function getFrozenTemplateFacts(source) {
  const rowAt = source.indexOf('function $Tt(n){');
  const rowEnd = source.indexOf('function evt(n){', rowAt);
  const modalAt = source.indexOf('function t8t(n,e,a,t){');
  const modalEnd = source.indexOf('function fL(){', modalAt);
  if (rowAt < 0 || rowEnd < 0 || modalAt < 0 || modalEnd < 0) {
    throw new Error('BLOCK: expected inbox row or decision modal template missing from pinned build');
  }
  const row = source.slice(rowAt, rowEnd);
  const modal = source.slice(modalAt, modalEnd);
  return {
    row,
    modal,
    rowCarriesInboxId: /data-inbox-id=/.test(row) && /data-inbox-open=/.test(row),
    modalCarriesInboxId: /data-inbox-id=|data-inbox-open=|data-inbox-offer-id=/.test(modal),
    modalUsesVisibleTitleAndDetail: /n\.title/.test(modal) && /n\.detail/.test(modal),
    modalCarriesVisibleAmountField: /n\.(?:amount|kwota|gold|zloto)|data-(?:amount|kwota|gold)/i.test(modal),
    modalCarriesTurnField: /turn|tura/i.test(modal),
  };
}

function block(reason, details = {}) {
  return { verdict: 'BLOCK', reason, details };
}

// Accepts only evidence read from the visible DOM. No values are inferred from
// text similarity or from page JavaScript state.
function bindVisibleEvidence(evidence, selectedInboxId) {
  if (!selectedInboxId || typeof selectedInboxId !== 'string') return block('selected inbox ID missing');
  if (!evidence || evidence.visiblePageCount !== 1) return block('visible page is missing or ambiguous', { visiblePageCount: evidence?.visiblePageCount ?? 0 });
  if (!evidence.pageUrl || !evidence.pageTitle) return block('page identity is incomplete');
  if (evidence.rowCount !== 1 || evidence.rowId !== selectedInboxId) return block('selected inbox row is missing, duplicated, or mismatched', { rowCount: evidence.rowCount, rowId: evidence.rowId });
  if (evidence.modalCount !== 1) return block('decision window is missing or ambiguous', { modalCount: evidence.modalCount });
  if (!evidence.modalId) return block('decision window exposes no stable inbox ID; frozen template does not link the modal to the selected inbox item');
  if (evidence.modalId !== selectedInboxId) return block('decision window ID does not match selected inbox entry', { modalId: evidence.modalId, selectedInboxId });
  if (!evidence.pagePlayer || !evidence.rowPlayer) return block('visible page or sender identity is missing', { pagePlayer: evidence.pagePlayer, rowPlayer: evidence.rowPlayer });
  if (!Number.isInteger(evidence.turn) || evidence.turn < 1) return block('visible turn is missing or ambiguous', { turn: evidence.turn ?? null });
  if (!evidence.modalTitle || !evidence.rowPlayer || !evidence.modalTitle.startsWith(`${evidence.rowPlayer}:`)) return block('visible modal player does not match selected inbox row');
  if (typeof evidence.rowDetail !== 'string' || typeof evidence.modalDetail !== 'string' || evidence.rowDetail !== evidence.modalDetail) return block('visible item or amount text differs between selected row and modal');
  return {
    verdict: 'PASS_READ_ONLY_BINDING',
    page: { url: evidence.pageUrl, title: evidence.pageTitle },
    inboxId: selectedInboxId,
    player: evidence.pagePlayer,
    turn: evidence.turn,
    item: evidence.modalTitle,
    detail: evidence.modalDetail,
  };
}

async function observePage(page, selectedInboxId, options = {}) {
  const rowSelector = `[data-inbox-id="${String(selectedInboxId).replace(/["\\]/g, '\\$&')}"]`;
  const modalSelector = '.civ-dip-pend:visible';
  const visible = await page.evaluate(({ rowSelector, modalSelector, turnSelector, playerSelector }) => {
    const text = (node) => (node?.innerText ?? '').trim();
    const rows = [...document.querySelectorAll(rowSelector)].filter((el) => {
      const style = getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden' && el.getClientRects().length > 0;
    });
    const modals = [...document.querySelectorAll('.civ-dip-pend')].filter((el) => {
      const style = getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden' && el.getClientRects().length > 0;
    });
    const turnNodes = turnSelector ? [...document.querySelectorAll(turnSelector)] : [];
    const playerNodes = playerSelector ? [...document.querySelectorAll(playerSelector)] : [];
    const selectedRow = rows.length === 1 ? rows[0] : null;
    const modal = modals.length === 1 ? modals[0] : null;
    const turnValues = turnNodes.filter((el) => el.getClientRects().length > 0).map(text).filter(Boolean);
    const playerValues = playerNodes.filter((el) => el.getClientRects().length > 0).map(text).filter(Boolean);
    const rowPlayerText = text(selectedRow?.querySelector('.da-nm'));
    const rowPlayer = rowPlayerText.replace(/^Oczekuje\s*/, '').trim();
    return {
      rowCount: rows.length,
      rowId: selectedRow?.getAttribute('data-inbox-id') ?? null,
      rowPlayer,
      rowDetail: text(selectedRow?.querySelector('.da-deal-detail')),
      modalCount: modals.length,
      modalId: modal?.getAttribute('data-inbox-id') ?? modal?.getAttribute('data-inbox-offer-id') ?? null,
      modalTitle: text(modal?.querySelector('h2')),
      modalDetail: text(modal?.querySelector('p')),
      pagePlayer: playerValues.length === 1 ? playerValues[0] : null,
      turn: turnValues.length === 1 ? Number((turnValues[0].match(/\d+/) ?? [])[0]) : null,
      turnEvidenceCount: turnValues.length,
    };
  }, { rowSelector, modalSelector, turnSelector: options.turnSelector ?? '', playerSelector: options.playerSelector ?? '' });

  return bindVisibleEvidence({
    visiblePageCount: 1,
    pageUrl: page.url(),
    pageTitle: await page.title(),
    ...visible,
  }, selectedInboxId);
}

async function inspectAlreadyOpenPages({ browser, selectedInboxId, turnSelector, playerSelector }) {
  if (!browser) throw new Error('BLOCK: pass the already-attached Playwright browser from the approved host wrapper');
  if (!selectedInboxId) throw new Error('BLOCK: selected inbox ID is required');
  const pages = browser.contexts().flatMap((context) => context.pages());
  const candidates = [];
  for (const page of pages) {
    const modalCount = await page.locator('.civ-dip-pend:visible').count();
    if (modalCount > 0) candidates.push(page);
  }
  if (candidates.length !== 1) return block('open decision window is missing or ambiguous across pages', { candidatePages: candidates.length });
  return await observePage(candidates[0], selectedInboxId, { turnSelector, playerSelector });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--contract-check')) {
    const pin = verifyFrozenBuild();
    const facts = getFrozenTemplateFacts(fs.readFileSync(pin.path, 'utf8'));
    const verdict = facts.rowCarriesInboxId && !facts.modalCarriesInboxId
      ? 'BLOCK_STABLE_MODAL_ID_ABSENT'
      : 'TEMPLATE_CONTRACT_CHANGED_REVIEW_REQUIRED';
    process.stdout.write(`${JSON.stringify({ key: KEY, pin, facts: { rowCarriesInboxId: facts.rowCarriesInboxId, modalCarriesInboxId: facts.modalCarriesInboxId, modalUsesVisibleTitleAndDetail: facts.modalUsesVisibleTitleAndDetail, modalCarriesVisibleAmountField: facts.modalCarriesVisibleAmountField, modalCarriesTurnField: facts.modalCarriesTurnField }, verdict }, null, 2)}\n`);
    return;
  }
  const buildPin = verifyFrozenBuild();
  process.stdout.write(`${JSON.stringify({ key: KEY, buildPin, verdict: 'BLOCK_OFFLINE_ONLY', instruction: 'Call inspectAlreadyOpenPages(browser, ...) from the approved host wrapper; this artifact makes no browser connection.' }, null, 2)}\n`);
  process.exitCode = 2;
}

module.exports = { bindVisibleEvidence, getFrozenTemplateFacts, inspectAlreadyOpenPages, observePage, verifyFrozenBuild };
if (require.main === module) main().catch((error) => { process.stderr.write(`${KEY} BLOCK: ${error.message}\n`); process.exitCode = 2; });
