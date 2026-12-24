// Diagnostic: number of clay/salt hexes outside the rule after each generator step of one Earth map.
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const src=path.resolve(process.argv[2]);const esbuild=createRequire(path.join(process.env.TOOL,'noop.js'))('esbuild');
const helpers=src+'/map/gen-helpers.ts';const gen=src+'/map/generator.ts';
const gsrc=fs.readFileSync(gen,'utf8');
const fns=['placeDeposits','ensureDepositGridCoverage','stripDepositsFromWater','enforceEarthTemplateOnHexes','purgeOceanInsideEarthLandMask','capReliefClusterSizeSafetyNet','ensureReliefGridCoverage','ensureRiverOutlets','finalizeCoastAndInlandWater','ensureForestGridCoverage','relocateForestHorses'].filter(f=>gsrc.includes(f+'('));
await esbuild.build({stdin:{contents:`export {generujSwiat,rozmiarFromMenuLabel} from './map/generator';export * from './map/newGameMapDefaults';`,resolveDir:src,loader:'ts'},bundle:true,format:'esm',platform:'node',outfile:'phase-b.mjs',logLevel:'error',define:{'import.meta.env':'{}','import.meta.glob':'__v'},banner:{js:'const __v=()=>({});'},plugins:[{name:'w',setup(b){
b.onResolve({filter:/^\.\/gen-helpers$/},a=>a.importer===gen?{path:'gw',namespace:'gw'}:undefined);
b.onLoad({filter:/.*/,namespace:'gw'},()=>({loader:'js',resolveDir:src,contents:`export * from ${JSON.stringify(helpers)};import * as H from ${JSON.stringify(helpers)};
const n={};function wrap(name){return (...a)=>{const r=H[name](...a);globalThis.__log(name,a[0],H);return r;}}
${fns.map(f=>`export const ${f}=wrap('${f}');`).join('\n')}`}));
}}]});
const w=await import(pathToFileURL(path.resolve('phase-b.mjs')).href);
let on=false,prev='';const lines=[];
globalThis.__log=(name,hexes,H)=>{if(name==='placeDeposits')on=true;if(!on)return;const o={},riv=Object.values(hexes).filter(h=>h.rzeka.obecna).length;
for(const h of Object.values(hexes)){const c=(h.zloze==='glina'||h.nakladka==='zloze_gliny')&&!h.rzeka.obecna;if(c)o.clayDry=(o.clayDry??0)+1;}
lines.push(`${name}: clay without river ${o.clayDry??0}, river hexes ${riv}`);};
console.info=()=>{};
const size='Malenki',typ='ziemia';
w.generujSwiat(20011,w.rozmiarFromMenuLabel(size),typ,{worldDensity:{...w.DEFAULT_WORLD_DENSITY},mapSizeMenuLabel:size,landFraction:.2,difficulty:'normal',civTypesCount:5,cityStatesCount:w.clampMiastaPanstwaCount(w.defaultMiastaPanstwaFromMapLabel(size)),villageRewardsEnabled:true});
console.log(lines.join('\n'));
