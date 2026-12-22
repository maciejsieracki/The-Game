/**
 * K08D-4b (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K08D-Q1, runda 4, partia `wealth`): karta „Zamożność" i panel z pinu
 * `edb8fb56` (`gra/src/ui/cityPanel.ts`) — `renderWealth` (:4775-4823) i `buildWealthDetailCard` (:4824-4945).
 *
 * PLIK GENEROWANY przez `tools/dom-harness/gen-k08d-port.mjs --batch wealth` (bloki = pin, `k08d-subs.mjs`).
 * Edycja ręczna bloku `// pin edb8fb56 …` … `// pin-end` = FAIL bramki `verify-k08d-copies.mjs`.
 * Reguły zamożności = delegaty `k08d-deps.ts` (P5.13); pasek = `k08d-wealth-pasek.ts`.
 */

import { el, appendDetailAlgo, appendDetailSection, gridDetailRow } from './k01b-dom';
import { appendDetailFormula, appendDetailGrid } from './k03-detail';
import { estimateHandelChips } from './k01b-f';
import type { CityView } from './k01b-t';
import { HANDEL_ZAMOZNOSC_LABEL, signed, tury } from './k01a-fundament';
import { appendSectionTitleWithDetails } from './k08b-title';
import {
  cfg, daninaLabelForCity, daninaLabelGenitive, freshWealthState, readPodzialHandlu, type City, type GameData,
} from './k05b-host';
import { appendWealthCompactStrip } from './k08d-wealth-pasek';
import {
  loadWealthParams, wealthCap, wealthMnoznik, wealthProg, wealthRownowaga, wealthZadowolenie, type WealthParams,
} from './k08d-deps';
import { t } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay

// ─── Jednostki K08D, partia k08d-wealth.ts (kopie pinu wygenerowane; markery = bramka verify-k08d-copies.mjs) ─────────────

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:4868-4915
export function renderWealth(mount: HTMLElement, city: City, data: GameData | null, view: CityView | null = null): void {
  mount.innerHTML = '';
  const ws = city.wealthState ?? freshWealthState();
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const wealthParams = data
    ? loadWealthParams(data.econParams, cfg.difficulty ?? 'normal')
    : null;

  appendSectionTitleWithDetails(mount, /*q'*/`<span>${t('k08d-wealth-zamoznosc')}</span>`, () => {
    if (!wealthParams) {
      const c = el('div', 'detail-card');
      c.appendChild(el('div', 'dc-note', t('k08d-wealth-brak-danych-parametrow-zamozno')));
      return c;
    }
    return buildWealthDetailCard(city, ws, epoch, wealthParams, view, data);
  });

  if (!wealthParams) return;

  const cap = wealthCap(epoch, wealthParams);
  const prog = wealthProg(ws.poziom, epoch, wealthParams);
  const atCap = ws.poziom >= cap;
  const mnoz = wealthMnoznik(ws.poziom, wealthParams);
  const szBonus = wealthZadowolenie(ws.poziom, wealthParams, epoch);
  const pct = atCap ? 100 : (prog > 0
    ? Math.round(Math.min(100, Math.max(0, (ws.pula / prog) * 100)))
    : 0);
  const daninaLblGen = valueLabel(daninaLabelGenitive(daninaLabelForCity(city)));
  const zamIn = view && data ? estimateHandelChips(view, readPodzialHandlu(city, data)).zam : 0;
  const etaW = !atCap && prog > ws.pula && zamIn > 0
    ? Math.max(1, Math.ceil((prog - ws.pula) / zamIn))
    : null;

  appendWealthCompactStrip(mount, {
    poziom: ws.poziom,
    atCap,
    cap,
    epoch,
    mnoz,
    szBonus,
    pula: ws.pula,
    prog,
    pct,
    etaW,
    zamIn,
    daninaLblGen,
  });
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:4917-5038
export function buildWealthDetailCard(
  city: City,
  ws: { poziom: number; pula: number },
  epoch: number,
  p: WealthParams,
  view: CityView | null,
  data: GameData | null,
): HTMLDivElement {
  const cap = wealthCap(epoch, p);
  const prog = wealthProg(ws.poziom, epoch, p);
  const mnoz = wealthMnoznik(ws.poziom, p);
  const szcz = wealthZadowolenie(ws.poziom, p, epoch);
  const daninaLbl = valueLabel(daninaLabelForCity(city));
  const daninaLblGen = valueLabel(daninaLabelGenitive(daninaLbl));
  const rown = wealthRownowaga(ws.poziom, epoch, p);
  const podzial = readPodzialHandlu(city, data);
  const pctSpol = podzial.procentLuksus;
  const miastoMoney = view?.pieniadz ?? null;
  const spolEst = miastoMoney !== null ? Math.round(miastoMoney * pctSpol / 100) : null;
  const utrzymEst = miastoMoney !== null ? Math.round(rown * miastoMoney) : null;
  const zamIn = view && data ? estimateHandelChips(view, readPodzialHandlu(city, data)).zam : 0;
  const atCap = ws.poziom >= cap;
  const etaW = !atCap && prog > ws.pula && zamIn > 0
    ? Math.max(1, Math.ceil((prog - ws.pula) / zamIn))
    : null;

  const card = el('div', 'detail-card wealth-detail-card');
  const head = el('div', 'dc-h');
  head.innerHTML = /*q'*/`<span>${t('k08d-wealth-zamoznosc-sciaga')}</span>`;
  card.appendChild(head);

  const summary = el('div', 'dc-summary muted');
  summary.style.cssText = 'font-size:0.88em;margin-bottom:0.35em;';
  summary.textContent = ws.poziom >= cap
    ? `${t('k08d-wealth-w-poziom-max-epoka', { poziom: String(ws.poziom), epoch: String(epoch) })} ${mnoz.toFixed(2)}`
    : `${t('k08d-wealth-w-poziom-pula-pula', { poziom: String(ws.poziom), pula: String(Math.round(ws.pula)), prog: String(Math.round(prog)) })} ${mnoz.toFixed(2)}`;
  card.appendChild(summary);

  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    /*q'*/`${t('k08d-wealth-pasek-w-panelu-pokazuje')} ` +
    `${t('k08d-wealth-czesc-daninalblgen-suwak-zamoz', { daninaLblGen: String(daninaLblGen) })}`;
  card.appendChild(intro);

  appendDetailSection(card, t('k08d-wealth-co-oznaczaja-liczby'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, t('k08d-wealth-pasek-glowny-widok'), ws.poziom >= cap
    ? t('k08d-wealth-pelny-osiagnieto-max-w')
    : `${Math.round(ws.pula)} ${t('k08d-wealth-prog-ile-zebrano-z', { prog: String(Math.round(prog)) })}${ws.poziom + 1}`);
  gridDetailRow(g0, t('k08d-wealth-w-poziom-wealth'), `${t('k08d-wealth-w-poziom-poziom-zamoznosci', { poziom: String(ws.poziom), cap: String(cap), epoch: String(epoch) })}`);
  gridDetailRow(g0, t('k08d-wealth-skarb-mnoznik'), `${t('k08d-wealth-mnoz-ile-razy-mnozony', { mnoz: String(mnoz.toFixed(2)) })}`);
  gridDetailRow(g0, t('k08d-wealth-prog-awansu'), ws.poziom >= cap
    ? t('k08d-wealth-brak-cap-epoki')
    : `${Math.round(prog)} 💰 ${t('k08d-wealth-w-puli-awans-na', { poziom: String(ws.poziom + 1), zachowaniePoAwan: String(Math.round(p.zachowaniePoAwansie * 100)) })}`);

  appendDetailSection(card, t('k08d-wealth-stan-miasta'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k08d-wealth-poziom-w'), `${t('k08d-wealth-w-poziom-max-w', { poziom: String(ws.poziom), cap: String(cap), epoch: String(epoch) })}`);
  gridDetailRow(g1, t('k08d-wealth-pula-zamoznosci'), `${Math.round(ws.pula)} ${t('k08d-wealth-prog-do-w', { prog: String(Math.round(prog)) })}${Math.min(cap, ws.poziom + 1)}`);
  gridDetailRow(g1, t('k08d-wealth-postep-paska'), ws.poziom >= cap
    ? t('k08d-wealth-maks-poziom-zamoznosci-w')
    : `→ W${ws.poziom + 1}: ${Math.round(ws.pula)} / ${Math.round(prog)} (${Math.round(prog > 0 ? (ws.pula / prog) * 100 : 0)}%)`);
  gridDetailRow(g1, t('k08d-wealth-mnoznik-skarbca'), `×${mnoz.toFixed(2).replace('.', ',')}`);
  gridDetailRow(g1, t('k08d-wealth-wplyw-na-szczescie'), `${signed(szcz)} ${t('k08d-wealth-zadowolonych')}`);
  gridDetailRow(g1, t('k08d-wealth-kolejny-poziom-w'), atCap
    ? t('k08d-wealth-maks-poziom-w-tej')
    : (etaW != null
      ? `${t('k08d-wealth-w-poziom-za-ok', { poziom: String(ws.poziom + 1), etaW: String(etaW), etaW2: String(tury(etaW)), zamIn: String(zamIn), daninaLblGen: String(daninaLblGen) })}`
      : t('k08d-wealth-brak-wplywu-do-puli')));

  appendDetailSection(card, t('k08d-wealth-wzory'));
  appendDetailFormula(card, `${t('k08d-wealth-skarb-max-1-1', { mnoznikNaPoziom: String(p.mnoznikNaPoziom) })}`);
  appendDetailFormula(card, `${t('k08d-wealth-prog-w-l-l', { progNaPoziom: String(p.progNaPoziom) })}`);
  appendDetailFormula(card, `${t('k08d-wealth-utrzymanie-rownowaga-w-pieniad')}`);
  appendDetailFormula(card, `${t('k08d-wealth-rownowaga-w-utrzymaniebaza-w', { utrzymanieBaza: String(Math.round(p.utrzymanieBaza * 100)), utrzymaniePrzyCa: String(Math.round(p.utrzymaniePrzyCap * 100)), utrzymanieBaza2: String(Math.round(p.utrzymanieBaza * 100)) })}`);

  appendDetailSection(card, t('k08d-wealth-skad-bierze-sie-pula'));
  const g2 = appendDetailGrid(card);
  gridDetailRow(g2, `${t('k08d-wealth-suwak')} ${valueLabel(HANDEL_ZAMOZNOSC_LABEL)}`, `${pctSpol}${t('k08d-wealth-udzialu')} ${daninaLblGen}`);
  if (miastoMoney !== null) {
    gridDetailRow(g2, t('k08d-wealth-pieniadz-miasta'), `${signed(miastoMoney)} 💰`);
    if (spolEst !== null) gridDetailRow(g2, /*q'*/`→ ${t('k08d-wealth-do-puli-zamoznosci')}`, `~${signed(spolEst)}`);
    if (utrzymEst !== null) gridDetailRow(g2, /*q'*/`→ ${t('k08d-wealth-koszt-utrzymania-w')}`, `~${signed(utrzymEst)}`);
    if (spolEst !== null && utrzymEst !== null) {
      const net = spolEst - utrzymEst;
      gridDetailRow(g2, t('k08d-wealth-saldo-puli'), `${signed(net)} (${net >= 0 ? t('k08d-wealth-rosnie') : t('k08d-wealth-maleje')})`);
    }
  } else {
    gridDetailRow(g2, t('k08d-wealth-pieniadz-miasta'), /*q'*/`— ${t('k08d-wealth-brak-podgladu-tury')}`);
  }

  appendDetailSection(card, t('k08d-wealth-mechanika'));
  const g3 = appendDetailGrid(card);
  gridDetailRow(g3, t('k08d-wealth-awans'), `${t('k08d-wealth-pula-prog-w-1', { zachowaniePoAwan: String(Math.round(p.zachowaniePoAwansie * 100)) })}`);
  gridDetailRow(g3, t('k08d-wealth-spadek'), t('k08d-wealth-gdy-pula-spadnie-ponizej'));
  gridDetailRow(g3, t('k08d-wealth-rownowaga-w'), `${Math.round(p.utrzymanieBaza * 100)}${t('k08d-wealth-utrzymanieprzyca-pieniedzy-w0', { utrzymaniePrzyCa: String(Math.round(p.utrzymaniePrzyCap * 100)) })}`);
  gridDetailRow(g3, t('k08d-wealth-szczescie'), `${t('k08d-wealth-w-0-karazero-dalej', { karaZero: String(p.karaZero), zadowolenieMax: String(p.zadowolenieMax), zadowolenieMax2: String(p.zadowolenieMax), cap: String(cap) })}`);

  appendDetailAlgo(card, t('k08d-wealth-kolejnosc-ticku-zamoznosci'), [
    `${t('k08d-wealth-wejscie-strumien-z-daninalblge', { daninaLblGen: String(daninaLblGen), HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
    t('k08d-wealth-koszt-utrzymania-rownowaga-w'),
    `${t('k08d-wealth-pula-wplyw-z-daninalblgen', { daninaLblGen: String(daninaLblGen) })} < ${t('k08d-wealth-0-pula-0-i')}`,
    /*q'*/`${t('k08d-wealth-dopoki-pula-prog-awansu')} < ${t('k08d-wealth-cap-w-1-pula')}`,
    t('k08d-wealth-mnoznik-skarbca-rosnie-z'),
  ]);

  appendDetailAlgo(card, t('k08d-wealth-skad-bierze-sie-wplyw'), [
    `${daninaLbl} ${t('k08d-wealth-brutto-z-pol-i')}`,
    t('k08d-wealth-dochod-tras-z-premia'),
    `${t('k08d-wealth-podzial-daninalblgen-handel-za', { daninaLblGen: String(daninaLblGen), HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
    `${t('k08d-wealth-wiecej-na-skarb-mniej', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
    `${t('k08d-wealth-wiecej-na-handel-zamoznosc', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
  ]);

  const note = el('div', 'dc-note');
  note.textContent =
    `${t('k08d-wealth-trade-off-wiecej-na', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })} ` +
    `${t('k08d-wealth-wiecej-na-skarb-gotowka')}`;
  card.appendChild(note);
  return card;
}
// pin-end
