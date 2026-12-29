'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const vm = require('node:vm');
const pair = require('./package-action-bound-click.cjs');
const dir = __dirname;
const buildPath = path.join(dir, 'index.html');
const build = fs.readFileSync(buildPath);
const html = build.toString('utf8');
assert.equal(build.length, 21656369);
assert.equal(crypto.createHash('sha256').update(build).digest('hex'), '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');
const template = 'class="da-negot-actionbar da-negot-actionbar--package"';
const accept = 'class="acc"';
const reject = 'class="rej"';
for (const s of [template, accept, 'data-negot-act="accept-package"', reject, 'data-negot-act="reject-package"', 'class="da-negot incoming da-negot-linked']) assert.ok(html.includes(s), `frozen template missing ${s}`);
assert.ok(!html.includes('class="approve"') && !html.includes('class="decline"'));

const expected = { offerId: 'diplo-pend-4-accepted-peace-12-0', turn: 12, playerLabel: 'Ateny', inboxDetail: 'Skrzynka: pokój', diplomacyDetail: 'Dyplomacja: pokój' };
let clicks = [];
function node(text, attrs = {}, role = '', children = [], opts = {}) {
  return { innerText: text, isConnected: opts.connected !== false, disabled: !!opts.disabled, role, children,
    getClientRects: () => opts.hidden ? [] : [1], getAttribute: name => attrs[name] ?? null,
    click() { clicks.push(role); }, querySelectorAll(selector) {
      if (role === 'aud') {
        if (selector === '.da-card.you .da-civname') return children.filter(x => x.role === 'player');
        if (selector === '.da-negot[data-negot-id]') return children.filter(x => x.role === 'row');
        if (selector === '.da-negot.incoming[data-negot-id]') return children.filter(x => x.role === 'row' && x.incoming);
        if (selector === '.da-negot-actionbar.da-negot-actionbar--package') return children.filter(x => x.role === 'bar');
      }
      if (role === 'bar') return children.filter(x => x.selector === selector);
      return [];
    } };
}
function makeDocument(o = {}) {
  const player = node(o.player ?? expected.playerLabel, {}, 'player');
  const row = node(o.rowText ?? expected.diplomacyDetail, { 'data-negot-id': o.rowId ?? expected.offerId }, 'row'); row.incoming = true;
  const rows = o.rows ?? [row];
  const a = node('Accept', {}, 'accept', [], { hidden: o.hideAccept, disabled: o.disableAccept }); a.selector = '.acc[data-negot-act="accept-package"]';
  const d = node('Reject', {}, 'decline', [], { hidden: o.hideDecline, disabled: o.disableDecline }); d.selector = '.rej[data-negot-act="reject-package"]';
  const bar = node('package actions', {}, 'bar', o.buttons ?? [a,d]);
  const aud = node('audience', {}, 'aud', [player, ...rows, ...(o.bars ?? [bar])]);
  const inbox = node(o.inboxText ?? expected.inboxDetail, { 'data-id': o.inboxId ?? expected.offerId }, 'inbox');
  return { querySelector: s => s === '.civ-diplo-aud' ? aud : null, querySelectorAll: s => s === '.sp-event[data-id]' ? (o.inboxes ?? [inbox]) : [] };
}
function page(document) { return { evaluate(callback, arg) { const ctx = vm.createContext({document, structuredClone}); return vm.runInContext(`(${callback.toString()})(structuredClone(__argument))`, Object.assign(ctx, {__argument: arg})); } }; }
async function mustBlock(label, o, action = 'accept', selector) {
  const before = clicks.length;
  const result = await pair.clickFresh(page(makeDocument(o)), expected, action, selector);
  assert.equal(result.status, 'BLOCK', `${label}: ${JSON.stringify(result)}`);
  assert.equal(clicks.length, before, `${label} must add zero clicks`);
  return {case: label, status: result.status, clicksAdded: clicks.length - before, reason: result.reason};
}
async function main() {
  const cases = [];
  let r = await pair.clickFresh(page(makeDocument()), expected, 'accept');
  assert.equal(r.status, 'CLICKED'); assert.deepEqual(clicks, ['accept']);
  cases.push({case:'fresh accept control', status:r.status, clicksAdded:1});
  r = await pair.clickFresh(page(makeDocument()), expected, 'decline');
  assert.equal(r.status, 'CLICKED'); assert.deepEqual(clicks, ['accept','decline']);
  cases.push({case:'fresh decline control', status:r.status, clicksAdded:1});
  cases.push(await mustBlock('active player substituted', {player:'Sparta'}));
  cases.push(await mustBlock('inbox offer substituted', {inboxId:'diplo-pend-4-accepted-peace-12-9'}));
  cases.push(await mustBlock('diplomacy offer substituted', {rowId:'diplo-pend-4-accepted-peace-12-9'}));
  cases.push(await mustBlock('action selector substituted accept-to-reject', {}, 'accept', '.rej[data-negot-act="reject-package"]'));
  cases.push(await mustBlock('action selector substituted reject-to-accept', {}, 'decline', '.acc[data-negot-act="accept-package"]'));
  const row1 = node(expected.diplomacyDetail, {'data-negot-id':expected.offerId}, 'row'); row1.incoming = true;
  const row2 = node('other offer', {'data-negot-id':'diplo-pend-other'}, 'row'); row2.incoming = true;
  cases.push(await mustBlock('multiple visible incoming offers', {rows:[row1,row2]}));
  const result = {evalCase:8749, build:'cfbe3ae0', template:{verified:true, selectors:{accept:'.acc[data-negot-act="accept-package"]',reject:'.rej[data-negot-act="reject-package"]',bar:'.da-negot-actionbar.da-negot-actionbar--package'}}, serialization:'each Page.evaluate callback executed in fresh node:vm context with structuredClone(arg)', cases, finalClickLedger:clicks, overall:'The exact pinned wrapper blocks all four substitution/multi-offer classes with zero clicks; live template/runtime behavior remains untested.'};
  fs.writeFileSync(path.join(dir,'eval-output.json'), JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({evalCase:8749, cases:cases.length, failures:0, clicks:clicks.length}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
