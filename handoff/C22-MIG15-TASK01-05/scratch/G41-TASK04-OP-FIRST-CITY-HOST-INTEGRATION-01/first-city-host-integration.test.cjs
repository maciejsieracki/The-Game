'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const integration = require('./first-city-host-integration.cjs');

function fakePage(body='Miasta gracza: 0') {
  const clicks=[];
  const page={ clicks, current:body, locator:s=>s==='body'?{innerText:async()=>page.current}:s==='[role="dialog"]:visible, .civ-sl:visible, .modal:visible'?{count:async()=>0}:{count:async()=>1,first:()=>({boundingBox:async()=>({x:0,y:0,width:900,height:600})})}, screenshot:async({path:p})=>fs.writeFileSync(p,Buffer.from('offline image fixture')), evaluate:async(arg)=>arg&&arg.x!=null?{canvasFound:true,targetIsCanvas:true,targetTag:'CANVAS'}:[{tag:'CANVAS',text:'',rect:{x:0,y:0,width:900,height:600}},{tag:'BUTTON',text:'ZAŁÓŻ MIASTO',rect:{x:8,y:8,width:100,height:30}}], mouse:{click:async(...a)=>{clicks.push(a);page.current='Miasta gracza: 1';}}, waitForTimeout:async()=>{} };
  return page;
}

test('loads the real pinned G37 loopback + G40 action APIs and host record',()=>{
  const apis=integration.loadApis();
  assert.equal(apis.pins.g37.sha256,integration.G37_SHA256);
  assert.equal(apis.pins.action.sha256,integration.ACTION_SHA256);
  assert.equal(typeof apis.g37.loadApis,'function');
  assert.equal(typeof apis.action.validateFirstCityTransition,'function');
});
test('recognizes explicit zero and positive public UI city counts',()=>{
  assert.deepEqual(integration.parseVisibleCityCount('Miasta gracza: 0'),{ok:true,count:0,clue:'Miasta gracza: 0'});
  assert.equal(integration.parseVisibleCityCount('1 miasto').count,1);
  assert.equal(integration.parseVisibleCityCount('Miasta gracza 0').count,0);
  assert.equal(integration.parseVisibleCityCount('Powitaj wodza').ok,false);
  assert.equal(integration.parseVisibleCityCount('Miasta: 0\nMiasta: 1').ok,false);
});
test('no point never clicks and writes screenshot plus public UI clue diagnostics',async()=>{
  const dir=fs.mkdtempSync(path.join(__dirname,'.test-diagnostic-'));
  const page=fakePage();
  const out=await integration.clickFirstCity({page,action:{},outputDir:dir});
  assert.equal(out.verdict,'BLOCK_DIAGNOSTIC');
  assert.equal(out.clicked,false);
  assert.equal(page.clicks.length,0);
  assert.equal(fs.existsSync(out.diagnostic.imagePath),true);
  const record=JSON.parse(fs.readFileSync(out.diagnostic.metaPath,'utf8'));
  assert.equal(record.visibleCount.count,0);
  assert.ok(record.publicUiClues.some(x=>x.tag==='CANVAS'));
  fs.rmSync(dir,{recursive:true,force:true});
});
test('missing or ambiguous visible count blocks before any click',async()=>{
  for(const body of ['no count here','Miasta: 0\nMiasta: 1']) {
    const dir=fs.mkdtempSync(path.join(__dirname,'.test-diagnostic-'));
    const page=fakePage(body), out=await integration.clickFirstCity({page,action:{},x:50,y:50,outputDir:dir});
    assert.equal(out.verdict,'BLOCK_DIAGNOSTIC'); assert.equal(page.clicks.length,0);
    fs.rmSync(dir,{recursive:true,force:true});
  }
});
test('point arguments must be finite and explicit',()=>{
  assert.deepEqual(integration.validatePoint(undefined,4).ok,false);
  assert.deepEqual(integration.validatePoint('25','40'),{ok:true,x:25,y:40});
  assert.equal(integration.validatePoint('NaN',40).ok,false);
});
test('coordinates without explicit visual-review flag are diagnostic only',async()=>{
  const dir=fs.mkdtempSync(path.join(__dirname,'.test-diagnostic-'));
  const page=fakePage(), out=await integration.clickFirstCity({page,action:{},x:50,y:50,outputDir:dir});
  assert.equal(out.verdict,'BLOCK_DIAGNOSTIC'); assert.equal(page.clicks.length,0);
  assert.match(out.reason,/human-review acknowledgement/);
  fs.rmSync(dir,{recursive:true,force:true});
});
test('stale or different reviewed screenshot digest blocks without clicking',async()=>{
  const dir=fs.mkdtempSync(path.join(__dirname,'.test-diagnostic-'));
  const page=fakePage(), out=await integration.clickFirstCity({page,action:{},x:50,y:50,reviewedPoint:true,reviewedMapSha256:'0'.repeat(64),outputDir:dir});
  assert.equal(out.verdict,'BLOCK_DIAGNOSTIC'); assert.equal(page.clicks.length,0);
  assert.match(out.reason,/mismatch/); fs.rmSync(dir,{recursive:true,force:true});
});
test('reviewed point delegates one guarded click and validates public 0-to-1',async()=>{
  const dir=fs.mkdtempSync(path.join(__dirname,'.test-diagnostic-'));
  const page=fakePage();
  const action={assertCanvasReady:async()=>({hit:{targetIsCanvas:true}}),loadPinnedProducer:()=>({}),validateFirstCityTransition:(before,after)=>({verdict:before===0&&after===1?'FIRST_CITY_CONFIRMED':'BLOCK',producer:{verdict:'INCREASE_CONFIRMED'}})};
  const mapSha256=require('node:crypto').createHash('sha256').update('offline image fixture').digest('hex');
  const out=await integration.clickFirstCity({page,action,x:60,y:70,reviewedPoint:true,reviewedMapSha256:mapSha256,outputDir:dir,timeoutMs:100});
  assert.equal(out.verdict,'FIRST_CITY_CONFIRMED'); assert.equal(page.clicks.length,1); assert.equal(out.after.count,1);
  fs.rmSync(dir,{recursive:true,force:true});
});
test('CLI requires explicit host opt-in and rejects malformed arguments',()=>{
  assert.deepEqual(integration.parseArgs(['--host-run','--point-reviewed','--map-sha256','a'.repeat(64),'--x','20','--y','30']),{hostRun:true,pointReviewed:true,'map-sha256':'a'.repeat(64),x:'20',y:'30'});
  assert.throws(()=>integration.parseArgs(['--surprise']),/unknown\/incomplete/);
});
process.stdout.write('OFFLINE_TEST_SUITE_DECLARED\n');
