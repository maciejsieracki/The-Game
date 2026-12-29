'use strict';

// Host-only identity probe. It attaches to an existing approved Chrome tab;
// it never starts Chrome, seeds game state, writes a save, or edits the page.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK01/G30/OP/HOTSEAT-OFFER-IDENTITY/01';
const BUILD_ID = 'cfbe-task14-6d5853d1';
const OBSERVER_NAME = '__CFBE_OFFER_IDENTITY_OBSERVER__';
const PLAYWRIGHT_VERSION = '1.56.1';
const BUILD_DIR = process.env.C22_BUILD_DIR || path.resolve(__dirname, '../host-task14-cfbe3ae0-02');
const BUILD_PINS = [
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
];

const sha256 = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function verifyBuild() {
  return BUILD_PINS.map(pin => {
    const file = path.join(BUILD_DIR, pin.name);
    if (!fs.existsSync(file)) throw new Error(`BLOCK: missing build file ${pin.name}`);
    const actual = { name: pin.name, bytes: fs.statSync(file).size, sha256: sha256(file) };
    if (actual.bytes !== pin.bytes || actual.sha256 !== pin.sha256) throw new Error(`BLOCK: build pin mismatch for ${pin.name}`);
    return actual;
  });
}
function newRunDir() {
  const root = path.join(__dirname, 'runs');
  fs.mkdirSync(root, { recursive: true });
  const name = `${new Date().toISOString().replace(/[-:.]/g, '')}-${crypto.randomBytes(4).toString('hex')}`;
  const dir = path.join(root, name);
  fs.mkdirSync(dir, { recursive: false });
  return dir;
}
function projectRows(rows, ids, allowMissing = false) {
  if (!Array.isArray(rows)) throw new Error('BLOCK: observer omitted a required offer collection');
  return ids.map(id => {
    const row = rows.find(item => item && item.id === id);
    if (!row && allowMissing) return { id, marker: null, status: 'missing' };
    if (!row || typeof row.marker !== 'string' || !row.marker) throw new Error(`BLOCK: fixture ID ${id} is not present with an opaque marker`);
    return { id, marker: row.marker, status: row.status || 'pending' };
  }).sort((a, b) => a.id.localeCompare(b.id));
}
function contractCheck() {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
  if (manifest.dependencies['playwright-core'] !== PLAYWRIGHT_VERSION) throw new Error('BLOCK: package manifest dependency pin mismatch');
  const source = fs.readFileSync(__filename, 'utf8');
  for (const token of ['connectOverCDP', 'C22_HOST_FLOCK_HELD', OBSERVER_NAME, '.civ-ihd-item[data-id]', '.sp-event[data-id]']) {
    if (!source.includes(token)) throw new Error(`BLOCK: runner lacks required guard ${token}`);
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', chromeLaunched: false, buildDir: BUILD_DIR, buildFiles: verifyBuild() }, null, 2) + '\n');
}

async function hostRun() {
  const report = {
    taskKey: TASK_KEY, mode: 'attached-approved-host-chrome', startedUtc: new Date().toISOString(),
    status: 'BLOCK', exitCode: 2, buildId: BUILD_ID, buildFiles: [], fixtureId: null,
    before: null, after: null, staleAction: 'reject', resolverEvents: [], reason: null,
  };
  const outDir = newRunDir();
  report.outputDir = outDir;
  const save = () => fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'w' });
  let browser;
  try {
    if (process.env.C22_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: C22_HOST_FLOCK_HELD=1 required while the shared host flock is held');
    const cdpEndpoint = process.env.C22_CDP_ENDPOINT;
    if (!cdpEndpoint) throw new Error('BLOCK: C22_CDP_ENDPOINT must identify an already-running approved host Chrome');
    report.buildFiles = verifyBuild();
    const pw = require('playwright-core');
    const dependency = require('playwright-core/package.json');
    if (dependency.version !== PLAYWRIGHT_VERSION) throw new Error(`BLOCK: playwright-core version ${dependency.version}; expected ${PLAYWRIGHT_VERSION}`);
    browser = await pw.chromium.connectOverCDP(cdpEndpoint, { timeout: 15000 });
    const context = browser.contexts()[0];
    const page = context && context.pages().find(p => /^http:\/\/(127\.0\.0\.1|localhost):/.test(p.url()));
    if (!page) throw new Error('BLOCK: no loopback game tab in the attached Chrome context');
    const initial = await page.evaluate(observerName => {
      const obs = window[observerName];
      if (!obs || typeof obs.snapshot !== 'function' || typeof obs.events !== 'function') return { missingObserver: true };
      const snapshot = obs.snapshot();
      return { buildId: obs.buildId, snapshot, events: obs.events() };
    }, OBSERVER_NAME);
    if (initial.missingObserver) throw new Error(`BLOCK: read-only ${OBSERVER_NAME} is unavailable on the exact build`);
    if (initial.buildId !== BUILD_ID) throw new Error(`BLOCK: observer build ID is ${initial.buildId || 'missing'}, expected ${BUILD_ID}`);
    const fixture = initial.snapshot && initial.snapshot.fixture;
    if (!fixture || fixture.id !== 'I-IDENTITY' || !Array.isArray(fixture.records)) throw new Error('BLOCK: disposable I-IDENTITY fixture is missing');
    const inbox = fixture.records.filter(r => r && r.surface === 'truce-inbox');
    const diplomacy = fixture.records.filter(r => r && r.surface === 'negotiation');
    if (inbox.length < 1 || diplomacy.length < 1) throw new Error('BLOCK: fixture needs one inbox offer and one diplomacy offer');
    const chosen = inbox[0];
    if (!chosen.id || !chosen.marker || !Number.isInteger(chosen.to)) throw new Error('BLOCK: inbox offer lacks recorded ID, opaque marker, or recipient seat');
    const seats = fixture.seatSequence;
    if (!Array.isArray(seats) || seats.length !== 3 || seats[0] !== chosen.to || seats[1] === chosen.to || seats[2] !== chosen.to) throw new Error('BLOCK: fixture must support normal handoff recipient -> other seat -> recipient');
    const handoffSelector = fixture.handoffSelector;
    if (typeof handoffSelector !== 'string' || !handoffSelector) throw new Error('BLOCK: fixture has no recorded normal hotseat handoff selector');

    const inboxIds = inbox.map(r => r.id);
    const diplomacyIds = diplomacy.map(r => r.id);
    if ([...inbox, ...diplomacy].some(r => !r.id || !r.marker) || new Set(inboxIds).size !== inboxIds.length || new Set(diplomacyIds).size !== diplomacyIds.length) {
      throw new Error('BLOCK: fixture contains missing or duplicate IDs/markers within a surface');
    }
    report.fixtureId = fixture.id;
    const stateProjection = (snapshot, allowMissing = false) => ({
      activeSeat: snapshot.activeSeat,
      inbox: projectRows(snapshot.pendingDiplomacyInbox, inboxIds, allowMissing),
      diplomacy: projectRows(snapshot.negotiations, diplomacyIds, allowMissing),
    });
    report.before = stateProjection(initial.snapshot);
    if (report.before.activeSeat !== chosen.to) throw new Error('BLOCK: recipient seat is not active before opening the fixture offer');
    const inboxRow = page.locator(`.sp-event[data-id="${chosen.id.replace(/["\\]/g, '\\$&')}"]`).first();
    if (!(await inboxRow.count())) throw new Error('BLOCK: recorded inbox offer is not visible as a normal UI row');
    const modal = page.locator('.civ-dip-pend:visible').first();
    if (!(await modal.count())) {
      await inboxRow.click();
      if (!(await modal.count())) throw new Error('BLOCK: normal UI did not open the pending-offer modal');
    }
    if (typeof chosen.visibleMarker !== 'string' || !chosen.visibleMarker || !(await modal.innerText()).includes(chosen.visibleMarker)) {
      throw new Error('BLOCK: modal does not show the fixture-recorded unique marker for the selected inbox offer');
    }
    const stale = await page.locator('.civ-dip-rej:visible').first().elementHandle();
    if (!stale) throw new Error('BLOCK: normal reject button for the selected offer is not visible');

    const recipientNegotiation = diplomacy.find(r => r.to === seats[0]);
    const otherNegotiation = diplomacy.find(r => r.to === seats[1]);
    if (!recipientNegotiation || !otherNegotiation) throw new Error('BLOCK: fixture needs a separate diplomacy proposal addressed to each hotseat seat');
    const ihdRow = page.locator(`.civ-ihd-item[data-id="${recipientNegotiation.id.replace(/["\\]/g, '\\$&')}"]`).first();
    if (!(await ihdRow.count()) || !(await inboxRow.count())) throw new Error('BLOCK: inbox and diplomacy records are not separately visible by their recorded IDs');
    if (await ihdRow.getAttribute('data-id') !== recipientNegotiation.id || await inboxRow.getAttribute('data-id') !== chosen.id) throw new Error('FAIL: rendered row ID does not match its fixture collection ID');

    const handoff = page.locator(handoffSelector).first();
    if (!(await handoff.count())) throw new Error('BLOCK: normal handoff control is not visible');
    await handoff.click();
    const otherSeat = await page.evaluate(name => ({ snapshot: window[name].snapshot(), events: window[name].events() }), OBSERVER_NAME);
    if (otherSeat.snapshot.activeSeat !== seats[1]) throw new Error('BLOCK: normal handoff did not activate the recorded other seat');
    const otherSeatRow = page.locator(`.civ-ihd-item[data-id="${otherNegotiation.id.replace(/["\\]/g, '\\$&')}"]`).first();
    if (!(await otherSeatRow.count()) || await otherSeatRow.getAttribute('data-id') !== otherNegotiation.id) throw new Error('FAIL: diplomacy row after handoff does not carry the recorded other-seat offer ID');
    if (!(await stale.isVisible()) || !(await stale.evaluate(el => el.isConnected))) throw new Error('BLOCK: original reject button node disappeared after handoff; stale-button rejection was not exercised');
    const beforeStaleEvents = otherSeat.events;
    await stale.click();
    await page.waitForTimeout(100);
    const afterStale = await page.evaluate(name => ({ snapshot: window[name].snapshot(), events: window[name].events() }), OBSERVER_NAME);
    report.after = stateProjection(afterStale.snapshot, true);
    const events = afterStale.events.slice(beforeStaleEvents.length);
    report.resolverEvents = events.filter(e => e && e.type === 'resolve').map(e => ({ type: e.type, id: e.id }));
    if (report.after.activeSeat !== seats[1]) throw new Error('FAIL: stale button changed the active hotseat player');
    if (JSON.stringify(report.after.inbox) !== JSON.stringify(report.before.inbox) || JSON.stringify(report.after.diplomacy) !== JSON.stringify(report.before.diplomacy)) {
      throw new Error('FAIL: stale button changed an inbox or diplomacy offer ID, marker, or status');
    }
    if (report.resolverEvents.length) throw new Error('FAIL: stale button reached a resolver during the other seat turn');
    report.status = 'PASS';
    report.exitCode = 0;
  } catch (error) {
    report.reason = error && error.message ? error.message : String(error);
    report.status = report.reason.startsWith('FAIL:') ? 'FAIL' : 'BLOCK';
    report.exitCode = report.status === 'FAIL' ? 1 : 2;
  } finally {
    report.endedUtc = new Date().toISOString();
    save();
    if (browser) await browser.close();
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, exitCode: report.exitCode, outputDir: outDir, reason: report.reason }) + '\n');
  if (report.exitCode) process.exitCode = report.exitCode;
}

if (process.argv[2] === '--contract-check') contractCheck();
else if (process.argv[2] === '--host-run') hostRun().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 2; });
else {
  process.stderr.write('usage: node runner.cjs --contract-check | --host-run\n');
  process.exitCode = 2;
}
