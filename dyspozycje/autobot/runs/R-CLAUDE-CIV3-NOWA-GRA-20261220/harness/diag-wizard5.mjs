// Diagnostyka bez CreateSession: tylko klik „Nowa gra”, potem zrzut stanu (tekst, IPC, błędy, zrzut ekranu).
import fs from 'node:fs';
const APP = process.argv[2]; const OUT = process.argv[3];
const base = 'http://127.0.0.1:4444';
const j = async (m, p, b) => { const r = await fetch(base + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); const t = await r.json(); if (t.value && t.value.error) throw new Error(p + ': ' + JSON.stringify(t.value)); return t.value; };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let sid; const out = {};
try {
  sid = (await j('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'wry', 'tauri:options': { application: APP } } } })).sessionId;
  const exec = (s, a = []) => j('POST', `/session/${sid}/execute/sync`, { script: s, args: a });
  for (let i = 0; i < 60; i++) { if (await exec('return !!(window.__TAURI_INTERNALS__ && document.querySelector("#app button"))')) break; await sleep(500); }
  await exec(`window.__ipcLog=[];window.__errs=[];window.addEventListener('error',e=>window.__errs.push(String(e.message)));window.addEventListener('unhandledrejection',e=>window.__errs.push('rej:'+String(e.reason&&(e.reason.message||e.reason))));
    const of=window.fetch.bind(window);window.fetch=async(u,o)=>{const url=String(u&&u.url||u);if(!url.startsWith('ipc:')&&!url.includes('ipc.localhost'))return of(u,o);const e={via:'fetch',url,body:o&&typeof o.body==='string'?o.body.slice(0,4000):String(o&&o.body).slice(0,200)};window.__ipcLog.push(e);const r=await of(u,o);try{e.status=r.status;e.res=(await r.clone().text()).slice(0,3000000)}catch(x){e.res='ERR '+x};return r}; const T=window.__TAURI__&&window.__TAURI__.core; if(T){const oi=T.invoke.bind(T);T.invoke=async(c,a,op)=>{const e={via:"core",cmd:c,args:JSON.parse(JSON.stringify(a??null))};window.__ipcLog.push(e);try{const r=await oi(c,a,op);e.ok=true;return r}catch(x){e.ok=false;e.err=String(x&&(x.message||JSON.stringify(x)));throw x}}} const I=window.__TAURI_INTERNALS__;const o=I.invoke.bind(I);I.invoke=async(c,a,op)=>{const e={cmd:c,args:JSON.parse(JSON.stringify(a??null))};window.__ipcLog.push(e);try{const r=await o(c,a,op);e.ok=true;e.res=r;return r}catch(x){e.ok=false;e.err=String(x&&(x.message||JSON.stringify(x)));throw x}};return true;`);
  await exec(`const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Nowa gra'));b.click();return true;`);
  await sleep(12000);
  out.errNodes = await exec(`return [...document.querySelectorAll("[role=alert] p, [role=alert]")].map(n=>({tag:n.tagName,cls:n.className.slice(0,1500)}))`);
  out.buttons = await exec(`return [...document.querySelectorAll('button')].map(b=>({t:b.textContent.trim().slice(0,60),c:b.className,d:b.disabled}))`);
  out.text = await exec('return document.body.innerText.slice(0,4000)');
  out.errs = await exec('return window.__errs');
  out.ipc = await exec('return window.__ipcLog');
  fs.writeFileSync(OUT + '/screen.png', Buffer.from(await j('GET', `/session/${sid}/screenshot`), 'base64'));
} catch (e) { out.error = String(e && e.stack || e); }
finally { if (sid) try { await j('DELETE', `/session/${sid}`); } catch {} fs.writeFileSync(OUT + '/diag.json', JSON.stringify(out, null, 2)); }
