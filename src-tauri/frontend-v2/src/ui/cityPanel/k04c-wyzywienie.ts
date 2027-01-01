/**
 * K04C (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K04C-Q1, runda 1, batch 4a): karta „Wyżywienie i wzrost — szczegóły”.
 *
 * Pin `gra/src/ui/cityPanel.ts` (07d2fbd72) `buildRacjeWzrostDetailCard` :5663-5768. 1:1 DOM i tekst.
 * ZALOZENIA K04C-Z5 (wejscia z silnika, nie liczone w UI):
 * - `fed` = `CityPanelDto.growth.fed` (pin `resolveCityFedForUi`, ktore czyta `tick.perCityRows`);
 * - `bd` = skladniki WZROST% juz przyciete do `maxSafe` (pin `clampedGrowthBreakdown(view, maxSafe)`,
 *   ktore wola `reguly().rationGrowthPercent` — w v2 wynik przychodzi jako argument);
 * - `turnsDoNastepnego` = `CityPanelDto.growth.turnsToNextCitizen` (pin `turnsUntilNextCitizen`);
 * - `wyzwienieSummary` = tekst silnika (pin `wyzwienieSummaryLabel`, ktore wola reguly());
 * - `ludnosc` = `cityLudnoscAbsolutna(pop, epoka)` i `(1, epoka)` z silnika (pin `manpower.ts:489`).
 * Sumy bilansu (`cityFoodSplit`) i formaty (`formatWyzwienieLabel`, `formatManpower`) sa prezentacja jak w pinie.
 */
import type { EmpireFoodTickDetailDto, CityPanelK04CDto } from '../../viewmodel/types';
import type { CityView } from './k01b-t';
import type { GrowthPercentBreakdownK } from './k01b-dto';
import { el, appendDetailSection, appendDetailAlgo, gridDetailRow, setNoteHtml } from './k01b-dom';
import { appendDetailGrid, appendDetailFormula } from './k03-detail';
import { fmtDecPl, pluralTur, signed } from './k01a-fundament';
import { cityFoodSplit } from './k03-model';
import { formatManpowerK } from './k03-cards';
import { pluralCountSelector } from '../pluralCountSelector';
import { formatWyzwienieLabelK, WYZYWIENIE_SKALA } from './k04c-model';
import { t } from '../../i18n'; // i18n-overlay

/** Wejscia karty Wyzywienie i wzrost. */
export interface WyzywienieCardInputK {
  /** Widok miasta z DTO (`cityViewFromDto`); pola: poziomRacji, wzrostUlamkowy, maSpichlerz, ...). */
  view: CityView;
  /** `CityRefDto.population` (pin `city.population`). */
  population: number;
  /** `CityPanelDto.food.maxSafePoziom` (pin `cfg.getMaxSafePoziomRacji`). */
  maxSafe: number;
  /** Skladniki WZROST% przyciete do maxSafe (K04C-Z5). */
  bd: GrowthPercentBreakdownK;
  /** `CityPanelDto.growth.fed` (K04C-Z5). */
  fed: boolean;
  /** `CityPanelDto.growth.turnsToNextCitizen` (K04C-Z5). */
  turnsDoNastepnego: number | null;
  wyzywienie: CityPanelK04CDto['wyzywienie'];
}

/** Pin :5663-5768 `buildRacjeWzrostDetailCard`. */
export function buildWyzywienieDetailCardK(i: WyzywienieCardInputK): HTMLDivElement {
  const view = i.view;
  const maxSafe = i.maxSafe;
  const bd = i.bd;
  const fed = i.fed;
  const w = i.wyzywienie;
  const foodSplit = cityFoodSplit(view, maxSafe);
  const bilansDisplayLevel = Math.min(view.poziomRacji, maxSafe);
  const fmtLvl = (n: number): string => formatWyzwienieLabelK(n, WYZYWIENIE_SKALA);
  const tick: EmpireFoodTickDetailDto | null = w.tick;

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${t('k04c-wyzywienie-wyzywienie-i-wzrost-szczegoly')}</span>`));
  const intro = el('div', 'dc-note');
  setNoteHtml(intro,
    t('k04c-wyzywienie-lokalnie-produkcja-zywnosci-mi'),
  );
  card.appendChild(intro);

  appendDetailSection(card, t('k04c-wyzywienie-ludnosc-miasta'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, t('k04c-wyzywienie-obywatele-sloty'), String(i.population));
  gridDetailRow(g0, t('k04c-wyzywienie-ludnosc-absolutna'), `${t('k04c-wyzywienie-ludnoscabsolutna-osob', { ludnoscAbsolutna: String(formatManpowerK(w.ludnoscAbsolutna)), ludnoscAbsolutnaNum: pluralCountSelector(w.ludnoscAbsolutna, formatManpowerK(w.ludnoscAbsolutna)) })}`);
  gridDetailRow(g0, t('k04c-wyzywienie-skala-epoki'), `${t('k04c-wyzywienie-1-obywatel')} ${formatManpowerK(w.ludnoscNaObywatela)}`);

  appendDetailSection(card, t('k04c-wyzywienie-bilans-lokalny-to-miasto'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k04c-wyzywienie-produkcja-brutto'), `${signed(foodSplit.produkcja)} 🍞/t`);
  gridDetailRow(g1, t('k04c-wyzywienie-koszt-wyzywienia'), `${t('k04c-wyzywienie-racje-t-wyzywienie-bilansdispl', { racje: String(foodSplit.racje), bilansDisplayLev: String(fmtLvl(bilansDisplayLevel)) })}`);
  gridDetailRow(g1, t('k04c-wyzywienie-bilans'), `${signed(foodSplit.total)} 🍞/t`);
  if (foodSplit.clamped) {
    gridDetailRow(g1, t('wyz-auto-korekta'), `${t('k04c-wyzywienie-ustawione-wyzywienie-poziomrac', { poziomRacji: String(fmtLvl(view.poziomRacji)), bilansDisplayLev: String(fmtLvl(bilansDisplayLevel)) })}`);
  }
  if (w.wyzwienieSummary !== null) {
    gridDetailRow(g1, t('k04c-wyzywienie-wyzywienie'), w.wyzwienieSummary);
  }

  appendDetailSection(card, t('k04c-wyzywienie-wzrost-skladniki'));
  const g2 = appendDetailGrid(card);
  gridDetailRow(g2, t('k04c-wyzywienie-wyzywienie'), `${signed(bd.racje)}%`);
  gridDetailRow(g2, t('k04c-wyzywienie-male-miasto'), `${signed(bd.maleMiasto)}%`);
  gridDetailRow(g2, t('k04c-wyzywienie-spichlerz'), `${signed(bd.spichlerz)}%`);
  gridDetailRow(g2, t('k04c-wyzywienie-zdrowie'), `${signed(bd.zdrowie)}%`);
  gridDetailRow(g2, t('k04c-wyzywienie-szczescie'), `${signed(bd.szczescie)}%`);
  gridDetailRow(g2, t('k04c-wyzywienie-cywilizacja'), `${signed(bd.cywilizacja)}%`);
  // R-ZUZYCIE-SUROWCOW-OBYWATELE: 7. składnik WZROST% (pin :5716-5719).
  gridDetailRow(g2, t('k04c-wyzywienie-zaopatrzenie-obywateli'), `${signed(bd.zaopatrzenie)}%`);
  // P-ETYKIETA-KARTA-4750-MIESZANE-SEPARATORY (pin :5720-5724): suma tym samym formaterem co składniki.
  gridDetailRow(g2, t('k04c-wyzywienie-lacznie'), fed ? `${signed(bd.total)}%` : /*q'*/`— ${t('k04c-wyzywienie-glod')}`);
  gridDetailRow(g2, t('k04c-wyzywienie-postep-do-1-obywatela'), `${fmtDecPl(view.wzrostUlamkowy)} / 1`);
  gridDetailRow(
    g2,
    t('k04c-wyzywienie-kolejny-obywatel'),
    view.atPopCap ? t('k04c-wyzywienie-limit-ludnosci')
      : !fed ? t('k04c-wyzywienie-brak-glod')
        : i.turnsDoNastepnego === 0 ? t('k04c-wyzywienie-w-tej-turze')
          : i.turnsDoNastepnego != null ? `${t('k04c-wyzywienie-za')} ${i.turnsDoNastepnego} ${pluralTur(i.turnsDoNastepnego)}`
            : '—',
  );

  appendDetailFormula(card, t('k04c-wyzywienie-bilans-produkcja-brutto-ludnos'));
  appendDetailFormula(card, /*q'*/`${t('k04c-wyzywienie-wzrost-ludnosc-wzrost-100')} <${t('k04c-wyzywienie-1-zostaje-w-buforze')}`);

  if (view.maSpichlerz || view.maAkwedukt) {
    appendDetailSection(card, t('k04c-wyzywienie-budynki-wplywajace-na-wzrost'));
    const gB = appendDetailGrid(card);
    if (view.maSpichlerz) {
      gridDetailRow(gB, t('k04c-wyzywienie-spichlerz'), `${t('k04c-wyzywienie-spichlerz-wzrost-limit-ludnosc', { spichlerz: String(bd.spichlerz), popCapSpichlerz: String(view.popCapSpichlerz) })}`);
    }
    if (view.maAkwedukt) {
      gridDetailRow(gB, t('k04c-wyzywienie-akwedukt'), `${t('k04c-wyzywienie-limit-ludnosci-popcapzakwedukt', { popCapZAkwedukte: String(view.popCapZAkweduktem), popCapBezAkweduk: String(view.popCapBezAkweduktu) })}`);
    }
  }

  if (tick) {
    appendDetailSection(card, t('k04c-wyzywienie-magazyn-centralny-ostatnia-tur'));
    const g3 = appendDetailGrid(card);
    gridDetailRow(g3, t('k04c-wyzywienie-uprawa-i-hodowla'), `+${Math.round(tick.uprawaHodowla)} 🍞`);
    gridDetailRow(g3, t('k04c-wyzywienie-wyzywienie-ludnosci'), `−${Math.round(tick.wyzwienieLudnosci)} 🍞`);
    gridDetailRow(g3, t('k04c-wyzywienie-pomoc-miastom'), `−${Math.round(tick.pomocMiastom)} 🍞`);
    gridDetailRow(g3, t('k04c-wyzywienie-wojsko'), `−${Math.round(tick.wojsko)} 🍞`);
    gridDetailRow(g3, t('k04c-wyzywienie-w-magazynie'), `${Math.round(w.zapasyPanstwa ?? tick.zapasyPo)} / ${Math.round(tick.maxCap)} 🍞`);
  }

  appendDetailAlgo(card, t('k04c-wyzywienie-gdzie-zarzadzac'), [
    t('k04c-wyzywienie-suwak-wyzywienie-0-6'),
    t('k04c-wyzywienie-magazyn-centralny-panel-imperi'),
    t('k04c-wyzywienie-pola-w-okolicy-podnosza'),
  ]);
  return card;
}
