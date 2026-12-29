'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { classify } = require('./observer.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const BUILD = path.join(ROOT, 'scratch', 'host-task14-cfbe3ae0-02', 'index.html');
const PIN = { bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' };
const PW_PATH = path.join(ROOT, 'scratch', 'G30-host-pw1561', 'node_modules', 'playwright-core');
const TASK_KEY = 'C22/MIG15/TASK01/G42/OP/PUBLIC-INBOX-PAIR/01';
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

function preflight() {
  if (!fs.existsSync(BUILD)) throw new Error('BLOCK: frozen index missing');
  const got = { bytes: fs.statSync(BUILD).size, sha256: sha(BUILD) };
  if (got.bytes !== PIN.bytes || got.sha256 !== PIN.sha256) throw new Error(`BLOCK: frozen index pin mismatch ${JSON.stringify(got)}`);
  const source = fs.readFileSync(BUILD, 'utf8');
  const required = [
    'function $Tt(n)', 'data-inbox-id="', 'data-inbox-open="',
    'n.pendingInboxOffers??[]', 'function qTt(n)', 'data-negot-id="',
    'function _Tt(n)', 'da-negot-actionbar da-negot-actionbar--package',
    'data-negot-act="accept-package"', 'data-negot-act="reject-package"',
  ];
  const missing = required.filter(x => !source.includes(x));
  if (missing.length) throw new Error(`BLOCK: frozen template markers missing: ${missing.join(', ')}`);
  const barStart = source.indexOf('function _Tt(n)');
  const inboxStart = source.indexOf('function $Tt(n)');
  const diploStart = source.indexOf('function qTt(n)');
  const evtStart = source.indexOf('function evt(n)');
  const staticSourceFacts = {
    inboxRendererUsesPendingInboxOffers: source.slice(evtStart, source.indexOf('function nvt(n)', evtStart)).includes('n.pendingInboxOffers??[]'),
    inboxIdAndOpenControlUseInboxEntryId: source.slice(inboxStart, source.indexOf('function evt(n)', inboxStart)).includes('data-inbox-id="\'+Oa(n.id)') && source.slice(inboxStart, source.indexOf('function evt(n)', inboxStart)).includes('data-inbox-open="\'+Oa(n.id)'),
    negotiationRendererUsesNegotiationEntryId: source.slice(diploStart, barStart).includes('data-negot-id="\'+Oa(n.id)'),
    packageBarUsesPendingNegotiations: source.slice(barStart, inboxStart).includes('n.pendingNegotiations??[]'),
    packageBarReferencesPendingInboxOffers: source.slice(barStart, inboxStart).includes('pendingInboxOffers'),
    packageBarHasOfferSpecificIdAttribute: /data-negot-actionbar[^]{0,800}?data-(?:inbox|negot)-id=/.test(source.slice(barStart, inboxStart)),
  };
  const pkg = JSON.parse(fs.readFileSync(path.join(PW_PATH, 'package.json'), 'utf8'));
  if (pkg.version !== '1.56.1') throw new Error(`BLOCK: playwright-core version ${pkg.version}`);
  return { frozenIndex: { path: path.relative(ROOT, BUILD).replaceAll('\\', '/'), ...got }, markers: required, staticSourceFacts,
    playwrightCoreVersion: pkg.version, productRuntimeClaim: false };
}

function fixture(idInbox, idNegotiation, activeLabel = 'Player Seven', extra = {}) {
  // Exact public renderer attribute shapes from frozen $Tt/qTt/_Tt; no event row and no event handler.
  const inbox = [{ id: idInbox, text: `Oczekuje Player Eight 2 iron for 3 gold`, openIds: [idInbox], parentClass: 'da-col da-col-negot' }];
  const negotiations = [{ id: idNegotiation, text: `Their offer Package 2 iron for 3 gold`, direction: 'incoming', linked: 'they' }];
  const actionBars = [{ className: 'da-negot-actionbar da-negot-actionbar--package', text: 'Decision for entire package Accept package Reject package', ids: [], buttons: [{action:'accept-package'},{action:'reject-package'}] }];
  return { inbox: extra.inbox || inbox, negotiations: extra.negotiations || negotiations, actionBars,
    activePlayerLabels: extra.activePlayerLabels === undefined ? [activeLabel] : extra.activePlayerLabels };
}
function selfTest() {
  const cases = [
    ['distinct-inbox-and-negotiation-ids', fixture('inbox-71','neg-71'), 'BLOCK'],
    ['equal-ids-still-no-active-player-key', fixture('shared-71','shared-71'), 'BLOCK'],
    ['duplicate-inbox-id', fixture('same','neg-x', 'Player Seven', { inbox: [{id:'same',text:'a'},{id:'same',text:'b'}] }), 'BLOCK'],
    ['ambiguous-active-player', fixture('shared','shared','', { activePlayerLabels: [] }), 'BLOCK'],
    ['faithful-template-observation-stays-blocked', fixture('same','same'), 'BLOCK'],
  ];
  const results = cases.map(([name, snapshot, expected]) => {
    const result = classify(snapshot);
    return { name, expected, actual: result.verdict, pass: result.verdict === expected, result };
  });
  if (results.some(r => !r.pass)) throw new Error(`FAIL: observer self-test ${JSON.stringify(results)}`);
  return results;
}
function hostGuard() {
  for (const k of ['CFBE_HOST_FLOCK_HELD','CFBE_HOST_HEADLESS','CFBE_HOST_SANDBOX','CFBE_HOST_MUTE']) if (process.env[k] !== '1') throw new Error(`BLOCK: ${k}=1 required`);
  const endpoint = process.env.CFBE_CDP_ENDPOINT;
  const target = process.env.CFBE_TARGET_PAGE_URL;
  if (!endpoint || !target) throw new Error('BLOCK: set approved loopback CDP endpoint and the already-open exact target page URL');
  const u = new URL(endpoint), t = new URL(target);
  if (u.protocol !== 'http:' || !['127.0.0.1','localhost','::1'].includes(u.hostname)) throw new Error('BLOCK: CDP endpoint must be loopback HTTP');
  return { endpoint: u.toString(), target: t.toString() };
}
async function hostRun() {
  const outRoot = path.join(__dirname, 'runs'); fs.mkdirSync(outRoot, {recursive:true});
  const out = path.join(outRoot, `${new Date().toISOString().replace(/[-:.]/g,'')}-${crypto.randomBytes(4).toString('hex')}`); fs.mkdirSync(out);
  const report = { taskKey: TASK_KEY, mode: 'read-only-public-dom-observation', status: 'BLOCK', startedUtc: new Date().toISOString(), productClaim: false };
  const save = () => fs.writeFileSync(path.join(out,'result.json'), JSON.stringify(report,null,2)+'\n');
  let browser;
  try {
    report.pins = preflight(); report.selfTests = selfTest(); const guard = hostGuard();
    const {chromium} = require(PW_PATH); browser = await chromium.connectOverCDP(guard.endpoint);
    const pages = browser.contexts().flatMap(c => c.pages()).filter(p => p.url() === guard.target);
    if (pages.length !== 1) throw new Error(`BLOCK: expected exactly one already-open target page; found ${pages.length}`);
    const page = pages[0];
    report.target = { url: page.url(), title: await page.title(), note: 'URL selected by host operator; CDP runner did not navigate or open pages.' };
    report.publicSnapshot = await page.evaluate(() => {
      const clean = v => String(v || '').replace(/\s+/g,' ').trim();
      const visible = el => { const r=el.getBoundingClientRect(),s=getComputedStyle(el); return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'; };
      const txt = el => clean(el.innerText || el.textContent || '');
      return {
        inbox: [...document.querySelectorAll('[data-inbox-id]')].filter(visible).map(el=>({id:el.getAttribute('data-inbox-id'),text:txt(el),openIds:[...el.querySelectorAll('[data-inbox-open]')].map(b=>b.getAttribute('data-inbox-open')),className:el.className})),
        negotiations: [...document.querySelectorAll('.da-negot[data-negot-id]')].filter(visible).map(el=>({id:el.getAttribute('data-negot-id'),text:txt(el),direction:el.classList.contains('incoming')?'incoming':'other',linked:el.getAttribute('data-negot-linked')})),
        actionBars: [...document.querySelectorAll('.da-negot-actionbar')].filter(visible).map(el=>({className:el.className,text:txt(el),ids:[...el.attributes].filter(a=>/(?:^|-)id$/i.test(a.name)).map(a=>[a.name,a.value]),buttons:[...el.querySelectorAll('[data-negot-act]')].map(b=>({action:b.getAttribute('data-negot-act'),text:txt(b)}))})),
        activePlayerLabels: [...document.querySelectorAll('.da-card.you .da-civname')].filter(visible).map(txt),
      };
    });
    report.classification = classify(report.publicSnapshot);
    report.status = report.classification.verdict === 'BLOCK' ? 'BLOCK' : 'OBSERVATION_ONLY';
    report.note = 'Read-only public DOM snapshot. No click, event dispatch, internal callback, state write, or page navigation was performed.';
  } catch (e) { report.failure = e.message || String(e); }
  finally { if(browser) await browser.close().catch(()=>{}); report.endedUtc=new Date().toISOString(); save(); }
  process.stdout.write(JSON.stringify({taskKey:TASK_KEY,status:report.status,outputDir:out,productClaim:false})+'\n');
  if(report.status==='BLOCK') process.exitCode=2;
}
if (process.argv[2] === '--contract-check') {
  try { const pins=preflight(); const tests=selfTest(); process.stdout.write(JSON.stringify({taskKey:TASK_KEY,status:'OFFLINE_CONTRACT_OK',pins,tests,productClaim:false},null,2)+'\n'); }
  catch(e) { process.stderr.write((e.message||String(e))+'\n'); process.exitCode=2; }
} else if(process.argv[2] === '--host-run') hostRun().catch(e=>{process.stderr.write(`${e.stack||e}\n`);process.exitCode=2;});
else { process.stderr.write('usage: node runner.cjs --contract-check | --host-run\n'); process.exitCode=2; }
