/**
 * K08E-2b (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K08E-Q1, runda 1, partia `karty-b`): karty szczegółów górnego paska
 * z pinu `edb8fb56` (`gra/src/ui/cityPanel.ts`) — `buildTopBarNaukaDetailCard` (:5904-5947),
 * `buildTopBarKulturaDetailCard` (:5949-5990), `buildPorzadekDetailCard` (:3427-3549).
 *
 * PLIK GENEROWANY przez `tools/dom-harness/gen-k08e-port.mjs --batch karty-b` (bloki = pin, `k08e-subs.mjs`).
 * Edycja ręczna bloku `// pin edb8fb56 …` … `// pin-end` = FAIL bramki `verify-k08e-copies.mjs`.
 */

import { el, appendDetailSection, appendDetailAlgo, gridDetailRow, setNoteHtml } from './k01b-dom';
import { appendDetailFormula, appendDetailGrid } from './k03-detail';
import {
  cityPanelChipIcon, cpInlineIcons, fmtDecPl, HANDEL_ZAMOZNOSC_LABEL, loafIconHtml, pluralTur, signed, tury, type EmpireHudSnap,
} from './k01a-fundament';
import { estimateHandelChips } from './k01b-f';
import { szLinesDoWyswietlenia, type CityView } from './k01b-t';
import { appendSectionTitleWithDetails } from './k08b-title';
import { cfg, daninaLabelForCity, readPodzialHandlu, type City, type GameData } from './k05b-host';
import { gameData } from './k05a-fundament';
import type { OrderStateK08e as OrderState } from './k05b-host';
import { cityHasBibliotekaLine } from './k08d-deps';
import { porBandLabel, porPctBand } from './k08e-deps';
import { t } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay

// ─── Jednostki K08E, partia k08e-karty-b.ts (kopie pinu wygenerowane; markery = bramka verify-k08d-copies.mjs) ─────────────

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:6004-6047
export function buildTopBarNaukaDetailCard(
  city: City,
  view: CityView,
  empire: EmpireHudSnap,
  data: GameData | null,
): HTMLDivElement {
  const isBank = empire.nauka != null;
  const mainVal = Math.round(isBank ? empire.nauka! : (empire.naukaRate ?? view.nauka));
  const cityNauka = Math.round(view.nauka);
  const split = readPodzialHandlu(city, data);
  const est = estimateHandelChips(view, split);
  const built = cfg.getBuiltBuildingIds?.(city.id) ?? [];
  const maBiblioteka = cityHasBibliotekaLine(built);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${t('k08e-karty-b-nauka-co-to-znaczy')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent = isBank
    ? t('k08e-karty-b-bank-nauki-to-zebrane')
    : t('k08e-karty-b-duza-liczba-to-suma');
  card.appendChild(intro);

  appendDetailSection(card, t('k08e-karty-b-co-widzisz-na-pasku'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, t('k08e-karty-b-duza-liczba-bank-nauki'), isBank
    ? `${mainVal} — ${t('k08e-karty-b-bank-nauki-zebrane-punkty')}`
    : `${mainVal} — ${t('k08e-karty-b-produkcja-nauki-imperium')}`);
  gridDetailRow(g0, t('k08e-karty-b-dopisek-x'), `${signed(cityNauka)} — ${t('k08e-karty-b-ten-grod')}`);

  appendDetailSection(card, t('k08e-karty-b-skad-bierze-sie-nauka'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k08e-karty-b-pola-i-budynki'), maBiblioteka ? t('k08e-karty-b-biblioteka-pola-z-nauka') : t('k08e-karty-b-glownie-pola-z-nauka'));
  gridDetailRow(g1, t('k08e-karty-b-udzial-handlu'), `${split.procentNauka}${t('k08e-karty-b-handlu-netto-nauka')}`);
  if (est.nauka) gridDetailRow(g1, /*q'*/`→ ${t('k08e-karty-b-z-handlu-szac')}`, `~+${est.nauka}`);

  appendDetailFormula(card, t('k08e-karty-b-nauka-plony-budynki-handlu'));
  appendDetailAlgo(card, t('k08e-karty-b-gdzie-zarzadzac'), [
    t('k08e-karty-b-panel-badan-mapa-wydajesz'),
    t('k08e-karty-b-podzial-handlu-wiecej-na'),
    t('k08e-karty-b-buduj-biblioteke-przypisuj-na'),
  ]);
  return card;
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:6049-6090
export function buildTopBarKulturaDetailCard(
  city: City,
  view: CityView,
  empire: EmpireHudSnap,
): HTMLDivElement {
  const empRate = Math.round(empire.kulturaRate ?? view.kultura);
  const cityKult = Math.round(view.kultura);
  const cultState = cfg.getCultureState?.(city.id);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>🎭 ${t('k08e-karty-b-kultura-co-to-znaczy')}</span>`));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    t('k08e-karty-b-kultura-poszerza-granice-miast');
  card.appendChild(intro);

  appendDetailSection(card, t('k08e-karty-b-co-widzisz-na-pasku'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, /*q'*/`${t('k08e-karty-b-duza-liczba')} 🎭`, `${empRate} — ${t('k08e-karty-b-suma-kultury-imperium')}`);
  gridDetailRow(g0, t('k08e-karty-b-dopisek-x'), `${signed(cityKult)} — ${t('k08e-karty-b-ten-grod')}`);

  if (cultState) {
    appendDetailSection(card, t('k08e-karty-b-stan-miasta-silnik'));
    const g1 = appendDetailGrid(card);
    gridDetailRow(g1, t('k08e-karty-b-suma-kultury'), String(cultState.kulturaSuma));
    gridDetailRow(g1, t('k08e-karty-b-przyrost'), `+${cultState.przyrost}`);
    gridDetailRow(g1, t('k08e-karty-b-granice'), `${t('k08e-karty-b-borderradius-pierscieni-wokol', { borderRadius: String(cultState.borderRadius), borderRadiusNum: Number(cultState.borderRadius) })}`);
  } else {
    appendDetailSection(card, t('k08e-karty-b-skad-bierze-sie-kultura'));
    const g1 = appendDetailGrid(card);
    gridDetailRow(g1, t('k08e-karty-b-plony-budynki'), t('k08e-karty-b-teatr-swiatynia-cuda-patrz'));
    gridDetailRow(g1, t('k08e-karty-b-efekt'), t('k08e-karty-b-wiecej-kultury-dalsze-granice'));
  }

  appendDetailAlgo(card, t('k08e-karty-b-gdzie-zarzadzac'), [
    t('k08e-karty-b-prawa-kolumna-kultura-i'),
    t('k08e-karty-b-mapa-okolicy-fioletowe-piersci'),
    t('k08e-karty-b-budynki-kulturalne-w-lewej'),
  ]);
  return card;
}
// pin-end

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:3520-3642
export function buildPorzadekDetailCard(city: City, state: OrderState): HTMLDivElement {
  const por = state.porPct ?? 0;
  const sz = state.szPct ?? 0;
  const praw = state.prawPct ?? 0;
  const band = porPctBand(por);
  const bandName = state.bandLabel ?? porBandLabel(band);
  const podzial = readPodzialHandlu(city, gameData() as GameData | null);
  const gCount = cfg.getUnitsAt?.(city.q, city.r)?.length ?? 0;

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', /*q'*/`<span>${t('k08e-karty-b-porzadek-szczegoly')}</span>`));

  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    /*q'*/`${t('k08e-karty-b-miasto-ma-trzy-warstwy')} ` +
    t('k08e-karty-b-i-porzadek-lacznie-jedna');
  card.appendChild(intro);

  appendDetailSection(card, t('k08e-karty-b-stan-tego-miasta'));
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, t('k08e-karty-b-porzadek-lacznie'), `${Math.round(por)}% — ${bandName}`);
  gridDetailRow(
    g0, t('k08e-karty-b-szczescie'),
    state.szMax != null
      ? `${Math.round(sz)}${t('k08e-karty-b-szczescie-szmax-pkt', { szczescie: String(Math.round(state.szczescie)), szMax: String(Math.round(state.szMax)) })}`
      : `${Math.round(sz)}%`,
  );
  // UWAGA nazewnicza (evaluator R1, zarzut 1): `state.porzadek` to LEGACY pole niosące netto
  // pkt PRAWA (`orderPanel.ts:18`), NIE to samo co `por`/`state.porPct` ("Porządek łącznie")
  // użyty wyżej w tej samej funkcji — nie mylić przy przyszłej edycji.
  gridDetailRow(
    g0, t('k08e-karty-b-prawo'),
    state.prawMax != null
      ? `${Math.round(praw)}${t('k08e-karty-b-porzadek-prawmax-pkt', { porzadek: String(Math.round(state.porzadek)), prawMax: String(Math.round(state.prawMax)) })}`
      : `${Math.round(praw)}%`,
  );
  if (state.revoltWarning && state.revoltGraceRemaining != null) {
    gridDetailRow(g0, t('k08e-karty-b-alert-buntu'), `${state.revoltGraceRemaining} ${t('k08e-karty-b-tur-y-na-reakcje')}`);
  }
  if (state.rebelState) {
    gridDetailRow(g0, t('k08e-karty-b-rebelia'), t('k08e-karty-b-miasto-pod-kontrola-rebelianto'));
  }

  appendDetailSection(card, `${t('k08e-karty-b-co-znaczy-bandname', { bandName: String(bandName) })}`);
  const bandNote = el('div', 'dc-note');
  bandNote.style.fontStyle = 'normal';
  const bandExplain: Record<string, string> = {
    lad: t('k08e-karty-b-90-porzadku-bonus-do'),
    spokoj: t('k08e-karty-b-70-89-normalna-gra'),
    napiecie: t('k08e-karty-b-50-69-lekkie-napiecie'),
    niepokoj: t('k08e-karty-b-30-49-wyrazne-kary'),
    bunt: t('k08e-karty-b-10-29-migracja-ludnosci'),
    bunt_skrajny: /*q'*/`<${t('k08e-karty-b-10-alert-krytyczny-2')}`,
  };
  bandNote.textContent = bandExplain[band] ?? t('k08e-karty-b-patrz-tabela-progow-ponizej');
  card.appendChild(bandNote);

  if (state.szLines && state.szLines.length > 0) {
    appendDetailSection(card, t('k08e-karty-b-skladniki-szczescia'));
    const gs = appendDetailGrid(card);
    // zarzut 6: to samo zaokrąglenie prezentacyjne co w karcie Religii i w bloku Szczęścia
    for (const l of szLinesDoWyswietlenia(state.szLines) ?? []) {
      gridDetailRow(gs, l.label, `${l.value >= 0 ? '+' : ''}${l.value}`);
    }
  }

  if (state.prawLines && state.prawLines.length > 0) {
    appendDetailSection(card, t('k08e-karty-b-skladniki-prawa'));
    const gp = appendDetailGrid(card);
    for (const l of state.prawLines) {
      gridDetailRow(gp, l.label, `${l.value >= 0 ? '+' : ''}${l.value}`);
    }
  }

  appendDetailSection(card, t('k08e-karty-b-zaleznosci-jak-to-sie'));
  appendDetailFormula(card, t('k08e-karty-b-porpct-waga-sz-szpct'));
  const daninaLbl = valueLabel(daninaLabelForCity(city));
  appendDetailAlgo(card, t('k08e-karty-b-lancuch-przyczynowy'), [
    `${t('k08e-karty-b-suwak-zamoznosc-tolowercase-wy', { toLowerCase: String(daninaLbl.toLowerCase()) })}`,
    t('k08e-karty-b-budynki-teatr-laznia-swiatynia'),
    t('k08e-karty-b-zamoznosc-w-poziom-bonus'),
    t('k08e-karty-b-garnizon-w-miescie-glownie'),
    t('k08e-karty-b-dom-starszyzny-dwor-zarzadcy'),
    t('k08e-karty-b-duze-miasto-bez-garnizonu'),
    t('k08e-karty-b-porpct-spada-kary-na'),
    t('k08e-karty-b-sz-i-prawo-sa'),
  ]);

  appendDetailSection(card, t('k08e-karty-b-progi-porpct-efekty-gameplay'));
  const gt = appendDetailGrid(card);
  gridDetailRow(gt, t('k08e-karty-b-90-lad'), `${t('k08e-karty-b-bonus-praca-1-10', { toLowerCase: String(daninaLbl.toLowerCase()) })}`);
  gridDetailRow(gt, t('k08e-karty-b-70-89-spokoj'), t('k08e-karty-b-brak-kar'));
  gridDetailRow(gt, t('k08e-karty-b-50-69-napiecie'), t('k08e-karty-b-praca-0-95'));
  gridDetailRow(gt, t('k08e-karty-b-30-49-niepokoj'), t('k08e-karty-b-kary-0-85-plony'));
  gridDetailRow(gt, t('k08e-karty-b-10-29-bunt'), t('k08e-karty-b-kary-migracja-5'));
  gridDetailRow(gt, /*q'*/`<${t('k08e-karty-b-10-bunt-skrajny')}`, t('k08e-karty-b-kary-max-grace-2'));

  appendDetailSection(card, t('k08e-karty-b-szybkie-dzialania-gdy-spada'));
  const actions = el('div', 'dc-note');
  actions.style.fontStyle = 'normal';
  actions.innerHTML = cpInlineIcons(
    `<b>${t('k08e-karty-b-podnies-szczescie')}</b> ${t('k08e-karty-b-przesun-suwak-handlu-na')} <b>${valueLabel(HANDEL_ZAMOZNOSC_LABEL)}</b> ` +
    `${t('k08e-karty-b-obecnie-procentluksus-im-wyzej', { procentLuksus: String(podzial.procentLuksus) })} ` +
    /*q'*/`${t('k08e-karty-b-dlugoterminowo-teatr-laznia-wy')}<br><br>` +
    `<b>${t('k08e-karty-b-podnies-prawo')}</b> ${t('k08e-karty-b-stacjonuj-wojsko-w-miescie', { gCount: String(gCount) })} ` +
    /*q'*/`${t('k08e-karty-b-lub-rozwijaj-administracje-lok')} ` +
    /*q'*/`${t('k08e-karty-b-palac-w-stolicy-trybunal')}<br><br>` +
    /*q'*/`<span class="muted">${t('k08e-karty-b-kompromis-wiecej-zamoznosci-mn')} ` +
    /*q'*/`${t('k08e-karty-b-wojsko-w-miescie-wyzsze')}</span>`,
  );
  card.appendChild(actions);

  appendDetailAlgo(card, t('k08e-karty-b-co-robi-silnik-co'), [
    t('k08e-karty-b-liczy-netto-sz-i'),
    t('k08e-karty-b-przelicza-na-szpct-i'),
    t('k08e-karty-b-liczy-porpct-od-tego'),
    t('k08e-karty-b-efekty-zdejmuja-sie-od'),
    /*q'*/`${t('k08e-karty-b-porpct')} <${t('k08e-karty-b-10-licznik-grace-brak')}`,
  ]);

  return card;
}
// pin-end
