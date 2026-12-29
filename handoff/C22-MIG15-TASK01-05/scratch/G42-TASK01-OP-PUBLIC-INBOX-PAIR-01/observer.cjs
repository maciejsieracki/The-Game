'use strict';

// Read-only collection and classification of public rendered attributes.
// It deliberately does not resolve, click, dispatch, or write to the page.
function clean(value) { return String(value || '').replace(/\s+/g, ' ').trim(); }
function publicSnapshot(document) {
  const visible = el => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden';
  };
  const text = el => clean(el.innerText || el.textContent || '');
  const inbox = [...document.querySelectorAll('[data-inbox-id]')].filter(visible).map(el => ({
    id: el.getAttribute('data-inbox-id'), text: text(el),
    openIds: [...el.querySelectorAll('[data-inbox-open]')].map(b => b.getAttribute('data-inbox-open')),
    parentClass: el.parentElement?.className || '',
  }));
  const negotiations = [...document.querySelectorAll('.da-negot[data-negot-id]')].filter(visible).map(el => ({
    id: el.getAttribute('data-negot-id'), text: text(el),
    direction: el.classList.contains('incoming') ? 'incoming' : 'other',
    linked: el.getAttribute('data-negot-linked'),
  }));
  const bars = [...document.querySelectorAll('.da-negot-actionbar')].filter(visible).map(el => ({
    className: el.className, text: text(el),
    ids: [...el.attributes].filter(a => /(?:^|-)id$/i.test(a.name)).map(a => [a.name, a.value]),
    buttons: [...el.querySelectorAll('[data-negot-act]')].map(b => ({ action: b.getAttribute('data-negot-act'), text: text(b) })),
  }));
  const activePlayerLabels = [...document.querySelectorAll('.da-card.you .da-civname')].filter(visible).map(text);
  return { inbox, negotiations, actionBars: bars, activePlayerLabels };
}

function classify(snapshot) {
  const reasons = [];
  const unique = (rows, label) => {
    const ids = rows.map(r => r.id).filter(Boolean);
    if (ids.length !== rows.length || new Set(ids).size !== ids.length) reasons.push(`${label} IDs absent or duplicated`);
  };
  unique(snapshot.inbox, 'inbox'); unique(snapshot.negotiations, 'negotiation');
  if (!snapshot.inbox.length) reasons.push('no visible public inbox row');
  if (!snapshot.negotiations.length) reasons.push('no visible public negotiation row');
  if (snapshot.activePlayerLabels.length !== 1 || !snapshot.activePlayerLabels[0]) reasons.push('active-player public label absent or ambiguous');
  const pairs = [];
  for (const inbox of snapshot.inbox) for (const negotiation of snapshot.negotiations) {
    const idEqual = inbox.id === negotiation.id;
    const contentEqual = inbox.text === negotiation.text;
    const activePlayerLinked = false; // no row-level player key is present in the frozen public template
    pairs.push({ inboxId: inbox.id, negotiationId: negotiation.id, idEqual, contentEqual, activePlayerLinked });
  }
  const uniqueEqualPair = pairs.filter(p => p.idEqual).length === 1;
  if (!uniqueEqualPair) reasons.push('no unique exact inbox/negotiation ID pair');
  if (!pairs.some(p => p.idEqual && p.activePlayerLinked)) reasons.push('no explicit public active-player linkage for matching pair');
  if (snapshot.actionBars.length !== 1) reasons.push('package actionbar absent or ambiguous');
  if (snapshot.actionBars.some(b => b.ids.length === 0)) reasons.push('package actionbar has no explicit offer ID; scope is aggregate');
  return { verdict: reasons.length ? 'BLOCK' : 'OBSERVATION_ONLY', reasons, pairs,
    actionBarScope: snapshot.actionBars.map(b => ({ className: b.className, offerIds: b.ids, actions: b.buttons.map(x => x.action) })) };
}

module.exports = { publicSnapshot, classify, clean };
