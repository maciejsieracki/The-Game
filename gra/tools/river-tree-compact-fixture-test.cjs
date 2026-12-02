'use strict';
/** Deterministic Q40=B calibration on the saved M83 land mask and exhaustive 19-hex main. */
const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');
const entry = path.join(__dirname, `.river-tree-compact-fixture-entry-${process.pid}.ts`);
const bundle = path.join(__dirname, `.river-tree-compact-fixture-bundle-${process.pid}.cjs`);
fs.writeFileSync(entry, `export { groupLandMassKeys, clearRiverMarks, setRiverTreeSearchTuningOverride, testBuildCompleteRiverTreeForMain } from '../src/map/gen-helpers';\nexport { TerenBazowy } from '../src/types/hex';`);
esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18', loader: { '.ts': 'ts' }, outfile: bundle, logLevel: 'silent' });
const M = require(bundle);
const map = JSON.parse(fs.readFileSync('/dev/shm/q40-map-snapshot.json', 'utf8'));
const fallbackMain = [
  [29,72],[29,71],[28,71],[27,71],[27,70],[28,69],[29,68],[29,67],[28,67],[27,68],
  [26,68],[26,67],[27,66],[28,65],[28,64],[27,64],[26,65],[25,65],[25,64],
].map(([q,r]) => ({q,r}));
const routeArg = process.argv.find(a => a.startsWith('--routes='));
const candidateRoutes = routeArg ? JSON.parse(fs.readFileSync(routeArg.slice('--routes='.length), 'utf8')).collectedRoutes
  .map(route => route.slice().reverse().map(({q,r}) => ({q,r}))) : [fallbackMain];
const keep = new Set(M.groupLandMassKeys(map.hexes).find(m => m.length === 83));
for (const [k,h] of Object.entries(map.hexes)) if (!keep.has(k) && h.terenBazowy !== M.TerenBazowy.Morze && h.terenBazowy !== M.TerenBazowy.PlytkieMorze) h.terenBazowy = M.TerenBazowy.Morze;
M.clearRiverMarks(map.hexes);
const configs = [
  {name:'6/2 gap5/2', mediumNet:[6,6], smallNet:[2,2], mediumSameGap:5, mediumOppGap:2},
  {name:'6/2 gap4/2', mediumNet:[6,6], smallNet:[2,2], mediumSameGap:4, mediumOppGap:2},
  {name:'5/2 gap4/2', mediumNet:[5,5], smallNet:[2,2], mediumSameGap:4, mediumOppGap:2},
  {name:'4/1 gap3/1', mediumNet:[4,4], smallNet:[1,1], mediumSameGap:3, mediumOppGap:1},
  {name:'4/1 gap3/1 anchorD2', mediumNet:[4,4], smallNet:[1,1], mediumSameGap:3, mediumOppGap:1, mediumAnchorSeaDist:2},
  {name:'3/1 gap2/1 anchorD2', mediumNet:[3,3], smallNet:[1,1], mediumSameGap:2, mediumOppGap:1, mediumAnchorSeaDist:2},
  {name:'1/1 gap1/1 anchorD1', mediumNet:[1,1], smallNet:[1,1], mediumSameGap:1, mediumOppGap:1, mediumAnchorSeaDist:1},
  {name:'3/1 medOpp0 smallOpp0 anchorD1', mediumNet:[3,3], smallNet:[1,1], mediumSameGap:1, mediumOppGap:0, smallSameGap:1, smallOppGap:0, mediumAnchorSeaDist:1},
];
const classArg = process.argv.find(a => a.startsWith('--class='));
const selectedConfigs = classArg ? configs.filter(c => c.name.includes(classArg.slice('--class='.length))) : configs;
for (let ri = 0; ri < candidateRoutes.length; ri++) for (const cfg of selectedConfigs) for (const seed of [1,2]) {
  M.setRiverTreeSearchTuningOverride({branchTrials:12, buildAttempts:6, ...cfg});
  const start = Date.now();
  const result = M.testBuildCompleteRiverTreeForMain(map.hexes, candidateRoutes[ri], seed, 1000);
  console.log(JSON.stringify({route:ri, class:cfg.name, seed, ms:Date.now()-start, expansions:result.expansions, success:result.success, paths:result.paths.length,
    mediums:result.kinds.filter(k=>k==='medium').length, tributaries:result.kinds.filter(k=>k==='tributary').length,
    lengths:result.paths.map((p,i)=>({kind:result.kinds[i], n:p.length-1}))}));
}
M.setRiverTreeSearchTuningOverride(null);
try { fs.unlinkSync(entry); fs.unlinkSync(bundle); } catch {}
