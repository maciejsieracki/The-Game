'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { spawnSync } = require('node:child_process');
const defenseDir = path.resolve(__dirname, '..', 'G43-TASK04-DEFENSE-HUD-CROPS-01');
const probe = require(path.join(defenseDir, 'compositor-map-probe.cjs'));
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const pin = p => { const b = fs.readFileSync(p); return { path: p, bytes: b.length, sha256: digest(b) }; };

const manifestText = fs.readFileSync(path.join(defenseDir, 'MANIFEST.md'), 'utf8');
const defensePins = [];
for (const m of manifestText.matchAll(/\| `([^`]+)`[^|]*\| (\d+) \| `([0-9a-f]{64})` \|/g)) {
  const actual = pin(path.join(defenseDir, m[1]));
  assert.equal(actual.bytes, Number(m[2]), `${m[1]} bytes`);
  assert.equal(actual.sha256, m[3], `${m[1]} SHA-256`);
  defensePins.push(actual);
}
assert.equal(defensePins.length, 6, 'all six defense artifacts are pinned from bytes');
const cssPath = path.resolve(__dirname, '..', '..', 'The-Game', 'Gra-FINALNA.html');
const cssPin = pin(cssPath);
assert.equal(cssPin.bytes, 10062321);
assert.equal(cssPin.sha256, 'e30866e36e4f4ac1c06bc40ce0d3cd4beb0c1d788799433417f07282a5ea9ce0');
const cssText = fs.readFileSync(cssPath, 'utf8');
assert.match(cssText, /\.civ-hud\{position:fixed;inset:0;z-index:310;pointer-events:none;/);
const renderPath = path.resolve(__dirname, '..', 'G43-TASK04-OP-MAP-RENDER-DIAGNOSTIC-01', 'render-readiness.cjs');
const renderPin = pin(renderPath);
assert.equal(renderPin.bytes, 21247);
assert.equal(renderPin.sha256, '22fcdaae2f34f36c2d1b5aafd840621dbd31f3cde8cd96bf389c4311d0e7929f');

const fixturePath = path.join(defenseDir, 'host-9623-a-result.json');
const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
assert.equal(fixture.status, 'BLOCK_NO_TWO_SAFE_MAP_CROPS');
assert.equal(fixture.canvas.rect.width, 1280);
assert.equal(fixture.canvas.rect.height, 720);
const rootIndex = fixture.exclusions.findIndex(x => x.className === 'civ-hud' && x.rect.width === 1280 && x.rect.height === 720);
assert.ok(rootIndex >= 0, 'exact host failure excludes the transparent full-screen HUD root');
assert.equal(probe.chooseSafeMapCrops(fixture, 2).length, 0, 'exact host exclusions reproduce the failure');

const safeStyle = { pointerEvents:'none', opacity:'1', backgroundColor:'rgba(0, 0, 0, 0)', backgroundImage:'none', boxShadow:'none', textShadow:'none', filter:'none', backdropFilter:'none', outlineStyle:'none', clipPath:'none', maskImage:'none', webkitMaskImage:'none', topWidth:'0px', topStyle:'none', topColor:'rgba(0, 0, 0, 0)', rightWidth:'0px', rightStyle:'none', rightColor:'rgba(0, 0, 0, 0)', bottomWidth:'0px', bottomStyle:'none', bottomColor:'rgba(0, 0, 0, 0)', leftWidth:'0px', leftStyle:'none', leftColor:'rgba(0, 0, 0, 0)' };
const absent = { content:'none' };
assert.equal(probe.safeHudContainerEvidence(safeStyle, absent, absent, false), true);
const greenGeometry = structuredClone(fixture);
greenGeometry.url = fixture.pageUrl;
greenGeometry.viewport = { x: 0, y: 0, width: 1280, height: 720 };
greenGeometry.turnLines = [];
greenGeometry.exclusions.splice(rootIndex, 1);
const crops = probe.chooseSafeMapCrops(greenGeometry, 2);
assert.equal(crops.length, 2);
const intersects = (a,b) => a.x < b.x+b.width && a.x+a.width>b.x && a.y<b.y+b.height && a.y+a.height>b.y;
assert.equal(intersects(crops[0].rect, crops[1].rect), false, 'two crop rectangles are disjoint');
assert.ok(crops.every(c => c.hitCanvas && c.rect.x >= fixture.canvas.rect.x && c.rect.y >= fixture.canvas.rect.y &&
  c.rect.x+c.rect.width <= fixture.canvas.rect.x+fixture.canvas.rect.width && c.rect.y+c.rect.height <= fixture.canvas.rect.y+fixture.canvas.rect.height));
assert.ok(greenGeometry.exclusions.some(x => x.className.includes('civ-hud-chip-med gold')), 'painted HUD descendant stays excluded');
assert.ok(greenGeometry.exclusions.some(x => x.className === 'civ-build-banner open'), 'overlay stays excluded');
assert.ok(crops.every(c => !greenGeometry.exclusions.some(x => intersects(c.rect, x.rect))), 'neither crop intersects a descendant or overlay exclusion');

const negatives = [
  ['painted background', { ...safeStyle, backgroundColor:'rgba(0, 0, 0, 0.2)' }, absent, absent, false],
  ['pointer capture', { ...safeStyle, pointerEvents:'auto' }, absent, absent, false],
  ['painted pseudo-element', safeStyle, { content:'"overlay"' }, absent, false],
  ['direct painted text', safeStyle, absent, absent, true],
];
for (const [name, style, before, after, directText] of negatives)
  assert.equal(probe.safeHudContainerEvidence(style, before, after, directText), false, `${name} must refuse the exception`);

function pngChunk(type, data) { const head=Buffer.alloc(8); head.writeUInt32BE(data.length,0); head.write(type,4,'ascii'); return Buffer.concat([head,data,Buffer.alloc(4)]); }
function variedPng() {
  const width=16,height=16,ihdr=Buffer.alloc(13); ihdr.writeUInt32BE(width,0); ihdr.writeUInt32BE(height,4); ihdr[8]=8; ihdr[9]=6;
  const raw=Buffer.alloc((width*4+1)*height);
  for(let y=0;y<height;y++){const r=y*(width*4+1);raw[r]=0;for(let x=0;x<width;x++){const q=r+1+x*4;raw[q]=(x*41+y*3)&255;raw[q+1]=(y*43+x*7)&255;raw[q+2]=(x*13+y*19)&255;raw[q+3]=255;}}
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk('IHDR',ihdr),pngChunk('IDAT',zlib.deflateSync(raw)),pngChunk('IEND',Buffer.alloc(0))]);
}
async function exerciseWrapper() {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'g43-hud-crops-eval-'));
  const png=variedPng(); const dataUrl=`data:image/png;base64,${png.toString('base64')}`;
  let screenshotCalls=0, evalCalls=0, inputCalls=0;
  const page={ url:()=>fixture.pageUrl, evaluate:async fn=>{evalCalls++;if(fn.name==='collectPageGeometry')return greenGeometry;if(fn.name==='readCanvasDataUrl')return dataUrl;throw new Error(`unexpected evaluate ${fn.name}`);},
    screenshot:async()=>{screenshotCalls++;return png;}, click:()=>{inputCalls++;}, goto:()=>{inputCalls++;}, mouse:{click:()=>{inputCalls++;}} };
  try {
    const result=await probe.runCompositorMapProbe({page,outputDir:dir,timeoutMs:1000,captureGapMs:0});
    assert.equal(result.safeMapCrops.length,2);
    assert.equal(result.pointAuthorized,false); assert.equal(result.pointCommitAllowed,false); assert.equal(result.mapStateEstablished,false);
    assert.equal(result.clickCount,0); assert.equal(result.approvalPath,false); assert.equal(result.workflow,'STOP'); assert.equal(result.p8,'HOLD');
    assert.equal(screenshotCalls,2); assert.equal(inputCalls,0); assert.equal(evalCalls,3);
    const redDir=fs.mkdtempSync(path.join(os.tmpdir(),'g43-hud-crops-red-'));
    try { let blockedScreenshots=0;
      const redGeometry={...fixture,url:fixture.pageUrl,viewport:{x:0,y:0,width:1280,height:720},turnLines:[]};
      const redPage={url:()=>fixture.pageUrl,evaluate:async fn=>fn.name==='collectPageGeometry'?redGeometry:null,screenshot:async()=>{blockedScreenshots++;return png;}};
      const blocked=await probe.runCompositorMapProbe({page:redPage,outputDir:redDir,timeoutMs:1000,captureGapMs:0});
      assert.equal(blocked.status,'BLOCK_NO_TWO_SAFE_MAP_CROPS'); assert.equal(blocked.pointAuthorized,false); assert.equal(blocked.pointCommitAllowed,false);
      assert.equal(blocked.clickCount,0); assert.equal(blocked.approvalPath,false); assert.equal(blocked.workflow,'STOP'); assert.equal(blocked.p8,'HOLD'); assert.equal(blockedScreenshots,0);
    } finally { fs.rmSync(redDir,{recursive:true,force:true}); }
    return { greenStatus:result.status, safeCrops:result.safeMapCrops, screenshotCalls, inputCalls, evalCalls,
      allAuthorizationFieldsFalse:!result.pointAuthorized&&!result.pointCommitAllowed&&!result.mapStateEstablished&&!result.approvalPath&&result.clickCount===0,
      redEarlyBlock:'BLOCK_NO_TWO_SAFE_MAP_CROPS', redScreenshots:0 };
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
}

(async()=>{
  const opTest=spawnSync(process.execPath,[path.join(defenseDir,'compositor-map-probe.test.cjs')],{encoding:'utf8',timeout:120000});
  assert.equal(opTest.status,0,`OP wrapper offline test failed: ${opTest.stdout}\n${opTest.stderr}`);
  const wrapper=await exerciseWrapper();
  const output={ key:'C22/MIG15/TASK04/G43/EVAL/HUD-CROPS-CHECK/01', verdict:'PASS_OFFLINE_DEFENSE_CHECK_ONLY',
    pins:{defenseArtifacts:defensePins,css:cssPin,sharedPngAnalyzer:renderPin,fixture:pin(fixturePath)},
    exactHostFailure:fixture.status, redCropCount:0, transparentRootProved:true, paintedDescendantExcluded:true, overlayExcluded:true,
    disjointCropRects:crops.map(c=>c.rect), negativeCases:negatives.map(x=>x[0]), opWrapperTest:opTest.stdout.trim(), wrapper,
    limits:['offline fake page only','no host/browser/Chrome/product','no map state or point authorization','workflow STOP','P8 HOLD'] };
  fs.writeFileSync(path.join(__dirname,'offline-eval.json'),JSON.stringify(output,null,2)+'\n');
  process.stdout.write(JSON.stringify(output,null,2)+'\n');
})().catch(error=>{console.error(error);process.exitCode=1;});
