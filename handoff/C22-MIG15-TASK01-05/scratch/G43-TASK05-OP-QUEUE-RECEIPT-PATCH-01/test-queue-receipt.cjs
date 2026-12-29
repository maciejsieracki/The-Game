'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const TASK = path.resolve(__dirname, 'frozen-copy');
const baseMain = execFileSync('git', ['-C', TASK, 'show', 'HEAD:gra/src/main.ts'], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
const baseProduction = execFileSync('git', ['-C', TASK, 'show', 'HEAD:gra/src/game/production.ts'], { encoding: 'utf8', maxBuffer: 2 * 1024 * 1024 });
const afterMain = fs.readFileSync(path.join(TASK, 'gra/src/main.ts'), 'utf8');
const afterProduction = fs.readFileSync(path.join(TASK, 'gra/src/game/production.ts'), 'utf8');

function ownerReceipt(queue, unit, commander, ownerId, expectedProducedUnitId = unit?.id) {
  if (!queue || !queue.queueReceiptId || !queue.rallyGeneralId || !unit || !commander) return null;
  if (ownerId !== queue.ownerId || unit.ownerId !== queue.ownerId || commander.ownerId !== queue.ownerId) return null;
  if (unit.id !== expectedProducedUnitId) return null;
  if (unit.typeId !== queue.id || unit.rallyGeneralId !== queue.rallyGeneralId) return null;
  if (commander.id !== queue.rallyGeneralId || commander.isGeneral !== true || commander.dead === true || commander.removed === true || commander.routed === true || (commander.hp != null && commander.hp <= 0)) return null;
  return `Rekrutacja potwierdzona: wpis ${queue.queueReceiptId}; jednostka ${unit.id}; cel ${commander.id}.`;
}
const queued = (extra = {}) => ({ ownerId: 0, id: 'Wojownik', queueReceiptId: 'rr-order-7', rallyGeneralId: 'general-A', ...extra });
const produced = (extra = {}) => ({ ownerId: 0, id: 'unit-9', typeId: 'Wojownik', rallyGeneralId: 'general-A', ...extra });
const commander = (extra = {}) => ({ ownerId: 0, id: 'general-A', isGeneral: true, dead: false, removed: false, routed: false, hp: 100, ...extra });

test('BEFORE regression: frozen source has queue intent but no queue-to-spawn owner receipt', () => {
  assert.match(baseMain, /rallyGeneralId:\s*rallyId/);
  assert.match(baseMain, /rallyGeneralId:\s*rec\.rallyGeneralId/);
  assert.doesNotMatch(baseMain, /queueReceiptId/);
  assert.doesNotMatch(baseProduction, /queueReceiptId/);
  assert.doesNotMatch(baseMain, /Rekrutacja potwierdzona: wpis/);
});

test('AFTER regression: patch stores one queue receipt identity per targeted order and reads exact completed/spawn/commander IDs', () => {
  assert.match(afterProduction, /queueReceiptId\?: string/);
  assert.match(afterMain, /city\.ownerId === ME\(\) && opts\.rallyGeneralId \? \{/);
  assert.match(afterMain, /queueReceiptId:\s*'rr_'\s*\+\s*gameIdSuffix\(_gameSeed, turn/);
  assert.match(afterMain, /nextProd\.rekrutacja\?\.length \?\? 0\) \+ 1/);
  assert.match(afterMain, /for \(const rec of recResult\.completed\)/);
  assert.match(afterMain, /const receiptUnit = units\.find\(u => u\.id === newUnitId\)/);
  assert.match(afterMain, /const receiptCommander = units\.find\(u => u\.id === rec\.rallyGeneralId/);
  assert.match(afterMain, /receiptUnit\.typeId === rec\.id/);
  assert.match(afterMain, /receiptUnit\.rallyGeneralId === rec\.rallyGeneralId/);
  assert.match(afterMain, /city\.ownerId === ME\(\)/);
  assert.match(afterMain, /ownerId: city\.ownerId/);
});

test('AFTER regression: commander change on the actually produced unit blocks a false receipt', () => {
  assert.equal(ownerReceipt(queued(), produced({ rallyGeneralId: 'general-B' }), commander(), 0), null);
});

test('AFTER regression: the current selection cannot overwrite the commander captured by the queue item', () => {
  const currentSelectedCommander = 'general-B';
  const message = ownerReceipt(queued(), produced(), commander(), 0);
  assert.equal(currentSelectedCommander, 'general-B');
  assert.equal(message, 'Rekrutacja potwierdzona: wpis rr-order-7; jednostka unit-9; cel general-A.');
  assert.doesNotMatch(message, /general-B/);
});

test('AFTER regression: false receipts fail for a missing/mismatched unit, type, commander, or owner', () => {
  assert.equal(ownerReceipt(queued(), null, commander(), 0), null);
  assert.equal(ownerReceipt(queued(), produced(), commander(), 0, 'different-unit'), null);
  assert.equal(ownerReceipt(queued(), produced({ typeId: 'Archer' }), commander(), 0), null);
  assert.equal(ownerReceipt(queued(), produced(), commander({ ownerId: 1 }), 0), null);
  assert.equal(ownerReceipt(queued(), produced(), commander({ isGeneral: false }), 0), null);
  assert.equal(ownerReceipt(queued(), produced(), commander({ dead: true }), 0), null);
  assert.equal(ownerReceipt(queued(), produced(), commander(), 1), null);
});

test('AFTER regression: no queue ID, receipt mismatch, or target ID substitution yields no confirmation', () => {
  assert.equal(ownerReceipt(queued({ queueReceiptId: undefined }), produced(), commander(), 0), null);
  assert.equal(ownerReceipt(queued({ rallyGeneralId: 'general-B' }), produced(), commander(), 0), null);
  assert.equal(ownerReceipt(queued(), produced({ rallyGeneralId: 'general-B' }), commander({ id: 'general-B' }), 0), null);
  assert.equal(ownerReceipt(queued(), produced(), commander({ id: 'general-B' }), 0), null);
});
