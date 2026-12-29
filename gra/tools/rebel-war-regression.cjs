const fs = require('fs');
const assert = require('assert');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const path = require('path');
const deps = process.env.REBEL_NODE_MODULES || path.resolve(__dirname, '../node_modules');
const esbuild = require(path.join(deps, 'esbuild'));
const ts = require(path.join(deps, 'typescript'));
const GRA = process.env.REBEL_GRA || path.resolve(__dirname, '..');
const EXPECT_RED = process.env.EXPECT_RED === '1';
const mainPath = GRA + '/src/main.ts';
const mainText = fs.readFileSync(mainPath, 'utf8');
const sf = ts.createSourceFile(mainPath, mainText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
function extractFunction(name) {
  let hit; function walk(n) { if (ts.isFunctionDeclaration(n) && n.name?.text === name) hit = n; ts.forEachChild(n, walk); }
  walk(sf); if (!hit) throw Error('missing ' + name);
  return { text: hit.getText(sf), js: ts.transpile(hit.getText(sf), { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.None }) };
}
const fset = extractFunction('setDiploRelation');
const fdeclare = extractFunction('playerDeclareWarOnOwner');
const fconsent = extractFunction('withPlayerWarConsent');
async function loadActual() {
  const entry = `import {recordNewWarEpisode} from '${GRA}/src/game/alliance-conflict-war-ledger.ts'; import {diplomacyLayerForOwner,playerDiplomacyActionAllowed,computeDiplomaticContacts} from '${GRA}/src/game/diplomacy-layers.ts'; import {applyDiplomaticEvent} from '${GRA}/src/game/diplomacy.ts'; export {recordNewWarEpisode,resetWarBattlePoints,diplomacyLayerForOwner,playerDiplomacyActionAllowed,computeDiplomaticContacts,applyDiplomaticEvent};`;
  const built = await esbuild.build({ stdin:{contents:entry,resolveDir:GRA+'/src',loader:'ts'}, bundle:true,platform:'node',format:'cjs',write:false });
  const mod={exports:{}}; new Function('require','module','exports',built.outputFiles[0].text)(require,mod,mod.exports); return mod.exports;
}
(async()=>{
 const api=await loadActual(); const city={id:'rebelfix',ownerId:-99,q:1,r:2,rebelState:true,rebelPreviousOwnerId:0};
 const zero={id:'owner0',ownerId:0,q:2,r:2}; const one={id:'owner1',ownerId:1,q:3,r:2};
 const contacts=api.computeDiplomaticContacts(new Set(['1,2','2,2','3,2']),[city,zero,one],[],0);
 const outcomes=[];
 for(const [me,target] of [[0,-99],[0,1],[1,0]]) for(const choice of ['onDeclareOnly','onDeclareAndAttack']) {
  const state={rel:new Map(),meta:new Map(),modal:null,callbacks:0};
  const getPair=(a,b)=>a<b?`${a}_${b}`:`${b}_${a}`;
  const ctx={
   ME:()=>me,REBEL_FACTION_OWNER_ID:-99,turn:9,allianceConflictGameScope:'red-repro',diplomacyRelations:state.rel,diplomacyPairMeta:state.meta,
   diploPairKey:getPair,recordNewWarEpisode:api.recordNewWarEpisode,resetWarBattlePoints:m=>m,
   getDiploPairMeta:(a,b)=>{const k=getPair(a,b);if(!state.meta.has(k))state.meta.set(k,{});return state.meta.get(k)},
   setDiploPairMeta:(a,b,m)=>state.meta.set(getPair(a,b),m),
   refreshCityMapOutlines:()=>{}, refreshTerritoryBorderOverlay:()=>{}, pruneStaleAllianceConflictPending:()=>{},
   recordAiAiWarPeaceNews:()=>{}, isMe:id=>id===me,
   ownerDiploLabel:id=>id===-99?'Rebel faction':'Owner '+id, isPeaceLockedBetween:()=>false,showHintMessage:()=>{},
   diplomacyLayerForOwner:api.diplomacyLayerForOwner,playerDiplomacyActionAllowed:api.playerDiplomacyActionAllowed,
   simplifiedDiplomacyOwners:new Set(),foreignTypeOwners:new Set(),getDiplomaticContacts:()=>api.computeDiplomaticContacts(new Set(['1,2','2,2','3,2']),[city,zero,one],[],me),
   chargeWarDeclarationCredibility:()=>false,breakTreatiesOnWar:()=>{},applyAllianceObligationsOnWar:()=>{},
   applyDiploEventTracked:(a,b,r,e)=>api.applyDiplomaticEvent(r,e),getDiploRelation:(a,b)=>state.rel.get(getPair(a,b))||{zaufanie:50,respekt:50,status:'neutralni'},
   zarejestrujWypowiedzenie:()=>{},przyczynaWypowiedzenia:()=>'',maCasusBelliAktywne:()=>false,
   pruneTributeNegotiationsBetween:()=>{},recordWarDeclarationEvent:()=>{},pruneInvalidNegotiations:()=>{},
   updateDiplomacyAudience:()=>{},updateDiplomacyPanel:()=>{},updateHud:()=>{},wireUnitRendererRingStance:()=>{},maybeShowSharedEnemyHint:()=>{},
   playerIsAtWarWith:()=>false,buildWarPenaltyPreview:()=>({}),showWarConsentModal:o=>state.modal=o,
   diploWarReasonCtx:null,validateActiveSieges:()=>{},pendingDiplomacyInbox:[],allianceConflictChoiceInProgress:new Set(),
   allianceConflictChooserOpen:new Set(),allianceConflictChooserCloseById:new Map(),activeDeals:[],allianceConflictGameScope:'red-repro',
  };
  const actualSet=new Function('ctx',`with(ctx){${fset.js}; return setDiploRelation;}`)(ctx);
  ctx.setDiploRelation=actualSet;
  ctx.playerDeclareWarOnOwner=new Function('ctx',`with(ctx){${fdeclare.js}; return playerDeclareWarOnOwner;}`)(ctx);
  const consent=new Function('ctx',`with(ctx){${fconsent.js}; return withPlayerWarConsent;}`)(ctx);
  consent(target,()=>state.callbacks++);
  let thrown; try{state.modal[choice]()}catch(e){thrown={name:e.name,message:e.message}}
  const key=getPair(me,target); outcomes.push({me,target,choice,thrown,relationStored:state.rel.get(key)?.status||null,pairMeta:state.meta.get(key)||null,callbackCount:state.callbacks});
  if (!EXPECT_RED && me===0 && target===-99 && choice==='onDeclareOnly') {
   const before=JSON.stringify(state.meta.get(key));
   actualSet(me,target,state.rel.get(key),{warDirection:{attackerId:me,victimId:target}});
   assert.equal(state.rel.get(key).status,'wojna'); assert.equal(JSON.stringify(state.meta.get(key)),before);
   outcomes.push({case:'repeat-same-war',relationStored:state.rel.get(key).status,pairMeta:state.meta.get(key),metadataUnchanged:true});
   const invalid=[];
   for(const bad of [-99,-2]) { try { actualSet(-99,bad,{status:'wojna'},{warDirection:{attackerId:-99,victimId:bad}}); invalid.push({victimId:bad,thrown:null}); } catch(e) { invalid.push({victimId:bad,thrown:{name:e.name,message:e.message}}); } }
   assert(invalid.every(x=>x.thrown?.name==='TypeError'&&x.thrown.message==='war direction requires distinct non-negative safe owner ids'));
   outcomes.push({case:'negative-id-controls',results:invalid});
  }
 }
 assert(outcomes.filter(x=>x.target!==undefined).every(x=>EXPECT_RED ? (x.target===-99 ? x.thrown?.name==='TypeError'&&x.thrown.message==='war direction requires distinct non-negative safe owner ids' : !x.thrown) : !x.thrown), JSON.stringify(outcomes));
 assert(outcomes.filter(x=>x.target===-99).every(x=>x.relationStored==='wojna'&&(EXPECT_RED ? !x.pairMeta.wojnaStartTura&&x.callbackCount===0 : x.pairMeta.wojnaStartTura===9&&!x.pairMeta.allianceConflictWarDirection&&x.callbackCount===(x.choice==='onDeclareAndAttack'?1:0))));
 assert(outcomes.filter(x=>x.target!==undefined&&x.target!==-99).every(x=>x.pairMeta.allianceConflictWarDirection?.attackerId===x.me&&x.pairMeta.allianceConflictWarDirection?.victimId===x.target&&x.callbackCount===(x.choice==='onDeclareAndAttack'?1:0)));
 const base=execFileSync('git',['-C',path.resolve(GRA,'..'),'rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const out={base,sourceMainSha256:crypto.createHash('sha256').update(mainText).digest('hex'),sourceFunctions:{setDiploRelation:crypto.createHash('sha256').update(fset.text).digest('hex'),playerDeclareWarOnOwner:crypto.createHash('sha256').update(fdeclare.text).digest('hex'),withPlayerWarConsent:crypto.createHash('sha256').update(fconsent.text).digest('hex')},ledger:'actual source module recordNewWarEpisode + assertOwners',ownerId:-99,contacts:[...contacts],outcomes};
 console.log(JSON.stringify(out,null,2));
})().catch(e=>{console.error(e.stack);process.exitCode=1});
