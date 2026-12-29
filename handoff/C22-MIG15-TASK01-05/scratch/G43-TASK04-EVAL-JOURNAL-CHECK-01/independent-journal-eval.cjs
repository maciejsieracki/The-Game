'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const op = require('../G43-TASK04-OP-CLICK-OUTCOME-JOURNAL-01/same-page-city-host.cjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'g43-journal-eval-'));
const url = 'http://127.0.0.1:5000/index.html';
const png = Buffer.from('stable-map-png');
const pngHash = op.sha256(png);
const before = { verdict: 'READ_RETURNED', reading: { count: 0 }, returnedToMap: true, turnUnchanged: true };
const after = { verdict: 'READ_RETURNED', reading: { count: 1 }, returnedToMap: true, turnUnchanged: true };
let n = 0;
function make({ rejectClick = false, noClick = false, inputLines = null } = {}) {
  const log = [];
  const page = { url: () => url, async screenshot() { return png; }, mouse: { async click(...args) { log.push(['click', args]); if (rejectClick) throw Error('ack timeout'); } } };
  if (noClick) delete page.mouse.click;
  const lines = inputLines ? [...inputLines] : ['12,34', `APPROVE run${n} ${pngHash} 12,34`];
  const attemptId = `run${n++}`;
  const outputDir = path.join(root, attemptId);
  fs.mkdirSync(outputDir);
  return { log, attemptId, outputDir, args: { page, cityStep: { async runCityListStep() { return log.some(e => e[0] === 'click') ? after : before; } },
    assertCanvasReady: async () => ({ hit: true }), attemptId, outputDir, timeoutMs: 5000,
    readLine: async () => lines.shift() ?? { timedOut: true }, expectedUrl: url,
    savePng: (p,b) => fs.writeFileSync(p,b), journalWriter: op.appendDurableClickJournal } };
}
function records(dir) { return fs.readFileSync(path.join(dir,'click-outcome.jsonl'),'utf8').trim().split('\n').map(JSON.parse); }
(async () => {
  // Rejected promise after invocation: one possible dispatch, terminal UNKNOWN, never retried.
  const a = make({ rejectClick: true });
  await assert.rejects(() => op.runPageSequence(a.args), e => e.clickOutcome === 'UNKNOWN' && e.clickCount === 1);
  assert.equal(a.log.filter(e => e[0] === 'click').length, 1);
  assert.deepEqual(records(a.outputDir).map(r => r.state), ['INTENT','UNKNOWN']);

  // Missing call method is a true pre-call refusal; no intent or click is created.
  const b = make({ noClick: true });
  await assert.rejects(() => op.runPageSequence(b.args), e => e.clickOutcome === 'REFUSED' && e.clickCount === 0);
  assert.equal(b.log.filter(e => e[0] === 'click').length, 0);
  assert.equal(fs.existsSync(path.join(b.outputDir,'click-outcome.jsonl')), false);

  // INTENT write failure blocks dispatch. Inject writer failure before writing.
  const c = make(); c.args.journalWriter = () => { throw Error('intent storage unavailable'); };
  await assert.rejects(() => op.runPageSequence(c.args), e => e.clickOutcome === 'REFUSED' && e.clickCount === 0);
  assert.equal(c.log.filter(e => e[0] === 'click').length, 0);

  // Final journal failure after resolved click remains UNKNOWN with count 1/no retry.
  const d = make(); let writes = 0;
  d.args.journalWriter = (dir, row) => { if (++writes === 2) throw Error('terminal fsync failed'); op.appendDurableClickJournal(dir,row); };
  await assert.rejects(() => op.runPageSequence(d.args), e => e.clickOutcome === 'UNKNOWN' && e.clickCount === 1);
  assert.equal(d.log.filter(e => e[0] === 'click').length, 1);
  assert.deepEqual(records(d.outputDir).map(r => r.state), ['INTENT']);

  // Timeout / absent approval cannot get to a click (coordinate input was received).
  const e = make({ inputLines: ['12,34', { timedOut: true }] });
  await assert.rejects(() => op.runPageSequence(e.args), /approval/);
  assert.equal(e.log.filter(x => x[0] === 'click').length, 0);
  assert.equal(fs.existsSync(path.join(e.outputDir,'click-outcome.jsonl')), false);

  // Explicit approval absence likewise blocks before intent and dispatch.
  const f = make({ inputLines: ['12,34'] });
  await assert.rejects(() => op.runPageSequence(f.args), /approval/);
  assert.equal(f.log.filter(x => x[0] === 'click').length, 0);

  // A second independent invocation has a fresh unpredictable run id and attempt dir.
  const g = make();
  await op.runPageSequence(g.args);
  const h = make();
  await op.runPageSequence(h.args);
  assert.notEqual(g.attemptId, h.attemptId);
  assert.notEqual(g.outputDir, h.outputDir);
  assert.equal(g.log.filter(x => x[0] === 'click').length, 1);
  assert.equal(h.log.filter(x => x[0] === 'click').length, 1);

  // File-level intent durability: actual append writer fsyncs each record descriptor.
  const actual = make();
  const fsync = fs.fsyncSync; let syncs = 0;
  fs.fsyncSync = fd => { syncs++; return fsync(fd); };
  try { op.appendDurableClickJournal(actual.outputDir, { state: 'INTENT', attemptId: actual.attemptId }); }
  finally { fs.fsyncSync = fsync; }
  assert.equal(syncs, 1);
  assert.equal(records(actual.outputDir)[0].state, 'INTENT');

  // Source contract: make the host-output parent recursively, then use an exclusive
  // child mkdir with an attempt ID that includes 64 random bits.
  const source = fs.readFileSync(require.resolve('../G43-TASK04-OP-CLICK-OUTCOME-JOURNAL-01/same-page-city-host.cjs'),'utf8');
  assert.match(source, /randomBytes\(8\)/);
  assert.match(source, /fs\.mkdirSync\(hostOutputDir, \{ recursive: true \}\);[\s\S]*?fs\.mkdirSync\(outDir, \{ recursive: false \}\);/);

  // Reusing the same attempt ID and journal directory does not deduplicate. A
  // fresh approval on a second invocation can dispatch a second click.
  const repeatDir = path.join(root, 'repeat-parent', 'repeat-attempt');
  fs.mkdirSync(repeatDir, { recursive: true });
  let clickInvocations = 0; let observedCities = 0;
  const repeatPage = { url: () => url, async screenshot() { return png; }, mouse: { async click() { clickInvocations++; observedCities = 1; } } };
  const repeatArgs = () => { const lines = ['12,34', `APPROVE repeat-attempt ${pngHash} 12,34`]; return { page: repeatPage, cityStep: { async runCityListStep() { return { verdict:'READ_RETURNED', reading:{count:observedCities}, returnedToMap:true, turnUnchanged:true }; } },
    assertCanvasReady: async () => ({ hit:true }), attemptId:'repeat-attempt', outputDir:repeatDir, timeoutMs:5000,
    readLine: async () => lines.shift(), expectedUrl:url,
    savePng:(p,b)=>fs.writeFileSync(p,b), journalWriter:op.appendDurableClickJournal }; };
  await op.runPageSequence(repeatArgs());
  await op.runPageSequence(repeatArgs());
  assert.equal(clickInvocations, 2, 'repeated same-attempt invocation is not guarded against duplicate dispatch');
  assert.deepEqual(records(repeatDir).map(r=>r.state), ['INTENT','ACKNOWLEDGED','INTENT','ACKNOWLEDGED']);

  console.log('PASS_OFFLINE_JOURNAL_EVAL: 9 scenarios; REPRODUCED duplicate dispatch on repeated same-attempt invocation');
  console.log(`tempRoot=${root}`);
})().catch(err => { console.error(err); process.exitCode = 1; });
