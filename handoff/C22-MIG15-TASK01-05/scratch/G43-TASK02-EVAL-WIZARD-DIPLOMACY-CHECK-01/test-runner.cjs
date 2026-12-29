'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const Module = require('node:module');
const opDir = path.resolve(__dirname, '../G43-TASK02-OP-WIZARD-TO-DIPLOMACY-01');
const wrapper = require(path.join(opDir, 'existing-page.cjs'));
function pin(file,size,sha){const b=fs.readFileSync(file);assert.equal(b.length,size,`${file} bytes`);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),sha,`${file} SHA-256`);return b;}
function git(args){return cp.execFileSync('git',args,{cwd:path.resolve(__dirname,'../../The-Game'),maxBuffer:8*1024*1024,encoding:'utf8'}).trim();}
async function main(){
  const artifacts=[
    ['existing-page.cjs',19624,'4c95181416090615b828c6b0cb5e00fc8a693b89b228c54c414f8174e8d81008'],
    ['existing-page.test.cjs',11250,'74b065a940b4b7c98749ad7e0b9bc98ee1cb02cf8ffc6095c9963aa872df57b6'],
    ['input-pins.json',1399,'00267b6ceac792dfa9b6ded45664b3f7d6a2183747579e32dcc2d0995e45519e'],
    ['README.md',3070,'e5686093cde8d05dc15f9766fe599b116ca757d1663810187deea0dc57a8e6cf'],
    ['RESULT.md',2468,'01e378eb47482aa563219bed5e72ed70b3ceef335ee4c83c5661fa89084852ac'],
    ['source-verification.json',1417,'6e68eee63bce26d5a99fdad3adefd41b4790b0e7e1000de3a1990cf14f9f32e4'],
    ['verify-frozen-source.cjs',1693,'aa54234124b834ccb7b0ed65dbbab22a1c595484d397d4f8a03fe5adf0677eb9'],
    ['artifact-pins.json',1093,'c68b344477627606eec18e9f2a7ce592d035c475ebf2a2360b813056dd4c898a'],
  ];
  for(const [name,size,hash] of artifacts) pin(path.join(opDir,name),size,hash);
  const pins=JSON.parse(fs.readFileSync(path.join(opDir,'input-pins.json'),'utf8'));
  const tree=pins.frozenTree;
  assert.equal(git(['rev-parse','HEAD']),'0168941e3d084207402bd8fc4c21457764b3f703','local source repo identity');
  assert.equal(git(['cat-file','-t',tree]),'tree','frozen source tree exists');
  for(const source of pins.sources){
    assert.equal(git(['rev-parse',`${tree}:${source.path}`]),source.blob,`${source.path} frozen blob id`);
    const raw=cp.execFileSync('git',['cat-file','blob',source.blob],{cwd:path.resolve(__dirname,'../../The-Game'),maxBuffer:8*1024*1024});
    assert.equal(raw.length,source.bytes,`${source.path} raw blob bytes`);
    assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),source.sha256,`${source.path} raw blob SHA-256`);
  }
  assert.equal(pins.priorInputPinCaveat.matches,false,'known earlier main.ts hash mismatch remains explicit');

  const opTest=cp.execFileSync(process.execPath,[path.join(opDir,'existing-page.test.cjs')],{cwd:path.resolve(__dirname,'../..'),encoding:'utf8',timeout:15000});
  const opSummary=JSON.parse(opTest);
  assert.equal(opSummary.result,'PASS_OFFLINE_EXISTING_PAGE_WRAPPER_TESTS');
  assert.equal(opSummary.browserLaunched,false);assert.equal(opSummary.hostUsed,false);

  // Reuse only the exact pinned fixture definitions in memory; do not run or edit the OP test file.
  const fixtureText=fs.readFileSync(path.join(opDir,'existing-page.test.cjs'),'utf8');
  const boundary=fixtureText.indexOf('(async () => {'); assert.ok(boundary>0,'OP fake-page fixture boundary');
  const fixtureModule=new Module(path.join(opDir,'existing-page.test.cjs'),module);
  fixtureModule.filename=path.join(opDir,'existing-page.test.cjs');fixtureModule.paths=Module._nodeModulePaths(opDir);
  fixtureModule._compile(fixtureText.slice(0,boundary)+'\nmodule.exports={makePage};\n',fixtureModule.filename);
  const {makePage}=fixtureModule.exports;

  const page=makePage();
  const good=await wrapper.guideExistingPageToDiplomacy(page,{worldTimeoutMs:1800,stableForMs:100,pollMs:10});
  assert.equal(good.page,page,'same caller page object returned on success');
  assert.equal(good.report.status,'TWO_HUMAN_DIPLOMACY_OPEN_BEFORE_OFFER');
  assert.equal(good.report.offerClicked,false);assert.equal(good.report.mapClicked,false);assert.equal(good.report.sendClicked,false);assert.equal(good.report.commitClicked,false);assert.equal(good.report.turnChanged,false);assert.equal(good.report.pageClosed,false);
  assert.equal(page.state.offerSent,undefined,'submit control never received real click');assert.equal(page.state.closed,0);
  assert.ok(page.state.mapSamples>3,'initial loading observations were delayed before stable map evidence');
  const expected=['menu-start','configure-cta-enters-era','era-next-to-civilization-once','seat-1-select-grecy','civilization-next-to-settings','enable-second-human-hotseat-seat','settings-next-to-seat-2','seat-2-select-rzymianie','seat-2-distance-blisko','start-two-human-game','open-interhuman-diplomacy-toolbar'];
  assert.deepEqual(good.report.actions.map(x=>x.stage),expected,'wizard and toolbar actions occur in exact expected order');
  assert.equal(good.report.hitTests.at(-1).stage,'offer-control-hit-test-only');
  assert.equal(good.report.hitTests.at(-1).trialOnly,true,'proposal submit is trial hit-test only');
  assert.ok(page.state.trials.length>page.state.clicks.length,'each actual click plus offer inspection is trial-hit-tested');

  // Duplicate visible start controls must block before any ordinary click.
  const dupState={clicks:[],trials:[]};
  const dupPage={state:dupState,locator(selector){if(selector==='button:visible'){const make=label=>({async innerText(){return label},async isEnabled(){return true},async click(opts){if(opts.trial)dupState.trials.push(label);else dupState.clicks.push(label)}});const rows=[make('Rozpocznij grę'),make('Rozpocznij grę')];return{async count(){return rows.length},nth(i){return rows[i]}};}return{async count(){return 0}};},async waitForTimeout(){},async evaluate(){return null;}};
  const duplicate=await wrapper.guideExistingPageToDiplomacy(dupPage);
  assert.equal(duplicate.page,dupPage,'caller page preserved on ambiguity block');
  assert.equal(duplicate.report.reason,'AMBIGUOUS_VISIBLE_BUTTON_LABEL');
  assert.equal(dupState.clicks.length,0);assert.equal(dupState.trials.length,0);

  const aiPage=makePage({aiSelected:true});const ai=await wrapper.guideExistingPageToDiplomacy(aiPage,{worldTimeoutMs:100,stableForMs:100,pollMs:10});
  assert.equal(ai.report.reason,'TWO_HUMAN_SEAT_EVIDENCE_FAILED');assert.equal(aiPage.state.step,'seat-2');assert.equal(aiPage.state.closed,0);
  const hitPage=makePage({menuHitTestFail:true});const hit=await wrapper.guideExistingPageToDiplomacy(hitPage);assert.equal(hit.report.reason,'CONTROL_HIT_TEST_FAILED');assert.equal(hitPage.state.clicks.length,0);
  const blocks=[
    ['hotseat handoff',makePage({mapBlock:'handoff'}),'HOTSEAT_HANDOFF_OVERLAY_VISIBLE'],
    ['covered map',makePage({mapBlock:'covered'}),'WORLD_READINESS_TIMEOUT'],
    ['empty turn',makePage({mapBlock:'empty-turn'}),'WORLD_READINESS_TIMEOUT'],
    ['generation timeout',makePage({mapBlock:'loading'}),'WORLD_GENERATION_TIMEOUT'],
  ];
  for(const [name,bp,reason] of blocks){const r=await wrapper.guideExistingPageToDiplomacy(bp,{worldTimeoutMs:100,stableForMs:100,pollMs:10});assert.equal(r.page,bp,`${name} caller page retained`);assert.equal(r.report.reason,reason,name);assert.equal(bp.state.offerSent,undefined,name);assert.equal(bp.state.closed,0,name);}
  console.log(JSON.stringify({ok:true,taskKey:wrapper.KEY,opTestCases:opSummary.cases.length,independentCases:7,checks:['raw frozen source pins verified from git blobs','delayed loading then stable evidence','exact wizard action sequence','visible-control uniqueness blocks duplicate buttons','trial hit test blocks failed control','AI selection and hotseat handoff block','covered map/empty turn/generation timeout block','no proposal submission and same caller page retained'],browserLaunched:false,hostUsed:false,offerSent:false,inputDispatchBeyondWizardControls:false,mapClicked:false,commitClicked:false}));
}
main().catch(e=>{console.error(e.stack||e);process.exitCode=1;});


