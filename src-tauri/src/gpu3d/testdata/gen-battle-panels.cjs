// Regenerates battle-panels.json: what the panels "wall" and "forces" of the web show in real storms of the engine.
//   CIV_BATTLE_PANELS_WRITE=/tmp/storms.json cargo test --features gpu3d --lib the_panels_show_what_the_web_counts
//   node src/gpu3d/testdata/gen-battle-panels.cjs /tmp/storms.json > src/gpu3d/testdata/battle-panels.json
// `steps` = actions of the engine per answer. `web` = states given to `updateSiegeHud1E` by the real `_updateSiegeHud`
// of the pin (cut out of battleScene.ts), called where the pin calls it; the last one of each step, without repeats.
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { transformSync } = require(join(__dirname, '../../../frontend-v2/node_modules/esbuild'));

const PIN = '07d2fbd72:gra/src/battle/battleScene.ts';
const src = execFileSync('git', ['show', PIN], { encoding: 'utf8', maxBuffer: 1 << 26, cwd: __dirname });
/** The text from `head` to the first line that closes it at the same depth. */
function cut(head, close) {
  const from = src.indexOf(head);
  if (from < 0 || src.indexOf(head, from + 1) >= 0) throw new Error(`not exactly one: ${head}`);
  return src.slice(from, src.indexOf(`\n${close}\n`, from) + close.length + 2);
}
const web = new Function('updateSiegeHud1E', 'requestAnimationFrame', transformSync(`
  ${cut('function normName(', '}')}
  ${cut('function isSiegeUnit(', '}')}
  class BattleScene {
    ${/private static readonly WALL_TILE_HP = \d+;/.exec(src)[0]}
    ${cut('  private _isCatapult(', '  }')}
    ${cut('  private _updateSiegeHud(', '  }')}
  }
  return BattleScene;`, { loader: 'ts' }).code);

const WALL_STATE = {
  'Wyłom w bramie głównej': 'gateBreached',
  'Uszkodzenie segmentu muru': 'segmentDamaged',
  'Mur miejski': 'whole',
};

function play(scene) {
  let shown = null;
  const Scene = web((state) => { shown = state; }, () => {});
  const s = Object.assign(Object.create(Scene.prototype), {
    siegeWallCol: 23, deployPhase: false, gateHp: 400, gateOpen: false, lastAttackedWallRow: -1, roundNo: 0,
    wallTileHp: new Map(scene.wallRows.map((row) => [row, Scene.WALL_TILE_HP])),
    _battleData: { cityName: scene.cityName }, atk: [], def: [], _syncSiegeHudChromeVisibility() {},
  });
  const out = [];
  const take = () => {
    if (!shown) return;
    const { breachLabel, ...rest } = shown;
    const state = { ...rest, wallState: WALL_STATE[breachLabel] };
    if (!state.wallState) throw new Error(breachLabel);
    if (JSON.stringify(state) !== JSON.stringify(out.at(-1))) out.push(state);
    shown = null;
  };
  s._updateSiegeHud(); // `_placeSiegeWall`, before `_placeUnits` (:3480, :3487)
  take();
  for (const u of scene.units) s[u.side].push({ id: u.id, bu: { stats: { Jednostka: u.Jednostka, Typ: u.Typ } } });
  const unit = (id) => [...s.atk, ...s.def].find((u) => u.id === id);
  for (const step of scene.steps) {
    for (const a of step) {
      switch (a.kind) {
        case 'turn': s.roundNo = a.roundNo; break;
        case 'kill': case 'leave': Object.assign(unit(a.id), { dead: true, removed: true }); break; // :9910
        case 'wallDamage': // :7555-7564
          s.wallTileHp.set(a.row, a.hpAfter);
          s.lastAttackedWallRow = a.row;
          s._updateSiegeHud();
          break;
        case 'wallBreach': s.wallTileHp.delete(a.row); break; // :7646
        case 'gateDamage': // :7326-7332
          s.gateHp = a.hpAfter;
          if (s.gateHp > 0) s._updateSiegeHud();
          break;
        case 'gateBreach': s.gateOpen = true; s._updateSiegeHud(); break; // :7757-7760
        default: throw new Error(a.kind);
      }
    }
    take();
  }
  return out;
}

const { scenes } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const line = (list) => `[\n${list.map((v) => `      ${JSON.stringify(v)}`).join(',\n')}\n    ]`;
const text = scenes.map((scene) => {
  const { name, cityName, units, wallRows, steps } = scene;
  return `  {
    "name": ${JSON.stringify(name)},
    "cityName": ${JSON.stringify(cityName)},
    "units": ${line(units)},
    "wallRows": ${JSON.stringify(wallRows)},
    "steps": ${line(steps)},
    "web": ${line(play(scene))}
  }`;
});
process.stdout.write(`{ "scenes": [\n${text.join(',\n')}\n] }\n`);
