'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const opDir = path.resolve(__dirname, '../G43-TASK04-OP-COMPOSITOR-MAP-PROBE-01');
const modulePath = path.join(opDir, 'compositor-map-probe.cjs');
const probe = require(modulePath);
const render = require(probe.RENDER_MODULE);
function chunk(type, data) {
  const t = Buffer.from(type), body = Buffer.concat([t, data]); let c = 0xffffffff;
  for (const b of body) { c ^= b; for (let k=0;k<8;k++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0); }
  c = (c ^ 0xffffffff) >>> 0; const crc = Buffer.alloc(4), len = Buffer.alloc(4);
  crc.writeUInt32BE(c); len.writeUInt32BE(data.length); return Buffer.concat([len, body, crc]);
}
function png(w, h, color) {
  const ihdr=Buffer.alloc(13); ihdr.writeUInt32BE(w,0); ihdr.writeUInt32BE(h,4); ihdr[8]=8; ihdr[9]=2;
  const rows=Buffer.alloc((w*3+1)*h);
  for(let y=0;y<h;y++){const off=y*(w*3+1);for(let x=0;x<w;x++){const p=off+1+x*3,v=typeof color==='function'?color(x,y):color;rows[p]=v[0];rows[p+1]=v[1];rows[p+2]=v[2];}}
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);
}
const blank=png(96,64,[0,0,0]);
const varied=png(96,64,(x,y)=>[(x*17+y*3)%256,(y*23+x*5)%256,(x*y*7)%256]);
const baseGeometry={url:'http://127.0.0.1:64450/index.html',viewport:{x:0,y:0,width:1280,height:720},canvas:{index:0,visible:true,width:1280,height:720,rect:{x:0,y:0,width:1280,height:720},id:'game',className:'',zIndex:'1'},canvasCandidates:[],exclusions:[],mapCandidates:[{rect:{x:160,y:170,width:128,height:96},hitCanvas:true},{rect:{x:520,y:170,width:128,height:96},hitCanvas:true},{rect:{x:900,y:170,width:128,height:96},hitCanvas:true}],turnLines:['TURA 1 · 4000 P.N.E.']};
function intersects(a,b){return a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;}
function fakePage(geometry, canvasPng, cropPngFor) {
  const log={evaluations:[],clips:[],forbidden:[]};
  const page={url:()=>geometry.url,evaluate:async(fn,arg)=>{log.evaluations.push(fn.name); if(fn.name==='collectPageGeometry') return JSON.parse(JSON.stringify(geometry)); if(fn.name==='readCanvasDataUrl') return `data:image/png;base64,${canvasPng.toString('base64')}`; throw Error(`unexpected evaluate ${fn.name}`);},screenshot:async options=>{assert.ok(options.clip,'screenshot must be clipped');log.clips.push(options.clip);return cropPngFor(options.clip);},click(){log.forbidden.push('click');},mouse:{click(){log.forbidden.push('mouse.click');}},keyboard:{press(){log.forbidden.push('keyboard.press');}}};
  return {page,log};
}
async function runCase(name,{geometry=baseGeometry,canvas=blank,cropPngFor=()=>blank,expected,expectedCaptures=2,avoidRect=null}) {
  const outputDir=fs.mkdtempSync(path.join(os.tmpdir(),'g43-compositor-eval-'));
  try { const f=fakePage(geometry,canvas,cropPngFor); const result=await probe.runCompositorMapProbe({page:f.page,outputDir,timeoutMs:1000,captureGapMs:0});
    assert.equal(result.status,expected,`${name} status`); assert.equal(f.log.clips.length,expectedCaptures,`${name} capture count`);
    assert.deepEqual(f.log.forbidden,[],`${name} dispatched input`);
    assert.deepEqual(f.log.evaluations,['collectPageGeometry',...(expectedCaptures?['readCanvasDataUrl']:[]),...(expectedCaptures?['collectPageGeometry']:[])],`${name} read-only evaluate sequence`);
    assert.equal(result.clickCount,0); assert.equal(result.approvalPath,false); assert.equal(result.pointAuthorized,false); assert.equal(result.mapStateEstablished,false);
    if (expectedCaptures === 0) {
      assert.equal(Object.hasOwn(result,'pointCommitAllowed'),false,'early BLOCK currently omits pointCommitAllowed');
      assert.equal(Object.hasOwn(result,'workflow'),false,'early BLOCK currently omits workflow');
      assert.equal(Object.hasOwn(result,'p8'),false,'early BLOCK currently omits p8');
    } else {
      assert.equal(result.pointCommitAllowed,false); assert.equal(result.workflow,'STOP'); assert.equal(result.p8,'HOLD');
    }
    if(avoidRect) assert.ok(f.log.clips.every(r=>!intersects(r,avoidRect)),`${name} captured an excluded UI/overlay rectangle`);
    if(expectedCaptures) assert.equal(f.log.clips.length,2,`${name} exactly two screenshot captures`);
    return {result,log:f.log};
  } finally { fs.rmSync(outputDir,{recursive:true,force:true}); }
}
function verifyPin(rel,bytes,hash){const b=fs.readFileSync(path.resolve(__dirname,rel));assert.equal(b.length,bytes,rel+' bytes');assert.equal(crypto.createHash('sha256').update(b).digest('hex'),hash,rel+' SHA-256');}
(async()=>{
  verifyPin('../G43-TASK04-OP-COMPOSITOR-MAP-PROBE-01/compositor-map-probe.cjs',12467,'637f0eb46af8762cccc3777ed1609a4e1e0518badbc8371eabeb33145b4f62ca');
  verifyPin('../G43-TASK04-OP-COMPOSITOR-MAP-PROBE-01/compositor-map-probe.test.cjs',4166,'8228f19fa7dc26cad60433a5db165022a1f117ab23f3f8c1202914659c59d12d');
  verifyPin('../G43-TASK04-OP-COMPOSITOR-MAP-PROBE-01/README.md',2947,'9354f2d613ad364f1537f2316f5a220710d413f21279ed004c9aac6351eecd4c');
  verifyPin('../G43-TASK04-OP-COMPOSITOR-MAP-PROBE-01/RESULT.json',1554,'89b591ac7e30475ceffa59e49a642d791419adbfd7d912346aa82f662099d63c');
  verifyPin('../G43-TASK04-OP-COMPOSITOR-MAP-PROBE-01/fixtures/host-9375-a-full-page.png',278370,'109e714f62781b3b47a5867afd8a0dea69797863d16feb268bc3da7cb2f395f5');
  verifyPin('../G43-TASK04-OP-COMPOSITOR-MAP-PROBE-01/fixtures/host-9375-a-result.json',4032,'d9ac206824593bbddc6fba73ae36a5f67463ff5027470767d6a9853ff0dd77ee');
  verifyPin('../G43-TASK04-OP-MAP-RENDER-DIAGNOSTIC-01/render-readiness.cjs',21247,'22fcdaae2f34f36c2d1b5aafd840621dbd31f3cde8cd96bf389c4311d0e7929f');
  let cases=0;
  const empty=await runCase('empty background',{expected:'SAFE_MAP_CROPS_AND_CANVAS_READBACK_BLANK'}); cases++;
  assert.equal(empty.result.canvasReadback.pixels.nonEmpty,false); assert.ok(empty.result.compositorCaptures.every(c=>!c.pixels.nonEmpty));
  const hud={x:0,y:0,width:1280,height:90}; const hudGeometry={...baseGeometry,exclusions:[{reason:'known-ui-or-overlay',rect:hud}]};
  const hudOnly=await runCase('HUD-only pixels',{geometry:hudGeometry,expected:'SAFE_MAP_CROPS_AND_CANVAS_READBACK_BLANK',cropPngFor:clip=>intersects(clip,hud)?varied:blank,avoidRect:hud}); cases++;
  assert.ok(hudOnly.log.clips.every(r=>r.y>=90));
  const overlay={x:145,y:155,width:150,height:125}; const overlayGeometry={...baseGeometry,exclusions:[{reason:'positioned-ui-layer',className:'modal overlay',rect:overlay}]};
  const overlayOnly=await runCase('overlay-only pixels',{geometry:overlayGeometry,expected:'SAFE_MAP_CROPS_AND_CANVAS_READBACK_BLANK',cropPngFor:clip=>intersects(clip,overlay)?varied:blank,avoidRect:overlay}); cases++;
  assert.ok(overlayOnly.log.clips.every(r=>r.x!==160));
  const covered={...baseGeometry,exclusions:[{reason:'known-ui-or-overlay',rect:{x:0,y:0,width:1280,height:720}}]};
  const overlayBlocked=await runCase('overlay covers candidate crop area',{geometry:covered,expected:'BLOCK_NO_TWO_SAFE_MAP_CROPS',expectedCaptures:0}); cases++;
  assert.equal(overlayBlocked.log.evaluations.length,1);
  const visible=await runCase('compositor pixels despite blank canvas readback',{canvas:blank,cropPngFor:()=>varied,expected:'COMPOSITOR_NONEMPTY_CANVAS_READBACK_BLANK'}); cases++;
  assert.ok(visible.result.compositorCaptures.every(c=>c.pixels.nonEmpty));
  const screenPath=path.resolve(__dirname,'../host-9375-a/screen.png');
  verifyPin('../host-9375-a/screen.png',289711,'6ab7d4b7ba9cc30abc90910a63504e94b2644651b2d22806f6c570eab208b1bd');
  const screenSummary=render.summarizePng(fs.readFileSync(screenPath));
  console.log(JSON.stringify({ok:true,cases,wrapperActuallyInvoked:true,hostCalls:0,inputDispatches:0,results:['HUD-only and overlay-only varied pixels excluded by safe clips','all-empty map crops remain blank/not-ready','overlay covering candidates blocks before captures','varied compositor crops classified only as pixel evidence'],diagnosticScreenshot:{bytes:289711,sha256:'6ab7d4b7ba9cc30abc90910a63504e94b2644651b2d22806f6c570eab208b1bd',summary:screenSummary,usedAsDiagnosticOnly:true},mapStateEstablished:false,pointAuthorized:false,pointCommitAllowed:false}));
})().catch(error=>{console.error(error);process.exitCode=1;});


