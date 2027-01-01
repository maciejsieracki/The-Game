/**
 * K04D (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K04D-Q1, runda 1): karty paska gornego — Praca, Pieniądz (Złoto), Nauka.
 *
 * Pin `gra/src/ui/cityPanel.ts` (07d2fbd72): `buildTopBarPracaDetailCard` :5959-6011,
 * `buildTopBarZlotoDetailCard` :6013-6091, `buildTopBarNaukaDetailCard` :6093-6136. 1:1 DOM i tekst.
 *
 * ZALOZENIA K04D (rozstrzygniete w P5-8-K04D.md):
 * - K04D-Z1: podzial handlu (`readPodzialHandlu`) z `CityPanelK04DDto.podzialHandlu` (silnik).
 * - K04D-Z2: podzial pracy (`cityPracaSplit`, `readPodzialPracy`) z `CityPanelK04DDto.praca` (silnik; K04B
 *   nie jest zintegrowany). Zmienna `pctCfg` pina (:5961) nieczytana — nie portowana.
 * - K04D-Z3: snapshot pieniadza miasta z `CityPanelK04DDto.moneySnap` (null = galaz „Wpływ do skarbca”).
 * - K04D-Z4: `freshWealthState()` (pin :6020) -> `wealthPoziom` z silnika (domyslnie W0).
 * - Estymaty handlu (`estimateHandelChips`) — prezentacja jak w pinie (K01B).
 */
import type { CityView } from './k01b-t';
import { signed, type EmpireHudSnap, type PodzialHandluSplit } from './k01a-fundament';
import type { CityMoneySnapK04D, PracaSplitDto } from '../../viewmodel/types';
import { el, appendDetailSection, appendDetailAlgo, gridDetailRow, setNoteHtml } from './k01b-dom';
import { appendDetailGrid, appendDetailFormula } from './k03-detail';
import { estimateHandelChips } from './k01b-f';
import { PULA_LBL_PELNA, PULA_TIP } from './k01b-t';
import { formatResourceUpkeepSummary } from './k04-stock';
import { t } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay

/** Wejscia karty Praca (pin :5959). */
export interface PracaCardInputK {
  view: CityView;
  empire: EmpireHudSnap;
  praca: PracaSplitDto;
}

/** Pin :5959-6011 `buildTopBarPracaDetailCard`. */
export function buildTopBarPracaDetailCardK(i: PracaCardInputK): HTMLDivElement {
  const { praca, empire } = i;
  const pctB = praca.pctBudynki;
  const pctU = praca.pctPuli;
  const pool = Math.round(empire.pracaPool ?? empire.pracaRate ?? 0);
  const empireSum = praca.sumaMiast ?? 0;

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>🔨 ${t('k04d-gospodarka-praca-co-to-znaczy')}</span>`));
  const intro = el('div', 'dc-note');
  // P-PRACA-PANEL-EMOJI-ZAMIAST-IKON-Q1: innerHTML (zmapowany 👤 ma sie renderowac jako ikona).
  setNoteHtml(intro,
    t('k04d-gospodarka-praca-to-surowiec-z'));
  card.appendChild(intro);

  appendDetailSection(card, t('k04d-gospodarka-co-widzisz-na-pasku'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, /*q'*/`${t('k04d-gospodarka-duza-liczba')} 🔨`, `${pool} — ${t('k04d-gospodarka-pula-pracy-imperium-zapas')}`);
  gridDetailRow(g0, t('k04d-gospodarka-zloty-dopisek'), `${signed(praca.doBudynkow)} — ${t('k04d-gospodarka-ten-grod-kolejka-budowy', { pctB: String(pctB) })}`);
  gridDetailRow(g0, t('k04d-gospodarka-niebieski-dopisek'), `${signed(praca.doPuli)} — ${t('k04d-gospodarka-ten-grod-pula-imperium', { pctU: String(pctU) })}`);
  gridDetailRow(g0, t('k04d-gospodarka-suma-miast'), empireSum > 0 ? `${signed(empireSum)} ${t('k04d-gospodarka-lacznie-z-wszystkich-grodow')}` : '—');

  appendDetailSection(card, t('k04d-gospodarka-skad-bierze-sie-praca'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k04d-gospodarka-praca-brutto'), `${signed(praca.total)} 🔨`);
  gridDetailRow(g1, /*q'*/`→ ${t('k04d-gospodarka-budynki')}`, `${signed(praca.doBudynkow)} — ${t('k04d-gospodarka-postep-w-kolejce-produkcji')}`);
  gridDetailRow(g1, `→ ${PULA_LBL_PELNA}`, `${signed(praca.doPuli)} — ${PULA_TIP}`);

  appendDetailFormula(card, t('k04d-gospodarka-dobudynkow-round-praca-budynki'));
  appendDetailFormula(card, t('k04d-gospodarka-dopuli-praca-dobudynkow-nigdy'));
  appendDetailAlgo(card, t('k04d-gospodarka-gdzie-zarzadzac'), [
    t('k04d-gospodarka-lewa-kolumna-podzial-pracy'),
    t('k04d-gospodarka-mapa-okolicy-przypisz-na'),
    t('k04d-gospodarka-kolejka-produkcji-po-lewej'),
  ]);
  return card;
}

/** Wejscia karty Zloto / Pieniadz (pin :6013). */
export interface ZlotoCardInputK {
  view: CityView;
  empire: EmpireHudSnap;
  podzialHandlu: PodzialHandluSplit;
  moneySnap: CityMoneySnapK04D | null;
  wealthPoziom: number;
  daninaLbl: string;
  daninaLblGen: string;
  /** Etykiety surowcow dla `formatResourceUpkeepSummary` (katalog; pin `RESOURCE_LABELS`). */
  stockLabels: Readonly<Record<string, string>>;
}

/** Pin :6013-6091 `buildTopBarZlotoDetailCard`. */
export function buildTopBarZlotoDetailCardK(i: ZlotoCardInputK): HTMLDivElement {
  const { view, empire, moneySnap, daninaLbl, daninaLblGen, stockLabels } = i;
  const skarb = Math.round(empire.zloto ?? 0);
  const cityMoney = Math.round(view.pieniadz);
  const est = estimateHandelChips(view, i.podzialHandlu);
  const split = i.podzialHandlu;

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>💰 ${t('k04d-gospodarka-pieniadz-co-to-znaczy')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    t('k04d-gospodarka-skarbiec-imperium-to-gotowka');
  card.appendChild(intro);

  appendDetailSection(card, t('k04d-gospodarka-skarbiec-imperium-bilans-ture'));
  const gImp = appendDetailGrid(card);
  const wplywy = empire.bogactwoWplywyBrutto ?? 0;
  const handel = empire.bogactwoHandel ?? 0;
  const utrzB = empire.bogactwoUtrzymanieBudynkow ?? 0;
  const utrzRes = empire.bogactwoUtrzymanieSurowcowBudynkow ?? {};
  const utrzJ = empire.bogactwoUtrzymanieJednostek ?? 0;
  const netto = empire.bogactwoRate ?? empire.zlotoRate ?? 0;
  gridDetailRow(gImp, t('k04d-gospodarka-stan-skarbca'), `${skarb}`);
  gridDetailRow(gImp, t('k04d-gospodarka-wplywy-brutto'), signed(wplywy - handel));
  gridDetailRow(gImp, t('k04d-gospodarka-handel-ze-szlakow'), signed(handel));
  gridDetailRow(gImp, t('k04d-gospodarka-utrzymanie-budynkow'), utrzB > 0 ? `−${utrzB}` : '—');
  gridDetailRow(gImp, t('k04d-gospodarka-utrzymanie-surowcow-budynkow'), formatResourceUpkeepSummary(utrzRes, stockLabels));
  gridDetailRow(gImp, t('k04d-gospodarka-utrzymanie-jednostek'), utrzJ > 0 ? `−${utrzJ}` : '—');
  gridDetailRow(gImp, t('k04d-gospodarka-netto-ture'), signed(netto));

  appendDetailSection(card, t('k04d-gospodarka-ten-grod-przychody-i'));
  const gCity = appendDetailGrid(card);
  if (moneySnap) {
    gridDetailRow(gCity, t('k04d-gospodarka-pieniadz-brutto'), signed(moneySnap.pieniadzBrutto));
    gridDetailRow(gCity, t('k04d-gospodarka-mnoznik-zamoznosci-w'), `×${moneySnap.wealthMnoznik.toFixed(2)}`);
    gridDetailRow(gCity, t('k04d-gospodarka-handel-ze-szlakow'), signed(moneySnap.handelZeSzlakow));
    gridDetailRow(gCity, /*q'*/`→ ${t('k04d-gospodarka-do-skarbca-imperium')}`, signed(moneySnap.doSkarbca));
    gridDetailRow(gCity, t('k04d-gospodarka-utrzymanie-budynkow'), moneySnap.utrzymanieBudynkow > 0 ? `−${moneySnap.utrzymanieBudynkow}` : '—');
    gridDetailRow(gCity, t('k04d-gospodarka-utrzymanie-surowcow-budynkow'), formatResourceUpkeepSummary(moneySnap.utrzymanieSurowcowBudynkow ?? {}, stockLabels));
    gridDetailRow(gCity, t('k04d-gospodarka-utrzymanie-garnizonu'), moneySnap.utrzymanieGarnizonu > 0 ? `−${moneySnap.utrzymanieGarnizonu}` : '—');
    gridDetailRow(gCity, t('k04d-gospodarka-nauka-osobny-bank'), signed(moneySnap.nauka));
  } else {
    gridDetailRow(gCity, t('k04d-gospodarka-wplyw-do-skarbca'), signed(cityMoney));
  }

  appendDetailSection(card, t('k04d-gospodarka-co-widzisz-na-pasku'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, /*q'*/`${t('k04d-gospodarka-duza-liczba')} 💰`, `${skarb} — ${t('k04d-gospodarka-skarbiec-calego-panstwa')}`);
  gridDetailRow(g0, t('k04d-gospodarka-dopisek-x'), `${signed(cityMoney)} — ${t('k04d-gospodarka-netto-z-tego-grodu')}`);

  appendDetailSection(card, t('k04d-gospodarka-skad-bierze-sie-pieniadz'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k04d-gospodarka-plony-budynki'), t('k04d-gospodarka-targowisko-mennica-podatki-z'));
  gridDetailRow(g1, `${t('k04d-gospodarka-podzial')} ${valueLabel(daninaLblGen)}`, `${split.procentPieniadz}${t('k04d-gospodarka-skarb-procentnauka-nauka-proce', { procentNauka: String(split.procentNauka), procentLuksus: String(split.procentLuksus) })}`);
  if (est.netto) {
    gridDetailRow(g1, `${valueLabel(daninaLbl)} ${t('k04d-gospodarka-netto-szac')}`, `${t('k04d-gospodarka-netto-split-suwakow', { netto: String(est.netto) })}`);
    gridDetailRow(g1, /*q'*/`→ ${t('k04d-gospodarka-do-skarbu')}`, est.skarb ? `~+${est.skarb}` : '—');
  }
  gridDetailRow(g1, t('k04d-gospodarka-zamoznosc-w'), `${t('k04d-gospodarka-w-wealthpoziom-czesc-daninalbl', { wealthPoziom: String(i.wealthPoziom), daninaLblGen: String(valueLabel(daninaLblGen)) })}`);

  appendDetailFormula(card, t('k04d-gospodarka-pieniadznetto-podatki-handel-n'));
  appendDetailFormula(card, t('k04d-gospodarka-skarbiec-pieniadznetto-miast-w'));
  appendDetailAlgo(card, t('k04d-gospodarka-gdzie-zarzadzac'), [
    `${t('k04d-gospodarka-prawa-kolumna-podzial-daninalb', { daninaLblGen: String(valueLabel(daninaLblGen)) })}`,
    t('k04d-gospodarka-prawa-kolumna-zamoznosc-pasek'),
    t('k04d-gospodarka-lewa-kolumna-wykup-rekrutuj'),
  ]);
  return card;
}

/** Wejscia karty Nauka (pin :6093). */
export interface NaukaCardInputK {
  view: CityView;
  empire: EmpireHudSnap;
  podzialHandlu: PodzialHandluSplit;
  /** `CityPanelDto.inputs.handel.maBiblioteka` (pin `cityHasBibliotekaLine(built)`, K04D-Z4). */
  maBiblioteka: boolean;
}

/** Pin :6093-6136 `buildTopBarNaukaDetailCard`. */
export function buildTopBarNaukaDetailCardK(i: NaukaCardInputK): HTMLDivElement {
  const { view, empire, podzialHandlu: split } = i;
  const isBank = empire.nauka != null;
  const mainVal = Math.round(isBank ? empire.nauka! : (empire.naukaRate ?? view.nauka));
  const cityNauka = Math.round(view.nauka);
  const est = estimateHandelChips(view, split);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${t('k04d-gospodarka-nauka-co-to-znaczy')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent = isBank
    ? t('k04d-gospodarka-bank-nauki-to-zebrane')
    : t('k04d-gospodarka-duza-liczba-to-suma');
  card.appendChild(intro);

  appendDetailSection(card, t('k04d-gospodarka-co-widzisz-na-pasku'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, t('k04d-gospodarka-duza-liczba-bank-nauki'), isBank
    ? `${mainVal} — ${t('k04d-gospodarka-bank-nauki-zebrane-punkty')}`
    : `${mainVal} — ${t('k04d-gospodarka-produkcja-nauki-imperium')}`);
  gridDetailRow(g0, t('k04d-gospodarka-dopisek-x'), `${signed(cityNauka)} — ${t('k04d-gospodarka-ten-grod')}`);

  appendDetailSection(card, t('k04d-gospodarka-skad-bierze-sie-nauka'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k04d-gospodarka-pola-i-budynki'), i.maBiblioteka ? t('k04d-gospodarka-biblioteka-pola-z-nauka') : t('k04d-gospodarka-glownie-pola-z-nauka'));
  gridDetailRow(g1, t('k04d-gospodarka-udzial-handlu'), `${split.procentNauka}${t('k04d-gospodarka-handlu-netto-nauka')}`);
  if (est.nauka) gridDetailRow(g1, /*q'*/`→ ${t('k04d-gospodarka-z-handlu-szac')}`, `~+${est.nauka}`);

  appendDetailFormula(card, t('k04d-gospodarka-nauka-plony-budynki-handlu'));
  appendDetailAlgo(card, t('k04d-gospodarka-gdzie-zarzadzac'), [
    t('k04d-gospodarka-panel-badan-mapa-wydajesz'),
    t('k04d-gospodarka-podzial-handlu-wiecej-na'),
    t('k04d-gospodarka-buduj-biblioteke-przypisuj-na'),
  ]);
  return card;
}
