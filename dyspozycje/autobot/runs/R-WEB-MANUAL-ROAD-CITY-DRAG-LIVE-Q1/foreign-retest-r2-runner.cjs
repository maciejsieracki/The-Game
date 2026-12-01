const { chromium } = require('/workspace/The-Game/gra/node_modules/playwright');
const readline = require('readline');
(async () => {
 const browser = await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const context = await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 const page = await context.newPage();
 page.on('console',m=>{if(m.type()==='error') console.log('CONSOLE_ERROR',m.text().slice(0,200));});
 page.on('pageerror',e=>console.log('PAGEERROR',e.message));
 await page.goto('http://127.0.0.1:18765/Gra-ROBOCZA.html?skipMenuRedirect=1&civTest=1&civSeed=4242',{waitUntil:'load',timeout:180000});
 await page.waitForFunction(()=>!!window.__cityStateStartUnitsTestDebug,null,{timeout:120000});
 await page.evaluate(()=>window.__cityStateStartUnitsTestDebug.startNewGame('normal',6,'normal'));
 await page.waitForTimeout(60000);
 await page.evaluate(()=>window.__cityStateStartUnitsTestDebug.foundPlayerStartCity());
 await page.waitForTimeout(1000);
 await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='ZAMKNIJ'); if(b)b.click();});
 await page.evaluate(()=>window.__hotSeatTestDebug.setOwnerPracaPoolForTest(0,120)); await page.evaluate(()=>window.__hotSeatTestDebug.refreshHudForTest()); await page.waitForTimeout(1000); await page.mouse.click(48,386); await page.waitForTimeout(500); await page.mouse.click(1210,685); await page.waitForTimeout(500);
 console.log('PRE',JSON.stringify(await page.evaluate(()=>({state:window.__civTest.state(), cities:window.__cityStateStartUnitsTestDebug.dumpState().cities, work:window.__civTest.state().praca, hud:window.__hotSeatTestDebug.hudPracaSnapshotForTest(0)}))));
 await page.screenshot({path:'/dev/shm/road-foreign-retest-valid-open.png'});
 console.log('SCREEN_READY');
 const attempts=[[720,475,1040,670],[675,457,1036,670]];
 for (let i=0;i<attempts.length;i++) {
   const [x1,y1,x2,y2]=attempts[i];
   const pre=await page.evaluate(()=>({runtime:window.__civTest.state(),hud:window.__hotSeatTestDebug.hudPracaSnapshotForTest(0),ostia:window.__civTest.state().cities.find(c=>c.name==='Ostia')}));
   await page.mouse.move(x1,y1); await page.mouse.down({button:'left'}); await page.mouse.move(x2,y2,{steps:10});
   await page.screenshot({path:`/dev/shm/road-foreign-retest-valid-${i+1}-preview.png`});
   const during=await page.evaluate(()=>({runtime:window.__civTest.state(),hud:window.__hotSeatTestDebug.hudPracaSnapshotForTest(0),body:document.body.innerText.slice(-2500)}));
   await page.mouse.up({button:'left'}); await page.waitForTimeout(1000);
   const post=await page.evaluate(()=>({runtime:window.__civTest.state(),hud:window.__hotSeatTestDebug.hudPracaSnapshotForTest(0),ostia:window.__civTest.state().cities.find(c=>c.name==='Ostia'),body:document.body.innerText.slice(-2500)}));
   await page.screenshot({path:`/dev/shm/road-foreign-retest-valid-${i+1}-post.png`});
   console.log('ATTEMPT',i+1,JSON.stringify({coords:attempts[i],pre,during,post}));
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
