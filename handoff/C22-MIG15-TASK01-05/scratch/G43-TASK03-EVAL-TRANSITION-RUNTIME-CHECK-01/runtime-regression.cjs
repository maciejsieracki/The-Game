const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');

const root = path.resolve(__dirname, '../G43-TASK03-OP-RECEIPT-TRANSITION-RUNTIME-01');
const after = path.join(root, 'after-copy', 'gra', 'src');
const patchPath = path.resolve(root, '..', 'G43-TASK03-DEFENSE-STANDALONE-IMPORT-01', 'refusal-receipt-standalone.patch');
const patchCopy = path.join(root, 'refusal-receipt-standalone.patch');
if (!fs.existsSync(patchCopy)) fs.copyFileSync(patchPath, patchCopy);
const sources = {
  main: fs.readFileSync(path.join(after, 'main.ts'), 'utf8'),
  lock: fs.readFileSync(path.join(after, 'game/diplomacy-peace-lock.ts'), 'utf8'),
  pn: fs.readFileSync(path.join(after, 'game/diplomacy-pn-engine.ts'), 'utf8'),
  diplo: fs.readFileSync(path.join(after, 'game/diplomacy.ts'), 'utf8'),
  cred: fs.readFileSync(path.join(after, 'game/diplomacy-credibility.ts'), 'utf8'),
};

function extract(src, marker) {
  const start = src.indexOf(marker);
  if (start < 0) throw new Error('marker not found: ' + marker);
  const paren = src.indexOf('(', start);
  let parenDepth = 0, quoteHead = '', escapedHead = false, closeParen = -1;
  for (let i = paren; i < src.length; i++) {
    const c = src[i];
    if (quoteHead) { if (escapedHead) escapedHead = false; else if (c === '\\') escapedHead = true; else if (c === quoteHead) quoteHead = ''; continue; }
    if (c === "'" || c === '"' || c === '`') { quoteHead = c; continue; }
    if (c === '(') parenDepth++;
    else if (c === ')' && --parenDepth === 0) { closeParen = i; break; }
  }
  const open = closeParen >= 0 ? src.indexOf('{', closeParen) : src.indexOf('{', start);
  let depth = 0, quote = '', lineComment = false, blockComment = false, template = false, escaped = false;
  for (let i = open; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return src.slice(start, i + 1).replace(/^export\s+/, '');
  }
  throw new Error('unclosed declaration: ' + marker);
}
function fn(src, marker) { return extract(src, marker); }
function block(src, marker) {
  const start = src.indexOf(marker);
  if (start < 0) throw new Error('block marker not found: ' + marker);
  const open = src.indexOf('{', start);
  let depth = 0, quote = '', lineComment = false, blockComment = false, escaped = false;
  for (let i = open; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error('unclosed block: ' + marker);
}

const picked = [
  fn(sources.pn, 'export function diploPairKey('),
  fn(sources.diplo, 'function clamp('),
  fn(sources.diplo, 'export function clampRelationForWar('),
  fn(sources.diplo, 'export function applyDiplomaticEvent('),
  fn(sources.cred, 'export function applyWiarygodnoscTempoDoDelty('),
  fn(sources.lock, 'export function truceEndOfferExpired('),
  fn(sources.lock, 'export function clearTruceEndOfferCore('),
  fn(sources.lock, 'export function truceEndToWarCore('),
  fn(sources.lock, 'export function truceEndTickPair('),
  fn(sources.main, 'function getDiploRelation('),
  fn(sources.main, 'function getDiploPairMeta('),
  fn(sources.main, 'function setDiploPairMeta('),
  fn(sources.main, 'function setDiploRelation('),
  fn(sources.main, 'function applyDiploEventTracked('),
  fn(sources.main, 'function truceEndToWar('),
  fn(sources.main, 'function truceEndPorts(): TruceEndPorts {'),
  fn(sources.main, 'function recordTruceOfferReceipt('),
  fn(sources.main, 'function tickTrucePairAndRecordOfferExpiry('),
];
const refusalBlock = block(sources.main, "if (p.cmdType === 'zaproponuj_pokoj' && isTruceEndInbox) {");
const fhash = picked.map((text, i) => ({ i, bytes: Buffer.byteLength(text), sha256: crypto.createHash('sha256').update(text).digest('hex') }));
const srcHash = Object.fromEntries(Object.entries({ main: path.join(after, 'main.ts'), lock: path.join(after, 'game/diplomacy-peace-lock.ts'), pn: path.join(after, 'game/diplomacy-pn-engine.ts'), diplo: path.join(after, 'game/diplomacy.ts'), cred: path.join(after, 'game/diplomacy-credibility.ts') }).map(([k, p]) => [k, { bytes: fs.statSync(p).size, sha256: crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex') }]));

const prelude = `
type Relation = { status: 'wojna'|'pokoj'|'NAP'|'sojusz'; zaufanie: number; respekt: number };
type TruceEndOffer = { inboxId: string; fromOwnerId: number; toOwnerId: number; turn: number };
type DiploPairMeta = { truceEndOffer?: TruceEndOffer; [k: string]: any };
type TruceEndPorts = { getMeta(a:number,b:number):DiploPairMeta; setMeta(a:number,b:number,m:DiploPairMeta):void; getStatus(a:number,b:number):Relation['status']; getArmyM(id:number):number; isHuman(id:number):boolean; declareWarAfterTruce(a:number,b:number):void; enqueueOffer(ownerId:number,reason:string,recipientOwnerId:number):string; removeOffer(id:string,from:number,to:number):void; settlePeacePrice(a:number,b:number,c:number):boolean; quotePn(a:number,b:number):number; finalizePeace(a:number,b:number):void };
type DiplomaticEvent = 'wojna_wypowiedziana'|'trybut_odmowa';
type DiplomacyParams = any;
const diplomacyRelations = new Map<string, Relation>();
const diplomacyPairMeta = new Map<string, DiploPairMeta>();
const pendingDiplomacyInbox: any[] = [];
const warEventLog: any[] = [];
let turn = 0;
const ME = () => 1;
const relationKey = (a:number,b:number) => a < b ? String(a)+'_'+String(b) : String(b)+'_'+String(a);
const isHuman = (id:number) => id === 1;
const isBarbarian = (_id:number) => false;
const isMe = (id:number) => id === 1;
const getWiarygodnosc = (_id:number) => 0;
const DIPLOMACY_PARAMS = {};
const recordDiploFactor = (..._args:any[]) => {};
const resetWarBattlePoints = (m:any) => m;
const recordAiAiWarPeaceNews = (..._args:any[]) => {};
const refreshCityMapOutlines = () => {};
const refreshTerritoryBorderOverlay = () => {};
const pruneStaleAllianceConflictPending = () => {};
const breakTreatiesOnWar = (..._args:any[]) => {};
const ownerDiploLabel = (id:number) => 'Owner ' + id;
const trimWarEventLog = () => { if (warEventLog.length > 200) warEventLog.length = 200; };
const refreshD1bHud = () => {};
const validateActiveSieges = () => {};
const allianceConflictGameScope = {};
const diploWarReasonCtx:any = null;
const allianceConflictChoiceInProgress = new Set<string>();
const activeDeals:any[] = [];
const allianceFormalKindBetween = (..._args:any[]) => null;
const pendingDiplomacyRecipientOwnerId = (p:any) => p.recipientOwnerId;
const enqueueTruceEndOffer = (..._args:any[]) => 'unused';
const settleTruceEndPrice = (..._args:any[]) => false;
const aiAiPeacePriceFor = (..._args:any[]) => ({ requiredPn: 0 });
const finalizePeaceTreatyBetween = (..._args:any[]) => {};
`;
const harness = `${prelude}\n${picked.join('\n\n')}\n
const truceEndOfferExpiredForReceipt = truceEndOfferExpired;
function assert(ok:boolean, msg:string) { if (!ok) throw new Error(msg); }
function runActualRefusalBranch(p:any,truceOffer:any,isTruceEndInbox:boolean) { ${refusalBlock} }
function seedOffer(id:string, from:number, to:number, offerTurn:number) {
  const key = diploPairKey(from,to);
  diplomacyRelations.set(key, {status:'pokoj',zaufanie:0,respekt:0});
  diplomacyPairMeta.set(key, {truceEndOffer:{inboxId:id,fromOwnerId:from,toOwnerId:to,turn:offerTurn}});
  pendingDiplomacyInbox.push({id,ownerId:from,cmdType:'zaproponuj_pokoj',recipientOwnerId:to});
}
function receipt(id:string) { return warEventLog.filter(e => typeof e.id === 'string' && e.id.startsWith('truce-offer-receipt-') && e.id.endsWith('-'+id)); }
function validateReceipt(id:string,cause:string,from:number,to:number,atTurn:number) {
  const got=receipt(id); assert(got.length===1, 'expected exactly one receipt '+id+', got '+got.length);
  const e=got[0]; assert(e.id==='truce-offer-receipt-'+cause+'-'+id, 'wrong event ID');
  assert(e.title.includes('Owner '+from) && e.title.includes('Owner '+to), 'receipt parties missing');
  assert(e.subtitle.includes(cause==='expiry'?'Wygasniecie':'Odmowa') && e.subtitle.includes('turze '+atTurn) && e.subtitle.includes('wojna'), 'cause/turn/war status missing: '+JSON.stringify(e));
  assert(!/gold|currency|payer|terms|third party/i.test(JSON.stringify(e)), 'receipt leaks unrelated data');
}
// Two independent expiry offers establish the exact boundary: expiry is offerTurn+1.
seedOffer('offer-A',7,1,17); seedOffer('offer-B',8,1,40);
const ports=truceEndPorts();
turn=17; tickTrucePairAndRecordOfferExpiry(ports,7,1); assert(receipt('offer-A').length===0,'offer A expired on offer turn');
turn=18; tickTrucePairAndRecordOfferExpiry(ports,7,1); validateReceipt('offer-A','expiry',7,1,18);
assert(getDiploRelation(7,1).status==='wojna','offer A did not return to war');
assert(!pendingDiplomacyInbox.some(p=>p.id==='offer-A'),'offer A exact inbox ID not removed');
turn=19; tickTrucePairAndRecordOfferExpiry(ports,7,1); assert(receipt('offer-A').length===1,'offer A duplicate receipt');
turn=40; tickTrucePairAndRecordOfferExpiry(ports,8,1); assert(receipt('offer-B').length===0,'offer B expired on offer turn');
turn=41; tickTrucePairAndRecordOfferExpiry(ports,8,1); validateReceipt('offer-B','expiry',8,1,41);
assert(getDiploRelation(8,1).status==='wojna','offer B did not return to war');
assert(!pendingDiplomacyInbox.some(p=>p.id==='offer-B'),'offer B exact inbox ID not removed');
turn=42; tickTrucePairAndRecordOfferExpiry(ports,8,1); assert(receipt('offer-B').length===1,'offer B duplicate receipt');
// Exercise the real refusal transition core and receipt writer on a separate offer.
seedOffer('offer-R',9,1,60); turn=60; const refusalOffer={inboxId:'offer-R',fromOwnerId:9,toOwnerId:1,turn:60}; runActualRefusalBranch({id:'offer-R',cmdType:'zaproponuj_pokoj',ownerId:9},refusalOffer,true);
validateReceipt('offer-R','refusal',9,1,60); assert(getDiploRelation(9,1).status==='wojna','refusal did not return to war');
assert(!pendingDiplomacyInbox.some(p=>p.id==='offer-R'),'refusal exact inbox ID not removed');
runActualRefusalBranch({id:'offer-R',cmdType:'zaproponuj_pokoj',ownerId:9},refusalOffer,true); assert(receipt('offer-R').length===1,'refusal duplicate receipt');
assert(warEventLog.some(e=>e.id==='truce-offer-receipt-expiry-offer-A'),'receipt was not retained in event journal');
console.log(JSON.stringify({ok:true, scenarios:['expiry offer-A at 18 after 17','expiry offer-B at 41 after 40','refusal offer-R at 60','exact removal','war transition','receipt dedupe','journal retention'], sourcePins:SOURCE_PINS, extractedFunctionPins:FUNCTION_PINS, refusalBranchPin:{bytes:REFUSAL_BRANCH_BYTES,sha256:'REFUSAL_BRANCH_HASH'}},null,2));
`;
const outPath = path.join(__dirname, 'runtime-harness.mts');
const refusalBytes = Buffer.byteLength(refusalBlock);
const refusalHash = crypto.createHash('sha256').update(refusalBlock).digest('hex');
fs.writeFileSync(outPath, harness.replace('SOURCE_PINS', JSON.stringify(srcHash)).replace('FUNCTION_PINS', JSON.stringify(fhash)).replace('REFUSAL_BRANCH_BYTES', String(refusalBytes)).replace('REFUSAL_BRANCH_HASH', refusalHash));
const r = cp.spawnSync('node', ['--experimental-strip-types', outPath], { cwd: root, encoding: 'utf8' });
fs.writeFileSync(path.join(__dirname, 'runtime-output.txt'), (r.stdout || '') + (r.stderr || ''));
if (r.status !== 0) { process.stderr.write((r.stdout || '') + (r.stderr || '')); process.exit(r.status || 1); }
process.stdout.write(r.stdout);
