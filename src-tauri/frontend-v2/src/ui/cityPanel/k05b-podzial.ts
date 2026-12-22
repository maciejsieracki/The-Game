/**
 * K05B batch 1 (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K05B-Q1, runda 1): jednostki K05 z DOM, grupa "podział / ekonomia / złoto".
 * Każdy blok poprzedzony markerem `// pin edb8fb56 gra/src/ui/cityPanel.ts:A-B` jest kopią linii A..B pinu (z komentarzami),
 * jedyna zmiana bajtowa: `export ` przy deklaracji najwyższego poziomu. Bramka: tools/dom-harness/verify-k05b-copies.mjs.
 * Wejścia warstwy logiki (cfg, readPodzialHandlu, isMeCity, rerender, adjustHandelSplit, ...) idą przez k05b-host.ts (K05B-Z1).
 */
import { el, appendDetailSection, gridDetailRow, appendDetailAlgo } from './k01b-dom';
import { appendDetailGrid, appendDetailFormula } from './k03-detail';
import { estimateHandelChips, plonyChipRowHtml } from './k01b-f';
import type { CityView } from './k01b-t';
import {
  statChipBrand,
  signed,
  HANDEL_ZAMOZNOSC_LABEL,
  HANDEL_KORUPCJA_PCT_PLACEHOLDER,
} from './k01a-fundament';
import type { EmpireHudSnap, PodzialHandluSplit } from './k01a-fundament';
import { resourceTextClass } from '../resourceColors';
import type { GameData } from './k05b-host';
import {
  type City,

  cfg,
  rerender,
  readPodzialHandlu,
  isMeCity,
  adjustHandelSplit,
  freshWealthState,
  daninaLabelForCity,
  daninaLabelGenitive,
  formatResourceUpkeepSummary,
  appendIndywidualneToggle,
  HANDEL_PCT_STEP,
  MAX_PROCENT_NAUKA,
} from './k05b-host';
import { t } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:4731-4746
export function renderEkonomiaStrip(mount: HTMLElement, city: City, view: CityView | null, data: GameData | null): void {
  mount.innerHTML = '';
  mount.appendChild(el('div', 'ptitle', `<span>${t('k05b-podzial-plony-i')} ${valueLabel(daninaLabelForCity(city)).toLowerCase()}</span>`));
  if (!view) {
    mount.appendChild(el('div', 'muted', t('k05b-podzial-brak-danych-gry')));
    return;
  }

  const foodCls = view.zywnoscNetto > 0 ? 'green' : view.zywnoscNetto < 0 ? 'red' : 'gold';
  const plony = el('div', 'chip-row');
  plony.innerHTML = plonyChipRowHtml(view);
  mount.appendChild(plony);

  appendPodzialHandlu(mount, city, view, data);
}


// pin 9b019a7d8 gra/src/ui/cityPanel.ts:4747-4827
export function appendPodzialHandlu(
  mount: HTMLElement,
  city: City,
  view: CityView | null,
  data: GameData | null,
  opts?: { skipSubhd?: boolean },
): void {
  if (!opts?.skipSubhd) {
    const sub = el('div', 'subhd');
    sub.textContent = `${t('k05b-podzial-podzial')} ${valueLabel(daninaLabelGenitive(daninaLabelForCity(city)))}`;
    mount.appendChild(sub);
  }

  const split = readPodzialHandlu(city, data);
  const player = isMeCity(city.ownerId);
  const editable = player && !!cfg.onPodzialHandluChange;
  const est = estimateHandelChips(view, split);

  const grid = el('div', 'handel-chip-grid');
  grid.innerHTML =
    statChipBrand('res-treasury', t('k05b-podzial-skarb'), `+${est.skarb} · ${split.procentPieniadz}%`, resourceTextClass('skarbiec'))
      .replace('<span class="chip">', '<span class="chip handel-card-skarb">') +
    statChipBrand('res-science', t('k05b-podzial-nauka'), `+${est.nauka} · ${split.procentNauka}%`, resourceTextClass('nauka'))
      .replace('<span class="chip">', '<span class="chip handel-card-nauka">') +
    statChipBrand('chip-happiness', valueLabel(HANDEL_ZAMOZNOSC_LABEL), `+${est.zam} · ${split.procentLuksus}%`, 'happy')
      .replace('<span class="chip">', '<span class="chip handel-card-zam">') +
    statChipBrand('chip-warning', t('k05b-podzial-korupcja'), `−${est.korupcja} · ${HANDEL_KORUPCJA_PCT_PLACEHOLDER}%`, 'red')
      .replace('<span class="chip">', '<span class="chip handel-korupcja-chip" title="Korupcja — uproszczony model, pełniejszy planowany w przyszłej aktualizacji">');
  mount.appendChild(grid);

  const sliders = el('div', 'handel-w4-sliders');
  const makeSlider = (key: keyof PodzialHandluSplit, label: string, cls: string, rowCls = '', maxVal = 100) => {
    const row = el('div', `slider-row ${rowCls}`.trim());
    const lab = el('label');
    lab.innerHTML = `<span class="${cls}">${label}</span><span class="val ${cls}">${split[key]}%</span>`;
    row.appendChild(lab);
    const inp = document.createElement('input');
    inp.type = 'range';
    inp.min = '0';
    inp.max = String(maxVal);
    inp.step = String(HANDEL_PCT_STEP);
    inp.value = String(split[key]);
    inp.disabled = !editable;
    if (editable) {
      inp.addEventListener('input', () => {
        const updated = adjustHandelSplit(split, key, Number(inp.value));
        cfg.onPodzialHandluChange?.(city.id, { ...updated });
        rerender();
      });
    }
    row.appendChild(inp);
    sliders.appendChild(row);
  };
  makeSlider('procentPieniadz', t('k05b-podzial-skarb-2'), resourceTextClass('skarbiec'));
  makeSlider('procentNauka', t('k05b-podzial-nauka'), resourceTextClass('nauka'), 'slider-nauka', MAX_PROCENT_NAUKA);
  makeSlider('procentLuksus', valueLabel(HANDEL_ZAMOZNOSC_LABEL), 'happy');
  // R-USTAWIENIA-GLOBALNE-LOKALNE (Maciej 2026-08-10): "Skarbiec i Nauka to JEDNA
  // grupa" -- JEDEN przycisk Indywidualne dla całego suwaka (Skarb+Nauka+Zamożność
  // dzielą to samo pole podzialHandlu/podzialHandluOverride), nie osobny per pasek.
  if (editable && cfg.onPodzialHandluOverrideToggle) {
    appendIndywidualneToggle(
      sliders,
      cfg.getPodzialHandluOverride?.(city.id) === true,
      () => cfg.onPodzialHandluOverrideToggle?.(city.id),
      'indywidualne-row-handlu',
    );
  }
  mount.appendChild(sliders);

  const sum = split.procentPieniadz + split.procentNauka + split.procentLuksus;
  if (sum !== 100) {
    const sumRow = el('div', 'muted');
    sumRow.style.cssText = 'font-size:0.68em;margin-top:0.12em;';
    sumRow.textContent = `${t('k05b-podzial-suma-sum-korygowane', { sum: String(sum) })}`;
    mount.appendChild(sumRow);
  }

  appendCitySkarbiecBalance(mount, city);
}

/** Bilans pieniędzy tego miasta — przychody i koszty lokalne. */

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:4828-4861
export function appendCitySkarbiecBalance(mount: HTMLElement, city: City): void {
  const snap = cfg.getCityMoneySnap?.(city.id);
  if (!snap) return;

  const sub = el('div', 'subhd');
  sub.textContent = t('k05b-podzial-bilans-pieniedzy-miasta');
  sub.style.marginTop = '0.65em';
  mount.appendChild(sub);

  const rows: Array<{ label: string; value: string; cls?: string }> = [
    { label: t('k05b-podzial-pieniadz-brutto-pola-budynki'), value: signed(snap.pieniadzBrutto) },
    { label: t('k05b-podzial-mnoznik-zamoznosci-w'), value: `×${snap.wealthMnoznik.toFixed(2)}` },
    { label: t('k05b-podzial-handel-ze-szlakow'), value: signed(snap.handelZeSzlakow) },
    { label: /*q'*/`→ ${t('k05b-podzial-wplyw-do-skarbca-imperium')}`, value: signed(snap.doSkarbca), cls: snap.doSkarbca > 0 ? 'green' : snap.doSkarbca < 0 ? 'red' : 'muted' },
    { label: t('k05b-podzial-utrzymanie-budynkow-to-miasto'), value: snap.utrzymanieBudynkow > 0 ? `−${snap.utrzymanieBudynkow}` : '—', cls: snap.utrzymanieBudynkow > 0 ? 'red' : undefined },
    { label: t('k05b-podzial-utrzymanie-surowcow-budynkow'), value: formatResourceUpkeepSummary(snap.utrzymanieSurowcowBudynkow ?? {}), cls: Object.keys(snap.utrzymanieSurowcowBudynkow ?? {}).length > 0 ? 'red' : undefined },
    { label: t('k05b-podzial-utrzymanie-garnizonu-hex-miast'), value: snap.utrzymanieGarnizonu > 0 ? `−${snap.utrzymanieGarnizonu}` : '—', cls: snap.utrzymanieGarnizonu > 0 ? 'red' : undefined },
  ];

  const grid = el('div', 'city-money-grid');
  for (const r of rows) {
    const row = el('div', 'city-money-row');
    const lbl = el('span', 'city-money-lbl');
    lbl.textContent = r.label;
    const val = el('span', `city-money-val${r.cls ? ' ' + r.cls : ''}`);
    val.textContent = r.value;
    row.appendChild(lbl);
    row.appendChild(val);
    grid.appendChild(row);
  }
  mount.appendChild(grid);
}

/** @deprecated używane przez testy / kompat — prefer renderEkonomiaStrip */

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:4862-4867
export function renderPodzialHandlu(mount: HTMLElement, city: City, view: CityView | null, data: GameData | null): void {
  mount.innerHTML = '';
  mount.appendChild(el('div', 'ptitle', /*q'*/`<span>${t('k05b-podzial-podzial-handlu')}</span>`));
  appendPodzialHandlu(mount, city, view, data);
}


// pin 9b019a7d8 gra/src/ui/cityPanel.ts:5924-6003
export function buildTopBarZlotoDetailCard(
  city: City,
  view: CityView,
  empire: EmpireHudSnap,
  data: GameData | null,
): HTMLDivElement {
  const skarb = Math.round(empire.zloto ?? cfg.getTreasury?.(city.ownerId) ?? 0);
  const cityMoney = Math.round(view.pieniadz);
  const split = readPodzialHandlu(city, data);
  const est = estimateHandelChips(view, split);
  const ws = city.wealthState ?? freshWealthState();
  const daninaLbl = valueLabel(daninaLabelForCity(city));
  const daninaLblGen = valueLabel(daninaLabelGenitive(daninaLbl));

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>💰 ${t('k05b-podzial-pieniadz-co-to-znaczy')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    t('k05b-podzial-skarbiec-imperium-to-gotowka');
  card.appendChild(intro);

  const moneySnap = cfg.getCityMoneySnap?.(city.id);

  appendDetailSection(card, t('k05b-podzial-skarbiec-imperium-bilans-ture'));
  const gImp = appendDetailGrid(card);
  const wplywy = empire.bogactwoWplywyBrutto ?? 0;
  const handel = empire.bogactwoHandel ?? 0;
  const utrzB = empire.bogactwoUtrzymanieBudynkow ?? 0;
  const utrzRes = empire.bogactwoUtrzymanieSurowcowBudynkow ?? {};
  const utrzJ = empire.bogactwoUtrzymanieJednostek ?? 0;
  const netto = empire.bogactwoRate ?? empire.zlotoRate ?? 0;
  gridDetailRow(gImp, t('k05b-podzial-stan-skarbca'), `${skarb}`);
  gridDetailRow(gImp, t('k05b-podzial-wplywy-brutto'), signed(wplywy - handel));
  gridDetailRow(gImp, t('k05b-podzial-handel-ze-szlakow'), signed(handel));
  gridDetailRow(gImp, t('k05b-podzial-utrzymanie-budynkow'), utrzB > 0 ? `−${utrzB}` : '—');
  gridDetailRow(gImp, t('k05b-podzial-utrzymanie-surowcow-budynkow'), formatResourceUpkeepSummary(utrzRes));
  gridDetailRow(gImp, t('k05b-podzial-utrzymanie-jednostek'), utrzJ > 0 ? `−${utrzJ}` : '—');
  gridDetailRow(gImp, t('k05b-podzial-netto-ture'), signed(netto));

  appendDetailSection(card, t('k05b-podzial-ten-grod-przychody-i'));
  const gCity = appendDetailGrid(card);
  if (moneySnap) {
    gridDetailRow(gCity, t('k05b-podzial-pieniadz-brutto'), signed(moneySnap.pieniadzBrutto));
    gridDetailRow(gCity, t('k05b-podzial-mnoznik-zamoznosci-w'), `×${moneySnap.wealthMnoznik.toFixed(2)}`);
    gridDetailRow(gCity, t('k05b-podzial-handel-ze-szlakow'), signed(moneySnap.handelZeSzlakow));
    gridDetailRow(gCity, /*q'*/`→ ${t('k05b-podzial-do-skarbca-imperium')}`, signed(moneySnap.doSkarbca));
    gridDetailRow(gCity, t('k05b-podzial-utrzymanie-budynkow'), moneySnap.utrzymanieBudynkow > 0 ? `−${moneySnap.utrzymanieBudynkow}` : '—');
    gridDetailRow(gCity, t('k05b-podzial-utrzymanie-surowcow-budynkow'), formatResourceUpkeepSummary(moneySnap.utrzymanieSurowcowBudynkow ?? {}));
    gridDetailRow(gCity, t('k05b-podzial-utrzymanie-garnizonu'), moneySnap.utrzymanieGarnizonu > 0 ? `−${moneySnap.utrzymanieGarnizonu}` : '—');
    gridDetailRow(gCity, t('k05b-podzial-nauka-osobny-bank'), signed(moneySnap.nauka));
  } else {
    gridDetailRow(gCity, t('k05b-podzial-wplyw-do-skarbca'), signed(cityMoney));
  }

  appendDetailSection(card, t('k05b-podzial-co-widzisz-na-pasku'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, /*q'*/`${t('k05b-podzial-duza-liczba')} 💰`, `${skarb} — ${t('k05b-podzial-skarbiec-calego-panstwa')}`);
  gridDetailRow(g0, t('k05b-podzial-dopisek-x'), `${signed(cityMoney)} — ${t('k05b-podzial-netto-z-tego-grodu')}`);

  appendDetailSection(card, t('k05b-podzial-skad-bierze-sie-pieniadz'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k05b-podzial-plony-budynki'), t('k05b-podzial-targowisko-mennica-podatki-z'));
  gridDetailRow(g1, `${t('k05b-podzial-podzial')} ${daninaLblGen}`, `${split.procentPieniadz}${t('k05b-podzial-skarb-procentnauka-nauka-proce', { procentNauka: String(split.procentNauka), procentLuksus: String(split.procentLuksus) })}`);
  if (est.netto) {
    gridDetailRow(g1, `${daninaLbl} ${t('k05b-podzial-netto-szac')}`, `${t('k05b-podzial-netto-split-suwakow', { netto: String(est.netto) })}`);
    gridDetailRow(g1, /*q'*/`→ ${t('k05b-podzial-do-skarbu')}`, est.skarb ? `~+${est.skarb}` : '—');
  }
  gridDetailRow(g1, t('k05b-podzial-zamoznosc-w'), `${t('k05b-podzial-w-poziom-czesc-daninalblgen', { poziom: String(ws.poziom), daninaLblGen: String(daninaLblGen) })}`);

  appendDetailFormula(card, t('k05b-podzial-pieniadznetto-podatki-handel-n'));
  appendDetailFormula(card, t('k05b-podzial-skarbiec-pieniadznetto-miast-w'));
  appendDetailAlgo(card, t('k05b-podzial-gdzie-zarzadzac'), [
    `${t('k05b-podzial-prawa-kolumna-podzial-daninalb', { daninaLblGen: String(daninaLblGen) })}`,
    t('k05b-podzial-prawa-kolumna-zamoznosc-pasek'),
    t('k05b-podzial-lewa-kolumna-wykup-rekrutuj'),
  ]);
  return card;
}
