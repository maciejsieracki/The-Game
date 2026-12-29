'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const cp=require('node:child_process');
const workspace=path.resolve(__dirname,'../..');
const opDir=path.join(workspace,'scratch/G43-TASK03-OP-SAVE-RECEIPT-PATCH-01');
const defenseDir=path.join(workspace,'scratch/G43-TASK03-DEFENSE-STANDALONE-IMPORT-01');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function pin(p,n,h){const b=fs.readFileSync(p);assert.equal(b.length,n,p+' bytes');assert.equal(hash(b),h,p+' SHA-256');return b;}
function git(args,opts={}){return cp.execFileSync('git',args,{cwd:path.join(opDir,'gra'),maxBuffer:20*1024*1024,...opts});}
const manifest=fs.readFileSync(path.join(opDir,'SHA256SUMS.txt'),'utf8');
const manifestEntries=[];
for(const line of manifest.split(/\r?\n/)){const m=line.match(/^([a-f0-9]{64})\s+(.+?) \((\d+) bytes(?:; [^)]+)?\)$/);if(!m)continue;if(m[2].startsWith('HEAD:')){const b=git(['show',m[2]]);assert.equal(b.length,Number(m[3]),m[2]+' bytes');assert.equal(hash(b),m[1],m[2]+' SHA-256');}else pin(path.join(opDir,m[2]),Number(m[3]),m[1]);manifestEntries.push(m[2]);}
assert.equal(manifestEntries.length,12,'all OP artifact and source pins checked');
const patchPath=path.join(opDir,'save-receipt-persistence.patch');
const task03Patch=path.join(opDir,'refusal-receipt-standalone.patch');
assert.ok(fs.readFileSync(task03Patch).equals(fs.readFileSync(path.join(defenseDir,'refusal-receipt-standalone.patch'))),'9537 patch matches defense byte-for-byte');
const diff=git(['diff','--binary','HEAD','--','src/game/save.ts','src/main.ts','src/ui/sidePanelHud.ts']);
assert.ok(diff.equals(fs.readFileSync(patchPath)),'saved patch exactly equals current isolated three-file diff from HEAD');
const baselineSave=git(['show','HEAD:src/game/save.ts']);
assert.equal(baselineSave.length,57213);assert.equal(hash(baselineSave),'5c8e4768d049546e5e45bbeffc2c795bfee84c51461cb02439b0a7ce06e21c2c','9941 baseline save.ts pin');
const cfbe9537Main=cp.execFileSync('git',['show','HEAD:src/main.ts'],{cwd:path.join(opDir,'gra'),maxBuffer:12*1024*1024});
const priorAfter=fs.readFileSync(path.join(workspace,'scratch/G43-TASK03-OP-RECEIPT-TRANSITION-RUNTIME-01/after-copy/gra/src/main.ts'));
assert.ok(cfbe9537Main.equals(priorAfter),'save patch base main is exact cfbe+9537 runtime source');

// Verify the adapted regression runner is the OP runner with output paths redirected into this EVAL directory.
const opRunner=fs.readFileSync(path.join(opDir,'save-receipt-regression.cjs'),'utf8').replace(/\r\n/g,'\n');
const expectedRunner=opRunner
 .replace('const root = __dirname;',"const root = path.resolve(__dirname, '../G43-TASK03-OP-SAVE-RECEIPT-PATCH-01');")
 .replace("const roundtripPath = path.join(root, 'roundtrip-save.json');","const roundtripPath = path.join(__dirname, 'roundtrip-save.json');")
 .replace("const greenPath = path.join(root, 'persistence-green.mts');","const greenPath = path.join(__dirname, 'persistence-green.mts');")
 .replace("const redPath = path.join(root, 'persistence-red.mts');","const redPath = path.join(__dirname, 'persistence-red.mts');")
 .replace("fs.appendFileSync(path.join(root, 'save-receipt-output.txt'),","fs.appendFileSync(path.join(__dirname, 'save-receipt-output.txt'),");
const adapted=fs.readFileSync(path.join(__dirname,'save-receipt-regression.cjs'),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
assert.equal(adapted,expectedRunner,'adapted regression changes only EVAL output paths');

// Run the actual serializer harness only in EVAL. It reads pinned patched files and isolated HEAD, writes no OP paths.
fs.rmSync(path.join(__dirname,'save-receipt-output.txt'),{force:true});
const runText=cp.execFileSync(process.execPath,[path.join(__dirname,'save-receipt-regression.cjs')],{cwd:workspace,encoding:'utf8',timeout:30000});
const redAt=runText.indexOf('{"red":');const greenAt=runText.indexOf('{\n  "ok":',redAt);assert.ok(redAt>=0&&greenAt>redAt,'RED and GREEN runtime JSON output present');
const red=JSON.parse(runText.slice(0,redAt).trim() || runText.slice(redAt,runText.indexOf('\n',redAt)));
const green=JSON.parse(runText.slice(greenAt).trim());
assert.equal(red.red,true);assert.equal(green.ok,true);assert.equal(green.green.length,7);
assert.ok(fs.readFileSync(path.join(__dirname,'save-receipt-output.txt')).equals(fs.readFileSync(path.join(opDir,'save-receipt-output.txt'))),'actual independent RED/GREEN output matches OP bytes');
assert.ok(fs.readFileSync(path.join(__dirname,'persistence-red.mts')).equals(fs.readFileSync(path.join(opDir,'persistence-red.mts'))),'RED harness matches OP');
const saved=JSON.parse(fs.readFileSync(path.join(__dirname,'roundtrip-save.json'),'utf8'));
assert.equal(saved.diplomacyTransitionEvents.length,3,'actual serializer wrote three authorized transition events');

// Add an independent live-seat switch check using the exact production audience helper and actual serialized records.
function extractFunction(src,marker){const start=src.indexOf(marker);assert.ok(start>=0,marker+' source marker');const open=src.indexOf('{',start);let depth=0,quote='',escape=false,line=false,block=false;for(let i=open;i<src.length;i++){const c=src[i],n=src[i+1];if(line){if(c==='\n')line=false;continue;}if(block){if(c==='*'&&n==='/'){block=false;i++;}continue;}if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===quote)quote='';continue;}if(c==='/'&&n==='/'){line=true;i++;continue;}if(c==='/'&&n==='*'){block=true;i++;continue;}if(c==='\''||c==='"'||c==='`'){quote=c;continue;}if(c==='{')depth++;else if(c==='}'&&--depth===0)return src.slice(start,i+1);}throw new Error('unclosed source function '+marker);}
const mainSource=fs.readFileSync(path.join(opDir,'gra/src/main.ts'),'utf8');
const visibilityFn=extractFunction(mainSource,'function eventsVisibleToOwner(');
const collector=extractFunction(mainSource,'function collectTurnEventsUncached(): SidePanelEvent[] {');
assert.match(collector,/eventsVisibleToOwner\(events\.filter\(e => !dismissedSidePanelEventIds\.has\(e\.id\)\), ME\(\)\)/,'collector applies audience filter for active ME');
const meFn=extractFunction(mainSource,'function ME(): number {');
assert.match(meFn,/return humanSeats\.activeHumanOwnerId/,'ME follows active human seat');
const privacySource=`type SidePanelEvent={id:string;audienceOwnerIds?:readonly number[];[k:string]:any};\n${visibilityFn}\nfunction assert(v:boolean,m:string){if(!v)throw new Error(m)}\nconst events=${JSON.stringify(saved.diplomacyTransitionEvents)} as SidePanelEvent[];\nlet activeHumanOwnerId=1;\nconst seat1=eventsVisibleToOwner(events,activeHumanOwnerId);\nassert(seat1.some(e=>e.id==='truce-offer-receipt-refusal-offer-refusal-73'),'seat 1 must see its refusal');\nassert(!seat1.some(e=>e.id==='truce-offer-receipt-expiry-offer-expiry-73'),'seat 1 must not see seat 2 expiry');\nactiveHumanOwnerId=2;\nconst seat2=eventsVisibleToOwner(events,activeHumanOwnerId);\nassert(seat2.some(e=>e.id==='truce-offer-receipt-expiry-offer-expiry-73'),'seat 2 must see its expiry');\nassert(!seat2.some(e=>e.id==='truce-offer-receipt-refusal-offer-refusal-73'),'seat 2 must not see seat 1 refusal');\nassert(seat2.some(e=>e.id==='truce-war-73-1_2'),'both involved seats see the war return');\nassert(eventsVisibleToOwner(events,8).length===0,'non-party seat sees no saved transition cards');\nconsole.log(JSON.stringify({ok:true,activeSeatSequence:[1,2],seat1ReceiptIds:seat1.map(e=>e.id),seat2ReceiptIds:seat2.map(e=>e.id),nonpartyCount:0}));\n`;
fs.writeFileSync(path.join(__dirname,'seat-privacy-check.mts'),privacySource,'utf8');
const privacyOut=cp.execFileSync(process.execPath,['--experimental-strip-types',path.join(__dirname,'seat-privacy-check.mts')],{cwd:workspace,encoding:'utf8',timeout:10000});
const privacy=JSON.parse(privacyOut);assert.equal(privacy.ok,true);assert.deepEqual(privacy.activeSeatSequence,[1,2]);
fs.writeFileSync(path.join(__dirname,'seat-privacy-output.txt'),privacyOut,'utf8');
console.log(JSON.stringify({ok:true,opManifestEntries:manifestEntries.length,patchMatchesGitDiff:true,baselineSaveVerified:true,cfbe9537MainVerified:true,actualSerializerExecuted:true,redGreenScenarios:green.green,seatSwitchPrivacy:privacy,storage:'physical scratch JSON via production serializeGame/deserializeGame; no IndexedDB API exercised',diskDurabilityLimit:'not claimed beyond this serializer/file round-trip',host:false,browser:false,userSave:false,productWrites:false}));
