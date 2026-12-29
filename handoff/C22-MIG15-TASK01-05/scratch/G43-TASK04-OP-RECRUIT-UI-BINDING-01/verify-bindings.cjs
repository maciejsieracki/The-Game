'use strict';
const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');const cp=require('node:child_process');
const ROOT=path.resolve(__dirname);const MAIN=path.join(ROOT,'main.pinned.ts');const PANEL=path.join(ROOT,'empireRecruitPanel.pinned.ts');const PLAN=path.join(ROOT,'empire-recruit-plan.pinned.ts');const INDEX=path.resolve(ROOT,'../host-task14-cfbe3ae0-02/index.html');
const PINS={commit:'0168941e3d084207402bd8fc4c21457764b3f703',indexTree:'cfbe3ae0d762634ad423cfb641ab46e4d3675f81',
 index:{bytes:21656369,sha256:'6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'},
 main:{bytes:3088749,sha256:'46c900a54981cc3e07e23c248e32025474d0b75a4561bc742bfc5b97b7edfe7e',blob:'ccdd8a34a461ae14804a1750eff933bb06b64bc3'},
 panel:{bytes:24158,sha256:'ceb7b3d7e45241a0403929377fddede060a376a7babdac9a69c0f69dd2a313f2',blob:'56bc3253f69cc2d2c62e5029a939b2900697bcd4'},
 plan:{bytes:11044,sha256:'96ea62fc9ae9fea75eba9ca5f05d724383d45279e722c32bf50b9155697e66d3',blob:'e2770d1d36ca391ac9959124d47884b280e2af04'}};
function digest(b){return crypto.createHash('sha256').update(b).digest('hex');}
function verifyFile(file,pin){const b=fs.readFileSync(file),sha=digest(b);if(b.length!==pin.bytes||sha!==pin.sha256)throw new Error(`BLOCK: file pin mismatch ${file} ${b.length}/${sha}`);return{path:path.relative(process.cwd(),file),bytes:b.length,sha256:sha};}
function requireText(source,regex,label){if(!regex.test(source))throw new Error(`BLOCK: missing source binding: ${label}`);return label;}
function verifyBindings(){
 const repo=path.resolve(ROOT,'../../The-Game/gra');
 const commit=cp.execFileSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const tree=cp.execFileSync('git',['-C',repo,'rev-parse','HEAD:gra'],{encoding:'utf8'}).trim();
 const blobs={main:cp.execFileSync('git',['-C',repo,'rev-parse','HEAD:gra/src/main.ts'],{encoding:'utf8'}).trim(),
  panel:cp.execFileSync('git',['-C',repo,'rev-parse','HEAD:gra/src/ui/empireRecruitPanel.ts'],{encoding:'utf8'}).trim(),
  plan:cp.execFileSync('git',['-C',repo,'rev-parse','HEAD:gra/src/game/empire-recruit-plan.ts'],{encoding:'utf8'}).trim()};
 if(commit!==PINS.commit)throw new Error(`BLOCK: source identity mismatch ${commit}`);
 for(const k of ['main','panel','plan'])if(blobs[k]!==PINS[k].blob)throw new Error(`BLOCK: source blob mismatch ${k}: ${blobs[k]}`);
 const mainBytes=verifyFile(MAIN,PINS.main),panelBytes=verifyFile(PANEL,PINS.panel),planBytes=verifyFile(PLAN,PINS.plan),indexBytes=verifyFile(INDEX,PINS.index);
 const main=fs.readFileSync(MAIN,'utf8'),panel=fs.readFileSync(PANEL,'utf8'),html=fs.readFileSync(INDEX,'utf8');
 const wiring=[];
 wiring.push(requireText(panel,/data-erp="go-all"/,'public multi-city submit control'));
 wiring.push(requireText(panel,/if\s*\(act\s*===\s*'go-all'\)\s*\{\s*orderAll\(root\);\s*return;/,'public all-submit event to orderAll'));
 wiring.push(requireText(panel,/panelCfg\.onOrder\(t\.id,\s*t\.q\)/,'all-submit to configured order callback'));
 wiring.push(requireText(panel,/const accepted = res\.accepted \?\? \(res\.changed \? t\.q : 0\)/,'partial accepted-count handling'));
 wiring.push(requireText(panel,/drafts\.set\(t\.id,\s*clampQty\(t\.q - accepted\)\)/,'remaining draft preserved for retry'));
 wiring.push(requireText(panel,/panelCfg\.onOrder\(id,\s*getEmpireRecruitDraft\(id\)\)/,'single-row public submit to configured callback'));
 wiring.push(requireText(panel,/data-erp-summary/,'visible cost/balance summary'));
 wiring.push(requireText(panel,/data-erp-selected/,'visible selected quantity'));
 wiring.push(requireText(panel,/data-erp-queued/,'visible queue count'));
 wiring.push(requireText(main,/onOrder:\s*orderEmpireRecruitment/,'panel config to orderEmpireRecruitment'));
 wiring.push(requireText(main,/executeEmpireRecruitment\s*\(/,'order callback to original planner/executor'));
 wiring.push(requireText(main,/purchase:\s*\(cityId,\s*count\)\s*=>\s*purchaseRecruitmentUnit\(/,'executor purchase callback to original purchaseRecruitmentUnit'));
 wiring.push(requireText(main,/cityInputs:\s*\(unitId:\s*string\)\s*=>\s*empireRecruitCityInputs\(unitId\)/,'read-only per-city hook for observation'));
 for(const marker of ['data-erp="go-all"','data-erp="qty"','data-erp-selected','data-erp-summary','__empireRecruitTestDebug'])
  if(!html.includes(marker))throw new Error(`BLOCK: frozen output missing public/debug marker ${marker}`);
 return{status:'SOURCE_BINDING_VERIFIED',sourceCommit:commit,sourceTree:tree,sourceBlobs:blobs,
  files:{main:mainBytes,panel:panelBytes,plan:planBytes,frozenIndex:indexBytes},wiring,uiPatchNeeded:false,
  important:'source/compiled-build identity + static event/callback chain verified; no runtime/UI interaction occurred'};
}
module.exports={PINS,verifyBindings};
if(require.main===module){try{process.stdout.write(JSON.stringify(verifyBindings(),null,2)+'\n');}catch(e){process.stderr.write(`${e.stack||e}\n`);process.exitCode=2;}}
