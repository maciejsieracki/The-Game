'use strict';

const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const ready=require('../G42-TASK02-OP-HOTSEAT-READY-UI-01/entry.cjs');

const KEY='C22/MIG15/TASK02/G42/DEFENSE/CIV-CHOICE/01';
const RESULT=path.resolve(__dirname,'../host-ready42-a/result.json');
const SCREENSHOT=path.resolve(__dirname,'../G42-TASK02-OP-HOTSEAT-READY-UI-01/block-2026-12-29T09-18-57-093Z.png');
const SOURCE=path.resolve(__dirname,'../G42-TASK02-OP-HOTSEAT-READY-UI-01/entry.cjs');
const INPUT_PINS=[
  {path:'scratch/host-ready42-a/result.json',bytes:2545,sha256:'b50d70a7fe36f911823eb4825ab707c9b56983ebfbcdbdeff3d693b38f2f7f6f'},
  {path:'scratch/G42-TASK02-OP-HOTSEAT-READY-UI-01/block-2026-12-29T09-18-57-093Z.png',bytes:533735,sha256:'8e66edec80268d6d19ae448eabf61d69287091d3a359898212991c85b816130f'},
  {path:'scratch/G42-TASK02-OP-HOTSEAT-READY-UI-01/entry.cjs',bytes:12325,sha256:'a74d42e8dc4ccec703d01be64e9da031439c1daed806dfaa73f960202f277184'},
  {path:'scratch/G42-TASK04-OP-LOOPBACK-API-INTEGRATION-01/ui14-driver.cjs',bytes:1988,sha256:'9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf'},
];
const CIVS=['GRECY','RZYMIANIE','CHIŃCZYCY','INKOWIE','ZULUSI','EGIPT','SUMEROWIE','HARAPPA'];
const CIV_SET=new Set(CIVS.map(ready.norm));
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');

function verifyInputs(root=path.resolve(__dirname,'../..')) {
  return INPUT_PINS.map(pin=>{
    const full=path.resolve(root,pin.path);
    const data=fs.readFileSync(full);
    if(data.length!==pin.bytes || sha(data)!==pin.sha256) throw Error(`INPUT_PIN_MISMATCH:${pin.path}`);
    return {...pin};
  });
}

function cardNameFromText(text) {
  const lines=String(text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const matches=[];
  for(const line of lines) if(CIV_SET.has(ready.norm(line))) matches.push(CIVS.find(name=>ready.norm(name)===ready.norm(line)));
  if(matches.length!==1) return null;
  return matches[0];
}

function resolveCivilizationChoice(cards,requested,{expectedCount=8}={}) {
  const valid=cards.filter(x=>x.visible!==false && x.disabled!==true);
  const names=valid.map(x=>typeof x.name==='string'?cardNameFromText(x.name):null);
  const normalized=names.filter(Boolean).map(ready.norm);
  const dupes=normalized.filter((name,index)=>normalized.indexOf(name)!==index);
  if(dupes.length) throw Error(`CIV_DUPLICATE_PUBLIC_NAMES:${[...new Set(dupes)].join(',')}`);
  if(valid.length!==expectedCount) throw Error(`CIV_VALID_CARD_COUNT:${valid.length};expected:${expectedCount}`);
  if(names.some(name=>!name)) throw Error('CIV_CARD_LABEL_UNBOUND');
  const inventory=new Set(names.map(ready.norm));
  if(inventory.size!==CIVS.length || CIVS.some(name=>!inventory.has(ready.norm(name)))) throw Error('CIV_PUBLIC_INVENTORY_MISMATCH');
  const wanted=CIVS.find(name=>ready.norm(name)===ready.norm(requested));
  if(!wanted) throw Error(`CIV_REQUEST_NOT_IN_PUBLIC_INVENTORY:${requested}`);
  const matches=valid.map((card,index)=>({card,index,name:names[index]})).filter(x=>ready.norm(x.name)===ready.norm(wanted));
  if(matches.length!==1) throw Error(`CIV_REQUEST_CARD_COUNT:${matches.length}:${wanted}`);
  return {...matches[0],validCount:valid.length,inventory:names};
}

async function readCivilizationCards(page) {
  const all=page.locator('.civ-newgame .civ-grid .card');
  const entries=[];
  for(let i=0,n=await all.count();i<n;i++) {
    const card=all.nth(i);
    const visible=await card.isVisible();
    const klass=String(await card.getAttribute('class')||'');
    const ariaDisabled=String(await card.getAttribute('aria-disabled')||'').toLowerCase()==='true';
    const disabled=/(^|\s)disabled(?:\s|$)/.test(klass)||ariaDisabled;
    const name=cardNameFromText(await card.innerText());
    const selected=/(^|\s)sel(?:\s|$)/.test(klass)||String(await card.getAttribute('aria-pressed')).toLowerCase()==='true'||String(await card.getAttribute('aria-selected')).toLowerCase()==='true';
    entries.push({card,visible,disabled,name,selected,rawText:String(await card.innerText()).trim(),klass});
  }
  return entries;
}

function publicChoiceSnapshot(entries) {
  return entries.map(x=>({visible:x.visible,disabled:x.disabled,name:x.name,selected:x.selected,rawText:x.rawText,klass:x.klass}));
}

async function chooseCivilization(page,requested,stage) {
  const until=Date.now()+18000;
  let entries=[];
  while(Date.now()<=until) {
    entries=await readCivilizationCards(page);
    const valid=entries.filter(x=>x.visible&&!x.disabled);
    if(valid.length===8) break;
    await page.waitForTimeout(100);
  }
  const choice=resolveCivilizationChoice(entries,requested,{expectedCount:8});
  await choice.card.click();
  const selectedUntil=Date.now()+4000;
  while(Date.now()<=selectedUntil) {
    entries=await readCivilizationCards(page);
    const valid=entries.filter(x=>x.visible&&!x.disabled);
    const selected=valid.filter(x=>x.selected);
    if(selected.length>1) throw Error(`${stage}:CIV_MULTIPLE_SELECTED:${selected.map(x=>x.name).join(',')}`);
    if(selected.length===1 && ready.norm(selected[0].name)===ready.norm(requested)) {
      return {requested,displayedName:selected[0].name,validCount:valid.length,inventory:valid.map(x=>x.name)};
    }
    await page.waitForTimeout(100);
  }
  const selected=entries.filter(x=>x.visible&&!x.disabled&&x.selected).map(x=>x.name);
  throw Error(`${stage}:CIV_SELECTION_NOT_VERIFIED:${JSON.stringify({requested,selected,inventory:publicChoiceSnapshot(entries)})}`);
}

async function exactLabelButton(page,label,stage,{timeoutMs=18000,optional=false}={}) {
  const wanted=ready.norm(label), until=Date.now()+timeoutMs;
  while(Date.now()<=until) {
    const all=page.locator('button'); const found=[];
    for(let i=0,n=await all.count();i<n;i++) {
      const b=all.nth(i);
      if(await b.isVisible() && ready.norm(await b.innerText())===wanted) found.push(b);
    }
    if(found.length>1) throw Error(`${stage}:DUPLICATE_LABEL_BUTTON:${label}:${found.length}`);
    if(found.length===1) {
      if(await found[0].isDisabled()) throw Error(`${stage}:DISABLED_LABEL_BUTTON:${label}`);
      return found[0];
    }
    await page.waitForTimeout(100);
  }
  if(optional) return null;
  throw Error(`${stage}:LABEL_BUTTON_NOT_FOUND:${label}`);
}

async function clickOne(page,stage,selector,options) {
  const target=await ready.locateExactlyOne(page,stage,selector,options);
  await target.click();
  return target;
}

async function findPolishRecipient(page) {
  const until=Date.now()+18000;
  let rows=[];
  while(Date.now()<=until) {
    const all=page.locator('.civ-diplo .cd-row'); rows=[];
    for(let i=0,n=await all.count();i<n;i++) {
      const row=all.nth(i); if(!(await row.isVisible())) continue;
      const text=String(await row.innerText()).trim();
      const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
      if(lines.some(line=>ready.norm(line)===ready.norm('RZYMIANIE'))) rows.push({row,text});
    }
    if(rows.length>1) throw Error(`POLISH_RECIPIENT_AMBIGUOUS:${rows.length}`);
    if(rows.length===1) return rows[0];
    await page.waitForTimeout(100);
  }
  throw Error('POLISH_RECIPIENT_NOT_FOUND:RZYMIANIE');
}

async function diagnostics(page,consoleErrors,report) {
  try { report.currentUrl=page.url(); } catch(e) { report.currentUrlError=String(e); }
  try { report.visibleLabels=await page.evaluate(()=>[...document.querySelectorAll('button,[role="button"],a')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden';}).map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim()).filter(Boolean).slice(0,120)); } catch(e) { report.visibleLabelsError=String(e); }
  report.consoleErrors=consoleErrors.slice(-40);
  try { const file=path.join(__dirname,`block-${new Date().toISOString().replace(/[:.]/g,'-')}.png`); await page.screenshot({path:file,fullPage:false,timeout:8000}); const bytes=fs.readFileSync(file); report.screenshot={path:file,bytes:bytes.length,sha256:sha(bytes)}; } catch(e) { report.screenshotError=String(e); }
}

async function hostRun(env=process.env) {
  const report={taskKey:KEY,mode:'authorized-host-public-ui-civilization-defense',status:'BLOCK',chromeLaunched:false,sendClicked:false,inputPins:[],buildPins:[],steps:[],choices:[]};
  let page=null; const consoleErrors=[];
  try {
    report.inputPins=verifyInputs();
    if(env.C22_HOST_FLOCK_HELD!=='1') throw Error('HOST_FLOCK_REQUIRED');
    if(!env.C22_DISPOSABLE_COPY_ID) throw Error('DISPOSABLE_COPY_ID_REQUIRED');
    if(!env.C22_CDP_ENDPOINT) throw Error('C22_CDP_ENDPOINT_REQUIRED');
    report.buildPins=ready.verifyBuild(); report.disposableCopyId=env.C22_DISPOSABLE_COPY_ID;
    const pw=require(env.C22_PLAYWRIGHT_MODULE||'playwright-core');
    const browser=await pw.chromium.connectOverCDP(env.C22_CDP_ENDPOINT,{timeout:15000});
    report.chromeLaunched=true;
    const pages=browser.contexts().flatMap(c=>c.pages());
    if(pages.length) {page=pages[0];page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});page.on('pageerror',e=>consoleErrors.push(`pageerror: ${e.message}`));}
    if(pages.length!==1) throw Error(`PAGE_INVENTORY:${pages.length}`);
    report.initialUrl=page.url();
    const start=await ready.normalizedButton(page,'main-menu-start',s=>s.startsWith('rozpocznijgr'));
    await start.click(); report.steps.push('main-menu-start');
    await clickOne(page,'wizard-configure','.civ-newgame .cta-hero'); report.steps.push('wizard-configure');
    await clickOne(page,'wizard-next-epoch','.civ-newgame .nb.next');
    report.choices.push(await chooseCivilization(page,'GRECY','wizard-first-civilization'));
    await clickOne(page,'wizard-next-settings','.civ-newgame .nb.next');
    const addPlayer=await exactLabelButton(page,'Dodaj drugiego gracza','enable-second-human');
    await addPlayer.click();
    const continueSecond=await exactLabelButton(page,'DALEJ','continue-second-human-setup');
    await continueSecond.click();
    report.choices.push(await chooseCivilization(page,'RZYMIANIE','wizard-second-civilization'));
    await clickOne(page,'second-human-distance-close','button:has-text("BLISKO")');
    await clickOne(page,'wizard-start','.civ-newgame button.nb.next');
    report.steps.push('two-human-game-started');
    await page.waitForTimeout(1200);
    for(let i=0;i<8;i++){const close=await exactLabelButton(page,'ZAMKNIJ','dismiss-public-welcome',{timeoutMs:400,optional:true});if(!close)break;await close.click();}
    await clickOne(page,'diplomacy-toolbar','button[data-act="diplo"]');
    const recipient=await findPolishRecipient(page);
    report.polishRecipient={expected:'RZYMIANIE',visibleText:recipient.text};
    report.status='PASS_CONFIG_AND_POLISH_RECIPIENT';
    report.navigationReference={eventSeq:8816,path:'scratch/G42-TASK04-OP-LOOPBACK-API-INTEGRATION-01/ui14-driver.cjs',bytes:1988,sha256:'9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf'};
    report.reason='GRECY and RZYMIANIE were selected through exact public card labels and verified by the public selected marker; diplomacy recipient matched the Polish label RZYMIANIE. No send action exists in this flow.';
  } catch(e) {
    report.status='BLOCK'; report.reason=String(e.message||e);
    if(page) await diagnostics(page,consoleErrors,report); else report.consoleErrors=consoleErrors;
  }
  report.endedUtc=new Date().toISOString();
  process.stdout.write(JSON.stringify(report,null,2)+'\n');
  if(report.status!=='PASS_CONFIG_AND_POLISH_RECIPIENT') process.exitCode=2;
}

if(require.main===module) {
  if(process.argv.includes('--host-run')) hostRun();
  else if(process.argv.includes('--offline-check')) {
    const inputPins=verifyInputs(); const buildPins=ready.verifyBuild();
    process.stdout.write(JSON.stringify({taskKey:KEY,result:'PASS_OFFLINE_PINS',chromeLaunched:false,productTouched:false,sendClicked:false,navigationReference:{eventSeq:8816,path:'scratch/G42-TASK04-OP-LOOPBACK-API-INTEGRATION-01/ui14-driver.cjs',bytes:1988,sha256:'9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf'},inputPins,buildPins},null,2)+'\n');
  } else {process.stderr.write('Usage: node defense.cjs --offline-check | --host-run\n');process.exitCode=2;}
}

module.exports={CIVS,cardNameFromText,resolveCivilizationChoice,verifyInputs};
