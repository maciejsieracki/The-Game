'use strict';
const assert = require('node:assert/strict');
const fixed = require('./queue-head-intent.cjs');
const source = require('../G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/queue-intent-identity.cjs');
const x = source.fixture();
const bound = x.before.bound;
const snapshot = {
  city: { id: bound.cityId, name: bound.cityName },
  templates: [{ id: bound.templateId, name: bound.templateName }],
  selectedLeader: { id: bound.leaderId, name: bound.leaderName },
  queue: bound.beforeQueue,
};
const expected = {
  cityId: bound.cityId, cityName: bound.cityName,
  templateId: bound.templateId, templateName: bound.templateName,
  queueId: bound.queueId, leaderId: bound.leaderId,
  followGeneral: true, rallyGeneralId: bound.leaderId,
};
assert.doesNotThrow(() => fixed.bindBefore(snapshot, expected));
assert.throws(() => fixed.bindBefore({ ...snapshot, queue: [{ ...bound.beforeQueue[0], followGeneral: false }, ...bound.beforeQueue.slice(1)] }, expected), /head queue intent differs/);
assert.throws(() => fixed.bindBefore({ ...snapshot, queue: [{ ...bound.beforeQueue[0], rallyGeneralId: 'other-leader' }, ...bound.beforeQueue.slice(1)] }, expected), /head queue intent differs/);
const changedAfterProduction = { ...x.after, queue: [{ ...x.after.queue[0], followGeneral: false }] };
assert.throws(() => fixed.validateCompletion({ ...x.before, taskKey: fixed.KEY }, changedAfterProduction, x.after, x.expectedSave), /queue identity or saved recruitment intent changed/);
const changedAfterReadback = { ...x.after, queue: [{ ...x.after.queue[0], rallyGeneralId: 'other-leader' }] };
assert.throws(() => fixed.validateCompletion({ ...x.before, taskKey: fixed.KEY }, x.after, changedAfterReadback, x.expectedSave), /queue identity or saved recruitment intent changed/);
console.log('PASS: seq8511 fixture head followGeneral/rallyGeneralId are checked before binding; changed post-production and readback queue intents rejected');
