'use strict';
// F1034 real runtime check: actual player declaration and incoming shared-war acceptance.
// Run from gra/: node tools/c22-limits34-live-test.cjs
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'limits34-live-'));
let server;
let browser;
async function main() {
  execFileSync(process.execPath, ['./node_modules/vite/bin/vite.js', 'build', '--outDir', out, '--emptyOutDir'], { cwd: root, stdio: 'pipe' });
  server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const file = path.resolve(out, rel);
    if (!file.startsWith(path.resolve(out) + path.sep) && file !== path.resolve(out, 'index.html')) { res.writeHead(403); res.end(); return; }
    if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    const types = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'text/html; charset=utf-8' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).on('error', reject));
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    chromiumSandbox: true,
    args: [],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/?playtest=mapa&civTest=1`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => !!window.__warCapacityTestDebug && !!window.__eraTestDebug?.getWorldState().citiesLen, undefined, { timeout: 120000 });
  const result = await page.evaluate(() => {
    const d = window.__warCapacityTestDebug;
    const owners = d.owners();
    const player = d.playerOwnerId();
    d.setTurnForTest(50); // run at/after the existing R1 threshold.
    const majors = owners.filter(o => !o.human && !o.cityState && !o.barbarian).map(o => o.id);
    if (majors.length < 6) return { setup: false, owners };
    const [existingEnemy, directPositive, inviterPositive, invitePositive, directNegative, inviteNegative] = majors;
    d.setPlayerEraForTest(3); // Iron permits three simultaneous voluntary wars.
    for (const id of majors) { d.contact(id); d.clearPeaceLocks(player, id); }
    d.setWar(player, existingEnemy);
    const directAllowed = d.declarePlayer(directPositive);
    const directAllowedStatus = d.status(player, directPositive);
    d.clearPeaceLocks(inviterPositive, invitePositive);
    d.setWar(inviterPositive, invitePositive);
    const inviteReason = d.sharedWarReasonForTest(inviterPositive, invitePositive);
    d.acceptSharedWar(inviterPositive, invitePositive);
    const inviteAllowedStatus = d.status(player, invitePositive);
    const directRejected = d.declarePlayer(directNegative);
    const directRejectedStatus = d.status(player, directNegative);
    d.clearPeaceLocks(inviteNegative, directNegative);
    d.setWar(inviteNegative, directNegative);
    d.acceptSharedWar(inviteNegative, directNegative);
    const inviteRejectedStatus = d.status(player, directNegative);
    const aiOwner = majors[0];
    const aiTarget = majors[5];
    const aiLimit = d.warLimitForTest(aiOwner);
    const aiFreeOwner = majors[4];
    const aiFreeTarget = majors[1];
    d.clearPeaceLocks(aiOwner, aiTarget);
    d.clearPeaceLocks(aiFreeOwner, aiFreeTarget);
    const aiPartners = [player, ...majors.filter(id => id !== aiOwner && id !== aiTarget)].slice(0, aiLimit);
    for (const id of aiPartners) d.setWar(aiOwner, id);
    d.declareAi(aiOwner, aiTarget);
    const aiAtCapacityStatus = d.status(aiOwner, aiTarget);
    d.declareAi(aiFreeOwner, aiFreeTarget);
    const aiFreeStatus = d.status(aiFreeOwner, aiFreeTarget);
    return {
      setup: true, directAllowed, directAllowedStatus, inviteReason, inviteAllowedStatus,
      directRejected, directRejectedStatus, inviteRejectedStatus, aiLimit, aiPartners, aiAtCapacityStatus, aiFreeStatus,
    };
  });
  const ok = result.setup
    && result.directAllowed === true && result.directAllowedStatus === 'wojna'
    && result.inviteAllowedStatus === 'wojna'
    && result.directRejected === false && result.directRejectedStatus === 'neutralni'
    && result.inviteRejectedStatus === 'neutralni'
    && result.aiLimit >= 1 && result.aiPartners.length === result.aiLimit
    && result.aiAtCapacityStatus === 'neutralni' && result.aiFreeStatus === 'wojna'
    && pageErrors.length === 0;
  console.log(JSON.stringify({ result, pageErrors, ok }));
  if (!ok) process.exitCode = 1;
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
  fs.rmSync(out, { recursive: true, force: true });
});
