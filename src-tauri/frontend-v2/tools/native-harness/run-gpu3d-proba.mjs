// Jedna natywna próba gpu3d (R-CLAUDE-R3D-NATYWNA-PROBA-20261221): okno map3d (pokaż/ukryj/fokus,
// zamknięcie -> 2D + map-view://changed), wejście przez przezroczysty webview (XTest -> input.js ->
// gpu3d_input), format powierzchni (stderr), gpu3d_input bez uprawnień event. Nie zmienia produktu.
// Użycie: NATIVE_DRIVER_URL=... node run-gpu3d-proba.mjs <binarka> <katalog-wyjścia>  (DISPLAY ustawiony)
//         node run-gpu3d-proba.mjs --dry-run  (bez aplikacji: wypisuje plan i konfigurację, rc=0)
// Env: APP_STDERR = plik stderr aplikacji (ślad LoopStats), CIV_HARNESS_WM = nazwa uruchomionego WM albo puste.
// R-CLAUDE-R3D-HARNESS-PROBA4-20261222: licznik wejścia z civMap3dInput.stats() + LoopStats (nie podmiana invoke).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import path from 'node:path';
import { READ_INPUT_STATS, parseLoopStatsTrace, deltaStats, p2Verdict, p1Verdict, p4Verdict, P4_MAIN_EVENT } from './gpu3d-proba-lib.mjs';
const DRY = process.argv.includes('--dry-run');
const [APP, OUT] = process.argv.slice(2).filter(a => a !== '--dry-run');
const WM = process.env.CIV_HARNESS_WM || '';
const APP_STDERR = process.env.APP_STDERR || '';
if (DRY) {
  console.log(JSON.stringify({ dryRun: true, driver: process.env.NATIVE_DRIVER_URL || 'http://127.0.0.1:4444', app: APP || null,
    wm: WM || null, focus: WM ? 'mierzony' : 'NIE_ZMIERZONO (brak WM)', appStderr: APP_STDERR || null,
    licznikJs: READ_INPUT_STATS, licznikRust: 'gpu3d: trace: input #n ... accepted|rejected (CIV_GPU3D_TRACE)',
    punkty: ['p1 okno map3d pokaż/ukryj/fokus/zamknięcie', 'p2 wejście XTest -> input.js -> LoopStats + zmiana obrazu', 'p4 nadawca/capability'] }, null, 2));
  process.exit(0);
}
if (!APP || !OUT) { console.error('użycie: node run-gpu3d-proba.mjs <binarka> <katalog-wyjścia> | --dry-run'); process.exit(2); }
const rustStats = () => { try { return APP_STDERR ? parseLoopStatsTrace(fs.readFileSync(APP_STDERR, 'utf8')) : null; } catch { return null; } };
const HERE = path.dirname(new URL(import.meta.url).pathname);
const base = process.env.NATIVE_DRIVER_URL || 'http://127.0.0.1:4444';
const M3D = 'Civ The Game - 3D map', MAIN = 'Civ The Game';
fs.mkdirSync(OUT, { recursive: true });
const log = []; const note = (m) => { const l = new Date().toISOString() + ' ' + m; log.push(l); console.log(l); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const j = async (method, p, body) => { const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const t = await r.json(); if (t.value && t.value.error) throw new Error(p + ': ' + JSON.stringify(t.value)); return t.value; };
const x11 = (...a) => execFileSync('python3', ['-I', path.join(HERE, 'gpu3d-x11.py'), ...a], { encoding: 'utf8' }).trim();
const xstate = () => { const s = JSON.parse(x11('state')); const w = s.windows.find(w => w.name === M3D); return { map3d: w ? { mapped: w.mapped, focused: s.focus === w.id, w: w.w, h: w.h } : null, raw: s }; };
const md5 = (f) => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
const shotRoot = (name) => { const f = path.join(OUT, name + '.png'); execFileSync('import', ['-window', 'root', f]); note(`zrzut ${name}.png md5=${md5(f)}`); return f; };
const cropStats = (f, name) => { const s = JSON.parse(x11('state')); const w = s.windows.find(w => w.name === M3D);
  const r = execFileSync('python3', ['-I', '-c', `import sys,json,hashlib;from PIL import Image,ImageStat;im=Image.open(sys.argv[1]).convert('RGB').crop((${w.x},${w.y},${w.x + w.w},${w.y + w.h}));im.save(sys.argv[2]);st=ImageStat.Stat(im);print(json.dumps({'md5':hashlib.md5(im.tobytes()).hexdigest(),'mean':[round(v,2) for v in st.mean],'stddev':[round(v,2) for v in st.stddev]}))`, f, path.join(OUT, name + '-map3d.png')], { encoding: 'utf8' }); return JSON.parse(r); };
const diff = (a, b) => Number(execFileSync('python3', ['-I', '-c', `import sys;from PIL import Image,ImageChops,ImageStat;a=Image.open(sys.argv[1]).convert('L');b=Image.open(sys.argv[2]).convert('L');print(sum(1 for p in ImageChops.difference(a,b).getdata() if p>8))`, a, b], { encoding: 'utf8' }).trim());
const res = { points: {} };
let sid;
try {
  sid = (await j('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'wry', 'tauri:options': { application: APP } } } })).sessionId;
  note('webdriver session ' + sid);
  const exec = (script, args = []) => j('POST', `/session/${sid}/execute/sync`, { script, args });
  const execA = (script, args = []) => j('POST', `/session/${sid}/execute/async`, { script, args });
  for (let i = 0; i < 60; i++) { if (await exec('return !!(window.__TAURI__ && document.querySelector("[data-testid=map-view-toggle]"))')) break; await sleep(500); }
  const handles = await j('GET', `/session/${sid}/window/handles`);
  const mainH = await j('GET', `/session/${sid}/window`);
  note('uchwyty webview: ' + JSON.stringify(handles) + ' main=' + mainH);
  const inv = (cmd, args) => execA('const cb=arguments[arguments.length-1];window.__TAURI__.core.invoke(arguments[0],arguments[1]).then(v=>cb({ok:v}),e=>cb({err:String(e&&e.message||e)}))', [cmd, args]);
  await exec(`window.__mv=[];window.__TAURI__.event.listen('map-view://changed',e=>window.__mv.push(e.payload));return true`);
  const toggle = () => exec('const b=document.querySelector("[data-testid=map-view-toggle]");return b?{view:b.dataset.view,text:b.textContent,disabled:b.disabled}:null');
  // PRZED
  res.before = { toggle: await toggle(), mapView: await inv('get_map_view', {}), x: xstate() };
  note('PRZED: ' + JSON.stringify(res.before.toggle) + ' get_map_view=' + JSON.stringify(res.before.mapView) + ' map3d=' + JSON.stringify(res.before.x.map3d));
  shotRoot('00-przed');
  // sesja silnika -> scena w oknie 3D
  const cs = await inv('engine_command', { request: { contractVersion: 1, requestId: 'proba-gpu3d-1', command: { kind: 'create_session', params: {} } } });
  note('create_session: ' + JSON.stringify(cs).slice(0, 200));
  await sleep(4000);
  // Punkt 1: przełącznik z okna main
  const steps = [];
  const clickToggle = async (label) => { await exec('document.querySelector("[data-testid=map-view-toggle]").click();return true'); await sleep(1500); const t = await toggle(); const x = xstate().map3d; steps.push({ label, toggle: t, map3d: x }); note(`${label}: przycisk=${JSON.stringify(t)} map3d=${JSON.stringify(x)}`); return { t, x }; };
  // doprowadź do 3D, potem 2D, potem 3D
  if ((await toggle()).view !== '3d') await clickToggle('klik -> 3D (wstępny)');
  const a2d = await clickToggle('klik -> 2D');
  const a3d = await clickToggle('klik -> 3D');
  shotRoot('01-po-3d');
  // zamknięcie okna map3d (WM_DELETE_WINDOW)
  note(x11('close', M3D)); await sleep(1500);
  const afterClose = { map3d: xstate().map3d, toggle: await toggle(), events: await exec('return window.__mv'), mapView: await inv('get_map_view', {}) };
  note('po zamknięciu: ' + JSON.stringify(afterClose));
  const v1 = p1Verdict({ a2d, a3d, afterClose, wm: WM });
  note(`p1: wm=${WM || 'brak'} focus=${v1.focus} pass=${v1.pass}`);
  res.points.p1 = { steps, afterClose, wm: WM || null, focus: v1.focus, pass: v1.pass };
  // przywróć 3D do punktów 2 i 4
  await clickToggle('klik -> 3D (do wejścia)');
  // Punkt 2/4: okno map3d - licznik wywołań gpu3d_input i wynik
  const m3dH = handles.find(h => h !== mainH);
  await j('POST', `/session/${sid}/window`, { handle: m3dH });
  const href = await exec('return location.href');
  note('webview map3d: ' + href + ' __TAURI__=' + await exec('return !!window.__TAURI__'));
  // licznik: civMap3dInput.stats() (core zamrożony - podmiana invoke liczy 0) + LoopStats ze śladu stderr
  const js0 = await exec(READ_INPUT_STATS); const rs0 = rustStats();
  note('licznik PRZED: js=' + JSON.stringify(js0) + ' rust=' + JSON.stringify(rs0));
  await sleep(500);
  const f0 = shotRoot('02-przed-wejsciem'); const s0 = cropStats(f0, '02');
  note(x11('drag', M3D)); await sleep(1500);
  const f1 = shotRoot('03-po-przeciagnieciu'); const s1 = cropStats(f1, '03');
  note(x11('wheel', M3D, '-5')); await sleep(1500);
  const f2 = shotRoot('04-po-kolku'); const s2 = cropStats(f2, '04');
  await sleep(500);
  const js1 = await exec(READ_INPUT_STATS); const rs1 = rustStats();
  const jsDelta = js1 ? deltaStats(js0, js1) : null; const rustDelta = rs1 ? deltaStats(rs0, rs1) : null;
  const dDrag = diff(path.join(OUT, '02-map3d.png'), path.join(OUT, '03-map3d.png'));
  const dWheel = diff(path.join(OUT, '03-map3d.png'), path.join(OUT, '04-map3d.png'));
  const v2 = p2Verdict({ jsDelta, rustDelta, dDrag, dWheel });
  note(`gpu3d_input: js=${JSON.stringify(jsDelta)} (lastError=${JSON.stringify(js1 && js1.lastError)}) rust=${JSON.stringify(rustDelta)}; piksele zmienione: przeciągnięcie=${dDrag} kółko=${dWheel}; powody=${JSON.stringify(v2.reasons)}; stat ${JSON.stringify([s0, s1, s2])}`);
  res.points.p2 = { js: { before: js0, after: js1, delta: jsDelta }, rust: { before: rs0, after: rs1, delta: rustDelta }, dDrag, dWheel, crops: [s0, s1, s2], reasons: v2.reasons, pass: v2.pass };
  // Punkt 4: bezpośrednie wywołanie z map3d (capability bez uprawnień) i z main (odrzucenie po nadawcy).
  // Z main wysyłamy P4_MAIN_EVENT (mouseUp), nie klawisz: WASD z main są przyjmowane (camera.rs PAN_KEYS).
  const direct = await inv('gpu3d_input', { input: { kind: 'keyDown', key: 'w' } });
  const directUp = await inv('gpu3d_input', { input: { kind: 'keyUp', key: 'w' } });
  const evPerm = await inv('plugin:event|listen', { event: 'x', target: { kind: 'Any' }, handler: 0 });
  await j('POST', `/session/${sid}/window`, { handle: mainH });
  const fromMain = await inv('gpu3d_input', { input: { ...P4_MAIN_EVENT } });
  note(`p4: map3d keyDown=${JSON.stringify(direct)} keyUp=${JSON.stringify(directUp)} map3d event.listen=${JSON.stringify(evPerm)} main=${JSON.stringify(fromMain)}`);
  const rs4 = rustStats(); note('p4: LoopStats po odrzuceniu z main: ' + JSON.stringify(rs4));
  const v4 = p4Verdict({ direct, directUp, evPerm, fromMain });
  note(`p4: pass=${v4.pass} powody=${JSON.stringify(v4.reasons)}`);
  res.points.p4 = { direct, directUp, evPerm, fromMain, mainEvent: P4_MAIN_EVENT, rust: rs4, reasons: v4.reasons, pass: v4.pass };
} catch (e) { note('BŁĄD: ' + (e && e.stack || e)); res.error = String(e); }
finally {
  if (sid) { try { await j('DELETE', `/session/${sid}`); } catch {} }
  fs.writeFileSync(path.join(OUT, 'wynik.json'), JSON.stringify(res, null, 2));
  fs.writeFileSync(path.join(OUT, 'log.txt'), log.join('\n') + '\n');
}
