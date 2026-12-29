'use strict';

const KEY = 'C22/MIG15/TASK01/G43/OP/TRUCE-END-HOST-SCENARIO/01';
const block = (code, details = {}) => ({ key: KEY, verdict: 'BLOCK', code, details });

function decide(snapshot, expected = {}) {
  if (!snapshot) return block('EXISTING_PUBLIC_PAGE_REQUIRED');
  if (typeof expected.pageUrl !== 'string' || !expected.pageUrl) return block('CALLER_EXPECTED_URL_REQUIRED');
  if (snapshot.url !== expected.pageUrl) return block('PAGE_SUBSTITUTION', { expected: expected.pageUrl, actual: snapshot.url || null });
  if (!Number.isSafeInteger(expected.activeOwnerId)) return block('CALLER_ACTIVE_HUMAN_OWNER_ID_REQUIRED');
  if (!Number.isSafeInteger(expected.counterpartOwnerId)) return block('PUBLIC_COUNTERPART_OWNER_ID_REQUIRED');
  if (expected.counterpartIsAi !== true || expected.counterpartKindSource !== 'public-start-roster') {
    return block('PUBLIC_AI_COUNTERPART_PROOF_REQUIRED', { requiredSource: 'the public setup roster, not app state or a fixture' });
  }
  if (snapshot.audienceCount > 1) return block('AUDIENCE_AMBIGUOUS', { count: snapshot.audienceCount });

  const row = (snapshot.rows || []).filter(r => r.ownerId === expected.counterpartOwnerId);
  if (row.length > 1) return block('COUNTERPART_ROW_AMBIGUOUS', { count: row.length });
  if (snapshot.audienceCount === 1) {
    if (!Number.isSafeInteger(snapshot.activeOwnerId) || snapshot.activeOwnerId !== expected.activeOwnerId) {
      return block('ACTIVE_HOTSEAT_OWNER_MISMATCH', { expected: expected.activeOwnerId, actual: snapshot.activeOwnerId ?? null });
    }
    if (!snapshot.counterpartLabel || !expected.counterpartLabel || snapshot.counterpartLabel !== expected.counterpartLabel) {
      return block('AUDIENCE_COUNTERPART_MISMATCH', { expected: expected.counterpartLabel || null, actual: snapshot.counterpartLabel || null });
    }
    if (!Number.isSafeInteger(snapshot.currentTurn)) return block('PUBLIC_CURRENT_TURN_MISSING');
    const offers = (snapshot.inbox || []).filter(o => /^diplo-truce-end-\d+-\d+-\d+(?:-\d+)?$/.test(o.id || '')
      && o.openId === o.id && o.visible === true);
    if (offers.length > 1) return block('TRUCE_END_INBOX_ID_AMBIGUOUS', { count: offers.length });
    if (offers.length === 1) {
      return {
        key: KEY, verdict: 'AUTHENTIC_PUBLIC_TRUCE_END_INBOX_VISIBLE',
        currentTurn: snapshot.currentTurn, inboxId: offers[0].id,
        nextHostEntry: 'The exact authentic recipient inbox row is visible. Inspect it only through the public row; do not generate or substitute an ID.',
      };
    }
    const until = snapshot.truceUntilTurn;
    if (Number.isSafeInteger(until) && snapshot.formalStatus === 'pokoj') {
      if (snapshot.currentTurn < until) {
        return {
          key: KEY, verdict: 'PUBLIC_TRUCE_EXPIRY_WAIT_PLAN',
          currentTurn: snapshot.currentTurn, truceUntilTurn: until,
          turnTicksRemaining: until - snapshot.currentTurn,
          hostEntrySequence: [
            'Keep this same public AI diplomacy audience and active human seat.',
            `Advance the normal public turn flow ${until - snapshot.currentTurn} time(s), stopping at turn ${until}. Do not edit or load a save.` ,
            'Reopen/refresh the public inbox view and rerun this dry-run; accept only a visible authentic diplo-truce-end-* row.',
          ],
          limitation: 'The final offer also depends on the real truce-end price calculation; this adapter does not infer that from hidden state.',
        };
      }
      return block('TRUCE_DUE_BUT_AUTHENTIC_INBOX_ROW_NOT_VISIBLE', {
        currentTurn: snapshot.currentTurn, truceUntilTurn: until,
        possiblePublicBoundary: 'The expiry tick may not have run, or source price/participant conditions may have failed; no ID is synthesized.',
      });
    }
    if (snapshot.formalStatus === 'wojna' && snapshot.action10Count > 0 && snapshot.action10Enabled === true) {
      return {
        key: KEY, verdict: 'PUBLIC_TRUCE_SETUP_SEQUENCE_AVAILABLE',
        currentTurn: snapshot.currentTurn, counterpartLabel: snapshot.counterpartLabel,
        hostEntrySequence: [
          'Use the visibly enabled public diplomacy action button[data-aid="10"] for this AI.',
          'In its public basket, select .cdb-chip-peacekind[data-kind="rozejm"] and choose 5, 10, or 15 using .cdb-chip-truceturns[data-turns].',
          'Submit only through the normal public negotiation flow. Wait for an AI-accepted truce; if the public table shows rejection/counteroffer or no acceptance, stop here.',
          'Confirm the audience publicly renders “Rozejm do tury N”; record N and current turn from the visible audience, then rerun this dry-run.',
        ],
        notYetAnInboxOffer: true,
      };
    }
    if (snapshot.formalStatus === 'wojna') return block('TRUCE_ACTION_NOT_PUBLICLY_AVAILABLE', { action10Count: snapshot.action10Count || 0, action10Enabled: snapshot.action10Enabled === true, lockText: snapshot.action10LockText || null });
    return block('PUBLIC_AI_WAR_OR_ACTIVE_TRUCE_REQUIRED', { formalStatus: snapshot.formalStatus || null, truceUntilTurn: snapshot.truceUntilTurn ?? null });
  }

  if (row.length !== 1) return block('PUBLIC_COUNTERPART_ROW_NOT_VISIBLE', { targetOwnerId: expected.counterpartOwnerId, rowCount: row.length });
  const target = row[0];
  if (!target.audienceButtonVisible || !target.audienceButtonEnabled) return block('PUBLIC_AUDIENCE_ENTRY_UNAVAILABLE', { ownerId: target.ownerId });
  if (!target.isWar) return block('PUBLIC_WAR_WITH_SELECTED_AI_REQUIRED', { ownerId: target.ownerId, label: target.label || null });
  return {
    key: KEY, verdict: 'PUBLIC_WAR_ENTRY_SEQUENCE_AVAILABLE',
    counterpartOwnerId: target.ownerId, counterpartLabel: target.label || null,
    hostEntrySequence: [
      `Open the visible public audience button data-oid="${target.ownerId}" for ${target.label || 'the verified AI counterpart'}.`,
      'Confirm the audience label and active human owner match the caller-supplied public setup roster.',
      'Then rerun this dry-run; only an enabled public action 10 may proceed to the truce proposal sequence.',
    ],
    notYetAnInboxOffer: true,
  };
}

async function observeExistingPage(existingPage, expected = {}) {
  if (!existingPage || typeof existingPage.evaluate !== 'function' || typeof existingPage.url !== 'function') return block('EXISTING_PUBLIC_PAGE_REQUIRED');
  const url = existingPage.url();
  if (!expected.pageUrl) return block('CALLER_EXPECTED_URL_REQUIRED');
  if (url !== expected.pageUrl) return block('PAGE_SUBSTITUTION', { expected: expected.pageUrl, actual: url });
  const snapshot = await existingPage.evaluate(() => {
    const visible = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const all = selector => [...document.querySelectorAll(selector)].filter(visible);
    const intAttr = (node, attr) => {
      const value = node?.getAttribute(attr);
      return value != null && /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : null;
    };
    const panels = all('.civ-diplo');
    const audiences = all('.civ-diplo-aud');
    const rows = panels.flatMap(panel => [...panel.querySelectorAll('.cd-row[data-owner]')].filter(visible).map(row => {
      const ownerId = intAttr(row, 'data-owner');
      const btn = [...row.querySelectorAll('.cd-aud-btn[data-oid]')].find(visible) || null;
      return {
        ownerId,
        label: row.querySelector('.cd-civ')?.textContent?.trim() || null,
        isWar: row.classList.contains('cd-war'),
        audienceButtonVisible: !!btn,
        audienceButtonEnabled: !!btn && !btn.disabled && intAttr(btn, 'data-oid') === ownerId,
      };
    }));
    const aud = audiences.length === 1 ? audiences[0] : null;
    const own = aud ? [...aud.querySelectorAll('.da-card.you[data-owner-id]')].filter(visible) : [];
    const box = aud ? [...aud.querySelectorAll('.civ-diplo-aud-box[data-current-turn]')].filter(visible) : [];
    const banners = aud ? [...aud.querySelectorAll('.da-banner')].filter(visible) : [];
    const bannerText = banners.map(b => b.textContent.trim()).join(' ');
    const truceMatch = bannerText.match(/rozejm\s+do\s+tury\s+(\d+)/i);
    const formalStatus = /stan:\s*wojna/i.test(bannerText) ? 'wojna'
      : /stan:\s*pok[oó]j/i.test(bannerText) ? 'pokoj' : null;
    const action10 = aud ? [...aud.querySelectorAll('button[data-aid="10"]')].filter(visible) : [];
    const inbox = aud ? [...aud.querySelectorAll('.da-negot-inbox[data-inbox-id]')].filter(visible).map(card => ({
      id: card.getAttribute('data-inbox-id'),
      openId: [...card.querySelectorAll('[data-inbox-open]')].find(visible)?.getAttribute('data-inbox-open') || null,
      visible: true,
    })) : [];
    return {
      url: location.href,
      audienceCount: audiences.length,
      rows,
      activeOwnerId: own.length === 1 ? intAttr(own[0], 'data-owner-id') : null,
      counterpartLabel: aud ? aud.querySelector('.da-card.them .da-civname')?.textContent?.trim() || null : null,
      currentTurn: box.length === 1 ? intAttr(box[0], 'data-current-turn') : null,
      formalStatus,
      truceUntilTurn: truceMatch ? Number(truceMatch[1]) : null,
      action10Count: action10.length,
      action10Enabled: action10.some(b => !b.disabled),
      action10LockText: action10.map(b => b.getAttribute('title')).filter(Boolean).join(' | ') || null,
      inbox,
    };
  });
  return decide({ ...snapshot, url }, expected);
}

module.exports = { KEY, decide, observeExistingPage };
