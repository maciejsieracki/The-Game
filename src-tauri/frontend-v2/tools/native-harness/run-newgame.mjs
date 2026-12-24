// Harness natywnej próby „Nowa gra” w zbudowanym Tauri przez tauri-driver (W3C WebDriver).
// Pochodzi z run-newgame4.mjs (PASS na 75bb726d6); logika oceny bez zmian, ścieżki sparametryzowane.
// Nie zmienia produktu: owija window.fetch dla ipc: w oknie, by zapisać rzeczywiste wywołania IPC
// (komenda, argumenty, odpowiedź). Zdarzenia engine_state_changed nie są tu zbierane.
// Użycie: node run-newgame.mjs <binarka> <katalog-wyjścia>
//   albo env NATIVE_APP / NATIVE_OUT; adres tauri-driver: NATIVE_DRIVER_URL (domyślnie http://127.0.0.1:4444).
// Kod wyjścia: 0 = PASS, 1 = FAIL/błąd, 2 = błąd użycia lub brak binarki.
import fs from 'node:fs';
import { isDevUrlFailure, DEVURL_MESSAGE } from './detect-devurl.mjs';
const APP = process.argv[2] || process.env.NATIVE_APP;
const OUT = process.argv[3] || process.env.NATIVE_OUT;
if (!APP) { console.error('BŁĄD UŻYCIA: brak binarki (argument 1 lub NATIVE_APP)'); process.exit(2); }
if (!OUT) { console.error('BŁĄD UŻYCIA: brak katalogu wyjścia (argument 2 lub NATIVE_OUT)'); process.exit(2); }
if (!fs.existsSync(APP) || !fs.statSync(APP).isFile()) { console.error('brak binarki: ' + APP); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const base = process.env.NATIVE_DRIVER_URL || 'http://127.0.0.1:4444';
const j = async (method, path, body) => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.json(); if (t.value && t.value.error) throw new Error(path + ': ' + JSON.stringify(t.value)); return t.value;
};
const log = []; const note = (m) => { const l = new Date().toISOString() + ' ' + m; log.push(l); console.log(l); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let sid; let verdict = 'ERROR';
try {
  const s = await j('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'wry', 'tauri:options': { application: APP } } } });
  sid = s.sessionId; note('webdriver session ' + sid);
  const exec = (script, args = []) => j('POST', `/session/${sid}/execute/sync`, { script, args });
  const execA = (script, args = []) => j('POST', `/session/${sid}/execute/async`, { script, args });
  // Wczesne wykrycie: binarka zbudowana bez custom-protocol ładuje devUrl (127.0.0.1:1420) i pokazuje stronę błędu.
  const devUrlFailure = async () => isDevUrlFailure(...(await exec('return [document.body ? document.body.innerText : "", document.title, location.href]')));
  for (let i = 0; i < 60; i++) {
    const ok = await exec('return !!(window.__TAURI_INTERNALS__ && document.querySelector("#app button"))'); if (ok) break;
    if (await devUrlFailure()) throw new Error(DEVURL_MESSAGE);
    await sleep(500);
  }
  if (await devUrlFailure()) throw new Error(DEVURL_MESSAGE);
  await exec(`window.__ipcLog=[];const of=window.fetch.bind(window);window.fetch=async(u,o)=>{const url=String(u&&u.url||u);if(!url.startsWith('ipc:'))return of(u,o);const e={t:Date.now(),url,body:o&&typeof o.body==='string'?o.body:String(o&&o.body)};window.__ipcLog.push(e);const r=await of(u,o);try{e.status=r.status;e.res=await r.clone().text()}catch(x){e.res='ERR '+x};return r};return true;`);
  // Pomiar: błędy konsoli/okna (console.error, error, unhandledrejection) zbierane w window.__errs.
  await exec(`window.__errs=[];const ce=console.error.bind(console);console.error=function(){try{window.__errs.push('console.error: '+[...arguments].map(String).join(' '))}catch(x){}ce.apply(console,arguments)};window.addEventListener('error',e=>window.__errs.push('error: '+e.message));window.addEventListener('unhandledrejection',e=>window.__errs.push('unhandledrejection: '+String(e.reason)));return true;`);
  note('IPC owinięte');
  const clickText = (txt) => exec(`const b=[...document.querySelectorAll('button')].find(x=>!x.disabled && x.textContent.includes(arguments[0])); if(!b) return false; b.click(); return true;`, [txt]);
  const waitClick = async (txt, tries = 60) => { for (let i = 0; i < tries; i++) { if (await clickText(txt)) { note('klik: ' + txt); return; } await sleep(500); } throw new Error('brak przycisku: ' + txt); };
  await waitClick('Nowa gra');
  await waitClick('Rozpocznij konfigurację');
  await waitClick('Dalej'); await sleep(300);
  await waitClick('Dalej'); await sleep(300);
  await waitClick('Rozpocznij grę'); await sleep(300);
  const tClick = Date.now();
  await waitClick('Utwórz grę w silniku');
  // Pomiar: czas od kliknięcia do pierwszej klatki z mapą (SVG z >=1 <path>/<polygon>), próbkowanie co 50 ms.
  let tMap = null;
  for (let i = 0; i < 1200; i++) { const n = await exec('const s=document.querySelector("#app svg[aria-label]"); return s ? s.querySelectorAll("path,polygon").length : 0'); if (n > 0) { tMap = Date.now(); break; } await sleep(50); }
  let h1 = '', txt = '';
  for (let i = 0; i < 120; i++) { txt = await exec('const a=document.querySelector("#app"); return a ? a.innerText : ""'); if (/Sesja utworzona przez silnik|Nie udało|error|błąd/i.test(txt)) break; await sleep(500); }
  await sleep(500);
  h1 = await exec('const h=document.querySelector("#app h1"); return h ? h.textContent : ""');
  note('wynik h1: ' + h1);
  const svg = await exec('const s=document.querySelector("#app svg[aria-label]"); return s ? {aria:s.getAttribute("aria-label"), polygons:s.querySelectorAll("polygon").length, paths:s.querySelectorAll("path").length, polylines:s.querySelectorAll("polyline").length, w:Math.round(s.getBoundingClientRect().width), h:Math.round(s.getBoundingClientRect().height)} : null');
  note('mapa SVG: ' + JSON.stringify(svg));
  fs.writeFileSync(OUT + '/svg.json', JSON.stringify(svg, null, 2));
  const ipc = await exec('return window.__ipcLog');
  const errs = await exec('return window.__errs || []');
  note('błędy konsoli/okna: ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 10)) : ''));
  fs.writeFileSync(OUT + '/console-errors.json', JSON.stringify(errs, null, 2));
  const page = await exec('return document.querySelector("#app") ? document.querySelector("#app").innerText : ""');
  const shot = await j('GET', `/session/${sid}/screenshot`);
  fs.writeFileSync(OUT + '/ipc.json', JSON.stringify(ipc, null, 2));
  fs.writeFileSync(OUT + '/page.txt', page);
  fs.writeFileSync(OUT + '/screen.png', Buffer.from(shot, 'base64'));
  // Analiza: dokładnie jedno CreateSession i ta sama generacja w odpowiedzi, mapie i 1. ramce.
  const P = (s) => { try { return JSON.parse(s); } catch { return null; } };
  const creates = ipc.filter(e => e.url.endsWith('/engine_command') && /"kind":"create_session"/.test(e.body));
  const renders = ipc.filter(e => e.url.endsWith('/render_session'));
  note('engine_command create_session: ' + creates.length + ', render_session: ' + renders.length + ', wszystkie wywołania IPC: ' + ipc.length);
  const cR = creates[0] && P(creates[0].res), rB = renders[0] && P(renders[0].body), rR = renders[0] && P(renders[0].res);
  const genResp = cR ? cR.sessionGeneration : undefined;
  const sessId = cR && cR.result && cR.result.state ? cR.result.state.sessionId : undefined;
  const genArg = rB ? rB.sessionGeneration : undefined;
  const genRender = rR ? rR.sessionGeneration : undefined;
  note(`sessionId=${sessId} gen(odpowiedź CreateSession)=${genResp} gen(arg render_session)=${genArg} gen(mapa+ramka render_session)=${genRender} mapa=${rR&&rR.map?rR.map.width+'x'+rR.map.height:'-'} ramka.turn=${rR&&rR.frame?rR.frame.turn:'-'} status CreateSession=${creates[0]&&creates[0].status} render=${renders[0]&&renders[0].status}`);
  const tCreate = creates[0] ? creates[0].t : null, tRender = renders[0] ? renders[0].t : null;
  note(`CZASY: klik->pierwsza klatka z mapa=${tMap ? tMap - tClick : 'NIE_ZMIERZONO'} ms; klik->start create_session=${tCreate ? tCreate - tClick : 'NIE_ZMIERZONO'} ms; create_session->start render_session=${tCreate && tRender ? tRender - tCreate : 'NIE_ZMIERZONO'} ms; rozmiar odpowiedzi render_session=${renders[0] && renders[0].res ? renders[0].res.length : 'NIE_ZMIERZONO'} B; liczba <path>=${svg ? svg.paths : '-'}`);
  const c = { ok: creates[0] && creates[0].status === 200 && cR && !cR.error }, r = { ok: renders[0] && renders[0].status === 200 && rR && !rR.error };
  const pass = creates.length === 1 && c.ok && renders.length >= 1 && r.ok && genResp != null && genResp === genArg && genArg === genRender && /Sesja utworzona przez silnik/.test(h1 + ' ' + txt) && svg && (svg.polygons === rR.map.width * rR.map.height || (svg.polygons === 0 && svg.paths > 0)) && svg.aria.includes('sessionGeneration ' + genResp);
  verdict = pass ? 'PASS' : 'FAIL';
  note('WERDYKT: ' + verdict);
} catch (e) { note('BŁĄD: ' + (e && e.stack || e)); }
finally { if (sid) { try { await j('DELETE', `/session/${sid}`); } catch {} } fs.writeFileSync(OUT + '/run.log', log.join('\n') + '\n'); }
process.exit(verdict === 'PASS' ? 0 : 1);
