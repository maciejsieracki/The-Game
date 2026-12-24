// Regenerates battle-bars.json (run from src-tauri):
//   git show 07d2fbd72:gra/src/battle/battleScene.ts > /tmp/battleScene.ts
//   node src/gpu3d/testdata/gen-battle-bars.cjs /tmp/battleScene.ts <dir of three@0.169.0> <dir of typescript> \
//     > src/gpu3d/testdata/battle-bars.json
// Runs the code of the pin itself: the frame loop (`_startLoop`), the camera, the walk (`_doMove`) and the death
// (`_startFade`) are cut out of battleScene.ts by name, with every constant and function they use, and play on the
// real three.js. Nothing of Rust is read. One case = one battle on a flat field in a canvas of 1280x800 CSS px at 64
// frames per second. A step is a payload of input.js (`sent`), an action of the engine (`action`) or a frame:
// `eye` = `camera.position`, `bars` = [x, y, z, qx, qy, qz, qw, on the scene] of the bars of every unit as
// `renderer.render` found them.
const fs = require('fs');
const path = require('path');
const [source, threeDir, tsDir] = process.argv.slice(2);
const THREE = require(path.join(path.resolve(threeDir), 'build/three.cjs'));
const ts = require(path.resolve(tsDir));
if (THREE.REVISION !== '169') throw new Error(`three r${THREE.REVISION}`);

const file = ts.createSourceFile('b.ts', fs.readFileSync(source, 'utf8'), ts.ScriptTarget.ES2022, true);
const pin = file.statements.find((s) => ts.isClassDeclaration(s) && s.name.text === 'BattleScene');
const top = new Map();
for (const s of file.statements) {
  if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) top.set(d.name.text, s);
  else if (ts.isFunctionDeclaration(s) || ts.isEnumDeclaration(s)) top.set(s.name.text, s);
}
const WANTED = ['camera', 'camTarget', 'camDir', 'camDist', 'camDistTarget', 'camDistMin', 'camDistMax', '_camPanKeys',
  'panning', 'panLastX', 'panLastY', '_startLoop', '_applyCamera', '_setZoomTarget', '_tickZoom', '_onWheel',
  '_onKeyZoom', '_setPanKey', '_onKeyPanDown', '_onKeyPanUp', '_clampCamTarget', '_tickCameraPanKeys', '_onPanDown',
  '_onPanMove', '_onPanUp', 'vNow', 'vLastWall', 'speedMul', 'paused', '_ffActive', '_ffQueue', 'deployPhase',
  'finished', '_now', '_raf', '_advanceVClock', '_scaledWallDelta', 'BATTLE_FRAME_MAX_WALL_DELTA_MS',
  'BATTLE_FRAME_WALL_MS', '_togglePause', '_tickFades', 'fadingUnits', 'atk', 'def', 'occByKey', '_doMove',
  '_startFade', '_removeUnitFromScene', 'barsVisible', '_onKeyToggleBars'];
const members = pin.members.filter((m) => m.name && WANTED.includes(m.name.text));
const missing = WANTED.filter((w) => !members.some((m) => m.name.text === w));
if (missing.length) throw new Error(`not in the pin: ${missing}`);
const init = pin.members.find((m) => ts.isConstructorDeclaration(m)).body.statements;
const from = init.findIndex((s) => s.getText().startsWith('const midCol'));
const to = init.findIndex((s, i) => i > from && s.getText() === 'this._applyCamera();');
const camera = init.slice(from, to + 1);

// The constants and functions of the file these parts use.
const used = new Set();
const visit = (node) => {
  const s = ts.isIdentifier(node) && top.get(node.text);
  if (s && !used.has(s)) {
    used.add(s);
    visit(s);
  }
  ts.forEachChild(node, visit);
};
[...members, ...camera].forEach(visit);
const text = (nodes) => nodes.map((n) => n.getText()).join('\n');
const code = `${text(file.statements.filter((s) => used.has(s)))}
class BattleScene {
${text(members)}
  open() { ${text(camera)} }
}
return { Cut: BattleScene, cellToWorld, HPBAR_Y };`;
const js = ts.transpile(code, { target: ts.ScriptTarget.ES2022, useDefineForClassFields: true });
let queue = [];
const raf = (f) => queue.push(f);
const editable = () => false;
// The import of the terrain list: a flat field asks only for these names.
const terrain = { Plains: 0, Forest: 1, Hills: 2, River: 3, Ford: 4, Rocks: 5 };
const { Cut, cellToWorld, HPBAR_Y } =
  new Function('THREE', 'requestAnimationFrame', 'isEditableTarget', 'BTerrain', 'combatParamsData', js)(
    THREE, raf, editable, terrain, { 'oblężenie': {}, brod: {} });

// What the parts call and what does not touch the camera, the units or their bars.
for (const f of ['_clearOrderPreview', '_syncRendererSize', '_updateArmyMoraleBars', '_drawMinimap', '_tickProjectiles',
  '_tickFloatLabels', '_updateRosterBar', '_syncTempoPanelHighlight', '_sfxDeath', '_updateFacing', '_isShortPointerClick']) {
  if (!pin.members.some((m) => m.name && m.name.text === f)) throw new Error(f);
  Cut.prototype[f] = () => {};
}
Cut.prototype._moveCostForUnit = () => 1;

const UNITS = [
  { id: 1, side: 'atk', col: 20, row: 70 }, { id: 2, side: 'atk', col: 33, row: 77 },
  { id: 3, side: 'def', col: 45, row: 60 }, { id: 4, side: 'def', col: 34, row: 95 },
];

function play(name, deploy, script) {
  queue = [];
  const b = new Cut();
  b.canvas = { clientWidth: 1280, clientHeight: 800 };
  b.scene = new THREE.Scene();
  b.terrainMap = { at: () => 0, passable: () => true };
  b.siegeWallCol = -1;
  b.open();
  b.deployPhase = deploy;
  b.started = !deploy;
  const units = UNITS.map((u) => {
    const { x, z } = cellToWorld(u.col, u.row);
    const ru = { bu: { id: String(u.id) }, side: u.side, q: u.col, r: u.row, group: new THREE.Group(),
      hpBarGroup: new THREE.Group(), mats: [], perTokenGeos: [], moveLeft: 9, dead: false, fadingOut: false,
      removed: false };
    ru.group.position.set(x, 0, z);
    ru.hpBarGroup.position.set(x, HPBAR_Y, z);
    b.scene.add(ru.group, ru.hpBarGroup);
    b[u.side].push(ru);
    return ru;
  });
  const round = (v) => Number(v.toPrecision(15)) + 0;
  let drawn = null;
  b.renderer = { render: (scene, cam) => {
    drawn = { eye: cam.position.toArray().map(round), bars: units.map(({ hpBarGroup: g }) =>
      [...g.position.toArray().map(round), ...g.quaternion.toArray().map(round), g.parent === scene ? 1 : 0]) };
  } };
  let due = [];
  // The engine actions are done where the pin does its timers.
  b._drainTimers = () => {
    for (const a of due) {
      const ru = units[a.id - 1];
      if (a.kind === 'move') b._doMove(ru, a.toCol, a.toRow, () => {});
      else if (a.kind === 'kill') b._startFade(ru);
      else b.finished = true;
    }
    due = [];
  };
  b._startLoop();
  let wall = 1;
  const steps = [];
  const frame = (n = 1) => {
    for (let i = 0; i < n; i += 1) {
      const now = queue;
      queue = [];
      now.forEach((f) => f(wall));
      wall += 15.625;
      steps.push({ frame: drawn });
    }
  };
  const event = (e) => ({ button: 0, buttons: 0, preventDefault() {}, ...e });
  const key = (k, down = true) => {
    const code = /^[a-z]$/.test(k) ? `Key${k.toUpperCase()}` : k;
    steps.push({ sent: { kind: down ? 'codeDown' : 'codeUp', key: k, code } });
    const e = event({ key: k, code });
    if (down) { b._onKeyZoom(e); b._onKeyPanDown(e); } else b._onKeyPanUp(e);
  };
  const battleKey = (k) => {
    steps.push({ sent: { kind: 'battleKey', key: k, code: `Key${k.toUpperCase()}` } });
    if (k === 'p') b._togglePause(); else b._onKeyToggleBars(event({ key: k }));
  };
  const mouse = (kind, x, y, button = 0) => {
    const sent = { kind, x, y };
    if (kind !== 'mouseMove') sent.button = button;
    steps.push({ sent });
    b[{ mouseDown: '_onPanDown', mouseMove: '_onPanMove', mouseRelease: '_onPanUp' }[kind]](
      event({ clientX: x, clientY: y, button }));
  };
  const wheel = (deltaY) => {
    steps.push({ sent: { kind: 'wheel', x: 300, y: 200, deltaY } });
    b._onWheel(event({ deltaY }));
  };
  const action = (a) => {
    // Done in the next frame: `vNow` it will have.
    const t0 = b.vLastWall === 0 ? 0 : b.vNow + 15.625;
    const ru = a.id && units[a.id - 1];
    const dto = a.kind === 'move' ? { ...a, fromCol: ru.q, fromRow: ru.r, arriveAt: t0 + 240 } : a;
    steps.push({ action: { t0, action: dto } });
    due.push(a);
  };
  script({ frame, key, battleKey, mouse, wheel, action });
  return { name, deploy, units: UNITS, steps };
}

// Every way to move the camera, each with a frame after it.
const camera_moves = ({ frame, key, mouse, wheel }, button) => {
  for (const k of ['d', 'w', 'ArrowLeft', 's']) {
    key(k);
    frame(2);
    key(k, false);
  }
  frame(2);
  mouse('mouseDown', 640, 400, button);
  mouse('mouseMove', 500, 330);
  frame();
  mouse('mouseMove', 610, 520);
  mouse('mouseMove', 620, 500);
  frame();
  mouse('mouseRelease', 620, 500, button);
  wheel(-240);
  frame(4);
  wheel(100);
  frame(2);
  key('+');
  key('+');
  frame(3);
  key('-');
  key('d');
  frame(3);
  key('d', false);
};
const cases = [
  play('fight', false, (p) => { p.frame(); camera_moves(p, 0); }),
  play('deploy', true, (p) => { p.frame(); camera_moves(p, 2); }),
  play('pause and hidden bars', false, (p) => {
    p.frame(2);
    p.battleKey('p');
    camera_moves(p, 0);
    p.battleKey('h');
    p.key('w');
    p.frame(2);
    p.key('w', false);
    p.battleKey('h');
    p.frame();
  }),
  play('death', false, (p) => {
    p.frame(2);
    p.key('d');
    p.frame(2);
    p.action({ kind: 'kill', id: 3 });
    p.frame(3);
    p.key('d', false);
    p.frame(2);
  }),
  play('walk', false, (p) => {
    p.frame(2);
    p.action({ kind: 'move', id: 2, toCol: 34, toRow: 77 });
    p.frame(20);
    p.key('a');
    p.frame(2);
    p.key('a', false);
    p.frame();
    p.action({ kind: 'move', id: 2, toCol: 34, toRow: 78 });
    p.frame(20);
  }),
  play('end', false, (p) => {
    p.frame(2);
    p.key('d');
    p.action({ kind: 'end', winner: 'remis' });
    p.frame(3);
    p.key('d', false);
    p.frame();
  }),
];
const rows = cases.map((c) => {
  const { steps, ...head } = c;
  const list = steps.map((s) => `    ${JSON.stringify(s)}`).join(',\n');
  return `  ${JSON.stringify(head).slice(0, -1)},"steps":[\n${list}\n  ]}`;
});
process.stdout.write(`[\n${rows.join(',\n')}\n]\n`);
