'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { parsePrice, checkRecipientAndPrice, visibleText } = require('./checks.cjs');

const TASK_KEY = 'C22/MIG15/TASK02/G30/OP/PUBLIC-CESSION-OFFER-SETUP/01';
const BUILD_ID = 'cfbe-task14-6d5853d1';
const BUILD_DIR = process.env.C22_SETUP_BUILD_DIR || path.resolve(__dirname, '../host-task14-cfbe3ae0-02');
const PINS = [
  ['index.html', 21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  ['audio-pack-1.js', 39803262, '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
  ['audio-pack-2.js', 39999512, '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
  ['audio-pack-3.js', 11556324, '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
];

const sha256 = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function verifyBuild() {
  return PINS.map(([name, bytes, sha]) => {
    const file = path.join(BUILD_DIR, name);
    if (!fs.existsSync(file)) throw new Error(`BLOCK: missing exact pinned build file ${name}`);
    const actual = { name, bytes: fs.statSync(file).size, sha256: sha256(file) };
    if (actual.bytes !== bytes || actual.sha256 !== sha) throw new Error(`BLOCK: exact build pin mismatch for ${name}`);
    return actual;
  });
}
async function oneVisible(page, selector, label) {
  const loc = page.locator(selector);
  const count = await loc.count();
  if (count !== 1 || !(await loc.isVisible())) throw new Error(`BLOCK: ${label} selector must match exactly one visible element (count=${count})`);
  return loc;
}
async function clickVisible(page, selector, label) {
  const loc = await oneVisible(page, selector, label);
  if (await loc.isDisabled()) throw new Error(`BLOCK: ${label} control is disabled`);
  await loc.click();
  return loc;
}
async function readText(loc, label) {
  const value = await loc.evaluate(visibleText);
  if (!value) throw new Error(`BLOCK: ${label} has no visible text`);
  return value;
}
function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`BLOCK: missing ${name}`);
  return value;
}
function safeAttr(value) { return String(value).replace(/["\\\n\r]/g, ch => `\\${ch}`); }

async function hostRun() {
  const report = {
    taskKey: TASK_KEY, mode: 'attached-approved-host-chrome-public-hotseat-ui', buildId: BUILD_ID,
    status: 'BLOCK', exitCode: 2, startedUtc: new Date().toISOString(), buildFiles: [],
    setup: null, proposal: null, accepted: false, reason: null,
  };
  const outRoot = path.join(__dirname, 'runs');
  fs.mkdirSync(outRoot, { recursive: true });
  const outDir = path.join(outRoot, `${new Date().toISOString().replace(/[-:.]/g, '')}-${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(outDir, { recursive: false });
  report.outputDir = outDir;
  const save = () => fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(report, null, 2) + '\n');

  try {
    if (process.env.CFBE_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: CFBE_HOST_FLOCK_HELD=1 required while shared host flock is held');
    const endpoint = required('CFBE_CDP_ENDPOINT');
    const senderId = required('C22_SETUP_SENDER_ID');
    const senderName = required('C22_SETUP_SENDER_NAME');
    const recipientId = required('C22_SETUP_RECIPIENT_ID');
    const recipientName = required('C22_SETUP_RECIPIENT_NAME');
    const cityId = required('C22_SETUP_CITY_ID');
    const cityName = required('C22_SETUP_CITY_NAME');
    const handoffSelector = required('C22_SETUP_HANDOFF_SELECTOR');
    const activePlayerSelector = required('C22_SETUP_ACTIVE_PLAYER_SELECTOR');
    report.buildFiles = verifyBuild();
    const pw = require('playwright-core');
    if (require('playwright-core/package.json').version !== '1.56.1') throw new Error('BLOCK: playwright-core version mismatch; expected 1.56.1');
    const browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
    const context = browser.contexts()[0];
    const page = context && context.pages().find(p => /^http:\/\/(127\.0\.0\.1|localhost):/.test(p.url()));
    if (!page) throw new Error('BLOCK: no already-open loopback game tab in approved Chrome');
    report.pageUrl = page.url();

    const active = await readText(await oneVisible(page, activePlayerSelector, 'active-player identity'), 'active-player identity');
    if (!active.includes(senderName)) throw new Error('REJECTED: wrong sending seat is active');
    await clickVisible(page, 'button[data-act="diplo"]', 'diplomacy toolbar');
    const targetRow = await oneVisible(page, `.civ-diplo .cd-row[data-owner="${safeAttr(recipientId)}"]`, 'recipient row');
    const recipientUiText = await readText(targetRow, 'recipient row');
    if (!recipientUiText.includes(recipientName)) throw new Error('REJECTED: recipient ID row shows a different public name');
    await clickVisible(page, `.civ-diplo .cd-row[data-owner="${safeAttr(recipientId)}"] button[data-act="audience"][data-oid="${safeAttr(recipientId)}"]`, 'recipient audience');
    await clickVisible(page, '.civ-diplo-aud button[data-aid="pokoj"]', 'peace proposal action');

    const citySelector = `.civ-diplo-basket .cdb-city-pick[data-value="${safeAttr(cityId)}"]`;
    const city = await oneVisible(page, citySelector, 'cession city choice');
    const cityUiText = await readText(city, 'cession city choice');
    const title = await city.getAttribute('title') || '';
    const priceText = `${cityUiText} ${title}`.trim();
    const preflight = checkRecipientAndPrice({ recipientName, cityName: cityUiText.includes(cityName) ? cityName : '', priceText }, { recipientName, cityName });
    report.setup = { senderId, senderName, recipientId, recipientName, cityId, cityName, priceText: preflight.priceText, pricePw: preflight.pricePw };
    await city.click();
    const basket = await oneVisible(page, '.civ-diplo-basket', 'cession proposal basket');
    const basketText = await readText(basket, 'cession proposal basket');
    if (!basketText.includes(cityName) || parsePrice(basketText) === null) throw new Error('REJECTED: basket does not visibly retain the selected city and positive PW price');
    const submit = await oneVisible(page, '.civ-diplo-basket .cdb-submit', 'proposal submit');
    if (await submit.isDisabled()) throw new Error('BLOCK: valid public cession proposal submit control is disabled');
    await submit.click();

    const handoff = await oneVisible(page, handoffSelector, 'normal hotseat handoff');
    if (await handoff.isDisabled()) throw new Error('BLOCK: normal hotseat handoff is disabled');
    await handoff.click();
    const activeRecipient = await readText(await oneVisible(page, activePlayerSelector, 'active-player identity after handoff'), 'active-player identity after handoff');
    if (!activeRecipient.includes(recipientName)) throw new Error('REJECTED: hotseat handoff activated the wrong recipient');
    await clickVisible(page, 'button[data-act="diplo"]', 'diplomacy toolbar on recipient seat');
    await clickVisible(page, `.civ-diplo .cd-row[data-owner="${safeAttr(senderId)}"] button[data-act="audience"][data-oid="${safeAttr(senderId)}"]`, 'sender audience on recipient seat');
    const offers = page.locator('.civ-diplo-aud .da-negot.incoming[data-negot-id]');
    const offerCount = await offers.count();
    const matches = [];
    for (let i = 0; i < offerCount; i++) {
      const card = offers.nth(i);
      if (!(await card.isVisible())) continue;
      const text = await readText(card, 'incoming public offer');
      if (text.includes(cityName) && parsePrice(text) === preflight.pricePw) {
        matches.push({ id: await card.getAttribute('data-negot-id'), text });
      }
    }
    if (matches.length !== 1 || !matches[0].id) throw new Error(`BLOCK: expected exactly one visible incoming cession offer with the configured city and price; matched ${matches.length}`);
    report.proposal = { id: matches[0].id, cityName, pricePw: preflight.pricePw, recipientName, visibleText: matches[0].text };
    report.status = 'PREPARED_PENDING_NOT_ACCEPTED';
    report.exitCode = 0;
    report.reason = 'Public UI created and read back one pending hotseat cession proposal; no resolve/accept action was invoked.';
  } catch (error) {
    const message = String(error && error.message || error);
    report.reason = message;
    if (message.startsWith('REJECTED:')) report.status = 'REJECTED_INPUT';
  } finally {
    report.endedUtc = new Date().toISOString();
    save();
  }
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exitCode = report.exitCode;
}

function contractCheck() {
  const source = fs.readFileSync(__filename, 'utf8');
  for (const token of ['connectOverCDP', 'button[data-act="diplo"]', 'button[data-aid="pokoj"]', '.cdb-city-pick', '.cdb-submit', 'data-negot-id', 'CFBE_HOST_FLOCK_HELD']) {
    if (!source.includes(token)) throw new Error(`BLOCK: runner lacks required public UI/host guard token ${token}`);
  }
  if (source.includes('window.' + '__') || source.includes('PUBLIC_' + 'BALANCE_SELECTOR') || source.includes('civ-dip-' + 'acc')) {
    throw new Error('FAIL: private observer, balance selector, or resolve/accept selector is out of scope');
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', chromeLaunched: false, buildFiles: verifyBuild() }, null, 2) + '\n');
}

if (process.argv.includes('--contract-check')) contractCheck();
else if (process.argv.includes('--host-run')) hostRun();
else { process.stderr.write('Usage: node prepare.cjs --contract-check | --host-run\n'); process.exitCode = 2; }
