/**
 * empireDetailPanel.ts — panel boczny imperium (HUD mapy): parametry + Moc + zasoby + kultura.
 * Wygląd: mockup „Panel Moc imperium v3" (1E, 2026-07-06) — RESKIN, nic nie usunięte.
 * Dane: EmpireDetailSnap.
 */
import {
  buildUchwalaSolSpichlerzII,
  type EmpireDetailSnap,
  type EmpireFoodSnap,
  type EmpireResourceRow,
  type EmpireUchwalaRow,
} from './empireDetailTypes';
import { formatObywateleLabel, formatManpowerCompact } from '../game/manpower';
import { stockResourceLabel } from '../game/building-stock-cost';
import { CITIZEN_UPKEEP_RATE_PER_CITIZEN } from '../game/citizen-resource-upkeep';
import { resourceUsageTotal } from '../game/resource-usage-breakdown';
import { resourceGrossNetPerTurn, resourceIsShortage } from '../game/resource-gross-net';
import { ledgerHistoryForOwner, ledgerSourceLinesForResource } from '../game/resource-ledger';
import { resourceSourceLedgerDetailsHtml } from './resourceSourceLedgerHtml';
import { taxForWorkAmount } from '../game/work-tax';
import {
  MIASTA_TABLE_COLUMNS,
  visibleMiastaColumns,
  miastaColumnGridTemplate,
  computeMiastaSummaryRow,
  type MiastaColDef,
} from './empireMiastaTable';
import { mocLabel, mocWithValue } from './power-labels';
import {
  powerRankingValueForMode, sortPowerRankingForMode, type PowerRankingViewMode,
} from './powerOverlayHud';
// Liczby do wyswietlenia bez smieci zmiennoprzecinkowych (Maciej 2026-07-26).
import { formatLiczbaPl, signedPl, formatBudynkiCount, formatJednostkiCount, formatTurCountAcc, pluralPl } from './formatPl';
import { formatCompactNumber } from './formatCompactNumber';
import { treasuryBalanceSignedTxt } from './treasuryBalanceFormat';
import { brandIconSvg, mapResourceIconSvg } from './icons/brandAssets';
import type { BuildingUtilizationView } from '../game/building-toggle';
import { resourceAmountChipHtml, RESOURCE_CHIP_CSS } from './resourceAmountChip';
import { daninaLabelGenitive } from '../game/danina-nazwa';
import { HANDEL_PCT_STEP, adjustHandelSplit, normalizePodzialHandlu, snapHandelPct } from '../game/cities';
import type { CityPodzialHandlu, CityPodzialPracy } from '../game/cities';
import {
  MAX_PROCENT_PULI_IMPERIUM,
  procentPuliImperiumZBudynkow,
  podzialPracyZProcentuPuli,
  PODZIAL_PRACY_PULA_LBL,
  PODZIAL_PRACY_PULA_LBL_PELNA,
  PODZIAL_PRACY_PULA_TIP,
} from '../game/cities';
import {
  WYZYWIENIE_MIN, WYZYWIENIE_MAX, WYZYWIENIE_STEP, formatWyzwienieLabel,
  DEFAULT_POZIOM_RACJI,
  type PoziomRacji,
} from '../game/population-growth-v85';
import { formatCivBrandLine } from './civBrandDisplay';
import {
  econSliderVisibilityForOnlyEconId,
  empirePanelBlockForSection,
  type EmpirePanelBlock,
} from './empirePanelSectionMap';
import { pushOverlay, popOverlay } from './escapeOverlayStack';
import { administratorUpkeepValueHtml } from './icons/administratorIcon';
import { stateAdministratorStatusHtml } from './stateAdministratorRow';
import { getArmyRecruitDraftTotal, getVisibleArmyRecruitDraftTotal, submitArmyRecruitmentDrafts, clearArmyRecruitDraftsOnPanelClose, withEmpireManpowerRenderReadScope } from './cityPanel';
import { resetEmpireRecruitDrafts } from './empireRecruitPanel';
export type { EmpireDetailSnap } from './empireDetailTypes';
export { empireSectionFromHudAct, empirePanelBlockForSection } from './empirePanelSectionMap';

export interface EmpireHandelSplitUiConfig {
  getOwnerDefault?: (ownerId: number) => CityPodzialHandlu | null;
  onOwnerDefaultChange?: (ownerId: number, split: CityPodzialHandlu) => void;
  getDaninaLabel?: () => string;
  // R-HOTSEAT-USTAWIENIA-KOPIOWANE-Q1: bez tego hooka WSZYSTKIE odczyty/zapisy tego
  // panelu w tym module były zaszyte na literał `0` (HUMAN_OWNER_PRIMARY) — fotel 2
  // (aktywny fotel ludzki != 0) widział/nadpisywał wyłącznie default fotela 0, nigdy
  // własny wpis w `ownerDefaultPodzialHandlu`. Silnik (main.ts) woła to z `ME()` —
  // domyślne `?? 0` zachowuje bit-identyczne zachowanie single-player (fotel 0 zawsze).
  getActiveOwnerId?: () => number;
}

export interface EmpireMassRecruitmentUiConfig {
  /** Mount the shared city recruitment list in the matching Army city section. */
  mountCityRecruitment?: (cityId: string, host: HTMLElement) => boolean;
  /** Mount the capital-only commander card above the per-city Army recruitment catalog. */
  mountGeneralRecruitment?: (host: HTMLElement) => boolean;
  /**
   * R-WEB-UI-EMPIRE-RECRUIT-PANEL-MOVE-TO-ARMY-PANEL-Q1: montuje sekcję „Rekrutacja — cała cywilizacja”
   * w hoście `[data-erp-root]` w części Rekrutacja, pod wodzem i „Idź do wodza” (R-WEB-UI-RECRUIT-LEADER-FIRST-ABOVE-MASS-Q1).
   */
  mountEmpireRecruit?: (host: HTMLElement | null) => void;
  getRecruitFollowGeneralDefault?: () => boolean;
  onRecruitFollowGeneralDefaultChange?: (enabled: boolean) => void;
}

/**
 * R-WEB-RESOURCE-BUILDING-ENABLE-TOGGLE-Q1: wlaczanie/wylaczanie budynkow produkcyjnych z listy miast
 * na dole zakladki Miasta. Silnik (main.ts) podpina `onToggle`; panel tylko wywoluje i sie odswieza.
 */
export interface EmpireProducerToggleUiConfig {
  onToggle?: (cityId: string, buildingId: string, enabled: boolean) => void;
}
let producerToggleUi: EmpireProducerToggleUiConfig = {};
export function configureEmpireProducerToggle(cfg: EmpireProducerToggleUiConfig): void {
  producerToggleUi = { ...producerToggleUi, ...cfg };
}

let handelSplitUi: EmpireHandelSplitUiConfig = {};
let massRecruitmentUi: EmpireMassRecruitmentUiConfig = {};
let lastArmyRecruitMessage = '';

/** DYSPOZYCJA-85-SUWAK: globalny domyślny podział podatku w panelu imperium. */
export function configureEmpireHandelSplit(cfg: EmpireHandelSplitUiConfig): void {
  handelSplitUi = { ...handelSplitUi, ...cfg };
}

export function configureEmpireMassRecruitment(cfg: EmpireMassRecruitmentUiConfig): void {
  massRecruitmentUi = { ...massRecruitmentUi, ...cfg };
}

export function resetEmpireMassRecruitmentMessage(): void {
  lastArmyRecruitMessage = '';
}

/**
 * Etykieta WYŚWIETLANA grupy budynków (klucz `grupa` z danych bez zmian).
 * Taka sama mapa jak w cityPanel.ts (buildingGroupDisplayLabel): grupa o kluczu
 * z danych z członem „Handel” liczy podatek, nie trasy (R-WEB-TERMINOLOGY-C-FOLLOWUP-Q1).
 */
const EMPIRE_BUILDING_GROUP_LABEL: Readonly<Record<string, string>> = {
  'Handel i pieniądz': 'Podatek i pieniądz',
};
const empireBuildingGroupLabel = (grupa: string): string =>
  EMPIRE_BUILDING_GROUP_LABEL[grupa] ?? grupa;

function renderDefaultHandelSplitSection(): string {
  const getDef = handelSplitUi.getOwnerDefault;
  const onChange = handelSplitUi.onOwnerDefaultChange;
  if (!getDef || !onChange) return '';
  // R-HOTSEAT-USTAWIENIA-KOPIOWANE-Q1: `ownerId` aktywnego fotela — dawniej zaszyty `0`
  // literał czytał/pisał WYŁĄCZNIE default fotela 0 niezależnie od tego, kto jest aktywny.
  const ownerId = handelSplitUi.getActiveOwnerId?.() ?? 0;
  const split = normalizePodzialHandlu(getDef(ownerId) ?? { procentPieniadz: 30, procentNauka: 60, procentLuksus: 10 });
  const daninaLbl = handelSplitUi.getDaninaLabel?.() ?? 'Podatek';
  const id = 'emp-handel-split';
  let h = `<div class="civ-emp-sect" data-section="ekonomia-handel-split" id="${id}">`
    + `<div class="civ-emp-eyebrow" style="margin-bottom:6px">DOMYŚLNY PODZIAŁ ${esc(daninaLbl.toUpperCase())}</div>`
    + `<div class="civ-emp-note">Nowe miasta dziedziczą ten podział. W panelu miasta możesz włączyć własny override.</div>`;
  h += `<div class="civ-emp-mini" style="margin-top:8px">`;
  for (const row of [
    { key: 'procentPieniadz' as const, label: 'Skarb', cls: 'gold' },
    { key: 'procentNauka' as const, label: 'Nauka', cls: 'blue' },
    { key: 'procentLuksus' as const, label: 'Zamożność', cls: '' },
  ]) {
    const maxVal = 100; // R-WEB-TAX-SLIDER-DEFAULT-PANEL-NOT-EQUAL-Q1: wspólna skala 0–100 (limit Nauki 60% egzekwuje adjustHandelSplit)
    h += `<div class="civ-emp-zrow" style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;padding:4px 0">`
      + `<label style="font-size:12px"><span class="${row.cls}">${row.label}</span></label>`
      + `<span data-pct="${row.key}"><b>${split[row.key]}%</b></span></div>`
      + `<input type="range" min="0" max="${maxVal}" step="${HANDEL_PCT_STEP}" value="${split[row.key]}" `
      + `data-handel-key="${row.key}" style="width:100%;margin:0 0 6px" />`;
  }
  h += `</div><div class="civ-emp-foot">Suma = 100% · kroki ${HANDEL_PCT_STEP}% · dotyczy wszystkich miast bez własnego override.</div></div>`;
  queueMicrotask(() => wireDefaultHandelSplitInputs(split, ownerId, onChange));
  return h;
}

function wireDefaultHandelSplitInputs(
  initial: CityPodzialHandlu,
  ownerId: number,
  onChange: (ownerId: number, split: CityPodzialHandlu) => void,
): void {
  const host = document.getElementById('emp-handel-split');
  if (!host) return;
  let current = { ...initial };
  for (const inp of Array.from(host.querySelectorAll<HTMLInputElement>('input[data-handel-key]'))) {
    inp.addEventListener('input', () => {
      const key = inp.dataset.handelKey as keyof CityPodzialHandlu;
      current = adjustHandelSplit(current, key, Number(inp.value));
      onChange(ownerId, { ...current });
      for (const other of Array.from(host.querySelectorAll<HTMLInputElement>('input[data-handel-key]'))) {
        const k = other.dataset.handelKey as keyof CityPodzialHandlu;
        other.value = String(current[k]);
        const pct = host.querySelector(`[data-pct="${k}"] b`);
        if (pct) pct.textContent = `${current[k]}%`;
      }
    });
  }
}

/**
 * R-USTAWIENIA-GLOBALNE-LOKALNE (Maciej 2026-08-10, żywa rozmowa): globalne ustawienia
 * grup "Praca" i "Żywność" w panelu cywilizacji na mapie świata — wzorem
 * EmpireHandelSplitUiConfig/renderDefaultHandelSplitSection wyżej (już istniejące dla
 * grupy Skarbiec+Nauka, DYSPOZYCJA-85-SUWAK). Osobna konfiguracja/funkcja żeby NIE
 * dotykać już przetestowanego mechanizmu Handlu (C-025 — zakres tylko tego, co nowe).
 */
export interface EmpireGlobalDefaultsUiConfig {
  getOwnerDefaultPodzialPracy?: (ownerId: number) => CityPodzialPracy | null;
  onOwnerDefaultPodzialPracyChange?: (ownerId: number, split: CityPodzialPracy) => void;
  canConvertOwnerWorkToTax?: (ownerId: number) => boolean;
  getOwnerWorkTaxRate?: (ownerId: number) => number;
  previewOwnerWorkTaxEffect?: (ownerId: number, tax: number) => { skarb: number; nauka: number } | null;
  onConvertOwnerWorkToTax?: (ownerId: number, amount: number) => number;
  // R-WEB-UI-FOOD-TO-TAX-SPICHLERZ-Q1: zamiana Żywności z zapasu imperium na Podatek, renderowana w Spichlerzu.
  getOwnerFoodReserve?: (ownerId: number) => number;
  canConvertOwnerFoodToTax?: (ownerId: number) => boolean;
  getOwnerFoodTaxRate?: (ownerId: number) => number;
  onConvertOwnerFoodToTax?: (ownerId: number, amount: number) => number;
  // R-PRACA-JEDEN-PODZIAL-Q1: `getOwnerDefaultPracaSplit`/`onOwnerDefaultPracaSplitChange`
  // USUNIETE — byly DRUGIM, niezaleznym suwakiem tej samej Pracy. Globalny podzial
  // czyta i zapisuje wylacznie `getOwnerDefaultPodzialPracy`/`onOwnerDefaultPodzialPracyChange`.
  getOwnerDefaultPoziomRacji?: (ownerId: number) => PoziomRacji | null;
  onOwnerDefaultPoziomRacjiChange?: (ownerId: number, poziom: PoziomRacji) => void;
  // P-SPICHLERZ-AUTO-ZYWIENIE-MASOWY-PRZYCISK-Q1: jednorazowa akcja "ustaw teraz" — dla
  // WSZYSTKICH miast ownera BEZ poziomRacjiOverride ustawia city.autoWyzywienie = true.
  // Nie jest stanem trwałym/toggle (spójne z broadcastPoziomRacjiToOwnerCities).
  onOwnerSetAutoWyzywienieForAll?: (ownerId: number) => void;
  getOwnerAutoRationsStockpile?: (ownerId: number) => boolean;
  onOwnerAutoRationsStockpileChange?: (ownerId: number, enabled: boolean) => void;
  // R-HOTSEAT-USTAWIENIA-KOPIOWANE-Q1: patrz komentarz przy tym samym polu w
  // EmpireHandelSplitUiConfig wyżej — identyczna wada, identyczna naprawa. Bez tego
  // hooka renderDefaultPoziomRacjiSection/renderEmpirePracaBudgetSplitSection czytały i
  // zapisywały WYŁĄCZNIE `ownerDefaultPoziomRacji.get(0)`/`ownerDefaultPodzialPracy.get(0)`
  // niezależnie od tego, który fotel ludzki jest aktywny.
  getActiveOwnerId?: () => number;
}

let empireGlobalDefaultsUi: EmpireGlobalDefaultsUiConfig = {};

export function configureEmpireGlobalDefaults(cfg: EmpireGlobalDefaultsUiConfig): void {
  empireGlobalDefaultsUi = { ...empireGlobalDefaultsUi, ...cfg };
}

function renderDefaultPoziomRacjiSection(): string {
  const getDef = empireGlobalDefaultsUi.getOwnerDefaultPoziomRacji;
  const onChange = empireGlobalDefaultsUi.onOwnerDefaultPoziomRacjiChange;
  if (!getDef || !onChange) return '';
  // R-HOTSEAT-USTAWIENIA-KOPIOWANE-Q1: patrz komentarz w renderDefaultHandelSplitSection.
  const ownerId = empireGlobalDefaultsUi.getActiveOwnerId?.() ?? 0;
  const poziom = getDef(ownerId) ?? DEFAULT_POZIOM_RACJI;
  const id = 'emp-zywnosc-racje';
  const steps = poziom / WYZYWIENIE_STEP;
  const minSteps = WYZYWIENIE_MIN / WYZYWIENIE_STEP;
  const maxSteps = WYZYWIENIE_MAX / WYZYWIENIE_STEP;
  // R-DESIGN-11-ZAKLADEK klatka 4 — suwak w stylu `.civ-emp-slider` (zielony, kolor żywności),
  // zamiast systemowego niebieskiego `input[type=range]`; wypełnienie toru liczone z pozycji
  // w zakresie MIN..MAX, tak jak w suwakach Skarbca. / EN: slider restyled to `.civ-emp-slider`
  // (green, the food color) instead of the system-blue range input; track fill from MIN..MAX.
  const fillPct = maxSteps > minSteps ? ((steps - minSteps) / (maxSteps - minSteps)) * 100 : 0;
  let h = `<div class="civ-emp-sect" data-section="ekonomia-zywnosc-racje" id="${id}">`
    + `<div class="civ-emp-eyebrow" style="margin-bottom:6px">DOMYŚLNE WYŻYWIENIE</div>`
    + `<div class="civ-emp-note">Nowe miasta (i te bez własnego „Indywidualne”) dziedziczą ten poziom Racji.</div>`;
  h += `<div class="civ-emp-mini civ-emp-sp-slider-card">`
    + `<div class="civ-emp-sp-slider-hd">`
    + `<span class="civ-emp-slider-label">Wyżywienie</span>`
    + `<span data-racje-lbl><b>${esc(formatWyzwienieLabel(poziom))}</b></span></div>`
    + `<input type="range" class="civ-emp-slider green" min="${minSteps}" max="${maxSteps}" step="1" `
    + `value="${steps}" style="${sliderFillStyle(fillPct, '#4e9a3f', '#78c95a')}" `
    + `data-racje-key="poziom" /></div>`
    + `<div class="civ-emp-foot">Miasta z lokalnym limitem Spichlerza poniżej tego poziomu i tak obniżą go automatycznie na koniec tury (bez zmiany globalnego ustawienia).</div>`;
  const onSetAutoWyzywienieForAll = empireGlobalDefaultsUi.onOwnerSetAutoWyzywienieForAll;
  if (onSetAutoWyzywienieForAll) {
    // P-SPICHLERZ-AUTO-ZYWIENIE-PRZYCISK-TEKST-Q1 (Maciej): na przycisku ma stać SAMA nazwa
    // funkcji, cały zakres i zastrzeżenia idą do tooltipa. Czasownik „Włącz" zostaje w etykiecie
    // — bez niego „Auto-Żywienie" nie mówi, czy przycisk włącza czy wyłącza (przycisk jest
    // jednorazową akcją „ustaw teraz", nie przełącznikiem stanu). Tooltip natywny `title`, tak
    // jak sąsiednie przyciski tej sekcji (`civ-emp-praca-split-end` MIN/MAX) — bez budowania
    // osobnego komponentu dla jednego elementu.
    // EN: label = feature name only; scope + caveats moved into the native `title` tooltip.
    const autofeedTip = 'Włącza Auto-Żywienie we wszystkich miastach bez indywidualnego '
      + 'ustawienia poziomu Racji. Miasta z własnym ustawieniem („Indywidualne”) pozostają '
      + 'bez zmian. Akcja jednorazowa — ustawia stan teraz, nie jest trwałym przełącznikiem.';
    h += `<button type="button" class="civ-emp-autofeed-btn" data-autofeed-all-btn `
      + `title="${esc(autofeedTip).replace(/"/g, '&quot;')}">`
      + `Włącz Auto-Żywienie</button>`;
  }
  if (empireGlobalDefaultsUi.getOwnerAutoRationsStockpile && empireGlobalDefaultsUi.onOwnerAutoRationsStockpileChange) {
    const checked = empireGlobalDefaultsUi.getOwnerAutoRationsStockpile(ownerId) ? ' checked' : '';
    // P-SPICHLERZ-STOCKPILE-TOGGLE-BRANDBOOK-STYLE-Q1 (właściciel, 2026-12-04): zwykły checkbox
    // zamieniony na kafelek-przełącznik w stylu brandbooka. Natywny <input type="checkbox">
    // ZOSTAJE (klawiatura Space, rola checkbox, `change`, `data-autofeed-stockpile` bez zmian) —
    // tylko ukryty wizualnie; wygląd rysuje `.civ-emp-stock-pill`. Nazwa dostępności to sama
    // etykieta „Korzystaj z zapasów”; opis idzie przez aria-describedby.
    // EN: native checkbox kept (keyboard, role, change handler); visually hidden, drawn as a pill.
    h += `<label class="civ-emp-stock" title="Auto-Żywienie może pokryć niedobór tej tury z zapasów Spichlerza.">`
      + `<input type="checkbox" class="civ-emp-stock-input" data-autofeed-stockpile${checked} `
      + `aria-describedby="emp-stock-desc" />`
      + `<span class="civ-emp-stock-ic" aria-hidden="true">${brandIconSvg('res-food', 16)}</span>`
      + `<span class="civ-emp-stock-txt"><span class="civ-emp-stock-name">Korzystaj z zapasów</span>`
      + `<span class="civ-emp-stock-desc" id="emp-stock-desc">Pokrywa niedobór tej tury z zapasów Spichlerza.</span></span>`
      + `<span class="civ-emp-stock-pill" aria-hidden="true"></span></label>`;
  }
  h += `</div>`;
  queueMicrotask(() => wireDefaultPoziomRacjiInputs(ownerId, onChange, onSetAutoWyzywienieForAll));
  return h;
}

function wireDefaultPoziomRacjiInputs(
  ownerId: number,
  onChange: (ownerId: number, poziom: PoziomRacji) => void,
  onSetAutoWyzywienieForAll?: (ownerId: number) => void,
): void {
  const host = document.getElementById('emp-zywnosc-racje');
  if (!host) return;
  const autofeedBtn = host.querySelector<HTMLButtonElement>('button[data-autofeed-all-btn]');
  if (autofeedBtn && onSetAutoWyzywienieForAll) {
    autofeedBtn.addEventListener('click', () => onSetAutoWyzywienieForAll(ownerId));
  }
  const stockpile = host.querySelector<HTMLInputElement>('input[data-autofeed-stockpile]');
  stockpile?.addEventListener('change', () => {
    empireGlobalDefaultsUi.onOwnerAutoRationsStockpileChange?.(ownerId, stockpile.checked);
  });
  const inp = host.querySelector<HTMLInputElement>('input[data-racje-key="poziom"]');
  if (!inp) return;
  const minSteps = WYZYWIENIE_MIN / WYZYWIENIE_STEP;
  const maxSteps = WYZYWIENIE_MAX / WYZYWIENIE_STEP;
  inp.addEventListener('input', () => {
    const stepsNow = Number(inp.value);
    const poziom = stepsNow * WYZYWIENIE_STEP;
    onChange(ownerId, poziom);
    const lbl = host.querySelector('[data-racje-lbl] b');
    if (lbl) lbl.textContent = esc(formatWyzwienieLabel(poziom));
    // Wypełnienie toru musi nadążać za wartością (jak w suwakach Skarbca) — bez tego zielony
    // pasek zostałby na pozycji z renderu. / EN: keep the track fill in sync with the value.
    const pct = maxSteps > minSteps ? ((stepsNow - minSteps) / (maxSteps - minSteps)) * 100 : 0;
    inp.style.background = sliderFillGradient(pct, '#4e9a3f', '#78c95a');
  });
}

const STYLE_ID = 'civ-empire-panel-css';
let root: HTMLDivElement | null = null;
let bodyEl: HTMLDivElement | null = null;
let getSnap: (() => EmpireDetailSnap) | null = null;
let open = false;
let pendingScrollSection: string | null = null;
/** RUNDA 2 scroll-reset (Evaluator werdykt dla `05328fe6`): ustawiana WYŁĄCZNIE w
 *  `showEmpireDetailPanel()`, tam gdzie wiadomo że to nowe otwarcie/zmiana bloku (nie
 *  zgadywana wewnątrz `render()`, bo `render()` nie odróżnia re-renderu tego samego widoku
 *  od otwarcia nowego — patrz `open` ustawiane PRZED `render()` w obu przypadkach). Panel
 *  zamknięty to `transform:translateX(100%)`, NIE `display:none`, więc `scrollTop` przeżywa
 *  zamknięcie — bez tej flagi ponowne otwarcie/zmiana bloku pokazywałaby scrollTop z
 *  poprzedniego, innego widoku. / EN: set ONLY in `showEmpireDetailPanel()`, at the one place
 *  that actually knows this is a fresh open / block change (not guessed inside `render()`,
 *  since `render()` can't tell a same-view re-render from a fresh open — `open` is set
 *  BEFORE `render()` in both cases). A closed panel is `transform:translateX(100%)`, NOT
 *  `display:none`, so `scrollTop` survives closing — without this flag, reopening / switching
 *  block would show the scrollTop left over from the previous, different view. */
let resetScrollOnNextRender = false;
/** C-PANEL=B (Maciej 2026-07-24): klik żetonu HUD otwiera panel z TYLKO jednym blokiem
 *  (żeby klik „Surowce" pokazywał magazyn, a nie całą ekonomię z Nauką). Trzymane między
 *  renderami (refresh nie resetuje widoku). null = pełny panel (wszystkie bloki). */
let activeSection: string | null = null;
/** P-MOC-PODZIAL-WIDOK (Maciej 2026-08-12): tryb widoku Rankingu Mocy — trzymany między
 *  renderami (refresh nie resetuje wyboru), tak jak `activeSection` wyżej. */
let mocViewMode: PowerRankingViewMode = 'total';

function blockForSection(section: string | null): EmpirePanelBlock {
  return empirePanelBlockForSection(section);
}

function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const css = `
${RESOURCE_CHIP_CSS}
.civ-emp-panel{position:fixed;top:0;right:0;bottom:0;width:min(404px,94vw);z-index:450;
  background:#141a24;border-left:1px solid #2b3543;color:#e8ebf0;
  box-shadow:-18px 0 44px rgba(0,0,0,0.45);
  font:13px/1.45 'Segoe UI',system-ui,-apple-system,sans-serif;
  display:flex;flex-direction:column;transform:translateX(100%);
  transition:transform .22s ease;pointer-events:none;}
.civ-emp-panel.open{transform:translateX(0);pointer-events:auto;}
.civ-emp-panel *{box-sizing:border-box;}
.civ-emp-hdr{display:flex;align-items:flex-start;gap:12px;padding:16px 16px 14px;
  border-bottom:1px solid #242c3a;background:#141a24;flex-shrink:0;}
.civ-emp-hdr-ic{flex:none;width:34px;height:34px;border-radius:50%;background:#1d2634;
  display:flex;align-items:center;justify-content:center;font-size:20px;line-height:1;
  overflow:hidden;}
.civ-emp-hdr-portrait{display:block;width:100%;height:100%;object-fit:cover;
  object-position:center top;border-radius:50%;}
.civ-emp-hdr-tx{flex:1;min-width:0;}
.civ-emp-civ-name{font-size:18px;font-weight:700;color:#e8ebf0;line-height:1.1;}
.civ-emp-civ-name.has-brand-tip{cursor:help;}
.civ-emp-civ-sub{display:none;}
.civ-emp-info-tip{display:inline-flex;align-items:center;justify-content:center;
  width:16px;height:16px;border-radius:50%;border:1px solid #3a4657;
  background:#1a2230;color:#9aa4b2;font-size:10px;font-weight:700;line-height:1;
  cursor:help;flex:none;vertical-align:middle;margin-left:6px;}
.civ-emp-info-tip:hover{color:#e8ebf0;border-color:#4a5668;}
.civ-emp-res-hdr-row{display:flex;align-items:center;gap:6px;margin-bottom:10px;}
.civ-emp-res-hdr-row .civ-emp-eyebrow{margin:0;}
.civ-emp-res-hdr-sub{font-size:11px;color:#7d8798;font-weight:400;letter-spacing:0;}
.civ-emp-res-hdr-ic{flex:none;width:14px;height:14px;display:flex;align-items:center;
  justify-content:center;color:#7d8798;}
.civ-emp-res-hdr-ic svg{width:100%;height:100%;display:block;}
.civ-emp-close{flex:none;width:30px;height:30px;border-radius:7px;border:1px solid #2f3947;
  background:#1a2230;color:#9aa4b2;font-size:15px;cursor:pointer;line-height:1;}
.civ-emp-close:hover{color:#e8ebf0;border-color:#3a4657;}
.civ-emp-body{flex:1;overflow-y:auto;}
.civ-emp-body::-webkit-scrollbar{width:10px;}
.civ-emp-body::-webkit-scrollbar-thumb{background:#2b3543;border-radius:6px;}
.civ-emp-body::-webkit-scrollbar-track{background:transparent;}
.civ-emp-sect{padding:14px 16px 4px;scroll-margin-top:8px;}
.civ-emp-sect.sep{margin-top:6px;border-top:1px solid #242c3a;padding-top:16px;}
.civ-emp-eyebrow{font-size:11px;letter-spacing:1.4px;color:#7d8798;font-weight:600;}
.civ-emp-title{font-size:14px;font-weight:700;color:#d9a441;margin-bottom:8px;}
.civ-emp-meta{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;}
.civ-emp-chip{border:1px solid #2b3543;border-radius:8px;padding:8px 10px;background:#171e2a;}
.civ-emp-chip .k{font-size:9px;text-transform:uppercase;letter-spacing:.06em;color:#7d8798;}
.civ-emp-chip .v{font-size:13px;font-weight:600;color:#e8ebf0;margin-top:2px;word-break:break-word;}
.civ-emp-chip .v.gold{color:#d9a441;}
.civ-emp-chip.wide{grid-column:1/-1;}
.civ-emp-bonus{font-size:12px;color:#b8c4d8;line-height:1.45;padding:6px 8px;margin-top:6px;
  border-left:2px solid #3a5572;background:#171e2a;border-radius:0 6px 6px 0;}
.civ-emp-bonus .tag{font-size:9px;color:#7a8a9a;text-transform:uppercase;margin-left:6px;}
.civ-emp-uchwaly{margin-top:10px;}
.civ-emp-uchwaly-title{font-size:10px;letter-spacing:1.1px;color:#d9a441;font-weight:600;margin-bottom:6px;}
.civ-emp-uchwala{font-size:12px;color:#d4e4f4;line-height:1.45;padding:8px 10px;margin-top:6px;
  border-left:3px solid #d9a441;background:#1a2430;border-radius:0 6px 6px 0;}
.civ-emp-uchwala .nm{font-weight:600;color:#e8ebf0;}
.civ-emp-uchwala .tag{font-size:9px;color:#a89060;text-transform:uppercase;margin-left:6px;}
.civ-emp-uchwala .fx{display:block;margin-top:4px;color:#b8c4d8;}
.civ-emp-moc-big{font-size:20px;font-weight:800;color:#d9a441;margin-top:8px;}
.civ-emp-moc-sub{font-size:12px;color:#9aa4b2;margin-top:3px;}
.civ-emp-moc-sub b{color:#d9a441;}
.civ-emp-two{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;}
.civ-emp-box{border:1px solid #2b3543;border-radius:8px;padding:10px 12px;background:#171e2a;}
.civ-emp-box .k{font-size:10px;letter-spacing:1px;color:#7d8798;font-weight:600;}
.civ-emp-box .v{font-size:14px;font-weight:700;margin-top:5px;color:#e8ebf0;}
.civ-emp-work-tax{margin-top:12px;}
.civ-emp-work-tax-controls{display:flex;gap:8px;align-items:center;margin-top:8px;}
.civ-emp-work-tax input[type=number]{width:100px;min-height:32px;padding:5px 8px;border:1px solid rgba(232,216,138,.3);
  border-radius:6px;background:#101722;color:#e8ebf0;font:inherit;color-scheme:dark;}
.civ-emp-work-tax input[type=number]:focus{outline:2px solid rgba(217,164,65,.55);outline-offset:1px;border-color:#d9a441;}
.civ-emp-work-tax button{min-height:32px;padding:5px 10px;border:1px solid rgba(217,164,65,.6);border-radius:6px;
  background:linear-gradient(180deg,#4a3b1c,#302817);color:#f0d57b;font:inherit;font-size:12px;font-weight:600;cursor:pointer;}
.civ-emp-work-tax button:hover:not(:disabled){background:linear-gradient(180deg,#5a4822,#3a301b);border-color:#e8d88a;}
.civ-emp-work-tax button:focus-visible{outline:2px solid #e8d88a;outline-offset:2px;}
.civ-emp-work-tax button:disabled{opacity:.45;cursor:not-allowed;}
.civ-emp-tbl{margin-top:14px;}
.civ-emp-tbl-h,.civ-emp-tbl-r{display:grid;grid-template-columns:1.35fr 0.5fr 0.55fr 0.5fr 0.5fr;
  column-gap:6px;}
.civ-emp-tbl-h{font-size:9.5px;letter-spacing:0.6px;color:#7d8798;font-weight:600;
  padding:0 0 8px;border-bottom:1px solid #242c3a;}
.civ-emp-tbl-h>div:not(:first-child){text-align:right;}
.civ-emp-tbl-r{align-items:baseline;padding:9px 0;border-bottom:1px solid #1f2733;}
.civ-emp-tbl-r .nm{font-size:12.5px;color:#e2e6ec;}
.civ-emp-tbl-r .src{font-size:10.5px;color:#6f7889;margin-top:2px;line-height:1.3;}
.civ-emp-tbl-r .qty{text-align:right;font-size:12.5px;color:#cfd5de;}
.civ-emp-tbl-r .wsp{text-align:right;font-size:12.5px;color:#9aa4b2;}
.civ-emp-tbl-r .pkt{text-align:right;font-size:12.5px;color:#d9a441;font-weight:700;}
.civ-emp-tbl-r .pct{text-align:right;font-size:12px;color:#8a93a4;}
.civ-emp-foot{font-size:10.5px;color:#6f7889;font-style:italic;line-height:1.4;margin-top:10px;}
.civ-emp-rank{font-size:13px;color:#cfd5de;line-height:1.9;}
.civ-emp-rank .you{display:flex;align-items:center;gap:6px;color:#d9a441;font-weight:700;margin-top:2px;}
.civ-emp-mocview{display:flex;gap:6px;margin-top:8px;}
.civ-emp-mocview-btn{flex:1;padding:6px 4px;border-radius:6px;border:1px solid #2b3543;
  background:#171e2a;color:#9aa4b2;font-size:11px;font-weight:600;cursor:pointer;text-align:center;}
.civ-emp-mocview-btn:hover{border-color:#3a4657;color:#cfd5de;}
.civ-emp-mocview-btn.active{background:rgba(217,164,65,0.16);border-color:#d9a441;color:#d9a441;}
/* P-SPICHLERZ-AUTO-ZYWIENIE-MASOWY-PRZYCISK-Q1: przycisk jednorazowej akcji "ustaw teraz"
   (nie toggle stanu) — wzorem broadcastPoziomRacjiToOwnerCities, ale dla autoWyzywienie. */
/* P-SPICHLERZ-AUTO-ZYWIENIE-PRZYCISK-TEKST-Q1: etykieta skrócona do samej nazwy funkcji, więc
   font 11.5px (dobrany pod DWUWIERSZOWY długi tekst) był teraz optycznie za drobny na pełną
   szerokość — 12.5px + line-height 1.2 + min-height trzymają tę samą wysokość przycisku co
   wcześniej, bez zmiany rytmu sekcji. */
.civ-emp-autofeed-btn{width:100%;margin-top:8px;padding:8px 10px;border-radius:6px;
  border:1px solid #2b3543;background:#171e2a;color:#78c95a;font-size:12.5px;font-weight:700;
  line-height:1.2;min-height:34px;cursor:pointer;text-align:center;}
.civ-emp-autofeed-btn:hover{border-color:#4e9a3f;background:rgba(78,154,63,0.14);}
/* P-SPICHLERZ-STOCKPILE-TOGGLE-BRANDBOOK-STYLE-Q1: przełącznik „Korzystaj z zapasów” w stylu
   brandbooka — kafelek jak .civ-emp-autofeed-btn (ta sama ramka, tło, hover), złoty akcent z tokenów
   brandu, pigułka WŁ/WYŁ. Input natywny ukryty wizualnie, fokus pokazany :has(:focus-visible). */
.civ-emp-stock{position:relative;display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin-top:8px;
  padding:8px 10px;border-radius:6px;border:1px solid #2b3543;background:#171e2a;cursor:pointer;
  user-select:none;transition:border-color .15s,background .15s;}
.civ-emp-stock:hover{border-color:#4e9a3f;background:rgba(78,154,63,0.14);}
.civ-emp-stock:has(.civ-emp-stock-input:focus-visible){outline:2px solid var(--civ-gold-primary,#e8d88a);outline-offset:2px;}
.civ-emp-stock-input{position:absolute;top:0;left:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;z-index:1;}
.civ-emp-stock-ic{flex:none;display:flex;color:var(--civ-gold-primary,#e8d88a);opacity:.55;}
.civ-emp-stock:has(.civ-emp-stock-input:checked) .civ-emp-stock-ic{opacity:1;}
.civ-emp-stock-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}
.civ-emp-stock-name{font-size:12.5px;font-weight:700;line-height:1.2;color:#9aa4b2;}
.civ-emp-stock:has(.civ-emp-stock-input:checked) .civ-emp-stock-name{color:#e8d88a;}
.civ-emp-stock-desc{font-size:10.5px;line-height:1.35;color:#8a94a4;}
.civ-emp-stock-pill{flex:none;position:relative;width:34px;height:18px;border-radius:999px;
  border:1px solid rgba(232,216,138,0.3);background:#0f141d;transition:background .15s,border-color .15s;}
.civ-emp-stock-pill::after{content:'';position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;
  background:#6f7889;transition:transform .15s,background .15s;}
.civ-emp-stock:has(.civ-emp-stock-input:checked) .civ-emp-stock-pill{
  background:linear-gradient(90deg,#4e9a3f,#78c95a);border-color:var(--civ-gold-primary,#e8d88a);
  box-shadow:0 0 0 1px rgba(232,216,138,0.45);}
.civ-emp-stock:has(.civ-emp-stock-input:checked) .civ-emp-stock-pill::after{transform:translateX(16px);background:#f4ecc4;}
.civ-emp-stock:has(.civ-emp-stock-input:not(:checked)){border-style:dashed;border-color:#262e3b;}
.civ-emp-stock:has(.civ-emp-stock-input:not(:checked)):hover{border-color:#4e9a3f;background:rgba(78,154,63,0.14);}
.civ-emp-resp{margin:12px 0 4px;padding:11px 14px;border-radius:8px;background:#1c2431;
  border:1px solid #2b3543;font-size:12.5px;color:#cfd5de;}
.civ-emp-resp b{color:#e8ebf0;}
.civ-emp-zrow{display:flex;justify-content:space-between;align-items:baseline;padding:10px 0;
  scroll-margin-top:8px;}
.civ-emp-zrow.brd{border-bottom:1px solid #1f2733;}
.civ-emp-zrow .lbl{font-size:13px;color:#e2e6ec;}
.civ-emp-zrow .val{white-space:nowrap;}
.civ-emp-zrow .val b{font-size:15px;color:#e8ebf0;}
.civ-emp-zrow .val b.gold{color:#d9a441;}
.civ-emp-zrow .val .d{margin-left:8px;}
.civ-emp-zrow .val .d.pos{color:#78c95a;}
.civ-emp-zrow .val .d.neg{color:#e07a7a;}
.civ-emp-zrow .val .d.z{color:#6f7889;}
.civ-emp-mini{border:1px solid #232b38;border-radius:7px;overflow:hidden;margin:2px 0 8px;
  scroll-margin-top:8px;}
.civ-emp-mini-scroll{overflow-x:auto;}
.civ-emp-mini-h,.civ-emp-mini-r{display:grid;padding:7px 10px;column-gap:6px;}
.civ-emp-mini-h{font-size:10px;letter-spacing:0.35px;color:#7d8798;font-weight:600;background:#1a2230;}
.civ-emp-mini-h-cell{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0;}
.civ-emp-mini-h-ic{display:inline-flex;align-items:center;justify-content:center;width:12px;height:12px;color:#9aa4b2;flex-shrink:0;}
.civ-emp-mini-h-ic svg{width:100%;height:100%;display:block;}
.civ-emp-mini-h-txt{font-size:9px;letter-spacing:0.25px;line-height:1.15;white-space:normal;word-break:break-word;}
.civ-emp-mini-r{font-size:12px;color:#cfd5de;}
.civ-emp-mini-r>div{min-width:0;}
.civ-emp-mini-r+.civ-emp-mini-r{border-top:1px solid #1f2733;}
/* — P-SUROWCE-BRAK-SZCZEGOLOW-ZUZYCIA punkt 2 (Maciej 2026-08-12) — filtr kolumn + wiersz
   podsumowania tabeli „Miasta" — */
.civ-emp-colfilter{display:flex;flex-wrap:wrap;gap:6px 14px;margin:2px 0 8px;padding:8px 10px;
  border:1px solid #232b38;border-radius:7px;background:#171e2a;}
.civ-emp-colchk{display:flex;align-items:center;gap:5px;font-size:11px;color:#b8c4d8;
  cursor:pointer;user-select:none;}
.civ-emp-colchk input{accent-color:#d9a441;cursor:pointer;margin:0;}
.civ-emp-mini-summary{background:#1a2230;font-weight:700;color:#d9a441;
  border-top:1px solid #3a4657;}
.civ-emp-bar{height:10px;border-radius:6px;background:#1f2733;overflow:hidden;margin:2px 0 10px;}
.civ-emp-bar .fill{height:100%;background:linear-gradient(90deg,#4e9a3f,#78c95a);}
.civ-emp-bar .fill.warn{background:linear-gradient(90deg,#6a4010,#d9a441);}
.civ-emp-bar .fill.low{background:linear-gradient(90deg,#5a2020,#e07a7a);}
.civ-emp-note{font-size:11.5px;color:#9aa4b2;line-height:1.5;margin-bottom:8px;}
.civ-emp-note b{color:#e8ebf0;}
.civ-emp-kult-line{font-size:12.5px;color:#cfd5de;margin-bottom:4px;}
.civ-emp-kult-line b{color:#e8ebf0;}
.civ-emp-kult-line.muted{font-size:12px;color:#9aa4b2;}
.civ-emp-kult-line.gold{font-size:12px;color:#d9a441;}
.civ-emp-empty{font-size:12px;color:#8a93a4;padding:8px 0;}
.civ-emp-mass{margin-top:12px;padding:11px 10px 9px;border:1px solid #2b3543;border-radius:8px;
  background:#171e2a;}
.civ-emp-mass-hd{display:flex;align-items:baseline;justify-content:space-between;gap:8px;}
.civ-emp-mass-title{font-size:13px;font-weight:700;color:#d9a441;}
.civ-emp-mass-sub{font-size:10.5px;color:#7d8798;text-align:right;}
.civ-emp-mass-counters{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:8px;}
.civ-emp-mass-counter{padding:7px 8px;border:1px solid #2b3543;border-radius:6px;background:#141a24;}
.civ-emp-mass-counter .k{font-size:9px;letter-spacing:.55px;color:#7d8798;}
.civ-emp-mass-counter .v{font-size:14px;font-weight:800;color:#e8ebf0;margin-top:2px;}
.civ-emp-mass-pool{font-size:10.5px;color:#9aa4b2;margin:8px 0 2px;line-height:1.45;}
.civ-emp-mass-batch{margin:8px 0;padding:0 2px;}
.civ-emp-mass-batch button{width:100%;border:1px solid rgba(217,164,65,.65);border-radius:5px;background:#1a2230;color:#e8d88a;
  font:inherit;font-weight:700;padding:6px 8px;cursor:pointer;}
.civ-emp-mass-batch button:hover:not(:disabled){background:#263246;}
.civ-emp-mass-batch button:disabled{opacity:.45;cursor:not-allowed;}
.civ-emp-mass-batch-message{min-height:1.2em;padding:0 2px;font-size:11px;color:#e8d88a;}
.civ-emp-mass-city{padding:9px 0 8px;border-top:1px solid #242c3a;}
.civ-emp-mass-city:first-of-type{margin-top:7px;}
.civ-emp-mass-city-hd{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:6px;}
.civ-emp-mass-city-name{font-size:12px;font-weight:700;color:#e2e6ec;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.civ-emp-mass-queue{font-size:10px;color:#9aa4b2;white-space:nowrap;}
.civ-emp-mass-empty{font-size:11px;color:#8a93a4;padding:6px 0 2px;}
.civ-emp-mass-city-recruit-list.civ-cs{position:relative;inset:auto;z-index:auto;display:block;pointer-events:auto;
  width:auto;height:auto;max-width:none;min-width:0;font-size:13px;overflow:visible;}
.civ-emp-mass-city-recruit-list .civ-cs-drawer{width:auto;max-width:none;min-width:0;height:auto;overflow:visible;}
.civ-emp-mass-city-recruit-list .civ-cs-res-strip{font-size:.82em;}
.civ-emp-mass-city-recruit-list .unit-recruit-compact-row{font-size:1em;}
.civ-emp-mass-rally{margin:10px 0;padding:8px;border:1px solid #2b3543;border-radius:7px;background:rgba(20,26,36,.68);}
.civ-emp-mass-rally button{border:1px solid #49566a;border-radius:5px;background:#1a2230;color:#e8ebf0;font:inherit;font-size:11px;padding:6px 9px;cursor:pointer;}
.civ-emp-mass-rally button:hover:not(:disabled){background:#263246;}
.civ-emp-mass-rally button:disabled{opacity:.5;cursor:not-allowed;}
.civ-emp-backdrop{position:fixed;inset:0;z-index:449;background:rgba(0,0,0,0.35);
  opacity:0;pointer-events:none;transition:opacity .2s;}
.civ-emp-backdrop.open{opacity:1;pointer-events:auto;}

/* — MAGAZYN PAŃSTWA (surowce) — SUROW-UI-A1 (Maciej 2026-07-24) — */
.civ-emp-res-lbl{font-size:10.5px;letter-spacing:1px;text-transform:uppercase;color:#7d8798;
  font-weight:600;margin:14px 0 8px;padding-bottom:6px;border-bottom:1px solid #242c3a;}
.civ-emp-res-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px;}
.civ-emp-res-card{border:1px solid #2b3543;border-radius:8px;padding:10px 11px;background:#171e2a;
  display:flex;flex-direction:column;gap:8px;cursor:default;}
.civ-emp-res-card.bad{border-color:#4a2a2a;}
.civ-emp-res-card.warn{border-color:#4a3a1a;}
.civ-emp-res-top{display:flex;align-items:center;gap:8px;}
.civ-emp-res-ic{flex:none;line-height:1;width:18px;height:18px;display:flex;
  align-items:center;justify-content:center;color:#cfd5de;}
.civ-emp-res-ic svg{width:100%;height:100%;display:block;}
.civ-emp-res-nm{flex:1;min-width:0;}
.civ-emp-res-nm .nm{font-size:12.5px;font-weight:600;color:#e2e6ec;}
.civ-emp-res-amt{display:flex;align-items:baseline;gap:5px;font-variant-numeric:tabular-nums;}
.civ-emp-res-amt .cur{font-size:15px;font-weight:700;color:#e8ebf0;}
.civ-emp-res-amt .cap{font-size:11px;color:#7d8798;}
/* Plakietka stanu = kolor + SŁOWO (decyzja Designera 2026-08-14 pkt 4) — nigdy sam kolor ramki.
   / EN: state badge = colour + WORD, never colour alone. */
.civ-emp-res-flag-pill{margin-left:auto;font-size:9.5px;font-weight:700;letter-spacing:.03em;
  text-transform:uppercase;padding:2px 6px;border-radius:999px;white-space:nowrap;flex:none;}
.civ-emp-res-flag-pill.warn{color:#d9a441;background:rgba(217,164,65,.14);}
.civ-emp-res-flag-pill.bad{color:#e07a7a;background:rgba(224,122,122,.14);}
.civ-emp-res-flag-note{font-size:10px;line-height:1.3;font-weight:600;margin-top:-2px;}
.civ-emp-res-flag-note.warn{color:#d9a441;}
.civ-emp-res-flag-note.bad{color:#e07a7a;}
/* — T6 (R-HANDEL-SZLAKI-PRZEBUDOWA-Q1): druga linia komórki DOCHÓD w tabelach tras —
   składnik 5% za budynek handlowy pokazany OSOBNO od składnika dystansowego. Typografia
   1:1 z .civ-emp-res-flag-note wyżej (10px / 1.3 / 600) i te same dwa kolory stanu,
   których panel używa wszędzie: #78c95a = naliczone teraz, #d9a441 = czeka/ostrzeżenie.
   / EN: second line of the DOCHÓD cell — the 5% component shown apart from the distance
   one; typography and state colours reuse the panel's existing pair. */
.civ-emp-route-split{display:block;font-size:10px;line-height:1.3;font-weight:600;margin-top:1px;
  white-space:normal;overflow-wrap:anywhere;}
.civ-emp-route-split.on{color:#78c95a;}
.civ-emp-route-split.off{color:#d9a441;}
.civ-emp-res-bar{height:6px;border-radius:999px;background:#1f2733;overflow:hidden;}
.civ-emp-res-bar>span{display:block;height:100%;border-radius:999px;}
.civ-emp-res-bar.good>span{background:linear-gradient(90deg,#4e9a3f,#78c95a);}
.civ-emp-res-bar.warn>span{background:linear-gradient(90deg,#6a4010,#d9a441);}
.civ-emp-res-bar.bad>span{background:linear-gradient(90deg,#5a2020,#e07a7a);}
/* — P-SUROWCE-BRAK-SZCZEGOLOW-ZUZYCIA (Maciej 2026-08-12) — rozwinięcie „Zobacz szczegóły" — */
.civ-emp-res-usage{margin-top:2px;}
.civ-emp-res-usage>summary{list-style:none;cursor:pointer;font-size:10.5px;color:#8ec5ff;
  font-weight:600;user-select:none;}
.civ-emp-res-usage>summary::-webkit-details-marker{display:none;}
.civ-emp-res-usage>summary::before{content:'▸ ';}
.civ-emp-res-usage[open]>summary::before{content:'▾ ';}
.civ-emp-res-usage-body{margin-top:6px;padding:8px 9px;border-radius:6px;background:rgba(15,20,28,.55);
  display:flex;flex-direction:column;gap:3px;}
.civ-emp-res-usage-row{display:flex;justify-content:space-between;gap:8px;font-size:11px;
  font-variant-numeric:tabular-nums;color:#b8c4d8;}
.civ-emp-res-usage-row .v{color:#e07a7a;font-weight:600;}
/* — R-WEB-UI-RESOURCE-SOURCE-LEDGER-UI-AND-REST-Q1 (partia 4): „Skąd zapasy” na karcie surowca — */
.civ-emp-res-skad{margin-top:4px;}
.civ-emp-res-skad>summary{list-style:none;cursor:pointer;font-size:10.5px;color:#8ec5ff;font-weight:600;user-select:none;}
.civ-emp-res-skad>summary::-webkit-details-marker{display:none;}
.civ-emp-res-skad>summary::before{content:'▸ ';}
.civ-emp-res-skad[open]>summary::before{content:'▾ ';}
.civ-emp-res-skad-body{margin-top:6px;padding:8px 9px;border-radius:6px;background:rgba(15,20,28,.55);
  display:flex;flex-direction:column;gap:3px;}
.civ-emp-res-skad-row{display:flex;justify-content:flex-start;gap:8px;font-size:11px;
  font-variant-numeric:tabular-nums;color:#b8c4d8;}
.civ-emp-res-skad-row .v{font-weight:600;min-width:44px;text-align:right;}
.civ-emp-res-skad-row.gain .v{color:#8fd694;}
.civ-emp-res-skad-row.loss .v{color:#e07a7a;}
.civ-emp-res-skad-note{font-size:10px;color:#8f9bb0;margin-top:2px;}
.civ-emp-res-usage-row.total{margin-top:2px;padding-top:4px;border-top:1px solid rgba(255,255,255,.1);
  font-weight:700;color:#cfd5de;}
.civ-emp-res-usage-row.total .v{color:#e07a7a;}
.civ-emp-res-usage-note{margin-top:5px;font-size:10px;line-height:1.4;color:#7d8798;}
.civ-emp-res-gn{margin-top:3px;font-size:11px;line-height:1.3;color:#9aa4b5;}
.civ-emp-res-gn b{font-weight:700;}
.civ-emp-res-gn.good b.net{color:#78c95a;}
.civ-emp-res-gn.warn b.net{color:#d9a441;}
.civ-emp-res-gn.bad b.net{color:#e07a7a;}
.civ-emp-res-usage-note b{color:#78c95a;}
.civ-emp-res-foodnote{margin:14px 0 4px;padding:10px 12px;border-radius:8px;border:1px dashed #2b3543;
  background:rgba(142,197,255,.05);font-size:12px;color:#b8c4d8;display:flex;gap:9px;
  align-items:flex-start;}
.civ-emp-res-foodnote .k{color:#8ec5ff;font-weight:700;flex:none;}
.civ-emp-res-foodnote b{color:#cfd5de;}
.civ-emp-res-legend{display:flex;gap:14px;flex-wrap:wrap;padding-top:10px;margin-top:10px;
  border-top:1px solid #242c3a;font-size:11px;color:#7d8798;}
.civ-emp-res-legend span{display:flex;align-items:center;gap:6px;}
.civ-emp-res-legend i{width:18px;height:6px;border-radius:999px;display:inline-block;}
.civ-emp-res-legend i.good{background:linear-gradient(90deg,#4e9a3f,#78c95a);}
.civ-emp-res-legend i.warn{background:linear-gradient(90deg,#6a4010,#d9a441);}
.civ-emp-res-legend i.bad{background:linear-gradient(90deg,#5a2020,#e07a7a);}
/* Podpis hero Surowców — semantyka kolorów TYLKO w tej sekcji (osobna klasa obok
   .civ-emp-hero-sub, żeby nie ruszać podpisów hero w pozostałych zakładkach).
   / EN: Resources hero sub-caption — colour semantics scoped to this section only. */
.civ-emp-res-sub b.good{color:#78c95a;}
.civ-emp-res-sub b.warn{color:#d9a441;}
.civ-emp-res-sub b.bad{color:#e07a7a;}
/* Kubełek „bez zmian" (tempo = 0) — szary neutralny #9aa4b2, ten sam odcień, którego plik
   używa dla wartości bez wydźwięku (podpisy hero, noty italic). NIE zielony: zerowe tempo
   nie jest sukcesem, a przy poprzednim liczeniu wpadało do „rośnie" i zawyżało ten licznik.
   / EN: "no change" bucket (rate = 0) — the file's existing neutral gray, deliberately NOT
   green: a zero rate is not growth, yet it used to be counted as such. */
.civ-emp-res-sub b.neutral{color:#9aa4b2;}

/* — R-DESIGN-11-ZAKLADEK faza 1 (Maciej 2026-08-13) — klasy uogólnione z sekcji Moc na
   wszystkie 11 zakładek panelu (§4 handoffu designera), pierwsze użycie: Skarbiec — */
.civ-emp-hero{font-size:20px;font-weight:800;color:#d9a441;margin-top:8px;}
.civ-emp-hero.pos{color:#d9a441;}
.civ-emp-hero.neg{color:#e07a7a;}
.civ-emp-hero-sub{font-size:12px;color:#9aa4b2;margin-top:3px;}
.civ-emp-hero-sub b{color:#d9a441;}
.civ-emp-alert{margin-top:12px;padding:10px 12px;border-radius:8px;border:1px solid #4a2a2a;
  background:rgba(224,122,122,.07);font-size:12px;color:#e6c4c4;line-height:1.45;}
.civ-emp-alert b{color:#e07a7a;}
/* Wariant OSTRZEGAWCZY (żółty) — zdarzenie NADCHODZĄCE, nie trwające. Odtwarza rozróżnienie
   dwóch poziomów pilności, które istniało przed reskinem (np. „Głód wojska" = czerwony,
   „Głód wojska za N tur" = żółty) i zostało wtedy spłaszczone do jednego czerwonego stylu.
   Kolory to ta sama para semantyczna „warn", której plik używa wszędzie indziej: #d9a441
   z obwódką #4a3a1a i tłem rgba(217,164,65,…) — patrz .civ-emp-res-card.warn / .civ-emp-bar
   .fill.warn. / EN: WARNING variant (amber) for an UPCOMING event, restoring the two urgency
   levels that existed before the reskin flattened both into the red alert. Uses the same
   semantic "warn" palette the rest of the file already uses. */
.civ-emp-alert.warn{border-color:#4a3a1a;background:rgba(217,164,65,.07);color:#e6dcc4;}
.civ-emp-alert.warn b{color:#d9a441;}
/* — R-DESIGN-11-ZAKLADEK faza 3 (§4 handoffu designera) — wiersz kategorii z checkboxem.
   Odznaczony GAŚNIE (modyfikator .off), NIE znika — gracz ma widzieć, co sam odznaczył
   (§6 handoffu: „Odznaczone pozycje gasną (nie znikają) i wypadają z sumy"). Pierwsze użycie:
   typy surowca w zakładce Miasto. / EN: category row with a checkbox; unchecked rows DIM
   instead of disappearing, so the player can see what they switched off, and drop out of the sum. */
.civ-emp-grp-row{display:flex;align-items:center;gap:9px;padding:8px 10px;border:1px solid #2b3543;
  border-radius:7px;background:#171e2a;cursor:pointer;user-select:none;}
.civ-emp-grp-row input{accent-color:#d9a441;cursor:pointer;margin:0;flex:none;}
.civ-emp-grp-row .nm{flex:1;min-width:0;font-size:12px;color:#e2e6ec;}
.civ-emp-grp-row .qty{font-size:11px;color:#7d8798;font-variant-numeric:tabular-nums;}
.civ-emp-grp-row .val{font-size:12px;color:#d9a441;font-weight:700;font-variant-numeric:tabular-nums;
  min-width:58px;text-align:right;}
.civ-emp-grp-row.off .nm{color:#8a93a4;}
.civ-emp-grp-row.off .val{color:#7d8798;font-weight:600;}
.civ-emp-grp-list{display:flex;flex-direction:column;gap:4px;}
/* Wiersz „CAŁA CYWILIZACJA" pod listą kategorii — nazwa wprost z §6 handoffu (NIE „SUMA"). */
.civ-emp-grp-sum{display:flex;align-items:center;gap:9px;padding:9px 10px;border-radius:7px;
  background:#1a2230;border:1px solid #3a4657;}
.civ-emp-grp-sum .nm{flex:1;font-size:12px;font-weight:700;color:#d9a441;}
.civ-emp-grp-sum .val{font-size:13px;font-weight:800;color:#d9a441;font-variant-numeric:tabular-nums;}
.civ-emp-slider{-webkit-appearance:none;-moz-appearance:none;appearance:none;width:100%;height:8px;
  border-radius:999px;cursor:pointer;margin:0 0 6px;background:#1f2733;display:block;}
.civ-emp-slider::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;
  border-radius:50%;border:2px solid #141a24;box-shadow:0 1px 4px rgba(0,0,0,.6);cursor:pointer;
  background:#d9a441;}
.civ-emp-slider::-moz-range-thumb{width:14px;height:14px;border-radius:50%;border:2px solid #141a24;
  box-shadow:0 1px 4px rgba(0,0,0,.6);cursor:pointer;background:#d9a441;}
.civ-emp-slider::-moz-range-track{height:8px;border-radius:999px;background:transparent;}
/* Rozbite na OSOBNE regułki -webkit/-moz per wariant (Evaluator, Panel 11 zakladek Faza 1
   Skarbiec, 6afdde92): łączenie ::-webkit-slider-thumb i ::-moz-range-thumb w JEDNEJ liście
   selektorów unieważnia CAŁĄ regułę w OBU przeglądarkach (nieznany pseudo-element jednego
   dostawcy psuje parsowanie selektora dla drugiego) — dowód CSSOM: z 7 zapisanych regułek
   przyjęte tylko 2 (gold, jedyna bez konfliktu). 8 regułek zamiast 4, po jednej per dostawca.
   / EN: split into SEPARATE -webkit/-moz rules per variant — combining ::-webkit-slider-thumb
   and ::-moz-range-thumb in ONE selector list invalidates the WHOLE rule in BOTH browsers
   (an unknown vendor pseudo-element breaks selector parsing for the other vendor too). */
.civ-emp-slider.gold::-webkit-slider-thumb{background:#d9a441;}
.civ-emp-slider.gold::-moz-range-thumb{background:#d9a441;}
.civ-emp-slider.blue::-webkit-slider-thumb{background:#8ec5ff;}
.civ-emp-slider.blue::-moz-range-thumb{background:#8ec5ff;}
.civ-emp-slider.neutral::-webkit-slider-thumb{background:#9aa4b2;}
.civ-emp-slider.neutral::-moz-range-thumb{background:#9aa4b2;}
.civ-emp-slider.green::-webkit-slider-thumb{background:#78c95a;}
.civ-emp-slider.green::-moz-range-thumb{background:#78c95a;}
/* Etykiety suwaków (Skarb/Nauka/Zamożność) — zakresowane pod .civ-emp-slider-label, żeby NIE
   kolidować z niepowiązanymi .gold/.blue z innych komponentów (.civ-emp-chip .v.gold itp.).
   / EN: slider labels — scoped under .civ-emp-slider-label so they don't collide with
   unrelated .gold/.blue selectors from other components. */
.civ-emp-slider-label.gold{color:#d9a441;}
.civ-emp-slider-label.blue{color:#8ec5ff;}
.civ-emp-slider-label.neutral{color:#cfd5de;}
/* P-PRACA-SPLIT-UI-JEDEN-SUWAK-Q1 (Maciej 2026-08-22) — „PODZIAŁ PRACY" jako JEDEN suwak pełnej
   szerokości: wiersz etykiet nad torem (Ulepszenia po lewej / Budynki po prawej, po tej samej
   stronie co ich odcinek gradientu) i klikalne znaczniki krańców pod torem. Wszystko zakresowane
   pod .civ-emp-praca-split-*, żeby nie ruszyć pozostałych suwaków panelu.
   EN: "LABOR SPLIT" as ONE full-width slider — label row above the track (Upgrades left /
   Buildings right, each on the side of its own gradient segment) and clickable end markers below
   it. Everything scoped under .civ-emp-praca-split-* so no other slider in the panel is affected. */
.civ-emp-praca-split-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;
  margin:0 0 7px;font-size:12px;font-weight:600;}
.civ-emp-praca-split-head b{font-size:13px;font-weight:800;font-variant-numeric:tabular-nums;}
.civ-emp-praca-split-ends{display:flex;align-items:center;justify-content:space-between;gap:10px;}
.civ-emp-praca-split-end{-webkit-appearance:none;appearance:none;font:inherit;font-size:10px;
  font-weight:700;letter-spacing:0.5px;line-height:1.2;font-variant-numeric:tabular-nums;
  padding:3px 9px;border-radius:999px;border:1px solid #2b3543;background:#1a2230;color:#8a93a4;
  cursor:pointer;}
.civ-emp-praca-split-end:hover{background:#222c3c;border-color:#5a6879;color:#e8ebf0;}
.civ-emp-praca-split-end.on{background:#222c3c;border-color:#5a6879;color:#e8ebf0;}
/* — R-DESIGN-11-ZAKLADEK klatka 4 (Maciej 2026-08-13) — SPICHLERZ CENTRALNY, oba stany makiety
   (A: zapas zdrowy, B: realny deficyt). Wszystko zakresowane pod .civ-emp-sp-*, żeby reskin
   tej jednej zakładki nie ruszył pozostałych sekcji panelu.
   EN: GRANARY tab, both mockup states; everything scoped under .civ-emp-sp-* so this one tab's
   reskin cannot leak into the other sections of the panel. */
.civ-emp-sp-eyebrow{display:flex;align-items:center;gap:6px;}
.civ-emp-sp-eyebrow-ic{display:inline-flex;align-items:center;justify-content:center;width:14px;
  height:14px;color:#7d8798;flex:none;}
.civ-emp-sp-eyebrow-ic svg{width:100%;height:100%;display:block;}
.civ-emp-sp-hero{display:flex;align-items:baseline;gap:8px;}
.civ-emp-sp-hero .cap{font-size:13px;color:#7d8798;font-weight:600;}
.civ-emp-sp-hero .ic{display:inline-flex;align-items:center;justify-content:center;width:16px;
  height:16px;align-self:center;flex:none;color:#d9a441;}
.civ-emp-sp-hero.neg .ic{color:#e07a7a;}
.civ-emp-sp-hero .ic svg{width:100%;height:100%;display:block;}
.civ-emp-hero-sub b.pos{color:#78c95a;}
.civ-emp-hero-sub b.neg{color:#e07a7a;}
.civ-emp-sp-bar{margin:10px 0;}
/* Stan alarmowy przy zapasie 0: sama szerokość 0% dałaby pusty tor, nieodróżnialny od stanu „brak
   danych". Makieta (klatka 4B) rysuje w tym miejscu czerwony ślad — minimalna szerokość zapewnia,
   że alarm jest widoczny. Nie zmienia żadnej liczby, tylko widoczność paska.
   EN: alarm state at zero stock — a bare 0% width would render an empty track indistinguishable
   from "no data"; the mockup draws a red sliver here. No number changes, only bar visibility. */
.civ-emp-sp-bar .fill.low{min-width:3%;}
.civ-emp-sp-alert{display:flex;gap:9px;align-items:flex-start;margin-bottom:8px;}
.civ-emp-sp-alert-ic{display:inline-flex;align-items:center;justify-content:center;width:16px;
  height:16px;flex:none;margin-top:1px;}
.civ-emp-sp-alert-ic svg{width:100%;height:100%;display:block;}
.civ-emp-alert b.n{color:#e8ebf0;}
.civ-emp-sp-row{padding:6px 0;}
.civ-emp-sp-row .val .d{font-weight:600;font-variant-numeric:tabular-nums;}
.civ-emp-sp-sum{font-variant-numeric:tabular-nums;}
.civ-emp-sp-city-nm{display:flex;align-items:center;gap:5px;min-width:0;}
.civ-emp-sp-city-nm>span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.civ-emp-sp-unfed-ic{display:inline-flex;align-items:center;justify-content:center;width:11px;
  height:11px;flex:none;}
.civ-emp-sp-unfed-ic svg{width:100%;height:100%;display:block;}
/* Kolumny liczbowe (PRODUKCJA / KOSZT RACJI / BILANS / WZROST%) do prawej we WSZYSTKICH wierszach
   — nagłówek, dane i SUMA — jak w tabeli per miasto Skarbca.
   EN: numeric columns right-aligned in ALL rows, as in the Treasury per-city table. */
.civ-emp-sp-city-tbl .civ-emp-mini-h-cell:nth-child(n+2){align-items:flex-end;text-align:right;}
/* Nagłówki tej tabeli w JEDNEJ linii — przy 404px „PRODUKCJA" i „WZROST%" łamały się na dwie
   linie i rozpychały wiersz nagłówka. / EN: single-line headers — at 404px "PRODUKCJA" and
   "WZROST%" wrapped onto two lines and inflated the header row. */
.civ-emp-sp-city-tbl .civ-emp-mini-h-txt{white-space:nowrap;letter-spacing:0.1px;}
.civ-emp-sp-city-tbl .civ-emp-mini-r>div:nth-child(n+2){text-align:right;
  font-variant-numeric:tabular-nums;}
.civ-emp-sp-slider-card{margin-top:8px;padding:11px 12px 12px;background:#171e2a;}
.civ-emp-sp-slider-hd{display:flex;align-items:baseline;gap:8px;margin-bottom:7px;}
.civ-emp-sp-slider-hd .civ-emp-slider-label{flex:1;font-size:12px;color:#cfd5de;}
.civ-emp-sp-slider-hd>span:last-child{font-size:13px;font-weight:700;color:#e8ebf0;}
.civ-emp-tbl-sum{display:grid;column-gap:6px;align-items:baseline;padding:11px 0 9px;}
.civ-emp-tbl-sum>div:first-child{font-size:13px;color:#e8ebf0;font-weight:700;}
.civ-emp-tbl-sum>div:last-child{text-align:right;font-size:15px;color:#d9a441;font-weight:800;}
.civ-emp-tbl-sum>div:last-child.pos{color:#d9a441;}
.civ-emp-tbl-sum>div:last-child.neg{color:#e07a7a;}
/* Tabela per miasto Skarbca — kolumny liczbowe (DO SKARBCA / UTRZYMANIE) wyrównane do prawej we
   WSZYSTKICH wierszach (nagłówek + dane + SUMA), spójnie z makietą — poprzednio tylko wiersz
   SUMA miał text-align:right inline, wiersze danych były do lewej. Zakresowane pod
   .civ-emp-skarbiec-city-tbl, żeby nie ruszać innych tabel .civ-emp-mini w panelu.
   / EN: Treasury per-city table — numeric columns right-aligned in ALL rows (header + data +
   SUM), consistent with the mockup — previously only the SUM row had inline text-align:right.
   Scoped under .civ-emp-skarbiec-city-tbl so other .civ-emp-mini tables are untouched. */
.civ-emp-skarbiec-city-tbl .civ-emp-mini-h-cell:nth-child(2),
.civ-emp-skarbiec-city-tbl .civ-emp-mini-h-cell:nth-child(3){align-items:flex-end;text-align:right;}
.civ-emp-skarbiec-city-tbl .civ-emp-mini-r>div:nth-child(2),
.civ-emp-skarbiec-city-tbl .civ-emp-mini-r>div:nth-child(3){text-align:right;}
/* RECYDYWA naprawy wyżej — Faza 2 (Praca/Nauka/Religia, 9a539197) stworzyła 3 NOWE tabele per
   miasto i żadnej nie dała analogicznej klasy: dane wyrównane do lewej (start), wiersz SUMA
   do prawej (inline) — dwie konwencje w jednej tabeli, ten sam defekt co Skarbiec przed
   naprawą wyżej. Praca/Nauka: wszystkie kolumny liczbowe do prawej (nagłówek + dane), spójnie
   z SUMĄ. Religia: tylko WYZNAWCY jest liczbą — RELIGIA to nazwa (tekst), zostaje do lewej,
   zgodnie z makietą (klatka 11, kolumna RELIGIA bez text-align:right).
   / EN: RELAPSE of the fix above — Phase 2 (Labor/Science/Religion, 9a539197) created 3 NEW
   per-city tables and gave none of them an analogous class: data rows left-aligned (start), SUM
   row right-aligned (inline) — two conventions in one table, same defect as Treasury before its
   fix above. Labor/Science: all numeric columns right-aligned (header + data), consistent with
   SUM. Religion: only WYZNAWCY (adherents) is numeric — RELIGIA is a name (text) and stays left,
   matching the mockup (frame 11, RELIGIA column has no text-align:right). */
.civ-emp-praca-city-tbl .civ-emp-mini-h-cell:nth-child(2),
.civ-emp-praca-city-tbl .civ-emp-mini-h-cell:nth-child(3){align-items:flex-end;text-align:right;}
.civ-emp-praca-city-tbl .civ-emp-mini-r>div:nth-child(2),
.civ-emp-praca-city-tbl .civ-emp-mini-r>div:nth-child(3){text-align:right;}
.civ-emp-nauka-city-tbl .civ-emp-mini-h-cell:nth-child(2){align-items:flex-end;text-align:right;}
.civ-emp-nauka-city-tbl .civ-emp-mini-r>div:nth-child(2){text-align:right;}
.civ-emp-religia-city-tbl .civ-emp-mini-h-cell:nth-child(3){align-items:flex-end;text-align:right;}
.civ-emp-religia-city-tbl .civ-emp-mini-r>div:nth-child(3){text-align:right;}
/* Armia (faza 3, klatka 7 makiety) — tabela rekrutów per miasto: MIASTO tekstem do lewej,
   4 kolumny liczbowe (REKRUCI / MAX / ODNOWA / JEDN.) do prawej w nagłówku, danych i wierszu
   RAZEM — ta sama konwencja co Skarbiec/Praca/Nauka wyżej, bez powtarzania inline styli.
   / EN: Army (phase 3, mockup frame 7) — per-city recruit table: CITY column left, the 4
   numeric columns right-aligned across header, data and the RAZEM row — same convention as
   Treasury/Labor/Science above, with no repeated inline styles. */
.civ-emp-armia-rekr-tbl .civ-emp-mini-h-cell:nth-child(n+2){align-items:flex-end;text-align:right;}
.civ-emp-armia-rekr-tbl .civ-emp-mini-r>div:nth-child(n+2){text-align:right;}
/* Nagłówek sekcji z JEDNĄ ikoną zasobu obok tekstu (Armia: „Zaopatrzenie wojska" + res-food).
   §5 handoffu designera: ikona pojawia się raz, przy nagłówku — nigdy per wiersz tabeli.
   / EN: section heading with ONE resource icon next to the text (Army: "Zaopatrzenie wojska" +
   res-food). Designer handoff §5: the icon appears once, at the heading — never per table row. */
.civ-emp-lbl-ic{display:flex;align-items:center;gap:6px;}

/* — R-DESIGN-11-ZAKLADEK faza 2 (Maciej 2026-08-1x) — Praca/Nauka/Religia (§4 handoffu
   designera: .civ-emp-split2 = "pasek podziału na dwa strumienie", Praca budynki/pula, Religia
   własna/obca) — */
.civ-emp-split2{display:flex;height:12px;border-radius:999px;overflow:hidden;background:#1f2733;
  margin-top:12px;}
.civ-emp-split2>span{display:block;height:100%;}
.civ-emp-relig-medallion{flex:none;width:44px;height:44px;border-radius:9px;background:#1d2634;
  border:1px solid #d9a441;display:flex;align-items:center;justify-content:center;}
.civ-emp-relig-medallion svg{width:24px;height:24px;display:block;}
.civ-emp-relig-name{display:block;font-size:18px;font-weight:800;color:#d9a441;line-height:1.15;}
.civ-emp-relig-sub{display:block;font-size:11px;color:#7d8798;margin-top:2px;}
.civ-emp-relig-fx-hdr{font-size:10.5px;letter-spacing:1px;text-transform:uppercase;color:#7d8798;
  font-weight:600;margin:14px 0 8px;padding-bottom:6px;border-bottom:1px solid #242c3a;}
.civ-emp-relig-fx{display:flex;flex-direction:column;gap:3px;padding:9px 10px;border-radius:7px;
  background:#1c2431;border:1px solid #2b3543;}
.civ-emp-relig-fx-row{display:flex;justify-content:space-between;font-size:11.5px;color:#b8c4d8;}
.civ-emp-relig-fx-row .v{color:#78c95a;font-weight:600;}
.civ-emp-relig-fx-row .v.neutral{color:#cfd5de;}

/* — R-DESIGN-11-ZAKLADEK faza 3 (Maciej 2026-08-14) — Kultura, klatka 10. Lista progów
   zasięgu granic jako STANY (.civ-emp-thr z §4 handoffu designera), nie jako zdanie o
   procencie: .done = próg już osiągnięty (wygaszony, status zielony), .now = próg bieżący
   (złote tło rgba(217,164,65,.16) — ten sam akcent co aktywny .civ-emp-mocview-btn — i procent
   dojścia), .next = próg przyszły (ramka przerywana, bez wartości).
   / EN: Culture tab, frame 10. Border-range thresholds rendered as STATES (.civ-emp-thr from
   §4 of the designer handoff) instead of a sentence about a percentage: .done = already
   reached (dimmed, green status), .now = current threshold (gold rgba(217,164,65,.16) tint —
   same accent as the active .civ-emp-mocview-btn — plus progress percentage), .next = future
   threshold (dashed border, no value). */
.civ-emp-thr-list{display:flex;flex-direction:column;gap:4px;margin-bottom:8px;}
.civ-emp-thr{display:flex;align-items:center;gap:9px;padding:7px 10px;border-radius:7px;
  background:#171e2a;border:1px solid #2b3543;}
.civ-emp-thr .lbl{flex:1;min-width:0;font-size:12px;color:#8a93a4;}
.civ-emp-thr .st{font-size:11px;font-weight:700;color:#78c95a;flex-shrink:0;}
.civ-emp-thr.now{background:rgba(217,164,65,.16);border-color:#d9a441;}
.civ-emp-thr.now .lbl{color:#e8ebf0;font-weight:600;}
.civ-emp-thr.now .st{color:#d9a441;}
.civ-emp-thr.next{background:transparent;border:1px dashed #2b3543;}
.civ-emp-thr.next .st{color:#6f7889;font-weight:400;}
/* Tabela per miasto Kultury — kolumny liczbowe (KULTURA / ZASIĘG) do prawej we wszystkich
   wierszach, tą samą konwencją co Skarbiec/Praca/Nauka wyżej.
   / EN: Culture per-city table — numeric columns (KULTURA / ZASIĘG) right-aligned in all rows,
   same convention as Treasury/Labor/Science above. */
.civ-emp-kult-city-tbl .civ-emp-mini-h-cell:nth-child(2),
.civ-emp-kult-city-tbl .civ-emp-mini-h-cell:nth-child(3){align-items:flex-end;text-align:right;}
.civ-emp-kult-city-tbl .civ-emp-mini-r>div:nth-child(2),
.civ-emp-kult-city-tbl .civ-emp-mini-r>div:nth-child(3){text-align:right;}
`;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = css;
  document.head.appendChild(s);
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escAttr(s: string): string {
  return esc(s).replace(/"/g, '&quot;');
}

/** Delta „+N / −N / —" ze stylem koloru (pos/neg/zero). */
function deltaHtml(n: number): string {
  if (!Number.isFinite(n) || n === 0) return '<span class="d z">—</span>';
  const cls = n > 0 ? 'd pos' : 'd neg';
  return `<span class="${cls}">${n > 0 ? '+' : ''}${n}</span>`;
}

function formatRawCount(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const r = Math.round(n * 10) / 10;
  // R-WEB-HUD-NUMBER-ABBREV-Q1: od 1000 skrócony zapis („1,2k"); poniżej bez zmian.
  if (Math.abs(r) >= 1000) return formatCompactNumber(r);
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

type MiniColHeader = string | { label: string; iconId?: string };

function miniHeaderCell(col: MiniColHeader): string {
  if (typeof col === 'string') {
    return `<div class="civ-emp-mini-h-cell"><span class="civ-emp-mini-h-txt">${col}</span></div>`;
  }
  const icon = col.iconId
    ? `<span class="civ-emp-mini-h-ic" aria-hidden="true">${brandIconSvg(col.iconId, 12)}</span>`
    : '';
  return `<div class="civ-emp-mini-h-cell">${icon}<span class="civ-emp-mini-h-txt">${col.label}</span></div>`;
}

function miniHeader(cols: MiniColHeader[], grid: string): string {
  const cells = cols.map(miniHeaderCell).join('');
  return `<div class="civ-emp-mini-h" style="grid-template-columns:${grid}">${cells}</div>`;
}

function miniRow(cells: string[], grid: string): string {
  const c = cells.map(x => `<div>${x}</div>`).join('');
  return `<div class="civ-emp-mini-r" style="grid-template-columns:${grid}">${c}</div>`;
}

/**
 * Wspólny TOR paska postępu panelu imperium — jedno źródło wysokości (8px), promienia
 * (999px) i koloru toru (#1f2733) dla sekcji „Produkcja nauki" i „Kolejka produkcji".
 *
 * UWAGA — ten helper ustala WYŁĄCZNIE WYGLĄD, nigdy ZNACZENIE. `pct` to gotowa szerokość
 * wypełnienia w procentach toru; co ta liczba znaczy, rozstrzyga wywołujący i musi to
 * powiedzieć w stopce swojej sekcji:
 *   • „Produkcja nauki"  → pasek WZGLĘDNY: `n / maxN`, udział wobec najsilniejszego miasta;
 *   • „Kolejka produkcji" → pasek BEZWZGLĘDNY: `postep / koszt`, ukończenie pozycji 0-100%.
 * Dwa identycznie wyglądające paski o różnym znaczeniu jeden pod drugim to główne ryzyko
 * tematu P-PANEL-KOLEJKA-PRODUKCJI-PASEK-POSTEPU-Q1 — stąd ten komentarz i stopki obu sekcji.
 *
 * / EN: shared progress-bar TRACK for the empire panel — single source of height, radius and
 * track color. It fixes APPEARANCE only, never MEANING: `pct` is a ready fill width; the
 * science bar is relative (share vs. strongest city), the queue bar is absolute (completion).
 *
 * @param pct       szerokość wypełnienia [0..100]; wartości spoza zakresu są przycinane
 * @param boxStyle  prefiks stylu toru zależny od miejsca użycia (np. `flex:2;` albo `display:block;`)
 * @param cls       klasa toru (wypełnienie dostaje `<cls>-fill`) — wyłącznie do selekcji w bramkach,
 *                  bez własnych reguł CSS, żeby oba paski pozostały wizualnie identyczne
 * @param gradient  gradient wypełnienia; domyślnie wspólny „język" niebieski panelu
 */
function empireBarHtml(pct: number, boxStyle: string, cls: string, gradient?: string): string {
  const w = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0));
  const grad = gradient ?? 'linear-gradient(90deg,#2c4a6b,#8ec5ff)';
  return `<span class="${cls}" style="${boxStyle}height:8px;border-radius:999px;background:#1f2733;overflow:hidden">`
    + `<span class="${cls}-fill" style="display:block;height:100%;width:${w}%;background:${grad}"></span></span>`;
}

/** Atrybut `title="…"` z bezpiecznym cudzysłowem — ten sam wzorzec co przycisk Auto-Żywienia. */
function tipAttr(text: string): string {
  return ` title="${esc(text).replace(/"/g, '&quot;')}"`;
}

/**
 * T6 — kwota składnika 5% do wyświetlenia: ze znakiem, jedno miejsce po przecinku.
 *
 * `Math.round(n * 10) / 10` PRZED `signedPl()` (a nie samo `signedPl`, które opiera się na
 * `toFixed`) — bo premia jest z natury ułamkowa (0,05 × dochód dystansowy) i trafia dokładnie
 * na granicę „,x5" częściej niż cokolwiek innego w tym panelu, a `toFixed` na tej granicy
 * schodzi w dół przez reprezentację IEEE-754 (`(0.35).toFixed(1) === '0.3'`). Ten sam zabieg
 * i z tego samego powodu robi już `formatRawCount()` wyżej w tym pliku oraz odwracanie bonusu
 * cudów w `renderHandelSection`. Wyłącznie prezentacja — silnik liczy dalej na pełnej wartości.
 */
function splitAmountTxt(n: number): string {
  return signedPl(Math.round(n * 10) / 10);
}

/**
 * T6 (R-HANDEL-SZLAKI-PRZEBUDOWA-Q1) — druga linia komórki DOCHÓD dla JEDNEJ trasy:
 * składnik 5% za budynek handlowy, pokazany OSOBNO od składnika dystansowego (pierwsza
 * linia). Od T3 budynek NIE warunkuje istnienia trasy — dochód dystansowy leci od
 * zawarcia umowy — więc gracz widzący tu „0" bez wyjaśnienia nie miałby jak zgadnąć, że
 * brakuje mu Targowiska/Portu. Dlatego wariant bez budynku NIE drukuje kwoty 0, tylko
 * mówi WPROST, na co ta premia czeka (`budynekOdblokowany === false`, pole przekazane
 * z `TradeRoute` przez snapshot, patrz `EmpireTradeRouteRow.budynekOdblokowany`).
 *
 * Kolor niesie stan, ale NIGDY sam: obie gałęzie mają też słowo („5%" / „brak budynku")
 * — ta sama zasada co `.civ-emp-res-flag-pill` w sekcji Surowce.
 *
 * / EN: second line of the DOCHÓD cell for ONE route — the 5% building component shown
 * apart from the distance component. Since T3 the building no longer gates the route's
 * existence, so a bare "0" would be unexplainable; the locked branch names what it waits
 * for instead. Colour never carries state alone — both branches carry words too.
 */
function routeBonusSplitHtml(premiaBudynku: number, budynekOdblokowany: boolean): string {
  if (!budynekOdblokowany) {
    const tip = 'Premia 5% z tej trasy czeka na budynek handlowy (Targowisko / Port / Port wielki) '
      + 'po obu stronach trasy (Twoje miasto i miasto partnera). Dochód dystansowy obok naliczasz już '
      + 'teraz — od zawarcia Umowy Handlowej, bez żadnego budynku. Po wybudowaniu po obu stronach '
      + 'doliczy się dodatkowo 5% dochodu dystansowego TEJ trasy do Podatku tego miasta.';
    return `<span class="civ-emp-route-split off"${tipAttr(tip)}>5% — brak: Targowisko</span>`;
  }
  const tip = 'Premia 5% za budynek handlowy po obu stronach trasy: 5% dochodu dystansowego TEJ trasy, '
    + 'doliczone addytywnie do Podatku tego miasta (nie wprost do skarbca — przechodzi jeszcze '
    + 'przez korupcję i podział suwakami Nauka/Skarb/Zamożność).';
  return `<span class="civ-emp-route-split on"${tipAttr(tip)}>${splitAmountTxt(premiaBudynku)} · 5% budynek</span>`;
}

/**
 * T6 — ta sama druga linia, ale dla WIERSZA MIASTA (zakładka Miasto, „Handel — szlaki per
 * miasto") i dla wiersza podsumowania: składnik 5% zsumowany po trasach tego zakresu plus
 * — gdy któraś trasa nie ma pokrycia budynkowego — jawna liczba tras czekających na budynek.
 * Suma liczona przez wołającego z TYCH SAMYCH `premiaBudynku`, które niesie snapshot, więc
 * nie może rozjechać się z rozpiską per trasa w zakładce Handel.
 *
 * `brakBudynku > 0` przy zerowej premii to najczęstszy przypadek początku gry (są trasy,
 * nie ma jeszcze Targowiska) — i dokładnie ten, w którym gołe „0" nie mówiłoby nic.
 */
function cityBonusSplitHtml(premia: number, brakBudynku: number): string {
  if (brakBudynku > 0) {
    const word = pluralPl(brakBudynku, 'trasa', 'trasy', 'tras');
    const tip = `${brakBudynku} ${word} bez budynku handlowego (Targowisko/Port) — dochód dystansowy `
      + 'naliczasz z nich normalnie, ale premia 5% czeka na budynek.';
    // Gdy ŻADNA trasa tego zakresu nie ma budynku, premia jest dokładnie 0 (najmniejsza możliwa
    // niezerowa to 0,05×5 = 0,25, więc zero nie może tu wyjść z zaokrąglenia) — wtedy zamiast
    // „0 · 5%" mówimy to samo, co wiersz pojedynczej trasy: „5% — brak budynku". Jedno brzmienie
    // w obu tabelach, zero milczącego zera. / EN: with no building-backed route the bonus is
    // exactly 0, so both tables say the same thing instead of printing a bare "0".
    if (premia === 0) {
      return `<span class="civ-emp-route-split off"${tipAttr(tip)}>5% — brak: Targowisko</span>`;
    }
    return `<span class="civ-emp-route-split off"${tipAttr(tip)}>`
      + `${splitAmountTxt(premia)} · 5% (${brakBudynku} bez budynku)</span>`;
  }
  const tip = 'Premia 5% za budynek handlowy: 5% dochodu dystansowego każdej trasy tego zakresu, '
    + 'doliczone do Podatku miasta (nie wprost do skarbca).';
  return `<span class="civ-emp-route-split on"${tipAttr(tip)}>${splitAmountTxt(premia)} · 5% budynek</span>`;
}

/** Delta netto skarbca — 0 jako „0", nie „—". */
function treasuryDeltaHtml(n: number): string {
  if (!Number.isFinite(n)) return '<span class="d z">—</span>';
  if (n === 0) return '<span class="d z">0</span>';
  const cls = n > 0 ? 'd pos' : 'd neg';
  return `<span class="${cls}">${n > 0 ? '+' : ''}${n}</span>`;
}

/** Bilans skarbca — re-export dla testów (implementacja w treasuryBalanceFormat.ts). */
export { treasuryBalanceSignedTxt } from './treasuryBalanceFormat';

function formatResourceUpkeepEmpireLine(resources: Record<string, number> | undefined): string {
  const keys = Object.keys(resources ?? {});
  if (keys.length === 0) return '—';
  return keys.map(k => resourceAmountChipHtml(k, `−${resources![k]}`)).join(' · ');
}

function cityEconMiniSkarbiec(
  rows: EmpireDetailSnap['cityEcon'],
  economy: EmpireDetailSnap['economy'],
): string {
  if (rows.length === 0) return '<div class="civ-emp-empty">Brak miast — dochód pojawi się po założeniu osiedli.</div>';

  const wplywy = economy.bogactwoWplywyBrutto ?? 0;
  const handel = economy.bogactwoHandel ?? 0;
  const daninaBud = wplywy - handel;
  const utrzB = economy.bogactwoUtrzymanieBudynkow ?? 0;
  const utrzRes = economy.bogactwoUtrzymanieSurowcowBudynkow ?? {};
  const utrzJ = economy.bogactwoUtrzymanieJednostek ?? 0;
  const utrzA = economy.bogactwoUtrzymanieAdministratorow; // undefined = opcja „Administratorzy” OFF (bez wiersza)
  const netto = economy.bogactwoRate ?? 0;

  const sumGrid = '1fr auto';
  let h = '<div class="civ-emp-mini">';
  h += miniHeader(['SKARBIEC IMPERIUM — bilans / turę', ''], sumGrid);
  h += miniRow(['Wpływy brutto (podatek + budynki)', treasuryBalanceSignedTxt(daninaBud)], sumGrid);
  h += miniRow(['Handel ze szlaków', treasuryBalanceSignedTxt(handel)], sumGrid);
  h += miniRow(['Utrzymanie budynków', treasuryBalanceSignedTxt(-utrzB)], sumGrid);
  h += miniRow(['Utrzymanie surowców budynków', formatResourceUpkeepEmpireLine(utrzRes)], sumGrid);
  h += miniRow(['Utrzymanie jednostek', treasuryBalanceSignedTxt(-utrzJ)], sumGrid);
  if (utrzA !== undefined) h += miniRow(['Utrzymanie administratorów', administratorUpkeepValueHtml(utrzA)], sumGrid);
  h += miniRow(['<b>Netto skarbiec</b>', `<b>${treasuryBalanceSignedTxt(netto)}</b>`], sumGrid);
  h += '</div>';

  const grid = '1fr 0.7fr 0.9fr';
  h += `<div class="civ-emp-mini" style="margin-top:8px">${miniHeader(['MIASTO', 'DO SKARBCA', 'UTRZYMANIE'], grid)}`;
  for (const c of rows) {
    h += miniRow([
      esc(c.name),
      treasuryBalanceSignedTxt(c.pieniadz),
      treasuryBalanceSignedTxt(-(c.utrzymanieBudynkow ?? 0)),
    ], grid);
  }
  h += '</div>';
  h += '<div class="civ-emp-foot">„Do skarbca” = wpływ miasta po suwakach (Skarb %). Utrzymanie budynków (złoto) i wojska schodzi ze skarbca imperium. Utrzymanie surowców budynków schodzi z magazynu państwa (1/turę na typ z kosztu budowy). Jednostki na mapie = koszt imperium, nie per miasto w tabeli.</div>';
  return h;
}

/** Odmiana „miasto/miasta/miast" wg liczby (bez sufiksu „niedokarmione", inaczej niż
 *  `miastoNiedokarmioneWord` niżej — ten sam wzorzec gramatyczny, inne zastosowanie).
 *  EN: "miasto/miasta/miast" (city, cities, of cities) grammatical form by count — same
 *  pattern as `miastoNiedokarmioneWord` below, different use site. */
function miastoCountWord(n: number): string {
  if (n === 1) return 'miasto';
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  if (lastDigit >= 2 && lastDigit <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return 'miasta';
  return 'miast';
}

/** Kolorowana wartość w tabeli bilansu Skarbca (zielony/czerwony/szary wg znaku). */
function tblValTxt(n: number): string {
  const r = Math.round(n);
  const color = r > 0 ? '#78c95a' : r < 0 ? '#e07a7a' : '#6f7889';
  return `<span style="color:${color};font-weight:700">${treasuryBalanceSignedTxt(r)}</span>`;
}

/** Jak `formatResourceUpkeepEmpireLine`, ale kolorowana/łamana wierszami — dla tabeli bilansu
 *  Skarbca (klatka 1, R-DESIGN-11-ZAKLADEK), gdzie sąsiaduje z kolorowanymi kwotami złota. */
function formatResourceUpkeepEmpireLineColored(resources: Record<string, number> | undefined): string {
  const keys = Object.keys(resources ?? {});
  if (keys.length === 0) return '<span style="color:#6f7889">—</span>';
  const lines = keys.map(k => resourceAmountChipHtml(k, `−${resources![k]}`)).join('<br>');
  return `<span style="font-size:11.5px;color:#e07a7a;font-weight:600;line-height:1.35">${lines}</span>`;
}

/** Szerokość uchwytu `.civ-emp-slider` w px (CSS `::-webkit-slider-thumb`/`::-moz-range-thumb`).
 *  R-WEB-TAX-SLIDER-THUMB-ALIGN-Q1: środek uchwytu przemieszcza się po torze od THUMB/2 do
 *  (szerokość − THUMB/2), więc koniec wypełnienia musi leżeć w tym samym punkcie. */
const SLIDER_THUMB_PX = 14;

/** Pozycja uchwytu w % pełnego zakresu toru (0–100): (wartość − min) / (max − min). Jedna funkcja
 *  dla wypełnienia i uchwytu — zakres bierzemy z atrybutów `min`/`max` inputa, nie z „100". */
function sliderRangePct(value: number, min: number, max: number): number {
  if (!(max > min)) return 0;
  return Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
}

/** Pozycja końca wypełnienia = środek uchwytu, jako wyrażenie CSS dla gradientu. */
function sliderThumbCenterCss(rangePct: number): string {
  const f = Math.max(0, Math.min(100, rangePct)) / 100;
  return `calc(${SLIDER_THUMB_PX / 2}px + (100% - ${SLIDER_THUMB_PX}px) * ${f})`;
}

/** Tor suwaka `.civ-emp-slider` częściowo wypełniony gradientem do pozycji uchwytu, reszta toru
 *  w kolorze tła. `rangePct` = pozycja w % PEŁNEGO zakresu min..max (patrz `sliderRangePct`),
 *  NIE surowa wartość — suwak Nauka ma max 60, więc 40% to 66,7% toru. */
function sliderFillGradient(rangePct: number, colorFrom: string, colorTo: string): string {
  const x = sliderThumbCenterCss(rangePct);
  return `linear-gradient(90deg,${colorFrom} 0%,${colorTo} ${x},#1f2733 ${x},#1f2733 100%)`;
}

/** Jak `sliderFillGradient`, ale jako deklaracja do atrybutu `style="..."`. Przy aktualizacji
 *  w JS przypisuj `sliderFillGradient()` do `el.style.background` (a NIE tę deklarację — ciąg
 *  „background:…" przypisany do `style.background` jest nieprawidłowy i przeglądarka go ignoruje). */
function sliderFillStyle(rangePct: number, colorFrom: string, colorTo: string): string {
  return `background:${sliderFillGradient(rangePct, colorFrom, colorTo)}`;
}

/**
 * R-DESIGN-11-ZAKLADEK faza 1 (Maciej 2026-08-13) — Klatka 1 makiety designera: Skarbiec dostaje
 * własny blok top-level (jak Spichlerz/Surowce/Handel/Armia/Kultura/Moc), z hero-liczbą „Netto
 * ±N / turę" analogiczną do `.civ-emp-moc-big` w sekcji Moc. Wzorzec organizacji kodu skopiowany
 * z `renderSpichlerzCentralnySection()` (nested `.civ-emp-sect` dla suwaka na końcu) — treść
 * własna, 1:1 z etykietami `cityEconMiniSkarbiec()` wyżej (ta funkcja NIE jest usuwana — nadal
 * używana w pełnym przeglądzie „ZASOBY IMPERIUM", blok `ekonomia`, gdy activeSection === null).
 * EN: Treasury gets its own top-level block (like Granary/Resources/Trade/Army/Culture/Power),
 * with a hero number "Net ±N / turn" analogous to `.civ-emp-moc-big` in the Power section. Code
 * organization pattern copied from `renderSpichlerzCentralnySection()` (nested `.civ-emp-sect`
 * for the slider at the end) — content is new, labels 1:1 with `cityEconMiniSkarbiec()` above
 * (that function is NOT removed — still used in the full "ZASOBY IMPERIUM" overview, `ekonomia`
 * block, when activeSection is null).
 */
function renderSkarbiecSection(
  rows: EmpireDetailSnap['cityEcon'],
  economy: EmpireDetailSnap['economy'],
): string {
  const wplywy = Math.round(economy.bogactwoWplywyBrutto ?? 0);
  const handel = Math.round(economy.bogactwoHandel ?? 0);
  const daninaBud = wplywy - handel;
  const utrzB = Math.round(economy.bogactwoUtrzymanieBudynkow ?? 0);
  const utrzRes = economy.bogactwoUtrzymanieSurowcowBudynkow ?? {};
  const utrzJ = Math.round(economy.bogactwoUtrzymanieJednostek ?? 0);
  const koszty = utrzB + utrzJ;
  const netto = Math.round(economy.bogactwoRate ?? 0);
  const stan = Math.round(economy.bogactwo ?? 0);
  const nettoCls = netto < 0 ? 'neg' : 'pos';

  // R-HUD-ZETONY-EKONOMIA-BRUTTO-Q1 (Maciej 2026-09-07, ECHO właściciela — brutto na
  // WSZYSTKICH trzech żetonach/nagłówkach, spójnie z Pracą): hero pokazuje WPŁYWY BRUTTO
  // (`wplywy`, przed utrzymaniem), nie `netto` — redukcja do netto zostaje w tabeli bilansu
  // niżej ("Netto skarbiec"). Kolor (`nettoCls`) zostaje kluczowany NETTEM — to on realnie
  // ostrzega, że skarbiec się kurczy, niezależnie od tego, że hero pokazuje teraz brutto.
  let h = '<div class="civ-emp-sect" data-section="skarbiec">'
    + '<div class="civ-emp-eyebrow">SKARBIEC IMPERIUM</div>'
    + `<div class="civ-emp-hero ${nettoCls}">Wpływy brutto ${treasuryBalanceSignedTxt(wplywy)} / turę</div>`;

  if (rows.length === 0) {
    h += `<div class="civ-emp-hero-sub">Stan skarbca <b>${stan}</b></div>`
      + '<div class="civ-emp-empty">Brak miast — dochód pojawi się po założeniu osiedli.</div></div>';
    return h;
  }

  h += `<div class="civ-emp-hero-sub">Stan skarbca <b>${stan}</b> · wpływy <b>${wplywy}</b> − koszty `
    + `<b>${koszty}</b> · ${rows.length} ${miastoCountWord(rows.length)}</div>`;

  if (netto < 0) {
    h += '<div class="civ-emp-alert"><b>Skarbiec się wyczerpuje</b> — koszty przewyższają wpływy. '
      + 'Przy zerze utrzymanie budynków przestaje być pokrywane.</div>';
  }

  const wplywySub = handel > 0
    ? `<span style="font-size:11px;color:#78c95a;font-weight:600">+${handel} handel</span>`
    : '<span style="font-size:11px;color:#7d8798;font-weight:600">bez handlu</span>';
  const kosztySub = utrzB > 0
    ? `<span style="font-size:11px;color:#e07a7a;font-weight:600">utrzymanie budynków: ${utrzB} ¤</span>` : '';
  h += '<div class="civ-emp-two">'
    + `<div class="civ-emp-box"><div class="k">WPŁYWY / TURĘ</div><div class="v">${wplywy} ${wplywySub}</div></div>`
    + `<div class="civ-emp-box"${netto < 0 ? ' style="border-color:#4a2a2a"' : ''}><div class="k">KOSZTY / TURĘ</div>`
    + `<div class="v"${netto < 0 ? ' style="color:#e07a7a"' : ''}>${koszty} ${kosztySub}</div></div>`
    + '</div>';

  // TABELA BILANSU — .civ-emp-tbl (dziś tylko w Mocy) z gridem 2-kolumnowym przez inline
  // override (klasy `.civ-emp-tbl-h`/`.civ-emp-tbl-r` mają grid-template-columns 5-kolumnowy
  // zaszyty w CSS dla tabeli Mocy — inline style nadpisuje go z wyższym priorytetem kaskady).
  const bg = '1fr 0.62fr';
  h += `<div class="civ-emp-tbl"><div class="civ-emp-tbl-h" style="grid-template-columns:${bg}">`
    + '<div>SKARBIEC IMPERIUM — BILANS / TURĘ</div><div>ZŁOTO</div></div>';
  const balRow = (label: string, sub: string | null, valueHtml: string): string =>
    `<div class="civ-emp-tbl-r" style="grid-template-columns:${bg}"><div><div class="nm">${label}</div>`
    + `${sub ? `<div class="src">${sub}</div>` : ''}</div><div style="text-align:right">${valueHtml}</div></div>`;
  h += balRow('Wpływy brutto (podatek + budynki)', null, tblValTxt(daninaBud));
  h += balRow('Handel ze szlaków', null, tblValTxt(handel));
  h += balRow('Utrzymanie budynków', null, tblValTxt(-utrzB));
  h += balRow('Utrzymanie surowców budynków', 'z magazynu państwa, nie ze złota',
    formatResourceUpkeepEmpireLineColored(utrzRes));
  h += balRow('Utrzymanie jednostek', null, tblValTxt(-utrzJ));
  if (economy.administratorPanstwa) {
    h += balRow('Administrator państwa', null, stateAdministratorStatusHtml(economy.administratorPanstwa));
  }
  h += `<div class="civ-emp-tbl-sum" style="grid-template-columns:${bg}"><div>Netto skarbiec</div>`
    + `<div class="${nettoCls}">${treasuryBalanceSignedTxt(netto)}</div></div>`;
  h += '</div>';

  // TABELA PER MIASTO — wzorzec `.civ-emp-mini`/`miniHeader`/`miniRow` (jak reszta panelu),
  // wiersz SUMA w `.civ-emp-mini-summary` — mechanizm już istnieje dla tabeli Miasta.
  const grid = '1fr 0.7fr 0.9fr';
  let sumSkarbiec = 0;
  let sumUtrz = 0;
  h += `<div class="civ-emp-mini civ-emp-skarbiec-city-tbl" style="margin-top:10px">${miniHeader(['MIASTO', 'DO SKARBCA', 'UTRZYMANIE'], grid)}`;
  for (const c of rows) {
    const doSkarbca = c.pieniadz;
    const utrzymanie = -(c.utrzymanieBudynkow ?? 0);
    sumSkarbiec += doSkarbca;
    sumUtrz += utrzymanie;
    h += miniRow([esc(c.name), tblValTxt(doSkarbca), tblValTxt(utrzymanie)], grid);
  }
  h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
    + `<div>SUMA</div><div style="text-align:right">${treasuryBalanceSignedTxt(sumSkarbiec)}</div>`
    + `<div style="text-align:right">${treasuryBalanceSignedTxt(sumUtrz)}</div></div>`;
  h += '</div>';

  h += '<div class="civ-emp-foot">„Do skarbca” = wpływ miasta po suwakach (Skarb %). Utrzymanie '
    + 'budynków (złoto) i wojska schodzi ze skarbca imperium. Utrzymanie surowców budynków schodzi '
    + 'z magazynu państwa (1/turę na typ z kosztu budowy). Jednostki na mapie = koszt imperium, nie '
    + 'per miasto w tabeli.</div>';

  h += renderSkarbiecTaxSplitSection(daninaBud);
  h += '</div>';
  return h;
}

/**
 * Suwak „Domyślny podział podatku" w nowym stylu `.civ-emp-slider` (Klatka 1, §C zlecenia) —
 * WŁASNA funkcja, NIE modyfikuje `renderDefaultHandelSplitSection()` wyżej, która nadal obsługuje
 * suwak podatku wewnątrz filtrowanego wiersza „Nauka" w bloku `ekonomia` (poza zakresem tej fazy).
 * Ten sam mechanizm danych (`handelSplitUi`, `adjustHandelSplit`), inny markup: kwota „≈ ±N/turę"
 * obok procentu, tor suwaka kolorowany wg zasobu (`.gold`/`.blue`/`.neutral`).
 * EN: "Default tax split" slider in the new `.civ-emp-slider` style — its OWN function, does NOT
 * modify `renderDefaultHandelSplitSection()` above, which still serves the tax slider inside the
 * filtered "Science" row of the `ekonomia` block (out of this phase's scope). Same data mechanism,
 * different markup: an "≈ ±N/turn" amount next to the percentage, slider track colored by resource.
 */
function renderSkarbiecTaxSplitSection(baseAmount: number): string {
  const getDef = handelSplitUi.getOwnerDefault;
  const onChange = handelSplitUi.onOwnerDefaultChange;
  if (!getDef || !onChange) return '';
  // R-HOTSEAT-USTAWIENIA-KOPIOWANE-Q1: patrz komentarz w renderDefaultHandelSplitSection.
  const ownerId = handelSplitUi.getActiveOwnerId?.() ?? 0;
  const split = normalizePodzialHandlu(getDef(ownerId) ?? { procentPieniadz: 30, procentNauka: 60, procentLuksus: 10 });
  const daninaLbl = handelSplitUi.getDaninaLabel?.() ?? 'Podatek';
  const id = 'emp-skarbiec-tax-split';
  const rows: { key: keyof CityPodzialHandlu; label: string; cls: string; from: string; to: string }[] = [
    { key: 'procentPieniadz', label: 'Skarb', cls: 'gold', from: '#6a4010', to: '#d9a441' },
    { key: 'procentNauka', label: 'Nauka', cls: 'blue', from: '#2c4a6b', to: '#8ec5ff' },
    { key: 'procentLuksus', label: 'Zamożność', cls: 'neutral', from: '#3a4657', to: '#9aa4b2' },
  ];
  let h = `<div class="civ-emp-sect" style="margin-top:2px;border-top:1px solid #242c3a;padding-top:16px" id="${id}">`
    + `<div class="civ-emp-eyebrow" style="margin-bottom:6px">DOMYŚLNY PODZIAŁ ${esc(daninaLbl.toUpperCase())}</div>`
    + '<div class="civ-emp-note">Nowe miasta dziedziczą ten podział. W panelu miasta możesz włączyć własny override.</div>';
  h += '<div class="civ-emp-mini" style="margin-top:8px;padding:11px 12px 12px;display:flex;flex-direction:column;gap:12px">';
  for (const row of rows) {
    const pct = split[row.key];
    const amount = Math.round((baseAmount * pct) / 100);
    const maxVal = 100; // R-WEB-TAX-SLIDER-DEFAULT-PANEL-NOT-EQUAL-Q1: wspólna skala 0–100 (limit Nauki 60% egzekwuje adjustHandelSplit)
    h += '<div>'
      + '<div style="display:flex;align-items:baseline;gap:8px;margin-bottom:7px">'
      + `<span style="flex:1;font-size:12px;font-weight:600" class="civ-emp-slider-label ${row.cls}">${row.label}</span>`
      + `<span style="font-size:13px;font-weight:700;color:#e8ebf0" data-pct="${row.key}"><b>${pct}%</b></span>`
      + `<span style="font-size:11px;color:#7d8798" data-amt="${row.key}">≈ ${amount >= 0 ? '+' : ''}${amount}/turę</span></div>`
      + `<input type="range" class="civ-emp-slider ${row.cls}" min="0" max="${maxVal}" step="${HANDEL_PCT_STEP}" `
      + `value="${pct}" style="${sliderFillStyle(sliderRangePct(pct, 0, maxVal), row.from, row.to)}" data-handel-key="${row.key}" `
      + `data-grad-from="${row.from}" data-grad-to="${row.to}" /></div>`;
  }
  h += '<div style="display:flex;align-items:center;gap:8px;padding-top:9px;border-top:1px solid #232b38">'
    + '<span style="flex:1;font-size:10.5px;color:#7d8798">Suma <b style="color:#cfd5de">100%</b> · kroki '
    + `${HANDEL_PCT_STEP}%</span><span data-sum-ok style="font-size:9.5px;font-weight:700;letter-spacing:.04em;`
    + 'color:#78c95a;background:rgba(120,201,90,.14);border-radius:999px;padding:2px 8px">SUMA OK</span></div>';
  h += `</div><div class="civ-emp-foot">Suma = 100% · kroki ${HANDEL_PCT_STEP}% · dotyczy wszystkich miast bez własnego override.</div></div>`;
  queueMicrotask(() => wireSkarbiecTaxSplitInputs(split, baseAmount, ownerId, onChange));
  return h;
}

function wireSkarbiecTaxSplitInputs(
  initial: CityPodzialHandlu,
  baseAmount: number,
  ownerId: number,
  onChange: (ownerId: number, split: CityPodzialHandlu) => void,
): void {
  const host = document.getElementById('emp-skarbiec-tax-split');
  if (!host) return;
  let current = { ...initial };
  for (const inp of Array.from(host.querySelectorAll<HTMLInputElement>('input[data-handel-key]'))) {
    inp.addEventListener('input', () => {
      const key = inp.dataset.handelKey as keyof CityPodzialHandlu;
      current = adjustHandelSplit(current, key, Number(inp.value));
      onChange(ownerId, { ...current });
      for (const other of Array.from(host.querySelectorAll<HTMLInputElement>('input[data-handel-key]'))) {
        const k = other.dataset.handelKey as keyof CityPodzialHandlu;
        const pct = current[k];
        other.value = String(pct);
        other.style.background = sliderFillGradient(sliderRangePct(pct, Number(other.min), Number(other.max)), other.dataset.gradFrom ?? '#6a4010', other.dataset.gradTo ?? '#d9a441');
        const pctEl = host.querySelector(`[data-pct="${k}"] b`);
        if (pctEl) pctEl.textContent = `${pct}%`;
        const amtEl = host.querySelector(`[data-amt="${k}"]`);
        if (amtEl) {
          const amount = Math.round((baseAmount * pct) / 100);
          amtEl.textContent = `≈ ${amount >= 0 ? '+' : ''}${amount}/turę`;
        }
      }
    });
  }
}

function cityEconMiniPraca(rows: EmpireDetailSnap['cityEcon'], upkeep?: number): string {
  if (rows.length === 0) return '<div class="civ-emp-empty">Brak miast.</div>';
  const grid = '1fr 1fr 1fr';
  let h = `<div class="civ-emp-mini">${miniHeader(['MIASTO', 'DO PULI', 'DO BUDYNKÓW'], grid)}`;
  for (const c of rows) h += miniRow([esc(c.name), signedTxt(c.pracaPula), signedTxt(c.pracaBudynki)], grid);
  h += '</div><div class="civ-emp-foot">„Do puli” trafia do globalnej puli Pracy (górny pasek). „Do budynków” zasila kolejkę w mieście.</div>';
  if (upkeep && upkeep > 0) {
    h += `<div class="civ-emp-foot">Ulepszenia (utrzymanie): −${Math.round(upkeep)} Praca/turę z puli — imperium płaci za każde zbudowane ulepszenie surowcowe.</div>`;
  }
  return h;
}

function cityEconMiniNauka(rows: EmpireDetailSnap['cityEcon']): string {
  if (rows.length === 0) return '<div class="civ-emp-empty">Brak miast.</div>';
  const grid = '1fr 1fr';
  let h = `<div class="civ-emp-mini">${miniHeader(['MIASTO', 'NAUKA'], grid)}`;
  for (const c of rows) h += miniRow([esc(c.name), signedTxt(c.nauka)], grid);
  h += '</div><div class="civ-emp-foot">Nauka z miast trafia do banku badań. Hub badań — przycisk Nauka na lewym pasku.</div>';
  return h;
}

/** Tor dwukolorowy statyczny (bez interakcji) — hero-pasek podziału na dwa strumienie
 *  (Praca: Budynki/Pula, Religia: własna/obca religia). Odpowiednik wizualny `.civ-emp-split2`
 *  z handoffu designera §4 — DWA niezależne odcinki gradientu, nie „fill do wartości" jak
 *  `sliderFillStyle` (ten używany na suwakach interaktywnych, gdzie reszta toru = tło). */
function split2BarHtml(
  pctA: number, colorFromA: string, colorToA: string,
  pctB: number, colorFromB: string, colorToB: string,
): string {
  const a = Math.max(0, Math.min(100, Math.round(pctA)));
  const b = Math.max(0, Math.min(100, Math.round(pctB)));
  return `<div class="civ-emp-split2"><span style="width:${a}%;background:linear-gradient(90deg,${colorFromA},${colorToA})"></span>`
    + `<span style="width:${b}%;background:linear-gradient(90deg,${colorFromB},${colorToB})"></span></div>`;
}

/** Tor suwaka `.civ-emp-slider` z DWOMA odcinkami gradientu po obu stronach uchwytu —
 *  odpowiednik `sliderFillStyle()` dla suwaka reprezentującego DWA strumienie na raz, nie
 *  „wartość + puste tło" jak przy pojedynczym zasobie (suwak podatku Skarbca).
 *
 *  P-PRACA-SPLIT-UI-JEDEN-SUWAK-Q1 (Maciej 2026-08-22, czysto wizualne): funkcja była martwym
 *  kodem od czasu rozbicia „PODZIAŁ PRACY" na dwa boksy — wraca do użycia w JEDNYM suwaku
 *  „Ulepszenia / Budynki". Kolejność odcinków jest ODWRÓCONA względem pierwotnej wersji
 *  (błękit → złoto zamiast złoto → błękit), bo suwak steruje procentem ULEPSZEŃ (`min=0`,
 *  `max=50` — bez zmian): przesunięcie uchwytu w prawo MUSI powiększać odcinek Ulepszeń, więc
 *  Ulepszenia (błękit) są odcinkiem lewym, a Budynki (złoto) resztą toru. Sama para kolorów bez
 *  zmian — złoto = Budynki, błękit = Ulepszenia, dokładnie jak etykiety
 *  `.civ-emp-slider-label gold/blue`.
 *
 *  Parametr to POZYCJA UCHWYTU na torze w procentach szerokości toru (0–100), a NIE wartość
 *  procentu podziału: dla suwaka 0–50 jest to `pctUlepszenia * 2`. Dzięki temu granica kolorów
 *  leży dokładnie pod uchwytem, zamiast żyć własnym życiem w innej skali. */
function laborSliderFillStyle(pctUlepszeniaTrack: number): string {
  const x = sliderThumbCenterCss(pctUlepszeniaTrack);
  return `linear-gradient(90deg,#3a4657 0%,#8ec5ff ${x},#6a4010 ${x},#d9a441 100%)`;
}

/**
 * R-DESIGN-11-ZAKLADEK faza 2 (Maciej 2026-08-1x) — Klatka 2: Praca dostaje własny blok
 * top-level, wzorem Skarbca (faza 1). Hero = suma Pracy/turę imperium (Budynki+Pula tej tury,
 * sumowane z `cityEcon`), inna liczba niż box PULA IMPERIUM niżej.
 *
 * R-HUD-ZETONY-EKONOMIA-BRUTTO-Q1 (Maciej 2026-09-07, ECHO właściciela): box PULA IMPERIUM
 * pokazywał dotąd `economy.pracaRate` (NETTO, po odjęciu wszystkich 4 znanych drenaży tej
 * tury) — teraz pokazuje BRUTTO (`wplywBrutto` = pracaRate + upkeep + autoUlepszeniaKoszt +
 * cudaKoszt), redukcja do netto zostaje wyłącznie w bokach UTRZYMANIE/AUTO-ULEPSZENIA/CUDA NA
 * MAPIE i w stopce niżej — spójnie z żetonem HUD (`hud.ts`, `pracaWplywBrutto()`).
 */
function renderPracaSection(
  rows: EmpireDetailSnap['cityEcon'],
  economy: EmpireDetailSnap['economy'],
): string {
  let h = '<div class="civ-emp-sect" data-section="praca">'
    + '<div class="civ-emp-eyebrow">PRACA IMPERIUM</div>';

  if (rows.length === 0) {
    h += '<div class="civ-emp-hero pos">0 Pracy / turę</div>'
      + '<div class="civ-emp-empty">Brak miast — produkcja Pracy pojawi się po założeniu osiedli.</div></div>';
    return h;
  }

  let sumBudynki = 0;
  let sumPula = 0;
  for (const c of rows) { sumBudynki += c.pracaBudynki; sumPula += c.pracaPula; }
  const total = sumBudynki + sumPula;
  const upkeep = Math.round(economy.pracaUpkeep ?? 0);
  const stock = Math.round(economy.praca ?? 0);
  const rate = Math.round(economy.pracaRate ?? 0);
  // P-PRACA-IMPERIUM-AI-ULEPSZENIA-MIESZANE-Q1 (Maciej 2026-08-29): koszt
  // auto-postawionych ulepszeń AI gracza w ostatniej turze — OSOBNY box, wzorem
  // UTRZYMANIE ULEPSZEŃ, żeby nie mieszał się z saldem netto na głównym żetonie
  // (zgłoszenie właściciela: "Praca 39 -10" mylące, powinno być w podsumowaniu).
  const autoUlepszeniaKoszt = Math.round(economy.pracaAutoUlepszeniaKoszt ?? 0);
  // R-HUD-ZETONY-EKONOMIA-BRUTTO-Q1 (Maciej 2026-09-07): CZWARTY drenaż — Cuda na
  // mapie — dotąd bez własnego wystawionego pola (brakujące dociągnięcie zlecone
  // tym tematem), teraz dostępny jako `economy.pracaCudaKoszt`, tak samo jak
  // `pracaAutoUlepszeniaKoszt` wyżej.
  const cudaKoszt = Math.round(economy.pracaCudaKoszt ?? 0);
  // ECHO właściciela: nagłówek „PULA IMPERIUM" (box niżej) pokazuje BRUTTO (przed
  // WSZYSTKIMI 4 drenażami tej tury), nie `rate` (netto) — redukcja do netto zostaje
  // wyłącznie w rozpisce boxów UTRZYMANIE/AUTO-ULEPSZENIA/CUDA NA MAPIE niżej.
  const wplywBrutto = rate + upkeep + autoUlepszeniaKoszt + cudaKoszt;

  h += `<div class="civ-emp-hero pos">${total} Pracy / turę</div>`
    + `<div class="civ-emp-hero-sub"><b>${sumBudynki}</b> do budynków · <b>${sumPula}</b> do puli imperium · `
    + `${rows.length} ${miastoCountWord(rows.length)}</div>`;

  // R-PRACA-SUWAKI-DUPLIKAT-I-CAP-MIASTO-Q1 (Wątek A): tu wcześniej stał drugi,
  // NIEINTERAKTYWNY pasek (`split2BarHtml`) plus wiersz etykiet „Budynki X% / Pula
  // imperium Y%" stylowany DOKŁADNIE tymi samymi klasami (`.civ-emp-slider-label
  // gold/blue`) co prawdziwy, interaktywny suwak niżej w tej sekcji
  // (`renderEmpirePracaBudgetSplitSection`, „PODZIAŁ PRACY: BUDYNKI / ULEPSZENIA").
  // To był rzeczywisty duplikat z perspektywy gracza: dwa identycznie nazwane i
  // ostylowane odczyty procentowe Budynki/Pula w jednym panelu, które mogły (i
  // legalnie mogą) pokazywać RÓŻNE liczby, bo ten usunięty pasek sumował REALNY,
  // per-miastowy wynik tej tury (zależny też od lokalnych override'ów miast —
  // Wątek C), a suwak niżej pokazuje NOMINALNE ustawienie na kolejne tury. Sama
  // treść (sumBudynki/sumPula) nie ginie — zostaje w `hero-sub` wyżej (opisowo,
  // bez slider-owego stylu) i w wierszu SUMA tabeli per-miasto niżej (dokładne
  // liczby). Regres po R-PRACA-JEDEN-SUWAK-UI-Q1 (który usuwał DRUGI <input>, nie
  // ten nieinteraktywny banner) — ten temat usuwa właśnie ten banner.
  h += '<div class="civ-emp-two">'
    + `<div class="civ-emp-box"><div class="k">PULA IMPERIUM</div><div class="v">${stock} ${deltaHtml(wplywBrutto)}</div></div>`
    + `<div class="civ-emp-box"><div class="k">UTRZYMANIE ULEPSZEŃ</div>`
    + `<div class="v"${upkeep > 0 ? ' style="color:#e07a7a"' : ''}>−${upkeep} `
    + '<span style="font-size:11px;color:#7d8798;font-weight:600">z puli</span></div></div>'
    + '</div>';
  if (autoUlepszeniaKoszt > 0) {
    // OBRONA runda 2 (zarzut #1): pojedynczy box jako JEDYNE dziecko `.civ-emp-two`
    // (grid 1fr 1fr) renderował się na połowie szerokości z pustą drugą kolumną —
    // ten box nie ma pary, więc renderuje się jako pełnoszerokościowy `.civ-emp-box`
    // bez kontenera grid (margin-top:12px zachowany 1:1 z `.civ-emp-two`).
    h += `<div class="civ-emp-box" style="margin-top:12px"><div class="k">AUTO-ULEPSZENIA (AI)</div>`
      + `<div class="v" style="color:#e07a7a">−${autoUlepszeniaKoszt} `
      + '<span style="font-size:11px;color:#7d8798;font-weight:600">z puli</span></div></div>';
  }
  if (cudaKoszt > 0) {
    // R-HUD-ZETONY-EKONOMIA-BRUTTO-Q1: ten sam wzorzec co AUTO-ULEPSZENIA wyżej —
    // pojedynczy box, pełnoszerokościowy poza gridem `.civ-emp-two`.
    h += `<div class="civ-emp-box" style="margin-top:12px"><div class="k">CUDA NA MAPIE</div>`
      + `<div class="v" style="color:#e07a7a">−${cudaKoszt} `
      + '<span style="font-size:11px;color:#7d8798;font-weight:600">z puli</span></div></div>';
  }

  const grid = '1fr 1fr 1fr';
  let tblSumPula = 0;
  let tblSumBud = 0;
  h += `<div class="civ-emp-mini civ-emp-praca-city-tbl" style="margin-top:10px">${miniHeader(['MIASTO', 'DO PULI', 'DO BUDYNKÓW'], grid)}`;
  for (const c of rows) {
    tblSumPula += c.pracaPula;
    tblSumBud += c.pracaBudynki;
    h += miniRow([esc(c.name), miniColColor(c.pracaPula, '#8ec5ff'), miniColColor(c.pracaBudynki, '#d9a441')], grid);
  }
  h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
    + `<div>SUMA</div><div style="text-align:right">${signedTxt(tblSumPula)}</div>`
    + `<div style="text-align:right">${signedTxt(tblSumBud)}</div></div>`;
  h += '</div>';

  h += '<div class="civ-emp-foot">„Do puli” trafia do globalnej puli Pracy (górny pasek). „Do budynków” zasila kolejkę w mieście.</div>';
  if (upkeep > 0) {
    h += `<div class="civ-emp-foot">Ulepszenia (utrzymanie): −${upkeep} Praca/turę z puli — imperium płaci za każde zbudowane ulepszenie surowcowe.</div>`;
  }
  if (autoUlepszeniaKoszt > 0) {
    h += `<div class="civ-emp-foot">Auto-ulepszenia AI (gracz): −${autoUlepszeniaKoszt} Praca z puli w tej turze — koszt terenu postawionego automatycznie (tryb: auto).</div>`;
  }
  if (cudaKoszt > 0) {
    h += `<div class="civ-emp-foot">Cuda na mapie: −${cudaKoszt} Praca z puli w tej turze — postęp budowy Cudów z globalnej puli Pracy imperium.</div>`;
  }

  h += renderEmpirePracaBudgetSplitSection();
  const ownerId = empireGlobalDefaultsUi.getActiveOwnerId?.() ?? 0;
  if (empireGlobalDefaultsUi.canConvertOwnerWorkToTax?.(ownerId)) {
    const max = Math.max(0, stock);
    const taxRate = empireGlobalDefaultsUi.getOwnerWorkTaxRate?.(ownerId) ?? 1;
    const previewText = (work: number, withEffect: boolean): string => {
      const tax = taxForWorkAmount(work, taxRate);
      const base = `${work} Pracy → ${tax} Podatku`;
      if (!withEffect || tax < 1) return base;
      const eff = empireGlobalDefaultsUi.previewOwnerWorkTaxEffect?.(ownerId, tax);
      return eff
        ? `${base} · na koniec tury: +${Math.max(0, Math.round(eff.skarb))} do Skarbca, +${Math.max(0, Math.round(eff.nauka))} do Nauki (wg silnika: suwak, korupcja, Mennica)`
        : base;
    };
    h += `<div class="civ-emp-box civ-emp-work-tax" data-work-tax-convert>`
      + '<div class="k">ZAMIANA PRACY NA PODATEK</div>'
      + `<div class="v">Pozostała pula: ${max} Pracy · 1 Praca → ${taxRate} Podatku</div>`
      + `<div class="civ-emp-work-tax-controls">`
      + `<input type="number" min="0" max="${max}" step="1" value="0" data-work-tax-amount aria-label="Praca do zamiany na podatek" />`
      + `<button type="button" data-work-tax-submit${max < 1 ? ' disabled' : ''}>Zamień na podatek</button></div>`
      + `<div class="civ-emp-foot" data-work-tax-preview>${previewText(0, false)}</div>`
      + '<div class="civ-emp-foot">Zamiana trafia do zwykłego strumienia podatku stolicy na koniec tury: po korupcji i Mennicy dzieli się wg suwaka Podatek/Nauka/Zamożność — do Skarbca idzie udział „Podatek” (Zamożność dodatkowo go mnoży). Dokładny wpływ pokazuje podgląd (po wpisaniu ilości), komunikat po zamianie i „+N/turę” przy Skarbcu. Niewykorzystana Praca zostaje w puli.</div></div>';
    queueMicrotask(() => {
      const host = document.querySelector<HTMLElement>('[data-work-tax-convert]');
      const input = host?.querySelector<HTMLInputElement>('[data-work-tax-amount]');
      const button = host?.querySelector<HTMLButtonElement>('[data-work-tax-submit]');
      const preview = host?.querySelector<HTMLElement>('[data-work-tax-preview]');
      // `input`: tani podglad Praca -> Podatek; `change` (Enter/blur): + realny wplyw na Skarbiec z silnika.
      input?.addEventListener('input', () => {
        const work = Math.max(0, Math.min(max, Math.floor(Number(input.value) || 0)));
        if (preview) preview.textContent = previewText(work, false);
      });
      input?.addEventListener('change', () => {
        const work = Math.max(0, Math.min(max, Math.floor(Number(input.value) || 0)));
        if (preview) preview.textContent = previewText(work, true);
      });
      button?.addEventListener('click', () => {
        if (!input) return;
        const amount = Math.max(0, Math.min(max, Math.floor(Number(input.value) || 0)));
        const tax = taxForWorkAmount(amount, taxRate);
        // Odmowa (0 Pracy / 0 Podatku) idzie do hooka, ktory pokazuje powod - nie cichy brak reakcji.
        if (amount >= 1 && tax >= 1 && !window.confirm(`Zamienić ${amount} Pracy na ${tax} Podatku?`)) return;
        empireGlobalDefaultsUi.onConvertOwnerWorkToTax?.(ownerId, amount);
      });
    });
  }
  h += '</div>';
  return h;
}

/**
 * R-WEB-UI-FOOD-TO-TAX-SPICHLERZ-Q1: ręczna zamiana żywności jest częścią Spichlerza,
 * obok stanu centralnego magazynu. Logika zapasu, kursu, podglądu i akcji pozostaje bez zmian.
 */
function renderFoodTaxConvertSection(): string {
  const ownerId = empireGlobalDefaultsUi.getActiveOwnerId?.() ?? 0;
  if (!empireGlobalDefaultsUi.canConvertOwnerFoodToTax?.(ownerId)) return '';
  // Wartości czytane na żywo: zapas i kurs mogą zmienić się po renderze panelu.
  const liveFoodMax = (): number => Math.max(0, Math.floor(empireGlobalDefaultsUi.getOwnerFoodReserve?.(ownerId) ?? 0));
  const liveFoodRate = (): number => empireGlobalDefaultsUi.getOwnerFoodTaxRate?.(ownerId) ?? 1;
  const foodPreviewText = (food: number, withEffect: boolean): string => {
    const tax = Math.floor(food * liveFoodRate());
    const base = `${food} Żywności → ${tax} Podatku`;
    if (!withEffect || tax < 1) return base;
    const eff = empireGlobalDefaultsUi.previewOwnerWorkTaxEffect?.(ownerId, tax);
    return eff
      ? `${base} · na koniec tury: +${Math.max(0, Math.round(eff.skarb))} do Skarbca, +${Math.max(0, Math.round(eff.nauka))} do Nauki (wg silnika: suwak, korupcja, Mennica)`
      : base;
  };
  const foodMax0 = liveFoodMax();
  const html = `<div class="civ-emp-box civ-emp-work-tax" data-food-tax-convert>`
    + '<div class="k">ZAMIANA ŻYWNOŚCI NA PODATEK</div>'
    + `<div class="v" data-food-tax-stock>Pozostały zapas: ${foodMax0} Żywności · 1 Żywność → ${liveFoodRate()} Podatku</div>`
    + `<div class="civ-emp-work-tax-controls">`
    + `<input type="number" min="0" step="1" value="0" data-food-tax-amount aria-label="Żywność do zamiany na podatek" />`
    + `<button type="button" data-food-tax-submit${foodMax0 < 1 ? ' disabled' : ''}>Zamień na podatek</button></div>`
    + `<div class="civ-emp-foot" data-food-tax-preview>${foodPreviewText(0, false)}</div>`
    + '<div class="civ-emp-foot">Jednorazowo, ręcznie: zamiana zmniejsza zapas Żywności imperium i trafia do podatku stolicy na koniec tury (tak jak zamiana Pracy). Nie schodzi poniżej 0. Wymaga Targowiska. Niewykorzystana Żywność zostaje w zapasie.</div></div>';
  queueMicrotask(() => {
    const host = document.querySelector<HTMLElement>('[data-food-tax-convert]');
    const input = host?.querySelector<HTMLInputElement>('[data-food-tax-amount]');
    const button = host?.querySelector<HTMLButtonElement>('[data-food-tax-submit]');
    const clampAmount = (): number => Math.max(0, Math.min(liveFoodMax(), Math.floor(Number(input?.value) || 0)));
    input?.addEventListener('input', () => {
      const preview = host?.querySelector<HTMLElement>('[data-food-tax-preview]');
      if (preview) preview.textContent = foodPreviewText(clampAmount(), false);
    });
    input?.addEventListener('change', () => {
      const preview = host?.querySelector<HTMLElement>('[data-food-tax-preview]');
      if (preview) preview.textContent = foodPreviewText(clampAmount(), true);
    });
    button?.addEventListener('click', () => {
      if (!input) return;
      const amount = clampAmount();
      const tax = Math.floor(amount * liveFoodRate());
      // Zerowa ilość lub kurs bez podatku: silnik pokazuje komunikat powodu.
      if (amount >= 1 && tax >= 1 && !window.confirm(`Zamienić ${amount} Żywności na ${tax} Podatku?`)) return;
      empireGlobalDefaultsUi.onConvertOwnerFoodToTax?.(ownerId, amount);
      // Odświeżenie stanu i podglądu w Spichlerzu nie czeka na updateHud.
      const stock = host?.querySelector<HTMLElement>('[data-food-tax-stock]');
      const left = liveFoodMax();
      if (stock) stock.textContent = `Pozostały zapas: ${left} Żywności · 1 Żywność → ${liveFoodRate()} Podatku`;
      if (button) button.disabled = left < 1;
      input.value = '0';
      input.max = String(left);
      const preview = host?.querySelector<HTMLElement>('[data-food-tax-preview]');
      if (preview) preview.textContent = foodPreviewText(0, false);
    });
  });
  return html;
}

/**
 * R-PRACA-JEDEN-PODZIAL-Q1 (runda 2/F2): JEDYNY podzial Pracy MIASTA — nie „nadrzedny
 * split calej puli" (tak brzmial ten naglowek, gdy istnial drugi podzial, dzielacy sama
 * pule po raz drugi; ten drugi podzial zostal USUNIETY). Suwakiem jest udzial trafiajacy
 * do puli imperium („Ulepszenia (pula)", 0–50%); Budynki sa dopelnieniem 100% − ten udzial.
 * Ten sam kontrakt i ten sam cap obowiazuja globalnie i w miescie. Nie mieszac z budzetem
 * automatu ulepszen (`pracaAutoPercent`, 0–100%, osobne pole).
 *
 * Historyczne akapity nizej opisuja UX tej sekcji i zostaja bez zmian; wystepujace w nich
 * slowo „Ulepszenia" oznacza ten sam strumien, dzis nazwany w UI `PODZIAL_PRACY_PULA_LBL`.
 *
 * R-PRACA-SUWAKI-DUPLIKAT-I-CAP-MIASTO-Q1 (Wątek B, 2026-08-21): nazewnictwo Budynki/Ulepszenia
 * (zamiast dawnej „Pula Pracy", mylącej z realną PULA IMPERIUM) — patrz `docs/decyzje/...md`.
 *
 * R-PRACA-SUWAKI-DUPLIKAT-I-CAP-MIASTO-Q1 (Wątek F): sygnał „Ulepszenia N%" na samej górze sekcji
 * (był dopiero w wierszu opisowym niżej suwaka) — zostaje.
 *
 * P-PRACA-SPLIT-UI-JEDEN-SUWAK-Q1 (Maciej 2026-08-22, CZYSTY UX — logika procentów, zakres 0–50%
 * i pojedynczy `input` handler bez zmian): Wątek F rozbił tę sekcję na DWA boksy `.civ-emp-two`
 * — lewy „BUDYNKI" był samym odczytem tekstowym bez żadnej kontrolki, prawy „ULEPSZENIA" niósł
 * jedyny faktyczny `<input type="range">` zwężony do połowy szerokości panelu. Właściciel prosi
 * o powrót do JEDNEGO suwaka pełnej szerokości (świadoma, ponowna zmiana zdania wobec Wątku F,
 * nie renegocjacja tamtej decyzji):
 * - jeden tor na całą szerokość, dwukolorowy przez `laborSliderFillStyle()` — błękitny odcinek
 *   Ulepszeń rośnie w prawo razem z uchwytem, złoty odcinek Budynków to reszta toru, granica
 *   kolorów leży dokładnie pod uchwytem (stąd `pctU * 2` — tor 0–100% przy zakresie 0–50);
 * - etykieta „Ulepszenia" po lewej (błękit) i „Budynki" po prawej (złoto), obie z procentem
 *   przeliczanym NA ŻYWO przy przeciąganiu, po tej samej stronie co odpowiadający im odcinek;
 * - klikalne znaczniki MIN/MAX na krańcach toru — ustawiają wartość skrajną (0% / 50%) bez
 *   przeciągania, przez ten sam handler co drag (`input.value = X` + `dispatchEvent('input')`),
 *   więc nie ma drugiej ścieżki zapisu podziału.
 * Uchwyt celowo `neutral`, a nie `blue`/`gold` — jest granicą MIĘDZY dwoma strumieniami, więc nie
 * bierze koloru żadnego z nich.
 */
function renderEmpirePracaBudgetSplitSection(): string {
  // R-PRACA-JEDEN-PODZIAL-Q1: ten suwak steruje JEDYNYM podzialem Pracy — tym samym
  // polem (`CityPodzialPracy.procentBudynki`), ktore ustawia suwak w miescie. Wczesniej
  // czytal osobny `EmpirePracaSplit.procentUlepszenia`, wiec dwa suwaki dzielily te sama
  // Prace dwa razy i mogly pokazac stan nie sumujacy sie do 100% („100 i 50").
  const getDef = empireGlobalDefaultsUi.getOwnerDefaultPodzialPracy;
  const onChange = empireGlobalDefaultsUi.onOwnerDefaultPodzialPracyChange;
  if (!getDef || !onChange) return '';
  // R-HOTSEAT-USTAWIENIA-KOPIOWANE-Q1: patrz komentarz w renderDefaultHandelSplitSection.
  const ownerId = empireGlobalDefaultsUi.getActiveOwnerId?.() ?? 0;
  const pctU = procentPuliImperiumZBudynkow(getDef(ownerId)?.procentBudynki);
  const pctB = 100 - pctU;
  const id = 'emp-praca-empire-budget-split';
  // R-PRACA-JEDEN-PODZIAL-Q1 (pkt 6, runda 2/F2): tooltip mowil „Nadrzedny podzial CALEJ
  // PULI Pracy imperium" — opisywal USUNIETY drugi podzial (`splitEmpirePracaBudget`),
  // ktory dzielil sama pule jeszcze raz. Ten suwak dzieli Prace MIASTA na budynki i pule,
  // dokladnie raz, tak samo globalnie i w miescie. Nazwa strumienia jest jedna dla calego
  // UI (`PODZIAL_PRACY_PULA_LBL*` z `game/cities.ts`) — wczesniej ten panel byl trzecia,
  // rozjechana nazwa tej samej liczby („Ulepszenia" bez kwalifikatora).
  const tip = `Jeden podział Pracy miasta: ${PODZIAL_PRACY_PULA_LBL_PELNA} `
    + `0–${MAX_PROCENT_PULI_IMPERIUM}%, Budynki = reszta do 100%. `
    + 'Ten sam suwak działa globalnie i w mieście. '
    + PODZIAL_PRACY_PULA_TIP
    + ' To nie jest budżet automatu ulepszeń (osobne pole, 0–100%).';
  const tipMin = `Kliknij, aby ustawić minimum: ${PODZIAL_PRACY_PULA_LBL} 0% — cała Praca do Budynków.`;
  const tipMax = `Kliknij, aby ustawić maksimum: ${PODZIAL_PRACY_PULA_LBL} ${MAX_PROCENT_PULI_IMPERIUM}%`
    + ' — połowa Pracy miasta do puli imperium.';
  let h = `<div class="civ-emp-sect" style="margin-top:2px;border-top:1px solid #242c3a;padding-top:16px" id="${id}">`
    + `<div class="civ-emp-eyebrow" title="${esc(tip)}">PODZIAŁ PRACY</div>`
    + `<div class="civ-emp-hero" style="margin:2px 0 10px;font-size:20px" data-praca-empire-split-hero>${PODZIAL_PRACY_PULA_LBL} ${pctU}%</div>`
    + '<div class="civ-emp-praca-split-head">'
    + `<span class="civ-emp-slider-label blue">${PODZIAL_PRACY_PULA_LBL} `
    + `<b data-praca-empire-split-upgrades>${pctU}%</b></span>`
    + '<span class="civ-emp-slider-label gold">Budynki '
    + `<b data-praca-empire-split-buildings>${pctB}%</b></span>`
    + '</div>'
    + `<input type="range" class="civ-emp-slider neutral" min="0" max="${MAX_PROCENT_PULI_IMPERIUM}" step="1" value="${pctU}" `
    + `style="width:100%;background:${laborSliderFillStyle(pctU * 2)}" `
    + `data-praca-empire-split title="${esc(tip)}" />`
    + '<div class="civ-emp-praca-split-ends">'
    + `<button type="button" class="civ-emp-praca-split-end${pctU === 0 ? ' on' : ''}" `
    + `data-praca-empire-split-min title="${esc(tipMin)}">MIN 0%</button>`
    + `<button type="button" class="civ-emp-praca-split-end${pctU === MAX_PROCENT_PULI_IMPERIUM ? ' on' : ''}" `
    + `data-praca-empire-split-max title="${esc(tipMax)}">MAX ${MAX_PROCENT_PULI_IMPERIUM}%</button>`
    + '</div></div>';
  queueMicrotask(() => {
    const host = document.getElementById(id);
    const input = host?.querySelector<HTMLInputElement>('input[data-praca-empire-split]');
    if (!input) return;
    const btnMin = host?.querySelector<HTMLButtonElement>('[data-praca-empire-split-min]');
    const btnMax = host?.querySelector<HTMLButtonElement>('[data-praca-empire-split-max]');
    input.addEventListener('input', () => {
      const pctU = Math.max(0, Math.min(MAX_PROCENT_PULI_IMPERIUM, Math.round(Number(input.value))));
      onChange(ownerId, podzialPracyZProcentuPuli(pctU));
      input.style.background = laborSliderFillStyle(pctU * 2);
      const hero = host?.querySelector('[data-praca-empire-split-hero]');
      if (hero) hero.textContent = `${PODZIAL_PRACY_PULA_LBL} ${pctU}%`;
      const upgrades = host?.querySelector('[data-praca-empire-split-upgrades]');
      if (upgrades) upgrades.textContent = `${pctU}%`;
      const buildings = host?.querySelector('[data-praca-empire-split-buildings]');
      if (buildings) buildings.textContent = `${100 - pctU}%`;
      btnMin?.classList.toggle('on', pctU === 0);
      btnMax?.classList.toggle('on', pctU === MAX_PROCENT_PULI_IMPERIUM);
    });
    // Klik w znacznik krańca = dokładnie to samo, co przeciągnięcie uchwytu do końca toru:
    // ustawiamy `value` i odpalamy TEN SAM event `input`, żeby zapis podziału i odświeżenie
    // etykiet/gradientu miały jedną jedyną ścieżkę (handler wyżej).
    const jumpTo = (value: number) => {
      input.value = String(value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    btnMin?.addEventListener('click', () => jumpTo(0));
    btnMax?.addEventListener('click', () => jumpTo(MAX_PROCENT_PULI_IMPERIUM));
  });
  return h;
}

/**
 * R-DESIGN-11-ZAKLADEK faza 2 — Klatka 3: Nauka dostaje własny blok top-level. BEZ przycisku
 * „Otwórz hub badań" (rejestr decyzji designera §5/§8, punkt 5, Maciej 2026-08-14: ODŁOŻONE —
 * „do potwierdzenia, czy hub ma istnieć jako cel linku... bez niego klatka zostaje bez zmian") —
 * pominięty CAŁKOWICIE w tej fazie, nie renderowany nawet jako placeholder. BEZ własnego suwaka
 * podatku — Nauka finansowana z TEGO SAMEGO % co Skarbiec/Zamożność (jeden suwak, mieszka w
 * `renderSkarbiecTaxSplitSection`, patrz `econSliderVisibilityForOnlyEconId` i box „ŹRÓDŁO
 * FINANSOWANIA" niżej, który tylko WSKAZUJE suwak, nie duplikuje go).
 */
/**
 * R-WEB-UI-RESOURCE-CARD-NUMBERS-ONLY-DETAILS-COLLAPSED-Q1 (Maciej 2026-11-15): nagłówek Surowce
 * pokazuje SAME liczby „+brutto → +netto” (bez słów i bez „szt. / turę”). Opis (brutto = produkcja
 * przed zużyciem, netto = po zużyciu obywateli, budynków i wojska) idzie do `title` tooltipu.
 * R-WEB-UI-GROSS-NET-NUMBERS-ONLY-UNIFY-AND-WIKI-Q1 (Maciej 2026-11-15, decyzja A): ta sama
 * konwencja dla Nauki, Żywności i Handlu; dawna `grossNetSub` (słowa „Brutto/netto / turę”) usunięta.
 * Jednostka (PN, 🍞, złota) i dawny opis trafiają do `title` tooltipu.
 * / EN: header line with numbers only; the explanation and unit live in the tooltip.
 */
export function grossNetNumbersSub(brutto: number | undefined, netto: number | undefined, tooltip: string): string {
  if (brutto === undefined || netto === undefined) return '';
  const b = Math.round(brutto);
  const n = Math.round(netto);
  const cls = n < 0 ? 'neg' : 'pos';
  return `<div class="civ-emp-hero-sub civ-emp-grossnet" title="${esc(tooltip)}">`
    + `<b>${signedPl(b)}</b> → <b class="${cls}">${signedPl(n)}</b></div>`;
}

/**
 * R-WEB-UI-GROSS-NET-NUMBERS-ONLY-UNIFY-AND-WIKI-Q1 (decyzja A, wariant jednej liczby): gdy brutto = netto
 * (Nauka, Handel), pokazuje JEDNĄ liczbę bez strzałki „→”. Opis i jednostka idą do `title` tooltipu.
 */
export function singleNumberSub(value: number | undefined, tooltip: string): string {
  if (value === undefined) return '';
  const v = Math.round(value);
  const cls = v < 0 ? 'neg' : 'pos';
  return `<div class="civ-emp-hero-sub civ-emp-grossnet" title="${esc(tooltip)}">`
    + `<b class="${cls}">${signedPl(v)}</b></div>`;
}

function renderNaukaSection(
  rows: EmpireDetailSnap['cityEcon'],
  economy: EmpireDetailSnap['economy'],
  research: EmpireDetailSnap['research'],
): string {
  const rate = Math.round(economy.naukaRate ?? 0);
  const bank = Math.floor(economy.nauka ?? 0);
  const getDef = handelSplitUi.getOwnerDefault;
  // R-HOTSEAT-USTAWIENIA-KOPIOWANE-Q1: patrz komentarz w renderDefaultHandelSplitSection.
  const ownerId = handelSplitUi.getActiveOwnerId?.() ?? 0;
  const split = getDef ? normalizePodzialHandlu(getDef(ownerId) ?? { procentPieniadz: 30, procentNauka: 60, procentLuksus: 10 }) : null;
  const procentNauka = split ? split.procentNauka : 20;
  const heroCls = rate < 0 ? 'neg' : 'pos';

  let h = '<div class="civ-emp-sect" data-section="nauka">'
    + '<div class="civ-emp-eyebrow">NAUKA IMPERIUM</div>'
    + `<div class="civ-emp-hero ${heroCls}">${signedPl(rate)} PN / turę</div>`
    + singleNumberSub(rate, 'Nauka nie ma dziś kosztów — brutto = netto. Jednostka: PN na turę.');

  if (rows.length === 0) {
    h += `<div class="civ-emp-hero-sub">Bank badań <b>${bank}</b> PN</div>`
      + '<div class="civ-emp-empty">Brak miast — produkcja Nauki pojawi się po założeniu osiedli.</div></div>';
    return h;
  }

  h += `<div class="civ-emp-hero-sub">Bank badań <b>${bank}</b> PN · finansowana <b>${procentNauka}%</b> podatku · `
    + `${rows.length} ${miastoCountWord(rows.length)}</div>`;

  h += '<div class="civ-emp-two">';
  // Znalezisko przy tej fazie (NIE naprawiane tu, poza zakresem UI): playtest „?playtest=mapa"
  // (main.ts ok. linii 29253) ustawia `player.badana = 'Metalurgia Brązu'` — nazwa niedopasowana
  // do żadnego wpisu `data/tech.json` (dziś „Brązownictwo") — `getResearchState()` wtedy nie
  // znajduje `def`, więc `kosztCelu` wraca 0. F3 KOREKTA (2026-08-14, Evaluator zweryfikował
  // buildem): poprzednia wersja tego komentarza twierdziła że bez guarda pasek byłby sztucznie
  // pełny („dzielenie przez 0 daje postepFraction=1") — NIEPRAWDA. `getResearchState()`
  // (playerState.ts) inicjalizuje `postepFraction=0` i dzieli WYŁĄCZNIE wewnątrz
  // `if (kosztCelu>0)`; bez guarda pasek renderowałby się PUSTY (0%), nie pełny. Prawdziwy
  // powód guarda to wyświetlany TEKST: bez niego pokazałby mylące „N / 0 PN" (zero widoczne w
  // mianowniku LICZBY, nie dzielenie w kodzie) — guard chroni czytelność tej liczby, nie kształt
  // paska.
  // EN: found during this phase (NOT fixed here, out of UI scope): the "?playtest=mapa" preset
  // sets a stale tech name not matching today's tech.json, so the engine can't resolve `def` and
  // returns kosztCelu=0. F3 CORRECTION (2026-08-14, Evaluator verified via build): the previous
  // version of this comment claimed the bar would render artificially full without the guard
  // ("division by zero gives postepFraction=1") — FALSE. `getResearchState()` (playerState.ts)
  // initializes `postepFraction=0` and divides ONLY inside `if (kosztCelu>0)`; without the guard
  // the bar would render EMPTY (0%), not full. The guard's real purpose is the displayed TEXT:
  // without it, it would show a misleading "N / 0 PN" (the zero visible in the NUMBER's
  // denominator, not an actual division in the code) — the guard protects that number's
  // readability, not the bar's shape.
  if (research && research.kosztCelu > 0) {
    const pctBar = Math.max(0, Math.min(100, Math.round(research.postepFraction * 100)));
    const etaTxt = research.turnsLeft == null
      ? '—'
      : (research.turnsLeft > 0 ? `${research.turnsLeft} ${turaCountWord(research.turnsLeft)}` : '<1 tury');
    h += '<div class="civ-emp-box"><div class="k">BADANE TERAZ</div>'
      + `<div class="v">${esc(research.targetLabel)}</div>`
      + `<div class="civ-emp-bar" style="margin-top:7px;height:6px;margin-bottom:0">`
      + `<span class="fill" style="width:${pctBar}%;background:linear-gradient(90deg,#2c4a6b,#8ec5ff)"></span></div>`
      + `<div style="font-size:10.5px;color:#7d8798;margin-top:5px">${Math.round(research.pula)} / `
      + `${Math.round(research.kosztCelu)} PN · ETA ${etaTxt}</div></div>`;
  } else if (research) {
    h += '<div class="civ-emp-box"><div class="k">BADANE TERAZ</div>'
      + `<div class="v">${esc(research.targetLabel)}</div>`
      + '<div style="font-size:10.5px;color:#7d8798;margin-top:7px">Koszt celu nieznany (dane techu '
      + 'niedopasowane) · bank <b style="color:#e8ebf0">' + Math.round(research.pula) + '</b> PN</div></div>';
  } else {
    h += '<div class="civ-emp-box"><div class="k">BADANE TERAZ</div>'
      + '<div class="v" style="color:#7d8798;font-size:12px;font-weight:600">Brak wybranego celu</div></div>';
  }
  h += '<div class="civ-emp-box"><div class="k">ŹRÓDŁO FINANSOWANIA</div>'
    + `<div class="v" style="color:#8ec5ff">${procentNauka}% podatku</div>`
    + '<div style="font-size:10.5px;color:#7d8798;margin-top:7px;line-height:1.4">Suwak Skarb / Nauka / '
    + 'Zamożność — sekcja Skarbiec</div></div>';
  h += '</div>';

  const grid = '1fr 1fr';
  let tblSum = 0;
  h += `<div class="civ-emp-mini civ-emp-nauka-city-tbl" style="margin-top:10px">${miniHeader(['MIASTO', 'NAUKA'], grid)}`;
  for (const c of rows) { tblSum += c.nauka; h += miniRow([esc(c.name), miniColColor(c.nauka, '#8ec5ff')], grid); }
  h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
    + `<div>SUMA</div><div style="text-align:right">${signedTxt(tblSum)}</div></div>`;
  h += '</div>';

  h += '<div class="civ-emp-foot">Nauka z miast trafia do banku badań. Hub badań — przycisk Nauka na lewym pasku.</div>';
  h += '</div>';
  return h;
}

/**
 * R-DESIGN-11-ZAKLADEK faza 2 — Klatka 11 (wariant A ZATWIERDZONY 2026-08-14): Religia dostaje
 * własny blok top-level, kompletnie od zera (dotąd tylko jeden filtrowany wiersz `econRows`,
 * `detailFor` bez klucza 'religia', patrz stary komentarz w `render()`).
 *
 * ⚠️ ROZBIEŻNOŚĆ ŚWIADOMA WOBEC MAKIETY — sekcja „Efekty" w makiecie pokazuje 3 pozycje
 * (Zadowolenie/Porządek/Świątynie); tu są WYŁĄCZNIE 2 (Zadowolenie, Świątynie). Sprawdzone w
 * silniku (`gra/src/game/culture-religion.ts`, `ReligionParams`): istnieje
 * `zadowolenieDominujaca`/`karaObca` (religia → Zadowolenie) i `swiatyniaBonusSzerzenia` (religia
 * → tempo szerzenia), ale ŻADEN parametr nie wiąże religii z Porządkiem wprost — `order.ts` bierze
 * Porządek z zupełnie innych wag (`porzadek_waga_szczescie`/`porzadek_waga_prawo`), nie z religii.
 * Wpisanie liczby przy „Porządek" byłoby wymyśloną wartością bez pokrycia w silniku (zakaz z
 * CLAUDE.md §3 „każda liczba ma nazwany parametr" — nazwany parametr musi istnieć NAPRAWDĘ, nie
 * tylko nazewniczo). Zgłoszone do rejestru pytań (nie ABC — brak realnej alternatywy do wyboru,
 * to obserwacja o luce, nie decyzja produktowa) zamiast cichego zgadywania liczby.
 */
function renderReligiaSection(religion: EmpireDetailSnap['religion']): string {
  let h = '<div class="civ-emp-sect" data-section="religia">'
    + '<div class="civ-emp-eyebrow">RELIGIA IMPERIUM</div>';

  if (religion.cities.length === 0) {
    h += `<div class="civ-emp-hero pos">${esc(religion.stateReligionLabel)}</div>`
      + '<div class="civ-emp-empty">Brak miast — wyznawcy pojawią się po założeniu osiedli.</div></div>';
    return h;
  }

  h += '<div style="display:flex;align-items:center;gap:12px;margin-top:4px">'
    + `<span class="civ-emp-relig-medallion">${brandIconSvg('cp-religion', 24)}</span>`
    + '<span style="flex:1;min-width:0">'
    + `<span class="civ-emp-relig-name">${esc(religion.stateReligionLabel)}</span>`
    + '<span class="civ-emp-relig-sub">religia państwowa · własna</span></span></div>';

  h += '<div class="civ-emp-two">'
    + `<div class="civ-emp-box"><div class="k">WYZNAWCY</div><div class="v">${formatManpowerCompact(religion.totalAdherents)} `
    + `<span style="font-size:11px;color:#78c95a;font-weight:600">${religion.ownSharePct}%</span></div></div>`
    + `<div class="civ-emp-box"><div class="k">WIARA / TURĘ</div><div class="v">${signedTxt(religion.faithRatePerTurn)}</div></div>`
    + '</div>';

  h += split2BarHtml(religion.ownSharePct, '#6a4010', '#d9a441', religion.foreignSharePct, '#3a4657', '#9aa4b2');
  h += '<div style="display:flex;gap:8px;margin-top:6px;font-size:11px">'
    + `<span style="flex:1" class="civ-emp-slider-label gold">${esc(religion.stateReligionLabel)} ${religion.ownSharePct}%</span>`;
  if (religion.foreignSharePct > 0) {
    h += `<span class="civ-emp-slider-label neutral">${esc(religion.foreignLabel ?? 'Inne religie')} ${religion.foreignSharePct}%</span>`;
  }
  h += '</div>';

  h += '<div class="civ-emp-relig-fx-hdr">Efekty</div>'
    + '<div class="civ-emp-relig-fx">'
    + '<div class="civ-emp-relig-fx-row"><span>Zadowolenie (miasta z dominującą religią państwa)</span>'
    + `<span class="v">+${religion.zadowolenieBonus}</span></div>`
    + `<div class="civ-emp-relig-fx-row"><span>Świątynie</span><span class="v neutral">${religion.templeCount}</span></div>`
    + '</div>';

  const grid = '1fr 1.1fr 0.8fr';
  h += '<div class="civ-emp-relig-fx-hdr">Miasta</div>'
    + `<div class="civ-emp-mini civ-emp-religia-city-tbl">${miniHeader(['MIASTO', 'RELIGIA', 'WYZNAWCY'], grid)}`;
  for (const c of religion.cities) {
    const relCell = c.religionLabel === '—'
      ? '<span style="color:#6f7889">—</span>'
      : `<span style="color:${c.isOwn ? '#d9a441' : '#9aa4b2'}">${esc(c.religionLabel)}</span>`;
    h += miniRow([esc(c.name), relCell, formatManpowerCompact(c.adherents)], grid);
  }
  h += '</div>';

  h += '<div class="civ-emp-foot">Pełne rozbicie per miasto — panel miasta, zakładka Religia. '
    + '„Efekty” — bonusy religii państwa aktywne w mieście, gdzie ona dominuje.</div>';
  h += '</div>';
  return h;
}

/**
 * P-SUROWCE-BRAK-SZCZEGOLOW-ZUZYCIA punkt 2 (Maciej 2026-08-12) — kolumny UKRYTE przez
 * checkboxy filtra nad tabelą „Miasta". Trwa między renderami (nie reset przy każdym
 * odświeżeniu), bo to czysto stan wyświetlania — analogicznie do `activeSection` wyżej.
 * MIASTO (id, `toggle:false` w MIASTA_TABLE_COLUMNS) nigdy tu nie trafia — checkbox dla niej
 * się nie renderuje (zobacz `cityMiastaColFilterHtml`).
 */
const miastaHiddenCols = new Set<string>();

/** Checkboxy widoczności kolumn — punkt (a) zadania. Kolejność kolumn (`grid-template-columns`)
 *  zostaje jak dziś; checkbox WYŁĄCZNIE pokazuje/ukrywa, nie zmienia kolejności. */
function cityMiastaColFilterHtml(): string {
  const chips = MIASTA_TABLE_COLUMNS.filter(c => c.toggle).map(c => {
    const checked = miastaHiddenCols.has(c.id) ? '' : ' checked';
    return `<label class="civ-emp-colchk"><input type="checkbox" data-miasta-col="${esc(c.id)}"${checked}> ${esc(c.label)}</label>`;
  }).join('');
  return `<div class="civ-emp-colfilter" id="civ-emp-miasta-colfilter">${chips}</div>`;
}

// Eksport dla testów -- patrz komentarz przy cityMiastaMiniDetail wyżej (ten sam powód: realna
// symulacja checkboxów w jsdom zamiast dopasowania tekstu).
export function wireMiastaColFilter(): void {
  const host = document.getElementById('civ-emp-miasta-colfilter');
  if (!host) return;
  for (const inp of Array.from(host.querySelectorAll<HTMLInputElement>('input[data-miasta-col]'))) {
    inp.addEventListener('change', () => {
      const id = inp.dataset.miastaCol;
      if (!id) return;
      if (inp.checked) miastaHiddenCols.delete(id); else miastaHiddenCols.add(id);
      render();
    });
  }
}

/** Komórka jednego wiersza miasta dla danej kolumny (`colId` = `MiastaColDef.id`). */
function miastaCellFor(r: {
  name: string; obyw: number; ludnoscLabel: string; wzrost: number | null;
  praca: number; pieniadz: number; zywnosc: number | null;
  surowce: Record<string, number> | undefined;
}, colId: string): string {
  switch (colId) {
    case 'miasto': return esc(r.name);
    case 'obyw': return String(r.obyw);
    case 'ludnosc': return esc(r.ludnoscLabel);
    case 'wzrost': return r.wzrost != null ? `${Math.round(r.wzrost)}%` : '—';
    case 'praca': return signedTxt(r.praca);
    case 'pieniadz': return signedTxt(r.pieniadz);
    case 'zywnosc': return r.zywnosc != null ? signedIntTxt(r.zywnosc) : '—';
    // Punkt (b): utrzymanie surowcowe budynków W TYM mieście — patrz JSDoc
    // EmpireCityEconRow.utrzymanieSurowcowBudynkow (empireDetailTypes.ts) skąd DOKŁADNIE
    // pochodzi ta liczba (buildingResourceUpkeepForCityId w main.ts, per-miasto z definicji).
    case 'surowce': return formatResourceUpkeepEmpireLine(r.surowce);
    default: return '—';
  }
}

// Eksport dla testów (ten sam wzorzec co resUsageDetailsHtml wyżej) — pozwala testowi NAPRAWDĘ
// zbundlować i wywołać tę funkcję (esbuild+jsdom, symulacja checkboxów filtra kolumn) zamiast
// dopasowywać tekst w źródle (zadanie 3, empire-miasta-table-test.cjs sekcja L).
// / EN: exported for tests (same pattern as resUsageDetailsHtml above) — lets the test REALLY
// bundle and call this function (esbuild+jsdom, column-filter checkbox simulation) instead of
// matching text in the source.
export function cityMiastaMiniDetail(
  ce: EmpireDetailSnap['cityEcon'],
  cp: EmpireDetailSnap['cityPobor'],
  food: EmpireFoodSnap,
  e: EmpireDetailSnap['economy'],
): string {
  if (cp.length === 0) {
    return '<div class="civ-emp-empty">Brak miast — załóż osiedle na mapie.</div>';
  }
  const foodById = new Map(food.perCityRows.map(r => [r.cityId, r]));
  // Dane per miasto liczone RAZ — użyte zarówno do wierszy, jak i do wiersza podsumowania
  // (punkt c), żeby suma/średnia w stopce dokładnie odpowiadały temu, co widać w wierszach
  // powyżej (nie osobne, mogące się rozjechać przeliczenie).
  // P-EMPIRE-MIASTA-JOIN-INDEX (naprawa F2, Evaluator FAIL na 89c16ec1): `ce` (cityEcon) i `cp`
  // (cityPobor) powstają jako `pc.map(...)` z TEJ SAMEJ tablicy źródłowej w main.ts
  // (buildEmpireDetailSnap) — są RÓWNOLEGŁE INDEKSOWO. Join po nazwie (`ce.find(c => c.name
  // === pob.name)`) był błędny: nazwy miast NIE są unikalne w obrębie jednej cywilizacji
  // (`captureCity()` w siege.ts zachowuje nazwę zdobytego miasta), więc dwa miasta tego samego
  // ownera o tej samej nazwie dawały: oba wiersze dostawały dane PIERWSZEGO dopasowania, a
  // wiersz podsumowania liczył podwójnie i gubił drugie miasto całkowicie. Food joinowane po
  // cityId (patrz EmpireCityPoborRow.cityId, empireDetailTypes.ts) z tego samego powodu.
  // / EN: `ce`/`cp` are index-parallel (built from the same `pc.map()` in main.ts) — joining by
  // name was wrong because city names are not unique within one civilization (captureCity()
  // keeps the conquered city's name); two same-owner cities sharing a name both got the FIRST
  // match's data, and the summary row double-counted one and lost the other entirely. Food is
  // joined by cityId for the same reason.
  const rows = cp.map((pob, i) => {
    const econ = ce[i];
    const fd = foodById.get(pob.cityId);
    return {
      name: pob.name,
      obyw: pob.ludki,
      ludnoscLabel: pob.ludnoscAbsLabel,
      ludnoscAbsolutna: pob.ludnoscAbsolutna,
      // `wzrost` = NOMINALNA wartość — czyta ją WYŁĄCZNIE komórka per-miasto (miastaCellFor
      // niżej), CELOWO bez bramki `nakarmione`. ECHO B (P-PANEL-MIASTA-VS-SPICHLERZ-WZROST
      // -ROZJAZD-Q1, Maciej 2026-08-16) dotyczy wyłącznie wiersza ŚREDNIA/SUMA — komórki
      // per-miasto tej tabeli zostają nominalne, bez zmian.
      // / EN: `wzrost` = NOMINAL value — read ONLY by the per-city cell below, deliberately
      // without the `nakarmione` gate. ECHO B applies only to the AVG/SUM footer row —
      // per-city cells stay nominal, unchanged.
      wzrost: fd != null ? fd.wzrostProcent : null,
      // `wzrostEff` = EFEKTYWNA wartość (miasto głodujące → 0%), TA SAMA konwencja co
      // `wzrostEff` w renderSpichlerzCentralnySection() (identyczny warunek głodu
      // `nakarmione === false`) — czyta ją WYŁĄCZNIE wiersz podsumowania niżej, żeby ŚREDNIA
      // w zakładce Miasta zgadzała się z SUMĄ w zakładce Spichlerz dla tych samych danych.
      // / EN: `wzrostEff` = EFFECTIVE value (a starving city → 0%), same convention as
      // `wzrostEff` in renderSpichlerzCentralnySection() (identical `nakarmione === false`
      // hunger test) — read ONLY by the summary row, so the Miasta tab's AVG matches the
      // Spichlerz tab's SUM for the same data (ECHO B).
      wzrostEff: fd != null ? (fd.nakarmione === false ? 0 : fd.wzrostProcent) : null,
      praca: (econ?.pracaPula ?? 0) + (econ?.pracaBudynki ?? 0),
      pieniadz: econ?.pieniadz ?? 0,
      zywnosc: fd != null ? fd.bilans : null,
      surowce: econ?.utrzymanieSurowcowBudynkow,
    };
  });

  const cols: MiastaColDef[] = visibleMiastaColumns(miastaHiddenCols);
  const grid = miastaColumnGridTemplate(cols);

  let h = `<div class="civ-emp-note">Miasta imperium: <b>${e.osiedla}</b>`
    + ` · przyrost ludności łącznie: <b>${signedPl(e.ludnoscRate ?? 0)}</b> obywateli na turę</div>`;
  // Punkt (a): checkboxy widoczności kolumn nad tabelą.
  h += cityMiastaColFilterHtml();
  h += `<div class="civ-emp-mini-scroll"><div class="civ-emp-mini">`;
  h += miniHeader(cols.map(c => (c.iconId ? { label: c.label, iconId: c.iconId } : c.label)), grid);
  for (const r of rows) {
    h += miniRow(cols.map(c => miastaCellFor(r, c.id)), grid);
  }
  // Punkt (c): wiersz podsumowania — suma każdej kolumny, poza WZROST gdzie to ŚREDNIA
  // (computeMiastaSummaryRow, empireMiastaTable.ts — czysta agregacja liczb z wierszy powyżej,
  // zero nowego przeliczenia ekonomii). ECHO B (P-PANEL-MIASTA-VS-SPICHLERZ-WZROST-ROZJAZD-Q1,
  // Maciej 2026-08-16): wejście `wzrostProcent` to `r.wzrostEff` (EFEKTYWNY, głodujące miasto
  // = 0), NIE `r.wzrost` (nominalny, ten czytają tylko komórki per-miasto powyżej) — inaczej
  // ŚREDNIA tej tabeli rozjeżdżałaby się z SUMĄ zakładki Spichlerz dla tych samych danych.
  // / EN: ECHO B — the `wzrostProcent` input is `r.wzrostEff` (EFFECTIVE, starving city = 0),
  // NOT `r.wzrost` (nominal, read only by the per-city cells above) — otherwise this table's
  // AVG would diverge from the Spichlerz tab's SUM for the same data.
  const summary = computeMiastaSummaryRow(rows.map(r => ({
    obyw: r.obyw,
    ludnoscAbsolutna: r.ludnoscAbsolutna,
    wzrostProcent: r.wzrostEff,
    praca: r.praca,
    pieniadz: r.pieniadz,
    zywnosc: r.zywnosc ?? 0,
    surowce: r.surowce,
  })));
  const summaryCellFor = (colId: string): string => {
    switch (colId) {
      case 'miasto': return 'SUMA / ŚREDNIA';
      case 'obyw': return String(summary.obywTotal);
      case 'ludnosc': return esc(formatManpowerCompact(summary.ludnoscAbsolutnaTotal));
      case 'wzrost': return summary.wzrostProcentAvg != null ? `${summary.wzrostProcentAvg}%` : '—';
      case 'praca': return signedTxt(summary.pracaTotal);
      case 'pieniadz': return signedTxt(summary.pieniadzTotal);
      case 'zywnosc': return signedIntTxt(summary.zywnoscTotal);
      case 'surowce': return formatResourceUpkeepEmpireLine(summary.surowceTotal);
      default: return '';
    }
  };
  h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
    + cols.map(c => `<div>${summaryCellFor(c.id)}</div>`).join('') + `</div>`;
  h += '</div></div>';
  h += '<div class="civ-emp-foot">'
    + 'PRACA = suma do puli imperium i do budynków w mieście / turę · '
    + 'PIENIĄDZ = wpływ netto do skarbca po suwakach · '
    + 'ŻYWNOŚĆ = bilans lokalny miasta (produkcja − racje) · '
    + 'WZROST = szacowany % wzrostu ludności (szczegóły w panelu miasta) · '
    + 'SUROWCE = zapotrzebowanie surowcowe budynków wybudowanych W TYM mieście / turę (pełne, '
    + 'bez klamrowania do zapasu magazynu — patrz „Zobacz szczegóły zużycia” niżej) — obywatele '
    + '(magazyn centralny) i wojsko (porusza się po mapie) są civ-wide, bez podziału na miasta; '
    + 'to POPYT przypisany do miasta — faktyczny drenaż magazynu idzie z puli CAŁEGO imperium '
    + '(surowiec może zejść z zapasu innego miasta); pełne rozbicie budynki/obywatele/wojsko per '
    + 'surowiec: sekcja SUROWCE → karta surowca → „Zobacz szczegóły zużycia”.</div>'
    + '<div class="civ-emp-foot">Wiersz „SUMA / ŚREDNIA” na dole — suma dla każdej kolumny, poza '
    + 'WZROST (tam średnia z miast, dla których wzrost jest znany).</div>';
  // N1 (Evaluator, notatka na 89c16ec1): queueMicrotask(wireMiastaColFilter) NIE jest tu wołane —
  // ta funkcja bywa wołana 2x na render() (patrz detailFor w render()), co podpinałoby listenery
  // podwójnie. Wiring przeniesiony do JEDNEGO wywołania w render(), po bodyEl.innerHTML=.
  // / EN: queueMicrotask(wireMiastaColFilter) intentionally NOT called here — this function used
  // to be invoked twice per render() (see detailFor in render()), which would double-wire
  // listeners. Wiring moved to a SINGLE call in render(), after bodyEl.innerHTML=.
  return h;
}

/* ══════════════════════════════════════════════════════════════════════════════════════════
   R-DESIGN-11-ZAKLADEK faza 3 — Klatki 8 i 9: rozejście wspólnej zakładki `econ-miasta` na dwa
   niezależne bloki „Miasto" (kąt produkcyjny, §8.10) i „Obywatele" (kąt społeczny, §8.11).

   ⚠️ ZAKRES ŚWIADOMIE WĘŻSZY NIŻ MAKIETA — powód i dokładna lista pominięć przy każdej funkcji
   niżej. Reguła przyjęta za precedensem `renderReligiaSection()` w tym samym pliku (pominięty
   wiersz „Porządek" z makiety, bo żaden parametr silnika go nie niesie): pozycja z makiety, dla
   której `EmpireDetailSnap` NIE ma pola, jest POMIJANA i opisana, a NIE wypełniana wymyśloną
   liczbą — CLAUDE.md §3 („każda liczba ma nazwany parametr i jednostkę"; nazwany parametr musi
   istnieć NAPRAWDĘ). Dociągnięcie brakujących danych wymaga zmian w `main.ts`
   (`buildEmpireDetailSnap`) i `empireDetailTypes.ts`, czyli poza zakresem tego zlecenia
   („dane/liczby/logika biznesowa bez zmian").
   Kolejność cięcia zakresu wzięta z rejestru decyzji designera §8 pkt 3: wpływy do skarbca →
   surowce → kolejka → budynki → obrona/populacja.
   EN: the shared `econ-miasta` tab splits into two independent blocks. Scope is deliberately
   narrower than the mockup: any mockup item with no backing field in `EmpireDetailSnap` is
   OMITTED and documented rather than filled with an invented number — same rule the existing
   `renderReligiaSection()` already applies to the mockup's "Order" row.
   ══════════════════════════════════════════════════════════════════════════════════════════ */

/**
 * Zakres zakładki „Miasto": `null` = całe imperium, inaczej `cityId` wybranego miasta.
 * Trwa między renderami (czysty stan wyświetlania — jak `miastaHiddenCols` wyżej).
 * Klucz to `cityId`, NIE indeks ani nazwa — patrz P-EMPIRE-MIASTA-JOIN-INDEX
 * (`EmpireCityPoborRow.cityId` JSDoc): nazwy miast NIE są unikalne po podboju.
 * EN: "Miasto" tab scope: null = whole empire, otherwise the selected city's `cityId` (not an
 * index, not a name — city names are not unique after conquest).
 */
let miastoScopeCityId: string | null = null;

/**
 * Typy surowca ODZNACZONE w sekcji „Produkowane surowce" zakładki Miasto. Rozszerzenie
 * istniejącego wzorca `miastaHiddenCols` (filtr kolumn tabeli Miasta) na typy surowca —
 * §6 handoffu designera wprost zakazuje wymyślania nowego mechanizmu: „Mechanizm «zaznacz
 * i zobacz sumę cywilizacyjną» = rozszerzenie istniejącego filtra kolumn (`miastaHiddenCols`
 * + `computeMiastaSummaryRow()`) na wiersze kategorii i typy surowca. Nowego wzorca nie
 * wprowadzam." UWAGA (Evaluator 2026-08-16): cytat opisuje MECHANIZM (filtr/wygaszanie/sumowanie),
 * nie dosłowne wywołanie `computeMiastaSummaryRow()` — ta funkcja ma sztywny schemat kolumn
 * (obyw/ludność/praca/pieniądz/żywność/wzrost%/surowce) i nie sumuje dowolnej, konfigurowalnej
 * listy typów surowca, więc suma tutaj liczona jest inline tym samym WZOREM (gasną, nie znikają;
 * wypadają z sumy), a nie przez wywołanie tej konkretnej funkcji. Odznaczone GASNĄ
 * (`.civ-emp-grp-row.off`), nie znikają, i wypadają z sumy.
 * EN: resource types UNCHECKED in the Miasto tab — same "hidden set + summary row" pattern as
 * `miastaHiddenCols`, extended to resource types per the designer handoff §6.
 */
const miastoHiddenResKeys = new Set<string>();

/** Przełącznik zakresu w stylu `.civ-emp-mocview-btn` (§6 handoffu designera). */
function miastoScopeSwitchHtml(cp: EmpireDetailSnap['cityPobor']): string {
  const btn = (active: boolean, id: string, label: string): string =>
    `<button type="button" class="civ-emp-mocview-btn${active ? ' active' : ''}" `
    + `data-miasto-scope="${esc(id)}">${esc(label)}</button>`;
  let h = '<div class="civ-emp-mocview" style="flex-wrap:wrap">';
  h += btn(miastoScopeCityId === null, '', 'Całe imperium');
  for (const c of cp) h += btn(miastoScopeCityId === c.cityId, c.cityId, c.name);
  return h + '</div>';
}

/** Podpięcie przycisków zakresu — wzorzec 1:1 z `wireMocViewButtons()`. */
export function wireMiastoScopeButtons(): void {
  if (bodyEl === null) return;
  for (const btn of Array.from(bodyEl.querySelectorAll<HTMLButtonElement>('[data-miasto-scope]'))) {
    btn.addEventListener('click', () => {
      const raw = btn.dataset.miastoScope ?? '';
      const next = raw === '' ? null : raw;
      if (next === miastoScopeCityId) return;
      miastoScopeCityId = next;
      render();
    });
  }
}

/** Podpięcie checkboxów typów surowca — wzorzec 1:1 z `wireMiastaColFilter()`. */
export function wireMiastoResFilter(): void {
  if (bodyEl === null) return;
  for (const inp of Array.from(bodyEl.querySelectorAll<HTMLInputElement>('input[data-miasto-res]'))) {
    inp.addEventListener('change', () => {
      const key = inp.dataset.miastoRes;
      if (!key) return;
      if (inp.checked) miastoHiddenResKeys.delete(key); else miastoHiddenResKeys.add(key);
      render();
    });
  }
}

/** Nagłówek sekcji wewnątrz zakładki (wielkie litery + kreska) — `.civ-emp-res-lbl` z Surowców. */
function subHdr(label: string): string {
  return `<div class="civ-emp-res-lbl">${esc(label)}</div>`;
}

/**
 * Klatka 8 — „Miasto", kąt produkcyjny (§8.10, lista zatwierdzona `R-DESIGN-11-ZAKLADEK` Q2=B).
 *
 * ZREALIZOWANE W PEŁNI — 7/8 pozycji zatwierdzonej listy: przełącznik zakresu, wpływy do
 * skarbca per miasto, produkcja Nauki per miasto, produkowane surowce z checkboxami i sumą
 * cywilizacyjną, kolejka produkcji per miasto, budynki wg `BUILDING_GROUP_ORDER` (suma w
 * bieżącym zakresie), obrona miasta (mury % + garnizon na żywo), handel PER MIASTO
 * (dociągnięcie P-PANEL-MIASTO-OBYWATELE-TRESC-NIEPELNA, Maciej 2026-08-16, ECHO A —
 * `EmpireTradeRouteRow.cityId` dodane dla niezawodnego joina, patrz P-EMPIRE-MIASTA-JOIN-INDEX).
 *
 * CZĘŚCIOWO ZREALIZOWANE — 1/8 (naprawa N6, Evaluator FAIL runda 2, poprawka nieprawdziwego
 * „8/8" z tej samej sekcji w rundzie 1): populacja per miasto (liczba obywateli/ludność) JEST,
 * ale BEZ „obrabianych pól" — patrz POMINIĘTE niżej. To NIE jest pozycja poza zakresem (patrz
 * N2 niżej) — to wciąż otwarta CZĘŚĆ tej samej zatwierdzonej listy 8 pozycji.
 *
 * POMINIĘTE ŚWIADOMIE (naprawa N2, Evaluator FAIL runda 2, sprostowanie fałszywego uzasadnienia
 * technicznego z rundy 1):
 *   • „obrabiane pola" (worked tiles) — koncept ISTNIEJE w silniku (`assignWorkedTiles`,
 *     auto-manage.ts) i DANE SĄ DOSTĘPNE jedną linią z `City`/mapy już zaimportowanej w
 *     main.ts (helper `okolicaWorkedKeySet(city)`, `main.ts:4779`, używa
 *     `resolveWorkedTiles`/`yieldOfMapHex` już zaimportowanych w tym pliku) — TO NIE JEST
 *     ograniczenie techniczne, wbrew temu co twierdziła runda 1. Prawdziwy powód pominięcia:
 *     WYŁĄCZNIE zakres ECHO A — dispatch tego zlecenia (KROK 1.4) wymieniał jawnie tylko 4 luki
 *     (budynki/kolejka/obrona/handel), ta pozycja nie była na tej liście, więc zostaje nietknięta
 *     do osobnej decyzji właściciela (nie do implementacji „przy okazji").
 *   • Koszt utrzymania JEDNOSTEK — celowo nieobecny, korekta właściciela (koszt całej cywilizacji,
 *     nie per-miasto).
 */
export function renderMiastoSection(
  ce: EmpireDetailSnap['cityEcon'],
  cp: EmpireDetailSnap['cityPobor'],
  e: EmpireDetailSnap['economy'],
  trade: EmpireDetailSnap['trade'],
  resources: EmpireResourceRow[],
  producers?: EmpireDetailSnap['producers'],
): string {
  let h = '<div class="civ-emp-sect" data-section="miasto">'
    + '<div style="display:flex;align-items:center;gap:6px">'
    + `<span class="civ-emp-mini-h-ic" aria-hidden="true">${brandIconSvg('tb-cities', 12)}</span>`
    + '<span class="civ-emp-eyebrow">MIASTA — PRODUKCJA</span></div>';

  if (cp.length === 0) {
    h += '<div class="civ-emp-hero pos">0 miast</div>'
      + '<div class="civ-emp-empty">Brak miast — załóż osiedle na mapie.</div></div>';
    return h;
  }

  // Zakres: `cityEcon` i `cityPobor` są RÓWNOLEGŁE INDEKSOWO (patrz P-EMPIRE-MIASTA-JOIN-INDEX),
  // więc zawężenie robimy raz, po indeksie wyliczonym z `cityPobor`, i stosujemy do obu tablic.
  // Samo-naprawa zakresu: wybrane miasto mogło w międzyczasie przestać należeć do gracza
  // (zdobyte przez wroga / zniszczone). Bez tego zakładka pokazywałaby pustkę z nieaktualną
  // nazwą w hero. / EN: self-heal — the pinned city may have been captured or destroyed
  // since it was selected; fall back to the whole empire instead of rendering an empty tab.
  if (miastoScopeCityId !== null && !cp.some(c => c.cityId === miastoScopeCityId)) {
    miastoScopeCityId = null;
  }
  const paired = cp
    .map((pob, i) => ({ pob, econ: ce[i] }))
    .filter(x => miastoScopeCityId === null || x.pob.cityId === miastoScopeCityId);
  const scopeLabel = miastoScopeCityId === null
    ? `${paired.length} ${miastoCountWord(paired.length)}`
    : (paired[0]?.pob.name ?? '—');

  let sumPraca = 0;
  let sumPieniadz = 0;
  let sumNauka = 0;
  for (const { econ } of paired) {
    sumPraca += (econ?.pracaPula ?? 0) + (econ?.pracaBudynki ?? 0);
    sumPieniadz += econ?.pieniadz ?? 0;
    sumNauka += econ?.nauka ?? 0;
  }

  // Surowce produkowane (civ-wide — snapshot nie ma rozbicia produkcji surowców per miasto).
  const prodRows = resources.filter(r => !r.placeholder && r.dostep
    && Math.round(r.rateProductionPerTurn ?? r.ratePerTurn) !== 0);

  h += `<div class="civ-emp-hero">${esc(scopeLabel)}</div>`
    + `<div class="civ-emp-hero-sub">Praca <b>${Math.round(sumPraca)}</b> pkt/turę · `
    + `skarbiec <b>${treasuryBalanceSignedTxt(Math.round(sumPieniadz))}</b>/turę · `
    + `nauka <b>${signedIntTxt(sumNauka)}</b> PN/turę · <b>${prodRows.length}</b> `
    + 'produkowanych surowców (imperium)</div>';

  h += miastoScopeSwitchHtml(cp);

  // — WPŁYWY DO SKARBCA (priorytet 1 kolejności wdrożenia) —
  // Rozkład na trzy składniki DOKŁADNIE tą samą formułą co bilans imperium w
  // `cityEconMiniSkarbiec()`/`renderSkarbiecSection()` wyżej: tam `daninaBud = wplywy − handel`
  // (brutto minus szlaki); tu ta sama różnica na per-miastowych odpowiednikach tych pól
  // (`pieniadzBrutto` − `handelZeSzlakow`). Gdy `pieniadzBrutto` jest `undefined` (brak ticku)
  // kolumna pokazuje „—" zamiast zgadywanej liczby.
  // EN: the three columns use the SAME decomposition as the empire-level treasury balance above.
  h += subHdr('Wpływy do skarbca');
  {
    const grid = '1fr 0.8fr 0.8fr 0.95fr';
    h += `<div class="civ-emp-mini">${miniHeader(['MIASTO', 'PODATEK', 'SZLAKI', 'UTRZ. BUD.'], grid)}`;
    let sPod = 0;
    let sSzl = 0;
    let sUtr = 0;
    let anyPodatek = false;
    for (const { pob, econ } of paired) {
      const szlaki = econ?.handelZeSzlakow ?? 0;
      const utrz = econ?.utrzymanieBudynkow ?? 0;
      const brutto = econ?.pieniadzBrutto;
      const podatek = brutto != null ? brutto - szlaki : null;
      if (podatek != null) { sPod += podatek; anyPodatek = true; }
      sSzl += szlaki;
      sUtr += utrz;
      h += miniRow([
        esc(pob.name),
        podatek != null ? tblValTxt(podatek) : '<span style="color:#6f7889">—</span>',
        tblValTxt(szlaki),
        tblValTxt(-utrz),
      ], grid);
    }
    h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
      + '<div>CAŁA CYWILIZACJA</div>'
      + `<div>${anyPodatek ? treasuryBalanceSignedTxt(Math.round(sPod)) : '—'}</div>`
      + `<div>${treasuryBalanceSignedTxt(Math.round(sSzl))}</div>`
      + `<div>${treasuryBalanceSignedTxt(-Math.round(sUtr))}</div></div>`;
    h += '</div>';
    h += '<div class="civ-emp-foot">PODATEK = wpływ brutto miasta bez dochodu ze szlaków (pkt Pieniądza/turę) · '
      + 'SZLAKI = dochód z tras handlowych · UTRZ. BUD. = utrzymanie budynków tego miasta. '
      + 'Bez utrzymania jednostek — to koszt całej cywilizacji, nie miasta. '
      + 'Pełny bilans imperium: zakładka Skarbiec.</div>';
  }

  // — PRODUKCJA NAUKI —
  h += subHdr('Produkcja nauki');
  {
    const maxN = paired.reduce((m, x) => Math.max(m, x.econ?.nauka ?? 0), 0);
    h += '<div style="display:flex;flex-direction:column;gap:5px">';
    for (const { pob, econ } of paired) {
      const n = econ?.nauka ?? 0;
      const pct = maxN > 0 ? Math.max(0, Math.round((n / maxN) * 100)) : 0;
      // Pasek WZGLĘDNY (udział wobec najsilniejszego miasta) — tor z `empireBarHtml`, ten sam
      // co w „Kolejce produkcji"; wygląd BEZ ZMIAN wobec stanu sprzed wprowadzenia helpera
      // (identyczny `flex:2`, wysokość, promień, tło toru i gradient) — doszła wyłącznie klasa
      // `civ-emp-nauka-bar`, do której nie ma żadnej reguły CSS, służy tylko bramkom.
      h += '<div style="display:flex;align-items:center;gap:8px;font-size:12px;color:#cfd5de">'
        + `<span style="flex:1;min-width:0">${esc(pob.name)}</span>`
        + empireBarHtml(pct, 'flex:2;', 'civ-emp-nauka-bar')
        + '<span style="width:62px;text-align:right;color:#8ec5ff;font-weight:600">'
        + `${signedIntTxt(n)} PN</span></div>`;
    }
    h += '</div>';
    h += `<div class="civ-emp-foot">Suma zakresu: <b>${signedIntTxt(sumNauka)}</b> PN/turę · `
      + `bank nauki imperium: <b>${Math.floor(e.nauka)}</b> PN. Pasek = udział miasta względem `
      + 'najsilniejszego w zakresie.</div>';
  }

  // — PRODUKOWANE SUROWCE (priorytet 2) — mechanizm „zaznacz i zobacz sumę cywilizacyjną" —
  h += subHdr('Produkowane surowce');
  if (prodRows.length === 0) {
    h += '<div class="civ-emp-empty">Brak surowców z dodatnią produkcją własną.</div>';
  } else {
    h += '<div class="civ-emp-grp-list">';
    let sumChecked = 0;
    let nChecked = 0;
    for (const r of prodRows) {
      const off = miastoHiddenResKeys.has(r.id);
      const prod = Math.round(r.rateProductionPerTurn ?? r.ratePerTurn);
      if (!off) { sumChecked += prod; nChecked++; }
      h += `<label class="civ-emp-grp-row${off ? ' off' : ''}">`
        + `<input type="checkbox" data-miasto-res="${esc(r.id)}"${off ? '' : ' checked'}>`
        + `<span class="civ-emp-res-ic" aria-hidden="true">${mapResourceIconSvg(r.id, 16)}</span>`
        + `<span class="nm">${esc(r.label)}</span>`
        + `<span class="qty">${Math.round(r.stock)} w mag.</span>`
        + `<span class="val">${signedIntTxt(prod)}</span></label>`;
    }
    h += '<div class="civ-emp-grp-sum">'
      + `<span class="nm">CAŁA CYWILIZACJA · ${nChecked} z ${prodRows.length}</span>`
      + `<span class="val">${signedIntTxt(sumChecked)} sztuk na turę</span></div>`;
    h += '</div>';
    h += '<div class="civ-emp-foot">Produkcja WŁASNA / turę (teren + konwertery, bez umów '
      + 'dyplomatycznych) — liczba całego imperium: silnik nie rozbija produkcji surowców na '
      + 'miasta, więc ta sekcja nie zmienia się z przełącznikiem zakresu. Odznaczenie gasi pozycję '
      + 'i wyjmuje ją z sumy. Stany magazynu i zużycie: zakładka Surowce.</div>';
  }

  // — BUDYNKI wg BUILDING_GROUP_ORDER (dociągnięcie P-PANEL-MIASTO-OBYWATELE-TRESC-NIEPELNA,
  // Maciej 2026-08-16, ECHO A) — suma liczby budynków każdej z 8 grup dziedzinowych w bieżącym
  // zakresie (jedno miasto lub cała cywilizacja, respektuje przełącznik zakresu jak reszta
  // sekcji). Kolejność grup przychodzi już posortowana z `groupBuiltBuildingIds()` (main.ts) —
  // ta funkcja tylko sumuje, nie zmienia kolejności. / EN: building count per domain group,
  // summed across the current scope — order already comes sorted from the engine.
  h += subHdr('Budynki');
  {
    const groupTotals = new Map<string, number>();
    let totalBuildings = 0;
    for (const { econ } of paired) {
      for (const g of econ?.buildingGroups ?? []) {
        groupTotals.set(g.grupa, (groupTotals.get(g.grupa) ?? 0) + g.count);
        totalBuildings += g.count;
      }
    }
    if (totalBuildings === 0) {
      h += '<div class="civ-emp-empty">Brak wybudowanych budynków w zakresie.</div>';
    } else {
      h += '<div class="civ-emp-grp-list">';
      for (const [grupa, count] of groupTotals) {
        if (count === 0) continue;
        h += '<div class="civ-emp-grp-row" style="cursor:default">'
          + `<span class="nm">${esc(empireBuildingGroupLabel(grupa))}</span>`
          + `<span class="val">${count}</span></div>`;
      }
      h += '<div class="civ-emp-grp-sum">'
        + '<span class="nm">RAZEM W ZAKRESIE</span>'
        + `<span class="val">${formatBudynkiCount(totalBuildings)}</span></div>`;
      h += '</div>';
    }
    h += '<div class="civ-emp-foot">Grupy wg `BUILDING_GROUP_ORDER` (building-upgrades.ts): '
      + 'Prawo i administracja · Wojsko i obrona · Podatek i pieniądz · Nauka i kultura · Wiara · '
      + 'Zdrowie · Produkcja surowców · Żywność. Szczegóły efektów pojedynczego budynku: panel miasta.</div>';
  }

  // — KOLEJKA PRODUKCJI (dociągnięcie P-PANEL-MIASTO-OBYWATELE-TRESC-NIEPELNA) —
  h += subHdr('Kolejka produkcji');
  {
    const grid = '1fr 1.3fr 0.7fr';
    h += `<div class="civ-emp-mini">${miniHeader(['MIASTO', 'BUDUJE TERAZ', 'W KOLEJCE'], grid)}`;
    let anyQueue = false;
    for (const { pob, econ } of paired) {
      const q = econ?.queue ?? [];
      const front = q[0];
      if (q.length > 0) anyQueue = true;
      let frontTxt = '<span style="color:#6f7889">pusta</span>';
      if (front) {
        // FORMUŁA PASKA — BEZWZGLĘDNA: `postep / koszt`, czyli UKOŃCZENIE tej pozycji 0-100%.
        // Świadomie INNA niż w sekcji „Produkcja nauki", gdzie pasek jest WZGLĘDNY
        // (`n / maxN` — udział wobec najsilniejszego miasta). Nigdy nie licz tu udziału
        // względem innych miast: dwa identyczne paski o różnym znaczeniu jeden pod drugim
        // to dokładnie ten błąd, przed którym ostrzega dispatch tego tematu.
        const pct = front.postep != null
          ? Math.max(0, Math.min(100, Math.round((front.postep / Math.max(1, front.koszt)) * 100)))
          : null;
        const wstrz = econ?.queueWstrzymana === true;
        frontTxt = esc(front.nazwa) + (pct != null ? ` (${pct}%)` : '')
          + (wstrz ? ' · wstrzymana' : '');
        // Pasek TYLKO gdy jest co pokazać. Brak `postep` (undefined) to „nie wiadomo", a nie
        // „0%" — narysowanie pustego toru zrównałoby dwa różne stany danych (GOAL 3 pkt 2).
        // Kolejka wstrzymana: ten sam tor, ale wygaszony gradient — pasek nie ma sugerować
        // trwającego postępu, a jednocześnie nie może zniknąć, bo zgromadzony postęp istnieje.
        if (pct != null) {
          frontTxt += empireBarHtml(
            pct,
            'display:block;margin-top:4px;',
            'civ-emp-q-bar',
            wstrz ? 'linear-gradient(90deg,#2a313d,#5b6575)' : undefined,
          );
        }
      }
      h += miniRow([esc(pob.name), frontTxt, String(Math.max(0, q.length - 1))], grid);
    }
    h += '</div>';
    // Naprawa N5 (runda 2, Evaluator FAIL 6366e81e): poprzedni tekst „jeszcze bez zgromadzonego
    // postępu" fałszywie twierdził, że pozycje ZA frontem nie mają postępu — silnik (production.ts
    // promoteToFront()) MOŻE bankować na nich postęp z wcześniejszego pobytu na froncie, ten
    // widok po prostu go nie pokazuje (patrz JSDoc EmpireCityQueueItemRow.postep).
    // GOAL 2 tematu P-PANEL-KOLEJKA-PRODUKCJI-PASEK-POSTEPU-Q1: pasek tej sekcji wygląda tak
    // samo jak pasek „Produkcji nauki", ale znaczy CO INNEGO — stopka musi to rozróżnić wprost,
    // inaczej gracz odczyta go przez analogię do sąsiada i zrozumie odwrotnie. Zastrzeżenie
    // o froncie kolejki i zbankowanym postępie (naprawa N5) zostaje NIENARUSZONE poniżej.
    h += anyQueue
      ? '<div class="civ-emp-foot">Pasek = UKOŃCZENIE pozycji na froncie (zgromadzony postęp ÷ jej '
        + 'koszt, 0-100%) — <b>nie</b> udział względem innych miast, inaczej niż pasek w sekcji '
        + '„Produkcja nauki”. Wygaszony pasek = kolejka wstrzymana, postęp nie rośnie. '
        + 'Procent dotyczy WYŁĄCZNIE pozycji na froncie kolejki (postęp Pracy '
        + 'zgromadzony na tym budynku/jednostce). „W kolejce” = liczba pozycji ZA frontem — ich '
        + 'ewentualny wcześniejszy postęp ten widok nie pokazuje.</div>'
      : '<div class="civ-emp-empty">Brak aktywnej produkcji w zakresie.</div>';
  }

  // — OBRONA MIASTA (dociągnięcie P-PANEL-MIASTO-OBYWATELE-TRESC-NIEPELNA) —
  h += subHdr('Obrona miasta');
  {
    const grid = '1fr 0.9fr 0.7fr';
    h += `<div class="civ-emp-mini">${miniHeader(['MIASTO', 'MURY', 'GARNIZON'], grid)}`;
    for (const { pob, econ } of paired) {
      const d = econ?.defense;
      const murTxt = d?.hasWalls
        ? `<span style="color:#78c95a;font-weight:700">+${d.structBonusPct}%</span>`
        : '<span style="color:#6f7889">brak murów</span>';
      h += miniRow([esc(pob.name), murTxt, String(d?.garnizonCount ?? 0)], grid);
    }
    h += '</div>';
    h += '<div class="civ-emp-foot">MURY = bonus obrony strukturalnej (Mury/Cytadela/Baszta/Palisada), '
      + 'ta sama liczba co w bitwie/oblężeniu tego miasta. GARNIZON = jednostki gracza na heksie '
      + 'miasta teraz (na żywo, nie tylko koniec tury).</div>';
  }

  // — POPULACJA —
  h += subHdr('Populacja');
  {
    const grid = '1fr 0.6fr 0.95fr';
    h += `<div class="civ-emp-mini">${miniHeader(['MIASTO', 'OBYW.', 'LUDNOŚĆ'], grid)}`;
    let sObyw = 0;
    let sAbs = 0;
    for (const { pob } of paired) {
      sObyw += pob.ludki;
      sAbs += pob.ludnoscAbsolutna;
      h += miniRow([esc(pob.name), String(pob.ludki), esc(pob.ludnoscAbsLabel)], grid);
    }
    h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
      + `<div>CAŁA CYWILIZACJA</div><div>${sObyw}</div>`
      + `<div>${esc(formatManpowerCompact(sAbs))}</div></div>`;
    h += '</div>';
    h += '<div class="civ-emp-foot">Tempo wzrostu i obrabiane pola — panel miasta.</div>';
  }

  // — HANDEL PER MIASTO (dociągnięcie P-PANEL-MIASTO-OBYWATELE-TRESC-NIEPELNA — dawniej zbiorczo,
  // bo `EmpireTradeRouteRow` niosło tylko `cityName` niejednoznaczny po podboju; teraz join po
  // `cityId`, patrz JSDoc pola w empireDetailTypes.ts) —
  h += subHdr('Handel — szlaki per miasto');
  {
    // T6: kolumna DOCHÓD dostaje drugą linię ze składnikiem 5% (albo z informacją, ile tras
    // tego miasta czeka na budynek handlowy) — ten sam rozkład i te same dane co tabela tras
    // w zakładce Handel, tylko zagregowane per miasto. Kolumna SZLAKI (tylko licznik) zostaje
    // wąska, szerokość idzie do DOCHODU, który niesie teraz dwa składniki.
    const grid = '1fr 0.55fr 1.15fr';
    h += `<div class="civ-emp-mini">${miniHeader(['MIASTO', 'SZLAKI', 'DOCHÓD'], grid)}`;
    let anyRoutes = false;
    let sRoutes = 0;
    let sIncome = 0;
    let sPremia = 0;
    let sBrakBudynku = 0;
    for (const { pob } of paired) {
      const cityRoutes = trade.routes.filter(r => r.cityId === pob.cityId);
      if (cityRoutes.length > 0) anyRoutes = true;
      sRoutes += cityRoutes.length;
      const income = cityRoutes.reduce((s, r) => s + r.income, 0);
      sIncome += income;
      const premia = cityRoutes.reduce((s, r) => s + r.premiaBudynku, 0);
      sPremia += premia;
      const brakBudynku = cityRoutes.filter(r => !r.budynekOdblokowany).length;
      sBrakBudynku += brakBudynku;
      h += miniRow([
        esc(pob.name),
        String(cityRoutes.length),
        treasuryBalanceSignedTxt(Math.round(income))
          + (cityRoutes.length > 0 ? cityBonusSplitHtml(premia, brakBudynku) : ''),
      ], grid);
    }
    // Naprawa N3 (runda 2, Evaluator FAIL 6366e81e): SZLAKI w wierszu podsumowania MUSI liczyć
    // się z `sRoutes` (suma po `paired`, ten sam zakres co DOCHÓD obok), NIE z
    // `trade.routes.length` (zawsze CAŁA cywilizacja niezależnie od przełącznika zakresu) —
    // inaczej wiersz miesza dwa różne zakresy w jednym bloku. Ten sam wzorzec co sekcje
    // „Wpływy do skarbca"/„Populacja" wyżej w tym pliku (suma budowana W PĘTLI po `paired`).
    // / EN: SZLAKI in the summary row MUST be summed from `sRoutes` (built over `paired`, same
    // scope as DOCHÓD next to it), NOT from `trade.routes.length` (always civ-wide regardless of
    // the scope switch) — matches the pattern used by the sections above.
    h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
      + `<div>CAŁA CYWILIZACJA</div><div>${sRoutes}</div>`
      + `<div>${treasuryBalanceSignedTxt(Math.round(sIncome))}`
      + `${sRoutes > 0 ? cityBonusSplitHtml(sPremia, sBrakBudynku) : ''}</div></div>`;
    h += '</div>';
    h += anyRoutes
      ? '<div class="civ-emp-foot">SZLAKI = liczba aktywnych tras handlowych tego miasta · DOCHÓD = dochód '
        + 'DYSTANSOWY tych tras (pkt Pieniądza/turę, wprost do skarbca), a pod nim osobno składnik <b>5% za '
        + 'budynek handlowy</b> — naliczany tylko z tras, które mają Targowisko/Port po obu stronach, i wchodzący do '
        + 'Podatku miasta, nie wprost do skarbca. Rozpiska tras (partner, medium, dystans, rozkład per trasa) '
        + '— zakładka Handel.</div>'
      : '<div class="civ-emp-empty">Brak aktywnych tras handlowych w zakresie.</div>';
  }

  // — BUDYNKI PRODUKCYJNE: lista wszystkich miast + przełączniki (R-WEB-RESOURCE-BUILDING-ENABLE-TOGGLE-Q1) —
  // Zawsze CAŁA cywilizacja (nie zależy od przełącznika zakresu) — jawne wymaganie właściciela.
  h += renderProducersSection(producers);

  h += '</div>';
  return h;
}

/**
 * R-WEB-RESOURCE-BUILDING-ENABLE-TOGGLE-Q1 (rozszerzenie UI właściciela 2026-11-11): na dole zakładki
 * Miasta pełna lista miast, w każdym WYŁĄCZNIE budynki produkujące surowce z przełącznikiem
 * Włączony/Wyłączony, oraz zbiorcze liczby per surowiec: produkcja faktyczna z OSTATNIEJ tury
 * (historia) vs. możliwa przy włączonych budynkach vs. możliwa ze wszystkich zbudowanych.
 * Czysto prezentacja migawki `producers` — zero liczenia ekonomii w panelu.
 */
/**
 * R-WEB-UI-RESOURCE-BUILDING-UTILIZATION-PERCENT-Q1: komórka „wykorzystanie mocy w następnej turze" wiersza
 * budynku surowcowego. Procent pochodzi z migawki (ten sam przebieg co prognoza produkcji) — panel tylko
 * formatuje. Powód dla < 100%: brakujące wejścia jako chipy ikona+liczba (ile brakuje do pełnej mocy).
 */
export function utilizationCellHtml(b: { enabled: boolean; utilization?: BuildingUtilizationView }): string {
  const cell = (inner: string, title: string): string =>
    `<span class="civ-emp-util" data-prod-util style="font-size:11px;color:#9aa4b5;margin-right:8px;text-align:right" title="${esc(title)}">${inner}</span>`;
  if (!b.enabled) return cell('<i data-prod-util-kind="off">wyłączony</i>', 'Budynek wyłączony — nie produkuje');
  const u = b.utilization;
  if (!u) return '';
  if (u.kind === 'noConversion') {
    return cell('<b data-prod-util-pct="100" style="color:#7fbf7f">100%</b> <span data-prod-util-kind="noConversion">bez przerobu</span>',
      'Budynek nie przetwarza surowców (dodaje % do dopływu z mapy), więc zapas wejść go nie ogranicza');
  }
  const color = u.pct >= 100 ? '#7fbf7f' : (u.pct > 0 ? '#d9a441' : '#e07a6a');
  let reason = '';
  if (u.pct < 100) {
    if (u.kind === 'asleep') reason = ' <span data-prod-util-kind="asleep">uśpiony (brak dostępu do złoża)</span>';
    else if (u.limitedBy === 'magazyn') reason = ' <span data-prod-util-kind="magazyn">limit magazynu</span>';
    else if (u.limitedBy === 'wejscie') {
      const chips = Object.entries(u.missing).map(([k, n]) => resourceAmountChipHtml(k, `brakuje ${n}`)).join(' ');
      reason = ` <span data-prod-util-kind="wejscie">${chips}</span>`;
    }
  }
  const tip = u.kind === 'asleep'
    ? 'Budynek jest uśpiony przez bramkę dostępu — w następnej turze nie ruszy'
    : `Następna tura: ${u.cykle} z ${u.maxCykle} możliwych cykli (przy obecnych zapasach i limitach)`;
  return cell(`<b data-prod-util-pct="${u.pct}" style="color:${color}">${u.pct}%</b>${reason}`, tip);
}

export function renderProducersSection(producers: EmpireDetailSnap['producers'] | undefined): string {
  let h = subHdr('Budynki produkcyjne — włączanie i wyłączanie');
  if (!producers || producers.cities.length === 0) {
    return h + '<div class="civ-emp-empty">Brak zbudowanych budynków produkujących surowce.</div>';
  }
  if (producers.typeSummaries && producers.typeSummaries.length > 0) {
    // Agregat per typ budynku w całej cywilizacji (np. „Garncarnia: 6 szt. · średnie wykorzystanie 35%").
    h += '<div id="civ-emp-producers-type-sum" style="margin:2px 0 6px;font-size:11px;color:#9aa4b5">';
    h += producers.typeSummaries.map(t => {
      const avg = t.avgPct === null ? '—' : `${t.avgPct}%`;
      const off = t.disabled > 0 ? ` (wyłączone: ${t.disabled})` : '';
      return `<span data-prod-type="${esc(t.buildingId)}"><b>${esc(t.label)}</b>: ${t.count} szt.${off} · średnie wykorzystanie ${avg}</span>`;
    }).join('<br>');
    h += '</div>';
  }
  h += '<div class="civ-emp-grp-list" id="civ-emp-producers-list">';
  for (const c of producers.cities) {
    h += `<div class="civ-emp-grp-sum" data-prod-city="${esc(c.cityId)}"><span class="nm">${esc(c.name)}</span></div>`;
    for (const b of c.buildings) {
      h += `<div class="civ-emp-grp-row${b.enabled ? '' : ' off'}" style="cursor:default" `
        + `data-prod-row="${esc(c.cityId)}|${esc(b.buildingId)}">`
        + `<span class="nm">${esc(b.label)}</span>`
        + utilizationCellHtml(b)
        + `<button type="button" class="civ-emp-mocview-btn${b.enabled ? ' active' : ''}" style="flex:none;min-width:96px" `
        + `data-prod-toggle="${esc(c.cityId)}|${esc(b.buildingId)}" data-prod-enabled="${b.enabled ? '1' : '0'}" `
        + `title="${b.enabled ? 'Kliknij, aby wyłączyć: budynek przestaje produkować, zużywać surowce i kosztować utrzymanie' : 'Kliknij, aby włączyć'}">`
        + `${b.enabled ? 'Włączony' : 'Wyłączony'}</button></div>`;
    }
  }
  h += '</div>';
  h += subHdr('Produkcja surowców — cała cywilizacja');
  const grid = '1fr 0.85fr 0.95fr 0.9fr 0.9fr';
  h += `<div class="civ-emp-mini" id="civ-emp-producers-agg">${miniHeader(['SUROWIEC', 'OSTATNIA TURA (ZREALIZOWANO)', 'PROGNOZA NASTĘPNEJ TURY', 'MAKSIMUM (WŁĄCZONE)', 'MAKSIMUM (WSZYSTKIE)'], grid)}`;
  for (const r of producers.resources) {
    h += miniRow([
      esc(r.label),
      r.realizedLastTurn === null ? '<span style="color:#6f7889">brak danych</span>' : String(Math.round(r.realizedLastTurn)),
      r.forecastNextTurn === null ? '<span style="color:#6f7889">brak danych</span>' : String(Math.round(r.forecastNextTurn)),
      String(r.potentialEnabled),
      String(r.potentialInstalled),
    ], grid);
  }
  h += '</div>';
  h += '<div class="civ-emp-foot">OSTATNIA TURA (ZREALIZOWANO) = ile faktycznie wyprodukowano w ostatnio zakończonej turze '
    + '(to historia; „brak danych” = jeszcze nie było przeliczonej tury po starcie/wczytaniu gry). '
    + 'PROGNOZA NASTĘPNEJ TURY = ile wyprodukują budynki na koniec tej tury, jeśli do tego czasu nic się nie zmieni: '
    + 'liczona tym samym kodem co prawdziwa tura, z uwzględnieniem wyłączonych budynków, tego, co masz teraz w magazynie '
    + 'na wejściu, i tego, że Odlewnie oraz Huta biorą te same drewno i rudę. '
    + 'MAKSIMUM (WŁĄCZONE) = ile dałyby tylko włączone budynki przy pełnym zaopatrzeniu, czyli górna granica, nie wynik. '
    + 'MAKSIMUM (WSZYSTKIE) = to samo ze wszystkich zbudowanych, także wyłączonych. '
    + 'Liczby zależą od epoki państwa i poziomu trudności. Wyłączony budynek nadal stoi (nic nie jest zwracane '
    + 'ani niszczone), ale nie produkuje, nie zużywa surowców i nie kosztuje utrzymania. '
    + 'Drewno i Kamień: Stolarnia i Warsztat kamieniarski dodają po +10% do dopływu drewna/kamienia z mapy '
    + '(wszystkie budynki w państwie sumują się); po wyłączeniu tego bonusu nie ma. '
    + 'Dla nich liczby oznaczają cały dopływ z mapy, a maksimum nie jest przycięte limitem magazynu.</div>';
  h += '<div class="civ-emp-foot">WYKORZYSTANIE MOCY (procent przy budynku) = ile z maksymalnej przepustowości budynku zostanie '
    + 'zrealizowane w następnej turze przy obecnych zapasach wejść i limitach — z tej samej prognozy co kolumna poniżej. '
    + 'Niski procent = budynek jest zbędny (brakuje mu surowca) i można go wyłączyć. '
    + 'Stolarnia i Warsztat kamieniarski nie przetwarzają surowców, więc zawsze pokazują 100%.</div>';
  return h;
}

/** Podpięcie przełączników budynków produkcyjnych (delegacja po `data-prod-toggle`). */
export function wireProducerToggles(host?: ParentNode, afterToggle?: () => void): void {
  const scope: ParentNode | null = host ?? bodyEl;
  if (scope === null) return;
  for (const btn of Array.from(scope.querySelectorAll<HTMLButtonElement>('[data-prod-toggle]'))) {
    btn.addEventListener('click', () => {
      const raw = btn.dataset.prodToggle ?? '';
      const sep = raw.indexOf('|');
      if (sep < 0) return;
      const cityId = raw.slice(0, sep);
      const buildingId = raw.slice(sep + 1);
      const wasEnabled = btn.dataset.prodEnabled === '1';
      producerToggleUi.onToggle?.(cityId, buildingId, !wasEnabled);
      if (afterToggle) afterToggle(); else render();
    });
  }
}

/**
 * Klatka 9 — „Obywatele", kąt społeczny (§8.11, lista zatwierdzona bez korekt).
 *
 * ZREALIZOWANE W PEŁNI — 8/9 pozycji zatwierdzonej listy: hero (obywatele/ludzie/zużycie),
 * Kultura z progiem, karta Religii, Rekruci, zużycie surowców przez obywateli per miasto z sumą
 * cywilizacyjną, Zdrowie, Prawo i administracja, Wyżywienie, oraz rozbicie Zadowolenia na źródła
 * (dociągnięcie P-PANEL-MIASTO-OBYWATELE-TRESC-NIEPELNA, Maciej 2026-08-16, ECHO A) — czytane
 * WPROST z `cityOrderState.szLines`/`prawPct` (main.ts), TA SAMA autorytatywna rozpiska którą
 * panel miasta (Porządek) już liczy per miasto raz na koniec tury.
 *
 * CZĘŚCIOWO ZREALIZOWANE — 1/9 (naprawa N6, Evaluator FAIL runda 2, poprawka nieprawdziwego
 * „9/9" z tej samej sekcji w rundzie 1): podział Pracy JEST pokazany, ale jako `pracaPula`/
 * `pracaBudynki` (punkty PRACY na turę), NIE jako „ilu obywateli w polu / w budynkach" — snapshot
 * nie niesie liczby obywateli per przydział, więc etykiety nazywają wprost to, co naprawdę jest
 * mierzone (pkt Pracy/turę) — CLAUDE.md §3. To NIE jest pozycja poza zakresem zatwierdzonej listy
 * 9 pozycji — to wciąż otwarta CZĘŚĆ tej samej pozycji „Podział pracy".
 *
 * NOTA o „5 źródłach": designer nazwał rozbicie Zadowolenia „sercem tej zakładki" i mówił o 5
 * źródłach (przybliżenie z makiety) — silnik NIE ma sztywnej piątki (`computeHappinessBreakdown`,
 * society-breakdown.ts, może zwrócić 0–14 aktywnych linii zależnie od stanu gry/miasta). Ta
 * sekcja pokazuje REALNE źródła silnika, nie sztuczne dopasowanie do liczby 5 — patrz JSDoc
 * `EmpireHappinessSnap` (empireDetailTypes.ts).
 */
export function renderObywateleSection(
  ce: EmpireDetailSnap['cityEcon'],
  cp: EmpireDetailSnap['cityPobor'],
  e: EmpireDetailSnap['economy'],
  p: EmpireDetailSnap['power'],
  k: EmpireDetailSnap['kultura'],
  religion: EmpireDetailSnap['religion'],
  resources: EmpireResourceRow[],
  happiness: EmpireDetailSnap['happiness'],
): string {
  let h = '<div class="civ-emp-sect" data-section="obywatele">'
    + '<div style="display:flex;align-items:center;gap:6px">'
    + `<span class="civ-emp-mini-h-ic" aria-hidden="true">${brandIconSvg('res-population', 12)}</span>`
    + '<span class="civ-emp-eyebrow">OBYWATELE IMPERIUM</span></div>';

  if (cp.length === 0) {
    h += '<div class="civ-emp-hero pos">0 obywateli</div>'
      + '<div class="civ-emp-empty">Brak miast — obywatele pojawią się po założeniu osiedli.</div></div>';
    return h;
  }

  let sumObyw = 0;
  let sumAbs = 0;
  for (const c of cp) { sumObyw += c.ludki; sumAbs += c.ludnoscAbsolutna; }
  let sumPula = 0;
  let sumBud = 0;
  for (const c of ce) { sumPula += c.pracaPula; sumBud += c.pracaBudynki; }

  // Zużycie surowców przez obywateli — TA SAMA formuła co silnik: `floor(population × stawka)`
  // na KAŻDY surowiec wymagany w bieżącej epoce (`computeCitizenResourceDrain`,
  // citizen-resource-upkeep.ts). Lista surowców epoki czytana z `citizenRequired` w wierszach
  // Magazynu Państwa — panel nie zna epoki wprost, ale silnik już oznaczył nią te wiersze.
  // EN: same formula the engine uses — floor(population × rate) per resource required this era.
  const citizenResCount = resources.filter(r => r.citizenRequired === true).length;
  // R-WEB-CITIZEN-UPKEEP-ERA-MULT-Q1: stawka BIEŻĄCEJ epoki — ta sama, którą silnik użył do
  // drenażu (`citizenRatePerCitizen` z wiersza surowca wymaganego przez obywateli). Brak wiersza
  // → fallback 1,0 (`CITIZEN_UPKEEP_RATE_PER_CITIZEN`).
  // / EN: current era's rate, taken from the engine's own row; fallback 1.0.
  const citizenRate = resources.find(
    r => r.citizenRequired === true && typeof r.citizenRatePerCitizen === 'number',
  )?.citizenRatePerCitizen ?? CITIZEN_UPKEEP_RATE_PER_CITIZEN;
  const zuzyciePerTyp = Math.floor(sumObyw * citizenRate);
  // `e.zadowolenie` (HudState, main.ts buildHudState()) NIE jest nigdzie wypełniane silnikiem —
  // zawsze `undefined` (pre-istniejące, niezależne od tego dociągnięcia). Realny, na żywo liczony
  // poziom Zadowolenia imperium bierzemy z `happiness.totalNetto` (suma tych samych
  // `cityOrderState.szLines`, z których zbudowane jest rozbicie na źródła niżej) — to poprawia
  // hero-sub i sekcję Zadowolenia bez wymyślania nowej liczby: to dokładnie ta sama suma co
  // pozycje w tabeli źródeł, tylko zagregowana wcześniej. / EN: `e.zadowolenie` is never
  // populated by the engine (pre-existing, unrelated to this dispatch) — the real, live empire
  // happiness level comes from `happiness.totalNetto` instead (the same sum backing the source
  // breakdown below), fixing the display without inventing a number.
  const zadow = e.zadowolenie ?? (happiness.hasData ? happiness.totalNetto : null);
  const przyrost = Math.round(e.ludnoscRate ?? 0);

  h += `<div class="civ-emp-hero">${esc(formatObywateleLabel(sumObyw))} · ${esc(formatManpowerCompact(sumAbs))} ludzi</div>`;
  h += '<div class="civ-emp-hero-sub">'
    + (zadow != null ? `Zadowolenie <b>${signedIntTxt(zadow)} Sz</b> · ` : '')
    + `przyrost <b>${signedIntTxt(przyrost)}</b> obywateli na turę · `
    + `zużycie na turę: <b>${zuzyciePerTyp}</b> sztuk każdego z <b>${citizenResCount}</b> `
    + 'surowców epoki</div>';

  // — PODZIAŁ PRACY OBYWATELI —
  {
    const total = sumPula + sumBud;
    const pctB = total > 0 ? Math.round((sumBud / total) * 100) : 0;
    h += '<div class="civ-emp-two">'
      + '<div class="civ-emp-box"><div class="k">PRACA DO PULI</div>'
      + `<div class="v">${Math.round(sumPula)} <span style="font-size:11px;color:#7d8798;`
      + `font-weight:600">pkt/turę · ${100 - pctB}%</span></div></div>`
      + '<div class="civ-emp-box"><div class="k">PRACA W BUDYNKACH</div>'
      + `<div class="v">${Math.round(sumBud)} <span style="font-size:11px;color:#7d8798;`
      + `font-weight:600">pkt/turę · ${pctB}%</span></div></div>`
      + '</div>';
  }

  // — KULTURA —
  h += subHdr('Kultura');
  h += '<div style="display:flex;align-items:baseline;gap:8px;font-size:12.5px;color:#cfd5de">'
    + `<span style="flex:1">Zgromadzono <b style="color:#e8ebf0">${k.total}</b> pkt</span>`
    + `<span style="color:#78c95a;font-weight:600">${signedTxt(k.rate)} / turę</span></div>`;
  if (k.nextThreshold != null && k.pctToNext != null) {
    const pct = Math.max(0, Math.min(100, Math.round(k.pctToNext)));
    h += `<div class="civ-emp-bar" style="margin:7px 0 5px"><div class="fill warn" style="width:${pct}%"></div></div>`
      + `<div style="font-size:11px;color:#9aa4b2">${pct}% do progu <b style="color:#e8ebf0">`
      + `${k.nextThreshold}</b> pkt — rozszerzenie granic najsilniejszego miasta</div>`;
  } else {
    h += '<div style="font-size:11px;color:#9aa4b2">Brak kolejnego progu rozszerzenia granic.</div>';
  }

  // — RELIGIA —
  h += subHdr('Religia');
  h += '<div style="display:flex;align-items:center;gap:10px;padding:10px 11px;border:1px solid #2b3543;'
    + 'border-radius:8px;background:#171e2a">'
    + `<span class="civ-emp-relig-medallion">${brandIconSvg('cp-religion', 19)}</span>`
    + '<span style="flex:1;min-width:0">'
    + `<span style="display:block;font-size:13px;font-weight:700;color:#d9a441">${esc(religion.stateReligionLabel)}</span>`
    + '<span style="display:block;font-size:11px;color:#7d8798;margin-top:2px">religia państwowa · własna</span></span>'
    + '<span style="flex:none;text-align:right">'
    + `<span style="display:block;font-size:13px;font-weight:700;color:#e8ebf0">${esc(formatManpowerCompact(religion.totalAdherents))}</span>`
    + `<span style="display:block;font-size:10.5px;color:#7d8798">wyznawców · ${religion.ownSharePct}%</span></span></div>`;
  if (religion.foreignSharePct > 0) {
    h += `<div style="font-size:11px;color:#9aa4b2;margin-top:6px">Obca religia: `
      + `<b style="color:#cfd5de">${esc(religion.foreignLabel ?? 'Inne religie')}</b> `
      + `${religion.foreignSharePct}% wyznawców imperium</div>`;
  }

  // — ZDROWIE (dociągnięcie P-PANEL-MIASTO-OBYWATELE-TRESC-NIEPELNA, Maciej 2026-08-16, ECHO A) —
  // liczba budynków grupy „Zdrowie" (Studnia/Akwedukt/Łaźnia publiczna) per miasto — TA SAMA
  // liczba co grupa „Zdrowie" w zakładce Miasto, tylko z kąta społecznego tej zakładki.
  h += subHdr('Zdrowie');
  {
    const grid = '1fr 0.8fr';
    h += `<div class="civ-emp-mini">${miniHeader(['MIASTO', 'BUDYNKI ZDROWIA'], grid)}`;
    let sZdrowie = 0;
    for (const c of cp) {
      sZdrowie += c.zdrowieBuildingCount;
      h += miniRow([esc(c.name), String(c.zdrowieBuildingCount)], grid);
    }
    h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
      + `<div>CYWILIZACJA</div><div>${sZdrowie}</div></div>`;
    h += '</div>';
    h += '<div class="civ-emp-foot">Studnia · Akwedukt · Łaźnia publiczna. Podnoszą Zadowolenie '
      + '(patrz „Budynki” w rozbiciu źródeł niżej) i cap populacji miasta.</div>';
  }

  // — SZCZĘŚCIE / ZADOWOLENIE — rozbicie na źródła (dociągnięcie
  // P-PANEL-MIASTO-OBYWATELE-TRESC-NIEPELNA, Maciej 2026-08-16, ECHO A) —
  h += subHdr('Szczęście · zadowolenie');
  if (zadow != null) {
    const cls = zadow > 0 ? '#78c95a' : zadow < 0 ? '#e07a7a' : '#6f7889';
    h += '<div style="display:flex;align-items:baseline;gap:8px">'
      // Naprawa N4.3 (runda 2, Evaluator FAIL 6366e81e): „Poziom imperium" mylił — to NIE jest
      // poziom/tier, tylko suma NETTO pkt Zadowolenia (Sz) po wszystkich miastach gracza (rośnie
      // wraz z liczbą miast). Nowa etykieta nazywa to wprost, spójnie ze stopką „Źródła zsumowane
      // ze wszystkich miast gracza" niżej. / EN: "Poziom imperium" ("empire level") was misleading
      // — this is the NET SUM of Happiness points (Sz) across all player cities, not a tier.
      + '<span style="flex:1;font-size:13px;color:#e2e6ec">Suma netto (wszystkie miasta)</span>'
      + `<span style="font-size:15px;font-weight:800;color:${cls}">${signedIntTxt(zadow)} Sz</span></div>`;
  } else {
    h += '<div class="civ-emp-empty">Poziom zadowolenia pojawi się po pierwszej turze.</div>';
  }
  h += `<div class="civ-emp-resp" style="margin-top:8px">${esc(k.happinessNote)}</div>`;
  if (!happiness.hasData) {
    h += '<div class="civ-emp-empty" style="margin-top:6px">Rozbicie na źródła pojawi się po pierwszej turze.</div>';
  } else if (happiness.sources.length === 0) {
    h += '<div class="civ-emp-empty" style="margin-top:6px">Brak aktywnych źródeł Zadowolenia (netto 0) w tej turze.</div>';
  } else {
    h += '<div class="civ-emp-grp-list" style="margin-top:8px">';
    for (const src of happiness.sources) {
      const posSrc = src.value >= 0;
      h += '<div class="civ-emp-grp-row" style="cursor:default">'
        + `<span class="nm">${esc(src.label)}</span>`
        // Naprawa N4.2 (runda 2): jednostka `Sz` (Zadowolenie/Szczęście) przy każdym źródle —
        // konwencja repo, patrz cityPanel.ts (np. „+X Sz" przy zadowolenieDominujaca) — CLAUDE.md §3.
        + `<span class="val" style="color:${posSrc ? '#78c95a' : '#e07a7a'}">${signedTxt(src.value)} Sz</span></div>`;
    }
    h += '</div>';
  }
  h += '<div class="civ-emp-foot">Źródła zsumowane ze wszystkich miast gracza, WPROST z tego samego '
    + 'rozbicia co panel miasta (Porządek → Szczęście). Liczba aktywnych źródeł zmienia się z turą '
    + 'na turę (silnik pomija źródła o wartości 0) — nie jest sztywno „5”, to realny stan gry.</div>';

  // — PRAWO I ADMINISTRACJA (dociągnięcie P-PANEL-MIASTO-OBYWATELE-TRESC-NIEPELNA) — % Prawa per
  // miasto czytany WPROST z `cityOrderState.prawPct` (main.ts, ta sama liczba co panel miasta,
  // Porządek → Prawo) + liczba budynków grupy „Prawo i administracja" tego miasta.
  h += subHdr('Prawo i administracja');
  {
    const grid = '1fr 0.7fr 0.8fr';
    h += `<div class="civ-emp-mini">${miniHeader(['MIASTO', 'PRAWO', 'BUDYNKI'], grid)}`;
    let sBud = 0;
    let anyPrawo = false;
    for (const c of cp) {
      sBud += c.prawoAdminBuildingCount;
      if (c.prawoPct != null) anyPrawo = true;
      const prawoTxt = c.prawoPct != null
        ? `${Math.round(c.prawoPct)}%`
        : '<span style="color:#6f7889">—</span>';
      h += miniRow([esc(c.name), prawoTxt, String(c.prawoAdminBuildingCount)], grid);
    }
    h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
      + `<div>CYWILIZACJA</div><div>—</div><div>${sBud}</div></div>`;
    h += '</div>';
    h += anyPrawo
      ? '<div class="civ-emp-foot">PRAWO = udział Prawa w Porządku tego miasta (garnizon, Pałac, '
        + 'Dom Starszyzny/Dwór Zarządcy/Pretorium/Trybunał/Sąd — ta sama liczba co panel miasta). '
        + 'BUDYNKI = liczba budynków tej grupy.</div>'
      : '<div class="civ-emp-empty">Wartości Prawa pojawią się po pierwszej turze.</div>';
  }

  // — WYŻYWIENIE (dociągnięcie P-PANEL-MIASTO-OBYWATELE-TRESC-NIEPELNA) — poziom Racji per
  // miasto (`getCityRationLevel()`) i jego wpływ na wzrost (`rationGrowthPercent()`) — te same
  // czyste funkcje, którymi silnik liczy realny przyrost ludności każdej tury.
  h += subHdr('Wyżywienie');
  {
    const grid = '1fr 0.7fr 0.9fr';
    h += `<div class="civ-emp-mini">${miniHeader(['MIASTO', 'RACJE', 'WZROST Z RACJI'], grid)}`;
    for (const c of cp) {
      h += miniRow([
        esc(c.name),
        formatWyzwienieLabel(c.poziomRacji),
        `<span style="color:${c.racjaGrowthPct >= 0 ? '#78c95a' : '#e07a7a'}">${signedTxt(c.racjaGrowthPct)}%</span>`,
      ], grid);
    }
    h += '</div>';
    h += '<div class="civ-emp-foot">RACJE = bieżący poziom Wyżywienia (0–6) — im wyżej, tym więcej '
      + 'Żywności na mieszkańca, ale mniej trafia do puli imperium. WZROST Z RACJI = wpływ tego '
      + 'poziomu na przyrost ludności, %/turę. Ustawienie globalne i per miasto — zakładka Spichlerz.</div>';
  }

  // — REKRUCI —
  h += subHdr('Rekruci');
  {
    const pct = p.rekruciMax > 0 ? Math.round((p.rekruci / p.rekruciMax) * 100) : 0;
    const fillCls = pct >= 60 ? 'fill' : (pct >= 25 ? 'fill warn' : 'fill low');
    h += '<div style="display:flex;align-items:baseline;gap:8px;font-size:12.5px;color:#cfd5de">'
      + '<span style="flex:1">Pula do powołania</span>'
      + `<span><b style="color:#d9a441">${esc(p.rekruciLabel)}</b> / `
      + `<b style="color:#d9a441">${esc(p.rekruciMaxLabel)}</b></span></div>`
      + `<div class="civ-emp-bar" style="margin-top:7px"><div class="${fillCls}" style="width:${pct}%"></div></div>`
      + '<div class="civ-emp-foot">Rozbicie per miasto i odnowa — zakładka Armia.</div>';
  }

  // — ZUŻYCIE SUROWCÓW PRZEZ OBYWATELI —
  h += subHdr('Zużycie surowców przez obywateli');
  {
    const grid = '1fr 0.6fr 1fr';
    h += `<div class="civ-emp-mini">${miniHeader(['MIASTO', 'OBYW.', 'ZUŻYCIE / TURĘ'], grid)}`;
    for (const c of cp) {
      const z = Math.floor(c.ludki * citizenRate);
      h += miniRow([
        esc(c.name),
        String(c.ludki),
        `<span style="color:#e07a7a">−${z}</span>`,
      ], grid);
    }
    h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
      + `<div>CYWILIZACJA</div><div>${sumObyw}</div><div>−${zuzyciePerTyp}</div></div>`;
    h += '</div>';
    // R-WEB-CITIZEN-CONSUMPTION-ERA-MULT-Q1: mnożnik epoki wyprowadzony ze stawki silnika
    // (stawka = baza × m(epoka)) — brak zaszytych liczb.
    const eraMultTxt = formatLiczbaPl(citizenRate / CITIZEN_UPKEEP_RATE_PER_CITIZEN, 1);
    h += `<div class="civ-emp-foot">${formatLiczbaPl(citizenRate, 1)} szt. surowca `
      + `na obywatela na turę (mnożnik epoki ×${eraMultTxt}), z magazynu CENTRALNEGO imperium — liczba w kolumnie dotyczy KAŻDEGO `
      + `z ${citizenResCount} surowców wymaganych w tej epoce osobno, nie ich sumy. Wiersz `
      + 'CYWILIZACJA to zużycie całego imperium (silnik liczy je od sumy obywateli, nie miasto po '
      + 'mieście). Rozbicie per surowiec: zakładka Surowce → karta → „Zobacz szczegóły zużycia”.</div>';
  }

  h += '</div>';
  return h;
}

function cityPoborMiniRekruci(
  rows: EmpireDetailSnap['cityPobor'],
  p: EmpireDetailSnap['power'],
  opts?: { skipHero?: boolean },
): string {
  const pct = p.rekruciMax > 0 ? Math.round((p.rekruci / p.rekruciMax) * 100) : 0;
  const fillCls = pct >= 60 ? 'fill' : (pct >= 25 ? 'fill warn' : 'fill low');
  let h = '';
  // R-DESIGN-11-ZAKLADEK / Armia: zakładka „Armia" pokazuje DOKŁADNIE te same liczby w hero
  // (jednostki na mapie) + podpisie (pula rekrutów, werb, koszt/szt.) i we własnym pasku NAD
  // tabelą, zgodnie z klatką 7 makiety — dlatego tam nagłówek tej funkcji jest pomijany, żeby
  // nie dublować pary „notatka + pasek". To JEDYNA różnica między dwoma wywołaniami: sama
  // TABELA (naprawa N11 Evaluatora, runda 2 — poprzedni komentarz mówił „domyślne wywołanie
  // bez zmian", co było nieścisłe) jest wspólna dla obu wywołań i zmienia się identycznie w
  // OBU — klasa `civ-emp-armia-rekr-tbl` wyrównuje kolumny liczbowe (nagłówek + wiersze) do
  // prawej, a wiersz RAZEM dostaje pogrubiony styl `.civ-emp-mini-summary` — także w domyślnym
  // wywołaniu (blok ZASOBY IMPERIUM).
  // / EN: the "Armia" tab renders the very same numbers in its hero (units on map) + subtitle
  // (recruit pool, recruitable units, cost/unit) and its own bar ABOVE the table, per mockup
  // frame 7 — so the header is skipped there to avoid duplicating the note+bar pair. That is the
  // ONLY difference between the two call sites: the TABLE itself (fixed comment, N11, round 2 —
  // the previous comment claimed "the default call is unchanged", which was inaccurate) is
  // shared by, and changes identically in, BOTH calls — the `civ-emp-armia-rekr-tbl` class
  // right-aligns the numeric columns (header + rows) and the RAZEM row gets the bold
  // `.civ-emp-mini-summary` style — including in the default call (EMPIRE RESOURCES block).
  if (!opts?.skipHero) {
    h += `<div class="civ-emp-note">Pula rekrutów imperium: <b style="color:#d9a441">${esc(p.rekruciLabel)}</b> / `
      + `<b style="color:#d9a441">${esc(p.rekruciMaxLabel)}</b> · można werbować: <b>${p.rekrutEkw}</b> jedn. `
      + `(koszt ${p.kosztJednostki} rekr./szt.) · wojsko na mapie: <b>${p.unitsOnMap}</b></div>`;
    h += `<div class="civ-emp-bar"><div class="${fillCls}" style="width:${pct}%"></div></div>`;
  }
  if (rows.length === 0) {
    h += '<div class="civ-emp-empty">Brak miast.</div>';
    return h;
  }
  // P-ARMIA-CHIP-PELNE-JEDNOSTKI (Maciej 2026-08-12): kolumna JEDN. = potencjalne pełne
  // jednostki z rekrutów TEGO miasta (rekruci ÷ p.kosztJednostki — TEN SAM koszt/jedn. co
  // "można werbować" w notatce wyżej i chip "Armia" w HUD, gra/src/game/manpower.ts:
  // unitManpowerCost). Wartość informacyjna, NIE floorowana — 1 miejsce po przecinku.
  // Wiersz RAZEM na końcu: suma rekrutów/max/odnowy per kolumnę + p.rekrutEkw (identyczne
  // z HUD i notatką wyżej, nie przeliczane osobno) w kolumnie JEDN.
  // / EN: JEDN. column = potential full units from THIS city's recruits (recruits ÷
  // p.kosztJednostki — the SAME cost/unit as "można werbować" in the note above and the HUD
  // "Armia" chip, gra/src/game/manpower.ts: unitManpowerCost). Informational, NOT floored —
  // one decimal place. RAZEM (total) row at the end: per-column sums of recruits/max/regen +
  // p.rekrutEkw (identical to the HUD and the note above, not recomputed separately) in the
  // JEDN. column.
  const grid = '1fr 0.9fr 0.75fr 0.85fr 0.85fr';
  h += `<div class="civ-emp-mini civ-emp-armia-rekr-tbl">${miniHeader(['MIASTO', 'REKRUCI', 'MAX', 'ODNOWA', 'JEDN.'], grid)}`;
  let sumRekruci = 0;
  let sumMax = 0;
  let sumRegen = 0;
  for (const c of rows) {
    sumRekruci += c.rekruci;
    sumMax += c.rekruciMax;
    sumRegen += c.regenPerTurn;
    const ekwMiasto = p.kosztJednostki > 0 ? c.rekruci / p.kosztJednostki : 0;
    h += miniRow([esc(c.name), String(c.rekruci), String(c.rekruciMax),
      `<span style="color:#78c95a">+${c.regenPerTurn}</span>`,
      formatLiczbaPl(ekwMiasto, 1)], grid);
  }
  h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
    + `<div>RAZEM (imperium)</div><div>${sumRekruci}</div><div>${sumMax}</div>`
    + `<div>+${sumRegen}</div><div>${p.rekrutEkw}</div></div>`;
  h += '</div><div class="civ-emp-foot">Werb jednostki zużywa rekrutów z puli całej cywilizacji (suma miast). '
    + 'Pasek = wypełnienie puli względem maksimum imperium. '
    + 'JEDN. = rekruci miasta ÷ koszt jednostki w bieżącej epoce (informacyjnie, bez zaokrąglania w dół).</div>';
  return h;
}

/**
 * P-ARMIA-PANEL-BRAK-INFO-PRODUKCJA-JEDNOSTEK (Maciej 2026-08-16): mini-tabela „Produkcja
 * jednostek" — wyłącznie miasta, na czele kolejki których stoi JEDNOSTKA (patrz JSDoc
 * EmpireArmiaProductionRow, empireDetailTypes.ts; zbudowane raz w `buildEmpireDetailSnap()`,
 * main.ts — panel tylko renderuje). Pusty stan (żadne miasto nie buduje jednostki) — komunikat
 * `.civ-emp-empty`, wzorem `cityPoborMiniRekruci()` powyżej ("Brak miast."), NIE pusta tabela.
 * EN: "Unit production" mini-table — only cities whose production queue front is a UNIT. Empty
 * state uses the same `.civ-emp-empty` pattern as `cityPoborMiniRekruci()` above, not a bare
 * empty table.
 */
export function renderArmiaProdukcjaMini(rows: EmpireDetailSnap['armiaProdukcja']): string {
  let h = `<div class="civ-emp-res-lbl" style="margin-top:12px">Produkcja jednostek</div>`;
  if (rows.length === 0) {
    h += '<div class="civ-emp-empty">Żadne miasto nie buduje teraz jednostki.</div>';
    return h;
  }
  const grid = '1.1fr 1.1fr 0.7fr';
  h += `<div class="civ-emp-mini">${miniHeader(['MIASTO', 'JEDNOSTKA', 'TURY'], grid)}`;
  for (const r of rows) {
    // N1 (RUNDA 2, Evaluator FAIL 2026-08-16): kolejka wstrzymana ma osobny, czytelny tekst --
    // NIE zwykłe "—" (brak danych o Pracy), żeby panel Armii nie przeczył panelowi miasta,
    // który drukuje "wstrzymana" w tej samej sytuacji silnika (`prod.wstrzymana === true`).
    // / EN: a paused queue gets its own readable label -- not the plain "—" used for "no Praca
    // data", so the Armia tab does not contradict the city panel's "wstrzymana" wording for the
    // same engine state.
    const turyTxt = r.wstrzymana
      ? '<span style="color:#6f7889">wstrzymana</span>'
      : r.etaTurns == null ? '—' : `~${r.etaTurns} ${turaCountWord(r.etaTurns)}`;
    h += miniRow([esc(r.name), esc(r.unitName), turyTxt], grid);
  }
  h += '</div>';
  return h;
}

/**
 * Render Army recruitment as city sections. The unit controls themselves are mounted by the
 * shared CityPanel renderer after this HTML is attached to the DOM.
 */
export function renderMassRecruitmentSection(
  rows: EmpireDetailSnap['cityPobor'],
  state: EmpireDetailSnap['massRecruitment'],
): string {
  const stock = Object.entries(state.stock)
    .filter(([, amount]) => amount > 0)
    .map(([key, amount]) => resourceAmountChipHtml(key, formatRawCount(amount)))
    .join(' · ');
  let h = `<div class="civ-emp-mass" data-mass-recruitment>`
    + `<div class="civ-emp-mass-hd"><span class="civ-emp-mass-title">Rekrutacja</span>`
    + `<span class="civ-emp-mass-sub">jednostki pogrupowane według miasta</span></div>`
    // R-WEB-UI-RECRUIT-LEADER-FIRST-ABOVE-MASS-Q1: kolejność: wódz → „Idź do wodza” → masowa rekrutacja (erp, liczniki, pula, miasta).
    + `<div class="civ-emp-mass-leader"><div class="civ-emp-mass-leader-title">Wódz / Generał — rekrutacja w stolicy</div>`
    + `<div data-general-recruitment-card></div></div>`
    + `<label class="civ-emp-rally-default" style="display:flex;align-items:center;gap:8px;margin:10px 0;padding:9px 11px;border:1px solid #927c4f;border-radius:6px;background:rgba(139,107,46,.18);font-weight:700">`
    + `<input type="checkbox" data-recruit-follow-general ${massRecruitmentUi.getRecruitFollowGeneralDefault?.() !== false ? 'checked' : ''} />`
    + `<span>Idź do wodza</span><small style="font-weight:400;opacity:.8"> · nowe jednostki będą maszerować i śledzić jego pozycję</small></label>`
    + `<div id="civ-empire-recruit-panel" data-erp-root class="civ-emp-erp-host"></div>`
    + `<div class="civ-emp-mass-counters">`
    + `<div class="civ-emp-mass-counter"><div class="k">W KOLEJCE</div>`
    + `<div class="v" data-mass-recruitment-queued>${state.queuedCount}</div></div>`
    + `<div class="civ-emp-mass-counter"><div class="k">UKOŃCZONE</div>`
    + `<div class="v" data-mass-recruitment-completed>${state.completedCount}</div></div></div>`
    + `<div class="civ-emp-mass-pool">Skarbiec: <b>${formatRawCount(state.treasury)} złota</b>`
    + ` · Manpower: <b>${formatRawCount(state.manpower)}</b>`
    + `${stock ? ` · Magazyn: <b>${stock}</b>` : ''}</div>`
    + `<div class="civ-emp-mass-batch"><button type="button" data-army-recruit-all${getArmyRecruitDraftTotal() <= 0 ? ' disabled' : ''}>Rekrutuj wszystko</button></div>`;

  if (rows.length === 0) {
    return h + '<div class="civ-emp-mass-empty">Brak miast gracza do rekrutacji.</div>'
      + `<div class="civ-emp-mass-batch"><button type="button" data-army-recruit-all disabled>Rekrutuj wszystko</button></div>`
      + `<div class="civ-emp-mass-batch-message" data-army-recruit-message role="status">${esc(lastArmyRecruitMessage)}</div></div>`;
  }

  for (const row of rows) {
    h += `<div class="civ-emp-mass-city" data-mass-recruitment-city="${escAttr(row.cityId)}">`
      + `<div class="civ-emp-mass-city-hd"><span class="civ-emp-mass-city-name">${esc(row.name)}</span>`
      + `<span class="civ-emp-mass-queue">kolejka: <b>${row.massRecruitment.queueCount}</b></span></div>`;
    h += `<div data-mass-recruitment-cards="${escAttr(row.cityId)}"></div></div>`;
  }
  return h + `<div class="civ-emp-mass-batch"><button type="button" data-army-recruit-all${getArmyRecruitDraftTotal() <= 0 ? ' disabled' : ''}>Rekrutuj wszystko</button></div>`
    + `<div class="civ-emp-mass-batch-message" data-army-recruit-message role="status">${esc(lastArmyRecruitMessage)}</div>`
    + `<div class="civ-emp-foot">Każde miasto ma tę samą listę kart rekrutacji co jego panel. Kolejka i koszty są przypisane do wskazanego miasta.</div></div>`;
}

function mountMassRecruitmentCitiesInto(
  host: ParentNode,
  mountCityRecruitment?: EmpireMassRecruitmentUiConfig['mountCityRecruitment'],
  mountGeneralRecruitment?: EmpireMassRecruitmentUiConfig['mountGeneralRecruitment'],
): void {
  const generalTarget = host.querySelector<HTMLElement>('[data-general-recruitment-card]');
  if (generalTarget && !mountGeneralRecruitment?.(generalTarget)) {
    generalTarget.textContent = 'Brak stolicy do rekrutacji dowódcy.';
  }
  for (const target of Array.from(host.querySelectorAll<HTMLElement>('[data-mass-recruitment-cards]'))) {
    const cityId = target.dataset.massRecruitmentCards;
    if (!cityId || !mountCityRecruitment?.(cityId, target)) {
      target.innerHTML = '<div class="civ-emp-mass-empty">Nie udało się załadować rekrutacji tego miasta.</div>';
    }
  }
}

/** Mount the same per-city recruitment cards used by CityPanel. */
export function mountMassRecruitmentControls(
  host: ParentNode,
  _snap: EmpireDetailSnap,
  mountCityRecruitment: EmpireMassRecruitmentUiConfig['mountCityRecruitment'] = massRecruitmentUi.mountCityRecruitment,
  mountGeneralRecruitment: EmpireMassRecruitmentUiConfig['mountGeneralRecruitment'] = massRecruitmentUi.mountGeneralRecruitment,
): void {
  massRecruitmentUi.mountEmpireRecruit?.(host.querySelector<HTMLElement>('[data-erp-root]'));
  const batchBtns = Array.from(host.querySelectorAll<HTMLButtonElement>('[data-army-recruit-all]'));
  const syncBatchButtons = (): void => {
    const disabled = getVisibleArmyRecruitDraftTotal(host) <= 0;
    batchBtns.forEach(button => { button.disabled = disabled; });
  };
  batchBtns.forEach(button => button.addEventListener('click', () => {
    const cityIds = Array.from(host.querySelectorAll<HTMLElement>('[data-mass-recruitment-city]'))
      .map(city => city.dataset.massRecruitmentCity)
      .filter((id): id is string => !!id);
    const result = submitArmyRecruitmentDrafts(cityIds, completed => {
      // Store status before the transaction's final HUD render rebuilds this panel.
      lastArmyRecruitMessage = completed.message;
    });
    lastArmyRecruitMessage = result.message;
    document.querySelectorAll<HTMLElement>('[data-army-recruit-message]').forEach(message => {
      message.textContent = lastArmyRecruitMessage;
    });
    syncBatchButtons();
  }));
  const rallyToggle = host.querySelector<HTMLInputElement>('input[data-recruit-follow-general]');
  if (rallyToggle) rallyToggle.addEventListener('change', () => {
    massRecruitmentUi.onRecruitFollowGeneralDefaultChange?.(rallyToggle.checked);
  });
  withEmpireManpowerRenderReadScope(() => {
    mountMassRecruitmentCitiesInto(host, mountCityRecruitment, mountGeneralRecruitment);
  });
  syncBatchButtons();
}

function signedTxt(n: number): string {
  if (!Number.isFinite(n) || n === 0) return '—';
  return signedPl(n);
}

/** F2 naprawa Panel 11 zakładek Faza 2 (dispatch 2026-08-14) — wartość w tabeli per miasto
 *  pokolorowana kolorem SEMANTYCZNYM KOLUMNY (nie znakiem wartości), zgodnie z makietą designera:
 *  DO PULI/NAUKA błękit, DO BUDYNKÓW złoto. Wcześniej `signedTxt()` zwracał goły tekst bez
 *  `<span>`, więc komórka dziedziczyła domyślny szary `.civ-emp-mini-r`.
 *  EN: per-city table value colored by the COLUMN's semantic color (not the value's sign), per
 *  the designer mockup: DO PULI/NAUKA blue, DO BUDYNKÓW gold. Previously `signedTxt()` returned
 *  bare text with no `<span>` to color, so the cell inherited the default gray from
 *  `.civ-emp-mini-r`. */
function miniColColor(n: number, hex: string): string {
  return `<span style="color:${hex}">${signedTxt(n)}</span>`;
}

/** Wartość liczbowa bez ikony (komórki danych tabel miast). */
function signedIntTxt(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const r = Math.round(n);
  if (r === 0) return '0';
  return `${r > 0 ? '+' : ''}${r}`;
}

/**
 * PYTANIE-85 — wartość żywności BEZ emoji (np. „+72", „−48”).
 * R-DESIGN-11-ZAKLADEK klatka 4 (§5 handoffu Designera): jednostka „żywność” wynika z ikony przy
 * hero-liczbie magazynu i z nagłówka sekcji — ikona NIE jest powtarzana per wiersz (14 chlebków
 * w kolumnie to szum, nie informacja).
 * EN: food value WITHOUT emoji — the food unit comes from the single icon next to the storage hero
 * number and from the section header; the icon is NOT repeated per row.
 */
function foodSignedTxt(n: number, forceSign = true): string {
  if (!Number.isFinite(n)) return '—';
  const r = Math.round(n);
  if (r === 0) return '0';
  if (!forceSign) return foodMinus(r);
  return `${r > 0 ? '+' : ''}${foodMinus(r)}`;
}

/**
 * Znak minus U+2212 zamiast ASCII „-” — makieta klatki 4 używa go konsekwentnie, a w tej zakładce
 * część wierszy składała minus ręcznie („−72”), a część przez `${liczba}` („-11”), więc w jednej
 * kolumnie sąsiadowały dwa różne glify. Zmienia się WYŁĄCZNIE glif, nie wartość.
 * EN: U+2212 minus instead of ASCII "-" — the mockup uses it consistently, while this tab mixed a
 * hand-written "−" with the ASCII one from `${number}`. Only the glyph changes, never the value.
 */
function foodMinus(n: number): string {
  return n < 0 ? `−${Math.abs(n)}` : `${n}`;
}

/**
 * PYTANIE-85 — wiersz podsumowania tury Spichlerza centralnego.
 * R-DESIGN-11-ZAKLADEK klatka 4: wiersze kosztowe (`expense`) są CZERWONE zgodnie z makietą.
 * Wcześniej liczyły kolor z surowej wartości, a `wyzwienieLudnosci`/`pomocMiastom`/`wojsko` to
 * dodatnie magnitudy (`empire-food.ts`) — więc koszt renderował się na ZIELONO mimo minusa przy
 * liczbie. Sama liczba się nie zmienia, wyłącznie klasa koloru.
 * EN: expense rows are RED per the mockup. Previously the color was derived from the raw value,
 * but the cost fields are positive magnitudes, so an expense rendered GREEN despite its minus
 * sign. The number itself is unchanged — only the color class.
 */
function foodSummaryRow(
  label: string,
  value: number,
  opts?: { expense?: boolean; pool?: boolean; last?: boolean },
): string {
  const r = Math.round(value);
  const mag = Math.abs(r);
  let cls: 'pos' | 'neg' | 'z';
  let display: string;
  if (opts?.expense) {
    cls = mag === 0 ? 'z' : 'neg';
    display = mag === 0 ? '0' : `−${mag}`;
  } else if (opts?.pool) {
    cls = r === 0 ? 'z' : 'pos';
    display = r === 0 ? '0' : `+${r}`;
  } else {
    cls = r > 0 ? 'pos' : r < 0 ? 'neg' : 'z';
    display = foodSignedTxt(value);
  }
  if (opts?.last) {
    return `<div class="civ-emp-tbl-sum civ-emp-sp-sum" style="grid-template-columns:1fr auto">`
      + `<div>${esc(label)}</div><div class="${cls}">${display}</div></div>`;
  }
  return `<div class="civ-emp-zrow brd civ-emp-sp-row">`
    + `<span class="lbl">${esc(label)}</span>`
    + `<span class="val"><span class="d ${cls}">${display}</span></span></div>`;
}

/**
 * Podpis pod hero-liczbą magazynu (`.civ-emp-hero-sub`) — makieta klatka 4:
 * „Zapełnienie <b>71%</b> · przyrost <b>+14</b> / turę · wszystkie miasta nakarmione” (stan A)
 * / „Zapełnienie <b>0%</b> · bilans <b>−11</b> / turę” (stan B, deficyt).
 * Każdy człon jest warunkowy — bez limitu magazynu nie ma procentu, przed pierwszą turą nie ma
 * przyrostu. Żadna liczba nie jest tu wyliczana od nowa: `pct` i `tick` przychodzą z wywołania.
 * EN: caption under the storage hero number; every part is conditional and no number is derived
 * here — `pct` and `tick` come from the caller.
 */
function renderSpichlerzHeroSub(
  food: EmpireFoodSnap,
  pct: number,
  alarm: boolean,
  hasDeficit: boolean,
): string {
  const parts: string[] = [];
  if (food.maxCap > 0) {
    parts.push(`Zapełnienie <b class="${alarm ? 'neg' : ''}">${pct}%</b>`);
  }
  const t = food.tick;
  if (t) {
    const r = Math.round(t.przyrostZapasow);
    const word = r < 0 ? 'bilans' : 'przyrost';
    const cls = r > 0 ? 'pos' : r < 0 ? 'neg' : '';
    parts.push(`${word} <b class="${cls}">${r > 0 ? '+' : ''}${foodMinus(r)}</b> / turę`);
  }
  if (!hasDeficit && food.perCityRows.length > 0) {
    parts.push('wszystkie miasta nakarmione');
  }
  if (parts.length === 0) return '';
  return `<div class="civ-emp-hero-sub">${parts.join(' · ')}</div>`;
}

/**
 * PYTANIE-85 — Spichlerz centralny: nagłówek magazynu, podsumowanie tury
 * (kanoniczne etykiety) + tabela miast.
 */
function renderSpichlerzCentralnySection(food: EmpireFoodSnap, economy?: EmpireDetailSnap['economy']): string {
  const pct = food.maxCap > 0
    ? Math.max(0, Math.min(100, Math.round((food.zapasy / food.maxCap) * 100)))
    : 0;
  // R-DESIGN-11-ZAKLADEK klatka 4 (Maciej 2026-08-13) — deficyt liczony RAZ i sterujący całą
  // sygnalizacją stanu alarmowego (kolor hero-liczby, kolor paska, callout), zamiast trzech
  // niezależnych warunków. Makieta pokazuje stan B (zapasy 0 + głód wojska) jako CZERWONY —
  // stary warunek `zapasy < 0` malował go jeszcze na zielono. / EN: deficit computed ONCE and
  // driving the whole alarm state (hero color, bar color, callout) instead of three independent
  // conditions; the mockup's state B (0 stock + army hunger) is RED, the old `zapasy < 0` test
  // still painted it green.
  const unfedRows = food.perCityRows.filter(r => r.nakarmione === false);
  const hasDeficit = unfedRows.length > 0 || food.glodWojska === true;
  const alarm = hasDeficit || food.zapasy < 0;
  // N3 (Evaluator, 7a413462): `barCls` niesie CAŁĄ klasę paska ("fill"/"fill warn"/"fill low"),
  // tak jak `fillCls` w cityPoborMiniRekruci (pula rekrutów) — bez osobnego prefiksu "fill "
  // przy użyciu, żeby nie dublować słowa "fill" w stanie zdrowym. / EN: `barCls` carries the
  // WHOLE bar class ("fill"/"fill warn"/"fill low"), same convention as `fillCls` in
  // cityPoborMiniRekruci — no separate "fill " prefix at the call site, so the healthy state
  // doesn't duplicate the word "fill".
  const barCls = alarm ? 'fill low' : (pct >= 95 ? 'fill warn' : 'fill');
  const heroCls = alarm ? 'neg' : 'pos';

  let h = `<div class="civ-emp-sect" data-section="spichlerz-centralny">`
    + `<div class="civ-emp-eyebrow civ-emp-sp-eyebrow">`
    + `<span class="civ-emp-sp-eyebrow-ic" aria-hidden="true">${brandIconSvg('res-food', 14)}</span>`
    + `<span>SPICHLERZ CENTRALNY</span></div>`
    + `<div class="civ-emp-hero ${heroCls} civ-emp-sp-hero"><span>${food.zapasy}</span>`
    + (food.maxCap > 0 ? `<span class="cap">/ ${food.maxCap}</span>` : '')
    + `<span class="ic" aria-hidden="true">${brandIconSvg('res-food', 16)}</span></div>`
    + renderSpichlerzHeroSub(food, pct, alarm, hasDeficit)
    + (economy ? grossNetNumbersSub(economy.zywnoscWplywMiast ?? economy.zywnoscRate, economy.zywnoscRate, 'Brutto = nadwyżka miast → centrala; netto = po deficytach miast i armii. Jednostka: 🍞 żywność na turę.') : '');
  if (food.maxCap > 0) {
    h += `<div class="civ-emp-bar civ-emp-sp-bar"><div class="${barCls}" style="width:${pct}%"></div></div>`;
  }
  // P-SPICHLERZ-ZERO-MYLACE (ECHO C Maciej 2026-08-10): scalenie w JEDNO miejsce prawdy,
  // TUŻ PRZY liczbie magazynu — wcześniej „W magazynie: 0" nie mówiło nic o tym, czy to
  // zero jest zdrowe czy oznacza realny niepokryty deficyt; ostrzeżenie o głodzie wojska
  // i ⚠ przy nazwie miasta (tabela niżej) żyły osobno, rozłącznie. / EN: consolidation into
  // ONE place of truth, RIGHT NEXT TO the stock number — previously "In storage: 0" said
  // nothing about whether that zero is healthy or a real uncovered deficit; the army-hunger
  // note and the per-city ⚠ mark (table below) lived separately, disconnected.
  if (unfedRows.length > 0 || food.glodWojska) {
    const deficitParts: string[] = [];
    if (unfedRows.length > 0) {
      const names = unfedRows.map(r => esc(r.name)).join(', ');
      const miastoWord = miastoNiedokarmioneWord(unfedRows.length);
      deficitParts.push(`<b class="n">${unfedRows.length}</b> ${miastoWord} (${names})`);
    }
    if (food.glodWojska) {
      deficitParts.push('głód wojska — magazyn centralny na minusie po koszcie armii');
    }
    h += `<div class="civ-emp-alert civ-emp-sp-alert">`
      + `<span class="civ-emp-sp-alert-ic" aria-hidden="true">${brandIconSvg('chip-warning', 16)}</span>`
      + `<span><b>Realny niepokryty deficyt żywności</b> — ${deficitParts.join(' · ')}.</span></div>`;
  }

  const t = food.tick;
  if (t) {
    h += `<div class="civ-emp-res-lbl" style="margin-top:10px">Podsumowanie ostatniej tury</div>`;
    h += foodSummaryRow('Uprawa i hodowla', t.uprawaHodowla);
    h += foodSummaryRow('Wyżywienie ludności', t.wyzwienieLudnosci, { expense: true });
    h += foodSummaryRow('Nadwyżka', t.nadwyzka);
    h += foodSummaryRow('Pomoc miastom', t.pomocMiastom, { expense: true });
    h += foodSummaryRow('Spichlerz stolicy', t.spichlerzStolicy, { pool: true });
    h += foodSummaryRow('Wojsko', t.wojsko, { expense: true });
    // `last` = wiersz wyróżniony jak „Netto skarbiec" w Skarbcu (.civ-emp-tbl-sum) — ta sama
    // rola: jedna liczba, po której gracz wie, czy jest dobrze (§ makieta klatka 4, „Zmiany").
    // EN: `last` = row highlighted like "Net treasury" — one number telling the player if it's OK.
    h += foodSummaryRow('Przyrost zapasów', t.przyrostZapasow, { last: true });
  } else {
    h += `<div class="civ-emp-note" style="margin-top:10px;font-style:italic">`
      + `Podsumowanie tury pojawi się po zakończeniu pierwszej tury.</div>`;
  }

  if (food.perCityRows.length > 0) {
    const grid = '1.1fr 0.7fr 0.8fr 0.65fr 0.6fr';
    let sumProdukcja = 0;
    let sumKoszt = 0;
    let sumBilans = 0;
    let sumWzrost = 0;
    h += `<div class="civ-emp-res-lbl" style="margin-top:14px">Miasta</div>`;
    h += `<div class="civ-emp-mini civ-emp-sp-city-tbl">`
      + `${miniHeader(['MIASTO', 'PRODUKCJA', 'KOSZT RACJI', 'BILANS', 'WZROST%'], grid)}`;
    for (const row of food.perCityRows) {
      const bilansCls = row.bilans > 0 ? 'pos' : row.bilans < 0 ? 'neg' : 'z';
      const bilansTxt = row.bilans === 0 ? '0' : `${row.bilans > 0 ? '+' : ''}${foodMinus(Math.round(row.bilans))}`;
      // Znacznik miasta niedokarmionego — ikona chip-warning PRZED nazwą (makieta klatka 4B),
      // wcześniej znak ⚠ po nazwie. / EN: unfed-city marker — chip-warning icon BEFORE the name.
      const unfed = row.nakarmione === false;
      const fedMark = unfed
        ? `<span class="civ-emp-sp-unfed-ic" title="Miasto nie nakarmione z centrali">${brandIconSvg('chip-warning', 11)}</span>`
        : '';
      // P-SPICHLERZ-SUMA-WZROST-NOMINALNY-VS-EFEKTYWNY (ECHO B, Maciej 2026-08-16): WZROST%
      // liczony jako wartość EFEKTYWNA (miasto głodujące → 0), ta sama jednolinijkowa konwencja
      // co `effectiveGrowthPctForUi()` w cityPanel.ts (`fed ? wzrostProcent : 0`) — powtórzona
      // tu lokalnie zamiast eksportować, bo to jednolinijkowa reguła bez dodatkowego stanu.
      // / EN: WZROST% is now the EFFECTIVE value (a starving city → 0), same one-line convention
      // as `effectiveGrowthPctForUi()` in cityPanel.ts (`fed ? wzrostProcent : 0`) — duplicated
      // locally instead of exported since it's a one-line rule with no extra state.
      const wzrostEff = unfed ? 0 : row.wzrostProcent;
      const wzrostTxt = `${Math.round(wzrostEff)}%`;
      sumProdukcja += row.produkcja;
      sumKoszt += row.kosztRacji;
      sumBilans += row.bilans;
      sumWzrost += wzrostEff;
      h += miniRow([
        `<span class="civ-emp-sp-city-nm">${fedMark}<span>${esc(row.name)}</span></span>`,
        String(Math.round(row.produkcja)),
        String(Math.round(row.kosztRacji)),
        `<span class="d ${bilansCls}">${bilansTxt}</span>`,
        unfed ? `<span class="d neg">${wzrostTxt}</span>` : wzrostTxt,
      ], grid);
    }
    // Wiersz SUMA — te same sumy co kolumny wyżej (agregacja liczb już pokazanych, wzorzec
    // `.civ-emp-mini-summary` ze Skarbca). N5 (Evaluator, 7a413462): WZROST% liczony jako ŚREDNIA
    // ARYTMETYCZNA po widocznych miastach (makieta klatka 4A/4B), zaokrąglona RAZ na końcu —
    // TA SAMA konwencja zaokrąglania co `wzrostProcentAvg` w computeMiastaSummaryRow
    // (empireMiastaTable.ts, tabela Miasta): `Math.round(sumaSurowa / liczbaMiast)`, nie średnia
    // z już zaokrąglonych komórek. AKTUALIZACJA (P-PANEL-MIASTA-VS-SPICHLERZ-WZROST-ROZJAZD-Q1
    // = B, Maciej 2026-08-16): poprzednia wersja tego komentarza mówiła, że podobieństwo ze
    // `wzrostProcentAvg` dotyczy WYŁĄCZNIE zaokrąglania, bo tabela Miasta liczyła wtedy
    // NOMINALNIE — to już NIEAKTUALNE. Po naprawie tego ECHO obie tabele liczą IDENTYCZNIE:
    // ta sama konwencja EFEKTYWNA (głodujące miasto = 0% w sumie/średniej) i ta sama konwencja
    // zaokrąglania (Math.round raz na końcu, nie średnia z zaokrąglonych komórek). Dla tych
    // samych danych obie zakładki dziś pokazują TĘ SAMĄ liczbę. Ta tabela nie ma filtra
    // kolumn/miast (miastaHiddenCols) — `food.perCityRows` to zawsze wszystkie widoczne miasta.
    // / EN: SAME rounding convention as `wzrostProcentAvg` in computeMiastaSummaryRow — round
    // the raw sum once, not the average of already-rounded cells. UPDATE (ECHO B, 2026-08-16):
    // the earlier note here said the similarity was ROUNDING ONLY because the Miasta tab still
    // computed NOMINAL growth — that is now STALE. After this fix both tables compute
    // IDENTICALLY: same EFFECTIVE convention (a starving city = 0% in the sum/average) and same
    // rounding convention. For the same data both tabs now show the SAME number. This table has
    // no column/city filter (miastaHiddenCols) — `food.perCityRows` is already the full visible
    // set.
    // ECHO B (P-SPICHLERZ-SUMA-WZROST-NOMINALNY-VS-EFEKTYWNY, Maciej 2026-08-16): `sumWzrost`
    // powyżej sumuje już EFEKTYWNE wzrosty (`wzrostEff` per wiersz) — SUMA zgadza się teraz
    // dokładnie z tym, co widać w komórkach per-miasto (obie strony 0% dla głodujących).
    // / EN: `sumWzrost` above now accumulates the EFFECTIVE growth per row — SUM matches exactly
    // what the per-city cells show (both sides read 0% for starving cities).
    const sumBilansR = Math.round(sumBilans);
    const sumBilansCls = sumBilansR > 0 ? 'pos' : sumBilansR < 0 ? 'neg' : 'z';
    const wzrostAvgTxt = `${Math.round(sumWzrost / food.perCityRows.length)}%`;
    h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
      + `<div>SUMA</div><div>${Math.round(sumProdukcja)}</div><div>${Math.round(sumKoszt)}</div>`
      + `<div><span class="d ${sumBilansCls}">${sumBilansR === 0 ? '0' : `${sumBilansR > 0 ? '+' : ''}${foodMinus(sumBilansR)}`}</span></div>`
      + `<div>${wzrostAvgTxt}</div></div>`;
    h += `</div>`;
  }

  h += `<div class="civ-emp-foot">Magazyn centralny: nadwyżki miast trafiają do puli, niedobory są pokrywane stamtąd. `
    + `Kolejność: dopłaty do miast → wojsko → zmiana zapasów. Wzrost ludności zależy od racji i bonusów lokalnych — nie z nadwyżki centralnej. Brak surowców budowlanych obywateli w magazynie centralnym obniża Rozwój każdego miasta imperium o 1 pkt % za każdy brakujący surowiec.</div>`;
  // R-USTAWIENIA-GLOBALNE-LOKALNE (grupa "Żywność", Maciej 2026-08-10): globalny
  // poziom Wyżywienia imperium — w tej samej sekcji co reszta „Żywności" (Spichlerz).
  h += renderFoodTaxConvertSection();
  h += renderDefaultPoziomRacjiSection();
  h += `</div>`;
  return h;
}

/**
 * Ikona surowca — PRAWDZIWA ikona brand SVG (resources-map/) rozwiązana z etykiety,
 * a nie emoji EmpireResourceRow.icon (dane historyczne main.ts CATALOG). mapResourceIconSvg
 * dopasowuje case-insensitive + substring, więc etykiety PL (np. „Ruda miedzi", „Brąz")
 * trafiają we właściwy plik res-*.svg (design v4 2026-07-24).
 */
function resIconHtml(label: string, size: 16 | 18 = 18): string {
  const svg = mapResourceIconSvg(label, size);
  return svg || '';
}

/** Stan wiersza magazynowanego: niedobór (spada) / na cap (nadmiar przepada) / nadwyżka. */
export function resStateOf(r: EmpireResourceRow): 'bad' | 'warn' | 'good' {
  // R-WEB-UI-HUD-RESOURCE-CARD-STATE-NET-Q1: niedobór = netto HUD < 0 (resourceIsShortage), ta sama
  // definicja co alert i chip „Surowce” — nie surowe ratePerTurn (pomijało zużycie i wejścia konwerterów).
  if (resourceIsShortage(r)) return 'bad';
  if (r.cap != null && r.stock >= r.cap) return 'warn';
  return 'good';
}

/**
 * Tooltip (title, na hover) z typem/regułą magazynu — SUROW-UI-A1 (Maciej 2026-07-24):
 * „Szczegóły na hover, nie w kafelku". Budowany WYŁĄCZNIE z danych, którymi panel realnie
 * dysponuje (EmpireResourceRow) — bez zmyślania nieudokumentowanego źródła/konsumenta per
 * surowiec (to wymagałoby nowego mapowania budynek→surowiec, poza zakresem tego zadania).
 */
function resTooltipHtml(r: EmpireResourceRow): string {
  const parts = [`Typ: ${r.typ}`];
  if (r.cap != null) {
    parts.push(`Magazyn: wspólna pula państwa, limit ${r.cap}/typ — nadmiar przepada`);
    if (r.zrodlo) parts.push(`Źródło dostępu: ${r.zrodlo}`);
  }
  if (r.cap == null) {
    parts.push(r.zrodlo ? `Źródło dostępu: ${r.zrodlo}` : 'Dostęp: brak — nie odblokowano jeszcze tego surowca');
  }
  const prod = r.rateProductionPerTurn ?? r.ratePerTurn;
  const diploOut = r.rateDiploOutPerTurn ?? 0;
  const diploIn = r.rateDiploInPerTurn ?? 0;
  if (diploOut > 0 || diploIn > 0) {
    parts.push(prod === 0 ? 'Produkcja własna: brak' : `Produkcja własna: ${signedTxt(prod)} / turę`);
    if (diploOut > 0) parts.push(`Dyplomacja (oddajesz): −${diploOut} / turę`);
    if (diploIn > 0) parts.push(`Dyplomacja (otrzymujesz): +${diploIn} / turę`);
    parts.push(`Netto magazyn: ${signedTxt(r.ratePerTurn)} / turę`);
  } else {
    parts.push(prod === 0 ? 'Produkcja: brak zmiany w tej turze' : `Produkcja: ${signedTxt(prod)} / turę`);
  }
  if (!r.placeholder) {
    const gn = resourceGrossNetPerTurn(r);
    if (gn.brutto !== 0 || gn.zuzycie !== 0) {
      parts.push(`Brutto (produkcja łącznie): ${gn.brutto === 0 ? '0' : signedPl(gn.brutto)} / turę`);
      if (gn.zuzycie > 0) parts.push(`Zużycie: −${gn.zuzycie} / turę (obywatele, budynki, wojsko — rozbicie: „Zobacz szczegóły zużycia”)`);
      parts.push(`Netto po zużyciu: ${gn.netto === 0 ? '0' : signedPl(gn.netto)} / turę (jak w nagłówku)`);
    }
  }
  // R-ZUZYCIE-SUROWCOW-OBYWATELE N2 (Maciej 2026-08-11): reguła pokrycia = magazyn centralny
  // ZASPOKAJA CAŁĄ populację imperium tego ownera (stawka per epoka citizenUpkeepRateForEra szt.
  // surowca/obywatela/turę — kanon: citizen-resource-upkeep.ts), NIE starsza binarna
  // „magazyn > 0" — panel musi zgadzać się z tym, co faktycznie liczy silnik tury
  // (citizenUpkeepDrainForOwner / computeCitizenResourceDrain).
  if (r.citizenRequired) {
    parts.push(r.citizenCovered
      ? 'Obywatele: zapotrzebowanie POKRYTE (magazyn ≥ zapotrzebowanie całego imperium; +1 Szczęście każde miasto)'
      : 'Obywatele: NIEDOBÓR w magazynie (poniżej zapotrzebowania całego imperium) — kara −1 Szczęście, −1% Rozwój w KAŻDYM mieście');
  }
  return esc(parts.join(' · '));
}

/**
 * Badge „Obywatele" (R-ZUZYCIE-SUROWCOW-OBYWATELE N2, Maciej 2026-08-11) — tylko dla surowców
 * wymaganych w bieżącej epoce (`r.citizenRequired`); pokrycie = magazyn centralny ZASPOKAJA
 * CAŁĄ populację imperium tego ownera (ten sam wynik co silnik tury liczy realnie, nie
 * starsza binarna „magazyn > 0"). Inline style: `civ-emp-res-card`/`resCardHtml` nie mają
 * dedykowanej klasy CSS w repo dla nowych badge'y (kolory kart idą przez `${state}` na
 * kontenerze) — bezpieczniej nie zgadywać nieistniejącej klasy niż dodać martwy selektor.
 */
function resCitizenBadgeHtml(r: EmpireResourceRow): string {
  if (!r.citizenRequired) return '';
  const covered = r.citizenCovered === true;
  const bg = covered ? 'rgba(122,208,160,0.18)' : 'rgba(224,90,90,0.18)';
  const fg = covered ? '#7ad0a0' : '#e05a5a';
  const txt = covered ? 'Obywatele: POKRYTE' : 'Obywatele: NIEDOBÓR';
  return `<span class="civ-emp-res-citizen-badge" `
    + `style="display:inline-block;margin-top:4px;padding:1px 6px;border-radius:4px;`
    + `font-size:11px;background:${bg};color:${fg}">${esc(txt)}</span>`;
}

/**
 * P-SUROWCE-BRAK-SZCZEGOLOW-ZUZYCIA (Maciej 2026-08-12) + P-ZUZYCIE-ROZBICIE-NIEDOBOR
 * (Evaluator FAIL, wariant B): rozwinięcie „Zobacz szczegóły" — rozbicie TEGO surowca na
 * budynki/obywateli/wojsko. Czyta WYŁĄCZNIE `r.usage` (`resource-usage-breakdown.ts`) — nie
 * licz nic tutaj. Natywny `<details>/<summary>` — ten sam wzorzec co grupy budynków w
 * cityPanel.ts (GRUPY-BUDYNKOW), zero nowego okablowania JS/zdarzeń. Zwraca '' gdy brak
 * zużycia (żadnej kategorii) — karta wtedy nie pokazuje przycisku wcale.
 *
 * ⚠️ Etykiety Budynki/Wojsko celowo mówią „zapotrzebowanie", NIE „zużycie"/„utrzymanie" —
 * `u.buildings`/`u.units` to PEŁNY popyt, nieklamrowany do zapasu magazynu (patrz JSDoc
 * `ResourceUsageBreakdown` w resource-usage-breakdown.ts); przy niedoborze magazynu może to
 * przewyższać to, co silnik realnie odjął. Obywatele SĄ klamrowani (`u.citizens` = drenaż
 * realny) — jedyna kategoria tu, o której wolno twierdzić „to zostało realnie zużyte".
 * / EN: Budynki/Wojsko rows deliberately say "zapotrzebowanie" (demand), not "usage" — those
 * two fields are full, unclamped demand and can exceed what the engine actually deducted
 * under a warehouse shortage. Obywatele IS clamped (real drain) — the only row here entitled
 * to claim actual consumption.
 */
// Eksport dla testów (ten sam wzorzec co treasuryBalanceSignedTxt wyżej) — pozwala testowi
// naprawdę WOŁAĆ tę funkcję z kontrolowanym `EmpireResourceRow`, zamiast dopasowywać tekst w
// źródle. / EN: exported for tests (same pattern as treasuryBalanceSignedTxt above) — lets the
// test REALLY CALL this function with a controlled row instead of matching text in the source.
export function resUsageDetailsHtml(r: EmpireResourceRow): string {
  if (!r.usage) return '';
  const u = r.usage;
  const total = resourceUsageTotal(u);
  if (total <= 0) return '';
  const row = (label: string, val: number): string => val > 0
    ? `<div class="civ-emp-res-usage-row"><span class="k">${esc(label)}</span><span class="v">−${val}</span></div>`
    : '';
  const prod = r.rateProductionPerTurn ?? r.ratePerTurn;
  return `<details class="civ-emp-res-usage">`
    + `<summary>Zobacz szczegóły zużycia</summary>`
    + `<div class="civ-emp-res-usage-body">`
    + row('Budynki (zapotrzebowanie)', u.buildings)
    + row('Obywatele (drenaż realny)', u.citizens)
    + row('Wojsko (zapotrzebowanie)', u.units)
    + `<div class="civ-emp-res-usage-row total"><span class="k">Suma rozbicia tej tury</span><span class="v">−${total}</span></div>`
    + `<div class="civ-emp-res-usage-note">Budynki i Wojsko pokazują <b>zapotrzebowanie</b> (pełne, bez klamrowania do `
    + `zapasu) — przy niedoborze magazynu suma może przewyższać to, co realnie zeszło z magazynu. Obywatele pokazują `
    + `<b>drenaż realny</b> (klamrowany do dostępnego zapasu).</div>`
    + `<div class="civ-emp-res-usage-note">Produkcja: <b>${esc(signedTxt(prod))}</b> / turę — liczona OSOBNO od `
    + `rozbicia powyżej („${esc(signedTxt(r.ratePerTurn))}/turę” widoczne na karcie to produkcja ± dyplomacja, `
    + `BEZ zużycia).</div>`
    + `</div></details>`;
}

/**
 * P-SUROWCE-KOLEJNOSC-KART (Maciej 2026-08-12): karta placeholder ("Ruda cyny — wkrótce") —
 * surowiec bez realnych danych silnika (nie istnieje w resources.json). Wyszarzona (opacity),
 * bez paska postępu, zawsze „0 / 0", bez tooltipa z produkcją/dostępem/zużyciem (nie ma czego
 * pokazać). EN: placeholder card with no real engine data — dimmed, no progress bar, always
 * "0 / 0", no production/access/usage tooltip (nothing real to show).
 */
function resPlaceholderCardHtml(r: EmpireResourceRow): string {
  return `<div class="civ-emp-res-card placeholder" style="opacity:0.45" `
    + `data-section="econ-surowiec-${esc(r.id)}" title="${esc(r.label)} — surowiec jeszcze nie wdrożony do gry">`
    + `<div class="civ-emp-res-top"><span class="civ-emp-res-ic">${esc(r.icon)}</span>`
    + `<div class="civ-emp-res-nm"><div class="nm">${esc(r.label)}</div></div></div>`
    + `<div class="civ-emp-res-amt"><span class="cur">0</span><span class="cap">/ 0</span></div>`
    + `</div>`;
}

/**
 * R-WEB-UI-RESOURCE-CARDS-GROSS-AND-NET-Q1 (Maciej 2026-11-14): wiersz „Brutto +X · netto +Y / turę"
 * na karcie surowca. Liczby z `resourceGrossNetPerTurn` (gra/src/game/resource-gross-net.ts) — te
 * same co nagłówek „Brutto … → netto …”, więc suma kart = nagłówek. Netto = po zużyciu obywateli,
 * budynków i wojska. Osobnej plakietki produkcji na karcie nie ma (produkcja ± dyplomacja jest w brutto).
 * Brak produkcji i brak zużycia → '' (karta jak dziś, „—").
 * / EN: per-card gross/net line; same numbers as the header (single source in game/resource-gross-net).
 */
export function resGrossNetLineHtml(r: EmpireResourceRow): string {
  if (r.placeholder) return '';
  const gn = resourceGrossNetPerTurn(r);
  if (gn.brutto === 0 && gn.zuzycie === 0) return '';
  const netState = gn.netto < 0 ? 'bad' : (gn.netto === 0 ? 'warn' : 'good');
  const fmt = (n: number): string => (n === 0 ? '0' : signedPl(n));
  const tip = 'Brutto = produkcja przed zużyciem, na turę. Netto = po zużyciu obywateli, budynków i wojska, na turę.';
  return `<div class="civ-emp-res-gn ${netState}" title="${esc(tip)}">`
    + `<b>${esc(fmt(gn.brutto))}</b> · <b class="net">${esc(fmt(gn.netto))}</b>`
    + `</div>`;
}

/** Karta pojedynczego surowca magazynowanego (pasek zapełnienia stock/cap). */
export function resCardHtml(r: EmpireResourceRow): string {
  if (r.placeholder) return resPlaceholderCardHtml(r);
  const cap = r.cap ?? 0;
  const pct = cap > 0 ? Math.max(0, Math.min(100, Math.round((r.stock / cap) * 100))) : 0;
  const state = resStateOf(r);
  // Plakietka stanu = kolor + SŁOWO (Designer 2026-08-14 pkt 4): magazyn pełny dostaje pigułkę
  // „PEŁNY" plus skutek „marnuje się", niedobór — słowo „spada". Sam kolor ramki nie wystarcza.
  // / EN: state badge = colour + WORD; full storage gets a "PEŁNY" pill plus the consequence
  // ("marnuje się" — it is being wasted), a shortage gets "spada". Colour alone is not enough.
  const flagPill = state === 'bad' ? 'SPADA' : (state === 'warn' ? 'PEŁNY' : '');
  // Skutek pod paskiem, nie obok liczby: kolumna siatki ma 148px, plakietka + skutek w jednym
  // wierszu z „stock / cap" nie mieszczą się i wychodzą poza obrys karty (sprawdzone zrzutem).
  // / EN: consequence goes below the bar, not next to the number — at a 148px grid column the
  // badge plus the wording overflow the card when placed on the amount row.
  const flagNote = state === 'bad' ? 'zapas maleje' : (state === 'warn' ? 'nadmiar się marnuje' : '');
  return `<div class="civ-emp-res-card ${state}" data-section="econ-surowiec-${esc(r.id)}" title="${resTooltipHtml(r)}">`
    + `<div class="civ-emp-res-top"><span class="civ-emp-res-ic">${resIconHtml(r.label)}</span>`
    + `<div class="civ-emp-res-nm"><div class="nm">${esc(r.label)}</div></div>`
    + `</div>`
    + `<div class="civ-emp-res-amt"><span class="cur">${r.stock}</span><span class="cap">/ ${cap}</span>`
    + (flagPill ? `<span class="civ-emp-res-flag-pill ${state}">${esc(flagPill)}</span>` : '')
    + `</div>`
    + `<div class="civ-emp-res-bar ${state}"><span style="width:${pct}%"></span></div>`
    + resGrossNetLineHtml(r)
    + (flagNote ? `<div class="civ-emp-res-flag-note ${state}">${esc(flagNote)}</div>` : '')
    + resCitizenBadgeHtml(r)
    + resUsageDetailsHtml(r)
    + resSkadZapasyHtml(r.id, r.ownerId ?? 0)
    + `</div>`;
}

/**
 * R-WEB-UI-RESOURCE-SOURCE-LEDGER-UI-AND-REST-Q1 (partia 4): „Skąd zapasy” na karcie surowca —
 * lista źródeł przyrostu i ubytku z ostatnich N tur (dziennik `resource-ledger.ts`, gracz = właściciel 0).
 * Jedna linia na źródło: „+12 Warzelnia (Rzym)”, „−20 Obywatele”. Sól i ceramika otwarte domyślnie
 * (priorytet właściciela), pozostałe surowce zwinięte. Brak danych w dzienniku → '' (karta jak dziś).
 * Pure poza odczytem dziennika: liczby z `ledgerSourceLinesForResource`, zero przeliczeń tutaj.
 * / EN: "Where the stock came from" block on a resource card: one line per source over the last N turns.
 * Sol and ceramika are open by default; empty ledger → ''.
 */
export function resSkadZapasyHtml(resourceKey: string, ownerId = 0): string {
  const turns = ledgerHistoryForOwner(ownerId);
  const lines = ledgerSourceLinesForResource(turns, resourceKey);
  if (lines.length === 0) return '';
  // R-WEB-UI-RESOURCE-CARD-NUMBERS-ONLY-DETAILS-COLLAPSED-Q1: zawsze zwinięte (także sól/ceramika).
  return resourceSourceLedgerDetailsHtml(lines, turns.length, false, resourceKey);
}

/** Tooltip nagłówka magazynu państwa — pojemność, formuła, reguła nadmiaru (Maciej UI). */
function magazynPanstwaTooltip(
  cap: number,
  capBase: number | undefined,
  capBonus: number | undefined,
  magazyny: number,
  magSlowo: string,
): string {
  const parts: string[] = ['Wspólna pula całego imperium — każdy typ surowca ma ten sam limit.'];
  if (cap > 0) {
    parts.push(`Pojemność: ${cap} / typ surowca`);
    if (capBase != null && capBonus != null) {
      parts.push(`Formuła: ${capBase} baza + ${capBonus} × ${magazyny} ${magSlowo}`);
    }
    parts.push('Nadmiar ponad limit przepada co turę');
  }
  parts.push('Legenda: nadwyżka/rośnie · na cap — nadmiar przepada · niedobór/spada');
  return esc(parts.join(' · '));
}

function magazynInfoTipHtml(title: string): string {
  return `<span class="civ-emp-info-tip" title="${title}" aria-label="Szczegóły magazynu">i</span>`;
}

/** Odmiana rzeczownika „surowiec" po liczebniku (podpis hero Surowców). */
function surowiecCountWord(n: number): string {
  if (n === 1) return 'surowiec';
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  if (lastDigit >= 2 && lastDigit <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return 'surowce';
  return 'surowców';
}

/**
 * Odmiana PRZYMIOTNIKA „pełny" po liczebniku (kubełek „na cap" w podpisie hero Surowców).
 * Wcześniej podpis brzmiał „0 pełny" / „3 pełny" — forma mianownikowa niezależnie od liczby.
 * Reguła ta sama, trójformowa, co dla rzeczowników: 1 → pełny · 2-4 (poza 12-14) → pełne ·
 * 0, 5+, 12-14 → pełnych. Korzysta ze wspólnego `isPlFewForm()` (deklaracja funkcji hoistuje,
 * tak samo jak przy `dealCountWord`/`typCountWord`).
 * / EN: Polish ADJECTIVE declension for "pełny" (full) after a numeral — same three-form rule
 * as the noun helpers; previously the caption always used the nominative singular.
 */
function pelnyCountWord(n: number): string {
  if (n === 1) return 'pełny';
  return isPlFewForm(n) ? 'pełne' : 'pełnych';
}

/**
 * Sekcja SUROWCE (magazyn państwa) — mockup „Magazyn surowców" (Maciej 2026-07-24),
 * reskin do wzorca sekcji Moc wg klatki 5 handoffu Designera
 * `11-ZAKLADEK-PANEL-IMPERIUM-2026-08-13` (hero + podpis stanu, eyebrow UPPERCASE
 * z ikoną, plakietki stanu kolor+słowo, legenda pasków). Sam RESKIN — liczby, dane
 * i logika bez zmian; hero to wyłącznie agregat kart renderowanych poniżej.
 * / EN: pure reskin to the Power-section pattern — the hero line only aggregates the
 * cards rendered below; no data, numbers or business logic changed.
 */
function renderSurowceSection(rows: EmpireResourceRow[], economy?: EmpireDetailSnap['economy']): string {
  let sur = `<div class="civ-emp-sect sep" data-section="surowce">`;
  if (rows.length === 0) {
    sur += `<div class="civ-emp-eyebrow" style="margin-bottom:10px">MAGAZYN PAŃSTWA</div>`
      + `<div class="civ-emp-note" style="font-style:italic">Surowce w zasięgu miasta — zakładka Okolica w panelu miasta. `
      + `Tu pojawi się zbiorczy widok po podpięciu magazynów imperium.</div></div>`;
    return sur;
  }

  // R-SUROWCE-DOSTEP-ILOSC-Q1 (Maciej 2026-08-08, decyzja A): cofnięcie 331aa180 —
  // wszystkie 13 surowców katalogu mają realny cap, jedna siatka „Magazynowane".
  // Podsekcja „Dostęp — nie magazynowane" usunięta (był to martwy kod po tym cofnięciu).
  const stored = rows.filter(r => r.cap != null);
  const cap = stored[0]?.cap ?? 0;
  const capBase = stored[0]?.capBase;
  const capBonus = stored[0]?.capBonusPerMagazyn;
  // SUROW-UI-A1: liczba Magazynów wyliczona z REALNEJ bazy/bonusu (econ-params.json),
  // nie z zaszytej na sztywno starej wartości 100 — baza z econ-params.json (dziś 1000).
  const magazyny = (capBase != null && capBonus != null && capBonus > 0 && cap > capBase)
    ? Math.round((cap - capBase) / capBonus)
    : 0;
  const magSlowo = pluralPl(magazyny, 'Magazyn', 'Magazyny', 'Magazynów');
  const magTip = magazynPanstwaTooltip(cap, capBase, capBonus, magazyny, magSlowo);

  sur += `<div class="civ-emp-res-hdr-row" title="${magTip}">`
    + `<span class="civ-emp-res-hdr-ic" aria-hidden="true">${brandIconSvg('chip-crate', 14)}</span>`
    + `<span class="civ-emp-eyebrow">MAGAZYN PAŃSTWA</span>`
    + `<span class="civ-emp-res-hdr-sub">(wspólny)</span>`
    + magazynInfoTipHtml(magTip)
    + `</div>`;

  // Hero + podpis: zliczenie stanów TYCH SAMYCH kart, które lecą do siatki niżej — karty
  // placeholder (surowiec bez danych silnika) nie mają stanu, więc nie wchodzą do licznika.
  // / EN: hero counters aggregate exactly the cards rendered below; placeholder cards carry no
  // engine state, so they stay out of the tally.
  const real = stored.filter(r => !r.placeholder);
  const nGood = real.filter(r => resStateOf(r) === 'good').length;
  const nWarn = real.filter(r => resStateOf(r) === 'warn').length;
  const nBad = real.filter(r => resStateOf(r) === 'bad').length;
  // Rozbicie kubełka „good" na REALNY wzrost i brak zmiany (naprawa N3 Evaluatora na a6ed0553).
  // `resStateOf()` zwraca 'good' także wtedy, gdy tempo wynosi 0 (to jego dopełnienie: nie
  // spada i nie stoi na capie) — podpis liczył więc surowce o ZEROWEJ produkcji jako rosnące
  // i pokazywał np. „14 rośnie", gdy realny wzrost miały 2 z 14. `nFlat` liczymy jako RESZTĘ
  // (nGood − nGrow), a nie osobnym predykatem `=== 0`, żeby cztery kubełki zawsze sumowały się
  // do `real.length` niezależnie od wartości niecałkowitych czy NaN w `ratePerTurn`.
  // `resStateOf()` i plakietki per-karta (`resCardHtml()`) zostają NIETKNIĘTE — to wyłącznie
  // agregacja podpisu hero.
  // / EN: split the "good" bucket into genuine growth vs. no change. `resStateOf()` returns
  // 'good' for a ZERO rate too (it is the catch-all: neither falling nor capped), so the caption
  // counted idle resources as growing. `nFlat` is the REMAINDER rather than a `=== 0` predicate,
  // so the four buckets always add up to `real.length`. `resStateOf()` and the per-card badges
  // are left untouched — this is the hero caption's aggregation only.
  const nGrow = real.filter(r => resStateOf(r) === 'good' && r.ratePerTurn > 0).length;
  const nFlat = nGood - nGrow;
  const citizenRows = real.filter(r => r.citizenRequired);
  const citizenShort = citizenRows.some(r => r.citizenCovered !== true);
  sur += `<div class="civ-emp-hero">${real.length} ${surowiecCountWord(real.length)} w obiegu</div>`;
  const subParts = [
    `<b class="good">${nGrow}</b> rośnie`,
    `<b class="neutral">${nFlat}</b> bez zmian`,
    `<b class="warn">${nWarn}</b> ${pelnyCountWord(nWarn)}`,
    `<b class="bad">${nBad}</b> spada`,
  ];
  if (citizenRows.length > 0) {
    subParts.push(citizenShort
      ? `obywatele: <b class="bad">niedobór</b>`
      : `obywatele: <b class="good">pokryte</b>`);
  }
  sur += `<div class="civ-emp-hero-sub civ-emp-res-sub">${subParts.join(' · ')}</div>`;
  if (economy) {
    sur += grossNetNumbersSub(economy.surowceBrutto, economy.surowceNetto,
      'Brutto = produkcja surowców przed zużyciem (suma po surowcach), na turę. Netto = po zużyciu obywateli, budynków i wojska, na turę.');
  }

  if (stored.length > 0) {
    sur += `<div class="civ-emp-res-grid" style="margin-top:14px">${stored.map(resCardHtml).join('')}</div>`;
  }

  sur += `<div class="civ-emp-res-foodnote"><span class="k">Żywność</span>`
    + `<span>ma osobny <b>magazyn centralny</b> — chip HUD „Spichlerz” · panel Spichlerz centralny. `
    + `Nie wchodzi do wspólnej puli surowców powyżej.</span></div>`;

  sur += `<div class="civ-emp-res-legend">`
    + `<span><i class="good"></i>rośnie</span>`
    + `<span><i class="warn"></i>pełny</span>`
    + `<span><i class="bad"></i>spada</span>`
    + `</div>`;

  sur += `</div>`;
  return sur;
}

/**
 * Sekcja HANDEL (TEMAT 14, Maciej 2026-07-24) — żeton HUD „Handel" obok Skarbca.
 * Pokazuje WSZYSTKIE aktywne trasy handlowe gracz↔obca cywilizacja (trade-routes.ts
 * refreshTradeRoutes) + dochód z każdej + sumę imperium. Szczegóły algorytmu per
 * miasto zostają w panelu miasta (cityPanel.ts buildTradeRoutesDetailCard) — tu
 * jest zbiorczy widok imperium, nie duplikat.
 *
 * R-DESIGN-11-ZAKLADEK, Klatka 6 (Maciej 2026-08-13; rejestr decyzji 2026-08-14 pkt 2) — reskin do
 * wzorca sekcji Moc/Skarbiec: nagłówek przechodzi z `.civ-emp-title` na `.civ-emp-eyebrow` (jedna
 * konwencja nagłówka wspólna dla 11 zakładek), linia dochodu sumarycznego awansuje na hero
 * (`.civ-emp-hero` + `.civ-emp-hero-sub`), cztery bloki tabel dostają nagłówki `.civ-emp-res-lbl`,
 * bonus cudów staje się calloutem `.civ-emp-resp` (ten sam co Respekt w Mocy), a suma tras dubluje
 * się w wierszu SUMA (`.civ-emp-mini-summary`), żeby gracz mógł sprawdzić hero. Dane, liczby
 * i logika bez zmian — wyłącznie hierarchia wizualna.
 * EN: Trade tab reskinned to the Power/Treasury pattern — eyebrow header (one convention across all
 * 11 tabs), total income promoted to a hero number, section labels above each table, wonder bonus as
 * a callout, and a SUM row echoing the hero. Data, numbers and logic unchanged — visual hierarchy only.
 */
function renderHandelSection(t: EmpireDetailSnap['trade']): string {
  const heroCls = t.totalIncome < 0 ? 'neg' : 'pos';
  const wonderPct = Math.max(t.wonderBonusLadPct, t.wonderBonusMorzePct);

  // Znak drukowany przez `signedPl()`, NIE dosłownym prefiksem „+" (naprawa N6 Evaluatora na
  // a6ed0553): gałąź `heroCls === 'neg'` wyżej zakłada, że `totalIncome` MOŻE być ujemny, ale
  // zaszyty „+" dałby wtedy „+-5". Dziś suma jest zawsze nieujemna (suma nieujemnych `income`
  // tras), więc to nie jest błąd widoczny w grze — konstrukcja była wewnętrznie sprzeczna.
  // `signedPl()` to wzorzec już używany w tym pliku (m.in. Nauka) i pokrywa oba znaki oraz zero.
  // / EN: the sign is printed by `signedPl()` instead of a hardcoded "+" — the `neg` branch above
  // assumes `totalIncome` can go negative, which the literal "+" would render as "+-5". The sum
  // is non-negative today, so this was an internal inconsistency rather than a live bug.
  // Naprawa N12 (Evaluator, runda 2): makieta ma ikonę przy eyebrow w KAŻDEJ z 11 zakładek, ale
  // dziś ją renderowały tylko Surowce (`chip-crate`, `.civ-emp-res-hdr-ic`/`-row`). Handel/Armia/
  // Kultura wzorem tego samego, ogólnego (nie surowcowego) wzorca `.civ-emp-res-hdr-row` — tu z
  // `cp-trade`, tym samym brand-iconem, którego już używa chip HUD „Handel" (iconRegistry.ts
  // `res-trade`).
  // / EN: the mockup has an eyebrow icon in EVERY one of the 11 tabs, but only Surowce rendered
  // one (`chip-crate`, `.civ-emp-res-hdr-ic`/`-row`). Handel/Armia/Kultura now reuse the same
  // generic (non-resource-specific) `.civ-emp-res-hdr-row` pattern — here with `cp-trade`, the
  // same brand icon already used by the HUD "Handel" chip (iconRegistry.ts `res-trade`).
  let h = `<div class="civ-emp-sect sep" data-section="handel">`
    + `<div class="civ-emp-res-hdr-row"><span class="civ-emp-res-hdr-ic" aria-hidden="true">${brandIconSvg('cp-trade', 14)}</span>`
    + `<span class="civ-emp-eyebrow">HANDEL — SZLAKI HANDLOWE</span></div>`
    + `<div class="civ-emp-hero ${heroCls}">${signedPl(t.totalIncome)} złota / turę</div>`
    + singleNumberSub(t.totalIncome, 'Trasy nie mają kosztów; dochód jest już wliczony we wpływy Skarbca. Jednostka: złota na turę.')
    + `<div class="civ-emp-hero-sub"><b>${t.routes.length}</b> ${routeCountWord(t.routes.length)} · `
    + `<b>${t.activeDeals.length}</b> ${dealCountWord(t.activeDeals.length)}</div>`;

  // Bonus cudów jest JUŻ wliczony w income każdej trasy (CUDA-HANDEL-01), więc stoi jako podpis
  // przy dochodzie, nie jako osobny składnik sumy.
  // EN: the wonder bonus is ALREADY inside each route's income, so it is a caption next to the
  // income, not a separate addend.
  const cudaSub = wonderPct > 0
    ? `<span style="font-size:11px;color:#78c95a;font-weight:600">+${wonderPct}% cuda</span>`
    : '';
  // Naprawa N5 (Evaluator, runda 2): box pokazywał `t.totalIncome` — DOKŁADNIE tę samą liczbę
  // co hero powyżej — mimo że bonus cudów już stoi obok jako `cudaSub` (%). Makieta oczekiwała
  // dwóch RÓŻNYCH liczb: bazy (bez bonusu cudów) i sumy (hero). `t` (EmpireDetailSnap['trade'])
  // nie niesie osobnego pola „baza" per trasę (main.ts liczy `base` lokalnie i odrzuca je,
  // zostawiając tylko `income` już PO bonusie — poza allowlistą tego zgłoszenia), więc bazę
  // odtwarzamy tu z tego, co snapshot już ma: `income` każdej trasy odwracamy przez bonus %
  // właściwy dla jej medium (ląd/morze) — zaokrąglone (patrz komentarz przy `Math.round` niżej),
  // nie `Math.floor` jak forward w main.ts. Przy braku bonusu (0%) baza = income, więc box i
  // hero legalnie pokazują tę samą liczbę — to nie regresja, tylko brak różnicy do pokazania.
  // EN: the box showed `t.totalIncome` — the EXACT same number as the hero above — even though
  // the wonder bonus already sits next to it as `cudaSub` (%). The mockup expected two DIFFERENT
  // numbers: base (no wonder bonus) and total (hero). The snapshot has no per-route "base" field
  // (main.ts computes and discards it), so we reconstruct it here from what the snapshot already
  // carries: each route's `income` is reversed through its medium's bonus % — rounded (see the
  // `Math.round` comment below), not `Math.floor` like the forward direction in main.ts. With no
  // bonus the base equals the total, so box and hero legitimately show the same number then — not
  // a regression, just nothing to differ.
  const tradeBase = t.routes.reduce((sum, r) => {
    const bonusPct = r.medium === 'morze' ? t.wonderBonusMorzePct : t.wonderBonusLadPct;
    // Math.round (nie Math.floor) tutaj — floor-po-floor odwrotności `main.ts` bywa niestabilny
    // na błędach zaokrągleń IEEE-754 (np. 110/1.1 = 99.99999999999999 w JS, floor dałby 99
    // zamiast realnej bazy 100). Round jest odporne na ten konkretny błąd zmiennoprzecinkowy,
    // a to i tak wartość informacyjna (etykieta boxa), nie pole używane do bilansu skarbca.
    return sum + (bonusPct > 0 ? Math.round(r.income / (1 + bonusPct / 100)) : r.income);
  }, 0);
  h += `<div class="civ-emp-two">`
    + `<div class="civ-emp-box"><div class="k">DOCHÓD SZLAKÓW (BAZA)</div>`
    + `<div class="v">${signedPl(tradeBase)} ${cudaSub}</div></div>`
    + `<div class="civ-emp-box"><div class="k">SUROWCE Z WYMIANY</div>`
    + `<div class="v">${t.resourceGrants.length} ${typCountWord(t.resourceGrants.length)}</div></div>`
    + `</div>`;

  // Aktywne umowy handlowe (traktaty) — przed tabelą tras.
  h += `<div class="civ-emp-res-lbl">Umowy handlowe</div>`;
  if (t.activeDeals.length === 0) {
    h += `<div class="civ-emp-empty">Brak aktywnych umów handlowych.</div>`;
  } else {
    // Kolumna POZOSTAŁO musi zmieścić najdłuższą realną wartość „bezterminowa" (jedno słowo,
    // nie ma gdzie się złamać) — stąd szersza niż w makiecie, gdzie były tylko „8 tur"/„3 tury".
    // EN: the POZOSTAŁO column must fit the longest real value "bezterminowa" (a single unbreakable
    // word), hence wider than in the mockup, which only showed short "N tur" values.
    const dealGrid = '0.9fr 1.05fr 0.8fr 1.05fr';
    h += `<div class="civ-emp-mini">${miniHeader(['PARTNER', 'POZOSTAŁO', 'ZAUFANIE', 'TRASA'], dealGrid)}`;
    for (const d of t.activeDeals) {
      const turnsCell = d.turnsLeft === null ? 'bezterminowa' : `${d.turnsLeft} ${turaCountWord(d.turnsLeft)}`;
      const trustCell = `<span style="color:#78c95a">+${d.trustPerTurn}/turę</span>`;
      const routeCell = d.hasActiveRoute
        ? 'aktywny szlak'
        : `<span style="font-style:italic;color:#9aa4b2">${esc(d.blockReason ?? 'brak trasy')}</span>`;
      h += miniRow([
        esc(d.partnerLabel),
        turnsCell,
        trustCell,
        routeCell,
      ], dealGrid);
    }
    h += `</div>`;
  }

  h += `<div class="civ-emp-res-lbl">Trasy</div>`;
  if (t.routes.length > 0) {
    // Szerokości zmierzone na realnym renderze przy 404px panelu: „DOCHÓD/TURĘ" (9px) potrzebuje
    // ~74px, inaczej łamie się w środku wyrazu; „Morze · 14 heks." (11px) ~88px.
    // EN: widths measured on the real 404px render: the "DOCHÓD/TURĘ" header needs ~74px or it
    // breaks mid-word; the "Morze · 14 heks." cell needs ~88px.
    // T6 (R-HANDEL-SZLAKI-PRZEBUDOWA-Q1): ostatnia kolumna niesie teraz DWA składniki
    // (dystans + 5%), więc potrzebuje więcej miejsca. Podział zmierzony na realnym renderze
    // 404px (tools/empire-trade-route-split-real-render-test.cjs sekcja D, pomiar
    // scrollWidth-clientWidth per komórka), NIE dobrany na oko:
    //   MIASTO   0,80fr ≈ 76px — tyle samo co przed T6,
    //   PARTNER  0,90fr ≈ 85px — SZERZEJ niż przed T6 (było 72px i „(Sumerowie)" wystawało
    //            o 4px; ta zmiana kasuje pre-istniejące przepełnienie),
    //   MEDIUM   0,90fr ≈ 85px — 2px mniej niż przed T6, ale mierzone przepełnienie = 0,
    //            bo twarda spacja niżej trzyma „20 heks." w całości i łamie po „Morze ·",
    //   DOCHÓD   1,25fr ≈ 119px — miejsce na drugą linię rozkładu bez łamania w środku wyrazu.
    // / EN: column widths measured on the real 404px render (per-cell overflow), not guessed;
    // PARTNER actually gets WIDER than before, fixing a pre-existing 4px overflow.
    const grid = '0.8fr 0.9fr 0.9fr 1.25fr';
    h += `<div class="civ-emp-mini">${miniHeader(['TWOJE MIASTO', 'PARTNER', 'MEDIUM · DYSTANS', 'DOCHÓD/TURĘ'], grid)}`;
    for (const r of t.routes) {
      h += miniRow([
        esc(r.cityName),
        `${esc(r.partnerCityName)} (${esc(r.partnerOwnerLabel)})`,
        // Twarda spacja między liczbą a jednostką: po zwężeniu kolumny (T6) „12 heks." potrafiło
        // się złamać na „12" / „heks.", co czytało się jak osobna wartość. Wolno się złamać po
        // „Morze ·", nigdy w środku pomiaru. / EN: nbsp keeps the number and its unit together.
        `<span style="font-size:11px;color:#9aa4b2">${r.medium === 'morze' ? 'Morze' : 'Ląd'} · ${r.dystans}&nbsp;heks.</span>`,
        // Linia 1 = dochód DYSTANSOWY (wprost do skarbca), linia 2 = składnik 5% albo
        // wprost powiedziane, że czeka na budynek. Nie sumujemy ich w jedną liczbę:
        // trafiają do DWÓCH różnych strumieni (skarbiec vs Podatek miasta, economy.ts
        // Step 4) — jedna liczba byłaby czwartą, nieprawdziwą wersją tego dochodu.
        `<span style="color:#78c95a"${tipAttr('Dochód dystansowy tej trasy — wpływa do skarbca wprost, '
          + 'co turę, niezależnie od budynków (od T3 handel działa od zawarcia umowy).')}>+${r.income}</span>`
        + routeBonusSplitHtml(r.premiaBudynku, r.budynekOdblokowany),
      ], grid);
    }
    // Wiersz SUMA — `totalIncome` to dokładnie suma income wszystkich tras (main.ts), więc gracz
    // może zweryfikować hero-liczbę na tej samej liście.
    // EN: SUM row — `totalIncome` is exactly the sum of every route's income, so the hero number
    // is verifiable against this very table.
    // Ta sama poprawka znaku co w hero (N6) — wiersz SUMA istnieje PO TO, żeby gracz mógł
    // zweryfikować liczbę hero, więc musi ją formatować identycznie; przy ujemnej sumie
    // „+-5" tutaj i „−5" w hero łamałoby dokładnie tę weryfikowalność.
    // / EN: same sign fix as the hero — the SUM row exists to let the player verify the hero
    // number, so it must format it identically.
    // T6: wiersz SUMA sumuje KAŻDY składnik osobno w tej samej kolumnie, w której stoi —
    // suma 5% liczona TU, z tych samych `r.premiaBudynku`, które widać w wierszach wyżej
    // (nie z osobnego pola snapshotu), więc z definicji nie może się z nimi rozjechać.
    // Liczba tras czekających na budynek stoi obok, żeby zerowa/niska suma 5% miała
    // widoczne wytłumaczenie także w podsumowaniu, nie tylko w pojedynczym wierszu.
    const sumaPremii = t.routes.reduce((s, r) => s + r.premiaBudynku, 0);
    const brakBudynku = t.routes.filter(r => !r.budynekOdblokowany).length;
    const sumaSplit = brakBudynku > 0
      ? `<span class="civ-emp-route-split off"${tipAttr('Tyle tras nie ma jeszcze budynku handlowego '
        + '(Targowisko/Port) po obu stronach trasy — ich premia 5% nie jest naliczana.')}>`
        + `${splitAmountTxt(sumaPremii)} · 5% (${brakBudynku} bez budynku)</span>`
      : `<span class="civ-emp-route-split on">${splitAmountTxt(sumaPremii)} · 5%</span>`;
    h += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
      + `<div>SUMA</div><div></div><div></div><div>${signedPl(t.totalIncome)}${sumaSplit}</div></div>`;
    h += `</div>`;
  } else {
    // T3 (zintegrowane): budynek handlowy PRZESTAŁ warunkować istnienie trasy — stary
    // tekst „Wymagany: budynek handlowy (Targowisko/Port)" wysyłał gracza budować coś,
    // co nie odblokuje mu ani jednej trasy. Warunki niżej to faktyczne warunki
    // `refreshTradeRoutes` po T2b/T3.
    h += `<div class="civ-emp-empty">Brak aktywnych tras handlowych. Wymagane: Umowa Handlowa `
      + `(szlaków) z obcą cywilizacją, brak wojny z nią i łączność między miastami — lądowa, `
      + `albo morska, jeśli lądowej nie ma (morska wymaga Portu po OBU stronach). Budynek `
      + `handlowy nie jest już potrzebny do powstania trasy — odblokowuje wyłącznie premię 5%.</div>`;
  }

  // DYSPOZYCJA 85 (Maciej 2026-07-26): bonus cudów świata "handel_procent" (Petra,
  // Kamień Ha'amonga, Kolos Rodyjski, Brama wszystkich narodów, Pałac Weiyang) —
  // już wliczony w dochód powyżej (CUDA-HANDEL-01), tu tylko pokazany jako czynnik.
  if (t.wonderBonusLadPct > 0 || t.wonderBonusMorzePct > 0) {
    h += `<div class="civ-emp-resp">Bonus cudów świata: `
      + `<b>+${t.wonderBonusLadPct}%</b> ląd`
      + (t.wonderBonusMorzePct !== t.wonderBonusLadPct ? ` · <b>+${t.wonderBonusMorzePct}%</b> morze` : '')
      + ` (już wliczone w dochód tras powyżej)</div>`;
  }

  // DYSPOZYCJA 85: surowce, do których gracz ma dostęp DZIĘKI aktywnej trasie
  // handlowej — zebrane tu (panel Handel = handel międzynarodowy i tylko on),
  // USUNIĘTE z panelu miasta (tam było 🔗/tradeSources per surowiec).
  if (t.resourceGrants.length > 0) {
    h += `<div class="civ-emp-res-lbl">Surowce z wymiany handlowej</div>`;
    const grid2 = '1fr 1fr';
    h += `<div class="civ-emp-mini">${miniHeader(['SUROWIEC', 'PARTNER'], grid2)}`;
    for (const g of t.resourceGrants) {
      const ic = resIconHtml(g.label, 16);
      const nameCell = ic
        ? `<span style="display:inline-flex;align-items:center;gap:6px">`
          + `<span class="civ-emp-mini-h-ic" aria-hidden="true" style="width:14px;height:14px">${ic}</span>`
          + `${esc(g.label)}</span>`
        : esc(g.label);
      h += miniRow([nameCell, esc(g.partnerLabel)], grid2);
    }
    h += `</div>`;
  }

  // T6: ten podpis opisywał stan sprzed T1/T2/T4 — wzór dystansowy był już wtedy odwrócony
  // (im dalej, tym więcej; osobny zasięg dla lądu i morza; morze ×2), a „+5% Podatku z pól"
  // zastąpiła w T4 premia liczona od dochodu KONKRETNEJ trasy i tylko dla tras z budynkiem.
  // Zostawiony bez zmian byłby CZWARTYM, nieprawdziwym opisem tej samej mechaniki obok
  // trzech policzonych już zgodnie (skarbiec, chip HUD, tabela wyżej) —
  // patrz P-HANDEL-SZLAKI-WZOR-DUPLIKAT-Q1.
  // / EN: this caption still described the pre-T1/T2/T4 mechanics; left alone it would be a
  // fourth, untrue description of a number the other three places already agree on.
  h += `<div class="civ-emp-foot">Dochód trasy ma DWA składniki, pokazane osobno w kolumnie DOCHÓD/TURĘ. `
    + `(1) <b>Dystans</b> — im dalej, tym więcej (ląd i morze mają osobne zasięgi, trasa morska ×2); `
    + `kredytowany w pełnej kwocie OBU miastom trasy i wpływa do skarbca wprost, od zawarcia umowy, `
    + `bez żadnego budynku. (2) <b>5% za budynek</b> — 5% dochodu dystansowego TEJ trasy, naliczane `
    + `wyłącznie gdy miasto ma budynek handlowy (Targowisko/Port); dolicza się do ${daninaLabelGenitive(t.daninaLabel)} `
    + `tego miasta (a więc jeszcze przez korupcję i suwaki), nie wprost do skarbca — dlatego nie sumujemy `
    + `obu składników w jedną liczbę. Trasa bez budynku ma to jawnie napisane w swoim wierszu. `
    + `Szczegóły i warunki per miasto — panel miasta → Plony i ${t.daninaLabel.toLowerCase()} → Podział ${daninaLabelGenitive(t.daninaLabel)}.</div>`;
  h += `</div>`;
  return h;
}

function routeCountWord(n: number): string {
  if (n === 1) return 'trasa';
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  if (lastDigit >= 2 && lastDigit <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return 'trasy';
  return 'tras';
}

/**
 * Czy liczebnik bierze formę „mnoga bliska" (2–4, poza 12–14) — wspólna reguła PL dla dwóch
 * odmian poniżej. Istniejące `routeCountWord`/`miastoNiedokarmioneWord` celowo NIE są tu
 * przerabiane (poza zakresem reskinu).
 * EN: whether the numeral takes the Polish "few" form (2–4, excluding 12–14) — shared by the two
 * new word forms below. The existing count-word helpers are deliberately NOT refactored onto this
 * (outside the reskin's scope).
 */
function isPlFewForm(n: number): boolean {
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  return lastDigit >= 2 && lastDigit <= 4 && !(lastTwo >= 12 && lastTwo <= 14);
}

function dealCountWord(n: number): string {
  if (n === 1) return 'umowa';
  return isPlFewForm(n) ? 'umowy' : 'umów';
}

function typCountWord(n: number): string {
  if (n === 1) return 'typ';
  return isPlFewForm(n) ? 'typy' : 'typów';
}

/** Odmiana „tura/tury/tur” po liczebniku, z wyjątkiem 12–14. */
function turaCountWord(n: number): string {
  if (n === 1) return 'tura';
  return isPlFewForm(n) ? 'tury' : 'tur';
}

/**
 * P-SPICHLERZ-ZERO-MYLACE: polska odmiana ma TRZY formy, nie dwie — 1 / 2-4
 * (poza 12-14) / 5+ i 12-14. / EN: Polish plural has THREE forms, not two —
 * 1 / 2-4 (except 12-14) / 5+ and 12-14.
 */
function miastoNiedokarmioneWord(n: number): string {
  if (n === 1) return 'miasto niedokarmione';
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  if (lastDigit >= 2 && lastDigit <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return 'miasta niedokarmione';
  return 'miast niedokarmionych';
}

function scrollToSection(section: string | null | undefined): void {
  if (!section || bodyEl === null) return;
  const target = bodyEl.querySelector(`[data-section="${section}"]`) as HTMLElement | null;
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** U-23A: aktywne uchwały z global.uchwaly lub flagi HUD (fallback bez main.ts). */
function resolveActiveUchwaly(snap: EmpireDetailSnap): EmpireUchwalaRow[] {
  const fromGlobal = (snap.global.uchwaly ?? []).filter(u => u.aktywna);
  if (fromGlobal.length > 0) return fromGlobal;
  if (snap.economy.uchwalaSolAktywna) {
    return [buildUchwalaSolSpichlerzII(true, snap.economy.uchwalaSolSpichlerzIICount)];
  }
  return [];
}

function renderUchwalyHtml(uchwaly: EmpireUchwalaRow[]): string {
  if (uchwaly.length === 0) return '';
  let h = `<div class="civ-emp-uchwaly" data-section="uchwaly">`
    + `<div class="civ-emp-uchwaly-title">UCHWAŁY CYWILIZACYJNE</div>`;
  for (const u of uchwaly) {
    h += `<div class="civ-emp-uchwala">`
      + `<span class="nm">${esc(u.nazwa)}</span><span class="tag">${esc(u.zrodlo)}</span>`
      + `<span class="fx">${esc(u.opis)}</span></div>`;
  }
  h += `</div>`;
  return h;
}

/**
 * P-MOC-PODZIAL-WIDOK (Maciej 2026-08-12): wiąże klik zakładek Całkowita/Gospodarcza/Militarna
 * nad Rankingiem Mocy — ten sam wzorzec co inne wiring-funkcje w tym pliku (queueMicrotask po
 * ustawieniu innerHTML). No-op gdy przyciski nie są w bieżącym bloku (np. widok pojedynczej
 * sekcji spoza „moc" — patrz C-PANEL=B). / EN: wires the Total/Economic/Military tab clicks
 * above the Power Ranking — same pattern as the other wiring functions in this file. No-op
 * when the buttons aren't in the current block (e.g. a single-section view other than "moc").
 */
function wireMocViewButtons(): void {
  if (bodyEl === null) return;
  for (const btn of Array.from(bodyEl.querySelectorAll<HTMLButtonElement>('[data-moc-view]'))) {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mocView as PowerRankingViewMode | undefined;
      if (!mode || mode === mocViewMode) return;
      mocViewMode = mode;
      render();
    });
  }
}

function render(snapshot?: EmpireDetailSnap): void {
  if (root === null || bodyEl === null || getSnap === null) return;
  const snap = snapshot ?? getSnap();
  const g = snap.global;
  const e = snap.economy;
  const k = snap.kultura;
  const p = snap.power;
  const ce = snap.cityEcon;
  const cp = snap.cityPobor;
  const uchwaly = resolveActiveUchwaly(snap);
  const uchwalyHtml = renderUchwalyHtml(uchwaly);

  // — PARAMETRY GLOBALNE (zachowane, reskin) —
  const params = `<div class="civ-emp-sect" data-section="parametry">`
    + `<div class="civ-emp-eyebrow">PARAMETRY GLOBALNE</div><div class="civ-emp-meta">`
    + `<div class="civ-emp-chip"><div class="k">Epoka</div><div class="v gold">${esc(e.epoka)}</div></div>`
    + `<div class="civ-emp-chip"><div class="k">Tura</div><div class="v">${e.tura}</div></div>`
    + `<div class="civ-emp-chip"><div class="k">Moc <span class="civ-emp-mini-h-ic" aria-hidden="true">${brandIconSvg('res-influence', 12)}</span></div><div class="v gold">${e.power}</div></div>`
    + `<div class="civ-emp-chip"><div class="k">Osiedla</div><div class="v">${e.osiedla}/${e.osiedlaMax}</div></div>`
    + `<div class="civ-emp-chip wide"><div class="k">Religia państwowa</div><div class="v">${esc(g.religiaPanstwowa)}</div></div>`
    + `<div class="civ-emp-chip wide"><div class="k">Badania</div><div class="v">${esc(e.badana ?? '—')}</div></div>`
    + `</div>${uchwalyHtml}</div>`;

  // — MOC IMPERIUM —
  let moc = `<div class="civ-emp-sect sep" data-section="moc">`
    + `<div class="civ-emp-eyebrow">${esc(mocLabel().toUpperCase())} IMPERIUM</div>`
    + `<div class="civ-emp-moc-big">${esc(mocWithValue(p.power))}</div>`
    + `<div class="civ-emp-moc-sub">Suma składników: <b>${Math.round(p.powerBase)}</b> pkt (kanon P‑A · bez mnożnika epoki)</div>`
    + `<div class="civ-emp-two">`
    + `<div class="civ-emp-box" data-section="econ-miasta"><div class="k">MIASTA</div>`
    + `<div class="v">${e.osiedla} · ${formatObywateleLabel(e.ludnosc)} · ${esc(p.ludnoscAbsLabel)} abs.</div></div>`
    + `<div class="civ-emp-box" data-section="econ-rekruci"><div class="k">REKRUCI</div>`
    + `<div class="v">${esc(p.rekruciLabel)} / ${esc(p.rekruciMaxLabel)} · ${p.rekrutEkw} werb.</div></div>`
    + `</div>`;
  moc += `<div class="civ-emp-tbl"><div class="civ-emp-tbl-h">`
    + `<div>SKŁADNIK</div><div>ILOŚĆ</div><div>×<br>WSP.</div><div>=<br>PKT</div><div>%</div></div>`;
  for (const c of p.components) {
    moc += `<div class="civ-emp-tbl-r">`
      + `<div><div class="nm">${esc(c.label)}</div><div class="src">${esc(c.formulaNote ?? '—')}</div></div>`
      + `<div class="qty">${formatRawCount(c.rawCount)}</div>`
      + `<div class="wsp">${c.weightPct}</div>`
      + `<div class="pkt">${Math.round(c.points)}</div>`
      + `<div class="pct">${c.sharePct}%</div></div>`;
  }
  moc += `</div>`;
  moc += `<div class="civ-emp-foot">Respekt w dyplomacji = stosunek Twojej Mocy do Mocy rozmówcy (nie to samo co % udziału w tabeli).</div>`;
  if (p.ranking.length > 0) {
    // P-MOC-PODZIAL-WIDOK (Maciej 2026-08-12): przełącznik widoku Rankingu — Całkowita
    // (dzisiejsza suma, domyślna) / Gospodarcza (wszystko OPRÓCZ Armii+Rekrutów) / Militarna
    // (WYŁĄCZNIE Armia+Rekruci). Ranking przelicza się CAŁY wg wybranego trybu (sortPowerRankingForMode)
    // — nie tylko wartość gracza. / EN: Ranking view toggle — Total (today's default sum) /
    // Economic (everything EXCEPT Army+Recruits) / Military (ONLY Army+Recruits). The WHOLE
    // ranking is re-sorted for the chosen mode (sortPowerRankingForMode), not just the player's row.
    const mocViewLabel: Record<PowerRankingViewMode, string> = {
      total: 'Całkowita', economic: 'Gospodarcza', military: 'Militarna',
    };
    moc += `<div class="civ-emp-title" style="margin-top:12px">Ranking ${esc(mocLabel())}</div>`;
    moc += `<div class="civ-emp-mocview">`;
    for (const m of ['total', 'economic', 'military'] as PowerRankingViewMode[]) {
      const cls = m === mocViewMode ? 'civ-emp-mocview-btn active' : 'civ-emp-mocview-btn';
      moc += `<button type="button" class="${cls}" data-moc-view="${m}">${esc(mocViewLabel[m])}</button>`;
    }
    moc += `</div>`;
    const rankingForView = sortPowerRankingForMode(p.ranking, mocViewMode);
    moc += `<div class="civ-emp-rank">`;
    for (const r of rankingForView) {
      const val = Math.round(powerRankingValueForMode(r, mocViewMode));
      if (r.isPlayer) {
        moc += `<div class="you">▸ #${r.rank} ${esc(r.civ)} — ${esc(mocWithValue(val))}</div>`;
      } else {
        moc += `#${r.rank} ${esc(r.civ)} — ${esc(mocWithValue(val))}<br>`;
      }
    }
    moc += `</div>`;
  }
  if (p.absoluteRank) {
    moc += `<div class="civ-emp-foot">Twoja pozycja: <b>${p.absoluteRank.rank}. z ${p.absoluteRank.total}</b> `
      + `cywilizacji (uwzględnia nieodkryte)</div>`;
  }
  if (p.respektExample) {
    const ex = p.respektExample;
    moc += `<div class="civ-emp-resp">Respekt wobec <b>${esc(ex.civ)}</b>: `
      + `${ex.respekt}% (Twoja moc ${ex.playerPower} vs ${ex.theirPower})</div>`;
  }
  moc += `</div>`;

  // — ZASOBY IMPERIUM —
  type EconRow = { id: string; lbl: string; stock: string; rate: number; gold?: boolean; noRate?: boolean };
  const econRows: EconRow[] = [
    { id: 'praca', lbl: 'Praca (pula)', stock: String(e.praca), rate: e.pracaRate },
    { id: 'skarbiec', lbl: 'Skarbiec', stock: String(e.bogactwo), rate: e.bogactwoRate ?? 0 },
    { id: 'nauka', lbl: 'Bank nauki', stock: String(Math.floor(e.nauka)), rate: e.naukaRate ?? 0 },
    { id: 'kultura', lbl: 'Kultura (suma miast)', stock: String(e.kultura), rate: e.kulturaRate ?? 0 },
    { id: 'religia', lbl: 'Wierni religii', stock: String(e.religionStock ?? '—'), rate: e.religionRate ?? 0 },
    { id: 'miasta', lbl: 'Miasta (osiedla imperium)', stock: String(e.osiedla), rate: e.ludnoscRate ?? 0, noRate: true },
    { id: 'rekruci', lbl: 'Rekruci (pula werbu)', stock: e.rekruciLabel ?? String(p.rekruci), rate: 0, gold: true, noRate: true },
  ];
  const detailFor: Record<string, string> = {
    skarbiec: cityEconMiniSkarbiec(ce, e),
    praca: cityEconMiniPraca(ce, e.pracaUpkeep),
    nauka: cityEconMiniNauka(ce),
    // N1 (Evaluator, notatka na 89c16ec1): klucz 'ludnosc' USUNIĘTY — żaden wpis econRows nie ma
    // id 'ludnosc' (patrz tablica econRows wyżej: praca/skarbiec/nauka/kultura/religia/miasta/
    // rekruci), więc detailFor.ludnosc nigdy nie był czytany — tylko wołał cityMiastaMiniDetail()
    // po raz drugi bez potrzeby (double-wiring przez queueMicrotask, patrz N1 w tej funkcji).
    // / EN: 'ludnosc' key REMOVED — no econRows entry has id 'ludnosc', so detailFor.ludnosc was
    // never read — it only called cityMiastaMiniDetail() a needless second time (double-wiring).
    miasta: cityMiastaMiniDetail(ce, cp, snap.food, e),
    rekruci: cityPoborMiniRekruci(cp, p),
  };
  let zasoby = `<div class="civ-emp-sect sep" data-section="ekonomia">`
    + `<div class="civ-emp-eyebrow" style="margin-bottom:8px">ZASOBY IMPERIUM (STAN + PRZYROST)</div>`;
  // C-PANEL=B (Maciej 2026-07-24): klik konkretnego żetonu dochodu (np. Nauka) pokazuje TYLKO
  // jego wiersz, nie cały blok „ZASOBY IMPERIUM" (żeby Nauka nie ciągnęła praca/żywność/skarbiec).
  // activeSection 'econ-nauka' -> tylko wiersz id 'nauka'. 'ekonomia' (ogólny) -> wszystkie.
  const onlyEconId = (activeSection && activeSection.startsWith('econ-')) ? activeSection.slice(5) : null;
  for (const r of econRows) {
    if (onlyEconId && r.id !== onlyEconId) continue;
    const detail = detailFor[r.id];
    const rateCell = r.id === 'skarbiec' ? treasuryDeltaHtml(r.rate) : deltaHtml(r.rate);
    const val = r.noRate
      ? `<b${r.gold ? ' class="gold"' : ''}>${esc(r.stock)}</b>`
      : `<b>${esc(r.stock)}</b> ${rateCell}`;
    zasoby += `<div class="civ-emp-zrow${detail ? '' : ' brd'}" data-section="econ-${r.id}">`
      + `<span class="lbl">${r.lbl}</span><span class="val">${val}</span></div>`;
    if (detail) zasoby += `<div data-section="econ-${r.id}">${detail}</div>`;
  }
  // P-EMPIRE-PANEL-SUWAKI-DUPLIKOWANE-NA-WSZYSTKICH-ZAKLADKACH (Maciej 2026-08-12): każda
  // zakładka pokazuje WYŁĄCZNIE tematycznie powiązany suwak, nie oba naraz na każdej — reguła
  // i pełne uzasadnienie w `econSliderVisibilityForOnlyEconId` (empirePanelSectionMap.ts, plik
  // bez importów UI/DOM, testowalny przez esbuild). C-PANEL=B (filtr wierszy econRows wyżej)
  // zostaje nienaruszony — to tylko dwa wywołania suwaków, poza pętlą.
  // EN: each tab shows ONLY its thematically-linked slider, not both on every tab — rule and
  // full rationale live in `econSliderVisibilityForOnlyEconId` (empirePanelSectionMap.ts, a
  // DOM/UI-import-free file, esbuild-testable). C-PANEL=B (econRows row filter above) stays
  // intact — only these two slider calls, outside the loop, are affected.
  const sliderVis = econSliderVisibilityForOnlyEconId(onlyEconId);
  if (sliderVis.showTaxSplit) zasoby += renderDefaultHandelSplitSection();
  zasoby += `<div class="civ-emp-foot">Klik w górnym pasku zasobów przewija do tabeli per miasto. Duża liczba = stan · zielone = netto.</div></div>`;

  // — SKARBIEC (R-DESIGN-11-ZAKLADEK faza 1, Maciej 2026-08-13) — hero „Netto ±N / turę",
  // własny blok top-level (patrz empirePanelSectionMap.ts). Miasta zostają na dawnym torze
  // `ekonomia` (kolejna faza) — ce/e potrzebne tu tak samo jak w detailFor niżej.
  const skarbiec = renderSkarbiecSection(ce, e);

  // — PRACA / NAUKA / RELIGIA (R-DESIGN-11-ZAKLADEK faza 2, Maciej 2026-08-1x) — własne bloki
  // top-level, wzorem Skarbca (faza 1). `snap.research`/`snap.religion` liczone raz w
  // `buildEmpireDetailSnap()` (main.ts) i przekazane przez snapshot — panel tylko renderuje.
  const praca = renderPracaSection(ce, e);
  const nauka = renderNaukaSection(ce, e, snap.research);
  const religia = renderReligiaSection(snap.religion);

  // — MIASTO / OBYWATELE (R-DESIGN-11-ZAKLADEK faza 3, Klatki 8 i 9) — dwa niezależne bloki
  // top-level w miejsce dawnej wspólnej zakładki `econ-miasta`. `cityMiastaMiniDetail()` wyżej
  // NIE jest usuwana — nadal obsługuje wiersz „Miasta" w pełnym przeglądzie „ZASOBY IMPERIUM"
  // (blok `ekonomia`, gdy activeSection === null), tak samo jak `cityEconMiniSkarbiec()` przeżyła
  // wydzielenie Skarbca w fazie 1. / EN: two independent top-level blocks replacing the shared
  // `econ-miasta` tab; `cityMiastaMiniDetail()` is NOT removed — it still backs the "Miasta" row
  // of the full overview, exactly as `cityEconMiniSkarbiec()` survived the phase-1 Treasury split.
  const miasto = renderMiastoSection(ce, cp, e, snap.trade, snap.resources, snap.producers);
  const obywatele = renderObywateleSection(ce, cp, e, p, k, snap.religion, snap.resources, snap.happiness);

  // — SPICHLERZ (Maciej 2026-07-28) — magazyn centralny żywności, bez wojska.
  const spichlerz = renderSpichlerzCentralnySection(snap.food, e)
    .replace('data-section="spichlerz-centralny"', 'data-section="spichlerz"')
    .replace('class="civ-emp-sect"', 'class="civ-emp-sect sep"');

  // — ARMIA — wojsko + rekruci; żywność tylko skrót zaopatrzenia (reszta w Spichlerzu).
  // R-DESIGN-11-ZAKLADEK (klatka 7 makiety, §8.7 zlecenia): reskin do wzorca sekcji Moc/Skarbiec
  // — hero „N jednostek na mapie" + podpis z pulą rekrutów, pasek zapełnienia puli, tabela
  // rekrutów, wiersze zaopatrzenia, callout `.civ-emp-alert` przy głodzie wojska. Emoji 🍞
  // zamienione na ikonę brandu `res-food` pokazywaną RAZ, przy nagłówku zaopatrzenia (§5
  // handoffu: ikona przy nagłówku, nie powtarzana per wiersz). Liczby i logika bez zmian.
  // / EN: reskin to the Power/Treasury section pattern — hero "N units on the map" + recruit
  // pool subtitle, pool fill bar, recruit table, supply rows, `.civ-emp-alert` callout on army
  // hunger. The 🍞 emoji is replaced by the `res-food` brand icon shown ONCE, at the supply
  // heading (handoff §5: icon at the heading, never repeated per row). Numbers/logic unchanged.
  const kosztWojska = Math.round(e.zywnoscKosztWojska ?? 0);
  const maxZywnPart = e.zywnoscMax != null && e.zywnoscMax > 0 ? ` / ${e.zywnoscMax}` : '';
  const rekrPct = p.rekruciMax > 0 ? Math.round((p.rekruci / p.rekruciMax) * 100) : 0;
  const rekrFill = rekrPct >= 60 ? 'fill' : (rekrPct >= 25 ? 'fill warn' : 'fill low');
  const glodTeraz = !!e.glodWojska;
  const glodZaTur = e.zywnoscKarencjaZaTur != null && e.zywnoscKarencjaZaTur > 0;
  const magazynCls = glodTeraz || glodZaTur ? 'neg' : 'pos';
  // Naprawa N12 (Evaluator, runda 2, patrz komentarz w renderHandelSection) — ikona eyebrow
  // `tb-army` (już używana przez chip toolbara Armii, hud.ts/armyListHud.ts), ten sam wzorzec
  // `.civ-emp-res-hdr-row` co Surowce/Handel.
  // / EN: eyebrow icon `tb-army` (already used by the Army toolbar chip), same
  // `.civ-emp-res-hdr-row` pattern as Surowce/Handel.
  let armia = `<div class="civ-emp-sect sep" data-section="armia">`
    + `<div class="civ-emp-res-hdr-row"><span class="civ-emp-res-hdr-ic" aria-hidden="true">${brandIconSvg('tb-army', 14)}</span>`
    + `<span class="civ-emp-eyebrow">ARMIA</span></div>`
    + `<div class="civ-emp-hero">${formatJednostkiCount(p.unitsOnMap)} na mapie</div>`
    + `<div class="civ-emp-hero-sub">Rekruci <b>${esc(p.rekruciLabel)}</b> / <b>${esc(p.rekruciMaxLabel)}</b>`
    + ` · można werbować <b>${p.rekrutEkw}</b> jedn. (${p.kosztJednostki} rekr./szt.)</div>`
    + `<div class="civ-emp-bar"><div class="${rekrFill}" style="width:${rekrPct}%"></div></div>`;
  // Para boxów z klatki 7 makiety (naprawa N2 Evaluatora na a6ed0553) — reskin przeszedł
  // z paska rekrutów wprost do nagłówka „Rekruci — pula werbu", pomijając `.civ-emp-two`,
  // które Handel i Kultura w tym samym commicie już mają. Obie liczby to dane JUŻ obecne
  // w snapshocie, nic nowego się tu nie liczy:
  //  · KOSZT ZŁOTA  = `economy.bogactwoUtrzymanieJednostek` — DODATNIA wielkość kosztu (to samo
  //    pole i ten sam znak, z którego Skarbiec składa pozycję „koszty", patrz
  //    `renderSkarbiecSection()`), więc minus dokładamy przy druku, jak w cityPanel.ts;
  //  · ZAOPATRZENIE = `kosztWojska` (żywność/turę), policzone już wyżej dla wiersza
  //    „Koszt żywności armii" — tu tylko dublowane do boxa, zgodnie z makietą.
  // Jednostka „/ turę" stoi przy OBU liczbach (makieta miała przy zaopatrzeniu samo
  // „żywności") — wymóg CLAUDE.md §3: każda liczba ma nazwany parametr I jednostkę, a bez
  // „/ turę" liczba czyta się jak stan magazynu, nie koszt na turę.
  // / EN: the mockup's frame-7 box pair, skipped by the reskin. Both numbers already exist in
  // the snapshot — army gold upkeep (a POSITIVE cost magnitude, same field the Treasury sums
  // into "koszty", so the minus is added at print time) and the army food cost computed above.
  // The "/ turę" unit is on BOTH boxes (the mockup had bare "żywności") per CLAUDE.md §3.
  const utrzZloto = Math.round(e.bogactwoUtrzymanieJednostek ?? 0);
  const zlotoTxt = utrzZloto > 0 ? `−${utrzZloto}` : '0';
  const zywTxt = kosztWojska > 0 ? `−${kosztWojska}` : '0';
  const jednostkaSub = (txt: string): string =>
    `<span style="font-size:11px;color:#7d8798;font-weight:600">${txt}</span>`;
  armia += `<div class="civ-emp-two">`
    + `<div class="civ-emp-box"><div class="k">KOSZT ZŁOTA</div>`
    + `<div class="v"${utrzZloto > 0 ? ' style="color:#e07a7a"' : ''}>${zlotoTxt} `
    + `${jednostkaSub('złota / turę')}</div></div>`
    + `<div class="civ-emp-box"><div class="k">ZAOPATRZENIE</div>`
    + `<div class="v">${zywTxt} ${jednostkaSub('żywności / turę')}</div></div>`
    + `</div>`;
  const rekrRow = econRows.find(r => r.id === 'rekruci');
  if (rekrRow) {
    armia += `<div data-section="econ-rekruci">`
      + `<div class="civ-emp-res-lbl">Rekruci — pula werbu</div>`
      + `${cityPoborMiniRekruci(cp, p, { skipHero: true })}</div>`;
  }
  armia += renderArmiaProdukcjaMini(snap.armiaProdukcja);
  armia += renderMassRecruitmentSection(cp, snap.massRecruitment);
  // Naprawa N9 (Evaluator, runda 2): plakietka drukowała `<span class="d neg">−0 / turę</span>`
  // nawet przy ZEROWYM koszcie — czerwony kolor + minus czytają się jak ostrzeżenie/koszt, mimo
  // że koszt zero oznacza „nic nie kosztuje". Konwencja już istnieje w tym pliku: box
  // ZAOPATRZENIE tuż powyżej (`zywTxt`) i `treasuryDeltaHtml()` pokazują 0 NEUTRALNIE (bez
  // koloru, bez minusa) i czerwień/minus WYŁĄCZNIE dla wartości > 0 — ten wiersz teraz robi to
  // samo, ponownie używając `zywTxt`/`kosztWojska` policzonych wyżej zamiast liczyć osobno.
  // / EN: the badge printed `<span class="d neg">−0 / turę</span>` even at ZERO cost — red +
  // minus read like a warning/cost even though zero means "costs nothing". The convention
  // already exists in this file: the ZAOPATRZENIE box right above (`zywTxt`) and
  // `treasuryDeltaHtml()` show 0 NEUTRALLY (no color, no minus) and red/minus ONLY for values > 0
  // — this row now matches, reusing `zywTxt`/`kosztWojska` computed above instead of re-deriving.
  armia += `<div class="civ-emp-res-lbl civ-emp-lbl-ic">Zaopatrzenie wojska`
    + `<span class="civ-emp-mini-h-ic" aria-hidden="true">${brandIconSvg('res-food', 12)}</span></div>`
    + `<div class="civ-emp-zrow brd"><span class="lbl">Koszt żywności armii</span>`
    + `<span class="val"><span class="d ${kosztWojska > 0 ? 'neg' : 'z'}">${zywTxt} / turę</span></span></div>`
    + `<div class="civ-emp-zrow"><span class="lbl">Magazyn państwa</span>`
    + `<span class="val"><span class="d ${magazynCls}">${esc(e.zywnoscLabel)}${maxZywnPart}</span></span></div>`;
  if (glodTeraz) {
    armia += `<div class="civ-emp-alert"><b>Głód wojska</b> — uzupełnij Spichlerz centralny.</div>`;
  } else if (glodZaTur) {
    // Wariant ŻÓŁTY (naprawa N10 Evaluatora na a6ed0553): to zdarzenie NADCHODZĄCE, nie trwające
    // — przed reskinem miało własny, mniej pilny kolor, a reskin spłaszczył oba komunikaty do
    // jednego czerwonego `.civ-emp-alert`. Dwa poziomy pilności wracają przez modyfikator `.warn`.
    // / EN: AMBER variant — this is an UPCOMING event, not one already happening; the reskin had
    // flattened both urgency levels into the single red alert.
    armia += `<div class="civ-emp-alert warn"><b>Głód wojska za ${formatTurCountAcc(e.zywnoscKarencjaZaTur ?? 0)}</b> — magazyn ujemny.</div>`;
  }
  if (uchwaly.length > 0) {
    armia += renderUchwalyHtml(uchwaly);
  }
  armia += `<div class="civ-emp-foot">Pełna bilans żywności imperium — przycisk Spichlerz na lewym pasku. Ludność miast — zakładka Ludność.</div></div>`;

  // — KULTURA IMPERIUM (R-DESIGN-11-ZAKLADEK faza 3 — klatka 10, RESKIN, nic nie usunięte) —
  // Nagłówek przeszedł z `.civ-emp-title` na eyebrow (rejestr decyzji designera 2026-08-14,
  // punkt 2: jedna konwencja nagłówka wspólna dla wszystkich 11 zakładek). Dane, liczby
  // i logika BEZ ZMIAN — te same pola `snap.kultura` co przed reskinem; zmienia się wyłącznie
  // sposób ich pokazania (hero + boxy + pasek + lista progów zamiast trzech linii tekstu).
  // EN: Culture — reskin to frame 10. The header moved from `.civ-emp-title` to the eyebrow
  // convention shared by all 11 tabs (designer decision log 2026-08-14, item 2). Data, numbers
  // and logic are UNCHANGED — same `snap.kultura` fields as before; only their presentation
  // changes (hero + boxes + progress bar + threshold list instead of three text lines).
  //
  // Najsilniejsze miasto = to o największej Kulturze na liście `k.cities`; ten sam punkt
  // odniesienia, do którego silnik liczy `pctToNext` (poprzednia wersja mówiła o nim wprost
  // w tekście „(najsilniejsze miasto)", tylko bez podania nazwy).
  // EN: strongest city = highest Culture in `k.cities` — the same reference point the engine
  // uses for `pctToNext` (the previous copy already said "(strongest city)", just without a name).
  const kultTop = k.cities.reduce<(typeof k.cities)[number] | null>(
    (best, c) => (best === null || c.kultura > best.kultura ? c : best), null);
  // Trzy przypadki, nie dwa (naprawa N8 Evaluatora na a6ed0553): dotąd warunek sprawdzał tylko
  // `rate < 0`, więc ZEROWY przyrost dostawał kolor zielony — a `signedTxt(0)` drukuje „—",
  // co dawało zieloną kreskę czytaną jak wzrost. Zero to brak zmiany, nie sukces → neutralny
  // szary #9aa4b2, ten sam odcień, którego plik używa dla wartości bez wydźwięku.
  // / EN: three cases, not two — a ZERO rate used to render green, and since `signedTxt(0)`
  // prints "—", the result was a green dash reading like growth. Zero is no change, not success.
  const kultRateColor = k.rate < 0 ? '#e07a7a' : (k.rate > 0 ? '#78c95a' : '#9aa4b2');
  // Naprawa N12 (Evaluator, runda 2, patrz komentarz w renderHandelSection) — ikona eyebrow
  // `cp-culture`, ten sam brand-icon co chip „Kultura" panelu miasta (cityPanel.ts), ten sam
  // wzorzec `.civ-emp-res-hdr-row` co Surowce/Handel/Armia.
  // / EN: eyebrow icon `cp-culture`, the same brand icon as the city panel's "Kultura" chip,
  // same `.civ-emp-res-hdr-row` pattern as Surowce/Handel/Armia.
  let kult = `<div class="civ-emp-sect sep" data-section="kultura">`
    + `<div class="civ-emp-res-hdr-row"><span class="civ-emp-res-hdr-ic" aria-hidden="true">${brandIconSvg('cp-culture', 14)}</span>`
    + `<span class="civ-emp-eyebrow">KULTURA IMPERIUM</span></div>`
    + `<div class="civ-emp-hero ${k.rate < 0 ? 'neg' : 'pos'}">${k.total} kultury</div>`
    + `<div class="civ-emp-hero-sub">Przyrost <b style="color:${kultRateColor}">${signedTxt(k.rate)}</b>`
    + ` / turę · ${k.cities.length} ${miastoCountWord(k.cities.length)}</div>`;
  kult += `<div class="civ-emp-two">`
    + `<div class="civ-emp-box"><div class="k">NAJSILNIEJSZE MIASTO</div>`
    + `<div class="v">${kultTop ? esc(kultTop.name) : '—'}</div></div>`
    + `<div class="civ-emp-box"><div class="k">DO PROGU</div>`
    + `<div class="v" style="color:#d9a441">${k.pctToNext != null ? `${k.pctToNext}%` : '—'}</div></div>`
    + `</div>`;
  if (kultTop !== null && k.nextThreshold != null && k.pctToNext != null) {
    const pctBar = Math.max(0, Math.min(100, k.pctToNext));
    const brakuje = Math.max(0, k.nextThreshold - kultTop.kultura);
    kult += `<div style="margin-top:14px">`
      + `<div style="display:flex;align-items:baseline;gap:8px;font-size:12px;color:#9aa4b2;margin-bottom:6px">`
      + `<span style="flex:1;min-width:0">${esc(kultTop.name)} — zasięg granic</span>`
      + `<span><b style="color:#e8ebf0">${kultTop.kultura}</b> / ${k.nextThreshold}</span></div>`
      // Wypełnienie paska jako `<div>`, NIE `<span>`: `.civ-emp-bar .fill` ustawia height:100%
      // bez `display:block`, więc na elemencie inline wysokość jest ignorowana i pasek renderuje
      // się pusty. Blokowy `<div>` to wzorzec działający w tym pliku (Spichlerz, Surowce).
      // EN: bar fill is a `<div>`, NOT a `<span>`: `.civ-emp-bar .fill` sets height:100% without
      // `display:block`, so on an inline element the height is ignored and the bar renders empty.
      // The block-level `<div>` is the pattern that works elsewhere in this file.
      + `<div class="civ-emp-bar" style="margin:0"><div class="fill warn" style="width:${pctBar}%"></div></div>`
      + `<div style="font-size:11px;color:#9aa4b2;margin-top:6px">${brakuje} kultury do rozszerzenia granic</div>`
      + `</div>`;
  }
  if (k.thresholds.length > 0) {
    // Stan progu wyprowadzony WYŁĄCZNIE z `k.nextThreshold` (progi < bieżącego = osiągnięte,
    // równy = bieżący, większe = przyszłe) — bez własnego porównywania z Kulturą miasta, żeby
    // nie powielać reguły progu, którą liczy silnik.
    // EN: threshold state derived SOLELY from `k.nextThreshold` (below = reached, equal =
    // current, above = future) — no separate comparison against city Culture, so the engine's
    // threshold rule is not duplicated here.
    kult += `<div class="civ-emp-res-lbl">Progi zasięgu</div><div class="civ-emp-thr-list">`;
    k.thresholds.forEach((t, i) => {
      let cls = 'civ-emp-thr done';
      let st = 'osiągnięty';
      if (k.nextThreshold != null) {
        if (t === k.nextThreshold) {
          cls = 'civ-emp-thr now';
          st = k.pctToNext != null ? `${k.pctToNext}%` : '—';
        } else if (t > k.nextThreshold) {
          cls = 'civ-emp-thr next';
          st = '—';
        }
      }
      kult += `<div class="${cls}"><span class="lbl">Próg ${i + 1} · ${t} kultury</span>`
        + `<span class="st">${st}</span></div>`;
    });
    kult += `</div>`;
  }
  if (k.cities.length > 0) {
    const grid = '1fr 0.8fr 0.8fr';
    let kultSum = 0;
    kult += `<div class="civ-emp-res-lbl">Miasta</div>`
      + `<div class="civ-emp-mini civ-emp-kult-city-tbl">${miniHeader(['MIASTO', 'KULTURA', 'ZASIĘG'], grid)}`;
    for (const c of k.cities) {
      kultSum += c.kultura;
      const zasieg = `+${c.borderRadius} hex`;
      const zasiegHtml = c === kultTop ? `<span style="color:#d9a441">${zasieg}</span>` : zasieg;
      kult += miniRow([esc(c.name), String(c.kultura), zasiegHtml], grid);
    }
    // Wiersz sumy: sumuje się WYŁĄCZNIE Kultura (pkt). Kolumna ZASIĘG zostaje pusta („—"),
    // bo `borderRadius` to PROMIEŃ granicy w heksach — suma promieni różnych miast nie jest
    // żadną wielkością gry (nie jest to ani powierzchnia terytorium, ani promień imperium),
    // więc wpisanie tam liczby łamałoby zasadę „każda liczba ma nazwany parametr".
    // EN: summary row sums Culture (pts) ONLY. The ZASIĘG column stays empty ("—") because
    // `borderRadius` is a border RADIUS in hexes — summing radii across cities is not a real
    // game quantity (neither territory area nor an empire radius), so putting a number there
    // would break the "every number needs a named parameter" rule.
    kult += `<div class="civ-emp-mini-r civ-emp-mini-summary" style="grid-template-columns:${grid}">`
      + `<div>SUMA</div><div>${kultSum}</div><div>—</div></div>`;
    kult += `</div>`;
  }
  kult += `<div class="civ-emp-resp">${esc(k.happinessNote)}</div>`;
  kult += `<div class="civ-emp-foot">Szczegóły per miasto (źródła, progi) — panel miasta → zakładka Kultura. Przycisk Kultura na toolbarze = zasięg na mapie.</div></div>`;

  // — MAGAZYN PAŃSTWA (surowce, mockup „Magazyn surowców" — Maciej 2026-07-24) —
  const sur = renderSurowceSection(snap.resources, e);

  // — HANDEL (TEMAT 14, Maciej 2026-07-24) — żeton HUD „Handel" obok Skarbca —
  const handel = renderHandelSection(snap.trade);

  // C-PANEL=B: pokaż tylko blok odpowiadający klikniętemu żetonowi (albo cały panel, gdy 'all').
  const block = blockForSection(activeSection);
  let body = '';
  if (block === 'all' || block === 'parametry') body += params;
  if (block === 'all' || block === 'moc') body += moc;
  if (block === 'all' || block === 'ekonomia') body += zasoby;
  if (block === 'skarbiec') body += skarbiec;
  if (block === 'praca') body += praca;
  if (block === 'nauka') body += nauka;
  if (block === 'religia') body += religia;
  if (block === 'miasto') body += miasto;
  if (block === 'obywatele') body += obywatele;
  if (block === 'spichlerz') body += spichlerz;
  if (block === 'armia') body += armia;
  if (block === 'all' || block === 'kultura') body += kult;
  if (block === 'all' || block === 'surowce') body += sur;
  if (block === 'all' || block === 'handel') body += handel;
  // P-MOC-BALANS-WAGI/scroll (Maciej, zgłoszenie Evaluatora): innerHTML podmienia CAŁĄ treść
  // .civ-emp-body, co samo z siebie zeruje scrollTop — zapamiętujemy pozycję PRZED podmianą i
  // przywracamy PO niej, żeby np. klik zakładki Rankingu Mocy (wireMocViewButtons) czy filtr
  // kolumn (wireMiastaColFilter) nie przewijał panelu z powrotem na sam początek. / EN: innerHTML
  // replaces the ENTIRE .civ-emp-body content, which by itself zeroes scrollTop — we save the
  // position BEFORE the swap and restore it AFTER, so e.g. clicking a Power Ranking view tab
  // (wireMocViewButtons) or a column filter (wireMiastaColFilter) doesn't scroll the panel back
  // to the very top.
  const prevScrollTop = bodyEl.scrollTop;
  bodyEl.innerHTML = body;
  mountMassRecruitmentControls(bodyEl, snap);
  wireMocViewButtons();
  // N1 (Evaluator, notatka na 89c16ec1): JEDNO wywołanie na render() (przeniesione z wnętrza
  // cityMiastaMiniDetail — patrz komentarz tam) — filtr kolumn tabeli Miasta istnieje w DOM
  // tylko gdy blok 'ekonomia'/'all' jest w body; wireMiastaColFilter() jest null-safe
  // (getElementById zwraca null poza tym blokiem, funkcja wtedy po prostu wraca).
  // / EN: SINGLE call per render() (moved out of cityMiastaMiniDetail) — the Miasta column
  // filter only exists in the DOM when the 'ekonomia'/'all' block is in body;
  // wireMiastaColFilter() is null-safe (getElementById returns null otherwise, function
  // returns early).
  queueMicrotask(wireMiastaColFilter);
  // R-DESIGN-11-ZAKLADEK faza 3: przełącznik zakresu i checkboxy surowców zakładki Miasto.
  // Oba null-safe (querySelectorAll zwraca pustą listę poza blokiem `miasto`), więc wołane
  // bezwarunkowo raz na render — jak wireMocViewButtons wyżej. SYNCHRONICZNIE, nie przez
  // queueMicrotask: `bodyEl.innerHTML` jest już podmienione linijkę wyżej, więc węzły istnieją,
  // a odroczenie tworzyłoby okno, w którym kontrolka jest widoczna, ale jeszcze nie reaguje na
  // klik (realnie złapane przy weryfikacji w headless Chromium). Podwójne podpięcie nie grozi —
  // w przeciwieństwie do `wireMiastaColFilter` (nota N1) te funkcje są wołane raz na render.
  // EN: wired SYNCHRONOUSLY, not via queueMicrotask — innerHTML is already swapped one line
  // above, so the nodes exist; deferring would leave a window where the control is visible but
  // does not yet respond to clicks (caught for real during headless-Chromium verification).
  // No double-wiring risk: unlike `wireMiastaColFilter` (note N1) these run once per render.
  wireMiastoScopeButtons();
  wireMiastoResFilter();
  wireProducerToggles();

  // Scroll do podsekcji ma sens tylko w pełnym widoku; przy pojedynczym bloku i tak widać całość.
  const scrollTarget = block === 'all' ? pendingScrollSection : null;
  pendingScrollSection = null;
  if (scrollTarget) {
    requestAnimationFrame(() => scrollToSection(scrollTarget));
  } else if (resetScrollOnNextRender) {
    // RUNDA 2: nowe otwarcie / zmiana bloku (flaga ustawiona w showEmpireDetailPanel) —
    // pokaż nową treść OD GÓRY, nie scrollTop z poprzedniego, innego widoku.
    // EN: fresh open / block change (flag set in showEmpireDetailPanel) — show the new
    // content from the TOP, not the scrollTop left over from the previous, different view.
    resetScrollOnNextRender = false;
    bodyEl.scrollTop = 0;
  } else {
    bodyEl.scrollTop = prevScrollTop;
  }
}

let backdrop: HTMLDivElement | null = null;

function ensureDom(): void {
  ensureStyles();
  if (backdrop === null) {
    backdrop = document.createElement('div');
    backdrop.className = 'civ-emp-backdrop';
    backdrop.addEventListener('click', () => hideEmpireDetailPanel());
    document.body.appendChild(backdrop);
  }
  if (root === null) {
    root = document.createElement('div');
    root.className = 'civ-emp-panel';
    root.innerHTML = '<div class="civ-emp-hdr">'
      + '<div class="civ-emp-hdr-ic" data-civ-em></div>'
      + '<div class="civ-emp-hdr-tx"><div class="civ-emp-civ-name" data-civ-name></div>'
      + '<div class="civ-emp-civ-sub" data-civ-sub></div></div>'
      + `<button type="button" class="civ-emp-close" data-close aria-label="Zamknij">${brandIconSvg('ui-close', 16)}</button>`
      + '</div><div class="civ-emp-body"></div>';
    bodyEl = root.querySelector('.civ-emp-body') as HTMLDivElement;
    root.querySelector('[data-close]')?.addEventListener('click', () => hideEmpireDetailPanel());
    document.body.appendChild(root);
  }
}

function renderHeader(snapshot?: EmpireDetailSnap): void {
  if (root === null || getSnap === null) return;
  const g = (snapshot ?? getSnap()).global;
  const em = root.querySelector('[data-civ-em]');
  const nm = root.querySelector('[data-civ-name]') as HTMLElement | null;
  const sub = root.querySelector('[data-civ-sub]');
  const brandLine = formatCivBrandLine(g.styl, g.jednostkaSpec);
  // Portret władcy zamiast gołego emoji cywilizacji (P-PANEL-IMPERIUM-PORTRET-WLADCA,
  // Maciej 2026-08-14) — jeden wspólny nagłówek `.civ-emp-hdr` dla WSZYSTKICH 11 zakładek
  // panelu (zakładki to tylko zawartość `.civ-emp-body`, ten sam `[data-civ-em]` renderowany
  // raz tutaj), więc jedna naprawa działa naraz na wszystkich. Fallback do `civEmoji` gdy
  // brak pliku portretu (civPortraitUrl null) — patrz JSDoc EmpireGlobalParams. / EN: ruler
  // portrait instead of a bare civ emoji — one shared `.civ-emp-hdr` header for ALL 11 panel
  // tabs (tabs are only `.civ-emp-body` content, this same `[data-civ-em]` node is rendered
  // once here), so a single fix covers all of them at once. Falls back to `civEmoji` when no
  // portrait file exists (civPortraitUrl null) — see EmpireGlobalParams JSDoc.
  if (em) {
    if (g.civPortraitUrl) {
      em.textContent = '';
      const img = document.createElement('img');
      img.className = 'civ-emp-hdr-portrait';
      img.alt = '';
      img.src = g.civPortraitUrl;
      em.appendChild(img);
    } else {
      em.textContent = g.civEmoji;
    }
  }
  if (nm) {
    nm.textContent = g.civName;
    if (brandLine) {
      nm.setAttribute('title', brandLine);
      nm.classList.add('has-brand-tip');
    } else {
      nm.removeAttribute('title');
      nm.classList.remove('has-brand-tip');
    }
  }
  if (sub) sub.textContent = '';
}

/** Montuje panel; getSnap wywoływany przy każdym renderze. */
export function mountEmpireDetailPanel(snapFn: () => EmpireDetailSnap): void {
  getSnap = snapFn;
  ensureDom();
}

/** section: np. parametry, moc, ekonomia, econ-skarbiec, econ-praca, econ-ludnosc, kultura, surowce */
export function showEmpireDetailPanel(section?: string): void {
  ensureDom();
  const newSection = section ?? null;
  // RUNDA 2 scroll-reset: reset scrolla do góry gdy to NIE zwykły re-render tego samego,
  // już otwartego bloku — czyli gdy panel był zamknięty (świeże otwarcie, np. ponowne
  // kliknięcie po zamknięciu) LUB gdy sekcja faktycznie się zmienia (klik INNEGO żetonu
  // HUD, w tym zmiana wiersza w obrębie bloku „ekonomia", np. econ-skarbiec -> econ-praca).
  // Porównanie robimy PRZED nadpisaniem `activeSection` niżej. Przełącznik trybu widoku
  // Rankingu Mocy (wireMocViewButtons) NIE przechodzi przez tę funkcję — woła render()
  // bezpośrednio, więc ta flaga tam nigdy nie jest ustawiana (scroll zachowany, zgodnie
  // z rundą 1). / EN: reset scroll to top when this is NOT an ordinary re-render of the
  // same, already-open block — i.e. the panel was closed (fresh open, e.g. re-clicking
  // after closing) OR the section actually changes (a DIFFERENT HUD chip, including a row
  // change within the "ekonomia" block, e.g. econ-skarbiec -> econ-praca). Compared BEFORE
  // `activeSection` is overwritten below. The Power Ranking view toggle (wireMocViewButtons)
  // does NOT go through this function — it calls render() directly, so this flag is never
  // set there (scroll preserved, per round 1).
  if (!open || newSection !== activeSection) {
    resetScrollOnNextRender = true;
  }
  pendingScrollSection = newSection;
  activeSection = newSection;   // C-PANEL=B: zapamiętaj wybrany blok (pełny panel gdy brak)
  open = true;
  const snap = getSnap?.();
  renderHeader(snap);
  render(snap);
  root!.classList.add('open');
  backdrop!.classList.add('open');
  // R-ESC-PELNY-EKRAN-Q1=A / P-MENU-ESCAPE-NIEPELNOEKRANOWE (Maciej 2026-08-14): panel imperium
  // nie był dotąd wpięty w stos overlayów — Escape ani nie zamykał panelu, ani nie był
  // blokowany przez Keyboard Lock, więc przebijał wprost do przeglądarki i wychodził
  // z pełnego ekranu. idempotentne wobec ponownych wywołań przy zmianie zakładki (ten sam id
  // trafia na wierzch stosu). / EN: the empire panel wasn't wired into the overlay stack —
  // Escape neither closed the panel nor was blocked by Keyboard Lock, so it fell straight
  // through to the browser and exited fullscreen. Idempotent across repeated calls when
  // switching tabs (same id just moves to the top of the stack).
  pushOverlay('empire-detail-panel', hideEmpireDetailPanel);
}

export function hideEmpireDetailPanel(): void {
  popOverlay('empire-detail-panel');
  // R-WEB-UI-RECRUIT-PANEL-COUNTERS-RESET-ON-CLOSE-Q1: każda ścieżka zamknięcia (Zamknij, Esc, tło) zeruje szkice,
  // ale TYLKO gdy panel był faktycznie otwarty (dismissToolbarSidePanels/closeAll wołają to bezwarunkowo).
  if (open) {
    clearArmyRecruitDraftsOnPanelClose();
    resetEmpireRecruitDrafts(); // R-WEB-UI-RECRUIT-PANEL-COUNTERS-RESET-ON-CLOSE-Q1: zamknięcie panelu armii = zera
  }
  open = false;
  pendingScrollSection = null;
  root?.classList.remove('open');
  backdrop?.classList.remove('open');
}

export function toggleEmpireDetailPanel(section?: string): void {
  if (open) hideEmpireDetailPanel();
  else showEmpireDetailPanel(section);
}

type EmpireRecruitQuantityFocus =
  | { kind: 'army'; cityId: string; unitId: string }
  | { kind: 'basket'; unitId: string };

function captureEmpireRecruitQuantityFocus(): EmpireRecruitQuantityFocus | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLInputElement) || !root?.contains(active)) return null;
  if (active.matches('[data-erp="qty"]')) {
    const unitId = active.closest<HTMLElement>('[data-unit]')?.dataset.unit;
    return unitId ? { kind: 'basket', unitId } : null;
  }
  if (active.matches('.unit-recruit-quantity-input')) {
    const row = active.closest<HTMLElement>('[data-army-recruit-city][data-army-recruit-unit]');
    const cityId = row?.dataset.armyRecruitCity;
    const unitId = row?.dataset.armyRecruitUnit;
    return cityId && unitId ? { kind: 'army', cityId, unitId } : null;
  }
  return null;
}

function restoreEmpireRecruitQuantityFocus(target: EmpireRecruitQuantityFocus | null): void {
  if (!target || !root) return;
  const candidates = target.kind === 'basket'
    ? Array.from(root.querySelectorAll<HTMLInputElement>('[data-erp="qty"]'))
    : Array.from(root.querySelectorAll<HTMLInputElement>('.unit-recruit-quantity-input'));
  const input = candidates.find(candidate => {
    if (target.kind === 'basket') {
      return candidate.closest<HTMLElement>('[data-unit]')?.dataset.unit === target.unitId;
    }
    const row = candidate.closest<HTMLElement>('[data-army-recruit-city][data-army-recruit-unit]');
    return row?.dataset.armyRecruitCity === target.cityId && row.dataset.armyRecruitUnit === target.unitId;
  });
  input?.focus({ preventScroll: true });
}

export function refreshEmpireDetailPanel(): void {
  if (open) {
    const focusedQuantity = captureEmpireRecruitQuantityFocus();
    const snap = getSnap?.();
    renderHeader(snap);
    render(snap);
    restoreEmpireRecruitQuantityFocus(focusedQuantity);
  }
}

export function isEmpireDetailPanelOpen(): boolean {
  return open;
}
