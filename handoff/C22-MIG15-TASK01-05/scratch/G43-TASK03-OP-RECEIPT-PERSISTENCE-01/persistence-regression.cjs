const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = __dirname;
const src = path.join(root, 'gra', 'src');
const savePath = path.join(src, 'game', 'save.ts');
const mainPath = path.join(src, 'main.ts');
const pnPath = path.join(src, 'game', 'diplomacy-pn-engine.ts');
const saveSrc = fs.readFileSync(savePath, 'utf8');
const mainSrc = fs.readFileSync(mainPath, 'utf8');
const pnSrc = fs.readFileSync(pnPath, 'utf8');

function extract(source, marker) {
  const start = source.indexOf(marker);
  if (start < 0) throw new Error('marker not found: ' + marker);
  const paren = source.indexOf('(', start);
  let pd = 0, quoteHead = '', escapedHead = false, close = -1;
  for (let i = paren; i < source.length; i++) {
    const c = source[i];
    if (quoteHead) { if (escapedHead) escapedHead = false; else if (c === '\\') escapedHead = true; else if (c === quoteHead) quoteHead = ''; continue; }
    if (c === "'" || c === '"' || c === '`') { quoteHead = c; continue; }
    if (c === '(') pd++;
    else if (c === ')' && --pd === 0) { close = i; break; }
  }
  const open = close >= 0 ? source.indexOf('{', close) : source.indexOf('{', start);
  let depth = 0, quote = '', lineComment = false, blockComment = false, escaped = false;
  for (let i = open; i < source.length; i++) {
    const c = source[i], n = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return source.slice(start, i + 1).replace(/^export\s+/, '');
  }
  throw new Error('unclosed declaration: ' + marker);
}
function extractBlock(source, marker) {
  const start = source.indexOf(marker);
  if (start < 0) throw new Error('block marker not found: ' + marker);
  const open = source.indexOf('{', start);
  let depth = 0, quote = '', lineComment = false, blockComment = false, escaped = false;
  for (let i = open; i < source.length; i++) {
    const c = source[i], n = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('unclosed block: ' + marker);
}
function pin(file, text) { return { file, bytes: Buffer.byteLength(text), sha256: crypto.createHash('sha256').update(text).digest('hex') }; }

const declarations = [
  extract(saveSrc, 'function setAwareReplacer('),
  extract(saveSrc, 'function readVersion('),
  extract(saveSrc, 'function migrateLegacyFarmsOnForestInSave('),
  extract(saveSrc, 'export function serializeGame('),
  extract(saveSrc, 'export function deserializeGame('),
  extract(mainSrc, 'function recordTruceOfferReceipt('),
  extract(pnSrc, 'export function diploPairKey('),
];
const warReturnBlock = extractBlock(mainSrc, 'if (a === ME() || b === ME()) {');
const snapshotBuilder = extract(mainSrc, 'function buildSaveGameSnapshot(');
if (snapshotBuilder.includes('warEventLog')) throw new Error('unexpected warEventLog in actual snapshot builder');
const declarationPins = declarations.map((d, i) => ({ index: i, ...pin('exact extracted declaration', d) }));
const sourcePins = [pin('gra/src/game/save.ts', fs.readFileSync(savePath)), pin('gra/src/main.ts', fs.readFileSync(mainPath)), pin('gra/src/game/diplomacy-pn-engine.ts', fs.readFileSync(pnPath))];
const builderPin = pin('exact buildSaveGameSnapshot declaration', snapshotBuilder);
const warReturnPin = pin('exact war-return event branch', warReturnBlock);

const harness = `
type SaveGame = any;
type RuntimeUnit = any;
type City = any;
const SAVE_VERSION = 3;
const ME = () => 1;
const Nakladka:any = { Las: 'las' };
const Ulepszenie:any = { Brak: 'brak' };
const isValidMapSnapshot = (_value:any) => false;
const normalizeAmbushField = (_value:any) => {};
const diplomacyRelations = new Map<string,any>();
const warEventLog:any[] = [];
let turn = 73;
function getDiploRelation(a:number,b:number) { return diplomacyRelations.get(a < b ? a+'_'+b : b+'_'+a) ?? {status:'wojna'}; }
function ownerDiploLabel(id:number) { return 'Owner '+id; }
function trimWarEventLog() { if (warEventLog.length > 200) warEventLog.length = 200; }
function refreshD1bHud() {}
${declarations.join('\n\n')}
function addWarReturnEvent(a:number,b:number) { ${warReturnBlock} }
function assert(ok:boolean,msg:string) { if (!ok) throw new Error(msg); }
const refusal = { cause:'refusal', id:'persist-refusal-73', from:7, to:1, turn:73 };
const expiry = { cause:'expiry', id:'persist-expiry-73', from:8, to:1, turn:73 };
recordTruceOfferReceipt(refusal.id, refusal.from, refusal.to, 'refusal');
recordTruceOfferReceipt(expiry.id, expiry.from, expiry.to, 'expiry');
addWarReturnEvent(1,9);
const returnWar = warEventLog.find(e=>e.id==='truce-war-73-1_9');
assert(returnWar!==undefined,'actual war-return branch did not emit event');
const eventIds = warEventLog.map(e=>e.id);
assert(eventIds.includes('truce-offer-receipt-refusal-persist-refusal-73'),'refusal receipt not created by actual writer');
assert(eventIds.includes('truce-offer-receipt-expiry-persist-expiry-73'),'expiry receipt not created by actual writer');
assert(eventIds.includes(returnWar.id),'war-return event absent');
const save:any = { wersja:3, tura:73, units:[], cities:[], exploredByHuman:[], gracze:[], humanOwnerIds:[0], activeHumanOwnerId:0, diploRelations:{'1_7':{status:'wojna'},'1_8':{status:'wojna'}}, meta:{diplomacyPairMeta:[['1_7',{truceEndOffer:undefined}],['1_8',{truceEndOffer:undefined}]]}, warEventLog };
const serialized = serializeGame(save);
await import('node:fs/promises').then(fs => fs.writeFile(ROUNDTRIP_PATH, serialized, 'utf8'));
const persistedText = await import('node:fs/promises').then(fs => fs.readFile(ROUNDTRIP_PATH, 'utf8'));
const loaded:any = deserializeGame(persistedText);
assert(persistedText.includes('truce-offer-receipt-refusal-persist-refusal-73'),'receipt absent from serialized bytes');
assert(persistedText.includes('truce-offer-receipt-expiry-persist-expiry-73'),'expiry absent from serialized bytes');
assert(persistedText.includes(returnWar.id),'war-return event absent from serialized bytes');
assert(loaded.meta.diplomacyPairMeta.length===2,'pair metadata did not persist');
const loadedEvents = (loaded as any).warEventLog;
assert(loadedEvents === undefined,'expected current reader to drop unsupported top-level warEventLog');
warEventLog.length = 0;
recordTruceOfferReceipt(refusal.id, refusal.from, refusal.to, 'refusal');
recordTruceOfferReceipt(expiry.id, expiry.from, expiry.to, 'expiry');
assert(warEventLog.filter(e=>e.id==='truce-offer-receipt-refusal-persist-refusal-73').length===1,'refusal retry missing after load');
assert(warEventLog.filter(e=>e.id==='truce-offer-receipt-expiry-persist-expiry-73').length===1,'expiry retry missing after load');
recordTruceOfferReceipt(refusal.id, refusal.from, refusal.to, 'refusal');
recordTruceOfferReceipt(expiry.id, expiry.from, expiry.to, 'expiry');
assert(warEventLog.filter(e=>e.id==='truce-offer-receipt-refusal-persist-refusal-73').length===1,'writer failed in-memory dedupe after reload');
assert(warEventLog.filter(e=>e.id==='truce-offer-receipt-expiry-persist-expiry-73').length===1,'writer failed in-memory dedupe after reload');
// Negative lost-data case: deletion from stored JSON yields a successful load with no receipt state.
const negativeText = persistedText.replace(/,"warEventLog":\[[^]*?\](?=,|})/, '');
const negativeLoaded:any = deserializeGame(negativeText);
assert(negativeLoaded.warEventLog===undefined,'lost-data case unexpectedly restored receipt log');
console.log(JSON.stringify({ok:true,serializerWriteRead:'actual serializeGame -> scratch file -> actual deserializeGame',receiptEvents:eventIds,actualSnapshotBuilder:{includesWarEventLog:false,pin:BUILDER_PIN},actualWarReturnBranchPin:WAR_RETURN_PIN,loadResult:{warEventLog:loadedEvents??null,pairMetaCount:loaded.meta.diplomacyPairMeta.length},postLoadPersistence:'FAIL: actual save builder omits warEventLog and actual reader drops an injected top-level warEventLog',postLoadDedup:'PASS only within new in-memory log: after a post-load re-record, the actual writer suppresses a second call; the pre-save event ID itself was lost',negativeLostData:'PASS: removing warEventLog from stored bytes still loads and has no receipt log',sourcePins:SOURCE_PINS,declarationPins:DECL_PINS},null,2));
`;
const roundtripPath = path.join(root, 'roundtrip-save.json');
const harnessPath = path.join(root, 'persistence-harness.mts');
fs.writeFileSync(harnessPath, harness.replaceAll('ROUNDTRIP_PATH', JSON.stringify(roundtripPath)).replace('SOURCE_PINS', JSON.stringify(sourcePins)).replace('DECL_PINS', JSON.stringify(declarationPins)).replace('BUILDER_PIN', JSON.stringify(builderPin)).replace('WAR_RETURN_PIN', JSON.stringify(warReturnPin)));
const { spawnSync } = require('node:child_process');
const result = spawnSync('node', ['--experimental-strip-types', harnessPath], { cwd: root, encoding: 'utf8' });
fs.writeFileSync(path.join(root, 'persistence-output.txt'), (result.stdout || '') + (result.stderr || ''));
if (result.status !== 0) { process.stderr.write((result.stdout || '') + (result.stderr || '')); process.exit(result.status || 1); }
process.stdout.write(result.stdout);
