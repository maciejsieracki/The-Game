'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const probe = require('./compositor-map-probe.cjs');
function chunk(type, data) { const t = Buffer.from(type); const body = Buffer.concat([t, data]); const crc = 0xffffffff; let c = crc; for (const b of body) { c ^= b; for (let k=0;k<8;k++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0); } c = (c ^ 0xffffffff) >>> 0; const out = Buffer.alloc(4); out.writeUInt32BE(c); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); return Buffer.concat([len, body, out]); }
function png(w,h,color) { const ihdr=Buffer.alloc(13); ihdr.writeUInt32BE(w,0); ihdr.writeUInt32BE(h,4); ihdr[8]=8; ihdr[9]=2; const rows=Buffer.alloc((w*3+1)*h); for(let y=0;y<h;y++){const off=y*(w*3+1); rows[off]=0; for(let x=0;x<w;x++){ const p=off+1+x*3; const v=typeof color==='function'?color(x,y):color; rows[p]=v[0];rows[p+1]=v[1];rows[p+2]=v[2]; }} return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]); }
const blank=png(128,96,[0,0,0]);
const map=png(128,96,(x,y)=>[(x*17+y*3)%256,(y*23+x*5)%256,(x*y*7)%256]);
const geometry={url:'http://127.0.0.1:64450/index.html',viewport:{x:0,y:0,width:1280,height:720},canvas:{index:0,visible:true,width:1280,height:720,rect:{x:0,y:0,width:1280,height:720},id:'game',className:'',zIndex:'1'},canvasCandidates:[],exclusions:[{reason:'known-ui-or-overlay',rect:{x:0,y:0,width:1280,height:90}}],mapCandidates:[{rect:{x:160,y:170,width:128,height:96},hitCanvas:true},{rect:{x:520,y:170,width:128,height:96},hitCanvas:true},{rect:{x:900,y:170,width:128,height:96},hitCanvas:true}],turnLines:['TURA 1 · 4000 P.N.E.']};
function fakePage({canvas=blank, crops=[blank,blank]}={}) { let calls=0; const page={url:()=>geometry.url,evaluate:async(fn,arg)=>fn.name==='collectPageGeometry'?JSON.parse(JSON.stringify(geometry)):fn.name==='readCanvasDataUrl'?`data:image/png;base64,${canvas.toString('base64')}`:(()=>{throw Error('unexpected evaluate')})(),screenshot:async opts=>{assert.ok(opts.clip); calls++; return crops[calls-1];}}; return {page,get calls(){return calls;}}; }
async function runCase(name, opts, expected) { const dir=fs.mkdtempSync(path.join(os.tmpdir(),'g43-compositor-')); try { const f=fakePage(opts); const r=await probe.runCompositorMapProbe({page:f.page,outputDir:dir,timeoutMs:1000,captureGapMs:0}); assert.equal(r.status,expected,name); assert.equal(f.calls,2,`${name}: exactly two independent clipped captures`); assert.equal(r.pointAuthorized,false); assert.equal(r.pointCommitAllowed,false); assert.equal(r.mapStateEstablished,false); assert.equal(r.clickCount,0); assert.equal(r.approvalPath,false); assert.equal(r.workflow,'STOP'); assert.equal(r.p8,'HOLD'); assert.equal(r.live,false); assert.ok(r.safeMapCrops.every(c=>c.y>=90),`${name}: crop avoids HUD band`); return r; } finally { fs.rmSync(dir,{recursive:true,force:true}); } }
(async()=>{
 assert.equal(probe.chooseSafeMapCrops(geometry).length,2,'two disjoint map crops selected');
 assert.equal(probe.classifyProbe(require(probe.RENDER_MODULE).summarizePng(blank),[]),'SAFE_MAP_CROPS_AND_CANVAS_READBACK_BLANK');
 const empty=await runCase('empty background',{canvas:blank,crops:[blank,blank]},'SAFE_MAP_CROPS_AND_CANVAS_READBACK_BLANK');
 const hudOnly=await runCase('HUD-only pixels outside canvas map crops',{canvas:blank,crops:[blank,blank]},'SAFE_MAP_CROPS_AND_CANVAS_READBACK_BLANK');
 assert.ok(hudOnly.safeMapCrops.every(c=>c.y>=90),'HUD-only pixels are excluded from captured crops');
 const compositor=await runCase('compositor present with blank readback',{canvas:blank,crops:[map,map]},'COMPOSITOR_NONEMPTY_CANVAS_READBACK_BLANK');
 assert.equal(compositor.compositorCaptures.every(x=>x.pixels.nonEmpty),true);
 console.log(JSON.stringify({ok:true,cases:['empty background','HUD-only pixels excluded by clipped map crops','compositor nonempty while canvas readback blank'],allNonAuthorizing:true}));
})().catch(error=>{console.error(error);process.exitCode=1;});

