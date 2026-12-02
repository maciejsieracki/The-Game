'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const posix = require('node:path').posix;
const ts = require(process.env.TYPESCRIPT_JS);
const pin = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const base = 'dc287e5411a1547a474e63bb9e00416fd304275d';
const repo = process.argv[2];
const mutant = process.argv[3] === '--mutant-fixture-cap';
const git = args => execFileSync('git', ['-C', repo, ...args], {encoding:'utf8', maxBuffer:1<<26});
const paths = new Set(git(['ls-tree','-r','--name-only',pin]).trim().split('\n'));
const cache = new Map();
const read = p => { if (!cache.has(p)) cache.set(p, git(['show',`${pin}:${p}`])); return cache.get(p); };
const transpile = (s,p) => ts.transpileModule(s,{fileName:p,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
const modules = new Map();
function load(p) {
  if (modules.has(p)) return modules.get(p).exports;
  const m={exports:{}}; modules.set(p,m);
  if(p.endsWith('.json')) m.exports=JSON.parse(read(p));
  else {
    const req=s=>{ assert.ok(s.startsWith('.'),`unexpected external ${s} in ${p}`); const b=posix.join(posix.dirname(p),s); const t=[b,`${b}.ts`,`${b}.tsx`,`${b}.json`,`${b}/index.ts`].find(x=>paths.has(x)); assert.ok(t,`unresolved ${s} from ${p}`); return load(t); };
    new Function('module','exports','require',transpile(read(p),p))(m,m.exports,req);
  }
  return m.exports;
}
const data=load('gra/src/data/loader.ts').loadGameData();
const cityApi=load('gra/src/game/cities.ts');
const economy=load('gra/src/game/turn-economy.ts');
const terrain=load('gra/src/game/terrain-improvements.ts');
const map={szerokoscQ:15,wysokoscR:7,hexes:{},riverPaths:[],seed:1};
for(let q=0;q<15;q++) for(let r=0;r<7;r++) map.hexes[`${q},${r}`]={coords:{q,r},terenBazowy:'rownina',nakladka:'brak',ulepszenie:'brak'};
const city=cityApi.foundCityAt(5,3,0,[],map,'D4 economy probe');
assert.ok(city); Object.assign(city,{population:3,magazynZywnosci:0});
const cityBuilt=new Map([[city.id,['stela']]]);
function observe() {
 const result=economy.advanceCityEconomy([structuredClone(city)],map,data,'normal',[{ownerId:0,typeId:'Wojownik'}],new Map(),cityBuilt,1,new Set(),new Map(),new Map());
 const tick=result.perCity[0];
 return {id:tick.cityId,culture:tick.kultura,unitUpkeep:result.upkeepByOwner?.get?.(0)?.utrzymanieJednostki ?? null,perCity:tick,upkeepByOwner:result.upkeepByOwner};
}
const terrainYield={zywnosc:0,praca:0,handel:0,pieniadz:0,drewno:0,kamien:0,glina:0};
terrain.applyImprovementBonuses(terrainYield,['lodzie_rybackie'],1);
assert.deepEqual({zywnosc:terrainYield.zywnosc,praca:terrainYield.praca,handel:terrainYield.handel},{zywnosc:6,praca:6,handel:6});
const beforeData=load('gra/data/buildings.json');
const stela=beforeData.find(x=>x.id==='stela');
assert.ok(stela);
const before=observe();
// Mutate only this in-memory fixture copy, preserving the pinned data producer and other inputs.
const liveStela=data.buildings.find(x=>x.id==='stela');
if(mutant) liveStela.baza.kultura += 1;
const after=observe();
console.log(JSON.stringify({pin,base,mode:mutant?'mutant-fixture-cap':'clean',loadGameData:true,cityId:city.id,building:{id:'stela',kulturaBase:stela.baza.kultura},unit:{id:'Wojownik',upkeep: data.units.find(x=>x.Jednostka==='Wojownik')?.['Utrzymanie (Pieniądz/turę)']},econParamExample:data.econParams.globalne?.magazyn_centralny_baza_zywnosc,terrainImprovement:{id:'lodzie_rybackie',observedYield:terrainYield},observed:{before:{culture:before.culture,unitUpkeep:before.unitUpkeep},after:{culture:after.culture,unitUpkeep:after.unitUpkeep}},sha256:{loader:createHash('sha256').update(read('gra/src/data/loader.ts')).digest('hex'),economy:createHash('sha256').update(read('gra/src/game/turn-economy.ts')).digest('hex'),buildings:createHash('sha256').update(read('gra/data/buildings.json')).digest('hex'),econParams:createHash('sha256').update(read('gra/data/econ-params.json')).digest('hex')}},null,2));
assert.equal(after.culture,1,'D4-CATALOG-CAP-PARITY-FAIL: test-only building catalog mutation changed pinned baseline culture');
if(!mutant) assert.equal(after.culture,before.culture);
