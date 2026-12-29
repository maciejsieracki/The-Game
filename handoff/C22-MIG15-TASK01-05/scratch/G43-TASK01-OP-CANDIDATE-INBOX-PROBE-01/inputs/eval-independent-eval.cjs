'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const opDir = path.resolve(__dirname, '..', 'G43-TASK01-OP-OFFER-CANDIDATE-BUILD-01');
const gameRepo = path.resolve(__dirname, '..', '..', 'The-Game');
const frozenTree = 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const pin = p => { const b=fs.readFileSync(p); return { path:p, bytes:b.length, sha256:digest(b) }; };
const git = (args, opts={}) => { const out=execFileSync('git', args, { encoding:'utf8', maxBuffer:64*1024*1024, ...opts }); return Buffer.isBuffer(out)?out:out.trimEnd(); };

const manifestPath = path.join(opDir,'SHA256SUMS.txt');
const manifestText = fs.readFileSync(manifestPath,'utf8').replace(/^\uFEFF/,'');
const inputPins=[];
for (const line of manifestText.split(/\r?\n/).filter(Boolean)) {
  const m=line.match(/^(\d+) ([0-9a-f]{64}) (.+)$/);
  assert.ok(m,`invalid OP pin line: ${line}`);
  const actual=pin(path.join(opDir,m[3]));
  assert.equal(actual.bytes,Number(m[1]),`${m[3]} size`);
  assert.equal(actual.sha256,m[2],`${m[3]} SHA-256`);
  inputPins.push(actual);
}
assert.equal(inputPins.length,13,'all 13 OP artifact entries verified from bytes');

const patch9403=path.join(opDir,'patches','9403-public-offer-identity.patch');
const patch9674=path.join(opDir,'patches','9674-active-offer-context.patch');
function changedFiles(patchPath) {
  return [...fs.readFileSync(patchPath,'utf8').matchAll(/^\+\+\+ b\/(.+)$/gm)].map(m=>m[1]).sort();
}
const patchFiles=[...new Set([...changedFiles(patch9403),...changedFiles(patch9674)])].sort();
assert.deepEqual(patchFiles,['gra/src/main.ts','gra/src/ui/diplomacyAudience.ts','gra/src/ui/diplomacyPendingHud.ts']);
const trackedChanges=git(['-C',opDir,'diff','--name-only','HEAD']).split(/\r?\n/).filter(Boolean).sort();
assert.deepEqual(trackedChanges,patchFiles,'tracked candidate changes must equal the union of the two sequential patches');

// Reconstruct from the exact frozen tree blobs into this EVAL-only scratch folder.
const reconstruction=fs.mkdtempSync(path.join(__dirname,'source-reconstruction-'));
try {
  for (const rel of patchFiles) {
    const bytes=execFileSync('git',['-C',gameRepo,'show',`${frozenTree}:${rel}`],{maxBuffer:16*1024*1024});
    const p=path.join(reconstruction,rel); fs.mkdirSync(path.dirname(p),{recursive:true}); fs.writeFileSync(p,bytes);
    const frozenBlob=git(['-C',gameRepo,'rev-parse',`${frozenTree}:${rel}`]);
    const candidateBaseBlob=git(['-C',opDir,'rev-parse',`HEAD:${rel}`]);
    assert.equal(candidateBaseBlob,frozenBlob,`${rel} candidate baseline must match cfbe frozen tree blob`);
  }
  execFileSync('git',['init','-q'],{cwd:reconstruction});
  execFileSync('git',['-C',reconstruction,'config','core.autocrlf','false']);
  execFileSync('git',['-C',reconstruction,'add','--',...patchFiles]);
  const check9403=execFileSync('git',['apply','--check',patch9403],{cwd:reconstruction,encoding:'utf8'});
  execFileSync('git',['apply',patch9403],{cwd:reconstruction});
  const after9403=digest(fs.readFileSync(path.join(reconstruction,'gra/src/main.ts')));
  execFileSync('git',['apply','--check',patch9674],{cwd:reconstruction,encoding:'utf8'});
  execFileSync('git',['apply',patch9674],{cwd:reconstruction});
  const after9674=digest(fs.readFileSync(path.join(reconstruction,'gra/src/main.ts')));
  const reconstructed=[];
  for (const rel of patchFiles) {
    const expected=fs.readFileSync(path.join(reconstruction,rel));
    const candidate=fs.readFileSync(path.join(opDir,rel));
    assert.equal(digest(candidate),digest(expected),`${rel} final bytes must equal 9403 then 9674 applied to cfbe (candidate ${digest(candidate)}, after9403 ${after9403}, after9674 ${after9674}, reconstructed ${digest(expected)})`);
    reconstructed.push({path:rel,bytes:candidate.length,sha256:digest(candidate)});
  }
} finally {
  const absolute=path.resolve(reconstruction);
  assert.ok(absolute.startsWith(path.resolve(__dirname)+path.sep),'reconstruction cleanup stays inside EVAL scratch');
  fs.rmSync(absolute,{recursive:true,force:true});
}

const baseEntries=git(['-C',gameRepo,'ls-tree','-r','-z',frozenTree,'--','gra'],{encoding:'buffer'});
// execFileSync encoding override above is buffer-valued when encoding is not supplied.
const treeBuffer=Buffer.isBuffer(baseEntries)?baseEntries:Buffer.from(baseEntries,'utf8');
const expectedBlobs=new Map();
for (const record of treeBuffer.toString('utf8').split('\0').filter(Boolean)) {
  const tab=record.indexOf('\t'); const [mode,type,oid]=record.slice(0,tab).split(' '); const rel=record.slice(tab+1);
  assert.equal(type,'blob'); assert.ok(['100644','100755','120000'].includes(mode)); expectedBlobs.set(rel,oid);
}
function walk(dir, prefix='') {
  const out=[];
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    const rel=prefix?`${prefix}/${entry.name}`:entry.name; const p=path.join(dir,entry.name);
    if (entry.isDirectory()) out.push(...walk(p,rel)); else if (entry.isFile()) out.push(rel);
    else throw new Error(`unexpected non-file entry under candidate gra: ${rel}`);
  }
  return out;
}
const candidateRoot=path.join(opDir,'gra');
const actualRel=walk(candidateRoot).map(rel=>`gra/${rel}`).sort();
const expectedRel=[...expectedBlobs.keys()].sort();
assert.deepEqual(actualRel,expectedRel,'candidate gra tree must be complete with no missing or extra files');
const candidateAbsolute=actualRel.map(rel=>path.join(opDir,...rel.split('/')));
const actualBlobText=execFileSync('git',['-C',gameRepo,'hash-object','--stdin-paths'],{input:candidateAbsolute.join('\n')+'\n',encoding:'utf8',maxBuffer:4*1024*1024});
const actualBlobHashes=actualBlobText.trim().split(/\r?\n/);
assert.equal(actualBlobHashes.length,actualRel.length);
const patchSet=new Set(patchFiles);
const unchanged=[];
for(let i=0;i<actualRel.length;i++) {
  const rel=actualRel[i];
  if(patchSet.has(rel)) continue;
  assert.equal(actualBlobHashes[i],expectedBlobs.get(rel),`unpatched frozen source changed: ${rel}`);
  unchanged.push(rel);
}
assert.equal(unchanged.length,actualRel.length-patchSet.size);

const mainPin=pin(path.join(opDir,'gra','src','main.ts'));
assert.equal(mainPin.bytes,3121715);
assert.equal(mainPin.sha256,'9c9a4a0e97ee150cee0d35af3444fe4241477551a82c18034e6ab173a6bea422');
const pkg=JSON.parse(fs.readFileSync(path.join(opDir,'gra','package.json'),'utf8'));
const lock=JSON.parse(fs.readFileSync(path.join(opDir,'gra','package-lock.json'),'utf8'));
assert.equal(lock.lockfileVersion,3);
assert.deepEqual(lock.packages[''].dependencies,pkg.dependencies);
assert.deepEqual(lock.packages[''].devDependencies,pkg.devDependencies);
const locked={vite:lock.packages['node_modules/vite']?.version,typescript:lock.packages['node_modules/typescript']?.version,
  esbuild:lock.packages['node_modules/esbuild']?.version,vitePluginSinglefile:lock.packages['node_modules/vite-plugin-singlefile']?.version,
  three:lock.packages['node_modules/three']?.version,playwright:lock.packages['node_modules/playwright']?.version};
assert.deepEqual(locked,{vite:'5.4.21',typescript:'5.9.3',esbuild:'0.28.2',vitePluginSinglefile:'2.3.3',three:'0.169.0',playwright:'1.61.0'});
const lockRows=Object.entries(lock.packages).filter(([name])=>name.startsWith('node_modules/'));
const integrityRows=lockRows.filter(([,v])=>v.resolved);
for(const [name,value] of integrityRows) {
  assert.equal(typeof value.version,'string',`${name} has exact locked version`);
  assert.equal(typeof value.integrity,'string',`${name} has integrity`);
  for(const token of value.integrity.split(/\s+/)) {
    const m=token.match(/^(sha1|sha256|sha384|sha512)-([A-Za-z0-9+/]+={0,2})$/);
    assert.ok(m,`${name} integrity token format`);
    const expectedBytes={sha1:20,sha256:32,sha384:48,sha512:64}[m[1]];
    assert.equal(Buffer.from(m[2],'base64').length,expectedBytes,`${name} integrity digest length`);
  }
}
assert.equal(integrityRows.length,143);
const viteConfig=fs.readFileSync(path.join(opDir,'gra','vite.config.ts'),'utf8');
assert.match(viteConfig,/outDir:\s*'dist'/); assert.match(viteConfig,/viteSingleFile\(\)/);
assert.ok(!fs.existsSync(path.join(opDir,'gra','node_modules')),'no local dependencies are present');
assert.ok(!fs.existsSync(path.join(opDir,'gra','dist')),'no candidate build output exists');

const out={key:'C22/MIG15/TASK01/G43/EVAL/OFFER-CANDIDATE-CHECK/01',
  verdict:'CANDIDATE_HASH_MATCH_BUILD_NOT_RUN',opInputManifest:{path:path.join(opDir,'SHA256SUMS.txt'),artifacts:inputPins},
  sourceTree:{tree:frozenTree,baseBlobMatches:patchFiles,patchFiles,trackedChanges,fullGraFiles:actualRel.length,
    unpatchedFilesCompared:unchanged.length,unpatchedFilesMatch:true,sequentialReconstruction:'9403 then 9674 exact byte match'},
  finalMain:mainPin,package:pin(path.join(opDir,'gra','package.json')),lockfile:pin(path.join(opDir,'gra','package-lock.json')),
  viteConfig:pin(path.join(opDir,'gra','vite.config.ts')),lockfileCheck:{version:lock.lockfileVersion,resolvedPackages:integrityRows.length,
    allIntegrityDigestsValid:true,lockedVersions:locked,rootDepsMatchPackageJson:true},
  build:{status:'NOT_RUN',installRun:false,buildRun:false,nodeModulesPresent:false,distPresent:false},
  limitations:['No npm install, build, typecheck, host, browser, or product action was run.',
    'CANDIDATE_HASH_MATCH_BUILD_NOT_RUN remains unchanged; source and lock checks do not qualify an emitted build.']};
fs.writeFileSync(path.join(__dirname,'offline-eval.json'),JSON.stringify(out,null,2)+'\n');
process.stdout.write(JSON.stringify(out,null,2)+'\n');
