'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const KEY = 'C22/MIG15/TASK05/G43/OP/LEADER-HOST-HARNESS/01';
const MAIN_SHA256 = '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7';
const OFFICIAL_HARNESS_SHA256 = '2a04a41cd72a7e40942808f0387901b006e2fe48c9f88ae376b6825b19f7692c';
const MAIN_PATH = path.resolve(__dirname, '..', 'isolated-gra', 'src', 'main.ts');
const HARNESS_PATH = path.resolve(__dirname, '..', 'isolated-gra', 'tools', 'army-auto-recruit-general-live-test.cjs');
const USED_PAGES = new WeakSet();

function filePin(filePath, expectedSha256) {
  try {
    const bytes = fs.readFileSync(filePath);
    const observedSha256 = crypto.createHash('sha256').update(bytes).digest('hex');
    return { ok: observedSha256 === expectedSha256, path: filePath, bytes: bytes.length, expectedSha256, observedSha256 };
  } catch (error) {
    return { ok: false, path: filePath, expectedSha256, error: String(error) };
  }
}

function verifyInputs() {
  const main = filePin(MAIN_PATH, MAIN_SHA256);
  const harness = filePin(HARNESS_PATH, OFFICIAL_HARNESS_SHA256);
  return { ok: main.ok && harness.ok, main, harness };
}

function block(reason, stage, detail = null) {
  return { status: 'BLOCK', taskKey: KEY, reason, stage, detail };
}

async function runExistingPage(page, options = {}) {
  const report = {
    status: 'BLOCK', taskKey: KEY, stages: [], cases: {}, writes: [], reads: [],
    slot: null, leaders: [], chosenLeaderId: null, alternateLeaderId: null,
    producedUnitIds: [], typeIdReadbackAvailable: false,
    unsupported: [
      'No hook reorders the RuntimeUnit/stack array; stack-order swap cannot be forced or proved.',
      'order() chooses city placement internally; hook cannot force two entries into one city for a strict same-city order test.',
      'rallyUnits() omits typeId, queue-entry ID, and owner field; a one-order baseline ID delta is the available binding evidence.',
      'No hook reads delivery confirmation/toast payload; absent-leader result can only compare living leader IDs with spawned rally IDs.',
      'No delete-save-slot hook; the host must discard the entire disposable profile after this run.',
    ],
  };
  const fail = (reason, stage, detail = null) => {
    report.status = 'BLOCK'; report.reason = reason; report.stage = stage; report.detail = detail;
    return report;
  };

  const pins = verifyInputs();
  report.inputPins = pins;
  if (!pins.ok) return fail('PINNED_SOURCE_OR_HARNESS_MISMATCH', 'preflight', pins);
  if (!page || typeof page.url !== 'function' || typeof page.evaluate !== 'function') {
    return fail('HOST_EXISTING_PAGE_REQUIRED', 'preflight');
  }
  if (USED_PAGES.has(page)) return fail('PAGE_ALREADY_USED_BY_ADAPTER', 'preflight');
  if (options.profileMode !== 'disposable-scratch' || options.discardProfileAfterRun !== true) {
    return fail('DISPOSABLE_PROFILE_LEASE_REQUIRED', 'preflight', {
      required: ['profileMode=disposable-scratch', 'discardProfileAfterRun=true'],
    });
  }
  if (!/^[a-zA-Z0-9_-]{8,32}$/.test(String(options.runId ?? ''))) {
    return fail('HOST_RUN_ID_REQUIRED', 'preflight', 'Supply a unique 8–32 character runId for the disposable profile.');
  }
  const pageUrl = new URL(page.url());
  if (pageUrl.searchParams.get('civTest') !== '1' || pageUrl.searchParams.get('playtest') !== 'mapa') {
    return fail('FROZEN_CIVTEST_MAP_PROFILE_REQUIRED', 'preflight', { href: pageUrl.href });
  }
  const ready = await page.evaluate(() => {
    const api = window.__empireRecruitTestDebug;
    const era = window.__eraTestDebug;
    const required = ['rows', 'order', 'setResources', 'playerCityIds', 'queue', 'clearQueues',
      'selectedGeneral', 'generals', 'ensureAndSelectGeneral', 'selectGeneral', 'generalInfo',
      'cityPos', 'rallyUnits', 'quickSave', 'loadSlot', 'killGeneral', 'queueIntents'];
    return {
      missing: required.filter(name => typeof api?.[name] !== 'function'),
      endTurnAvailable: typeof era?.endTurn === 'function' && typeof era?.getWorldState === 'function',
      world: era?.getWorldState?.() ?? null,
    };
  });
  if (ready.missing.length || !ready.endTurnAvailable) {
    return fail('FROZEN_HOOK_INCOMPLETE', 'readiness', ready);
  }
  if ((ready.world?.citiesLen ?? 0) < 1) return fail('GAME_WORLD_NOT_READY', 'readiness', ready.world);
  USED_PAGES.add(page);
  report.stages.push('byte-pins-and-civTest-hook-verified');
  const runId = String(options.runId);
  const slot = `g43_lhd_${runId}`;
  report.slot = slot;
  const call = (name, ...args) => page.evaluate(([n, a]) => window.__empireRecruitTestDebug[n](...a), [name, args]);
  const endTurn = () => page.evaluate(() => window.__eraTestDebug.endTurn());
  const world = () => page.evaluate(() => window.__eraTestDebug.getWorldState());
  const readAllIntents = async cities => {
    const parts = await Promise.all(cities.map(async cityId => ({
      cityId,
      intents: await call('queueIntents', cityId),
    })));
    return parts.flatMap(part => part.intents.map(intent => ({ cityId: part.cityId, ...intent })));
  };
  const persistRoundtrip = async (stage, verify) => {
    const saved = await call('quickSave', slot);
    if (saved !== true) throw Object.assign(new Error('REAL_QUICKSAVE_FAILED'), { stage: `${stage}-save` });
    report.writes.push({ stage, slot, hook: 'quickSave -> persistSaveToSlot' });
    await call('loadSlot', slot);
    report.reads.push({ stage, slot, hook: 'loadSlot -> loadGameFromSlot' });
    const result = await verify();
    if (!result.ok) throw Object.assign(new Error(`${stage.toUpperCase()}_ROUNDTRIP_MISMATCH`), { stage: `${stage}-load`, detail: result });
    return result;
  };
  const produceOne = async (cityId, targetLeader, baselineUnitIds, priorQueueIds, maxTurns = 12) => {
    const before = await world();
    for (let turnStep = 0; turnStep < maxTurns; turnStep++) {
      const stepBefore = await world();
      await endTurn();
      const deadline = Date.now() + 20000;
      let after;
      do {
        await page.waitForTimeout(250);
        after = await world();
      } while (after?.turn === stepBefore?.turn && Date.now() < deadline);
      if (after?.turn === stepBefore?.turn) return { ok: false, reason: 'REAL_END_TURN_DID_NOT_ADVANCE', before: stepBefore };
      const [queue, units] = await Promise.all([call('queue', cityId), call('rallyUnits')]);
      const created = units.filter(unit => !baselineUnitIds.has(unit.id));
      const targetUnits = created.filter(unit => unit.rally === targetLeader);
      if (!queue.some(id => priorQueueIds.includes(id)) && targetUnits.length === 1) {
        return { ok: true, unit: targetUnits[0], units: created, before, after };
      }
      if (targetUnits.length > 1) return { ok: false, reason: 'PRODUCTION_UNIT_ID_AMBIGUOUS', created };
    }
    return { ok: false, reason: 'REAL_PRODUCTION_NOT_OBSERVED_WITHIN_BOUND', maxTurns };
  };

  try {
    const cityIds = await call('playerCityIds');
    if (!Array.isArray(cityIds) || cityIds.length < 1) return fail('PLAYER_CITY_REQUIRED', 'setup', cityIds);
    await call('setResources', 1000000, 1000000);
    await call('clearQueues');
    const leaderA = await call('ensureAndSelectGeneral', 0);
    const leaderB = await call('ensureAndSelectGeneral', 1);
    const leaderInfo = await call('generalInfo');
    if (!leaderA || !leaderB || leaderA === leaderB || !Array.isArray(leaderInfo) || leaderInfo.length < 2) {
      return fail('TWO_DISTINCT_LEADERS_UNAVAILABLE', 'setup', { leaderA, leaderB, leaderInfo });
    }
    const cityPos = await call('cityPos', cityIds[0]);
    const distance = leader => Math.abs(leader.q - cityPos.q) + Math.abs(leader.r - cityPos.r);
    const chosen = [...leaderInfo].sort((a, b) => distance(a) - distance(b)).at(-1);
    const alternate = leaderInfo.find(leader => leader.id !== chosen.id);
    if (!chosen || !alternate) return fail('LEADER_READBACK_AMBIGUOUS', 'setup', { leaderInfo, cityPos });
    report.leaders = leaderInfo.map(leader => ({ id: leader.id, q: leader.q, r: leader.r }));
    report.chosenLeaderId = chosen.id;
    report.alternateLeaderId = alternate.id;

    const rows = await call('rows');
    const candidate = rows.find(row => row.id === 'Wojownik') || rows.find(row => row.capableCities >= 1);
    if (!candidate) return fail('RECRUITMENT_CANDIDATE_UNAVAILABLE', 'setup', rows);
    await call('selectGeneral', chosen.id);
    const ordered = await call('order', candidate.id, 1);
    if (ordered?.changed !== true || ordered.accepted !== 1) return fail('REAL_ORDER_REFUSED', 'queue', ordered);
    const intents = await readAllIntents(cityIds);
    const chosenEntries = intents.filter(intent => intent.id === candidate.id && intent.rallyGeneralId === chosen.id);
    if (chosenEntries.length !== 1) return fail('QUEUE_TARGET_NOT_UNAMBIGUOUS', 'queue', { intents, chosen });
    const entry = chosenEntries[0];
    report.cases.twoLeaderTargetedQueue = { status: 'OBSERVED', entry, candidateId: candidate.id };

    await call('selectGeneral', alternate.id);
    const selectionAfter = await call('selectedGeneral');
    const afterSelectionIntents = await readAllIntents(cityIds);
    if (selectionAfter !== alternate.id || afterSelectionIntents.filter(intent => intent.id === candidate.id && intent.rallyGeneralId === chosen.id).length !== 1) {
      return fail('SELECTION_CHANGE_REBOUND_QUEUED_TARGET', 'selection-change', { selectionAfter, afterSelectionIntents });
    }
    report.cases.selectionChange = { status: 'OBSERVED', selectedNow: selectionAfter, queueTargetStayed: chosen.id };

    const queueIds = await call('queue', entry.cityId);
    const baselineUnits = new Set((await call('rallyUnits')).map(unit => unit.id));
    const beforeLoad = await persistRoundtrip('pre-production', async () => {
      const loaded = await readAllIntents(cityIds);
      return {
        ok: loaded.filter(intent => intent.id === candidate.id && intent.rallyGeneralId === chosen.id).length === 1
          && (await call('selectedGeneral')) === alternate.id,
        loaded,
        selected: await call('selectedGeneral'),
      };
    });
    report.cases.preProductionSaveLoad = beforeLoad;
    const produced = await produceOne(entry.cityId, chosen.id, baselineUnits, queueIds);
    if (!produced.ok) return fail(produced.reason, 'production', produced);
    report.producedUnitIds = [produced.unit.id];
    report.cases.productionTarget = { status: 'OBSERVED', unitId: produced.unit.id, rallyGeneralId: produced.unit.rally,
      typeIdReadbackAvailable: false, evidence: 'single accepted order, new rallyUnits ID delta, exact target ID' };
    const afterProduction = await persistRoundtrip('post-production', async () => {
      const units = await call('rallyUnits');
      const matches = units.filter(unit => unit.id === produced.unit.id && unit.rally === chosen.id);
      return { ok: matches.length === 1, unitId: produced.unit.id, matches };
    });
    report.cases.postProductionSaveLoad = afterProduction;

    await call('clearQueues');
    await call('selectGeneral', alternate.id);
    const absentOrder = await call('order', candidate.id, 1);
    if (absentOrder?.changed !== true || absentOrder.accepted !== 1) return fail('ABSENT_LEADER_NEGATIVE_SETUP_ORDER_FAILED', 'absent-leader', absentOrder);
    const absentQueue = await readAllIntents(cityIds);
    if (absentQueue.filter(intent => intent.id === candidate.id && intent.rallyGeneralId === alternate.id).length !== 1) {
      return fail('ABSENT_LEADER_TARGET_NOT_STORED_IN_QUEUE', 'absent-leader', absentQueue);
    }
    const absentCity = absentQueue.find(intent => intent.id === candidate.id && intent.rallyGeneralId === alternate.id).cityId;
    const absentQueueIds = await call('queue', absentCity);
    const absentBaselineIds = new Set((await call('rallyUnits')).map(unit => unit.id));
    await call('killGeneral', alternate.id);
    const living = await call('generals');
    if (living.includes(alternate.id)) return fail('ABSENT_LEADER_MUTATOR_DID_NOT_REMOVE_TARGET', 'absent-leader', living);
    const absentRoundtrip = await persistRoundtrip('absent-leader-pre-production', async () => {
      const loaded = await readAllIntents(cityIds);
      const livingAfterLoad = await call('generals');
      return { ok: loaded.filter(intent => intent.id === candidate.id && intent.rallyGeneralId === alternate.id).length === 1
          && !livingAfterLoad.includes(alternate.id),
        loaded, living: livingAfterLoad };
    });
    const absentProduced = await produceOne(absentCity, alternate.id, absentBaselineIds, absentQueueIds);
    if (!absentProduced.ok) return fail(absentProduced.reason, 'absent-leader-production', absentProduced);
    report.cases.absentLeaderNegative = {
      status: absentProduced.unit.rally === alternate.id ? 'BLOCK_ABSENT_LEADER_TARGET_STILL_ATTACHED' : 'OBSERVED_NO_STALE_TARGET',
      absentLeaderId: alternate.id, livingLeaderIds: await call('generals'), unitId: absentProduced.unit.id,
      producedRallyTarget: absentProduced.unit.rally, queueRoundtrip: absentRoundtrip,
    };
    report.status = absentProduced.unit.rally === alternate.id ? 'BLOCK' : 'HOST_CASES_OBSERVED_WITH_NOTES';
    report.reason = absentProduced.unit.rally === alternate.id ? 'PRODUCTION_UNIT_RETAINS_ABSENT_LEADER_ID' : null;
    report.stages.push('real-production-and-save-load-hooks-observed');
    return report;
  } catch (error) {
    return fail(error?.message || 'HOST_ADAPTER_EXCEPTION', error?.stage || 'run', error?.detail ?? String(error));
  }
}

module.exports = { KEY, MAIN_PATH, HARNESS_PATH, MAIN_SHA256, OFFICIAL_HARNESS_SHA256, verifyInputs, runExistingPage };
