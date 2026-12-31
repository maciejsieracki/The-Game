/**
 * entityCards/buildingAdapter.ts — `BuildingDef` (`buildings.json`) → `EntityCardData`
 * (T5 MIGRACJA-KARTA-BUDYNKU-PANEL-MIASTA; kolejność sekcji przebudowana w
 * P-KARTA-PRZEBUDOWA-UKLAD-Q1 wg zaakceptowanego układu z `00-dispatch.md`).
 *
 * Kolejność `sections`: Wymagania (technologia/budynek-wymóg/dodatkowe warunki) → Opis
 * (proza, dziś zawsze pusta — brak danych) → [Rys historyczny, wstawiany przez
 * `renderer.ts::renderEntityCard` na stałym indeksie 2] → Top 3 (dziś zawsze pusty) →
 * Charakterystyka (BEZ poziomu — poziom w `headerChips`) → Efekty → Koszt budowy →
 * Koszt utrzymania → Poziomy. `headerChips` niesie Epokę/Poziom w nagłówku karty.
 *
 * ŚWIADOMIE NIE tutaj (host — `cityPanel.ts::buildBuildingDetailCard` — dopełnia po
 * `renderEntityCard()`, dokładnie wzorem T3/T4 „adapter = treść niezależna od
 * wywołania, wywołujący dopełnia resztę"):
 * - sekcja „Technologie" — dziś budowana przez WSPÓLNĄ `appendTechDetailBlock()`
 *   (współdzieloną też z kartą jednostki mapy/rekrutacji), którą plan architektury
 *   (`05-architektura-plan.md` §3 krok 2) explicite każe zostawić nietkniętą do T10 —
 *   duplikowanie tej logiki tutaj byłoby ryzykiem cichego rozjazdu treści;
 * - sekcja „Uwagi" (`playerFacingNote(def.uwagi)`) — ta sama funkcja co dla technologii/
 *   jednostek, zero powodu duplikować.
 * Adapter jest mimo to SAMOWYSTARCZALNY dla wszystkiego, co da się policzyć z samego
 * `BuildingDef` + czystych funkcji z `game/*` (żadnego I/O, żadnych ciężkich obliczeń —
 * wymóg wydajności hover z dispatchu T5) — czyta `buildings.json` bezpośrednio (jak
 * `registry.ts`/`unitAdapter.ts`) dla `cumulativeMnoznikForBuildingId`, która potrzebuje
 * PEŁNEJ listy budynków (łańcuch `upgradeFrom`).
 *
 * Stan zależny od miasta/gracza, którego adapter NIE MOŻE wyliczyć sam (bo zależy od
 * `cfg.getEpoch`/`cfg.getUnlockedTechs`/`cfg.getBuildingCostPace`/`cfg.getDifficulty` —
 * globalnej, wstrzykiwanej konfiguracji `cityPanel.ts`, prywatnej dla tego modułu, nie
 * części `BuildingDef`) — host wylicza RAZ i przekazuje przez `ctx.city` jako
 * `BuildingCardCityState` (patrz niżej). Brak `ctx.city` = tryb podglądu bez miasta
 * (L1, domyślne pace/difficulty) — dokładnie zachowanie dzisiejszego opcjonalnego
 * parametru `city?: City` w `buildBuildingDetailCard`.
 */
// P5.4: reguły karty budynku (pin `:38-49`: `game/production`, `building-cost-tempo`, `difficulty-cost`,
// `economy-upkeep`, `economy`, `building-stock-cost`, `unit-building-bonuses`, `building-upgrades`) →
// `BuildingCardRulesDto` z silnika (`controller/entityCardRules.ts`, P5-0 §6.11, ROZSZ. Z4-1); dane
// statyczne z `StaticCatalogDto` (D-UI-4). Kształt `BuildingDef` = podzbiór pól czytanych niżej.
import type { BuildingDefDto, BuildingCardRulesDto, BuildingCardStateDto, CivBonusLiteDto } from '../../viewmodel/types';
import { staticCatalog } from '../../controller/staticCatalog';
import { buildingCardRules } from '../../controller/entityCardRules';
import { buildingIconSvg } from '../icons/brandAssets';

type YieldKey = 'praca' | 'pieniadz' | 'zywnosc' | 'nauka' | 'kultura' | 'zadowolenie' | 'obrona';
type BuildingDef = BuildingDefDto & {
  nazwa: string;
  epokaWejscia: number;
  maksPoziom: number;
  wielokrotny?: boolean;
  techUnlock?: string | null;
  wymagania?: string | null;
  baza: Partial<Record<YieldKey, number>>;
  przyrost: Partial<Record<YieldKey, number>>;
  przyrostKosztu?: number;
  przyrostUtrzymania?: number;
  nazwyPoziomow: string[];
};
type BuildingCostPace = string;
type GameDifficulty = string;
import { resolveTechnologyRow, technologyIdFromName } from './registry';
import type { EntityCardAdapter, EntityCardRow, EntityCardSection } from './types';
import { t as tx } from '../../i18n'; // i18n-overlay
import { valueLabel } from '../i18nValues'; // i18n-overlay
import { stockResourceText } from '../cityPanel/k04-stock';

const ALL_BUILDINGS = staticCatalog().buildings as unknown as BuildingDef[];

/** Stan zależny od miasta/gracza (patrz nagłówek pliku) — kształt oczekiwany w
 * `ctx.city` (pole `unknown` w kontrakcie ogólnym, per adapter — wzorem
 * `unitInfoCard.ts` nadpisującego `medallion`/`sections` po zbudowaniu danych). */
export interface BuildingCardCityState extends BuildingCardStateDto {
  /** `true` gdy wołający ma realne miasto (wpływa na tekst wiersza „Poziom w tym
   * mieście" — realne L$n vs. podgląd „L1 (podgląd; ...)"). */
  hasCity: boolean;
  /** `buildingUiDisplayLevel(def, city)` policzone przez hosta. */
  displayLevel: number;
  /** `cfg.getBuildingCostPace?.() ?? 'niski'` policzone przez hosta. */
  buildCostPace: BuildingCostPace;
  /** `cfg.getDifficulty?.() ?? 'normal'` policzone przez hosta. */
  difficulty: GameDifficulty;
  /** Owner of the city used to resolve price effects. */
  ownerId: number;
  /** REPIN UI-2-D (main `86d510c66` `:70`): web `readonly CivBonusLite[]` (`game/production`) → `CivBonusLiteDto[]`;
   * Rust podaje je do `buildingWorkCost` (`BuildingCardRulesDto.workCost`, main `:279`). */
  civBonusy?: readonly unknown[]; // integracja UI-2-D×G: blok K05B (cityPanel/k05b-karty.ts:369) podaje `readonly unknown[]` (`cfg.getCivBonusy`); typ CivBonusLiteDto nieużywany tu poza kontraktem DTO
}

const EPOCH_LABEL: Record<number, string> = { 1: 'Kamień', 2: 'Brąz', 3: 'Żelazo' };

function epochLabelNum(n: number): string {
  return valueLabel(EPOCH_LABEL[n]) ?? `${tx('bar-epoka')} ${n}`;
}

function text(value: unknown): string {
  return value == null ? '' : String(value).trim();
}

function isEmptyDataVal(v: unknown): boolean {
  return v == null || v === '' || v === '—' || v === '-';
}

/** `historia` (lowercase, konwencja `buildings.json` — zgodna z istniejącym
 * `uwagi`/`wymagania`) — pole NIE jest jeszcze zadeklarowane w `BuildingDef`
 * (dodadzą je dopiero batche treści, T-KARTY-HISTORIA-INFRA-Q1 to wyłącznie
 * infrastruktura), więc czytamy je bezpiecznie spoza typowanego kształtu, wzorem
 * `unitAdapter.ts::extra()`. Zwraca `undefined` (nie pusty string) gdy pole brakuje
 * lub jest puste — `types.ts`/`renderer.ts` traktują to jako „sekcja nie istnieje". */
function historicalNoteOf(building: BuildingDef): string | undefined {
  const v = (building as unknown as Record<string, unknown>).historia;
  const t = text(v);
  return t !== '' ? t : undefined;
}

/** `opis`/`top3` (P-KARTA-PRZEBUDOWA-UKLAD-Q1) — pola NIE istnieją jeszcze w `BuildingDef`
 * (batche treści dopiszą je osobno, ten temat jest wyłącznie strukturalny — patrz
 * `00-dispatch.md` GOAL). Czytamy bezpiecznie spoza typowanego kształtu, wzorem
 * `historicalNoteOf` wyżej. Zwraca `undefined`/`[]` gdy dane brakują — sekcja renderuje
 * się wtedy pusta (renderer pomija puste sekcje), zero wymyślonej treści. */
function descriptionOf(building: BuildingDef): string | undefined {
  const t = text((building as unknown as Record<string, unknown>).opis);
  return t !== '' ? t : undefined;
}

interface Top3Entry { tytul?: unknown; tekst?: unknown }

function top3Of(building: BuildingDef): EntityCardRow[] {
  const raw = (building as unknown as Record<string, unknown>).top3;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === 'string') return { label: text(item), value: '' };
      const o = (item ?? {}) as Top3Entry;
      return { label: text(o.tytul), value: text(o.tekst) };
    })
    .filter((r) => r.label !== '' || r.value !== '');
}

const YIELD_BRAND: { key: keyof BuildingDef['baza']; label: string }[] = [
  { key: 'praca', get label() { return tx('bar-praca'); } },
  { key: 'pieniadz', get label() { return tx('bar-pieniadz'); } },
  { key: 'zywnosc', get label() { return tx('bar-zywnosc'); } },
  { key: 'nauka', get label() { return tx('bar-nauka'); } },
  { key: 'kultura', get label() { return tx('bar-kultura'); } },
  { key: 'zadowolenie', get label() { return tx('bar-zadowolenie'); } },
  { key: 'obrona', get label() { return tx('bar-obrona'); } },
];

/** 1:1 z `cityPanel.ts::formatBuildingYieldDetailValue` — bez wtrąconej ikony HTML
 * (kontrakt `EntityCardRow.value` to zwykły tekst, `.textContent`, nie `.innerHTML` —
 * świadoma, udokumentowana delta: treść identyczna, brak inline-ikonki przy liczbie). */
function formatYieldDetailValue(baza: number, przyrost: number, level: number, effect: number): string {
  if (effect === 0 && baza === 0 && przyrost === 0) return '—';
  const sign = effect >= 0 ? '+' : '';
  const main = `${sign}${effect} ${tx('bar-pkt-ture')}`;
  if (przyrost !== 0 && level > 1) {
    return `${main} ${tx('bar-poziom-level-baza-baza', { level: String(level), baza: String(baza), przyrost: String(przyrost), level2: String(level - 1) })}`;
  }
  return main;
}

/** Card value shown when the engine gave no rules for the state (no cache entry). It is not a number. */
const UNKNOWN_VALUE = '—';

/** Happiness row from the engine value (`zadowolenieAtDisplayLevel`); web 07d2fbd72 `formatHappinessDetailValue`
 * renders `+eff` with a per-turn unit (the flat bonus and the happiness breakdown are not in the DTO, so the row carries only the value). */
function formatHappinessDetailValue(effect: number): string {
  return `${effect >= 0 ? '+' : ''}${effect} ${tx('bar-pkt-ture')}`;
}

/** Happiness scale from the engine; `null` when the value does not change between levels (web `formatHappinessScaleRow`). */
function formatHappinessScaleRow(scale: readonly number[]): string | null {
  if (scale.length === 0 || scale.every((v) => v === scale[0])) return null;
  return scale.map((v, i) => `L${i + 1}: ${v >= 0 ? '+' : ''}${v}`).join(' · ');
}

/** 1:1 z `cityPanel.ts::formatBuildingYieldScaleRow`. */
function formatYieldScaleRow(def: BuildingDef, baza: number, przyrost: number, scale: readonly number[]): string | null {
  if (przyrost === 0 || def.maksPoziom <= 1) return null;
  const parts: string[] = [];
  for (let l = 1; l <= def.maksPoziom; l++) {
    const v = scale[l - 1] ?? 0;
    parts.push(`L${l}: ${v >= 0 ? '+' : ''}${v}`);
  }
  return parts.join(' · ');
}

/** 1:1 z `cityPanel.ts::formatBuildingUpkeepGridValue`, bez ikon inline (patrz wyżej). */
function formatUpkeepValue(gold: number, resources: Readonly<Record<string, number>>, stockResourceLabel: (k: string) => string): string {
  if (gold === 0 && Object.keys(resources).length === 0) return tx('bar-utrzymanie-zero');
  const parts: string[] = [];
  if (gold > 0) parts.push(`${gold} ${tx('bar-pieniadza')}`);
  const resKeys = Object.keys(resources);
  if (resKeys.length > 0) {
    parts.push(resKeys.map((k) => `−${resources[k]} ${stockResourceLabel(k)}/t`).join(' · '));
  }
  return parts.join(' + ');
}

const DEFAULT_CITY_STATE: BuildingCardCityState = {
  hasCity: false,
  displayLevel: 1,
  buildCostPace: 'niski',
  difficulty: 'normal',
  ownerId: 0,
};

export const buildingAdapter: EntityCardAdapter<BuildingDefDto> = (buildingRow, ctx) => {
  const building = buildingRow as BuildingDef;
  const cityState = (ctx.city as BuildingCardCityState | undefined) ?? DEFAULT_CITY_STATE;
  const displayLevel = cityState.displayLevel;
  // P5.4: card values come from the engine for this city/owner state (prefetched in cityPanelMount).
  // `null` = the engine gave no value for this state: the card shows `UNKNOWN_VALUE`, never a stand-in number.
  const rules: BuildingCardRulesDto | null = buildingCardRules(building.id, cityState);
  const stockResourceLabel = (k: string): string => stockResourceText(k, rules?.resourceLabels ?? {});

  // ============================================================================================
  // P-KARTA-PRZEBUDOWA-UKLAD-Q1 — układ zaakceptowany przez właściciela 2026-09-08 (patrz
  // `00-dispatch.md`): Nagłówek → Wymagania → Opis → [Rys historyczny, wspólny punkt
  // pozycjonowania w renderer.ts] → Top 3 → Charakterystyka → Efekty → Koszt budowy →
  // Koszt utrzymania → Poziomy → Więcej informacji. Sekcje „Opis"/„Wymagania" MUSZĄ zostać
  // pierwsze dwie w tablicy `sections` (indeksy 0/1) — `renderEntityCard` wstawia Rys
  // historyczny na STAŁYM indeksie 2 tej listy, jednolicie dla wszystkich 5 kinds (patrz
  // komentarz tam); przesunięcie tych dwóch sekcji zepsułoby pozycję Rysu historycznego
  // bez żadnego błędu kompilatora.
  // ============================================================================================

  // --- 2. WYMAGANIA — skonsolidowane: technologia + budynek-wymóg + dodatkowe warunki.
  // ŚWIADOMY BRAK wiersza „surowce wymagane do odblokowania" (ZNANY BLOKER (a) z dispatchu):
  // `buildings.json` nie ma takiego pola — jedyne surowce to JEDNORAZOWY koszt budowy, który
  // zostaje w sekcji Koszty (pkt 8), nie tutaj. ----------------------------------------------
  const reqRows: EntityCardRow[] = [];
  const techName = text(building.techUnlock);
  if (techName !== '' && !isEmptyDataVal(techName)) {
    const techSlug = technologyIdFromName(techName);
    const row: EntityCardRow = { label: tx('bar-wymagana-technologia'), value: techName };
    if (techSlug != null && resolveTechnologyRow(techSlug) != null) {
      row.linkTo = { kind: 'technology', id: techSlug };
    }
    reqRows.push(row);
  }
  const upgradeFromId = text((building as unknown as Record<string, unknown>).upgradeFrom);
  if (upgradeFromId !== '' && !isEmptyDataVal(upgradeFromId)) {
    const prev = ALL_BUILDINGS.find((b) => b.id === upgradeFromId);
    const upgradeRow: EntityCardRow = { label: tx('bar-wymagany-budynek'), value: prev ? prev.nazwa : upgradeFromId };
    if (prev) upgradeRow.linkTo = { kind: 'building', id: prev.id };
    reqRows.push(upgradeRow);
  }
  if (building.wymagania && !isEmptyDataVal(building.wymagania)) {
    reqRows.push({ label: tx('bar-dodatkowe-warunki'), value: text(building.wymagania) });
  }
  if (reqRows.length === 0) reqRows.push({ label: tx('bar-wymagania'), value: tx('bar-brak-dostepny-od-startu') });
  const requirementsSection: EntityCardSection = { key: 'requirements', title: tx('bar-wymagania'), rows: reqRows };

  // --- 3. OPIS — proza (1-2 zdania), slot ZAWSZE obecny na indeksie 1 (patrz komentarz nad
  // adapterem) nawet gdy dane jeszcze nie istnieją (`rows:[]` — renderer pomija pustą sekcję
  // przy budowie DOM, ale pozycja w tablicy zostaje zarezerwowana dla wspólnego punktu
  // wstawiania Rysu historycznego w rendererze). Zakaz wymyślania treści (dispatch) — dopóki
  // `opis` nie istnieje w danych, ta sekcja jest zawsze niewidoczna. -------------------------
  const opis = descriptionOf(building);
  const descriptionSection: EntityCardSection = {
    key: 'description', title: tx('bar-opis'),
    rows: opis ? [{ label: '', value: opis }] : [],
    layout: 'prose',
  };

  const sections: EntityCardSection[] = [requirementsSection, descriptionSection];

  // --- 5. TOP 3 — jeśli dane istnieją (dziś: 0/42, batch przyszłej fali) ---------------------
  const top3 = top3Of(building);
  if (top3.length > 0) sections.push({ key: 'top3', title: tx('bar-top-3'), rows: top3, layout: 'top3' });

  // --- 6. CHARAKTERYSTYKA — BEZ poziomu (poziom przeniesiony do nagłówka, patrz `headerChips`
  // w `return` niżej) -------------------------------------------------------------------------
  const charRows: EntityCardRow[] = [
    { label: tx('bar-kategoria'), value: text(building.kategoria) },
    { label: tx('bar-epoka-wejscia'), value: epochLabelNum(building.epokaWejscia) },
    { label: tx('bar-typ'), value: building.wielokrotny ? tx('bar-wielokrotny') : tx('bar-unikalny-w-miescie') },
  ].filter((r) => hasVal(r.value));
  sections.push({ key: 'characteristics', title: tx('bar-charakterystyka'), rows: charRows });

  // --- 7. EFEKTY/PLONY — 1:1 z dawną sekcją „Plony i efekty" ---------------------------------
  const yieldRows: EntityCardRow[] = [];
  if (rules === null) {
    yieldRows.push({ label: tx('bar-efekty'), value: UNKNOWN_VALUE });
  } else {
    for (const y of YIELD_BRAND) {
      if (y.key === 'zadowolenie') {
        // Happiness from the engine (`zadowolenieAtDisplayLevel`, flat dajeSzczescie + base/increment), not from the rule
        // yield: web 07d2fbd72 `formatHappinessDetailValue` / `formatHappinessScaleRow`. `null` = building without
        // Happiness → no row (web: `if (!buildingGivesHappiness) continue`).
        const happiness = rules.zadowolenieAtDisplayLevel;
        if (happiness === null) continue;
        yieldRows.push({ label: y.label, value: formatHappinessDetailValue(happiness) });
        const happinessScale = formatHappinessScaleRow(rules.zadowolenieScale);
        if (happinessScale) yieldRows.push({ label: `${y.label} — ${tx('bar-skala-poziomow')}`, value: happinessScale });
        continue;
      }
      const baza = building.baza[y.key] ?? 0;
      const inc = building.przyrost[y.key] ?? 0;
      if (baza === 0 && inc === 0) continue;
      yieldRows.push({ label: y.label, value: formatYieldDetailValue(baza, inc, displayLevel, rules.yieldAtDisplayLevel[y.key] ?? 0) });
      const scale = formatYieldScaleRow(building, baza, inc, rules.yieldScale[y.key] ?? []);
      if (scale) yieldRows.push({ label: `${y.label} — ${tx('bar-skala-poziomow')}`, value: scale });
    }
    const mnoznikRole = rules.mnoznikRole;
    if (mnoznikRole) {
      const cumulative = rules.cumulativeMnoznik;
      if (cumulative !== 0) {
        const label = mnoznikRole === 'pancerz'
          ? tx('bar-pancerz-jednostki-trwale')
          : tx('bar-parametry-poza-pancerzem-jedno');
        yieldRows.push({ label, value: `+${cumulative}%` });
      }
    }
    const defenseLine = rules.structuralDefenseLine;
    if (defenseLine) yieldRows.push({ label: tx('bar-obrona-strukturalna'), value: defenseLine });
  }
  if (yieldRows.length === 0) yieldRows.push({ label: tx('bar-efekty'), value: '—' });
  const yieldSection: EntityCardSection = {
    key: 'yield', title: tx('bar-plony-i-efekty-przychod'), rows: yieldRows,
  };

  sections.push(yieldSection);

  // --- 8. KOSZTY — DWIE osobne pod-sekcje: „Koszt budowy" i „Koszt utrzymania" (dotąd jedna
  // sekcja „Koszty budowy i utrzymania" mieszała jednorazowy wydatek z co-turowym) -----------
  const workCost = rules?.workCost;
  const stockCostDetail = rules?.stockCost ?? {};
  const buildCostRows: EntityCardRow[] = [
    { label: tx('bar-praca-jednorazowo'), value: workCost === undefined ? UNKNOWN_VALUE : `${workCost} ${tx('bar-pkt-pracy')}` },
  ];
  if (building.przyrostKosztu) {
    buildCostRows.push({ label: tx('bar-przyrost-za-poziom'), value: `${tx('bar-przyrostkosztu-pkt-pracy-pozio', { przyrostKosztu: String(building.przyrostKosztu) })}` });
  }
  const stockKeys = Object.keys(stockCostDetail);
  if (rules === null) {
    buildCostRows.push({ label: tx('bar-surowce-jednorazowo'), value: UNKNOWN_VALUE });
  } else if (stockKeys.length > 0) {
    buildCostRows.push({
      label: tx('bar-surowce-jednorazowo'),
      value: `${stockKeys.map((k) => `${stockCostDetail[k]} ${stockResourceLabel(k)}`).join(' + ')} — ${tx('bar-z-magazynu-panstwa')}`,
    });
  }
  sections.push({ key: 'cost-build', title: tx('bar-koszt-budowy'), rows: buildCostRows });

  const upkeepCostRows: EntityCardRow[] = [
    {
      label: tx('bar-co-ture'),
      value: rules === null ? UNKNOWN_VALUE : formatUpkeepValue(rules.upkeepGold, rules.upkeepResources, stockResourceLabel),
    },
  ];
  if (building.przyrostUtrzymania) {
    upkeepCostRows.push({
      label: tx('bar-przyrost-za-poziom'), value: `${tx('bar-przyrostutrzyman-pkt-pieniadza', { przyrostUtrzyman: String(building.przyrostUtrzymania) })}`,
    });
  }
  sections.push({ key: 'cost-upkeep', title: tx('bar-koszt-utrzymania'), rows: upkeepCostRows });

  // --- 9. POZIOMY — conditional (maksPoziom > 1), 1:1 wobec dawnej sekcji -------------------
  if (building.maksPoziom > 1) {
    const lvlRows: EntityCardRow[] = [{ label: tx('bar-maks-poziom'), value: String(building.maksPoziom) }];
    const names = building.nazwyPoziomow.slice(0, building.maksPoziom).filter(Boolean);
    if (names.length) lvlRows.push({ label: tx('bar-nazwy'), value: names.join(' → ') });
    sections.push({ key: 'levels', title: tx('bar-poziomy'), rows: lvlRows });
  }

  // --- 1. NAGŁÓWEK — POZIOM/EPOKA jako pigułki na górze (pkt 6: poziom opuszcza
  // Charakterystykę, bo już jest tutaj) ------------------------------------------------------
  const headerChips = [
    `${tx('bar-epoka')} ${epochLabelNum(building.epokaWejscia)}`,
    building.maksPoziom > 1
      ? `${tx('bar-poziom-l-displaylevel', { displayLevel: String(cityState.hasCity ? displayLevel : 1) })}${building.maksPoziom}`
      : tx('bar-jeden-poziom'),
  ];

  return {
    kind: 'building',
    id: building.id,
    title: building.nazwa,
    subtitle: text(building.kategoria) || undefined,
    medallion: { kind: 'icon', svg: buildingIconSvg(building, building.id) },
    headerChips,
    sections,
    civpediaLink: { folder: 'budynki', slug: building.id },
    historicalNote: historicalNoteOf(building),
  };
};

function hasVal(v: string): boolean {
  return v !== '' && v !== '0' && !isEmptyDataVal(v);
}
