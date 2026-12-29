const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const esbuild = require('esbuild');
const scratch = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'salt3-'));
const proofDir = process.env.SALT3_PROOF_DIR || temp;
fs.mkdirSync(proofDir, { recursive: true });
const entry = path.join(temp, 'salt3-entry.ts');
const bundle = path.join(temp, 'salt3-bundle.cjs');
fs.writeFileSync(entry, `export { generateMap } from '${path.join(scratch, 'src/map/generator').replaceAll('\\', '/') }';\nexport { ensureSaltDepositMultiplier } from '${path.join(scratch, 'src/map/gen-helpers').replaceAll('\\', '/') }';\nexport { loadMapForSave } from '${path.join(scratch, 'src/game/load-map-source').replaceAll('\\', '/') }';\nexport { serializeMapForSave, buildGameMapFromSnapshot } from '${path.join(scratch, 'src/map/mapSnapshot').replaceAll('\\', '/') }';\nexport { TerenBazowy, Nakladka } from '${path.join(scratch, 'src/types/hex').replaceAll('\\', '/') }';\n`);
esbuild.buildSync({ entryPoints:[entry], outfile:bundle, bundle:true, platform:'node', format:'cjs', target:'node18' });
const M = require(bundle);
async function main() {
let asserts = 0;
function ok(v, label) { asserts++; if (!v) throw new Error(`FAIL ${label}`); }
function eq(a,b,label) { ok(JSON.stringify(a) === JSON.stringify(b), `${label}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); }
function counts(hexes) {
 const c={}; for (const h of Object.values(hexes)) if (h.zloze) c[h.zloze]=(c[h.zloze]||0)+1;
 return c;
}
function normalized(hexes) { return Object.fromEntries(Object.entries(hexes).sort(([a],[b])=>a.localeCompare(b)).map(([k,h])=>[k,{...h}])); }
function compareExceptSalt(a,b,label) {
 const aa=normalized(a), bb=normalized(b); const added=[];
 for (const k of Object.keys(aa)) {
   const x=aa[k], y=bb[k];
   if (x.zloze !== y.zloze && y.zloze === 'sol' && x.zloze == null) { const xc={...x}; const yc={...y}; delete xc.zloze; delete yc.zloze; eq(xc,yc,`${label} only salt field ${k}`); added.push(k); continue; }
   eq(x,y,`${label} unchanged ${k}`);
 }
 return added;
}
const rows=[];
for (const difficulty of ['easy','normal','hard']) for (const resources of ['low','medium','high']) {
 const common={worldDensity:{resources,rivers:'medium',forest:'medium',desert:'medium',relief:'medium'},difficulty,mapSizeMenuLabel:'malenki'};
 const red=M.generateMap(36,28,81473,'kontynenty',{...common,saltDepositMultiplier:1});
 const green=M.generateMap(36,28,81473,'kontynenty',common);
 const before=counts(red.hexes), after=counts(green.hexes);
 const oldSalt=before.sol||0, newSalt=after.sol||0, target=3*oldSalt;
 const changed=compareExceptSalt(red.hexes,green.hexes,`${difficulty}/${resources}`);
 for (const k of changed) {
   const h=green.hexes[k], [q,r]=k.split(',').map(Number);
   const nearWater=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]].some(([dq,dr])=>{
     const n=green.hexes[`${q+dq},${r+dr}`]; return n && (n.terenBazowy===M.TerenBazowy.Morze || n.terenBazowy===M.TerenBazowy.PlytkieMorze);
   });
   ok(h.terenBazowy!==M.TerenBazowy.Morze && h.terenBazowy!==M.TerenBazowy.PlytkieMorze && nearWater,`${difficulty}/${resources} added salt is dry coastal land ${k}`);
 }
 ok(newSalt===target,`${difficulty}/${resources} salt target ${target}, got ${newSalt}`);
 ok(changed.length===2*oldSalt,`${difficulty}/${resources} added ${changed.length} = 2×${oldSalt}`);
 for (const [id,n] of Object.entries(before)) if(id!=='sol') eq(after[id]||0,n,`${difficulty}/${resources} unchanged resource ${id}`);
 rows.push({difficulty,resources,baseSalt:oldSalt,targetSalt:target,addedSalt:changed.length,allOtherDepositCounts: Object.fromEntries(Object.entries(before).filter(([id])=>id!=='sol'))});
}
// Missing option means new-map default (three); explicit 1 is the legacy regeneration control.
const defaultMap=M.generateMap(36,28,9182,'kontynenty',{worldDensity:{resources:'medium',rivers:'medium',forest:'medium',desert:'medium',relief:'medium'},difficulty:'normal',mapSizeMenuLabel:'malenki'});
const legacyMap=M.generateMap(36,28,9182,'kontynenty',{worldDensity:{resources:'medium',rivers:'medium',forest:'medium',desert:'medium',relief:'medium'},difficulty:'normal',mapSizeMenuLabel:'malenki',saltDepositMultiplier:1});
const d0=counts(legacyMap.hexes).sol||0, d1=counts(defaultMap.hexes).sol||0;
const legacyAgain=M.generateMap(36,28,9182,'kontynenty',{worldDensity:{resources:'medium',rivers:'medium',forest:'medium',desert:'medium',relief:'medium'},difficulty:'normal',mapSizeMenuLabel:'malenki',saltDepositMultiplier:1});
eq(normalized(legacyMap.hexes),normalized(legacyAgain.hexes),'deterministic legacy map regeneration');
eq(counts(legacyMap.hexes),counts(legacyAgain.hexes),'legacy resource counts stable');
const defaultAgain=M.generateMap(36,28,9182,'kontynenty',{worldDensity:{resources:'medium',rivers:'medium',forest:'medium',desert:'medium',relief:'medium'},difficulty:'normal',mapSizeMenuLabel:'malenki'});
eq(normalized(defaultMap.hexes),normalized(defaultAgain.hexes),'deterministic new map generation');
ok(d1===3*d0,`default multiplier = 3× (${d0} -> ${d1})`);
// Real snapshot save/load path: snapshot reload preserves map exactly and skips generator.
const snapshot = M.serializeMapForSave(defaultMap);
const snapshotMap = M.buildGameMapFromSnapshot(snapshot);
eq(normalized(defaultMap.hexes),normalized(snapshotMap.hexes),'mapSnapshot round-trip preserves new-map salt');
let snapshotGeneratorCalled=false;
const snapshotLoad=await M.loadMapForSave({seed:9182,mapSnapshot:snapshot},async()=>{snapshotGeneratorCalled=true;return defaultMap;});
ok(snapshotLoad.usedSnapshot===true && !snapshotGeneratorCalled,'new save snapshot load skips generation');
eq(normalized(defaultMap.hexes),normalized(snapshotLoad.map.hexes),'loaded new save retains generated salt');
// Real load-map-source path: missing mapSnapshot calls the generator callback, allowing main.ts to pass multiplier=1.
let called=false, legacyLoadCount;
const load=await M.loadMapForSave({seed:9182},async()=>{called=true; const map=M.generateMap(36,28,9182,'kontynenty',{worldDensity:{resources:'medium',rivers:'medium',forest:'medium',desert:'medium',relief:'medium'},difficulty:'normal',mapSizeMenuLabel:'malenki',saltDepositMultiplier:1}); legacyLoadCount=counts(map.hexes).sol||0; return map;});
ok(called && load.usedSnapshot===false, 'old save without mapSnapshot regenerates');
ok(legacyLoadCount===d0, `legacy callback retains baseline salt count (${legacyLoadCount} vs ${d0})`);
// No legal coast and no baseline salt: no salt is invented. Enough fields yields exactly target; crowded coast reports shortage.
function syntheticCoast(width, landWidth, seaRings=1) {
 const out={};
 for(let q=0;q<width;q++) for(let r=0;r<width;r++) {
   const land=q>=seaRings && q<landWidth && r>=seaRings && r<width-seaRings;
   out[`${q},${r}`]={q,r,terenBazowy:land?M.TerenBazowy.Laka:M.TerenBazowy.Morze,nakladka:M.Nakladka.Brak,rzeka:{obecna:false,krawedzie:[]}};
 }
 return out;
}
const noSalt=syntheticCoast(12,6,1);
eq(M.ensureSaltDepositMultiplier(noSalt,7,3),{base:0,target:0,added:0,available:0,shortage:0},'zero salt state');
// Place a known baseline seed on a valid coastal land tile, then test exact fill and deterministic shortage.
const seedMapBase=syntheticCoast(30,29,1); seedMapBase['1,2'].zloze='sol';
const seedMap=JSON.parse(JSON.stringify(seedMapBase));
const stats=M.ensureSaltDepositMultiplier(seedMap,7,3);
ok(stats.base===1 && stats.target===3 && stats.added===2 && stats.shortage===0,'synthetic exact fill');
const tight=JSON.parse(JSON.stringify(seedMapBase));
// Force shortage by reserving all but one eligible coastal hex.
for(const [k,h] of Object.entries(tight)) if(h.q!==1||h.r!==2) if(h.terenBazowy!=='morze'&&h.terenBazowy!=='plytkie_morze') h.zloze='miedz';
const shortage=M.ensureSaltDepositMultiplier(tight,7,3);
ok(shortage.shortage>0 && shortage.added===shortage.available,`synthetic no-space shortage reported ${JSON.stringify(shortage)}`);
// Source wiring pin: main passes 1 only to loadMapForSave's regeneration callback.
const main=fs.readFileSync(path.join(scratch,'src/main.ts'),'utf8');
ok(/loadMapForSave\(saved, \(\) => generujSwiatAsync[\s\S]{0,400}saltDepositMultiplier:\s*1/.test(main),'main legacy-load callback opts out of new-map multiplier');
const worker=fs.readFileSync(path.join(scratch,'src/map/genWorker.ts'),'utf8');
ok(/generujSwiat\(msg\.seed, msg\.rozmiar, msg\.typ, msg\.genOpts/.test(worker),'worker passes generation options including salt multiplier');
const asyncGen=fs.readFileSync(path.join(scratch,'src/map/mapGenAsync.ts'),'utf8');
ok(/genOpts/.test(asyncGen) && /genOpts/.test(worker),'async generation options reach worker request');
ok(/mapSnapshot:\s*serializeMapForSave\(map\)/.test(main),'new save records completed map snapshot including generated salt');
const improvements=JSON.parse(fs.readFileSync(path.join(scratch,'data/terrain-improvements.json'),'utf8'));
ok(improvements.warzelnia_soli.surowiec_ilosc_tura===50,'salt production remains 50 per turn');
const report={base:'3e42fb7f299feffacd2b24ea306fbc413f26a398',reviewedInputPatch:'5ede87693eb5a4fab97ba4d6899aa26f72acae5def8edb921679d898c289ac60',dimensions:[36,28],seed:81473,difficultyDensityRows:rows,defaultAndLegacySeed:{seed:9182,baselineSalt:d0,newDefaultSalt:d1},synthetic:{zero:{base:0,target:0,added:0,available:0,shortage:0},exact:stats,shortage},assertions:asserts};
fs.writeFileSync(path.join(proofDir,'saltmap-results.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
}
main().catch((error)=>{console.error(error);process.exitCode=1;});
