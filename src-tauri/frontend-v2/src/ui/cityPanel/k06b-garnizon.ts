/**
 * K06B-1: garnizon, okolica i pinowanie panelu (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K06B-Q1, runda 1).
 *
 * Ciała jednostek są kopiami z pinu edb8fb56 (`gra/src/ui/cityPanel.ts`); każda kopia ma znacznik `// pin edb8fb56 …:A-B`.
 * Zależności: `dep(…)` / `valueProxy(…)` / `constStr(…)` z `k06b-deps.ts` (K06B-Z2, Z4), stałe literalne (K06B-Z3),
 * typy pinu jako `any` (K06B-Z5), stan K06A przez akcesory (K06B-Z6), odłożone 3D/MAPA jako placeholdery (K06B-Z7).
 */

import { getK06aState, setK06aPinnedGarrisonCityId } from './k06a-fundament';
import { constStr, dep, valueProxy } from './k06b-deps';
import { t } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay

// ─── K06B-Z5: typy pinu (alias any; zgodność z viewmodel/types.ts NIE_ZMIERZONO) ─────────────────────────────
type City = any;
type GameMap = any;
type GarrisonUnit = any;
type Hex = any;
type IMPROVEMENT_KEY_TO_NAME = any;
type Nakladka = any;
type OkolicaFocus = any;
type OkolicaTryb = any;

// ─── K06B-Z3: stałe literalne z pinu ───────────────────────────────────────────────────────────────────────────

// ─── K06B-Z2/Z4: delegaty funkcji i wartości ───────────────────────────────────────────────────────────────────
const appendDetailAlgo = (...args: any[]): any => dep('appendDetailAlgo')(...args);
const appendDetailFormula = (...args: any[]): any => dep('appendDetailFormula')(...args);
const appendDetailGrid = (...args: any[]): any => dep('appendDetailGrid')(...args);
const appendDetailSection = (...args: any[]): any => dep('appendDetailSection')(...args);
const appendGarrisonUnitChip = (...args: any[]): any => dep('appendGarrisonUnitChip')(...args);
const attachInteractiveDetail = (...args: any[]): any => dep('attachInteractiveDetail')(...args);
const cityPanelChipIconWrap = (...args: any[]): any => dep('cityPanelChipIconWrap')(...args);
const clearPinnedDetail = (...args: any[]): any => dep('clearPinnedDetail')(...args);
const cpInlineIcons = (...args: any[]): any => dep('cpInlineIcons')(...args);
const daninaLabelForCity = (...args: any[]): any => dep('daninaLabelForCity')(...args);
const el = (...args: any[]): any => dep('el')(...args);
const gridDetailRow = (...args: any[]): any => dep('gridDetailRow')(...args);
const improvementKeysForHex = (...args: any[]): any => dep('improvementKeysForHex')(...args);
const improvementRangeRow = (...args: any[]): any => dep('improvementRangeRow')(...args);
const improvementsInCityRange = (...args: any[]): any => dep('improvementsInCityRange')(...args);
const rangeName = (...args: any[]): any => dep('rangeName')(...args);
const ringsTiles = (...args: any[]): any => dep('ringsTiles')(...args);
const setNoteHtml = (...args: any[]): any => dep('setNoteHtml')(...args);
const showPinnedDetail = (...args: any[]): any => dep('showPinnedDetail')(...args);
const tileYield = (...args: any[]): any => dep('tileYield')(...args);
const IMPROVEMENT_KEY_TO_NAME: any = valueProxy('IMPROVEMENT_KEY_TO_NAME');
const Nakladka: any = valueProxy('Nakladka');
const cfg: any = valueProxy('cfg');

// ─── K06B-Z6: stan rootEl (pin: ui/cityPanel.ts:10158) ─────────────────────────────────────────────────────────
// pin 9b019a7d8 gra/src/ui/cityPanel.ts:10481-10481
let rootEl: HTMLDivElement | null = null;
// pin-end
export function setK06bRootEl(next: HTMLDivElement | null): void {
  rootEl = next;
}
export function getK06bRootEl(): HTMLDivElement | null {
  return rootEl;
}

// ─── Jednostki K06B (kopie pinu) ───────────────────────────────────────────────────────────────────────────────

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:9712-9747
export function renderTopBarGarrison(mount: HTMLElement, city: City): void {
  mount.innerHTML = '';
  const units = cfg.getUnitsAt?.(city.q, city.r);
  const count = units?.length ?? 0;
  const showDetail = () => buildGarnizonDetailCard(units ?? null, count, city.q, city.r);
  const isPinned = getK06aState().pinnedGarrisonCityId === city.id;

  const label = el('button', 'civ-v-garrison-label');
  label.type = 'button';
  label.setAttribute('aria-label', count === 0
    ? t('k06b-garnizon-garnizon-pusty-kliknij-aby')
    : `${t('k06b-garnizon-garnizon-count-jedn-w', { count: String(count) })}`);
  setGarrisonLabelPinned(label, isPinned);
  label.title = count === 0
    ? t('k06b-garnizon-garnizon-pusty-kliknij-aby')
    : `${t('k06b-garnizon-garnizon-count-jedn-w-2', { count: String(count) })}`;
  const icon = el('span', 'civ-v-garrison-icon');
  icon.innerHTML = cityPanelChipIconWrap('chip-garrison', 18);
  label.appendChild(icon);
  const name = el('span');
  name.textContent = t('k06b-garnizon-garnizon');
  label.appendChild(name);
  const cnt = el('span', 'civ-v-garrison-count');
  cnt.textContent = units !== undefined ? String(count) : '—';
  label.appendChild(cnt);
  mount.appendChild(label);
  attachInteractiveDetail(label, showDetail, {
    delayMs: 220,
    sideHint: 'left',
    pinOnActivate: () => {
      pinGarrisonPanel(city.id, label);
    },
  });
  if (isPinned) showPinnedDetail(label, showDetail, 'left');
}


// pin 9b019a7d8 gra/src/ui/cityPanel.ts:9748-9814
export function buildGarnizonDetailCard(
  units: GarrisonUnit[] | null,
  count: number,
  cityQ?: number,
  cityR?: number,
): HTMLDivElement {
  const card = el('div', 'detail-card');
  const header = el('div', 'dc-h');
  const headerTitle = el('span');
  headerTitle.textContent = t('k06b-garnizon-garnizon-szczegoly');
  header.appendChild(headerTitle);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'civ-v-garrison-detail-close';
  close.textContent = '×';
  close.setAttribute('aria-label', t('k06b-garnizon-zamknij-szczegoly-garnizonu'));
  close.title = t('k06b-garnizon-zamknij-szczegoly-garnizonu');
  close.addEventListener('click', (ev: any) => {
    ev.stopPropagation();
    clearGarrisonPanel();
  });
  header.appendChild(close);
  card.appendChild(header);
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    t('k06b-garnizon-jednostki-w-miescie-wzmacniaja');
  card.appendChild(intro);
  appendDetailSection(card, t('k06b-garnizon-stan'));
  const g = appendDetailGrid(card);
  gridDetailRow(g, t('k06b-garnizon-jednostki'), units === null ? /*q'*/`— ${t('k06b-garnizon-brak-hooka-silnika')}` : count === 0 ? t('k06b-garnizon-brak-garnizonu') : String(count));
  if (units && units.length > 0) {
    appendDetailSection(card, t('k06b-garnizon-lista-jednostek'));
    const list = el('div', 'civ-v-garrison-detail-list');
    for (const u of units) appendGarrisonUnitChip(list, u);
    card.appendChild(list);
    const hiddenCount = units.filter((u: any) => u.inGarnizon === true).length;
    if (hiddenCount >= 1 && cfg.onLeaveAllGarrison && cityQ !== undefined && cityR !== undefined) {
      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'civ-v-garrison-leave-all-btn';
      allBtn.textContent = hiddenCount > 1 ? t('k06b-garnizon-odfortyfikuj-wszystkie') : t('k06b-garnizon-odfortyfikuj');
      allBtn.title = hiddenCount > 1
        ? `${t('k06b-garnizon-odfortyfikuj-wszystkie-hiddenc', { hiddenCount: String(hiddenCount), hiddenCountNum: hiddenCount })}`
        : t('k06b-garnizon-odfortyfikuj-jednostke-zostaje');
      allBtn.addEventListener('click', () => cfg.onLeaveAllGarrison?.(cityQ, cityR));
      card.appendChild(allBtn);
    }
  }
  appendDetailSection(card, t('k06b-garnizon-wplyw-na-prawo'));
  const gp = appendDetailGrid(card);
  gridDetailRow(gp, t('k06b-garnizon-1-jednostka'), t('k06b-garnizon-20-pkt-prawa-szac'));
  gridDetailRow(gp, t('k06b-garnizon-5-jednostek'), t('k06b-garnizon-prawpct-do-100-cap'));
  gridDetailRow(gp, t('k06b-garnizon-duze-miasto-bez-wojska'), t('k06b-garnizon-kara-prawa-6-mieszk'));
  appendDetailAlgo(card, t('k06b-garnizon-mechanika'), [
    t('k06b-garnizon-garnizon-podnosi-prawo-tlumi'),
    t('k06b-garnizon-podczas-oblezenia-jednostki-zu'),
    t('k06b-garnizon-slaby-garnizon-latwiejsze-zdob'),
    t('k06b-garnizon-utrzymanie-wojska-kosztuje-sta'),
  ]);
  return card;
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:9937-10048
export function buildOkolicaDetailCard(
  city: City,
  opts: {
    Rwork?: number;
    workedCount?: number;
    tilesInRange?: number;
    borderR: number;
    focus: OkolicaFocus;
    tryb: OkolicaTryb;
    clickHint: string;
    /** T7b: potrzebna do zebrania ulepszeń w zasięgu (sekcja „Ulepszenia w zasięgu"). */
    map?: GameMap;
  },
): HTMLDivElement {
  const { Rwork, workedCount, tilesInRange, borderR, focus, tryb, clickHint, map } = opts;
  const card = el('div', 'detail-card okolica-detail-card');
  const head = el('div', 'dc-h');
  head.innerHTML = /*q'*/`<span>${t('k06b-garnizon-okolica-sciaga')}</span>`;
  card.appendChild(head);

  const wN = workedCount !== undefined ? workedCount : '—';
  const rTxt = Rwork !== undefined ? `r${Rwork}` : 'r?';
  const cultTxt = borderR > 0
    ? `${cityPanelChipIconWrap('res-culture', 14)} +${borderR}`
    : `${cityPanelChipIconWrap('res-culture', 14)} 0`;
  const summary = el('div', 'dc-summary muted');
  summary.style.cssText = 'font-size:0.88em;margin-bottom:0.35em;';
  summary.innerHTML = cpInlineIcons(
    `${cityPanelChipIconWrap('chip-manpower', 14)} ${wN}/${city.population} · ${rTxt} · ${cultTxt}`,
  );
  card.appendChild(summary);

  appendDetailSection(card, t('k06b-garnizon-zasieg-i-pola'));
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, t('k06b-garnizon-zasieg-roboczy'), Rwork !== undefined ? `r${Rwork} (${rangeName(Rwork)})` : '—');
  gridDetailRow(g1, t('k06b-garnizon-pol-w-zasiegu'), tilesInRange !== undefined ? `${tilesInRange} ${t('k06b-garnizon-heksow')}` : '—');
  gridDetailRow(g1, t('k06b-garnizon-pol-obrabianych'), workedCount !== undefined
    ? `${workedCount} 👤 ${t('k06b-garnizon-max-population-obok-miasta', { population: String(city.population) })}`
    : '—');
  gridDetailRow(g1, t('k06b-garnizon-centrum-miasta'), t('k06b-garnizon-plony-z-terenu-bez'));

  appendDetailSection(card, t('k06b-garnizon-kultura-i-terytorium'));
  const g2 = appendDetailGrid(card);
  gridDetailRow(g2, t('k06b-garnizon-granica-kultury'), borderR > 0 ? `${t('k06b-garnizon-borderr-pierscien-e-poza', { borderR: String(borderR), borderRNum: borderR })}` : t('k06b-garnizon-brak-dodatkowego-pierscienia'));
  if (Rwork !== undefined) {
    const total = 1 + 3 * Rwork * (Rwork + 1) + (borderR > 0 ? ringsTiles(Rwork, borderR) : 0);
    gridDetailRow(g2, t('k06b-garnizon-pelny-zasieg'), `${t('k06b-garnizon-total-pol-roboczy-kultura', { total: String(total), totalNum: total })}`);
  }
  gridDetailRow(g2, t('k06b-garnizon-mapa-swiata'), t('k06b-garnizon-granice-i-pelny-zasieg'));

  appendDetailSection(card, t('k06b-garnizon-profile-i-tryb'));
  const g3 = appendDetailGrid(card);
  const focusLbl: Record<OkolicaFocus, string> = {
    zywnosc: `${cityPanelChipIconWrap('chip-grain', 14)} ${t('k06b-garnizon-zywnosc')}`,
    produkcja: `${cityPanelChipIconWrap('res-work', 14)} ${t('k06b-garnizon-produkcja')}`,
    podatki: `${cityPanelChipIconWrap('res-treasury', 14)} ${t('k06b-garnizon-podatki')}`,
    zrownowazone: `${cityPanelChipIconWrap('field-balanced', 14)} ${t('k06b-garnizon-zrownowazone')}`,
  };
  gridDetailRow(g3, t('k06b-garnizon-profil-auto'), focusLbl[focus] ?? focus);
  gridDetailRow(g3, t('k06b-garnizon-tryb'), tryb === 'reczny' ? t('k06b-garnizon-reczny-na-mapie') : t('k06b-garnizon-automatyczny'));

  appendDetailFormula(card, `${t('k06b-garnizon-score-w-zywnosc-w')}${valueLabel(daninaLabelForCity(city)).toLowerCase()}`);
  appendDetailFormula(card, t('k06b-garnizon-zasieg-r-min-max'));

  appendDetailAlgo(card, t('k06b-garnizon-auto-przydzial-pol-assignworke'), [
    t('k06b-garnizon-zbierz-wszystkie-heksy-w'),
    t('k06b-garnizon-dla-kazdego-pola-oblicz'),
    `${t('k06b-garnizon-profil-focus-wagi-score', { focus: String(focusLbl[focus] ?? focus) })}`,
    t('k06b-garnizon-posortuj-malejaco-po-score'),
    `${t('k06b-garnizon-wez-top-n-pol', { population: String(city.population) })}`,
    t('k06b-garnizon-centrum-miasta-daje-plony'),
  ]);

  appendDetailAlgo(card, t('k06b-garnizon-tryb-reczny'), [
    t('k06b-garnizon-klik-ppm-przypisuje-pracownika'),
    t('k06b-garnizon-max-populacja-nadmiarowe-klikn'),
    t('k06b-garnizon-przywroc-auto-kopiuje-biezacy'),
  ]);

  appendDetailSection(card, t('k06b-garnizon-sterowanie'));
  const g4 = appendDetailGrid(card);
  gridDetailRow(g4, t('k06b-garnizon-mapa'), /*q'*/`${t('k06b-garnizon-klik-heks-ppm')}👤`);
  gridDetailRow(g4, t('k06b-garnizon-zoom'), t('k06b-garnizon-kolko-myszy-na-mapie'));
  gridDetailRow(g4, t('k06b-garnizon-pelna-pula'), t('k06b-garnizon-brak-efektu-gdy-brak'));
  gridDetailRow(g4, t('k06b-garnizon-auto'), t('k06b-garnizon-przycisk-przywroc-auto-po'));
  gridDetailRow(
    g4,
    t('k06b-garnizon-stan'),
    `${tryb === 'reczny' ? t('k06b-garnizon-reczny') : t('k06b-garnizon-auto')} · ${focusLbl[focus] ?? focus} · ${wN}/${city.population} 👤`,
  );

  // T7b (KARTA-ULEPSZENIA-TERENU), call-site 3/3 — recon T7a potwierdził brak dziś
  // jakiejkolwiek listy ulepszeń terenu z nazwami w tej zakładce (tylko zagregowane
  // plony per-hex). Unikalne typy w zasięgu roboczym miasta + licznik heksów, każdy
  // wiersz klikalny → ta sama karta co pozostałe 2 miejsca wywołania.
  const improvementCounts = improvementsInCityRange(city, map, Rwork);
  if (improvementCounts.size > 0) {
    appendDetailSection(card, t('k06b-garnizon-ulepszenia-w-zasiegu'));
    const gImp = appendDetailGrid(card);
    const sortedImprovements = [...improvementCounts.entries()].sort((a: any, b: any) => b[1] - a[1]);
    for (const [key, count] of sortedImprovements) {
      improvementRangeRow(gImp, key, IMPROVEMENT_KEY_TO_NAME[key] ?? key, count);
    }
  }

  const note = el('div', 'dc-note');
  setNoteHtml(note, clickHint.trim()
    || `${t('k06b-garnizon-profile-ustawiaja-priorytet-po', { cityPanelChipIco: String(cityPanelChipIconWrap('chip-grain', 14)), cityPanelChipIco2: String(cityPanelChipIconWrap('res-work', 14)), cityPanelChipIco3: String(cityPanelChipIconWrap('res-treasury', 14)) })}`);
  card.appendChild(note);
  return card;
}


// pin 9b019a7d8 gra/src/ui/cityPanel.ts:10106-10143
export function appendOkolicaYieldLabel(
  svg: SVGSVGElement,
  c: { cx: number; cy: number; hex: Hex | null; isCity: boolean },
  SIZE: number,
  fontScale: number,
  ownerEra?: number,
): void {
  if (!c.hex) return;
  const ulepszeniaKeys = improvementKeysForHex(c.hex);
  const y = tileYield({
    terenBazowy: c.hex.terenBazowy,
    nakladka: c.hex.nakladka ?? Nakladka.Brak,
    maRzeke: !!(c.hex.rzeka && c.hex.rzeka.obecna),
    zloze: (c.hex as { zloze?: string }).zloze,
    ulepszenieKey: ulepszeniaKeys[0],
    ulepszeniaKeys: ulepszeniaKeys.length ? ulepszeniaKeys : undefined,
    wlascicielEra: ownerEra,
  });
  const ytxt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  ytxt.setAttribute('x', String(c.cx));
  ytxt.setAttribute('y', String(c.cy - SIZE * fontScale));
  ytxt.setAttribute('text-anchor', 'middle');
  ytxt.setAttribute('font-size', String(Math.round(SIZE * (fontScale === 0.35 ? 0.38 : 0.48))));
  ytxt.setAttribute('fill', c.isCity ? '#e0b24a' : '#c8d0dc');
  ytxt.setAttribute('pointer-events', 'none');
  const short: string[] = [];
  if (y.zywnosc !== 0) short.push(String(y.zywnosc));
  if (y.praca !== 0) short.push(String(y.praca));
  if (y.handel !== 0) short.push(String(y.handel));
  ytxt.textContent = short.join('/') || '·';
  svg.appendChild(ytxt);
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:10144-10340

/**
 * Kompaktowy podgląd pól obrabianych wokół miasta (ograniczone okno DISPLAY_R).
 * Pełna okolica (do r15) i granice kultury renderuje MAPA na świecie — tu tylko zerknięcie.
 * worked = realny zbiór z getWorkedTiles; brak haka -> fallback (pierścień d<=1).
 */
export function renderWorkedPreview(gridEl: HTMLElement, city: City, map: GameMap, worked: { q: number; r: number }[] | undefined, reczne?: Record<string, number>, tryb: OkolicaTryb = 'auto', illegalReczneKeys?: Set<string>): void {
  void gridEl; void city; void map; void worked; void reczne; void tryb; void illegalReczneKeys; // K06B-Z7: placeholder MAPA (P5-8 §6)
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:10488-10492
export function setGarrisonLabelPinned(label: HTMLElement, pinned: boolean): void {
  label.classList.toggle('is-pinned', pinned);
  label.setAttribute('aria-pressed', pinned ? 'true' : 'false');
}


// pin 9b019a7d8 gra/src/ui/cityPanel.ts:10493-10497
export function pinGarrisonPanel(cityId: number, label: HTMLElement): void {
  setK06aPinnedGarrisonCityId(cityId);
  setGarrisonLabelPinned(label, true);
}


// pin 9b019a7d8 gra/src/ui/cityPanel.ts:10498-10506
export function clearGarrisonPanel(): void {
  setK06aPinnedGarrisonCityId(null);
  clearPinnedDetail();
  document.querySelectorAll<HTMLElement>('.civ-v-garrison-label').forEach((label: any) => {
    setGarrisonLabelPinned(label, false);
  });
}

// pin-end
