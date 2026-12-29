'use strict';
const assert = require('node:assert/strict');
const old = require('../G38-TASK05-OP-BUILDING-COMPLETION-01/building-completion.cjs');
const fixed = require('./queue-intent-identity.cjs');

// Reproduce the concrete false-success shapes from G39 EVAL events 8441-8442
// against the pinned G38 seq 8390 module before checking the replacement.
const before = { headings:['Ravenna'], ownedBuildings:[], queue:[{index:0,label:'Library'}] };
const originalBinding = old.bindBefore(before, {city:'Ravenna',building:'Granary',queueLabel:'Library',queueIndex:0});
assert.equal(originalBinding.building, 'Granary');
assert.equal(originalBinding.queueLabel, 'Library');

// The G38 contract admits a heading for Ravenna beside an unscoped queue row;
// there is no city id or template id on that row.
assert.equal(old.bindBefore({headings:['Ravenna','Florence'],ownedBuildings:[],queue:[{index:0,label:'Library'}]},
  {city:'Ravenna',building:'Library',queueLabel:'Library',queueIndex:0}).city, 'Ravenna');

// The previous success path accepts no queue/intent/leader readback once the
// building count and save-slot string match.
const oldSuccess = old.validateCompletion({bound:originalBinding},
  {headings:['Ravenna'],ownedBuildings:['Granary'],queue:[]},
  {headings:['Ravenna'],ownedBuildings:['Granary'],queue:[],saveSlot:'s'}, {saveSlot:'s'});
assert.equal(oldSuccess.verdict, 'PUBLIC_BUILDING_COMPLETION_AND_SAVE_REREAD_OBSERVED');

// Replacement blocks when evidence has no stable city/template/queue identity,
// saved intent, selected leader, produced-unit leader, or readback payload.
assert.throws(() => fixed.bindBefore(before, {cityId:'r',cityName:'Ravenna',templateId:'lib',templateName:'Library',queueId:'q',leaderId:'g',followGeneral:true,rallyGeneralId:'g'}), /city id/);
assert.throws(() => fixed.validateCompletion({taskKey:fixed.KEY,bound:{}}, {}, {}, {}), /public snapshot is incomplete/);
process.stdout.write(JSON.stringify({verdict:'REPRODUCED_8441_8442_GAPS_AND_REJECTED_BY_REPLACEMENT',
  baseline:'G38 seq8390 building-completion.cjs',
  reproductions:['no template id/name cross-binding','unscoped queue accepted beside target city heading','empty intent/leader readback accepted as success'],
  replacement:'blocks when structured identities are absent; fixed offline cases in queue-intent-identity.cjs'},null,2)+'\n');
