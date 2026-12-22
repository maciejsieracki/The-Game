/**
 * K08D-3 (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K08D-Q1, runda 3, partia `religia`): karta i panel „Religia" z pinu `edb8fb56`
 * (`gra/src/ui/cityPanel.ts`) — `renderReligia` (:4112-4220), `buildTopBarReligiaDetailCard` (:5992-6039),
 * `appendCompositionBlock` (:3814-3834).
 *
 * PLIK GENEROWANY przez `tools/dom-harness/gen-k08d-port.mjs --batch religia` (bloki = pin, `k08d-subs.mjs`).
 * Edycja ręczna bloku `// pin edb8fb56 …` … `// pin-end` = FAIL bramki `verify-k08d-copies.mjs`.
 * Reguły (`religiaSzPunkty`, `religiaXRelTop`, `resolveEmpireSnap`) = delegaty `k08d-deps.ts` (P5.13).
 */

import { el, appendDetailSection, appendDetailAlgo, gridDetailRow } from './k01b-dom';
import { appendDetailGrid } from './k03-detail';
import {
  cityPanelChipIcon, cityPanelChipIconWrap, PH, pctSubheadHtml, shortIndLabel, signed,
  type BreakdownLine, type EmpireHudSnap, type TabIndicatorChip,
} from './k01a-fundament';
import { appendTabIndicators } from './k02-units';
import { appendW4SignedBreakdownSections } from './k02-breakdown';
import type { CityView } from './k01b-t';
import { cfg, type City, type GameData } from './k05b-host';
import { appendSectionTitleWithDetails } from './k08b-title';
import { religiaSzPunkty, religiaXRelTop, resolveEmpireSnap } from './k08d-deps';
import { t } from '../../i18n'; // i18n-overlay

// ─── Jednostki K08D, partia k08d-religia.ts (kopie pinu wygenerowane; markery = bramka verify-k08d-copies.mjs) ─────────────

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:3907-3927
export function appendCompositionBlock(
  parent: HTMLElement,
  title: string,
  lines: { label: string; pct: number; note?: string }[],
  footnote?: string,
): void {
  if (!lines.length) return;
  appendDetailSection(parent, title);
  const g = appendDetailGrid(parent);
  for (const row of lines) {
    const val = row.note ? `${row.pct}% · ${row.note}` : `${row.pct}%`;
    gridDetailRow(g, row.label, val);
  }
  if (footnote) {
    const note = document.createElement('div');
    note.className = 'dc-note';
    note.style.fontStyle = 'normal';
    note.textContent = footnote;
    parent.appendChild(note);
  }
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:6092-6139
export function buildTopBarReligiaDetailCard(
  city: City,
  view: CityView,
  empire: EmpireHudSnap,
  data: GameData | null,
): HTMLDivElement {
  const relSt = cfg.getReligionState?.(city.id);
  const relName = empire.stateReligion ?? relSt?.dominujaca ?? '—';
  const relStock = Math.round(empire.religionStock ?? 0);
  const cityRel = Math.round(relSt?.przyrostWiernych ?? 0);
  const relRateEmp = Math.round(empire.religionRate ?? 0);
  const share = empire.religionSharePct ?? relSt?.udzialPct ?? 0;

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>🛕 ${t('k08d-religia-religia-co-to-znaczy')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    t('k08d-religia-religia-panstwowa-to-tozsamosc');
  card.appendChild(intro);

  appendDetailSection(card, t('k08d-religia-co-widzisz-na-pasku'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, /*q'*/`${t('k08d-religia-duza-liczba')} 🛕`, `${relStock} — ${t('k08d-religia-wierni-relname-w-panstwie', { relName: String(relName) })}`);
  gridDetailRow(g0, t('k08d-religia-udzial-wiary'), `${share}${t('k08d-religia-ludnosci')}`);
  gridDetailRow(g0, t('k08d-religia-dopisek-x'), `${signed(cityRel)} — ${t('k08d-religia-ten-grod-szerzy-religie')}`);
  gridDetailRow(g0, t('k08d-religia-imperium-lacznie'), `${signed(relRateEmp)}`);

  appendDetailSection(card, t('k08d-religia-po-co-religia-w'));
  const g1 = appendDetailGrid(card);
  const xRelTop = religiaXRelTop(city.ownerId, data);
  gridDetailRow(g1, t('k08d-religia-szczescie-z-wiary'), `${t('k08d-religia-proporcjonalnie-do-udzialu-100', { xRelTop: String(xRelTop) })}${xRelTop}`);
  gridDetailRow(g1, t('k08d-religia-szerzenie'), t('k08d-religia-sasiednie-miasta-swiatynia-prz'));

  appendDetailAlgo(card, t('k08d-religia-gdzie-zarzadzac'), [
    t('k08d-religia-prawa-kolumna-ikona-religia'),
    t('k08d-religia-buduj-swiatynie-wiecej-presji'),
    t('k08d-religia-podboj-stopniowa-konwersja-ku'),
  ]);
  return card;
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:4205-4313
export function renderReligia(mount: HTMLElement, city: City, view: CityView | null, data: GameData | null): void {
  mount.innerHTML = '';
  const relState = cfg.getReligionState?.(city.id) ?? null;
  const empire = resolveEmpireSnap(city, null, data);

  appendSectionTitleWithDetails(
    mount,
    `<span>${t('k08d-religia-religia')}</span>${relState ? '' : PH()}`,
    () => {
      if (view) return buildTopBarReligiaDetailCard(city, view, empire, data);
      const card = el('div', 'detail-card');
      card.appendChild(el('div', 'dc-h', `<span>${cityPanelChipIconWrap('res-religion', 14)} ${t('k08d-religia-religia-szczegoly')}</span>`));
      if (relState) {
        const g = appendDetailGrid(card);
        gridDetailRow(g, t('k08d-religia-dominujaca'), relState.dominujaca);
        gridDetailRow(g, t('k08d-religia-udzial'), `${relState.udzialPct}%`);
        const szPkt = religiaSzPunkty(relState.wplywSzczescie, city.ownerId);
        gridDetailRow(g, t('k08d-religia-wplyw-na-sz'), `${szPkt >= 0 ? '+' : ''}${szPkt} ${t('k08d-religia-pkt')}`);
      } else {
        card.appendChild(el('div', 'dc-note', t('k08d-religia-brak-danych-silnika-hak')));
      }
      return card;
    },
  );

  const relChips: TabIndicatorChip[] = [];
  // G4/G15: wskaźnik [-1,+1] z silnika → punkty Szczęścia tej epoki (ta sama funkcja,
  // którą liczy `computeHappinessBreakdown`).
  const relSzPkt = relState ? religiaSzPunkty(relState.wplywSzczescie, city.ownerId) : 0;
  if (relState) {
    relChips.push({
      icon: cityPanelChipIcon('res-religion', 14),
      label: shortIndLabel(relState.dominujaca, 12),
      value: `${relState.udzialPct}%`,
      cls: 'gold',
      title: relState.dominujaca,
    });
    relChips.push({
      icon: cityPanelChipIcon('chip-happiness', 14),
      label: t('sz-skrot'),
      value: `${relSzPkt >= 0 ? '+' : ''}${relSzPkt}`,
      cls: relSzPkt >= 0 ? 'green' : 'red',
      title: t('k08d-religia-wplyw-na-szczescie-pkt'),
    });
    if (relState.przyrostWiernych != null) {
      relChips.push({
        icon: '✦',
        label: t('k08d-religia-wierni'),
        value: `${signed(Math.round(relState.przyrostWiernych))}`,
        cls: relState.przyrostWiernych > 0 ? 'green' : 'muted',
      });
    }
  } else if (empire.stateReligion) {
    relChips.push({
      icon: cityPanelChipIcon('res-religion', 14),
      label: t('k08d-religia-panstwo'),
      value: shortIndLabel(empire.stateReligion, 14),
      cls: 'gold',
    });
  }
  appendTabIndicators(mount, relChips);

  if (relState?.stateReligion) {
    const stateNote = document.createElement('di' + 'v');
    stateNote.className = 'rsb';
    stateNote.innerHTML =
      `<span class="muted">${t('k08d-religia-religia-panstwa')}</span> <span class="gold">${relState.stateReligion}</span>`;
    mount.appendChild(stateNote);
  }
  if (relState?.sklad && relState.sklad.length > 0) {
    appendCompositionBlock(
      mount,
      t('k08d-religia-sklad-wyznawcow'),
      relState.sklad.map(s => ({
        label: s.name,
        pct: s.pct,
        note: relState.stateReligion && s.name !== relState.stateReligion ? t('k08d-religia-obca') : undefined,
      })),
    );
  }

  const relLines: BreakdownLine[] = relState?.zrodla?.map(z => ({ label: z.nazwa, value: z.wartosc })) ?? [];
  if (relState) {
    if (relSzPkt !== 0 && !relLines.some(l => /szczęście/i.test(l.label))) {
      relLines.push({ label: t('k08d-religia-wplyw-na-szczescie'), value: relSzPkt });
    }
    if (relState.przyrostWiernych != null && relState.przyrostWiernych !== 0
        && !relLines.some(l => /szerzenie/i.test(l.label))) {
      relLines.push({ label: t('k08d-religia-szerzenie-wiernych'), value: relState.przyrostWiernych });
    }
  }
  appendW4SignedBreakdownSections(
    mount,
    pctSubheadHtml('res-religion', t('k08d-religia-religia-skladniki')),
    relLines,
    t('k08d-religia-brak-rozpisanych-skladnikow-re'),
  );

  if (relState) {
    const sum = el('div', 'rsb civ-w4-rel-summary');
    sum.style.cssText = 'margin-top:0.35em;font-size:0.82em;display:flex;justify-content:space-between;align-items:center;gap:0.35em;flex-wrap:wrap;';
    const szCls = relSzPkt >= 0 ? 'green' : 'red';
    sum.innerHTML =
      `<span style="color:#e8e0c8;">${relState.dominujaca} ${t('k08d-religia-kult-panstwa')}</span>` +
      `<span class="${szCls} val">${relState.udzialPct}% · ${relSzPkt >= 0 ? '+' : ''}${relSzPkt}</span>`;
    mount.appendChild(sum);
  }
}
// pin-end
