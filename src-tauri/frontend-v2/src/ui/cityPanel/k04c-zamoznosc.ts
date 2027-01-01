/**
 * K04C (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K04C-Q1, runda 1, batch 4a): karta „Zamożność — ściąga”.
 *
 * Pin `gra/src/ui/cityPanel.ts` (07d2fbd72) `buildWealthDetailCard` :5006-5127. 1:1 DOM i tekst.
 * Wszystkie wartosci reguł (cap, prog, mnoznik, zadowolenie, rownowaga, pula, etaW, zamIn, atCap, parametry
 * zamoznosci) przychodza z `CityPanelDto.wealth`, `CityPanelDto.panelInputs.wealth` i `CityPanelK04CDto.zamoznosc`
 * (K04C-Z4). Estymaty „Spółdzielnia / koszt utrzymania” zostaja jak w pinie (zaokraglenie z pieniadza miasta i
 * udzialu) — to prezentacja, nie regula gry.
 */
import type { WealthParamsDto } from '../../viewmodel/types';
import { el, appendDetailSection, appendDetailAlgo, gridDetailRow } from './k01b-dom';
import { appendDetailGrid, appendDetailFormula } from './k03-detail';
import { HANDEL_ZAMOZNOSC_LABEL, signed, tury } from './k01a-fundament';
import { t } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay

/** Wejscia karty Zamożność (wszystko z silnika, K04C-Z4). */
export interface ZamoznoscCardInputK {
  /** `CityPanelDto.wealth.poziom` (pin `ws.poziom`). */
  poziom: number;
  /** `panelInputs.wealth.pula` (pin `ws.pula`). */
  pula: number;
  /** `CityPanelDto.wealth.cap` (pin `wealthCap`). */
  cap: number;
  /** `CityPanelDto.wealth.prog` (pin `wealthProg`). */
  prog: number;
  /** `CityPanelDto.wealth.mnoznik` (pin `wealthMnoznik`). */
  mnoznik: number;
  /** `CityPanelDto.wealth.zadowolenie` (pin `wealthZadowolenie`). */
  zadowolenie: number;
  /** `CityPanelDto.wealth.rownowaga` (pin `wealthRownowaga`). */
  rownowaga: number;
  /** `panelInputs.wealth.epoch`. */
  epoch: number;
  /** `panelInputs.wealth.atCap`. */
  atCap: boolean;
  /** `panelInputs.wealth.zamIn` (pin `estimateHandelChips(...).zam`). */
  zamIn: number;
  /** `panelInputs.wealth.etaW` (`null` = brak). */
  etaW: number | null;
  /** `sliders.handel.procentLuksus` (pin `readPodzialHandlu.procentLuksus`). */
  procentLuksus: number;
  /** `labels.danina.mianownik` / `dopelniacz`. */
  daninaLbl: string;
  daninaLblGen: string;
  /** `CityPanelK04CDto.zamoznosc.pieniadzMiasta` (pin `view.pieniadz`). */
  pieniadzMiasta: number | null;
  params: WealthParamsDto;
}

/** Pin :5006-5127 `buildWealthDetailCard`. */
export function buildZamoznoscDetailCardK(i: ZamoznoscCardInputK): HTMLDivElement {
  const p = i.params;
  const { poziom, pula, cap, prog, atCap, epoch, zamIn, etaW } = i;
  const mnoz = i.mnoznik;
  const szcz = i.zadowolenie;
  const daninaLbl = valueLabel(i.daninaLbl);
  const daninaLblGen = valueLabel(i.daninaLblGen);
  const rown = i.rownowaga;
  const pctSpol = i.procentLuksus;
  const miastoMoney = i.pieniadzMiasta;
  const spolEst = miastoMoney !== null ? Math.round(miastoMoney * pctSpol / 100) : null;
  const utrzymEst = miastoMoney !== null ? Math.round(rown * miastoMoney) : null;

  const card = el('div', 'detail-card wealth-detail-card');
  const head = el('div', 'dc-h');
  head.innerHTML = /*q'*/`<span>${t('k04c-zamoznosc-zamoznosc-sciaga')}</span>`;
  card.appendChild(head);

  const summary = el('div', 'dc-summary muted');
  summary.style.cssText = 'font-size:0.88em;margin-bottom:0.35em;';
  summary.textContent = atCap
    ? `${t('k04c-zamoznosc-w-poziom-max-epoka', { poziom: String(poziom), epoch: String(epoch) })} ${mnoz.toFixed(2)}`
    : `${t('k04c-zamoznosc-w-poziom-pula-pula', { poziom: String(poziom), pula: String(Math.round(pula)), prog: String(Math.round(prog)) })} ${mnoz.toFixed(2)}`;
  card.appendChild(summary);

  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    /*q'*/`${t('k04c-zamoznosc-pasek-w-panelu-pokazuje')} ` +
    `${t('k04c-zamoznosc-czesc-daninalblgen-suwak-zamoz', { daninaLblGen: String(daninaLblGen) })}`;
  card.appendChild(intro);

  appendDetailSection(card, t('k04c-zamoznosc-co-oznaczaja-liczby'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, t('k04c-zamoznosc-pasek-glowny-widok'), atCap
    ? t('k04c-zamoznosc-pelny-osiagnieto-max-w')
    : `${Math.round(pula)} ${t('k04c-zamoznosc-prog-ile-zebrano-z', { prog: String(Math.round(prog)) })}${poziom + 1}`);
  gridDetailRow(g0, t('k04c-zamoznosc-w-poziom-wealth'), `${t('k04c-zamoznosc-w-poziom-poziom-zamoznosci', { poziom: String(poziom), cap: String(cap), epoch: String(epoch) })}`);
  gridDetailRow(g0, t('k04c-zamoznosc-skarb-mnoznik'), `${t('k04c-zamoznosc-mnoz-ile-razy-mnozony', { mnoz: String(mnoz.toFixed(2)) })}`);
  gridDetailRow(g0, t('k04c-zamoznosc-prog-awansu'), atCap
    ? t('k04c-zamoznosc-brak-cap-epoki')
    : `${Math.round(prog)} 💰 ${t('k04c-zamoznosc-w-puli-awans-na', { poziom: String(poziom + 1), zachowaniePoAwan: String(Math.round(p.zachowaniePoAwansie * 100)) })}`);

  appendDetailSection(card, t('k04c-zamoznosc-stan-miasta'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k04c-zamoznosc-poziom-w'), `${t('k04c-zamoznosc-w-poziom-max-w', { poziom: String(poziom), cap: String(cap), epoch: String(epoch) })}`);
  gridDetailRow(g1, t('k04c-zamoznosc-pula-zamoznosci'), `${Math.round(pula)} ${t('k04c-zamoznosc-prog-do-w', { prog: String(Math.round(prog)) })}${Math.min(cap, poziom + 1)}`);
  gridDetailRow(g1, t('k04c-zamoznosc-postep-paska'), atCap
    ? t('k04c-zamoznosc-maks-poziom-zamoznosci-w')
    : `→ W${poziom + 1}: ${Math.round(pula)} / ${Math.round(prog)} (${Math.round(prog > 0 ? (pula / prog) * 100 : 0)}%)`);
  gridDetailRow(g1, t('k04c-zamoznosc-mnoznik-skarbca'), `×${mnoz.toFixed(2).replace('.', ',')}`);
  gridDetailRow(g1, t('k04c-zamoznosc-wplyw-na-szczescie'), `${signed(szcz)} ${t('k04c-zamoznosc-zadowolonych')}`);
  gridDetailRow(g1, t('k04c-zamoznosc-kolejny-poziom-w'), atCap
    ? t('k04c-zamoznosc-maks-poziom-w-tej')
    : (etaW != null
      ? `${t('k04c-zamoznosc-w-poziom-za-ok', { poziom: String(poziom + 1), etaW: String(etaW), etaW2: String(tury(etaW)), zamIn: String(zamIn), daninaLblGen: String(daninaLblGen) })}`
      : t('k04c-zamoznosc-brak-wplywu-do-puli')));

  appendDetailSection(card, t('k04c-zamoznosc-wzory'));
  appendDetailFormula(card, `${t('k04c-zamoznosc-skarb-max-1-1', { mnoznikNaPoziom: String(p.mnoznikNaPoziom) })}`);
  appendDetailFormula(card, `${t('k04c-zamoznosc-prog-w-l-l', { progNaPoziom: String(p.progNaPoziom) })}`);
  appendDetailFormula(card, t('k04c-zamoznosc-utrzymanie-rownowaga-w-pieniad'));
  appendDetailFormula(card, `${t('k04c-zamoznosc-rownowaga-w-utrzymaniebaza-w', { utrzymanieBaza: String(Math.round(p.utrzymanieBaza * 100)), utrzymaniePrzyCa: String(Math.round(p.utrzymaniePrzyCap * 100)), utrzymanieBaza2: String(Math.round(p.utrzymanieBaza * 100)) })}`);

  appendDetailSection(card, t('k04c-zamoznosc-skad-bierze-sie-pula'));
  const g2 = appendDetailGrid(card);
  gridDetailRow(g2, `${t('k04c-zamoznosc-suwak')} ${valueLabel(HANDEL_ZAMOZNOSC_LABEL)}`, `${pctSpol}${t('k04c-zamoznosc-udzialu')} ${daninaLblGen}`);
  if (miastoMoney !== null) {
    gridDetailRow(g2, t('k04c-zamoznosc-pieniadz-miasta'), `${signed(miastoMoney)} 💰`);
    if (spolEst !== null) gridDetailRow(g2, /*q'*/`→ ${t('k04c-zamoznosc-do-puli-zamoznosci')}`, `~${signed(spolEst)}`);
    if (utrzymEst !== null) gridDetailRow(g2, /*q'*/`→ ${t('k04c-zamoznosc-koszt-utrzymania-w')}`, `~${signed(utrzymEst)}`);
    if (spolEst !== null && utrzymEst !== null) {
      const net = spolEst - utrzymEst;
      gridDetailRow(g2, t('k04c-zamoznosc-saldo-puli'), `${signed(net)} (${net >= 0 ? t('k04c-zamoznosc-rosnie') : t('k04c-zamoznosc-maleje')})`);
    }
  } else {
    gridDetailRow(g2, t('k04c-zamoznosc-pieniadz-miasta'), /*q'*/`— ${t('k04c-zamoznosc-brak-podgladu-tury')}`);
  }

  appendDetailSection(card, t('k04c-zamoznosc-mechanika'));
  const g3 = appendDetailGrid(card);
  gridDetailRow(g3, t('k04c-zamoznosc-awans'), `${t('k04c-zamoznosc-pula-prog-w-1', { zachowaniePoAwan: String(Math.round(p.zachowaniePoAwansie * 100)) })}`);
  gridDetailRow(g3, t('k04c-zamoznosc-spadek'), t('k04c-zamoznosc-gdy-pula-spadnie-ponizej'));
  gridDetailRow(g3, t('k04c-zamoznosc-rownowaga-w'), `${Math.round(p.utrzymanieBaza * 100)}${t('k04c-zamoznosc-utrzymanieprzyca-pieniedzy-w0', { utrzymaniePrzyCa: String(Math.round(p.utrzymaniePrzyCap * 100)) })}`);
  gridDetailRow(g3, t('k04c-zamoznosc-szczescie'), `${t('k04c-zamoznosc-w-0-karazero-dalej', { karaZero: String(p.karaZero), zadowolenieMax: String(p.zadowolenieMax), zadowolenieMax2: String(p.zadowolenieMax), cap: String(cap) })}`);

  appendDetailAlgo(card, t('k04c-zamoznosc-kolejnosc-ticku-zamoznosci'), [
    `${t('k04c-zamoznosc-wejscie-strumien-z-daninalblge', { daninaLblGen: String(daninaLblGen), HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
    t('k04c-zamoznosc-koszt-utrzymania-rownowaga-w'),
    `${t('k04c-zamoznosc-pula-wplyw-z-daninalblgen', { daninaLblGen: String(daninaLblGen) })} < ${t('k04c-zamoznosc-0-pula-0-i')}`,
    /*q'*/`${t('k04c-zamoznosc-dopoki-pula-prog-awansu')} < ${t('k04c-zamoznosc-cap-w-1-pula')}`,
    t('k04c-zamoznosc-mnoznik-skarbca-rosnie-z'),
  ]);

  appendDetailAlgo(card, t('k04c-zamoznosc-skad-bierze-sie-wplyw'), [
    `${daninaLbl} ${t('k04c-zamoznosc-brutto-z-pol-bonus')}`,
    `${t('k04c-zamoznosc-podzial-daninalblgen-handel-za', { daninaLblGen: String(daninaLblGen), HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
    `${t('k04c-zamoznosc-wiecej-na-skarb-mniej', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
    `${t('k04c-zamoznosc-wiecej-na-handel-zamoznosc', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
  ]);

  const note = el('div', 'dc-note');
  note.textContent =
    `${t('k04c-zamoznosc-trade-off-wiecej-na', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })} ` +
    `${t('k04c-zamoznosc-wiecej-na-skarb-gotowka')}`;
  card.appendChild(note);
  return card;
}
