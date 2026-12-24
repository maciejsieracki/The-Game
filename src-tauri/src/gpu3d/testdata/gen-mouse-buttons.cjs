// Regenerates mouse-buttons.json: presses and releases of several mouse buttons, played in a real Chromium.
//   NODE_PATH=$(npm root -g) node src/gpu3d/testdata/gen-mouse-buttons.cjs > src/gpu3d/testdata/mouse-buttons.json
// It needs Playwright (CHROMIUM = path of the browser, if Playwright does not find one). The tests need neither.
//
// One page has the real frontend-v2/public/map3d/input.js and the real web code of the pin 07d2fbd72 (`git show`):
// `CameraController` of gra/src/render/camera.ts, `mousedown` / `mouseup` of the map from gra/src/main.ts:32205-32365,
// `_onPanDown`, `_onPanMove`, `_onPanUp`, `_clampCamTarget` of gra/src/battle/battleScene.ts in the AUTO fight. The
// battle has its own canvas over the map (`position: fixed; inset: 0`), the `window` listeners of the map go on.
//
// A step: `do` = what the player does; `dom` = the mouse events the browser made of it, [type, button, buttons, x, y];
// `sent` = what input.js sent; `map` = target.x, target.z, dist of the web map camera; `clicks` = `mouseup` of the left
// button on the map, [x, y, further than 6 px]; `field` = `camTarget` of the web battle.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const front = path.join(__dirname, '../../../frontend-v2');
const esbuild = require(path.join(front, 'node_modules/esbuild'));

const web = (file) => execFileSync('git', ['show', `07d2fbd72:gra/src/${file}`], { cwd: __dirname, encoding: 'utf8', maxBuffer: 1 << 28 });
const js = (source, format) => esbuild.transformSync(source, { loader: 'ts', format }).code;
/** The text of `source` from `from` to the first `to` after it. */
function cut(source, from, to) {
  const start = source.indexOf(from);
  const end = source.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error(`not in the pin: ${from}`);
  return source.slice(start, end);
}

const scene = web('battle/battleScene.ts');
const mainTs = web('main.ts');
const mapDown = cut(mainTs, "canvas.addEventListener('mousedown', (e: MouseEvent) => {", "canvas.addEventListener('contextmenu'");
const mapUp = cut(mainTs, "canvas.addEventListener('mouseup', (e: MouseEvent) => {", '// Gallery mode: disable all unit interaction.');
const code = `
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { Object.assign(this, { x, y, z }); return this; }
  subVectors(a, b) { return this.set(a.x - b.x, a.y - b.y, a.z - b.z); }
  length() { return Math.hypot(this.x, this.y, this.z); }
}
const THREE = { Vector3, MathUtils: { degToRad: (d) => (d * Math.PI) / 180, clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)) } };
const module = { exports: {} };
((exports, require) => { ${js(web('render/camera.ts'), 'cjs')} })(module.exports, () => THREE);
const canvas = document.getElementById('map');
const camera = new module.exports.CameraController({ position: new Vector3(0, 30, 0), lookAt() {} }, canvas, { x: 0, z: 0 },
  { minDist: 8 / 3, maxDist: 320, keyPanSpeed: 0.3 });
camera.focusAt(0, 0, 30);

let clicks = [];
{
  let mouseDownX = 0, mouseDownY = 0;
  const DRAG_THRESHOLD = module.exports.DRAG_THRESHOLD_PX;
  const foundCityMode = false, buildModeOpen = false, activeImprovementKey = null, activeWonderId = null;
  const exitBuildMode = () => {}, dismissPlayerUnitSelectionIfAny = () => {};
  ${js(mapDown, 'esm')}
  ${js(`${mapUp} }); canvas.addEventListener('mouseup', (e: MouseEvent) => {
    if (e.button !== 0) return;
    clicks.push([e.clientX, e.clientY, Math.sqrt((e.clientX - mouseDownX) ** 2 + (e.clientY - mouseDownY) ** 2) >= DRAG_THRESHOLD]);
  });`, 'esm')}
}

// battleScene.ts:661-672, :3426-3443.
const BF_COLS = 68, BF_ROWS = 156, TILE_S = 1;
${js(`class Battle {
  deployPhase = false; started = true; finished = false; _manualMode = false; _battleAwaitingOrders = false;
  panning = false; panLastX = 0; panLastY = 0; _pointerDownPos: any = null;
  _deployMoveStart: any = null; _deployDrag: any = null; _boxSelectStart: any = null; _boxSelectDiv: any = null; _deployPickPending: any = null;
  camDist = 110 * 0.92; camTarget = { x: 33, z: 77 };
  constructor(private canvas: HTMLCanvasElement) {}
  _applyCamera() {}
  _selectionInputActive() { return false; }
  _isShortPointerClick() { return false; }
  _deselectOnRightClick() {}
  ${cut(scene, 'private _clampCamTarget(): void {', '/** Co klatkę: przesuń camTarget')}
  ${cut(scene, 'private readonly _onPanDown = ', 'private readonly _onResize')}
}`, 'esm')}

let battle = null, overlay = null, dom = [], sent = [];
for (const type of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup']) {
  window.addEventListener(type, (e) => {
    if (!e.isTrusted) throw new Error('not from the browser');
    dom.push([type, e.button, e.buttons, e.clientX, e.clientY]);
  }, true);
}
window.__TAURI__ = { core: { async invoke(command, { input }) { sent.push(input); } } };
window.T = {
  battle(on) {
    if (!on) {
      window.removeEventListener('pointermove', battle._onPanMove);
      window.removeEventListener('pointerup', battle._onPanUp);
      overlay.remove();
      battle = null;
      return;
    }
    overlay = document.createElement('canvas');
    overlay.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9999';
    document.body.append(overlay);
    battle = new Battle(overlay);
    overlay.addEventListener('pointerdown', battle._onPanDown);
    window.addEventListener('pointermove', battle._onPanMove);
    window.addEventListener('pointerup', battle._onPanUp);
  },
  look() {
    const { x, z, dist } = camera.getFocusState();
    const step = { dom, sent, map: [x, z, dist] };
    if (clicks.length) step.clicks = clicks;
    if (battle) step.field = [battle.camTarget.x, battle.camTarget.z];
    dom = []; sent = []; clicks = [];
    return step;
  },
};`;

const NAMES = { L: 'left', M: 'middle', R: 'right' };
const orders = (list) => (list.length < 2 ? [list] : list.flatMap((x) => orders(list.filter((y) => y !== x)).map((rest) => [x, ...rest])));
/** Every set of one, two and three buttons, in every order of presses and of releases; `way` after each of them. */
function sequences(way) {
  const out = [];
  for (const set of [['L'], ['M'], ['R'], ['L', 'R'], ['L', 'M'], ['M', 'R'], ['L', 'M', 'R']]) {
    for (const downs of orders(set)) for (const ups of orders(set)) {
      out.push([`+${downs.join('+')} -${ups.join('-')}`, [...downs.map((b) => `+${b}`), ...ups.map((b) => `-${b}`)].flatMap((s) => [s, way])]);
    }
  }
  return out;
}
const cases = [];
const add = (where, name, steps) => cases.push({ name: `${where}: ${name}`, steps });
for (const [name, steps] of sequences('drag')) {
  add('map', name, steps);
  add('battle', name, ['battle', ...steps]);
}
for (const [name, steps] of sequences('nudge')) if (name.includes('L')) add('map, without a drag', name, steps);
add('map', 'pressed again while another is held', ['+R', '+L', 'drag', '-L', 'drag', '+L', 'drag', '-R', 'drag', '-L', 'drag', '+L', 'drag', '-L']);
add('battle', 'pressed again while another is held', ['battle', '+R', '+L', 'drag', '-L', 'drag', '+L', 'drag', '-R', 'drag', '-L', 'drag', '+L', 'drag', '-L']);
add('both', 'a second button in a battle ends the drag of the map', ['+L', 'drag', 'battle', 'drag', '+R', 'drag', '-R', 'drag', '-L', 'drag', '+L', 'drag', '-L']);
add('both', 'the button of the map stays held to the last', ['+L', '+R', 'drag', 'battle', 'drag', '-R', 'drag', 'map', 'drag', '-L', 'drag']);
add('both', 'a press in the battle beside a held one', ['+R', 'battle', '+L', 'drag', '-L', 'drag', '-R', 'map', 'drag']);
add('map', 'the back button in a drag', ['+L', 'drag', '+B', 'drag', '-B', 'drag', '-L', 'drag']);
add('battle', 'the back button in a drag', ['battle', '+L', 'drag', '+B', 'drag', '-B', 'drag', '-L', 'drag']);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] });
  process.stderr.write(`Chromium ${browser.version()}, ${cases.length} cases\n`);
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => { throw e; });
  // `page.mouse` has no back button. In its cases it is pressed only beside the left one.
  const cdp = await page.context().newCDPSession(page);
  const back = (down, [x, y]) => cdp.send('Input.dispatchMouseEvent', {
    type: down ? 'mousePressed' : 'mouseReleased', button: 'back', buttons: down ? 1 | 8 : 1, x, y, clickCount: 1,
  });
  const inputJs = fs.readFileSync(path.join(front, 'public/map3d/input.js'), 'utf8');
  const lines = [];
  for (const { name, steps } of cases) {
    await page.goto('about:blank');
    await page.setContent('<body style="margin:0;overflow:hidden"><canvas id="map" style="width:100vw;height:100vh;display:block"></canvas></body>');
    let at = [640, 400];
    await page.mouse.move(...at);
    await page.evaluate((source) => (0, eval)(source), `(() => {${code}})()`);
    await page.evaluate((source) => (0, eval)(source), inputJs);
    let turn = 0;
    const go = async (dx, dy) => { at = [at[0] + dx, at[1] + dy]; await page.mouse.move(...at); };
    const out = [];
    for (const step of steps) {
      if (step === 'battle' || step === 'map') await page.evaluate((on) => window.T.battle(on), step === 'battle');
      else if (step === 'drag') {
        const way = turn++ % 2 ? -1 : 1; // to and fro: the field ends nowhere near its margin
        await go(-20 * way, 10 * way);
        await go(-10 * way, 0);
      } else if (step === 'nudge') await go(turn++ % 2 ? -1 : 1, 1);
      else if (step[1] === 'B') await back(step[0] === '+', at);
      else await page.mouse[step[0] === '+' ? 'down' : 'up']({ button: NAMES[step[1]] });
      out.push(`    ${JSON.stringify({ do: step, ...(await page.evaluate(() => window.T.look())) })}`);
    }
    lines.push(`  {"name": ${JSON.stringify(name)}, "steps": [\n${out.join(',\n')}\n  ]}`);
  }
  await browser.close();
  process.stdout.write(`[\n${lines.join(',\n')}\n]\n`);
})().catch((e) => { console.error(e); process.exit(1); });
