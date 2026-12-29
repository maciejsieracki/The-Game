'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const probe = require('./compositor-map-probe.cjs');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname,'host-9623-a-result.json'),'utf8'));
const safeStyle={pointerEvents:'none',opacity:'1',backgroundColor:'rgba(0, 0, 0, 0)',backgroundImage:'none',boxShadow:'none',textShadow:'none',filter:'none',backdropFilter:'none',outlineStyle:'none',clipPath:'none',maskImage:'none',webkitMaskImage:'none',topWidth:'0px',topStyle:'none',topColor:'rgba(0, 0, 0, 0)',rightWidth:'0px',rightStyle:'none',rightColor:'rgba(0, 0, 0, 0)',bottomWidth:'0px',bottomStyle:'none',bottomColor:'rgba(0, 0, 0, 0)',leftWidth:'0px',leftStyle:'none',leftColor:'rgba(0, 0, 0, 0)'};
const absent={content:'none'};
function hostGeometry({allowSafeRoot=false, style=safeStyle, before=absent, after=absent}={}) {
 const exclusions=fixture.exclusions.map(x=>({...x,rect:{...x.rect}}));
 const index=exclusions.findIndex(x=>x.className==='civ-hud');
 const proved=probe.safeHudContainerEvidence(style,before,after,false);
 if(allowSafeRoot && proved && index>=0) exclusions.splice(index,1);
 return {url:fixture.pageUrl,viewport:{x:0,y:0,width:1280,height:720},canvas:fixture.canvas,exclusions,mapCandidates:fixture.mapCandidates,turnLines:[]};
}
(async()=>{
 const red=hostGeometry();
 assert.equal(probe.chooseSafeMapCrops(red,2).length,0,'RED: exact recorded exclusions reproduce BLOCK_NO_TWO_SAFE_MAP_CROPS');
 const green=hostGeometry({allowSafeRoot:true});
 const crops=probe.chooseSafeMapCrops(green,2);
 assert.equal(crops.length,2,'GREEN: proved-transparent pointer-inert full-screen root permits two map crops');
 assert.ok(!crops.some((a,i)=>crops.slice(i+1).some(b=>a.rect.x<b.rect.x+b.rect.width&&a.rect.x+a.rect.width>b.rect.x&&a.rect.y<b.rect.y+b.rect.height&&a.rect.y+a.rect.height>b.rect.y)),'selected crops are disjoint');
 assert.ok(green.exclusions.some(x=>x.className==='civ-hud-chip-med gold'),'painted HUD descendants stay excluded');
 assert.ok(green.exclusions.some(x=>x.className==='civ-build-banner open'),'build overlay stays excluded');
 assert.equal(probe.safeHudContainerEvidence({...safeStyle,backgroundColor:'rgba(0, 0, 0, 0.2)'},absent,absent),false,'painted root rejected');
 assert.equal(probe.safeHudContainerEvidence({...safeStyle,pointerEvents:'auto'},absent,absent),false,'pointer-capturing root rejected');
 assert.equal(probe.safeHudContainerEvidence(safeStyle,{content:'"decorative overlay"'},absent),false,'pseudo-element rejected');
 assert.equal(probe.safeHudContainerEvidence(safeStyle,absent,absent,true),false,'direct painted text rejected');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'g43-hud-block-')); try {
  let screenshots=0;
  const page={url:()=>fixture.pageUrl,evaluate:async fn=>fn.name==='collectPageGeometry'?red:null,screenshot:async()=>{screenshots++;throw Error('must not capture without safe crops')}};
  const blocked=await probe.runCompositorMapProbe({page,outputDir:dir,timeoutMs:1000,captureGapMs:0});
  assert.equal(blocked.status,'BLOCK_NO_TWO_SAFE_MAP_CROPS');
  assert.equal(blocked.pointCommitAllowed,false); assert.equal(blocked.workflow,'STOP'); assert.equal(blocked.p8,'HOLD');
  assert.equal(blocked.pointAuthorized,false); assert.equal(blocked.clickCount,0); assert.equal(screenshots,0,'early block precedes compositor capture');
 } finally { fs.rmSync(dir,{recursive:true,force:true}); }
 console.log(JSON.stringify({ok:true,red:'recorded failure reproduced',green:{safeDisjointCropCount:crops.length},negativeCases:['painted root','pointer capture','pseudo-element','direct text'],earlyBlockFields:'pointCommitAllowed=false, workflow=STOP, p8=HOLD',capturesOnBlock:0}));
})().catch(error=>{console.error(error);process.exitCode=1;});
