#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join('/dev/shm','sf-neg-'));
const base={fixture:{id:'same',seed:42,forcedState:false},incomingAttack:{source:'production-ai-attack',attackerOwnerId:1,defenderOwnerId:0,commandType:'attack',preBattleVisible:true,aiCmdResumePresent:true,resumeOwnerIdx:0,resumeCmdIdx:1,commandDigest:'same'},save:{path:'none',clicked:false},load:{path:'none',success:false},trace:{startDigest:'digest',aiCommands:[{commandId:'x'}]}};
const a=structuredClone(base),b=structuredClone(base);b.save={buttonVisible:true,path:'prebattle-ui',clicked:true,success:true};b.load={path:'production-load-ui',success:true};b.trace={loadedDigest:'digest',aiCommands:[{commandId:'x'}]};a.aiPhaseExecuted=false;b.aiPhaseExecuted=false;a.aiCmdResumeWasManuallySet=true;b.aiCmdResumeWasManuallySet=true;
const c=path.join(dir,'c.json'),r=path.join(dir,'r.json');fs.writeFileSync(c,JSON.stringify(a));fs.writeFileSync(r,JSON.stringify(b));
const old=spawnSync(process.execPath,[path.join(__dirname,'validate-repro-v1.cjs'),c,r],{encoding:'utf8'}),goodOld=old.status===0&&/"qualified": true/.test(old.stdout);
const newer=spawnSync(process.execPath,[path.join(__dirname,'validate-repro-v2.cjs'),c,r],{encoding:'utf8'}),reject=newer.status===1&&/missing capture-chain provenance/.test(newer.stdout);
console.log(`v1 false-pass reproduced: ${goodOld} (exit=${old.status})`);console.log(newer.stdout.trim());console.log(goodOld&&reject?'PASS: v2 rejects v1 false-pass':'FAIL');fs.rmSync(dir,{recursive:true,force:true});process.exit(goodOld&&reject?0:1);
