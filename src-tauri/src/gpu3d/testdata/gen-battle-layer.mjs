// Regenerates battle-layer.json: the unit under the cursor, the numbers of damage and the card of the web, for the
// moments of real storms (R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225). From src-tauri:
//   npm install --prefix DIR three@0.169.0 esbuild@0.24.0
//   CIV_BATTLE_LAYER_WRITE=/tmp/storms.json cargo test --features gpu3d --lib the_unit_under_the_cursor
//   node src/gpu3d/testdata/gen-battle-layer.mjs /tmp/storms.json DIR > src/gpu3d/testdata/battle-layer.json
// The whole BattleScene of the pin runs on the real three.js with the shims of rust-port/renderer/tests/fixtures/battle3d
// (no DOM, no WebGL). The scene is built by its constructor; then each moment puts the tiles, the units (tile, model,
// HP, morale, ammunition) and the camera where the port has them and asks the pin: `_pickUnitAtScreen`,
// `_spawnDamageLabel` / `_spawnWallLabel` + `_tickFloatLabels`, `_unitTooltipHtml`.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PIN = '07d2fbd72';

/** The pin as one file `out`; `browser` = a script with the global `WEB`, on the DOM of the page. */
export async function bundlePin(packages, work, out, browser = false) {
  const top = resolve(import.meta.dirname, '../../../..');
  execFileSync('sh', ['-c', `git archive ${PIN} gra/src gra/data | tar x -C "${work}"`], { cwd: top });
  for (const file of ['dom_stub.ts', 'three_shim.ts']) copyFileSync(join(top, 'rust-port/renderer/tests/fixtures/battle3d', file), join(work, file));
  writeFileSync(join(work, 'entry.ts'), `${browser ? '' : "import './dom_stub';\n"}export * as THREE from 'three';\nexport { BattleScene } from './gra/src/battle/battleScene';\n`);
  const { build } = createRequire(join(packages, 'x.js'))('esbuild');
  await build({
    entryPoints: [join(work, 'entry.ts')], outfile: out, bundle: true, logLevel: 'error',
    ...(browser ? { platform: 'browser', format: 'iife', globalName: 'WEB' } : { platform: 'node', format: 'esm' }),
    nodePaths: [join(packages, 'node_modules')],
    plugins: [{ name: 'pin', setup(b) {
      b.onResolve({ filter: /^three$/ }, ({ importer }) => (/battleScene\.ts$/.test(importer) ? { path: join(work, 'three_shim.ts') } : undefined));
    } }],
    define: { 'import.meta.glob': '__glob', 'import.meta.env': '__env' },
    banner: { js: 'var __glob = () => ({}); var __env = { DEV: false };' },
    loader: Object.fromEntries(['png', 'svg', 'jpg', 'webp', 'mp3', 'ogg', 'css'].map((e) => [`.${e}`, 'empty'])),
  });
  const data = (name) => JSON.parse(readFileSync(join(work, 'gra/data', name), 'utf8'));
  return { stats: data('units.json'), terrainCombat: data('terrain-combat.json') };
}

/** Puts scenes of the pin where the port stands. Also runs as text in a browser, so it uses only its arguments. */
export function driver({ BattleScene }, { stats, terrainCombat }) {
  /** The tiles of the engine, before the scene is built from them. */
  let tiles;
  const field = BattleScene.prototype._buildBattlefield;
  BattleScene.prototype._buildBattlefield = function build(...args) {
    this.terrainMap.tiles.set(tiles);
    return field.apply(this, args);
  };
  const unitOf = (s, id) => [...s.atk, ...s.def].find((u) => u.bu.id === String(id));

  /** The scene of a storm; `canvas` replaces the one of the scene. */
  function open({ setup }, canvas) {
    tiles = Uint8Array.from(setup.grid.tiles);
    const units = (side) => setup.units.filter((u) => u.side === side).map((u) => ({
      id: String(u.id), nazwa: u.modelName, kategoria: u.category, ownerColor: u.ownerColor, hp: u.hp, maxHp: u.maxHp,
      stats: stats.find((row) => row.Jednostka === u.modelName),
    }));
    const s = new BattleScene({
      attacker: units('atk'), defender: units('def'), teren: 'wzgorza', data: { terrainCombat },
      siege: { civ: setup.siegeCiv, defCiv: setup.siegeCiv, builtBuildingIds: ['mury'] },
    });
    s.playerSide = setup.playerSide;
    if (canvas) s.canvas = canvas;
    let size = [300, 150];
    s.renderer.getSize = (v) => v.set(...size);
    s.renderer.setSize = (w, h) => { size = [w, h]; };
    s._syncRendererSize();
    if (s.atk.length + s.def.length !== setup.units.length) throw new Error('other units');
    for (const u of setup.units) {
      const ru = unitOf(s, u.id);
      if (!ru || ru.ammoBarShown !== (u.ammoMax !== null) || ru.side !== u.side) throw new Error(`unit ${u.id}`);
      ru.moraleMax = u.moraleMax;
    }
    return s;
  }

  /** The battlefield of a moment, drawn. */
  function stand(s, m) {
    s.terrainMap.tiles.set(Uint8Array.from(m.tiles, Number));
    s.occByKey.clear();
    for (const u of m.units) {
      const ru = unitOf(s, u.id);
      Object.assign(ru, { q: u.q, r: u.r, dead: u.gone, removed: u.gone, routed: u.routed, onWallWalkway: u.wall, morale: u.morale, ammoLeft: u.ammo ?? Infinity });
      ru.bu.hp = u.hp;
      ru.group.position.set(...u.at);
      ru.group.rotation.y = u.yaw;
      if (!u.gone && !u.routed) s.occByKey.set(`${u.q},${u.r}`, ru);
    }
    [s.camTarget.x, s.camTarget.z, s.camDist] = m.camera;
    s._applyCamera();
    s.scene.updateMatrixWorld();
    s.camera.updateMatrixWorld();
  }

  /** The numbers alive in a moment, as `_tickFloatLabels` leaves them: the elements. */
  function labels(s, m) {
    const player = s._playerControlSide();
    for (const { elem } of s.floatLabels) elem.remove?.();
    s.floatLabels = [];
    for (const { kind, loss, at, start } of m.labels.list) {
      s.vLastWall = start;
      const [q, r] = [Math.round(at[0]), Math.round(at[2])];
      const side = (kind === 'own') === (player === 'atk') ? 'atk' : 'def';
      if (kind === 'wall') s._spawnWallLabel(q, r, `${loss} (mur)`, '#ff8800');
      else if (kind === 'wallFallen') s._spawnWallLabel(q, r, 'MUR WYBURZONY!', '#ff4400');
      else s._spawnDamageLabel({ q, r, side }, -Number(loss));
    }
    const made = s.floatLabels.map((l) => l.elem);
    s._tickFloatLabels(m.wallNow);
    if (s.floatLabels.length !== made.length) throw new Error('a dead label');
    return made;
  }
  return { open, stand, labels, unitOf };
}

const WINDOW = { width: 480, height: 300 };

async function main([input, packages]) {
  const work = mkdtempSync(join(tmpdir(), 'battle-layer-'));
  process.on('exit', () => rmSync(work, { recursive: true, force: true }));
  const data = await bundlePin(packages, work, join(work, 'web.mjs'));
  const web = await import(pathToFileURL(join(work, 'web.mjs')));
  if (web.THREE.REVISION !== '169') throw new Error(`three r${web.THREE.REVISION}`);
  const { open, stand, labels, unitOf } = driver(web, data);

  /** The labels on elements with a real `style` and `textContent`. */
  function labelsOf(s, moment) {
    const { document } = globalThis;
    globalThis.document = { createElement: () => ({ style: {} }) };
    try {
      return labels(s, moment).map(({ textContent, style }) => ({ text: textContent, style }));
    } finally {
      globalThis.document = document;
    }
  }
  function storm(given) {
    const box = { left: 0, top: 0, right: WINDOW.width, bottom: WINDOW.height, ...WINDOW };
    const s = open(given, { clientWidth: WINDOW.width, clientHeight: WINDOW.height, style: {}, getBoundingClientRect: () => box });
    const ground = [...s.terrainMap.tiles];
    const sweep = given.sweep.map((entry) => {
      const ru = unitOf(s, entry.unit);
      const put = (q, r, kind) => { s.terrainMap.tiles[r * 68 + q] = kind; };
      for (const [dq, dr] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) put(ru.q + dq, ru.r + dr, 0);
      put(ru.q, ru.r, entry.kind % 8);
      if (entry.kind === 8) put(ru.q, ru.r + 1, 4);
      const row = s._unitTooltipHtml(ru).match(/>Teren<\/span><span style="color:(.*?);flex:1;">(.*?)<\/span>/); // i18n-allow: text of the web pin
      s.terrainMap.tiles.set(ground);
      return { ...entry, web: row ? { color: row[1], text: row[2] } : null };
    });
    const moments = given.moments.map((m) => {
      stand(s, m);
      const found = m.cursors.map(([x, y]) => s._pickUnitAtScreen(x, y)?.bu.id ?? null);
      return {
        cursors: m.cursors, wallNow: m.wallNow, labels: m.labels, view: m.view, card: m.card,
        web: { found, labels: labelsOf(s, m), card: s._unitTooltipHtml(unitOf(s, m.card.unit)) },
      };
    });
    return { name: given.name, sweep, moments };
  }

  const { storms } = JSON.parse(readFileSync(input, 'utf8'));
  const lines = (items) => `[\n${items.map((v) => `    ${JSON.stringify(v)}`).join(',\n')}\n  ]`;
  const text = storms.map(storm).map((s) => `{"name": ${JSON.stringify(s.name)}, "sweep": ${lines(s.sweep)}, "moments": ${lines(s.moments)}}`);
  process.stdout.write(`{ "window": ${JSON.stringify(WINDOW)}, "storms": [\n${text.join(',\n')}\n] }\n`);
}
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2).map((p) => resolve(p)));
