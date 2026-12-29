'use strict';

// Host-ready public UI flow. This file is intentionally not invoked by this
// child; --host-run requires the authorized host's existing flock and CDP.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KEY = 'C22/MIG15/TASK02/G42/OP/HOTSEAT-READY-UI/01';
const BUILD = path.resolve(__dirname, '../host-task14-cfbe3ae0-02');
const PINS = [
  ['index.html',21656369,'6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  ['audio-pack-1.js',39803262,'98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
  ['audio-pack-2.js',39999512,'9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
  ['audio-pack-3.js',11556324,'68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
];

const digest = data => crypto.createHash('sha256').update(data).digest('hex');
const norm = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');

function verifyBuild(dir=process.env.C22_BUILD_DIR || BUILD) {
  return PINS.map(([name,bytes,sha256]) => {
    const data=fs.readFileSync(path.join(dir,name));
    if(data.length!==bytes || digest(data)!==sha256) throw Error(`BUILD_PIN_MISMATCH:${name}`);
    return {name,bytes,sha256};
  });
}

function unavailable(stage,selector,count,visible,enabled,reason) {
  return {stage,selector,count,visible,enabled,reason:reason || (count!==1?'expected exactly one match':!visible?'not visible':'disabled')};
}

async function locateExactlyOne(page,stage,selector,{timeoutMs=18000,enabled=true}={}) {
  const until=Date.now()+timeoutMs;
  let count=0;
  while(Date.now()<=until) {
    const loc=page.locator(`${selector}:visible`);
    count=await loc.count();
    if(count>1) throw Object.assign(Error(`FIRST_UNAVAILABLE:${JSON.stringify(unavailable(stage,selector,count,true,false))}`),{missing:unavailable(stage,selector,count,true,false)});
    if(count===1) {
      const visible=await loc.isVisible();
      const active=visible && (!enabled || !(await loc.isDisabled()));
      if(visible && active) return loc;
      if(!visible || (enabled && !active)) throw Object.assign(Error(`FIRST_UNAVAILABLE:${JSON.stringify(unavailable(stage,selector,count,visible,active))}`),{missing:unavailable(stage,selector,count,visible,active)});
    }
    await page.waitForTimeout(100);
  }
  const miss=unavailable(stage,selector,count,false,false,'bounded wait expired');
  throw Object.assign(Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`),{missing:miss});
}

async function normalizedButton(page,stage,predicate,{timeoutMs=18000}={}) {
  const until=Date.now()+timeoutMs;
  let candidates=[];
  while(Date.now()<=until) {
    const all=page.locator('button');
    candidates=[];
    for(let i=0,n=await all.count();i<n;i++) {
      const b=all.nth(i);
      if(!(await b.isVisible())) continue;
      const label=String(await b.innerText()).trim();
      if(predicate(norm(label))) candidates.push({b,label});
    }
    if(candidates.length>1) {
      const miss=unavailable(stage,'visible button label predicate',candidates.length,true,false,'ambiguous visible label');
      throw Object.assign(Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`),{missing:miss});
    }
    if(candidates.length===1) {
      if(await candidates[0].b.isDisabled()) {
        const miss=unavailable(stage,`button:${candidates[0].label}`,1,true,false,'disabled');
        throw Object.assign(Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`),{missing:miss});
      }
      return candidates[0].b;
    }
    await page.waitForTimeout(100);
  }
  const miss=unavailable(stage,'visible button label predicate',0,false,false,'bounded wait expired');
  throw Object.assign(Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`),{missing:miss});
}

async function click(page,stage,selector,options) {
  const control=await locateExactlyOne(page,stage,selector,options);
  await control.click();
  return control;
}

async function exactTextButton(page,stage,label,{timeoutMs=1800,required=false}={}) {
  const key=norm(label), until=Date.now()+timeoutMs;
  while(Date.now()<=until) {
    const all=page.locator('button'); let found=[];
    for(let i=0,n=await all.count();i<n;i++) {
      const b=all.nth(i); if(await b.isVisible() && norm(await b.innerText())===key) found.push(b);
    }
    if(found.length>1) { const miss=unavailable(stage,`button text ${label}`,found.length,true,false,'ambiguous exact text'); throw Object.assign(Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`),{missing:miss}); }
    if(found.length===1) { if(await found[0].isDisabled()) { const miss=unavailable(stage,`button text ${label}`,1,true,false,'disabled'); throw Object.assign(Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`),{missing:miss}); } return found[0]; }
    await page.waitForTimeout(100);
  }
  if(!required) return null;
  const miss=unavailable(stage,`button text ${label}`,0,false,false,'bounded wait expired');
  throw Object.assign(Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`),{missing:miss});
}

async function publicDiagnostics(page,consoleErrors,report) {
  try { report.currentUrl=page.url(); } catch(e) { report.currentUrlError=String(e); }
  try {
    report.visibleLabels=await page.evaluate(() => [...document.querySelectorAll('button,[role="button"],a')]
      .filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';})
      .map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim()).filter(Boolean).slice(0,120));
  } catch(e) { report.visibleLabelsError=String(e); }
  report.consoleErrors=consoleErrors.slice(-40);
  try {
    const filename=`block-${new Date().toISOString().replace(/[:.]/g,'-')}.png`;
    const target=path.join(__dirname,filename);
    await page.screenshot({path:target,fullPage:false,timeout:8000});
    const bytes=fs.readFileSync(target);
    report.screenshot={path:target,bytes:bytes.length,sha256:digest(bytes)};
  } catch(e) { report.screenshotError=String(e); }
}

async function hostRun(env=process.env) {
  const report={taskKey:KEY,mode:'authorized-host-public-ui',status:'BLOCK',chromeLaunched:false,sendClicked:false,steps:[],buildPins:[]};
  let page=null; const consoleErrors=[];
  try {
    if(env.C22_HOST_FLOCK_HELD!=='1') throw Error('HOST_FLOCK_REQUIRED');
    if(!env.C22_DISPOSABLE_COPY_ID) throw Error('DISPOSABLE_COPY_ID_REQUIRED');
    if(!env.C22_CDP_ENDPOINT) throw Error('C22_CDP_ENDPOINT_REQUIRED');
    const secondName=env.C22_SECOND_PLAYER_NAME || 'Romans';
    const gold=Number(env.C22_GOLD_AMOUNT || '10');
    if(!Number.isSafeInteger(gold)||gold<1) throw Error('GOLD_AMOUNT_INVALID');
    report.buildPins=verifyBuild(); report.disposableCopyId=env.C22_DISPOSABLE_COPY_ID; report.secondPlayerName=secondName; report.goldAmount=gold;
    const pw=require(env.C22_PLAYWRIGHT_MODULE || 'playwright-core');
    const browser=await pw.chromium.connectOverCDP(env.C22_CDP_ENDPOINT,{timeout:15000});
    report.chromeLaunched=true;
    const pages=browser.contexts().flatMap(c=>c.pages());
    if(pages.length) {
      page=pages[0];
      page.on('console',m=>{if(m.type()==='error') consoleErrors.push(m.text());});
      page.on('pageerror',e=>consoleErrors.push(`pageerror: ${e.message}`));
    }
    if(pages.length!==1) throw Error(`PAGE_INVENTORY:${pages.length}`);
    report.initialUrl=page.url();

    // Text is normalized before matching so the menu control survives UTF-8/locale mojibake.
    const start=await normalizedButton(page,'main-menu-start',s=>s.startsWith('rozpocznijgr'));
    await start.click(); report.steps.push('main-menu-start');
    await click(page,'wizard-configure','.civ-newgame .cta-hero'); report.steps.push('wizard-configure');
    await click(page,'wizard-next-epoch','.civ-newgame .nb.next');
    await click(page,'wizard-first-civilization','.civ-newgame .civ-grid .card:not(.disabled)');
    await click(page,'wizard-next-settings','.civ-newgame .nb.next');
    // Use exact normalized text; never click a generic button to discover this step.
    const addSecond=await exactTextButton(page,'enable-second-human','Dodaj drugiego gracza',{timeoutMs:18000,required:true});
    await addSecond.click();
    await click(page,'select-second-human-civilization','.civ-newgame .civ-grid .card:not(.disabled)');
    await click(page,'second-human-distance-close','button:has-text("BLISKO")');
    await click(page,'wizard-start','.civ-newgame button.nb.next');
    report.steps.push('two-human-game-started');
    await page.waitForTimeout(1200);
    for(let i=0;i<8;i++) { const close=await exactTextButton(page,'dismiss-public-welcome','ZAMKNIJ',{timeoutMs:350,required:false}); if(!close) break; await close.click(); }
    await click(page,'diplomacy-toolbar','button[data-act="diplo"]');
    const rows=page.locator('.civ-diplo .cd-row');
    const until=Date.now()+18000; let target=null;
    while(Date.now()<=until) {
      target=null; let matches=0;
      for(let i=0,n=await rows.count();i<n;i++) { const row=rows.nth(i); if(await row.isVisible() && (await row.innerText()).includes(secondName)) {matches++;target=row;} }
      if(matches>1) { const miss=unavailable('select-second-player','.civ-diplo .cd-row',matches,true,false,'duplicate target rows'); throw Object.assign(Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`),{missing:miss}); }
      if(matches===1) break;
      target=null; await page.waitForTimeout(100);
    }
    if(!target) {const miss=unavailable('select-second-player',`.civ-diplo .cd-row matching ${secondName}`,0,false,false,'bounded wait expired');throw Object.assign(Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`),{missing:miss});}
    const audience=target.locator('button[data-act="audience"]');
    const audienceCount=await audience.count();
    if(audienceCount!==1 || !(await audience.isVisible()) || await audience.isDisabled()) {const miss=unavailable('open-second-player-audience','.civ-diplo .cd-row button[data-act="audience"]',audienceCount,audienceCount===1&&await audience.isVisible(),audienceCount===1&&!(await audience.isDisabled()));throw Object.assign(Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`),{missing:miss});}
    await audience.click();
    await click(page,'gold-offer-action','button[data-aid="8"]');
    const amount=await locateExactlyOne(page,'gold-offer-amount','.civ-diplo-basket input[type="number"][data-side="give"]');
    await amount.fill(String(gold));
    const basket=await locateExactlyOne(page,'gold-offer-basket','.civ-diplo-basket');
    const basketText=String(await basket.innerText()).trim();
    if(!basketText.includes(String(gold))) throw Error('GOLD_AMOUNT_NOT_SHOWN_IN_PUBLIC_BASKET');
    const send=await locateExactlyOne(page,'pre-send-control','.civ-diplo-basket .cdb-submit',{enabled:false});
    report.status='PRE_SEND_READY';
    report.steps.push('gold-amount-visible','send-control-identified');
    report.preSend={recipientText:String(await target.innerText()).trim(),goldAmount:gold,basketText:basketText.slice(0,1200),sendControlText:String(await send.innerText()).trim(),sendControlEnabled:!(await send.isDisabled())};
    report.reason='Stopped at exact pre-send state. The send/commit control was inspected and never clicked.';
  } catch(e) {
    report.status='BLOCK'; report.reason=String(e.message||e);
    if(e.missing) report.firstUnavailableControl=e.missing;
    if(page) await publicDiagnostics(page,consoleErrors,report);
    else report.consoleErrors=consoleErrors;
  }
  report.endedUtc=new Date().toISOString();
  process.stdout.write(JSON.stringify(report,null,2)+'\n');
  if(report.status!=='PRE_SEND_READY') process.exitCode=2;
}

if(require.main===module) {
  if(process.argv.includes('--host-run')) hostRun();
  else if(process.argv.includes('--offline-check')) {
    const pins=verifyBuild();
    process.stdout.write(JSON.stringify({taskKey:KEY,result:'PASS_OFFLINE',chromeLaunched:false,sendClicked:false,buildPins:pins,diagnostic:'no host/browser was contacted'},null,2)+'\n');
  } else { process.stderr.write('Usage: node entry.cjs --offline-check | --host-run\n'); process.exitCode=2; }
}

module.exports={exactTextButton,locateExactlyOne,norm,normalizedButton,unavailable,verifyBuild};
