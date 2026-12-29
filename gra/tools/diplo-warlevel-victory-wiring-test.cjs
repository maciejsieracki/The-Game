'use strict';
/** Production event wiring regression: difficulty-scaled alliance progress must reach the battle event once. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const ts = require(path.resolve(__dirname, '..', 'node_modules', 'typescript'));
const GRA = path.resolve(__dirname, '..');
const ENTRY = path.join(__dirname, '.diplo-warlevel-victory-entry.ts');
const BUNDLE = path.join(__dirname, '.diplo-warlevel-victory-bundle.cjs');

(async () => {
  fs.writeFileSync(ENTRY, `export { applyDiplomaticEvent, computeTickZaufanieDelta, getEffectiveDiplomacyParams, militaryWinRespectPair, diplomacyAllianceStrengthAdjust, diplomacyAllianceMinZaufanie, diplomacyAllianceMinRelacja, allianceCoreMet } from '../src/game/diplomacy';\nexport { setDiplomacyWarLevel } from '../src/game/diplomacy-war-level';\n`, 'utf8');
  await esbuild.build({ entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', outfile: BUNDLE, absWorkingDir: GRA, logLevel: 'silent', loader: { '.json': 'json' } });
  const { applyDiplomaticEvent, computeTickZaufanieDelta, getEffectiveDiplomacyParams, militaryWinRespectPair, diplomacyAllianceStrengthAdjust, diplomacyAllianceMinZaufanie, diplomacyAllianceMinRelacja, allianceCoreMet, setDiplomacyWarLevel } = require(BUNDLE);
  const mainPath = path.join(GRA, 'src/main.ts');
  const mainText = fs.readFileSync(mainPath, 'utf8');
  const ast = ts.createSourceFile(mainPath, mainText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const wanted = new Set(['applyDiploEventTracked', 'applyMilitaryWinRespectEvent']);
  const declarations = new Map();
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name && wanted.has(node.name.text)) declarations.set(node.name.text, node.getText(ast));
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.equal(declarations.size, wanted.size, 'AST finds both actual production main functions');
  const compiled = ts.transpileModule([...declarations.values()].join('\n\n'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;

  function runVictory(level, difficulty) {
    setDiplomacyWarLevel(level);
    const relation = { zaufanie: 50, respekt: 20, status: 'pokoj' };
    let next = relation;
    const factors = [];
    const env = {
      isHuman: id => id === 0,
      isBarbarian: id => id < 0,
      getWiarygodnosc: () => 1,
      applyDiplomaticEvent,
      recordDiploFactor: (_a, _b, key, delta) => factors.push({ key, delta }),
      _diplomacyParams: () => getEffectiveDiplomacyParams(difficulty),
      getDiploRelation: () => relation,
      setDiploRelation: (_a, _b, value) => { next = value; },
      militaryWinRespectPair,
    };
    const params = Object.keys(env).map(key => env[key]);
    const { applyMilitaryWinRespectEvent } = new Function(...Object.keys(env), compiled + '\nreturn { applyMilitaryWinRespectEvent };')(...params);
    applyMilitaryWinRespectEvent([{ ownerId: 0 }], [{ ownerId: 1 }], 'atakujacy');
    return { delta: next.respekt - relation.respekt, factors, params: getEffectiveDiplomacyParams(difficulty) };
  }

  const results = [
    ['latwa', 5], ['normalna', 2.5], ['trudna', 5 / 3],
  ].map(([level, expected]) => {
    const result = runVictory(level, 'normal');
    assert.ok(Math.abs(result.delta - expected) < 1e-9, `${level}: actual wired victory delta ${result.delta} equals existing scaled value ${expected}`);
    assert.ok(result.factors.some(f => f.key === 'wygrana_bitwa_respekt' && Math.abs(f.delta - expected) < 1e-9), `${level}: factor log records actual scaled delta once`);
    return { level, expected, actual: result.delta, factors: result.factors };
  });

  setDiplomacyWarLevel('trudna');
  const normal = getEffectiveDiplomacyParams('normal');
  const hard = getEffectiveDiplomacyParams('hard');
  assert.equal(normal.progSojuszRelacja, 130, 'normal alliance relation threshold remains existing 130');
  assert.equal(normal.progSojuszZaufanie, 90, 'normal alliance trust threshold remains existing 90');
  assert.equal(hard.progSojuszRelacja, 130, 'alliance relation core remains fixed at 130 on hard');
  assert.equal(hard.progSojuszZaufanie, 90, 'alliance trust core remains fixed at 90 on hard');
  assert.equal(hard.progNapRelacja, 120, 'other treaty threshold keeps its existing hard +10');
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const p = getEffectiveDiplomacyParams(difficulty);
    const strength = diplomacyAllianceStrengthAdjust(3, 0, 100, p);
    assert.equal(diplomacyAllianceMinZaufanie(strength, 3, p), 90, `${difficulty}: military advantage cannot lower alliance trust to 83/85`);
    assert.equal(diplomacyAllianceMinRelacja(110, p), 130, `${difficulty}: adjusted relation cannot lower fixed alliance floor`);
    assert.equal(diplomacyAllianceMinRelacja(150, p), 130, `${difficulty}: aggressor/adjusted relation cannot raise alliance core`);
    assert.equal(allianceCoreMet(80, 120, 130, p, 0, true, { zaufanie: 50, relacja: 50 }), false,
      `${difficulty}: shared war and shared-enemy relief do not waive formal alliance 130/90`);
  }
  assert.ok(Math.abs(hard.wygraBitwa_respekt - 5 / 3) < 1e-9, 'global hard does not double-scale the war-level battle bonus');
  const trust = ['latwa', 'normalna', 'trudna'].map(level => {
    setDiplomacyWarLevel(level);
    const delta = computeTickZaufanieDelta({ pokojTrustTier: 'sojusz' }, false, 50);
    return { level, delta };
  });
  assert.deepEqual(trust.map(x => x.delta), [3, 1.5, 1], 'existing active-alliance trust per-turn bonus is reduced once by war level');
  console.log('PASS production AST wiring, no double scaling, fixed alliance core, other treaty scaling, alliance trust progression');
  console.log(JSON.stringify({ victory: results, thresholds: { normal: [normal.progSojuszRelacja, normal.progSojuszZaufanie], hard: [hard.progSojuszRelacja, hard.progSojuszZaufanie] }, trust }, null, 2));
})().catch(err => { console.error(err.stack || err); process.exitCode = 1; })
  .finally(() => { for (const file of [ENTRY, BUNDLE]) { try { fs.unlinkSync(file); } catch {} } });
