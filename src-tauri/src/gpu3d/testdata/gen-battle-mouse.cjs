// Regenerates battle-mouse.json from frontend-v2/public/map3d/input.js:
//   node src/gpu3d/testdata/gen-battle-mouse.cjs > src/gpu3d/testdata/battle-mouse.json
// One case = one battle in a page of 1280x800 CSS px. `sent` = the payload of the real script for the DOM event.
// `web` = [camTarget.x, camTarget.z, camDist, camDistTarget] after the step: `Web` below, copied from
// gra/src/battle/battleScene.ts @07d2fbd72. The same steps were played as browser input on the real `BattleScene` in
// Chromium (chromium-web-mouse.cjs of the topic run). Steps without `sent` come from the host: `frame` (n frames of the
// loop), `resize`, `finish` (the fight ends), `chord` = the button a `pointermove` stands for.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../../../frontend-v2/public/map3d/input.js'), 'utf8');
const sandbox = { module: { exports: {} } };
vm.runInNewContext(src, sandbox);
const { toWindowInput } = sandbox.module.exports;

class Web {
  constructor(deploy) {
    // :3426-3443 with :661-672.
    Object.assign(this, { x: 33, z: 77, dist: 110 * 0.92, target: 110 * 0.92, min: 110 * 0.07, max: 156 * 1.65 });
    Object.assign(this, { h: 800, deploy, finished: false, panning: false, lastX: 0, lastY: 0, keys: new Set() });
  }
  clamp() { // :10836-10844
    const margin = Math.max(2, this.dist * 0.28);
    this.x = Math.max(margin, Math.min(67 - margin, this.x));
    this.z = Math.max(margin, Math.min(155 - margin, this.z));
  }
  zoomTo(d) { this.target = Math.max(this.min, Math.min(this.max, d)); } // :10777-10779
  frame() {
    const diff = this.target - this.dist; // :10782-10790
    if (Math.abs(diff) < 0.01) this.dist = this.target; else this.dist += diff * 0.18;
    const held = (k) => (this.keys.has(k) ? 1 : 0); // :10847-10863
    const dx = held('ArrowLeft') - held('ArrowRight');
    const dy = held('ArrowDown') - held('ArrowUp');
    if (dx === 0 && dy === 0) return;
    const step = ((this.dist * 1.2) / this.h) * 14;
    this.x -= dx * step;
    this.z += dy * step;
    this.clamp();
  }
  play({ event, dom, n, size }) {
    switch (event) {
      case 'pointerdown': // :12165-12214; the end screen covers the canvas (endScreen1E.ts:109-122)
        if (this.finished || (dom.button === 0 && this.deploy) || ![0, 1, 2].includes(dom.button)) return;
        Object.assign(this, { panning: true, lastX: dom.clientX, lastY: dom.clientY });
        return;
      case 'pointermove': { // :12278-12290
        if (!this.panning) return;
        const k = (this.dist * 1.2) / this.h;
        this.x -= (dom.clientX - this.lastX) * k;
        this.z -= (dom.clientY - this.lastY) * k;
        Object.assign(this, { lastX: dom.clientX, lastY: dom.clientY });
        this.clamp();
        return;
      }
      case 'pointerup': this.panning = false; return; // :12359
      case 'wheel': // :10793-10799
        if (!this.finished) this.zoomTo(this.target * Math.exp(dom.deltaY * 0.0012));
        return;
      case 'keydown': this.keys.add(dom.key); return;
      case 'keyup': this.keys.delete(dom.key); return;
      case 'frame': for (let i = 0; i < n; i++) this.frame(); return;
      case 'resize': this.h = size[1]; return;
      case 'finish': this.finished = true; return;
      case 'blur': case 'pointerleave': return; // no listener that moves the camera
      default: throw new Error(event);
    }
  }
}

const at = (clientX, clientY, more) => ({ clientX, clientY, ...more });
const down = (button, x, y) => ({ event: 'pointerdown', dom: at(x, y, { button }) });
const move = (x, y) => ({ event: 'pointermove', dom: at(x, y) });
const up = (button, x, y) => ({ event: 'pointerup', dom: at(x, y, { button }) });
const chord = (button, pressed, x, y) => ({ ...move(x, y), chord: { button, pressed } });
const wheel = (deltaY, x = 640, y = 400, more = {}) => ({ event: 'wheel', dom: at(x, y, { deltaY, ...more }) });
const key = (type, k) => ({ event: type, dom: { key: k, code: k } });
const frame = (n = 1) => ({ event: 'frame', n });
const times = (n, s) => Array.from({ length: n }, () => s);
/** Pressed, moved (the first move is one pixel), released; frames in between. */
const drag = (button, x, y) => [
  down(button, x, y), frame(), move(x - 1, y), frame(), move(x - 4, y + 3), move(x - 60, y + 45), frame(),
  move(x - 75, y - 120), up(button, x - 75, y - 120), frame(), move(x + 90, y + 60), frame(),
];
const near = [...times(9, wheel(-100)), frame(60)];

const cases = [
  ['left button', drag(0, 640, 400)],
  ['middle button', drag(1, 300, 420)],
  ['right button', drag(2, 800, 500)],
  ['back button', [down(3, 640, 400), move(600, 380), frame(), up(3, 600, 380), frame()]],
  ['click without a move', [0, 1, 2].flatMap((b) => [down(b, 640, 400), up(b, 640, 400), frame()])],
  ['wheel out and in', [wheel(100), frame(), wheel(100), frame(3), wheel(-100), wheel(-100), wheel(-100), frame(5), frame(60)]],
  ['wheel: small steps of a touchpad', [wheel(3), wheel(4), frame(), wheel(-1), wheel(-12), frame(4)]],
  ['wheel: the point under the cursor does not matter', [wheel(-240, 300, 420), frame(3), wheel(240, 900, 560), frame(3)]],
  ['wheel with Ctrl and with Shift', [
    wheel(-120, 640, 400, { ctrlKey: true }), frame(2), wheel(0, 640, 400, { deltaX: 120, shiftKey: true }), frame(),
  ]],
  ['wheel to both limits', [...times(25, wheel(-120)), frame(80), wheel(-120), frame(), ...times(40, wheel(120)), frame(90), wheel(120), frame()]],
  ['near: drag', [...near, ...drag(0, 640, 400)]],
  ['near: drag into the margin and back', [
    ...near, down(0, 700, 400), move(400, 400), move(-900, 400), frame(), move(-3000, 400), frame(), move(400, 400),
    move(700, 4000), frame(), up(0, 700, 400), frame(),
  ]],
  ['far: drag', [...times(4, wheel(120)), frame(60), ...drag(0, 640, 400)]],
  ['drag while the zoom still runs', [
    down(0, 640, 400), wheel(-300), move(620, 410), frame(), move(600, 420), frame(), wheel(-200), move(580, 430), frame(2),
    up(0, 580, 430), frame(),
  ]],
  ['drag with a held key', [
    ...near, key('keydown', 'ArrowRight'), frame(), down(0, 640, 400), move(610, 390), frame(), move(580, 380), frame(2),
    key('keyup', 'ArrowRight'), frame(), move(560, 380), frame(), up(0, 560, 380), frame(),
  ]],
  ['pause', [key('keydown', 'p'), frame(), ...drag(0, 640, 400), wheel(-100), frame(3), key('keydown', 'p'), frame()]],
  ['the cursor leaves the page and the button is released outside', [
    ...near, down(0, 640, 400), move(600, 400), { event: 'pointerleave', dom: {} }, move(-20, 400), frame(), move(-40, 420),
    up(0, -40, 420), frame(), move(300, 400), frame(),
  ]],
  ['focus lost in a drag', [
    ...near, down(0, 640, 400), move(620, 390), { event: 'blur', dom: {} }, move(600, 380), frame(), up(0, 600, 380), move(500, 400), frame(),
  ]],
  ['a second button in a drag', [
    ...near, down(0, 640, 400), move(630, 400), chord(2, true, 630, 400), move(620, 400), frame(), chord(0, false, 620, 400),
    move(610, 400), frame(), up(2, 610, 400), move(500, 400), frame(),
  ]],
  // Only sizes at which the web canvas has the height of the page: made flatter, it keeps the ratio of its last picture
  // and sticks out of the page (a flex item with `min-height: auto`).
  ['window resized in a drag', [
    ...near, down(0, 500, 300), move(490, 300), { event: 'resize', size: [1000, 700] }, frame(), move(480, 300), frame(),
    { event: 'resize', size: [1000, 800] }, move(470, 300), frame(), up(0, 470, 300), frame(),
  ]],
  ['deployment: the left button does not drag', [down(0, 640, 400), move(600, 380), frame(), up(0, 600, 380), frame()], true],
  ['deployment: right, middle and wheel', [...drag(2, 640, 400), ...drag(1, 640, 400), wheel(-120), frame(3)], true],
  ['the end screen', [
    ...near, down(0, 640, 400), move(620, 400), wheel(-200), frame(2), { event: 'finish' }, frame(), move(600, 400), frame(), wheel(-200), frame(3),
    up(0, 600, 400), move(560, 400), frame(), ...[0, 1, 2].flatMap((b) => [down(b, 640, 400), move(600, 380), up(b, 600, 380)]),
    wheel(100), frame(3), key('keydown', 'ArrowRight'), frame(), key('keyup', 'ArrowRight'), frame(),
  ]],
];

const out = [];
for (const [name, steps, deploy = false] of cases) for (const dpr of [1, 1.5, 2]) {
  const web = new Web(deploy);
  const lines = steps.map((s) => {
    web.play(s);
    const sent = s.dom ? toWindowInput(s.event, s.dom, dpr) : undefined;
    return '    ' + JSON.stringify({ ...s, sent, web: [web.x, web.z, web.dist, web.target] });
  });
  out.push(`  {"name": ${JSON.stringify(name)}, "dpr": ${dpr}, "deploy": ${deploy}, "steps": [\n${lines.join(',\n')}\n  ]}`);
}
process.stdout.write(`[\n${out.join(',\n')}\n]\n`);
