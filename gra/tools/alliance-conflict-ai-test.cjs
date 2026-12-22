const assert = require('node:assert/strict');
const esbuild = require('esbuild');

async function loadPolicy() {
  const results = await Promise.all(['src/game/alliance-conflict-ai.ts', 'src/game/alliance-conflict-core.ts'].map(entryPoint =>
    esbuild.build({ entryPoints: [entryPoint], bundle: true, write: false, format: 'esm', platform: 'node' })));
  const modules = await Promise.all(results.map(result =>
    result.outputFiles[0]).map(file =>
    import(`data:text/javascript;base64,${Buffer.from(file.contents).toString('base64')}`)));
  return { ...modules[0], ...modules[1] };
}

(async () => {
  const { chooseAiForcedWarChoice, iterateForcedWarChoices } = await loadPolicy();
  const mkChoice = (retainedOwnerIds, targetId) => ({
    mode: 'forced-war', breakConsequence: 'none', retainedOwnerIds,
    obligations: [{ required: true, enemyOwnerId: targetId }],
  });
  const choices = [mkChoice([1, 3], 2), mkChoice([2, 3], 1)];
  const actualChoices = [...iterateForcedWarChoices(
    [{ ownerId: 1, kind: 'sojusz_pelny' }, { ownerId: 2, kind: 'sojusz_pelny' }, { ownerId: 3, kind: 'sojusz_defensywny' }],
    [{ attackerId: 1, victimId: 2 }],
  )];
  assert.deepEqual(actualChoices.map(choice => choice.retainedOwnerIds), [[1, 3], [2, 3]], 'core emits maximal compatible sets and preserves unrelated owner 3');

  const easy = chooseAiForcedWarChoice(choices, () => true, targetId => targetId === 1, 'easy');
  assert.deepEqual(easy.choice.retainedOwnerIds, [1, 3], 'easy ties use stable owner ordering');
  const hard = chooseAiForcedWarChoice(choices, () => true, targetId => targetId === 1, 'hard');
  assert.deepEqual(hard.choice.retainedOwnerIds, [2, 3], 'hard difficulty prefers the human target on an otherwise equal choice');

  const strategic = chooseAiForcedWarChoice(
    choices,
    targetId => targetId === 2,
    targetId => targetId === 1,
    'hard',
  );
  assert.deepEqual(strategic.choice.retainedOwnerIds, [1, 3], 'existing obligation evaluation outranks the modest human preference');

  const manyHumanTargets = {
    ...mkChoice([1, 3], 2),
    obligations: [1, 2, 3, 4, 5, 6].map(enemyOwnerId => ({ required: true, enemyOwnerId })),
  };
  const policyAdvantage = mkChoice([2, 3], 10);
  const cappedBias = chooseAiForcedWarChoice(
    [manyHumanTargets, policyAdvantage],
    targetId => targetId === 10,
    targetId => targetId < 10,
    'hard',
  );
  assert.deepEqual(cappedBias.choice.retainedOwnerIds, [2, 3], 'many human targets cannot multiply the difficulty bias past one policy point');

  const noForcedOption = chooseAiForcedWarChoice([{ ...choices[0], mode: 'accept-offer' }], () => true, () => false, 'hard');
  assert.equal(noForcedOption, null, 'AI forced-war chooser ignores offer modes');
  console.log('alliance-conflict-ai: 6 assertions passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
