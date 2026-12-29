'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..', '..');
const opDir = path.join(root, 'scratch', 'G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01');
const afterMain = fs.readFileSync(path.join(opDir,'after-copy/gra/src/main.ts'),'utf8');
const afterHud = fs.readFileSync(path.join(opDir,'after-copy/gra/src/ui/diplomacyPendingHud.ts'),'utf8');
const patch = path.join(opDir,'public-offer-identity.patch');
const frozenTree = 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81';

// The proposed patch must be clean against the already extracted frozen copy.
const patchCheck = spawnSync('git',['apply','--check','--directory=scratch/G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01/frozen-copy',patch],{cwd:root,encoding:'utf8'});
assert.equal(patchCheck.status,0,patchCheck.stderr || patchCheck.stdout);

// Verify copied source is byte-identical to the named frozen Git tree.
const frozenFiles = {};
for (const rel of ['gra/src/main.ts','gra/src/ui/diplomacyPendingHud.ts']) {
  const b = execFileSync('git',['-C','The-Game','show',`${frozenTree}:${rel}`],{cwd:root,maxBuffer:8*1024*1024});
  const copy = fs.readFileSync(path.join(opDir,'frozen-copy',rel));
  assert.deepEqual(copy,b,`frozen source drift: ${rel}`);
  frozenFiles[rel] = {bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')};
}

// Extract the exact production resolver predicate from the patched TypeScript and
// execute that expression with controlled public inbox/offer objects.
const guardNeedle = 'if (expectedOfferIdentity.inboxId !== id';
const guardAt = afterMain.indexOf(guardNeedle);
assert.ok(guardAt >= 0,'exact resolver guard not found');
const open = afterMain.lastIndexOf('if (',guardAt) + 4;
let depth=1, end=open;
for (; end<afterMain.length && depth; end++) { const ch=afterMain[end]; if(ch==='(') depth++; else if(ch===')') depth--; }
assert.equal(depth,0,'resolver guard parenthesis parse');
const guardExpr = afterMain.slice(open,end-1);
const guard = new Function('expectedOfferIdentity','id','p','ME','pendingDiplomacyRecipientOwnerId','liveOffer','truceEndOfferExpired','turn',`return Boolean(${guardExpr});`);

// Load and execute the exact frozen expiry helper body, rather than substituting
// an independent interpretation of the turn boundary.
const lockPath = path.join(__dirname,'frozen-diplomacy-peace-lock.ts');
const lock = fs.readFileSync(lockPath,'utf8');
const lockGitBytes = execFileSync('git',['-C','The-Game','show',`${frozenTree}:gra/src/game/diplomacy-peace-lock.ts`],{cwd:root,maxBuffer:2*1024*1024});
assert.deepEqual(Buffer.from(lock,'utf8'),lockGitBytes,'copied frozen expiry helper differs from Git tree object');
const expiredMatch = lock.match(/export function truceEndOfferExpired\(offerTurn: number, currentTurn: number\): boolean \{([\s\S]*?)\n\}/);
assert.ok(expiredMatch,'frozen expiry helper missing');
const truceEndOfferExpired = new Function('offerTurn','currentTurn',expiredMatch[1]);

const base = {
  id:'offer-7', p:{id:'offer-7',ownerId:11,recipientOwnerId:22}, active:22, turn:5,
  identity:{inboxId:'offer-7',fromOwnerId:11,toOwnerId:22,activeOwnerId:22,payerOwnerId:11,amount:7,currency:'surowce',offerTurn:5,termsRevision:3},
  offer:{inboxId:'offer-7',fromOwnerId:11,toOwnerId:22,termsPayerId:11,termsAmount:7,termsCurrency:'surowce',turn:5,termsRevision:3},
};
function isBlocked(x=base) { return guard(x.identity,x.id,x.p,()=>x.active,row=>row.recipientOwnerId,x.offer,truceEndOfferExpired,x.turn); }
assert.equal(isBlocked(),false,'unchanged exact offer should pass guard');
const scenarios = [
  ['inbox ID changed', x=>{x.identity.inboxId='offer-other';}],
  ['live inbox row ID changed', x=>{x.p.id='offer-other';}],
  ['sender/party changed in inbox row', x=>{x.p.ownerId=12;}],
  ['recipient party changed in live offer', x=>{x.offer.toOwnerId=23;}],
  ['payer changed', x=>{x.offer.termsPayerId=22;}],
  ['amount changed', x=>{x.offer.termsAmount=8;}],
  ['currency changed', x=>{x.offer.termsCurrency='miasto';}],
  ['offer turn substituted', x=>{x.offer.turn=4;}],
  ['offer expired after boundary', x=>{x.turn=6;}],
  ['active player substituted', x=>{x.active=23;}],
  ['terms revision changed', x=>{x.offer.termsRevision=4;}],
  ['live offer disappeared', x=>{x.offer=null;}],
  ['recipient resolver substituted', x=>{x.p.recipientOwnerId=23;}],
];
for(const [name,mutate] of scenarios){ const x=structuredClone(base); mutate(x); assert.equal(isBlocked(x),true,`guard did not block: ${name}`); }
assert.equal(truceEndOfferExpired(5,5),false,'offer should be valid at same-turn boundary');
assert.equal(truceEndOfferExpired(5,6),true,'offer should expire on later turn');

// The input identity object is populated from the selected inbox record and
// matched offer; the same captured object reaches the one selected modal/callback.
const bindings = [
  'inboxId: p.id','fromOwnerId: p.ownerId','toOwnerId: recipientOwnerId','activeOwnerId: ME()',
  'payerOwnerId: truceOffer.termsPayerId','amount: truceOffer.termsAmount',
  'currency: truceOffer.termsCurrency','offerTurn: truceOffer.turn','termsRevision: truceOffer.termsRevision',
  'const p = pendingDiplomacyInbox.find(x => x.id === id)',
  '() => resolvePendingDiplomacy(p.id, true, truceTermsRevision, modalToken, selectedOfferIdentity)',
  '() => resolvePendingDiplomacy(p.id, false, truceTermsRevision, modalToken, selectedOfferIdentity)',
];
for(const marker of bindings) assert.ok(afterMain.includes(marker),`missing exact identity binding: ${marker}`);
for(const marker of [
  'root.dataset.inboxId = identity.inboxId','root.dataset.fromOwnerId = String(identity.fromOwnerId)',
  'root.dataset.toOwnerId = String(identity.toOwnerId)','root.dataset.activeOwnerId = String(identity.activeOwnerId)',
  'root.dataset.payerOwnerId = String(identity.payerOwnerId)','root.dataset.offerAmount = String(identity.amount)',
  'root.dataset.offerCurrency = identity.currency','root.dataset.offerTurn = String(identity.offerTurn)',
  'root.dataset.termsRevision = String(identity.termsRevision)',
]) assert.ok(afterHud.includes(marker),`missing visible public identity field: ${marker}`);

// No inbox array or unrelated party payload is passed into the modal. The sole
// optional navigation value is a boolean and callback; modal identity is the
// selected row's scalar identity tuple.
const modalCallStart = afterMain.indexOf('showDiplomacyPendingModal(',afterMain.indexOf('function openDiplomacyPendingById'));
const modalCallEnd = afterMain.indexOf('\n      );',modalCallStart);
assert.ok(modalCallStart>=0 && modalCallEnd>modalCallStart,'selected modal call not found');
const modalCall = afterMain.slice(modalCallStart,modalCallEnd);
assert.match(modalCall,/id: p\.id,[\s\S]*?civName: p\.civName,[\s\S]*?identity: selectedOfferIdentity/);
assert.match(modalCall,/hasNext: hasNextOpenDiploProposal\(p\.ownerId, id\)/);
assert.match(modalCall,/onNext: \(\) => openNextOpenDiploProposal\(p\.ownerId\)/);
assert.doesNotMatch(modalCall,/pendingDiplomacyInbox\.(map|filter)|allianceWarCallHistory|humanSeats\.humanOwnerIds/);
assert.doesNotMatch(afterHud,/pendingDiplomacyInbox|humanSeats|allianceWarCallHistory/);

console.log(JSON.stringify({verdict:'OFFLINE_PUBLIC_IDENTITY_GUARDS_OK; NO_PRODUCT_APPLICATION',frozenTree,patchCheck:'PASS',frozenFiles,negativeCases:scenarios.map(x=>x[0]),expiryBoundary:'same turn valid; later turn blocked',identityBindings:bindings.length,thirdPartyLeakCheck:'PASS'},null,2));
