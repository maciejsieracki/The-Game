const path=require('path');const fs=require('fs');
const root=process.argv[2];
const esbuild=require('/home/user/The-Game/.claude/worktrees/wf_99f20bd3-7a8-1/gra/node_modules/esbuild');
const entry=path.join(root,'gra/.phase-entry.ts');
fs.writeFileSync(entry,`export { generujSwiat } from './src/map/generator';`);
const out='/tmp/claude-0/s/280692961569/scratchpad/phase-bundle-'+path.basename(root)+'.cjs';
esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',target:'node18',outfile:out,logLevel:'silent',resolveExtensions:['.ts','.js','.json']});
try{fs.unlinkSync(entry);}catch(e){}
const M=require(out);
const [typ,seed]=[process.argv[3],+process.argv[4]];
const t0=Date.now();
const map=M.generujSwiat(seed,'standardowy',typ,{worldDensity:{rivers:'high',forest:'medium',desert:'medium',relief:'medium'}});const hash=require('crypto').createHash('md5').update(JSON.stringify([map.riverPaths,map.riverPathKinds])).digest('hex');console.log('HASH',hash);
const cu=process.cpuUsage();console.log(path.basename(root),typ,seed,'wall ms',Date.now()-t0,'cpu user ms',(cu.user/1000).toFixed(0),'load',require('os').loadavg()[0].toFixed(2));
