// The battle scenes of web_compare (R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224):
// the real `BattleScene` of the pin (battle/battleScene.ts), built by its own
// constructor from `BattleOpts`. Nothing of the class is copied or replaced; the
// page only controls what the browser would drive:
// - `requestAnimationFrame` queues the callbacks, so the class loop
//   (`_startLoop`, battleScene.ts:9245) runs exactly the frames asked for below,
//   with the time given here: 0 while the camera moves (the virtual clock stands,
//   `_advanceVClock`, :9501), then one frame of 16 ms after the other;
// - the camera is moved by real `wheel` / `keydown` / `keyup` events, handled by
//   the listeners of the class; those frames skip only `renderer.render`;
// - the compared picture is the last call of the class loop, with its own render.
// The HTML interface stays in the page (it does not touch the canvas); its icons
// come from `import.meta.glob`, which only Vite has: build-web.sh maps it to an
// empty table. The audio starts on a user gesture only, so never here.
// The battle_units* scenes (R-CLAUDE-R3D-D1-SCENA-BITWA-JEDNOSTKI-20261225) pass
// armies, so `_placeUnits` spawns the units. What a battle would do to them is
// started by the methods of the class: `_doMove` and `_doMeleeAttack` at their
// moments, `_moveDeployUnit` for a unit moved in the deploy phase, and the two bar
// updates after a value was set. The battle_shots* scenes
// (R-CLAUDE-R3D-D1-BITWA-POCISKI-20261231) start the projectiles the same way:
// `_doRangedAttack`, `_attackWallTile` (the catapult stone) and `_fireOneTower`;
// their blows come 380 / 700 ms later, after the picture. The battle itself
// (`play`) never starts, so no turn is planned and the only random number that
// reaches the picture, the hit roll of `_singleBlow` (:8960), is not drawn: it
// falls 150 ms into a blow (`BLOW_HIT_T`) and `now` lies before it.
// The battle_deploy* scenes (R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101) send
// real pointer events to the canvas (Ctrl + click, cursor over a cell, held
// button dragged to a cell), so the selection rings, the ghosts and their
// outlines are made by the listeners of the class; only the formation layout of
// a drag is also read and compared with the one given to the port.
// The battle_breach_* scenes (R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231) call
// `_breachWallTile` / `_breachGate` of the class on the built board; the frame
// is drawn before and after, and every ROI of a fallen part has to change.
// The battle_orders* scenes (R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231) set the
// orders of the player's units (`playerOrder`, the Ctrl/Shift queue and the
// selection) after the camera moved and draw the arrows with
// `_refreshQueuedOrderVisuals`; a preview comes from a real `pointermove` on the
// canvas, which the class answers with `_updateOrderPreview`. `started` is set by
// hand (`_startBattle` would plan turns), with the ghost layer it makes.
// The battle_towers_* scenes (R-CLAUDE-R3D-D1-BITWA-WIEZE-20261231) break a wall
// tower with `_destroyTowerAtRow` and start the volley with `_fireSiegeTowers`
// (the picture is taken before the first blow lands); `towerData` compares the
// towers (place, broken, hidden) and the projectiles as numbers.
// The battle_machines_* scenes (R-CLAUDE-R3D-D1-BITWA-MACHINY-20261231) start
// the siege machines the same way: `_attackGate` (the ram lunge, `_animateRam`)
// and `_attackWallTile` (the catapult stone, `_spawnCatapultBoulder`).
import * as THREE from 'three';
import { BattleScene } from './battle/battleScene';
import { buildSiegeWall } from './battle/siegeWall';
import { categoryOf } from './units/setup';
import unitRows from '../data/units.json';
import { checkDrawOrder } from './__web_compare_draw_order';

const w = window as any;
let queue: FrameRequestCallback[] = [];
w.requestAnimationFrame = (cb: FrameRequestCallback) => queue.push(cb);
w.cancelAnimationFrame = () => { queue = []; };
let wall = 0;
const runFrame = () => {
  const now = queue;
  queue = [];
  for (const cb of now) cb(wall);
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
// material, its geometry and its place.
function objects(scene: THREE.Scene): string[] {
  const out: string[] = [];
  scene.updateMatrixWorld(true);
  scene.traverseVisible((o: any) => {
    if (!o.isMesh && !o.isLine && !o.isSprite) return;
    const m = o.material;
    out.push([
      o.isInstancedMesh ? `instanced x${o.count}` : 'mesh', o.geometry.getAttribute('position').count,
      `${o.castShadow ? 'c' : '-'}${o.receiveShadow ? 'r' : '-'}`, `order ${o.renderOrder}`,
      hash(o.geometry.getAttribute('position').array, o.geometry.getAttribute('position').count * 3),
      m.type, m.color.getHexString(), `opacity ${m.transparent ? m.opacity : 1}`, `depthWrite ${m.depthWrite}`,
      ...(m.isMeshStandardMaterial ? [m.metalness, m.roughness, m.emissive.getHexString()] : []),
      `side ${m.side}`, ...(m.flatShading ? ['flat'] : []), ...(m.vertexColors ? ['vertex colours'] : []), ...(m.map ? ['map'] : []),
      hash(o.matrixWorld.elements, 16),
      ...(o.isInstancedMesh ? [hash(o.instanceMatrix.array, o.count * 16), hash(o.instanceColor?.array, o.count * 3)] : []),
      ...(m.isLineDashedMaterial
        ? [m.dashSize, m.gapSize, m.scale, hash(o.geometry.getAttribute('lineDistance').array, o.geometry.getAttribute('lineDistance').count)]
        : []),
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

// `BattleUnit`s of an army of the scene, as `runtimeToBattleUnit` (main.ts:33158)
// makes them for a unit without any progress; the category as in main.ts:4506.
const army = (list: any[] | undefined): any[] => (list ?? []).map((u) => {
  const stats = (unitRows as any[]).find((row) => row.Jednostka === u.type);
  return {
    id: String(u.id), nazwa: u.type, ownerColor: u.color, stats,
    kategoria: categoryOf(u.type, stats['Rola (linia)'] ?? '', stats['Super-jednostka'] === 'TAK', stats.Typ), // i18n-allow: units.json keys
    hp: stats.health * u.hp, maxHp: stats.health, isArmyCommander: u.commander === true,
  };
});

// One shot of the tower of `row`, with the shooter `_fireSiegeTowers` passes
// (`battleScene.ts:4210-4219`).
function fireTower(b: any, row: number): void {
  const t = b.siegeTowers.find((x: any) => x.row === row);
  const shooter = b.towerShooterRow;
  if (!t || !shooter) throw new Error(`web_compare tower: row ${row}`);
  b._fireOneTower(t, shooter, String(shooter.Jednostka ?? 'Strzelec'),
    Number(shooter.Health ?? shooter.health ?? 1) || 1);
}

const unitOf = (b: any, id: number) => [...b.atk, ...b.def].find((ru: any) => ru.bu.id === String(id));

// Position, facing and bars of every unit, by name (`unit_values` of
// tests/gpu_web_compare/battle.rs).
function unitValues(b: any): Record<string, number[]>[] {
  b.scene.updateMatrixWorld(true);
  const fill = (m: THREE.Mesh) => [m.scale.x, m.position.x, m.visible ? 1 : 0,
    ...(m.material as THREE.MeshBasicMaterial).color.toArray()];
  return [...b.atk, ...b.def].map((ru: any) => ({
    id: [Number(ru.bu.id)], cell: [ru.q, ru.r], place: ru.group.position.toArray(), yaw: [ru.group.rotation.y],
    scale: ru.group.scale.toArray(), model: ru.group.matrixWorld.toArray(), bars: ru.hpBarGroup.matrixWorld.toArray(),
    hp: fill(ru.hpBarFg), morale: fill(ru.moraleBarFg), ammo: fill(ru.ammoBarFg),
    side: (ru.hpBarGroup.children[0].material as THREE.MeshBasicMaterial).color.toArray(),
  }));
}

// Towers and projectiles (`tower_data` of tests/gpu_web_compare/battle.rs):
// the projectiles in launch order, as the class keeps them.
function towerData(b: any): any {
  return {
    towers: b.siegeTowers.map((t: any) => ({ row: t.row, destroyed: t.destroyed,
      visible: t.mesh.visible, pos: t.mesh.position.toArray() })),
    shots: b.projectiles.map((p: any) => ({ t0: p.t0, from: p.from.toArray(), to: p.to.toArray(),
      pos: p.mesh.position.toArray(), visible: p.mesh.visible })),
  };
}

const TOWER_TOL = 1e-6;
function compareTowers(web: any, rust: any): number {
  let max = 0;
  const bad: string[] = [];
  for (const key of ['towers', 'shots']) {
    const a = web[key];
    const c = rust[key];
    if (a.length !== c.length) bad.push(`${key}: ${a.length} in the web, ${c.length} in Rust`);
    a.forEach((x: any, i: number) => {
      for (const [field, v] of Object.entries(x)) {
        const w = c[i]?.[field];
        const [n, m] = [[v].flat(), [w].flat()] as [any[], any[]];
        const d = n.length === m.length && m.every((k) => k !== undefined)
          ? Math.max(...n.map((k, j) => (typeof k === 'number' ? Math.abs(k - m[j]) : k === m[j] ? 0 : Infinity)))
          : Infinity;
        if (d !== Infinity) max = Math.max(max, d);
        if (!(d <= TOWER_TOL)) bad.push(`${key}[${i}] ${field} web ${n} rust ${m}`);
      }
    });
  }
  fail('towers', bad);
  return max;
}

const UNIT_TOL = 1e-6;
function compareUnits(web: Record<string, number[]>[], rust: Record<string, number[]>[]): number {
  if (web.length !== rust.length) fail('units', [`${web.length} in the web, ${rust.length} in Rust`]);
  let max = 0;
  const bad: string[] = [];
  web.forEach((u, i) => {
    for (const [key, a] of Object.entries(u)) {
      const c = rust[i]![key]!;
      const d = a.length === c?.length ? Math.max(...a.map((v, k) => Math.abs(v - c[k]!))) : Infinity;
      max = Math.max(max, d);
      if (!(d <= UNIT_TOL)) bad.push(`unit ${u.id} ${key} web ${a} rust ${c}`);
    }
  });
  fail('units', bad);
  return max;
}

const compareLines = (what: string, web: string[], rust: string[]) => fail(what, [
  ...(web.length === rust.length ? [] : [`${web.length} in the web, ${rust.length} in Rust`]),
  ...web.flatMap((l, i) => (l === rust[i] ? [] : [`#${i} web "${l}" rust "${rust[i]}"`])),
]);

// The pixels of the last render, rows from the bottom.
function pixels(renderer: any): Uint8Array {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const data = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
  gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, data);
  return data;
}

// `assert_breach_shows` of tests/gpu_web_compare/battle.rs: the same share of
// the pixels of every fallen ROI (BAD_DELTA 48 of compare.mjs) has to change.
const BREACH_MIN_CHANGED = 0.05;
function breachShows(renderer: any, rois: any[], before: Uint8Array, after: Uint8Array): Record<string, number> {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const [width, height] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
  const out: Record<string, number> = {};
  for (const r of rois.filter((roi) => roi.breach)) {
    let changed = 0;
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        const p = ((height - 1 - y) * width + x) * 4;
        const delta = Math.max(...[0, 1, 2].map((c) => Math.abs(before[p + c]! - after[p + c]!)));
        if (delta > 48) changed++;
      }
    }
    out[r.label] = changed / (r.w * r.h);
  }
  const bad = Object.entries(out).filter(([, share]) => !(share >= BREACH_MIN_CHANGED));
  fail('breach does not show', bad.map(([label, share]) => `${label} ${share}`));
  if (!Object.keys(out).length) throw new Error('web_compare breach: no ROI');
  return out;
}

// Orders of the scene (`Commands` of tests/gpu_web_compare/battle.rs).
function giveOrders(b: any, orders: any): void {
  b.started = true;
  for (const o of orders.list) {
    unitOf(b, o.id).playerOrder = o.type === 'attack'
      ? { type: 'attack', targetId: String(o.target) }
      : { type: o.type, col: o.col, row: o.row };
    if (o.queued) b._queuedOrderUnitIds.add(String(o.id));
  }
  b._refreshQueuedOrderVisuals();
  for (const id of orders.selected) b._selectedUnits.add(String(id));
  if (orders.pointer) {
    b._initDeployGhostLayer();
    const rect = b.canvas.getBoundingClientRect();
    b.canvas.dispatchEvent(new PointerEvent('pointermove', {
      clientX: rect.left + orders.pointer[0], clientY: rect.top + orders.pointer[1], bubbles: true,
    }));
  }
}

// The meshes of the order arrows in the order three.js drew them: colour,
// opacity and sort point (`arrow_draw` of tests/gpu_web_compare/battle.rs).
function arrowDraw(b: any): [string, number, number, number, number][] {
  const list = b.renderer.renderLists.get(b.scene, 0);
  return list.transparent
    .filter(({ object }: any) => object.parent?.name?.startsWith('orderArrow'))
    .map(({ object: o }: any) => {
      o.geometry.computeBoundingSphere();
      const p = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
      return [o.material.color.getHexString(), o.material.opacity, p.x, p.y, p.z];
    });
}

const ARROW_TOL = 1e-3;
function compareArrows(web: [string, number, number, number, number][], rust: [string, number, number, number, number][]): void {
  const line = (a: any[]) => a.join(' ');
  const bad = web.length === rust.length ? [] : [`${web.length} in the web, ${rust.length} in Rust`];
  web.forEach((a, i) => {
    const c = rust[i];
    if (!c || a[0] !== c[0] || [1, 2, 3, 4].some((k) => !(Math.abs((a[k] as number) - (c[k] as number)) <= ARROW_TOL))) {
      bad.push(`#${i} web "${line(a)}" rust "${c ? line(c) : '-'}"`);
    }
  });
  fail('order arrows', bad);
}

// What the player does in the deploy phase (`act` of
// tests/gpu_web_compare/battle.rs): canvas pixels, the listeners of the class.
function deployActs(b: any, acts: any[]): void {
  const rect = b.canvas.getBoundingClientRect();
  const event = (type: string, p: [number, number], more: PointerEventInit) =>
    new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, clientX: rect.left + p[0], clientY: rect.top + p[1], ...more });
  for (const a of acts) {
    if (a.pick) {
      b.canvas.dispatchEvent(event('pointerdown', a.pick, { button: 0, buttons: 1, ctrlKey: true }));
      window.dispatchEvent(event('pointerup', a.pick, { button: 0, buttons: 0, ctrlKey: true }));
    } else if (a.hover) {
      b.canvas.dispatchEvent(event('pointermove', a.hover, { buttons: 0 }));
    } else {
      b.canvas.dispatchEvent(event('pointerdown', a.drag[0], { button: 0, buttons: 1 }));
      b.canvas.dispatchEvent(event('pointermove', a.drag[1], { button: 0, buttons: 1 }));
      const d = b._deployDrag;
      if (!d) throw new Error('web_compare deploy: no drag started');
      const units = b._getDeploySelectedUnits();
      const got = [...b._computeDeployGhostLayout(units, d.anchorCol, d.anchorRow, d.curCol, d.curRow)]
        .map(([id, p]: [string, any]) => [Number(id), p.col, p.row]);
      const byId = (l: number[][]) => JSON.stringify([...l].sort((x, y) => x[0]! - y[0]!));
      if (byId(got) !== byId(a.layout)) fail('deploy layout', [`web ${byId(got)} scene ${byId(a.layout)}`]);
    }
  }
}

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
  const { armies, ...opts } = sc.battle.opts;
  const b = new BattleScene({ ...opts, attacker: army(armies?.atk), defender: army(armies?.def) }) as any;
  for (const u of [...(armies?.atk ?? []), ...(armies?.def ?? [])]) {
    const ru = unitOf(b, u.id);
    if (u.place) b._moveDeployUnit(ru, u.place[0], u.place[1]);
    if (u.morale !== undefined) { ru.morale = u.morale * ru.moraleMax; b._updateMoraleBar(ru); }
    if (u.ammo !== undefined) { ru.ammoLeft = u.ammo; b._updateAmmoBar(ru); }
  }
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
  deployActs(b, sc.acts ?? []);
  // The first frame with a time only starts the clock (`vLastWall`, :9501).
  for (wall = sc.timeline ? 1000 : 0; sc.timeline; wall += 16) {
    runFrame();
    const vNow = b._now();
    for (const { at, move, melee, shot, stone, tower, destroy, volley, ram } of sc.timeline.steps) {
      if (at !== vNow) continue;
      if (move) b._doMove(unitOf(b, move[0]), move[1], move[2], () => {});
      else if (shot) b._doRangedAttack(unitOf(b, shot[0]), unitOf(b, shot[1]), () => {});
      else if (stone) b._attackWallTile(unitOf(b, stone[0]), stone[1], () => {});
      else if (tower) fireTower(b, tower[0]);
      else if (destroy) b._destroyTowerAtRow(destroy[0]);
      else if (ram) b._attackGate(unitOf(b, ram[0]), () => {});
      // Called inside a frame, as `_beginTurn` is (from a timer): the drain fires
      // the shot without delay at this moment.
      else if (volley) { b._fireSiegeTowers(); b._drainTimers(); }
      else b._doMeleeAttack(unitOf(b, melee[0]), unitOf(b, melee[1]), () => {});
    }
    if (vNow >= sc.timeline.now) {
      if (vNow !== sc.timeline.now) throw new Error(`web_compare clock: ${vNow}`);
      break;
    }
  }
  if (sc.orders) giveOrders(b, sc.orders);
  renderer.render = render;
  let breach: Record<string, number> | undefined;
  let before: Uint8Array | undefined;
  if (sc.breach) {
    renderer.render(scene, b.camera);
    before = pixels(renderer);
    w.__PNG_BEFORE = b.canvas.toDataURL('image/png');
    for (const step of sc.breach) {
      if (step.gate) b._breachGate();
      else b._breachWallTile(step.row);
    }
    const after = [...b.terrainMap.tiles];
    fail('tiles after the breach', sc.battle.tilesAfter.flatMap((t: number, i: number) =>
      (t === after[i] ? [] : [`tile ${i} web ${after[i]} rust ${t}`])));
  }
  // The class loop draws before the animation callbacks of the same frame, so this
  // frame (no time passes) shows them at `now`, with the bars turned to the camera.
  runFrame();
  if (before) breach = breachShows(renderer, sc.roi, before, pixels(renderer));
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
  const arrows = sc.orders ? arrowDraw(b) : undefined;
  let unitDelta;
  let towerDelta;
  if (!sc.webOnlyAllowed) {
    if (sc.units) unitDelta = compareUnits(unitValues(b), sc.units);
    if (sc.towerData) towerDelta = compareTowers(towerData(b), sc.towerData);
    compareLines('settings', settings(b), sc.settings);
    compareLines('objects', objects(scene), sc.objects);
    if (arrows) compareArrows(arrows, sc.arrowDraw);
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
    tiles: tiles.length, objects: sc.objects.length, units: sc.units?.length, unitDelta, drawOrder, breach,
    towers: sc.towerData && { towers: sc.towerData.towers.length, shots: sc.towerData.shots.length, towerDelta },
    arrows: arrows?.length };
  w.__DONE = true;
})().catch((e) => { w.__ERR = String((e && e.stack) || e); });
