/**
 * K08D-4a (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K08D-Q1, runda 4, partia `wealth-pasek`): pasek zamożności „W" i jego tooltip
 * z pinu `edb8fb56` (`gra/src/ui/cityPanel.ts`) — `appendWealthCompactStrip` (:4247-4304) i `buildWealthCompactTooltipCard`
 * (:4307-4350). Czysto prezentacyjne: wszystkie liczby wchodzą w `opts` (liczy je karta/renderer z delegatów K08D).
 *
 * PLIK GENEROWANY przez `tools/dom-harness/gen-k08d-port.mjs --batch wealth-pasek` (bloki = pin, `k08d-subs.mjs`).
 * Edycja ręczna bloku `// pin edb8fb56 …` … `// pin-end` = FAIL bramki `verify-k08d-copies.mjs`.
 */

import { el, gridDetailRow } from './k01b-dom';
import { appendDetailGrid } from './k03-detail';
import { cityPanelChipIconWrap, tury } from './k01a-fundament';
import { attachHoverDetail } from '../hoverDetailDock';
import { t } from '../../i18n'; // i18n-overlay

// ─── Jednostki K08D, partia k08d-wealth-pasek.ts (kopie pinu wygenerowane; markery = bramka verify-k08d-copies.mjs) ─────────────

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:4340-4397
export function appendWealthCompactStrip(
  mount: HTMLElement,
  opts: {
    poziom: number;
    atCap: boolean;
    cap: number;
    epoch: number;
    mnoz: number;
    szBonus: number;
    pula: number;
    prog: number;
    pct: number;
    etaW: number | null;
    zamIn: number;
    daninaLblGen: string;
  },
): void {
  const wrap = el('div', 'wealth-compact-wrap');
  const badges = el('div', 'wealth-compact-badges');
  const mkStat = (html: string, cls: string) => {
    const s = el('span', `wealth-compact-stat ${cls}`.trim());
    s.innerHTML = html;
    return s;
  };
  const nextW = opts.poziom + 1;
  const mnozTxt = opts.mnoz.toFixed(2).replace('.', ',');

  badges.appendChild(mkStat(`<b>W${opts.poziom}</b>`, 'wealth-w'));
  badges.appendChild(mkStat(
    `${cityPanelChipIconWrap('res-treasury', 14)}<b>×${mnozTxt}</b>`,
    'wealth-mnoz',
  ));
  const szStat = mkStat(cityPanelChipIconWrap('chip-happiness', 14), 'wealth-happy');
  szStat.setAttribute('aria-label', `${t('k08d-wealth-pasek-szczescie-z-zamoznosci')} ${opts.szBonus >= 0 ? '+' : ''}${Math.round(opts.szBonus)}`);
  badges.appendChild(szStat);
  wrap.appendChild(badges);

  const track = el('div', 'food-grow-track wealth-compact-bar');
  const barLabel = opts.atCap ? `${t('k08d-wealth-pasek-w-poziom-max', { poziom: String(opts.poziom) })}` : `${Math.round(opts.pula)} / ${Math.round(opts.prog)}`;
  track.innerHTML =
    `<div class="food-grow-fill" style="width:${opts.pct}%"></div>` +
    `<span class="fbtxt">${barLabel}</span>`;
  wrap.appendChild(track);

  if (!opts.atCap && opts.etaW != null) {
    const eta = el('div', 'wealth-compact-eta ok');
    eta.textContent = `${t('k08d-wealth-pasek-kolejny-w-nextw-za', { nextW: String(nextW), etaW: String(opts.etaW), etaW2: String(tury(opts.etaW)) })}`;
    wrap.appendChild(eta);
  }

  mount.appendChild(wrap);
  attachHoverDetail(
    wrap,
    () => buildWealthCompactTooltipCard(opts),
    220,
    'left',
  );
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:4400-4443
export function buildWealthCompactTooltipCard(opts: {
  poziom: number;
  atCap: boolean;
  cap: number;
  epoch: number;
  mnoz: number;
  szBonus: number;
  pula: number;
  prog: number;
  etaW: number | null;
  zamIn: number;
  daninaLblGen: string;
}): HTMLDivElement {
  const nextW = opts.poziom + 1;
  const mnozTxt = opts.mnoz.toFixed(2).replace('.', ',');

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${t('k08d-wealth-pasek-zamoznosc-szczegoly')}</span>`));
  const g = appendDetailGrid(card);
  gridDetailRow(g, t('k08d-wealth-pasek-poziom-w'), opts.atCap
    ? `${t('k08d-wealth-pasek-w-poziom-maksimum-w', { poziom: String(opts.poziom), epoch: String(opts.epoch), cap: String(opts.cap) })}`
    : `${t('k08d-wealth-pasek-w-poziom-limit-w', { poziom: String(opts.poziom), cap: String(opts.cap), epoch: String(opts.epoch) })}`);
  gridDetailRow(g, t('k08d-wealth-pasek-pula'), opts.atCap
    ? t('k08d-wealth-pasek-pelna-brak-kolejnego-poziomu')
    : `${Math.round(opts.pula)} ${t('k08d-wealth-pasek-prog-do-w', { prog: String(Math.round(opts.prog)) })}${nextW}`);
  gridDetailRow(g, t('k08d-wealth-pasek-mnoznik-skarbca'), `×${mnozTxt}${opts.poziom <= 1 ? /*q'*/` ${t('k08d-wealth-pasek-w1-bez-bonusu')}` : ''}`);
  gridDetailRow(g, t('k08d-wealth-pasek-szczescie'), `${opts.szBonus >= 0 ? '+' : ''}${Math.round(opts.szBonus)} ${t('k08d-wealth-pasek-co-10-poziomow-w')}`);

  const note = el('div', 'dc-note');
  if (opts.atCap) {
    note.textContent = `${t('k08d-wealth-pasek-osiagnieto-najwyzsza-zamoznosc', { poziom: String(opts.poziom), epoch: String(opts.epoch) })}`;
  } else if (opts.zamIn <= 0) {
    note.textContent =
      `${t('k08d-wealth-pasek-brak-wplywu-do-puli', { daninaLblGen: String(opts.daninaLblGen), nextW: String(nextW) })}`;
  } else if (opts.etaW != null) {
    note.textContent =
      `${t('k08d-wealth-pasek-postep-do-w-nextw', { nextW: String(nextW), zamIn: String(opts.zamIn), daninaLblGen: String(opts.daninaLblGen) })} ` +
      t('k08d-wealth-pasek-nadwyzka-puli-zostaje-po');
  } else {
    note.textContent = `${t('k08d-wealth-pasek-cel-w-nextw-potrzeba', { nextW: String(nextW), prog: String(Math.round(opts.prog)) })}`;
  }
  card.appendChild(note);
  return card;
}
// pin-end
