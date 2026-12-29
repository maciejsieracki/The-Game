'use strict';

const { randomUUID } = require('node:crypto');
const UNIT_DEFS = require('./units.pinned.json');

const KEY = 'C22/MIG15/TASK04/G43/OP/RECRUIT-PURCHASE-HOST-HARNESS/01';
const FROZEN_BUILD = {
  tree: 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81',
  indexBytes: 21656369,
  indexSha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26',
  sourceCommit: '0168941e3d084207402bd8fc4c21457764b3f703',
};
const PANEL = '#civ-empire-recruit-panel';
const SUPER_UNIT_IDS = new Set(UNIT_DEFS.filter(unit => unit && unit['Super-jednostka'] === 'TAK').map(unit => unit.Jednostka));
const usedPageObjects = new WeakSet();

function result(status, attemptId, details = {}) {
  const isBlock = status.startsWith('BLOCK_') || status.startsWith('UNKNOWN_');
  return {
    taskKey: KEY,
    attemptId,
    status,
    workflow: 'STOP',
    p8: 'HOLD',
    gameStateMayChangeInDisposableCivTestPage: true,
    browserLaunched: false,
    hostLaunched: false,
    userSaveCalls: 0,
    mapClicks: 0,
    ...details,
    ...(isBlock ? { pointCommitAllowed: false } : {}),
  };
}

function isPageLike(page) {
  return page && typeof page.url === 'function' && typeof page.evaluate === 'function'
    && typeof page.mainFrame === 'function' && typeof page.on === 'function'
    && typeof page.off === 'function' && typeof page.locator === 'function'
    && typeof page.waitForFunction === 'function';
}

async function debugCall(page, method, ...args) {
  return page.evaluate(([name, values]) => {
    const d = window.__empireRecruitTestDebug;
    if (!d || typeof d[name] !== 'function') throw new Error(`civTest hook missing: ${name}`);
    return d[name](...values);
  }, [method, args]);
}

async function publicSnapshot(page, unitId, cityIds) {
  return page.evaluate(({ selector, id, ids }) => {
    const root = document.querySelector(selector);
    const rows = [...(root?.querySelectorAll('[data-unit]') || [])];
    const row = rows.find(el => el.getAttribute('data-unit') === id);
    const input = row?.querySelector('[data-erp="qty"]');
    const selected = row?.querySelector('[data-erp-selected]');
    const queued = row?.querySelector('[data-erp-queued]');
    const goAll = root?.querySelector('[data-erp="go-all"]');
    const selectedGeneral = [...(root?.querySelectorAll('[data-erp="gen"]') || [])]
      .some(el => el.getAttribute('aria-pressed') === 'true');
    return {
      url: location.href,
      rootPresent: !!root,
      unitRowPresent: !!row,
      quantity: input ? Number(input.value) : null,
      displayedSelected: selected ? Number(selected.textContent) : null,
      visibleQueued: queued ? Number(queued.textContent) : null,
      goAllPresent: !!goAll,
      goAllDisabled: goAll ? !!goAll.disabled : null,
      selectedGeneral,
      summaryText: root?.querySelector('[data-erp-summary]')?.innerText || '',
      messageText: root?.querySelector('[data-erp-msg]')?.innerText?.trim() || '',
      cityIds: ids,
    };
  }, { selector: PANEL, id: unitId, ids: cityIds });
}

async function cityQueues(page, cityIds) {
  const pairs = await Promise.all(cityIds.map(async id => [id, await debugCall(page, 'queue', id)]));
  return Object.fromEntries(pairs);
}

function countUnit(queues, unitId) {
  return Object.values(queues).reduce((sum, list) => sum + list.filter(id => id === unitId).length, 0);
}

function changedUnitCounts(before, after, unitId) {
  return Object.keys(after).map(cityId => ({
    cityId,
    added: after[cityId].filter(id => id === unitId).length
      - (before[cityId] || []).filter(id => id === unitId).length,
  })).filter(x => x.added > 0);
}

async function findPublicRow(page, unitId) {
  const rows = page.locator(`${PANEL} [data-unit]`);
  const count = await rows.count();
  for (let i = 0; i < count; i++) {
    const row = rows.nth(i);
    if (await row.getAttribute('data-unit') === unitId) return row;
  }
  return null;
}

async function setPublicQuantity(page, unitId, quantity) {
  const row = await findPublicRow(page, unitId);
  if (!row) throw new Error(`public panel row missing: ${unitId}`);
  const input = row.locator('[data-erp="qty"]');
  if (await input.count() !== 1) throw new Error(`public quantity control missing: ${unitId}`);
  await input.fill(String(quantity));
  const observed = await input.inputValue();
  if (Number(observed) !== quantity) throw new Error(`public quantity did not retain ${quantity}: ${observed}`);
}

async function clickPublicGoAll(page) {
  const button = page.locator(`${PANEL} [data-erp="go-all"]`);
  if (await button.count() !== 1) throw new Error('public go-all control missing or duplicated');
  if (await button.isDisabled()) throw new Error('public go-all control disabled');
  // Dispatch is deliberately through the visible public panel only.
  await button.click({ timeout: 10000 });
}

function diagnostics({ phase, setup, row, publicState, beforeQueues, afterQueues, goldBefore, goldAfter, error }) {
  return {
    phase,
    cityCount: setup?.cityIds?.length ?? null,
    cityIds: setup?.cityIds ?? [],
    unitId: row?.id ?? null,
    unitGoldCost: row?.koszt ?? null,
    unitManpowerCost: row?.manpowerCost ?? null,
    goldBefore: goldBefore ?? null,
    goldAfter: goldAfter ?? null,
    goldSpent: Number.isFinite(goldBefore) && Number.isFinite(goldAfter) ? goldBefore - goldAfter : null,
    manpowerBudgetSet: setup?.manpowerBudget ?? null,
    visibleState: publicState ?? null,
    perCityBefore: beforeQueues ?? null,
    perCityAfter: afterQueues ?? null,
    perCityAdded: beforeQueues && afterQueues && row ? changedUnitCounts(beforeQueues, afterQueues, row.id) : null,
    error: error ? String(error?.message || error) : null,
  };
}

/**
 * One-shot attached-page host adapter. It prepares an isolated civTest fixture, then submits
 * only via the public recruitment panel (quantity input + go-all button). It never navigates,
 * turns, saves, approves, or repeats an uncertain dispatch.
 *
 * Host must provide an already-open page for the pinned frozen build with ?playtest=mapa&civTest=1.
 * Run this once per fresh disposable page object, separately for 12 and 42 cities.
 */
async function runRecruitPurchaseRetry({ existingPage, cityCount, timeoutMs = 15000 }) {
  const attemptId = randomUUID();
  if (!isPageLike(existingPage)) return result('BLOCK_EXISTING_PAGE_REQUIRED', attemptId, { cityCount });
  if (usedPageObjects.has(existingPage)) return result('BLOCK_PAGE_OBJECT_ALREADY_USED', attemptId, { cityCount });
  if (![12, 42].includes(cityCount)) return result('BLOCK_UNSUPPORTED_CITY_COUNT', attemptId, { cityCount, supported: [12, 42] });

  const startUrl = existingPage.url();
  let url;
  try { url = new URL(startUrl); } catch { return result('BLOCK_BAD_PAGE_URL', attemptId, { observedUrl: startUrl }); }
  if (url.searchParams.get('playtest') !== 'mapa' || url.searchParams.get('civTest') !== '1') {
    return result('BLOCK_CIVTEST_BOOTSTRAP_REQUIRED', attemptId, {
      observedUrl: startUrl, requiredQuery: '?playtest=mapa&civTest=1',
    });
  }
  usedPageObjects.add(existingPage);
  const mainFrame = existingPage.mainFrame();
  let navigated = false;
  const onNavigate = frame => { if (frame === mainFrame) navigated = true; };
  let dispatchCount = 0;
  let dispatchUncertain = false;
  let currentPhase = 'preflight';
  let setup = null;
  let chosenRow = null;
  let beforeQueues = null;
  let firstPublic = null;
  let firstGoldBefore = null;
  let secondQueuesBefore = null;
  let secondPublic = null;
  let secondGoldBefore = null;
  const errors = [];
  const onPageError = error => errors.push(String(error?.message || error));
  existingPage.on('framenavigated', onNavigate);
  existingPage.on('pageerror', onPageError);

  try {
    const hook = await existingPage.evaluate(() => ({
      url: location.href,
      hasHook: !!window.__empireRecruitTestDebug,
      hasRows: typeof window.__empireRecruitTestDebug?.rows === 'function',
      hasClone: typeof window.__empireRecruitTestDebug?.cloneCityForTest === 'function',
      hasSetResources: typeof window.__empireRecruitTestDebug?.setResources === 'function',
      hasQueues: typeof window.__empireRecruitTestDebug?.queue === 'function',
    }));
    if (!hook.hasHook || !hook.hasRows || !hook.hasClone || !hook.hasSetResources || !hook.hasQueues) {
      return result('BLOCK_CIVTEST_HOOK_INCOMPLETE', attemptId, { cityCount, hook, expectedFrozenBuild: FROZEN_BUILD });
    }
    if (hook.url !== startUrl || navigated) return result('BLOCK_PAGE_CHANGED_DURING_PREFLIGHT', attemptId, { startUrl, hookUrl: hook.url });

    let cityIds = await debugCall(existingPage, 'playerCityIds');
    if (!Array.isArray(cityIds) || cityIds.length === 0 || cityIds.length > cityCount) {
      return result('BLOCK_ISOLATED_CITY_FIXTURE_REQUIRED', attemptId, { cityCount, observedCityIds: cityIds });
    }
    if (cityIds.length < cityCount) {
      await debugCall(existingPage, 'cloneCityForTest', cityIds[0], cityCount - cityIds.length);
      cityIds = await debugCall(existingPage, 'playerCityIds');
    }
    if (!Array.isArray(cityIds) || cityIds.length !== cityCount || new Set(cityIds).size !== cityCount) {
      return result('BLOCK_CITY_FIXTURE_COUNT_MISMATCH', attemptId, { cityCount, cityIds });
    }
    setup = { cityIds, manpowerBudget: null };
    await debugCall(existingPage, 'clearQueues');
    const initialQueues = await cityQueues(existingPage, cityIds);
    if (Object.values(initialQueues).some(q => q.length !== 0)) {
      return result('BLOCK_QUEUE_CLEAR_FAILED', attemptId, { setup, initialQueues });
    }

    const rows = await debugCall(existingPage, 'rows');
    if (!Array.isArray(rows)) return result('BLOCK_PUBLIC_CATALOG_UNAVAILABLE', attemptId, { setup, observedRows: rows });
    const candidates = rows.filter(r => r.totalCities === cityCount && r.capableCities === cityCount
      && !SUPER_UNIT_IDS.has(r.id)
      && Number.isFinite(r.koszt) && r.koszt > 0 && Number.isFinite(r.manpowerCost) && r.manpowerCost > 0)
      .filter(r => Object.values(r.stockCost || {}).every(value => Number.isFinite(value)
        && value >= 0 && value * cityCount <= 100000))
      .sort((a, b) => a.koszt - b.koszt || a.id.localeCompare(b.id));
    chosenRow = candidates[0] || null;
    if (!chosenRow) {
      return result('BLOCK_NO_UNIFORM_AFFORDABLE_UNIT', attemptId, {
        setup, candidateRows: rows.filter(r => r.totalCities === cityCount),
        refusalDiagnostics: 'Need one positive-gold and positive-manpower unit available in every fixture city; no public-panel purchase was dispatched.',
      });
    }

    const generalId = await debugCall(existingPage, 'ensureAndSelectGeneral', 0);
    if (!generalId) return result('BLOCK_RECRUITING_GENERAL_UNAVAILABLE', attemptId, { setup, unitId: chosenRow.id });
    await debugCall(existingPage, 'openArmyRecruitSection');
    const panelBefore = await publicSnapshot(existingPage, chosenRow.id, cityIds);
    if (!panelBefore.rootPresent || !panelBefore.unitRowPresent || !panelBefore.selectedGeneral) {
      return result('BLOCK_PUBLIC_PANEL_NOT_READY', attemptId, {
        setup, unitId: chosenRow.id, generalId, panelBefore,
      });
    }
    const unitGold = Number(chosenRow.koszt);
    const unitManpower = Number(chosenRow.manpowerCost);
    const firstGoldBudget = unitGold * 3;
    const firstManpowerBudget = unitManpower * 3;
    setup.manpowerBudget = firstManpowerBudget;
    await debugCall(existingPage, 'setResources', firstGoldBudget, firstManpowerBudget);
    await setPublicQuantity(existingPage, chosenRow.id, cityCount);
    firstPublic = await publicSnapshot(existingPage, chosenRow.id, cityIds);
    if (firstPublic.quantity !== cityCount || firstPublic.displayedSelected !== cityCount
      || firstPublic.goAllDisabled || !firstPublic.selectedGeneral) {
      return result('BLOCK_FIRST_PUBLIC_INPUT_MISMATCH', attemptId, { setup, unitId: chosenRow.id, firstPublic });
    }
    beforeQueues = await cityQueues(existingPage, cityIds);
    firstGoldBefore = await debugCall(existingPage, 'gold');
    if (firstGoldBefore !== firstGoldBudget) {
      return result('BLOCK_STARTING_GOLD_MISMATCH', attemptId, {
        setup, unitId: chosenRow.id, expectedGold: firstGoldBudget, observedGold: firstGoldBefore, firstPublic,
      });
    }
    const firstBasketGold = cityCount * unitGold;
    const firstBasketManpower = cityCount * unitManpower;
    const firstSummaryMatches = firstPublic.summaryText.includes(`${firstBasketGold} ¤ / ${firstGoldBudget} ¤`)
      && firstPublic.summaryText.includes(`${firstBasketManpower} rekrutów / ${firstManpowerBudget} dostępnych`);
    if (!firstSummaryMatches) {
      return result('BLOCK_STARTING_BASKET_MISMATCH', attemptId, {
        setup, unitId: chosenRow.id, expected: { firstBasketGold, firstGoldBudget, firstBasketManpower, firstManpowerBudget },
        observedSummary: firstPublic.summaryText,
      });
    }
    const firstPreDispatchPublic = firstPublic;

    currentPhase = 'first-purchase';
    dispatchCount++;
    dispatchUncertain = true;
    await clickPublicGoAll(existingPage);
    await existingPage.waitForFunction(({ selector, unitId, expectedQty }) => {
      const root = document.querySelector(selector);
      const row = [...(root?.querySelectorAll('[data-unit]') || [])].find(el => el.getAttribute('data-unit') === unitId);
      const qty = row?.querySelector('[data-erp="qty"]');
      const queued = row?.querySelector('[data-erp-queued]');
      return !!row && Number(qty?.value) === expectedQty && Number(queued?.textContent) === 3;
    }, { selector: PANEL, unitId: chosenRow.id, expectedQty: cityCount - 3 }, { timeout: timeoutMs });
    if (navigated || existingPage.url() !== startUrl) throw new Error('main page changed during first purchase');
    dispatchUncertain = false;
    firstPublic = await publicSnapshot(existingPage, chosenRow.id, cityIds);
    const afterFirstQueues = await cityQueues(existingPage, cityIds);
    const firstGoldAfter = await debugCall(existingPage, 'gold');
    if (firstPublic.quantity !== cityCount - 3 || firstPublic.visibleQueued !== 3
      || countUnit(afterFirstQueues, chosenRow.id) !== 3 || firstGoldAfter !== 0) {
      return result('BLOCK_FIRST_PURCHASE_REFUSED_OR_MISMATCH', attemptId, {
        dispatchCount, setup, unitId: chosenRow.id,
        refusalDiagnostics: diagnostics({ phase: currentPhase, setup, row: chosenRow, publicState: firstPublic,
          beforeQueues, afterQueues: afterFirstQueues, goldBefore: firstGoldBefore, goldAfter: firstGoldAfter }),
      });
    }
    const firstPostSummaryMatches = firstPublic.summaryText.includes(`${(cityCount - 3) * unitGold} ¤ / 0 ¤`)
      && firstPublic.summaryText.includes(`${(cityCount - 3) * unitManpower} rekrutów / 0 dostępnych`);
    if (!firstPostSummaryMatches) {
      return result('BLOCK_FIRST_SPEND_SUMMARY_MISMATCH', attemptId, {
        dispatchCount, setup, unitId: chosenRow.id, expectedGoldAvailable: 0,
        expectedManpowerAvailable: 0, observedSummary: firstPublic.summaryText,
      });
    }

    const firstTouched = changedUnitCounts(beforeQueues, afterFirstQueues, chosenRow.id).map(x => x.cityId);
    const retryQuantity = cityCount - 3;
    const retryGoldBudget = unitGold * retryQuantity;
    const retryManpowerBudget = unitManpower * retryQuantity;
    await debugCall(existingPage, 'setResources', retryGoldBudget, retryManpowerBudget);
    const refreshedRows = await debugCall(existingPage, 'rows');
    const refreshedRow = refreshedRows.find(r => r.id === chosenRow.id);
    if (!refreshedRow || refreshedRow.koszt !== unitGold || refreshedRow.manpowerCost !== unitManpower
      || refreshedRow.queued !== 3 || refreshedRow.capableCities !== cityCount) {
      return result('BLOCK_RETRY_COST_OR_QUEUE_REFRESH_MISMATCH', attemptId, {
        dispatchCount, setup, unitId: chosenRow.id, originalRow: chosenRow, refreshedRow,
      });
    }
    await setPublicQuantity(existingPage, chosenRow.id, retryQuantity);
    secondPublic = await publicSnapshot(existingPage, chosenRow.id, cityIds);
    secondQueuesBefore = await cityQueues(existingPage, cityIds);
    secondGoldBefore = await debugCall(existingPage, 'gold');
    if (navigated || existingPage.url() !== startUrl) {
      return result('BLOCK_PAGE_CHANGED_BEFORE_RETRY', attemptId, { dispatchCount, setup, unitId: chosenRow.id });
    }
    if (secondPublic.quantity !== retryQuantity || secondPublic.displayedSelected !== retryQuantity
      || countUnit(secondQueuesBefore, chosenRow.id) !== 3 || secondGoldBefore !== retryGoldBudget) {
      return result('BLOCK_RETRY_PRECONDITION_MISMATCH', attemptId, {
        dispatchCount, setup, unitId: chosenRow.id,
        refusalDiagnostics: diagnostics({ phase: 'retry-precondition', setup, row: refreshedRow,
          publicState: secondPublic, beforeQueues: afterFirstQueues, afterQueues: secondQueuesBefore,
          goldBefore: secondGoldBefore, goldAfter: secondGoldBefore }),
      });
    }
    if (!secondPublic.summaryText.includes(`${retryGoldBudget} ¤ / ${retryGoldBudget} ¤`)
      || !secondPublic.summaryText.includes(`${retryManpowerBudget} rekrutów / ${retryManpowerBudget} dostępnych`)) {
      return result('BLOCK_RETRY_BASKET_REFRESH_MISMATCH', attemptId, {
        dispatchCount, setup, unitId: chosenRow.id, expected: { retryGoldBudget, retryManpowerBudget },
        observedSummary: secondPublic.summaryText,
      });
    }
    const retryPreDispatchPublic = secondPublic;

    currentPhase = 'retry-purchase';
    dispatchCount++;
    dispatchUncertain = true;
    await clickPublicGoAll(existingPage);
    await existingPage.waitForFunction(({ selector, unitId, cityCount: expectedTotal }) => {
      const root = document.querySelector(selector);
      const row = [...(root?.querySelectorAll('[data-unit]') || [])].find(el => el.getAttribute('data-unit') === unitId);
      const qty = row?.querySelector('[data-erp="qty"]');
      const queued = row?.querySelector('[data-erp-queued]');
      return !!row && Number(qty?.value) === 0 && Number(queued?.textContent) === expectedTotal;
    }, { selector: PANEL, unitId: chosenRow.id, cityCount }, { timeout: timeoutMs });
    if (navigated || existingPage.url() !== startUrl) throw new Error('main page changed during retry purchase');
    dispatchUncertain = false;
    secondPublic = await publicSnapshot(existingPage, chosenRow.id, cityIds);
    const afterRetryQueues = await cityQueues(existingPage, cityIds);
    const retryGoldAfter = await debugCall(existingPage, 'gold');
    const addedOnRetry = changedUnitCounts(secondQueuesBefore, afterRetryQueues, chosenRow.id);
    const repurchasedFirstCities = addedOnRetry.filter(x => firstTouched.includes(x.cityId));
    const retryPostSummaryMatches = secondPublic.summaryText.includes('0 ¤ / 0 ¤')
      && secondPublic.summaryText.includes('0 rekrutów / 0 dostępnych');
    if (secondPublic.quantity !== 0 || secondPublic.visibleQueued !== cityCount
      || countUnit(afterRetryQueues, chosenRow.id) !== cityCount || retryGoldAfter !== 0
      || repurchasedFirstCities.length > 0 || !retryPostSummaryMatches) {
      return result('BLOCK_RETRY_PURCHASE_REFUSED_OR_MISMATCH', attemptId, {
        dispatchCount, setup, unitId: chosenRow.id, firstTouched,
        refusalDiagnostics: diagnostics({ phase: currentPhase, setup, row: refreshedRow,
          publicState: secondPublic, beforeQueues: secondQueuesBefore, afterQueues: afterRetryQueues,
          goldBefore: secondGoldBefore, goldAfter: retryGoldAfter }),
        repurchasedFirstCities,
      });
    }
    if (errors.length) return result('BLOCK_PAGEERRORS_OBSERVED', attemptId, { dispatchCount, setup, pageErrors: errors });
    return result('PUBLIC_PANEL_PURCHASE_RETRY_PASS', attemptId, {
      dispatchCount,
      cityCount,
      unitId: chosenRow.id,
      unitGoldCost: unitGold,
      unitManpowerCost: unitManpower,
      firstPhase: {
        requested: cityCount,
        accepted: 3,
        retainedDraft: cityCount - 3,
        basketBeforeDispatch: firstPreDispatchPublic.summaryText,
        goldBudget: firstGoldBudget,
        goldAfter: firstGoldAfter,
        goldSpent: firstGoldBudget - firstGoldAfter,
        manpowerBudget: firstManpowerBudget,
        manpowerAvailableAfter: 0,
        publicMessage: firstPublic.messageText,
        touchedCityIds: firstTouched,
      },
      retryPhase: {
        requested: retryQuantity,
        accepted: retryQuantity,
        refreshedQueuedBeforeRetry: 3,
        basketBeforeDispatch: retryPreDispatchPublic.summaryText,
        refreshedGoldBudget: retryGoldBudget,
        refreshedManpowerBudget: retryManpowerBudget,
        goldAfter: retryGoldAfter,
        goldSpent: retryGoldBudget - retryGoldAfter,
        visibleManpowerAfter: retryPostSummaryMatches ? 0 : 'MISMATCH',
        publicMessage: secondPublic.messageText,
        addedCityCounts: addedOnRetry,
        initialCitiesRepurchased: false,
      },
      finalPublicState: secondPublic,
      finalQueues: afterRetryQueues,
      pageErrors: errors,
      limitation: 'Host execution required. No runtime was launched in this package authoring turn; no result here asserts an actual purchase.',
    });
  } catch (error) {
    return result(dispatchUncertain ? 'UNKNOWN_AFTER_PUBLIC_PANEL_DISPATCH' : 'BLOCK_HOST_ADAPTER_EXCEPTION', attemptId, {
      dispatchCount,
      currentPhase,
      setup,
      unitId: chosenRow?.id ?? null,
      refusalDiagnostics: diagnostics({ phase: currentPhase, setup, row: chosenRow,
        publicState: secondPublic || firstPublic, beforeQueues: secondQueuesBefore || beforeQueues,
        afterQueues: null, goldBefore: secondGoldBefore ?? firstGoldBefore, goldAfter: null, error }),
      pageErrors: errors,
      safeInstruction: dispatchUncertain ? 'Do not repeat or retry this page after an uncertain dispatch; inspect queues/resources in the host.' : 'No additional purchase dispatch is authorized by this result.',
    });
  } finally {
    try { existingPage.off('framenavigated', onNavigate); } catch {}
    try { existingPage.off('pageerror', onPageError); } catch {}
  }
}

module.exports = { KEY, FROZEN_BUILD, runRecruitPurchaseRetry };
