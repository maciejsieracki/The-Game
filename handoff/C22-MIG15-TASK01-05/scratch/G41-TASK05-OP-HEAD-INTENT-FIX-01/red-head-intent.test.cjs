'use strict';
const assert = require('node:assert/strict');
const op = require('./queue-head-intent.cjs');
const expected = {cityId:'city-a',cityName:'Ravenna',templateId:'stolarnia',templateName:'Stolarnia',queueId:'q1',leaderId:'leader-a',followGeneral:true,rallyGeneralId:'leader-a'};
const head = {queueId:'q1',index:0,kind:'budynek',templateId:'stolarnia',templateName:'Stolarnia',followGeneral:false,rallyGeneralId:'leader-b'};
const snapshot = {city:{id:'city-a',name:'Ravenna'},templates:[{id:'stolarnia',name:'Stolarnia'}],selectedLeader:{id:'leader-a',name:'Leader A'},queue:[head]};
assert.throws(() => op.bindBefore(snapshot, expected), /head queue intent/i, 'queue head with mismatched followGeneral and rallyGeneralId must be rejected before it is removed from comparison');
console.log('RED_TEST_PASS: mismatched queue-head intent rejected');