'use strict';

const KEY = 'C22/MIG15/TASK04/G43/OP/RECRUIT-ROW-READONLY-PROBE/01';
const PANEL = '[data-erp-root]';
const UNIT_ID = 'Łucznik';
const UNIT_LABEL = 'Łucznik';
const INPUT_LABEL = `Liczba ${UNIT_LABEL}`;
const GO_LABEL = `Rekrutuj ${UNIT_LABEL}`;
const usedPageObjects = new WeakSet();

function result(status, details = {}) {
  return { taskKey: KEY, status, workflow: 'STOP', p8: 'HOLD', hostRuntimePass: false,
    browserLaunched: false, hostLaunched: false, purchaseDispatches: 0, userSaveCalls: 0,
    ...details };
}

function pageLike(p) {
  return p && typeof p.url === 'function' && typeof p.evaluate === 'function'
    && typeof p.mainFrame === 'function' && typeof p.on === 'function'
    && typeof p.off === 'function';
}

async function hook(page, method) {
  return page.evaluate(name => {
    const d = window.__empireRecruitTestDebug;
    if (!d || typeof d[name] !== 'function') throw new Error(`civTest hook missing: ${name}`);
    return d[name]();
  }, method);
}

async function captureDom(page) {
  return page.evaluate(({ selector, id, label, goLabel }) => {
    const root = document.querySelector(selector);
    const rows = [...(root?.querySelectorAll('[data-unit]') || [])];
    const row = rows.find(el => el.getAttribute('data-unit') === id);
    const inputs = [...(row?.querySelectorAll('[data-erp="qty"]') || [])];
    const input = inputs.find(el => el.getAttribute('aria-label') === label) || null;
    const buttons = [...(row?.querySelectorAll('[data-erp="go"]') || [])];
    const go = buttons.find(el => el.getAttribute('aria-label') === goLabel) || null;
    const summary = root?.querySelector('[data-erp-summary]');
    return {
      url: location.href,
      rootPresent: !!root,
      exactUnitRows: rows.filter(el => el.getAttribute('data-unit') === id).length,
      rowPresent: !!row,
      rowClass: row?.className ?? null,
      rowBlocked: row ? row.classList.contains('is-blocked') : null,
      visibleRowText: row?.innerText ?? null,
      inputExactAccessibleLabel: input?.getAttribute('aria-label') ?? null,
      inputCountInRow: inputs.length,
      inputDisabled: input ? !!input.disabled : null,
      inputValue: input ? input.value : null,
      inputMax: input?.getAttribute('max') ?? null,
      inputLabelMatches: !!input,
      goExactAccessibleLabel: go?.getAttribute('aria-label') ?? null,
      goCountInRow: buttons.length,
      goDisabled: go ? !!go.disabled : null,
      rowShortfall: row?.querySelector('[data-erp-row-shortfall]')?.innerText?.trim() ?? null,
      stockMissingChips: [...(row?.querySelectorAll('[data-erp-stock-missing]') || [])].map(x => x.innerText.trim()),
      summaryText: summary?.innerText?.trim() ?? null,
      generalWarning: root?.querySelector('[data-erp-gen-warn]')?.innerText?.trim() ?? null,
    };
  }, { selector: PANEL, id: UNIT_ID, label: INPUT_LABEL, goLabel: GO_LABEL });
}

async function capture(page) {
  const [dom, rows, gold, cityIds] = await Promise.all([
    captureDom(page), hook(page, 'rows'), hook(page, 'gold'), hook(page, 'playerCityIds'),
  ]);
  const matches = Array.isArray(rows) ? rows.filter(r => r?.id === UNIT_ID) : [];
  return {
    dom,
    source: {
      rowMatchCount: matches.length,
      row: matches.length === 1 ? matches[0] : null,
      ownerTreasuryGold: Number.isFinite(gold) ? gold : null,
      ownedCityIds: Array.isArray(cityIds) ? cityIds : null,
      ownedCityCount: Array.isArray(cityIds) ? cityIds.length : null,
      manpowerByCity: null,
      stockPoolByCity: null,
      citySiegeStatus: null,
      overManpowerLimit: null,
      currentEpochAndUnlockedTechnologies: null,
      unavailableFields: [
        'Per-city manpower and over-Manpower state: no read-only accessor in this hook.',
        'Per-city stock pools: no read-only accessor in this hook; the setResources hook writes stock but has no getter.',
        'City siege state: no accessor in this hook.',
        'Epoch and unlocked technologies: no accessor in this hook.',
        'Bound unit definition and authoritative purchase-gate diagnostics: rows() reports capability/row costs, not the underlying gate breakdown.',
      ],
    },
  };
}

/** Attach-only observer. The host must have already completed its isolated fixture configuration.
 * This function only samples the exact public Łucznik row, reads supported hook state, and opens/
 * refreshes the army recruitment view. It never writes fixture resources or any public input.
 */
async function runRecruitRowReadonlyProbe({ existingPage }) {
  if (!pageLike(existingPage)) return result('BLOCK_EXISTING_PAGE_REQUIRED');
  if (usedPageObjects.has(existingPage)) return result('BLOCK_PAGE_OBJECT_ALREADY_USED');
  let url;
  try { url = new URL(existingPage.url()); } catch { return result('BLOCK_BAD_PAGE_URL'); }
  if (url.searchParams.get('playtest') !== 'mapa' || url.searchParams.get('civTest') !== '1') {
    return result('BLOCK_CIVTEST_BOOTSTRAP_REQUIRED', { observedUrl: existingPage.url(), requiredQuery: '?playtest=mapa&civTest=1' });
  }
  usedPageObjects.add(existingPage);
  const startUrl = existingPage.url();
  let navigated = false;
  const frame = existingPage.mainFrame();
  const onNavigate = f => { if (f === frame) navigated = true; };
  existingPage.on('framenavigated', onNavigate);
  try {
    const before = await capture(existingPage);
    if (before.dom.url !== startUrl || navigated) return result('BLOCK_PAGE_CHANGED_DURING_PREFLIGHT', { before });
    // This is the harness's view-open/refresh boundary; it does not dispatch recruitment.
    await hook(existingPage, 'openArmyRecruitSection');
    const after = await capture(existingPage);
    if (navigated || existingPage.url() !== startUrl) return result('BLOCK_PAGE_CHANGED_DURING_REFRESH', { before, after });
    const identityOk = after.dom.exactUnitRows === 1 && after.dom.inputCountInRow === 1
      && after.dom.inputLabelMatches && after.source.rowMatchCount === 1;
    return result(identityOk ? 'READONLY_OBSERVATION_CAPTURED' : 'BLOCK_EXACT_LUCZNIK_ROW_NOT_UNIQUE', {
      selectedUnitId: UNIT_ID,
      exactAccessibleLabels: { quantity: INPUT_LABEL, recruitButton: GO_LABEL },
      alreadyIsolatedConfigurationRequired: true,
      before,
      after,
      changeSummary: {
        inputDisabledChanged: before.dom.inputDisabled !== after.dom.inputDisabled,
        rowClassChanged: before.dom.rowClass !== after.dom.rowClass,
        rowTextChanged: before.dom.visibleRowText !== after.dom.visibleRowText,
        goldChanged: before.source.ownerTreasuryGold !== after.source.ownerTreasuryGold,
        sourceRowChanged: JSON.stringify(before.source.row) !== JSON.stringify(after.source.row),
      },
      limits: 'Observation only. No fill, click, dispatch, save, purchase, or retry. A captured result is not host runtime PASS and does not attribute the disabled state to a gate.',
    });
  } catch (e) {
    return result('BLOCK_READONLY_OBSERVATION_EXCEPTION', { error: String(e?.message || e) });
  } finally {
    try { existingPage.off('framenavigated', onNavigate); } catch {}
  }
}

module.exports = { KEY, runRecruitRowReadonlyProbe, captureDom };
