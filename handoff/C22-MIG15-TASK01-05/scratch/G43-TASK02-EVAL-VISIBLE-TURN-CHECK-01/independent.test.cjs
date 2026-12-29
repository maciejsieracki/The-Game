'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const target = path.resolve(__dirname, '../G43-TASK02-DEFENSE-VISIBLE-TURN-01/existing-page.cjs');
const wrapper = require(target);
const source = fs.readFileSync(target, 'utf8');
class Loc {
  constructor(node, tracker) { this.node = node; this.tracker = tracker; }
  async count() { return this.node.length; }
  nth(i) { return new Loc([this.node[i]], this.tracker); }
  async isVisible() { return this.node[0]?.visible === true; }
  async evaluate(fn) { const n = this.node[0] || {}; return fn({ tagName:n.tagName||'DIV', getAttribute:k=>k==='role'?(n.role||null):null, closest:s=>s==='button'&&n.inButton?{}:null, innerText:n.text||'', getBoundingClientRect:()=>({width:n.visible?160:0,height:n.visible?20:0}) }); }
}
function page(nodes) { const tracker={selector:null}; return {tracker, locator(s){tracker.selector=s; return new Loc(nodes,tracker);} }; }
(async()=>{
  const p=page([{tagName:'DIV',text:'Tura 23 · 1200 p.n.e.',visible:true}]);
  const result=await wrapper.readVisibleTurnLabel(p);
  assert.equal(p.tracker.selector,'.civ-bottom-bar > .et-turn-lbl:visible');
  assert.equal(result.ok,true); assert.equal(result.turnNumber,23); assert.equal(result.interactive,false);
  const cases=[
    [[], 'TURN_LABEL_NOT_VISIBLE'],
    [[{tagName:'DIV',text:'Tura 23',visible:false}], 'TURN_LABEL_NOT_VISIBLE'],
    [[{tagName:'DIV',text:'Tura 23',visible:true},{tagName:'DIV',text:'Tura 24',visible:true}], 'TURN_LABEL_AMBIGUOUS'],
    [[{tagName:'BUTTON',text:'Tura 23',visible:true}], 'TURN_LABEL_INTERACTIVE_OR_WRONG_NODE'],
    [[{tagName:'DIV',text:'Tura 23',visible:true,inButton:true}], 'TURN_LABEL_INTERACTIVE_OR_WRONG_NODE'],
    [[{tagName:'DIV',text:'End turn',visible:true}], 'TURN_LABEL_TEXT_INVALID'],
  ];
  for(const [nodes,reason] of cases){const q=page(nodes);const r=await wrapper.readVisibleTurnLabel(q);assert.equal(r.reason,reason);assert.equal(q.tracker.selector,'.civ-bottom-bar > .et-turn-lbl:visible');}
  for(const s of ['canvas','button[data-act="end"]','[data-act="send"]','[data-act="commit"]','.ihd-new-submit']) assert.equal(wrapper.forbiddenActionTarget(s),true,s);
  assert.equal(wrapper.forbiddenActionTarget('button[data-act="interhuman"]'),false);
  assert.match(source,/proof\.fullMapCanvasCount === 1 && proof\.mapUncovered && proof\.turnValid/);
  assert.match(source,/report\.lastObservedPhase\?\.phase === 'WORLD_GENERATION_WAIT' \? 'WORLD_GENERATION_TIMEOUT' : 'WORLD_READINESS_TIMEOUT'/);
  process.stdout.write(JSON.stringify({result:'PASS_INDEPENDENT_VISIBLE_TURN_CHECK',selector:p.tracker.selector,positiveTurn:result.turnNumber,negativeCases:cases.length,forbiddenActionSelectors:5,mapUncoveredGate:true,priorNoActionGates:true,fixtureOnly:true},null,2)+'\n');
})().catch(e=>{process.stderr.write(String(e.stack||e)+'\n');process.exitCode=1;});

