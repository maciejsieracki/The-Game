'use strict';
const assert=require('node:assert/strict');
const {locateExactlyOne,exactTextButton,norm}=require('./entry.cjs');

class FakeLocator {
  constructor(state,items) { this.state=state; this.items=items; }
  async count() { this.state.ticks++; return this.items.length; }
  nth(i) { return new FakeLocator(this.state,[this.items[i]]); }
  async isVisible() { return !!this.items[0]?.visible; }
  async isDisabled() { return !!this.items[0]?.disabled; }
  async innerText() { return this.items[0]?.text || ''; }
  async click() { this.state.clicks++; }
}
function fakePage(schedule) {
  const state={ticks:0,clicks:0};
  return {state, locator(selector) { const items=schedule(state,selector); return new FakeLocator(state,items); }, async waitForTimeout() {} };
}

(async()=>{
  const delayed=fakePage((s,selector)=>selector==='button:visible' ? (s.ticks>=4?[{text:'Rozpocznij grę',visible:true}]:[]) : []);
  const ready=await locateExactlyOne(delayed,'delayed','button',{timeoutMs:200});
  await ready.click(); assert.equal(delayed.state.clicks,1,'delayed unique control gets one click');

  const duplicate=fakePage((s,selector)=>selector==='button:visible' ? [{text:'A',visible:true},{text:'A',visible:true}] : []);
  await assert.rejects(()=>locateExactlyOne(duplicate,'duplicate','button',{timeoutMs:200}),/expected exactly one match/);
  assert.equal(duplicate.state.clicks,0,'duplicate controls are refused before click');

  const duplicateText=fakePage((s,selector)=>selector==='button' ? [{text:'Dodaj drugiego gracza',visible:true},{text:'Dodaj drugiego gracza',visible:true}] : []);
  await assert.rejects(()=>exactTextButton(duplicateText,'duplicate-label','Dodaj drugiego gracza',{timeoutMs:100,required:true}),/ambiguous exact text/);
  assert.equal(duplicateText.state.clicks,0,'duplicate label controls are refused before click');

  assert.equal(norm('Rozpocznij grę'),'rozpocznijgre');
  assert.ok(norm('ROZPOCZNIJ GRÄ').startsWith('rozpocznijgr'));
  process.stdout.write(JSON.stringify({result:'PASS_OFFLINE_HELPER_CASES',cases:['delayed-render-single-control','duplicate-control-refused','duplicate-normalized-label-refused','locale-normalization'],chromeLaunched:false,productTouched:false,sendClicked:false})+'\n');
})().catch(e=>{process.stderr.write(String(e.stack||e)+'\n');process.exitCode=1;});
