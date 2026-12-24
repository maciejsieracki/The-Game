/**
 * K08E-2a (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K08E-Q1, runda 1, partia `karty-a`): karty szczegółów górnego paska
 * z pinu `edb8fb56` (`gra/src/ui/cityPanel.ts`) — `buildTopBarZywnoscDetailCard` (:5582-5650),
 * `buildTopBarRekruciDetailCard` (:5652-5682), `buildTopBarLudnoscDetailCard` (:5684-5768).
 *
 * PLIK GENEROWANY przez `tools/dom-harness/gen-k08e-port.mjs --batch karty-a` (bloki = pin, `k08e-subs.mjs`).
 * Edycja ręczna bloku `// pin edb8fb56 …` … `// pin-end` = FAIL bramki `verify-k08e-copies.mjs`.
 */

import { el, appendDetailSection, appendDetailAlgo, gridDetailRow, setNoteHtml } from './k01b-dom';
import { appendDetailFormula, appendDetailGrid } from './k03-detail';
import { cityPanelChipIcon, cityPanelChipIconWrap, effectiveGrowthPctForUi, fmtDecPl, loafIconHtml, pluralTur, signed, tury, type EmpireHudSnap } from './k01a-fundament';
import { resolveCityFedForUi, type CityView } from './k01b-t';
import { clampedGrowthBreakdown, wyzwienieSummaryLabel } from './k01b-r';
import { cityFoodSplit } from './k03-model';
import { cfg, formatManpower, type City, type GameData, type ManpowerSnapshotK05b as CityManpowerSnapshot } from './k05b-host';
import type { GameMap } from './k05a-fundament';
// REPIN UI-3-E: web `formatManpowerCompact` (game/manpower.ts:912-914) — kopia w adapterze k-ui3e-web.
import { formatManpowerCompact } from './k-ui3e-web';
import { pluralCountSelector } from '../pluralCountSelector';
import { formatWyzwienieLabelK as formatWyzwienieLabel } from './k04c-model';
import {
  buildRationParams, cityLudnoscAbsolutna, growthGainPerTurnSlots, resolveCityHealth, turnsUntilNextCitizen, WYZYWIENIE_MAX,
} from './k08e-deps';
import { t } from '../../i18n'; // i18n-overlay

// ─── Jednostki K08E, partia k08e-karty-a.ts (kopie pinu wygenerowane; markery = bramka verify-k08d-copies.mjs) ─────────────

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:5682-5750
export function buildTopBarZywnoscDetailCard(
  city: City,
  view: CityView,
  empire: EmpireHudSnap,
  data: GameData | null,
): HTMLDivElement {
  const tick = cfg.getEmpireFoodTick?.(city.ownerId);
  const st = cfg.getEmpireFoodState?.(city.ownerId);
  const maxSafe = cfg.getMaxSafePoziomRacji?.(city.id) ?? WYZYWIENIE_MAX;
  const foodSplit = cityFoodSplit(view, maxSafe);
  const bilansDisplayLevel = Math.min(view.poziomRacji, maxSafe);
  const rationParams = data ? buildRationParams(data.econParams, cfg.difficulty ?? 'normal') : null;
  // P-WZROSTPROCENT-SUROWY-POZIOM: przycięte do maxSafe (spójne z Bilansem powyżej).
  // / EN: clamped to maxSafe (consistent with the Balance row above).
  const bd = clampedGrowthBreakdown(view, maxSafe);

  const card = el('div', 'detail-card');
  const head = el('div', 'dc-h');
  head.innerHTML = `<span>${loafIconHtml('civ-v-loaf-chip')} ${t('k08e-karty-a-zywnosc-co-to-znaczy')}</span>`;
  card.appendChild(head);

  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    t('k08e-karty-a-bilans-lokalny-tego-miasta');
  card.appendChild(intro);

  appendDetailSection(card, t('k08e-karty-a-co-widzisz-na-pasku'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, t('k08e-karty-a-zielony-dopisek'), `${signed(foodSplit.total)} — ${t('k08e-karty-a-bilans-lokalny-produkcja-racje')}`);
  gridDetailRow(g0, t('k08e-karty-a-wzrost'), `${bd.total}${t('k08e-karty-a-tempo-wzrostu-ludnosci')}`);

  appendDetailSection(card, t('k08e-karty-a-skad-bierze-sie-zywnosc'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k08e-karty-a-produkcja-brutto'), `${signed(foodSplit.produkcja)} 🍞/t`);
  gridDetailRow(g1, t('k08e-karty-a-koszt-wyzywienia'), `${t('k08e-karty-a-racje-t-wyzywienie-bilansdispl', { racje: String(foodSplit.racje), bilansDisplayLev: String(formatWyzwienieLabel(bilansDisplayLevel)) })}`);
  gridDetailRow(g1, t('k08e-karty-a-bilans-lokalny'), `${signed(foodSplit.total)} 🍞/t`);
  if (foodSplit.clamped) {
    gridDetailRow(g1, t('wyz-auto-korekta'), `${t('k08e-karty-a-ustawione-wyzywienie-poziomrac', { poziomRacji: String(formatWyzwienieLabel(view.poziomRacji)), bilansDisplayLev: String(formatWyzwienieLabel(bilansDisplayLevel)) })}`);
  }
  if (rationParams) {
    gridDetailRow(g1, t('k08e-karty-a-wyzywienie-aktywne'), wyzwienieSummaryLabel(view.poziomRacji, rationParams, view.ownerEra));
  }

  appendDetailSection(card, t('k08e-karty-a-wzrost-ludnosci'));
  const g2 = appendDetailGrid(card);
  gridDetailRow(g2, t('k08e-karty-a-lacznie'), `${signed(bd.total)}%`);
  gridDetailRow(g2, t('k08e-karty-a-ulamek'), view.wzrostUlamkowy.toFixed(2));
  gridDetailRow(g2, t('k08e-karty-a-skladniki'), `${t('k08e-karty-a-racje-racje-male-miasto', { racje: String(signed(bd.racje)), maleMiasto: String(signed(bd.maleMiasto)), spichlerz: String(signed(bd.spichlerz)) })}`);

  if (tick) {
    appendDetailSection(card, t('k08e-karty-a-magazyn-centralny-ostatnia-tur'));
    const g3 = appendDetailGrid(card);
    gridDetailRow(g3, t('k08e-karty-a-w-magazynie'), `${Math.round(st?.zapasyPanstwa ?? tick.zapasyPo)} / ${Math.round(tick.maxCap)} 🍞`);
    gridDetailRow(g3, t('k08e-karty-a-pomoc-miastom'), `−${Math.round(tick.pomocMiastom)} 🍞`);
    gridDetailRow(g3, t('k08e-karty-a-wojsko'), `−${Math.round(tick.wojsko)} 🍞`);
  }

  appendDetailFormula(card, t('k08e-karty-a-bilans-produkcja-brutto-koszt'));
  appendDetailFormula(card, t('k08e-karty-a-wzrost-ludnosc-wzrost-100'));

  appendDetailAlgo(card, t('k08e-karty-a-gdzie-zarzadzac'), [
    t('k08e-karty-a-prawa-kolumna-wyzywienie-i'),
    t('k08e-karty-a-mapa-okolicy-przypisz-na'),
    t('k08e-karty-a-magazyn-centralny-panel-imperi'),
  ]);

  return card;
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:5752-5782
export function buildTopBarRekruciDetailCard(
  city: City,
  mp: CityManpowerSnapshot,
): HTMLDivElement {
  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>⚔ ${t('k08e-karty-a-rekruci-pobor-wojskowy')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    /*q'*/`${t('k08e-karty-a-pula-rekrutow-tego-miasta')} ` +
    /*q'*/`${t('k08e-karty-a-z-puli-calej-cywilizacji')} ` +
    t('k08e-karty-a-zwiadowca-0-kosztu-manpower');
  card.appendChild(intro);

  appendDetailSection(card, t('k08e-karty-a-stan-puli'));
  const g = appendDetailGrid(card);
  gridDetailRow(g, t('k08e-karty-a-biezaca-pula'), formatManpowerCompact(mp.manpowerBiezacy));
  gridDetailRow(g, t('k08e-karty-a-maksimum'), formatManpowerCompact(mp.manpowerMax));
  gridDetailRow(g, t('k08e-karty-a-odnowa'), `+${formatManpowerCompact(mp.regenPerTurn)}`);
  gridDetailRow(g, t('k08e-karty-a-koszt-1-jednostki'), formatManpowerCompact(mp.kosztJednostki));
  gridDetailRow(g, t('k08e-karty-a-werb-przy-pelnej-puli'), String(mp.werbMaxPrzyPelnejPuli));
  gridDetailRow(g, t('k08e-karty-a-ludnosc-abs'), formatManpowerCompact(mp.ludnoscAbsolutna));
  gridDetailRow(g, t('k08e-karty-a-obywatele'), `${mp.ludki} · ${t('k08e-karty-a-epoka')} ${mp.epoka}`);

  appendDetailAlgo(card, t('k08e-karty-a-skad-bierze-sie-pula'), [
    t('k08e-karty-a-max-10-ludnosci-absolutnej'),
    /*q'*/`${t('k08e-karty-a-regen-max-parametr-balansu')}" ${t('k08e-karty-a-wyzej-modyfikator-regeneracji')}`,
    t('k08e-karty-a-oblezenie-blokuje-odnowe-do'),
  ]);
  return card;
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:5784-5868
export function buildTopBarLudnoscDetailCard(
  city: City,
  view: CityView | null,
  data: GameData | null,
  map: GameMap | null,
): HTMLDivElement {
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const health = data && map
    ? resolveCityHealth(city, map, data)
    : null;
  const osobRazem = cityLudnoscAbsolutna(city.population, epoch);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>👥 ${t('k08e-karty-a-ludnosc-co-to-znaczy')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    /*q'*/`${t('k08e-karty-a-liczba-przy-nazwie-miasta')} ` +
    t('k08e-karty-a-wplywa-na-koszt-racji');
  card.appendChild(intro);

  // P-WZROSTPROCENT-SUROWY-POZIOM: maxSafe/bd policzone TU (przed g0), żeby wiersz
  // WZROST% na pasku i w sekcji „Wzrost ludności" niżej używały tego samego przyciętego
  // poziomu co Bilans w innych kartach.
  // / EN: maxSafe/bd computed HERE (before g0), so the WZROST% row on the bar and in the
  // "Population growth" section below use the same clamped level as the Balance elsewhere.
  const maxSafe = view ? cfg.getMaxSafePoziomRacji?.(city.id) ?? WYZYWIENIE_MAX : WYZYWIENIE_MAX;
  const bd = view ? clampedGrowthBreakdown(view, maxSafe) : null;

  appendDetailSection(card, t('k08e-karty-a-co-widzisz-na-pasku-2'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, /*q'*/`${t('k08e-karty-a-duza-liczba')} 👥`, `${city.population} — ${t('k08e-karty-a-obywatele-sloty-tego-miasta')}`);
  gridDetailRow(g0, t('k08e-karty-a-ludnosc-absolutna'), `${t('k08e-karty-a-osobrazem-osob', { osobRazem: String(formatManpowerCompact(osobRazem)), osobRazemNum: pluralCountSelector(osobRazem, formatManpowerCompact(osobRazem)) })}`);
  gridDetailRow(g0, t('k08e-karty-a-epoka-2'), String(epoch));
  gridDetailRow(g0, t('k08e-karty-a-wzrost'), bd ? `${bd.total}%` : '—');

  if (view && bd) {
    const foodSplit = cityFoodSplit(view, maxSafe);
    const tick = cfg.getEmpireFoodTick?.(city.ownerId);
    const tickRow = tick?.perCityRows?.find(r => r.cityId === String(city.id));
    const fed = resolveCityFedForUi(String(city.id), foodSplit.total, tick);
    const growthPctUi = effectiveGrowthPctForUi(bd.total, fed);
    const gainSlots = growthGainPerTurnSlots(city.population, growthPctUi, fed, view.atPopCap);
    const turns = turnsUntilNextCitizen(view.wzrostUlamkowy, gainSlots);
    appendDetailSection(card, t('k08e-karty-a-wzrost-ludnosci-2'));
    const g1 = appendDetailGrid(card);
    gridDetailRow(g1, t('k08e-karty-a-wyzywienie'), formatWyzwienieLabel(view.poziomRacji));
    gridDetailRow(g1, t('k08e-karty-a-wzrost'), fed ? `${bd.total}%` : /*q'*/`— ${t('k08e-karty-a-glod')}`);
    gridDetailRow(g1, t('k08e-karty-a-postep-do-1'), `${fmtDecPl(view.wzrostUlamkowy)} ${t('k08e-karty-a-1-obywatela')}`);
    gridDetailRow(
      g1,
      t('k08e-karty-a-kolejny-obywatel'),
      view.atPopCap ? t('k08e-karty-a-limit-ludnosci')
        : !fed ? t('k08e-karty-a-brak-glod')
          : turns === 0 ? t('k08e-karty-a-w-tej-turze')
            : turns != null ? `${t('k08e-karty-a-za')} ${turns} ${pluralTur(turns)}`
              : '—',
    );
    // C-039 / P-WZROSTPROCENT-SUROWY-POZIOM: przycięty bilans (foodSplit.total, jak WZROST%
    // wyżej w tej samej karcie), nie surowy view.bilansLokalny — inaczej ten sam widok mieszał
    // przycięty WZROST% z surowym Bilansem żywności obok.
    // / EN: clamped balance (foodSplit.total, same as WZROST% above in this card), not the raw
    // view.bilansLokalny — otherwise this view mixed a clamped WZROST% with a raw food balance.
    gridDetailRow(g1, t('k08e-karty-a-bilans-zywnosci'), `${signed(foodSplit.total)} 🍞/t`);
    if (view.atPopCap) {
      gridDetailRow(g1, t('k08e-karty-a-limit'), `${t('k08e-karty-a-max-popcapaktualny-mieszkancow', { popCapAktualny: String(view.popCapAktualny), popCapAktualnyNum: view.popCapAktualny })}`);
    }
  }

  if (health) {
    appendDetailSection(card, t('k08e-karty-a-zdrowie-wplyw-na-wzrost'));
    const gh = appendDetailGrid(card);
    gridDetailRow(gh, t('k08e-karty-a-zdrowie-lacznie'), `${health.total >= 0 ? '+' : ''}${health.total}`);
    for (const l of health.lines.slice(0, 6)) {
      gridDetailRow(gh, l.label, `${l.value >= 0 ? '+' : ''}${l.value}`);
    }
  }

  appendDetailFormula(card, /*q'*/`${t('k08e-karty-a-wzrost-ludnosc-wzrost-100-2')} <${t('k08e-karty-a-1-zostaje-w-buforze')}`);
  appendDetailAlgo(card, t('k08e-karty-a-gdzie-zarzadzac'), [
    t('k08e-karty-a-prawa-kolumna-wyzywienie-i'),
    t('k08e-karty-a-mapa-okolicy-max-obok'),
  ]);
  return card;
}
// pin-end
