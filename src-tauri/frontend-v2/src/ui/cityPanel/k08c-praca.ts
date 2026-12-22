/**
 * K08C-1 (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K08C-Q1, runda 1, partia `praca`): karty szczegółów „Praca" (pin `edb8fb56`,
 * `gra/src/ui/cityPanel.ts`) — `buildPracaDetailCard` (karta „Podział pracy", ściąga) i `buildTopBarPracaDetailCard`
 * (karta paska u góry „🔨 Praca — co to znaczy"). Jednostki DOM: 2 z zbioru K08C (`P5-8-K08C.md` §0).
 *
 * PLIK GENEROWANY przez `tools/dom-harness/gen-k08c-port.mjs --batch praca` (bloki = pin, `k08c-subs.mjs`).
 * Edycja ręczna bloku `// pin edb8fb56 …` … `// pin-end` = FAIL bramki `verify-k08c-copies.mjs`.
 * Delegaty bez portu: `k08c-deps.ts` (readPodzialPracy, cityPracaSplit, procentPuliImperiumZBudynkow, computeView);
 * wiring: `controller/k08cWiring.ts` (NIE_ZROBIONE w produkcji: wywołujący = K09).
 */

import { cityPanelChipIconWrap, signed, type EmpireHudSnap } from './k01a-fundament';
import { appendDetailAlgo, appendDetailSection, el, gridDetailRow, setNoteHtml } from './k01b-dom';
import { appendDetailFormula, appendDetailGrid } from './k03-detail';
import { cfg, type City, type GameData } from './k05b-host';
import type { CityView } from './k01b-t';
import { PULA_LBL_PELNA, PULA_TIP } from './k01b-t';
import type { GameMap } from './k05a-fundament';
import {
  cityPracaSplit, computeView, procentPuliImperiumZBudynkow, readPodzialPracy,
} from './k08c-deps';
import { t } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay

// ─── Jednostki K08C, partia k08c-praca.ts (kopie pinu wygenerowane; markery = bramka verify-k08c-copies.mjs) ─────────────

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:5040-5112
export function buildPracaDetailCard(
  city: City,
  view: CityView | null,
  data: GameData | null,
): HTMLDivElement {
  const pctCfg = readPodzialPracy(city, data);
  const praca = view ? cityPracaSplit(city, view, data) : null;
  const built = cfg.getBuiltBuildingIds?.(city.id) ?? [];
  const maTargowisko = built.includes('targowisko');

  const card = el('div', 'detail-card');
  const head = el('div', 'dc-h');
  head.innerHTML = /*q'*/`<span>${t('k08c-praca-lokalny-przyrost-pracy-sciaga')}</span>`;
  card.appendChild(head);

  const pctB = praca?.pctBudynki ?? pctCfg.procentBudynki;
  const pctU = praca?.pctPuli ?? procentPuliImperiumZBudynkow(pctB);
  const summary = el('div', 'dc-summary muted');
  summary.style.cssText = 'font-size:0.88em;margin-bottom:0.35em;';
  summary.innerHTML = praca
    ? `${pctB}${t('k08c-praca-citypanelchipico-budynki-pctu', { cityPanelChipIco: String(cityPanelChipIconWrap('cp-buildings', 14)), pctU: String(pctU), cityPanelChipIco2: String(cityPanelChipIconWrap('chip-crate', 14)) })} · ${signed(praca.total)} ${cityPanelChipIconWrap('res-work', 14)}`
    : `${pctB}${t('k08c-praca-citypanelchipico-pctu-citypane', { cityPanelChipIco: String(cityPanelChipIconWrap('cp-buildings', 14)), pctU: String(pctU), cityPanelChipIco2: String(cityPanelChipIconWrap('chip-crate', 14)) })}`;
  card.appendChild(summary);

  const intro = el('div', 'dc-note');
  setNoteHtml(intro,
    /*q'*/`${t('k08c-praca-praca-to-surowiec-z')} ` +
    t('k08c-praca-kolejke-budowy-rekrutacji-a'),
  );
  card.appendChild(intro);

  appendDetailSection(card, t('k08c-praca-co-widac-w-panelu'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, t('k08c-praca-suwak-jak-wyzywienie'), `${t('k08c-praca-etykieta-pctb-pctu-jeden', { pctB: String(pctB), pctU: String(pctU) })}`);
  gridDetailRow(g0, t('k08c-praca-lewo-prawo'), t('k08c-praca-w-lewo-wiecej-do'));
  gridDetailRow(g0, t('k08c-praca-dlaczego-tu-po-lewej'), t('k08c-praca-podzial-pracy-karmi-produkcje'));

  appendDetailSection(card, t('k08c-praca-aktualny-podzial'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k08c-praca-praca'), praca ? `${signed(praca.total)} 🔨` : '—');
  gridDetailRow(g1, /*q'*/`→ ${t('k08c-praca-budynki')}`, praca ? `${signed(praca.doBudynkow)} (${praca.pctBudynki}%)` : '—');
  gridDetailRow(g1, `→ ${valueLabel(PULA_LBL_PELNA)}`, praca ? `${signed(praca.doPuli)} (${praca.pctPuli}%)` : '—');

  appendDetailFormula(card, t('k08c-praca-dobudynkow-round-praca-budynki'));
  appendDetailFormula(card, t('k08c-praca-dopuli-praca-dobudynkow-nigdy'));

  appendDetailSection(card, t('k08c-praca-trade-off-po-co'));
  const gt = appendDetailGrid(card);
  gridDetailRow(gt, /*q'*/`${t('k08c-praca-wiecej')} 🏛`, t('k08c-praca-szybciej-konczysz-budynki-i'));
  gridDetailRow(gt, /*q'*/`${t('k08c-praca-wiecej')} 📦`, t('k08c-praca-szybciej-kumulujesz-pule-pracy'));
  gridDetailRow(gt, t('k08c-praca-skrajnosci'), t('k08c-praca-100-zero-wplywu-do'));
  gridDetailRow(gt, t('k08c-praca-brak-pracy'), t('k08c-praca-gdy-0-suwak-nic'));

  appendDetailAlgo(card, t('k08c-praca-algorytm-splitpraca-production'), [
    t('k08c-praca-praca-netto-suma-z'),
    t('k08c-praca-dobudynkow-idzie-do-kolejki'),
    t('k08c-praca-dopuli-trafia-do-zapasu'),
    t('k08c-praca-kolejka-pusta-cala-praca'),
    t('k08c-praca-kolejka-zajeta-postep-dobudynk'),
    maTargowisko
      ? t('k08c-praca-targowisko-odblokowuje-reczna')
      : t('k08c-praca-bez-targowiska-reczna-konwersj'),
    t('k08c-praca-brak-pracy-brak-postepu'),
  ]);

  appendDetailAlgo(card, t('k08c-praca-suwak-ui'), [
    t('k08c-praca-kroki-co-10-zmiana'),
    t('k08c-praca-per-miasto-kazde-miasto'),
    t('k08c-praca-brak-pracy-w-turze'),
  ]);

  return card;
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:5870-5922
export function buildTopBarPracaDetailCard(
  city: City,
  view: CityView,
  empire: EmpireHudSnap,
  map: GameMap | null,
  data: GameData | null,
): HTMLDivElement {
  const pracaSplit = cityPracaSplit(city, view, data);
  const pctCfg = readPodzialPracy(city, data);
  const pctB = pracaSplit.pctBudynki;
  const pctU = pracaSplit.pctPuli;
  const pool = Math.round(empire.pracaPool ?? empire.pracaRate ?? 0);
  let empireSum = 0;
  if (map && data) {
    for (const c of (cfg.getCities?.() ?? []).filter(x => x.ownerId === city.ownerId)) {
      const v = computeView(c, map, data);
      if (v) empireSum += v.praca;
    }
  }

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>🔨 ${t('k08c-praca-praca-co-to-znaczy')}</span>`));
  const intro = el('div', 'dc-note');
  // P-PRACA-PANEL-EMOJI-ZAMIAST-IKON-Q1: było `.textContent =`, które z definicji NIE renderuje
  // HTML — nawet zmapowany 👤 lądował u gracza jako goły glif. `setNoteHtml` to ten sam helper
  // (`fontStyle:'normal'` + `innerHTML = cpInlineIcons(...)`), którym intro karty „Podział pracy"
  // już jest ustawiane w `buildPracaDetailCard`.
  setNoteHtml(intro,
    t('k08c-praca-praca-to-surowiec-z-2'));
  card.appendChild(intro);

  appendDetailSection(card, t('k08c-praca-co-widzisz-na-pasku'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, /*q'*/`${t('k08c-praca-duza-liczba')} 🔨`, `${pool} — ${t('k08c-praca-pula-pracy-imperium-zapas')}`);
  gridDetailRow(g0, t('k08c-praca-zloty-dopisek'), `${signed(pracaSplit.doBudynkow)} — ${t('k08c-praca-ten-grod-kolejka-budowy', { pctB: String(pctB) })}`);
  gridDetailRow(g0, t('k08c-praca-niebieski-dopisek'), `${signed(pracaSplit.doPuli)} — ${t('k08c-praca-ten-grod-pula-imperium', { pctU: String(pctU) })}`);
  gridDetailRow(g0, t('k08c-praca-suma-miast'), empireSum > 0 ? `${signed(empireSum)} ${t('k08c-praca-lacznie-z-wszystkich-grodow')}` : '—');

  appendDetailSection(card, t('k08c-praca-skad-bierze-sie-praca'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k08c-praca-praca-brutto'), `${signed(pracaSplit.total)} 🔨`);
  gridDetailRow(g1, /*q'*/`→ ${t('k08c-praca-budynki')}`, `${signed(pracaSplit.doBudynkow)} — ${t('k08c-praca-postep-w-kolejce-produkcji')}`);
  gridDetailRow(g1, `→ ${valueLabel(PULA_LBL_PELNA)}`, `${signed(pracaSplit.doPuli)} — ${valueLabel(PULA_TIP)}`);

  appendDetailFormula(card, t('k08c-praca-dobudynkow-round-praca-budynki'));
  appendDetailFormula(card, t('k08c-praca-dopuli-praca-dobudynkow-nigdy'));
  appendDetailAlgo(card, t('k08c-praca-gdzie-zarzadzac'), [
    t('k08c-praca-lewa-kolumna-podzial-pracy'),
    t('k08c-praca-mapa-okolicy-przypisz-na'),
    t('k08c-praca-kolejka-produkcji-po-lewej'),
  ]);
  return card;
}
// pin-end
