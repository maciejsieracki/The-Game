'use strict';

// G41 integration: compose the pinned G37 disposable loopback launch with the
// G40 first-city action in the SAME page lifetime. Host execution is opt-in.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const TASK_KEY = 'C22/MIG15/TASK04/G41/OP/FIRST-CITY-HOST-INTEGRATION/01';
const ROOT = path.resolve(__dirname, '..');
const G37_PATH = path.join(ROOT, 'G37-TASK01-OP-LOOPBACK-HOST-ENTRY-01', 'loopback-host-entry.cjs');
const G37_SHA256 = 'd535b372e87cec87f4fdc887c0933549fa312d28abf2fc4e70f9ea5bcf845e1f';
const ACTION_PATH = path.join(ROOT, 'G40-TASK04-OP-FOUNDING-CLICK-DRIVER-01', 'founding-click-driver.cjs');
const ACTION_SHA256 = 'd5c67946f36f6696fca51ad850f2946b9b85570e740843935c994c6dd67d0f86';
const HOST_RECORD_PATH = path.join(ROOT, 'host-8329-a.json');
const HOST_RECORD_SHA256 = '7d7aaf0e6309e8b2c647937c4f0debe7bbc5a906532b2d5e0a0ad22af322de25';
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function pinned(file, expected, label) {
  const bytes = fs.readFileSync(file), actual = digest(bytes);
  if (actual !== expected) throw new Error(`BLOCK: ${label} SHA-256 mismatch (${actual})`);
  return { path: file, bytes: bytes.length, sha256: actual };
}
function loadApis() {
  const pins = { g37: pinned(G37_PATH, G37_SHA256, 'G37'), action: pinned(ACTION_PATH, ACTION_SHA256, 'G40 action'), hostRecord: pinned(HOST_RECORD_PATH, HOST_RECORD_SHA256, '8329 host record') };
  const g37 = require(G37_PATH), action = require(ACTION_PATH);
  if (typeof g37.loadApis !== 'function' || typeof g37.preflight !== 'function' || typeof g37.listenLoopback !== 'function' || typeof g37.closeServer !== 'function') throw new Error('BLOCK: G37 public host exports unavailable');
  if (typeof action.validateFirstCityTransition !== 'function') throw new Error('BLOCK: G40 public founding validator unavailable');
  if (typeof action.verifyPins !== 'function') throw new Error('BLOCK: G40 public pin verifier unavailable');
  pins.founding = action.verifyPins();
  pins.g37Dependencies = g37.loadApis().pins;
  return { g37, action, pins };
}

// These are public, human-readable UI clues. Never read app globals or game state.
function parseVisibleCityCount(text) {
  if (typeof text !== 'string') return { ok: false, reason: 'body text unavailable' };
  const found = [];
  const patterns = [
    /(?:miasta\s*(?:gracza|twoje)?|cities)\s*[:(]\s*(\d+)/giu,
    /(?:miasta\s*(?:gracza|twoje)?|cities)\s+(\d+)/giu,
    /(?:^|\n)\s*(\d+)\s+(?:miasto|miasta|miast|cities)\b/giu,
  ];
  for (const re of patterns) for (const m of text.matchAll(re)) found.push({ count: Number(m[1]), clue: m[0].trim() });
  const unique = [...new Map(found.map(x => [`${x.count}|${x.clue.toLocaleLowerCase()}`, x])).values()];
  if (unique.length !== 1) return { ok: false, reason: unique.length ? 'ambiguous visible city-count clues' : 'no explicit visible city-count clue', candidates: unique };
  return { ok: true, ...unique[0] };
}
function validatePoint(x, y) {
  if (x == null || y == null || !Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) return { ok: false, reason: 'map point missing; require human visual selection from screenshot' };
  return { ok: true, x: Number(x), y: Number(y) };
}
async function readPublicCount(page) {
  const text = await page.locator('body').innerText();
  return { ...parseVisibleCityCount(text), bodyText: text };
}
async function diagnostic(page, count, reason, outputDir) {
  fs.mkdirSync(outputDir, { recursive: true });
  const imagePath = path.join(outputDir, 'first-city-map-diagnostic.png');
  const metaPath = path.join(outputDir, 'first-city-map-diagnostic.json');
  await page.screenshot({ path: imagePath, fullPage: false });
  const screenshotSha256 = digest(fs.readFileSync(imagePath));
  const clues = await page.evaluate(() => {
    const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    return Array.from(document.querySelectorAll('button,[role="button"],[role="status"],canvas,[aria-label],[title]'))
      .filter(visible).map(el => ({ tag: el.tagName, text: (el.innerText || el.getAttribute('aria-label') || el.title || '').trim().slice(0, 180), rect: (() => { const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; })() }))
      .filter(x => x.text || x.tag === 'CANVAS').slice(0, 160);
  });
  const record = { taskKey: TASK_KEY, result: 'DIAGNOSTIC_ONLY', reason, visibleCount: count, publicUiClues: clues, screenshot: imagePath, screenshotSha256, createdUtc: new Date().toISOString(), privateStateRead: false };
  fs.writeFileSync(metaPath, JSON.stringify(record, null, 2));
  return { imagePath, metaPath, record };
}
async function clickFirstCity({ page, action, x, y, reviewedPoint = false, reviewedMapSha256, outputDir, timeoutMs = 12000 }) {
  const count = await readPublicCount(page), point = validatePoint(x, y);
  if (!count.ok || count.count !== 0 || !point.ok || !reviewedPoint || !/^[a-f0-9]{64}$/i.test(reviewedMapSha256 || '')) {
    const reason = !count.ok ? count.reason : count.count !== 0 ? `first city requires visible count zero; saw ${count.count}` : !point.ok ? point.reason : !reviewedPoint ? 'map point lacks explicit host human-review acknowledgement' : 'reviewed map screenshot SHA-256 is required';
    const diag = await diagnostic(page, count, reason, outputDir);
    return { verdict: 'BLOCK_DIAGNOSTIC', reason, diagnostic: diag, clicked: false };
  }
  fs.mkdirSync(outputDir, { recursive: true });
  const mapPath = path.join(outputDir, 'first-city-map-before-action.png');
  await page.screenshot({ path: mapPath, fullPage: false });
  const currentMapSha256 = digest(fs.readFileSync(mapPath));
  if (currentMapSha256 !== reviewedMapSha256.toLowerCase()) {
    const diag = await diagnostic(page, count, 'current rendered map does not match the human-reviewed screenshot; no click attempted', outputDir);
    return { verdict: 'BLOCK_DIAGNOSTIC', reason: 'reviewed map screenshot SHA-256 mismatch', expectedMapSha256: reviewedMapSha256, currentMapSha256, diagnostic: diag, clicked: false };
  }
  // Reuse action 8525's canvas/overlay guard and validator, but derive the
  // count from the visible public body instead of requiring a missing selector.
  const ready = await action.assertCanvasReady(page, point.x, point.y);
  await page.mouse.click(point.x, point.y, { button: 'left', clickCount: 1, delay: 50 });
  const deadline = Date.now() + timeoutMs; let after;
  do { after = await readPublicCount(page); if (after.ok && after.count !== 0) break; await page.waitForTimeout(250); } while (Date.now() < deadline);
  const transition = action.validateFirstCityTransition(0, after.ok ? after.count : null, action.loadPinnedProducer());
  return { verdict: transition.verdict, before: { count: 0, clue: count.clue }, after: after.ok ? { count: after.count, clue: after.clue } : after, selectedPoint: point, canvasHitTest: ready.hit, clicked: true, producer: transition.producer || null, reason: transition.reason || null };
}
function parseArgs(argv) {
  const out = {};
  for (let i=0;i<argv.length;i++) { const k=argv[i]; if (k==='--host-run') { out.hostRun=true; continue; } if (k==='--point-reviewed') { out.pointReviewed=true; continue; } if (k.startsWith('--') && argv[i+1] && !argv[i+1].startsWith('--')) { out[k.slice(2)]=argv[++i]; continue; } throw new Error(`BLOCK: unknown/incomplete argument ${k}`); }
  return out;
}
async function runHost(args, env = process.env) {
  if (!args.hostRun) throw new Error('BLOCK: --host-run required');
  const apis = loadApis(), guard = apis.g37.preflight(env);
  if (!guard.ok) return { taskKey: TASK_KEY, result: 'BLOCK', phase: 'preflight', reason: guard.reason, chromeLaunched: false };
  let browser, server, report;
  try {
    const bufferApis = apis.g37.loadApis();
    const build = bufferApis.buffer.verifyInputs(path.resolve(env.C22_BUILD_DIR || path.join(ROOT, 'host-task14-cfbe3ae0-02')));
    server = bufferApis.buffer.createPinnedServer(build.files);
    const port = await apis.g37.listenLoopback(server), origin = `http://127.0.0.1:${port}`;
    const pw = require(require.resolve(env.C22_PLAYWRIGHT_MODULE));
    browser = await pw.chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true, args: ['--mute-audio','--disable-background-networking','--disable-component-update','--disable-sync','--no-default-browser-check','--no-first-run'] });
    const context = await browser.newContext({ serviceWorkers: 'block' }), page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(`${origin}/`) ? route.continue() : route.abort());
    const targetClient = await browser.newBrowserCDPSession();
    try {
      const { targetInfos } = await targetClient.send('Target.getTargets');
      const pages = browser.contexts().flatMap(c => c.pages()).map(p => ({ url:p.url(), page:p }));
      const binding = bufferApis.buffer.checkBlankTarget(targetInfos, pages); if (!binding.ok) throw new Error(`BLOCK: ${binding.reason}`);
      const cdp = await binding.page.context().newCDPSession(binding.page);
      try {
        await cdp.send('Page.enable');
        const capture = await bufferApis.buffer.captureBeforeNavigation({ cdp, page:binding.page, gameUrl:`${origin}/index.html`, targetId:binding.targetId });
        if (!capture.ok) throw new Error(`BLOCK: original response capture: ${capture.reason}`);
        const ui14 = apis.g37.loadApis().runUi14FirstTurn(binding.page);
        const firstTurn = await ui14;
        let founding;
        if (args.x == null || args.y == null || args['point-reviewed'] !== true && !args.pointReviewed) {
          const count = await readPublicCount(binding.page);
          const diag = await diagnostic(binding.page, count, 'No host-reviewed unique legal map point was provided; no click was attempted.', path.resolve(args['diagnostic-dir'] || __dirname));
          founding = { verdict: 'BLOCK_DIAGNOSTIC', clicked: false, reason: 'human must inspect screenshot and select exactly one legal point', diagnostic: diag };
        } else founding = await clickFirstCity({ page:binding.page, action:apis.action, x:Number(args.x), y:Number(args.y), reviewedPoint:true, reviewedMapSha256:args['map-sha256'], outputDir:path.resolve(args['diagnostic-dir'] || __dirname) });
        report = { taskKey:TASK_KEY, result:founding.verdict==='FIRST_CITY_CONFIRMED'?'OBSERVED':'BLOCK', phase:'loopback-ui14-first-city', createdUtc:new Date().toISOString(), disposableCopyId:env.C22_DISPOSABLE_COPY_ID, server:{host:'127.0.0.1',port}, targetId:binding.targetId, capture, ui14:firstTurn, founding, pins:{...apis.pins,g32Ui:bufferApis.pins}, chromeLaunched:true, chromeHeadless:true, audioMuted:true, workflow:'STOP', p8:'HOLD', live:false, runtimePassClaim:false };
      } finally { await cdp.detach().catch(()=>{}); }
    } finally { await targetClient.detach().catch(()=>{}); }
  } catch (error) { report = { taskKey:TASK_KEY, result:'BLOCK', phase:'host-integration', reason:error.message, chromeLaunched:Boolean(browser), workflow:'STOP', p8:'HOLD', live:false, runtimePassClaim:false }; }
  finally { if(browser) await browser.close().catch(error=>{ report={...report,result:'BLOCK',cleanupError:error.message}; }); try { await apis.g37.closeServer(server); } catch(error) { report={...report,result:'BLOCK',cleanupError:error.message}; } }
  return report;
}
if (require.main === module) { try { const args=parseArgs(process.argv.slice(2)); if (!args.hostRun) throw new Error('usage: node first-city-host-integration.cjs --host-run [--x CSS_PX --y CSS_PX]'); runHost(args).then(r=>{process.stdout.write(JSON.stringify(r,null,2)+'\n');if(r.result!=='OBSERVED')process.exitCode=2;}).catch(e=>{process.stderr.write(`${e.stack||e}\n`);process.exitCode=2;}); } catch(e) { process.stderr.write(`${e.message}\n`);process.exitCode=2; } }
module.exports={TASK_KEY,G37_PATH,G37_SHA256,ACTION_PATH,ACTION_SHA256,HOST_RECORD_PATH,HOST_RECORD_SHA256,loadApis,parseVisibleCityCount,validatePoint,readPublicCount,diagnostic,clickFirstCity,parseArgs,runHost};
