'use strict';
// Lightweight contract checks for R46 option normalization and AI decision hooks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const gameDir = path.resolve(__dirname, '..', 'src', 'game');

function load(file) {
  const source = fs.readFileSync(file, 'utf8');
  const built = esbuild.buildSync({
    stdin: { contents: source, resolveDir: path.dirname(file), sourcefile: path.basename(file), loader: 'ts' },
    bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent',
  });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', built.outputFiles[0].text)(mod, mod.exports, require);
  return mod.exports;
}

const cfg = load(path.join(gameDir, 'alliance-difficulty.ts'));
assert.equal(cfg.normalizeAllianceDifficulty(undefined), 'normalny', 'legacy value keeps current behavior');
assert.equal(cfg.normalizeAllianceDifficulty('bad'), 'normalny', 'invalid saved value falls back safely');
assert.equal(cfg.normalizeAllianceDifficulty('latwy'), 'latwy');
assert.equal(cfg.normalizeAllianceDifficulty('trudny'), 'trudny');
const humanOffer = { type: 'zaproponuj_sojusz', targetId: 'human-seat-7' };
const aiOffer = { type: 'zaproponuj_sojusz', targetId: 'ai-seat-3' };
const otherCommand = { type: 'zaproponuj_pakt', targetId: 'ai-seat-3' };
assert.deepEqual(cfg.prioritizeAllianceProposalCommands(
  'latwy', [humanOffer, aiOffer, otherCommand], id => id === 'human-seat-7',
), [humanOffer, otherCommand], 'easy gives the qualified human offer priority over AI-only alliance offers');
assert.deepEqual(cfg.prioritizeAllianceProposalCommands(
  'latwy', [aiOffer, otherCommand], id => id === 'human-seat-7',
), [aiOffer, otherCommand], 'without a qualified human offer, effective AI-to-AI proposals remain');
assert.deepEqual(cfg.prioritizeAllianceProposalCommands(
  'normalny', [humanOffer, aiOffer], id => id === 'human-seat-7',
), [humanOffer, aiOffer], 'normal leaves alliance ordering unchanged');
assert.equal(cfg.shouldDeferAiAiAllianceForPlayer('latwy', true), true,
  'easy reserves the AI target choice while its player proposal is pending this turn');
assert.equal(cfg.shouldDeferAiAiAllianceForPlayer('latwy', false), false,
  'easy keeps the AI-to-AI tick when no player proposal is pending');
assert.equal(cfg.shouldDeferAiAiAllianceForPlayer('normalny', true), false,
  'normal leaves AI-to-AI scheduling unchanged');
assert.equal(cfg.shouldPrioritizeAntiPlayerAlliance('trudny', [7], [7], [7]), true,
  'hard prioritizes the bloc against a human owner with a nonzero seat id');
assert.equal(cfg.shouldPrioritizeAntiPlayerAlliance('trudny', [7], [], [7]), false,
  'hard needs both AIs already opposed to a human');
assert.equal(cfg.shouldPrioritizeAntiPlayerAlliance('normalny', [7], [7], [7]), false,
  'normal preserves prior target order');

cfg.setAllianceDifficulty('trudny');
const serializedSave = JSON.parse(JSON.stringify({
  meta: { newGameParams: { advanced: { allianceDifficulty: cfg.getAllianceDifficulty() } } },
}));
cfg.setAllianceDifficulty(undefined);
cfg.setAllianceDifficulty(serializedSave.meta.newGameParams.advanced.allianceDifficulty);
assert.equal(cfg.getAllianceDifficulty(), 'trudny', 'save/load round-trip restores the chosen mode');
cfg.setAllianceDifficulty(serializedSave.meta.newGameParams.advanced.oldMissingField);
assert.equal(cfg.getAllianceDifficulty(), 'normalny', 'save/load of a legacy record restores current relations');

const aiSource = fs.readFileSync(path.resolve(gameDir, 'ai.ts'), 'utf8');
const tickSource = fs.readFileSync(path.resolve(gameDir, 'ai-ai-alliance-tick.ts'), 'utf8');
const wizardSource = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'ui', 'newGameFlow.ts'), 'utf8');
const mainSource = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'main.ts'), 'utf8');
assert.match(aiSource, /effWillingnessAlly >= minSojuszAlly/,
  'production AI keeps the existing willingness threshold');
assert.match(aiSource, /return prioritizeAllianceProposalCommands\([\s\S]*?getAllianceDifficulty\(\),[\s\S]*?rel\.isHumanPartner === true/,
  'easy ordering applies only to offers that passed the production AI gates');
assert.match(tickSource, /shouldPrioritizeAntiPlayerAlliance\(getAllianceDifficulty\(\), sideP\.enemies, sideT\.enemies, input\.humanOwnerIds/,
  'hard preference is wired into production AI target selection');
assert.match(mainSource, /humanOwnerIds: humanSeats\.humanOwnerIds/,
  'AI-to-AI target preference receives actual human seat IDs');
assert.match(mainSource, /aiAlliancePlayerProposalTurnByOwner\.set\(ownerId, turn\)/,
  'human proposal creates a turn-scoped reservation');
assert.match(mainSource, /cmd\.type === 'zaproponuj_sojusz' && isHuman\(targetId\)/,
  'human proposal routes using the registered human seat, not owner ID zero');
assert.match(tickSource, /shouldDeferAiAiAllianceForPlayer\(getAllianceDifficulty\(\), input\.playerProposalPendingOwners\?\.has\(p\) === true\)/,
  'AI-to-AI tick honors the player-first reservation');
assert.match(wizardSource, /key: 'allianceDifficulty'[\s\S]*?opts: \['Łatwy', 'Normalny', 'Trudny'\]/,
  'advanced wizard exposes the independent three-level choice');
assert.match(wizardSource, /allianceDifficulty: 'normalny'/, 'new games default to current behavior');
assert.match(mainSource, /setAllianceDifficulty\(params\.advanced\?\.allianceDifficulty\)/,
  'new game starts apply the selected mode');
assert.match(mainSource, /setAllianceDifficulty\(\(saved\.meta\?\.newGameParams as NewGameParams \| undefined\)\?\.advanced\?\.allianceDifficulty\)/,
  'loading a save restores the mode and legacy saves normalize to current behavior');
assert.match(mainSource, /newGameParams: _lastNewGameParams[\s\S]*?\? \{ \.\.\._lastNewGameParams, seed: _gameSeed \}/,
  'production save includes the selected advanced option in meta.newGameParams');
assert.match(mainSource, /_lastNewGameParams = saved\.meta\.newGameParams as NewGameParams/,
  'production load retains the same saved creator parameters');
console.log('PASS alliance difficulty contract: normalization, three modes, AI proposal/target wiring, save/load hooks');
