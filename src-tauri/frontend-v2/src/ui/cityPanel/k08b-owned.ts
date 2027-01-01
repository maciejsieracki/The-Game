/**
 * K08B-3 (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K08B-Q1, round 3, batch `owned`): list 'Buildings in the city' (pin `9b019a7d8`,
 * `gra/src/ui/cityPanel.ts`) — `renderBuildingsOwned` i prawa karta `renderBuildingsOwnedRightPanel`.
 * Jednostki DOM: 2 z zbioru 24 (`P5-8-K08B.md` §3, wiersze `renderBuildingsOwned` i `renderBuildingsOwnedRightPanel`).
 *
 * PLIK GENEROWANY przez `tools/dom-harness/gen-k08b-port.mjs --batch owned` (bloki = pin + `k08b-subs.mjs`).
 * Manual edit of block `// pin 9b019a7d8 …` … `// pin-end` = FAIL of gate `verify-k08b-copies.mjs --batch owned`.
 * Delegaty bez portu: `k08b-deps.ts` (K08B-Z7, wiring `setK06bDeps`: NIE_ZROBIONE).
 */

import { BUILDING_UPKEEP_ZERO_LABEL, PH, cityPanelChipIconWrap } from './k01a-fundament';
import { formatBuildingUpkeepTotalHtml } from './k01b-f';
import { formatResourceUpkeepText, sumOwnedBuildingsResourceUpkeep } from './k01b-r';
import { el } from './k01b-dom';
import { createScrollList } from './k02-units';
import { cfg, type City, type GameData } from './k05b-host';
import { appendOwnedBuildingRow } from './k06b-kolejki';
import { groupBuiltBuildingIds, sumOwnedBuildingsUpkeep } from './k08b-deps';
import { withW4TabCard } from './k08b-rail';
import { t } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay

// ─── Jednostki K08B, partia k08b-owned.ts (kopie pinu wygenerowane; markery = bramka verify-k08b-copies.mjs) ─────────────

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:9504-9575
export function renderBuildingsOwned(
  mount: HTMLElement,
  city: City,
  data: GameData | null,
  opts?: { visibleRows?: number; scrollFill?: boolean; compact?: boolean },
): void {
  mount.innerHTML = '';
  const compact = opts?.compact === true;
  if (compact) mount.classList.add('bld-owned-compact-mount');
  // P-PRODUKCJA-BUDYNKI-WYBUDOWANE-PRAWA-KOLUMNA, znalezisko Evaluatora (2026-08-12): mount
  // jest już w DOM w tym miejscu (withW4TabCard robi appendChild PRZED render(body)), więc
  // closest('.civ-ux-right') poprawnie rozstrzyga stronę -- karty szczegółów muszą dokować
  // po tej samej stronie co lista wywołująca, nie zawsze po lewej.
  const detailSide: 'left' | 'right' = mount.closest('.civ-ux-right') ? 'right' : 'left';
  const built = cfg.getBuiltBuildingIds?.(city.id);
  const builtCount = built?.length ?? 0;
  let titleHtml = compact
    ? `<span>${t('k08b-owned-budynki-builtcount', { builtCount: String(builtCount) })}</span>`
    : `<span>${t('k08b-owned-budynki-w-miescie')}${built ? ' (' + built.length + ')' : ''}</span>${built ? '' : PH()}`;
  if (built && data && built.length > 0 && compact) {
    const totalUpkeep = sumOwnedBuildingsUpkeep(built, data, city);
    const totalResUpkeep = sumOwnedBuildingsResourceUpkeep(built, data);
    if (totalUpkeep === 0 && Object.keys(totalResUpkeep).length === 0) {
      titleHtml += `<span class="bld-owned-title-upkeep">· ${valueLabel(BUILDING_UPKEEP_ZERO_LABEL)}</span>`;
    } else {
      const parts: string[] = [];
      if (totalUpkeep > 0) parts.push(`−${totalUpkeep}${cityPanelChipIconWrap('res-treasury', 9)}`);
      const res = formatResourceUpkeepText(totalResUpkeep, true);
      if (res) parts.push(res);
      titleHtml += `<span class="bld-owned-title-upkeep">· ${parts.join(' ')}</span>`;
    }
  }
  mount.appendChild(el('div', 'ptitle', titleHtml));
  if (built && data) {
    if (built.length === 0) { mount.appendChild(el('div', 'muted', t('k08b-owned-brak'))); return; }
    if (!compact) {
      const totalUpkeep = sumOwnedBuildingsUpkeep(built, data, city);
      const totalResUpkeep = sumOwnedBuildingsResourceUpkeep(built, data);
      const summary = el('div', 'bld-owned-summary');
      summary.innerHTML = formatBuildingUpkeepTotalHtml(totalUpkeep, totalResUpkeep);
      mount.appendChild(summary);
    }
    const scroll = opts?.scrollFill
      ? createScrollList('list-scroll', { fill: true })
      : opts?.visibleRows != null
        ? createScrollList('list-scroll', { visible: opts.visibleRows })
        : null;
    const target = scroll ?? mount;
    const groups = groupBuiltBuildingIds(built, data.buildings);
    for (const { grupa, ids } of groups) {
      const isEmpty = ids.length === 0;
      if (compact && isEmpty) continue;
      const details = el('details', `bld-group${isEmpty ? ' bld-group-empty' : ''}`);
      details.open = !isEmpty;
      const summary = el('summary', 'bld-group-h');
      summary.textContent = isEmpty ? `${grupa} —` : `${grupa} (${ids.length})`;
      details.appendChild(summary);
      if (isEmpty) {
        if (!compact) {
          details.appendChild(el('div', 'muted bld-group-empty-note', t('k08b-owned-brak')));
        }
      } else {
        for (const id of ids) appendOwnedBuildingRow(details, id, data, city, { compact, detailSide });
      }
      target.appendChild(details);
    }
    if (scroll) mount.appendChild(scroll);
  } else if (!compact) {
    [t('k08b-owned-spichlerz'), t('k08b-owned-cegielnia'), t('k08b-owned-targowisko'), t('k08b-owned-swiatynia')].forEach(n =>
      mount.appendChild(el('div', 'bld', `${cityPanelChipIconWrap('cp-buildings', 14)}<span class="bn">${n}</span>`)));
  }
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:9661-9677
export function renderBuildingsOwnedRightPanel(
  mount: HTMLElement,
  city: City,
  data: GameData | null,
): void {
  mount.innerHTML = '';
  withW4TabCard(mount, 'cs-owned-right', city, body => {
    // Bez scrollFill/visibleRows celowo — `target` w renderBuildingsOwned staje
    // się wtedy `mount` (bez wewnętrznego list-scroll o ograniczonej wysokości),
    // więc JEDYNY scroll to ten z `.civ-w4-tab-body--scroll` (cała karta), a nie
    // podwójny/zagnieżdżony pasek. / EN: intentionally no scrollFill/visibleRows
    // — this makes renderBuildingsOwned append groups straight into `mount`
    // (no capped-height inner list-scroll), so the card's own body scrollbar is
    // the single scroll region instead of a nested one.
    renderBuildingsOwned(body, city, data);
  }, { scrollable: true });
}
// pin-end
