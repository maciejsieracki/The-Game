const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');

const root = path.resolve(__dirname, '../G43-TASK03-OP-SAVE-RECEIPT-PATCH-01');
const src = path.join(root, 'gra', 'src');
const savePath = path.join(src, 'game', 'save.ts');
const mainPath = path.join(src, 'main.ts');
const pnPath = path.join(src, 'game', 'diplomacy-pn-engine.ts');
const saveSrc = fs.readFileSync(savePath, 'utf8');
const mainSrc = fs.readFileSync(mainPath, 'utf8');
const pnSrc = fs.readFileSync(pnPath, 'utf8');
const baseSaveSrc = cp.execFileSync('git', ['show', 'HEAD:src/game/save.ts'], { cwd: path.join(root, 'gra'), encoding: 'utf8' });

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

const mainDecls = [
  extract(mainSrc, 'function recordTruceOfferReceipt('),
  extract(mainSrc, 'function isPersistedDiplomacyTransitionEventId('),
  extract(mainSrc, 'function diplomacyTransitionEventsForSave('),
  extract(mainSrc, 'function restoreDiplomacyTransitionEvents('),
  extract(mainSrc, 'function dismissPersistedDiplomacyTransitionEvent('),
  extract(mainSrc, 'function eventsVisibleToOwner('),
  extract(pnSrc, 'export function diploPairKey('),
];
const trucePortsStart = mainSrc.indexOf('function truceEndPorts(): TruceEndPorts {');
if (trucePortsStart < 0) throw new Error('truceEndPorts missing');
const warReturnBlock = extractBlock(mainSrc.slice(trucePortsStart), 'if (a === ME() || b === ME()) {');
const snapshotBuilder = extract(mainSrc, 'function buildSaveGameSnapshot(');
const restoreFunction = extract(mainSrc, 'function restoreGameFromSave(');
const eventsCollector = extract(mainSrc, 'function collectTurnEventsUncached(');
const eventDismissHandler = extract(mainSrc, 'function handleSidePanelEventDismiss(');
if (!snapshotBuilder.includes('diplomacyTransitionEvents: diplomacyTransitionEventsForSave(warEventLog, humanSeats.humanOwnerIds)')) throw new Error('snapshot builder is not wired to the durable channel');
if (!restoreFunction.includes('restoreDiplomacyTransitionEvents(warEventLog, saved.diplomacyTransitionEvents, humanSeats.humanOwnerIds)')) throw new Error('save restore is not wired to the durable channel');
if (!eventsCollector.includes('eventsVisibleToOwner(')) throw new Error('audience gate missing from event collection');
if (!eventDismissHandler.includes('dismissPersistedDiplomacyTransitionEvent(warEventLog, id)')) throw new Error('durable dismiss is not wired');
const mainPins = [pin('gra/src/main.ts', fs.readFileSync(mainPath)), pin('gra/src/game/diplomacy-pn-engine.ts', fs.readFileSync(pnPath))];
const savePin = pin('gra/src/game/save.ts', fs.readFileSync(savePath));
const beforeSavePin = pin('baseline HEAD:src/game/save.ts', baseSaveSrc);
const wiringPins = [pin('exact buildSaveGameSnapshot declaration', snapshotBuilder), pin('exact restoreGameFromSave declaration', restoreFunction), pin('exact collectTurnEventsUncached declaration', eventsCollector), pin('exact handleSidePanelEventDismiss declaration', eventDismissHandler)];

const prelude = `
type SaveGame = any;
type RuntimeUnit = any;
type City = any;
type LedgerHistorySave = any;
type PersistedDiplomacyTransitionEvent = {id:string;icon:string;title:string;subtitle:string;kind:'enemy'|'diplo';turnCreated:number;audienceOwnerIds:number[]};
type SidePanelEvent = {id:string;icon:string;title:string;subtitle?:string;kind:'enemy'|'diplo'|'info'|'city'|'unit'|'science'|'culture';turnCreated?:number;audienceOwnerIds?:readonly number[];[k:string]:any};
const SAVE_VERSION = 3;
const MAX_PERSISTED_DIPLOMACY_TRANSITION_EVENTS = 8;
const Nakladka:any={Las:'las'}, Ulepszenie:any={Brak:'brak'};
const isValidMapSnapshot = (_v:any)=>false;
const normalizeAmbushField = (_v:any)=>{};
const isHuman=(id:number)=>id===1||id===2;
const ME=()=>1;
let turn=73;
const warEventLog:SidePanelEvent[]=[];
const diplomacyRelations = new Map<string,any>([['1_2',{status:'wojna'}],['1_7',{status:'wojna'}],['2_7',{status:'wojna'}]]);
const getDiploRelation=(a:number,b:number)=>diplomacyRelations.get(a<b?a+'_'+b:b+'_'+a)??{status:'wojna'};
const ownerDiploLabel=(id:number)=>'Owner '+id;
const trimWarEventLog=()=>{while(warEventLog.length>8)warEventLog.pop()};
const refreshD1bHud=()=>{};
`;

const saveDecls = [
  extract(saveSrc, 'function setAwareReplacer('),
  extract(saveSrc, 'function readVersion('),
  extract(saveSrc, 'function sanitizePersistedDiplomacyTransitionEvents('),
  extract(saveSrc, 'function migrateLegacyFarmsOnForestInSave('),
  extract(saveSrc, 'export function serializeGame('),
  extract(saveSrc, 'export function deserializeGame('),
];
const greenHarness = `${prelude}\n${saveDecls.join('\n\n')}\n${mainDecls.join('\n\n')}\nfunction addWarReturnEvent(a:number,b:number){${warReturnBlock}}\nfunction assert(ok:boolean,msg:string){if(!ok)throw new Error(msg)}
const base={wersja:3,tura:73,units:[],cities:[],exploredByHuman:[],gracze:[],humanOwnerIds:[1,2],activeHumanOwnerId:1,meta:{label:'test'}};
warEventLog.length=0;
recordTruceOfferReceipt('offer-refusal-73',7,1,'refusal');
recordTruceOfferReceipt('offer-expiry-73',8,2,'expiry');
recordTruceOfferReceipt('third-party-only',7,8,'expiry');
addWarReturnEvent(1,2);
warEventLog.unshift({id:'transient-hud-73',icon:'i',title:'Transient',subtitle:'transient',kind:'info',turnCreated:73});
assert(warEventLog.length===4,'third-party receipt was emitted or event count wrong');
let selected=diplomacyTransitionEventsForSave(warEventLog,base.humanOwnerIds);
assert(selected.length===3,'transient/unauthorized event leaked into durable channel');
assert(selected.every(e=>Object.keys(e).sort().join(',')==='audienceOwnerIds,icon,id,kind,subtitle,title,turnCreated'),'transient UI fields persisted');
assert(eventsVisibleToOwner(warEventLog,1).every(e=>!e.audienceOwnerIds||e.audienceOwnerIds.includes(1)),'owner 1 visibility leaked');
assert(eventsVisibleToOwner(warEventLog,2).every(e=>!e.audienceOwnerIds||e.audienceOwnerIds.includes(2)),'owner 2 visibility leaked');
assert(eventsVisibleToOwner(warEventLog,8).every(e=>!e.audienceOwnerIds),'nonparty visibility leaked');
let serialized=serializeGame({...base,diplomacyTransitionEvents:selected});
await import('node:fs/promises').then(fs=>fs.writeFile(ROUNDTRIP_PATH,serialized,'utf8'));
let loaded=deserializeGame(await import('node:fs/promises').then(fs=>fs.readFile(ROUNDTRIP_PATH,'utf8')));
assert(loaded.diplomacyTransitionEvents?.length===3,'saved receipts did not survive load');
warEventLog.length=0;
restoreDiplomacyTransitionEvents(warEventLog,loaded.diplomacyTransitionEvents,loaded.humanOwnerIds);
assert(warEventLog.length===3,'restore count mismatch');
restoreDiplomacyTransitionEvents(warEventLog,loaded.diplomacyTransitionEvents,loaded.humanOwnerIds);
assert(warEventLog.length===3,'repeated restore duplicated records');
recordTruceOfferReceipt('offer-refusal-73',7,1,'refusal');
recordTruceOfferReceipt('offer-expiry-73',8,2,'expiry');
addWarReturnEvent(1,2);
assert(warEventLog.filter(e=>e.id.startsWith('truce-offer-receipt-')).length===2,'transition writer duplicated saved receipt IDs');
assert(warEventLog.filter(e=>e.id==='truce-war-73-1_2').length===1,'war-return branch duplicated after load');
serialized=serializeGame({...base,diplomacyTransitionEvents:diplomacyTransitionEventsForSave(warEventLog,base.humanOwnerIds)});
loaded=deserializeGame(serialized);
warEventLog.length=0; restoreDiplomacyTransitionEvents(warEventLog,loaded.diplomacyTransitionEvents,loaded.humanOwnerIds);
assert(warEventLog.length===3,'second save/load duplicated or lost records');
assert(dismissPersistedDiplomacyTransitionEvent(warEventLog,'truce-offer-receipt-refusal-offer-refusal-73'),'receipt dismiss failed');
assert(dismissPersistedDiplomacyTransitionEvent(warEventLog,'truce-war-73-1_2'),'war-return dismiss failed');
const afterDismiss=diplomacyTransitionEventsForSave(warEventLog,base.humanOwnerIds);
assert(afterDismiss.length===1 && afterDismiss[0].id==='truce-offer-receipt-expiry-offer-expiry-73','dismissed records re-entered save');
const dismissedLoad=deserializeGame(serializeGame({...base,diplomacyTransitionEvents:afterDismiss}));
warEventLog.length=0; restoreDiplomacyTransitionEvents(warEventLog,dismissedLoad.diplomacyTransitionEvents,dismissedLoad.humanOwnerIds);
assert(warEventLog.length===1 && warEventLog[0].id==='truce-offer-receipt-expiry-offer-expiry-73','dismiss did not survive save/load');
const many=Array.from({length:10},(_,i)=>({id:'truce-offer-receipt-expiry-bound-'+i,icon:'⚔',title:'Offer '+i,subtitle:'Expiry',kind:'diplo',turnCreated:70+i,audienceOwnerIds:[1]}));
assert(deserializeGame(serializeGame({...base,diplomacyTransitionEvents:many})).diplomacyTransitionEvents?.length===8,'record bound not applied');
const malformed=deserializeGame(JSON.stringify({...base,diplomacyTransitionEvents:[{id:'bad',icon:'x',title:'bad',subtitle:'bad',kind:'info',turnCreated:73,audienceOwnerIds:[1]},null,{id:'truce-offer-receipt-expiry-foreign',icon:'⚔',title:'foreign',subtitle:'Expiry',kind:'diplo',turnCreated:73,audienceOwnerIds:[7,8]}]}));
assert(malformed.diplomacyTransitionEvents?.length===0,'malformed/unauthorized records were accepted');
const wrongType=deserializeGame(JSON.stringify({...base,diplomacyTransitionEvents:'bad'}));
assert(wrongType.diplomacyTransitionEvents===undefined,'wrong-type field fabricated a receipt list');
const legacy=deserializeGame(JSON.stringify({...base}));
assert(legacy.diplomacyTransitionEvents===undefined,'legacy save fabricated transition history');
warEventLog.push({id:'truce-offer-receipt-expiry-stale',icon:'⚔',title:'stale',subtitle:'x',kind:'diplo',turnCreated:1,audienceOwnerIds:[1]});
restoreDiplomacyTransitionEvents(warEventLog,legacy.diplomacyTransitionEvents,legacy.humanOwnerIds);
assert(warEventLog.every(e=>!isPersistedDiplomacyTransitionEventId(e.id)),'legacy restore kept stale/fabricated transition event');
console.log(JSON.stringify({ok:true,green:['refusal/expiry/war-return write-read','repeat save/load no duplicates','legacy omission no fabricated history','malformed and unauthorized records rejected','max eight records','party-only visibility','durable dismissal'],wiringPins:WIRING_PINS,redBaselinePin:RED_PIN,saveSourcePin:SAVE_PIN,mainSourcePins:MAIN_PINS},null,2));
`;

const redDecls = [
  extract(baseSaveSrc, 'function setAwareReplacer('),
  extract(baseSaveSrc, 'function readVersion('),
  extract(baseSaveSrc, 'function migrateLegacyFarmsOnForestInSave('),
  extract(baseSaveSrc, 'export function serializeGame('),
  extract(baseSaveSrc, 'export function deserializeGame('),
];
const redHarness = `${prelude}\n${redDecls.join('\n\n')}\nconst payload={wersja:3,tura:73,units:[],cities:[],exploredByHuman:[],gracze:[],humanOwnerIds:[1],activeHumanOwnerId:1,diplomacyTransitionEvents:[{id:'truce-offer-receipt-refusal-red',icon:'⚔',title:'Offer',subtitle:'Refusal',kind:'diplo',turnCreated:73,audienceOwnerIds:[1]}]};\nconst before=deserializeGame(serializeGame(payload));\nif(before.diplomacyTransitionEvents!==undefined)throw new Error('baseline unexpectedly persisted receipts');\nconsole.log(JSON.stringify({red:true,baseline:'9941 pre-patch serializer',fieldAfterLoad:before.diplomacyTransitionEvents,baselinePin:RED_PIN}));\n`;

const roundtripPath = path.join(__dirname, 'roundtrip-save.json');
const greenPath = path.join(__dirname, 'persistence-green.mts');
const redPath = path.join(__dirname, 'persistence-red.mts');
const redPin = pin('baseline HEAD:src/game/save.ts', baseSaveSrc);
fs.writeFileSync(redPath, redHarness.replaceAll('RED_PIN', JSON.stringify(redPin)));
fs.writeFileSync(greenPath, greenHarness.replaceAll('ROUNDTRIP_PATH', JSON.stringify(roundtripPath)).replace('RED_PIN', JSON.stringify(redPin)).replace('SAVE_PIN', JSON.stringify(savePin)).replace('MAIN_PINS', JSON.stringify(mainPins)).replace('WIRING_PINS', JSON.stringify(wiringPins)));
for (const file of [redPath, greenPath]) {
  const run = cp.spawnSync('node', ['--experimental-strip-types', file], { cwd: root, encoding: 'utf8' });
  if (run.stdout) process.stdout.write(run.stdout);
  if (run.stderr) process.stderr.write(run.stderr);
  if (run.status !== 0) process.exit(run.status || 1);
  fs.appendFileSync(path.join(__dirname, 'save-receipt-output.txt'), path.basename(file) + '\n' + run.stdout);
}
