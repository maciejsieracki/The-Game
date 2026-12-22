/**
 * K04C (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K04C-Q1, runda 1, batch 4a): karta „Porządek — szczegóły”.
 *
 * Pin `gra/src/ui/cityPanel.ts` (edb8fb56) `buildPorzadekDetailCard` :3427-3549. 1:1 DOM i tekst.
 * Wartosci stanu porzadku (SzPct, PrawPct, maksima, pasmo) przychodza z `CityPanelK04CDto.porzadek` i `dto.order`
 * (K04C-Z1); pasmo `bandKey` z silnika zamiast lokalnego `porPctBand`. Zero reguł gry w tym module.
 */
import type { CityPanelK04CDto, OrderBandKeyDto, SocietyLineDto } from '../../viewmodel/types';
import { el, appendDetailSection, appendDetailAlgo, gridDetailRow } from './k01b-dom';
import { appendDetailGrid, appendDetailFormula } from './k03-detail';
import { cpInlineIcons, HANDEL_ZAMOZNOSC_LABEL } from './k01a-fundament';
import { szLinesDoWyswietlenia } from './k01b-t';
import { t } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay

/** Wejscia karty Porzadek: stan z `dto.order` + pola `CityPanelK04CDto.porzadek` + podzial handlu + garnizon. */
export interface PorzadekCardInputK {
  /** `dto.order.porzadekPct` (pin `state.porPct`). */
  porPct: number;
  /** `dto.order.szczescie` (pin `state.szczescie`). */
  szczescie: number;
  /** `dto.order.bandLabel` (pin `state.bandLabel`). */
  bandLabel: string;
  /** `dto.order.lines` (pin `state.szLines`). */
  szLines: readonly SocietyLineDto[] | undefined;
  revoltWarning: boolean;
  revoltGraceRemaining: number | null;
  rebelActive: boolean;
  /** `dto.sliders.handel.procentLuksus` (pin `readPodzialHandlu(city).procentLuksus`). */
  procentLuksus: number;
  /** Liczba jednostek w garnizonie (pin `cfg.getUnitsAt(q,r).length`; DTO: `dto.garrison.length`). */
  gCount: number;
  /** `dto.labels.danina.mianownik` (pin `daninaLabelForCity`). */
  daninaLbl: string;
  porzadek: CityPanelK04CDto['porzadek'];
}

/** Pin :3427 — opisy pasm (kopia tekstu 1:1). */
const BAND_EXPLAIN: Record<OrderBandKeyDto, string> = {
  get lad() { return t('k04c-porzadek-90-porzadku-bonus-do'); },
  get spokoj() { return t('k04c-porzadek-70-89-normalna-gra'); },
  get napiecie() { return t('k04c-porzadek-50-69-lekkie-napiecie'); },
  get niepokoj() { return t('k04c-porzadek-30-49-wyrazne-kary'); },
  get bunt() { return t('k04c-porzadek-10-29-migracja-ludnosci'); },
  get bunt_skrajny() { return t('k04c-porzadek-bunt-skrajny'); },
};

/** Pin :3427-3549 `buildPorzadekDetailCard`. */
export function buildPorzadekDetailCardK(i: PorzadekCardInputK): HTMLDivElement {
  const p = i.porzadek;
  const por = i.porPct;
  const sz = p.szPct;
  const praw = p.prawPct;
  const bandName = i.bandLabel;
  const daninaLbl = valueLabel(i.daninaLbl);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${t('k04c-porzadek-porzadek-szczegoly')}</span>`));

  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    /*q'*/`${t('k04c-porzadek-miasto-ma-trzy-warstwy')} ` +
    t('k04c-porzadek-i-porzadek-lacznie-jedna');
  card.appendChild(intro);

  appendDetailSection(card, t('k04c-porzadek-stan-tego-miasta'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, t('k04c-porzadek-porzadek-lacznie'), `${Math.round(por)}% — ${bandName}`);
  gridDetailRow(
    g0, t('k04c-porzadek-szczescie'),
    p.szMax != null
      ? `${Math.round(sz)}${t('k04c-porzadek-szczescie-szmax-pkt', { szczescie: String(Math.round(i.szczescie)), szMax: String(Math.round(p.szMax)) })}`
      : `${Math.round(sz)}%`,
  );
  // Pin :3455-3457 (evaluator R1 zarzut 1): `porzadek` to LEGACY pole = netto pkt PRAWA, nie „Porządek łącznie”.
  gridDetailRow(
    g0, t('k04c-porzadek-prawo'),
    p.prawMax != null
      ? `${Math.round(praw)}${t('k04c-porzadek-prawpkt-prawmax-pkt', { prawPkt: String(Math.round(p.prawPkt)), prawMax: String(Math.round(p.prawMax)) })}`
      : `${Math.round(praw)}%`,
  );
  if (i.revoltWarning && i.revoltGraceRemaining != null) {
    gridDetailRow(g0, t('k04c-porzadek-alert-buntu'), `${i.revoltGraceRemaining} ${t('k04c-porzadek-tur-y-na-reakcje')}`);
  }
  if (i.rebelActive) {
    gridDetailRow(g0, t('k04c-porzadek-rebelia'), t('k04c-porzadek-miasto-pod-kontrola-rebelianto'));
  }

  appendDetailSection(card, `${t('k04c-porzadek-co-znaczy-bandname', { bandName: String(bandName) })}`);
  const bandNote = el('div', 'dc-note');
  bandNote.style.fontStyle = 'normal';
  bandNote.textContent = BAND_EXPLAIN[p.bandKey] ?? t('k04c-porzadek-patrz-tabela-progow-ponizej');
  card.appendChild(bandNote);

  if (i.szLines && i.szLines.length > 0) {
    appendDetailSection(card, t('k04c-porzadek-skladniki-szczescia'));
    const gs = appendDetailGrid(card);
    // Pin :3489: to samo zaokrąglenie prezentacyjne co w karcie Religii i w bloku Szczęścia.
    for (const l of szLinesDoWyswietlenia([...i.szLines]) ?? []) {
      gridDetailRow(gs, l.label, `${l.value >= 0 ? '+' : ''}${l.value}`);
    }
  }

  if (p.prawLines.length > 0) {
    appendDetailSection(card, t('k04c-porzadek-skladniki-prawa'));
    const gp = appendDetailGrid(card);
    for (const l of p.prawLines) {
      gridDetailRow(gp, l.label, `${l.value >= 0 ? '+' : ''}${l.value}`);
    }
  }

  appendDetailSection(card, t('k04c-porzadek-zaleznosci-jak-to-sie'));
  appendDetailFormula(card, t('k04c-porzadek-porpct-waga-sz-szpct'));
  appendDetailAlgo(card, t('k04c-porzadek-lancuch-przyczynowy'), [
    `${t('k04c-porzadek-suwak-zamoznosc-tolowercase-wy', { toLowerCase: String(daninaLbl.toLowerCase()) })}`,
    t('k04c-porzadek-budynki-teatr-laznia-swiatynia'),
    t('k04c-porzadek-zamoznosc-w-poziom-bonus'),
    t('k04c-porzadek-garnizon-w-miescie-glownie'),
    t('k04c-porzadek-dom-starszyzny-dwor-zarzadcy'),
    t('k04c-porzadek-duze-miasto-bez-garnizonu'),
    t('k04c-porzadek-porpct-spada-kary-na'),
    t('k04c-porzadek-sz-i-prawo-sa'),
  ]);

  appendDetailSection(card, t('k04c-porzadek-progi-porpct-efekty-gameplay'));
  const gt = appendDetailGrid(card);
  gridDetailRow(gt, t('k04c-porzadek-90-lad'), `${t('k04c-porzadek-bonus-praca-1-10', { toLowerCase: String(daninaLbl.toLowerCase()) })}`);
  gridDetailRow(gt, t('k04c-porzadek-70-89-spokoj'), t('k04c-porzadek-brak-kar'));
  gridDetailRow(gt, t('k04c-porzadek-50-69-napiecie'), t('k04c-porzadek-praca-0-95'));
  gridDetailRow(gt, t('k04c-porzadek-30-49-niepokoj'), t('k04c-porzadek-kary-0-85-plony'));
  gridDetailRow(gt, t('k04c-porzadek-10-29-bunt'), t('k04c-porzadek-kary-migracja-5'));
  gridDetailRow(gt, /*q'*/`<${t('k04c-porzadek-10-bunt-skrajny')}`, t('k04c-porzadek-kary-max-grace-2'));

  appendDetailSection(card, t('k04c-porzadek-szybkie-dzialania-gdy-spada'));
  const actions = el('div', 'dc-note');
  actions.style.fontStyle = 'normal';
  actions.innerHTML = cpInlineIcons(
    `<b>${t('k04c-porzadek-podnies-szczescie')}</b> ${t('k04c-porzadek-przesun-suwak-handlu-na')} <b>${valueLabel(HANDEL_ZAMOZNOSC_LABEL)}</b> ` +
    `${t('k04c-porzadek-obecnie-procentluksus-im-wyzej', { procentLuksus: String(i.procentLuksus) })} ` +
    /*q'*/`${t('k04c-porzadek-dlugoterminowo-teatr-laznia-wy')}<br><br>` +
    `<b>${t('k04c-porzadek-podnies-prawo')}</b> ${t('k04c-porzadek-stacjonuj-wojsko-w-miescie', { gCount: String(i.gCount) })} ` +
    /*q'*/`${t('k04c-porzadek-lub-rozwijaj-administracje-lok')} ` +
    /*q'*/`${t('k04c-porzadek-palac-w-stolicy-trybunal')}<br><br>` +
    /*q'*/`<span class="muted">${t('k04c-porzadek-kompromis-wiecej-zamoznosci-mn')} ` +
    /*q'*/`${t('k04c-porzadek-wojsko-w-miescie-wyzsze')}</span>`,
  );
  card.appendChild(actions);

  appendDetailAlgo(card, t('k04c-porzadek-co-robi-silnik-co'), [
    t('k04c-porzadek-liczy-netto-sz-i'),
    t('k04c-porzadek-przelicza-na-szpct-i'),
    t('k04c-porzadek-liczy-porpct-od-tego'),
    t('k04c-porzadek-efekty-zdejmuja-sie-od'),
    /*q'*/`${t('k04c-porzadek-porpct')} <${t('k04c-porzadek-10-licznik-grace-brak')}`,
  ]);

  return card;
}
