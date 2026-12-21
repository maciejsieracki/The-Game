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
  ['pointerup', {}],
  ['pointercancel', {}],
  ['wheel', { clientX: 20, clientY: 30, deltaY: -120 }],
  ['keydown', { key: 'w', repeat: false }],
  ['keydown', { key: 'ArrowUp', repeat: true }],
  ['keyup', { key: 'ArrowUp' }],
  ['blur', {}],
  ['pointerleave', {}],
  ['click', {}],
];
const out = cases.map(([t, e]) => m.toWindowInput(t, e, dpr)).filter((x) => x !== null);
if (m.EVENT !== 'gpu3d://input' || m.TARGET.label !== 'map3d') throw new Error('event/target drift');
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
