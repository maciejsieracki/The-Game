'use strict';
/** Rebuild the fixed Q40 B fixture (Continents 168x120 seed 42) into /dev/shm. */
const esbuild=require('esbuild'),fs=require('fs'),path=require('path');
const entry=path.join(__dirname,`.q40-snapshot-entry-${process.pid}.ts`);
const bundle=path.join(__dirname,`.q40-snapshot-bundle-${process.pid}.cjs`);
fs.writeFileSync(entry,"export { generateMap } from '../src/map/generator';\nexport { groupLandMassKeys } from '../src/map/gen-helpers';");
esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',target:'node18',loader:{'.ts':'ts','.json':'json'},outfile:bundle,logLevel:'silent'});
const {generateMap}=require(bundle);const oldInfo=console.info,oldWarn=console.warn;console.info=()=>{};console.warn=()=>{};
let map;try{map=generateMap(168,120,42,'kontynenty',{mapSizeMenuLabel:'Standardowy',landFraction:0.3,
  worldDensity:{rivers:'medium',forest:'medium',desert:'medium',relief:'medium'}});}finally{console.info=oldInfo;console.warn=oldWarn;}
const out='/dev/shm/q40-map-snapshot.json';fs.writeFileSync(out,JSON.stringify(map));
console.log(JSON.stringify({out,hexes:Object.keys(map.hexes).length,masses:require(bundle).groupLandMassKeys?.(map.hexes)?.map(x=>x.length).sort((a,b)=>b-a).slice(0,20)}));
try{fs.unlinkSync(entry);fs.unlinkSync(bundle);}catch{}
