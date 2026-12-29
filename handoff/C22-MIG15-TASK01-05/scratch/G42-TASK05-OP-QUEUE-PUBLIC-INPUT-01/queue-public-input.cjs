'use strict';

// Public-DOM-only diagnostic for the frozen v102 recruitment template.
// It deliberately does not read page globals, game state, storage, or framework internals.
const TASK_KEY = 'C22/MIG15/TASK05/G42/OP/QUEUE-PUBLIC-INPUT/01';

function attr(node, name) {
  return node && typeof node.getAttribute === 'function' ? node.getAttribute(name) : null;
}

function visible(node) {
  if (!node) return false;
  if (typeof node.isConnected === 'boolean' && !node.isConnected) return false;
  if (node.hidden === true || attr(node, 'aria-hidden') === 'true') return false;
  if (node.disabled === true) return false;
  if (node.style && (node.style.display === 'none' || node.style.visibility === 'hidden')) return false;
  return true;
}

function text(node) {
  return String(node && (node.innerText || node.textContent) || '').replace(/\s+/g, ' ').trim();
}

function all(node, selector) {
  return node && typeof node.querySelectorAll === 'function' ? Array.from(node.querySelectorAll(selector)) : [];
}

function extractPublicInput(documentLike) {
  const blockers = [];
  const roots = all(documentLike, '[data-erp-root]').filter(visible);
  if (roots.length !== 1) blockers.push(`expected one visible [data-erp-root], found ${roots.length}`);
  const root = roots.length === 1 ? roots[0] : null;

  const buttons = root ? all(root, '[data-erp="gen"]') : [];
  const generalIds = buttons.map(button => attr(button, 'data-gen'));
  if (generalIds.some(id => typeof id !== 'string' || id.trim() === '')) blockers.push('leader button is missing public data-gen ID');
  if (new Set(generalIds).size !== generalIds.length) blockers.push('duplicate public data-gen IDs');
  const pressed = buttons.filter(button => attr(button, 'aria-pressed') === 'true');
  if (pressed.length !== 1) blockers.push(`expected one selected leader in public aria-pressed state, found ${pressed.length}`);
  const selectedGeneralId = pressed.length === 1 ? attr(pressed[0], 'data-gen') : null;
  if (typeof selectedGeneralId !== 'string' || selectedGeneralId.trim() === '') blockers.push('selected leader ID is missing');

  const drafts = [];
  const unitRows = root ? all(root, '[data-unit]') : [];
  const unitIds = unitRows.map(row => attr(row, 'data-unit'));
  if (unitIds.some(id => typeof id !== 'string' || id.trim() === '')) blockers.push('recruitment row is missing public data-unit ID');
  if (new Set(unitIds).size !== unitIds.length) blockers.push('duplicate public data-unit IDs');
  for (const row of unitRows) {
    const id = attr(row, 'data-unit');
    const input = all(row, '[data-erp="qty"]')[0];
    const raw = input && (input.value != null ? input.value : attr(input, 'value'));
    const quantity = Number(raw);
    if (!id || !input || !Number.isSafeInteger(quantity) || quantity < 0) {
      blockers.push(`invalid public draft quantity or unit ID for row ${String(id)}`);
      continue;
    }
    drafts.push({ unitTypeId: id, quantity, source: 'visible recruitment basket draft; not a queued-order ID' });
  }

  // The actual city queue template exposes a positional data-recruit-idx and visible
  // label/cost. It does not expose a stable order ID or either persisted intent field.
  const queueRows = all(documentLike, '[data-recruit-idx]').filter(visible);
  const visibleQueue = queueRows.map(row => ({
    position: attr(row, 'data-recruit-idx'),
    label: text(row),
    orderId: attr(row, 'data-order-id'),
    followGeneral: attr(row, 'data-follow-general'),
    rallyGeneralId: attr(row, 'data-rally-general-id'),
  }));
  if (queueRows.length === 0) blockers.push('no visible city recruitment queue entries to inspect');
  for (const [index, row] of visibleQueue.entries()) {
    if (!row.position || !/^\d+$/.test(row.position)) blockers.push(`queue entry ${index} has no public positional index`);
    if (!row.orderId) blockers.push(`queue entry ${index} has no public stable order ID`);
    if (row.followGeneral !== 'true' && row.followGeneral !== 'false') blockers.push(`queue entry ${index} has no public followGeneral intent`);
    if (!row.rallyGeneralId) blockers.push(`queue entry ${index} has no public rallyGeneralId intent`);
  }

  return {
    taskKey: TASK_KEY,
    status: blockers.length ? 'BLOCK' : 'PUBLIC_INPUT_READY',
    selectedGeneralId,
    draftOrders: drafts,
    visibleQueue,
    blockers: [...new Set(blockers)],
    access: 'public DOM attributes and text only; no page globals or storage',
  };
}

function browserSnippet() {
  return `(() => {\nconst TASK_KEY = ${JSON.stringify(TASK_KEY)};\n${attr.toString()}\n${visible.toString()}\n${text.toString()}\n${all.toString()}\nconst extractPublicInput = ${extractPublicInput.toString()};\nreturn extractPublicInput(document);\n})()`;
}

module.exports = { TASK_KEY, extractPublicInput, browserSnippet };

if (require.main === module) {
  if (process.argv.includes('--browser-snippet')) {
    process.stdout.write(browserSnippet() + '\n');
  } else {
    process.stderr.write('Use --browser-snippet in the approved host browser console after loading the pinned build.\n');
    process.exitCode = 2;
  }
}
