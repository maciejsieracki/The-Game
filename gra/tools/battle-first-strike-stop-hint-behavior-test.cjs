'use strict';
// R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1 (Q113=B) -- test BEHAWIORALNY (prawdziwe metody BattleScene, nie regex).
// Uruchamia produkcyjne _advanceStep, _strikeOnArrival, _fullMoveRuleActive, _noteStrikeNextTurn, _tickFloatLabels
// (esbuild + vm, jak battle-collision-manual-unselected-test). Stubowane: ruch po terenie (_doMove), planer sciezki,
// cios (_doMeleeAttack), DOM (minimalny document/overlay), kamera.
// Sprawdza: napis „Cios w następnej turze” pojawia sie po zatrzymaniu przed pierwszym zderzeniem (obie strony),
// znika po zatrzasku wzwarcia / smierci jednostki; NIE pojawia sie gdy struckRound===roundNo, brak celu, jednostka
// rozbita/martwa/strzelec, oblezenie z murem, zatrzask juz ustawiony, planowanie AUTO, przewijanie; w srodowisku
// bez DOM hook nie rzuca. Mutacje strazy => CZERWONE.
// Uzycie: node tools/battle-first-strike-stop-hint-behavior-test.cjs [--mutate <nazwa>]
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const fs = require('node:fs');
const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src/battle/battleScene.ts');
const mIdx = process.argv.indexOf('--mutate');
const MUTATE = mIdx >= 0 ? process.argv[mIdx + 1] : null;

const MUTATIONS = {
  'no-siege-guard': ['this.siegeWallCol >= 0 || canShoot(ru) ||\n        ru.routed', 'canShoot(ru) ||\n        ru.routed'],
  'no-struck-guard': ['ru.struckRound === this.roundNo || !pick()', '!pick()'],
  'no-pick-guard': ['ru.struckRound === this.roundNo || !pick()', 'ru.struckRound === this.roundNo'],
  'no-latch-guard': ['this._autoBatchPlanning || this._meleeLatched || this.siegeWallCol', 'this._autoBatchPlanning || this.siegeWallCol'],
  'no-dead-guard': ['ru.routed || ru.dead || ru.removed ||', 'false ||'],
  'no-shoot-guard': ['this.siegeWallCol >= 0 || canShoot(ru) ||', 'this.siegeWallCol >= 0 ||'],
  'no-doc-guard': ["if (typeof document === 'undefined' || !this.overlay) return;", ''],
  'no-ff-guard': ['    if (this._ffActive) return;\n    // Straz srodowiska', '    // Straz srodowiska'],
  'no-hint-removal': ['(this._meleeLatched || fl.owner.dead || fl.owner.removed || fl.owner.fadingOut)', 'false'],
};

async function loadScene() {
  let source = fs.readFileSync(SRC, 'utf8');
  if (MUTATE) {
    const m = MUTATIONS[MUTATE];
    if (!m) throw new Error('nieznana mutacja ' + MUTATE);
    if (!source.includes(m[0])) throw new Error('mutacja ' + MUTATE + ' nie trafila w battleScene.ts');
    source = source.replace(m[0], m[1]);
  }
  const result = await esbuild.build({
    stdin: { contents: "import { BattleScene } from './src/battle/battleScene.ts'; module.exports = { BattleScene };", resolveDir: ROOT, sourcefile: 'stophint-entry.ts' },
    bundle: true, platform: 'node', format: 'cjs', target: 'es2020', alias: { three: path.join(ROOT, 'node_modules/three/build/three.cjs') }, write: false, logLevel: 'silent',
    plugins: [require('./lib/esbuild-raw-plugin.cjs'), { name: 'stophint', setup(build) {
      build.onLoad({ filter: /battleScene\.ts$/ }, () => ({ contents: source, loader: 'ts' }));
      for (const [filter, namespace, contents] of [
        [/brandAssets/, 'brand', 'export const civIconSvg=()=>""; export const brandIconSvg=()=>"";'],
        [/leaderPortraits/, 'leader', 'export const leaderPortraitUrl=()=>""; export const leaderName=()=>""; export const civIconIdFromCivLabel=()=>"";'],
        [/muzyka-antyczna/, 'audio', 'export const startVictoryMusic=()=>{}; export const startDefeatMusic=()=>{}; export const startBattleMusic=()=>{};'],
      ]) {
        build.onResolve({ filter }, args => ({ path: args.path, namespace }));
        build.onLoad({ filter: /.*/, namespace }, () => ({ contents, loader: 'js' }));
      }
    } }],
  });
  const mod = { exports: {} };
  const ctx = { module: mod, exports: mod.exports, require, console, process, globalThis, setTimeout, clearTimeout };
  // `document` rozwiazywany dynamicznie (global node ustawiany/kasowany przez test) -- jak w przegladarce vs node.
  Object.defineProperty(ctx, 'document', { get: () => global.document, configurable: true });
  vm.runInNewContext(result.outputFiles[0].text, ctx);
  return { BattleScene: mod.exports.BattleScene, THREE: require(path.join(ROOT, 'node_modules/three/build/three.cjs')) };
}

const key = (q, r) => `${q},${r}`;
function unit(id, side, q, r, o = {}) {
  return {
    bu: { id, nazwa: id, kategoria: o.ranged ? 'lucznik' : 'piechota', hp: 10, maxHp: 10, stats: {} },
    side, q, r, dead: false, fadingOut: false, removed: false, routed: false, acted: false,
    moveLeft: 1, moveMax: 1, rangedBase: !!o.ranged, primaryRanged: !!o.ranged,
    rangeBase: o.ranged ? 2 : 0, range: o.ranged ? 2 : 0, ammoLeft: o.ranged ? 9 : 0, ammoMax: o.ranged ? 9 : 0,
    shootingEnabled: true, mounted: false, formationRank: 0, groupId: null, playerOrder: { type: 'none' },
    unitDoctrine: null, attackDirection: 'front', struckRound: undefined,
  };
}

function makeDoc() {
  const doc = { createElement() { const el = { style: {}, textContent: '', parentNode: null }; return el; } };
  return doc;
}
function makeOverlay() {
  const kids = [];
  return { kids, appendChild(el) { kids.push(el); el.parentNode = this; }, removeChild(el) { const i = kids.indexOf(el); if (i >= 0) kids.splice(i, 1); el.parentNode = null; } };
}

function sceneFor(S, own, enemies, o = {}) {
  const { BattleScene, THREE } = S;
  const scene = Object.create(BattleScene.prototype);
  scene.atk = own; scene.def = enemies; scene.siegeWallCol = o.siege ?? -1; scene._manualMode = false; scene.finished = false;
  scene.roundNo = 1; scene.log = []; scene.occByKey = new Map([...own, ...enemies].map(u => [key(u.q, u.r), u]));
  scene._meleeLatched = !!o.latched; scene._autoBatchPlanning = o.planning ?? null; scene._ffActive = !!o.ff;
  scene._deployPlayerSideOpt = 'atk';
  scene.floatLabels = []; scene.overlay = o.noOverlay ? null : makeOverlay(); scene.vLastWall = 0; scene.terrainMap = { at: () => 0 };
  scene.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000); scene.camera.position.set(0, 20, 20); scene.camera.lookAt(0, 0, 0);
  scene.camera.updateMatrixWorld(true); scene.camera.updateProjectionMatrix();
  scene.canvas = { clientWidth: 1920, clientHeight: 1080, width: 1920, height: 1080, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1920, height: 1080 }) };
  scene._schedule = (_ms, cb) => cb();
  scene._lineAdvanceWithinCap = () => true;
  scene._compactAttackAllowsStep = () => true;
  scene._shouldAvoidAutoBacktrack = () => false;
  scene._advanceDir = () => 1;
  scene._effectiveMetaForUnit = () => ({ doctrine: 'steady' });
  scene._nearestEnemy = (ru) => {
    const en = (ru.side === 'atk' ? scene.def : scene.atk).filter(e => !e.dead && !e.removed && !e.fadingOut);
    let best = null, bd = Infinity;
    for (const e of en) { const d = Math.abs(e.q - ru.q) + Math.abs(e.r - ru.r); if (d < bd) { bd = d; best = e; } }
    return best;
  };
  scene._canAttackFrom = (ru) => { const t = scene._nearestEnemy(ru); return !!t && Math.abs(t.q - ru.q) + Math.abs(t.r - ru.r) <= 1; };
  scene._pickAdjacentTargetByPriority = (ru) => (o.noTarget ? null : (scene._canAttackFrom(ru) ? scene._nearestEnemy(ru) : null));
  scene._firstStepAlongPathToAttack = (ru) => {
    const t = scene._nearestEnemy(ru); if (!t) return null;
    const dc = Math.sign(t.q - ru.q);
    return dc !== 0 ? key(ru.q + dc, ru.r) : key(ru.q, ru.r + Math.sign(t.r - ru.r));
  };
  scene._stepToward = () => null;
  scene._doMove = (u, q, r, done) => {
    if (scene.occByKey.get(key(u.q, u.r)) === u) scene.occByKey.delete(key(u.q, u.r));
    u.q = q; u.r = r; scene.occByKey.set(key(q, r), u); u.moveLeft = Math.max(0, u.moveLeft - 1); done();
  };
  scene.strikes = [];
  scene._doMeleeAttack = (a, d, done) => { scene.strikes.push(a.bu.id + '>' + d.bu.id); done(); };
  scene._doRangedAttack = (a, d, done) => { scene.strikes.push(a.bu.id + '>' + d.bu.id); done(); };
  scene._continueAfterStrike = (_ru, _t, done) => done();
  return scene;
}

const hints = (s) => s.floatLabels.filter(f => f.stopHint);
function advance(scene, ru) { let finished = false; scene._advanceStep(ru, () => { finished = true; }); assert.ok(finished, 'tura jednostki zakonczona'); }

async function main() {
  const S = await loadScene();
  global.document = makeDoc();
  let n = 0;
  const ok = (c, m) => { assert.ok(c, m); n++; console.log('  PASS ' + m); };

  // P1/P2: zatrzymanie przed pierwszym zderzeniem -- symetrycznie dla atakujacego i obroncy.
  for (const side of ['atk', 'def']) {
    const a = unit(side + '-1', side, 0, 0);
    const e = unit(side === 'atk' ? 'def-9' : 'atk-9', side === 'atk' ? 'def' : 'atk', 2, 0);
    const s = side === 'atk' ? sceneFor(S, [a], [e]) : sceneFor(S, [e], [a]);
    ok(hints(s).length === 0, `P1(${side}): przed zbliżeniem brak oznaczenia`);
    advance(s, a);
    ok(a.q === 1 && s.strikes.length === 0, `P2(${side}): jednostka stanęła przy wrogu bez ciosu`);
    ok(hints(s).length === 1 && hints(s)[0].elem.textContent === 'Cios w następnej turze' && s.overlay.kids.length === 1,
      `P3(${side}): oznaczenie „Cios w następnej turze” widoczne po zatrzymaniu`);
    ok(s.log.length === 0, `P4(${side}): komunikat nie trafia do logu bitwy`);
    s._tickFloatLabels(5000);
    ok(hints(s).length === 1, `P5(${side}): oznaczenie trwa (bez wygasania po czasie)`);
    // pierwszy cios: zatrzask wzwarcia ustawia produkcyjna logika; tu symulujemy zatrzask i tick
    s._meleeLatched = true;
    s._tickFloatLabels(5100);
    ok(hints(s).length === 0 && s.overlay.kids.length === 0, `P6(${side}): oznaczenie znika po zatrzasku/pierwszym ciosie`);
  }

  // P7: po zatrzasku cios na dojsciu -- brak oznaczenia, jest cios.
  {
    const a = unit('atk-1', 'atk', 0, 0), e = unit('def-9', 'def', 2, 0);
    const s = sceneFor(S, [a], [e], { latched: true });
    advance(s, a);
    ok(s.strikes.length === 1 && hints(s).length === 0, 'P7: po zatrzasku cios na dojściu, brak oznaczenia');
  }

  // N0: zatrzask juz ustawiony, a _strikeOnArrival zwraca false (reczny rozkaz gracza) -> to nie regula pierwszego zblizenia
  {
    const a = unit('atk-1', 'atk', 0, 0), e = unit('def-9', 'def', 2, 0);
    const s = sceneFor(S, [a], [e], { latched: true }); s._manualMode = true;
    s._isUnitDoctrineAuto = () => false; s._isPlayerSide = (side) => side === 'atk';
    advance(s, a);
    ok(s.strikes.length === 0 && hints(s).length === 0, 'N0: zatrzask ustawiony + ręczne dowodzenie -> brak oznaczenia (to nie reguła pierwszego zbliżenia)');
  }
  // N1: struckRound===roundNo (jednostka juz uderzyla w tej rundzie) -> brak oznaczenia
  {
    const a = unit('atk-1', 'atk', 0, 0), e = unit('def-9', 'def', 2, 0);
    const s = sceneFor(S, [a], [e], { latched: true }); a.struckRound = 1;
    advance(s, a);
    ok(hints(s).length === 0, 'N1: struckRound===roundNo -> brak oznaczenia');
    const b = unit('atk-2', 'atk', 0, 0), f = unit('def-8', 'def', 2, 0);
    const s2 = sceneFor(S, [b], [f]); b.struckRound = 1;
    s2._noteStrikeNextTurn(b, () => f);
    ok(hints(s2).length === 0, 'N1b: wywołanie bezpośrednie z struckRound===roundNo -> brak oznaczenia');
  }
  // N2: brak celu
  {
    const a = unit('atk-1', 'atk', 0, 0), e = unit('def-9', 'def', 2, 0);
    const s = sceneFor(S, [a], [e], { noTarget: true });
    advance(s, a);
    ok(hints(s).length === 0, 'N2: brak celu do ciosu -> brak oznaczenia');
  }
  // N3: regula nieaktywna -- oblezenie z murem
  {
    const a = unit('atk-1', 'atk', 0, 0), e = unit('def-9', 'def', 2, 0);
    const s = sceneFor(S, [a], [e], { siege: 5 });
    advance(s, a);
    ok(hints(s).length === 0, 'N3: oblężenie z murem (reguła nieaktywna) -> brak oznaczenia');
  }
  // N4: jednostka rozbita / martwa / usunieta
  for (const flag of ['routed', 'dead', 'removed']) {
    const a = unit('atk-1', 'atk', 0, 0), e = unit('def-9', 'def', 1, 0);
    const s = sceneFor(S, [a], [e]); a[flag] = true;
    s._noteStrikeNextTurn(a, () => e);
    ok(hints(s).length === 0, `N4(${flag}): brak oznaczenia`);
  }
  // N5: strzelec
  {
    const a = unit('atk-1', 'atk', 0, 0, { ranged: true }), e = unit('def-9', 'def', 1, 0);
    const s = sceneFor(S, [a], [e]);
    s._noteStrikeNextTurn(a, () => e);
    ok(hints(s).length === 0, 'N5: strzelec -> brak oznaczenia');
  }
  // N6: planowanie AUTO (klony) i przewijanie
  {
    const a = unit('atk-1', 'atk', 0, 0), e = unit('def-9', 'def', 1, 0);
    const s = sceneFor(S, [a], [e], { planning: { intent: {} } });
    s._noteStrikeNextTurn(a, () => e);
    ok(hints(s).length === 0, 'N6a: planowanie AUTO -> brak oznaczenia');
    const s2 = sceneFor(S, [a], [e], { ff: true });
    s2._noteStrikeNextTurn(a, () => e);
    ok(hints(s2).length === 0, 'N6b: przewijanie (skip) -> brak oznaczenia');
  }
  // D1: smierc wlasciciela usuwa oznaczenie
  {
    const a = unit('atk-1', 'atk', 0, 0), e = unit('def-9', 'def', 2, 0);
    const s = sceneFor(S, [a], [e]);
    advance(s, a);
    ok(hints(s).length === 1, 'D1a: oznaczenie jest');
    a.dead = true; s._tickFloatLabels(100);
    ok(hints(s).length === 0 && s.overlay.kids.length === 0, 'D1b: śmierć jednostki usuwa oznaczenie');
  }
  // H1: srodowisko bez DOM / bez kontenera -- bez wyjatku i bez oznaczenia
  {
    const a = unit('atk-1', 'atk', 0, 0), e = unit('def-9', 'def', 2, 0);
    const s0 = sceneFor(S, [a], [e], { noOverlay: true });
    advance(s0, a);
    ok(hints(s0).length === 0, 'H1a: brak kontenera sceny -> hook wraca bez DOM');
    delete global.document;
    const b = unit('atk-2', 'atk', 0, 0), f = unit('def-8', 'def', 2, 0);
    const s1 = sceneFor(S, [b], [f]);
    advance(s1, b);
    ok(hints(s1).length === 0, 'H1b: brak document (test node) -> brak wyjątku, brak oznaczenia');
    global.document = makeDoc();
  }
  console.log(`\nRESULT: ${n} pass / 0 fail${MUTATE ? ' (mutacja ' + MUTATE + ')' : ''}`);
}

main().then(() => { process.exit(0); }, (e) => { console.log('FAIL: ' + (e && e.message ? e.message : e)); if (process.env.STOPHINT_DEBUG) console.log(e.stack); process.exit(1); });
