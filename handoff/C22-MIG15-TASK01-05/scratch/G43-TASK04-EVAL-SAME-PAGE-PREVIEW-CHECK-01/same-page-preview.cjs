'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const HOST_MODULE = path.resolve(__dirname, 'same-page-city-host.cjs');
const HOST_SHA256 = '73858dfc3e5e57de843bd1bf05f13fce65e0172f3f86ce23ca1fe25dcecc6f2c';
const RENDER_MODULE = path.resolve(__dirname, 'render-readiness.cjs');
const RENDER_SHA256 = '22fcdaae2f34f36c2d1b5aafd840621dbd31f3cde8cd96bf389c4311d0e7929f';
const PRIOR_DIAGNOSTIC_PATH = path.resolve(__dirname, 'host-9691-a-result.json');
const PRIOR_DIAGNOSTIC_SHA256 = '31ce83811de4d2a4d166aeb8e62ebb16c014ec4bd1f1193f8d2141ab72744e5b';
const KEY = 'C22/MIG15/TASK04/G43/OP/SAME-PAGE-PREVIEW/01';
function pinned(file, expected) {
  const bytes = fs.readFileSync(file); const actual = crypto.createHash('sha256').update(bytes).digest('hex');
  if (actual !== expected) throw new Error(`BLOCK: pinned file mismatch ${file} (${actual})`);
  return { bytes: bytes.length, sha256: actual };
}
const hostPin = pinned(HOST_MODULE, HOST_SHA256);
const renderPin = pinned(RENDER_MODULE, RENDER_SHA256);
const priorPin = pinned(PRIOR_DIAGNOSTIC_PATH, PRIOR_DIAGNOSTIC_SHA256);
const host = require(HOST_MODULE);
const render = require(RENDER_MODULE);
if (typeof host.stablePng !== 'function' || typeof host.sha256 !== 'function' ||
    typeof render.summarizePng !== 'function' || typeof render.digest !== 'function')
  throw new Error('BLOCK: pinned same-page screenshot and render PNG APIs unavailable');
const priorDiagnostic = JSON.parse(fs.readFileSync(PRIOR_DIAGNOSTIC_PATH, 'utf8'));
if (priorDiagnostic.status !== 'COMPOSITOR_NONEMPTY_CANVAS_READBACK_BLANK' ||
    priorDiagnostic.turnChanged !== false || priorDiagnostic.mapStateEstablished !== false ||
    priorDiagnostic.pointAuthorized !== false || priorDiagnostic.pointCommitAllowed !== false ||
    JSON.stringify(priorDiagnostic.turnTextStart) !== JSON.stringify(priorDiagnostic.turnTextEnd))
  throw new Error('BLOCK: prior diagnostic is not the expected non-authorizing same-turn compositor evidence');
function block(message) { throw new Error(`BLOCK: ${message}`); }
function makeAttemptId(now = new Date(), random = () => crypto.randomBytes(9).toString('hex')) {
  return `C22-T04-PREVIEW-${now.toISOString().replace(/[-:.]/g, '')}-${random()}`;
}
function inspectVisiblePage() {
  const visible = el => {
    const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity || 1) > 0 && r.width > 0 && r.height > 0;
  };
  const bodyText = String(document.body?.innerText || '');
  const lines = bodyText.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const turnLines = [...new Set(lines.filter(s => /^TURA\s+\d+\b/i.test(s)))].slice(0, 5);
  const textualOverlay = lines.filter(s => /tworzenie|creating world|generating world|loading game|ładowanie gry/i.test(s)).slice(0, 10);
  const selector = 'dialog[open],[role="dialog"],[aria-modal="true"],[class*="modal" i],[class*="overlay" i],[class*="loading" i],.civ-build-banner.open,.civ-build-panel.open,.civ-emp-backdrop.open,.civ-pow-ov.open';
  const overlaySet = new Set([...document.querySelectorAll(selector)].filter(visible));
  const viewportArea = Math.max(1, document.documentElement.clientWidth * document.documentElement.clientHeight);
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue;
    const s=getComputedStyle(el); const r=el.getBoundingClientRect(); const z=Number.parseInt(s.zIndex,10);
    if ((s.position==='fixed'||s.position==='absolute')&&Number.isFinite(z)&&z>=400&&r.width*r.height>=viewportArea*0.01)
      overlaySet.add(el);
  }
  const visibleOverlays = [...overlaySet].map(el => ({
    tag: el.tagName, id: el.id || null, className: typeof el.className === 'string' ? el.className : el.getAttribute('class') || '',
    rect: (() => { const r = el.getBoundingClientRect(); return { x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height }; })()
  })).slice(0, 100);
  const canvases = [...document.querySelectorAll('canvas')].map((el,index) => {
    const r=el.getBoundingClientRect(); const s=getComputedStyle(el);
    return {index,visible:visible(el),width:el.width,height:el.height,id:el.id||null,
      className:typeof el.className==='string'?el.className:el.getAttribute('class')||'',
      rect:{x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height},zIndex:s.zIndex};
  }).sort((a,b)=>(b.rect.width*b.rect.height)-(a.rect.width*a.rect.height));
  const canvas=canvases.find(x=>x.visible)||null;
  return {url:location.href,turnLines,overlay:{active:textualOverlay.length>0||visibleOverlays.length>0,
    textualLines:textualOverlay,visibleElements:visibleOverlays},canvas};
}
function writeExclusive(outputDir, fileName, bytes) {
  const target=path.join(outputDir,fileName); const fd=fs.openSync(target,'wx');
  try { fs.writeSync(fd,bytes); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  return {path:target,bytes:bytes.length,sha256:render.digest(bytes)};
}
function writeJsonExclusive(outputDir, fileName, value) {
  return writeExclusive(outputDir,fileName,Buffer.from(`${JSON.stringify(value,null,2)}\n`,'utf8'));
}
function checkPage(getExistingPage, page, expectedUrl, didNavigate) {
  if (getExistingPage() !== page) block('existingPage object identity was substituted');
  if (didNavigate()) block('existing page main frame navigated during preview');
  if (page.url() !== expectedUrl) block('existing page URL changed during preview');
}
function checkState(state, expectedUrl, expectedTurn) {
  if (!state || state.url !== expectedUrl) block('observed page URL differs from pinned same-page target');
  if (state.overlay?.active) block('overlay or loading text observed; preview blocked');
  if (!Array.isArray(state.turnLines) || !state.turnLines.length) block('visible turn text missing');
  if (JSON.stringify(state.turnLines) !== JSON.stringify(expectedTurn)) block('visible turn changed or differs from prior host diagnostic');
  if (!state.canvas?.visible || state.canvas.width < 1 || state.canvas.height < 1) block('visible canvas unavailable');
}
function withTimeout(promise, timeoutMs, label) {
  let timer;
  return Promise.race([Promise.resolve(promise),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(`${label} timeout`)),timeoutMs);})])
    .finally(()=>clearTimeout(timer));
}
async function runExistingPagePreview({ existingPageProvider, outputDir, expectedUrl = priorDiagnostic.pageUrl,
  attemptId = makeAttemptId(), timeoutMs = 8000, sampleGapMs = 100 }) {
  if (typeof existingPageProvider !== 'function') block('an existingPage provider is required');
  if (!fs.existsSync(outputDir) || !fs.statSync(outputDir).isDirectory()) block('preview output directory must already exist');
  if (!/^C22-T04-PREVIEW-[0-9TZ-]+-[a-f0-9]{18}$/.test(attemptId)) block('attemptId format invalid');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 30000) block('timeoutMs must be 1000..30000');
  if (!Number.isInteger(sampleGapMs) || sampleGapMs < 0 || sampleGapMs > 2000) block('sampleGapMs must be 0..2000');
  const page=existingPageProvider();
  if (!page || typeof page.url!=='function' || typeof page.evaluate!=='function' || typeof page.screenshot!=='function' ||
      typeof page.on!=='function' || typeof page.off!=='function' || typeof page.mainFrame!=='function') block('already-open Playwright Page API required');
  if (page.url()!==expectedUrl) block('supplied existing page URL does not match exact expected URL');
  const report={taskKey:KEY,attemptId,mode:'same-page-full-compositor-preview',pageUrl:expectedUrl,
    workflow:'STOP',p8:'HOLD',live:false,runtimeQualified:false,clickCount:0,approvalPath:false,
    pointAuthorized:false,pointCommitAllowed:false,mapStateEstablished:false,turnChanged:'NOT_OBSERVED',
    canvasReadbackUsed:false,hostSourcePin:{path:HOST_MODULE,...hostPin},renderSourcePin:{path:RENDER_MODULE,...renderPin},
    priorDiagnostic:{path:PRIOR_DIAGNOSTIC_PATH,...priorPin,status:priorDiagnostic.status,
      canvasReadbackBlank:priorDiagnostic.canvasReadback.pixels.blankSurface,
      turnLines:priorDiagnostic.turnTextStart,turnChanged:priorDiagnostic.turnChanged},
    preview:null};
  let claimMade=false; let didNavigate=false; const mainFrame=page.mainFrame();
  const onNavigated=frame=>{if(frame===mainFrame)didNavigate=true;};
  try {
    const claim=writeJsonExclusive(outputDir,`${attemptId}.claim.json`,{taskKey:KEY,attemptId,createdUtc:new Date().toISOString(),state:'CLAIMED_ONCE'});
    claimMade=true; report.claim=claim;
    page.on('framenavigated',onNavigated);
    const checkIdentity=()=>checkPage(existingPageProvider,page,expectedUrl,()=>didNavigate);
    checkIdentity();
    const state1=await withTimeout(page.evaluate(inspectVisiblePage),timeoutMs,'initial page inspection');
    const expectedTurn=priorDiagnostic.turnTextStart;
    checkState(state1,expectedUrl,expectedTurn); checkIdentity();
    const first=Buffer.from(await withTimeout(page.screenshot({type:'png',fullPage:true,timeout:timeoutMs}),timeoutMs,'first full-page screenshot'));
    const firstDigest=host.sha256(first); checkIdentity();
    if (!render.summarizePng(first).nonEmpty) block('first full-page compositor screenshot is blank');
    if (sampleGapMs) await new Promise(resolve=>setTimeout(resolve,sampleGapMs));
    checkIdentity();
    const state2=await withTimeout(page.evaluate(inspectVisiblePage),timeoutMs,'second page inspection');
    checkState(state2,expectedUrl,expectedTurn);
    if (JSON.stringify(state1.canvas)!==JSON.stringify(state2.canvas)) block('canvas geometry/identity changed between preview samples');
    checkIdentity();
    const second=Buffer.from(await withTimeout(page.screenshot({type:'png',fullPage:true,timeout:timeoutMs}),timeoutMs,'second full-page screenshot'));
    const secondDigest=host.sha256(second); checkIdentity();
    if (!first.equals(second)) block('two full-page compositor PNG samples did not agree byte-for-byte');
    if (!render.summarizePng(second).nonEmpty) block('second full-page compositor screenshot is blank');
    const state3=await withTimeout(page.evaluate(inspectVisiblePage),timeoutMs,'final page inspection');
    checkState(state3,expectedUrl,expectedTurn);
    if (JSON.stringify(state2.canvas)!==JSON.stringify(state3.canvas)) block('canvas geometry/identity changed after preview samples');
    checkIdentity();
    const png=writeExclusive(outputDir,`${attemptId}-full-page.png`,first);
    report.status='PREVIEW_READY_FOR_HUMAN_DECISION'; report.preview=png;
    report.samePlaywrightPageObject=true;
    report.samples={required:2,firstSha256:firstDigest,secondSha256:secondDigest,agree:firstDigest===secondDigest,
      stateSamples:3,turnLines:expectedTurn,overlayActive:false,canvasSignature:state1.canvas};
    report.turnChanged=false; report.createdUtc=new Date().toISOString();
    writeJsonExclusive(outputDir,`${attemptId}-result.json`,report);
    return report;
  } catch(error) {
    report.status='BLOCK_SAME_PAGE_PREVIEW'; report.reason=String(error?.message||error);
    report.turnChanged='NOT_ESTABLISHED'; report.createdUtc=new Date().toISOString();
    if (claimMade) { try { writeJsonExclusive(outputDir,`${attemptId}-result.json`,report); } catch(e) { report.resultWriteError=String(e?.message||e); } }
    return report;
  } finally { try { page.off('framenavigated',onNavigated); } catch {} }
}
module.exports={KEY,HOST_MODULE,HOST_SHA256,RENDER_MODULE,RENDER_SHA256,PRIOR_DIAGNOSTIC_PATH,PRIOR_DIAGNOSTIC_SHA256,
  makeAttemptId,inspectVisiblePage,runExistingPagePreview};
