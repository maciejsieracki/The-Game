'use strict';
// Small cross-contract check: alliance mode changes preference, never opening-era legality or limits.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const gameDir = path.resolve(__dirname, '..', 'src', 'game');
const source = fs.readFileSync(path.join(gameDir, 'alliance-difficulty.ts'), 'utf8');
const built = esbuild.buildSync({
  stdin: { contents: source, resolveDir: gameDir, sourcefile: 'alliance-difficulty.ts', loader: 'ts' },
  bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent',
});
const modeModule = { exports: {} };
new Function('module', 'exports', 'require', built.outputFiles[0].text)(modeModule, modeModule.exports, require);
const mode = modeModule.exports;

(async () => {
  const rules = await import('../src/game/r46-war-order.mjs');
  let assertions = 0;
  const eq = (actual, expected, message) => { assert.equal(actual, expected, message); assertions++; };
  for (const setting of ['latwy', 'normalny', 'trudny']) {
    mode.setAllianceDifficulty(setting);
    eq(mode.getAllianceDifficulty(), setting, `${setting}: selected mode restored`);
    for (const [turn, marker] of [[39, false], [40, false], [40, true]]) {
      const legalOffer = rules.canCreateAllianceAtTurn(turn, marker)
        && rules.allianceLimitAllows(new Map([[1, 0], [2, 0]]), 1, 2, new Set([1, 2]));
      const reservation = setting === 'latwy' && legalOffer;
      eq(mode.shouldDeferAiAiAllianceForPlayer(setting, reservation), reservation,
        `${setting}: turn ${turn}, opening marker ${marker} -> defer only for a legal human offer`);
    }
  }

  const stone = new Set([1, 2]);
  const counts = new Map([[1, 0], [2, 0], [3, 1], [4, 2]]);
  eq(rules.allianceLimitAllows(counts, 1, 2, stone), true, 'both Stone parties below their one-ally cap');
  eq(rules.allianceLimitAllows(counts, 1, 3, stone), true, 'Stone party below cap can ally with uncapped Bronze party');
  eq(rules.allianceLimitAllows(counts, 2, 1, stone), true, 'cap check is symmetric while both Stone parties are below cap');
  eq(rules.allianceLimitAllows(new Map([[1, 1], [2, 0]]), 1, 2, stone), false, 'first Stone party at cap blocks proposal');
  eq(rules.allianceLimitAllows(new Map([[1, 0], [2, 1]]), 1, 2, stone), false, 'second Stone party at cap blocks proposal');
  eq(mode.shouldDeferAiAiAllianceForPlayer('latwy', rules.canCreateAllianceAtTurn(40, true)
    && rules.allianceLimitAllows(new Map([[1, 1], [2, 0]]), 1, 2, stone)), false,
  'Easy does not defer AI-to-AI when the human side is at the alliance cap');
  eq(mode.shouldDeferAiAiAllianceForPlayer('latwy', rules.canCreateAllianceAtTurn(40, true)
    && rules.allianceLimitAllows(new Map([[1, 0], [2, 1]]), 1, 2, stone)), false,
  'Easy does not defer AI-to-AI when the AI side is at the alliance cap');
  eq(rules.allianceLimitAllows(counts, 1, 1, stone), false, 'same party cannot ally with itself');
  eq(rules.allianceLimitAllows(counts, 3, 4, new Set()), true, 'Bronze/Iron parties remain uncapped');
  eq(rules.canCreateAllianceAtTurn(5, false, 40, null), true, 'Bronze start keeps pre-R46 alliance timing');
  eq(mode.shouldDeferAiAiAllianceForPlayer('latwy', rules.canCreateAllianceAtTurn(5, false, 40, null)
    && rules.allianceLimitAllows(counts, 3, 4, new Set())), true,
  'Easy can prioritize a legal offer in a Bronze-start campaign');

  const human = { type: 'zaproponuj_sojusz', targetId: 'human-9' };
  const ai = { type: 'zaproponuj_sojusz', targetId: 'ai-3' };
  for (const setting of ['latwy', 'normalny', 'trudny']) {
    mode.setAllianceDifficulty(setting);
    const proposals = mode.prioritizeAllianceProposalCommands(setting, [ai, human], id => id === 'human-9');
    eq(proposals.length, setting === 'latwy' ? 1 : 2, `${setting}: only Easy changes priority when a qualified human offer exists`);
  }
  mode.setAllianceDifficulty('latwy');
  const noHumanOffer = mode.prioritizeAllianceProposalCommands('latwy', [ai], () => false);
  eq(noHumanOffer.length, 1, 'Easy retains effective AI-to-AI proposal when no qualified human offer exists');
  eq(noHumanOffer[0], ai, 'retained AI-to-AI proposal is the original command');
  const prioritized = mode.prioritizeAllianceProposalCommands('latwy', [ai, human], id => id === 'human-9');
  eq(prioritized.length, 1, 'Easy prioritizes a qualified human offer');
  eq(prioritized[0], human, 'human offer wins Easy priority');
  const mainSource = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'main.ts'), 'utf8');
  assert.match(mainSource, /getAllianceDifficulty\(\) === 'latwy' && aiAiAllianceLimitPozwala\(ownerId, targetId\)\)\s*\{\s*aiAlliancePlayerProposalTurnByOwner\.set\(ownerId, turn\)/,
    'production reservation is set only when the player alliance passes the R46 timing and both-side limit gate');
  assertions++;
  console.log(`PASS R46 alliance-mode cross-contract: ${assertions} assertions (Easy/Normal/Hard × T39/T40 marker, limits, Bronze, priority)`);
})().catch(error => { console.error(error); process.exitCode = 1; });
