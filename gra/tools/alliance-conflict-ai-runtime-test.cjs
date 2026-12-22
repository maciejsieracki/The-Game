const assert = require('node:assert/strict');
const esbuild = require('esbuild');

async function loadModules() {
  const entries = [
    'src/game/alliance-conflict-ai-runtime.ts',
    'src/game/alliance-conflict-ai.ts',
    'src/game/alliance-conflict-core.ts',
    'src/game/diplomacy-treaties.ts',
    'src/game/alliance-war-join-loop.ts',
  ];
  const modules = await Promise.all(entries.map(async entryPoint => {
    const result = await esbuild.build({ entryPoints: [entryPoint], bundle: true, write: false, format: 'esm', platform: 'node' });
    return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].contents).toString('base64')}`);
  }));
  return Object.assign({}, ...modules);
}

(async () => {
  const {
    runAiAllianceConflictCascade,
    commitAiForcedWarChoice,
    chooseAiForcedWarChoice,
    iterateForcedWarChoices,
    allianceObligationsForWarDeclaration,
    runAllianceWarJoinLoop,
  } = await loadModules();
  const A = 1, B = 2, X = 3, Y = 4, Z = 5;
  const deal = (id, rodzaj, a, b) => ({ id, rodzaj, strony: a < b ? [a, b] : [b, a], wygasaTura: null });
  let deals = [
    deal('xa', 'sojusz_defensywny', X, A),
    deal('xb', 'sojusz_pelny', X, B),
    deal('xy', 'sojusz_pelny', X, Y),
    deal('ya', 'sojusz_pelny', Y, A),
    deal('yb', 'sojusz_defensywny', Y, B),
    deal('za', 'sojusz_pelny', Z, A),
  ];
  const wars = [{ attackerId: A, victimId: B }];
  const declarationEvents = [];
  const cascade = { visitedOwnerWarKeys: new Set() };
  const allAi = [X, Y, Z];
  const atWar = (a, b) => wars.some(w => (w.attackerId === a && w.victimId === b) || (w.attackerId === b && w.victimId === a));
  const formal = (a, b) => deals.find(d => d.strony[0] === Math.min(a, b) && d.strony[1] === Math.max(a, b))?.rodzaj ?? null;
  const pairKey = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`;
  const startWar = (attackerId, victimId, source) => {
    if (atWar(attackerId, victimId)) return;
    wars.push({ attackerId, victimId });
    declarationEvents.push({ attackerId, victimId, source });
  };

  function applyPair(attackerId, victimId, sharedContext) {
    const conflictOwners = allAi.filter(ownerId => formal(ownerId, attackerId) && formal(ownerId, victimId));
    runAiAllianceConflictCascade(conflictOwners, attackerId, victimId, sharedContext, {
      resolve: ownerId => {
        const ownerDeals = deals.filter(d => d.strony.includes(ownerId) && d.rodzaj.startsWith('sojusz_'));
        const activePartners = ownerDeals.map(d => ({
          ownerId: d.strony[0] === ownerId ? d.strony[1] : d.strony[0],
          kind: d.rodzaj === 'sojusz_defensywny' ? 'sojusz_defensywny' : 'sojusz_pelny',
        }));
        const candidateIds = new Set([ownerId, ...activePartners.map(p => p.ownerId)]);
        const relevantWars = wars.filter(w => candidateIds.has(w.attackerId) && candidateIds.has(w.victimId));
        if (!relevantWars.some(w => pairKey(w.attackerId, w.victimId) === pairKey(attackerId, victimId))) {
          relevantWars.push({ attackerId, victimId });
        }
        const policyHonors = targetId => {
          if (ownerId === X && pairKey(attackerId, victimId) === pairKey(A, B)) return false;
          if (ownerId === Y && pairKey(attackerId, victimId) === pairKey(A, B)) return targetId === A;
          if (ownerId === X && pairKey(attackerId, victimId) === pairKey(Y, A)) return targetId === Y;
          return false;
        };
        return chooseAiForcedWarChoice(
          iterateForcedWarChoices(activePartners, relevantWars),
          targetId => policyHonors(targetId),
          () => false,
          'normal',
        );
      },
      commit: (ownerId, selected, context) => commitAiForcedWarChoice(ownerId, selected, context, {
        isAtWar: (a, b) => atWar(a, b),
        dropPartners: (a, dropped) => {
          const droppedSet = new Set(dropped);
          deals = deals.filter(d => !(d.strony.includes(a) && droppedSet.has(d.strony[0] === a ? d.strony[1] : d.strony[0]) && d.rodzaj.startsWith('sojusz_')));
        },
        fullAllianceForTarget: (a, targetId, choice) => choice.obligations.some(ob => ob.required && ob.enemyOwnerId === targetId
          && formal(a, ob.alliedOwnerId) === 'sojusz_pelny'),
        applySecondaryObligations: (a, targetId, context) => applyPair(a, targetId, context),
        declareForcedWar: (a, targetId) => startWar(a, targetId, 'forced-conflict'),
      }),
    });

    // This uses the production treaty obligation extractor and join loop for non-conflict
    // allies. It models the standard secondary obligation Z -> Y after Y -> A starts.
    const standard = allianceObligationsForWarDeclaration(deals, attackerId, victimId)
      .map(ob => ({ ...ob, obligatedAllies: ob.obligatedAllies.filter(ownerId => !conflictOwners.includes(ownerId)) }));
    runAllianceWarJoinLoop(standard, [attackerId, victimId], {
      isPlayer: () => false,
      isAtWar: (a, b) => atWar(a, b),
      blockedByWarRules: () => false,
      warLimitRefuses: () => false,
      honors: () => true,
      onRefused: () => assert.fail('forced test obligation unexpectedly refused'),
      onPlayerPending: () => assert.fail('AI obligation was queued as a human'),
      onJoin: (ownerId, targetId) => startWar(ownerId, targetId, 'standard-alliance-obligation'),
    });
  }

  applyPair(A, B, cascade);

  const pairCounts = new Map();
  for (const event of declarationEvents) {
    const key = pairKey(event.attackerId, event.victimId);
    pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
  }
  assert.equal(pairCounts.get(pairKey(X, Y)), 1, 'X gets its later X-Y obligation after the Y-A secondary war');
  assert.equal(pairCounts.get(pairKey(Y, A)), 1, 'Y declares the chosen primary side once');
  assert.equal(pairCounts.get(pairKey(Z, Y)), 1, 'Z joins the secondary Y-A war exactly once');
  assert.equal(pairCounts.get(pairKey(Z, B)), 1, 'Z also honors the original A-B full-alliance obligation exactly once');
  assert.equal(formal(X, A), 'sojusz_defensywny', 'X retains its A alliance');
  assert.equal(formal(X, B), null, 'X removes the incompatible initial B alliance');
  assert.equal(formal(X, Y), null, 'X drops Y after the new Y-A war creates a distinct conflict');
  assert.equal(formal(Y, B), 'sojusz_defensywny', 'Y retains its selected B alliance');
  assert.equal(formal(Y, A), null, 'Y removes the opposing A alliance');
  const declarationsAfterCascade = declarationEvents.length;
  applyPair(A, B, cascade);
  assert.equal(declarationEvents.length, declarationsAfterCascade, 're-entering the same pair does not replay obligations');

  const conflictedPairs = [];
  for (const war of wars) {
    for (const ownerId of allAi) {
      if (formal(ownerId, war.attackerId) && formal(ownerId, war.victimId)) conflictedPairs.push([ownerId, war]);
    }
  }
  assert.deepEqual(conflictedPairs, [], 'all primary and secondary conflicts are resolved after the cascade');
  assert(cascade.visitedOwnerWarKeys.has(`${X}@${pairKey(A, B)}`), 'X was evaluated for the initial pair');
  assert(cascade.visitedOwnerWarKeys.has(`${X}@${pairKey(Y, A)}`), 'X was evaluated again for the new pair');
  console.log('alliance-conflict-ai-runtime: 12 assertions passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
