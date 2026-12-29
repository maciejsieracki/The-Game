'use strict';
// C22/MIG15/TASK03/G43/OP/INDEXEDDB-RECEIPT-TEST/01
// Host-only live IndexedDB test. --contract-check is offline and never launches Chrome.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const KEY = 'C22/MIG15/TASK03/G43/OP/INDEXEDDB-RECEIPT-TEST/01';
const INPUT = path.resolve(__dirname, '../G43-TASK03-OP-SAVE-RECEIPT-PATCH-01');
const GRA = path.join(INPUT, 'gra');
const EVAL_REPORT = path.resolve(__dirname, '../G43-TASK03-EVAL-SAVE-RECEIPT-CHECK-01/REPORT.md');
const BASE_COMMIT = 'a190ec0f06fec342e5c3d2a9b85dcf579d7ae6b8';
const PLAYWRIGHT_VERSION = '1.61.0';
const VITE_VERSION = '5.4.21';
const TREE_MANIFEST_PIN = { bytes: 638741, sha256: 'be20fdc51dd9bea66faf55c66dbdc56a669b1a14edb55d1b845e56444100c396' };
const PATCH_PINS = [
  ['save-receipt-persistence.patch', 12648, '8b9028e03b2e7e775a53d6bf530724f45237ab55834ad70249d13b7e8d16a24f'],
  ['refusal-receipt-standalone.patch', 3459, '769ee78473a208a38eea09fe5a18e950b2754dc2c00a4dbb19f7c6d1d37e6900'],
];
const SOURCE_PINS = [
  ['src/game/save.ts', 59956, '0339cdcef3942035bfcb16e0bd05ea9aba5ca01f00726416e12c3e38979669ac'],
  ['src/main.ts', 3124483, '8aabd08ecc91c6aec200ea18e9e299c5fe89865fd2acc14d674d21686c3f91bf'],
  ['src/ui/sidePanelHud.ts', 69835, '076a390c22cf621b51d84a7657251901ec698aa887f352663bb8c76730a0a54c'],
  ['src/game/idb-storage.ts', 9178, '1bbdbe410b8d8649b336c9c1875c6dec0d4c8ea564122e27f6c862f1d9b92e3d'],
  ['package.json', 695, '8f273e51298f6dea2f949e68ca7fed309397fe657f917aab69cfead5d763b9c4'],
  ['package-lock.json', 73041, 'd3d517c5ba26aed50ea886e811312061d036bcdc39561db1eaa218a05f82c676'],
  ['vite.config.ts', 13096, 'f37fe7f3cbb83d59f34fdfb7f176f7b6b5060a0a09ad9cc4d3099dece24ef030'],
];
const BASE_SOURCE_PINS = [
  ['src/game/save.ts', 57213, '5c8e4768d049546e5e45bbeffc2c795bfee84c51461cb02439b0a7ce06e21c2c'],
  ['src/main.ts', 3120181, 'bfe79cbb55c7bb3d0ca7f2708be0b5c743c6f38fe842fc4038b8fe120dcb7998'],
  ['src/ui/sidePanelHud.ts', 69721, '7f12489d7c82090ee0f0d792e6c7057305949094102e8e062214ca64f481c93f'],
];
const EXPECTED_EVAL = { bytes: 4237, sha256: '326ec5e59d6335c8eafb720283414d80bd623699f20367a10571854f25a2767d' };
const RECEIPT_PREFIX = 'thegame.save.';
const META_PREFIX = 'thegame.savemeta.';
const DB_NAME = 'thegame-saves';
const STORE_NAME = 'kv';

const sha = data => crypto.createHash('sha256').update(data).digest('hex');
function filePin(file, bytes, digest) {
  if (!fs.existsSync(file)) throw new Error(`BLOCK: missing exact input ${file}`);
  const data = fs.readFileSync(file), actual = { bytes: data.length, sha256: sha(data) };
  if (actual.bytes !== bytes || actual.sha256 !== digest) throw new Error(`BLOCK: exact input pin mismatch ${file}: ${JSON.stringify(actual)}`);
  return actual;
}
function verifySourceTree() {
  const manifestPath = path.join(__dirname, 'source-tree-manifest.json');
  const pin = filePin(manifestPath, TREE_MANIFEST_PIN.bytes, TREE_MANIFEST_PIN.sha256);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.root !== 'scratch/G43-TASK03-OP-SAVE-RECEIPT-PATCH-01/gra') throw new Error('BLOCK: source-tree manifest root mismatch');
  const actual = [];
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      if (entry.isDirectory() && ['.git', 'node_modules', 'dist'].includes(entry.name)) continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.isFile()) { const data = fs.readFileSync(file); actual.push({ path: path.relative(GRA, file).replace(/\\/g, '/'), bytes: data.length, sha256: sha(data) }); }
    }
  };
  walk(GRA);
  if (actual.length !== manifest.files.length) throw new Error(`BLOCK: pinned source-tree file count changed (${manifest.files.length} expected, ${actual.length} found)`);
  for (let i = 0; i < actual.length; i++) {
    const a = actual[i], m = manifest.files[i];
    if (a.path !== m.path || a.bytes !== m.bytes || a.sha256 !== m.sha256) throw new Error(`BLOCK: source-tree pin mismatch at ${a.path || m.path}`);
  }
  return { ...pin, fileCount: actual.length, exclusions: manifest.exclusions };
}
function verifyInputs() {
  const patches = PATCH_PINS.map(([name, bytes, hash]) => ({ name, ...filePin(path.join(INPUT, name), bytes, hash) }));
  const sources = SOURCE_PINS.map(([name, bytes, hash]) => ({ name, ...filePin(path.join(GRA, name), bytes, hash) }));
  const baseSources = BASE_SOURCE_PINS.map(([name, bytes, hash]) => {
    const r = spawnSync('git', ['-C', GRA, 'show', `HEAD:${name}`], { encoding: null, windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
    if (r.status !== 0 || !r.stdout) throw new Error(`BLOCK: cannot read pinned cfbe+9537 base ${name}`);
    const actual = { name, bytes: r.stdout.length, sha256: sha(r.stdout) };
    if (actual.bytes !== bytes || actual.sha256 !== hash) throw new Error(`BLOCK: cfbe+9537 base source mismatch ${name}: ${JSON.stringify(actual)}`);
    return actual;
  });
  const exactDiff = spawnSync('git', ['-C', GRA, 'diff', '--binary', 'HEAD', '--', 'src/game/save.ts', 'src/main.ts', 'src/ui/sidePanelHud.ts'], { encoding: null, windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
  if (exactDiff.status !== 0 || sha(exactDiff.stdout) !== PATCH_PINS[0][2]) throw new Error('BLOCK: applied source diff does not match exact save-receipt-persistence.patch');
  const evalPin = filePin(EVAL_REPORT, EXPECTED_EVAL.bytes, EXPECTED_EVAL.sha256);
  const sourceTree = verifySourceTree();
  const head = spawnSync('git', ['-C', GRA, 'rev-parse', 'HEAD'], { encoding: 'utf8', windowsHide: true });
  if (head.status !== 0 || head.stdout.trim() !== BASE_COMMIT) throw new Error(`BLOCK: cfbe+9537 source base mismatch (${head.stderr || head.stdout || 'git unavailable'})`);
  const pkg = JSON.parse(fs.readFileSync(path.join(GRA, 'package.json'), 'utf8'));
  const lock = JSON.parse(fs.readFileSync(path.join(GRA, 'package-lock.json'), 'utf8'));
  if (lock.packages?.['node_modules/playwright']?.version !== PLAYWRIGHT_VERSION || lock.packages?.['node_modules/vite']?.version !== VITE_VERSION) {
    throw new Error('BLOCK: pinned Playwright/Vite lock versions mismatch');
  }
  return { baseCommit: BASE_COMMIT, baselineSources: baseSources, patchFiles: patches, appliedPatch: { bytes: exactDiff.stdout.length, sha256: sha(exactDiff.stdout) }, sourceFiles: sources, sourceTree, evalReport: evalPin, lock: { playwright: PLAYWRIGHT_VERSION, vite: VITE_VERSION, rootPackageName: pkg.name } };
}
function safeRunDir() {
  const root = path.join(__dirname, 'runs'); fs.mkdirSync(root, { recursive: true });
  const dir = path.join(root, `${new Date().toISOString().replace(/[-:.]/g, '')}-${crypto.randomBytes(6).toString('hex')}`);
  fs.mkdirSync(dir, { recursive: false }); return dir;
}
function writeJson(file, value) { fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'w' }); }
function byId(events) {
  const out = Object.create(null);
  for (const e of Array.isArray(events) ? events : []) if (typeof e?.id === 'string') out[e.id] = (out[e.id] || 0) + 1;
  return out;
}
function checkReceiptProjection(events, ids, seats) {
  const problems = [];
  if (!Array.isArray(events)) return ['saved receipt list is missing'];
  const counts = byId(events);
  for (const id of [ids.refusal, ids.expiry, ids.warReturn]) if (counts[id] !== 1) problems.push(`${id}: expected one stored instance, got ${counts[id] || 0}`);
  if (events.length !== 3) problems.push(`expected exactly three receipt records, got ${events.length}`);
  const rules = [[ids.refusal, [seats.primary]], [ids.expiry, [seats.secondary]], [ids.warReturn, [seats.primary, seats.secondary]]];
  for (const [id, audience] of rules) {
    const item = events.find(e => e.id === id);
    if (!item) continue;
    if (JSON.stringify(item.audienceOwnerIds) !== JSON.stringify(audience)) problems.push(`${id}: audience mismatch`);
    if (id === ids.refusal && item.kind !== 'diplo') problems.push(`${id}: refusal kind mismatch`);
    if (id === ids.expiry && item.kind !== 'diplo') problems.push(`${id}: expiry kind mismatch`);
    if (id === ids.warReturn && item.kind !== 'enemy') problems.push(`${id}: war-return kind mismatch`);
  }
  return problems;
}
function checkVisibleSeat(events, ids, activeOwner, secondaryOwner) {
  const visible = new Set((Array.isArray(events) ? events : []).map(x => x.id));
  const isSecondary = activeOwner === secondaryOwner;
  const expected = isSecondary ? [ids.expiry, ids.warReturn] : [ids.refusal, ids.warReturn];
  const hidden = isSecondary ? ids.refusal : ids.expiry;
  return { ok: expected.every(id => visible.has(id)) && !visible.has(hidden), expected, hidden, visible: [...visible] };
}
function contractCheck() {
  const inputs = verifyInputs();
  const src = fs.readFileSync(path.join(GRA, 'src/main.ts'), 'utf8');
  for (const token of ['__truceSaveLoadTestDebug', 'quickSave:', 'loadSlot:', '__sidePanelLinkTestDebug', 'seedEvents:', 'allEvents:', '__hotSeatTestDebug', 'switchActiveHuman:']) {
    if (!src.includes(token)) throw new Error(`BLOCK: pinned source lacks required production test hook token ${token}`);
  }
  const id = { refusal: 'truce-offer-receipt-refusal-host-x', expiry: 'truce-offer-receipt-expiry-host-x', warReturn: 'truce-war-41-0_1' };
  const good = [
    { id: id.refusal, kind: 'diplo', audienceOwnerIds: [0] },
    { id: id.expiry, kind: 'diplo', audienceOwnerIds: [1] },
    { id: id.warReturn, kind: 'enemy', audienceOwnerIds: [0, 1] },
  ];
  const cases = [
    checkReceiptProjection(good, id, { primary: 0, secondary: 1 }).length === 0,
    checkReceiptProjection(good.filter(x => x.id !== id.expiry), id, { primary: 0, secondary: 1 }).length > 0,
    checkReceiptProjection([...good, good[0]], id, { primary: 0, secondary: 1 }).length > 0,
    checkReceiptProjection(good.map(x => x.id === id.expiry ? { ...x, audienceOwnerIds: [1, 999] } : x), id, { primary: 0, secondary: 1 }).length > 0,
    checkVisibleSeat([{ id: id.expiry }, { id: id.warReturn }], id, 1, 1).ok,
    !checkVisibleSeat([{ id: id.refusal }, { id: id.expiry }, { id: id.warReturn }], id, 1, 1).ok,
  ];
  if (!cases.every(Boolean)) throw new Error('offline receipt fixture contract failed');
  process.stdout.write(JSON.stringify({ key: KEY, result: 'OFFLINE_CONTRACT_OK', syntheticCases: cases.length, hostPass: false, inputs }, null, 2) + '\n');
}

async function idbSnapshot(page, slot) {
  return page.evaluate(async ({ slot, dbName, storeName, savePrefix, metaPrefix }) => {
    if (typeof indexedDB.databases !== 'function') return { available: false, reason: 'indexedDB.databases unavailable' };
    const dbs = await indexedDB.databases();
    const info = dbs.find(x => x.name === dbName);
    if (!info) return { available: true, dbExists: false, keys: [], slotRaw: null, localSave: localStorage.getItem(savePrefix + slot), localMeta: localStorage.getItem(metaPrefix + slot) };
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open(dbName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('IDB open failed'));
      request.onblocked = () => reject(new Error('IDB open blocked'));
    });
    try {
      if (!db.objectStoreNames.contains(storeName)) return { available: true, dbExists: true, storeExists: false, keys: [] };
      const tx = db.transaction(storeName, 'readonly'), store = tx.objectStore(storeName);
      const [keys, slotRaw, metaRaw] = await Promise.all([
        new Promise((resolve, reject) => { const r = store.getAllKeys(); r.onsuccess = () => resolve(r.result.map(String)); r.onerror = () => reject(r.error); }),
        new Promise((resolve, reject) => { const r = store.get(savePrefix + slot); r.onsuccess = () => resolve(typeof r.result === 'string' ? r.result : null); r.onerror = () => reject(r.error); }),
        new Promise((resolve, reject) => { const r = store.get(metaPrefix + slot); r.onsuccess = () => resolve(typeof r.result === 'string' ? r.result : null); r.onerror = () => reject(r.error); }),
      ]);
      let payload = null;
      if (slotRaw !== null) {
        try { const parsed = JSON.parse(slotRaw); payload = { length: slotRaw.length, events: parsed.diplomacyTransitionEvents ?? null }; }
        catch (e) { payload = { length: slotRaw.length, parseError: String(e.message || e) }; }
      }
      return { available: true, dbExists: true, storeExists: true, keys, slotRaw: payload,
        slotRawSha256: slotRaw === null ? null : await crypto.subtle.digest('SHA-256', new TextEncoder().encode(slotRaw)).then(buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')),
        metaPresent: metaRaw !== null, localSave: localStorage.getItem(savePrefix + slot), localMeta: localStorage.getItem(metaPrefix + slot) };
    } finally { db.close(); }
  }, { slot, dbName: DB_NAME, storeName: STORE_NAME, savePrefix: RECEIPT_PREFIX, metaPrefix: META_PREFIX });
}
async function bootFreshGame(page, url, report) {
  await page.goto(`${url}?civTest=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const start = page.locator('.civ-menu button').filter({ hasText: /Rozpocznij gr/ }).first();
  await start.waitFor({ timeout: 30000 }); await start.click({ timeout: 25000 });
  await page.locator('.civ-newgame .cta-hero').first().click({ timeout: 20000 });
  await page.locator('.civ-newgame .nb.next').first().click({ timeout: 20000 });
  await page.locator('.civ-newgame .civ-grid .card:not(.disabled)').first().click({ timeout: 20000 });
  await page.locator('.civ-newgame .nb.next').first().click({ timeout: 20000 });
  await page.locator('.civ-newgame button.nb.next').filter({ hasText: /Rozpocznij gr/ }).click({ timeout: 20000 });
  await page.waitForFunction(() => !!window.__truceSaveLoadTestDebug && !!window.__sidePanelLinkTestDebug && !!window.__hotSeatTestDebug, null, { timeout: 180000, polling: 500 });
  report.gameBoots = (report.gameBoots || 0) + 1;
}
function staticServer(buildDir) {
  return http.createServer((req, res) => {
    try {
      const u = new URL(req.url, 'http://127.0.0.1');
      const requested = decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname);
      const file = path.resolve(buildDir, `.${requested}`);
      if (!file.startsWith(path.resolve(buildDir) + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end('not found'); return; }
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
      const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.js') ? 'application/javascript; charset=utf-8' : 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Cross-Origin-Resource-Policy': 'same-origin' });
      if (req.method === 'HEAD') res.end(); else fs.createReadStream(file).pipe(res);
    } catch (e) { res.writeHead(400); res.end(String(e.message || e)); }
  });
}
function buildExactSource(buildDir, report) {
  const viteCli = path.join(GRA, 'node_modules/vite/bin/vite.js');
  const vitePackage = path.join(GRA, 'node_modules/vite/package.json');
  const playwrightPackage = path.join(GRA, 'node_modules/playwright/package.json');
  if (!fs.existsSync(viteCli) || !fs.existsSync(vitePackage) || !fs.existsSync(playwrightPackage)) {
    throw new Error('BLOCK: exact pinned Vite/Playwright dependencies are not already present in the isolated source copy; no install is attempted');
  }
  if (JSON.parse(fs.readFileSync(vitePackage, 'utf8')).version !== VITE_VERSION || JSON.parse(fs.readFileSync(playwrightPackage, 'utf8')).version !== PLAYWRIGHT_VERSION) {
    throw new Error('BLOCK: installed host dependency versions do not match package-lock pins');
  }
  fs.mkdirSync(buildDir, { recursive: false });
  const r = spawnSync(process.execPath, [viteCli, 'build', '--outDir', buildDir, '--emptyOutDir'], { cwd: GRA, encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 });
  report.build = { viteVersion: VITE_VERSION, exitCode: r.status, stdoutTail: String(r.stdout || '').slice(-12000), stderrTail: String(r.stderr || '').slice(-12000) };
  if (r.status !== 0) throw new Error(`BLOCK: Vite build failed (${r.status}): ${String(r.stderr || r.stdout).slice(-2000)}`);
  const files = [];
  const walk = d => { for (const ent of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, ent.name); if (ent.isDirectory()) walk(f); else { const data = fs.readFileSync(f); files.push({ path: path.relative(buildDir, f).replace(/\\/g, '/'), bytes: data.length, sha256: sha(data) }); } } };
  walk(buildDir); report.build.files = files;
  if (!files.some(f => f.path === 'index.html')) throw new Error('BLOCK: pinned source build did not produce index.html');
}
async function hostRun() {
  const out = safeRunDir(), resultPath = path.join(out, 'result.json'), profileDir = path.join(out, 'disposable-profile'), buildDir = path.join(out, 'build');
  const report = { key: KEY, status: 'BLOCK', hostPass: false, mode: 'host-only-real-indexeddb', startedUtc: new Date().toISOString(), finishedUtc: null,
    profilePath: profileDir, buildPath: buildDir, assertions: [], errors: [], inputPins: null, slot: null, sameOriginRestart: false, browserLaunched: false };
  const save = () => writeJson(resultPath, report);
  let server = null, context = null, page = null;
  try {
    report.inputPins = verifyInputs();
    if (fs.existsSync(profileDir)) throw new Error('BLOCK: disposable profile path already exists; refusing to reuse or overwrite');
    buildExactSource(buildDir, report);
    const pw = require(path.join(GRA, 'node_modules/playwright'));
    server = staticServer(buildDir);
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const address = server.address(); report.origin = `http://127.0.0.1:${address.port}`;
    const browserOpts = { headless: true, viewport: { width: 1440, height: 900 }, args: ['--no-first-run', '--disable-sync', '--disable-background-networking'] };
    if (process.env.C22_CHROME_EXECUTABLE) browserOpts.executablePath = process.env.C22_CHROME_EXECUTABLE;
    else browserOpts.channel = 'chrome';
    const launch = () => pw.chromium.launchPersistentContext(profileDir, browserOpts);
    context = await launch(); report.browserLaunched = true;
    page = context.pages()[0] || await context.newPage();
    const netErrors = [];
    const wirePage = async ctx => {
      await ctx.route('**/*', route => {
        const u = new URL(route.request().url());
        if (u.protocol === 'data:' || u.protocol === 'blob:' || (u.protocol === 'http:' && u.origin === report.origin)) return route.continue();
        netErrors.push(`blocked request outside disposable loopback origin: ${u.origin}`); return route.abort('blockedbyclient');
      });
      const p = ctx.pages()[0] || await ctx.newPage();
      p.on('pageerror', e => netErrors.push(`pageerror: ${e.message}`));
      p.on('console', m => { if (m.type() === 'error') netErrors.push(`console: ${m.text()}`); });
      return p;
    };
    page = await wirePage(context);
    await bootFreshGame(page, report.origin, report);
    report.slot = `g43-receipt-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const before = await idbSnapshot(page, report.slot);
    if (before.available !== true) throw new Error(`BLOCK: cannot enumerate IndexedDB before save: ${before.reason || 'unknown'}`);
    if (before.slotRaw !== null || before.localSave !== null || before.localMeta !== null) throw new Error('BLOCK: generated slot unexpectedly exists before save; refusing overwrite');
    if (before.keys?.includes(RECEIPT_PREFIX + report.slot) || before.keys?.includes(META_PREFIX + report.slot)) throw new Error('BLOCK: unique slot key already exists');
    report.assertions.push({ id: 'unique-nonexistent-slot-no-overwrite', status: 'PASS', evidence: { slot: report.slot, before } });
    const setup = await page.evaluate(() => {
      const hot = window.__hotSeatTestDebug, side = window.__sidePanelLinkTestDebug, save = window.__truceSaveLoadTestDebug;
      const runtime = hot.snapshotRuntimeObservabilityForTest();
      const aiCity = runtime.cities.find(c => c.ownerId > 0);
      if (!aiCity) throw new Error('BLOCK: no live AI city to seed isolated second human seat');
      const secondOwner = aiCity.ownerId;
      if (runtime.humanOwnerIds.includes(secondOwner)) throw new Error('BLOCK: selected secondary owner already human');
      hot.seedSecondSeat(secondOwner, { reassignCityId: aiCity.cityId });
      hot.switchActiveHuman(secondOwner);
      const turn = save.turn();
      const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
      const ids = {
        refusal: `truce-offer-receipt-refusal-host-${suffix}`,
        expiry: `truce-offer-receipt-expiry-host-${suffix}`,
        warReturn: `truce-war-${turn}-0_${secondOwner}`,
      };
      const common = { icon: '⚔', turnCreated: turn };
      const events = [
        { ...common, id: ids.refusal, title: 'Refusal receipt fixture', subtitle: `refusal ${turn}`, kind: 'diplo', audienceOwnerIds: [0] },
        { ...common, id: ids.refusal, title: 'Duplicate refusal fixture', subtitle: `duplicate ${turn}`, kind: 'diplo', audienceOwnerIds: [0] },
        { ...common, id: ids.expiry, title: 'Expiry receipt fixture', subtitle: `expiry ${turn}`, kind: 'diplo', audienceOwnerIds: [secondOwner, 999999] },
        { ...common, id: ids.warReturn, title: 'War-return receipt fixture', subtitle: `war return ${turn}`, kind: 'enemy', audienceOwnerIds: [0, secondOwner] },
      ];
      side.seedEvents(events);
      const seatSnap = hot.snapshotHumanSeatsForTest();
      return { ids, turn, secondOwner, eventCountSeeded: events.length, seatSnap };
    });
    report.fixture = setup;
    const saved = await page.evaluate(async ({ slot }) => window.__truceSaveLoadTestDebug.quickSave(slot), { slot: report.slot });
    if (saved !== true) throw new Error('BLOCK: production quickSave/persistSaveToSlot/saveToLocal returned false');
    let afterWrite = await idbSnapshot(page, report.slot);
    if (afterWrite.slotRaw === null || afterWrite.slotRaw.parseError) throw new Error('BLOCK: real IndexedDB slot record missing or invalid after production save');
    const preProblems = checkReceiptProjection(afterWrite.slotRaw.events, setup.ids, { primary: 0, secondary: setup.secondOwner });
    if (preProblems.length) throw new Error(`BLOCK: persisted payload failed receipt assertions: ${preProblems.join('; ')}`);
    if (afterWrite.localSave !== null || afterWrite.localMeta !== null) throw new Error('BLOCK: save wrote a legacy localStorage copy instead of proving IndexedDB-only persistence');
    report.assertions.push({ id: 'real-saveToLocal-to-indexeddb', status: 'PASS', evidence: { key: RECEIPT_PREFIX + report.slot, rawLength: afterWrite.slotRaw.length, rawSha256: afterWrite.slotRawSha256, receiptEvents: afterWrite.slotRaw.events } });
    report.assertions.push({ id: 'refusal-expiry-war-return-receipts-stored-once', status: 'PASS', evidence: { ids: setup.ids, records: afterWrite.slotRaw.events } });
    report.assertions.push({ id: 'seat-audience-sanitized-to-human-seats', status: 'PASS', evidence: { expectedSeats: setup.seatSnap.humanOwnerIds, records: afterWrite.slotRaw.events } });
    const firstOrigin = new URL(page.url()).origin;
    await context.close(); context = null; page = null;
    context = await launch(); page = await wirePage(context);
    await bootFreshGame(page, report.origin, report);
    report.sameOriginRestart = new URL(page.url()).origin === firstOrigin && firstOrigin === report.origin;
    if (!report.sameOriginRestart) throw new Error('BLOCK: reopened page origin differs from the original loopback origin');
    const afterRestartBeforeLoad = await idbSnapshot(page, report.slot);
    if (afterRestartBeforeLoad.slotRawSha256 !== afterWrite.slotRawSha256 || afterRestartBeforeLoad.slotRaw === null) throw new Error('BLOCK: IndexedDB payload did not survive browser/profile close and reopen');
    const loaded = await page.evaluate(async slot => { await window.__truceSaveLoadTestDebug.loadSlot(slot); return true; }, report.slot);
    if (!loaded) throw new Error('BLOCK: production loadFromLocal/loadGameFromSlot did not complete');
    const readLoaded = async () => page.evaluate(() => ({
      seats: window.__hotSeatTestDebug.snapshotHumanSeatsForTest(),
      allReceiptLog: window.__truceTestDebug.warLogForTest().filter(x => String(x.id).startsWith('truce-offer-receipt-') || String(x.id).startsWith('truce-war-')),
      activeVisible: window.__sidePanelLinkTestDebug.allEvents().filter(x => String(x.id).startsWith('truce-offer-receipt-') || String(x.id).startsWith('truce-war-')),
    }));
    const firstLoad = await readLoaded();
    const firstCounts = byId(firstLoad.allReceiptLog);
    if (firstLoad.allReceiptLog.length !== 3 || [setup.ids.refusal, setup.ids.expiry, setup.ids.warReturn].some(id => firstCounts[id] !== 1)) {
      throw new Error(`BLOCK: first load returned duplicate/missing receipts: ${JSON.stringify(firstCounts)}`);
    }
    const visibleCheck = checkVisibleSeat(firstLoad.activeVisible, setup.ids, setup.secondOwner, setup.secondOwner);
    if (!visibleCheck.ok) throw new Error(`BLOCK: active seat privacy mismatch after restart: ${JSON.stringify(visibleCheck)}`);
    if (firstLoad.seats.activeHumanOwnerId !== setup.secondOwner || !firstLoad.seats.humanOwnerIds.includes(0)) throw new Error('BLOCK: loaded active seat/human roster mismatch');
    await page.evaluate(slot => window.__truceSaveLoadTestDebug.loadSlot(slot), report.slot);
    const secondLoad = await readLoaded();
    const repeatedCounts = byId(secondLoad.allReceiptLog);
    if ([setup.ids.refusal, setup.ids.expiry, setup.ids.warReturn].some(id => repeatedCounts[id] !== 1)) throw new Error('BLOCK: repeated production load duplicated or dropped a receipt');
    report.assertions.push({ id: 'real-loadFromLocal-after-close-reopen-same-profile-origin', status: 'PASS', evidence: { sameOrigin: report.sameOriginRestart, slotRawSha256BeforeClose: afterWrite.slotRawSha256, slotRawSha256AfterReopen: afterRestartBeforeLoad.slotRawSha256, loadedIds: Object.keys(repeatedCounts).filter(id => setup.ids.refusal === id || setup.ids.expiry === id || setup.ids.warReturn === id) } });
    report.assertions.push({ id: 'seat-privacy-visible-projection', status: 'PASS', evidence: { activeOwner: firstLoad.seats.activeHumanOwnerId, expected: visibleCheck.expected, hidden: visibleCheck.hidden, visible: visibleCheck.visible, rawAudienceRecords: afterRestartBeforeLoad.slotRaw.events } });
    report.assertions.push({ id: 'repeat-load-no-duplicate-receipts', status: 'PASS', evidence: { counts: repeatedCounts, eventLogLength: secondLoad.allReceiptLog.length } });
    if (netErrors.length) throw new Error(`BLOCK: browser logged error(s): ${netErrors.slice(0, 10).join(' | ')}`);
    report.assertions.push({ id: 'no-browser-console-or-page-errors', status: 'PASS', evidence: [] });
    report.status = 'PASS_INDEXEDDB_DURABILITY_ONLY';
  } catch (e) {
    report.errors.push(String(e.message || e));
    if (page) { try { await page.screenshot({ path: path.join(out, 'diagnostic.png'), fullPage: true }); report.diagnosticPng = 'diagnostic.png'; } catch (shotError) { report.errors.push(`diagnostic screenshot failed: ${shotError.message}`); } }
  } finally {
    report.finishedUtc = new Date().toISOString();
    if (context) { try { await context.close(); } catch (_) {} }
    if (server) { try { await new Promise(resolve => server.close(resolve)); } catch (_) {} }
    save();
  }
  process.stdout.write(JSON.stringify({ key: KEY, status: report.status, hostPass: false, resultPath, profilePath: profileDir }) + '\n');
  if (report.status !== 'PASS_INDEXEDDB_DURABILITY_ONLY') process.exitCode = 2;
}

if (require.main === module) {
  if (process.argv[2] === '--contract-check') { try { contractCheck(); } catch (e) { process.stderr.write(`${e.message || e}\n`); process.exitCode = 2; } }
  else if (process.argv[2] === '--host-run') hostRun().catch(e => { process.stderr.write(`${e.stack || e}\n`); process.exitCode = 2; });
  else { process.stderr.write('usage: node host-runner.cjs --contract-check | --host-run\n'); process.exitCode = 2; }
}
module.exports = { byId, checkReceiptProjection, checkVisibleSeat, verifyInputs };
