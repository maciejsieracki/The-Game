// Porównanie map-drag.json z web w Chromium: prawdziwa kamera mapy (gra/src/render/camera.ts z pinu 07d2fbd72), zdarzenia
// myszy z przeglądarki (CDP). Nakładka bitwy ma układ z battleScene.ts:2815-2826: div `fixed`, `inset: 0`, w nim canvas.
// Sama bitwa jest tu tylko nakładką: jej słuchacze (battleScene.ts:12165-12384) nie wołają preventDefault dla PPM/LPM w walce.
// Uruchomienie z katalogu src-tauri/frontend-v2: node <ten plik> ../src/gpu3d/testdata/map-drag.json
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve('node_modules/esbuild'));
const camera = execFileSync('git', ['show', '07d2fbd72:gra/src/render/camera.ts'], { encoding: 'utf8' });
const { code } = esbuild.transformSync(camera, { loader: 'ts', format: 'cjs' });
const page = `
class Vector3 { constructor(x=0,y=0,z=0){this.set(x,y,z)} set(x,y,z){this.x=x;this.y=y;this.z=z;return this}
  subVectors(a,b){return this.set(a.x-b.x,a.y-b.y,a.z-b.z)} length(){return Math.hypot(this.x,this.y,this.z)} }
const STUB={Vector3,MathUtils:{degToRad:d=>d*Math.PI/180,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))}};
const module={exports:{}},exports=module.exports;
((require)=>{${code}
})(()=>STUB);
const map=document.getElementById('map');
const cam=new module.exports.CameraController({position:new Vector3(0,30,0),lookAt(){}},map,{x:0,z:0},{minDist:8/3,maxDist:320,keyPanSpeed:0.3});
cam.focusAt(0,0,30);
let overlay=null, seen=[];
for (const t of ['mousedown','mousemove','mouseup']) window.addEventListener(t,e=>seen.push([t,e.isTrusted]),true);
window.T={ battle(on){ if(on){ overlay=document.createElement('div'); overlay.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.88)';
    const c=document.createElement('canvas'); c.style.cssText='width:100%;height:100%;display:block'; overlay.appendChild(c); document.body.appendChild(overlay);} else { overlay.remove(); overlay=null; } },
  frame(){ if(!overlay) cam.update(); }, look(){ const f=cam.getFocusState(), s=seen; seen=[]; return {at:[f.x,f.z,f.dist],seen:s}; } };`;
const NAMES = ['left', 'middle', 'right'];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  console.log('Chromium', b.version());
  let n = 0, bad = 0, trusted = 0, skipped = 0;
  for (const c of JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))) {
    if (c.steps.some((s) => s.event === 'pointercancel')) { skipped += 1; continue; } // różnica portu
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: c.dpr });
    const p = await ctx.newPage(); p.on('pageerror', (e) => { bad += 1; console.log('PAGEERROR', e.message); });
    await p.setContent('<body style="margin:0;overflow:hidden"><canvas id="map" style="width:100vw;height:100vh;display:block"></canvas></body>');
    await p.evaluate((src) => (0, eval)(`(() => {${src}})()`), page);
    const cdp = await ctx.newCDPSession(p);
    let held = 0;
    const mouse = (type, d, button, more = {}) => cdp.send('Input.dispatchMouseEvent', { type, x: d.clientX, y: d.clientY, button, buttons: held, clickCount: type === 'mouseMoved' ? 0 : 1, pointerType: 'mouse', ...more });
    for (const [i, s] of c.steps.entries()) {
      const d = s.dom;
      if (s.event === 'pointerdown') { held |= [1, 4, 2][d.button]; await mouse('mousePressed', d, NAMES[d.button]); }
      else if (s.event === 'pointerup') { held &= ~[1, 4, 2][d.button]; await mouse('mouseReleased', d, NAMES[d.button]); }
      else if (s.event === 'pointermove') await mouse('mouseMoved', d, held & 1 ? 'left' : held & 2 ? 'right' : held & 4 ? 'middle' : 'none');
      else if (s.event === 'wheel') await mouse('mouseWheel', d, 'none', { deltaX: 0, deltaY: d.deltaY * c.dpr });
      else if (s.event.startsWith('key')) await cdp.send('Input.dispatchKeyEvent', { type: s.event === 'keydown' ? 'rawKeyDown' : 'keyUp', key: d.key, code: d.code });
      else if (s.event === 'blur') await p.evaluate(() => window.dispatchEvent(new Event('blur')));
      else if (s.event === 'pointerleave') await p.evaluate(() => document.dispatchEvent(new MouseEvent('mouseleave')));
      else if (s.event === 'battle') await p.evaluate((on) => T.battle(on), s.battle);
      else if (s.event === 'frame') await p.evaluate(() => T.frame());
      const { at, seen } = await p.evaluate(() => T.look()); n += 1;
      const want = { pointerdown: 'mousedown', pointermove: 'mousemove', pointerup: 'mouseup' }[s.event];
      if (want) { if (seen.some(([t, ok]) => t === want && ok)) trusted += 1; else { bad += 1; console.log('EVENT', c.name, c.dpr, i, s.event, JSON.stringify(seen)); } }
      if (!(Math.max(...at.map((v, k) => Math.abs(v - s.map[k]))) < 1e-9)) { bad += 1; console.log('DIFF', c.name, c.dpr, i, s.event, 'web', at, 'fixture', s.map); }
    }
    await ctx.close();
  }
  console.log(`${n} steps, ${trusted} trusted mouse events, ${skipped} cases skipped (pointercancel), ${bad} differences`);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
