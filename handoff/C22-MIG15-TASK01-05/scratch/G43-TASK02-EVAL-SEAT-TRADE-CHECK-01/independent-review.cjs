'use strict';
const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const cp=require('node:child_process');const crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');const op=path.join(root,'scratch/G43-TASK02-OP-SEAT-TRADE-PATCH-01');const tree='cfbe3ae0d762634ad423cfb641ab46e4d3675f81';const hash=b=>crypto.createHash('sha256').update(b).digest('hex');const hashLf=b=>hash(Buffer.from(b.toString("utf8").split(String.fromCharCode(13)).join(""),"utf8"));const pinDoc=JSON.parse(fs.readFileSync(path.join(op,'artifact-pins.json'),'utf8').replace(String.fromCharCode(0xfeff),''));const verified=[];
for(const a of pinDoc.artifacts){const b=fs.readFileSync(path.join(op,a.path));assert.equal(b.length,a.bytes,`bytes ${a.path}`);assert.equal(hash(b),a.sha256,`sha ${a.path}`);verified.push(a.path);}
assert.equal(cp.execFileSync('git',['-C',path.join(root,'The-Game'),'rev-parse',tree],{encoding:'utf8'}).trim(),tree);
for(const rel of ['gra/src/main.ts','gra/src/ui/interHumanDiplomacyHud.ts','gra/src/ui/diplomacyAudience.ts','gra/src/ui/diplomacyTradeBasket.ts','gra/src/game/diplomacy-proposals.ts']){const blob=cp.execFileSync('git',['-C',path.join(root,'The-Game'),'cat-file','blob',`${tree}:${rel}`],{maxBuffer:128*1024*1024});const baseName=rel==='gra/src/main.ts'?'source-main.ts':rel==='gra/src/ui/interHumanDiplomacyHud.ts'?'source-interHumanDiplomacyHud.ts':rel==='gra/src/ui/diplomacyAudience.ts'?'source-diplomacyAudience.ts':rel==='gra/src/ui/diplomacyTradeBasket.ts'?'source-diplomacyTradeBasket.ts':'source-diplomacy-proposals.ts';const local=fs.readFileSync(path.join(op,baseName));assert.equal(hash(local),hash(blob),`frozen Git bytes ${rel}`);}
const fixture=fs.mkdtempSync(path.join(__dirname,'fixture-'));try{cp.execFileSync('git',['init','-q',fixture],{stdio:'pipe'});cp.execFileSync('git',['-C',fixture,'config','core.autocrlf','false']);const write=(rel,src)=>{const target=path.join(fixture,rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(op,src),target);};write('gra/src/main.ts','source-main.ts');write('gra/src/ui/interHumanDiplomacyHud.ts','source-interHumanDiplomacyHud.ts');cp.execFileSync('git',['apply','--check',path.join(op,'seat-trade.patch')],{cwd:fixture,stdio:'pipe'});cp.execFileSync('git',['apply',path.join(op,'seat-trade.patch')],{cwd:fixture,stdio:'pipe'});for(const [rel,artifact] of [['gra/src/main.ts','main.ts'],['gra/src/ui/interHumanDiplomacyHud.ts','interHumanDiplomacyHud.ts'],['gra/src/game/hotseatTradeGate.ts','game/hotseatTradeGate.ts']])assert.equal(hashLf(fs.readFileSync(path.join(fixture,rel))),hashLf(fs.readFileSync(path.join(op,artifact))),`applied output ${rel}`);}finally{fs.rmSync(fixture,{recursive:true,force:true});}
const main=fs.readFileSync(path.join(op,'main.ts'),'utf8');const hud=fs.readFileSync(path.join(op,'interHumanDiplomacyHud.ts'),'utf8');const audience=fs.readFileSync(path.join(op,'diplomacyAudience.ts'),'utf8');const gate=fs.readFileSync(path.join(op,'game/hotseatTradeGate.ts'),'utf8');const proposals=fs.readFileSync(path.join(op,'diplomacy-proposals.ts'),'utf8');
const checks={
 bothSeatDirections:/hotseatTradeOpenGate\(\s*ME\(\),\s*meId,\s*otherOwnerId/.test(main)&&/nextHumanSeat\(humanSeats\) !== otherOwnerId/.test(main),
 actualActiveProposer:/proposeToHuman\(meId, otherOwnerId, cmd/.test(main)&&/buildProposalFromPayload\(aiOwnerId, payload, ME\(\)\)/.test(main),
 staleOfferAndActorGuards:main.includes("if (ME() !== expectedActorOwnerId) return;") && main.includes("isHuman(entry.awaitingOwnerId) && !isMe(entry.awaitingOwnerId)") && main.includes("if (!isMe(p.toOwnerId)) return false;"),
 acceptanceRevalidation:/hotseatTradeAcceptGate\(\{/.test(main)&&/activeOwnerId: ME\(\)/.test(main)&&/treasuryOf: \(ownerId\) => ownerTreasury\(ownerId\)/.test(main)&&/clampNegotiationPayloadToRealResources\(/.test(main),
 goldAndInsolvency:/resourceTradeMode === 'per_turn'/.test(gate)&&/gold \* multiplier >/.test(gate)&&/insufficient-gold/.test(gate)&&/basketItemsAffordableExtended\(/.test(main),
 cessionActionAndOwnership:/city-action-forbidden/.test(gate)&&/city-not-owned/.test(gate)&&/ownerOfCity\(item\.id\) !== giveOwnerId/.test(gate)&&/transferBasketItems\(proposerId, responderId, items\?\.giveItems/.test(main),
 atomicOneShot:/negotiationTable\.splice\(idx, 1\)/.test(main)&&/if \(idx < 0\) return;/.test(main),
 soloRegression:/isHuman\(entry\.proposerOwnerId\) && isHuman\(entry\.responderOwnerId\)/.test(main)&&/if \(!isMe\(fromOwnerId\).*isHuman\(fromOwnerId\).*isHuman\(toOwnerId\)/.test(main),
 balancePrivacy:/playerSkarbiec: Math\.floor\(ownerTreasury\(ME\(\)\)\)/.test(main)&&/const skarbiec = st\.playerSkarbiec/.test(audience)&&!audience.includes('otherSkarbiec'),
 routeUsesPublicAudience:/hideInterHumanDiplomacyHud\(\);\s*openDiplomacyAudience\(otherOwnerId\)/.test(main)&&hud.includes('ihd-open-trade'),
};
for(const [k,v] of Object.entries(checks))assert.equal(v,true,`source review ${k}`);
const test=cp.execFileSync(process.execPath,['hotseatTradeGate.test.cjs'],{cwd:op,encoding:'utf8'}).trim();assert.match(test,/PASS RED\/GREEN frozen-source gates/);
process.stdout.write(JSON.stringify({result:'PASS_INDEPENDENT_SEAT_TRADE_PATCH_REVIEW',opPinsVerified:verified.length,frozenGitSourcesVerified:5,patchCheckAndApplication:'PASS_IN_TEMP_FIXTURE',appliedArtifactsMatchOP:true,packageGateTest:'PASS',sourceReview:{...checks,goldActuallyTransferred:main.includes("applyOneShotGoldTransfer(fromOwnerId, toOwnerId, gold, treasury);"),cyclicTradeProcessed:proposals.includes("buildHandelSurowiecCykliczny")&&main.includes("applyCyclicDeliveryOutcome("),cityCessionExecution:main.includes("cityCessionFilterPayload(payload, proposerId, responderId)")&&main.includes("transferCityByTreaty(item.id, fromOwnerId, toOwnerId, true)"),currentFundsRevalidatedForBothSides:main.includes("clampNegotiationPayloadToRealResources(")&&gate.includes("treasuryOf(giveOwnerId)")},productMutation:false,saveMutation:false,browser:false,uiQualified:false},null,2)+'\n');











