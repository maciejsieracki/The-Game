// Regenerates map-drag.json from frontend-v2/public/map3d/input.js and the web camera of the map:
//   node src/gpu3d/testdata/gen-map-drag.cjs > src/gpu3d/testdata/map-drag.json
// A press on the map and battles that open and close over it. `sent` = the payload of the real script for the DOM event;
// `map` = [target.x, target.z, dist] of the real `CameraController` (gra/src/render/camera.ts @07d2fbd72, read with
// `git show`) after the step. As in the web page the open battle covers the canvas of the map (a press and the wheel do
// not reach it), the `window` listeners go on. `battle` = the battle opens (true) or closes (false). The edge-pan runs
// while no battle is open (`edgePanActive: () => isWorldMapUnitMode()`, main.ts:2219) on a 1280 x 800 canvas.
// `cancel` = the web has no listener for `pointercancel`; the port ends the drag there, so does this file.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const front = path.join(__dirname, '../../../frontend-v2');
const esbuild = require(path.join(front, 'node_modules/esbuild'));

const page = { module: { exports: {} } };
vm.runInNewContext(fs.readFileSync(path.join(front, 'public/map3d/input.js'), 'utf8'), page);
const { toWindowInput } = page.module.exports;

/** What camera.ts takes from three.js. */
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { Object.assign(this, { x, y, z }); return this; }
  subVectors(a, b) { return this.set(a.x - b.x, a.y - b.y, a.z - b.z); }
  length() { return Math.hypot(this.x, this.y, this.z); }
}
const THREE = {
  Vector3,
  MathUtils: { degToRad: (d) => (d * Math.PI) / 180, clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)) },
};
const source = execFileSync('git', ['show', '07d2fbd72:gra/src/render/camera.ts'], { cwd: __dirname, encoding: 'utf8' });
const { code } = esbuild.transformSync(source, { loader: 'ts', format: 'cjs' });

class Web {
  constructor() {
    const target = () => {
      const listeners = {};
      return {
        addEventListener: (type, fn) => (listeners[type] ||= []).push(fn),
        fire: (type, e = {}) => (listeners[type] || []).forEach((fn) => fn({ preventDefault() {}, ...e })),
      };
    };
    Object.assign(this, { canvas: target(), window: target(), document: target(), battle: false });
    this.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 800 });
    const module = { exports: {} };
    vm.runInNewContext(code, {
      module, exports: module.exports, require: () => THREE, window: this.window, document: this.document,
    });
    const camera = { position: new Vector3(0, 30, 0), lookAt() {} };
    // The numbers of main.ts:2198-2200 that a drag and the wheel depend on.
    this.camera = new module.exports.CameraController(camera, this.canvas, { x: 0, z: 0 }, {
      minDist: 8 / 3, maxDist: 320, keyPanSpeed: 0.3, edgePanActive: () => !this.battle,
    });
    this.camera.focusAt(0, 0, 30);
  }
  play({ event, dom, battle }) {
    switch (event) {
      case 'battle': this.battle = battle; return;
      case 'frame': if (!this.battle) this.camera.update(); return; // main.ts:44285
      case 'pointerdown': if (!this.battle) this.canvas.fire('mousedown', dom); return;
      case 'wheel': if (!this.battle) this.canvas.fire('wheel', dom); return;
      case 'pointermove': this.window.fire('mousemove', dom); return;
      case 'pointerup': case 'pointercancel': this.window.fire('mouseup', dom); return;
      case 'pointerleave': this.document.fire('mouseleave'); return;
      default: this.window.fire(event, dom);
    }
  }
}

const at = (event, more) => (x, y) => ({ event, dom: { ...more, clientX: x, clientY: y } });
const down = (x, y, button = 0) => at('pointerdown', { button })(x, y);
const up = (x, y, button = 0) => at('pointerup', { button })(x, y);
const move = at('pointermove');
const wheel = (deltaY) => at('wheel', { deltaY })(640, 400);
const key = (event, k) => ({ event, dom: { key: k, code: k } });
const frame = { event: 'frame' };
const open = { event: 'battle', battle: true };
const shut = { event: 'battle', battle: false };
const grab = [down(640, 400), move(600, 400), move(560, 410), frame];

const cases = [
  ['released in the battle', [
    ...grab, open, frame, move(500, 300), frame, move(200, 700), frame, up(200, 700), frame, move(300, 500), frame,
    shut, frame, move(900, 100), frame, ...grab, up(560, 410), move(100, 100), frame,
  ]],
  ['released after the battle', [
    ...grab, open, frame, move(500, 300), frame, shut, frame, move(450, 310), frame, up(450, 310), move(100, 100), frame,
  ]],
  ['two battles in one drag', [
    ...grab, open, move(530, 400), frame, shut, open, move(500, 390), frame, shut, move(480, 380), frame, up(480, 380), move(0, 0), frame,
  ]],
  ['pressed before the battle, dragged only in it', [
    down(640, 400), open, frame, move(637, 400), move(600, 380), frame, move(580, 370), frame, up(580, 370), move(300, 300), shut, frame,
  ]],
  ['a click: released in the battle within 6 px', [
    down(640, 400), open, move(642, 401), frame, up(642, 401), move(300, 300), frame, shut, move(200, 200), frame,
  ]],
  ['pressed in the battle, released after it', [
    open, frame, down(640, 400), move(600, 400), move(560, 400), frame, shut, move(300, 300), frame, up(300, 300), move(200, 200), frame,
  ]],
  ['a new press in the battle does not take the map', [
    ...grab, open, up(560, 410), down(500, 400), move(400, 300), frame, up(400, 300), shut, move(300, 300), frame,
  ]],
  ['focus lost, cursor out of the window, released outside', [
    ...grab, open, { event: 'blur', dom: {} }, move(540, 400), { event: 'pointerleave', dom: {} }, move(-50, 400), frame,
    up(-60, 420), move(640, 400), frame, shut, move(500, 500), frame,
  ]],
  ['the press is cancelled', [
    ...grab, open, move(540, 400), { event: 'pointercancel', dom: {}, note: 'the port only' }, move(300, 300), frame, shut, move(200, 200), frame,
  ]],
  ['wheel and keys in the drag', [
    ...grab, open, wheel(100), frame, key('keydown', 'ArrowRight'), move(540, 400), frame, key('keyup', 'ArrowRight'), frame,
    up(540, 400), shut, wheel(100), frame, move(300, 300), frame,
  ]],
  ['the right and the middle button', [
    down(640, 400, 2), move(600, 400), move(560, 400), open, move(500, 400), frame, up(500, 400, 2), down(640, 400, 1), move(600, 400), shut,
    move(500, 400), up(500, 400, 1), down(640, 400, 1), open, move(600, 400), move(560, 400), frame, up(560, 400, 1), shut, frame,
  ]],
];

const out = [];
for (const [name, steps] of cases) for (const dpr of [1, 1.5]) {
  const web = new Web();
  const lines = steps.map((s) => {
    web.play(s);
    const { x, z, dist } = web.camera.getFocusState();
    const sent = s.dom ? toWindowInput(s.event, s.dom, dpr) : undefined;
    return '    ' + JSON.stringify({ ...s, sent, map: [x, z, dist] });
  });
  out.push(`  {"name": ${JSON.stringify(name)}, "dpr": ${dpr}, "steps": [\n${lines.join(',\n')}\n  ]}`);
}
process.stdout.write(`[\n${out.join(',\n')}\n]\n`);
