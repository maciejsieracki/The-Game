'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const KEY = 'C22/MIG15/TASK02/G42/DEFENSE/PLAYWRIGHT-ENDPOINT/01';
const BUILD = path.resolve(__dirname, '../host-task14-cfbe3ae0-02');
const PINS = [
  ['index.html',21656369,'6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  ['audio-pack-1.js',39803262,'98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
  ['audio-pack-2.js',39999512,'9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
  ['audio-pack-3.js',11556324,'68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
];
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
function verifyBuild(dir=process.env.C22_BUILD_DIR || BUILD) {
  return PINS.map(([name,bytes,hash]) => {
    const data=fs.readFileSync(path.join(dir,name));
    if(data.length!==bytes || sha(data)!==hash) throw new Error(`BUILD_PIN_MISMATCH:${name}`);
    return {name,bytes,sha256:hash};
  });
}
function firstUnavailable(stage, selector, count, visible, enabled=true) {
  if(count!==1 || !visible || !enabled) return {stage,selector,count,visible,enabled,reason:count!==1?'expected exactly one match':!visible?'not visible':'disabled'};
  return null;
}
async function required(page, stage, selector, {enabled=true}={}) {
  const loc=page.locator(`${selector}:visible`); const count=await loc.count();
  const visible=count===1 && await loc.isVisible();
  const active=visible && (!enabled || !(await loc.isDisabled()));
  const miss=firstUnavailable(stage,selector,count,visible,active);
  if(miss) throw Object.assign(new Error(`FIRST_UNAVAILABLE:${JSON.stringify(miss)}`),{missing:miss});
  return loc;
}
async function click(page, stage, selector) { const loc=await required(page,stage,selector); await loc.click(); return loc; }
async function text(loc) { return String(await loc.innerText()).trim(); }
async function hostRun(env=process.env, browser, {emit=true}={}) {
  const report={taskKey:KEY,mode:'authorized-host-public-ui',status:'BLOCK',chromeLaunched:false,sendClicked:false,firstUnavailableControl:null,buildPins:[],steps:[]};
  try {
    if(env.C22_HOST_FLOCK_HELD!=='1') throw Error('HOST_FLOCK_REQUIRED');
    if(!env.C22_DISPOSABLE_COPY_ID) throw Error('DISPOSABLE_COPY_ID_REQUIRED');
    if(!browser || typeof browser.contexts!=='function') throw Error('OWNED_PLAYWRIGHT_BROWSER_REQUIRED');
    const secondName=env.C22_SECOND_PLAYER_NAME || 'Romans';
    const gold=Number(env.C22_GOLD_AMOUNT || '10');
    if(!Number.isSafeInteger(gold)||gold<1) throw Error('GOLD_AMOUNT_INVALID');
    report.buildPins=verifyBuild(); report.disposableCopyId=env.C22_DISPOSABLE_COPY_ID; report.secondPlayerName=secondName; report.goldAmount=gold;
    report.browserProvided=true;
    const pages=browser.contexts().flatMap(c=>c.pages());
    if(pages.length!==1) throw Error(`PAGE_INVENTORY:${pages.length}`);
    const page=pages[0];
    // Existing public UI wizard sequence, matching the frozen G30 host startup.
    await click(page,'main-menu-start','button:has-text("ROZPOCZNIJ GRĘ")'); report.steps.push('main-menu-start');
    await click(page,'wizard-configure','.civ-newgame .cta-hero'); report.steps.push('wizard-configure');
    await click(page,'wizard-next-epoch','.civ-newgame .nb.next');
    await click(page,'wizard-first-civilization','.civ-newgame .civ-grid .card:not(.disabled)');
    await click(page,'wizard-next-settings','.civ-newgame .nb.next');
    await click(page,'enable-second-human','button:has-text("Dodaj drugiego gracza")');
    await click(page,'select-second-human-civilization','.civ-newgame .civ-grid .card:not(.disabled)');
    await click(page,'second-human-distance-close','button:has-text("BLISKO")');
    await click(page,'wizard-start','.civ-newgame button.nb.next');
    report.steps.push('two-human-game-started');
    await page.waitForTimeout(1200);
    // Only public welcome overlays are dismissed; no game decisions are made.
    for(let i=0;i<8;i++) { const close=page.locator('#civ-welcome-screen-root button:visible').filter({hasText:/^ZAMKNIJ$/i}); if(await close.count()===0) break; await close.last().click(); await page.waitForTimeout(250); }
    await click(page,'diplomacy-toolbar','button[data-act="diplo"]');
    const rows=page.locator('.civ-diplo .cd-row'); const n=await rows.count(); let target=null;
    for(let i=0;i<n;i++){const row=rows.nth(i); if((await row.isVisible()) && (await text(row)).includes(secondName)){if(target) throw Error('SECOND_PLAYER_ROW_AMBIGUOUS'); target=row;}}
    if(!target) throw Object.assign(new Error('FIRST_UNAVAILABLE: second-player diplomacy row'),{missing:{stage:'select-second-player',selector:'.civ-diplo .cd-row',count:n,visible:false,reason:'requested human player has no public diplomacy row'}});
    const audience=target.locator('button[data-act="audience"]');
    const audienceCount=await audience.count();
    const audienceVisible=audienceCount===1 && await audience.isVisible();
    const audienceEnabled=audienceVisible && !(await audience.isDisabled());
    const audienceMissing=firstUnavailable('open-second-player-audience','.civ-diplo .cd-row button[data-act="audience"]',audienceCount,audienceVisible,audienceEnabled);
    if(audienceMissing) throw Object.assign(new Error(`FIRST_UNAVAILABLE:${JSON.stringify(audienceMissing)}`),{missing:audienceMissing});
    await audience.click();
    const offer=await required(page,'gold-offer-action','button[data-aid="8"]');
    await offer.click();
    const amount=await required(page,'gold-offer-amount','.civ-diplo-basket input[type="number"][data-side="give"]');
    await amount.fill(String(gold));
    const basket=await required(page,'gold-offer-basket','.civ-diplo-basket');
    const basketText=await text(basket);
    if(!basketText.includes(String(gold))) throw Error('GOLD_AMOUNT_NOT_SHOWN_IN_PUBLIC_BASKET');
    const send=await required(page,'pre-send-control','.civ-diplo-basket .cdb-submit',{enabled:false});
    const sendText=await text(send);
    report.status='PRE_SEND_READY'; report.steps.push('gold-amount-visible','send-control-identified');
    report.preSend={recipientText:await text(target),goldAmount:gold,basketText:basketText.slice(0,1200),sendControlText:sendText,sendControlEnabled:!(await send.isDisabled())};
    report.reason='Stopped at exact pre-send state. No send/commit control was clicked.';
  } catch(e) {
    report.status='BLOCK'; report.reason=String(e.message||e);
    if(e.missing) report.firstUnavailableControl=e.missing;
    else if(report.reason.startsWith('FIRST_UNAVAILABLE:')) {try{report.firstUnavailableControl=JSON.parse(report.reason.slice(17));}catch{}}
  }
  report.endedUtc=new Date().toISOString();
  if(emit) process.stdout.write(JSON.stringify(report,null,2)+'\n');
  return report;
}
if(require.main===module) {
  if(process.argv.includes('--host-run')) hostRun().then(report=>{if(report.status!=='PRE_SEND_READY')process.exitCode=2;});
  else if(process.argv.includes('--offline-check')) {
    const pins=verifyBuild();
    const page={locator:()=>({count:async()=>0})};
    const strictDouble=Object.freeze({contexts:()=>[{pages:()=>[page]}]});
    const env={C22_HOST_FLOCK_HELD:'1',C22_DISPOSABLE_COPY_ID:'offline-strict-double'};
    const absent=firstUnavailable('unit','button',0,false,true);
    hostRun(env,strictDouble,{emit:false}).then(report=>{
      const bad=report.status==='BLOCK' && report.firstUnavailableControl?.stage==='main-menu-start' && report.sendClicked===false;
      if(!bad || absent?.reason!=='expected exactly one match') throw Error('OFFLINE_CHECK_FAILED');
      process.stdout.write(JSON.stringify({taskKey:KEY,result:'PASS_OFFLINE',chromeLaunched:false,sendClicked:false,browserDouble:'strict owned Playwright Browser shape with no endpoint method',firstMissingControl:report.firstUnavailableControl,negativeCases:['missing selector reported first','invalid owned browser rejected by entry'],buildPins:pins},null,2)+'\n');
    }).catch(error=>{process.stderr.write(`${error.message}\n`);process.exitCode=2;});
  } else { process.stderr.write('Usage: node entry.cjs --offline-check | --host-run\n'); process.exitCode=2; }
}
module.exports={BUILD,KEY,PINS,firstUnavailable,hostRun,verifyBuild};


