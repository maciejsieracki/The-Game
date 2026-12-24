/**
 * K03 (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K03-Q1, runda 3): karty szczegolow i bloki miasta (pin edb8fb56
 * `gra/src/ui/cityPanel.ts`) przeniesione 1:1 DOM/tekst. Wszystkie wartosci regul przychodza jako argumenty
 * (z `CityPanelDto.panelInputs` przez adaptery `k03-model.ts`) — modul NIE liczy regul gry (P5.13).
 * Numer linii pinu przy kazdej funkcji. Porownanie z pinem: tools/dom-harness/run-k03-units.mjs.
 */
import { el, appendDetailSection, appendDetailAlgo, gridDetailRow, setNoteHtml } from './k01b-dom';
import { appendDetailGrid, appendDetailFormula } from './k03-detail';
import { cpInlineIcons, cityPanelChipIconWrap, tury, fmtDecPl, resourceBrandIconHtml, HANDEL_ZAMOZNOSC_LABEL, HANDEL_KORUPCJA_PCT_PLACEHOLDER, type PodzialHandluSplit } from './k01a-fundament';
import { estimateHandelChips } from './k01b-f';
import { reorderRecruitQueueItem, type CityView } from './k01b-t';
import { getProd, setProd } from './k03-model';
// REPIN UI-3-E: web 9b019a7d8 karty Wzrost / Rekruci formatują przez formatManpowerCompact (R-WEB-MANPOWER-ABBREV-PANELS-Q1).
import { formatManpowerCompact } from './k-ui3e-web';
import { t as tx } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay

/** Pin :10845 — wejscia karty handlu (wszystkie bramki/liczby z silnika, K03-Z10). */
export interface HandelDetailInputK {
  daninaLbl: string;
  daninaLblGen: string;
  daninaLblAcc: string;
  split: PodzialHandluSplit;
  korupcja: { wspolczynnikDystansu: number; wspolczynnikMiast: number; cap: number } | null;
  maTargowisko: boolean;
  maBiblioteka: boolean;
  maMennicaBudynek: boolean;
  mennicaAktywna: boolean;
  mennicaSpiZBrakuZlota: boolean;
  mennicaMnoznikTxt: string;
  aktywneTrasyCount: number;
  premiaTrasHandlowych: number;
}

/** Pin :7320 `techPrereqChain` — lancuch wymagan (poprzednicy przed technologia, bez duplikatow). `getTechDef`/`parsePrerequisites` pina -> `prereqs` (K03-Z10). */
export function techPrereqChainK(techName: string, prereqs: Readonly<Record<string, readonly string[]>>): string[] {
  const chain: string[] = [];
  const seen = new Set<string>();
  function visit(name: string): void {
    const trimmed = name.trim();
    if (!trimmed || trimmed === '—' || trimmed === '-' || seen.has(trimmed)) return;
    seen.add(trimmed);
    for (const p of prereqs[trimmed] ?? []) visit(p);
    chain.push(trimmed);
  }
  visit(techName);
  return chain;
}

/** Pin `game/manpower.ts:837` `formatPopulationAbs` (przez `formatManpower` :849) — klasa F, kopia 1:1. */
export function formatManpowerK(n: number): string {
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return (m >= 10 ? Math.round(m) : Math.round(m * 10) / 10) + /*q'*/` ${tx('kcs-mln')}`;
  }
  if (n >= 1_000) {
    const t = n / 1_000;
    return (t >= 100 ? Math.round(t) : Math.round(t * 10) / 10) + /*q'*/` ${tx('kcs-tys')}`;
  }
  return String(n);
}

/** Pin :1598-1635 `buildGrowthProgressTooltipCard`. `osob`/`gainSlots` z silnika (K03-Z10 `growthTooltip`). */
export function buildGrowthProgressTooltipCardK(
  view: Pick<CityView, 'wzrostUlamkowy'>,
  input: { osobNaObywatela: number; gainSlots: number; fed: boolean },
): HTMLDivElement {
  const frac = view.wzrostUlamkowy;
  const osobNaObywatela = input.osobNaObywatela;
  const gainSlots = input.gainSlots;
  const fed = input.fed;
  const fracPeople = Math.round(frac * osobNaObywatela);
  const gainPeople = Math.round(gainSlots * osobNaObywatela);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${tx('kcs-wzrost-ludnosci-szczegoly')}</span>`));
  const g = appendDetailGrid(card);
  gridDetailRow(g, tx('kcs-postep-sloty'), `${fmtDecPl(frac)} ${tx('kcs-1-obywatela')}`);
  gridDetailRow(
    g,
    tx('kcs-skala-absolutna'),
    `${tx('kcs-fracpeople-osobnaobywatela-os', { fracPeople: String(formatManpowerCompact(fracPeople)), osobNaObywatela: String(formatManpowerCompact(osobNaObywatela)) })}`,
  );
  if (gainSlots > 0) {
    gridDetailRow(
      g,
      tx('kcs-tempo'),
      `${tx('kcs-gainslots-obywatela-t-gainpeop', { gainSlots: String(fmtDecPl(gainSlots)), gainPeople: String(formatManpowerCompact(gainPeople)) })}`,
    );
  }
  const note = el('div', 'dc-note');
  note.textContent = fed
    ? tx('kcs-ulamek-ponizej-1-zostaje')
    : tx('kcs-brak-wzrostu-przy-glodzie');
  card.appendChild(note);
  return card;
}

/** Pin :3582-3616 `buildZdrowieDetailCard`. */
export function buildZdrowieDetailCardK(
  total: number,
  lines: readonly { label: string; value: number }[],
  posSum: number,
  negSum: number,
): HTMLDivElement {
  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${tx('kcs-zdrowie-szczegoly')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    tx('kcs-suma-bonusow-i-kar');
  card.appendChild(intro);
  appendDetailSection(card, tx('kcs-podsumowanie'));
  const g = appendDetailGrid(card);
  gridDetailRow(g, tx('kcs-plusy'), `${posSum >= 0 ? '+' + posSum : posSum}`);
  gridDetailRow(g, tx('kcs-minusy'), String(negSum));
  gridDetailRow(g, tx('kcs-razem'), `${total >= 0 ? '+' + total : total}`);
  if (lines.length > 0) {
    appendDetailSection(card, tx('kcs-skladniki'));
    const g2 = appendDetailGrid(card);
    for (const l of lines) {
      gridDetailRow(g2, l.label, `${l.value >= 0 ? '+' : ''}${l.value}`);
    }
  } else {
    appendDetailSection(card, tx('kcs-skladniki'));
    card.appendChild(el('div', 'dc-note', tx('kcs-brak-modyfikatorow-zdrowotnych')));
  }
  appendDetailAlgo(card, tx('kcs-wplyw-na-rozgrywke'), [
    tx('kcs-zdrowie-dodaje-do-wzrost'),
    tx('kcs-wyzsze-zdrowie-szybszy-wzrost'),
    tx('kcs-czesc-skladnikow-pochodzi-z'),
  ]);
  return card;
}

/** Pin :3718-3754 `buildSurowceDetailCard`. */
export function buildSurowceDetailCardK(potential: readonly string[], active: readonly string[], legacy: boolean): HTMLDivElement {
  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${tx('kcs-surowce-szczegoly')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent = legacy
    ? tx('kcs-surowce-w-zasiegu-tego')
    : tx('kcs-potencjal-szare-zloze-widoczne');
  card.appendChild(intro);
  if (active.length > 0) {
    appendDetailSection(card, legacy ? tx('kcs-lista') : tx('kcs-dostep-aktywny'));
    const g = appendDetailGrid(card);
    for (const n of active) {
      gridDetailRow(g, resourceBrandIconHtml(n), n);
    }
  }
  if (!legacy && potential.length > 0) {
    appendDetailSection(card, tx('kcs-potencjal-zloze'));
    const g2 = appendDetailGrid(card);
    for (const n of potential) gridDetailRow(g2, resourceBrandIconHtml(n), n);
  }
  appendDetailAlgo(card, tx('kcs-mechanika'), legacy
    ? [
      tx('kcs-lista-pokazuje-surowce-widoczn'),
      tx('kcs-budowa-wymagajaca-surowcow-lic'),
    ]
    : [
      tx('kcs-zloze-w-zasiegu-tego'),
      tx('kcs-koszt-surowcowy-budynku-koszt'),
      tx('kcs-wyjatki-lokalne-port-wybrzeze'),
    ]);
  return card;
}

/** Pin :3814-3834 `appendCompositionBlock`. */
export function appendCompositionBlockK(
  parent: HTMLElement,
  title: string,
  lines: readonly { label: string; pct: number; note?: string }[],
  footnote?: string,
): void {
  if (!lines.length) return;
  appendDetailSection(parent, title);
  const g = appendDetailGrid(parent);
  for (const row of lines) {
    const val = row.note ? `${row.pct}% · ${row.note}` : `${row.pct}%`;
    gridDetailRow(g, row.label, val);
  }
  if (footnote) {
    const note = el('div', 'dc-note');
    note.style.fontStyle = 'normal';
    note.textContent = footnote;
    parent.appendChild(note);
  }
}

/** Opcje zamoznosci (pin :4247 / :4307). */
export interface WealthCompactOptsK {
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
}

/** Pin :4307-4350 `buildWealthCompactTooltipCard`. */
export function buildWealthCompactTooltipCardK(opts: WealthCompactOptsK): HTMLDivElement {
  const nextW = opts.poziom + 1;
  const mnozTxt = opts.mnoz.toFixed(2).replace('.', ',');

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${tx('kcs-zamoznosc-szczegoly')}</span>`));
  const g = appendDetailGrid(card);
  gridDetailRow(g, tx('kcs-poziom-w'), opts.atCap
    ? `${tx('kcs-w-poziom-maksimum-w', { poziom: String(opts.poziom), epoch: String(opts.epoch), cap: String(opts.cap) })}`
    : `${tx('kcs-w-poziom-limit-w', { poziom: String(opts.poziom), cap: String(opts.cap), epoch: String(opts.epoch) })}`);
  gridDetailRow(g, tx('kcs-pula'), opts.atCap
    ? tx('kcs-pelna-brak-kolejnego-poziomu')
    : `${Math.round(opts.pula)} ${tx('kcs-prog-do-w', { prog: String(Math.round(opts.prog)) })}${nextW}`);
  gridDetailRow(g, tx('kcs-mnoznik-skarbca'), `×${mnozTxt}${opts.poziom <= 1 ? /*q'*/` ${tx('kcs-w1-bez-bonusu')}` : ''}`);
  gridDetailRow(g, tx('kcs-szczescie'), `${opts.szBonus >= 0 ? '+' : ''}${Math.round(opts.szBonus)} ${tx('kcs-co-10-poziomow-w')}`);

  const note = el('div', 'dc-note');
  if (opts.atCap) {
    note.textContent = `${tx('kcs-osiagnieto-najwyzsza-zamoznosc', { poziom: String(opts.poziom), epoch: String(opts.epoch) })}`;
  } else if (opts.zamIn <= 0) {
    note.textContent =
      `${tx('kcs-brak-wplywu-do-puli', { daninaLblGen: String(opts.daninaLblGen), nextW: String(nextW) })}`;
  } else if (opts.etaW != null) {
    note.textContent =
      `${tx('kcs-postep-do-w-nextw', { nextW: String(nextW), zamIn: String(opts.zamIn), daninaLblGen: String(opts.daninaLblGen) })} ` +
      tx('kcs-nadwyzka-puli-zostaje-po');
  } else {
    note.textContent = `${tx('kcs-cel-w-nextw-potrzeba', { nextW: String(nextW), prog: String(Math.round(opts.prog)) })}`;
  }
  card.appendChild(note);
  return card;
}

/**
 * Pin :4247-4304 `appendWealthCompactStrip`. `attachHover` = wstrzyknięte `attachHoverDetail` (pin :hoverDetailDock),
 * zeby harness mogl porownac wywolanie bez zaleznosci od docka.
 */
export function appendWealthCompactStripK(
  mount: HTMLElement,
  opts: WealthCompactOptsK & { pct: number; etaW: number | null },
  attachHover: (wrap: HTMLElement, build: () => HTMLElement, delay: number, side: 'left' | 'right') => void,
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
  szStat.setAttribute('aria-label', `${tx('kcs-szczescie-z-zamoznosci')} ${opts.szBonus >= 0 ? '+' : ''}${Math.round(opts.szBonus)}`);
  badges.appendChild(szStat);
  wrap.appendChild(badges);

  const track = el('div', 'food-grow-track wealth-compact-bar');
  const barLabel = opts.atCap ? `${tx('kcs-w-poziom-max', { poziom: String(opts.poziom) })}` : `${Math.round(opts.pula)} / ${Math.round(opts.prog)}`;
  track.innerHTML =
    `<div class="food-grow-fill" style="width:${opts.pct}%"></div>` +
    `<span class="fbtxt">${barLabel}</span>`;
  wrap.appendChild(track);

  if (!opts.atCap && opts.etaW != null) {
    const eta = el('div', 'wealth-compact-eta ok');
    eta.textContent = `${tx('kcs-kolejny-w-nextw-za', { nextW: String(nextW), etaW: String(opts.etaW), etaW2: String(tury(opts.etaW)) })}`;
    wrap.appendChild(eta);
  }

  mount.appendChild(wrap);
  attachHover(wrap, () => buildWealthCompactTooltipCardK(opts), 220, 'left');
}

/** Pin :5652-5682 `buildTopBarRekruciDetailCard` (parametr `city` pina nieuzywany — usuniety, K03 API).
 * REPIN-UI-2-G r2: tekst algorytmu = web 86d510c66 :5723-5753 (modyfikator regeneracji z macierzy cywilizacji). */
export function buildTopBarRekruciDetailCardK(mp: {
  manpowerBiezacy: number; manpowerMax: number; regenPerTurn: number; kosztJednostki: number;
  werbMaxPrzyPelnejPuli: number; ludnoscAbsolutna: number; ludki: number; epoka: number;
}): HTMLDivElement {
  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>⚔ ${tx('kcs-rekruci-pobor-wojskowy')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    /*q'*/`${tx('kcs-pula-rekrutow-tego-miasta')} ` +
    /*q'*/`${tx('kcs-z-puli-calej-cywilizacji')} ` +
    tx('kcs-zwiadowca-0-kosztu-manpower');
  card.appendChild(intro);

  appendDetailSection(card, tx('kcs-stan-puli'));
  const g = appendDetailGrid(card);
  gridDetailRow(g, tx('kcs-biezaca-pula'), formatManpowerCompact(mp.manpowerBiezacy));
  gridDetailRow(g, tx('kcs-maksimum'), formatManpowerCompact(mp.manpowerMax));
  gridDetailRow(g, tx('kcs-odnowa'), `+${formatManpowerCompact(mp.regenPerTurn)}`);
  gridDetailRow(g, tx('kcs-koszt-1-jednostki'), formatManpowerCompact(mp.kosztJednostki));
  gridDetailRow(g, tx('kcs-werb-przy-pelnej-puli'), String(mp.werbMaxPrzyPelnejPuli));
  gridDetailRow(g, tx('kcs-ludnosc-abs'), formatManpowerCompact(mp.ludnoscAbsolutna));
  gridDetailRow(g, tx('kcs-obywatele'), `${mp.ludki} · ${tx('kcs-epoka')} ${mp.epoka}`);

  appendDetailAlgo(card, tx('kcs-skad-bierze-sie-pula'), [
    tx('kcs-max-10-ludnosci-absolutnej'),
    /*q'*/`${tx('kcs-regen-max-parametr-balansu')}" ${tx('kcs-wyzej-modyfikator-regeneracji')}`,
    tx('kcs-oblezenie-blokuje-odnowe-do'),
  ]);
  return card;
}

/** Pin :732-792 `bindRecruitQueueDragReorder`. Kolejka przez `getProd`/`setProd` (lokalny cache K03-Z7).
 * REPIN-UI-2-G r2: web 86d510c66 :775-835 — 3. parametr pinu `onMutated?` (odświeżenie widoku spoza panelu, ff6ac152c) wołany po `rerender()`. */
export function bindRecruitQueueDragReorderK(sc: HTMLElement, cityId: string, rerender: () => void, onMutated?: () => void): void {
  let dragFromIndex: number | null = null;

  const clearDropMarks = (): void => {
    sc.querySelectorAll('.qitem.is-drop-target').forEach(node => node.classList.remove('is-drop-target'));
    sc.querySelectorAll('.qitem.is-dragging').forEach(node => node.classList.remove('is-dragging'));
  };

  sc.querySelectorAll<HTMLElement>('.qitem[data-recruit-idx]').forEach(row => {
    row.setAttribute('draggable', 'true');

    row.addEventListener('dragstart', (e) => {
      if ((e.target as HTMLElement).closest('button')) {
        e.preventDefault();
        return;
      }
      const idx = Number(row.dataset.recruitIdx);
      if (!Number.isFinite(idx)) return;
      dragFromIndex = idx;
      row.classList.add('is-dragging');
      e.dataTransfer?.setData('text/plain', String(idx));
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.dropEffect = 'move';
      }
    });

    row.addEventListener('dragend', () => {
      dragFromIndex = null;
      clearDropMarks();
    });
  });

  sc.addEventListener('dragover', (e) => {
    if (dragFromIndex === null) return;
    e.preventDefault();
    const row = (e.target as HTMLElement).closest<HTMLElement>('.qitem[data-recruit-idx]');
    clearDropMarks();
    if (row) row.classList.add('is-drop-target');
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  });

  sc.addEventListener('drop', (e) => {
    e.preventDefault();
    if (dragFromIndex === null) return;
    const row = (e.target as HTMLElement).closest<HTMLElement>('.qitem[data-recruit-idx]');
    if (!row) {
      clearDropMarks();
      return;
    }
    const toIndex = Number(row.dataset.recruitIdx);
    if (!Number.isFinite(toIndex) || toIndex === dragFromIndex) {
      clearDropMarks();
      return;
    }
    setProd(cityId, reorderRecruitQueueItem(getProd(cityId), dragFromIndex, toIndex));
    dragFromIndex = null;
    clearDropMarks();
    rerender();
    onMutated?.();
  });
}

/** Pin :10845-11005 `buildHandelDetailCard` — wszystkie bramki i liczby z `HandelDetailInputK` (silnik).
 * REPIN-UI-2-G r2: teksty formuł/algorytmu = web 86d510c66 :11092-11246 (Targowisko → szlaki osobno, Mennica mnoży lokalny
 * podatek, Wealth omija szlaki). `mennicaMnoznikTxt` dalej z wejścia silnika (web: płaski `params.mennicaMnoznikPoWalucie` — P6). */
export function buildHandelDetailCardK(view: CityView | null, input: HandelDetailInputK): HTMLDivElement {
  const { daninaLbl, daninaLblGen, daninaLblAcc, split } = input;
  const { maTargowisko, maBiblioteka, maMennicaBudynek, mennicaAktywna, mennicaSpiZBrakuZlota, mennicaMnoznikTxt, aktywneTrasyCount, premiaTrasHandlowych } = input;
  const params = input.korupcja;
  const est = estimateHandelChips(view, split);

  const card = el('div', 'detail-card');
  const head = el('div', 'dc-h');
  head.innerHTML = `<span>${tx('kcs-podzial-daninalblgen-szczegoly', { daninaLblGen: String(daninaLblGen) })}</span>`;
  card.appendChild(head);

  const intro = el('div', 'dc-note');
  setNoteHtml(intro,
    `${daninaLbl} ${tx('kcs-z-pol-okolicy-to', { toLowerCase: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL).toLowerCase()) })}`,
  );
  card.appendChild(intro);

  const todo = el('div', 'dc-note');
  todo.style.cssText = 'font-style:normal;border-left:2px solid var(--gold);padding-left:0.45em;margin-top:0.35em;';
  todo.innerHTML =
    `<b class="gold">${tx('kcs-korupcja')}</b> ${tx('kcs-dzis-to-staly-procent')} <b>${HANDEL_KORUPCJA_PCT_PLACEHOLDER}%</b> ${daninaLblGen} ${tx('kcs-brutto')} ` +
    tx('kcs-w-przyszlej-aktualizacji-ma');
  card.appendChild(todo);

  if (mennicaSpiZBrakuZlota) {
    const mennicaWarn = el('div', 'dc-note');
    mennicaWarn.style.cssText = 'font-style:normal;border-left:2px solid #e08a8a;padding-left:0.45em;margin-top:0.35em;color:#f0c8c8;';
    mennicaWarn.textContent =
      /*q'*/`${tx('kcs-mennica-nieaktywna-brak-zlota')} ` +
      tx('kcs-uzupelnij-magazyn-zlotem-zeby');
    card.appendChild(mennicaWarn);
  }

  appendDetailSection(card, tx('kcs-korupcja-2'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, `${daninaLbl} ${tx('kcs-brutto-szac')}`, est.brutto ? `~${est.brutto}` : '—');
  gridDetailRow(g0, tx('kcs-strata-korupcji'), `${tx('kcs-korupcja-handel-korupcja-brutt', { korupcja: String(est.korupcja), HANDEL_KORUPCJA_: String(HANDEL_KORUPCJA_PCT_PLACEHOLDER) })}`);
  gridDetailRow(g0, `${daninaLbl} ${tx('kcs-netto')}`, est.netto ? `${tx('kcs-netto-split-suwakow', { netto: String(est.netto) })}` : '—');
  if (params) {
    gridDetailRow(g0, tx('kcs-planowane-zmiany'), `${tx('kcs-dystans-wspolczynnikdyst-miast', { wspolczynnikDyst: String(params.wspolczynnikDystansu), wspolczynnikMias: String(params.wspolczynnikMiast), cap: String(Math.round(params.cap * 100)) })}`);
  }
  gridDetailRow(
    g0,
    tx('kcs-premia-za-trasy-handlowe'),
    aktywneTrasyCount > 0
      ? `${tx('kcs-premiatrashandlo-handlu-aktywn', { premiaTrasHandlo: String(Math.round(premiaTrasHandlowych)), premiaTrasHandloNum: Math.round(premiaTrasHandlowych), aktywneTrasyCoun: String(aktywneTrasyCount) })}`
      : tx('kcs-brak-tras-z-budynkiem'),
  );

  appendDetailSection(card, tx('kcs-aktualny-podzial'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, tx('kcs-skarb'), `${split.procentPieniadz}%${est.skarb ? ` · ~+${est.skarb} ${tx('kcs-word-z')} ${daninaLblGen}` : ''}`);
  gridDetailRow(g1, tx('kcs-nauka'), `${split.procentNauka}%${est.nauka ? ` · ~+${est.nauka} ${tx('kcs-word-z')} ${daninaLblGen}` : ''}`);
  gridDetailRow(g1, valueLabel(HANDEL_ZAMOZNOSC_LABEL), `${split.procentLuksus}%${est.zam ? ` · ${tx('kcs-zam-pula', { zam: String(est.zam) })}` : /*q'*/` → ${tx('kcs-pula-2')}`}`);
  if (view) {
    gridDetailRow(g1, tx('kcs-uwaga'), `${tx('kcs-pieniadz-i-nauka-zawieraja', { daninaLblGen: String(daninaLblGen) })}`);
  }

  appendDetailFormula(card, `${tx('kcs-handelbrutto-daninalblgen-pol', { daninaLblGen: String(daninaLblGen) })}`
    + (aktywneTrasyCount > 0 ? /*q'*/` ${tx('kcs-premia-tras-handlowych-z')}` : ''));
  if (maTargowisko) appendDetailFormula(card, tx('kcs-targowisko-premia-procentowa-z'));
  appendDetailFormula(card, `${tx('kcs-stratakorupcji-handelbrutto-ha', { HANDEL_KORUPCJA_: String(HANDEL_KORUPCJA_PCT_PLACEHOLDER) })}`);
  appendDetailFormula(card, tx('kcs-handelnetto-handelbrutto-strat') + (
    mennicaAktywna
      ? ` ${tx('kcs-waluta-mennica-mennicamnoznikt', { mennicaMnoznikTx: String(mennicaMnoznikTxt) })}`
      : mennicaSpiZBrakuZlota
        ? /*q'*/` ${tx('kcs-1-mennica-spi-brak')}`
        : /*q'*/` ${tx('kcs-1-brak-waluty-lub')}`
  ));
  appendDetailFormula(card, tx('kcs-nauka-floor-handelnetto-nauka'));
  appendDetailFormula(card, tx('kcs-skarb-z-handlu-floor'));
  appendDetailFormula(card, `${valueLabel(HANDEL_ZAMOZNOSC_LABEL)} ${tx('kcs-floor-handelnetto-handel-zamoz', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`);

  appendDetailAlgo(card, `${tx('kcs-algorytm-podzialu-daninalblgen', { daninaLblGen: String(daninaLblGen) })}`, [
    `${tx('kcs-zbierz-daninalblacc-ze-wszystk', { daninaLblAcc: String(daninaLblAcc) })}`,
    maTargowisko ? tx('kcs-targowisko-zwieksza-dochod-ze') : tx('kcs-bez-targowiska-szlaki-nie'),
    aktywneTrasyCount > 0
      ? `${tx('kcs-trasy-handlowe-z-budynkiem', { premiaTrasHandlo: String(Math.round(premiaTrasHandlowych)), aktywneTrasyCoun: String(aktywneTrasyCount), aktywneTrasyCounNum: aktywneTrasyCount })}`
      : tx('kcs-bez-aktywnych-tras-handlowych'),
    `${tx('kcs-odejmij-korupcje-dzis-staly', { HANDEL_KORUPCJA_: String(HANDEL_KORUPCJA_PCT_PLACEHOLDER) })}; ${tx('kcs-docelowo-dystans-miasta-cap')}`,
    `${tx('kcs-jesli-bramka-mennica-waluta', { mennicaMnoznikTx: String(mennicaMnoznikTxt) })}`,
    `${tx('kcs-podziel-handelnetto-suwakami-s', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
    mennicaAktywna
      ? `${tx('kcs-mennica-waluta-mnoza-lokalny', { daninaLbl: String(daninaLbl), mennicaMnoznikTx: String(mennicaMnoznikTxt) })}`
      : mennicaSpiZBrakuZlota
        ? `${tx('kcs-mennica-zbudowana-i-waluta')}`
        : maMennicaBudynek
          ? tx('kcs-mennica-zbudowana-ale-bez')
          : `${tx('kcs-bez-mennicy-daninalbl-netto', { daninaLbl: String(daninaLbl) })}`,
    maBiblioteka ? `${tx('kcs-biblioteka-dodaje-bonusu-do', { daninaLblGen: String(daninaLblGen) })}` : `${tx('kcs-nauka-wylacznie-udzial-z', { daninaLblGen: String(daninaLblGen) })}`,
    `${valueLabel(HANDEL_ZAMOZNOSC_LABEL)} ${tx('kcs-nie-trafia-do-skarbca')}`,
    tx('kcs-wealth-mnozy-pieniadz-z'),
  ]);

  appendDetailAlgo(card, tx('kcs-suwak-ui-adjusthandelsplit'), [
    tx('kcs-zmieniasz-jeden-suwak-pozostal'),
    tx('kcs-kroki-co-10-handel'),
    `${tx('kcs-przesuniecie-na-handel-zamozno', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
    `${tx('kcs-przesuniecie-na-skarb-wiecej', { HANDEL_ZAMOZNOSC: String(valueLabel(HANDEL_ZAMOZNOSC_LABEL)) })}`,
  ]);

  appendDetailSection(card, tx('kcs-kontekst-kolumny'));
  const note = el('div', 'dc-note');
  note.style.fontStyle = 'normal';
  note.textContent =
    `${daninaLbl}${tx('kcs-zamoznosc-racje-wzrost-i')} ` +
    `${tx('kcs-podzial-daninalblgen-jest-per', { daninaLblGen: String(daninaLblGen) })}`;
  card.appendChild(note);
  return card;
}

/**
 * Jednostki pinu swiadomie USUNIETE z architektury v2 (ZALOZENIE K03-Z4, nie portowane):
 * - `configureCityPanel` (pin :612) — hook `cfg` znika; wejscia przychodza jako argument `CityPanelDto`.
 * - `gameData` (pin :626) — ladowanie danych gry po stronie panelu znika; dane (katalogi) z `staticCatalog`/DTO.
 * REPIN-UI-2-G r2: `line` = web 86d510c66 (:655, :669); pin edb8fb56 w nawiasie opisu.
 * REPIN UI-3-E: `line` = web 9b019a7d8 (:670, :684).
 */
export const K03_RETIRED: readonly { pin: string; line: number; powod: string }[] = [
  { pin: 'configureCityPanel', line: 670, powod: 'K03-Z4: hook cfg znika, wejscia z CityPanelDto (pin edb8fb56 :612)' },
  { pin: 'gameData', line: 684, powod: 'K03-Z4: brak lokalnego ladowania danych gry w panelu (pin edb8fb56 :626)' },
];
