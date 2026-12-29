'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const KEY = 'C22/MIG15/TASK01/G43/OP/OFFER-PAGE-BINDING/01';
const INPUT = path.join(__dirname, 'inputs');
const BUILD = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02', 'index.html');
const BUILD_PIN = {
  bytes: 21656369,
  sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26',
};
const PATCH_PIN = {
  bytes: 8660,
  sha256: '3f58cb0717a1dc50152ba25c170adb0f2eb6b7d39d80c70cec28407baf89cf3c',
};

function filePin(file) {
  const data = fs.readFileSync(file);
  return { path: path.resolve(file), bytes: data.length, sha256: crypto.createHash('sha256').update(data).digest('hex') };
}

function block(code, details = {}) {
  return { verdict: 'BLOCK', code, details };
}

function inspectFrozenContract() {
  const buildPin = filePin(BUILD);
  const patchPin = filePin(path.join(INPUT, 'public-offer-identity.patch'));
  if (buildPin.bytes !== BUILD_PIN.bytes || buildPin.sha256 !== BUILD_PIN.sha256) {
    return block('FROZEN_BUILD_PIN_MISMATCH', { buildPin });
  }
  if (patchPin.bytes !== PATCH_PIN.bytes || patchPin.sha256 !== PATCH_PIN.sha256) {
    return block('PATCH_INPUT_PIN_MISMATCH', { patchPin });
  }
  const audience = fs.readFileSync(path.join(INPUT, 'frozen-ui', 'diplomacyAudience.ts'), 'utf8');
  const frozenModal = fs.readFileSync(path.join(INPUT, 'frozen-ui', 'diplomacyPendingHud.ts'), 'utf8');
  const proposedModal = fs.readFileSync(path.join(INPUT, 'proposed-ui', 'diplomacyPendingHud.ts'), 'utf8');
  const inboxView = audience.match(/export interface PendingInboxOfferView\s*\{([^}]*)\}/)?.[1] ?? '';
  const viewHasOwnerAttribute = /data-(?:active-owner-id|player-owner-id|owner-id)=/.test(audience);
  return {
    key: KEY,
    buildPin,
    patchPin,
    contract: {
      viewRendersInboxRowId: /data-inbox-id=/.test(audience),
      viewRendersInboxOpenId: /data-inbox-open=/.test(audience),
      viewExposesActiveOwnerId: viewHasOwnerAttribute,
      viewExposesCurrentTurnKey: /data-(?:current-turn|turn)=/.test(audience),
      viewExposesPartyPriceTurnTuple: /fromOwnerId|toOwnerId|termsPayerId|termsAmount|termsCurrency|offerTurn/.test(inboxView),
      frozenModalExposesInboxId: /data-inbox-id=|data-inbox-offer-id=|dataset\.inboxId/.test(frozenModal),
      frozenModalHasAcceptButton: /civ-dip-acc/.test(frozenModal),
      frozenModalHasRejectButton: /civ-dip-rej/.test(frozenModal),
      proposedModalExposesInboxId: /root\.dataset\.inboxId = identity\.inboxId/.test(proposedModal),
      proposedModalExposesActiveOwnerId: /root\.dataset\.activeOwnerId = String\(identity\.activeOwnerId\)/.test(proposedModal),
      proposedModalExposesAmountAndTurn: /dataset\.offerAmount/.test(proposedModal) && /dataset\.offerTurn/.test(proposedModal),
    },
    verdict: 'BLOCK_UNMODIFIED_BUILD_AND_MISSING_VIEW_OWNER_KEY',
  };
}

function asSafeInt(value) {
  if (typeof value === 'number' && Number.isSafeInteger(value)) return value;
  if (typeof value === 'string' && /^\d+$/.test(value)) {
    const parsed = Number(value);
    if (Number.isSafeInteger(parsed)) return parsed;
  }
  return null;
}

function assessVisibleSnapshot(snapshot, options = {}) {
  if (!snapshot) return block('VISIBLE_SNAPSHOT_MISSING');
  if (typeof options.expectedPageUrl !== 'string' || options.expectedPageUrl.length === 0) {
    return block('EXPECTED_PAGE_URL_MISSING');
  }
  if (snapshot.pageUrl !== options.expectedPageUrl) {
    return block('PAGE_SUBSTITUTION', { expectedPageUrl: options.expectedPageUrl, observedPageUrl: snapshot.pageUrl ?? null });
  }
  if (snapshot.visibleAudienceCount !== 1) {
    return block('DIPLOMACY_VIEW_MISSING_OR_AMBIGUOUS', { visibleAudienceCount: snapshot.visibleAudienceCount ?? 0 });
  }
  if (!options.selectedInboxId) {
    return snapshot.visibleOfferCount > 1
      ? block('SIMILAR_OFFERS_HAVE_NO_AUTHENTIC_SELECTED_ID', {
        visibleOfferCount: snapshot.visibleOfferCount,
        modalCount: snapshot.modalCount ?? 0,
        decisionButtons: snapshot.buttons ?? [],
      })
      : block('AUTHENTIC_SELECTED_INBOX_ID_MISSING', {
        visibleOfferCount: snapshot.visibleOfferCount ?? 0,
        modalCount: snapshot.modalCount ?? 0,
        decisionButtons: snapshot.buttons ?? [],
      });
  }
  if (snapshot.selectedRowCount !== 1 || snapshot.rowId !== options.selectedInboxId) {
    return block('SELECTED_ROW_MISSING_DUPLICATED_OR_MISMATCHED', { selectedRowCount: snapshot.selectedRowCount ?? 0 });
  }
  if (snapshot.modalCount !== 1) return block('NEW_MODAL_MISSING_OR_AMBIGUOUS', { modalCount: snapshot.modalCount ?? 0 });
  if (!snapshot.modalInboxId) return block('BUILD_UNMODIFIED_OR_MODAL_SHARED_ID_MISSING', {
    pageTitle: snapshot.pageTitle ?? null,
    visibleOfferCount: snapshot.visibleOfferCount ?? 0,
    activePlayerLabel: snapshot.activePlayerLabel ?? null,
    visibleActivePlayerCount: snapshot.visibleActivePlayerCount ?? 0,
    pageActiveOwnerId: snapshot.pageActiveOwnerId ?? null,
    currentTurnEvidenceCount: snapshot.currentTurnEvidenceCount ?? 0,
    decisionButtons: snapshot.buttons ?? [],
  });
  if (snapshot.modalInboxId !== options.selectedInboxId) return block('MODAL_ROW_ID_MISMATCH');
  if (snapshot.activeOwnerId === null || snapshot.pageActiveOwnerId === null) {
    return block('DIPLOMACY_VIEW_ACTIVE_OWNER_ID_MISSING', {
      activePlayerLabel: snapshot.activePlayerLabel ?? null,
      modalActiveOwnerId: snapshot.activeOwnerId ?? null,
    });
  }
  if (snapshot.pageActiveOwnerId !== snapshot.activeOwnerId || snapshot.activeOwnerId !== snapshot.recipientOwnerId) {
    return block('ACTIVE_PLAYER_OR_PAGE_SUBSTITUTION');
  }
  if (snapshot.visibleActivePlayerCount !== 1) {
    return block('ACTIVE_PLAYER_LABEL_MISSING_OR_AMBIGUOUS', { visibleActivePlayerCount: snapshot.visibleActivePlayerCount ?? 0 });
  }
  if (snapshot.offerTurn === null || snapshot.currentTurn === null || snapshot.termsRevision === null) {
    return block('FRESHNESS_TURN_OR_REVISION_MISSING');
  }
  if (snapshot.currentTurn > snapshot.offerTurn) {
    return block('OFFER_EXPIRED', { offerTurn: snapshot.offerTurn, currentTurn: snapshot.currentTurn });
  }
  if (snapshot.fromOwnerId === null || snapshot.recipientOwnerId === null
      || snapshot.payerOwnerId === null || snapshot.amount === null
      || (snapshot.currency !== 'surowce' && snapshot.currency !== 'miasto')) {
    return block('OFFER_PARTY_OR_PRICE_FIELDS_MISSING');
  }
  const requested = options.action;
  if (requested !== 'accept' && requested !== 'reject') return block('DECISION_ACTION_UNSPECIFIED_OR_INVALID');
  const matchingButtons = (snapshot.buttons ?? []).filter((button) => button.action === requested && button.visible === true);
  if (matchingButtons.length !== 1 || matchingButtons[0].enabled !== true) {
    return block('CORRECT_DECISION_BUTTON_MISSING_AMBIGUOUS_OR_DISABLED', { requestedAction: requested, matchingButtons: matchingButtons.length });
  }
  return {
    verdict: 'READ_ONLY_BINDING_OBSERVED',
    page: { url: snapshot.pageUrl, title: snapshot.pageTitle },
    activePlayerLabel: snapshot.activePlayerLabel,
    offer: {
      inboxId: snapshot.modalInboxId,
      fromOwnerId: snapshot.fromOwnerId,
      toOwnerId: snapshot.recipientOwnerId,
      payerOwnerId: snapshot.payerOwnerId,
      amount: snapshot.amount,
      currency: snapshot.currency,
      offerTurn: snapshot.offerTurn,
      currentTurn: snapshot.currentTurn,
      termsRevision: snapshot.termsRevision,
    },
    button: matchingButtons[0],
  };
}

async function observeCallerPage(page, options = {}) {
  if (!page || typeof page.evaluate !== 'function' || typeof page.url !== 'function' || typeof page.title !== 'function') {
    return block('CALLER_PAGE_OBJECT_INVALID');
  }
  if (typeof options.currentTurnSelector !== 'string' || options.currentTurnSelector.length === 0) {
    return block('VISIBLE_CURRENT_TURN_SELECTOR_REQUIRED');
  }
  const pageUrl = page.url();
  const pageTitle = await page.title();
  const snapshot = await page.evaluate(({ currentTurnSelector, selectedInboxId }) => {
    const visible = (element) => {
      if (!element) return false;
      const style = getComputedStyle(element);
      return style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length > 0;
    };
    const text = (element) => (element?.innerText ?? '').trim();
    const integer = (value) => {
      if (value == null || !/^\d+$/.test(String(value).trim())) return null;
      const parsed = Number(String(value).trim());
      return Number.isSafeInteger(parsed) ? parsed : null;
    };
    const turnNumber = (node) => {
      const raw = node.getAttribute('data-current-turn') ?? node.getAttribute('data-turn');
      const direct = integer(raw);
      if (direct !== null) return direct;
      const match = text(node).match(/(?:tura|turn)\s*(\d+)/i);
      return match ? integer(match[1]) : null;
    };
    const audience = [...document.querySelectorAll('.civ-diplo-aud')].filter(visible);
    const cards = audience.length === 1
      ? [...audience[0].querySelectorAll('.da-card.you')].filter(visible)
      : [];
    const names = cards.flatMap((card) => [...card.querySelectorAll('.da-civname')].filter(visible).map(text)).filter(Boolean);
    const ownerValues = cards.map((card) => card.getAttribute('data-owner-id')
      ?? card.getAttribute('data-active-owner-id')
      ?? card.getAttribute('data-player-owner-id'));
    const ownerIds = ownerValues.map(integer).filter((value) => value !== null);
    const rows = audience.length === 1
      ? [...audience[0].querySelectorAll('.da-negot-inbox[data-inbox-id]')].filter(visible)
      : [];
    const selectedRows = selectedInboxId
      ? rows.filter((row) => row.getAttribute('data-inbox-id') === selectedInboxId)
      : [];
    const row = selectedRows.length === 1 ? selectedRows[0] : null;
    const modals = [...document.querySelectorAll('.civ-dip-pend')].filter(visible);
    const modal = modals.length === 1 ? modals[0] : null;
    const turnNodes = [...document.querySelectorAll(currentTurnSelector)].filter(visible);
    const turnValues = turnNodes.map(turnNumber).filter((value) => value !== null);
    const buttons = modal
      ? [...modal.querySelectorAll('.civ-dip-acc, .civ-dip-rej')].filter(visible).map((button) => ({
        action: button.classList.contains('civ-dip-acc') ? 'accept' : 'reject',
        label: text(button),
        visible: true,
        enabled: !button.disabled,
      }))
      : [];
    const attrInt = (name) => integer(modal?.getAttribute(name));
    return {
      visibleAudienceCount: audience.length,
      visibleActivePlayerCount: names.length,
      activePlayerLabel: names.length === 1 ? names[0] : null,
      pageActiveOwnerId: ownerIds.length === 1 ? ownerIds[0] : null,
      visibleOfferCount: rows.length,
      selectedRowCount: selectedRows.length,
      rowId: row?.getAttribute('data-inbox-id') ?? null,
      modalCount: modals.length,
      modalInboxId: modal?.getAttribute('data-inbox-id') ?? modal?.getAttribute('data-inbox-offer-id') ?? null,
      fromOwnerId: attrInt('data-from-owner-id'),
      recipientOwnerId: attrInt('data-to-owner-id'),
      activeOwnerId: attrInt('data-active-owner-id'),
      payerOwnerId: attrInt('data-payer-owner-id'),
      amount: attrInt('data-offer-amount'),
      currency: modal?.getAttribute('data-offer-currency') ?? null,
      offerTurn: attrInt('data-offer-turn'),
      termsRevision: attrInt('data-terms-revision'),
      currentTurn: turnValues.length === 1 ? turnValues[0] : null,
      currentTurnEvidenceCount: turnValues.length,
      buttons,
    };
  }, { currentTurnSelector: options.currentTurnSelector, selectedInboxId: options.selectedInboxId ?? null });
  return assessVisibleSnapshot({ pageUrl, pageTitle, ...snapshot }, options);
}

module.exports = { assessVisibleSnapshot, inspectFrozenContract, observeCallerPage };
