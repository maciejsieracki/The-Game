'use strict';
// R-WEB-BATTLE-MANUAL-MODE-AI-PLAYS-LIKE-AUTO-Q1 (Q90, zarzut obrony nr 3): w bitwie RECZNEJ jednostka gracza bez rozkazu
// (playerOrder 'none') NIE wykonuje doktryny nawet przy domyslnym autoPlay grupy; w bitwie AUTO zachowanie bez zmian.
// Test na scenie ze stubami (esbuild + vm, jak battle-manual-orders-full-move-test.cjs).
// Uzycie:  node tools/battle-manual-q90-player-no-doctrine-test.cjs             -> zielony na kodzie
//          node tools/battle-manual-q90-player-no-doctrine-test.cjs --mutate   -> mutacja: usuniety warunek _manualMode (ma byc CZERWONY)
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const fs = require('node:fs');
const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));
const ROOT = path.resolve(__dirname, '..');
const MUTATE = process.argv.includes('--mutate');
const MUTATE_Q71 = process.argv.includes('--mutate-q71');
const MUTATE_SIDE = process.argv.includes('--mutate-siege-side');
const SRC = path.join(ROOT, 'src/battle/battleScene.ts');

async function loadScene() {
  const original = fs.readFileSync(SRC, 'utf8');
  const needle = 'if (!this._manualMode && this._isUnitDoctrineAuto(ru)) {';
  let source = MUTATE ? original.split(needle).join('if (this._isUnitDoctrineAuto(ru)) {') : original;
  if (MUTATE && source === original) throw new Error('mutacja nie trafila w battleScene.ts');
  // mutacja strony (_performSiegeManualOrder): usuniety warunek !(_manualMode && _isPlayerSide) w doctrineAuto (ma byc CZERWONY w tescie 5)
  const sideClause = ' && !(this._manualMode && this._isPlayerSide(ru.side));';
  if (MUTATE_SIDE) { source = source.split(sideClause).join(';'); if (source === original) throw new Error('mutacja strony nie trafila'); }
  // mutacja Q71: AI w bitwie recznej bez doktryn (stara galaz: blok pomijany dla obu stron)
  const q71 = '(!this._manualMode || enemyDoctrineInManual)';
  if (MUTATE_Q71) { source = source.split(q71).join('!this._manualMode'); if (source === original) throw new Error('mutacja Q71 nie trafila'); }
  const result = await esbuild.build({
    stdin: { contents: "import { BattleScene } from './src/battle/battleScene.ts'; module.exports = { BattleScene };", resolveDir: ROOT, sourcefile: 'q90-entry.ts' },
    bundle: true, platform: 'node', format: 'cjs', target: 'es2020', alias: { three: path.join(ROOT, 'node_modules/three/build/three.cjs') }, write: false, logLevel: 'silent',
    plugins: [require('./lib/esbuild-raw-plugin.cjs'), { name: 'q90', setup(build) {
      build.onLoad({ filter: /battleScene\.ts$/ }, () => ({ contents: source, loader: 'ts' }));
      for (const [filter, namespace, contents] of [[/brandAssets/, 'brand', 'export const civIconSvg=()=>""; export const brandIconSvg=()=>"";'], [/leaderPortraits/, 'leader', 'export const leaderPortraitUrl=()=>""; export const leaderName=()=>""; export const civIconIdFromCivLabel=()=>""; export default {};']]) {
        build.onResolve({ filter }, args => ({ path: args.path, namespace })); build.onLoad({ filter: /.*/, namespace }, () => ({ contents, loader: 'js' }));
      }
    } }],
  });
  const mod = { exports: {} };
  vm.runInNewContext(result.outputFiles[0].text, { module: mod, exports: mod.exports, require, console, process, globalThis, setTimeout, clearTimeout });
  return mod.exports.BattleScene;
}

function unit(id, side, q, r) {
  return { bu: { id, nazwa: id, kategoria: 'piechota', hp: 10, maxHp: 10, stats: {} }, side, q, r, dead: false, removed: false, routed: false, fadingOut: false,
    acted: false, moveLeft: 3, moveMax: 3, rangedBase: false, range: 0, shootingEnabled: true, mounted: false, groupId: 'g1', playerOrder: { type: 'none' } };
}

function sceneFor(BattleScene, manual, own) {
  const s = Object.create(BattleScene.prototype);
  s._manualMode = manual; s.siegeWallCol = -1; s.busy = false; s.finished = false;
  s.atk = own; s.def = []; s.moves = []; s.doctrineCalls = 0;
  s._isPlayerSide = side => side === 'atk';
  s._refreshQueuedOrderVisuals = () => {};
  s._isUnitDoctrineAuto = () => true;                       // domyslne autoPlay grupy = true
  s._effectiveMetaForUnit = () => ({ doctrine: 'steady', autoPlay: true });
  s._executeGroupDoctrineStep = (_ru, _meta, done) => { s.doctrineCalls++; done(); return true; };
  s._doMove = (u, q, r, done) => { u.q = q; u.r = r; s.moves.push(`${q},${r}`); done(); };
  return s;
}

(async () => {
  const BattleScene = await loadScene();
  const proto = BattleScene.prototype;
  const results = [];

  // 1. Reczna: jednostka gracza bez rozkazu z domyslnym autoPlay -> brak doktryny, brak ruchu, jedno done().
  {
    const u = unit('gracz-bez-rozkazu', 'atk', 3, 10);
    const s = sceneFor(BattleScene, true, [u]);
    let done = 0;
    proto._performPlayerOrder.call(s, u, () => { done++; });
    results.push({ test: 'manual-player-none-no-doctrine', doctrineCalls: s.doctrineCalls, moves: s.moves.length, done });
    assert.equal(s.doctrineCalls, 0, 'reczna: doktryna nie jest wykonywana dla jednostki gracza bez rozkazu (Q90)');
    assert.equal(s.moves.length, 0, 'reczna: brak ruchu bez rozkazu gracza');
    assert.equal(done, 1, 'aktywacja konczy sie jednym done()');
  }

  // 2. AUTO (kontrola): ta sama jednostka bez rozkazu w trybie AUTO nadal wykonuje doktryne.
  {
    const u = unit('gracz-auto', 'atk', 3, 10);
    const s = sceneFor(BattleScene, false, [u]);
    proto._performPlayerOrder.call(s, u, () => {});
    results.push({ test: 'auto-player-none-doctrine-kept', doctrineCalls: s.doctrineCalls });
    assert.equal(s.doctrineCalls, 1, 'AUTO: zachowanie doktryny bez zmian');
  }

  // 3. Z6/Q99=A: zablokowana jednostka gracza nie przyjmuje rozkazu ataku na innego wroga i pokazuje komunikat.
  {
    const blocked = unit('zablokowana', 'atk', 3, 10);
    const binder = unit('wiazacy', 'def', 4, 10);
    const other = unit('inny-wrog', 'def', 3, 11);
    const s = sceneFor(BattleScene, true, [blocked]);
    s.def = [binder, other];
    const feedback = [];
    s._showOrderFeedback = msg => feedback.push(msg);
    s._collectOrderUnitIds = () => ['zablokowana'];
    s._findPlayerUnit = id => (id === 'zablokowana' ? blocked : null);
    s._liveEngagers = u => (u === blocked ? [binder] : []);
    s._enemyRoster = () => [{ bu: other.bu }, { bu: binder.bu }];
    s._queuedOrderUnitIds = new Set();
    s._disposeQueuedOrderArrows = () => {};
    s._executeUnitsImmediate = () => {};
    s._advanceToNextBattleUnit = () => {};
    proto._issueBattleAttack.call(s, other.bu.id, false);
    results.push({ test: 'blocked-unit-refuses-other-target', playerOrder: blocked.playerOrder, feedback });
    assert.equal(blocked.playerOrder.type, 'none', 'zablokowana jednostka nie przyjmuje rozkazu ataku na innego wroga (Z6/Q99=A)');
    assert.ok(feedback.some(m => m.includes('ZBLOKOWANA')), 'komunikat o odrzuconym rozkazie dla zablokowanej jednostki');
  }

  // 4. Q71=B: AI (strona przeciwna graczowi) w bitwie RECZNEJ stosuje doktryne jak w AUTO.
  {
    const enemy = unit('wrog-ai', 'def', 6, 10);
    const s = sceneFor(BattleScene, true, []);
    s.def = [enemy]; s.atk = [];
    s._applyTerrainRange = () => {};
    s._engagedLockStep = () => false;
    s._paceCapFor = () => Infinity;
    let done = 0;
    s._activateUnit.call(s, enemy, () => { done++; });
    results.push({ test: 'manual-ai-enemy-doctrine', doctrineCalls: s.doctrineCalls, done });
    assert.equal(s.doctrineCalls, 1, 'reczna: AI stosuje doktryne jak w AUTO (Q71=B)');
  }


  // 5. Q90 (strona bitwy zwarciowej przy murze): jednostka gracza bez rozkazu w bitwie RECZNEJ przy zamknietym murze
  //    nie wchodzi w doktryne (warunek w _performSiegeManualOrder), ale bezczynny strzelec nadal strzela do celu w zasiegu.
  {
    const shooter = unit('strzelec-gracza', 'atk', 3, 10);
    shooter.rangedBase = true; shooter.ammoLeft = 3; shooter.range = 3;
    const target = unit('cel-ai', 'def', 6, 10);
    const s = sceneFor(BattleScene, true, [shooter]);
    s.def = [target];
    s.siegeWallCol = 5;
    let attacks = 0;
    s._trySiegeTowerClimb = () => false;
    s._siegeInfantryToTowerStep = () => false;
    s._rangedTargetInRange = () => target;
    s._doAttack = (u, t, done) => { attacks++; done(); };
    let done = 0;
    const handled = proto._performSiegeManualOrder.call(s, shooter, shooter.playerOrder, () => { done++; });
    results.push({ test: 'manual-player-siege-idle-shooter', handled, attacks, doctrineCalls: s.doctrineCalls });
    assert.equal(s.doctrineCalls, 0, 'reczna przy murze: brak doktryny dla jednostki gracza bez rozkazu (Q90)');
    assert.equal(attacks, 1, 'reczna przy murze: bezczynny strzelec gracza strzela do celu w zasiegu (warunek strony Q90)');
    assert.equal(handled, true, 'strzal obslugiwany przez galaz oblezniczą');
  }

  console.log(JSON.stringify(results, null, 2));
  console.log(`battle-manual-q90-player-no-doctrine-test${MUTATE ? ' (MUTACJA)' : ''}: passed`);
})().catch(err => { console.error(err.stack || err); process.exit(1); });
