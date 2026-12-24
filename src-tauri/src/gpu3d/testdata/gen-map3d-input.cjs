// Regenerates map3d-input.json from frontend-v2/public/map3d/input.js:
//   node src/gpu3d/testdata/gen-map3d-input.cjs > src/gpu3d/testdata/map3d-input.json
const fs = require('fs');
const path = require('path');
const vm = require('vm');
// The page script is a classic script (frontend-v2 is an ES-module package),
// so evaluate it with a CommonJS-like `module` instead of `require`.
const src = fs.readFileSync(path.join(__dirname, '../../../frontend-v2/public/map3d/input.js'), 'utf8');
const sandbox = { module: { exports: {} } };
vm.runInNewContext(src, sandbox);
const m = sandbox.module.exports;
const dpr = 1.5;
const cases = [
  ['pointerdown', { button: 0, clientX: 100, clientY: 40 }],
  ['pointermove', { clientX: 110.5, clientY: 42 }],
  ['pointerup', { button: 0, clientX: 110.5, clientY: 42 }],
  ['pointercancel', {}],
  ['wheel', { clientX: 20, clientY: 30, deltaY: -120 }],
  ['keydown', { key: 'w', repeat: false }],
  ['keydown', { key: 'ArrowUp', repeat: true }],
  ['keyup', { key: 'ArrowUp' }],
  ['blur', {}],
  ['pointerleave', {}],
  // Key session: `page_keys_pan_the_camera_like_the_web` in gpu3d/mod.rs.
  ['keyup', { key: 'W', shiftKey: true }],
  ['keydown', { key: 'ArrowUp' }],
  ['keyup', { key: 'ArrowUp' }],
  ['keydown', { key: 'ArrowDown' }],
  ['keyup', { key: 'ArrowDown' }],
  ['keydown', { key: 'ArrowLeft' }],
  ['keyup', { key: 'ArrowLeft' }],
  ['keydown', { key: 'ArrowRight' }],
  ['keyup', { key: 'ArrowRight' }],
  ['keydown', { key: 'a' }],
  ['keyup', { key: 'a' }],
  ['keydown', { key: 's', ctrlKey: true }],
  ['keyup', { key: 's', ctrlKey: true }],
  ['keydown', { key: 'D', shiftKey: true }],
  ['keyup', { key: 'd' }],
  ['keydown', { key: 'w' }],
  ['keydown', { key: 'd' }],
  ['keydown', { key: 's' }],
  ['keyup', { key: 'w' }],
  ['keyup', { key: 's' }],
  ['keyup', { key: 'd' }],
  ['keydown', { key: '+' }],
  ['keydown', { key: '-' }],
  ['keydown', { key: '=' }],
  ['keydown', { key: '_' }],
  ['keydown', { key: 'q' }],
  ['keydown', { key: 'e' }],
  ['keydown', { key: ' ' }],
  ['keydown', { key: 'Home' }],
  ['keydown', { key: 'PageUp' }],
  ['keydown', { key: 'Shift' }],
  ['click', {}],
];
const out = cases.map(([t, e]) => m.toWindowInput(t, e, dpr)).filter((x) => x !== null);
if (m.COMMAND !== 'gpu3d_input') throw new Error('command drift');
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
