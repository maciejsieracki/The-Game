// Okno „miasto czy jednostka” w Chromium: pin web 07d2fbd72 i port (klawisze z okna main i z okna 3D).
// Uruchomienie z katalogu głównego worktree: node dyspozycje/autobot/runs/<ID>/pomiar-chromium.mjs [ścieżka wyniku.json]
// Web: prawdziwe ui/cityUnitPick.ts i ui/bottomBarHud.ts z pinu; słuchacz klawiszy strony (main.ts:43908-44040) jest
// ODTWORZONY niżej w zakresie Escape, Spacja, N, bo całego main.ts nie da się uruchomić bez mapy 3D.
// Port: prawdziwy main.ts i prawdziwe public/map3d/input.js w dwóch osobnych stronach; Rust jest podstawiony (trasa klawiszy wg
// testdata/map-keys.json: ładunek z polem `code` idzie do main).
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const top = resolve('.');
const front = join(top, 'src-tauri/frontend-v2');
const { bundle } = await import(join(front, 'tools/dom-harness/build.mjs'));
const { detectChromium } = await import(join(front, 'tools/dom-harness/chromium-path.mjs'));
const globalModules = execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim();
const { chromium } = createRequire(import.meta.url)(join(globalModules, 'playwright'));
const PIN = '07d2fbd72';

const tmp = mkdtempSync(join(tmpdir(), 'cup-chromium-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
execFileSync('sh', ['-c', `cd "$(git rev-parse --show-toplevel)" && git archive ${PIN} gra/src gra/data | tar -x -C ${tmp}`], { cwd: import.meta.dirname });
writeFileSync(join(tmp, 'gra/src/entry.ts'), `
import { showCityUnitPick, isCityUnitPickOpen } from './ui/cityUnitPick';
import { createBottomBarHud } from './ui/bottomBarHud';
const log: string[] = (window as any).log = [];
const endTurn = () => log.push('turn'); // advanceSeat, :43815: no guard for the window
createBottomBarHud({ getTurn: () => 1, onEndTurn: endTurn });
(window as any).ask = () => showCityUnitPick({ cityName: 'Rzym', cityPopulation: 1, unitLabel: 'Wojownik',
  unitHealthPercent: 100, unitRuchLeft: 2, unitRuchMax: 3, stackCount: 2,
  onCity: () => log.push('city'), onUnit: () => log.push('unit') });
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (!e.defaultPrevented) log.push('escape'); return; }
  if (e.code === 'Space' || e.key === ' ') {
    if (e.repeat || isCityUnitPickOpen()) return; // isWorldMapUnitMode, :6748
    e.preventDefault(); log.push('cycle'); return;
  }
  if (e.code === 'KeyN') { e.preventDefault(); endTurn(); }
});
`);
mkdirSync(join(tmp, 'web'));
await bundle([join(tmp, 'gra/src/entry.ts'), join(tmp, 'gra/src/ui/escapeOverlayStack.ts')], join(tmp, 'web'));
const stub = join(tmp, 'flow.ts');
writeFileSync(stub, 'export function showNewGameFlow(c: unknown) { (window as any).flow = c; }\nexport function hideNewGameFlow() {}\n');
await bundle([join(front, 'src/main.ts'), join(front, 'src/i18n/index.ts')], join(tmp, 'port'), {
  language: 'pl', alias: [{ from: join(front, 'src/ui/newGameFlow'), to: stub }],
});
const page = (src, body = '') => `<!doctype html><meta charset="utf-8"><body>${body}<script ${src}></script>`;
const FILES = {
  '/web.html': page('type="module" src="/web/entry.js"'),
  '/port.html': page('type="module" src="/port/main.js"', '<div id="app"></div>'),
  '/map.html': page('src="/input.js"'),
  '/input.js': readFileSync(join(front, 'public/map3d/input.js'), 'utf8'),
};
const http = createServer((q, r) => {
  const path = join(tmp, q.url);
  const text = FILES[q.url] ?? (existsSync(path) ? readFileSync(path) : null);
  if (text === null) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': q.url.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(text);
}).listen(0);
const url = (path) => `http://127.0.0.1:${http.address().port}${path}`;

const browser = await chromium.launch({ executablePath: detectChromium() });
const newPage = async () => (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();

// ── Web ──
const web = await newPage();
await web.goto(url('/web.html'));
const webSide = {
  keys: web.keyboard,
  main: web,
  start: () => web.evaluate(() => { document.querySelector('.civ-cup-overlay')?.click(); window.log.length = 0; window.ask(); }),
  log: () => web.evaluate(() => window.log.filter((x) => x !== 'city') /* panelu miasta w porcie nie ma: D2-35 */),
};

// ── Port ──
const frameFixture = JSON.parse(readFileSync(join(front, 'src/rendering/fixtures/render-session-full.json'), 'utf8'));
const testdata = (name) => JSON.parse(readFileSync(join(top, 'src-tauri/src/gpu3d/testdata', name), 'utf8'));
const pickFixture = testdata('city-pick.json').open;
const rust = { generation: 0, turn: 1, selected: null, pick: 0, log: [] };
const state = () => ({
  sessionId: 's', turn: rust.turn, map: { width: frameFixture.map.width, height: frameFixture.map.height, tileCount: 1 },
  params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] }, selectedUnitId: rust.selected,
  units: [1, 2].map((id) => ({ id, ownerId: 1, position: { x: 1, y: 1 }, movement: 2, movementMax: 3 })),
  cities: [{ id: 1, ownerId: 1, name: 'Rzym', position: { x: 1, y: 1 } }],
  startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Rzym', aiOwners: [] },
});
const rendered = () => {
  const copy = structuredClone(frameFixture);
  Object.assign(copy.frame, { turn: rust.turn, viewer: { ownerId: 1, fogActive: true }, owners: [{ ownerId: 1, color: 1 }], cities: [],
    units: [1, 2].map((id) => ({ id, ownerId: 1, typeId: 'Wojownik', hex: { q: 1, r: 1 }, ruchMax: 3, ruchLeft: 2, hp: 10, hpMax: 10, inGarnizon: false, isGeneral: false })) });
  return { ...copy, sessionGeneration: rust.generation };
};
const constants = { newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
  maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50] };
const port = await newPage();
const map = await newPage();
const emit = (name, payload) => port.evaluate(([n, p]) => (window.handlers[n] ?? []).forEach((h) => h({ payload: p })), [name, payload]);
async function invoke(command, args) {
  if (command === 'get_language_setting') return 'pl';
  if (command === 'get_map_view') return { available: true, stored: '3d', view: '3d' };
  if (command === 'gpu3d_input') return null;
  if (command === 'render_session') return rendered();
  const { requestId, contractVersion, command: c } = args.request;
  const extra = {};
  if (c.kind === 'get_new_game_catalog') extra.newGameCatalog = { civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {}, constants };
  if (c.kind === 'create_session') rust.generation += 1;
  if (c.kind === 'select_unit') { rust.selected = c.unit_id; rust.log.push(c.unit_id === 2 ? 'unit' : 'cycle'); }
  if (c.kind === 'clear_selection') rust.selected = null;
  if (c.kind === 'advance_turn') { rust.turn += 1; rust.selected = null; rust.log.push('turn'); }
  return { contractVersion, requestId, sessionGeneration: rust.generation, result: { kind: 'state', state: state() }, ...extra };
}
const errors = [];
// Kafle naciśnięte przyciskiem (kliknięcie DOM): odróżnia „Miasto” od „Anuluj” także w porcie, gdzie oba tylko zamykają okno.
const watchTiles = () => {
  window.tiles = [];
  document.addEventListener('click', (e) => { const act = e.target.closest?.('[data-act]')?.dataset.act; if (act) window.tiles.push(act); }, true);
};
await web.evaluate(watchTiles);
for (const p of [web, port, map]) p.on('pageerror', (e) => errors.push(String(e)));
await port.exposeFunction('rustInvoke', invoke);
await port.addInitScript(() => {
  window.handlers = {};
  window.__TAURI__ = { core: { invoke: (c, a) => window.rustInvoke(c, a) },
    event: { listen: async (n, h) => { (window.handlers[n] ??= []).push(h); return () => {}; } } };
});
await map.exposeFunction('rustInput', async ({ input: { kind, ...key } }) => { if ('code' in key) await emit('map3d://key', key); });
await map.addInitScript(() => { window.__TAURI__ = { core: { invoke: (_c, a) => window.rustInput(a) } }; });
await port.goto(url('/port.html'));
await map.goto(url('/map.html'));
await port.getByRole('button', { name: 'Nowa gra' }).click();
await port.waitForFunction(() => window.flow);
await port.evaluate(() => { void window.flow.onStart({ civId: 'grecja' }); });
await port.waitForSelector('.civ-minimap-hud');
await port.evaluate(watchTiles);
const portSide = (keys) => ({
  keys,
  main: port,
  start: async () => {
    await port.evaluate(() => document.querySelector('.civ-cup-overlay')?.click());
    await port.waitForTimeout(40);
    Object.assign(rust, { selected: null, log: [], pick: rust.pick + 1 });
    // `turn`: pole czytane tylko przez port sprzed tej poprawki (pomiar PRZED).
    const pick = { ...pickFixture.pick, id: rust.pick, sessionGeneration: rust.generation, turn: rust.turn };
    await emit('map3d://city-pick', { ...pickFixture, pick });
    await port.waitForSelector('.civ-cup');
  },
  log: async () => rust.log,
});

// ── Porównanie ──
const [R, L, U, D] = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'];
const HELD = (key) => [`+${key}`, `+${key}`, `+${key}`, `-${key}`]; // naciśnięcie, dwa powtórzenia, puszczenie
const CASES = {
  Spacja: ['Space'], '→ Spacja': [R, 'Space'], '→ → Spacja': [R, R, 'Space'], '← Spacja': [L, 'Space'],
  '↓ ↓ ↑ Spacja': [D, D, U, 'Space'], Enter: ['Enter'], '→ Enter': [R, 'Enter'], '→ → Enter': [R, R, 'Enter'],
  '→': [R], '1': ['1'], '2': ['2'], Esc: ['Escape'], N: ['n'], 'N → Spacja': ['n', R, 'Space'], '→ N Spacja': [R, 'n', 'Space'],
  'N 2': ['n', '2'], '→ Spacja trzymana': [R, ...HELD('Space')], '→ Enter trzymany': [R, ...HELD('Enter')],
  '→ → → → Spacja': [R, R, R, R, 'Space'], 'g h Shift': ['g', 'h', 'Shift'],
};
async function run(side, keys) {
  await side.start();
  await side.main.evaluate(() => { window.tiles.length = 0; });
  await side.main.waitForTimeout(40);
  for (const key of keys) {
    if (key[0] === '+') await side.keys.down(key.slice(1));
    else if (key[0] === '-') await side.keys.up(key.slice(1));
    else await side.keys.press(key);
    await side.main.waitForTimeout(60);
  }
  const focus = await side.main.evaluate(() => [Boolean(document.querySelector('.civ-cup')), document.activeElement?.dataset.act ?? null, window.tiles]);
  return JSON.stringify({ skutek: await side.log(), naciśnięte: focus[2], okno: focus[0], kafel: focus[0] ? focus[1] : null });
}
const rows = [];
for (const [name, keys] of Object.entries(CASES)) {
  const w = await run(webSide, keys);
  const m = await run(portSide(port.keyboard), keys);
  const g = await run(portSide(map.keyboard), keys);
  rows.push({ klawisze: name, web: w, 'port, okno main': m, 'port, okno 3D': g, zgodne: w === m && w === g });
}
// Fokus przechodzi do main w trakcie naciśnięcia: początek w oknie 3D, powtórzenia i puszczenie już w main.
// W web to jedna strona, więc te same zdarzenia trafiają w nią.
async function crossing(first, second, key, before) {
  const cdp = await second.main.context().newCDPSession(second.main);
  const send = (type, extra = {}) => cdp.send('Input.dispatchKeyEvent', { type, key: key === 'Space' ? ' ' : key, code: key,
    windowsVirtualKeyCode: key === 'Space' ? 32 : 13, ...(type === 'keyDown' ? { text: key === 'Space' ? ' ' : '\r' } : {}), ...extra });
  return run({ ...second, keys: {
    press: (k) => first.press(k),
    down: () => first.down(key),
    up: async () => {
      if (before !== 'puszczenie') { await send('keyDown', { autoRepeat: true }); await send('keyDown', { autoRepeat: true }); }
      await send('keyUp');
      if (first !== second.main.keyboard) await first.up(key);
    },
  } }, before === 'przed oknem' ? ['-x'] : [R, '+x', '-x']);
}
for (const key of ['Space', 'Enter']) {
  for (const [name, before] of [['→, naciśnięcie w 3D, puszczenie w main', 'puszczenie'], ['→, naciśnięcie w 3D, powtórzenia i puszczenie w main', ''],
    ['klawisz trzymany już przed oknem, powtórzenia i puszczenie w main', 'przed oknem']]) {
    const w = await crossing(web.keyboard, webSide, key, before);
    const g = await crossing(map.keyboard, portSide(map.keyboard), key, before);
    rows.push({ klawisze: `${key}: ${name}`, web: w, 'port, okno 3D i main': g, zgodne: w === g });
  }
}
// Mysz na przycisku końca tury w web: trafia w tło okna wyboru. Tab i Enter na nim: tura się kończy, okno zostaje.
const button = web.locator('[data-end]');
const box = await button.boundingBox();
const underMouse = async () => { await web.mouse.click(box.x + box.width / 2, box.y + box.height / 2); return web.evaluate(() => [window.log.join(), Boolean(document.querySelector('.civ-cup'))]); };
await webSide.start();
const mouse = await underMouse();
await webSide.start();
await button.focus();
await web.keyboard.press('Enter');
const focused = await web.evaluate(() => [window.log.join(), Boolean(document.querySelector('.civ-cup'))]);
const result = { rows, 'web, mysz na przycisku końca tury przy otwartym oknie [skutek, okno]': mouse,
  'web, Enter na przycisku końca tury z fokusem [skutek, okno]': focused, errors };
console.log(JSON.stringify(result, null, 1));
if (process.argv[2]) writeFileSync(process.argv[2], `${JSON.stringify(result, null, 1)}\n`);
await browser.close();
http.close();
process.exitCode = rows.every((r) => r.zgodne) && errors.length === 0 ? 0 : 1;
