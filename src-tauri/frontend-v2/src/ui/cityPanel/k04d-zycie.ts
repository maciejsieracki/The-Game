/**
 * K04D (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K04D-Q1, runda 1): karty paska gornego — Żywność i Ludność.
 *
 * Pin `gra/src/ui/cityPanel.ts` (07d2fbd72): `buildTopBarZywnoscDetailCard` :5771-5839,
 * `buildTopBarLudnoscDetailCard` :5873-5957. 1:1 DOM i tekst (te same helpery prezentacji co pin).
 *
 * ZALOZENIA K04D (rozstrzygniete w P5-8-K04D.md, nie pytania):
 * - K04D-Z5: `cfg.getEmpireFoodTick` / `getEmpireFoodState` -> `wyzywienie.tick` / `wyzywienie.zapasyPanstwa` (K04C-Z5).
 * - K04D-Z3: `turns` karty Ludnosc = `growth.turnsToNextCitizen` z silnika (ta sama wartosc co K04C-Z5),
 *   nie przeliczana lokalnie przez `growthGainPerTurnSlots`.
 * - Zmienna `tickRow` (pin :5861) nieczytana w pinie — nie portowana.
 * - `empire` (parametr pina :5775) nieczytany w karcie Żywności — usuniety z API.
 */
import type { CityPanelK04CDto } from '../../viewmodel/types';
import { el, appendDetailSection, appendDetailAlgo, gridDetailRow } from './k01b-dom';
import { appendDetailGrid, appendDetailFormula } from './k03-detail';
import { fmtDecPl, pluralTur, signed, loafIconHtml } from './k01a-fundament';
import type { CityView } from './k01b-t';
import { cityFoodSplit } from './k03-model';
import { clampedGrowthBreakdown } from './k01b-r';
import { formatManpowerK } from './k03-cards';
import { pluralCountSelector } from '../pluralCountSelector';
import { formatWyzwienieLabelK, WYZYWIENIE_SKALA, resolveCityHealthK } from './k04c-model';
import { t } from '../../i18n'; // i18n-overlay

/** Wejscia karty Żywność (pin :5771). */
export interface ZywnoscCardInputK {
  view: CityView;
  /** `CityPanelDto.food.maxSafePoziom` (pin `cfg.getMaxSafePoziomRacji`). */
  maxSafe: number;
  /** Wejscia K04C-Z5 (magazyn centralny, podsumowanie wyzywienia). */
  wyzywienie: CityPanelK04CDto['wyzywienie'];
}

/** Pin :5771-5839 `buildTopBarZywnoscDetailCard`. */
export function buildTopBarZywnoscDetailCardK(i: ZywnoscCardInputK): HTMLDivElement {
  const { view, maxSafe, wyzywienie } = i;
  const tick = wyzywienie.tick;
  const foodSplit = cityFoodSplit(view, maxSafe);
  const bilansDisplayLevel = Math.min(view.poziomRacji, maxSafe);
  const fmtLvl = (n: number): string => formatWyzwienieLabelK(n, WYZYWIENIE_SKALA);
  // P-WZROSTPROCENT-SUROWY-POZIOM: przyciete do maxSafe (spojne z Bilansem).
  const bd = clampedGrowthBreakdown(view, maxSafe);

  const card = el('div', 'detail-card');
  const head = el('div', 'dc-h');
  head.innerHTML = `<span>${loafIconHtml('civ-v-loaf-chip')} ${t('k04d-zycie-zywnosc-co-to-znaczy')}</span>`;
  card.appendChild(head);

  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    t('k04d-zycie-bilans-lokalny-tego-miasta');
  card.appendChild(intro);

  appendDetailSection(card, t('k04d-zycie-co-widzisz-na-pasku'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, t('k04d-zycie-zielony-dopisek'), `${signed(foodSplit.total)} — ${t('k04d-zycie-bilans-lokalny-produkcja-racje')}`);
  gridDetailRow(g0, t('k04d-zycie-wzrost'), `${bd.total}${t('k04d-zycie-tempo-wzrostu-ludnosci')}`);

  appendDetailSection(card, t('k04d-zycie-skad-bierze-sie-zywnosc'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k04d-zycie-produkcja-brutto'), `${signed(foodSplit.produkcja)} 🍞/t`);
  gridDetailRow(g1, t('k04d-zycie-koszt-wyzywienia'), `${t('k04d-zycie-racje-t-wyzywienie-bilansdispl', { racje: String(foodSplit.racje), bilansDisplayLev: String(fmtLvl(bilansDisplayLevel)) })}`);
  gridDetailRow(g1, t('k04d-zycie-bilans-lokalny'), `${signed(foodSplit.total)} 🍞/t`);
  if (foodSplit.clamped) {
    gridDetailRow(g1, t('wyz-auto-korekta'), `${t('k04d-zycie-ustawione-wyzywienie-poziomrac', { poziomRacji: String(fmtLvl(view.poziomRacji)), bilansDisplayLev: String(fmtLvl(bilansDisplayLevel)) })}`);
  }
  if (wyzywienie.wyzwienieSummary != null) {
    gridDetailRow(g1, t('k04d-zycie-wyzywienie-aktywne'), wyzywienie.wyzwienieSummary);
  }

  appendDetailSection(card, t('k04d-zycie-wzrost-ludnosci'));
  const g2 = appendDetailGrid(card);
  gridDetailRow(g2, t('k04d-zycie-lacznie'), `${signed(bd.total)}%`);
  gridDetailRow(g2, t('k04d-zycie-ulamek'), view.wzrostUlamkowy.toFixed(2));
  gridDetailRow(g2, t('k04d-zycie-skladniki'), `${t('k04d-zycie-racje-racje-male-miasto', { racje: String(signed(bd.racje)), maleMiasto: String(signed(bd.maleMiasto)), spichlerz: String(signed(bd.spichlerz)) })}`);

  if (tick) {
    appendDetailSection(card, t('k04d-zycie-magazyn-centralny-ostatnia-tur'));
    const g3 = appendDetailGrid(card);
    gridDetailRow(g3, t('k04d-zycie-w-magazynie'), `${Math.round(wyzywienie.zapasyPanstwa ?? tick.zapasyPo)} / ${Math.round(tick.maxCap)} 🍞`);
    gridDetailRow(g3, t('k04d-zycie-pomoc-miastom'), `−${Math.round(tick.pomocMiastom)} 🍞`);
    gridDetailRow(g3, t('k04d-zycie-wojsko'), `−${Math.round(tick.wojsko)} 🍞`);
  }

  appendDetailFormula(card, t('k04d-zycie-bilans-produkcja-brutto-koszt'));
  appendDetailFormula(card, t('k04d-zycie-wzrost-ludnosc-wzrost-100'));

  appendDetailAlgo(card, t('k04d-zycie-gdzie-zarzadzac'), [
    t('k04d-zycie-prawa-kolumna-wyzywienie-i'),
    t('k04d-zycie-mapa-okolicy-przypisz-na'),
    t('k04d-zycie-magazyn-centralny-panel-imperi'),
  ]);

  return card;
}

/** Wejscia karty Ludnosc (pin :5873). */
export interface LudnoscCardInputK {
  /** Pin `cfg.getEpoch?.(ownerId) ?? 1`. */
  epoka: number;
  /** `CityRefDto.population` (pin `city.population`). */
  population: number;
  /** Widok miasta (`null` = brak podgladu tury: sekcje wzrostu pominiete). */
  view: CityView | null;
  /** `CityPanelDto.food.maxSafePoziom`. */
  maxSafe: number;
  /** `CityPanelDto.growth.fed` (K04C-Z5; pin `resolveCityFedForUi`). */
  fed: boolean;
  /** `CityPanelDto.growth.turnsToNextCitizen` (K04D-Z3). */
  turnsDoNastepnego: number | null;
  /** `CityPanelDto.health` (pin `resolveCityHealth`, `null` = brak). */
  health: { total: number; lines: readonly { label: string; value: number }[] } | null;
  /** Ludnosc absolutna miasta z silnika (K04C-Z5 `wyzywienie.ludnoscAbsolutna`). */
  ludnoscAbsolutna: number;
}

/** Pin :5873-5957 `buildTopBarLudnoscDetailCard`. */
export function buildTopBarLudnoscDetailCardK(i: LudnoscCardInputK): HTMLDivElement {
  const view = i.view;
  const maxSafe = i.maxSafe;
  const fmtLvl = (n: number): string => formatWyzwienieLabelK(n, WYZYWIENIE_SKALA);
  const bd = view ? clampedGrowthBreakdown(view, maxSafe) : null;
  const health = i.health ? resolveCityHealthK(i.health) : null;
  const osobRazem = i.ludnoscAbsolutna;

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>👥 ${t('k04d-zycie-ludnosc-co-to-znaczy')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    /*q'*/`${t('k04d-zycie-liczba-przy-nazwie-miasta')} ` +
    t('k04d-zycie-wplywa-na-koszt-racji');
  card.appendChild(intro);

  appendDetailSection(card, t('k04d-zycie-co-widzisz-na-pasku-2'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, /*q'*/`${t('k04d-zycie-duza-liczba')} 👥`, `${i.population} — ${t('k04d-zycie-obywatele-sloty-tego-miasta')}`);
  gridDetailRow(g0, t('k04d-zycie-ludnosc-absolutna'), `${t('k04d-zycie-osobrazem-osob', { osobRazem: String(formatManpowerK(osobRazem)), osobRazemNum: pluralCountSelector(osobRazem, formatManpowerK(osobRazem)) })}`);
  gridDetailRow(g0, t('k04d-zycie-epoka'), String(i.epoka));
  gridDetailRow(g0, t('k04d-zycie-wzrost'), bd ? `${bd.total}%` : '—');

  if (view && bd) {
    const foodSplit = cityFoodSplit(view, maxSafe);
    const fed = i.fed;
    const turns = i.turnsDoNastepnego;
    appendDetailSection(card, t('k04d-zycie-wzrost-ludnosci-2'));
    const g1 = appendDetailGrid(card);
    gridDetailRow(g1, t('k04d-zycie-wyzywienie'), fmtLvl(view.poziomRacji));
    gridDetailRow(g1, t('k04d-zycie-wzrost'), fed ? `${bd.total}%` : /*q'*/`— ${t('k04d-zycie-glod')}`);
    gridDetailRow(g1, t('k04d-zycie-postep-do-1'), `${fmtDecPl(view.wzrostUlamkowy)} ${t('k04d-zycie-1-obywatela')}`);
    gridDetailRow(
      g1,
      t('k04d-zycie-kolejny-obywatel'),
      view.atPopCap ? t('k04d-zycie-limit-ludnosci')
        : !fed ? t('k04d-zycie-brak-glod')
          : turns === 0 ? t('k04d-zycie-w-tej-turze')
            : turns != null ? `${t('k04d-zycie-za')} ${turns} ${pluralTur(turns)}`
              : '—',
    );
    // C-039 / P-WZROSTPROCENT-SUROWY-POZIOM: przycięty bilans (foodSplit.total), nie surowy bilansLokalny.
    gridDetailRow(g1, t('k04d-zycie-bilans-zywnosci'), `${signed(foodSplit.total)} 🍞/t`);
    if (view.atPopCap) {
      gridDetailRow(g1, t('k04d-zycie-limit'), `${t('k04d-zycie-max-popcapaktualny-mieszkancow', { popCapAktualny: String(view.popCapAktualny), popCapAktualnyNum: view.popCapAktualny })}`);
    }
  }

  if (health) {
    appendDetailSection(card, t('k04d-zycie-zdrowie-wplyw-na-wzrost'));
    const gh = appendDetailGrid(card);
    gridDetailRow(gh, t('k04d-zycie-zdrowie-lacznie'), `${health.total >= 0 ? '+' : ''}${health.total}`);
    for (const l of health.lines.slice(0, 6)) {
      gridDetailRow(gh, l.label, `${l.value >= 0 ? '+' : ''}${l.value}`);
    }
  }

  appendDetailFormula(card, /*q'*/`${t('k04d-zycie-wzrost-ludnosc-wzrost-100-2')} <${t('k04d-zycie-1-zostaje-w-buforze')}`);
  appendDetailAlgo(card, t('k04d-zycie-gdzie-zarzadzac'), [
    t('k04d-zycie-prawa-kolumna-wyzywienie-i'),
    t('k04d-zycie-mapa-okolicy-max-obok'),
  ]);
  return card;
}
