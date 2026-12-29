'use strict';

// Read-only observer for a caller-supplied, already-open game page.
// It never navigates, clicks, saves, closes a page, or reads application globals.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK05/G43/OP/SEQUENTIAL-STACK-OBSERVATION/01';
const FROZEN_TREE = 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
const BUILD = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02');
const BUILD_PINS = [
  ['index.html', 21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  ['audio-pack-1.js', 39803262, '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
  ['audio-pack-2.js', 39999512, '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
  ['audio-pack-3.js', 11556324, '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
];

function block(message) { throw new Error(`BLOCK: ${message}`); }
function text(el) { return (el?.innerText || el?.textContent || '').replace(/\s+/g, ' ').trim(); }
function all(doc, selector) { return Array.from(doc.querySelectorAll(selector)); }

function readSnapshotInPage() {
  const roots = Array.from(document.querySelectorAll('.civ-army-stack'));
  if (roots.length !== 1) throw new Error(`BLOCK: expected exactly one stack HUD root, found ${roots.length}`);
  const root = roots[0];
  const rootStyle = window.getComputedStyle(root), rootRect = root.getBoundingClientRect();
  if (!root.isConnected || !root.getClientRects().length || rootStyle.display === 'none' || rootStyle.visibility === 'hidden' || Number(rootStyle.opacity) === 0 || rootRect.width <= 0 || rootRect.height <= 0) throw new Error('BLOCK: selected stack HUD is not visibly present');

  const titleNodes = Array.from(root.querySelectorAll('.ash-title'));
  const title = titleNodes.length === 1 ? (titleNodes[0].innerText || titleNodes[0].textContent || '').replace(/\s+/g, ' ').trim() : '';
  const locationMatch = /^Armia\s*[·-]\s*(.+)$/.exec(title);
  if (!locationMatch) throw new Error('BLOCK: stack position is not uniquely visible in the stack title');
  const hex = locationMatch[1].trim();

  const cardNodes = Array.from(root.querySelectorAll('.ash-cards > .ash-card[data-unit]'));
  if (!cardNodes.length) throw new Error('BLOCK: stack has no visible unit membership cards');
  const cards = cardNodes.map((card, index) => {
    const id = (card.getAttribute('data-unit') || '').trim();
    if (!id) throw new Error(`BLOCK: stack card ${index + 1} has no unit identity`);
    const commander = card.getAttribute('data-commander') === 'true';
    let name;
    let commanderTitle = null;
    if (commander) {
      const roleNodes = Array.from(card.querySelectorAll('.ash-card-role'));
      const typeNodes = Array.from(card.querySelectorAll('.ash-card-commander-type'));
      commanderTitle = roleNodes.length === 1 ? (roleNodes[0].innerText || roleNodes[0].textContent || '').trim() : '';
      name = typeNodes.length === 1 ? (typeNodes[0].innerText || typeNodes[0].textContent || '').trim() : '';
      const aria = (card.getAttribute('aria-label') || '').trim();
      const titleAttr = (card.getAttribute('title') || '').trim();
      const expected = `${commanderTitle} — ${name}`;
      if (!['Wódz', 'Generał'].includes(commanderTitle) || !name || aria !== expected || titleAttr !== expected) {
        throw new Error(`BLOCK: commander identity/role evidence is incomplete for unit ${id}`);
      }
    } else {
      const nameNodes = Array.from(card.querySelectorAll('.ash-card-name'));
      name = nameNodes.length === 1 ? (nameNodes[0].innerText || nameNodes[0].textContent || '').trim() : '';
      if (!name) throw new Error(`BLOCK: visible composition label is missing for unit ${id}`);
    }
    return { order: index + 1, id, name, commanderTitle };
  });
  if (new Set(cards.map(c => c.id)).size !== cards.length) throw new Error('BLOCK: duplicate unit identities in stack membership');

  const metaNodes = Array.from(root.querySelectorAll('.ash-meta'));
  const countMatch = metaNodes.length === 1 && /^\s*(\d+)\b[\s\S]*\bna\s+heksie\b/i.exec((metaNodes[0].innerText || metaNodes[0].textContent || '').replace(/\s+/g, ' '));
  if (!countMatch || Number(countMatch[1]) !== cards.length) throw new Error('BLOCK: visible stack count does not prove complete card membership');

  const turnNodes = Array.from(document.querySelectorAll('.et-turn-lbl')).filter(el => {
    const style = window.getComputedStyle(el), rect = el.getBoundingClientRect();
    return el.isConnected && el.getClientRects().length && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) !== 0 && rect.width > 0 && rect.height > 0;
  });
  if (turnNodes.length !== 1) throw new Error(`BLOCK: expected one visible turn label, found ${turnNodes.length}`);
  const turn = (turnNodes[0].innerText || turnNodes[0].textContent || '').replace(/\s+/g, ' ').trim();
  if (!/^Tura\s+\d+(?:\s*[·-].*)?$/.test(turn)) throw new Error('BLOCK: turn identity is not a recognized visible turn label');
  return { turn, hex, count: cards.length, cards };
}

function fingerprint(snapshot) {
  return JSON.stringify({ turn: snapshot.turn, hex: snapshot.hex, count: snapshot.count,
    cards: snapshot.cards.map(c => ({ order: c.order, id: c.id, name: c.name, commanderTitle: c.commanderTitle })) });
}

async function observeSequentialStack(page) {
  if (!page || typeof page.evaluate !== 'function') block('a caller-supplied live Page is required');
  const reads = [];
  for (const phase of ['control-before', 'read-one', 'read-two', 'control-after']) {
    const at = new Date().toISOString();
    let snapshot;
    try { snapshot = await page.evaluate(readSnapshotInPage); }
    catch (error) { block(`${phase} read lacked usable visible evidence: ${String(error?.message || error)}`); }
    reads.push({ phase, at, snapshot });
  }
  const baseline = fingerprint(reads[0].snapshot);
  for (const sample of reads.slice(1)) {
    if (fingerprint(sample.snapshot) !== baseline) block(`stack or turn changed at ${sample.phase}; no stable same-turn observation`);
  }
  return {
    taskKey: TASK_KEY,
    status: 'OBSERVED_STABLE',
    method: 'four sequential visible-DOM reads on caller-supplied page; no page actions',
    reads,
    verified: { sameTurn: true, samePosition: true, compositionAndOrderStable: true,
      commanderIdentityAndOrderStable: true, membershipCountMatchesCards: true },
  };
}

function verifyBuild() {
  return BUILD_PINS.map(([name, bytes, expectedHash]) => {
    const file = path.join(BUILD, name);
    if (!fs.existsSync(file)) block(`missing frozen build file ${name}`);
    const data = fs.readFileSync(file);
    const sha256 = crypto.createHash('sha256').update(data).digest('hex');
    if (data.length !== bytes || sha256 !== expectedHash) block(`frozen build pin mismatch for ${name}`);
    return { name, bytes, sha256 };
  });
}

module.exports = { TASK_KEY, FROZEN_TREE, observeSequentialStack, readSnapshotInPage, fingerprint, verifyBuild };

if (require.main === module) {
  if (process.argv[2] === '--build-check') {
    try { process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, frozenTree: FROZEN_TREE, build: verifyBuild() }, null, 2) + '\n'); }
    catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 2; }
  } else {
    process.stderr.write('This module only accepts a caller-supplied Page via observeSequentialStack(page). See README.md.\n');
    process.exitCode = 2;
  }
}
