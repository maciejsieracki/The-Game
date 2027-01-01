'use strict';
/** node tools/power-ranking-living-owner-test.cjs — exact UI ranking source paths, no browser/map. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {stripTypeScriptTypes}=require('node:module');
const base=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(base,p),'utf8');
const main=read('src/main.ts'),ranking=read('src/game/power-ranking.ts'),display=read('src/game/display-names.ts'),hud=read('src/ui/powerOverlayHud.ts'),diag=read('src/game/ai-moc-diag.ts'),ownerUtils=read('src/game/owner-utils.ts');
const strip=s=>stripTypeScriptTypes(s,{mode:'strip'});
function mainFn(name,optional=false){
 const marker='    function '+name+'(';const start=main.indexOf(marker);
 if(start<0&&optional)return '';
 assert(start>=0&&main.indexOf(marker,start+1)===-1,'exact unique main function '+name);
 const end=main.indexOf('\n    }',start);assert(end>start,'exact function end '+name);
 return main.slice(start,end+6);
}
function uiFn(name){
 const marker='export function '+name+'(';const start=hud.indexOf(marker);
 assert(start>=0&&hud.indexOf(marker,start+1)===-1);
 const end=hud.indexOf('\n}',start);assert(end>start);
 return hud.slice(start+7,end+2);
}
const mainFns=['allPowerOwnerIds','livingPowerRankingOwnerIds','powerRankingLabelForOwner','civKeyForOwner','civDisplayNameForKey','civTypeForOwner','civKeyForOwnerId','ownerCityLabelFromMap','ownerCityStateOpts','civDisplayNameForOwner','ownerDiploLabel','buildPowerRankingByOwner','buildAbsolutePowerRankEffective','buildPowerOverlayData','restoreHumanCivOwnerMaps','restoreAiRosterFromSave'];
const logic=[display.replace(/^export /gm,''),ranking.replace(/^import .*?;\r?\n/gm,'').replace(/^export /gm,''),diag.replace(/^import .*?;\r?\n/gm,'').replace(/^export /gm,''),ownerUtils.replace(/^import .*?;\r?\n/gm,'').replace(/^export /gm,''),...mainFns.map(n=>mainFn(n,n==='livingPowerRankingOwnerIds'||n==='powerRankingLabelForOwner')),uiFn('powerRankingValueForMode'),uiFn('sortPowerRankingForMode')].join('\n');
const restore=mainFn('restoreGameFromSave');
const seatsBlock=restore.match(/humanSeats = \{\r?\n\s*humanOwnerIds: saved\.humanOwnerIds\.slice\(\),\r?\n\s*activeHumanOwnerId: saved\.activeHumanOwnerId,\r?\n\s*\};/);
const eliminatedBlock=restore.match(/eliminatedOwners\.clear\(\);\r?\n\s*const savedEliminated = saved\.meta\?\.eliminatedOwners as number\[\] \| undefined;\r?\n\s*if \(savedEliminated\?\.length\) \{\r?\n\s*for \(const oid of savedEliminated\) eliminatedOwners\.add\(oid\);\r?\n\s*\}/);
assert(seatsBlock&&eliminatedBlock,'exact saved seat/elimination restoration seams');
const setup=`
 const HUMAN_OWNER_PRIMARY=0, _menuCivId='grecy', player={civType:'grecy'};
 let humanSeats={humanOwnerIds:[0,15],activeHumanOwnerId:0},fogOn=false;
 const ME=()=>humanSeats.activeHumanOwnerId,isMeSafe=oid=>oid===ME(),isBarbarian=oid=>oid===-1,isAiOwner=(seats,oid)=>oid>0&&!seats.humanOwnerIds.includes(oid);
 let _menuCivIdByOwner=new Map([[0,'grecy'],[15,'egipt']]);
 const playerCivTypeByHuman=new Map(_menuCivIdByOwner),aiOwnerCivMap=new Map([[1,'rzymianie'],[2,'chinczycy'],[3,'egipt'],[4,'grecy'],[5,'grecy'],[6,'harappa'],[8,'inkowie'],[9,'sumer'],[12,'zulusi']]);
 const ownerDisplayName=new Map(),simplifiedDiplomacyOwners=new Set([4]),typCityCopyOwners=new Set(),clusterCapitalOwnerIds=new Set([1,2,3,5,6,8]);
 const data={civs:{cywilizacje:[['grecy','Grecy'],['rzymianie','Rzymianie'],['chinczycy','Chińczycy'],['egipt','Egipt'],['harappa','Harappa'],['inkowie','Inkowie'],['sumer','Sumerowie'],['zulusi','Zulusi']].map(([ikonaId,Cywilizacja])=>({ikonaId,Cywilizacja,typCywilizacji:ikonaId}))}};
 const loadCivMatrix=()=>data.civs;
 let cities=[{ownerId:0,name:'Ateny',id:'0'},{ownerId:1,name:'Rzym',id:'1'},{ownerId:2,name:'Chiny',id:'2'},{ownerId:3,name:'Egipt',id:'3'},{ownerId:4,name:'Sparta',id:'4',startCityState:true},{ownerId:5,name:'Korynt',id:'5'},{ownerId:6,name:'Harappa',id:'6'},{ownerId:7,name:'Nowe Miasto',id:'7'},{ownerId:9,name:'Sierota',id:'9'}];
 let units=[{ownerId:8},{ownerId:6},{ownerId:8},{ownerId:9},{ownerId:-1},{ownerId:-99}];
 let aiStartHexes=[...Array.from({length:16},(_,i)=>({ownerId:i+9})),{ownerId:9},{ownerId:1}];
 const eliminatedOwners=new Set([9,10]),contacts=new Set([1,2,3,4,5,6,7,8,9,10,11,12]);
 const getDiplomaticContacts=()=>contacts,poolCityStateNameForOwner=()=>undefined;
 const scores=new Map([[0,[50,40]],[1,[60,30]],[2,[20,70]],[3,[30,60]],[5,[15,5]],[6,[0,0]],[7,[0,0]],[8,[0,8]],[15,[2,100]]]);
 const objectiveCalls=[];function objectivePowerForOwnerEffective(oid){objectiveCalls.push(oid);const x=scores.get(oid)||[0,0];return x[0]+x[1]}
 const buildObjectivePowerForOwnerEffective=oid=>{const x=scores.get(oid)||[0,0];return {power:x[0]+x[1],components:[{key:'mil',label:'mil',coefficient:1,points:x[0],military:true},{key:'eco',label:'eco',coefficient:1,points:x[1],military:false}]}};
 const getWiarygodnosc=()=>0,computeRespekt=()=>1,ownerPracaPool=()=>0,cityProd=new Map();
 function restoreFixture(saved){cities=saved.cities;units=saved.units;aiStartHexes=[{ownerId:99},{ownerId:98},{ownerId:9}]; ${seatsBlock[0]} restoreHumanCivOwnerMaps(saved,humanSeats.humanOwnerIds); restoreAiRosterFromSave(saved); ${eliminatedBlock[0]}}
 function fixtureSave(){return JSON.parse(JSON.stringify({cities,units,humanOwnerIds:humanSeats.humanOwnerIds,activeHumanOwnerId:humanSeats.activeHumanOwnerId,meta:{newGameParams:{civId2:'egipt'},aiOwnerCivMap:[...aiOwnerCivMap],ownerDisplayName:[...ownerDisplayName],eliminatedOwners:[...eliminatedOwners]}}))}
`;
const factory=new Function(strip('function create(){\n'+setup+'\n'+logic+`
 return {rows:buildPowerRankingByOwner,absolute:buildAbsolutePowerRankEffective,overlay:buildPowerOverlayData,sort:sortPowerRankingForMode,ids:typeof livingPowerRankingOwnerIds==='function'?livingPowerRankingOwnerIds:allPowerOwnerIds,filter:filterOwnersForPowerRanking,active:oid=>humanSeats={...humanSeats,activeHumanOwnerId:oid},fog:v=>fogOn=v,fixtureSave,restoreFixture,objectiveCalls};
}`)+'\nreturn create;')();
const W=factory(),initial=W.rows();
const expected=[0,1,2,3,5,6,7,8,15],sorted=x=>[...x].sort((a,b)=>a-b);
console.log('Observed ranking row count',initial.length,'Greek labels',initial.filter(r=>r.civ==='Grecy').length,'zero rows',initial.filter(r=>r.power===0).length);
assert.equal(initial.length,expected.length,'ranking excludes phantom slots before sorting');
assert.deepEqual(sorted(initial.map(r=>r.ownerId)),expected,'one row per living full owner, no eliminated/unused/city-state');
assert.deepEqual(new Set(initial.map(r=>r.ownerId)).size,expected.length);
assert.equal(initial.filter(r=>r.civ==='Grecy').length,2,'two genuine distinct same-culture owners remain');
assert.equal(initial.find(r=>r.ownerId===6).power,0,'real active zero retained');
assert.equal(initial.find(r=>r.ownerId===7).civ,'Nowe Miasto (nieznana cywilizacja)','unknown live identity must not become Greece');
assert(initial.find(r=>r.ownerId===8),'unit-only living owner retained');
assert.equal(initial.filter(r=>r.isPlayer).length,1);assert(initial.find(r=>r.ownerId===0).isPlayer);
for(const [mode,order] of [['total',[15,0,1,2,3,5,8,6,7]],['military',[1,0,3,2,5,15,8,6,7]],['economic',[15,2,3,0,1,8,5,6,7]]]){
 const ranked=W.sort(initial,mode);assert.deepEqual(ranked.map(r=>r.ownerId),order,mode+' stable sort');
 assert.deepEqual(ranked.map(r=>r.rank),Array.from({length:expected.length},(_,i)=>i+1));assert(ranked.find(r=>r.ownerId===0).isPlayer);
}
assert.deepEqual(W.absolute(),{rank:2,total:9});assert.deepEqual(sorted(W.overlay().diagMajorAi.map(x=>x.ownerId)),[0,1,2,3,5,6,7,8,15]);
W.active(15);W.fog(true);const seat2=W.rows();assert.equal(seat2.filter(r=>r.isPlayer).length,1);assert(seat2.find(r=>r.ownerId===15).isPlayer);assert(!seat2.some(r=>r.ownerId===0),'fog does not leak undiscovered seat 1');assert.deepEqual(W.absolute(),{rank:1,total:9});
assert.deepEqual(W.filter([15,15,1,1,-1,-99,NaN,2],{discoveredOwners:new Set([1]),playerOwnerId:15}),[15,1]);
const prior=seat2.map(r=>({...r})),save=W.fixtureSave();W.restoreFixture(save);assert.deepEqual(W.rows(),prior,'actual roster/human/elimination restoration seams with different historical starts');assert.deepEqual(W.absolute(),{rank:1,total:9});
console.log('PASS actual ranking, total/economic/military, hotseat, elimination, unknown label, zero power, save/load lifecycle seam; no candidate/browser.');
