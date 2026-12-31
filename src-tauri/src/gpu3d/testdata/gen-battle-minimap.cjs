// Regenerates battle-minimap.json: the panel "Tempo + minimap" of the web, for real storms and for clicks and drags.
//   CIV_BATTLE_MINIMAP_WRITE=/tmp/storms.json cargo test --features gpu3d --lib the_minimap_shows_what_the_web_draws
//   node src/gpu3d/testdata/gen-battle-minimap.cjs /tmp/storms.json > src/gpu3d/testdata/battle-minimap.json
// Everything `web` comes from the code of the pin cut out of battleScene.ts and run in jsdom: the panel with its
// listeners, the data of the minimap, the camera, the speed and the pause. `storms` = moments of storms run by the
// engine. `gestures` = DOM events, what the page of the panels sends for them (`page.minimap.test.mjs` plays them on the
// real page) and where the web is one frame later (`siege_tests.rs` feeds `sent` to the real window loop).
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const modules = join(__dirname, '../../../frontend-v2/node_modules');
const { transformSync } = require(join(modules, 'esbuild'));

const pin = (file) => execFileSync('git', ['show', `07d2fbd72:gra/src/battle/${file}`],
  { encoding: 'utf8', maxBuffer: 1 << 26, cwd: __dirname });
const src = pin('battleScene.ts');
/** The text from `head` to the first line that closes it at the same depth. */
function cut(head, close) {
  const from = src.indexOf(head);
  if (from < 0 || src.indexOf(head, from + 1) >= 0) throw new Error(`not exactly one: ${head}`);
  return src.slice(from, src.indexOf(`\n${close}\n`, from) + close.length + 2);
}
const line = (re) => {
  const found = src.match(new RegExp(re, 'gm'));
  if (found?.length !== 1) throw new Error(`not exactly one: ${re}`);
  return found[0];
};
const method = (name) => cut(`  private ${name}(`, '  }');
const listener = (name) => cut(`  private readonly ${name} = (`, '  };');

/** JavaScript text of a function body that returns the class `BattleScene` with the panel of the pin. */
function webSource() {
  const module = (file) => pin(file).replace(/^export /gm, '');
  return transformSync(`
    ${module('battleHudTheme.ts')}
    ${module('battleMinimap.ts')}
    ${['BF_COLS', 'BF_ROWS', 'TILE_S', 'TEMPO_PANEL_W'].map((name) => line(`^(?:export )?const ${name}\\b.*;`).replace('export ', '')).join('\n')}
    ${cut('function cellToWorld(', '}').replace('export ', '')}
    const enum BTerrain { Plains = 0, Gate = 7 }
    const isEditableTarget = () => false;
    class BattleScene {
      ${line('^  private static readonly SPEED_STEPS = .*;')}
      ${['_buildMinimapOverlay', '_syncTempoPanelHighlight', '_syncMinimapPhaseChrome', '_collectMinimapData',
    '_computeMinimapViewport', '_drawMinimap', '_syncMinimapPosition', '_applyCamera', '_setZoomTarget', '_tickZoom',
    '_setPanKey', '_clampCamTarget', '_tickCameraPanKeys', '_togglePause', '_adjustSpeedIdx', '_setSpeedIdx',
    '_breachWallTile', '_breachGate'].map(method).join('\n')}
      ${line('^  private _cycleSpeed\\(\\).*')}
      ${listener('_onWheel')}
      ${listener('_onKeyPause')}
      /** The fields of the constructor (\`:3425-3443\`, playable zone 48 x 110, centre tile (33, 77)). */
      constructor(o) {
        Object.assign(this, {
          overlay: o.overlay, canvas: o.canvas, terrainMap: { tiles: o.tiles }, atk: o.atk ?? [], def: o.def ?? [],
          deployPhase: false, paused: false, speedIdx: 0, speedMul: 1, _manualMode: false, _camPanKeys: {},
          _minimapDragging: false, _minimapDragStart: null, wallTileHp: new Map(), siegeWallCol: o.wallCol ?? -1,
          siegeGateCol: o.gateCol ?? -1, siegeGateRow: o.gateRow ?? -1,
          camTarget: { x: 33, y: 0, z: 77 }, camDir: { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 },
          camDist: 110 * 0.92, camDistTarget: 110 * 0.92, camDistMin: 110 * 0.07, camDistMax: 156 * 1.65,
          camera: { position: { set() {} }, lookAt() {} }, playerSide: o.playerSide ?? 'atk',
        });
      }
      _isPlayerSide(side) { return side === this.playerSide; }
      _toggleManualMode() {}
      _updateSiegeHud() {} _destroyTowerAtRow() {} _spawnWallLabel() {}
      /** The camera part of one frame (\`:9279-9281\`). */
      frame() { this._tickZoom(); this._tickCameraPanKeys(); this._drawMinimap(); }
    }
    return BattleScene;`, { loader: 'ts' }).code;
}
module.exports = { webSource };
if (require.main !== module) return;

const { JSDOM } = require(join(modules, 'jsdom'));
const W = new JSDOM('<body></body>').window;
const Scene = new Function('document', 'window', webSource())(W.document, W);
/** Size of the test window and the canvas of the minimap in it, as Chromium lays them out. */
const WINDOW = { width: 480, height: 300 };
const MAP = { left: 233, top: 167, width: 226, height: 112 };
W.HTMLCanvasElement.prototype.getContext = () => null;
W.HTMLElement.prototype.setPointerCapture = () => {};
W.HTMLElement.prototype.releasePointerCapture = () => {};
Object.defineProperty(W.HTMLCanvasElement.prototype, 'clientWidth', { get: () => MAP.width });
Object.defineProperty(W.HTMLCanvasElement.prototype, 'clientHeight', { get: () => MAP.height });
W.HTMLCanvasElement.prototype.getBoundingClientRect = () => MAP;
const scene = (o) => new Scene({ overlay: W.document.body, canvas: { clientWidth: WINDOW.width, clientHeight: WINDOW.height }, ...o });

function storm(given) {
  const unit = ({ id, side }) => ({ id, side, q: 0, r: 0 });
  const s = scene({
    tiles: Array.from(given.terrain, Number), playerSide: given.playerSide, wallCol: given.wallCol,
    gateCol: given.gateCol, gateRow: given.gateRow, atk: given.units.filter((u) => u.side === 'atk').map(unit),
    def: given.units.filter((u) => u.side === 'def').map(unit),
  });
  const all = [...s.atk, ...s.def];
  const moments = given.moments.map((m) => {
    const { def } = s;
    s.def = []; // Their retreat and morale are in `units`.
    for (const row of m.walls) s._breachWallTile(row);
    if (m.gate) s._breachGate();
    s.def = def;
    m.units.forEach(([q, r, gone], i) => Object.assign(all[i], { q, r, dead: gone, removed: gone }));
    [s.camTarget.x, s.camTarget.z, s.camDist] = m.camera;
    const { terrain, units, viewport } = s._collectMinimapData();
    const opened = [...terrain].flatMap((t, i) => (String(t) === given.terrain[i] ? [] : [i]));
    if (opened.some((i) => terrain[i] !== 0)) throw new Error('a breach leaves plains');
    return { ...m, web: { opened, units: units.map((u) => [u.q, u.r, u.color === '#3a6ad0']), viewport } };
  });
  return { ...given, moments };
}

/** One step: the DOM events of one frame, then the frame. */
function gestures() {
  const s = scene({ tiles: new Array(68 * 156).fill(0) });
  s._buildMinimapOverlay();
  const box = s._minimapCanvas.parentElement;
  const buttons = { pause: s._tempoPauseBtn, slower: s._tempoMinusBtn, faster: s._tempoPlusBtn };
  let from = null;
  const { left, top, width, height } = MAP;
  const play = (e) => {
    const sent = [];
    if (e.on === 'button') {
      buttons[e.button].click();
      sent.push({ do: e.button });
    } else if (e.on === 'key') {
      if (e.key === 'p') s._onKeyPause({ key: 'p', preventDefault() {} });
      else if (e.key === 'v') s._cycleSpeed();
    } else if (e.on === 'keydown' || e.on === 'keyup') s._setPanKey(`Key${e.key.toUpperCase()}`, e.on === 'keydown');
    else if (e.on === 'wheel') s._onWheel({ deltaY: e.deltaY, preventDefault() {} });
    else {
      box.dispatchEvent(Object.assign(new W.MouseEvent(e.on, { clientX: e.x, clientY: e.y, button: e.button, buttons: e.buttons, bubbles: true }), { pointerId: 1 }));
      if (e.on === 'pointerdown') { from = e; sent.push({ do: 'grab' }); }
      if (e.on === 'pointermove' && from) sent.push({ do: 'drag', dx: (e.x - from.x) / width, dy: (e.y - from.y) / height });
      if (e.on === 'pointerup' && from) {
        const near = (e.x - from.x) ** 2 + (e.y - from.y) ** 2 < 36;
        const [col, row] = [Math.floor(((e.x - left) / width) * 68), Math.floor(((e.y - top) / height) * 156)];
        if (near && col >= 0 && row >= 0 && col < 68 && row < 156) sent.push({ do: 'go', col, row });
        from = null;
      }
    }
    return { ...e, sent };
  };
  const at = (on, x, y) => ({ on, x, y });
  const click = (x, y) => [at('pointerdown', x, y), at('pointerup', x, y)];
  /** With other buttons than the left one: the numbers a browser gives (`chromium-minimapa.mjs` of the run checks them). */
  const mouse = (on, x, y, button, buttons) => ({ on, x, y, button, buttons });
  const press = (button) => [{ on: 'button', button }];
  const key = (k) => [{ on: 'key', key: k }];
  const steps = [
    ['nothing yet', []],
    ['a move without a press', [at('pointermove', 300, 200)]],
    ['a click is the tile under the cursor', click(300, 200)],
    ['the middle', click(348, 223)],
    ['a press alone moves nothing', [at('pointerdown', 300, 200)]],
    ['a small move already drags', [at('pointermove', 303, 204)]],
    ['released 5 px away: a click there', [at('pointerup', 303, 204)]],
    ['a drag', [at('pointerdown', 340, 220), at('pointermove', 343, 221), at('pointermove', 349, 224)]],
    ['released 6 px away: no click', [at('pointermove', 346, 220), at('pointerup', 346, 220)]],
    ['a drag that goes on outside the panel', [at('pointerdown', 340, 220), at('pointermove', 420, 90), at('pointermove', 180, 40)]],
    ['a key during the drag', [{ on: 'keydown', key: 'd' }]],
    ['a move and the held key in one frame', [at('pointermove', 326, 212)]],
    ['the next move counts from the press again', [{ on: 'keyup', key: 'd' }, at('pointermove', 330, 214)]],
    ['released outside', [at('pointermove', -40, 214), at('pointerup', -40, 214)]],
    ['the camera stays outside the limits', []],
    ['a key brings it back to them', [{ on: 'keydown', key: 'a' }]],
    ['the key is up', [{ on: 'keyup', key: 'a' }]],
    ['the first tile', click(233, 167)],
    ['the last tile', click(458.9, 278.9)],
    ['the border of the minimap has no tile', click(231.5, 200)],
    ['the bottom border neither', click(300, 279.5)],
    ['the middle again', click(348, 223)],
    ['the wheel', [{ on: 'wheel', deltaY: -300 }]],
    ...Array.from({ length: 12 }, (_, i) => [`zoom ${i}`, []]),
    ['a drag while it zooms', [{ on: 'wheel', deltaY: 900 }, at('pointerdown', 340, 220), at('pointermove', 350, 230)]],
    ['released', [at('pointerup', 350, 230)]],
    ['slower at the first speed', press('slower')],
    ['faster', press('faster')],
    ['faster twice in a frame', [...press('faster'), ...press('faster')]],
    ['key V', key('v')],
    ['pause', press('pause')],
    ['faster in the pause', press('faster')],
    ['key P ends the pause of the button', key('p')],
    ['key P', key('p')],
    ['the button ends the pause of the key', press('pause')],
    ['slower and key V in a frame', [...press('slower'), ...key('v'), ...press('slower')]],
    ['to the last speed', Array.from({ length: 7 }, () => press('faster')).flat()],
    ['key V starts again', key('v')],
    ['slower stays at the first', press('slower')],
    ['key V, then slower twice', [...key('v'), ...press('slower'), ...press('slower')]],
    // Two buttons: only the first press and the last release are more than a move.
    ['a drag before the second button', [mouse('pointerdown', 340, 220, 0, 1), mouse('pointermove', 350, 230, -1, 1)]],
    ['the right button pressed too', [mouse('pointermove', 350, 230, 2, 3)]],
    ['the drag goes on with both', [mouse('pointermove', 362, 226, -1, 3)]],
    ['the left button released first', [mouse('pointermove', 362, 226, 0, 2)]],
    ['the drag goes on with the right one', [mouse('pointermove', 370, 215, -1, 2)]],
    ['the last button ends it', [mouse('pointerup', 370, 215, 2, 0)]],
    ['a move after it', [mouse('pointermove', 300, 200, -1, 0)]],
    ['a click with the right button', [mouse('pointerdown', 330, 210, 2, 2), mouse('pointerup', 330, 210, 2, 0)]],
    ['a drag with the middle button', [mouse('pointerdown', 340, 220, 1, 4), mouse('pointermove', 330, 226, -1, 4), mouse('pointerup', 330, 226, 1, 0)]],
    ['two buttons, released where the first was pressed: a click there',
      [mouse('pointerdown', 348, 223, 0, 1), mouse('pointermove', 348, 223, 2, 3), mouse('pointermove', 348, 223, 0, 2), mouse('pointerup', 348, 223, 2, 0)]],
  ];
  return steps.map(([name, events]) => {
    const played = events.map(play);
    s.frame();
    const { x, z } = s.camTarget;
    const web = {
      x, z, dist: s.camDist, viewport: s._computeMinimapViewport(),
      tempo: { paused: s.paused, speedIdx: s.speedIdx, speedMax: Scene.SPEED_STEPS.length - 1, speedMul: s.speedMul },
    };
    return { name, events: played, web };
  });
}

const { storms } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const list = (items, pad) => `[\n${items.map((v) => `${pad}${JSON.stringify(v)}`).join(',\n')}\n  ]`;
const text = storms.map((given) => {
  const { moments, ...rest } = storm(given);
  return `{${JSON.stringify(rest).slice(1, -1)}, "moments": ${list(moments, '    ')}}`;
});
process.stdout.write(`{ "window": ${JSON.stringify(WINDOW)}, "map": ${JSON.stringify(MAP)},
  "storms": [\n${text.join(',\n')}\n  ],
  "gestures": ${list(gestures(), '    ')}\n}\n`);
