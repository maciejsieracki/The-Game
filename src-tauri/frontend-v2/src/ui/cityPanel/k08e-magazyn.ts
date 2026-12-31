/**
 * K08E-1 (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K08E-Q1, runda 1, partia `magazyn`): sekcja „Wyżywienie i wzrost"
 * (pin `edb8fb56`, `gra/src/ui/cityPanel.ts`) — `renderMagazyn` (:5203-5472), `buildRacjeWzrostDetailCard`
 * (:5474-5579) i `buildGrowthProgressTooltipCard` (:1598-1635).
 *
 * PLIK GENEROWANY przez `tools/dom-harness/gen-k08e-port.mjs --batch magazyn` (bloki = pin, `k08e-subs.mjs`).
 * Edycja ręczna bloku `// pin edb8fb56 …` … `// pin-end` = FAIL bramki `verify-k08e-copies.mjs`.
 * Reguły gry (`buildRationParams`, `cityLudnoscAbsolutna`, skala wzrostu/tury) = delegaty `k08e-deps.ts` (P5.13).
 */

import { el, appendDetailSection, appendDetailAlgo, gridDetailRow, setNoteHtml } from './k01b-dom';
import { appendDetailFormula, appendDetailGrid } from './k03-detail';
import { appendTabIndicators } from './k02-units';
import { attachHoverDetail } from '../hoverDetailDock';
import { formatLiczbaPl } from '../formatPl';
import type { CityView } from './k01b-t';
import {
  cityPanelChipIcon, effectiveGrowthPctForUi, fmtDecPl, growthBreakdownRow, loafIconHtml, pluralTur, signed,
  tury, type TabIndicatorChip,
} from './k01a-fundament';
import { buildGrowthProgressUi, clampedGrowthBreakdown, wyzwienieSummaryLabel } from './k01b-r';
import { resolveCityFedForUi } from './k01b-t';
import { cityFoodSplit } from './k03-model';
import { appendSectionTitleWithDetails } from './k08b-title';
import { gameData, type GameData } from './k05a-fundament';
import {
  appendIndywidualneToggle, cfg, formatManpower, isMeCity, rerender, type City,
  type EmpireFoodStateK08e as EmpireFoodState, type EmpireFoodTickK08e as EmpireFoodTick,
} from './k05b-host';
import { formatWyzwienieLabelK as formatWyzwienieLabel } from './k04c-model';
// REPIN UI-3-E: web `formatManpowerCompact` (game/manpower.ts:912-914) — kopia w adapterze k-ui3e-web.
import { formatManpowerCompact } from './k-ui3e-web';
import { pluralCountSelector } from '../pluralCountSelector';
import {
  buildRationParams, cityLudnoscAbsolutna, growthGainPerTurnSlots, rationGrowthPercent, turnsUntilNextCitizen,
  WYZYWIENIE_MAX, WYZYWIENIE_MIN, WYZYWIENIE_STEP,
} from './k08e-deps';
import { t } from '../../i18n'; // i18n-overlay

// ─── Jednostki K08E, partia k08e-magazyn.ts (kopie pinu wygenerowane; markery = bramka verify-k08d-copies.mjs) ─────────────

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:1681-1718
export function buildGrowthProgressTooltipCard(
  population: number,
  view: CityView,
  epoch: number,
  fed: boolean,
  atPopCap: boolean,
  growthPctOverride?: number,
): HTMLDivElement {
  const frac = view.wzrostUlamkowy;
  const osobNaObywatela = cityLudnoscAbsolutna(1, epoch);
  const growthPct = growthPctOverride ?? view.wzrostProcent;
  const gainSlots = growthGainPerTurnSlots(population, growthPct, fed, atPopCap);
  const fracPeople = Math.round(frac * osobNaObywatela);
  const gainPeople = Math.round(gainSlots * osobNaObywatela);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${t('k08e-magazyn-wzrost-ludnosci-szczegoly')}</span>`));
  const g = appendDetailGrid(card);
  gridDetailRow(g, t('k08e-magazyn-postep-sloty'), `${fmtDecPl(frac)} ${t('k08e-magazyn-1-obywatela')}`);
  gridDetailRow(
    g,
    t('k08e-magazyn-skala-absolutna'),
    `${t('k08e-magazyn-fracpeople-osobnaobywatela-os', { fracPeople: String(formatManpowerCompact(fracPeople)), osobNaObywatela: String(formatManpowerCompact(osobNaObywatela)) })}`,
  );
  if (gainSlots > 0) {
    gridDetailRow(
      g,
      t('k08e-magazyn-tempo'),
      `${t('k08e-magazyn-gainslots-obywatela-t-gainpeop', { gainSlots: String(fmtDecPl(gainSlots)), gainPeople: String(formatManpowerCompact(gainPeople)) })}`,
    );
  }
  const note = el('div', 'dc-note');
  note.textContent = fed
    ? t('k08e-magazyn-ulamek-ponizej-1-zostaje')
    : t('k08e-magazyn-brak-wzrostu-przy-glodzie');
  card.appendChild(note);
  return card;
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:5303-5572
export function renderMagazyn(mount: HTMLElement, city: City, view: CityView | null): void {
  mount.innerHTML = '';
  mount.style.display = '';
  const data = gameData() ?? null;
  appendSectionTitleWithDetails(mount, /*q'*/`<span>${t('k08e-magazyn-wyzywienie-i-wzrost')}</span>`, () => {
    const st = cfg.getEmpireFoodState?.(city.ownerId);
    const tick = cfg.getEmpireFoodTick?.(city.ownerId);
    return view ? buildRacjeWzrostDetailCard(city, view, st, tick, data) : el('div', 'muted', '—');
  });
  if (!view || !data) { mount.appendChild(el('div', 'muted', '—')); return; }

  const rationParams = buildRationParams(data.econParams, cfg.difficulty ?? 'normal');
  // Bug #2 (P-AUTO-WYZYWIENIE-PODWOJNY-BLAD): maxSafe policzony TU, PRZED foodSplit,
  // żeby wiersz Bilans użył tego samego przyciętego poziomu co suwak niżej w tej
  // funkcji (który już wcześniej liczył `Math.min(view.poziomRacji, maxSafe)`).
  // / EN: maxSafe computed HERE, BEFORE foodSplit, so the Balance row uses the same
  // clamped level the slider further down this function already used.
  const maxSafe = cfg.getMaxSafePoziomRacji?.(city.id) ?? WYZYWIENIE_MAX;
  const foodSplit = cityFoodSplit(view, maxSafe);
  const bilansCls = foodSplit.total > 0 ? 'green' : foodSplit.total < 0 ? 'red' : 'gold';
  const bilansDisplayLevel = Math.min(view.poziomRacji, maxSafe);
  // P-WZROSTPROCENT-SUROWY-POZIOM: `bd`/WZROST% przycięte do TEGO SAMEGO maxSafe co Bilans
  // wyżej (e4155972) — wcześniej ten wiersz liczył z surowego, nieprzyciętego poziomu.
  // / EN: `bd`/WZROST% clamped to the SAME maxSafe as the Balance above (e4155972) --
  // previously this row was computed from the raw, unclamped level.
  const bd = clampedGrowthBreakdown(view, maxSafe);
  const wzrostProcentUi = bd.total;
  const atPopCap = view.atPopCap;
  const tick = cfg.getEmpireFoodTick?.(city.ownerId);
  const cityRow = tick?.perCityRows?.find(r => r.cityId === String(city.id));
  const fed = resolveCityFedForUi(String(city.id), foodSplit.total, tick);
  const growthPctUi = effectiveGrowthPctForUi(wzrostProcentUi, fed);
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const osobRazem = cityLudnoscAbsolutna(city.population, epoch);
  const osobNaObywatela = cityLudnoscAbsolutna(1, epoch);
  const growthUi = buildGrowthProgressUi(city.population, view, epoch, fed, atPopCap, growthPctUi);

  const popHero = el('div', 'food-pop-hero');
  popHero.innerHTML =
    `<div class="pop-slots">${cityPanelChipIcon('res-population', 14)} ${t('k08e-magazyn-ludnosc')} ${city.population}</div>` +
    `<div class="pop-abs">${t('k08e-magazyn-osobrazem-osob', { osobRazem: String(formatManpowerCompact(osobRazem)), osobRazemNum: pluralCountSelector(osobRazem, formatManpowerCompact(osobRazem)) })}` +
    ` ${t('k08e-magazyn-1-obywatel-osobnaobywatela', { osobNaObywatela: String(formatManpowerCompact(osobNaObywatela)) })}</div>`;
  mount.appendChild(popHero);

  const chips: TabIndicatorChip[] = [
    {
      icon: loafIconHtml('civ-v-loaf-chip'),
      label: t('k08e-magazyn-produkcja'),
      value: `${signed(foodSplit.produkcja)}/t`,
      cls: foodSplit.produkcja > 0 ? 'green' : foodSplit.produkcja < 0 ? 'red' : 'muted',
      title: t('k08e-magazyn-uprawa-i-hodowla-w'),
    },
    {
      icon: loafIconHtml('civ-v-loaf-chip'),
      label: t('k08e-magazyn-racje'),
      value: `−${foodSplit.racje}/t`,
      cls: 'red',
      title: `${t('k08e-magazyn-koszt-wyzywienia-przy-poziomie')} ${formatWyzwienieLabel(bilansDisplayLevel)}`,
    },
    {
      icon: loafIconHtml('civ-v-loaf-chip'),
      label: t('k08e-magazyn-bilans'),
      value: `${signed(foodSplit.total)}/t`,
      cls: bilansCls,
      title: foodSplit.clamped
        ? `${t('k08e-magazyn-produkcja-racje-bilans-lokalny', { bilansDisplayLev: String(formatWyzwienieLabel(bilansDisplayLevel)), poziomRacji: String(formatWyzwienieLabel(view.poziomRacji)) })}`
        : t('k08e-magazyn-produkcja-racje-bilans-lokalny-2'),
    },
    {
      icon: cityPanelChipIcon('chip-map', 14),
      label: t('k08e-magazyn-wzrost'),
      // P-ETYKIETA-WZROST-SEPARATOR-ROZJAZD: przecinek polski, zgodnie z plakietką mapy
      // (formatCityGrowthPercentLabel w cityMapStatChip.ts) — ta sama liczba źródłowo
      // (view.wzrostProcent), więc oba miejsca UI mają pokazywać ten sam separator.
      // P-WZROSTPROCENT-SUROWY-POZIOM: `wzrostProcentUi` (przycięty do maxSafe) zamiast
      // surowego view.wzrostProcent -- plakietka mapy (cityGrowthLive) czyta TEN SAM
      // maxSafe z cache (cfg.getCachedMaxSafePoziomRacji), zapisany tu przy tym liczeniu
      // (P-WZROSTPROCENT-PLAKIETKA-ROZJAZD) -- poza świeżością cache oba miejsca się zgadzają.
      // / EN: P-ETYKIETA-WZROST-SEPARATOR-ROZJAZD: Polish comma separator, matching the map
      // badge (formatCityGrowthPercentLabel in cityMapStatChip.ts) -- same source number
      // (view.wzrostProcent), so both UI spots must show the same separator.
      // P-WZROSTPROCENT-SUROWY-POZIOM: `wzrostProcentUi` (clamped to maxSafe) instead of the
      // raw view.wzrostProcent -- the map badge (cityGrowthLive) reads the SAME maxSafe from
      // the cache (cfg.getCachedMaxSafePoziomRacji), written here at this very computation
      // (P-WZROSTPROCENT-PLAKIETKA-ROZJAZD) -- outside of cache freshness both spots agree.
      value: fed ? `${formatLiczbaPl(wzrostProcentUi)}%` : '—',
      cls: fed && wzrostProcentUi > 0 ? 'gold' : fed ? 'muted' : 'red',
      title: fed
        ? t('k08e-magazyn-laczny-procent-wzrostu-ludnosc')
        : t('k08e-magazyn-brak-wzrostu-miasto-nie'),
    },
  ];
  if (!fed) {
    chips.push({
      icon: cityPanelChipIcon('chip-warning', 14),
      label: t('k08e-magazyn-glod'),
      value: t('k08e-magazyn-brak-doplaty'),
      cls: 'red',
      title: t('k08e-magazyn-miasto-na-minusie-bez'),
    });
  }
  if (atPopCap) {
    chips.push({
      icon: cityPanelChipIcon('cp-buildings', 14),
      label: t('k08e-magazyn-limit'),
      value: `${t('k08e-magazyn-max')} ${view.popCapAktualny}`,
      cls: 'red',
      title: view.maAkwedukt
        ? `${t('k08e-magazyn-cap-popcapaktualny-z-akwedukte', { popCapAktualny: String(view.popCapAktualny) })}`
        : `${t('k08e-magazyn-bez-akweduktu-max')} ${view.popCapBezAkweduktu}`,
    });
  } else if (view.maAkwedukt) {
    chips.push({
      icon: cityPanelChipIcon('cp-buildings', 14),
      label: t('k08e-magazyn-akwedukt'),
      value: `${t('k08e-magazyn-cap')} ${view.popCapZAkweduktem}`,
      cls: 'green',
    });
  }
  appendTabIndicators(mount, chips);

  const bilans = el('div', 'food-bilans-row');
  bilans.innerHTML =
    `<span>${t('k08e-magazyn-produkcja')} <span class="pos">${signed(foodSplit.produkcja)}</span> ${t('k08e-magazyn-racje-2')} <span class="neg">−${foodSplit.racje}</span></span>` +
    `<span class="${bilansCls}">= ${signed(foodSplit.total)} 🍞/t</span>`;
  // Bug #2 (P-AUTO-WYZYWIENIE-PODWOJNY-BLAD): gdy Bilans już liczy z przyciętego
  // poziomu (auto-korekta na koniec tury), zasygnalizuj to w tooltipie -- analogicznie
  // do istniejącej podpowiedzi przy suwaku niżej ("poziom zostanie obniżony...").
  // / EN: when the Balance already uses the clamped level (end-of-turn
  // auto-correction), signal it in the tooltip -- analogous to the existing hint
  // next to the slider below ("level will be lowered...").
  if (foodSplit.clamped) {
    bilans.title = `${t('k08e-magazyn-bilans-uwzglednia-auto-korekte', { bilansDisplayLev: String(formatWyzwienieLabel(bilansDisplayLevel)), poziomRacji: String(formatWyzwienieLabel(view.poziomRacji)) })}`;
  }
  mount.appendChild(bilans);

  const player = isMeCity(city.ownerId);
  const rationEditable = player && !!cfg.onCityRationChange;
  // maxSafe już policzony wyżej (przed foodSplit) -- nie duplikuj wywołania.
  // / EN: maxSafe already computed above (before foodSplit) -- do not duplicate the call.
  const maxSlider = maxSafe / WYZYWIENIE_STEP;
  const sliderWrap = el('div', 'wyzwienie-w4-sliders');
  const sliderRow = el('div', 'slider-row');
  const sliderLabel = el('label');
  const displayLevel = Math.min(view.poziomRacji, maxSafe);
  const growPct = rationGrowthPercent(displayLevel, rationParams);
  const growTxt = growPct > 0 ? `+${growPct}` : String(growPct);
  sliderLabel.innerHTML =
    `<span>${loafIconHtml('civ-v-loaf-chip')} ${t('k08e-magazyn-wyzywienie')}</span>` +
    `<span>${formatWyzwienieLabel(displayLevel)} · ${growTxt}%</span>`;
  sliderRow.appendChild(sliderLabel);
  const inp = document.createElement('input');
  inp.type = 'range';
  inp.min = String(WYZYWIENIE_MIN / WYZYWIENIE_STEP);
  inp.max = String(maxSlider);
  inp.step = '1';
  inp.value = String(displayLevel / WYZYWIENIE_STEP);
  inp.disabled = !rationEditable;
  inp.title = maxSafe < WYZYWIENIE_MAX
    ? `${t('k08e-magazyn-wyzywienie-limit-spichlerza-ma')} ${formatWyzwienieLabel(maxSafe)}`
    : t('k08e-magazyn-wyzywienie-koszt-zywnosci-na');
  if (rationEditable) {
    inp.addEventListener('input', () => {
      const rawLevel = Number(inp.value) * WYZYWIENIE_STEP;
      const level = Math.min(rawLevel, maxSafe);
      if (level < rawLevel) {
        inp.value = String(level / WYZYWIENIE_STEP);
      }
      if (level === view.poziomRacji) return;
      cfg.onCityRationChange?.(city.id, level);
      rerender();
    });
  }
  sliderRow.appendChild(inp);
  sliderWrap.appendChild(sliderRow);
  if (rationEditable && cfg.onCityAutoWyzywienieChange) {
    const autoRow = el('div', 'slider-row auto-wyzywienie-row');
    const autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.className = 'hbtn auto-wyzywienie-btn';
    autoBtn.textContent = t('k08e-magazyn-auto-wyzywienie');
    const autoWyzywienieOn = city.autoWyzywienie === true;
    // R-AUTOWYZYWIENIE-STAN-PRZYCISKU-Q1-B — patrz appendIndywidualneToggle: ta sama
    // para klas dla obu polowek przelacznika wyzywienia, zeby „auto" i „indywidualne"
    // dalo sie odczytac z jednego spojrzenia. Zmiana WYLACZNIE prezentacyjna.
    autoBtn.classList.add(autoWyzywienieOn ? 'active' : 'off');
    autoBtn.dataset.stan = autoWyzywienieOn ? 'wl' : 'wyl';
    autoBtn.setAttribute('aria-pressed', String(autoWyzywienieOn));
    // Bug #1 (P-AUTO-WYZYWIENIE-PODWOJNY-BLAD) JEST naprawiony (runda 1, applyLiveSafeRationForCity):
    // obniżenie działa NA ŻYWO, w trakcie tury, przy każdej zmianie wpływającej na produkcję
    // żywności -- nie tylko na koniec tury. Podniesienie (autoRaiseRationsForGrowth) nadal
    // działa WYŁĄCZNIE na koniec tury -- silnik nigdy nie podnosi racji w trakcie tury. Tooltip
    // musi odróżniać te dwa kierunki, żeby nie sugerować, że obniżenie czeka do końca tury.
    // N2 (runda 4): fraza „WYŁ: ... bez auto-obniżenia przy deficycie" była NIEPRAWDZIWA --
    // clamp na koniec tury (Q3=A, main.ts triggerPlayerEndTurn) obniża poziom racji dla
    // WSZYSTKICH miast gracza NIEZALEŻNIE od tej flagi (to siatka bezpieczeństwa silnika, nie
    // funkcja Auto Wyżywienia). Różnica jest wyłącznie w tym, CZY obniżenie dzieje się też
    // W TRAKCIE tury (tylko przy Auto WŁ) czy TYLKO na końcu (zawsze, niezależnie od flagi).
    // / EN: Bug #1 IS fixed (round 1, applyLiveSafeRationForCity): lowering happens LIVE, during
    // the turn, on every change affecting food production -- not only at end of turn. Raising
    // (autoRaiseRationsForGrowth) still happens ONLY at end of turn -- the engine never raises
    // rations mid-turn. The tooltip must distinguish these two directions.
    // N2 (round 4): the phrase "WYŁ: ... bez auto-obniżenia przy deficycie" was UNTRUE -- the
    // end-of-turn clamp (Q3=A, main.ts triggerPlayerEndTurn) lowers the ration level for ALL
    // player cities REGARDLESS of this flag (it's an engine backstop, not an Auto Wyżywienie
    // feature). The only real difference is whether lowering also happens DURING the turn
    // (only when Auto is ON) or ONLY at the end (always, flag or not).
    autoBtn.title =
      /*q'*/`${t('k08e-magazyn-wl-obniza-wyzywienie-na')} ` +
      t('k08e-magazyn-wyl-w-trakcie-tury') +
      (autoWyzywienieOn ? '' : /*q'*/` ${t('k08e-magazyn-auto-wyl-bez-auto')}`);
    autoRow.appendChild(autoBtn);
    autoBtn.addEventListener('click', () => {
      cfg.onCityAutoWyzywienieChange?.(city.id, !city.autoWyzywienie);
      rerender();
    });
    sliderWrap.appendChild(autoRow);
  }
  // R-USTAWIENIA-GLOBALNE-LOKALNE (grupa "Żywność", Maciej 2026-08-10): niezależny od
  // Auto Wyżywienie -- Indywidualne odpina poziom Racji od globalnego suwaka imperium
  // (panel cywilizacji na mapie świata), Auto Wyżywienie dalej auto-dostraja WEWNĄTRZ
  // tego, co ten przycisk aktualnie kontroluje (lokalne albo globalne).
  if (rationEditable && cfg.onPoziomRacjiOverrideToggle) {
    appendIndywidualneToggle(
      sliderWrap,
      cfg.getPoziomRacjiOverride?.(city.id) === true,
      () => cfg.onPoziomRacjiOverrideToggle?.(city.id),
      'indywidualne-row-zywnosc',
    );
  }
  const hint = el('div', 'wyzwienie-w4-hint');
  hint.textContent = wyzwienieSummaryLabel(displayLevel, rationParams, view.ownerEra);
  if (maxSafe < WYZYWIENIE_MAX && rationEditable) {
    hint.textContent += ` · ${t('k08e-magazyn-limit-spichlerza')} ${formatWyzwienieLabel(maxSafe)}`;
  }
  if (view.poziomRacji > maxSafe) {
    hint.textContent += /*q'*/` · ${t('k08e-magazyn-poziom-zostanie-obnizony-do')}`;
  }
  sliderWrap.appendChild(hint);
  mount.appendChild(sliderWrap);
  if (!rationEditable && player) {
    const ro = el('div', 'muted');
    ro.style.cssText = 'font-size:0.62em;text-align:center;';
    ro.textContent = t('k08e-magazyn-suwak-wyzywienie-po-wpieciu');
    mount.appendChild(ro);
  }

  const growBlock = el('div', 'growth-bd-block');
  growBlock.innerHTML =
    `<div class="growth-bd-hd">${t('k08e-magazyn-wzrost-ludnosci')}</div>` +
    `<div class="growth-bd-total">${t('k08e-magazyn-lacznie-wzrostprocentui', { wzrostProcentUi: String(fed ? wzrostProcentUi : 0) })}${fed ? '' : /*q'*/` <span class="muted">${t('k08e-magazyn-brak-glod')}</span>`}</div>` +
    growthBreakdownRow(t('k08e-magazyn-wyzywienie'), bd.racje, true) +
    growthBreakdownRow(t('k08e-magazyn-male-miasto'), bd.maleMiasto) +
    growthBreakdownRow(t('k08e-magazyn-spichlerz'), bd.spichlerz) +
    growthBreakdownRow(t('k08e-magazyn-zdrowie'), bd.zdrowie) +
    growthBreakdownRow(t('k08e-magazyn-szczescie'), bd.szczescie) +
    growthBreakdownRow(t('k08e-magazyn-cywilizacja'), bd.cywilizacja) +
    growthBreakdownRow(t('k08e-magazyn-zaopatrzenie-obywateli'), bd.zaopatrzenie) +
    `<div class="growth-progress-block">${growthUi.progressHtml}${growthUi.etaHtml}</div>`;
  mount.appendChild(growBlock);
  const progressBlock = growBlock.querySelector('.growth-progress-block') as HTMLElement | null;
  if (progressBlock) {
    attachHoverDetail(
      progressBlock,
      () => buildGrowthProgressTooltipCard(city.population, view, epoch, fed, atPopCap, growthPctUi),
      220,
      'left',
    );
  }
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:5574-5679
export function buildRacjeWzrostDetailCard(
  city: City,
  view: CityView,
  st: EmpireFoodState | null | undefined,
  tick: EmpireFoodTick | null | undefined,
  data: GameData | null,
): HTMLDivElement {
  const rationParams = data ? buildRationParams(data.econParams, cfg.difficulty ?? 'normal') : null;
  const maxSafe = cfg.getMaxSafePoziomRacji?.(city.id) ?? WYZYWIENIE_MAX;
  const foodSplit = cityFoodSplit(view, maxSafe);
  const bilansDisplayLevel = Math.min(view.poziomRacji, maxSafe);
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const tickRow = tick?.perCityRows?.find(r => r.cityId === String(city.id));
  const fed = resolveCityFedForUi(String(city.id), foodSplit.total, tick);
  // P-WZROSTPROCENT-SUROWY-POZIOM: przycięte do maxSafe (spójne z Bilansem wyżej).
  // / EN: clamped to maxSafe (consistent with the Balance row above).
  const bd = clampedGrowthBreakdown(view, maxSafe);
  const growthPctUi = effectiveGrowthPctForUi(bd.total, fed);
  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${t('k08e-magazyn-wyzywienie-i-wzrost-szczegoly')}</span>`));
  const intro = el('div', 'dc-note');
  setNoteHtml(intro,
    t('k08e-magazyn-lokalnie-produkcja-zywnosci-mi'),
  );
  card.appendChild(intro);

  appendDetailSection(card, t('k08e-magazyn-ludnosc-miasta'));
  const g0 = appendDetailGrid(card);
  const osobRazem = cityLudnoscAbsolutna(city.population, epoch);
  gridDetailRow(g0, t('k08e-magazyn-obywatele-sloty'), String(city.population));
  gridDetailRow(g0, t('k08e-magazyn-ludnosc-absolutna'), `${t('k08e-magazyn-osobrazem-osob', { osobRazem: String(formatManpowerCompact(osobRazem)), osobRazemNum: pluralCountSelector(osobRazem, formatManpowerCompact(osobRazem)) })}`);
  gridDetailRow(g0, t('k08e-magazyn-skala-epoki'), `${t('k08e-magazyn-1-obywatel')} ${formatManpowerCompact(cityLudnoscAbsolutna(1, epoch))}`);

  appendDetailSection(card, t('k08e-magazyn-bilans-lokalny-to-miasto'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k08e-magazyn-produkcja-brutto'), `${signed(foodSplit.produkcja)} 🍞/t`);
  gridDetailRow(g1, t('k08e-magazyn-koszt-wyzywienia'), `${t('k08e-magazyn-racje-t-wyzywienie-bilansdispl', { racje: String(foodSplit.racje), bilansDisplayLev: String(formatWyzwienieLabel(bilansDisplayLevel)) })}`);
  gridDetailRow(g1, t('k08e-magazyn-bilans'), `${signed(foodSplit.total)} 🍞/t`);
  if (foodSplit.clamped) {
    gridDetailRow(g1, t('wyz-auto-korekta'), `${t('k08e-magazyn-ustawione-wyzywienie-poziomrac', { poziomRacji: String(formatWyzwienieLabel(view.poziomRacji)), bilansDisplayLev: String(formatWyzwienieLabel(bilansDisplayLevel)) })}`);
  }
  if (rationParams) {
    gridDetailRow(g1, t('k08e-magazyn-wyzywienie'), wyzwienieSummaryLabel(view.poziomRacji, rationParams, view.ownerEra));
  }

  appendDetailSection(card, t('k08e-magazyn-wzrost-skladniki'));
  const g2 = appendDetailGrid(card);
  gridDetailRow(g2, t('k08e-magazyn-wyzywienie'), `${signed(bd.racje)}%`);
  gridDetailRow(g2, t('k08e-magazyn-male-miasto'), `${signed(bd.maleMiasto)}%`);
  gridDetailRow(g2, t('k08e-magazyn-spichlerz'), `${signed(bd.spichlerz)}%`);
  gridDetailRow(g2, t('k08e-magazyn-zdrowie'), `${signed(bd.zdrowie)}%`);
  gridDetailRow(g2, t('k08e-magazyn-szczescie'), `${signed(bd.szczescie)}%`);
  gridDetailRow(g2, t('k08e-magazyn-cywilizacja'), `${signed(bd.cywilizacja)}%`);
  // R-ZUZYCIE-SUROWCOW-OBYWATELE (Maciej 2026-08-10): 7. składnik WZROST% — kara za surowce
  // budowlane obywateli brakujące w magazynie centralnym (-1%/surowiec, ECHO Q3=A). Musi być
  // wypisany tu, inaczej „Łącznie” niżej zsumowałaby coś, czego karta nie pokazuje.
  gridDetailRow(g2, t('k08e-magazyn-zaopatrzenie-obywateli'), `${signed(bd.zaopatrzenie)}%`);
  // P-ETYKIETA-KARTA-4750-MIESZANE-SEPARATORY: składniki nad tym wierszem (racje, małe miasto,
  // spichlerz, zdrowie, szczęście, cywilizacja, zaopatrzenie obywateli) idą przez signed()
  // (przecinek polski) -- suma musi iść tym samym formaterem, inaczej jedna karta miesza
  // separatory (przecinek vs kropka).
  gridDetailRow(g2, t('k08e-magazyn-lacznie'), fed ? `${signed(bd.total)}%` : /*q'*/`— ${t('k08e-magazyn-glod-2')}`);
  gridDetailRow(g2, t('k08e-magazyn-postep-do-1-obywatela'), `${fmtDecPl(view.wzrostUlamkowy)} / 1`);
  const gainSlots = growthGainPerTurnSlots(city.population, growthPctUi, fed, view.atPopCap);
  const turns = turnsUntilNextCitizen(view.wzrostUlamkowy, gainSlots);
  gridDetailRow(
    g2,
    t('k08e-magazyn-kolejny-obywatel'),
    view.atPopCap ? t('k08e-magazyn-limit-ludnosci')
      : !fed ? t('k08e-magazyn-brak-glod-2')
        : turns === 0 ? t('k08e-magazyn-w-tej-turze')
          : turns != null ? `${t('k08e-magazyn-za')} ${turns} ${pluralTur(turns)}`
            : '—',
  );

  appendDetailFormula(card, t('k08e-magazyn-bilans-produkcja-brutto-ludnos'));
  appendDetailFormula(card, /*q'*/`${t('k08e-magazyn-wzrost-ludnosc-wzrost-100')} <${t('k08e-magazyn-1-zostaje-w-buforze')}`);

  if (view.maSpichlerz || view.maAkwedukt) {
    appendDetailSection(card, t('k08e-magazyn-budynki-wplywajace-na-wzrost'));
    const gB = appendDetailGrid(card);
    if (view.maSpichlerz) {
      gridDetailRow(gB, t('k08e-magazyn-spichlerz'), `${t('k08e-magazyn-spichlerz-wzrost-limit-ludnosc', { spichlerz: String(bd.spichlerz), popCapSpichlerz: String(view.popCapSpichlerz) })}`);
    }
    if (view.maAkwedukt) {
      gridDetailRow(gB, t('k08e-magazyn-akwedukt'), `${t('k08e-magazyn-limit-ludnosci-popcapzakwedukt', { popCapZAkwedukte: String(view.popCapZAkweduktem), popCapBezAkweduk: String(view.popCapBezAkweduktu) })}`);
    }
  }

  if (tick) {
    appendDetailSection(card, t('k08e-magazyn-magazyn-centralny-ostatnia-tur'));
    const g3 = appendDetailGrid(card);
    gridDetailRow(g3, t('k08e-magazyn-uprawa-i-hodowla'), `+${Math.round(tick.uprawaHodowla)} 🍞`);
    gridDetailRow(g3, t('k08e-magazyn-wyzywienie-ludnosci'), `−${Math.round(tick.wyzwienieLudnosci)} 🍞`);
    gridDetailRow(g3, t('k08e-magazyn-pomoc-miastom'), `−${Math.round(tick.pomocMiastom)} 🍞`);
    gridDetailRow(g3, t('k08e-magazyn-wojsko'), `−${Math.round(tick.wojsko)} 🍞`);
    gridDetailRow(g3, t('k08e-magazyn-w-magazynie'), `${Math.round(st?.zapasyPanstwa ?? tick.zapasyPo)} / ${Math.round(tick.maxCap)} 🍞`);
  }

  appendDetailAlgo(card, t('k08e-magazyn-gdzie-zarzadzac'), [
    t('k08e-magazyn-suwak-wyzywienie-0-6'),
    t('k08e-magazyn-magazyn-centralny-panel-imperi'),
    t('k08e-magazyn-pola-w-okolicy-podnosza'),
  ]);
  return card;
}
// pin-end
