const fs=require('fs'),http=require('http'),crypto=require('crypto'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('playwright');
// Usage: R3_BUNDLE=/abs/dist/index.html R3_SHA256=... R3_T3=/abs/authentic-T3.json \
  // CHROMIUM=/abs/chrome node tools/unit-info-card-army-touch-return-test.cjs
// No end turn; profile uses a byte-identical private copy of the authentic native save.
const {tmpdir}=require('node:os');
for (const name of ['R3_BUNDLE','R3_SHA256','R3_T3','CHROMIUM']) assert.ok(process.env[name],name);
const base=fs.mkdtempSync(path.join(tmpdir(),'civ-warrior-regression-'));
const bundle=process.env.R3_BUNDLE;
const source=path.dirname(bundle);
const html=fs.readFileSync(bundle);const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(sha(html),process.env.R3_SHA256);
const pre=fs.readFileSync(process.env.R3_T3);assert.equal(sha(pre),'6db5e12460c7826cd304d21016541c0289fbca059c212751158ab87f6ba76add');
const save=JSON.parse(pre);assert.equal(save.tura,3);assert.equal(save.seed,553550);
const server=http.createServer((req,res)=>{
 if(req.url==='/'){res.writeHead(200,{'content-type':'text/html','x-artifact-sha':sha(html)});res.end(html);return;}
 const audio=/^\/audio-pack-[123]\.js$/.test(req.url) ? path.join(source,req.url.slice(1)) : null;
 if(audio && fs.existsSync(audio)){res.writeHead(200,{'content-type':'text/javascript'});fs.createReadStream(audio).pipe(res);return;}
 res.statusCode=404;res.end();
});
(async()=>{let ctx;try{
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
ctx=await chromium.launchPersistentContext(path.join(base,'profile'),{executablePath:process.env.CHROMIUM,chromiumSandbox:true,headless:true,viewport:{width:1280,height:800},hasTouch:true,isMobile:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const page=ctx.pages()[0],errors=[];page.on('pageerror',e=>errors.push(e.message));assert.equal((await page.goto(url,{waitUntil:'domcontentloaded'})).headers()['x-artifact-sha'],sha(html));
console.log('START Chromium at 360x480; exact baseline loaded',base);
const load=await page.evaluate(raw=>new Promise((yes,no)=>{const q=indexedDB.open('thegame-saves',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('kv'))q.result.createObjectStore('kv')};q.onerror=()=>no(q.error);q.onsuccess=()=>{const t=q.result.transaction('kv','readwrite'),s=t.objectStore('kv');s.put(raw,'thegame.save.WarriorBaseline');const g=s.get('thegame.save.WarriorBaseline');t.oncomplete=()=>{yes(g.result);q.result.close()};t.onerror=()=>no(t.error)}}),pre.toString('utf8'));assert.equal(sha(load),sha(pre));
await page.reload({waitUntil:'domcontentloaded'});await page.getByRole('button',{name:/^Kontynuuj$/i}).filter({visible:true}).last().tap({timeout:18000});
const turn=()=>page.waitForFunction(()=>document.body.innerText.includes('TURA 3 ·')&&!document.body.innerText.includes('Wczytywanie zapisu'),null,{timeout:35000});await turn();
const army=page.locator('button[title="Wojsko"]:visible').first();await army.tap({timeout:7000});
await page.locator('.sl-item:visible').first().press('Enter',{timeout:7000}); await page.waitForTimeout(600); console.log('STATE', (await page.locator('body').innerText()).split('\n').filter(x=>/Rozdziel|Zwiadowca|Armia|Wojownik/.test(x)).slice(-20));
console.log('STACK',JSON.stringify(await page.locator('button[data-act="split"]:visible').evaluateAll(es=>es.map(e=>[e.textContent,e.title,e.disabled]))));
const split=page.locator('button[data-act="split"]:visible').first();await split.tap({timeout:6500});
const panel=page.getByRole('dialog',{name:'Rozdziel armię'});
const units=save.units.filter(u=>u.ownerId===0);for(const u of units){const input=panel.locator('input[data-uid='+JSON.stringify(u.id)+']');console.log('DEFAULT',u.typeId,await input.isChecked());const wanted=u.typeId==='Wojownik';if((await input.isChecked())!==wanted){await panel.locator('[data-chip-type='+JSON.stringify(u.typeId)+']').tap({timeout:6500});}} console.log('SPLIT_STATUS', await panel.locator('[data-status]').innerText());
const dest=panel.locator('button.civ-asp-cell[data-dq]:enabled:not(.center):visible').first();
const coords=await dest.evaluate(e=>[Number(e.dataset.dq),Number(e.dataset.dr),e.getAttribute('aria-label')]);
await dest.tap({timeout:6500});await panel.locator('[data-go]').tap({timeout:6500});await panel.waitFor({state:'hidden',timeout:6500});
await page.setViewportSize({width:360,height:480}); const item=page.getByRole('button',{name:/Otwórz kartę jednostki Wojownik$/i}).filter({visible:true}).first();
if(!await item.isVisible() && !await page.locator('.sl-item:visible').count())await army.tap({timeout:7000});
await item.tap({timeout:9000});await turn();
const card=page.locator('.entity-card[data-entity-kind="unit"][data-entity-id="wojownik"]:visible');await card.waitFor({timeout:6500});
const box=page.locator('.unit-info-card-dialog:visible');const metrics=()=>box.evaluate(e=>{const r=e.getBoundingClientRect();return{title:e.querySelector('h2')?.textContent,scroll:e.scrollTop,max:e.scrollHeight-e.clientHeight,overflow:e.scrollWidth-e.clientWidth,box:[r.left,r.top,r.right,r.bottom],preview:!!e.querySelector('canvas.unit-mini-canvas,.unit-mini-fallback'),rasterCount:e.querySelectorAll('.entity-card-diorama img').length}});
const focus=()=>page.evaluate(()=>document.activeElement?.getAttribute('aria-label'));
const triggerLabel='Otwórz kartę jednostki Wojownik';
const close=card.locator('xpath=..').getByRole('button',{name:'Zamknij kartę jednostki'});
const opened=await item.isVisible();assert.ok(opened);
assert.equal(await focus(),'Zamknij kartę jednostki');
const dialog = card.locator('xpath=..');
const tabs = await dialog.evaluate(windowEl => Array.from(windowEl.querySelectorAll(
 'button, a[href], input, select, textarea, summary, [tabindex], [contenteditable="true"]',
)).filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]')
 && el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible').length);
const tabIndexInside = () => dialog.evaluate(windowEl => Array.from(windowEl.querySelectorAll(
 'button, a[href], input, select, textarea, summary, [tabindex], [contenteditable="true"]',
)).filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]')
 && el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible').indexOf(document.activeElement));
assert.ok(tabs > 1, 'fixture must contain interior card controls as well as sticky close');
assert.equal(await tabIndexInside(), 0);
await page.keyboard.press('Shift+Tab');
assert.equal(await tabIndexInside(), tabs-1, 'Shift+Tab must loop to the last card control');
await page.keyboard.press('Tab');
assert.equal(await tabIndexInside(), 0, 'Tab on the last card control must loop to sticky close');
for(let i=1;i<tabs;i++){
 await page.keyboard.press('Tab');
 assert.equal(await tabIndexInside(), i, 'normal Tab must visit interior controls in DOM order');
}
await page.keyboard.press('Tab');
assert.equal(await tabIndexInside(), 0);
const keyboardLoop={count:tabs,forward:true,backward:true,interior:true};
// The native interior Tab traversal can scroll; restart touch measurements from the header.
await dialog.evaluate(e=>{e.scrollTop=0;});
const boxRect=await box.boundingBox();
assert.deepEqual(await page.evaluate(()=>[innerWidth,innerHeight]),[360,480]);
const swipe=async()=>{
 const cdp=await ctx.newCDPSession(page);
 const x=Math.round(boxRect.x+boxRect.width/2),y=Math.round(boxRect.y+boxRect.height*.80);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 for(let i=1;i<=5;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-25*i}]});await page.waitForTimeout(22);}
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await cdp.detach(); await page.waitForTimeout(220);
};
const initial=await metrics();
await swipe();
const scrolled=await metrics();const afterSwipe=await item.isVisible();
assert.equal(scrolled.title,'Wojownik');assert.equal(scrolled.overflow,0);
assert.ok(scrolled.scroll>initial.scroll);assert.equal(scrolled.rasterCount,0);
assert.ok(afterSwipe,'touch scroll must keep the original Army list open');
const closeVisible=await close.evaluate(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.height>=40&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});
assert.ok(closeVisible,'close remains reachable after swipe');
await page.screenshot({path:path.join(base,'warrior-scrolled.png')});
await close.tap({timeout:6500});await card.waitFor({state:'hidden',timeout:5500});
assert.ok(await item.isVisible());assert.equal(await focus(),triggerLabel);
await item.tap();await card.waitFor();await swipe();
assert.ok(await item.isVisible());await page.keyboard.press('Escape');
await card.waitFor({state:'hidden',timeout:5500});assert.ok(await item.isVisible());assert.equal(await focus(),triggerLabel);
await page.screenshot({path:path.join(base,'warrior-return.png')});
await item.tap();await card.waitFor();await page.touchscreen.tap(4,4);
await card.waitFor({state:'hidden',timeout:5500});assert.ok(await item.isVisible(),'backdrop closes the modal, not the underlying list');assert.equal(await focus(),triggerLabel);
// With the unit modal closed, a normal outside pointer must still dismiss the Army list.
await page.touchscreen.tap(4,4);await item.waitFor({state:'hidden',timeout:5500});
await turn();assert.deepEqual(errors,[]);
const out={base,coords,initial,scrolled,closeVisible,afterSwipe,errors,turn:3,build:sha(html),save:sha(pre),keyboardLoop,closeMethods:['sticky button','Escape','backdrop'],outsideDismiss:true};
fs.writeFileSync(path.join(base,'result.json'),JSON.stringify(out,null,2));console.log('PASS',JSON.stringify(out));
}finally{await ctx?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
