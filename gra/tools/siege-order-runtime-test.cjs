'use strict';
/**
 * Portable Node probes for the siege movement boundary, same-owner nested path cache,
 * stale split panels, delayed “keep separate” callbacks, and relief. No browser required.
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const ts = require(path.join(__dirname, '..', 'node_modules', 'typescript'));
const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));
const crypto = require('node:crypto');
const GRA = path.resolve(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'siege-order-'));
let pass = 0, fail = 0;
function ok(condition, name, detail = '') {
  if (condition) { pass++; console.log('PASS ' + name); }
  else { fail++; console.error('FAIL ' + name + (detail ? ': ' + detail : '')); }
}
function extract(sf, name) {
  let found;
  function walk(n) { if (ts.isFunctionDeclaration(n) && n.name?.text === name) found = n; ts.forEachChild(n, walk); }
  walk(sf);
  if (!found) throw new Error('missing ' + name);
  return found.getText(sf);
}
function closure(source, name, context) {
  const emitted = ts.transpile(extract(source, name), { target: ts.ScriptTarget.ES2020 });
  return new Function('ctx', 'with(ctx) { ' + emitted + '; return ' + name + '; }')(context);
}
try {
  const entry = path.join(tmp, 'path-entry.ts'), bundle = path.join(tmp, 'path.cjs');
  fs.writeFileSync(entry,
    `export * from ${JSON.stringify(path.join(GRA, 'src/game/city-siege-state'))};\n` +
    `export {computePath,computeReachable,setSiegeEntryBlocker} from ${JSON.stringify(path.join(GRA, 'src/units/setup'))};\n` +
    `export {executeMarchStep,plannedMarchesFromSave} from ${JSON.stringify(path.join(GRA, 'src/game/planned-march'))};\n`);
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', outfile: bundle, logLevel: 'error', absWorkingDir: GRA, nodePaths: [path.join(GRA, 'node_modules')] });
  const M = require(bundle);
  const map = { hexes: {} };
  for (let q = -1; q <= 5; q++) map.hexes[`${q},0`] = { q, r: 0 };
  const cities = [{ id: 'siege', ownerId: 0, q: 2, r: 0, oblegane: true }];
  const unit = (id, ownerId, q) => ({ id, ownerId, q, r: 0, ruch: 5, ruchLeft: 5, category: 'miecznik' });
  const cost = () => 1, empty = new Set(), enemy = (a, b) => a !== b;
  M.setSiegeEntryBlocker((u, q, r) => M.isSiegeEntryBlocked(cities, u, q, r, enemy));
  ok(M.computePath(unit('friendly-in', 0, 1), map, 2, 0, empty, cost).length === 0, 'friendly entry is blocked');
  ok(M.computePath(unit('besieger-in', 1, 1), map, 2, 0, empty, cost).length === 0, 'besieger ordinary entry is blocked');
  ok(M.computePath(unit('defender-out', 0, 2), map, 0, 0, empty, cost).length === 0, 'defender ordinary exit is blocked');
  ok(M.computeReachable(unit('defender-reach', 0, 2), map, empty, cost).size === 0, 'reachable order from besieged hex is empty');
  const savedUnit = unit('saved-old-order', 0, 1);
  const restored = M.plannedMarchesFromSave(undefined, { 'saved-old-order': { destQ: 2, destR: 0 } }, [savedUnit], 0);
  const beforeSaved = JSON.stringify(savedUnit);
  const savedStep = M.executeMarchStep(savedUnit, restored.get(savedUnit.id), map, empty, 5, () => true, 5, undefined, cost);
  ok(restored.has(savedUnit.id) && !savedStep.ok && savedStep.movePath.length === 0 && JSON.stringify(savedUnit) === beforeSaved,
    'loaded old march order is revalidated and rejected without unit mutation');
  cities[0].oblegane = false;
  ok(M.computePath(unit('after-lift', 0, 1), map, 2, 0, empty, cost).length > 0, 'ordinary movement resumes after relief');
  cities[0].oblegane = true;
  ok(M.movementPathTouchesSiege(cities, 1, 0, [{ q: 2, r: 0 }], 2, 0), 'accepted path is rejected if its destination becomes besieged');
  ok(M.movementPathTouchesSiege(cities, 0, 0, [{ q: 1, r: 0 }, { q: 2, r: 0 }, { q: 3, r: 0 }], 3, 0), 'accepted path is rejected if siege appears on an intermediate hex');
  cities[0].oblegane = false;
  ok(!M.movementPathTouchesSiege(cities, 1, 0, [{ q: 2, r: 0 }], 2, 0), 'accepted ordinary path may complete after relief');

  // One nested path shares the active siege memo scope with its caller. Equal-owner units
  // from different origins must not share the cached answer for the same destination.
  const runOrder = (outerStart, innerStart) => {
    let nested = false, innerPath = [];
    const outer = unit('outer-' + outerStart, 0, outerStart);
    const inner = unit('inner-' + innerStart, 0, innerStart);
    M.setSiegeEntryBlocker((u, q, r) => {
      if (!nested) { nested = true; innerPath = M.computePath(inner, map, 2, 0, empty, cost); nested = false; }
      return u.q === 0 && q === 2 && r === 0;
    });
    const outerPath = M.computePath(outer, map, 2, 0, empty, cost);
    return { outerPath, innerPath };
  };
  // Use two fresh scoped orders: origin 0 is blocked at q2; origin 4 remains legal.
  const aFirst = runOrder(0, 4);
  ok(aFirst.outerPath.length === 0 && aFirst.innerPath.length > 0, 'same-owner cache keeps blocked origin first');
  const bFirst = runOrder(4, 0);
  ok(bFirst.outerPath.length > 0 && bFirst.innerPath.length === 0, 'same-owner cache keeps blocked origin second');

  const mainPath = path.join(GRA, 'src/main.ts');
  const mainText = fs.readFileSync(mainPath, 'utf8');
  const mainSf = ts.createSourceFile(mainPath, mainText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  ok(mainSf.parseDiagnostics.length === 0, 'main.ts parses after siege commit guards');
  const endTurnBody = extract(mainSf, 'endActiveHumanTurn');
  const renderBody = extract(mainSf, 'renderLoop');
  ok(endTurnBody.indexOf('movementPathTouchesSiege(') >= 0
    && endTurnBody.indexOf('movementPathTouchesSiege(') < endTurnBody.indexOf('su.q = anim.destQ;'),
  'end-turn animation snap checks siege before coordinate commit');
  ok(renderBody.indexOf('movementPathTouchesSiege(') >= 0
    && renderBody.indexOf('movementPathTouchesSiege(') < renderBody.indexOf('su.q = destQ;'),
  'animation completion checks siege before coordinate commit');
  const endTurnCancel = endTurnBody.slice(endTurnBody.indexOf('if (movementPathTouchesSiege('), endTurnBody.indexOf('} else {', endTurnBody.indexOf('if (movementPathTouchesSiege(')));
  const renderGateAt = renderBody.indexOf('if (movementPathTouchesSiege(');
  const renderCancel = renderBody.slice(renderGateAt, renderBody.indexOf('let deductedRuchAnim', renderGateAt));
  ok(endTurnCancel.includes('noteMarchStop(') && !endTurnCancel.includes('clearPlannedMarch('),
    'end-turn cancellation keeps old march order for fresh revalidation');
  ok(renderCancel.includes('noteMarchStop(') && !renderCancel.includes('clearPlannedMarch('),
    'animation cancellation keeps old march order for later legal resumption');
  const assaultBody = extract(mainSf, 'launchSiegeStormFromMap');
  ok(assaultBody.includes('showPreBattle(pbInfo') && !assaultBody.includes('startAnimatedMove('),
    'siege assault still enters its separate battle flow');
  const units = [
    { id: 'a', ownerId: 0, q: 0, r: 0, ruch: 4, ruchLeft: 4, hp: 80, stackGroupId: 'g' },
    { id: 'b', ownerId: 0, q: 0, r: 0, ruch: 4, ruchLeft: 4, hp: 70, stackGroupId: 'g' },
  ];
  let panel, hints = [];
  const city = { id: 'siege', ownerId: 9, q: 1, r: 0, oblegane: false };
  const ctx = {
    selectedId: 'a', units, cities: [city], ME: () => 0, isMe: x => x === 0,
    armyStackLimit: () => 9, stackGroupIdOf: () => 'g',
    besiegedCityAtHex: (cs, q, r) => cs.find(c => c.q === q && c.r === r && c.oblegane) ?? null,
    showHintMessage: x => hints.push(x), visibleStackOnHex: () => units,
    findSplitDestHexes: (_xs, q, r) => [{ q: q + 1, r, label: 'adjacent' }], splitTargetPassable: () => () => true, isHexPassableForUnit: () => true,
    unitsForViewer: xs => xs, cityAtUnit: () => undefined, stackFreeSlots: () => 9,
    map: { hexes: { '0,0': { widocznosc: { '0': 'widoczny' }, terenBazowy: 'Laka' }, '1,0': { widocznosc: { '0': 'widoczny' }, terenBazowy: 'Laka' }, '1,-1': { widocznosc: { '0': 'widoczny' }, terenBazowy: 'Laka' }, '0,-1': { widocznosc: { '0': 'widoczny' }, terenBazowy: 'Laka' }, '-1,0': { widocznosc: { '0': 'widoczny' }, terenBazowy: 'Laka' }, '-1,1': { widocznosc: { '0': 'widoczny' }, terenBazowy: 'Laka' }, '0,1': { widocznosc: { '0': 'widoczny' }, terenBazowy: 'Laka' } } },
    keyOf: (q, r) => q + ',' + r, canUnitOccupyCityHex: () => true, isUnitVisibleToViewer: () => true, TEREN_LABEL_PL: {}, mergeUnitRow: x => x,
    planSplitAgainstHiddenAmbush: () => ({ kind: 'clear' }), areEnemyOwners: (a, b) => a !== b, stackLimitBlockMessage: n => 'limit ' + n,
    ownUnitCountAt: (xs, ownerId, q, r, except) => xs.filter(u => u.ownerId === ownerId && u.q === q && u.r === r && !except.has(u.id)).length,
    assignSharedStackGroupId: xs => { for (const x of xs) x.stackGroupId = 'split'; }, releaseSplitFromSiege: () => undefined,
    unitWithStackRuch: (_u, xs) => xs[0], moveCostFnForUnit: () => () => 1, occupiedForMove: () => new Set(), splitMoveCost: () => 1,
    deductStackRuchLeft: (xs, n) => { for (const x of xs) x.ruchLeft -= n; }, checkBarbCampDestroyedAt: () => false, sweepFortCaptures: () => {},
    tryAutoCaptureEmptyCityAt: () => false, refreshFog: () => {}, selectPlayerUnit: () => {}, refreshD1bHud: () => {}, showArmySplitPanel: x => { panel = x; },
  };
  const openSplit = closure(mainSf, 'openSplitPanelForSelected', ctx);
  units.forEach(u => { u.q = 1; }); city.oblegane = true;
  openSplit();
  ok(panel === undefined, 'split panel does not open on active siege hex');
  city.oblegane = false; units.forEach(u => { u.q = 0; }); openSplit();
  const splitCallback = panel.onSplit;
  city.oblegane = true;
  const staleBefore = JSON.stringify(units);
  splitCallback(['a'], 1, 0);
  ok(JSON.stringify(units) === staleBefore, 'stale split callback rejects newly besieged destination without mutation');

  const armyPath = path.join(GRA, 'src/game/armyMerge.ts');
  const armyText = fs.readFileSync(armyPath, 'utf8');
  const armySf = ts.createSourceFile(armyPath, armyText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const can = new Function(ts.transpile(extract(armySf, 'canResolveSeparateReturn').replace(/^export\s+/, ''), { target: ts.ScriptTarget.ES2020 }) + '; return canResolveSeparateReturn;')();
  const moved = [{ q: 4, r: 0 }, { q: 5, r: 0 }];
  ok(!can(moved, 2, 0, (q, r) => q === 2 || (q === 5 && r === 0)), 'delayed separate return blocks target or any member on siege hex');
  ok(can(moved, 1, 0, () => false), 'delayed separate return remains legal after relief');
  M.setSiegeEntryBlocker(null);
  console.log(`SUMMARY pass=${pass} fail=${fail}`);
  process.exitCode = fail ? 1 : 0;
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
