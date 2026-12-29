'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const cp = require('node:child_process');
const path = require('node:path');
const opPath = path.resolve('scratch/G38-TASK05-OP-BUILDING-COMPLETION-01/building-completion.cjs');
const opSource = fs.readFileSync(opPath, 'utf8');
const op = require(opPath);
const show = p => cp.execFileSync('git', ['-C', 'The-Game', 'show', `cfbe3ae0:${p}`], {encoding:'utf8', maxBuffer: 8*1024*1024});
const buildings = JSON.parse(show('gra/data/buildings.json'));
const production = show('gra/src/game/production.ts');
const cityPanel = show('gra/src/ui/cityPanel.ts');
const general = show('gra/src/game/recruit-general.ts');

assert.ok(buildings.length > 10, 'frozen data must contain real building templates');
const template = buildings.find(b => b.id && b.nazwa);
assert.ok(template, 'real template must expose stable id and display name');

// Real template evidence: the exact template maps through production item construction.
assert.match(production, /export function buildingProductionItem\(/);
assert.match(production, /kind:\s*'budynek'/);
assert.match(production, /nazwa:\s*b\.nazwa/);
assert.match(cityPanel, /buildingProductionItem\(/);

// G38 binds row index + display label, but never binds the row to `spec.building`
// or a stable building id. A real queue row for one template can therefore be
// supplied with a different expected template name and the helper still binds.
const other = buildings.find(b => b.id !== template.id && b.nazwa !== template.nazwa);
assert.ok(other, 'second real building template required');
const before = {headings:['Ravenna'], ownedBuildings:[], queue:[{index:0,label:template.nazwa}]};
const wrongTemplateBinding = op.bindBefore(before, {city:'Ravenna', building:other.nazwa, queueLabel:template.nazwa, queueIndex:0});
assert.equal(wrongTemplateBinding.building, other.nazwa);
assert.notEqual(wrongTemplateBinding.queueLabel, wrongTemplateBinding.building);

// G38 tests wrong-city heading absence, but not a queue row from another city
// while the expected city heading is also visible. The snapshot has no cityId
// or panel-root association on queue rows.
const mixedCities = {headings:['Ravenna','Florence'], ownedBuildings:[], queue:[{index:0,label:template.nazwa}]};
const crossCityAccepted = op.bindBefore(mixedCities, {city:'Ravenna', building:template.nazwa, queueLabel:template.nazwa, queueIndex:0});
assert.equal(crossCityAccepted.city, 'Ravenna');

// Cancellation is correctly rejected when queue disappearance has no building delta.
const bound = op.bindBefore(before, {city:'Ravenna', building:template.nazwa, queueLabel:template.nazwa, queueIndex:0});
assert.throws(() => op.validateCompletion({bound}, {headings:['Ravenna'],ownedBuildings:[],queue:[]}, {headings:['Ravenna'],ownedBuildings:[],queue:[],saveSlot:'s'}, {saveSlot:'s'}), /does not show a new/);

// The artifact validates only a building-count increase and exact save-slot string.
// It does not snapshot or compare the saved queue, queue intent, or selected leader.
const acceptsNoQueueReadback = op.validateCompletion(
  {bound},
  {headings:['Ravenna'],ownedBuildings:[template.nazwa],queue:[]},
  {headings:['Ravenna'],ownedBuildings:[template.nazwa],queue:[],saveSlot:'s'},
  {saveSlot:'s'}
);
assert.equal(acceptsNoQueueReadback.verdict, 'PUBLIC_BUILDING_COMPLETION_AND_SAVE_REREAD_OBSERVED');
assert.doesNotMatch(opSource, /followGeneral|rallyGeneralId|selectedGeneral|queueIntents/);
assert.match(production, /followGeneral\?: boolean/);
assert.match(production, /rallyGeneralId\?: string/);
assert.match(general, /function pickRallyGeneral/);

const result = {
  verdict:'FAIL',
  scope:'independent offline qualification of G38 seq 8390 against frozen source cfbe3ae0',
  checks:[
    {id:'real-building-template',status:'PASS',evidence:`${template.id} -> ${template.nazwa}; production builder emits kind budynek and template name`},
    {id:'template-to-queue-row-identity',status:'FAIL',evidence:`bindBefore accepts queue label ${template.nazwa} while expected building is ${other.nazwa}; no kind/id/name cross-check`},
    {id:'wrong-city-isolation',status:'FAIL',evidence:'queue rows have no city identity in captured state; target heading can coexist with an unscoped row from another city'},
    {id:'cancellation-negative',status:'PASS',evidence:'queue disappearance without building count increase throws'},
    {id:'queue-intent-and-leader-readback',status:'FAIL',evidence:'G38 result shape captures no production queue, followGeneral, rallyGeneralId, or selected/actual leader; it can return success when queue readback is empty'},
  ],
  limits:['offline static/function checks only','no Chrome, game runtime, save file, or host DOM execution','no claim about runtime behavior on a human game session'],
};
process.stdout.write(JSON.stringify(result,null,2)+'\n');