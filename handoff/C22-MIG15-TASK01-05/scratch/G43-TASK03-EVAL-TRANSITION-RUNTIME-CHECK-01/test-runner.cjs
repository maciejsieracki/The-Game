'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const workspace = path.resolve(__dirname, '../..');
const opDir = path.join(workspace, 'scratch/G43-TASK03-OP-RECEIPT-TRANSITION-RUNTIME-01');
const defenseDir = path.join(workspace, 'scratch/G43-TASK03-DEFENSE-STANDALONE-IMPORT-01');
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
function git(args, options={}) { return cp.execFileSync('git', args, {cwd:path.join(workspace,'The-Game'),maxBuffer:10*1024*1024,...options}); }
function pin(p, bytes, sha) { const b=fs.readFileSync(p); assert.equal(b.length,bytes,`${p} bytes`); assert.equal(hash(b),sha,`${p} SHA-256`); return b; }
const sums=fs.readFileSync(path.join(opDir,'SHA256SUMS.txt'),'utf8');
for(const line of sums.split(/\r?\n/)) {
  if(!/^[a-f0-9]{64}\s/.test(line)) continue;
  const match=line.match(/^([a-f0-9]{64})\s+(.+?) \((\d+) bytes(?:; [^)]+)?\)$/);
  assert.ok(match,`unrecognized OP manifest line: ${line}`);
  pin(path.join(opDir,match[2]),Number(match[3]),match[1]);
}
const patch=path.join(opDir,'refusal-receipt-standalone.patch');
const defensePatch=path.join(defenseDir,'refusal-receipt-standalone.patch');
assert.deepEqual(fs.readFileSync(patch),fs.readFileSync(defensePatch),'OP patch is byte-identical to defense 9537 patch');
const inputTree='cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
const treeType=git(['cat-file','-t',inputTree],{encoding:'utf8'}).trim(); assert.equal(treeType,'tree','frozen cfbe tree exists');
const sourceSpecs=[
  ['gra/src/main.ts','3118332','7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7'],
  ['gra/src/game/diplomacy-peace-lock.ts','18510','d200e2dee64f41cf9aa99086b08c299cc9d2fb4b0513eea31e68e744813ab04d'],
  ['gra/src/game/diplomacy-pn-engine.ts','23638','1bdb06d8fe2028fedc23c0ab0f70a9c807d020b3605d24fa8baaa14923a52b5c'],
  ['gra/src/game/diplomacy.ts','95230','b3ec94769d471e7b26b67b87cb3bc3042a8d6615ff55df79c500ea87520f01ee'],
  ['gra/src/game/diplomacy-credibility.ts','28268','f336f2138e7a4a5c1d9dd71b56743875a07468b565e3c322440f73e075591c0e'],
];
const sourceRaw=new Map();
for(const [rel,size,sha] of sourceSpecs){
  const blob=git(['rev-parse',`${inputTree}:${rel}`],{encoding:'utf8'}).trim();
  const b=git(['cat-file','blob',blob]); assert.equal(b.length,Number(size),`${rel} base bytes`);
  assert.equal(hash(b),sha,`${rel} base SHA-256`); sourceRaw.set(rel,b);
  if(rel!=='gra/src/main.ts'){
    const after=fs.readFileSync(path.join(opDir,'after-copy',rel));
    assert.deepEqual(after,b,`${rel} after-copy remains exact frozen cfbe bytes`);
  }
}
const patchCheckRoot=path.join(__dirname,'patch-check');
const mainCopy=path.join(patchCheckRoot,'gra/src/main.ts');
fs.mkdirSync(path.dirname(mainCopy),{recursive:true});
fs.writeFileSync(mainCopy,sourceRaw.get('gra/src/main.ts'));
const relativePatchRoot=path.relative(workspace,patchCheckRoot).replace(/\\/g,'/');
cp.execFileSync('git',['-c','core.autocrlf=false','apply','--check','--directory',relativePatchRoot,patch],{cwd:workspace,stdio:'pipe'});
cp.execFileSync('git',['-c','core.autocrlf=false','apply','--directory',relativePatchRoot,patch],{cwd:workspace,stdio:'pipe'});
const patched=fs.readFileSync(mainCopy);
const afterMain=fs.readFileSync(path.join(opDir,'after-copy/gra/src/main.ts'));
assert.ok(patched.equals(afterMain),'defense 9537 patch applied to cfbe main.ts reproduces OP after-copy main.ts exactly');

// The copied runner changes only source/output roots: reads remain against pinned OP after-copy sources; all writes land in this EVAL folder.
const runnerText=fs.readFileSync(path.join(__dirname,'runtime-regression.cjs'),'utf8');
const opRunnerText=fs.readFileSync(path.join(opDir,'runtime-regression.cjs'),'utf8').replace(/\r\n/g,'\n');
const expectedRunnerText=opRunnerText
  .replace('const root = __dirname;',"const root = path.resolve(__dirname, '../G43-TASK03-OP-RECEIPT-TRANSITION-RUNTIME-01');")
  .replace("const outPath = path.join(root, 'runtime-harness.mts');","const outPath = path.join(__dirname, 'runtime-harness.mts');")
  .replace("fs.writeFileSync(path.join(root, 'runtime-output.txt'),","fs.writeFileSync(path.join(__dirname, 'runtime-output.txt'),");
assert.equal(runnerText.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n'),expectedRunnerText,'EVAL runner is OP runner with only EVAL output paths changed');
const stdout=cp.execFileSync(process.execPath,[path.join(__dirname,'runtime-regression.cjs')],{cwd:workspace,encoding:'utf8',timeout:30000});
const run=JSON.parse(stdout); assert.equal(run.ok,true); assert.equal(run.scenarios.length,7);
assert.ok(fs.readFileSync(path.join(__dirname,'runtime-harness.mts')).equals(fs.readFileSync(path.join(opDir,'runtime-harness.mts'))),'independently generated harness byte-identical to OP harness');
assert.ok(fs.readFileSync(path.join(__dirname,'runtime-output.txt')).equals(fs.readFileSync(path.join(opDir,'runtime-output.txt'))),'independent runtime output byte-identical to OP output');
assert.equal(run.scenarios[0],'expiry offer-A at 18 after 17');
assert.equal(run.scenarios[1],'expiry offer-B at 41 after 40');
assert.equal(run.scenarios[2],'refusal offer-R at 60');
console.log(JSON.stringify({ok:true,opManifestEntries:sums.split(/\r?\n/).filter(line=>/^[a-f0-9]{64}\s/.test(line)).length,sourceFiles:sourceSpecs.length,patchMatchesDefense9537:true,patchReproducesAfterCopyMain:true,actualRuntimeHarnessExecuted:true,scenarios:run.scenarios,outputAndHarnessMatchOP:true,diskSaveDurability:'not tested; runtime warEventLog collection retention only',host:false,chrome:false,gameBoot:false,productWrites:false}));



