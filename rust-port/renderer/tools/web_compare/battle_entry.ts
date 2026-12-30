// The battle scenes of web_compare (R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224):
// the real `BattleScene` of the pin (battle/battleScene.ts), built by its own
// constructor from `BattleOpts` with two empty armies. Nothing of the class is
// copied or replaced; the page only controls what the browser would drive:
// - `requestAnimationFrame` queues the callbacks, so the class loop
//   (`_startLoop`, battleScene.ts:9245) runs exactly the frames asked for below,
//   each with the time 0 (no unit, no order: nothing in the frame depends on it);
// - the camera is moved by real `wheel` / `keydown` / `keyup` events, handled by
//   the listeners of the class; those frames skip only `renderer.render`;
// - the compared picture is the last call of the class loop, with its own render.
// The HTML interface stays in the page (it does not touch the canvas); its icons
// come from `import.meta.glob`, which only Vite has: build-web.sh maps it to an
// empty table. The audio starts on a user gesture only, so never here.
import * as THREE from 'three';
import { BattleScene } from './battle/battleScene';
import { buildSiegeWall } from './battle/siegeWall';
import { checkDrawOrder } from './__web_compare_draw_order';

const w = window as any;
let queue: FrameRequestCallback[] = [];
w.requestAnimationFrame = (cb: FrameRequestCallback) => queue.push(cb);
w.cancelAnimationFrame = () => { queue = []; };
const runFrame = () => {
  const now = queue;
  queue = [];
  for (const cb of now) cb(0);
};

const fail = (what: string, bad: string[]) => {
  if (bad.length) throw new Error(`web_compare ${what}: ${bad.length} difference(s): ${bad.slice(0, 5).join(' | ')}`);
};

// FNV-1a of the bytes of `n` floats of a Float32 attribute (`fnv1a` of
// tests/gpu_web_compare/battle.rs); a value under 1e-12 counts as 0: the sines
// of Chromium and of `jsmath` differ in the last bit there (0 against 5e-17).
function hash(a: ArrayLike<number> | undefined, n: number): string {
  if (!a) return '-';
  const bytes = new Uint8Array(Float32Array.from({ length: n }, (_, i) => (Math.abs(a[i]!) < 1e-12 ? 0 : a[i]!)).buffer);
  let h = 0x811c9dc5;
  for (const b of bytes) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h.toString(16);
}

// One line per drawn object in traverse order: what it is, its flags, its
// material, its geometry size and its place.
function objects(scene: THREE.Scene): string[] {
  const out: string[] = [];
  scene.updateMatrixWorld(true);
  scene.traverseVisible((o: any) => {
    if (!o.isMesh && !o.isLine && !o.isSprite) return;
    const m = o.material;
    out.push([
      o.isInstancedMesh ? `instanced x${o.count}` : 'mesh', o.geometry.getAttribute('position').count,
      `${o.castShadow ? 'c' : '-'}${o.receiveShadow ? 'r' : '-'}`, `order ${o.renderOrder}`,
      m.type, m.color.getHexString(), `opacity ${m.transparent ? m.opacity : 1}`, `depthWrite ${m.depthWrite}`,
      hash(o.matrixWorld.elements, 16),
      ...(o.isInstancedMesh ? [hash(o.instanceMatrix.array, o.count * 16), hash(o.instanceColor?.array, o.count * 3)] : []),
    ].join(' '));
  });
  return out;
}

// Renderer, background, fog, lights and sun shadow as one line each.
function settings(b: any): string[] {
  const { scene, renderer } = b;
  const f = (v: number) => String(v);
  const at = (v: THREE.Vector3) => v.toArray().map(f).join(',');
  const out = [
    `background ${scene.background.getHexString()}`,
    `fog exp2 ${scene.fog.color.getHexString()} ${f(scene.fog.density)}`,
    `tone ${renderer.toneMapping} ${f(renderer.toneMappingExposure)}`,
    `shadow map ${renderer.shadowMap.enabled} ${renderer.shadowMap.type}`,
    `antialias ${renderer.getContext().getContextAttributes().antialias}`,
  ];
  scene.traverse((o: any) => {
    if (!o.isLight) return;
    const c = o.shadow?.camera;
    out.push(`${o.type} ${o.color.getHexString()} ${f(o.intensity)} at ${at(o.position)}`
      + (o.isHemisphereLight ? ` ground ${o.groundColor.getHexString()}` : '')
      + (o.isDirectionalLight ? ` to ${at(o.target.position)}` : '')
      + (o.castShadow ? ` shadow ${o.shadow.mapSize.toArray()} ${[c.left, c.right, c.top, c.bottom, c.near, c.far].map(f)}`
        + ` bias ${f(o.shadow.bias)} ${f(o.shadow.normalBias)}` : ''));
  });
  return out;
}

const compareLines = (what: string, web: string[], rust: string[]) => fail(what, [
  ...(web.length === rust.length ? [] : [`${web.length} in the web, ${rust.length} in Rust`]),
  ...web.flatMap((l, i) => (l === rust[i] ? [] : [`#${i} web "${l}" rust "${rust[i]}"`])),
]);

const POINT_TOL_PX = 0.1;
function points(b: any, sc: any, key: 'start' | 'end'): number {
  b.camera.updateMatrixWorld();
  let max = 0;
  const bad: string[] = [];
  for (const p of sc.points) {
    const v = new THREE.Vector3(...(p.at as [number, number, number])).project(b.camera);
    const px = [(v.x + 1) / 2 * b.canvas.clientWidth, (1 - v.y) / 2 * b.canvas.clientHeight];
    const d = Math.hypot(px[0]! - p[key][0], px[1]! - p[key][1]);
    max = Math.max(max, d);
    if (!(d <= POINT_TOL_PX)) bad.push(`${p.at} web ${px} rust ${p[key]}`);
  }
  fail(`camera (${key})`, bad);
  return max;
}

(async () => {
  const sc = w.__SCENE;
  const b = new BattleScene({ attacker: [], defender: [], ...sc.battle.opts }) as any;
  const { renderer, scene } = b;
  const tiles = [...b.terrainMap.tiles];
  fail('tiles', sc.battle.tiles.flatMap((t: number, i: number) => (t === tiles[i] ? [] : [`tile ${i} web ${tiles[i]} rust ${t}`])));
  if (tiles.length !== sc.battle.tiles.length) throw new Error('web_compare tiles: size');

  const render = renderer.render;
  renderer.render = () => {};
  runFrame();
  const start = points(b, sc, 'start');
  for (const step of sc.script) {
    if (step.wheel) b.canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: step.wheel, cancelable: true }));
    if (step.key) window.dispatchEvent(new KeyboardEvent('keydown', { code: step.key }));
    for (let i = 0; i < step.frames; i++) runFrame();
    if (step.key) window.dispatchEvent(new KeyboardEvent('keyup', { code: step.key }));
  }
  const end = points(b, sc, 'end');
  renderer.render = render;
  runFrame();
  const png = b.canvas.toDataURL('image/png');

  const gl = renderer.getContext() as WebGL2RenderingContext;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const antialias = gl.getContextAttributes()?.antialias ?? null;
  w.__GL = {
    renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null,
    version: gl.getParameter(gl.VERSION),
    samples: gl.getParameter(gl.SAMPLES),
    antialias,
    // The battle reads no quality setting: `antialias: true` always
    // (battleScene.ts:3413), as a map drawn at `high`.
    renderQuality: antialias ? 'high' : 'medium',
  };
  const drawOrder = checkDrawOrder({ camera: b.camera, renderer, scene }, sc.drawOrder, sc.webOnlyAllowed);
  if (!sc.webOnlyAllowed) {
    compareLines('settings', settings(b), sc.settings);
    compareLines('objects', objects(scene), sc.objects);
  }
  if (sc.brickWall) {
    // The wall of a city with `mury` (`brickRed`, siegeWall.ts:1218-1224).
    const wall = buildSiegeWall(sc.brickWall.civ, { ...sc.brickWall.opts, brickRed: true });
    const got: string[] = [];
    wall.traverse((o: any) => { if (o.isMesh) got.push(o.material.color.getHexString()); });
    compareLines('brick wall', got, sc.brickWall.colors);
  }

  // Ends of the shadow layer of compare.mjs, as entry.ts does.
  const sun = scene.children.find((o: any) => o.isDirectionalLight && o.castShadow);
  renderer.shadowMap.enabled = false;
  sun.castShadow = false;
  renderer.render(scene, b.camera);
  w.__PNG_LIT = b.canvas.toDataURL('image/png');
  sun.intensity = 0;
  renderer.render(scene, b.camera);
  w.__PNG_DARK = b.canvas.toDataURL('image/png');

  w.__PNG = png;
  w.__CAM = { pos: b.camera.position.toArray(), dist: b.camDist, points: sc.points.length, maxDeltaPx: { start, end },
    tiles: tiles.length, objects: sc.objects.length, drawOrder };
  w.__DONE = true;
})().catch((e) => { w.__ERR = String((e && e.stack) || e); });
