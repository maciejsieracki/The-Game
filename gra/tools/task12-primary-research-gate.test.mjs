import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';
import ts from 'typescript';

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(toolsDir, '..');
const scratchDir = fs.mkdtempSync(path.join(os.tmpdir(), 'task12-primary-research-'));
try {
  const bundlePath = path.join(scratchDir, 'playerState.mjs');
  await esbuild.build({
    entryPoints: [path.join(gameDir, 'src/game/playerState.ts')],
    outfile: bundlePath,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
  });
  const playerState = await import(pathToFileURL(bundlePath));
  const techs = JSON.parse(fs.readFileSync(path.join(gameDir, 'data/tech.json'), 'utf8')).technologie;
  const buildings = JSON.parse(fs.readFileSync(path.join(gameDir, 'data/buildings.json'), 'utf8'));
  const source = fs.readFileSync(path.join(gameDir, 'src/main.ts'), 'utf8');
  const ast = ts.createSourceFile('main.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

  let runWorldEndTurnResearchArgs;
  let researchGateForOwnerBody;
  function visit(node, functionName = '') {
    if (ts.isFunctionDeclaration(node) && node.name) functionName = node.name.text;
    if (functionName === 'runWorldEndTurn' && ts.isCallExpression(node)
      && ts.isIdentifier(node.expression) && node.expression.text === 'researchStep') {
      runWorldEndTurnResearchArgs = node.arguments.map(argument => argument.getText(ast));
    }
    if (ts.isFunctionDeclaration(node) && node.name?.text === 'researchGateForOwner') {
      researchGateForOwnerBody = node.body?.getText(ast);
    }
    ts.forEachChild(node, child => visit(child, functionName));
  }
  visit(ast);
  assert.deepEqual(runWorldEndTurnResearchArgs, [
    'player', 'data.tech', 'researchGateForOwner(HUMAN_OWNER_PRIMARY)', '_menuDifficulty',
  ], 'runWorldEndTurn must research the primary state with the primary owner gate');
  assert.match(researchGateForOwnerBody ?? '', /empireBuiltIds:\s*empireBuiltIdsForOwner\(ownerId\)/);
  assert.match(researchGateForOwnerBody ?? '', /buildings:\s*data\.buildings/);
  assert.match(researchGateForOwnerBody ?? '', /empireImprovementKeys:\s*empireImprovementKeysForOwner\(ownerId\)/);

  const pismo = techs.find(tech => tech.Technologia === 'Pismo');
  assert.ok(pismo, 'Pismo tech definition must exist');
  assert.equal(pismo['wymagany budynek'], 'Cegielnia');
  assert.equal(pismo['Koszt nauki'], 180);
  function readyState(science = 10000) {
    const state = playerState.createPlayerState();
    state.tempoGry = 'szybka';
    state.zbadane = new Set(techs.filter(tech => tech.Technologia !== 'Pismo').map(tech => tech.Technologia));
    state.badana = 'Pismo';
    state.playerResearchTargetId = 'Pismo';
    state.nauka = science;
    return state;
  }
  function ownerGate(hasCegielnia) {
    return {
      empireBuiltIds: new Set(hasCegielnia ? ['cegielnia'] : []),
      buildings,
      empireImprovementKeys: new Set(),
    };
  }
  function research(state, hasCegielnia) {
    const result = playerState.researchStep(state, techs, ownerGate(hasCegielnia), 'normal');
    return {
      completed: result.completed.map(item => ({ id: item.id, cost: item.koszt })),
      science: state.nauka,
      hasPismo: state.zbadane.has('Pismo'),
    };
  }
  const expectedComplete = { completed: [{ id: 'Pismo', cost: 720 }], science: 9280, hasPismo: true };
  const expectedBlocked = { completed: [], science: 10000, hasPismo: false };

  // Two owners: primary owns the gate, secondary does not. Primary state gets the completion.
  const primaryGateOwner = readyState();
  const secondaryNoGateOwner = readyState();
  assert.deepEqual(research(primaryGateOwner, true), expectedComplete);
  assert.deepEqual(research(secondaryNoGateOwner, false), {
    completed: [], science: 10000, hasPismo: false,
  });

  // Reverse owner placement: only secondary owns the gate. The production primary state remains blocked.
  const primaryNoGateOwner = readyState();
  const secondaryGateOwner = readyState();
  assert.deepEqual(research(primaryNoGateOwner, false), expectedBlocked);
  assert.deepEqual(research(secondaryGateOwner, true), {
    completed: [{ id: 'Pismo', cost: 720 }], science: 9280, hasPismo: true,
  });

  // Single seat retains the primary player's original research behavior.
  assert.deepEqual(research(readyState(), true), expectedComplete);
  console.log(JSON.stringify({
    verdict: 'PASS',
    productionCall: runWorldEndTurnResearchArgs,
    researchGateForOwner: 'verified AST body uses ownerId-specific built IDs, buildings data, and improvement keys',
    cases: ['two owners: primary gate allows', 'two owners: secondary-only gate blocks primary', 'single seat: primary gate allows'],
    pismoBaseCost: pismo['Koszt nauki'],
    observedFastPaceCost: 720,
  }, null, 2));
} finally {
  fs.rmSync(scratchDir, { recursive: true, force: true });
}
