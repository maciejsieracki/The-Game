'use strict';
// usage: node drv.cjs <rootGra> <seeds,comma> <typ> [rozmiar=standardowy] [rivers=medium]
const path = require('path');
const fs = require('fs');
const [, , ROOT, SEEDS, TYP, ROZ = 'standardowy', RIV = 'medium'] = process.argv;
const S = path.resolve(__dirname);
const tag = process.env.TAG || (ROOT.includes('base') ? 'base' : 'cand');
const entry = path.join(S, `entry-${tag}.ts`);
const bundle = path.join(S, `bundle-${tag}.cjs`);
fs.writeFileSync(entry, `export { generujSwiat } from '${ROOT}/src/map/generator';\n`);
if (!fs.existsSync(bundle) || process.env.REBUILD) {
  require('/home/user/The-Game/.claude/worktrees/wf_8f1c614e-7b4-1/gra/node_modules/esbuild').buildSync({
    entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    outfile: bundle, absWorkingDir: S, loader: { '.ts': 'ts', '.json': 'json' }, logLevel: 'silent',
  });
}
const M = require(bundle);
const density = { rivers: RIV, forest: 'medium', desert: 'medium', relief: 'medium' };
let riversFill = 'NA';
let line = '';
const origInfo = console.info;
console.info = (...a) => {
  const s = a.join(' ');
  if (s.startsWith('[civ] mapGen ms')) {
    line = s;
    const m = /riversFill=(\d+)/.exec(s);
    if (m) riversFill = Number(m[1]);
  }
};
for (const seed of SEEDS.split(',').map(Number)) {
  const t0 = Date.now();
  riversFill = 'NA';
  const map = M.generujSwiat(seed, ROZ, TYP, { worldDensity: density });
  const ms = Date.now() - t0;
  let river = 0;
  let land = 0;
  let hTer = 0;
  const keys = Object.keys(map.hexes).sort();
  for (const k of keys) {
    const hx = map.hexes[k];
    if (hx.rzeka && hx.rzeka.obecna) river++;
    const s = `${k}:${hx.terenBazowy}`;
    for (let i = 0; i < s.length; i++) hTer = ((hTer << 5) - hTer + s.charCodeAt(i)) | 0;
  }
  const landHash = (hTer >>> 0).toString(16);
  const paths = map.riverPaths ? map.riverPaths.length : 0;
  const mains = (map.riverPathKinds || []).filter((x) => x === 'main').length;
  origInfo(`RES tag=${tag} seed=${seed} typ=${TYP} roz=${ROZ} riv=${RIV} totalMs=${ms} riversFill=${riversFill} riverHexes=${river} paths=${paths} mains=${mains} terrHash=${landHash}`);
  origInfo(`  ${line}`);
}
