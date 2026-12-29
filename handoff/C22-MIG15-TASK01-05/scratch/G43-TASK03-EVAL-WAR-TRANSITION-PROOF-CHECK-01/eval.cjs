'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const proof = require('../G43-TASK03-OP-WAR-TRANSITION-PROOF-01/war-transition-proof.cjs');
const guard = require('../G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/turn-snapshot-guard.cjs');
const frozenPath = path.join(__dirname, '../G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/frozen-diplomacyAudience.ts');
const source = fs.readFileSync(frozenPath, 'utf8');
const visible = { isConnected: true, getClientRects: () => [{}] };
function node(text = '', attrs = {}) { return { ...visible, innerText: text, getAttribute: name => attrs[name] ?? null }; }
function snapshot({turn, party='Macedonia', offerId='n-17', deadline='wygasa w tej turze', status='Stan: WOJNA', offerPresent=true}) {
  const card = {...node(`${party}\n${status}`), querySelector: s => s === '.da-civname' ? node(party) : null};
  const offer = offerPresent ? {...node(), getAttribute: n => n === 'data-negot-id' ? offerId : null,
    querySelector: s => s === '.da-meta' ? node(deadline) : s === '.da-nm' ? node('Pokój') : s === '.da-deal-detail' ? node('Traktat') : null} : null;
  const audience = {...visible, querySelectorAll: s => s === '.da-card.them' ? [card]
    : s === '.da-col-negot .da-negot.incoming[data-negot-id]' ? (offer ? [offer] : [])
    : s === '[data-negot-act="reject-package"]' ? [] : []};
  const saved = global.document;
  global.document = {body:{innerText:`Diplomacja\nTura ${turn}`}, querySelector:s=>s==='.civ-diplo-aud'?audience:null};
  try { return guard.readPublicState(); }
  finally { if (saved === undefined) delete global.document; else global.document = saved; }
}
const cases=[];
function check(name, f) { f(); cases.push({name, result:'CHECKED'}); }
check('frozen selectors and row fields exist in pinned template', () => {
  assert.match(source, /class="da-card them"/);
  assert.match(source, /class="da-civname/);
  assert.match(source, /class="da-negot incoming[\s\S]{0,300}data-negot-id/);
  assert.match(source, /class="da-meta"/);
  assert.match(source, /Stan: /);
  assert.match(source, /wygasa w tej turze/);
});
check('same party, exact before offer and later turn prove expiry only after deadline plus changed public status', () => {
  const before=snapshot({turn:8,deadline:'wygasa w tej turze'});
  const after=snapshot({turn:9,offerPresent:false,status:'Stan: POKÓJ'});
  const r=proof.proveWarTransition(before,after,'n-17');
  assert.equal(r.status,'PROVEN'); assert.equal(r.cause,'expiry');
  assert.equal(r.before.turn,8); assert.equal(r.after.turn,9); assert.equal(r.counterparty,'Macedonia');
});
check('turn at the exact public expiry boundary is not reported as expiry', () => {
  const r=proof.proveWarTransition(snapshot({turn:6,deadline:'wygasa za 2 tur'}),snapshot({turn:8,offerPresent:false,status:'Stan: POKÓJ'}),'n-17');
  assert.equal(r.status,'BLOCK'); assert.match(r.reason,/without a public cause/);
});
check('offer still present blocks both refusal and expiry inference', () => {
  const r=proof.proveWarTransition(snapshot({turn:8}),snapshot({turn:9,status:'Stan: POKÓJ'}),'n-17');
  assert.equal(r.status,'BLOCK'); assert.match(r.reason,/offer remains public/);
});
check('offer disappearance after deadline with no war-state change does not prove a transition', () => {
  const r=proof.proveWarTransition(snapshot({turn:8}),snapshot({turn:9,offerPresent:false,status:'Stan: WOJNA'}),'n-17');
  assert.equal(r.status,'BLOCK'); assert.match(r.reason,/no public war-state transition/);
});
check('party mismatch blocks', () => {
  const r=proof.proveWarTransition(snapshot({turn:8}),snapshot({turn:9,party:'Rome',offerPresent:false,status:'Stan: POKÓJ'}),'n-17');
  assert.equal(r.status,'BLOCK'); assert.ok(r.missing.includes('same counterparty in before/after snapshots'));
});
check('wrong exact offer id in before snapshot blocks', () => {
  const r=proof.proveWarTransition(snapshot({turn:8,offerId:'n-other'}),snapshot({turn:9,offerPresent:false,status:'Stan: POKÓJ'}),'n-17');
  assert.equal(r.status,'BLOCK'); assert.match(r.reason,/one unambiguous exact offer/);
});
check('missing before/after turns block', () => {
  const r=proof.proveWarTransition({...snapshot({turn:8}),turn:null},snapshot({turn:9,offerPresent:false,status:'Stan: POKÓJ'}),'n-17');
  assert.equal(r.status,'BLOCK'); assert.ok(r.missing.includes('turn'));
});
check('missing public war text blocks', () => {
  const r=proof.proveWarTransition(snapshot({turn:8}),snapshot({turn:9,offerPresent:false,status:''}),'n-17');
  assert.equal(r.status,'BLOCK'); assert.ok(r.missing.includes('public war status text'));
});
check('malformed public deadline fails closed in pinned reader', () => {
  const r=snapshot({turn:8,deadline:'expires eventually'});
  assert.equal(r.status,'BLOCK');
});
check('pre-deadline disappearance, including a refusal-like outcome, has no public cause and blocks', () => {
  assert.equal(proof.proveWarTransition.length,3);
  const before=snapshot({turn:7,deadline:'wygasa za 2 tur'});
  const after=snapshot({turn:8,offerPresent:false,status:'Stan: POKÓJ'});
  const r=proof.proveWarTransition(before,after,'n-17');
  assert.equal(r.status,'BLOCK'); assert.match(r.reason,/disappeared without a public cause/);
});
const out={key:'C22/MIG15/TASK03/G43/EVAL/WAR-TRANSITION-PROOF-CHECK/01', checks:cases.length, cases, status:'WIP_NOT_QUALIFIED', notes:['This EVAL was not authorized before it was sent; checks are preserved as WIP evidence and do not qualify the OP.','Explicit refusal is unsupported by the public snapshot contract/API; no refusal cause is inferred.','Offline DOM fixture and static frozen-template review only; no browser, host, game runtime, action, or product qualification.']};
process.stdout.write(JSON.stringify(out,null,2)+'\n');
if(cases.some(x=>x.result!=='PASS')) process.exitCode=1;

