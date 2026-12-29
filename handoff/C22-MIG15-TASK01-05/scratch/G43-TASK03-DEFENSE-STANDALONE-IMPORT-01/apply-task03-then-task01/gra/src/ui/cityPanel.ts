/**
 * cityPanel.ts
 * FULL-SCREEN city view (UI task 1, design = Widok-miasta.html mockup, approved by Naster).
 *
 * A fixed full-viewport overlay reproducing the mockup: header (+ city nav + font
 * scale), 3 columns (citizens/buildings | yields/production | garrison/resources/
 * culture), footer, and the "Okolica" hex grid.  Sections the engine can already
 * feed are REAL; the rest are faithful placeholders that light up once the engine
 * exposes their data.
 *
 *   REAL now (no new engine work required):
 *     - header: name / owner / era / population, prev/next-city nav, font scale
 *     - Bilans plonow (Praca/Pieniadz/Nauka/Kultura/Zywnosc, computed like the tick)
 *     - Produkcja: current item + progress + ETA, Usun, queue reorder, Wykup (rush)*
 *     - Kolejka: production queue
 *     - Dostepne do budowy: Buduj / Ulepsz
 *     - Magazyn Zywnosci: net food + store + growth ETA (when granary present)
 *     - Garnizon: real units standing on the city hex (via getUnitsAt hook)*
 *     - Okolica: real hex neighbourhood drawn from the map
 *     (* light up when the matching optional hook is injected)
 *   PLACEHOLDER (until engine exposes them): Magazyny Surowcow, footer nav.
 *   REAL (B2, 2026-06-27): Społeczeństwo — SzPct/PrawPct/PorPct + rozpiska +/-, Zdrowie (+/-).
 *   USUNIĘTE (B2-Q4=C): Specjaliści — poza v0.1.
 *   REAL (decyzja 1A/4A, 2026-06-26): Podzial Handlu (suwaki), Wealth, Kup jednostke.
 *
 * LANE: src/ui/* only.  Imports TYPES and PURE functions from game/* + data/*
 * (read-only); never edits them, never touches main.ts, no THREE.  Public API
 * (showCityPanel / hideCityPanel / isCityPanelOpen) is unchanged & backward
 * compatible.  All engine wiring stays optional via configureCityPanel().
 *
 * Mini-podgląd jednostek: unitMiniPreview.ts (Three.js — buildUnitModel).
 */

import { pendingLedgerSink } from '../game/resource-ledger';
import { isCityUnderSiege, CITY_SIEGE_RECRUIT_BLOCK_PL } from '../game/city-siege-state';
import {
  attachHoverDetail,
  attachInteractiveDetail,
  setHoverDetailDocks,
  disposeHoverDetailDock,
  showHoverDetailNow,
  showPinnedDetail,
  clearPinnedDetail,
} from './hoverDetailDock';
import { naukaCostSuffix } from './naukaLabel';
import { scienceOwlIconHtml } from './icons/scienceOwlIcon';
import {
  showCityUxFrame,
  hideCityUxFrame,
  refreshCityUxFrame,
  isCityUxFrameOpen,
} from './cityUxFrame';
import { setMapHudChromeSuppressed } from './hud';
import type { City } from '../game/cities';
import { formatCityMapLabel } from '../game/display-names';
import type { OkolicaFocus, OkolicaTryb, BudowaFocus, BudowaTryb, BudowaListaBiblioteka } from '../game/cities';
import {
  dedupeBudowaLista,
  defaultBudowaListaNazwa,
  sanitizeBudowaPriorytetTypow,
  BUDOWA_TYP_FOCUS,
  DEFAULT_BUDOWA_PRIORYTET_TYPOW,
} from '../game/cities';
import {
  HANDEL_PCT_STEP,
  normalizePodzialHandlu,
  snapHandelPct,
  adjustHandelSplit,
  clampPodzialPracyBudynkiPercent,
  procentPuliImperiumZBudynkow,
  MIN_PODZIAL_PRACY_BUDYNKI_PERCENT,
  MAX_PODZIAL_PRACY_BUDYNKI_PERCENT,
  MAX_PROCENT_PULI_IMPERIUM,
  PODZIAL_PRACY_PULA_LBL,
  PODZIAL_PRACY_PULA_LBL_PELNA,
  PODZIAL_PRACY_PULA_TIP,
} from '../game/cities';
import { resolveCityPodzialHandlu } from '../game/empire-handel-split';
import { civWideSixStatsFromEmpireSnap, buildChipDeltaStockHtml } from '../game/empire-hud-totals';
import type { GameMap } from '../types/map';
import { TerenBazowy, Nakladka } from '../types/hex';
import { loadGameData, getTechDef, getUnitDef, type GameData, type BuildingDef, type UnitDef } from '../data/loader';
import { sortRecruitListByEra, type RecruitOrderInput } from '../game/recruit-list-order';
import { parsePrerequisites } from '../game/research';
import {
  buildableProduction,
  eraBuildingCatalog,
  EPOCH_NUMBER_TO_NAME,
  type BuildingCatalogEntry,
  purchasableUnits,
  frontItem,
  rushCost,
  enqueue,
  dequeue,
  promoteToFront,
  setPaused,
  buildingProductionItem,
  buildingLevelForEpoch,
  buildingEffectAtLevel,
  buildingWorkCost,
  itemCost,
  splitPraca,
  cityPracaInteger,
  buildingGoldPurchaseCost,
  buildingTypeQueued,
  dequeueRecruitment,
  unitNacjaForCivKey,
  etaTurns,
  buildingWorkPerTurn,
  unitRecruitmentCapacityPerTurn,
  type CityProduction,
  type ProductionItem,
  type RecruitOrigin,
  type CivBonusLite,
  type AvailabilityContext,
  isBuildingSupersededByUpgrade,
} from '../game/production';
// R-WEB-MILL-RIVER-ONLY-GATE-Q1: zbiór budynków „tylko rzeka" (młyn) — definicja w production.ts.
import { RIVER_ONLY_BUILDING_IDS, effectivePracaRouting } from '../game/production';
import {
  CITY_BUILDING_PREREQ,
  CITY_BUILDING_PREREQ_ALL,
  cityBuildingPrereqMet,
  WATER_ACCESS_BUILDING_IDS,
  buildingRequiredActiveLabels,
  empireResourceLabelSatisfied,
} from '../game/building-resource-gate';
import { CITY_PANEL_RANGE_DEPOSIT_LABELS } from '../game/resource-access';
import {
  buildingStockCost,
  unitStockCost,
  canAffordBuildingStock,
  missingStockFor,
  stockResourceLabel,
  ownerResourceStockAll,
  deductBuildingStockCostAcrossCities,
  refundBuildingStockCostAcrossCities,
} from '../game/building-stock-cost';
import {
  upgradeChainSteps,
  skipChainUpgradeSource,
  upgradeCompositionLines,
  buildingStructuralDefenseBonusLine,
  buildingStructuralDefenseBonusPercent,
  cityHasBibliotekaLine,
  cityPalacTier,
  groupBuiltBuildingIds,
} from '../game/building-upgrades';
import { getEmpireFoodMaxCap } from '../game/empire-food';
import {
  buildRationParams,
  computeCityRationCost,
  computeGrowthPercentV85,
  getCityRationLevel,
  growthGainPerTurnSlots,
  turnsUntilNextCitizen,
  rationFoodCostPerPop,
  rationGrowthPercent,
  formatWyzwienieLabel,
  WYZYWIENIE_MIN,
  WYZYWIENIE_MAX,
  WYZYWIENIE_STEP,
  type GrowthPercentBreakdown,
  type PoziomRacji,
} from '../game/population-growth-v85';
import { applyPopulationGrowthPace, WZROST_LUDNOSCI_PACE } from '../game/population-growth-tempo';
import { growthCivKeyForOwner } from '../game/growth-civ-neutral';
import {
  cityHasSpichlerzBuilding,
  filterRuntimeActiveBuiltIds,
  paySpichlerzDrainForCity,
  loadSpichlerzDrainParams,
  resolveOwnedBuildingInactiveStatus,
  resolveSpichlerzCityBonusState,
} from '../game/building-resource-gate';
import { daninaLabel, daninaLabelGenitive, daninaLabelAccusative, type DaninaLabel } from '../game/danina-nazwa';
import type { CityManpowerSnapshot } from '../game/manpower';
import { civManpowerMaxMult, cityLudnoscAbsolutna, formatManpowerCompact, formatObywateleLabel, unitManpowerCost, unitManpowerCostForType } from '../game/manpower';
import { defaultOwnerColor, mountUnitMiniPreview } from './unitMiniPreview';
import { isHybridThrower, unitEngineStats } from './unitEngineStats';
import {
  unitInfographicMedallionHtml,
  unitInfographicSvg,
  UNIT_INFOGRAPHIC_CSS,
} from './unitInfographic';
import { buildUnitRecruitCard, UNIT_RECRUIT_CARD_CSS } from './unitRecruitCard';
import { renderEntityCard, ENTITY_CARD_CSS } from './entityCards/renderer';
import type { EntityCardData } from './entityCards/types';
import { buildingAdapter, type BuildingCardCityState } from './entityCards/buildingAdapter';
import { unitAdapter } from './entityCards/unitAdapter';
import { brandIconSvg, buildingIconSvg, unitIconSvg, mapResourceIconSvg, type BrandIconSize } from './icons/brandAssets';
import { resourceAmountChipHtml, RESOURCE_CHIP_CSS } from './resourceAmountChip';
import { techIconSvg } from './techIcons';
import { showTechDiscoveryNotice } from './techDiscoveryNotice';
import { filterDeadEffectText } from './entityCards/techDeadEffects';
import { ensureBrandRootTokens, CIV_BRAND_SCOPE_VARS } from './brandTokenVars';
import {
  resourceColorClassCss,
  resourceTextClass,
  resourceScopeClass,
  type ResourceColorKey,
} from './resourceColors';
import {
  freshWealthState,
  loadWealthParams,
  wealthCap,
  wealthMnoznik,
  wealthProg,
  wealthRownowaga,
  wealthZadowolenie,
  type RawWealthParamsJson,
  type WealthParams,
} from '../game/wealth';
import {
  buildEconParams,
  cityWorkedTilesForEconomy,
  toEconomyCity,
  computeCityHealthBreakdown,
  type CityHealthLine,
  type Difficulty,
} from '../game/turn-economy';
import { buildTerritoryNodesFromCities } from '../map/territory-work';
import { axialToWorld, HEX_R } from '../render/hexutil';
import { tileYield } from '../game/economy';
import { mnoznikRoleForBuildingId, cumulativeMnoznikForBuildingId } from '../game/unit-building-bonuses';
import {
  buildingUpkeep,
  buildingUpkeepBreakdown,
  buildingUpkeepExplanation,
  buildingResourceUpkeep,
  readBuildingResourceUpkeepRatio,
  addResourceCosts,
  unitResourceUpkeep,
  unitPieniadzUpkeepCardValue,
  canAffordUnitRecruitStock,
  isUnitRecruitStockChipMissing,
} from '../game/economy-upkeep';
import { biezacyKosztJednostekPace } from '../game/unit-cost-tempo';
import {
  type TradeRoute,
  computeTradeRouteBuildingBonusByCity,
} from '../game/trade-routes';
import { improvementKeysForHex } from '../game/terrain-improvements';
import type { Hex } from '../types/hex';
import terrainImprovementsData from '../../data/terrain-improvements.json';
import { openEntityCard } from './entityCards/renderer';
import { top as topEscapeOverlay } from './escapeOverlayStack';
import { resolveTechnologyRow, technologyIdFromName } from './entityCards/registry';
import { loadOrderParams, type OrderYieldMults } from '../game/order';
import {
  applyCivMatrixHappinessModifier,
  evaluateOrderFromBreakdown,
  porPctBand,
  POR_BAND_LABELS,
  orderContributionPct,
  loadSocietyScaleParams,
  kultReligScaleForEra,
  proporcjonalneSzczescie,
  ownShareFromSignal,
  type SocietyLine,
} from '../game/society-breakdown';
import { civMatrixParam } from '../game/civ-matrix';
import {
  computeCitizenResourceDrain,
  citizenUpkeepDisplayLines,
  type CitizenUpkeepCoverage,
} from '../game/citizen-resource-upkeep';
import { citizenConsumptionEraMultiplier, formatCitizenConsumptionMult, formatCitizenConsumptionNumber } from '../game/citizen-consumption-era';
import {
  applyPostCaptureLawOverride,
  isPostCaptureLawActive,
  postCaptureLawBannerLabel,
} from '../game/post-capture-law';
import { stolicaEasyBonusActive } from '../game/society-inputs';
import { loadReligionParams, FALLBACK_RELIGION_PARAMS } from '../game/culture-religion';
import { resolveOwnCultureShare } from '../game/society-inputs';
import {
  buildOrderSectionHtml,
  orderTierUi,
  type OrderState,
} from './orderPanel';
import {
  cityYieldPerTurn,
  cityPopulationCapDisplay,
  sumBuildingHappinessFromBuiltIds,
  cityBuildingEntriesFromBuiltIds,
  civEconomyYieldMultipliers,
  mennicaMnoznikForCiv,
  type CityYieldContext,
  type BuildingRecord,
} from '../game/economy';
import {
  converterProductionDisplayForBuilding,
  type RawConverterParamsJson,
} from '../game/converters';
import { isProductionBuildingEnabled, operationalBuiltIds } from '../game/building-toggle';
import { demolishRefundFor, isDemolishBlockedBySiege, DEMOLISH_SIEGE_BLOCK_PL } from '../game/building-demolish';
import { UI_PARAMS } from './uiParams';
import type { EmpireFoodState, EmpireFoodTick } from '../game/empire-food';
// Formatowanie liczb do wyświetlenia (obcięcie śmieci zmiennoprzecinkowych) — Maciej 2026-07-26.
// formatLiczbaPl: separator polski (przecinek) — P-ETYKIETA-WZROST-SEPARATOR-ROZJAZD 2026-08-09,
// wiersz WZROST% w chipie „Wyżywienie i wzrost" dogania konwencję plakietki mapy (przecinek).
import { formatLiczbaPl, signedPl, formatTurCount, formatJednostkiCount } from './formatPl';
import { formatCompactNumber, formatFullNumber } from './formatCompactNumber';
import { formatGrossNet } from './hudChip6c';
import { humanizeId, nazwaWyswietlana, nazwyZListyId } from '../game/text-names';
import { AUTO_BUILD_DISABLED_HINT, AUTO_BUILD_NEEDS_ADMINISTRATOR_HINT } from '../game/auto-build-gate';
import { administratorIconHtml, ADMINISTRATOR_ICON_CSS, administratorChipInnerHtml, administratorUpkeepValueHtml } from './icons/administratorIcon';
import { openAdministratorPanel, isAdministratorPanelOpen, type AdministratorPanelModel } from './administratorPanel';
import { administratorBaseEffectsPct, administratorTierScale, administratorEffectsFor, type AdminTier } from '../game/city-administrator';

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

/** Suwak podzialu Handlu (Skarbiec / Nauka / Spoleczenstwo). Suma = 100. */
export interface PodzialHandluSplit {
  procentPieniadz: number;
  procentNauka: number;
  procentLuksus: number;
}

/** Suwak podzialu Pracy (budynki vs pula imperium). */
export interface PodzialPracySplit {
  procentBudynki: number;
}

/** A unit garrisoned in the city (supplied by the engine via getUnitsAt). */
export interface GarrisonUnit {
  /** RuntimeUnit id — potrzebny do akcji „Odfortyfikuj" (onLeaveGarrison). */
  id: string;
  nazwa: string;
  category?: string;
  health?: number;
  maxHealth?: number;
  /**
   * C-GARN-Q1 rozszerzenie (Maciej 2026-07-26): czy ta jednostka jest UKRYTA
   * w garnizonie (Ufort., RuntimeUnit.inGarnizon===true) — tylko takie dostają
   * przycisk „Odfortyfikuj". Jednostki po prostu stojące na heksie miasta
   * (niewymagające fortyfikacji) są już sterowalne normalnie z mapy.
   */
  inGarnizon?: boolean;
}

/** Optional hooks the engine may supply so the view reflects real game state. */
export interface CityPanelConfig {
  data?: GameData;
  difficulty?: Difficulty;
  /** Human-controlled owners; used for the human-only population growth bonus. */
  humanOwnerIds?: readonly number[];
  getCities?: () => City[];
  getEpoch?: (ownerId: number) => number;
  getUnlockedTechs?: (ownerId: number) => string[];
  getBuiltBuildingIds?: (cityId: string) => string[];
  /**
   * PYTANIE 83=B (Maciej 2026-07-25): dostęp do złota TERAZ dla tego ownera
   * (własna Kopalnia złota gdziekolwiek w imperium ALBO aktywny szlak handlowy
   * z posiadaczem złota) -- ta sama funkcja co silnik (main.ts
   * ownerHasZlotoAccessNow / OwnerZlotoAccessResolver w turn-economy.ts).
   * Brak hooka -> domyślnie `true` (stare zachowanie: bramka Mennicy patrzy
   * tylko na Waluta+budynek, jak przed wprowadzeniem 83/B).
   */
  getOwnerHasZlotoAccess?: (ownerId: number) => boolean;
  getProduction?: (cityId: string) => CityProduction | null;
  setProduction?: (cityId: string, prod: CityProduction) => void;
  getCityBuildingFlags?: (cityId: string) => Partial<CityYieldContext>;
  /** Units standing on the city hex -> real Garnizon panel. */
  getUnitsAt?: (q: number, r: number) => GarrisonUnit[];
  /**
   * C-GARN-Q1 rozszerzenie (Maciej 2026-07-26): wyprowadza JEDNĄ jednostkę
   * z ukrytego garnizonu (inGarnizon=false) — wraca do zwykłego, widocznego
   * stosu na heksie miasta; „Czuwaj"/„Rozwiąż" działają dalej bez zmian.
   */
  onLeaveGarrison?: (unitId: string) => void;
  /** Odfortyfikowuje wszystkie jednostki w garnizonie na heksie miasta. */
  onLeaveAllGarrison?: (q: number, r: number) => void;
  /** Player treasury (gold) -> enables the Wykup (rush-buy) button. */
  getTreasury?: (ownerId: number) => number;
  /**
   * Globalne zasoby imperium (jak HUD mapy) — pasek miasta: baza + dopisek „+X” z tego miasta.
   * Brak hooka → cityPanel sumuje plony miast gracza (prototyp 1 miasto).
   */
  getEmpireHud?: (ownerId: number) => EmpireHudSnap | null;
  /** Bilans pieniędzy tego miasta (przychody i koszty lokalne). */
  getCityMoneySnap?: (cityId: string) => CityMoneySnap | null;
  /** Engine performs the actual rush-buy spend + completion. */
  onRushBuy?: (cityId: string, item: ProductionItem, koszt: number) => void;
  /** Group refresh notifications while the Army panel submits one multi-city batch. */
  withArmyRecruitmentBatch?: <T>(run: () => T) => T;
  /** R-WEB-BUILDING-DEMOLISH-Q1 (odp. 22C): wyburzenie budynku gracza; zwrot 50% surowców po potwierdzeniu. */
  onDemolishBuilding?: (cityId: string, buildingId: string) => void;
  /** Called after the queue changes so the engine can react (e.g. refresh HUD). */
  onChange?: (cityId: string) => void;
  /** ‹ › między miastami gracza — silnik przełącza widok 3D okolicy + etykietę. */
  onSwitchCity?: (cityId: string) => void;
  /** Zmiana nazwy miasta — silnik wykonuje faktyczną zmianę w modelu. */
  onRename?: (cityId: string, newName: string) => void;
  /** Przełącz zarządcę automatycznego dla miasta. */
  onAutoManage?: (cityId: string) => void;
  /** B1-Q3=A — czy auto-zarządca włączony (podświetlenie ⚙). */
  isAutoManageEnabled?: (cityId: string) => boolean;
  /**
   * R-WEB-SETTINGS-AUTOBUILD-TOGGLE-Q1 (właściciel 2026-11-05): czy „Automatyzacja budowy” gracza jest
   * włączona w Ustawieniach. Brak haka = włączona (zachowanie sprzed zmiany). Wyłączona: przyciski
   * auto budowy (profile typów, Zrównoważone, Lista, Zarządca ⚙) są wyszarzone z podpowiedzią.
   * / EN: master switch for the player's build automation; absent hook = enabled.
   */
  isAutoBuildEnabled?: () => boolean;
  /**
   * R-WEB-CITY-ADMINISTRATOR-Q1: stan administratora miasta (przycisk/chip w nagłówku, bramka autobudowy).
   * Brak haka = funkcja administratora niedostępna w UI.
   */
  getCityAdministratorState?: (cityId: string) => CityAdministratorUiState | null;
  /** R-WEB-UI-ADMINISTRATOR-ICON-EVERYWHERE-Q1: stan administratora ulepszeń (chip w nagłówku miasta). */
  getImprovementAdministratorState?: (cityId: string) => { hired: boolean; working: boolean } | null;
  /** Zatrudnij administratora (koszt ze skarbca państwa); true = zatrudniono. */
  onHireAdministrator?: (cityId: string) => boolean;
  /** Zwolnij administratora; true = zwolniono. */
  onDismissAdministrator?: (cityId: string) => boolean;
  /** Stan kultury miasta -> dynamiczna sekcja Kultura i Religia. */
  getCultureState?: (cityId: string) => {
    kulturaSuma: number;
    przyrost: number;
    borderRadius: number;
    thresholds: number[];
    zrodla?: { nazwa: string; wartosc: number }[];
    ownerCultureLabel?: string;
    ownCultureSharePct?: number;
    kulturaMix?: { label: string; pct: number; isOwner: boolean }[];
    cultureConverting?: boolean;
  } | null;
  /** B4-Q2=A — religia w sekcji z kulturą. */
  getReligionState?: (cityId: string) => {
    dominujaca: string;
    udzialPct: number;
    wplywSzczescie: number;
    /** Nowi wierni szerzeni z tego miasta / ostatnia tura (wyjście). */
    przyrostWiernych?: number;
    zrodla?: { nazwa: string; wartosc: number }[];
    stateReligion?: string | null;
    sklad?: { name: string; pct: number; count: number }[];
  } | null;
  /** PYTANIE-85 — centralny magazyn żywności imperium. */
  getEmpireFoodState?: (ownerId: number) => EmpireFoodState | null;
  /** Mnożnik wzrostu z Porządku (z poprzedniej tury — jak w silniku). */
  getGrowthMult?: (cityId: string) => number;
  /**
   * #17: mnożniki Praca/Pieniądz/Nauka/Kultura z Porządku (z poprzedniej tury —
   * jak w silniku, turn-economy.ts applyOrderYieldMults). Brak hooka → panel
   * pomija Porządek w Bilansie plonów (stary, zaniżony wynik).
   */
  getOrderYieldMults?: (cityId: string) => OrderYieldMults | null;
  /** EKONOMIA — snapshot rekrutów (Manpower) per miasto. */
  getManpowerSnapshot?: (cityId: string) => CityManpowerSnapshot | null;
  /** Suma rekrutów (Manpower) imperium — werb jednostki zużywa tę pulę. */
  getEmpireRekruciTotal?: (ownerId: number) => number;
  /** Twarda blokada rekrutacji, także typów z kosztem Manpower 0, przy owner-wide over-limit. */
  isEmpireManpowerOverLimit?: (ownerId: number) => boolean;
  getEmpireFoodTick?: (ownerId: number) => EmpireFoodTick | null;
  /** PYTANIE-85 — gracz wybiera rację 1|2|3 w panelu miasta. */
  onCityRationChange?: (cityId: string, poziomRacji: PoziomRacji) => void;
  /** R-AUTO-RACJE-RAISE-Q5=A — przełącznik auto Wyżywienie per miasto (gracz). */
  onCityAutoWyzywienieChange?: (cityId: string, enabled: boolean) => void;
  /** R-AUTO-RACJE-RAISE-Q3=A — max bezpieczny poziom suwaka Wyżywienia. */
  getMaxSafePoziomRacji?: (cityId: string) => number;
  /**
   * P-WZROSTPROCENT-PLAKIETKA-ROZJAZD: TANI odczyt z cache maxSafe (bez `previewCityEconomy`),
   * zapisywany przy każdym już wykonywanym wywołaniu `getMaxSafePoziomRacji`. Wyłącznie dla
   * `cityGrowthLive` (hot path mousemove) — `undefined` gdy brak świeżego wpisu (fallback do
   * surowej wartości).
   */
  getCachedMaxSafePoziomRacji?: (cityId: string) => number | undefined;
  /**
   * R-USTAWIENIA-GLOBALNE-LOKALNE (grupa "Żywność", Maciej 2026-08-10): czy poziom
   * Wyżywienia tego miasta jest odpięty od globalnego defaultu imperium (override).
   */
  getPoziomRacjiOverride?: (cityId: string) => boolean;
  /** Przełącznik pin/odpin Wyżywienia (global ⇄ lokalny override). */
  onPoziomRacjiOverrideToggle?: (cityId: string) => void;
  /** Okolica 4C — profile + ręczna korekta. */
  getOkolicaState?: (cityId: string) => {
    focus: OkolicaFocus;
    tryb: OkolicaTryb;
    reczne?: Record<string, number>;
    /**
     * P-MILET-ATENY-OKOLICA-RECZNE-PRZY-PRZEJECIU-PANEL (2026-08-14): klucze "q,r" z
     * `reczne` powyżej, które reconcile uznaje za NIELEGALNE dziś (poza terytorium /
     * centrum cudzego miasta / przegrane na rzecz sąsiada) -- reconcile jeszcze ich nie
     * usunął (czeka na koniec tury), ale panel oznacza je wizualnie już teraz.
     */
    illegalReczneKeys?: Set<string>;
  } | null;
  onOkolicaFocusChange?: (cityId: string, focus: OkolicaFocus) => void;
  /**
   * R-MIASTO-USTAWIENIA-GLOBALNE-VS-LOKALNE=A (Maciej 2026-08-09): czy Priorytet
   * Praca/Żywność tego miasta jest odpięty od globalnego defaultu imperium.
   */
  getOkolicaFocusOverride?: (cityId: string) => boolean;
  /** Przełącznik pin/odpin Priorytetu Okolicy (global ⇄ lokalny override). */
  onOkolicaFocusOverrideToggle?: (cityId: string) => void;
  onOkolicaEnterManual?: (cityId: string) => void;
  onOkolicaRestoreAuto?: (cityId: string) => void;
  onOkolicaTileAdjust?: (cityId: string, q: number, r: number, delta: number) => void;
  /** Otwórz mapę w trybie ręcznej okolicy (👤 na heksach). */
  onOpenMapForOkolica?: (cityId: string) => void;
  /** Auto-budowa — tryb + kolejność typów / lista. */
  getBudowaState?: (cityId: string) => {
    tryb: BudowaTryb;
    priorytetTypow: BudowaFocus[];
    lista: string[];
    biblioteka?: BudowaListaBiblioteka;
  } | null;
  onBudowaPriorytetChange?: (cityId: string, priorytetTypow: BudowaFocus[], tryb: BudowaTryb) => void;
  /**
   * R-MIASTO-USTAWIENIA-GLOBALNE-VS-LOKALNE=A (Maciej 2026-08-09): czy Priorytet
   * produkcji (budowaFocus+budowaTryb) tego miasta jest odpięty od globalnego
   * defaultu imperium. NIE obejmuje budowaPriorytetTypow (B1, poza zakresem).
   */
  getBudowaFocusOverride?: (cityId: string) => boolean;
  /** Przełącznik pin/odpin Priorytetu produkcji (global ⇄ lokalny override). */
  onBudowaFocusOverrideToggle?: (cityId: string) => void;
  onBudowaEnterManual?: (cityId: string) => void;
  onBudowaListaChange?: (cityId: string, lista: string[], tryb: 'lista') => void;
  onBudowaListaCreateTemplate?: (cityId: string, nazwa: string) => void;
  onBudowaListaLoadTemplate?: (cityId: string, templateId: string) => void;
  onBudowaListaRenameTemplate?: (templateId: string, nazwa: string) => void;
  onBudowaListaDeleteTemplate?: (templateId: string) => void;
  /** R-AUTO-V2-Q1=B: wgraj bieżącą listę + tryb Lista do wszystkich miast gracza. */
  onBudowaListaLoadAllCities?: (cityId: string, lista: string[]) => void;
  onArtView?: (cityId: string) => void;
  /**
   * Surowce w zasięgu: aktywny dostęp (legacy string[]) lub split ABC-19 { potential, active }.
   * Temat #4 (Handel E3b): opcjonalny `tradeSources` — mapa etykieta -> opis źródła
   * (np. "szlak handlowy z Rzym"), gdy dostęp do tej etykiety pochodzi (częściowo lub
   * całkowicie) z aktywnej trasy handlowej, nie z własnej infrastruktury.
   * DYSPOZYCJA 85 (Maciej 2026-07-26): `tradeSources` zostaje w kształcie danych (main.ts
   * nadal je liczy), ale panel miasta (cityPanel.ts normalizeResourceAccess) już go NIE
   * czyta/wyświetla -- to info o handlu międzynarodowym, przeniesione do panelu Handel
   * (empireDetailPanel.ts, sekcja "Surowce z wymiany handlowej").
   */
  getResourceAccess?: (cityId: string) => string[] | {
    potential: string[];
    active: string[];
    tradeSources?: Record<string, string>;
  };
  /** Union aktywnych etykiet surowców imperium (bramki epok B-SUROW-BUD). */
  getEmpireResourceAccess?: (ownerId: number) => string[];
  /** Union id budynków imperium (bramka cegła/ceramika). */
  getEmpireBuiltIds?: (ownerId: number) => string[];
  /** Zapas surowców puli państwa ownera (bramka surowcowa spełniona też zapasem — Maciej 2026-07-24). */
  getEmpireStock?: (ownerId: number) => Record<string, number>;
  /** TEMAT 8 Q2 (2026-07-24): czy TO miasto ma wybrzeże LUB rzekę w zasięgu — bramka Portu. */
  getCityHasCoastOrRiver?: (cityId: string) => boolean;
  /** R-WEB-MILL-RIVER-ONLY-GATE-Q1: rzeka w zasięgu miasta (bramka młyna). */
  getCityHasRiver?: (cityId: string) => boolean;
  /**
   * Promień okolicy roboczej (pól obrabianych) wg EKONOMII:
   * cityRangeForPopulation(pop): pop<5 -> 5, pop>=5 -> 10, pop>=10 -> 15.
   * UI rysuje obwódkę zasięgu; pełne terytorium renderuje MAPA (świat).
   */
  getCityWorkedRange?: (cityId: string) => number | undefined;
  /**
   * Pola faktycznie obrabiane (N = populacja) wg EKONOMII (assignWorkedTiles).
   * UI podświetla te pola w kompaktowym podglądzie okolicy.
   */
  getWorkedTiles?: (cityId: string) => { q: number; r: number }[] | undefined;
  /**
   * P-HEKS-SPOR-SASIAD runda 2 nota A (Maciej 2026-08-13): heksy przegrane na rzecz
   * bliższego miasta TEGO SAMEGO właściciela (`computeLostToNearerSiblingByCity`) —
   * ten sam zbiór co `excludeHexKeys` w `getWorkedTiles`/silniku tury. Bez tego haka
   * `cityWorkedTilesForEconomy` w panelu liczy bez reguły "najbliższe miasto wygrywa",
   * podczas gdy silnik i overlay 👤 (getWorkedTiles) już ją stosują — rozjazd liczb.
   * EN: hexes lost to a closer same-owner sibling city — same set the engine and the
   * 👤 overlay already exclude; without this hook the panel's own economy read (top
   * chips, growth badge) disagreed with them.
   */
  getExcludeHexKeys?: (cityId: string) => ReadonlySet<string> | undefined;
  /** Biezacy podzial Handlu per miasto (efektywny — global lub override). */
  getPodzialHandlu?: (cityId: string) => PodzialHandluSplit | null;
  /** Domyślny podział imperium (DYSPOZYCJA-85-SUWAK). */
  getOwnerDefaultPodzialHandlu?: (ownerId: number) => PodzialHandluSplit | null;
  /**
   * R-USTAWIENIA-GLOBALNE-LOKALNE (grupa "Skarbiec+Nauka", Maciej 2026-08-10): czy
   * podział Skarb/Nauka/Zamożność tego miasta jest odpięty od globalnego defaultu
   * imperium. JEDNA grupa (Maciej: "skarbiec... w nim też zawiera się nauka") — jeden
   * przełącznik dla całego suwaka Handlu, nie osobny dla Skarbca i osobny dla Nauki.
   */
  getPodzialHandluOverride?: (cityId: string) => boolean;
  /** Przełącznik pin/odpin Skarbiec+Nauka (global ⇄ lokalny override). */
  onPodzialHandluOverrideToggle?: (cityId: string) => void;
  /** Biezacy podzial Pracy per miasto (opcjonalnie). */
  getPodzialPracy?: (cityId: string) => PodzialPracySplit | null;
  /** Gracz zmienil suwaki Handlu — silnik zapisuje na City i przelicza plony. */
  onPodzialHandluChange?: (cityId: string, split: PodzialHandluSplit) => void;
  /** Gracz zmienil suwak Pracy (opcjonalnie). */
  onPodzialPracyChange?: (cityId: string, split: PodzialPracySplit) => void;
  /**
   * R-MIASTO-USTAWIENIA-GLOBALNE-VS-LOKALNE=A (Maciej 2026-08-09): czy Podział Pracy
   * tego miasta jest odpięty od globalnego defaultu imperium (override lokalny).
   */
  getPodzialPracyOverride?: (cityId: string) => boolean;
  /** Przełącznik pin/odpin Podziału Pracy (global ⇄ lokalny override). */
  onPodzialPracyOverrideToggle?: (cityId: string) => void;
  /** Kup jedną lub atomową partię jednostek za Pieniądz ze skarbca. */
  /** `origin`: 'city' = zamówienie w panelu miasta, 'army' = menu Armia (R-WEB-RECRUIT-FOLLOW-GENERAL-BY-ORIGIN-Q1). */
  onPurchaseUnit?: (cityId: string, itemId: string, koszt: number, quantity?: number, origin?: RecruitOrigin) => boolean | void;
  /** Pure current-state cap for one Army draft purchase. `null` means the engine cannot preflight it. */
  getArmyRecruitmentBatchLimit?: (cityId: string, itemId: string, requested: number) => number | null;
  /** Current capital-only General offer for the Army panel. */
  getGeneralRecruitmentOffer?: (cityId: string) => {
    item: ProductionItem | null;
    alive: number;
    queued: number;
    limit: number;
    title?: 'Wódz' | 'Generał';
    disabledReason?: string;
    /** Stały komunikat: opłacony generał czeka na wolne miejsce w stosie stolicy. */
    stackWaitNote?: string;
  } | null;
  onPurchaseGeneral?: (cityId: string, itemId: string, koszt: number, origin?: RecruitOrigin) => boolean | void;
  /** B11-A: anulowanie opłaconej pozycji w kolejce rekrutacji — pełny zwrot kosztu. */
  onCancelRecruitment?: (
    cityId: string, itemId: string, koszt: number, deferUiRefresh?: boolean, manpowerCostPaid?: number,
  ) => void;
  /** Kup budynek za Pieniadz (koszt 1:1 z kosztem Pracy — natychmiastowa budowa). */
  onPurchaseBuilding?: (cityId: string, item: ProductionItem, kosztGold: number) => void;
  /** Bonusy cywilizacji per owner (civs.json) — koszty budynkow/jednostek. */
  getCivBonusy?: (ownerId: number) => readonly CivBonusLite[];
  /** Matrix-aware Manpower multipliers for live recruitment previews. */
  getManpowerMultipliers?: (ownerId: number) => { maxMult: number; costMult: number };
  /** typCywilizacji / ikonaId gracza lub AI — filtr jednostek per Nacja. */
  getCivKey?: (ownerId: number) => string | undefined;
  /** Stan porządku/szczęścia per miasto (silnik po turze). Brak → szacunek z budynków. */
  getOrderState?: (cityId: string) => OrderState | null;
  /** R-WEB-CULT-REL-AI-PLUS10-Q1: czy właściciel jest graczem (człowiekiem) — plus/minus Kultury i Religii
   *  zależą od typu właściciela (AI ma własny poziom). Brak → traktowany jak gracz (dzisiejsze wartości). */
  isHumanOwner?: (ownerId: number) => boolean;
  /** Aktualna tura gry (D18-4 bonus stolicy easy). */
  getTurn?: () => number;
  /** Rozklad zdrowia per miasto. Brak → obliczenie lokalne (turn-economy). */
  getCityHealth?: (cityId: string) => { total: number; lines: CityHealthLine[] } | null;
  /** Kolor właściciela (hex) — miniatura 3D jednostek w panelu. */
  getOwnerColor?: (ownerId: number) => number;
  /** Ulepszenia terenu imperium — bramka Popalnia brązu (ABC-13). */
  getPlacedImprovements?: () => ReadonlyMap<string, string | readonly string[]> | null;
  /** Kopalnia na złożu żelaza gdziekolwiek w imperium gracza (bramka żelaza, dec. 2026-07-19) —
   *  całe imperium, nie per-miasto (jak Popalnia brązu). */
  getHasKopalniaNaZlozuZelaza?: () => boolean;
  /** Nazwy jednostek ("Jednostka") aktualnie żywych tego ownera -- limit 1 żywej
   *  Super-jednostka=TAK na cywilizację (audyt #11, decyzja A3=A). */
  getAliveUnitTypeNames?: (ownerId: number) => ReadonlySet<string>;
  /** Mnoznik kosztow budynkow z kreatora (globalny dla rozgrywki). */
  getBuildingCostPace?: () => import('../game/building-cost-tempo').BuildingCostPace;
  /** Mnoznik kosztow rekrutacji jednostek z kreatora (globalny dla rozgrywki). */
  getKosztJednostekPace?: () => import('../game/unit-cost-tempo').KosztJednostekPace;
  /** Mnoznik progu wzrostu ludnosci z kreatora (globalny dla rozgrywki). */
  getWzrostLudnosciPace?: () => import('../game/population-growth-tempo').WzrostLudnosciPace;
  /** Poziom trudnosci rozgrywki — asymetria kosztow budynkow/jednostek/badan. */
  getDifficulty?: () => import('../game/difficulty-cost').GameDifficulty;
  /** E7 — trasy handlowe aktywne w tej chwili (odswiezane co ture przez refreshTradeRoutes). */
  getTradeRoutes?: () => readonly TradeRoute[];
  /** Current owner/medium-resolved route income for this city's yield preview. */
  getTradeIncomeByCity?: (cityId: string) => { total: number; maritime: number };
  /** E7 — etykieta cywilizacji wlasciciela (jak w panelu dyplomacji) — do „czyje to miasto". */
  getOwnerLabel?: (ownerId: number) => string;
  /**
   * C-HANDEL-UMOWA=B (2026-07-23) — etykiety obcych cywilizacji, z którymi TO miasto
   * geometrycznie MOGŁOBY mieć szlak (połączenie możliwe, bez wojny), ale brakuje
   * Umowy Handlowej — jedyny brakujący warunek jest traktat. Panel „Szlaki handlowe"
   * pokazuje to jako podpowiedź zamiast ogólnego „brak połączenia".
   */
  getTradeTreatyMissingPartners?: (cityId: string) => string[];
  /**
   * Follow-up „przenieś stolicę" (2026-07-21) — id aktualnie wyznaczonej stolicy
   * danego ownera (silnik już robi fallback na najstarsze miasto, jeśli gracz/AI
   * nigdy nic nie przenosił — patrz main.ts capitalCityIdForOwner).
   */
  getCapitalCityId?: (ownerId: number) => string | null;
  /**
   * Przenieś stolicę gracza na to miasto — silnik waliduje (miasto gracza, nie już
   * stolica, obecna stolica NIE oblegana) i wykonuje transfer; za darmo (Q1=A).
   */
  onSetCapital?: (cityId: string) => void;
  /**
   * R-HOTSEAT-ETAP6B-UI-Q1: „czy to miasto/jednostka gracza (aktywnego fotela)" —
   * wstrzykiwane z main.ts (`isMe(ownerId)`, Etap 6a), wzorzec identyczny do
   * `game/army-cycle.ts` (`cyclablePlayerArmyLeadsBase`). Brak hooka -> domyślnie
   * `ownerId === 0` (stare zachowanie, callerzy jeszcze nie migrujący).
   */
  isMe?: (ownerId: number) => boolean;
}

let cfg: CityPanelConfig = {};
interface EmpireManpowerRenderState {
  available?: number;
  overLimit: boolean;
}
let empireManpowerRenderReadScope: Map<number, EmpireManpowerRenderState> | null = null;

/** Effective Work rate for a building queue, resolved from this city's owner. */
function buildingWorkPerTurnForCity(city: City, baseWorkPerTurn: number): number {
  const civKey = cfg.getCivKey?.(city.ownerId);
  const speedBonus = civKey
    ? civMatrixParam(civKey, 'prod_szybkosc_budynku_proc')
    : 0;
  return buildingWorkPerTurn(baseWorkPerTurn, speedBonus);
}

/** Effective paid-recruitment completions per turn for this city's owner. */
function unitRecruitmentCapacityForCity(city: City, baseCapacity: number): number {
  const civKey = cfg.getCivKey?.(city.ownerId);
  const speedBonus = civKey
    ? civMatrixParam(civKey, 'prod_szybkosc_jednostki_proc')
    : 0;
  return unitRecruitmentCapacityPerTurn(baseCapacity, speedBonus);
}

/** Rush quote uses the same raw matrix modifier as the engine payment callback. */
function rushCostModifierForCity(city: City): number {
  const civKey = cfg.getCivKey?.(city.ownerId);
  return civKey ? civMatrixParam(civKey, 'prod_rush_koszt_proc') : 0;
}

/** Inject engine hooks.  Merges into any previous config; call once at startup. */
export function configureCityPanel(config: CityPanelConfig): void {
  const replacePurchaseWithoutLimit = typeof config.onPurchaseUnit === 'function'
    && config.getArmyRecruitmentBatchLimit == null;
  cfg = {
    ...cfg,
    ...config,
    ...(replacePurchaseWithoutLimit ? { getArmyRecruitmentBatchLimit: undefined } : {}),
  };
}

/** R-HOTSEAT-ETAP6B-UI-Q1: patrz `CityPanelConfig.isMe` — domyślnie `ownerId === 0`. */
/** R-WEB-CITY-ADMINISTRATOR-Q1: stan administratora miasta dla UI. */
export interface CityAdministratorUiState {
  hired: boolean;
  working: boolean;
  tier: number;
  upkeep: number;
  hireCost: number;
  /** Powód zablokowania zatrudnienia (null = można zatrudnić albo już zatrudniony). */
  blockReasonText: string | null;
  /** Rodzaj blokady; `brak_srodkow` NIE blokuje otwarcia panelu wyboru (panel pokazuje, ile brakuje). */
  blockReason?: 'brak_budynku' | 'ma_administratora' | 'brak_srodkow' | null;
  /** Skarbiec państwa (Pieniądz) — panel administratora liczy braki do kosztu zatrudnienia. */
  treasury?: number | null;
}

/** Model panelu wyboru administratora miasta (liczby z silnika przez stan UI; skala bonusów z poziomu budynku). */
function cityAdministratorPanelModel(st: CityAdministratorUiState, cityName: string): AdministratorPanelModel {
  const hard = st.blockReason !== undefined ? (st.blockReason === 'brak_srodkow' ? null : st.blockReasonText) : st.blockReasonText;
  return {
    kind: 'city',
    cityName,
    hired: st.hired,
    working: st.working,
    hireCost: st.hireCost,
    upkeep: st.upkeep,
    treasury: st.treasury ?? null,
    tier: st.tier,
    blockReasonText: st.hired ? null : hard,
  };
}

/** Tooltip przycisku/chipa administratora: efekty (ze skalą tieru), utrzymanie, stan. */
function administratorTooltipText(st: CityAdministratorUiState): string {
  const tier = (st.tier >= 3 ? 3 : st.tier === 2 ? 2 : st.tier === 1 ? 1 : 0) as AdminTier;
  const skala = administratorTierScale(tier);
  const base = administratorBaseEffectsPct();
  const fmt = (v: number): string => String(Math.round(v * skala * 100) / 100).replace('.', ',');
  const lines = [
    `Administrator miasta (budynek administracyjny: poziom ${tier}, skala ×${String(skala).replace('.', ',')})`,
    `Korupcja −${fmt(base.korupcja)}% · Produkcja miasta +${fmt(base.produkcja)}% · Ściągalność podatków +${fmt(base.podatki)}%`,
    `Utrzymanie: ${st.upkeep} Pieniądza/turę ze skarbca państwa`,
    'Umożliwia automatyczną budowę budynków w tym mieście',
  ];
  if (st.hired) lines.push('Stan: ' + (st.working ? 'pracuje' : 'nie pracuje — brak środków w skarbcu państwa (brak efektów i autobudowy)'));
  return lines.join('\n');
}

function administratorHeaderHtml(city: City): string {
  if (!isMeCity(city.ownerId) || !cfg.getCityAdministratorState || !cfg.onHireAdministrator) return '';
  const st = cfg.getCityAdministratorState(city.id);
  if (!st) return '';
  const esc = (t: string): string => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  if (st.hired) {
    const icon = administratorIconHtml({ size: 16, state: st.working ? 'ok' : 'idle' });
    return `<button type="button" class="civ-v-w3-capital-btn civ-v-adm-btn is-hired${st.working ? '' : ' is-idle'}" id="civ-v-administrator" ` +
      `data-adm-state="${st.working ? 'working' : 'idle'}" title="${esc(administratorTooltipText(st))}">${icon}<span>Administrator ✓</span></button>`;
  }
  const blocked = cityAdministratorPanelModel(st, '').blockReasonText !== null;
  const icon = administratorIconHtml({ size: 16, state: blocked ? 'off' : 'ok' });
  const title = blocked
    ? (st.blockReasonText ?? '')
    : `Wybierz administratora miasta — koszt ${st.hireCost} Pieniądza, utrzymanie ${st.upkeep} Pieniądza na turę`;
  return `<button type="button" class="civ-v-w3-capital-btn civ-v-adm-btn" id="civ-v-administrator" data-adm-state="${blocked ? 'blocked' : 'available'}" ` +
    `${blocked ? 'disabled ' : ''}title="${esc(title)}">${icon}<span>Administrator +</span></button>`;
}

function isMeCity(ownerId: number): boolean {
  return cfg.isMe?.(ownerId) ?? (ownerId === 0);
}

// ---------------------------------------------------------------------------
// Data + production access (with graceful fallbacks)
// ---------------------------------------------------------------------------

let cachedData: GameData | null = null;
function gameData(): GameData | null {
  if (cfg.data) return cfg.data;
  if (cachedData) return cachedData;
  try { cachedData = loadGameData(); } catch { cachedData = null; }
  return cachedData;
}

const localProd = new Map<string, CityProduction>();
function getProd(cityId: string): CityProduction {
  if (cfg.getProduction) { const p = cfg.getProduction(cityId); if (p) return p; }
  return localProd.get(cityId) ?? { kolejka: [], postep: 0 };
}
function setProd(cityId: string, prod: CityProduction, notify = true): void {
  if (cfg.setProduction) cfg.setProduction(cityId, prod);
  else localProd.set(cityId, prod);
  if (notify) cfg.onChange?.(cityId);
}

/** Move a queued item (index>=1) up/down.  Index 0 (in progress) never moves. */
function moveQueueItem(prod: CityProduction, index: number, dir: -1 | 1): CityProduction {
  const j = index + dir;
  if (index < 1 || j < 1 || j >= prod.kolejka.length) {
    return {
      kolejka: [...prod.kolejka],
      postep: prod.postep,
      wstrzymana: prod.wstrzymana,
      rekrutacja: prod.rekrutacja ? [...prod.rekrutacja] : undefined,
    };
  }
  const k = [...prod.kolejka];
  const a = k[index] as ProductionItem;
  k[index] = k[j] as ProductionItem;
  k[j] = a;
  return {
    kolejka: k,
    postep: prod.postep,
    wstrzymana: prod.wstrzymana,
    rekrutacja: prod.rekrutacja ? [...prod.rekrutacja] : undefined,
  };
}

function copyCityProduction(prod: CityProduction): CityProduction {
  return {
    kolejka: [...prod.kolejka],
    postep: prod.postep,
    wstrzymana: prod.wstrzymana,
    rekrutacja: prod.rekrutacja ? [...prod.rekrutacja] : undefined,
  };
}

/** Przesuń pozycję kolejki rekrutacji w górę/dół. */
function moveRecruitQueueItem(prod: CityProduction, index: number, dir: -1 | 1): CityProduction {
  const rq = prod.rekrutacja ?? [];
  const j = index + dir;
  if (index < 0 || j < 0 || index >= rq.length || j >= rq.length) {
    return copyCityProduction(prod);
  }
  const next = [...rq];
  const a = next[index] as ProductionItem;
  next[index] = next[j] as ProductionItem;
  next[j] = a;
  return {
    kolejka: [...prod.kolejka],
    postep: prod.postep,
    wstrzymana: prod.wstrzymana,
    rekrutacja: next.length ? next : undefined,
  };
}

/** Przenieś pozycję kolejki rekrutacji na inny indeks. */
function reorderRecruitQueueItem(prod: CityProduction, fromIndex: number, toIndex: number): CityProduction {
  const rq = prod.rekrutacja ?? [];
  const len = rq.length;
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= len || toIndex >= len || fromIndex === toIndex) {
    return copyCityProduction(prod);
  }
  const next = [...rq];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) return copyCityProduction(prod);
  next.splice(toIndex, 0, moved);
  return {
    kolejka: [...prod.kolejka],
    postep: prod.postep,
    wstrzymana: prod.wstrzymana,
    rekrutacja: next.length ? next : undefined,
  };
}

/** Przenieś pozycję kolejki (indeks ≥ 1) na inny indeks w tej samej kolejce. */
function reorderQueueItem(prod: CityProduction, fromIndex: number, toIndex: number): CityProduction {
  const len = prod.kolejka.length;
  if (fromIndex < 1 || toIndex < 1 || fromIndex >= len || toIndex >= len || fromIndex === toIndex) {
    return copyCityProduction(prod);
  }
  const k = [...prod.kolejka];
  const [moved] = k.splice(fromIndex, 1);
  if (!moved) return copyCityProduction(prod);
  k.splice(toIndex, 0, moved);
  return {
    kolejka: k,
    postep: prod.postep,
    wstrzymana: prod.wstrzymana,
    rekrutacja: prod.rekrutacja ? [...prod.rekrutacja] : undefined,
  };
}

function bindRecruitQueueDragReorder(
  sc: HTMLElement, city: City, onMutated: (() => void) | undefined, ownerId: number,
  queueSnapshot: readonly { item: ProductionItem; id: string; nazwa: string; koszt: number; manpowerCostPaid?: number }[],
): void {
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
    if (!isRecruitmentQueueSnapshotCurrent(city, ownerId, queueSnapshot, sc)) { dragFromIndex = null; clearDropMarks(); return; }
    e.preventDefault();
    const row = (e.target as HTMLElement).closest<HTMLElement>('.qitem[data-recruit-idx]');
    clearDropMarks();
    if (row) row.classList.add('is-drop-target');
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  });

  sc.addEventListener('drop', (e) => {
    e.preventDefault();
    if (dragFromIndex === null) return;
    if (!isRecruitmentQueueSnapshotCurrent(city, ownerId, queueSnapshot, sc)) { dragFromIndex = null; clearDropMarks(); return; }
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
    setProd(city.id, reorderRecruitQueueItem(getProd(city.id), dragFromIndex, toIndex));
    dragFromIndex = null;
    clearDropMarks();
    rerender();
    onMutated?.();
  });
}

function bindBuildQueueDragReorder(sc: HTMLElement, city: City): void {
  let dragFromIndex: number | null = null;

  const clearDropMarks = (): void => {
    sc.querySelectorAll('.qitem.is-drop-target').forEach(node => node.classList.remove('is-drop-target'));
    sc.querySelectorAll('.qitem.is-dragging').forEach(node => node.classList.remove('is-dragging'));
  };

  sc.querySelectorAll<HTMLElement>('.qitem[data-queue-idx]').forEach(row => {
    row.setAttribute('draggable', 'true');

    row.addEventListener('dragstart', (e) => {
      if ((e.target as HTMLElement).closest('button')) {
        e.preventDefault();
        return;
      }
      const idx = Number(row.dataset.queueIdx);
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
    const row = (e.target as HTMLElement).closest<HTMLElement>('.qitem[data-queue-idx]');
    clearDropMarks();
    if (row) row.classList.add('is-drop-target');
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  });

  sc.addEventListener('drop', (e) => {
    e.preventDefault();
    if (dragFromIndex === null) return;
    const row = (e.target as HTMLElement).closest<HTMLElement>('.qitem[data-queue-idx]');
    if (!row) {
      clearDropMarks();
      return;
    }
    const toIndex = Number(row.dataset.queueIdx);
    if (!Number.isFinite(toIndex) || toIndex === dragFromIndex) {
      clearDropMarks();
      return;
    }
    setProd(city.id, reorderQueueItem(getProd(city.id), dragFromIndex, toIndex));
    dragFromIndex = null;
    clearDropMarks();
    rerender();
  });
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const CP_EMOJI_DETECT =
  /[\u{1F300}-\u{1FAFF}\u2600-\u27BF✓⚠★⚔⚖👤👥🍞🌾🔥💀😊⏱📈🛕🎭🏛🛠🛡]/u;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, html?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) {
    n.innerHTML = (cls?.includes('dc-h') || CP_EMOJI_DETECT.test(html)) ? cpInlineIcons(html) : html;
  }
  return n;
}
function signed(n: number): string { return signedPl(n); }
function tury(n: number): string {
  const a = Math.abs(n), m10 = a % 10, m100 = a % 100;
  if (a === 1) return 'tura';
  if (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) return 'tury';
  return 'tur';
}
/** Etykieta ETA budowy — null → „brak Pracy”. */
function formatBuildEtaLabel(turns: number | null, prefix = '~'): string {
  if (turns === null) return 'brak Pracy';
  return `${prefix}${turns} ${tury(turns)}`;
}

/**
 * Kumulatywny ETA pozycji kolejki (indeks ≥ 1): kiedy pozycja będzie gotowa,
 * licząc od bieżącej tury przy stałym dopływie Pracy. Building speed applies only
 * to building entries; legacy unit entries retain the base rate.
 * Gdy produkcja wstrzymana — null (nie da się oszacować kolejki).
 */
function queueItemCumulativeEta(
  prod: CityProduction,
  queueIndex: number,
  pracaPerTurn: number,
  buildingPracaPerTurn = pracaPerTurn,
): number | null {
  if (!(pracaPerTurn > 0) || queueIndex < 1) return null;
  if (prod.wstrzymana === true) return null;
  const front = frontItem(prod);
  let sum = 0;
  if (front) {
    const frontPraca = front.kind === 'budynek' ? buildingPracaPerTurn : pracaPerTurn;
    if (!(frontPraca > 0)) return null;
    const rem = etaTurns(front.koszt, prod.postep, frontPraca);
    if (rem === null) return null;
    sum += rem;
  }
  for (let i = 1; i < queueIndex; i++) {
    const it = prod.kolejka[i] as ProductionItem;
    const itemPraca = it.kind === 'budynek' ? buildingPracaPerTurn : pracaPerTurn;
    if (!(itemPraca > 0)) return null;
    sum += Math.max(1, Math.ceil(it.koszt / itemPraca));
  }
  const cur = prod.kolejka[queueIndex] as ProductionItem;
  const curPraca = cur.kind === 'budynek' ? buildingPracaPerTurn : pracaPerTurn;
  if (!(curPraca > 0)) return null;
  sum += Math.max(1, Math.ceil(cur.koszt / curPraca));
  return sum;
}

/** ETA samego budynku w kolejce (bez oczekiwania na poprzednie). */
function queueItemOwnEta(koszt: number, pracaPerTurn: number): number | null {
  return etaTurns(koszt, 0, pracaPerTurn);
}

/** Font scale (px on the root); module-level so it persists across re-renders. */
const SCALES: ReadonlyArray<{ label: string; px: number }> = UI_PARAMS.panel_miasta.font_scale;
let scalePx = UI_PARAMS.panel_miasta.font_scale_domyslna_px;

/** B: podgląd całej epoki (badania) na dole listy budynków — niezależnie od tech w sandboxie. */
let showEraBuildingPreview = false;
try {
  showEraBuildingPreview = sessionStorage.getItem('civ-bld-era-preview') === '1';
} catch { /* ignore */ }

function setShowEraBuildingPreview(on: boolean): void {
  showEraBuildingPreview = on;
  try {
    sessionStorage.setItem('civ-bld-era-preview', on ? '1' : '0');
  } catch { /* ignore */ }
}

/**
 * Domyslny podzial Daniny netto nowego miasta — MUSI byc zgodny z
 * DEFAULT_PODZIAL_HANDLU w game/cities.ts oraz z econ-params.json.
 * 60% Nauka / 30% Skarbiec / 10% Zamoznosc (decyzja wlasciciela 2026-11-14,
 * R-WEB-SETTINGS-DEFAULT-TAX-SPLIT-30-60-10-Q1; poprzednio 20/60/20).
 */
const DEFAULT_PODZIAL_HANDLU: PodzialHandluSplit = {
  procentPieniadz: 30,
  procentNauka: 60,
  procentLuksus: 10,
};

/** Domyslny podzial Pracy (50% budynki / 50% pula) — lustro DEFAULT_PODZIAL_PRACY z game/cities.ts. */
const DEFAULT_PODZIAL_PRACY: PodzialPracySplit = { procentBudynki: 50 };

/** Etykieta suwaka handlu karmiącego pulę zamożności (UI — bez „Społ.” / „Wealth”). */
const HANDEL_ZAMOZNOSC_LABEL = 'Zamożność';

/**
 * Wyświetlana etykieta grupy budynków (klucz `grupa` z danych bez zmian).
 * Jedna funkcja dla wszystkich miejsc pokazujących grupę graczowi.
 */
const BUILDING_GROUP_DISPLAY_LABEL: Readonly<Record<string, string>> = {
  'Handel i pieniądz': 'Podatek i pieniądz',
};
const buildingGroupDisplayLabel = (grupa: string): string =>
  BUILDING_GROUP_DISPLAY_LABEL[grupa] ?? grupa;

/**
 * Tymczasowy placeholder UI — docelowo korupcja z silnika (dystans od stolicy, liczba miast, cap).
 * TODO(produkt): pełny model korupcji — od czego zależy, czy gracz może redukować (budynek, tech, porządek).
 */
const HANDEL_KORUPCJA_PCT_PLACEHOLDER = 5;

interface HandelChipEstimates {
  brutto: number;
  korupcja: number;
  netto: number;
  skarb: number;
  nauka: number;
  zam: number;
}

/** Szacunek strumieni handlu do chipów (netto po korupcji, potem split suwaków). */
function estimateHandelChips(view: CityView | null, split: PodzialHandluSplit): HandelChipEstimates {
  const zero = { brutto: 0, korupcja: 0, netto: 0, skarb: 0, nauka: 0, zam: 0 };
  if (!view) return zero;

  let nettoEst = 0;
  if (split.procentNauka > 0) {
    nettoEst = Math.round(view.nauka * (100 / split.procentNauka));
  } else if (split.procentPieniadz > 0) {
    nettoEst = Math.round(view.pieniadz * (100 / split.procentPieniadz));
  }

  const k = HANDEL_KORUPCJA_PCT_PLACEHOLDER / 100;
  const brutto = k < 1 ? Math.round(nettoEst / (1 - k)) : nettoEst;
  const korupcja = Math.max(0, brutto - nettoEst);
  const netto = Math.max(0, brutto - korupcja);

  return {
    brutto,
    korupcja,
    netto,
    skarb: Math.floor(netto * split.procentPieniadz / 100),
    nauka: Math.floor(netto * split.procentNauka / 100),
    zam: Math.floor(netto * split.procentLuksus / 100),
  };
}

type CityWithSliders = City & {
  podzialHandlu?: PodzialHandluSplit;
  podziałHandlu?: PodzialHandluSplit;
  podzialPracy?: PodzialPracySplit;
  podziałPracy?: PodzialPracySplit;
};

function readPodzialHandlu(city: City, data: GameData | null): PodzialHandluSplit {
  const fromHook = cfg.getPodzialHandlu?.(city.id);
  if (fromHook) return normalizePodzialHandlu(fromHook);
  const ownerDefault = readOwnerDefaultPodzialHandlu(city, data);
  return resolveCityPodzialHandlu(city, ownerDefault);
}

function readOwnerDefaultPodzialHandlu(city: City, data: GameData | null): PodzialHandluSplit {
  const fromHook = cfg.getOwnerDefaultPodzialHandlu?.(city.ownerId);
  if (fromHook) return normalizePodzialHandlu(fromHook);
  if (data) {
    const params = buildEconParams(data, cfg.difficulty ?? 'normal');
    return normalizePodzialHandlu({
      procentPieniadz: params.suwaakHandelPieniadz,
      procentNauka: params.suwaakHandelNaukaDefault,
      procentLuksus: params.suwaakHandelLuksus,
    });
  }
  return { ...DEFAULT_PODZIAL_HANDLU };
}

function readPodzialPracy(city: City, data: GameData | null): PodzialPracySplit {
  const fromHook = cfg.getPodzialPracy?.(city.id);
  if (fromHook) return { procentBudynki: clampPodzialPracyBudynkiPercent(fromHook.procentBudynki) };
  const ext = city as CityWithSliders;
  const stored = ext.podzialPracy ?? ext.podziałPracy;
  if (stored) return { procentBudynki: clampPodzialPracyBudynkiPercent(stored.procentBudynki) };
  if (data) {
    const params = buildEconParams(data, cfg.difficulty ?? 'normal');
    return { procentBudynki: clampPodzialPracyBudynkiPercent(params.suwaakPracaBudynki) };
  }
  return { procentBudynki: clampPodzialPracyBudynkiPercent(DEFAULT_PODZIAL_PRACY.procentBudynki) };
}

// ---------------------------------------------------------------------------
// Yield computation (mirrors turn-economy.advanceCityEconomy per city)
// ---------------------------------------------------------------------------

interface CityView {
  praca: number; pieniadz: number; nauka: number; kultura: number;
  /** PYTANIE-85: bilans lokalny = produkcja − racje (wyświetlany jako żywność netto). */
  zywnoscNetto: number;
  /** Produkcja brutto żywności (pola + budynki, przed racjami). */
  zywnoscBrutto: number;
  kosztRacji: number;
  /** Epoka cywilizacji właściciela miasta — mnożnik zużycia obywateli (R-WEB-CITIZEN-CONSUMPTION-ERA-MULT-Q1). */
  ownerEra: number;
  bilansLokalny: number;
  poziomRacji: PoziomRacji;
  wzrostProcent: number;
  growthBreakdown: GrowthPercentBreakdown;
  wzrostUlamkowy: number;
  /** Spichlerz w DOWOLNYM tierze (I lub II) — R-SPICHLERZ-CAP-LUDNOSCI-ETAP 2026-08-09. */
  maSpichlerz: boolean; maAkwedukt: boolean;
  /**
   * Max ludność BEZ Akweduktu, uwzględniając Spichlerz tego miasta (drabinka
   * R-SPICHLERZ-CAP-LUDNOSCI-ETAP, Maciej 2026-08-09): 5 bez żadnego budynku, 8 ze
   * Spichlerzem — NIE sztywny parametr `akweduktProgLudnosci` (5).
   */
  popCapBezAkweduktu: number;
  /** Twardy cap ludności ze Spichlerzem, ale bez Akweduktu (parametr gry, normal=8). */
  popCapSpichlerz: number;
  /** Max ludność z Akweduktem (parametr gry, normal=20). */
  popCapZAkweduktem: number;
  /** Aktualny cap dla tego miasta. */
  popCapAktualny: number;
  /** Wzrost zablokowany — ludność ≥ aktualny cap. */
  atPopCap: boolean;
  /**
   * R-ZUZYCIE-SUROWCOW-OBYWATELE (Maciej 2026-08-10): pokrycie zużycia surowców budowlanych
   * obywateli tego miasta w bieżącej epoce — magazyn centralny imperium.
   */
  citizenUpkeep: CitizenUpkeepCoverage;
}

/** Snapshot imperium do paska zasobów w widoku miasta (spójny z HudState). */
export interface EmpireHudSnap {
  /** Pula Pracy imperium (zapas — załóż miasto, ulepszenia / projekty mapy). */
  pracaPool?: number;
  /** Suma Pracy / turę (wszystkie miasta), NETTO — już po odjęciu `pracaUpkeep`. */
  pracaRate?: number;
  /** Civ-wide utrzymanie Pracy za ulepszenia surowcowe terenu (tartak/kamieniołom/
   *  glinianka/kopalnie/warzelnia soli/stadnina), już wliczone (odjęte) w `pracaRate`. */
  pracaUpkeep?: number;
  /** R-WEB-HUD-GROSS-NET-REST-Q1: koszt auto-ulepszeń / Cudów na mapie (ostatnia tura) — składniki BRUTTO Pracy jak w HUD. */
  pracaAutoUlepszeniaKoszt?: number;
  pracaCudaKoszt?: number;
  /** R-WEB-HUD-GROSS-NET-REST-Q1: nadwyżka żywności miast → centrala (BRUTTO Spichlerza) — jak w HUD. */
  zywnoscWplywMiast?: number;
  zloto?: number;
  zlotoRate?: number;
  nauka?: number;
  naukaRate?: number;
  zywnoscReserve?: number;
  zywnoscRate?: number;
  kulturaRate?: number;
  /** Kultura nagromadzona całej cywilizacji (ZAPAS, nie tempo — jak na HUD mapy). */
  kultura?: number;
  /** Suma wiernych religii państwa (imperium). */
  religionStock?: number;
  /** Suma szerzenia wiernych / turę (wszystkie miasta). */
  religionRate?: number;
  stateReligion?: string | null;
  religionSharePct?: number;
  /** Rozbicie skarbca imperium (jak HUD — bilans netto / turę). */
  bogactwoWplywyBrutto?: number;
  bogactwoHandel?: number;
  bogactwoUtrzymanieBudynkow?: number;
  bogactwoUtrzymanieSurowcowBudynkow?: Record<string, number>;
  bogactwoUtrzymanieJednostek?: number;
  /** R-WEB-UI-ADMINISTRATOR-ICON-EVERYWHERE-Q1: utrzymanie administratorow (miast + ulepszen) / ture, juz w bilansie. */
  bogactwoUtrzymanieAdministratorow?: number;
  bogactwoRate?: number;
}

/** Bilans pieniędzy jednego miasta — tylko przychody/koszty tego grodu. */
export interface CityMoneySnap {
  /** Wpływ do skarbca imperium z tego miasta / turę. */
  doSkarbca: number;
  /** Pieniądz brutto (pola + budynki) przed mnożnikiem zamożności. */
  pieniadzBrutto: number;
  /** Mnożnik zamożności W tej tury. */
  wealthMnoznik: number;
  /** Dochód ze szlaków handlowych (doliczany do skarbca). */
  handelZeSzlakow: number;
  /** Utrzymanie budynków w tym mieście / turę. */
  utrzymanieBudynkow: number;
  /** Utrzymanie surowców budynków w tym mieście / turę (magazyn państwa). */
  utrzymanieSurowcowBudynkow?: Record<string, number>;
  /** Utrzymanie jednostek na heksie miasta (garnizon) / turę. */
  utrzymanieGarnizonu: number;
  /** R-WEB-UI-ADMINISTRATOR-ICON-EVERYWHERE-Q1: utrzymanie administratora miasta + ulepszen (0 gdy brak / nie pracuje). */
  utrzymanieAdministratora?: number;
  /** Nauka / turę z tego miasta (informacyjnie). */
  nauka: number;
}
function isCapital(city: City): boolean {
  const all = cfg.getCities?.();
  if (!all || all.length === 0) return true;
  const first = all.find(c => c.ownerId === city.ownerId);
  return first ? first.id === city.id : true;
}
function territoryNodesForPanel() {
  const all = cfg.getCities?.();
  return all ? buildTerritoryNodesFromCities(all) : undefined;
}

function computeView(city: City, map: GameMap, data: GameData): CityView | null {
  try {
    const params = buildEconParams(data, cfg.difficulty ?? 'normal');
    const built = cfg.getBuiltBuildingIds?.(city.id) ?? [];
    // R-SPICHLERZ-CAP-LUDNOSCI-ETAP (2026-08-09, runda 2, B1): dowolny tier (I lub II) —
    // ulepszenie do Spichlerz II usuwa 'spichlerz' z built (upgradeFrom w buildings.json),
    // więc samo `built.includes('spichlerz')` gubi cap 8 po ulepszeniu.
    const maSpichlerz = cityHasSpichlerzBuilding(built);
    const maStudnia = built.includes('studnia');
    const maAkwedukt = built.includes('akwedukt');
    const maLaznia = built.includes('laznia_publiczna');
    const maSpichlerzII = built.includes('spichlerz_ii');
    // P-HEKS-SPOR-SASIAD runda 2 nota A: excludeHexKeys tak samo jak silnik tury /
    // overlay 👤 (getWorkedTiles) -- bez tego panel liczyl A=4/B=2 zamiast A=3/B=2.
    const worked = cityWorkedTilesForEconomy(city, map, territoryNodesForPanel(), cfg.getExcludeHexKeys?.(city.id), cfg.getEpoch?.(city.ownerId) ?? 1);
    const healthBd = computeCityHealthBreakdown(
      city.population,
      worked,
      built,
      data.societyParams,
      cfg.difficulty ?? 'normal',
      { city, map },
    );
    const zdrowie = healthBd.total;
    const ownerDefaultPodzial = readOwnerDefaultPodzialHandlu(city, data);
    const econCity = toEconomyCity(
      city, params, isCapital(city), zdrowie,
      { maSpichlerz, maAkwedukt },
      ownerDefaultPodzial,
      undefined,
      cfg.getCivKey?.(city.ownerId),
    );
    // #17 fix: base ctx miał flagi budynków/Waluty/bonusów cyw. na sztywno false/1/undefined,
    // więc Bilans plonów pomijał Młyn/Cegielnię/Targowisko/Bibliotekę/Mennicę, Walutę i bonusy
    // cyw. — panel pokazywał inne liczby niż silnik (turn-economy.ts tickCityEconomy). Odtwarzamy
    // tu dokładnie tę samą budowę kontekstu co silnik, z tych samych hooków co reszta panelu
    // (getBuiltBuildingIds/getUnlockedTechs/getCivKey/getCivBonusy używane już np. w buildHandelDetailCard).
    const techs = cfg.getUnlockedTechs?.(city.ownerId) ?? [];
    const walutaOdkryta = techs.includes('Waluta') || techs.includes('waluta');
    // R-WEB-MINT-CAPITAL-ONLY-Q1 (odp. 8A): Mennica liczy się tylko z AKTUALNEJ stolicy
    // (ownerHasMennica), bonus działa na całą cywilizację.
    // PYTANIE 83=B: budynek "stoi" nawet bez złota (nie burzymy go), ale EFEKT
    // (mnożnik) śpi bez aktualnego dostępu do złota -- dokładnie
    // ownersWithMennica z turn-economy.ts && resolveOwnerZlotoAccess. ctx.maMennica poniżej idzie właśnie do
    // cityYieldPerTurn tak samo jak silnik, więc musi być tym samym warunkiem.
    const maMennica = ownerHasMennica(city.ownerId) && (cfg.getOwnerHasZlotoAccess?.(city.ownerId) ?? true);
    const civKey = cfg.getCivKey?.(city.ownerId);
    const { handel: civHandelMult, nauka: civNaukaMult } =
      civEconomyYieldMultipliers(cfg.getCivBonusy?.(city.ownerId) ?? []);
    // R-WEB-CITY-ADMINISTRATOR-Q1 r2 (zarzut 4): działający administrator miasta — Praca +3% i ściągalność
    // podatków +3% (× tier) tą samą funkcją co silnik (turn-economy.ts), żeby Bilans plonów zgadzał się z HUD/tickiem.
    const administratorEfekty = administratorEffectsFor(city, built);
    const base: CityYieldContext = {
      administratorProdukcjaMult: administratorEfekty.produkcjaMult,
      administratorPodatkiMult: administratorEfekty.podatkiMult,
      wojskoZuzycieZywnosci: 0, strataFraction: 0,
      maMlyn: built.includes('mlyn'),
      maCegielnia: built.includes('cegielnia'),
      maTargowisko: built.includes('targowisko'),
      maBiblioteka: built.includes('biblioteka'),
      maAkademia: built.includes('akademia'),
      // Efekt 1 SCALONY: maMennica jest jednym z dwoch warunkow bramki w
      // cityYieldPerTurn (razem z walutaOdkryta) -- osobne pole `mennicaMnoznik`
      // (mnoznik TYLKO na strumien Pieniadza) zostalo usuniete 2026-07-25.
      maMennica,
      walutaOdkryta,
      civHandelMult,
      civNaukaMult,
      // Zadanie 2 (2026-07-23): Garncarnia +Zywnosc% LOKALNIE -- liczba sztuk w TYM miescie.
      liczbaGarncarni: built.filter(id => id === 'garncarnia').length,
    };
    const ctx: CityYieldContext = { ...base, ...(cfg.getCityBuildingFlags?.(city.id) ?? {}) };
    // Naprawa 2026-07-25: plony budynkow (Praca/Pieniadz/Zywnosc/Nauka/Kultura) -- ta sama
    // funkcja co silnik (turn-economy.ts), zeby "Bilans plonow" nie pokazywal 0 z budynkow.
    const era = cfg.getEpoch?.(city.ownerId) ?? 1;
    const cityBuildings = cityBuildingEntriesFromBuiltIds(built, data.buildings as unknown as BuildingRecord[], era, techs);
    const y = cityYieldPerTurn(econCity, worked, cityBuildings, params, ctx);
    // Porządek (B2-Q6): silnik mnoży plony PO cityYieldPerTurn, PRZED Wealth/splitPraca
    // (turn-economy.ts applyOrderYieldMults) — panel musi odtworzyć to samo, inaczej
    // Bilans plonów rozjeżdża się z silnikiem gdy miasto ma karę/bonus Porządku.
    const orderMult = cfg.getOrderYieldMults?.(city.id);
    if (orderMult) {
      if (orderMult.productionMult !== 1) y.praca *= orderMult.productionMult;
      if (orderMult.pieniadzMult !== 1) y.pieniadz *= orderMult.pieniadzMult;
      if (orderMult.naukaMult !== 1) y.nauka *= orderMult.naukaMult;
      if (orderMult.kulturaMult !== 1) y.kultura *= orderMult.kulturaMult;
    }
    y.praca = cityPracaInteger(y.praca);
    // Naprawa P-SPICHLERZ-PANEL-VS-SILNIK-ROZJAZD-BILANS (2026-08-13): `y.zywnosc` to martwe,
    // przedwerbjne pole modelu konsumpcji (flat 1 zywnosc/mieszkanca/ture), niezalezne od
    // dzisiejszego systemu Wyzywienia V85 (Racje) -- czytanie go tu powodowalo PODWOJNE odjecie
    // zuzycia zywnosci (raz przez ten martwy model, drugi raz przez `kosztRacji` liczony nizej).
    // Silnik tury (`turn-economy.ts` `previewCityEconomy`/`advanceCityEconomy`) poprawnie czyta
    // `y.zywnoscBrutto` (produkcja PRZED odjeciem konsumpcji) -- panel musi robic to samo.
    // EN: `y.zywnosc` is a dead, pre-V85 consumption-model field (flat 1 food/citizen/turn),
    // independent of today's V85 Rations system -- reading it here double-subtracted food
    // consumption (once via that dead model, again via `kosztRacji` computed below). The turn
    // engine correctly reads `y.zywnoscBrutto` (production BEFORE consumption); panel must match.
    const zywnoscBrutto = y.zywnoscBrutto;
    const rationParams = buildRationParams(data.econParams, cfg.difficulty ?? 'normal');
    const poziomRacji = getCityRationLevel(city);
    const allCities = cfg.getCities?.() ?? [];
    // R-WEB-SPICHLERZ-HUD-PARAMS-Q1: te same parametry zużycia co silnik (econ-params wg trudności).
    const spichlerzDrain = paySpichlerzDrainForCity(
      allCities,
      city.ownerId,
      built,
      true,
      loadSpichlerzDrainParams(data.econParams as unknown as RawConverterParamsJson, cfg.difficulty ?? 'normal'),
    );
    const spichlerzState = resolveSpichlerzCityBonusState(built, spichlerzDrain);
    const kosztRacji = computeCityRationCost(
      city.population,
      poziomRacji,
      rationParams,
      spichlerzState,
      cfg.getEpoch?.(city.ownerId) ?? 1,
    );
    const bilansLokalny = zywnoscBrutto - kosztRacji;
    const { state: ordState } = resolveOrderState(city, data);
    const ws = city.wealthState ?? freshWealthState();
    // R-ZUZYCIE-SUROWCOW-OBYWATELE N5 runda 4 (Maciej 2026-08-11, Evaluator): TA SAMA
    // rozstrzygnięta wartość co blok Szczęścia (resolveOrderState → citizenUpkeep) — brak
    // podwójnego, potencjalnie rozjeżdżającego się liczenia. BEZ fallbacku — `resolveOrderState`
    // ma dokładnie DWIE ścieżki powrotu (gałąź `fromEngine: true`, spread `...live`, oraz
    // `computed` z `computeOrderStateLocal`) i OBIE zawsze wypełniają `citizenUpkeep` (silnik w
    // `main.ts` ustawia je bezwarunkowo w `cityOrderState.set(...)`, `computeOrderStateLocal`
    // ma własny fallback `?? computeCitizenResourceDrain(...)` — patrz linia ok. 2938 niżej), więc
    // martwy tu fallback `resolveCitizenResourceCoverage(...)` (stara binarna reguła magazyn>0)
    // NIGDY się nie wykonywał — usunięty; `!` bo pole jest opcjonalne tylko w TYPIE `OrderState`
    // (kompat wstecz), nie w praktyce tego wywołania.
    // EN: dead fallback removed — `resolveOrderState` always populates `citizenUpkeep` on both
    // return paths, so `resolveCitizenResourceCoverage(...)` here never actually ran; `!` because
    // the field is optional only in the `OrderState` TYPE (back-compat), not in practice here.
    const citizenUpkeep = ordState.citizenUpkeep!;
    // R-WEB-UI-CITYPANEL-CIV-COMPONENT-Q52-NEUTRAL-Q1 (#406): wzrost i limit jak w silniku (main.ts,
    // growthCivMap) -- rywal tej samej cywilizacji co gracz ma klucz neutralny (składnik „Cywilizacja” = 0).
    // Premia trudności AI zostaje na surowym kluczu (silnik: difficultyCivByOwnerId = ownerCivMap).
    const rawCivKeyForGrowth = cfg.getCivKey?.(city.ownerId) ?? null;
    const rawGrowthBreakdown = computeGrowthPercentV85({
      population: city.population,
      poziomRacji,
      zdrowie,
      szczescieNetto: ordState.szczescie ?? 0,
      wealthPoziom: ws.poziom ?? 0,
      spichlerzState,
      civKey: growthCivKeyForOwner(city.ownerId, oid => cfg.getCivKey?.(oid), cfg.humanOwnerIds ?? [0]),
      difficultyCivKey: rawCivKeyForGrowth,
      ownerEra: cfg.getEpoch?.(city.ownerId) ?? 1,
      isHumanOwner: cfg.humanOwnerIds?.includes(city.ownerId) ?? city.ownerId === 0,
      difficulty: cfg.getDifficulty?.() ?? 'normal',
      rationParams,
      citizenResourceGrowthPct: citizenUpkeep.growthPctDelta,
    });
    const growthPace = cfg.getWzrostLudnosciPace?.() ?? 'wysoki';
    const growthPaceMultiplier = WZROST_LUDNOSCI_PACE[growthPace];
    const pacedGrowthTotal = applyPopulationGrowthPace(rawGrowthBreakdown.total, growthPace);
    const growthBreakdown = {
      ...rawGrowthBreakdown,
      total: pacedGrowthTotal,
      paceMultiplier: growthPaceMultiplier,
      paceDelta: pacedGrowthTotal - rawGrowthBreakdown.total,
      paceBaseTotal: rawGrowthBreakdown.total,
    };
    // B3 (R-SPICHLERZ-CAP-LUDNOSCI-ETAP runda 2): "bez Akweduktu" musi liczyć AKTUALNY
    // cap uwzględniający Spichlerz tego miasta (5 albo 8) — NIE sztywny param 5, bo dla
    // miasta z Akweduktem I Spichlerzem to dawało fałszywe "bez niego max 5" (realnie 8).
    const popCapDisplay = cityPopulationCapDisplay({
      maAkwedukt, maSpichlerz, maSpichlerzII, maStudnia, maLaznia,
      civKey: rawCivKeyForGrowth,
    }, params);
    const { popCapBezAkweduktu, popCapSpichlerz, popCapZAkweduktem, popCapAktualny } = popCapDisplay;
    const atPopCap = city.population >= popCapAktualny;
    return {
      praca: y.praca, pieniadz: y.pieniadz, nauka: y.nauka, kultura: y.kultura,
      zywnoscNetto: bilansLokalny,
      zywnoscBrutto,
      kosztRacji,
      ownerEra: cfg.getEpoch?.(city.ownerId) ?? 1,
      bilansLokalny,
      poziomRacji,
      wzrostProcent: growthBreakdown.total,
      growthBreakdown,
      wzrostUlamkowy: city.wzrostUlamkowy ?? 0,
      maSpichlerz, maAkwedukt,
      popCapBezAkweduktu,
      popCapSpichlerz,
      popCapZAkweduktem,
      popCapAktualny,
      atPopCap,
      citizenUpkeep,
    };
  } catch { return null; }
}

function ownerHasSpichlerz(ownerId: number): boolean {
  const cities = cfg.getCities?.() ?? [];
  for (const c of cities) {
    if (c.ownerId !== ownerId) continue;
    const ids = cfg.getBuiltBuildingIds?.(c.id) ?? [];
    if (ids.includes('spichlerz')) return true;
  }
  return false;
}

/**
 * Czy właściciel ma Mennicę zbudowaną w AKTUALNEJ stolicy (R-WEB-MINT-CAPITAL-ONLY-Q1, odp. 8A,
 * 2026-11-26). Bonus Waluta+Mennica działa na całą cywilizację, ale liczy się tylko z Mennicy
 * w stolicy. Stolica z tego samego źródła co silnik (cfg.getCapitalCityId = capitalCityIdForOwner
 * w main.ts, ten sam resolver co turn-economy ownersWithMennica()).
 */
function ownerHasMennica(ownerId: number): boolean {
  const capitalId = cfg.getCapitalCityId?.(ownerId) ?? null;
  if (!capitalId) return false;
  const ids = cfg.getBuiltBuildingIds?.(capitalId) ?? [];
  return ids.includes('mennica');
}

/**
 * Mennica stoi w mieście NIE będącym stolicą (osierocona po przeniesieniu/utracie stolicy).
 * Nie daje bonusu -- panel pokazuje to osobną etykietą zamiast „Bez Mennicy".
 */
function ownerHasOrphanMennica(ownerId: number): boolean {
  const capitalId = cfg.getCapitalCityId?.(ownerId) ?? null;
  const cities = cfg.getCities?.() ?? [];
  for (const c of cities) {
    if (c.ownerId !== ownerId || c.id === capitalId) continue;
    const ids = cfg.getBuiltBuildingIds?.(c.id) ?? [];
    if (ids.includes('mennica')) return true;
  }
  return false;
}

/**
 * Etykieta strumienia podatkowego miasta — zawsze "Podatek" (decyzja 2026-07-27).
 */
function daninaLabelForCity(_city: City): DaninaLabel {
  return daninaLabel();
}

/**
 * R-PRACA-JEDEN-PODZIAL-Q1 — JEDNA nazwa drugiego strumienia w calym UI.
 *
 * Przed tym tematem ta sama liczba nazywala sie w tym pliku „Ulepszenia",
 * „→ Pula Pracy imperium", „→ Pula imperium — zapas cywilizacji" i `doUlepszen`.
 * RUNDA 2 (F2): definicje przeniesione do `game/cities.ts`, bo runda 1 ujednolicila
 * TYLKO ten plik — `empireDetailPanel.ts` zostal z trzecia nazwa. Tu zostaja juz
 * wylacznie lokalne aliasy na to JEDNO zrodlo (krotsze w gestych szablonach).
 */
const PULA_LBL = PODZIAL_PRACY_PULA_LBL;
const PULA_LBL_PELNA = PODZIAL_PRACY_PULA_LBL_PELNA;
const PULA_TIP = PODZIAL_PRACY_PULA_TIP;

/**
 * R-PRACA-JEDEN-PODZIAL-Q1 — ROOT CAUSE osmiu nawrotow tego tematu byl TUTAJ:
 * pole nazywalo sie `doUlepszen`, a nioslo `doPuli` (cala pula imperium, ktora
 * finansuje TAKZE cuda na mapie, zakladanie miast i wycinke). Ta sama liczba
 * miala w tym pliku cztery rozne nazwy. Pole `doUlepszen` zostalo USUNIETE;
 * jedyna nazwa tej liczby to `doPuli` — identyczna jak w silniku
 * (`production.ts::splitPraca`). Nie wolno przywracac nazwy `doUlepszen` dla
 * czegokolwiek, co nie jest wprost budzetem ulepszen terenu.
 */
function cityPracaSplit(city: City, view: CityView, data: GameData | null): {
  total: number;
  doBudynkow: number;
  doPuli: number;
  pctBudynki: number;
  pctPuli: number;
  kolejkaPustaDoPuli: boolean;
} {
  const pctB = clampPodzialPracyBudynkiPercent(readPodzialPracy(city, data).procentBudynki);
  const split = splitPraca(view.praca, pctB / 100);
  // R-WEB-WORK-POOL-ACCUMULATES-DESPITE-100-BUILDINGS-Q1: przy pustej kolejce cala Praca miasta
  // ksiegowana jest w puli imperium (wyjatek silnika `pracaImperialPoolGain`) -- pokazujemy to
  // samo, zeby baner/chipy nie twierdzily "0 do puli", gdy pula rosnie.
  const prodNow = getProd(city.id);
  const routed = effectivePracaRouting(split, frontItem(prodNow) === null, prodNow.wstrzymana === true);
  return {
    total: split.total,
    doBudynkow: routed.doBudynkow,
    doPuli: routed.doPuli,
    pctBudynki: pctB,
    pctPuli: procentPuliImperiumZBudynkow(pctB),
    kolejkaPustaDoPuli: routed.kolejkaPustaDoPuli,
  };
}

/** R-WEB-UI-CITY-EMPTY-QUEUE-WORK-TO-POOL-HINT-Q1: tekst podpowiedzi (jedno zrodlo dla UI i testu). */
export const KOLEJKA_PUSTA_PRACA_DO_PULI_HINT = 'Kolejka pusta — Praca idzie do puli imperium';

/**
 * Bilans żywności miasta (PYTANIE-85: produkcja − racje).
 *
 * `maxSafe` (P-AUTO-WYZYWIENIE-PODWOJNY-BLAD, Bug #2): opcjonalny limit Spichlerza
 * (`cfg.getMaxSafePoziomRacji`) -- TEN SAM, którego suwak Wyżywienia już używa
 * (`Math.min(view.poziomRacji, maxSafe)`) do wyliczenia wyświetlanego poziomu.
 * Gdy podany i `view.poziomRacji` go przekracza, koszt racji jest przeliczany
 * do przyciętego poziomu (koszt jest LINIOWY w poziomie -- ta sama zależność co
 * `computeCityRationCost`, więc skalowanie proporcją daje identyczny wynik bez
 * potrzeby przekazywania tu `rationParams`/`spichlerzState`). Bez tego Bilans
 * pokazywał gorszy wynik niż to, co silnik i tak zagwarantuje auto-korektą na
 * koniec tury (Spichlerz >= 0) -- niespójne z suwakiem, który już liczył
 * przycięty poziom.
 * / EN: optional Spichlerz (granary) safety cap -- the SAME one the ration
 * slider already uses to clamp the displayed level. When given and
 * `view.poziomRacji` exceeds it, the ration cost is rescaled to the clamped
 * level (cost is LINEAR in level, same relationship as `computeCityRationCost`,
 * so a proportional scale gives an identical result without needing
 * `rationParams`/`spichlerzState` here). Without this, the Balance row showed a
 * worse number than what the engine guarantees via end-of-turn auto-correction
 * (Spichlerz >= 0) -- inconsistent with the slider, which already used the
 * clamped level.
 */
function cityFoodSplit(view: CityView, maxSafe?: number): { total: number; produkcja: number; racje: number; clamped: boolean } {
  const produkcja = Math.round(view.zywnoscBrutto);
  const effectiveLevel = maxSafe !== undefined ? Math.min(view.poziomRacji, maxSafe) : view.poziomRacji;
  const clamped = effectiveLevel < view.poziomRacji && view.poziomRacji > 0;
  if (!clamped) {
    const racje = Math.round(view.kosztRacji);
    const total = Math.round(view.bilansLokalny);
    return { total, produkcja, racje, clamped };
  }
  const racje = Math.round(view.kosztRacji * effectiveLevel / view.poziomRacji);
  const total = produkcja - racje;
  return { total, produkcja, racje, clamped };
}

/**
 * P-WZROSTPROCENT-SUROWY-POZIOM: WZROST% i jego rozbicie na składniki, przycięte do `maxSafe`
 * (limit Spichlerza) — analogicznie do `cityFoodSplit` powyżej (Bug #2, e4155972). Tylko składnik
 * „Wyżywienie" (racje) zależy od poziomu racji (`rationGrowthPercent` — czysty odczyt z tabeli,
 * bez `rationParams`/`spichlerzState`), więc pozostałe składniki (małe miasto, Spichlerz, zdrowie,
 * szczęście, cywilizacja) zostają bez zmian — przeliczamy tylko `racje` i `total`.
 * ⚠️ NIE wołać z gorącej ścieżki (`cityGrowthLive`/mousemove) bez `maxSafe` już policzonego przez
 * wywołującego — ta funkcja sama niczego nie liczy poza tanim odczytem z tabeli, ale `maxSafe`
 * (parametr) pochodzi z `cfg.getMaxSafePoziomRacji`, które jest kosztowne (pełny
 * `previewCityEconomy`) i celowo pomijane na tamtej ścieżce.
 * / EN: WZROST% and its breakdown, clamped to `maxSafe` (Spichlerz/granary limit) -- analogous to
 * `cityFoodSplit` above. Only the "Wyżywienie" (ration) component depends on the ration level
 * (`rationGrowthPercent` -- a plain table lookup), so the remaining components (small city,
 * Spichlerz, health, happiness, civilization) stay unchanged -- only `racje`/`total` are
 * recomputed. Do NOT call from the hot path (`cityGrowthLive`/mousemove) without `maxSafe`
 * already computed by the caller -- this function itself is cheap, but `maxSafe` comes from
 * `cfg.getMaxSafePoziomRacji`, which is expensive and deliberately skipped there.
 */
function clampedGrowthBreakdown(view: CityView, maxSafe?: number): GrowthPercentBreakdown {
  const bd = view.growthBreakdown;
  if (maxSafe === undefined) return bd;
  const effectiveLevel = Math.min(view.poziomRacji, maxSafe);
  if (effectiveLevel >= view.poziomRacji) return bd;
  const racje = rationGrowthPercent(effectiveLevel);
  const paceBaseTotal = (bd.paceBaseTotal ?? bd.total) - bd.racje + racje;
  const paceMultiplier = bd.paceMultiplier ?? 1;
  const total = applyPopulationGrowthPace(paceBaseTotal, paceMultiplier);
  return { ...bd, racje, total, paceBaseTotal, paceDelta: total - paceBaseTotal };
}

function wyzwienieSummaryLabel(level: PoziomRacji, params: ReturnType<typeof buildRationParams>, ownerEra = 1): string {
  // R-WEB-CITIZEN-CONSUMPTION-ERA-MULT-Q1: stawka z mnożnikiem epoki właściciela (jedna funkcja
  // `citizenConsumptionEraMultiplier`) — bez zaszytych liczb; mnożnik ×1 nie jest dopisywany.
  const mult = citizenConsumptionEraMultiplier(ownerEra);
  const cost = rationFoodCostPerPop(level, params) * mult;
  const grow = rationGrowthPercent(level, params);
  const growTxt = grow > 0 ? `+${grow}` : String(grow);
  const multTxt = mult === 1 ? '' : ` (epoka ${formatCitizenConsumptionMult(ownerEra)})`;
  return `${formatCitizenConsumptionNumber(cost)} 🍞/miesz./turę${multTxt} · ${growTxt}%`;
}

/** R-WEB-GROWTH-DIFFICULTY-BONUS-AI-INVERSE-AND-DESC-Q1 r2: etykieta składnika trudności wg właściciela miasta (gracz / AI). */
function trudnoscRowLabel(city: City): string {
  const isHuman = cfg.humanOwnerIds?.includes(city.ownerId) ?? city.ownerId === 0;
  return isHuman ? 'Trudność gracza' : 'Premia trudności (AI)';
}

function growthBreakdownRow(label: string, value: number, showZero = false): string {
  if (!showZero && value === 0) return '';
  const cls = value > 0 ? 'pos' : value < 0 ? 'neg' : 'muted';
  return `<div class="growth-bd-row ${cls}"><span>${label}</span><span>${signed(value)}%</span></div>`;
}

function fmtDecPl(n: number, digits = 2): string {
  return n.toFixed(digits).replace('.', ',');
}

function pluralTur(n: number): string {
  if (n === 1) return 'turę';
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'tury';
  return 'tur';
}

/** SPICH-AUTO-Q1: fed z ticku imperium — bez fałszywego „nakarmione” przy deficycie Spichlerza. */
function resolveCityFedForUi(
  cityId: string,
  foodSplitTotal: number,
  tick?: EmpireFoodTick | null,
): boolean {
  const row = tick?.perCityRows?.find(r => r.cityId === cityId);
  if (row !== undefined) return row.nakarmione === true;
  if (tick) return false;
  return foodSplitTotal >= 0;
}

function effectiveGrowthPctForUi(wzrostProcent: number, fed: boolean): number {
  return fed ? wzrostProcent : 0;
}

/** R-ETYKIETA-MIASTA-WZROST-PROCENT — WZROST% miasta dla plakietki na mapie świata. */
export interface CityGrowthLive {
  /**
   * WZROST% — procent przyrostu ludności NA TURĘ (jednostka: % ludności / turę).
   * Ujemny = miasto się kurczy (Wyżywienie < 1,5). Ta sama liczba, co wiersz „WZROST%”
   * w panelu tego miasta.
   */
  procentNaTure: number;
  /** false = głód (miasto nienakarmione w ostatnim ticku) — panel pokazuje wtedy „—”. */
  nakarmione: boolean;
}

/**
 * R-ETYKIETA-MIASTA-WZROST-PROCENT — WZROST% liczony NA ŻYWO, dla plakietki miasta na mapie
 * (`render/cities.ts` → `CityRenderOptions.getCityGrowth`).
 *
 * Zwraca tę samą liczbę, którą pokazuje wiersz „WZROST%” w panelu tego miasta:
 * `computeView(...).wzrostProcent` = `computeGrowthPercentV85().total`, czyli SUMĘ SZEŚCIU
 * składników (racje + małe miasto + spichlerz + zdrowie + szczęście + cywilizacja), PRZYCIĘTĄ
 * do `maxSafe` (limit Spichlerza) dokładnie tak samo jak panel — patrz P-WZROSTPROCENT-PLAKIETKA-ROZJAZD.
 * Wołanie tego samego `computeView`, z którego żyje panel, jest tu celowe i nie podlega
 * „optymalizacji” przez przepisanie wzoru: pierwsza próba naprawy tego zgłoszenia (wycofana) użyła
 * samego składnika racji `rationGrowthPercent(level)` — 1 z 6 — i mapa pokazałaby INNĄ liczbę niż
 * panel tego samego miasta.
 *
 * **Przycięcie do maxSafe (P-WZROSTPROCENT-PLAKIETKA-ROZJAZD):** ta funkcja jest hot path
 * (mousemove) i NIE WOLNO jej liczyć `maxSafe` samodzielnie (`getMaxSafePoziomRacjiForPlayerCity`
 * to pełny `previewCityEconomy` × 13 poziomów — patrz ostrzeżenie niżej). Zamiast tego czyta TANI
 * cache (`cfg.getCachedMaxSafePoziomRacji`), zapisywany przy każdym już wykonywanym liczeniu
 * maxSafe (panel, `applyLiveSafeRationForCity`) i czyszczony globalnie w `markCityStateDirty()`.
 * Brak wpisu w cache (jeszcze nic go nie zasiliło od ostatniego czyszczenia) → fallback do
 * surowej `view.wzrostProcent`, tak jak przed tą naprawą — nigdy awaria.
 *
 * ⚠️ Świadomie NIE korzysta z `getLastEmpireFoodTick(ownerId).perCityRows[].wzrostProcent`:
 * tamto jest migawką z KOŃCA tury (`_setLastEmpireFoodTicks` woła się wyłącznie z
 * `advanceEmpireFood`), więc rozjeżdża się z panelem, gdy gracz w trakcie tury ruszy suwak
 * Wyżywienia albo przestawi robotników.
 *
 * `nakarmione` to JEDYNE pole pochodzące z migawki końca tury — i tak być musi: „nakarmione”
 * rozstrzyga centrala żywności imperium na koniec tury i panel czyta DOKŁADNIE tę samą migawkę
 * (`resolveCityFedForUi`), więc plakietka i panel pozostają zgodne również w tym punkcie.
 */
export function cityGrowthLive(city: City, map: GameMap): CityGrowthLive | null {
  // Panel jeszcze nieskonfigurowany (boot: `cityRenderer.sync` leci ZANIM main.ts wywoła
  // `configureCityPanel`) — `computeView` policzyłoby wtedy z samych domyślnych zaślepek
  // (brak listy miast, brak budynków, brak hooków) i plakietka pokazałaby liczbę, której
  // panel NIE pokazuje. Lepiej nie pokazać nic: segment pojawi się przy pierwszym odświeżeniu
  // po konfiguracji, a błędna liczba nigdy nie trafi na ekran.
  if (!cfg.getCities) return null;
  const data = gameData();
  if (!data) return null;
  const view = computeView(city, map, data);
  if (!view) return null;
  const tick = cfg.getEmpireFoodTick?.(city.ownerId);
  // P-WZROSTPROCENT-PLAKIETKA-ROZJAZD: NIE liczymy maxSafe tu (to gorąca ścieżka --
  // mousemove nad żetonem miasta -> syncStatChips -> getCityGrowth; pełny
  // previewCityEconomy x13 poziomów, bez memoizacji, byłby prawie zawsze wyrzucaną
  // pracą). Zamiast tego czytamy TANI cache zasilany przy okazji już wykonywanych
  // liczeń (panel, applyLiveSafeRationForCity) -- patrz cfg.getCachedMaxSafePoziomRacji.
  // Brak wpisu (cache jeszcze pusty od ostatniego markCityStateDirty) -> fallback do
  // surowej wartości, tak jak przed tą naprawą.
  // / EN: we do NOT compute maxSafe here (hot path -- mousemove over a city token ->
  // syncStatChips -> getCityGrowth; a full previewCityEconomy x13 levels, unmemoized,
  // would almost always be thrown-away work). Instead we read a CHEAP cache populated
  // by computations that already happen elsewhere (panel, applyLiveSafeRationForCity)
  // -- see cfg.getCachedMaxSafePoziomRacji. No entry (cache empty since the last
  // markCityStateDirty) -> fallback to the raw value, same as before this fix.
  const cachedMaxSafe = cfg.getCachedMaxSafePoziomRacji?.(city.id);
  const procentNaTure = cachedMaxSafe !== undefined
    ? clampedGrowthBreakdown(view, cachedMaxSafe).total
    : view.wzrostProcent;
  return {
    procentNaTure,
    nakarmione: resolveCityFedForUi(city.id, cityFoodSplit(view).total, tick),
  };
}

/** Postęp wzrostu (sloty) i ETA kolejnego obywatela — szczegóły absolutne/tempo tylko w tooltipie. */
function buildGrowthProgressUi(
  population: number,
  view: CityView,
  epoch: number,
  fed: boolean,
  atPopCap: boolean,
  growthPctOverride?: number,
): { progressHtml: string; etaHtml: string } {
  const frac = view.wzrostUlamkowy;
  const growthPct = growthPctOverride ?? view.wzrostProcent;
  const gainSlots = growthGainPerTurnSlots(population, growthPct, fed, atPopCap);

  const progressHtml =
    `<div class="growth-progress-main">Wzrost ludności: <strong>${fmtDecPl(frac)}</strong> / 1 obywatela</div>`;

  let etaHtml = '';
  if (atPopCap) {
    etaHtml = '<div class="growth-eta warn">Limit ludności — brak kolejnego obywatela.</div>';
  } else if (!fed) {
    etaHtml = '<div class="growth-eta warn">Brak wzrostu — miasto nie jest w pełni nakarmione ze Spichlerza.</div>';
  } else if (growthPct <= 0) {
    etaHtml = '<div class="growth-eta muted">WZROST% = 0 — brak kolejnego obywatela.</div>';
  } else {
    const turns = turnsUntilNextCitizen(frac, gainSlots);
    if (turns === 0) {
      etaHtml = '<div class="growth-eta ok">Kolejny obywatel w tej turze (bufor ≥ 1).</div>';
    } else if (turns != null) {
      etaHtml = `<div class="growth-eta ok">Kolejny obywatel za <strong>≈ ${turns}</strong> ${pluralTur(turns)}.</div>`;
    }
  }

  return { progressHtml, etaHtml };
}

/**
 * Podpowiedź przy napisie „Tempo ×…” w sekcji WZROST ludności: skąd bierze się mnożnik
 * (ustawienie gry „Wzrost ludności”, wspólne dla wszystkich cywilizacji).
 * Wartość mnożnika → nazwa ustawienia z kreatora (WZROST_LUDNOSCI_PACE w game/population-growth-tempo).
 */
export function growthPaceReasonTitle(multiplier: number): string {
  const nazwa =
    multiplier < 1 ? 'Wolny' : multiplier > 1 ? 'Wysoki' : 'Normalny';
  return `Tempo wzrostu ludności ×${formatLiczbaPl(multiplier)} — ustawienie gry „Wzrost ludności: ${nazwa}” (wybrane przy zakładaniu gry; dotyczy wszystkich cywilizacji). Wolny = ×0,5, Normalny = ×1,0, Wysoki = ×1,5.`;
}

/** Wiersz „Tempo ×…” w sekcji WZROST ludności (z podpowiedzią growthPaceReasonTitle). */
export function growthPaceRowHtml(paceMultiplier: number, paceDelta: number): string {
  return `<div class="growth-bd-row muted"><span title="${growthPaceReasonTitle(paceMultiplier)}">Tempo ×${formatLiczbaPl(paceMultiplier)}</span><span>wpływ ${signedPl(paceDelta)}%</span></div>`;
}

/** Tooltip wzrostu — skala absolutna, tempo/turę, bufor (poza głównym widokiem). */
function buildGrowthProgressTooltipCard(
  population: number,
  view: CityView,
  epoch: number,
  fed: boolean,
  atPopCap: boolean,
  growthPctOverride?: number,
): HTMLDivElement {
  const frac = view.wzrostUlamkowy;
  const osobNaObywatela = cityLudnoscAbsolutna(1, epoch);
  const growthPct = growthPctOverride ?? view.wzrostProcent;
  const gainSlots = growthGainPerTurnSlots(population, growthPct, fed, atPopCap);
  const fracPeople = Math.round(frac * osobNaObywatela);
  const gainPeople = Math.round(gainSlots * osobNaObywatela);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>Wzrost ludności — szczegóły</span>'));
  const g = appendDetailGrid(card);
  gridDetailRow(g, 'Postęp (sloty)', `${fmtDecPl(frac)} / 1 obywatela`);
  gridDetailRow(
    g,
    'Skala absolutna',
    `≈ ${formatManpowerCompact(fracPeople)} / ${formatManpowerCompact(osobNaObywatela)} os.`,
  );
  if (gainSlots > 0) {
    gridDetailRow(
      g,
      'Tempo',
      `+${fmtDecPl(gainSlots)} obywatela/t (≈ +${formatManpowerCompact(gainPeople)}/t)`,
    );
  }
  const note = el('div', 'dc-note');
  note.textContent = fed
    ? 'Ułamek poniżej 1 zostaje w buforze (wzrostUlamkowy) i sumuje się co turę — tylko gdy miasto jest nakarmione.'
    : 'Brak wzrostu przy głodzie — bufor nie rośnie, dopóki bilans nie zostanie pokryty z magazynu centralnego.';
  card.appendChild(note);
  return card;
}

function resolveEmpireSnap(city: City, map: GameMap | null, data: GameData | null): EmpireHudSnap {
  const fromEngine = cfg.getEmpireHud?.(city.ownerId);
  if (fromEngine) return fromEngine;
  if (!map || !data) {
    return { zloto: cfg.getTreasury?.(city.ownerId) };
  }
  const peers = (cfg.getCities?.() ?? []).filter(c => c.ownerId === city.ownerId);
  let pracaRate = 0;
  let zlotoRate = 0;
  let naukaRate = 0;
  let kulturaRate = 0;
  let zywnoscRate = 0;
  // R-HUD-MIASTO-STAN-CYWILIZACJI: brakowało religii w tej (nieengine'owej,
  // np. miasta AI) ścieżce — dogrywamy sumę tym samym polem co CityOnly
  // (cfg.getReligionState(cityId).przyrostWiernych), analogicznie do reszty
  // pól wyżej i do relAgg.spreadRateTotal po stronie silnika (getEmpireHud).
  let religionRate = 0;
  for (const c of peers) {
    const v = computeView(c, map, data);
    if (!v) continue;
    pracaRate += v.praca;
    zlotoRate += v.pieniadz;
    naukaRate += v.nauka;
    kulturaRate += v.kultura;
    zywnoscRate += v.zywnoscNetto;
    religionRate += Math.round(cfg.getReligionState?.(c.id)?.przyrostWiernych ?? 0);
  }
  const foodSt = cfg.getEmpireFoodState?.(city.ownerId);
  const foodTick = cfg.getEmpireFoodTick?.(city.ownerId);
  return {
    pracaRate,
    zloto: cfg.getTreasury?.(city.ownerId),
    zlotoRate,
    naukaRate,
    zywnoscReserve: foodSt?.zapasyPanstwa,
    zywnoscRate: foodTick != null ? foodTick.zapasyPo - foodTick.zapasyPrzed : zywnoscRate,
    kulturaRate,
    religionRate,
  };
}

function fmtResDelta(n: number): { html: string; cls: string } {
  if (n === 0) return { html: '', cls: '' };
  const cls = n > 0 ? 'green' : 'red';
  const html = n > 0 ? `+${n}` : String(n);
  return { html, cls };
}

function resInteractiveAttrs(statId: string, hint: string, rail = false): { cls: string; attrs: string } {
  const railCls = rail ? ' civ-v-res-rail-item' : '';
  return {
    cls: `civ-v-res-item${railCls} civ-v-res-interactive`,
    attrs: ` data-res-stat="${statId}" tabindex="0" role="button" aria-label="${hint.replace(/"/g, '&quot;')}"`,
  };
}

/** Kromka chleba — game-icons.net/delapouite/bread-slice (CC BY 3.0) */
const LOAF_SVG =
  '<svg viewBox="0 0 512 512" fill="currentColor" aria-hidden="true">' +
  '<path d="M233.2 25.36c-57-.02-109.1.58-119.7 2.23C61.74 35.66 35.44 154.9 80.21 155.9c-20.75 110.9-24.36 222.6-17.9 332.9 105.49 6.7 281.39 13.4 386.89 2.2 3.5-107.7 4.3-217.4-30.8-328.5 53.3-9.6 20.4-131.04-18.8-134.9-11.8-1.16-93.2-2.22-166.4-2.24zM126.6 57.8c1.5-.09 3.2.56 4.7 2.21 6.1 6.68 5.3 23.36 0 24.89-3.4.93-10.8-6.89-12.1-13.01-1.4-6.86 2.7-13.82 7.4-14.09zm201.5 31.11c5.7.25 11.9 12.69 10.3 19.89-1.3 5.3-8.7 8.4-12.1 5.3-5.3-4.9-6.1-22.06 0-24.86.6-.25 1.2-.36 1.8-.33zm83.2 35.99c3.8 0 5 6 1.8 10.7-5.3 7.7-20.9 15.6-22.1 10.1-1.2-5.4 12.8-19.4 19.5-20.7.3-.1.5-.1.8-.1zm-252.5 15.3c.8 0 1.5.1 2.3.4 7.6 2.9 15.2 17.4 9.5 21-5.7 3.5-19.5-6.8-20.7-13.9-.5-3.7 3.8-7.3 8.2-7.5h.7zm76.6 54.8c.5 0 1 .1 1.4.3 6.1 2.8 5.3 20 0 24.9-3.4 3.1-10.8 0-12.1-5.3-1.6-7.2 4.6-19.7 10.3-19.9h.4zm136.9 9.4c.5 0 1 .1 1.5.4 5.2 3.5 4.5 25.2 0 31.4-2.8 3.9-9.1 0-10.1-6.7-1.5-9.2 3.8-24.8 8.6-25.1zm-196.7 51.5c.4 0 .9.1 1.3.3 6.1 2.8 5.3 20 0 24.9-3.4 3.1-10.8 0-12.1-5.3-1.6-7.2 4.6-19.7 10.3-19.9h.5zm227.1 28.9c6.5.1 15.6 12.5 14.8 19.3-.6 4.5-8.3 6.9-12.7 3.7-6.5-4.9-9.8-20.9-3.4-22.8.4-.1.8-.2 1.3-.2zm-103.9 9.9c7.3.1 17.6 9.2 17.7 15.2 0 4.3-8.2 8-13.5 5.8-8-3.3-13.9-17.6-7.1-20.5.9-.4 1.9-.5 2.9-.5zm-166.3 46c2.4-.1 4.4.3 5.5 1.2 4.1 3.6-10.2 13.5-19.4 14.5-6.1.5-11-4-8.1-7.5 3.3-3.9 14.7-8 22-8.2zm149.7 49.2c4.4.3 9.2 14.5 7.9 22.8-1 6-6.6 9.6-9.2 6-4-5.6-4.6-25.2 0-28.4.4-.3.9-.4 1.3-.4zm-173.9 44.3c1.5 0 2.9.4 3.8 1.6 4 5.4-5 20.1-12 21.9-4.43 1.1-9.45-5.2-8.05-10.5 1.77-6.2 10.55-12.9 16.25-13zm316.2 5.6h.6c5.4 0 4.5 16.9-.6 24.9-3.4 5.2-10.8 6.8-12.1 2.3-1.8-6.9 6-26.1 12.1-27.2z"/>' +
  '</svg>';

function loafIconHtml(extraClass = ''): string {
  const cls = extraClass ? `civ-v-loaf-ic ${extraClass}` : 'civ-v-loaf-ic';
  return `<span class="${cls}">${LOAF_SVG}</span>`;
}

function resGlobalLocal(
  icon: string,
  mainVal: string,
  cityDelta: number,
  mainCls: string,
  hint: string,
  statId?: string,
  rail = false,
): string {
  const d = fmtResDelta(Math.round(cityDelta));
  const ia = statId ? resInteractiveAttrs(statId, hint, rail) : { cls: rail ? 'civ-v-res-item civ-v-res-rail-item' : 'civ-v-res-item', attrs: '' };
  return `<span class="${ia.cls}"${ia.attrs} title="${hint.replace(/"/g, '&quot;')}">` +
    `<span class="civ-v-res-icon">${icon}</span>` +
    `<span class="civ-v-res-val ${mainCls}">${mainVal}</span>` +
    (d.html ? `<span class="civ-v-res-delta ${d.cls}">${d.html}</span>` : '') +
    `</span>`;
}

/** Górny pasek: pula pracy + dwa dopiski (budynki / pula imperium). */
function resPracaSplitBar(
  mainVal: string,
  doBudynkow: number,
  doPuli: number,
  hint: string,
  statId?: string,
  rail = false,
): string {
  const b = fmtResDelta(doBudynkow);
  const u = fmtResDelta(doPuli);
  const ia = statId ? resInteractiveAttrs(statId, hint, rail) : { cls: rail ? 'civ-v-res-item civ-v-res-rail-item' : 'civ-v-res-item', attrs: '' };
  const deltaWrap = rail ? 'civ-v-res-rail-deltas' : 'civ-v-res-inline-deltas';
  return `<span class="${ia.cls}"${ia.attrs} title="${hint.replace(/"/g, '&quot;')}">` +
    `<span class="civ-v-res-icon">${cityPanelChipIcon('res-work', 20)}</span>` +
    `<span class="civ-v-res-val gold">${mainVal}</span>` +
    `<span class="${deltaWrap}">` +
    `<span class="civ-v-res-delta ${b.cls}" title="Budynki">${b.html}</span>` +
    `<span class="civ-v-res-delta blue" title="${PULA_LBL_PELNA}">${u.html}</span>` +
    `</span></span>`;
}

function resLocalOnly(icon: string, val: string, cls: string, hint: string, statId?: string, rail = false): string {
  const ia = statId ? resInteractiveAttrs(statId, hint, rail) : { cls: rail ? 'civ-v-res-item civ-v-res-rail-item' : 'civ-v-res-item', attrs: '' };
  return `<span class="${ia.cls}"${ia.attrs} title="${hint.replace(/"/g, '&quot;')}">` +
    `<span class="civ-v-res-icon">${icon}</span>` +
    `<span class="civ-v-res-val ${cls}">${val}</span></span>`;
}

// ---------------------------------------------------------------------------
// Scoped styles (injected once, namespaced under .civ-cs so the game is safe)
// ---------------------------------------------------------------------------

const STYLE_ID = 'civ-city-screen-css-w3-hudfix';

/** Rozmiar samej ikonki (emoji/SVG) na pasku zakładek — w em względem font-size mountu. */
const CITY_PANEL_ICON_GLYPH_EM = 4.5;
/** Pionowy słupek zakładek — ~50% rozmiaru bazowego. */
const CITY_PANEL_ICON_RAIL_VERT_EM = CITY_PANEL_ICON_GLYPH_EM * 0.5;
/** Ile wierszy list (budynki, jednostki) widocznych bez przewijania — reszta w scrollu. */
const LIST_SCROLL_VISIBLE = 3;
/** Kompaktowy wiersz katalogu budowy (ikona + nazwa + Buduj). */
const LIST_ROW_HEIGHT_COMPACT = 2.35;
/** Kolejka rekrutacji w panelu Produkcja — max widocznych wierszy (reszta scroll). */
const RECRUIT_QUEUE_VISIBLE = 5;
/** Kolejka budowy (pozycje po bieżącym projekcie) — max widocznych wierszy. */
const BUILD_QUEUE_VISIBLE = 4;
/** Wysokość jednego wiersza kolejki rekrutacji/budowy (em). */
const QUEUE_ROW_EM = 2.75;
/** Panel Buduj / Rekrutacja — więcej pozycji na ekranie. */
const LIST_SCROLL_VISIBLE_CATALOG = 8;
const LIST_ROW_HEIGHT_EM = 2.75;

type CityDrawerTab = 'plony' | 'produkcja' | 'miasto' | 'okolica';

const CITY_TABS: { id: CityDrawerTab; short: string }[] = [
  { id: 'plony', short: 'Plony' },
  { id: 'produkcja', short: 'Produkcja' },
  { id: 'miasto', short: 'Miasto' },
  { id: 'okolica', short: 'Okolica' },
];

const CITY_TAB_BRAND_ICONS: Record<CityDrawerTab, string> = {
  plony: 'cp-granary',
  produkcja: 'cp-labor',
  miasto: 'cp-order',
  okolica: 'res-settlements',
};

let activeDrawerTab: CityDrawerTab = 'plony';

function cityPanelBrandIcon(id: string, size: BrandIconSize = 24, cls = 'civ-cs-ic'): string {
  const svg = brandIconSvg(id, size);
  if (!svg) return '';
  return svg.replace('<svg ', `<svg class="${cls}" `);
}

/** Ikona chip/pasek w panelu miasta — brand-book 1E (bez emoji). */
function cityPanelChipIcon(id: string, size: BrandIconSize = 18): string {
  return cityPanelBrandIcon(id, size, 'civ-cs-chip-ic');
}

function cityPanelChipIconWrap(id: string, size: BrandIconSize = 18): string {
  const ic = cityPanelChipIcon(id, size);
  return ic ? `<span class="civ-cs-chip-ic-wrap">${ic}</span>` : '';
}

/** Emoji → brand SVG wraps in detail cards, notes, formulas (C1b). */
const CP_INLINE_EMOJI_BRAND: Record<string, string> = {
  '🔨': 'res-work',
  '💰': 'res-treasury',
  '🎭': 'res-culture',
  '🛕': 'res-religion',
  '👥': 'res-population',
  '👤': 'chip-manpower',
  '⚔': 'tb-army',
  '🏛': 'cp-buildings',
  // P-PRACA-PANEL-EMOJI-ZAMIAST-IKON-Q1: skrzynka „Ulepszenia" — TA SAMA ikona `chip-crate`,
  // która została zatwierdzona dla tego pojęcia w P-PRACA-PANEL-IKONY-NIESPOJNE-Q1 (żadnego
  // nowego assetu). Bez tego wpisu `cpInlineIcons()` przepuszczało 📦 nietknięte przez CAŁĄ
  // ścieżkę helperów (`gridDetailRow`, `appendDetailAlgo`, `el()`), więc „ściąga" panelu
  // Pracy i karta paska górnego pokazywały goły glif mimo poprawnie działającego reskinu.
  '📦': 'chip-crate',
  '🛠': 'tb-build',
  '📈': 'cp-trade',
  '😊': 'chip-happiness',
  '⏱': 'chip-map',
  '🌾': 'chip-grain',
  '✓': 'chip-star',
  '⚠': 'chip-warning',
  '🔥': 'chip-rebellion',
  '💀': 'chip-death',
  '⚖': 'cp-order',
  '★': 'chip-star',
  '🔒': 'ui-lock',
  '🛡': 'chip-garrison',
};

function cpInlineIcons(text: string): string {
  if (!text || (!CP_EMOJI_DETECT.test(text) && !text.includes('🍞'))) return text;
  let out = text;
  out = out.replace(/🍞/g, `<span class="civ-cs-inline-loaf">${loafIconHtml('civ-v-loaf-chip')}</span>`);
  for (const [emoji, brandId] of Object.entries(CP_INLINE_EMOJI_BRAND)) {
    const wrap = cityPanelChipIconWrap(brandId, 14);
    if (wrap) out = out.split(emoji).join(wrap);
  }
  return out;
}

function setNoteHtml(note: HTMLElement, html: string): void {
  note.style.fontStyle = 'normal';
  note.innerHTML = cpInlineIcons(html);
}

function statChipBrand(iconId: string, label: string, value: string, cls: string): string {
  const ic = cityPanelChipIconWrap(iconId);
  const head = ic ? `${ic}<span>${label}</span>` : label;
  return `<span class="chip"><span class="cl">${head}</span><span class="cv ${cls}">${value}</span></span>`;
}

/** Chipy bilansu plonów (W4 / B-02) — zawsze SVG brand, bez emoji. */
function plonyChipRowHtml(view: CityView): string {
  // P-KOLOR-SUROWCE-MIASTO-VS-MAPA-Q1: tożsamość surowca z palety; klasa stanu tylko
  // dla Żywności (deficyt). „Pieniądz" miał tu 'blue' — Skarbiec pokazywał się jako
  // niebieski w panelu miasta i jako złoty na HUD mapy, przy tej samej wielkości.
  const foodCls = view.zywnoscNetto > 0 ? 'green'
    : view.zywnoscNetto < 0 ? 'red'
    : resourceTextClass('zywnosc');
  return (
    statChipBrand('res-food', 'Żyw.', signed(view.zywnoscNetto), foodCls) +
    statChipBrand('res-work', 'Praca', signed(view.praca), resourceTextClass('praca')) +
    statChipBrand('res-treasury', 'Pieniądz', signed(view.pieniadz), resourceTextClass('skarbiec')) +
    statChipBrand('res-science', 'Nauka', signed(view.nauka), resourceTextClass('nauka')) +
    statChipBrand('res-culture', 'Kult.', signed(view.kultura), resourceTextClass('kultura'))
  );
}

function psiRowLabel(iconId: string, text: string, title?: string): string {
  const t = title ? ` title="${title.replace(/"/g, '&quot;')}"` : '';
  return `${cityPanelChipIconWrap(iconId, 16)}<span${t}>${text}</span>`;
}

function cityTabIconHtml(tab: CityDrawerTab): string {
  const ic = cityPanelBrandIcon(CITY_TAB_BRAND_ICONS[tab], 24, 'civ-cs-tab-ic');
  return ic ? `<span class="civ-cs-tab-ic-wrap">${ic}</span>` : '';
}

const OKOLICA_FOCUS_BRAND: Record<OkolicaFocus, string> = {
  zywnosc: 'field-food',
  produkcja: 'field-production',
  podatki: 'field-tax',
  zrownowazone: 'field-balanced',
};

const OKOLICA_FOCUS_SHORT: Record<OkolicaFocus, string> = {
  zywnosc: 'Żyw.',
  produkcja: 'Prod.',
  podatki: 'Podat.',
  zrownowazone: 'Zrówn.',
};

const BUDOWA_FOCUS_BRAND: Record<BudowaFocus, string> = {
  wzrost: 'field-food',
  wojsko: 'tb-army',
  kultura: 'res-culture',
  prawo: 'cp-order',
  produkcja: 'res-work',
  zrownowazone: 'field-balanced',
};

const BUDOWA_FOCUS_SHORT: Record<BudowaFocus, string> = {
  wzrost: 'Wzrost',
  wojsko: 'Wojsko',
  kultura: 'Kultura',
  prawo: 'Prawo',
  produkcja: 'Prod.',
  zrownowazone: 'Zrówn.',
};

const BUDOWA_FOCUS_TITLE: Record<BudowaFocus, string> = {
  wzrost: 'Wzrost — żywność i zdrowie',
  wojsko: 'Wojsko — koszary, obrona',
  kultura: 'Kultura — pomniki i kultura',
  prawo: 'Prawo — administracja i porządek',
  produkcja: 'Produkcja — Praca i warsztaty',
  zrownowazone: 'Zrównoważony rozwój',
};

function okolicaProfileIconHtml(iconId: string, size: BrandIconSize = 24): string {
  return cityPanelBrandIcon(iconId, size, 'okolica-profile-ic');
}

function setOkolicaProfileButtonContent(btn: HTMLButtonElement, iconId: string, label: string): void {
  btn.classList.add('okolica-profile-btn');
  const ic = okolicaProfileIconHtml(iconId, 24);
  btn.innerHTML = ic
    ? `<span class="okolica-profile-glyph">${ic}</span><span class="okolica-profile-lbl">${label}</span>`
    : label;
}

function setOkolicaProfileButtonIconOnly(btn: HTMLButtonElement, iconId: string, size: BrandIconSize = 20): void {
  btn.classList.add('okolica-profile-btn', 'okolica-profile-btn-ic-only');
  const ic = okolicaProfileIconHtml(iconId, size);
  btn.innerHTML = ic ? `<span class="okolica-profile-glyph">${ic}</span>` : '?';
}

function ensureStyles(): void {
  ensureBrandRootTokens();
  document.getElementById('civ-city-screen-css-v2')?.remove();
  const css = `
.civ-cs{position:fixed;inset:0;z-index:400;display:flex;pointer-events:none;
  ${CIV_BRAND_SCOPE_VARS}
  --bg:var(--civ-bg-deep);--panel:var(--civ-panel-bg);--panel2:#121820;
  --border:var(--civ-gold-border);--bord2:var(--civ-gold-border-strong);
  --text:var(--civ-text-primary);--muted:var(--civ-text-muted);
  --gold:var(--civ-gold-primary);--green:var(--civ-success);--red:var(--civ-danger);
  --blue:var(--civ-science);--happy:var(--civ-gold-primary);
  font-family:var(--civ-font-ui);font-size:16px;}
/* P-KOLOR-SUROWCE-MIASTO-VS-MAPA-Q1: paleta szesciu surowcow — jedno zrodlo prawdy
   (resourceColors.ts), to samo, z ktorego czyta HUD mapy swiata (hud.ts).
   Dwa poziomy swoistosci: goly selektor dla paska W3 (renderowanego poza .civ-cs)
   i wariant z prefiksem .civ-cs, ktory musi wygrac z istniejaca regula
   .civ-cs .gold o swoistosci (0,2,0). */
${resourceColorClassCss()}
${resourceColorClassCss('.civ-cs')}
.civ-cs *{box-sizing:border-box;}
.civ-cs-backdrop{flex:1 1 55%;min-width:0;background:rgba(8,10,18,0.58);pointer-events:auto;cursor:default;}
.civ-cs-drawer{flex:0 0 45%;width:45%;max-width:720px;min-width:300px;height:100%;pointer-events:auto;
  background:linear-gradient(180deg,rgba(26,32,44,0.98) 0%,var(--bg) 14%);color:var(--text);
  display:flex;flex-direction:column;overflow:hidden;
  box-shadow:-16px 0 48px rgba(0,0,0,0.65);border-left:1px solid var(--civ-gold-border-strong);
  animation:civ-cs-slide 0.24s ease-out;}
@keyframes civ-cs-slide{from{transform:translateX(100%);opacity:0.85}to{transform:translateX(0);opacity:1}}
.civ-cs-drawer-scroll{flex:1;overflow-y:auto;overflow-x:hidden;padding:0.45em 0.55em 0.6em;}
.civ-cs-tab-panel{display:flex;flex-direction:column;gap:0.42em;}
.civ-cs-tabs{display:flex;gap:0.15em;padding:0.28em 0.45em 0;border-bottom:1px solid var(--border);background:rgba(0,0,0,0.22);flex-shrink:0;}
.civ-cs-tab{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
  border:none;background:transparent;color:var(--muted);font-size:0.68em;font-weight:600;
  padding:0.38em 0.2em 0.32em;cursor:pointer;border-radius:var(--civ-radius-btn) var(--civ-radius-btn) 0 0;font-family:inherit;}
.civ-cs-tab-inner{display:flex;flex-direction:column;align-items:center;gap:0.15em;pointer-events:none;}
.civ-cs-tab-ic-wrap{display:inline-flex;align-items:center;justify-content:center;line-height:0;}
.civ-cs-tab-ic svg{width:22px;height:22px;color:var(--civ-gold-dim);opacity:0.88;}
.civ-cs-tab.on .civ-cs-tab-ic svg{color:var(--civ-gold-primary);opacity:1;}
.civ-cs-tab-lbl{line-height:1.1;letter-spacing:0.02em;white-space:nowrap;}
.civ-cs-tab:hover{color:var(--text);background:rgba(232,216,138,0.04);}
.civ-cs-tab.on{color:var(--gold);background:rgba(232,216,138,0.06);box-shadow:inset 0 -2px 0 var(--gold);}
.civ-cs .hdr-ic{display:inline-flex;align-items:center;line-height:0;vertical-align:middle;}
.civ-cs .hdr-ic svg{color:var(--civ-gold-primary);}
.civ-cs .mbadge .hdr-ic svg{width:0.95em;height:0.95em;color:var(--civ-gold-dim);}
.civ-cs .hbtn .hdr-ic svg{width:1.05em;height:1.05em;color:var(--civ-text-primary);}
.civ-cs .closeb .hdr-ic svg{width:1.1em;height:1.1em;color:#fff8f0;}
.civ-cs .panel{background:var(--panel);border:1px solid var(--border);border-radius:6px;padding:0.38em 0.52em;box-shadow:0 1px 0 rgba(255,255,255,0.03);}
.civ-cs .panel-tight{padding:0.28em 0.45em;}
.civ-cs .ptitle{font-size:0.82em;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:var(--gold);
  border-bottom:1px solid rgba(232,216,138,0.2);padding:0.72em 0.85em 0.58em;margin:0 0 0.38em;
  background:linear-gradient(90deg,rgba(232,216,138,0.1),transparent);
  display:flex;justify-content:space-between;align-items:center;}
.civ-w4-panel-detail{font-size:0.56em;letter-spacing:0.14em;text-transform:uppercase;color:#a08030;font-weight:600;}
.civ-cs .subhd{font-size:0.72em;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin:0.35em 0 0.2em;}
.civ-cs .chip-row{display:flex;flex-wrap:wrap;gap:0.28em;align-items:center;}
.civ-cs .handel-chip-grid{display:grid;grid-template-columns:1fr 1fr;gap:0.32em;max-width:100%;margin-bottom:0.32em;}
.civ-cs .handel-chip-grid .chip{display:flex;flex-direction:column;align-items:flex-start;gap:0.1em;padding:0.48em 0.58em;min-width:0;width:100%;box-sizing:border-box;border-radius:8px;border:1px solid rgba(232,216,138,0.18);background:rgba(255,255,255,0.02);}
.civ-cs .handel-chip-grid .chip .cl{font-size:0.72em;color:#8a8070;letter-spacing:.02em;}
.civ-cs .handel-chip-grid .chip .cv{font-size:0.82em;margin-top:0.04em;}
.civ-cs .handel-chip-grid .handel-card-skarb{border-color:rgba(232,216,138,0.18);}
.civ-cs .handel-chip-grid .handel-card-nauka{border-color:rgba(90,155,212,0.25);background:rgba(90,155,212,0.04);}
.civ-cs .handel-chip-grid .handel-card-zam{border-color:rgba(232,216,138,0.18);}
.civ-cs .city-money-grid{display:flex;flex-direction:column;gap:0.22em;font-size:0.72em;}
.civ-cs .city-money-row{display:flex;justify-content:space-between;gap:0.5em;padding:0.18em 0;border-bottom:1px solid rgba(255,255,255,0.04);}
.civ-cs .city-money-lbl{color:#8a8070;flex:1;}
.civ-cs .city-money-val{font-weight:600;white-space:nowrap;}
.civ-cs .city-money-val.green{color:#78c95a;}
.civ-cs .city-money-val.red{color:#e07070;}
.civ-cs .handel-korupcja-chip{border-style:dashed;opacity:0.92;background:rgba(200,64,64,0.04)!important;border-color:rgba(200,64,64,0.25)!important;}
.civ-cs .handel-w4-sliders{display:flex;flex-direction:column;gap:0.38em;max-width:100%;margin-top:0.12em;}
.civ-cs .handel-w4-sliders .slider-row{margin-bottom:0;}
.civ-cs .handel-w4-sliders .slider-row label{font-size:0.74em;margin-bottom:0.08em;}
.civ-cs .handel-w4-sliders input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:8px;border-radius:5px;background:rgba(255,255,255,0.08);outline:none;}
.civ-cs .handel-w4-sliders input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#f4e6a8,#a9861f);border:1px solid #6a5212;cursor:pointer;margin-top:0;}
.civ-cs .handel-w4-sliders input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#f4e6a8,#a9861f);border:1px solid #6a5212;cursor:pointer;}
.civ-cs .handel-w4-sliders .slider-nauka input[type=range]::-webkit-slider-thumb{background:radial-gradient(circle at 40% 35%,#8fb6e0,#3a5f8a);border-color:#26456a;}
.civ-cs .handel-w4-sliders .slider-nauka input[type=range]::-moz-range-thumb{background:radial-gradient(circle at 40% 35%,#8fb6e0,#3a5f8a);border-color:#26456a;}
.civ-handel-wealth-host{margin-top:0.55em;padding-top:0.42em;border-top:1px solid rgba(212,175,90,0.22);padding-bottom:0.2em;}
.civ-handel-sliders-host{padding-bottom:0.18em;}
.civ-tab-indicators{gap:0.28em!important;margin:0.28em 0 0.38em!important;flex-wrap:wrap;}
.civ-tab-indicators .chip{font-size:0.72em;padding:0.24em 0.55em;border-radius:7px;border-color:rgba(232,216,138,0.25);}
.civ-tab-indicators .cl{font-size:0.92em;color:#c8b898;}
.civ-tab-indicators .cv{font-size:1em;font-weight:700;}
.civ-cs .chip{display:inline-flex;align-items:center;gap:0.32em;background:rgba(255,255,255,0.02);border:1px solid rgba(232,216,138,0.25);border-radius:7px;padding:0.28em 0.58em;font-size:0.74em;line-height:1.25;white-space:nowrap;}
.civ-cs .chip .cl{color:#c8b898;font-size:0.92em;}
.civ-cs .chip .cv{font-weight:700;}
.civ-cs .sliders-compact{display:flex;flex-wrap:wrap;gap:0.2em 0.55em;max-width:28em;}
.civ-cs .sliders-compact .slider-row{flex:1 1 8.5em;margin-bottom:0;min-width:7.5em;}
.civ-cs .col{display:flex;flex-direction:column;gap:0.32em;align-items:stretch;}
.civ-cs #cs-center{align-items:flex-start;}
.civ-cs #cs-center .panel{width:100%;max-width:100%;}
.civ-cs .muted{color:var(--muted);} .civ-cs .gold{color:var(--gold);} .civ-cs .green{color:var(--green);}
.civ-cs .red{color:var(--red);} .civ-cs .blue{color:var(--blue);} .civ-cs .happy{color:var(--happy);} .civ-cs .val{font-weight:600;}
.civ-cs .rsb{display:flex;justify-content:space-between;align-items:center;gap:0.3em;}
.civ-cs .row{display:flex;align-items:center;gap:0.35em;}
.civ-cs .btn{display:inline-flex;align-items:center;gap:0.2em;background:linear-gradient(180deg,#3a4150,#2a3040);
  border:1px solid var(--bord2);border-radius:3px;color:var(--text);font-size:0.82em;padding:0.18em 0.6em;cursor:pointer;font-family:inherit;}
.civ-cs .btn:hover{background:linear-gradient(180deg,#4a5160,#3a4050);}
.civ-cs .btn:disabled{opacity:0.4;cursor:not-allowed;}
.civ-cs .btn-g{background:linear-gradient(180deg,rgba(232,216,138,0.38),rgba(140,100,32,0.92));
  border:1px solid var(--civ-gold-border-strong);color:#fff8e8;font-weight:700;border-radius:var(--civ-radius-btn);}
.civ-cs .btn-g:hover{filter:brightness(1.08);}
.civ-cs .btn-b{background:linear-gradient(180deg,#2a5080,#1a3860);border-color:#5080c0;color:#e8f4ff;font-weight:700;}
.civ-cs .btn-b:hover{background:linear-gradient(180deg,#356090,#244870);}
.civ-cs .btn-b.can-build{background:linear-gradient(180deg,#3a7cc8,#2560a8);border-color:#5aa0e8;color:#f0f8ff;font-weight:700;
  box-shadow:0 0 0 1px rgba(90,160,232,0.32);}
.civ-cs .btn-b.can-build:hover{background:linear-gradient(180deg,#4890d8,#3070b8);}
.civ-cs .btn-b.cannot-build{background:linear-gradient(180deg,#2a3848,#1e2a38);border-color:#3d5068;color:#8a9cac;font-weight:600;
  opacity:1!important;cursor:not-allowed;}
.civ-cs .btn-b.cannot-build:disabled{opacity:1!important;}
.civ-cs .btn-g.can-build{background:linear-gradient(180deg,rgba(232,216,138,0.48),rgba(140,100,32,0.96));
  border-color:var(--civ-gold-border-strong);color:#fff8e8;opacity:1!important;}
.civ-cs .btn-g.cannot-build{background:linear-gradient(180deg,rgba(60,54,38,0.55),rgba(40,36,26,0.82));
  border-color:rgba(100,88,60,0.42);color:#8a8070;opacity:1!important;cursor:not-allowed;}
.civ-cs .btn-g.cannot-build:disabled{opacity:1!important;}
.civ-cs .btn-sm{padding:0.1em 0.45em;font-size:0.78em;}
.civ-cs .fsbtn{background:linear-gradient(180deg,#2a3040,#1e2530);border:1px solid var(--bord2);border-radius:3px;
  color:var(--muted);font-size:0.74em;padding:0.12em 0.5em;cursor:pointer;font-family:inherit;}
.civ-cs .fsbtn.active{color:var(--gold);border-color:var(--gold);font-weight:700;}
.civ-cs .hbtn{background:rgba(232,216,138,0.08);border:1px solid var(--civ-gold-border);color:var(--text);
  font-size:0.8em;padding:4px 8px;border-radius:var(--civ-radius-btn);cursor:pointer;font-family:inherit;
  display:inline-flex;align-items:center;justify-content:center;min-width:1.75em;min-height:1.75em;}
.civ-cs .hbtn:hover{background:rgba(232,216,138,0.16);border-color:var(--civ-gold-border-strong);}
.civ-cs .bwrap{background:#111518;border:1px solid var(--border);border-radius:2px;height:0.7em;overflow:hidden;}
.civ-cs .bfill{height:100%;border-radius:2px;}
.civ-cs #hdr{background:linear-gradient(180deg,rgba(28,34,46,0.98),rgba(14,18,26,0.98));border-bottom:1px solid var(--border);
  padding:0.4em 0.65em;display:flex;align-items:center;gap:0.4em;flex-wrap:wrap;flex-shrink:0;}
.civ-cs #cname{font-size:1.15em;font-weight:700;color:var(--gold);letter-spacing:.02em;font-family:var(--civ-font-title);}
.civ-cs .nav-arr{background:rgba(232,216,138,0.06);border:1px solid var(--bord2);color:var(--gold);font-size:0.95em;
  padding:0 0.4em;height:1.65em;cursor:pointer;border-radius:var(--civ-radius-btn);}
.civ-cs .nav-arr:disabled{opacity:0.35;cursor:not-allowed;}
.civ-cs .mbadge{background:var(--panel2);border:1px solid var(--border);border-radius:var(--civ-radius-btn);
  padding:0.1em 0.45em;font-size:0.76em;display:inline-flex;align-items:center;gap:0.25em;}
.civ-cs .era-b{background:linear-gradient(90deg,rgba(80,56,16,0.85),rgba(120,88,32,0.85),rgba(80,56,16,0.85));
  border:1px solid var(--gold);color:var(--gold);font-size:0.76em;font-weight:700;padding:0.12em 0.6em;border-radius:10px;}
.civ-cs #hdr-r{margin-left:auto;display:flex;align-items:center;gap:0.4em;}
.civ-cs .closeb{background:linear-gradient(180deg,#a83828,#6a1810);border:1px solid rgba(208,80,64,0.75);color:#fff;
  font-weight:700;border-radius:var(--civ-radius-btn);padding:0.12em 0.55em;cursor:pointer;font-size:1em;font-family:inherit;
  display:inline-flex;align-items:center;justify-content:center;}
.civ-cs #body{display:grid;grid-template-columns:14em minmax(0,1fr) 15em;gap:0.4em;padding:0.4em;align-items:start;}
.civ-cs .bld,.civ-cs .spec,.civ-cs .unit,.civ-cs .res{display:flex;align-items:center;gap:0.35em;background:var(--panel2);
  border:1px solid var(--border);border-radius:3px;padding:0.2em 0.42em;margin-bottom:0.18em;}
.civ-cs .bi{font-size:0.95em;width:1.3em;text-align:center;} .civ-cs .bn{flex:1;font-size:0.84em;}
.civ-cs .bld-upg{flex:0 0 auto;margin-left:auto;padding:0 0.35em;background:transparent;border:none;color:var(--gold);cursor:pointer;font-size:0.95em;line-height:1;}
.civ-cs .bld-upg:hover{color:#fff;}
.civ-cs .bld-group{margin-bottom:0.22em;}
.civ-cs .bld-group>.bld,.civ-cs .bld-group>.bld-owned-row,.civ-cs .bld-group>.bld-group-empty-note{margin-left:0.15em;}
.civ-cs .bld-group-h{cursor:pointer;font-size:0.82em;font-weight:700;color:var(--fg);padding:0.16em 0.3em;
  background:var(--panel2);border:1px solid var(--border);border-radius:3px;margin-bottom:0.16em;user-select:none;}
.civ-cs .bld-group-h:hover{color:var(--gold);}
.civ-cs .bld-group-empty>.bld-group-h{color:var(--muted);font-weight:400;background:transparent;border-style:dashed;}
.civ-cs .bld-group-empty-note{font-size:0.72em;padding-left:0.5em;}
.civ-cs .be{font-size:0.74em;color:var(--green);} .civ-cs .bm{font-size:0.74em;color:var(--red);margin-left:auto;}
.civ-cs .ybox{background:var(--panel2);border:1px solid var(--border);border-radius:3px;padding:0.4em 0.5em;}
.civ-cs .yn{font-size:0.74em;color:var(--muted);} .civ-cs .yv{font-size:1.4em;font-weight:700;line-height:1.1;}
.civ-cs .fbout{background:#111518;border:1px solid var(--border);border-radius:2px;height:1.15em;overflow:hidden;position:relative;}
.civ-cs .fbfil{height:100%;background:linear-gradient(90deg,#1e5a1e,#3a8a2a);}
.civ-cs .fbtxt{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:0.74em;font-weight:700;white-space:nowrap;text-shadow:0 0 4px #000,0 1px 2px #000;}
.civ-cs .food-grow-block{margin:0.12em 0 0.32em;}
.civ-cs .food-grow-block.hover-detail-anchor{cursor:help;}
.civ-cs .food-grow-track{background:linear-gradient(180deg,#14100c,#0a0908);border:1px solid #4a3828;border-radius:4px;height:1.35em;position:relative;overflow:hidden;}
.civ-cs .food-grow-fill{height:100%;background:linear-gradient(180deg,#f0d878,#c89830 45%,#8a6018);border-radius:3px 0 0 3px;transition:width .15s ease;min-width:0;}
.civ-cs .food-grow-loaf{position:absolute;right:0.22em;top:50%;transform:translateY(-50%);font-size:0.9em;opacity:0.92;pointer-events:none;z-index:1;}
.civ-cs .food-stat-pair{display:flex;justify-content:space-between;gap:0.5em;margin-top:0.32em;}
.civ-cs .food-stat{display:flex;flex-direction:column;gap:0.06em;min-width:0;}
.civ-cs .food-stat-lbl{font-size:0.68em;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;}
.civ-cs .food-stat-val{font-size:0.92em;font-weight:700;line-height:1.15;}
.civ-cs .food-split-wrap{margin-top:0.28em;}
.civ-cs .food-split-bar{display:flex;height:1.35em;background:#111518;border:1px solid var(--border);border-radius:4px;overflow:hidden;position:relative;touch-action:none;}
.civ-cs .food-split-bar--interactive{overflow:visible;cursor:ew-resize;}
.civ-cs .food-split-bar--interactive .food-split-g,.civ-cs .food-split-bar--interactive .food-split-a{border-radius:0;}
.civ-cs .food-split-g,.civ-cs .food-split-a{height:100%;min-width:0;flex-shrink:0;transition:width .12s ease;pointer-events:none;}
.civ-cs .food-split-bar--dragging .food-split-g,.civ-cs .food-split-bar--dragging .food-split-a{transition:none;}
.civ-cs .food-split-bar--ro{cursor:default;}
.civ-cs .food-split-g{background:linear-gradient(180deg,#f0d878,#c89830 45%,#8a6018);}
.civ-cs .food-split-a{background:linear-gradient(180deg,#5a3840,#3a2830);}
.civ-cs .food-split-handle{position:absolute;top:-3px;bottom:-3px;width:14px;margin-left:-7px;border-radius:4px;background:linear-gradient(180deg,#faf0c8 0%,#e8d070 35%,#a9861f 100%);border:1px solid #6a5212;box-shadow:0 1px 6px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.35);cursor:ew-resize;z-index:2;touch-action:none;pointer-events:none;}
.civ-cs .food-split-bar:focus-visible{outline:2px solid rgba(232,216,138,.55);outline-offset:2px;}
.civ-cs .food-split-labels{display:flex;justify-content:space-between;font-size:0.66em;color:var(--muted);margin-bottom:0.12em;}
.civ-cs .wyzwienie-w4-sliders{margin:0.38em 0 0.12em;}
.civ-cs .wyzwienie-w4-sliders input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:8px;border-radius:5px;background:rgba(255,255,255,0.08);outline:none;}
.civ-cs .wyzwienie-w4-sliders input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#c8e8a8,#4a7a1f);border:1px solid #3a5a12;cursor:pointer;}
.civ-cs .wyzwienie-w4-sliders input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#c8e8a8,#4a7a1f);border:1px solid #3a5a12;cursor:pointer;}
.civ-cs .wyzwienie-w4-sliders .slider-row label{font-size:0.74em;margin-bottom:0.08em;}
.civ-cs .auto-wyzywienie-btn{width:100%;min-width:0;}
.civ-cs .indywidualne-btn{width:100%;min-width:0;}
.civ-cs .indywidualne-row{margin-top:0.28em;}
.civ-cs .wyzwienie-w4-hint{font-size:0.62em;color:var(--muted);text-align:center;margin-top:0.2em;}
.civ-cs .food-bilans-row{display:flex;justify-content:space-between;align-items:center;gap:0.35em;font-size:0.76em;margin:0.28em 0 0.12em;padding:0.35em 0.45em;border:1px solid var(--border);border-radius:5px;background:rgba(255,255,255,.02);}
.civ-cs .food-bilans-row .pos{color:var(--green);}
.civ-cs .food-bilans-row .neg{color:var(--red);}
.civ-cs .growth-bd-block{margin-top:0.42em;padding-top:0.35em;border-top:1px solid rgba(232,216,138,.14);}
.civ-cs .growth-bd-hd{font-size:0.66em;letter-spacing:.12em;text-transform:uppercase;color:#a08030;margin-bottom:0.28em;}
.civ-cs .growth-bd-total{font-size:1.05em;font-weight:700;color:var(--gold);margin-bottom:0.22em;}
.civ-cs .growth-bd-row{display:flex;justify-content:space-between;gap:0.5em;font-size:0.74em;line-height:1.55;}
.civ-cs .growth-bd-row.pos{color:#7ad0a0;}
.civ-cs .growth-bd-row.neg{color:#e08a8a;}
.civ-cs .growth-bd-row.muted{color:var(--muted);}
.civ-cs .food-pop-hero{margin:0.1em 0 0.42em;padding:0.42em 0.5em;border-radius:9px;border:1px solid rgba(232,216,138,.22);background:rgba(232,216,138,.06);}
.civ-cs .food-pop-hero .pop-slots{font-size:1.12em;font-weight:700;color:var(--gold);line-height:1.35;}
.civ-cs .food-pop-hero .pop-abs{font-size:0.78em;color:var(--muted);margin-top:0.12em;}
.civ-cs .growth-progress-block{margin-top:0.22em;padding-top:0.2em;border-top:1px dashed rgba(232,216,138,.12);}
.civ-cs .growth-progress-block.hover-detail-anchor{cursor:help;}
.civ-cs .growth-progress-main{font-size:0.76em;color:var(--text);line-height:1.45;}
.civ-cs .growth-eta{font-size:0.74em;margin-top:0.2em;line-height:1.4;}
.civ-cs .growth-eta.ok{color:#7ad0a0;}
.civ-cs .growth-eta.warn{color:#e0a860;}
.civ-cs .growth-eta.muted{color:var(--muted);}
.civ-cs .praca-split-bar{display:flex;height:26px;background:rgba(255,255,255,0.08);border:1px solid rgba(232,216,138,0.18);border-radius:7px;overflow:hidden;position:relative;margin-bottom:0.38em;}
.civ-cs .praca-split-b{background:linear-gradient(90deg,#a08030,#e8d88a);display:flex;align-items:center;justify-content:center;font-size:0.72em;color:#2e2708;font-weight:700;}
.civ-cs .praca-split-u{background:linear-gradient(90deg,#3a6ad0,#5a9bd4);display:flex;align-items:center;justify-content:center;font-size:0.72em;color:#08121e;font-weight:700;}
.civ-cs .praca-w4-sliders{margin:0.38em 0 0.12em;}
.civ-cs .praca-w4-sliders .slider-row label{font-size:0.74em;margin-bottom:0.08em;}
.civ-cs .praca-w4-sliders input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:8px;border-radius:5px;background:rgba(255,255,255,0.08);outline:none;}
.civ-cs .praca-w4-sliders input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#f4e6a8,#a9861f);border:1px solid #6a5212;cursor:pointer;}
.civ-cs .praca-w4-sliders input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#f4e6a8,#a9861f);border:1px solid #6a5212;cursor:pointer;}
/* R-PRACA-SUWAKI-DUPLIKAT-I-CAP-MIASTO-Q1 (Wątek F) — sygnał Ulepszeń na samej górze panelu
   „Podział pracy" + dwie wyraźnie oddzielone kolumny Budynki/Ulepszenia nad suwakiem. */
.civ-cs .praca-split-summary{display:flex;align-items:baseline;gap:0.3em;font-size:0.86em;font-weight:700;
  color:#8ec5ff;margin:0.1em 0 0.3em;}
.civ-cs .praca-split-summary b{font-size:1.1em;}
.civ-cs .praca-split-cols{display:flex;gap:0.5em;margin-bottom:0.32em;}
.civ-cs .praca-split-col{flex:1 1 50%;padding:0.3em 0.42em;border-radius:6px;background:rgba(255,255,255,0.04);
  border:1px solid rgba(255,255,255,0.08);}
.civ-cs .praca-split-col.right{border-left:2px solid rgba(142,197,255,0.35);}
.civ-cs .praca-split-col-lbl{display:flex;align-items:center;gap:0.16em;font-size:0.7em;color:var(--muted);
  text-transform:uppercase;letter-spacing:0.04em;margin-bottom:0.14em;}
.civ-cs .praca-split-col b{font-size:0.92em;}
.civ-cs .civ-w4-order-banner{display:flex;align-items:center;justify-content:center;gap:0.55em;margin-top:0.42em;padding:0.68em 0.75em;border-radius:9px;font-size:0.82em;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;}
.civ-cs .civ-w4-order-banner.ok{color:#7ad0a0;border:1px solid rgba(74,158,106,0.45);background:rgba(74,158,106,0.08);}
.civ-cs .civ-w4-order-banner.warn{color:#e0a860;border:1px solid rgba(224,168,96,0.4);background:rgba(224,168,96,0.08);}
.civ-cs .civ-w4-order-banner.crit{color:#ff8888;border:1px solid rgba(255,80,80,0.45);background:rgba(211,50,50,0.12);}
.civ-cs .civ-w4-order-banner.rebel{color:#e08a8a;border:1px solid rgba(200,64,64,0.45);background:rgba(200,64,64,0.1);}
.civ-cs .civ-breakdown-block .or-bar{height:8px;border-radius:5px;background:rgba(255,255,255,0.08);border:none;margin:0.12em 0 0.22em;}
.civ-cs .praca-split-bar .fbtxt{pointer-events:none;z-index:1;}
.civ-cs .civ-w4-tab-card{border:2px solid rgba(232,216,138,.42);border-radius:14px;overflow:hidden;
  background:linear-gradient(180deg,rgba(18,24,32,.97),rgba(8,10,16,.97));box-shadow:0 14px 36px rgba(0,0,0,.6);
  width:100%;max-width:24em;}
.civ-cs .civ-w4-tab-card.civ-w4-tab-card--scroll{display:flex;flex-direction:column;max-height:min(72vh,calc(100vh - 220px));min-height:0;}
.civ-cs .civ-w4-tab-card--scroll .civ-w4-tab-body--scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;
  padding-bottom:0.65em;scrollbar-width:thin;}
.civ-v-left-main.civ-v-left-main-split > .civ-w4-tab-card.civ-w4-tab-card--scroll{
  flex:1 1 auto;min-height:0;max-height:none;
}
.civ-cs .civ-w4-tab-card--scroll .civ-w4-tab-body--scroll.civ-v-recruit-body{
  display:flex;flex-direction:column;overflow:hidden;
}
.civ-cs .civ-v-recruit-body .list-scroll-fill{flex:1 1 auto;min-height:0;max-height:none;
  overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;}
.civ-cs .civ-w4-tab-card--scroll .civ-w4-tab-body--scroll::-webkit-scrollbar{width:5px;}
.civ-cs .civ-w4-tab-card--scroll .civ-w4-tab-body--scroll::-webkit-scrollbar-thumb{background:rgba(212,175,90,0.22);border-radius:3px;}
.civ-cs .civ-w4-tab-body{padding:0 0.85em 0.55em;}
.civ-cs .civ-w4-tab-body .ptitle{margin:0 -0.85em 0.38em;padding-left:0.85em;padding-right:0.85em;width:calc(100% + 1.7em);}
.civ-cs .civ-w4-tab-body > .panel,.civ-cs .civ-w4-tab-body > div.panel{border:none;border-radius:0;background:transparent;box-shadow:none;padding:0 0 0.12em;}
.civ-cs .civ-w4-tab-body .ptitle{margin:0;border-radius:0;}
.civ-cs .civ-w4-tab-foot{border-top:1px solid rgba(232,216,138,.16);background:rgba(255,255,255,.015);}
.civ-cs .civ-w4-tab-foot .civ-w4-surowce-foot{border:none;border-radius:0;background:transparent;padding:0.55em 0.85em;margin:0;}
.civ-cs .civ-w4-subhd{font-size:0.68em;letter-spacing:.14em;text-transform:uppercase;color:#a08030;margin-bottom:0.22em;
  display:flex;justify-content:space-between;align-items:baseline;gap:0.35em;}
.civ-cs .civ-w4-subhd-pct{color:#e8e0c8;font-weight:600;letter-spacing:normal;text-transform:none;flex-shrink:0;}
.civ-cs .civ-w4-subhd-pts{color:#a09880;font-weight:400;letter-spacing:normal;text-transform:none;margin-left:0.35em;}
.civ-cs .civ-w4-pct-bar{height:8px;border-radius:5px;background:rgba(255,255,255,.08);overflow:hidden;margin-bottom:0.28em;}
.civ-cs .civ-w4-pct-fill{height:100%;border-radius:5px;}
.civ-cs .civ-w4-inline-breakdown{font-size:0.74em;line-height:1.65;margin-bottom:0.55em;}
.civ-cs .civ-w4-inline-breakdown.pos{color:#7ad0a0;}
.civ-cs .civ-w4-inline-breakdown.neg{color:#e08a8a;}
.civ-cs .civ-w4-inline-breakdown.muted{color:#8a8070;font-style:italic;}
.civ-cs .civ-w4-section-hd{font-size:0.68em;letter-spacing:.14em;text-transform:uppercase;color:#a08030;
  margin:0.55em 0 0.38em;padding-top:0.35em;border-top:1px solid rgba(232,216,138,.12);}
.civ-cs .civ-w4-tab-body .civ-breakdown-block .subhd{font-size:0.68em;letter-spacing:.14em;text-transform:uppercase;color:#a08030;}
.civ-cs .civ-w4-tab-body .civ-breakdown-block .muted{font-size:0.68em;letter-spacing:.1em;text-transform:uppercase;color:#8a8070;}
.civ-cs .picon{width:3.4em;height:3.4em;border:2px solid var(--gold);border-radius:4px;background:var(--panel2);display:flex;align-items:center;justify-content:center;font-size:1.9em;flex-shrink:0;}
.civ-cs .qitem{background:var(--panel2);border:1px solid var(--border);border-radius:3px;padding:0.1em 0.45em;font-size:0.8em;display:flex;align-items:center;gap:0.25em;}
.civ-cs .qitem.qitem-draggable .qitem-grip{cursor:grab;}
.civ-cs .qitem.qitem-draggable{cursor:grab;}
.civ-cs .qitem.qitem-draggable button{cursor:pointer;}
.civ-cs .qitem.is-dragging{opacity:0.42;}
.civ-cs .qitem.is-drop-target{border-color:var(--gold);box-shadow:0 0 0 1px rgba(232,216,138,0.35);}
.civ-cs .qitem-grip{color:var(--muted);font-size:0.68em;letter-spacing:-0.14em;padding:0 0.12em;user-select:none;flex-shrink:0;line-height:1;opacity:0.75;}
.civ-cs .qitem-grip:hover{color:var(--gold);opacity:1;}
.civ-cs .qitem-eta{font-size:0.72em;color:var(--blue,#6ab0e8);white-space:nowrap;flex-shrink:0;line-height:1.2;}
.civ-cs .qitem-eta.muted-eta{color:var(--muted,#8a8070);}
.civ-cs .qitem-cost{font-size:0.72em;color:var(--muted,#8a8070);white-space:nowrap;flex-shrink:0;display:inline-flex;align-items:center;gap:0.12em;line-height:1.2;}
.civ-cs .qitem .qitem-ic{width:1.05em;height:1.05em;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;}
.civ-cs .qitem .qitem-ic svg{width:1.05em;height:1.05em;display:block;}
.civ-cs .qitem .qitem-ic .unit-infographic-medallion{width:1.05em;height:1.05em;border:none;}
.civ-cs .qitem .btn{flex-shrink:0;}
.civ-cs .hpb{height:0.4em;background:var(--panel2);border:1px solid var(--border);border-radius:2px;overflow:hidden;margin-top:0.15em;}
.civ-cs .hpf{height:100%;border-radius:2px;background:var(--green);} .civ-cs .hpl{background:var(--red);}
.civ-cs .rgrid{display:grid;grid-template-columns:1fr 1fr;gap:0.25em;}
.civ-cs .res.res-on{border-color:rgba(107,191,89,0.45);opacity:1;}
.civ-cs .res.res-off{opacity:0.38;border-style:dashed;filter:grayscale(0.85);}
.civ-cs .cring{display:flex;align-items:center;justify-content:center;width:3.6em;height:3.6em;border:3px solid var(--gold);
  border-radius:50%;font-size:0.9em;font-weight:700;color:var(--gold);margin:0.2em auto;background:radial-gradient(circle,#2a2530,#1b1f26);}
.civ-cs #ftr{background:linear-gradient(180deg,#1a2030,#141820);border-top:1px solid var(--border);padding:0.35em 0.55em;display:flex;align-items:center;gap:0.35em;flex-shrink:0;}
.civ-cs #ftr-r{margin-left:auto;display:flex;align-items:center;gap:0.45em;font-size:0.78em;}
.civ-cs .okolica{padding:0;}
.civ-cs .okolica h3{display:none;}
.civ-cs .okwrap{display:flex;gap:1em;align-items:flex-start;flex-wrap:wrap;}
.civ-cs .okolica-grid-wrap{position:relative;display:inline-block;line-height:0;}
.civ-cs #cs-okolica{position:relative;z-index:2;cursor:default;}
.civ-cs #cs-okolica svg{display:block;touch-action:manipulation;pointer-events:none;}
.civ-cs .ok-hex-hit{position:absolute;z-index:3;padding:0;margin:0;border:none;background:transparent;cursor:pointer;touch-action:manipulation;}
.civ-cs .ok-hex-hit:focus-visible{outline:2px solid var(--gold);outline-offset:1px;}
.civ-cs .oklegend{font-size:0.78em;color:var(--muted);display:flex;flex-direction:column;gap:0.25em;}
.civ-cs .sw{display:inline-block;width:0.75em;height:0.75em;border-radius:2px;vertical-align:middle;margin-right:0.3em;}
.civ-cs .okstats{display:flex;flex-wrap:wrap;gap:0.45em;margin-bottom:0.2em;}
.civ-cs .okstats.is-collapsed{display:none;}
.civ-cs .okstat{background:var(--panel2);border:1px solid var(--border);border-radius:4px;padding:0.3em 0.65em;font-size:0.82em;line-height:1.3;min-width:5.5em;}
.civ-cs .okstat b{color:var(--gold);font-size:1.1em;}
.civ-cs .okstat .ks{display:block;color:var(--muted);font-size:0.8em;text-transform:uppercase;letter-spacing:.04em;}
.civ-cs .okhint{font-size:0.76em;color:var(--muted);margin-top:0.55em;font-style:italic;flex-basis:100%;}
.civ-cs .okhint.is-collapsed{display:none;}
.civ-cs .okolica-compact-row{margin:0.12em 0 0.38em;}
.civ-cs .okolica-toolbar{display:flex;align-items:center;flex-wrap:nowrap;gap:0.2em;
  margin:0.12em 0 0.38em;padding:0.2em 0.38em;
  background:var(--panel2);border:1px solid var(--border);border-radius:4px;
  overflow-x:auto;min-width:0;}
.civ-cs .okolica-toolbar.hover-detail-anchor{cursor:help;}
.civ-cs .okolica-toolbar-profiles{display:flex;flex-wrap:nowrap;gap:0.16em;flex-shrink:0;}
.civ-cs .okolica-toolbar-profiles button{font-size:0.66em;padding:0.1em 0.28em;border:1px solid var(--border);
  background:var(--panel);color:var(--muted);border-radius:3px;cursor:pointer;font-family:inherit;white-space:nowrap;line-height:1.25;}
.civ-cs .okolica-toolbar-profiles button.on{border-color:var(--gold);color:var(--gold);background:#2a2530;}
.civ-cs .okolica-toolbar-profiles button:disabled{opacity:0.55;cursor:default;}
.civ-cs .okolica-toolbar-profiles button.okolica-profile-btn{display:inline-flex;align-items:center;gap:0.28em;
  padding:0.12em 0.38em;}
.civ-cs .okolica-toolbar-profiles .okolica-profile-glyph{display:inline-flex;align-items:center;justify-content:center;
  width:1.15em;height:1.15em;flex-shrink:0;}
.civ-cs .okolica-toolbar-profiles .okolica-profile-ic{width:100%;height:100%;display:block;}
.civ-cs .okolica-toolbar-profiles .okolica-profile-lbl{font-size:0.95em;line-height:1;}
.civ-cs .okolica-toolbar-profiles button.okolica-restore-btn{min-width:1.65em;padding:0.12em 0.32em;font-size:0.85em;}
.civ-cs .okolica-mode-hint{font-size:0.68em;color:var(--muted);margin:0.12em 0 0.22em;line-height:1.35;}
.civ-cs .okolica-grid-host{margin-top:0.15em;max-height:11em;overflow:auto;}
.civ-cs .okolica-compact-inner{display:flex;align-items:center;justify-content:space-between;gap:0.45em;flex-wrap:wrap;
  padding:0.28em 0.45em;background:var(--panel2);border:1px solid var(--border);border-radius:4px;}
.civ-cs .okolica-compact-inner.hover-detail-anchor{cursor:help;}
.civ-cs .okolica-info-link{font-size:0.72em;font-weight:600;text-decoration:underline dotted;text-underline-offset:2px;
  pointer-events:auto;cursor:pointer;position:relative;z-index:6;background:none;border:none;padding:0.18em 0.32em;margin:0;
  font-family:inherit;color:inherit;line-height:inherit;text-transform:inherit;letter-spacing:inherit;}
.civ-cs .okolica-info-link:hover,.civ-cs .okolica-info-link:focus-visible{color:var(--gold);}
.civ-cs .civ-w4-surowce-detail{pointer-events:auto;cursor:pointer;position:relative;z-index:6;background:none;border:none;padding:0.18em 0.32em;margin:0;
  font-family:inherit;color:inherit;line-height:inherit;text-transform:inherit;letter-spacing:inherit;}
.civ-cs .civ-w4-surowce-detail:hover,.civ-cs .civ-w4-surowce-detail:focus-visible{color:var(--gold);}
.civ-cs .ptitle .okolica-info-link,.civ-cs .ptitle .civ-w4-panel-detail{flex-shrink:0;pointer-events:auto;}
.civ-ux-right .ptitle,.civ-ux-left .ptitle{position:relative;z-index:3;isolation:isolate;}
.civ-ux-right .civ-w4-tab-body--scroll .ptitle{z-index:4;}
.civ-detail-scope .detail-card.okolica-detail-card{font-size:0.84em;line-height:1.42;}
.civ-detail-scope .detail-card.okolica-detail-card .dc-grid{grid-template-columns:minmax(7em,0.95fr) 1.05fr;}
.civ-cs .cs-order .or-t{font-size:0.78em;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--gold);
  border-bottom:1px solid var(--border);padding-bottom:0.25em;margin-bottom:0.35em;display:flex;justify-content:space-between;align-items:center;}
.civ-cs .cs-order .or-r{display:flex;justify-content:space-between;padding:0.08em 0;font-size:0.82em;}
.civ-cs .cs-order .or-l{color:var(--muted);}
.civ-cs .cs-order .or-bar{height:0.55em;background:#111518;border:1px solid var(--border);border-radius:2px;overflow:hidden;margin:0.15em 0 0.3em;}
.civ-cs .cs-order .or-fill{height:100%;}
.civ-cs .cs-order .or-status{margin-top:0.35em;padding:0.25em 0.45em;border-radius:3px;font-size:0.78em;font-weight:700;text-align:center;}
.civ-cs .cs-order .or-status.ok{background:rgba(107,191,89,0.12);color:var(--green);border:1px solid rgba(107,191,89,0.35);}
.civ-cs .cs-order .or-status.t1{background:rgba(217,138,58,0.12);color:#d98a3a;border:1px solid rgba(217,138,58,0.35);}
.civ-cs .cs-order .or-status.t2{background:rgba(211,107,94,0.15);color:var(--red);border:1px solid rgba(211,107,94,0.45);}
.civ-cs .hbtn.active{background:linear-gradient(180deg,#2a5a28,#1e4020);border-color:var(--green);color:#dff5d8;box-shadow:0 0 8px rgba(107,191,89,.45);}
/* R-AUTOWYZYWIENIE-STAN-PRZYCISKU-Q1-B (Maciej, zrzut panelu miasta): przelacznik
   wyzywienia dawal sie odczytac WYLACZNIE po tym, ze wariant WLACZONY swieci (.active).
   Wariant WYLACZONY wygladal jak kazdy inny, w pelni aktywny .hbtn (pelny tekst
   var(--text) + zloty kontur), wiec „ciemny" przycisk nie czytal sie jako WYLACZONY,
   tylko jako „zwykly przycisk do klikniecia". Stan WYL dostaje wiec jawne WYGASZENIE
   — dokladnie ta sama para co istniejacy .civ-cs .fsbtn / .fsbtn.active wyzej
   (nieaktywny: ten sam gradient #2a3040->#1e2530 + color:var(--muted); aktywny: kolor
   nasycony + wyroznienie). Zadnej nowej konwencji: swieci = WL, wygaszony = WYL.
   TYLKO WYGLAD — logika przelaczania nietknieta. */
.civ-cs .hbtn.off{background:linear-gradient(180deg,#2a3040,#1e2530);border-color:var(--border);
  color:var(--muted);box-shadow:none;font-weight:400;}
.civ-cs .hbtn.off:hover{background:linear-gradient(180deg,#333a4c,#252d3a);border-color:var(--bord2);color:var(--text);}
.civ-cs .okprof{display:flex;flex-wrap:wrap;gap:0.25em;margin:0.35em 0;}
.civ-cs .okprof button{font-size:0.72em;padding:0.15em 0.45em;border:1px solid var(--border);background:var(--panel2);color:var(--muted);border-radius:3px;cursor:pointer;font-family:inherit;}
.civ-cs .okprof button.on{border-color:var(--gold);color:var(--gold);background:#2a2530;}
.civ-cs .oktile-btn{font-size:0.65em;padding:0 0.25em;margin-left:0.15em;cursor:pointer;border:1px solid var(--border);background:var(--panel);border-radius:2px;color:var(--gold);}
.civ-cs .cs-order .or-ph{font-size:0.66em;color:var(--muted);border:1px solid var(--border);border-radius:3px;padding:0 0.3em;}
.civ-cs .cs-order .or-lines{font-size:0.72em;color:var(--muted);margin:0.15em 0 0.35em;line-height:1.35;padding-left:0.15em;}
.civ-cs .cs-order .or-lines .pos{color:var(--green);}
.civ-cs .cs-order .or-lines .neg{color:var(--red);}
.civ-cs .civ-breakdown-block{margin-top:0.38em;padding-top:0.12em;}
.civ-cs .civ-breakdown-block .or-r{display:flex;justify-content:space-between;padding:0.08em 0;font-size:0.82em;}
.civ-cs .civ-breakdown-block .or-l{color:var(--muted);}
.civ-cs .civ-breakdown-block .or-bar{height:0.55em;background:#111518;border:1px solid var(--border);border-radius:2px;overflow:hidden;margin:0.12em 0 0.22em;}
.civ-cs .civ-breakdown-block .or-fill{height:100%;}
.civ-cs .civ-breakdown-block .or-lines{font-size:0.72em;color:var(--muted);margin:0.1em 0 0.28em;line-height:1.38;padding-left:0.12em;}
.civ-cs .civ-breakdown-block .or-lines .pos{color:var(--green);}
.civ-cs .civ-breakdown-block .or-lines .neg{color:var(--red);}
.civ-cs .civ-breakdown-block .or-lines .muted-line{color:var(--muted);font-style:italic;}
.civ-cs .civ-breakdown-block .or-status{margin-top:0.28em;padding:0.25em 0.45em;border-radius:3px;font-size:0.78em;font-weight:700;text-align:center;}
.civ-cs .civ-breakdown-block .or-status.ok{background:rgba(107,191,89,0.12);color:var(--green);border:1px solid rgba(107,191,89,0.35);}
.civ-cs .civ-breakdown-block .or-status.t1{background:rgba(217,138,58,0.12);color:#d98a3a;border:1px solid rgba(217,138,58,0.35);}
.civ-cs .civ-breakdown-block .or-status.t2{background:rgba(211,107,94,0.15);color:var(--red);border:1px solid rgba(211,107,94,0.45);}
.civ-cs .civ-breakdown-block .or-status.crit{background:rgba(211,50,50,0.22);color:#ff8888;border:1px solid rgba(255,80,80,0.55);}
.civ-cs .hrow{display:flex;justify-content:space-between;align-items:center;font-size:0.82em;padding:0.1em 0;}
.civ-cs .slider-row{margin-bottom:0.22em;}
.civ-cs .slider-row label{display:flex;justify-content:space-between;font-size:0.72em;margin-bottom:0.06em;gap:0.3em;}
.civ-cs .slider-row input[type=range]{width:100%;accent-color:var(--gold);height:0.85em;}
.civ-cs .praca-balance{margin-top:0.12em;}
.civ-cs .praca-balance-labels{display:flex;justify-content:space-between;align-items:flex-end;gap:0.5em;margin-bottom:0.1em;}
.civ-cs .praca-side{display:flex;flex-direction:column;gap:0.04em;min-width:4.5em;}
.civ-cs .praca-side.right{align-items:flex-end;text-align:right;}
.civ-cs .praca-side .lbl{font-size:0.72em;color:var(--muted);letter-spacing:.02em;}
.civ-cs .praca-side .pct{font-size:0.95em;font-weight:700;line-height:1.1;}
.civ-cs .praca-balance input[type=range]{width:100%;accent-color:var(--gold);height:0.85em;margin:0.05em 0;}
.civ-cs .praca-balance-hint{font-size:0.65em;color:var(--muted);text-align:center;margin-top:0.1em;line-height:1.3;}
.civ-cs .praca-split-info{margin-top:0.35em;display:flex;flex-direction:column;gap:0.18em;font-size:0.74em;line-height:1.35;}
.civ-cs .praca-split-info .psi-row{display:flex;justify-content:space-between;align-items:flex-start;gap:0.45em;}
.civ-cs .praca-split-info .psi-lbl{color:var(--muted);flex:0 0 auto;}
.civ-cs .praca-split-info .psi-val{text-align:right;flex:1 1 auto;}
.civ-cs .praca-split-info .psi-sub{font-size:0.92em;color:var(--muted);margin-top:0.06em;}
.civ-cs .praca-split-chips{margin:0.28em 0 0.12em;}
.civ-cs .civ-cs-chip-ic-wrap{display:inline-flex;align-items:center;vertical-align:middle;margin-right:0.1em;}
.civ-cs .civ-cs-chip-ic{width:1em;height:1em;color:var(--gold);flex-shrink:0;}
.civ-cs .civ-cs-inline-loaf{display:inline-flex;align-items:center;vertical-align:middle;margin-right:0.06em;}
.civ-cs .civ-cs-inline-loaf .civ-v-loaf-ic{width:0.9em;height:0.95em;}
.civ-detail-scope .detail-card .dc-v .civ-cs-chip-ic-wrap,
.civ-detail-scope .detail-card .dc-note .civ-cs-chip-ic-wrap,
.civ-detail-scope .detail-card .dc-formula .civ-cs-chip-ic-wrap,
.civ-detail-scope .detail-card .dc-section .civ-cs-chip-ic-wrap,
.civ-detail-scope .detail-card .dc-algo-step .civ-cs-chip-ic-wrap,
.civ-cs .detail-card .dc-v .civ-cs-chip-ic-wrap,
.civ-cs .detail-card .dc-note .civ-cs-chip-ic-wrap,
.civ-cs .detail-card .dc-formula .civ-cs-chip-ic-wrap,
.civ-cs .detail-card .dc-section .civ-cs-chip-ic-wrap,
.civ-cs .detail-card .dc-algo-step .civ-cs-chip-ic-wrap,
.civ-cs .or-status .civ-cs-chip-ic-wrap,
.civ-cs .or-status .civ-cs-inline-loaf{display:inline-flex;align-items:center;vertical-align:middle;margin-right:0.08em;}
.civ-cs .praca-split-bar .fbtxt{display:flex;align-items:center;justify-content:center;gap:0.08em;flex-wrap:wrap;}
.civ-cs .praca-split-info .psi-lbl{display:inline-flex;align-items:center;gap:0.12em;}
.civ-cs .chip .cl{display:inline-flex;align-items:center;gap:0.1em;}
.civ-cs .wealth-grid{display:flex;flex-wrap:wrap;gap:0.22em;}
.civ-cs .wealth-compact-wrap{margin:0.06em 0 0.28em;padding:0.28em 0.34em;background:var(--panel2);border:1px solid var(--border);border-radius:6px;}
.civ-cs .wealth-compact-wrap.hover-detail-anchor{cursor:help;}
.civ-cs .wealth-compact-badges{display:flex;align-items:center;gap:0.28em;flex-wrap:wrap;margin-bottom:0.28em;}
.civ-cs .wealth-compact-stat{display:inline-flex;align-items:center;justify-content:center;gap:0.12em;
  min-width:2.1em;padding:0.18em 0.38em;border:1px solid rgba(232,216,138,0.22);border-radius:5px;
  font-size:0.78em;line-height:1;cursor:help;flex:0 0 auto;background:rgba(0,0,0,0.14);}
.civ-cs .wealth-compact-stat b{font-weight:700;font-size:1em;}
.civ-cs .wealth-compact-stat.wealth-w b{color:var(--gold);}
.civ-cs .wealth-compact-stat.wealth-mnoz b{color:#8ec8f0;}
.civ-cs .wealth-compact-stat.wealth-happy{padding:0.18em 0.32em;}
.civ-cs .wealth-compact-bar{width:100%;height:1.15em;margin:0;}
.civ-cs .wealth-compact-bar .fbtxt{font-size:0.82em;padding:0 0.25em;}
.civ-cs .wealth-compact-eta{font-size:0.66em;color:var(--muted);margin-top:0.22em;line-height:1.35;}
.civ-cs .wealth-compact-eta.ok{color:#7ad0a0;}
.civ-cs .wealth-compact-eta.warn{color:#e0a860;}
.civ-detail-scope .detail-card.wealth-detail-card{font-size:0.84em;line-height:1.42;}
.civ-detail-scope .detail-card.wealth-detail-card .dc-grid{grid-template-columns:minmax(7.5em,0.95fr) 1.05fr;}
.civ-detail-scope .detail-card.wealth-detail-card .dc-formula{font-size:0.88em;color:var(--gold);font-family:Consolas,'Courier New',monospace;margin:0.2em 0 0.35em;padding:0.25em 0.4em;
  background:rgba(0,0,0,0.25);border-radius:3px;border-left:2px solid var(--gold);}
.civ-cs .wealth-stat{flex:0 0 auto;background:var(--panel2);border:1px solid var(--border);border-radius:3px;padding:0.15em 0.38em;font-size:0.78em;}
.civ-cs .wealth-stat .ks{display:inline;color:var(--muted);font-size:0.92em;margin-right:0.25em;}
.civ-cs .wealth-stat b{color:var(--gold);font-size:0.95em;}
.civ-ux-mount.civ-cs{pointer-events:auto;}
.civ-ux-panel-scope.civ-cs{position:relative!important;inset:auto!important;display:flex!important;flex-direction:column!important;
  gap:0.48em!important;
  z-index:auto!important;width:100%;height:auto;min-height:0;
  background:transparent;color:var(--text);font-family:var(--civ-font-ui);}
.civ-ux-left .civ-ux-panel-scope.civ-cs,
.civ-ux-right .civ-ux-panel-scope.civ-cs,
.civ-ux-left-icon-rail .civ-ux-panel-scope.civ-cs,
.civ-ux-right-icon-rail .civ-ux-panel-scope.civ-cs,
.civ-ux-map-chrome .civ-ux-panel-scope.civ-cs{pointer-events:auto!important;}
.civ-ux-top .civ-ux-panel-scope.civ-cs{pointer-events:none;}
.civ-ux-right,.civ-ux-left,.civ-v-right-main,.civ-v-left-main,.civ-w4-tab-card,.civ-w4-tab-body{pointer-events:auto;}

/* The empty owned-buildings column must not cover the production list on narrow touch screens. */
@media (max-width: 603px) and (pointer: coarse){
  .civ-ux-frame:has(.civ-ux-right[data-empty-owned-buildings]) .civ-ux-left{bottom:88px;}
  .civ-ux-right[data-empty-owned-buildings]{top:auto;bottom:8px;height:74px;}
  .bld-compact-name[role=button]:focus-visible{outline:2px solid currentColor;outline-offset:1px;}
}
.civ-v-card{background:rgba(6,12,24,0.55);border:1px solid var(--civ-gold-border);border-radius:var(--civ-radius-panel);
  padding:0.45em 0.5em;margin-bottom:0.45em;box-shadow:inset 0 0 0 1px rgba(0,0,0,0.35);}
.civ-v-city-name{font-size:1.35em;font-weight:700;color:var(--civ-gold-primary);letter-spacing:0.04em;text-transform:uppercase;font-family:var(--civ-font-title);}
.civ-v-city-pop{font-size:0.78em;color:var(--muted);margin-top:0.15em;}
.civ-v-growth{margin:0.45em 0 0.55em;}
.civ-v-growth-lbl{font-size:0.68em;color:var(--muted);text-transform:uppercase;margin-bottom:0.12em;}
.civ-v-yields{display:flex;flex-direction:column;gap:0.22em;}
.civ-v-yield-row{display:flex;align-items:center;gap:0.45em;font-size:0.88em;padding:0.12em 0;
  border-bottom:1px solid rgba(255,255,255,0.04);}
.civ-v-yield-row:last-child{border-bottom:none;}
.civ-v-yield-icon{width:1.35em;text-align:center;font-size:1.05em;}
.civ-v-yield-label{flex:1;color:#c8d0dc;}
.civ-v-yield-val{font-weight:700;min-width:2.5em;text-align:right;}
.civ-v-top-strip{display:flex;align-items:center;justify-content:space-between;gap:0.5em;
  padding:0.28em 0.65em;background:linear-gradient(180deg,#121a28,#0a1018);
  border-bottom:1px solid rgba(212,175,90,0.25);font-size:0.78em;}
.civ-v-resource-bar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;
  gap:0.5rem;padding:0 0.65rem;height:100%;min-height:0;box-sizing:border-box;
  background:linear-gradient(180deg,#0c121c,#060a10);border-bottom:1px solid rgba(212,175,90,0.32);}
.civ-v-resource-bar.civ-v-resource-bar-w3{display:flex;align-items:center;justify-content:center;gap:0.65rem;
  padding:0;background:transparent;border:none;height:auto;min-height:0;width:fit-content;max-width:100%;min-width:0;margin:0 auto;box-sizing:border-box;}
.civ-v-top-stack{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;width:fit-content;max-width:min(98vw,1480px);gap:0.22rem;padding:0;box-sizing:border-box;margin:0 auto;}
.civ-v-top-flank-row{display:flex;align-items:flex-start;justify-content:center;gap:0.5rem 0.65rem;flex-wrap:nowrap;width:100%;max-width:100%;min-width:0;overflow:visible;}
.civ-v-w3-chips-flank{display:flex;align-items:center;justify-content:center;flex-wrap:nowrap;gap:0.32rem 0.48rem;
  padding:0.38rem 0.82rem;border-radius:12px;
  background:linear-gradient(180deg,rgba(22,28,40,0.94),rgba(8,10,16,0.95));border:1px solid rgba(232,216,138,0.32);
  /* R-WEB-UI-LEFT-BANNER-OVERFLOW-NARROW-WINDOW-Q1: baner kurczy sie i zawija zetony (bez wychodzenia poza okno). */
  flex:0 1 auto;min-width:0;max-width:100%;box-sizing:border-box;overflow:visible;}
.civ-v-w3-chips-flank.civ-v-w3-chips-left{justify-content:flex-end;}
.civ-v-w3-chips-flank.civ-v-w3-chips-right{justify-content:flex-start;}
.civ-v-top-line{display:flex;align-items:center;justify-content:center;gap:0.65rem;flex-wrap:wrap;width:100%;}
.civ-v-exit-bottom-row{display:flex;flex-direction:column;align-items:center;gap:0.15em;pointer-events:auto;flex-shrink:0;margin-bottom:0.12em;}
.civ-v-exit-bottom-row .civ-v-exit-map-btn{font-size:0.76em;padding:0.38em 0.9em 0.38em 0.72em;}
.civ-v-exit-bottom-row .civ-v-exit-foot-hint{font-size:0.58em;color:#8b97a8;text-align:center;white-space:nowrap;}
.civ-v-w3-bar-spacer{display:none;}
.civ-v-w3-chips-city{margin-left:0;flex:0 0 auto;width:fit-content;max-width:100%;min-width:0;}
.civ-v-w3-city-col{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:0.12rem;
  flex-shrink:0;min-width:0;max-width:100%;width:fit-content;}
.civ-v-w3-city-badge{display:inline-flex;align-items:center;gap:0.55rem;padding:0.45rem 1.05rem 0.45rem 0.75rem;
  border-radius:24px;background:linear-gradient(180deg,#151b26,#0a0d14);border:1.5px solid #e8d88a;
  box-shadow:0 5px 16px rgba(0,0,0,0.6);flex-shrink:0;max-width:100%;
  /* R-WEB-UI-CITY-VIEW-TOPBAR-ONE-LINE-AND-SIDE-PANELS-UP-Q1: plakietka miasta kurczy sie (zoom) dopiero gdy zetony nie mieszcza sie nawet w najmniejszej skali. */
  zoom:var(--civ-top-city-scale,1);}
.civ-v-w3-city-nav{display:inline-flex;align-items:center;justify-content:center;min-width:1.75em;min-height:1.75em;
  padding:0 0.22em;border:none;border-radius:7px;background:rgba(232,216,138,0.08);color:#e8d88a;
  font-size:1.15em;font-weight:700;line-height:1;cursor:pointer;opacity:0.92;font-family:inherit;
  flex-shrink:0;pointer-events:auto;}
.civ-v-w3-city-nav:hover:not(:disabled){opacity:1;color:#fff8e0;background:rgba(232,216,138,0.18);}
.civ-v-w3-city-nav:disabled{opacity:0.25;cursor:default;background:transparent;}
.civ-v-w3-city-name{font-family:var(--civ-font-title, Georgia, serif);font-size:1.35em;font-weight:700;
  color:#f0e6d0;letter-spacing:0.04em;text-transform:uppercase;line-height:1;}
.civ-v-w3-city-pop{width:1.65em;height:1.65em;border-radius:50%;background:#e8d88a;color:#2a2208;
  font-size:0.72em;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.civ-v-w3-capital-badge{font-size:0.68em;font-weight:700;color:#2a2208;background:#e8d88a;
  border-radius:10px;padding:0.2em 0.6em;white-space:nowrap;flex-shrink:0;letter-spacing:0.02em;}
.civ-v-w3-capital-btn{font-size:0.62em;font-family:inherit;font-weight:600;color:#e8d88a;
  background:transparent;border:1px solid #e8d88a;border-radius:10px;padding:0.22em 0.6em;
  white-space:nowrap;flex-shrink:0;cursor:pointer;opacity:0.9;}
.civ-v-w3-capital-btn:hover:not(:disabled){opacity:1;background:rgba(232,216,138,0.14);}
.civ-v-w3-capital-btn:disabled{opacity:0.35;cursor:not-allowed;}
.civ-v-adm-btn{display:inline-flex;align-items:center;gap:0.35em;}
.civ-v-adm-btn.is-hired{background:rgba(232,216,138,0.12);}
.civ-v-adm-btn.is-idle{border-color:#c0392b;color:#e8a49b;}
.civ-v-adm-chip{cursor:default;font-size:0.8em;}
.civ-v-adm-chip.is-idle{border-color:rgba(192,57,43,0.6);color:#e8a49b;}
${ADMINISTRATOR_ICON_CSS}
.civ-v-w3-chips{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:0.35rem 0.55rem;
  padding:0.3rem 0.85rem;border-radius:12px;
  background:linear-gradient(180deg,rgba(22,28,40,0.94),rgba(8,10,16,0.95));border:1px solid rgba(232,216,138,0.32);
  flex:1 1 auto;width:100%;max-width:100%;min-width:0;overflow-x:visible;overflow-y:visible;}
.civ-v-w3-chips-stacked{flex-direction:column;align-items:stretch;flex-wrap:nowrap;gap:0.22rem;
  padding:0.34rem 0.9rem 0.38rem;}
.civ-v-w3-chips-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:0.7rem;
  align-items:center;justify-items:center;width:100%;}
.civ-v-w3-chips-row + .civ-v-w3-chips-row{padding-top:0.24rem;border-top:1px solid rgba(232,216,138,0.18);}
.civ-v-w3-chips-stacked .civ-v-w3-chip{justify-content:center;width:100%;max-width:100%;min-width:0;
  flex-wrap:wrap;row-gap:0.08rem;}
.civ-v-w3-chips-stacked.civ-v-w3-chips-city{width:100%;}
.civ-v-w3-chip{display:inline-flex;align-items:center;gap:0.48rem;white-space:nowrap;flex-shrink:0;
  font-size:calc(1.56em * var(--civ-top-chip-scale,1));line-height:1.2;border:none;background:transparent;padding:0.14em 0.2em;margin:0;
  cursor:pointer;border-radius:4px;font-family:inherit;color:inherit;}
.civ-v-w3-chip:hover{background:rgba(212,175,90,0.1);}
.civ-v-w3-chip:focus-visible{outline:2px solid var(--gold);outline-offset:2px;}
.civ-v-w3-chip{--civ-res-self:var(--civ-gold-primary);}
.civ-v-w3-chip-icon{display:flex;align-items:center;justify-content:center;color:var(--civ-res-self);font-size:1.15em;line-height:1;}
/* Ikona chipa jest wstrzykiwana jako brandowy <svg class="civ-cs-chip-ic"> ze stroke
   przepisanym na currentColor — a reguła .civ-cs .civ-cs-chip-ic{color:var(--gold)}
   o swoistości (0,2,0) BIJE dziedziczenie z .civ-v-w3-chip-icon (0,1,0). Bez reguły niżej
   ikona surowca w panelu miasta maluje się kolorem --gold scope'u, a nie paletą: dziś obie
   wartości są równe #e8d88a, więc rozjazdu nie widać gołym okiem, ale MUTACJA PALETY NIE
   RUSZA IKONY (złapane w rundzie 1 — zrzut mutacji panelu miasta wyszedł bajtowo identyczny
   ze zrzutem PO). Trzy klasy = (0,3,0), więc wygrywa niezależnie od kolejności w arkuszu.
   Pilnuje tego asercja A5f w tools/kolor-surowce-spojnosc-test.cjs. */
.civ-v-w3-chip .civ-v-w3-chip-icon .civ-cs-chip-ic{color:var(--civ-res-self);}
.civ-v-w3-chip-icon .civ-v-loaf-ic{width:1.2em;height:1.3em;}
.civ-v-w3-sci-med{display:inline-flex;align-items:center;justify-content:center;
  width:1.35em;height:1.35em;border-radius:50%;flex-shrink:0;
  background:radial-gradient(circle at 35% 30%,#8fb6e0,#3a5f8a);border:1px solid #26456a;}
.civ-v-w3-sci-med .civ-science-owl-ic{width:0.82em;height:0.82em;color:#0a1628;}
.civ-v-w3-chip-icon .civ-science-owl-ic{width:1.05em;height:1.05em;color:#0a1628;}
.civ-v-w3-chip-lbl{font-size:0.95em;color:#a8a090;font-weight:600;}
.civ-v-w3-chip-val{font-size:1.08em;font-weight:700;color:var(--civ-res-self);}
.civ-v-w3-chip-val.green{color:var(--green);}
.civ-v-w3-chip-val.red{color:var(--red);}
/* R-HUD-MIASTO-STAN-CYWILIZACJI: wkład TEGO miasta — mała liczba obok dużej sumy
   cywilizacji (.civ-v-w3-chip-val), ta sama konwencja co .civ-v-res-delta niżej. */
.civ-v-w3-chip-delta{font-size:0.62em;font-weight:700;margin-left:0.18em;line-height:1;}
.civ-v-w3-chip-delta.green{color:var(--green);}
.civ-v-w3-chip-delta.red{color:var(--red);}
/* R-HUD-MIASTO-STOCK-TEMPO-TRZY-ELEMENTY: trzeci element — realny ZAPAS całej
   cywilizacji, w nawiasie, ZŁOTY (odrębny kolor od tempa), pod małą liczbą. */
.civ-v-w3-chip-stock{font-size:0.62em;font-weight:700;margin-left:0.18em;line-height:1;color:var(--civ-res-self);}
.civ-v-w3-chip-sep{width:1px;height:1.45em;background:rgba(232,216,138,0.2);flex-shrink:0;}
.civ-v-w3-top-actions{display:flex;align-items:center;gap:0.75rem;flex-shrink:0;margin-left:0.35rem;}
.civ-v-exit-map-btn{display:inline-flex;align-items:center;gap:0.38em;padding:0.38em 0.85em 0.38em 0.65em;
  border-radius:10px;border:2px solid rgba(232,216,138,0.55);
  background:linear-gradient(180deg,#5a3018,#2a1408);color:#fff8e0;
  font-size:0.76em;font-weight:700;cursor:pointer;letter-spacing:0.06em;text-transform:uppercase;
  font-family:inherit;line-height:1;box-shadow:0 2px 10px rgba(0,0,0,0.45);}
.civ-v-exit-map-btn:hover{border-color:#e8d88a;background:linear-gradient(180deg,#7a4020,#3a1808);}
.civ-v-exit-map-btn:focus-visible{outline:2px solid var(--gold);outline-offset:2px;}
.civ-v-exit-map-btn .civ-v-exit-ic{display:flex;align-items:center;justify-content:center;width:1.35em;height:1.35em;}
.civ-v-resource-bar-w3 .civ-v-top-close{width:2.45em;height:2.45em;padding:0;border-radius:10px;
  border:1px solid rgba(232,216,138,0.35);background:linear-gradient(180deg,#161c28,#0a0d14);color:#e8d88a;
  font-size:1.05em;display:flex;align-items:center;justify-content:center;line-height:1;}
.civ-v-res-city{font-size:0.85em;font-weight:700;color:#d4af5a;letter-spacing:0.07em;text-transform:uppercase;
  white-space:nowrap;align-self:center;padding-right:0;line-height:1;flex-shrink:0;}
.civ-v-res-head{display:flex;align-items:center;gap:0.55rem;justify-self:start;min-width:0;max-width:min(44vw,520px);}
.civ-v-garrison-inline{display:flex;align-items:center;justify-content:center;gap:0.42rem;min-width:0;overflow-x:auto;scrollbar-width:none;
  padding:0.1rem 0;-ms-overflow-style:none;width:auto;max-width:100%;text-align:center;align-self:center;}
.civ-v-garrison-inline::-webkit-scrollbar{display:none;}
.civ-v-garrison-label{display:inline-flex;align-items:center;gap:0.32em;font-size:0.94em;font-weight:700;color:#f0e6d0;
  letter-spacing:0.03em;flex-shrink:0;white-space:nowrap;cursor:pointer;border-radius:7px;padding:0.26em 0.52em;
  background:rgba(20,25,34,0.72);border:1px solid rgba(212,175,90,0.34);
  transition:color .15s,border-color .15s,background .15s,box-shadow .15s;}
.civ-v-garrison-label:hover,.civ-v-garrison-label:focus-visible{color:#f0e8b8;border-color:rgba(212,175,90,0.28);
  background:rgba(212,175,90,0.08);outline:none;}
.civ-v-garrison-label.is-pinned{color:#fff8df;border-color:#e0b24a;background:rgba(94,64,22,0.38);
  box-shadow:0 0 0 1px rgba(224,178,74,0.16),0 2px 8px rgba(0,0,0,0.35);}
.civ-v-garrison-icon{font-size:1.62em;line-height:1;display:flex;align-items:center;flex-shrink:0;opacity:1;}
.civ-v-garrison-count{font-size:0.96em;font-weight:800;color:#f0c968;min-width:1.35em;padding:0.08em 0.28em;
  border-radius:999px;background:rgba(212,175,90,0.16);text-align:center;}
.civ-v-garrison-detail-close{margin-left:auto;flex:0 0 auto;pointer-events:auto;cursor:pointer;width:1.5em;height:1.5em;
  padding:0;border:1px solid rgba(212,175,90,0.35);border-radius:3px;background:rgba(212,175,90,0.08);
  color:#e8d88a;font:inherit;font-size:0.9em;line-height:1;}
.civ-v-garrison-detail-close:hover,.civ-v-garrison-detail-close:focus-visible{background:rgba(212,175,90,0.24);
  color:#fff8df;outline:2px solid rgba(232,216,138,0.55);outline-offset:1px;}
.civ-v-garrison-chip{display:inline-flex;align-items:center;gap:0.3em;padding:0.22em 0.52em;border-radius:3px;
  background:rgba(20,28,40,0.88);border:1px solid rgba(212,175,90,0.28);font-size:0.72em;line-height:1.15;flex-shrink:0;}
.civ-v-garrison-detail-list{display:flex;flex-direction:column;gap:0.35em;max-height:min(50vh,320px);overflow-y:auto;
  padding:0.15em 0.05em 0.05em;scrollbar-width:thin;}
.civ-v-garrison-detail-list .civ-v-garrison-chip{width:100%;font-size:0.78em;padding:0.35em 0.55em;}
.civ-v-garrison-detail-list .civ-v-garrison-chip .gn{max-width:none;flex:1;}
.civ-v-garrison-chip .gi{font-size:1.15em;line-height:1;}
.civ-v-garrison-chip .gn{font-weight:600;color:var(--text);max-width:7em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.civ-v-garrison-chip .hpb{width:2em;height:0.4em;background:#0a0e14;border-radius:2px;overflow:hidden;border:1px solid rgba(0,0,0,0.35);flex-shrink:0;}
.civ-v-garrison-chip .hpf{height:100%;background:linear-gradient(90deg,#2a6a2a,#6bbf59);}
.civ-v-garrison-chip .hpf.hpl{background:linear-gradient(90deg,#6a1818,#d36b5e);}
.civ-v-garrison-chip.in-garnizon{border-color:rgba(224,178,74,0.55);}
.civ-v-garrison-leave-btn{flex-shrink:0;cursor:pointer;border:1px solid rgba(212,175,90,0.4);
  background:rgba(212,175,90,0.12);color:#e0b24a;font-size:0.85em;line-height:1;border-radius:3px;
  padding:0.05em 0.32em;margin-left:0.1em;pointer-events:auto;}
.civ-v-garrison-leave-btn:hover:not(:disabled){background:rgba(212,175,90,0.28);color:#f0d290;}
.civ-v-garrison-leave-btn:disabled{opacity:0.35;cursor:not-allowed;border-color:rgba(212,175,90,0.2);}
.civ-v-garrison-leave-all-btn{pointer-events:auto;}
.civ-v-garrison-leave-all-btn{display:block;width:100%;margin-top:0.5rem;cursor:pointer;
  border:1px solid rgba(212,175,90,0.45);background:rgba(212,175,90,0.14);color:#e0b24a;
  font-size:0.78em;padding:0.35em 0.6em;border-radius:4px;text-align:center;}
.civ-v-garrison-leave-all-btn:hover{background:rgba(212,175,90,0.28);color:#f0d290;}
.civ-v-garrison-empty{display:none;}
.civ-v-res-scroll{display:flex;align-items:center;justify-content:center;gap:1.15rem;
  justify-self:center;align-self:center;max-width:min(100%,96vw);
  overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-ms-overflow-style:none;
  padding:0 0.25rem;}
.civ-v-res-scroll::-webkit-scrollbar{display:none;}
.civ-v-res-item{display:inline-flex;align-items:center;gap:0.22em;font-size:1.68em;white-space:nowrap;line-height:1;}
.civ-v-res-item.civ-v-res-interactive{cursor:pointer;border-radius:4px;padding:0.1em 0.28em;margin:-0.1em -0.12em;
  border:1px solid transparent;transition:background .12s ease,border-color .12s ease,box-shadow .12s ease;}
.civ-v-res-item.civ-v-res-interactive:hover{background:rgba(212,175,90,0.14);border-color:rgba(212,175,90,0.38);
  box-shadow:0 0 0 1px rgba(212,175,90,0.08);}
.civ-v-res-item.civ-v-res-interactive:focus-visible{outline:2px solid var(--gold);outline-offset:2px;}
.civ-v-res-icon{opacity:0.95;font-size:1.05em;line-height:1;display:flex;align-items:center;}
.civ-v-res-icon .civ-v-loaf-ic{width:0.76em;height:0.84em;}
.civ-v-res-icon .civ-science-owl-ic{width:0.76em;height:0.76em;color:#0a1628;}
.civ-v-loaf-chip{width:0.62em;height:0.68em;display:inline-flex;vertical-align:-0.1em;}
.food-grow-loaf .civ-v-loaf-ic{width:0.58em;height:0.64em;display:inline-flex;}
.civ-v-loaf-ic svg{width:100%;height:100%;display:block;}
.civ-v-res-val{font-weight:700;font-size:1em;line-height:1;display:flex;align-items:center;}
.civ-v-res-delta{font-size:0.62em;font-weight:700;margin-left:0.14em;line-height:1;display:flex;align-items:center;}
.civ-v-res-delta.green{color:var(--green);}
.civ-v-res-delta.red{color:var(--red);}
.civ-v-res-delta.gold{color:var(--gold);}
.civ-v-res-delta.blue{color:var(--blue);}
.civ-v-res-sep{width:1px;height:1.35em;align-self:center;background:rgba(255,255,255,0.12);flex-shrink:0;}
.civ-v-resource-bar>.civ-v-top-close{justify-self:end;align-self:center;font-size:1.15em;padding:0.2em 0.65em;line-height:1;}
.civ-v-bld-btns{display:flex;gap:0.22em;margin-left:auto;flex-shrink:0;}
.civ-cs .list-scroll{max-height:calc(${LIST_SCROLL_VISIBLE} * ${LIST_ROW_HEIGHT_EM}em);overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;
  padding-right:0.12em;margin-bottom:0.15em;}
.civ-cs .list-scroll::-webkit-scrollbar{width:5px;}
.civ-cs .list-scroll::-webkit-scrollbar-thumb{background:var(--bord2);border-radius:3px;}
.civ-cs .mini-thumb{width:2.15em;height:2.15em;border:2px solid var(--gold);border-radius:4px;background:var(--panel2);
  display:flex;align-items:center;justify-content:center;font-size:1.1em;flex-shrink:0;line-height:1;color:var(--gold);}
.civ-cs .mini-thumb svg,.civ-cs .picon svg,.civ-cs .bi svg{width:1.35em;height:1.35em;display:block;}
.civ-cs .obelisk-ic{font-size:0;position:relative;display:inline-flex;align-items:flex-end;justify-content:center;}
.civ-cs .obelisk-ic::before{content:'';position:absolute;left:50%;bottom:0.22em;transform:translateX(-50%);
  width:0.38em;height:1.48em;background:linear-gradient(90deg,#8f6b2e 0%,#c9a04a 42%,#edd98a 50%,#c9a04a 58%,#8f6b2e 100%);
  clip-path:polygon(50% 0%,72% 11%,66% 100%,34% 100%,28% 11%);box-shadow:inset -1px 0 0 rgba(0,0,0,0.12);}
.civ-cs .obelisk-ic::after{content:'';position:absolute;left:50%;bottom:0.12em;transform:translateX(-50%);
  width:0.78em;height:0.11em;background:linear-gradient(180deg,#7a5c32,#5c4524);border-radius:1px;}
.civ-cs .mini-thumb.obelisk-ic,.civ-cs .picon.obelisk-ic{align-items:center;justify-content:center;}
.civ-cs .bi.obelisk-ic{width:1.3em;height:1.15em;vertical-align:middle;}
.civ-cs .qitem .obelisk-ic{width:1.05em;height:1.05em;flex-shrink:0;}
.civ-cs .planks-ic{font-size:0;position:relative;display:inline-flex;align-items:center;justify-content:center;}
.civ-cs .planks-ic::before{content:'';position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);
  width:1.02em;height:1.38em;border-radius:1px;
  background:
    linear-gradient(90deg,#5c4018 0%,#8f6830 38%,#c89452 50%,#8f6830 62%,#5c4018 100%) 0 0/100% 0.27em no-repeat,
    linear-gradient(90deg,#5c4018 0%,#8f6830 38%,#c89452 50%,#8f6830 62%,#5c4018 100%) 0 0.38em/100% 0.27em no-repeat,
    linear-gradient(90deg,#5c4018 0%,#8f6830 38%,#c89452 50%,#8f6830 62%,#5c4018 100%) 0 0.76em/100% 0.27em no-repeat;
  box-shadow:inset 0 0.31em 0 -0.27em rgba(0,0,0,0.14),inset 0 0.62em 0 -0.54em rgba(0,0,0,0.11);}
.civ-cs .mini-thumb.planks-ic,.civ-cs .picon.planks-ic{align-items:center;justify-content:center;}
.civ-cs .bi.planks-ic{width:1.3em;height:1.15em;vertical-align:middle;}
.civ-cs .qitem .planks-ic{width:1.05em;height:1.05em;flex-shrink:0;}
.civ-cs .mini-thumb.building-thumb-hover{cursor:help;}
.civ-cs .unit-mini-preview{width:2.85em;height:2.85em;border:2px solid var(--gold);border-radius:4px;background:#87ceeb;
  overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;position:relative;}
.civ-cs .unit-mini-canvas{width:100%;height:100%;display:block;object-fit:cover;}
.civ-cs .unit-mini-loading,.civ-cs .unit-mini-fallback{color:var(--muted);font-size:0.85em;}
.civ-detail-scope{
  --bg:#141820;--panel:#1e2430;--panel2:#171c24;--border:#2e3848;--bord2:#3d4a5c;
  --text:#e8ebf0;--muted:#8b97a8;--gold:#e0b24a;--green:#6bbf59;--red:#d36b5e;--blue:#5a9bd4;--happy:#f6c942;
  color:var(--text);font-family:'Segoe UI',Tahoma,Verdana,sans-serif;line-height:1.38;}
.civ-detail-scope .detail-card{margin:0;padding:0.38em 0.48em;background:rgba(0,0,0,0.28);
  border:1px solid var(--bord2);border-left:3px solid var(--gold);border-radius:4px;font-size:0.78em;line-height:1.38;}
.civ-detail-scope .detail-card .dc-h{font-weight:700;color:var(--gold);margin-bottom:0.22em;display:flex;align-items:center;gap:0.35em;}
.civ-detail-scope .detail-card .dc-h .mini-thumb{width:1.85em;height:1.85em;font-size:0.95em;border-width:1px;
  width:2.15em;height:2.15em;border:2px solid var(--gold);border-radius:4px;background:var(--panel2);
  display:flex;align-items:center;justify-content:center;flex-shrink:0;line-height:1;}
.civ-detail-scope .detail-card .dc-grid{display:grid;grid-template-columns:1fr 1fr;gap:0.12em 0.5em;margin-top:0.15em;}
.civ-detail-scope .detail-card .dc-l{color:var(--muted);}
.civ-detail-scope .detail-card .dc-v{word-break:break-word;}
/* P-ENTITYCARD-LINKI-KRZYZOWE-NA-PRZYCISKI-Q1 (kopia 1/3 .dc-v-btn) — ten sam trzeci,
   najlzejszy szczebel skali przyciskow co linki krzyzowe w ENTITY_CARD_CSS: 1px zlota
   obwodka + ciemne tlo, bez podkreslenia. KOTWICA MUTACJI. */
.civ-detail-scope .detail-card .dc-v-btn{-webkit-appearance:none;appearance:none;
  display:inline-block;justify-self:start;padding:0.1em 0.5em;margin:0;font:inherit;color:var(--gold);
  text-align:left;cursor:pointer;text-decoration:none;
  border:1px solid rgba(224,178,74,0.45);border-radius:5px;
  background:linear-gradient(180deg,#1b212c,#0e1219);
  box-shadow:inset 0 1px 0 rgba(224,178,74,0.10);}
.civ-detail-scope .detail-card .dc-v-btn:hover{color:#f4e6a8;border-color:var(--gold);}
.civ-detail-scope .detail-card .dc-section{font-size:0.68em;font-weight:700;text-transform:uppercase;letter-spacing:0.07em;
  color:#d4af5a;margin:0.55em 0 0.2em;padding-bottom:0.12em;border-bottom:1px solid rgba(212,175,90,0.18);}
.civ-detail-scope .detail-card .dc-section:first-of-type{margin-top:0.15em;}
.civ-detail-scope .detail-card.bld-detail-card{padding:0.32em 0.38em;}
.civ-detail-scope .detail-card.bld-detail-card .dc-h{margin-bottom:0.3em;padding-bottom:0.24em;border-bottom:1px solid rgba(212,175,90,0.24);}
.civ-detail-scope .detail-card.bld-detail-card .bld-detail-tile{margin-top:0.28em;padding:0.34em 0.42em 0.38em;
  background:rgba(0,0,0,0.24);border:1px solid rgba(212,175,90,0.18);border-radius:5px;
  box-shadow:inset 0 1px 0 rgba(232,216,138,0.04);}
.civ-detail-scope .detail-card.bld-detail-card .bld-detail-tile:first-of-type{margin-top:0.12em;}
.civ-detail-scope .detail-card.bld-detail-card .bld-detail-tile + .bld-detail-tile{margin-top:0.32em;}
.civ-detail-scope .detail-card.bld-detail-card .bld-detail-tile-hd{font-size:0.64em;font-weight:700;text-transform:uppercase;
  letter-spacing:0.08em;color:#d4af5a;margin:0 0 0.2em;padding-bottom:0.14em;border-bottom:1px solid rgba(212,175,90,0.2);}
.civ-detail-scope .detail-card.bld-detail-card .bld-detail-tile-bd .dc-grid{margin-top:0.06em;}
.civ-detail-scope .detail-card.bld-detail-card .bld-detail-tile-bd .dc-note{margin-top:0.14em;}
.civ-detail-scope .detail-card.bld-detail-card .bld-detail-tile-bd .bld-infocard-chips{margin-top:0.08em;}
.civ-detail-scope .detail-card.bld-detail-card .bld-detail-tile-bd .bld-infocard-eyebrow{margin-top:0.18em;}
.civ-detail-scope .detail-card.bld-detail-card .bld-detail-tile-bd .bld-infocard-eyebrow:first-child{margin-top:0;}
.civ-detail-scope .detail-card .dc-note{margin-top:0.35em;color:var(--muted);font-size:0.88em;font-style:italic;line-height:1.35;}
.civ-detail-scope .detail-card .dc-algo-step{font-size:0.76em;line-height:1.42;color:var(--muted);margin:0.1em 0 0.26em;padding-left:0.12em;}
.civ-detail-scope .detail-card .dc-formula{font-size:0.82em;color:var(--gold);font-family:Consolas,'Courier New',monospace;margin:0.18em 0 0.32em;padding:0.22em 0.38em;
  background:rgba(0,0,0,0.25);border-radius:3px;border-left:2px solid rgba(212,175,90,0.35);}
.civ-hover-detail-dock .civ-detail-scope .detail-card{box-shadow:none;}
.civ-hover-detail-float{display:none;position:fixed;z-index:100000;max-width:min(400px,92vw);pointer-events:none;
  padding:0.38em 0.48em;background:rgba(8,12,20,0.96);border:1px solid #e0b24a;border-radius:4px;
  box-shadow:0 6px 20px rgba(0,0,0,0.65);font-size:0.74em;line-height:1.38;}
.civ-hover-detail-float .civ-detail-scope{pointer-events:auto;}
.civ-hover-detail-float .civ-detail-scope .detail-card{border:none;background:transparent;padding:0;}
.civ-cs .mini-thumb.hover-detail-anchor,.civ-cs .unit-mini-preview.hover-detail-anchor,.civ-cs .item-row.hover-detail-anchor,.civ-cs .growth-progress-block.hover-detail-anchor,.civ-cs .wealth-compact-wrap.hover-detail-anchor{cursor:help;}
.civ-cs .item-row{display:flex;align-items:center;gap:0.32em;background:var(--panel2);border:1px solid var(--border);
  border-radius:3px;padding:0.18em 0.38em;margin-bottom:0.16em;position:relative;}
.civ-cs .item-row.is-catalog-ready{border-color:rgba(107,191,89,0.35);}
.civ-cs .item-row.is-catalog-locked,.civ-cs .item-row.is-catalog-built,.civ-cs .item-row.is-catalog-queued{
  opacity:0.52;filter:grayscale(0.75);}
.civ-cs .item-row.is-catalog-locked .mini-thumb,.civ-cs .item-row.is-catalog-built .mini-thumb{opacity:0.7;}
.civ-cs .bld-catalog-lock{font-size:0.68em;color:#d36b5e;line-height:1.35;margin-top:0.12em;}
.civ-cs .bld-catalog-ready-tag{font-size:0.66em;color:var(--green);font-weight:600;}
.civ-cs .bld-catalog-meta{font-size:0.68em;color:var(--muted);line-height:1.3;}
.civ-cs .bld-catalog-scroll{max-height:calc(${LIST_SCROLL_VISIBLE} * 3.4em);overflow-y:auto;scrollbar-width:thin;padding-right:0.1em;}
.civ-cs .bld-catalog-scroll::-webkit-scrollbar{width:5px;}
.civ-cs .bld-catalog-scroll::-webkit-scrollbar-thumb{background:var(--bord2);border-radius:3px;}
.civ-cs .bld-infocard-wrap{margin-bottom:0.55em;}
.civ-cs .bld-infocard{border:2px solid rgba(232,216,138,.4);border-radius:14px;overflow:hidden;background:linear-gradient(180deg,rgba(20,26,34,.98),rgba(8,10,16,.98));box-shadow:0 8px 24px rgba(0,0,0,.35);}
.civ-cs .bld-infocard.is-catalog-locked{opacity:.78;}
.civ-cs .bld-infocard-hd{padding:0.72em 0.85em;display:flex;align-items:center;gap:0.65em;border-bottom:1px solid rgba(232,216,138,.16);}
.civ-cs .bld-infocard-ic{width:2.4em;height:2.4em;flex:none;border-radius:9px;border:1px solid #a08030;background:radial-gradient(circle at 38% 30%,#1a2230,#0a0d14);display:flex;align-items:center;justify-content:center;color:var(--gold);}
.civ-cs .bld-infocard-ic .mini-thumb{width:100%;height:100%;border:none;background:transparent;}
.civ-cs .bld-infocard-title{font-family:Georgia,serif;font-size:1.05em;color:#e8e0c8;line-height:1.15;font-weight:600;}
.civ-cs .bld-infocard-cat{display:inline-flex;margin-top:0.28em;font-size:0.58em;letter-spacing:.1em;text-transform:uppercase;color:#0f1218;background:#c8b070;padding:0.18em 0.45em;border-radius:5px;}
.civ-cs .bld-infocard-bd{padding:0.62em 0.85em 0.72em;display:flex;flex-direction:column;gap:0.45em;}
.civ-cs .bld-infocard-chip{display:inline-flex;align-items:center;gap:0.28em;font-size:0.68em;color:#c8b898;border:1px solid rgba(232,216,138,.25);border-radius:20px;padding:0.22em 0.52em;}
.civ-cs .bld-infocard-chip.stock-missing{color:#e88a7a;border-color:rgba(232,110,90,.45);background:rgba(232,90,70,.08);}
.civ-cs .bld-req-chip,.civ-detail-scope .bld-req-chip{display:inline-flex;align-items:center;gap:0.28em;font-size:0.68em;border-radius:20px;padding:0.22em 0.52em;border:1px solid;line-height:1.25;}
.civ-cs .bld-req-chip.met,.civ-detail-scope .bld-req-chip.met{color:#6eb5ff;border-color:rgba(90,155,212,.55);background:rgba(90,155,212,.12);}
.civ-cs .bld-req-chip.unmet,.civ-detail-scope .bld-req-chip.unmet{color:#ff6b6b;border-color:rgba(232,110,90,.5);background:rgba(232,90,70,.1);}
.civ-cs .bld-req-chip .bld-req-tech-ic,.civ-detail-scope .bld-req-chip .bld-req-tech-ic{color:currentColor;opacity:0.92;}
.cp-tech-hint-link{border-radius:50%;transition:box-shadow .15s,opacity .15s;}
.cp-tech-hint-link:hover,.cp-tech-hint-link:focus-visible{box-shadow:0 0 0 2px rgba(232,216,138,.55);outline:none;}
.civ-cs .bld-infocard-chips,.civ-detail-scope .bld-infocard-chips{display:flex;flex-wrap:wrap;gap:0.35em;}
.civ-cs .bld-infocard-eyebrow,.civ-detail-scope .bld-infocard-eyebrow{font-size:0.54em;letter-spacing:.14em;text-transform:uppercase;color:#8a8478;margin-top:0.15em;}
.civ-cs .bld-infocard-eyebrow.req,.civ-detail-scope .bld-infocard-eyebrow.req{color:#c9a35a;}
.civ-cs .bld-infocard-req-access{font-size:0.68em;color:#c8b898;display:flex;align-items:center;gap:0.3em;}
/* SUROW-UI-B1/B2 (Maciej 2026-07-24): pasek surowców uproszczony (budowa/rekrutacja) — Total War-style. */
.civ-cs .civ-cs-res-strip{display:flex;flex-wrap:wrap;align-items:center;gap:0.65em;margin:0 0 0.55em;padding:0.35em 0;}
.civ-cs .civ-cs-res-chip{display:inline-flex;align-items:center;gap:0.4em;color:#e8e0c8;font-weight:600;font-variant-numeric:tabular-nums;line-height:1;}
.civ-cs .civ-cs-res-chip-ic{display:flex;align-items:center;justify-content:center;width:32px;height:32px;flex:none;color:#c8b070;}
.civ-cs .civ-cs-res-chip-ic svg{width:100%;height:100%;display:block;}
.civ-cs .civ-cs-res-chip>b{font-size:16px;line-height:32px;min-width:1.15em;}
.civ-cs .civ-cs-mil-strip{gap:0.6em;padding:0.35em 0.6em;border:1px solid rgba(232,216,138,.22);border-radius:8px;background:rgba(232,216,138,.05);}
.civ-cs .civ-cs-mil-era{font-size:0.62em;letter-spacing:.08em;text-transform:uppercase;color:#8a8070;}
.civ-cs .bld-infocard-upg{display:flex;align-items:center;gap:0.42em;padding:0.42em 0.52em;background:rgba(232,216,138,.07);border:1px solid rgba(232,216,138,.22);border-radius:9px;font-size:0.68em;color:#d8cca8;}
.civ-cs .bld-infocard-ft{display:flex;align-items:center;justify-content:space-between;padding-top:0.42em;border-top:1px solid rgba(232,216,138,.12);font-size:0.62em;color:#8a8478;}
.civ-cs .bld-infocard-era{display:inline-flex;align-items:center;gap:0.35em;letter-spacing:.06em;text-transform:uppercase;color:#b7a06a;}
.civ-cs .bld-infocard-era-dot{width:7px;height:7px;border-radius:50%;background:#c8b070;flex-shrink:0;}
.civ-cs .bld-infocard-actions{display:flex;align-items:center;justify-content:space-between;gap:0.35em;margin-top:0.12em;flex-wrap:wrap;}
.civ-cs .bld-infocard-cost{font-size:0.68em;color:var(--muted);}
.civ-cs .bld-infocard-lock{font-size:0.68em;color:#d36b5e;line-height:1.35;}
${UNIT_INFOGRAPHIC_CSS}
${UNIT_RECRUIT_CARD_CSS}
.civ-cs .item-wrap{margin-bottom:0.05em;}
.civ-cs .detail-card{margin:0.08em 0 0.22em 0.2em;padding:0.38em 0.48em;background:rgba(0,0,0,0.28);
  border:1px solid var(--bord2);border-left:3px solid var(--gold);border-radius:4px;font-size:0.74em;line-height:1.38;}
.civ-cs .detail-card .dc-h{font-weight:700;color:var(--gold);margin-bottom:0.22em;display:flex;align-items:center;gap:0.35em;}
.civ-cs .detail-card .dc-h .mini-thumb{width:1.85em;height:1.85em;font-size:0.95em;border-width:1px;}
.civ-cs .detail-card .dc-grid{display:grid;grid-template-columns:1fr 1fr;gap:0.12em 0.5em;margin-top:0.15em;}
.civ-cs .detail-card .dc-l{color:var(--muted);}
/* P-ENTITYCARD-LINKI-KRZYZOWE-NA-PRZYCISKI-Q1 (kopia 2/3 .dc-v-btn — TA KOPIA NIE BYLA
   WYMIENIONA W RECONIE DISPATCHU; ten sam selektor konczacy sie na ".detail-card .dc-v-btn",
   tylko inny korzen scope'u: ".civ-cs" zamiast ".civ-detail-scope". Pominiecie jej zostawiloby
   ten sam przycisk jako zloty podkreslony link w drugim miejscu montowania karty). */
.civ-cs .detail-card .dc-v-btn{-webkit-appearance:none;appearance:none;
  display:inline-block;justify-self:start;padding:0.1em 0.5em;margin:0;font:inherit;color:var(--gold);
  text-align:left;cursor:pointer;text-decoration:none;
  border:1px solid rgba(224,178,74,0.45);border-radius:5px;
  background:linear-gradient(180deg,#1b212c,#0e1219);
  box-shadow:inset 0 1px 0 rgba(224,178,74,0.10);}
.civ-cs .detail-card .dc-v-btn:hover{color:#f4e6a8;border-color:var(--gold);}
.civ-cs .detail-card .dc-note{margin-top:0.25em;color:var(--muted);font-size:0.92em;font-style:italic;}
.civ-cs .detail-card.bld-detail-card{padding:0.32em 0.38em;}
.civ-cs .detail-card.bld-detail-card .dc-h{margin-bottom:0.3em;padding-bottom:0.24em;border-bottom:1px solid rgba(212,175,90,0.24);}
.civ-cs .detail-card.bld-detail-card .bld-detail-tile{margin-top:0.28em;padding:0.34em 0.42em 0.38em;
  background:rgba(0,0,0,0.24);border:1px solid rgba(212,175,90,0.18);border-radius:5px;
  box-shadow:inset 0 1px 0 rgba(232,216,138,0.04);}
.civ-cs .detail-card.bld-detail-card .bld-detail-tile:first-of-type{margin-top:0.12em;}
.civ-cs .detail-card.bld-detail-card .bld-detail-tile + .bld-detail-tile{margin-top:0.32em;}
.civ-cs .detail-card.bld-detail-card .bld-detail-tile-hd{font-size:0.64em;font-weight:700;text-transform:uppercase;
  letter-spacing:0.08em;color:#d4af5a;margin:0 0 0.2em;padding-bottom:0.14em;border-bottom:1px solid rgba(212,175,90,0.2);}
.civ-cs .detail-card.bld-detail-card .bld-detail-tile-bd .dc-grid{margin-top:0.06em;}
.civ-cs .detail-card.bld-detail-card .bld-detail-tile-bd .dc-note{margin-top:0.14em;}
.civ-cs .detail-card.bld-detail-card .bld-detail-tile-bd .bld-infocard-chips{margin-top:0.08em;}
.civ-cs .detail-card.bld-detail-card .bld-detail-tile-bd .bld-infocard-eyebrow{margin-top:0.18em;}
.civ-cs .detail-card.bld-detail-card .bld-detail-tile-bd .bld-infocard-eyebrow:first-child{margin-top:0;}
.civ-cs .recruit-queue-scroll{max-height:calc(${RECRUIT_QUEUE_VISIBLE} * ${QUEUE_ROW_EM}em);overflow-y:auto;scrollbar-width:thin;padding-right:0.1em;}
.civ-cs .build-queue-scroll{max-height:calc(${BUILD_QUEUE_VISIBLE} * ${QUEUE_ROW_EM}em);overflow-y:auto;scrollbar-width:thin;padding-right:0.1em;}
.civ-v-top-strip .civ-v-tag{color:#8b97a8;letter-spacing:0.06em;text-transform:uppercase;}
.civ-v-top-close{background:linear-gradient(180deg,#5a3020,#3a1810);border:1px solid #a05040;
  color:#ffe8d0;font-size:0.85em;padding:0.15em 0.55em;border-radius:2px;cursor:pointer;font-weight:600;}
.civ-v-section-hd{font-size:0.7em;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;
  color:#d4af5a;margin:0.5em 0 0.35em;padding-bottom:0.2em;border-bottom:1px solid rgba(212,175,90,0.2);}
.civ-v-map-plaque{position:absolute;top:8%;left:50%;transform:translateX(-50%);text-align:center;pointer-events:none;}
.civ-v-map-plaque .name{font-size:1.5em;font-weight:700;color:#f0e6c8;text-shadow:0 2px 8px rgba(0,0,0,0.85);
  letter-spacing:0.12em;text-transform:uppercase;}
.civ-v-map-plaque .sub{font-size:0.72em;color:#a8b4c8;margin-top:0.2em;text-shadow:0 1px 4px #000;}
.civ-v-map-exit-float{display:none!important;}
.civ-v-map-bottom-stack{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:409;
  display:flex;flex-direction:column;align-items:stretch;gap:0.38em;
  min-width:min(440px,78vw);max-width:92vw;pointer-events:none;}
.civ-v-map-bottom-stack > *{pointer-events:auto;}
.civ-v-okolica-center{position:relative;left:auto;bottom:auto;top:auto;transform:none;
  display:flex;flex-direction:column;align-items:stretch;gap:0.32em;
  min-width:0;max-width:none;width:100%;padding:0.5rem 0.72rem 0.58rem;
  border-radius:12px;
  background:linear-gradient(180deg,rgba(16,22,34,0.97),rgba(6,8,14,0.96));
  border:2.5px solid rgba(232,216,138,0.82);
  box-shadow:0 0 0 1px rgba(212,175,90,0.45),0 0 22px rgba(232,216,138,0.12),0 10px 32px rgba(0,0,0,0.62);}
.civ-v-okolica-center .civ-v-okolica-head{margin:0;padding:0;border:none;
  font-size:0.82em;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#e8d88a;}
.civ-v-okolica-center .okolica-toolbar-map{margin:0;padding:0.32rem 0.4rem;
  border-radius:8px;border:1.5px solid rgba(232,216,138,0.55);
  background:rgba(4,8,16,0.72);justify-content:center;}
.civ-v-okolica-center .okolica-toolbar-profiles{justify-content:center;flex-wrap:wrap;gap:0.22em;}
.civ-v-okolica-center .okolica-toolbar-profiles button{
  font-size:0.72em;padding:0.18em 0.42em;border:1px solid rgba(232,216,138,0.35);
  border-radius:6px;background:rgba(12,18,28,0.9);color:#c8d0dc;}
.civ-v-okolica-center .okolica-toolbar-profiles button.okolica-profile-btn{gap:0.32em;padding:0.2em 0.48em;}
.civ-v-okolica-center .okolica-toolbar-profiles .okolica-profile-glyph{width:1.25em;height:1.25em;}
.civ-v-okolica-center .okolica-toolbar-profiles button.on{
  border-color:#e8d88a;color:#fff4c8;background:linear-gradient(180deg,#3a3018,#1a1408);
  box-shadow:0 0 0 1px rgba(232,216,138,0.55),inset 0 0 10px rgba(232,216,138,0.12);}
.civ-v-okolica-center .okolica-toolbar-profiles button.reczny.on{
  border-color:#7ad0a0;color:#dff5e8;background:linear-gradient(180deg,#1a3028,#0c1810);
  box-shadow:0 0 0 1px rgba(122,208,160,0.45),inset 0 0 8px rgba(122,208,160,0.1);}
.civ-v-okolica-center .civ-v-okmode-map{display:none;}
.civ-v-map-actions{position:relative;left:auto;bottom:auto;top:auto;transform:none;
  display:flex;flex-direction:column;align-items:center;gap:0.28em;pointer-events:auto;}
.civ-v-map-actions .civ-v-map-btn{pointer-events:auto;}
.civ-v-map-btn{background:linear-gradient(180deg,#1a3a5a,#0f2840);border:2px solid #5a9fd4;border-radius:8px;
  color:#e8f4ff;font-size:0.88em;font-weight:700;padding:0.55em 1.25em;cursor:pointer;
  box-shadow:0 4px 16px rgba(0,0,0,0.55);font-family:inherit;display:inline-flex;align-items:center;gap:0.4em;}
.civ-v-map-btn.primary{border-color:#e8d88a;color:#fff8e0;background:linear-gradient(180deg,#6a4020,#3a2010);
  font-size:0.92em;padding:0.6em 1.35em;letter-spacing:0.05em;text-transform:uppercase;}
.civ-v-map-hint{font-size:0.62em;color:#8b97a8;pointer-events:none;text-align:center;white-space:nowrap;}
.civ-v-exit-foot{display:flex;flex-direction:column;align-items:stretch;gap:0.32em;margin-bottom:0.45em;
  padding-bottom:0.42em;border-bottom:1px solid rgba(212,175,90,0.22);}
.civ-v-exit-foot-btn{width:100%;justify-content:center;padding:0.55em 1em;font-size:0.82em;}
.civ-v-exit-foot-hint{font-size:0.68em;text-align:center;color:var(--muted);}
.civ-ux-top-bar{display:flex;align-items:center;gap:0.65rem;padding:0.35rem 0.55rem;background:linear-gradient(180deg,#222838,#1a2030);border-bottom:1px solid var(--border);}
.civ-ux-top-city{font-weight:700;color:var(--gold);font-size:0.95em;white-space:nowrap;}
.civ-ux-top-table{border-collapse:collapse;flex:1;font-size:0.78em;}
.civ-ux-top-table td{padding:0.12rem 0.55rem;border-right:1px solid var(--border);vertical-align:middle;}
.civ-ux-top-table td:last-child{border-right:none;}
.civ-ux-tl{display:block;font-size:0.68em;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;}
.civ-ux-tv{font-weight:700;font-size:1.05em;}
.civ-ux-top-close{background:linear-gradient(180deg,#c0402f,#8a2418);border:1px solid #d05040;color:#fff;font-weight:700;border-radius:4px;padding:0.15rem 0.55rem;cursor:pointer;font-size:0.95em;}
.civ-ux-mount .panel{margin-bottom:0.38em;}
.civ-ux-panel-scope.civ-cs > .panel{margin-bottom:0;padding:0.32em 0.45em;
  border-color:rgba(212,175,90,0.2);box-shadow:0 1px 0 rgba(0,0,0,0.2);}
.civ-ux-panel-scope.civ-cs > .civ-v-section-hd{
  margin:0.65em 0 0.05em;padding:0.38em 0 0.22em;
  border-bottom:1px solid rgba(212,175,90,0.32);flex-shrink:0;}
.civ-ux-panel-scope.civ-cs > .civ-v-section-hd:first-child{margin-top:0;}
.civ-ux-panel-scope.civ-cs > .civ-v-card{margin-bottom:0;padding:0.38em 0.48em;}
.civ-ux-panel-scope.civ-cs .ptitle{margin-bottom:0.22em;padding-bottom:0.14em;}
.civ-ux-panel-scope.civ-cs .food-grow-block{margin:0.15em 0 0.22em;}
.civ-ux-panel-scope.civ-cs .okolica-toolbar{margin:0.12em 0 0.18em;}
.civ-ux-panel-scope.civ-cs .budowa-toolbar{flex-wrap:nowrap;overflow-x:auto;overflow-y:visible;align-items:center;gap:0;margin:0.06em 0 0.18em;}
.civ-ux-panel-scope.civ-cs .budowa-toolbar .okolica-toolbar-profiles{
  display:flex;flex-wrap:nowrap;flex:1 1 auto;width:100%;min-width:0;gap:0.12em;justify-content:flex-start;}
.civ-ux-panel-scope.civ-cs .budowa-toolbar .okolica-toolbar-profiles button{
  font-size:0.66em;padding:0;width:auto;min-width:0;flex:0 0 auto;box-sizing:border-box;justify-content:center;}
.civ-ux-panel-scope.civ-cs .budowa-toolbar .okolica-toolbar-profiles button.okolica-profile-btn-ic-only{
  padding:0.18em;border-radius:4px;line-height:0;}
.civ-ux-panel-scope.civ-cs .budowa-toolbar .okolica-profile-btn-ic-only .okolica-profile-glyph{width:1.35em;height:1.35em;}
.civ-ux-panel-scope.civ-cs .budowa-lista-bar{margin:0.12em 0 0.22em;padding:0.18em 0.28em;border:1px solid rgba(120,90,40,0.35);border-radius:4px;background:rgba(20,16,10,0.35);}
.civ-ux-panel-scope.civ-cs .budowa-lista-row{display:flex;align-items:center;gap:0.28em;font-size:0.72em;margin:0.1em 0;}
.civ-ux-panel-scope.civ-cs .budowa-lista-row .budowa-lista-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.civ-ux-panel-scope.civ-cs .budowa-lista-slots{display:flex;gap:0.35em;flex-wrap:wrap;margin-top:0.15em;font-size:0.65em;}
.civ-ux-panel-scope.civ-cs .budowa-lista-slots button{padding:0.1em 0.35em;cursor:pointer;}
.civ-v-left-col{display:flex!important;flex-direction:column!important;flex:1;min-height:0;width:100%;gap:0;}
.civ-v-right-col{display:flex!important;flex-direction:column!important;flex:1;min-height:0;width:100%;height:100%!important;gap:0;}
.civ-v-right-head{flex:0 0 auto;padding-bottom:0.38em;margin-bottom:0.28em;border-bottom:1px solid rgba(212,175,90,0.28);}
.civ-v-left-main{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding-top:0;margin-top:0;}
.civ-v-left-main::-webkit-scrollbar{width:5px;}
.civ-v-left-main::-webkit-scrollbar-thumb{background:rgba(212,175,90,0.22);border-radius:3px;}
.civ-v-left-main.civ-v-left-main-split{overflow:hidden;display:flex;flex-direction:column;padding-top:0;}
.civ-v-right-main{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding-right:0.06em;padding-top:0.12em;padding-bottom:0.85em;}
.civ-v-right-main::-webkit-scrollbar{width:5px;}
.civ-v-right-main::-webkit-scrollbar-thumb{background:rgba(212,175,90,0.22);border-radius:3px;}
.civ-v-right-main > .panel:last-child{margin-bottom:0;}
.civ-v-right-foot{flex:0 0 auto;margin-top:auto;margin-left:-0.36rem;margin-right:-0.36rem;margin-bottom:-0.42rem;
  padding:0.58em 0.36rem 0.5rem;border-top:2px solid rgba(212,175,90,0.58);
  background:linear-gradient(180deg,rgba(5,8,14,0.99) 0%,rgba(2,4,8,1) 100%);
  position:relative;z-index:0;
  box-shadow:inset 0 1px 0 rgba(232,216,138,0.18);}
.civ-v-right-foot .panel{background:transparent!important;border:none!important;padding:0!important;box-shadow:none!important;}
.civ-w4-surowce-foot{padding:0.62em 0.72em;border:1px solid rgba(212,175,90,0.34);border-radius:10px;
  background:rgba(9,13,22,0.96);box-shadow:0 2px 10px rgba(0,0,0,0.4),inset 0 1px 0 rgba(255,255,255,0.05);}
.okolica-surowce-strip{margin:0.28em 0 0.42em;padding:0.38em 0.48em;border:1px solid rgba(212,175,90,0.22);
  border-radius:8px;background:rgba(20,18,14,0.45);}
.okolica-surowce-strip .civ-w4-surowce-hd{margin-bottom:0.28em;}
.okolica-surowce-strip .civ-w4-surowce-title{font-size:0.58em;}
.okolica-surowce-strip .civ-w4-surowce-grid{gap:0.22em 0.35em;}
.civ-w4-surowce-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:0.42em;cursor:help;}
.civ-w4-surowce-title{font-size:0.62em;letter-spacing:0.16em;text-transform:uppercase;color:#a08030;font-weight:700;}
.civ-w4-surowce-detail{font-size:0.56em;letter-spacing:0.14em;text-transform:uppercase;color:#a08030;text-decoration:none;}
.civ-w4-surowce-grid{display:grid;grid-template-columns:1fr 1fr;gap:0.32em;}
.civ-w4-surowce-item{display:inline-flex;align-items:center;gap:0.48em;font-size:0.74em;color:#c8b898;
  border:1px solid rgba(232,216,138,0.18);border-radius:8px;padding:0.48em 0.58em;line-height:1.2;}
.civ-w4-surowce-item.active{color:#e8d898;}
.civ-w4-surowce-item.potential{opacity:.46;color:#9a9078;}
.civ-w4-surowce-item.potential .civ-w4-res-ic{filter:grayscale(.65);}
.civ-w4-surowce-sub{font-size:0.58em;letter-spacing:0.12em;text-transform:uppercase;color:#7a7055;margin:0.38em 0 0.28em 2px;}
.civ-w4-res-ic{display:inline-flex;align-items:center;justify-content:center;width:1.12em;height:1.12em;color:#e8d88a;flex-shrink:0;line-height:0;}
.civ-w4-res-ic svg{width:100%;height:100%;display:block;}
.civ-v-icon-rail-mount{background:transparent!important;border:none!important;box-shadow:none!important;padding:0!important;margin:0!important;width:100%;height:auto;}
.civ-v-icon-rail{display:flex;flex-direction:row;align-items:center;justify-content:center;gap:2mm;margin:0 auto;padding:0;border:none;width:100%;height:auto;line-height:1;
  --civ-tab-icon:${CITY_PANEL_ICON_GLYPH_EM}em;}
.civ-v-icon-rail.civ-v-icon-rail-vert{flex-direction:column;justify-content:flex-start;align-items:center;gap:10px;height:auto;width:100%;padding:0;
  --civ-tab-icon:${CITY_PANEL_ICON_RAIL_VERT_EM}em;}
.civ-v-icon-rail-w3 .civ-v-icon-btn{width:46px;height:46px;min-width:46px;max-width:46px;padding:0;border-radius:50%;
  border:2px solid #a08030;background:radial-gradient(circle at 38% 30%,#1a2230,#0a0d14);color:#e8d88a;
  box-shadow:none;transition:box-shadow .15s ease,border-color .15s ease,transform .12s ease;}
.civ-v-icon-rail-w3 .civ-v-icon-btn.on{border-color:#e8d88a;background:radial-gradient(circle at 38% 30%,#2a2416,#12100a);
  color:#f4e6a8;box-shadow:0 0 14px rgba(232,216,138,0.3),inset 0 2px 4px rgba(232,216,138,0.12);}
.civ-v-icon-rail-w3 .civ-v-icon-btn:hover{transform:translateY(-1px);border-color:#e8d88a;
  box-shadow:0 0 12px rgba(232,216,138,0.22);}
.civ-v-icon-rail-w3 .civ-v-icon-glyph{width:22px;height:22px;font-size:22px;}
.civ-ux-left-icon-rail .civ-v-icon-rail-vert .civ-v-icon-glyph{font-size:26px;width:26px;height:26px;}
.civ-ux-right-icon-rail .civ-v-icon-rail-vert .civ-v-icon-glyph{font-size:26px;width:26px;height:26px;}
.civ-v-icon-btn{display:flex;align-items:center;justify-content:center;flex:0 0 auto;padding:0.14em;
  border:2px solid var(--civ-gold-border, rgba(212,175,90,0.28));border-radius:var(--civ-radius-btn, 9px);
  background:rgba(8,10,18,0.35);color:var(--civ-gold-dim, #a08030);cursor:pointer;font-family:inherit;text-align:center;line-height:1;
  box-shadow:0 3px 14px rgba(0,0,0,0.38),0 1px 0 rgba(255,255,255,0.04) inset;
  transition:background .12s ease,border-color .12s ease,box-shadow .12s ease,transform .12s ease;}
.civ-v-icon-btn:hover{background:rgba(232,216,138,0.08);border-color:var(--civ-gold-border-strong, rgba(212,175,90,0.48));
  box-shadow:0 5px 18px rgba(0,0,0,0.48),0 0 10px rgba(232,216,138,0.12);transform:translateY(-1px);}
.civ-v-icon-btn.on{border-color:var(--civ-gold-primary, var(--gold));background:rgba(232,216,138,0.12);
  box-shadow:0 0 14px rgba(232,216,138,0.22),0 6px 20px rgba(0,0,0,0.45);transform:translateY(-1px);color:var(--civ-gold-primary, var(--gold));}
.civ-v-icon-glyph svg.civ-cp-rail-ic{width:100%;height:100%;color:currentColor;}
.civ-v-icon-btn.on .civ-cp-rail-ic{color:var(--civ-gold-primary, var(--gold));}
.civ-v-icon-btn:focus-visible{outline:3px solid var(--gold);outline-offset:2px;}
.civ-v-icon-glyph{font-size:var(--civ-tab-icon);width:1em;height:1em;display:flex;align-items:center;justify-content:center;flex-shrink:0;line-height:1;
  filter:drop-shadow(0 1px 2px rgba(0,0,0,0.45));}
.civ-v-icon-glyph svg{width:100%;height:100%;display:block;}
.civ-v-icon-lbl{display:none;}
.civ-v-caduceus-ic{color:#5a9bd4;}
.civ-v-temple-ic{color:#e0b24a;}
.civ-v-loaf-ic{color:#c89452;display:inline-flex;align-items:center;justify-content:center;}
.civ-v-icon-glyph .civ-v-loaf-ic{width:0.8em;height:0.88em;}
.civ-v-right-main.civ-v-right-main-split{overflow:hidden;display:flex;flex-direction:column;padding-top:0;}
.civ-v-split-pane{display:flex;flex-direction:column;flex:1;min-height:0;width:100%;gap:0;}
.civ-v-split-col{flex:1 1 50%;min-height:0;max-height:50%;display:flex;flex-direction:column;overflow:hidden;padding:0.12em 0;}
.civ-v-split-col + .civ-v-split-col{border-top:1px solid rgba(212,175,90,0.22);padding-top:0.28em;}
.civ-v-split-col > .panel{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;}
.civ-v-split-col .list-scroll-fill,
.civ-v-split-col .recruit-queue-scroll.list-scroll-fill{flex:1 1 auto;min-height:0;max-height:none;overflow-y:auto;}
.civ-v-build-pane{display:flex;flex-direction:column;flex:1;min-height:0;height:100%;width:100%;gap:0;}
.civ-v-build-main{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:hidden;}
.civ-v-build-main > .panel{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;}
.civ-v-build-main .list-scroll-fill{flex:1 1 auto;min-height:0;max-height:none;overflow-y:auto;}
.bld-owned-compact-mount .bld-owned-row--tight{padding:0.1em 0.22em;margin-bottom:0.06em;border-radius:4px;gap:0.12em 0.28em;min-height:1.35em;}
.bld-owned-compact-mount .bld-owned-hd{gap:0.18em;max-width:46%;}
.bld-owned-compact-mount .bld-owned-hd .bi{width:1em;height:1em;font-size:0.85em;}
.bld-owned-compact-mount .bld-owned-name{font-size:0.68em;max-width:7.5em;}
.bld-owned-compact-mount .bld-owned-tail{font-size:0.62em;gap:0.22em 0.28em;line-height:1.1;}
.bld-owned-compact-mount .bld-owned-conv-row{font-size:0.62em;gap:0.16em 0.28em;line-height:1.1;}
.bld-owned-compact-mount .bld-owned-chip{gap:0.06em;}
.bld-owned-compact-mount .bld-owned-sep{opacity:.4;font-size:0.9em;margin:0 0.06em;}
.bld-owned-compact-mount .bld-owned-row .bld-upg{font-size:0.62em;padding:0 0.2em;}
.bld-owned-bar{width:100%;display:flex;align-items:center;justify-content:space-between;gap:0.5em;padding:0.48em 0.58em;
  background:rgba(9,13,22,0.96);border:1px solid rgba(212,175,90,0.34);border-radius:8px;color:var(--gold);cursor:pointer;
  font-family:inherit;font-size:0.78em;letter-spacing:.03em;}
.bld-owned-bar:hover{border-color:rgba(232,216,138,0.55);background:rgba(14,18,28,0.98);}
.bld-owned-bar .bld-owned-chevron{opacity:.75;font-size:0.9em;}
.bld-owned-summary{display:flex;align-items:center;gap:0.35em;flex-wrap:wrap;font-size:0.72em;color:#a8a090;
  margin:0.12em 0 0.42em;padding:0.32em 0.42em;border-radius:6px;background:rgba(232,216,138,0.06);
  border:1px solid rgba(232,216,138,0.14);}
.bld-owned-summary b{color:#e8d070;font-weight:700;}
.bld-owned-row{display:flex;flex-direction:row;align-items:center;flex-wrap:wrap;gap:0.22em 0.42em;padding:0.24em 0.36em;margin-bottom:0.12em;
  background:rgba(255,255,255,0.025);border:1px solid rgba(232,216,138,0.14);border-radius:6px;cursor:pointer;}
.bld-owned-row:hover{border-color:rgba(232,216,138,0.38);background:rgba(232,216,138,0.05);}
.bld-owned-hd{display:flex;align-items:center;gap:0.28em;min-width:0;flex:0 1 auto;max-width:55%;}
.bld-owned-hd .bi{flex:none;width:1.25em;height:1.25em;display:flex;align-items:center;justify-content:center;}
.bld-owned-name{flex:0 1 auto;min-width:0;max-width:9.5em;font-size:0.78em;font-weight:600;color:var(--fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.bld-owned-name--inactive{color:#e07070;}
.bld-owned-lvl{flex:none;font-size:0.58em;font-weight:700;color:#2a2208;background:#c8b070;border-radius:4px;padding:0.08em 0.32em;line-height:1.2;}
.bld-owned-tail{display:flex;align-items:center;justify-content:flex-end;gap:0.35em 0.45em;flex:1 1 8em;min-width:0;margin-left:auto;flex-wrap:wrap;font-size:0.66em;line-height:1.25;}
.bld-owned-upkeep{flex:0 1 auto;min-width:0;color:#e8a090;font-weight:600;white-space:normal;overflow-wrap:anywhere;}
${RESOURCE_CHIP_CSS}
.bld-owned-upkeep.muted{color:#6a6458;font-weight:500;}
.bld-owned-bonus{display:inline-flex;flex-wrap:wrap;gap:0.18em 0.32em;min-width:0;justify-content:flex-end;}
/* P-CITYPANEL-BUDYNKI-BRAK-PRODUKCJI-W-LISCIE: druga linia -- bilans produkcji
   konwertera. N6 (werdykt runda 1): wejscia dostaja odcien ODROZNIALNY od
   .bld-owned-upkeep (#e8a090 lososiowy) -- cieply pomarancz, zeby "koszt
   utrzymania" i "koszt produkcji" nie wygladaly identycznie w dwoch
   sasiadujacych liniach; wyjscie zostaje zielone bez zmian. Prefiks "Prod.:"
   (.bld-owned-conv-label) jako dodatkowy sygnal semantyczny.
   flex-basis:100% wymusza zawijanie na wlasna linie w .bld-owned-row (flex-wrap). */
.bld-owned-conv-row{flex-basis:100%;display:flex;flex-wrap:wrap;align-items:center;gap:0.2em 0.4em;
  font-size:0.66em;line-height:1.25;margin-top:0.1em;}
.bld-owned-conv-label{flex:none;color:#a8a090;font-weight:700;margin-right:0.06em;}
.bld-owned-conv-in{color:#e0973c;font-weight:600;white-space:nowrap;}
.bld-owned-conv-out{color:var(--green);font-weight:600;white-space:nowrap;}
/* N2 (werdykt runda 1): budynek runtime-nieaktywny nie wykonuje konwersji --
   wyszarzenie analogiczne do .bld-owned-upkeep.muted, zeby gracz nie widzial
   pelnej linii produkcji jakby budynek dzialal. */
.bld-owned-conv-row--inactive .bld-owned-conv-in,
.bld-owned-conv-row--inactive .bld-owned-conv-out,
.bld-owned-conv-row--inactive .bld-owned-conv-label{color:#6a6458;font-weight:500;}
.bld-owned-chip{display:inline-flex;align-items:center;gap:0.12em;color:#c8d8b0;white-space:nowrap;}
.bld-owned-chip .civ-cs-chip-ic-wrap,.bld-owned-chip .civ-cs-inline-loaf{opacity:0.92;}
.bld-owned-row .bld-upg{margin-left:auto;flex:none;font-size:0.72em;padding:0.1em 0.32em;line-height:1;border-radius:4px;
  border:1px solid rgba(232,216,138,0.28);background:rgba(0,0,0,0.2);color:var(--gold);cursor:pointer;}
.bld-compact-row{display:flex;align-items:center;gap:0.45em;padding:0.2em 0.38em;margin-bottom:0.16em;
  background:var(--panel2);border:1px solid var(--border);border-radius:6px;min-height:calc(${LIST_ROW_HEIGHT_COMPACT}em - 0.35em);
  cursor:help;}
.bld-compact-row.is-locked{opacity:.72;cursor:help;}
.bld-compact-ic{width:1.65em;height:1.65em;flex:none;border-radius:6px;border:1px solid rgba(160,128,48,.35);
  background:radial-gradient(circle at 38% 30%,#1a2230,#0a0d14);display:flex;align-items:center;justify-content:center;color:var(--gold);}
.bld-compact-ic .mini-thumb{width:100%;height:100%;border:none;background:transparent;}
.bld-compact-name{flex:1;min-width:0;font-size:0.82em;font-weight:600;color:var(--fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.bld-compact-actions{flex:0 0 auto;display:flex;gap:0.28em;margin-left:auto;flex-shrink:0;}
.bld-compact-actions .btn-sm{padding:0.18em 0.55em;font-size:0.72em;min-width:3.2em;}
.bld-compact-row.can-build-row{border-color:rgba(90,160,232,0.28);}
.bld-compact-row.cannot-build-row{border-color:rgba(80,96,112,0.32);}
.bld-detail-actions{display:flex;flex-wrap:wrap;gap:0.35em;margin-top:0.55em;padding-top:0.45em;border-top:1px solid rgba(232,216,138,.16);}
.civ-detail-scope .detail-card.bld-detail-card .bld-detail-actions,
.civ-cs .detail-card.bld-detail-card .bld-detail-actions{margin-top:0.38em;padding:0.42em 0.42em 0.1em;border-top:1px solid rgba(212,175,90,0.22);}
`;
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = el('style');
    style.id = STYLE_ID;
    document.head.appendChild(style);
  }
  style.textContent = css;
  document.getElementById('civ-city-screen-css')?.remove();
}

// ---------------------------------------------------------------------------
// Static (placeholder) panels -- faithful to the mockup; light up later
// ---------------------------------------------------------------------------

function PH(): string {
  return '<span class="muted" style="font-size:0.66em;border:1px solid var(--border);border-radius:3px;padding:0 0.3em;">podgląd</span>';
}

// ---------------------------------------------------------------------------
// Lewa kolumna — społeczeństwo (B2: Mieszkańcy, Porządek, Zdrowie)
// ---------------------------------------------------------------------------

/**
 * G15 (Evaluator runda 1, zarzut 6) — JEDNO zaokrąglenie PREZENTACYJNE punktów Szczęścia.
 *
 * `proporcjonalneSzczescie` celowo NIE zaokrągla (zaokrąglenie w modelu byłoby strojeniem
 * liczby właściciela — `society-breakdown.ts:487`), więc przy nieparzystym `x` linia
 * Kultury/Religii niesie ułamek (x=23, udział 1/3 → −7,666666666666666). Karta Religii
 * pokazywała ten sam wkład zaokrąglony do −7,7, a wiersz rozpiski surowy — dwie różne
 * liczby dla tej samej rzeczy w JEDNYM panelu. Od teraz obie strony przechodzą przez tę
 * funkcję. Wartość w modelu (`netto`, `szPct`) zostaje dokładna — zaokrąglamy wyłącznie
 * to, co widzi gracz.
 */
function szPktDisplay(v: number): number {
  return Math.round(v * 10) / 10;
}

/** Kopia linii rozpiski Szczęścia do WYŚWIETLENIA — wartości przez `szPktDisplay`. */
function szLinesDoWyswietlenia(lines: SocietyLine[] | undefined): SocietyLine[] | undefined {
  return lines?.map(l => ({ ...l, value: szPktDisplay(l.value) }));
}

/**
 * G4 + G15 — `getReligionState().wplywSzczescie` to od 2026-09-05 ZNORMALIZOWANY wskaźnik
 * przewagi własnej religii [−1, +1] (`religionHappiness`), a nie punkty. Punkty powstają
 * dopiero po pomnożeniu przez `x(epoka)` = `szczescie_skala_kultura_religia` — DOKŁADNIE
 * tak, jak robi to `computeHappinessBreakdown` w silniku. Panel liczy to tym samym
 * kodem, żeby nie powstał drugi tor (znany, powtarzalny defekt tego repo).
 */
function religiaSzPunkty(wskaznik: number, ownerId: number): number {
  const data = gameData();
  const era = cfg.getEpoch?.(ownerId) ?? 1;
  const scale = loadSocietyScaleParams(data?.societyParams ?? null, cfg.difficulty ?? 'normal');
  const pkt = proporcjonalneSzczescie(
    kultReligScaleForEra(era, scale),
    ownShareFromSignal(wskaznik),
  );
  return szPktDisplay(pkt);
}

function buildingHappinessSum(cityId: string, data: GameData, era: number, ownerId: number): number {
  const builtIds = cfg.getBuiltBuildingIds?.(cityId) ?? [];
  const techs = cfg.getUnlockedTechs?.(ownerId) ?? [];
  let sum = sumBuildingHappinessFromBuiltIds(
    builtIds,
    data.buildings,
    bdef => buildingLevelForEpoch(
      bdef.epokaWejscia,
      era,
      bdef.maksPoziom,
      bdef.poziomTechGate ?? null,
      techs,
    ),
  );
  // G3 (2026-09-05): nadwyżka Garncarni NIE dolicza się już do linii Budynków. Silnik
  // podawał ją osobnym kanałem (`ceramikaZadowolenie` → wiersz „Ceramika (dostęp)"), a ten
  // wiersz został usunięty — ceramika liczy się jako zwykły surowiec zaopatrzenia
  // obywateli. Panel dodawał ją do Budynków, czyli oba tory i tak liczyły to inaczej;
  // teraz oba nie liczą jej wcale (G15 — jeden tor).
  return sum;
}

/** B2-Q7=1C: pełny model % z silnika lub lokalnie (evaluateOrderFromBreakdown). */
function resolveOrderState(city: City, data: GameData): { state: OrderState; fromEngine: boolean } {
  const live = cfg.getOrderState?.(city.id);
  const computed = computeOrderStateLocal(city, data);
  if (live && live.szPct !== undefined) {
    return {
      state: {
        ...live,
        szLines: live.szLines?.length ? live.szLines : computed.state.szLines,
        // Prawo/Porządek na żywo — wojsko na heksie miasta (getUnitsAt), nie tylko stan z końca tury.
        prawPct: computed.state.prawPct,
        prawLines: computed.state.prawLines,
        porPct: computed.state.porPct,
        bandLabel: computed.state.bandLabel,
        porzadek: computed.state.porzadek,
        // % wkładu liczone z TYCH SAMYCH sz/prawPct co porPct wyżej — musi iść razem z nim
        // (computed), inaczej wkład%×2 nie sumowałby się do 100 względem wyświetlanego porPct.
        szWkladPct: computed.state.szWkladPct,
        prawWkladPct: computed.state.prawWkladPct,
        // R-PORZADEK-PANEL-PUNKTY-ABSOLUTNE-Q1: silnik (main.ts, poza allowlistą tego tematu)
        // jeszcze nie wystawia szMax/prawMax w `cityOrderState` — dociągamy je z TEGO SAMEGO
        // przeliczenia lokalnego, które i tak już nadpisuje prawPct/prawLines/porPct wyżej.
        szMax: computed.state.szMax,
        prawMax: computed.state.prawMax,
      },
      fromEngine: true,
    };
  }
  return computed;
}

function computeOrderStateLocal(city: City, data: GameData): { state: OrderState; fromEngine: boolean } {
  const difficulty = cfg.difficulty ?? 'normal';
  const era = cfg.getEpoch?.(city.ownerId) ?? 1;
  const builtIds = cfg.getBuiltBuildingIds?.(city.id) ?? [];
  const op = loadOrderParams(data.societyParams, difficulty);

  const relState = cfg.getReligionState?.(city.id);
  const ownCultureShare = resolveOwnCultureShare(city as { ownCultureShare?: number; kulturaOwnShare?: number });
  // G4 + G15: panel NIE liczy już własnej wersji linii Kultury/Religii. Podaje surowe
  // udziały (Kultura) i znormalizowany wskaźnik (Religia) do `computeHappinessBreakdown`,
  // które jako JEDYNE zamienia je na punkty — ten sam kod, który wywołuje silnik.
  const haRel = relState?.wplywSzczescie ?? 0;

  const ws = city.wealthState ?? freshWealthState();
  const wealthParams = data.econParams
    ? loadWealthParams(data.econParams as unknown as RawWealthParamsJson, difficulty)
    : null;
  // G6: wkład Wealth zależy od CAPU epoki (max +10 w każdej epoce) — ta sama epoka,
  // którą panel podaje do rozpiski Szczęścia, więc panel i silnik liczą to identycznie.
  const haWealth = wealthParams ? wealthZadowolenie(ws.poziom ?? 0, wealthParams, era) : 0;

  const gCount = cfg.getUnitsAt?.(city.q, city.r)?.length ?? 0;
  const podzial = readPodzialHandlu(city, data);
  const allCities = cfg.getCities?.() ?? [];
  const gameTurn = cfg.getTurn?.() ?? 1;
  const stolicaBonus = stolicaEasyBonusActive(
    difficulty, gameTurn, city, allCities, 10, cfg.getCapitalCityId?.(city.ownerId) ?? null,
  );
  // R-ZUZYCIE-SUROWCOW-OBYWATELE N1 runda 3 (Maciej 2026-08-11, Evaluator FAIL runda 2 powód 2):
  // `computeOrderStateLocal` wykonuje się TAKŻE w żywej rozgrywce (nie tylko sandbox/playtest) —
  // gałąź `fromEngine: true` w `resolveOrderState` celowo nadpisuje `porPct`/`bandLabel`/
  // `porzadek` wartościami stąd (bo Prawo/Porządek liczy się na żywo z bieżącego garnizonu,
  // `getUnitsAt`, nie tylko ze stanu z końca tury) — więc to przeliczenie MUSI używać TEJ SAMEJ
  // reguły pokrycia co silnik (realny drenaż 1:1/obywatela), inaczej panel miasta pokazuje inne
  // pasmo buntu niż to, co faktycznie liczy silnik. PREFERUJ odczyt z silnika
  // (`cfg.getOrderState` — ten sam hak co `live` w `resolveOrderState`), fallback na realny
  // drenaż tylko gdy silnik jeszcze nie policzył (populacja = suma allCities tego ownera,
  // identycznie jak `main.ts` `citizenUpkeepDrainForOwner`/`buildEmpireResourceRows`) — NIE
  // starą binarną `resolveCitizenResourceCoverage` (magazyn > 0), która tu była wcześniej.
  // EN: `computeOrderStateLocal` also runs during live play (not sandbox-only) — the
  // `fromEngine: true` branch deliberately overrides `porPct`/`bandLabel`/`porzadek` with the
  // values computed here (Law/Order is recomputed live from the current garrison, not just the
  // end-of-turn snapshot), so this recompute must use the SAME coverage rule as the engine
  // (real per-capita drain), otherwise the city panel can show a different unrest band than the
  // engine actually enforces. Prefer the engine's verdict (`cfg.getOrderState`, the same hook
  // `resolveOrderState` reads as `live`), fall back to the real drain only when the engine
  // hasn't computed yet (population = sum across all of the owner's cities, same as
  // `main.ts`'s `citizenUpkeepDrainForOwner`/`buildEmpireResourceRows`) — not the old binary
  // `resolveCitizenResourceCoverage` (stock > 0) that used to live here.
  const ownerPopulationAll = allCities.reduce(
    (sum, c) => c.ownerId === city.ownerId ? sum + c.population : sum,
    0,
  );
  const citizenUpkeep = cfg.getOrderState?.(city.id)?.citizenUpkeep
    ?? computeCitizenResourceDrain(era, ownerPopulationAll, ownerResourceStockAll(allCities, city.ownerId));

  // G15 (Evaluator runda 1, zarzut 2): silnik podaje do rozpiski Szczęścia DWIE pozycje,
  // których to przeliczenie wcześniej nie znało — `haCuda` (`wonderCityYieldBonusForOwner`,
  // `main.ts`) i `atWar` (`isOwnerAtWar`, `main.ts`) — bo `CityPanelConfig` nie ma dla nich
  // haka, a `main.ts` trzyma inny temat (§2b) i nie wolno go tu dopiąć. Rozjazd istniał
  // przed tym tematem, ale G11 podniósł go z maks. 21 do 36 pkt (sześć cudów × +6), a G9
  // z −2 do −5. To NIE jest kosmetyka: gałąź `fromEngine: true` w `resolveOrderState`
  // celowo NADPISUJE `porPct`/`bandLabel`/`porzadek` wartościami stąd, więc gracz na wojnie
  // i z cudami widział inne pasmo Porządku, niż egzekwuje silnik. Odczyt idzie z linii
  // rozpiski, które silnik JUŻ policzył i wystawił przez `cfg.getOrderState` — ten sam hak,
  // z którego wyżej bierzemy `citizenUpkeep`, więc żadna liczba nie powstaje tu drugi raz.
  // Brak werdyktu silnika (sandbox/playtest, tura przed pierwszym przeliczeniem) → 0 i
  // `false`, czyli dokładnie stare zachowanie.
  const engineSzLines = cfg.getOrderState?.(city.id)?.szLines ?? null;
  const haCuda = engineSzLines?.find(l => l.id === 'cuda')?.value ?? 0;
  const atWar = engineSzLines ? engineSzLines.some(l => l.id === 'wojna') : false;

  const ordPctEvaluated = evaluateOrderFromBreakdown(
    {
      difficulty,
      era,
      population: city.population,
      buildingZadowolenie: buildingHappinessSum(city.id, data, era, city.ownerId),
      haRel,
      ownCultureShare,
      haWealth,
      haCuda,
      podzialHandlu: podzial,
      atWar,
      ownerIsHuman: cfg.isHumanOwner ? cfg.isHumanOwner(city.ownerId) : true,
      stolicaEasyBonus: stolicaBonus,
      citizenResourceHappinessDelta: citizenUpkeep.happinessDelta,
    },
    {
      difficulty,
      era,
      population: city.population,
      garnizonCount: gCount,
      hasDomStarszyzny: builtIds.includes('dom_starszyzny'),
      hasDworZarzadcy: builtIds.includes('dwor_zarzadcy'),
      hasPretorium: builtIds.includes('pretorium'),
      hasTrybunal: builtIds.includes('trybunal'),
      hasSad: builtIds.includes('sad'),
      palacTier: cityPalacTier(builtIds),
      // R-PRAWO-PRZEBUDOWA-SKALI-Q1 D5: `brakGarnizonuKara` USUNIĘTE stąd na stałe — kara
      // skasowana z silnika (society-breakdown.ts); `playtestSandbox`, wyliczane wyłącznie
      // dla tej kary, usunięte razem z nią.
      // D2/D3: `hasGarnizonBudynek` — budynek Garnizon (id 'garnizon'), NIE mylić z gCount
      // (jednostki wojskowe na heksie) — pułapka nazewnicza z 00-dispatch.md.
      hasGarnizonBudynek: builtIds.includes('garnizon'),
      stolicaEasyBonus: stolicaBonus,
    },
    data.societyParams,
    difficulty,
  );

  const happinessCivKey = cfg.getCivKey?.(city.ownerId);
  const ordPctRaw = happinessCivKey
    ? applyCivMatrixHappinessModifier(
      ordPctEvaluated,
      civMatrixParam(happinessCivKey, 'eko_zadowolenie_proc'),
      data.societyParams,
      difficulty,
    )
    : ordPctEvaluated;

  const ordPct = isPostCaptureLawActive(city)
    ? applyPostCaptureLawOverride(ordPctRaw, city, data.societyParams, difficulty)
    : ordPctRaw;

  const grace = city.revoltGraceRemaining;
  const revoltWarning = !isPostCaptureLawActive(city) && grace != null && grace > 0;
  // P-PORZADEK-PANEL-CZYTELNOSC-ROZBICIE (Maciej 2026-08-12): % wkładu Szczęścia/Prawa do
  // PorPct — liczone z DOKŁADNIE tych samych sz/prawPct i wag, które trafiają do stanu poniżej
  // (spójne z tym, co panel faktycznie pokazuje na dwóch paskach nad wynikiem łącznym).
  const wklad = orderContributionPct(ordPct.sz.szPct, ordPct.prawo.prawPct, ordPct.wagaSz, ordPct.wagaPraw);

  return {
    state: {
      szczescie: Math.round(ordPct.sz.netto * 10) / 10,
      porzadek: ordPct.prawo.netto,
      szPct: ordPct.sz.szPct,
      prawPct: ordPct.prawo.prawPct,
      szMax: ordPct.sz.szMax,
      prawMax: ordPct.prawo.prawMax,
      porPct: ordPct.porPct,
      bandLabel: ordPct.bandLabel,
      szLines: ordPct.sz.lines,
      prawLines: ordPct.prawo.lines,
      szWkladPct: wklad.szWkladPct,
      prawWkladPct: wklad.prawWkladPct,
      progT1: op.progT1,
      progT2: op.progT2,
      revoltGraceRemaining: grace ?? undefined,
      revoltWarning: revoltWarning || undefined,
      rebelState: city.rebelState,
      postCaptureLawTurnsRemaining: city.postCaptureLawTurnsRemaining,
      citizenUpkeep,
    },
    fromEngine: false,
  };
}

/**
 * G15 / kryterium 2i — SZEW dla bramki `gra/tools/szczescie-przebudowa-skali-test.cjs`.
 *
 * Zwraca DOKŁADNIE to, co panel liczy w gałęzi lokalnej (`computeOrderStateLocal`) — tej
 * samej, którą `resolveOrderState` nakłada na werdykt silnika (`fromEngine: true` nadpisuje
 * `porPct`/`bandLabel`/`porzadek`). Bramka URUCHAMIA tę funkcję (jsdom) i porównuje wynik
 * z niezależnie zbudowanym wejściem silnika, zamiast — jak w rundzie 1 — czytać źródło
 * `cityPanel.ts` regexem. Dzięki temu podmiana `era` na literał, zgubienie `haCuda` czy
 * zamrożenie `atWar` faktycznie CZERWIENIĄ bramkę (Evaluator runda 1, zarzut 1: stary
 * warunek `w.split(',').length === 3` przechodził po mutacji `era → 1`).
 *
 * Nie zmienia zachowania panelu: to jedno wywołanie istniejącej funkcji.
 */
export function __cityPanelOrderStateLocalForTest(
  city: City,
  data: GameData,
): { state: OrderState; fromEngine: boolean } {
  return computeOrderStateLocal(city, data);
}

function resolveCityHealth(city: City, map: GameMap, data: GameData): { total: number; lines: CityHealthLine[]; fromEngine: boolean } {
  const live = cfg.getCityHealth?.(city.id);
  if (live) return { ...live, fromEngine: true };
  const builtIds = cfg.getBuiltBuildingIds?.(city.id) ?? [];
  // P-HEKS-SPOR-SASIAD runda 2 nota A: fallback (gdy cfg.getCityHealth nie odpowiedzial)
  // musi liczyc tak samo jak silnik -- ta sama excludeHexKeys.
  const tiles = cityWorkedTilesForEconomy(city, map, territoryNodesForPanel(), cfg.getExcludeHexKeys?.(city.id), cfg.getEpoch?.(city.ownerId) ?? 1);
  const br = computeCityHealthBreakdown(
    city.population, tiles, builtIds, data.societyParams, cfg.difficulty ?? 'normal',
    { city, map },
  );
  return { ...br, fromEngine: false };
}

function renderSpoleczenstwo(mount: HTMLElement, city: City, data: GameData): void {
  const { state, fromEngine } = resolveOrderState(city, data);
  const badge = fromEngine ? '' : PH();
  mount.className = 'panel panel-tight cs-order';
  mount.innerHTML = '';
  appendSectionTitleWithDetails(
    mount,
    `<span>Porządek · ${city.population} mieszk.</span>${badge}`,
    () => buildPorzadekDetailCard(city, state),
  );
  const por = state.porPct ?? 0;
  const band = porPctBand(por);
  const bandName = state.bandLabel ?? POR_BAND_LABELS[band];
  const gCount = cfg.getUnitsAt?.(city.q, city.r)?.length ?? 0;
  const porCls = por >= 70 ? 'green' : por >= 50 ? 'gold' : 'red';
  const orderChips: TabIndicatorChip[] = [
    { icon: cityPanelChipIcon('cp-order', 14), label: 'Stan', value: bandName, cls: porCls },
    { icon: cityPanelChipIcon('chip-trend-up', 14), label: 'Efekt', value: orderBandEffectShort(band), cls: porCls },
    { icon: cityPanelChipIcon('chip-garrison', 14), label: 'Garnizon', value: `${gCount} jedn.`, cls: gCount >= 3 ? 'green' : gCount > 0 ? 'gold' : 'muted' },
  ];
  if (state.revoltWarning && state.revoltGraceRemaining != null) {
    orderChips.push({
      icon: cityPanelChipIcon('chip-warning', 14),
      label: 'Bunt',
      value: formatTurCount(state.revoltGraceRemaining),
      cls: 'red',
      title: 'Brak reakcji — ryzyko rebelii',
    });
  } else if (state.rebelState) {
    orderChips.push({ icon: cityPanelChipIcon('chip-death', 14), label: 'Rebelia', value: 'aktywna', cls: 'red' });
  } else if (state.postCaptureLawTurnsRemaining != null && state.postCaptureLawTurnsRemaining > 0) {
    orderChips.push({
      icon: cityPanelChipIcon('chip-garrison', 14),
      label: 'Prawo',
      value: formatTurCount(state.postCaptureLawTurnsRemaining),
      cls: 'green',
      title: postCaptureLawBannerLabel(city) ?? 'Bonus Prawa po podboju',
    });
  }
  appendTabIndicators(mount, orderChips);

  appendW4PctMetricBlock(
    mount,
    pctSubheadHtml('chip-heart', 'Szczęście'),
    state.szPct,
    'linear-gradient(90deg,#3a8a5a,#7ad0a0)',
    // zarzut 6: jedno zaokrąglenie prezentacyjne — ta sama liczba, którą pokazuje karta Religii
    szLinesDoWyswietlenia(state.szLines),
    'Brak składników wpływających na szczęście.',
    undefined,
    // `state.szczescie` = netto pkt Szczęścia (zgodnie z nazwą pola, bez pułapki nazewniczej).
    state.szMax != null ? `(${Math.round(state.szczescie)}/${Math.round(state.szMax)} pkt)` : undefined,
  );
  appendCitizenUpkeepBlock(mount, state.citizenUpkeep, city.population);
  appendW4PctMetricBlock(
    mount,
    pctSubheadHtml('tb-army', 'Prawo'),
    state.prawPct,
    'linear-gradient(90deg,#3a8a5a,#7ad0a0)',
    state.prawLines,
    'Brak składników wpływających na prawo.',
    undefined,
    // UWAGA nazewnicza (evaluator R1, zarzut 1): `state.porzadek` to LEGACY pole niosące
    // netto pkt PRAWA (`orderPanel.ts:18` — "Legacy pkt prawa / pole porzadek historyczne"),
    // NIE to samo co `state.porPct` ("Porządek łącznie" kilka linii niżej). Zweryfikowane
    // ręcznie na żywym silniku (debug-hook, runda 1: netto=9.4 → tu Math.round(9.4)=9).
    // Nie mylić przy przyszłej edycji tego bloku.
    state.prawMax != null ? `(${Math.round(state.porzadek)}/${Math.round(state.prawMax)} pkt)` : undefined,
  );

  appendW4PctMetricBlock(
    mount,
    pctSubheadHtml('cp-order', 'Porządek łącznie'),
    por,
    'linear-gradient(90deg,#a08030,#e8d88a)',
    undefined,
    '',
    (porBlock) => {
      // P-PORZADEK-PANEL-CZYTELNOSC-ROZBICIE (Maciej 2026-08-12): widoczny podział % wkładu
      // Szczęścia i Prawa do wyniku Porządku łącznie tej tury — jedna linia na składnik
      // (nie inline `" · "`), zgodnie z tą samą regułą formatu co pozostałe paski wyżej.
      if (state.szWkladPct != null && state.prawWkladPct != null) {
        const wkladBox = el('div', 'or-lines civ-w4-wklad');
        const szRow = el('div');
        szRow.textContent = `Szczęście: ${Math.round(state.szWkladPct)}% wkładu`;
        const prawRow = el('div');
        prawRow.textContent = `Prawo: ${Math.round(state.prawWkladPct)}% wkładu`;
        wkladBox.appendChild(szRow);
        wkladBox.appendChild(prawRow);
        // R-SZCZESCIE-AUDYT-E-ETYKIETY-PANELU-Q1: powyzsze % to WYNIK tej tury (zalezy od
        // biezacego Szczescia/Prawa w miescie, rosnie/maleje z turami) -- NIE stala regula
        // gry, mimo ze slowo "wkladu" juz odroznia to od "wagi". Realna, stala waga
        // mechanizmu (porzadek_waga_szczescie/porzadek_waga_prawo, society-params.json,
        // biezaca trudnosc) jest doklejona nizej jako punkt odniesienia -- odczyt przez TĘ
        // SAMĄ funkcję co silnik (`loadOrderParams`, juz zaimportowana, juz uzywana wyzej w
        // tym pliku przy `computeOrderStateLocal`), zero przeliczania formuly Porzadku tutaj.
        const difficultyDlaWagi = cfg.difficulty ?? 'normal';
        const wagaParams = loadOrderParams(data.societyParams, difficultyDlaWagi);
        const wagaSzPct = Math.round(wagaParams.wagaSzczescie * 100);
        const wagaPrawPct = Math.round(wagaParams.wagaPrawo * 100);
        const wkladWyjasnienie =
          `Powyższy % to wkład TEJ TURY do wyniku Porządku -- zależy od bieżącego ` +
          `Szczęścia/Prawa w mieście i zmienia się z turami, to NIE jest stała reguła gry. ` +
          `Stała waga bazowa mechanizmu (trudność: ${difficultyDlaWagi}): ` +
          `Szczęście ${wagaSzPct}% / Prawo ${wagaPrawPct}%.`;
        wkladBox.title = wkladWyjasnienie;
        const wkladHint = el('div', 'civ-w4-wklad-hint');
        wkladHint.textContent = `Waga bazowa (${difficultyDlaWagi}): Szczęście ${wagaSzPct}% / Prawo ${wagaPrawPct}%`;
        wkladHint.title = wkladWyjasnienie;
        wkladBox.appendChild(wkladHint);
        porBlock.appendChild(wkladBox);
      }
      if (state.revoltWarning && state.revoltGraceRemaining != null) {
        const st = el('div', 'civ-w4-order-banner crit');
        st.innerHTML = `${cityPanelChipIconWrap('chip-warning', 16)}<span>Grozi bunt · ${formatTurCount(state.revoltGraceRemaining)}</span>`;
        porBlock.appendChild(st);
      } else if (state.rebelState) {
        const st = el('div', 'civ-w4-order-banner rebel');
        st.innerHTML = `${cityPanelChipIconWrap('chip-rebellion', 16)}<span>Rebelia aktywna</span>`;
        porBlock.appendChild(st);
      } else {
        const tn = orderTierUi(state);
        const cls = tn === 0 ? 'ok' : 'warn';
        const ic = tn === 0 ? 'chip-star' : 'chip-warning';
        const st = el('div', `civ-w4-order-banner ${cls}`);
        st.innerHTML = `${cityPanelChipIconWrap(ic, 16)}<span>${bandName}</span>`;
        porBlock.appendChild(st);
      }
    },
  );
}

function buildPorzadekDetailCard(city: City, state: OrderState): HTMLDivElement {
  const por = state.porPct ?? 0;
  const sz = state.szPct ?? 0;
  const praw = state.prawPct ?? 0;
  const band = porPctBand(por);
  const bandName = state.bandLabel ?? POR_BAND_LABELS[band];
  const podzial = readPodzialHandlu(city, gameData());
  const gCount = cfg.getUnitsAt?.(city.q, city.r)?.length ?? 0;

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>Porządek — szczegóły</span>'));

  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    'Miasto ma trzy warstwy stabilności: Szczęście (czy ludzie są zadowoleni), Prawo (czy władza trzyma kontrolę) ' +
    'i Porządek łącznie (jedna liczba decydująca o karach i ryzyku buntu).';
  card.appendChild(intro);

  appendDetailSection(card, 'Stan tego miasta');
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, 'Porządek łącznie', `${Math.round(por)}% — ${bandName}`);
  gridDetailRow(
    g0, 'Szczęście',
    state.szMax != null
      ? `${Math.round(sz)}% (${Math.round(state.szczescie)}/${Math.round(state.szMax)} pkt)`
      : `${Math.round(sz)}%`,
  );
  // UWAGA nazewnicza (evaluator R1, zarzut 1): `state.porzadek` to LEGACY pole niosące netto
  // pkt PRAWA (`orderPanel.ts:18`), NIE to samo co `por`/`state.porPct` ("Porządek łącznie")
  // użyty wyżej w tej samej funkcji — nie mylić przy przyszłej edycji.
  gridDetailRow(
    g0, 'Prawo',
    state.prawMax != null
      ? `${Math.round(praw)}% (${Math.round(state.porzadek)}/${Math.round(state.prawMax)} pkt)`
      : `${Math.round(praw)}%`,
  );
  if (state.revoltWarning && state.revoltGraceRemaining != null) {
    gridDetailRow(g0, 'Alert buntu', `${formatTurCount(state.revoltGraceRemaining)} na reakcję`);
  }
  if (state.rebelState) {
    gridDetailRow(g0, 'Rebelia', 'Miasto pod kontrolą rebeliantów');
  }

  appendDetailSection(card, `Co znaczy „${bandName}”?`);
  const bandNote = el('div', 'dc-note');
  bandNote.style.fontStyle = 'normal';
  const bandExplain: Record<string, string> = {
    lad: '≥90% Porządku — bonus do pracy i podatku. Miasto w pełni stabilne.',
    spokoj: '70–89% — normalna gra, bez kar i bez bonusów.',
    napiecie: '50–69% — lekkie napięcie: praca spada o ~5%. Czas reagować, zanim spadnie dalej.',
    niepokoj: '30–49% — wyraźne kary na plony, wolniejszy wzrost. Możliwy chip niepokojów.',
    bunt: '10–29% — migracja ludności, ryzyko buntu. Pilna interwencja.',
    bunt_skrajny: '<10% — alert krytyczny, 2 tury grace → potem rebelia AI (odbicie wojskiem).',
  };
  bandNote.textContent = bandExplain[band] ?? 'Patrz tabela progów poniżej.';
  card.appendChild(bandNote);

  if (state.szLines && state.szLines.length > 0) {
    appendDetailSection(card, 'Składniki Szczęścia (+/−)');
    const gs = appendDetailGrid(card);
    // zarzut 6: to samo zaokrąglenie prezentacyjne co w karcie Religii i w bloku Szczęścia
    for (const l of szLinesDoWyswietlenia(state.szLines) ?? []) {
      gridDetailRow(gs, l.label, `${l.value >= 0 ? '+' : ''}${l.value}`);
    }
  }

  if (state.prawLines && state.prawLines.length > 0) {
    appendDetailSection(card, 'Składniki Prawa (+/−)');
    const gp = appendDetailGrid(card);
    for (const l of state.prawLines) {
      gridDetailRow(gp, l.label, `${l.value >= 0 ? '+' : ''}${l.value}`);
    }
  }

  appendDetailSection(card, 'Zależności — jak to się łączy');
  appendDetailFormula(card, 'PorPct ≈ waga_Sz × SzPct + waga_Prawo × PrawPct');
  const daninaLbl = daninaLabelForCity(city);
  appendDetailAlgo(card, 'Łańcuch przyczynowy', [
    `Suwak Zamożność (${daninaLbl.toLowerCase()}) → wyższy udział zamożności → wyższe Szczęście (niskie podatki).`,
    'Budynki (Akademia, Łaźnia, Świątynia…) i kultura/religia → stały plus do Szczęścia.',
    'Zamożność W (poziom) → bonus zadowolenia z bogactwa obywateli.',
    'Garnizon w mieście → głównie Prawo (do 100% przy 5+ jednostkach), nie Szczęście.',
    'Dom Starszyzny / Dwór Zarządcy / Pretorium (region) lub Pałac (stolica), Trybunał, Sąd → trwały plus do Prawa.',
    'Duże miasto bez garnizonu → kara Prawa.',
    'PorPct spada → kary na pracę, pieniądz, naukę, wzrost; przy skrajnym spadku bunt.',
    'Sz i Prawo są niezależne — możesz podnieść jedno bez drugiego (np. wojsko bez obniżki podatków).',
  ]);

  appendDetailSection(card, 'Progi PorPct (efekty gameplay)');
  const gt = appendDetailGrid(card);
  gridDetailRow(gt, '≥90% Ład', `Bonus praca ×1,10, ${daninaLbl.toLowerCase()} ×1,10`);
  gridDetailRow(gt, '70–89% Spokój', 'Brak kar');
  gridDetailRow(gt, '50–69% Napięcie', 'Praca ×0,95');
  gridDetailRow(gt, '30–49% Niepokój', 'Kary ~×0,85 plony, wzrost ×0,75');
  gridDetailRow(gt, '10–29% Bunt', 'Kary + migracja ~5%');
  gridDetailRow(gt, '<10% Bunt skrajny', 'Kary max + grace 2 tury → rebelia');

  appendDetailSection(card, 'Szybkie działania (gdy spada Porządek)');
  const actions = el('div', 'dc-note');
  actions.style.fontStyle = 'normal';
  actions.innerHTML = cpInlineIcons(
    `<b>Podnieś Szczęście:</b> przesuń suwak podatku na <b>${HANDEL_ZAMOZNOSC_LABEL}</b> ` +
    `(obecnie ${podzial.procentLuksus}% — im wyżej, tym więcej zamożności z podatku zamiast skarbca/nauki). ` +
    'Długoterminowo: Akademia, Łaźnia, wyższe W.<br><br>' +
    `<b>Podnieś Prawo:</b> stacjonuj wojsko w mieście (obecnie ${gCount} jedn. w garnizonie) ` +
    'lub rozwijaj administrację lokalną (Dom Starszyzny → Dwór Zarządcy → Pretorium; ' +
    'Pałac w stolicy), Trybunał albo Sąd.<br><br>' +
    '<span class="muted">Kompromis: więcej zamożności = mniej 💰 i nauki teraz, ale spokojniejsze miasto. ' +
    'Wojsko w mieście = wyższe Prawo, ale koszt utrzymania armii.</span>',
  );
  card.appendChild(actions);

  appendDetailAlgo(card, 'Co robi silnik co turę', [
    'Liczy netto Sz i Prawo z rozpiski (budynki, garnizon, podatki, wojna…).',
    'Przelicza na SzPct i PrawPct (skala zależy od epoki).',
    'Liczy PorPct — od tego zależą mnożniki plonów i ryzyko buntu.',
    'Efekty zdejmują się od razu po poprawie PorPct (bez opóźnienia).',
    'PorPct <10%: licznik grace — brak reakcji → miasto może przejść pod rebeliantów (B2-Q12).',
  ]);

  return card;
}

function renderZdrowie(mount: HTMLElement, city: City, map: GameMap, data: GameData): void {
  const { total, lines, fromEngine } = resolveCityHealth(city, map, data);
  const pos = lines.filter(l => l.value > 0);
  const neg = lines.filter(l => l.value < 0);
  const posSum = pos.reduce((s, l) => s + l.value, 0);
  const negSum = neg.reduce((s, l) => s + l.value, 0);
  mount.innerHTML = '';
  appendSectionTitleWithDetails(
    mount,
    `<span>Zdrowie miasta</span>${fromEngine ? '' : PH()}`,
    () => buildZdrowieDetailCard(total, lines, posSum, negSum),
  );
  const healthChips: TabIndicatorChip[] = [
    {
      icon: cityPanelChipIcon('cp-health', 14),
      label: '= Razem',
      value: signed(total),
      cls: total >= 5 ? 'green' : total >= 0 ? 'gold' : 'red',
    },
    { icon: cityPanelChipIcon('chip-heart', 14), label: 'Plusy', value: signed(posSum), cls: 'green' },
    { icon: cityPanelChipIcon('chip-death', 14), label: 'Minusy', value: String(negSum), cls: negSum < 0 ? 'red' : 'muted' },
  ];
  appendTabIndicators(mount, healthChips);
  appendW4SignedBreakdownSections(
    mount,
    pctSubheadHtml('chip-heart', 'Składniki zdrowia'),
    lines,
    'Brak modyfikatorów zdrowotnych w tym mieście.',
  );
}

function buildZdrowieDetailCard(
  total: number,
  lines: CityHealthLine[],
  posSum: number,
  negSum: number,
): HTMLDivElement {
  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>Zdrowie — szczegóły</span>'));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    'Suma bonusów i kar zdrowotnych — budynki, okolica, choroby. Wpływa na wzrost populacji i szczęście.';
  card.appendChild(intro);
  appendDetailSection(card, 'Podsumowanie');
  const g = appendDetailGrid(card);
  gridDetailRow(g, 'Plusy', `${posSum >= 0 ? '+' + posSum : posSum}`);
  gridDetailRow(g, 'Minusy', String(negSum));
  gridDetailRow(g, 'Razem', `${total >= 0 ? '+' + total : total}`);
  if (lines.length > 0) {
    appendDetailSection(card, 'Składniki');
    const g2 = appendDetailGrid(card);
    for (const l of lines) {
      gridDetailRow(g2, l.label, `${l.value >= 0 ? '+' : ''}${l.value}`);
    }
  } else {
    appendDetailSection(card, 'Składniki');
    card.appendChild(el('div', 'dc-note', 'Brak modyfikatorów zdrowotnych w tym mieście.'));
  }
  appendDetailAlgo(card, 'Wpływ na rozgrywkę', [
    'Zdrowie dodaje do WZROST%: floor(Zdrowie ÷ 10) × 1 p.p.',
    'Wyższe zdrowie = szybszy wzrost ludności; ujemne = wolniejszy.',
    'Część składników pochodzi z budynków, terenu okolicy i stanu wojny/chorób.',
  ]);
  return card;
}

function normalizeResourceAccess(
  raw: string[] | { potential: string[]; active: string[]; tradeSources?: Record<string, string> } | undefined,
): {
  potential: string[];
  active: string[];
  legacy: boolean;
} {
  if (!raw) return { potential: [], active: [], legacy: false };
  if (Array.isArray(raw)) {
    return {
      potential: [],
      active: raw.filter(l => CITY_PANEL_RANGE_DEPOSIT_LABELS.has(l)),
      legacy: true,
    };
  }
  return {
    potential: raw.potential ?? [],
    active: (raw.active ?? []).filter(l => CITY_PANEL_RANGE_DEPOSIT_LABELS.has(l)),
    legacy: false,
  };
  // DYSPOZYCJA 85 (Maciej 2026-07-26): `raw.tradeSources` (którego szlak handlowy
  // przyznał dostęp do tego surowca) już NIE jest odczytywany tutaj -- to jest
  // informacja o handlu międzynarodowym, a ta należy WYŁĄCZNIE do panelu Handel
  // (empireDetailPanel.ts), nie do panelu miasta. main.ts nadal może zwracać to
  // pole (getResourceAccess) -- po prostu nie jest tu już konsumowane.
}

function appendSurowceGrid(
  parent: HTMLElement,
  labels: string[],
  mode: 'active' | 'potential',
): void {
  if (labels.length === 0) return;
  const grid = el('div', 'civ-w4-surowce-grid');
  for (const nazwa of labels) {
    const row = el('span', `civ-w4-surowce-item ${mode}`);
    row.title = mode === 'active'
      ? `${nazwa} — dostęp aktywny (ulepszenie / bramka spełniona)`
      : `${nazwa} — złoże w zasięgu (potencjał — zbuduj ulepszenie)`;
    row.innerHTML = `${resourceBrandIconHtml(nazwa)}<span>${nazwa}</span>`;
    grid.appendChild(row);
  }
  parent.appendChild(grid);
}

function renderSurowce(mount: HTMLElement, city: City, compact = false): void {
  mount.innerHTML = '';
  const raw = cfg.getResourceAccess?.(city.id);
  const { potential, active, legacy } = normalizeResourceAccess(raw);
  const wrap = el('div', compact ? 'okolica-surowce-strip' : 'civ-w4-surowce-foot');
  const hd = el('div', 'civ-w4-surowce-hd');
  const surowceTitle = el('span', compact ? 'okolica-surowce-title' : 'civ-w4-surowce-title');
  surowceTitle.textContent = compact ? 'Surowce w zasięgu' : 'Surowce w zasięgu';
  const surowceDetail = el('button', compact ? 'okolica-info-link civ-w4-surowce-detail gold' : 'civ-w4-surowce-detail civ-w4-panel-detail gold');
  surowceDetail.type = 'button';
  surowceDetail.textContent = 'i szczegóły';
  surowceDetail.setAttribute('aria-label', 'Pokaż szczegóły surowców');
  hd.appendChild(surowceTitle);
  hd.appendChild(surowceDetail);
  wrap.appendChild(hd);
  const surowceBuild = () => buildSurowceDetailCard(potential, active, legacy);
  attachInteractiveDetail(surowceDetail, surowceBuild, { delayMs: 220, sideHint: 'right' });

  const preview = ['Koń', 'Sól', 'Złoto'];
  const hasSplit = raw !== undefined && !legacy;
  const hasAny = hasSplit ? (active.length + potential.length > 0) : (raw !== undefined ? active.length > 0 : true);

  if (raw !== undefined && !hasAny) {
    const none = el('div', 'muted');
    none.style.fontSize = '0.72em';
    none.textContent = '(brak surowców w zasięgu miasta)';
    wrap.appendChild(none);
  } else if (hasSplit) {
    if (active.length > 0) {
      const subA = el('div', 'civ-w4-surowce-sub');
      subA.textContent = 'Dostęp aktywny';
      wrap.appendChild(subA);
      appendSurowceGrid(wrap, active, 'active');
    }
    if (potential.length > 0) {
      const subP = el('div', 'civ-w4-surowce-sub');
      subP.textContent = 'Potencjał (złoże — zbuduj ulepszenie)';
      wrap.appendChild(subP);
      appendSurowceGrid(wrap, potential, 'potential');
    }
  } else {
    const items = raw !== undefined ? active : preview;
    appendSurowceGrid(wrap, items, 'active');
  }

  if (raw === undefined) {
    const ph = el('div', 'muted');
    ph.style.cssText = 'font-size:0.68em;margin-top:0.32em;';
    ph.textContent = 'PODGLĄD — czeka hak getResourceAccess';
    wrap.appendChild(ph);
  }

  mount.appendChild(wrap);
}

function buildSurowceDetailCard(
  potential: string[],
  active: string[],
  legacy: boolean,
): HTMLDivElement {
  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>Surowce — szczegóły</span>'));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent = legacy
    ? 'Surowce w zasięgu TEGO miasta — podgląd mapy lokalnej (nie warunek budowy w innym mieście). Koszt surowcowy budynku = magazyn całej cywilizacji.'
    : 'Potencjał (szare) = złoże widoczne w zasięgu tego miasta — jeszcze nieużywalne. Surowce magazynowe (Drewno, Glina, Ruda…) wymagają zapasu w magazynie państwa — koszt budowy (`koszt_surowce`) też stamtąd.';
  card.appendChild(intro);
  if (active.length > 0) {
    appendDetailSection(card, legacy ? 'Lista' : 'Dostęp aktywny');
    const g = appendDetailGrid(card);
    for (const n of active) {
      gridDetailRow(g, resourceBrandIconHtml(n), n);
    }
  }
  if (!legacy && potential.length > 0) {
    appendDetailSection(card, 'Potencjał (złoże)');
    const g2 = appendDetailGrid(card);
    for (const n of potential) gridDetailRow(g2, resourceBrandIconHtml(n), n);
  }
  appendDetailAlgo(card, 'Mechanika', legacy
    ? [
      'Lista pokazuje surowce widoczne z tego miasta — informacja mapowa.',
      'Budowa wymagająca surowców liczonych: wystarczy zapas w magazynie państwa (dowolne miasto).',
    ]
    : [
      'Złoże w zasięgu tego miasta — podgląd mapy; nie warunek budowy w innym mieście.',
      'Koszt surowcowy budynku (`koszt_surowce`): tylko magazyn państwa (suma po wszystkich miastach).',
      'Wyjątki lokalne: Port (wybrzeże/rzeka przy tym mieście), prerekwizyty budynków w tym mieście.',
    ]);
  return card;
}

/**
 * Czy etykieta to surowiec mapy (ma dedykowaną ikonę res-* w resources-map/).
 * Reskin A-08: surowce mapy renderujemy przez mapResourceIconSvg, nie generyki.
 */
function isMapResourceLabel(n: string): boolean {
  return (
    n.includes('byd') || n.includes('glin') || n.includes('ceg') ||
    n.includes('koń') || n.includes('kon') || n.includes('horse') ||
    n.includes('sól') || n.includes('sol') || n.includes('salt') ||
    n.includes('drewn') || n.includes('las') ||
    n.includes('kamie') || n.includes('kamien') ||
    n.includes('ruda') || n.includes('braz') || n.includes('brąz') ||
    n.includes('żelaz') || n.includes('zelaz') ||
    n.includes('złot') || n.includes('zlot') ||
    n.includes('owc') || n.includes('lama') ||
    n.includes('węgiel') || n.includes('wegiel') || n.includes('miedz') || n.includes('stal')
  );
}

function resourceBrandKey(nazwa: string): string | null {
  const n = nazwa.toLowerCase();
  if (n.includes('byd')) return 'res-cattle';
  if (n.includes('glin') || n.includes('ceg')) return 'res-clay';
  if (n.includes('koń') || n.includes('kon') || n.includes('horse')) return 'res-horses';
  if (n.includes('sól') || n.includes('sol') || n.includes('salt')) return 'res-salt';
  if (n.includes('drewn')) return 'chip-crate';
  if (n.includes('kamie') || n.includes('kamien')) return 'tb-build';
  if (n.includes('ruda') || n.includes('braz')) return 'res-work';
  if (n.includes('owc')) return 'res-cattle';
  return 'chip-crate';
}

function resourceBrandIconHtml(nazwa: string): string {
  const n = nazwa.toLowerCase();
  // Surowce mapy → dedykowana ikona res-* (resources-map/), reskin z generyków.
  if (isMapResourceLabel(n)) {
    const mapSvg = mapResourceIconSvg(nazwa, 18);
    if (mapSvg) return `<span class="civ-w4-res-ic">${mapSvg}</span>`;
  }
  const key = resourceBrandKey(nazwa) ?? 'chip-crate';
  const svg = brandIconSvg(key, 24);
  if (svg) {
    const sized = svg.replace('<svg ', '<svg width="18" height="18" ');
    return `<span class="civ-w4-res-ic">${sized}</span>`;
  }
  return `<span class="civ-w4-res-ic">${cityPanelChipIcon('chip-crate', 18)}</span>`;
}

function resourceIcon(nazwa: string): string {
  return resourceBrandIconHtml(nazwa);
}

function renderImperiumZywnosc(mount: HTMLElement, _city: City): void {
  mount.innerHTML = '';
  mount.style.display = 'none';
}

/** Blok „Kultura: Grecka 70% / Obca 30%” lub skład wyznawców. */
function appendCompositionBlock(
  parent: HTMLElement,
  title: string,
  lines: { label: string; pct: number; note?: string }[],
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
    const note = document.createElement('div');
    note.className = 'dc-note';
    note.style.fontStyle = 'normal';
    note.textContent = footnote;
    parent.appendChild(note);
  }
}

function buildKulturaDetailCard(
  city: City,
  view: CityView | null,
  cultState: ReturnType<NonNullable<CityPanelConfig['getCultureState']>>,
  relState: ReturnType<NonNullable<CityPanelConfig['getReligionState']>>,
  data: GameData | null,
): HTMLDivElement {
  const diff = cfg.difficulty ?? 'normal';
  const relParams = data
    ? loadReligionParams(data.societyParams, diff)
    : FALLBACK_RELIGION_PARAMS;

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>Kultura i Religia — szczegóły</span>'));

  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    'Kultura poszerza granice terytorium miasta i odblokowuje polityki (w przyszłych wersjach). ' +
    'Religia to soft power: wpływa na szczęście, szerzy się na sąsiednie miasta i nadaje tożsamość cywilizacji.';
  card.appendChild(intro);

  appendDetailSection(card, 'Kultura — po co');
  appendDetailAlgo(card, 'Cel kultury', [
    'Kultura to „miękkie” rozszerzanie wpływów — bez wojska zyskujesz więcej pól do pracy (👤 na mapie okolicy).',
    'Im więcej kultury zgromadzisz, tym dalej sięgają granice miasta (+pierścienie wokół centrum).',
    'Kultura dominująca (własna vs obca) wpływa też na szczęście — podbój obcej kultury może obniżyć porządek.',
    'Źródła: Akademia i inne dostępne budynki kultury, cuda, specjalne bonusy cywilizacji, plony z pól.',
  ]);

  if (cultState) {
    appendDetailSection(card, 'Kultura — stan miasta');
    const gc = appendDetailGrid(card);
    if (cultState.ownerCultureLabel) {
      gridDetailRow(gc, 'Okręg kulturowy właściciela', cultState.ownerCultureLabel);
    }
    if (cultState.kulturaMix && cultState.kulturaMix.length > 0) {
      appendCompositionBlock(
        card,
        'Skład kultury w mieście',
        cultState.kulturaMix.map(m => ({
          label: m.label,
          pct: m.pct,
          note: !m.isOwner ? 'konwersja w toku' : undefined,
        })),
        cultState.cultureConverting
          ? 'Miasto ma mieszankę kultur — udział kultury właściciela rośnie co turę (budynki kulturalne przyspieszają).'
          : undefined,
      );
    } else if (cultState.ownCultureSharePct != null) {
      gridDetailRow(gc, 'Udział kultury właściciela', `${cultState.ownCultureSharePct}%`);
    }
    gridDetailRow(gc, 'Suma kultury', String(cultState.kulturaSuma));
    gridDetailRow(gc, 'Przyrost', `+${cultState.przyrost}`);
    gridDetailRow(gc, 'Zasięg granic', `+${cultState.borderRadius} pierścieni`);
    const thresholds = cultState.thresholds;
    const next = thresholds.find(t => t > cultState.kulturaSuma);
    gridDetailRow(gc, 'Następny próg', next !== undefined ? `${next} pkt kultury` : 'Maksymalny zasięg');
    if (cultState.zrodla && cultState.zrodla.length > 0) {
      appendDetailSection(card, 'Źródła kultury');
      const gz = appendDetailGrid(card);
      for (const z of cultState.zrodla) {
        gridDetailRow(gz, z.nazwa, `+${z.wartosc}`);
      }
    }
  } else if (view) {
    appendDetailSection(card, 'Kultura — stan (szacunek)');
    const gc = appendDetailGrid(card);
    gridDetailRow(gc, 'Przyrost z plonów', `${signed(view.kultura)}`);
  }

  appendDetailSection(card, 'Religia — po co w grze');
  const relWhy = el('div', 'dc-note');
  relWhy.style.fontStyle = 'normal';
  relWhy.innerHTML =
    'Religia nie jest „dekoracją” — to <b>trzeci filar stabilności</b> obok podatków (zamożność) i wojska (prawo). ' +
    'Daje powód, by db o jedność imperium, inwestować w świątynie i myśleć o podbojach jako o <b>konwersji</b>, nie tylko o zdobyciu heksu.';
  card.appendChild(relWhy);

  appendDetailAlgo(card, 'Sens mechaniki religii', [
    'Każda cywilizacja ma religię państwową (np. Politeizm, Animizm) — to tożsamość, nie wybór gracza co turę.',
    'Miasta mają skład wyznawców; gdy jedna wiara >50% ludności → religia dominująca.',
    'Szczęście z religii jest <b>proporcjonalne do udziału twojej wiary</b>: 100% własnej = +x, 100% obcej = −x, 50/50 = dokładnie 0.',
    'x rośnie z epoką (10 / 16 / 23) — im dalej w las, tym więcej waży jedność wyznaniowa.',
    'Brak wyznawców w mieście → 0 (ani bonusu, ani kary — nie ma tam ani własnej, ani obcej wiary).',
    'Religia <b>szerzy się</b> na sąsiednie miasta co turę — jak presja kulturowa; Świątynia przyspiesza.',
    'Po podboju miasto <b>konwertuje</b> stopniowo (%) ku religii właściciela — Świątynia przyspiesza.',
    'Strategia: misjonerskie imperium vs tolerancyjne (akceptuj obce miasta, ale płać karą Sz).',
    'Religia łączy się z Porządkiem: wpływ idzie do SzPct → PorPct → kary/bonusy ekonomii.',
  ]);

  appendDetailSection(card, 'Religia — parametry (normal)');
  const gr = appendDetailGrid(card);
  const xRel = kultReligScaleForEra(
    cfg.getEpoch?.(city.ownerId) ?? 1,
    loadSocietyScaleParams(data?.societyParams ?? null, diff),
  );
  gridDetailRow(gr, 'Próg dominacji', `>${relParams.progDominacjiPct}% wyznawców (opis składu; Szczęście liczy się z udziału)`);
  gridDetailRow(gr, 'Skala Sz tej epoki', `±${xRel} pkt — 100% własnej +${xRel}, 100% obcej −${xRel}`);
  gridDetailRow(gr, '100% własnej wiary', `+${xRel} Sz`);
  gridDetailRow(gr, '50/50', 'dokładnie 0 Sz');
  gridDetailRow(gr, '100% obcej wiary', `−${xRel} Sz`);
  gridDetailRow(gr, 'Szerzenie bazowe', `${relParams.szybkoscSzerzeniaBazowa} sąsiednie miasto`);
  gridDetailRow(gr, 'Bonus Świątyni (szerzenie)', `+${relParams.swiatyniaBonusSzerzenia}`);
  gridDetailRow(gr, 'Zasięg szerzenia', `${relParams.szerzenieMaxDystans} heksy`);
  gridDetailRow(gr, 'Konwersja po podboju', `${relParams.konwersjaBazaPct}% (+${relParams.konwersjaSwiatyniaPct}% ze Świątynią)`);

  if (relState) {
    appendDetailSection(card, 'Religia — stan miasta');
    const gs = appendDetailGrid(card);
    if (relState.stateReligion) {
      gridDetailRow(gs, 'Religia państwa', relState.stateReligion);
    }
    if (relState.sklad && relState.sklad.length > 0) {
      appendCompositionBlock(
        card,
        'Skład wyznawców',
        relState.sklad.map(s => ({
          label: s.name,
          pct: s.pct,
          note: relState.stateReligion && s.name !== relState.stateReligion ? 'obca wiara' : undefined,
        })),
        relState.sklad.some(s => relState.stateReligion && s.name !== relState.stateReligion)
          ? 'Po podboju obca wiara stopniowo ustępuje religii państwa (Świątynia przyspiesza konwersję).'
          : undefined,
      );
    }
    gridDetailRow(gs, 'Dominująca', relState.dominujaca);
    gridDetailRow(gs, 'Udział wyznawców', `${relState.udzialPct}%`);
    const relSzPkt = religiaSzPunkty(relState.wplywSzczescie, city.ownerId);
    gridDetailRow(gs, 'Wpływ na Szczęście', `${relSzPkt >= 0 ? '+' : ''}${relSzPkt} pkt`);
    if (relState.przyrostWiernych != null) {
      gridDetailRow(gs, 'Szerzenie', `${relState.przyrostWiernych >= 0 ? '+' : ''}${relState.przyrostWiernych} wiernych`);
    }
    if (relState.zrodla && relState.zrodla.length > 0) {
      appendDetailSection(card, 'Składniki religii');
      const gz = appendDetailGrid(card);
      for (const z of relState.zrodla) {
        gridDetailRow(gz, z.nazwa, `${z.wartosc >= 0 ? '+' : ''}${z.wartosc}`);
      }
    }
  } else {
    appendDetailSection(card, 'Religia — stan');
    card.appendChild(el('div', 'dc-note', 'Brak danych silnika (hak getReligionState) — wartości z parametów powyżej.'));
  }

  appendDetailSection(card, 'Polityki (plan)');
  const pol = el('div', 'dc-note');
  pol.style.fontStyle = 'normal';
  pol.textContent =
    'Odblokowanie polityk społecznych za progi kultury — funkcja planowana; dziś kultura głównie poszerza granice i wpływa na szczęście.';
  card.appendChild(pol);

  return card;
}

function renderKultura(mount: HTMLElement, city: City, view: CityView | null): void {
  mount.innerHTML = '';
  const cultState = cfg.getCultureState?.(city.id) ?? undefined;
  const data = gameData();
  const empire = resolveEmpireSnap(city, activeMap, data);

  appendSectionTitleWithDetails(
    mount,
    '<span>Kultura</span>',
    () => view
      ? buildTopBarKulturaDetailCard(city, view, empire)
      : buildKulturaDetailCard(city, view, cultState ?? null, null, data),
  );

  const kultPerTurn = cultState?.przyrost ?? view?.kultura ?? 0;
  const cultChips: TabIndicatorChip[] = [
    {
      icon: cityPanelChipIcon('res-culture', 14),
      label: 'Przyrost',
      value: signed(Math.round(kultPerTurn)),
      cls: kultPerTurn > 0 ? 'gold' : 'muted',
    },
  ];

  if (cultState) {
    const thresholds = cultState.thresholds;
    const prev: number = thresholds.filter((t): t is number => t <= cultState.kulturaSuma).pop() ?? 0;
    const next: number | undefined = thresholds.find(t => t > cultState.kulturaSuma);
    if (next !== undefined && cultState.przyrost > 0) {
      const remain = next - cultState.kulturaSuma;
      const etaC = Math.max(1, Math.ceil(remain / cultState.przyrost));
      cultChips.push({
        icon: cityPanelChipIcon('chip-map', 14),
        label: 'Progi',
        value: `~${etaC} ${tury(etaC)}`,
        cls: 'gold',
        title: `Do kolejnego progu (${next} ${cityPanelChipIcon('res-culture', 14)})`,
      });
    }
    cultChips.push({
      icon: cityPanelChipIcon('chip-map', 14),
      label: 'Zasięg',
      value: `+${cultState.borderRadius}`,
      cls: 'green',
      title: 'Promień granic z kultury',
    });
  } else if (view && view.kultura !== 0) {
    cultChips.push({
      icon: cityPanelChipIcon('res-culture', 14),
      label: 'Zasięg',
      value: signed(view.kultura),
      cls: 'gold',
    });
  }

  appendTabIndicators(mount, cultChips);

  if (cultState?.kulturaMix && cultState.kulturaMix.length > 0) {
    appendCompositionBlock(
      mount,
      'Skład kultury',
      cultState.kulturaMix.map(m => ({
        label: m.label,
        pct: m.pct,
        note: !m.isOwner ? 'konwersja' : (m.pct >= 100 ? 'pełna zgodność' : undefined),
      })),
    );
  }

  const kultLines: BreakdownLine[] = cultState?.zrodla?.map(z => ({ label: z.nazwa, value: z.wartosc })) ?? [];
  if (kultLines.length === 0 && view && view.kultura !== 0) {
    kultLines.push({ label: 'Przyrost z miasta', value: view.kultura });
  }
  appendW4SignedBreakdownSections(
    mount,
    pctSubheadHtml('res-culture', 'Kultura — składniki'),
    kultLines,
    'Brak rozpisanych źródeł kultury (patrz przyrost powyżej).',
  );

  if (cultState) {
    const thresholds = cultState.thresholds;
    const prev: number = thresholds.filter((t): t is number => t <= cultState.kulturaSuma).pop() ?? 0;
    const next: number | undefined = thresholds.find(t => t > cultState.kulturaSuma);
    let pct = 100;
    if (next !== undefined) {
      const span = next - prev;
      pct = span > 0 ? Math.round(Math.min(100, Math.max(0, (cultState.kulturaSuma - prev) / span * 100))) : 0;
    }

    const block = el('div', 'food-grow-block');
    const track = el('div', 'food-grow-track');
    track.style.borderColor = '#503080';
    track.innerHTML =
      `<div class="food-grow-fill" style="width:${pct}%;background:linear-gradient(180deg,#c070ff,#6030a0);"></div>` +
      `<span class="food-grow-loaf" aria-hidden="true">${cityPanelChipIconWrap('res-culture', 14)}</span>`;
    block.appendChild(track);

    const pair = el('div', 'food-stat-pair');
    const statK = el('div', 'food-stat');
    statK.innerHTML =
      `<span class="food-stat-lbl">${cityPanelChipIconWrap('res-culture', 14)} Kultura</span>` +
      `<span class="food-stat-val gold">${cultState.kulturaSuma}${next !== undefined ? ` / ${next}` : ''}</span>`;
    const statG = el('div', 'food-stat');
    statG.style.textAlign = 'right';
    statG.innerHTML =
      `<span class="food-stat-lbl">Granice · +</span>` +
      `<span class="food-stat-val gold">+${cultState.borderRadius} · +${cultState.przyrost}</span>`;
    pair.appendChild(statK);
    pair.appendChild(statG);
    block.appendChild(pair);
    mount.appendChild(block);
  } else {
    const kult = view ? view.kultura : 0;
    const row = el('div', 'rsb');
    row.innerHTML = `<span class="${resourceTextClass('kultura')}">${cityPanelChipIconWrap('res-culture', 14)} ${signed(kult)}</span><span class="muted">podgląd</span>`;
    mount.appendChild(row);
  }
}

function renderReligia(mount: HTMLElement, city: City, view: CityView | null): void {
  mount.innerHTML = '';
  const relState = cfg.getReligionState?.(city.id) ?? null;
  const data = gameData();
  const empire = resolveEmpireSnap(city, activeMap, data);

  appendSectionTitleWithDetails(
    mount,
    `<span>Religia</span>${relState ? '' : PH()}`,
    () => {
      if (view) return buildTopBarReligiaDetailCard(city, view, empire, data);
      const card = el('div', 'detail-card');
      card.appendChild(el('div', 'dc-h', `<span>${cityPanelChipIconWrap('res-religion', 14)} Religia — szczegóły</span>`));
      if (relState) {
        const g = appendDetailGrid(card);
        gridDetailRow(g, 'Dominująca', relState.dominujaca);
        gridDetailRow(g, 'Udział', `${relState.udzialPct}%`);
        const szPkt = religiaSzPunkty(relState.wplywSzczescie, city.ownerId);
        gridDetailRow(g, 'Wpływ na Sz', `${szPkt >= 0 ? '+' : ''}${szPkt} pkt`);
      } else {
        card.appendChild(el('div', 'dc-note', 'Brak danych silnika (hak getReligionState).'));
      }
      return card;
    },
  );

  const relChips: TabIndicatorChip[] = [];
  // G4/G15: wskaźnik [-1,+1] z silnika → punkty Szczęścia tej epoki (ta sama funkcja,
  // którą liczy `computeHappinessBreakdown`).
  const relSzPkt = relState ? religiaSzPunkty(relState.wplywSzczescie, city.ownerId) : 0;
  if (relState) {
    relChips.push({
      icon: cityPanelChipIcon('res-religion', 14),
      label: shortIndLabel(relState.dominujaca, 12),
      value: `${relState.udzialPct}%`,
      cls: 'gold',
      title: relState.dominujaca,
    });
    relChips.push({
      icon: cityPanelChipIcon('chip-happiness', 14),
      label: 'Sz',
      value: `${relSzPkt >= 0 ? '+' : ''}${relSzPkt}`,
      cls: relSzPkt >= 0 ? 'green' : 'red',
      title: 'Wpływ na szczęście (pkt tej epoki)',
    });
    if (relState.przyrostWiernych != null) {
      relChips.push({
        icon: '✦',
        label: 'Wierni',
        value: `${signed(Math.round(relState.przyrostWiernych))}`,
        cls: relState.przyrostWiernych > 0 ? 'green' : 'muted',
      });
    }
  } else if (empire.stateReligion) {
    relChips.push({
      icon: cityPanelChipIcon('res-religion', 14),
      label: 'Państwo',
      value: shortIndLabel(empire.stateReligion, 14),
      cls: 'gold',
    });
  }
  appendTabIndicators(mount, relChips);

  if (relState?.stateReligion) {
    const stateNote = document.createElement('di' + 'v');
    stateNote.className = 'rsb';
    stateNote.innerHTML =
      `<span class="muted">Religia państwa:</span> <span class="gold">${relState.stateReligion}</span>`;
    mount.appendChild(stateNote);
  }
  if (relState?.sklad && relState.sklad.length > 0) {
    appendCompositionBlock(
      mount,
      'Skład wyznawców',
      relState.sklad.map(s => ({
        label: s.name,
        pct: s.pct,
        note: relState.stateReligion && s.name !== relState.stateReligion ? 'obca' : undefined,
      })),
    );
  }

  const relLines: BreakdownLine[] = relState?.zrodla?.map(z => ({ label: z.nazwa, value: z.wartosc })) ?? [];
  if (relState) {
    if (relSzPkt !== 0 && !relLines.some(l => /szczęście/i.test(l.label))) {
      relLines.push({ label: 'Wpływ na szczęście', value: relSzPkt });
    }
    if (relState.przyrostWiernych != null && relState.przyrostWiernych !== 0
        && !relLines.some(l => /szerzenie/i.test(l.label))) {
      relLines.push({ label: 'Szerzenie wiernych', value: relState.przyrostWiernych });
    }
  }
  appendW4SignedBreakdownSections(
    mount,
    pctSubheadHtml('res-religion', 'Religia — składniki'),
    relLines,
    'Brak rozpisanych składników religii w tym mieście.',
  );

  if (relState) {
    const sum = el('div', 'rsb civ-w4-rel-summary');
    sum.style.cssText = 'margin-top:0.35em;font-size:0.82em;display:flex;justify-content:space-between;align-items:center;gap:0.35em;flex-wrap:wrap;';
    const szCls = relSzPkt >= 0 ? 'green' : 'red';
    sum.innerHTML =
      `<span style="color:#e8e0c8;">${relState.dominujaca} / kult państwa</span>` +
      `<span class="${szCls} val">${relState.udzialPct}% · ${relSzPkt >= 0 ? '+' : ''}${relSzPkt}</span>`;
    mount.appendChild(sum);
  }
}

function statChip(icon: string, label: string, value: string, cls: string): string {
  const iconPart = icon.startsWith('<')
    ? `<span class="civ-cs-chip-ic-wrap">${icon}</span>`
    : icon;
  const head = iconPart ? `${iconPart}<span>${label}</span>` : label;
  return `<span class="chip"><span class="cl">${head}</span><span class="cv ${cls}">${value}</span></span>`;
}

function pctSubheadHtml(brandId: string, text: string): string {
  return `${cityPanelChipIconWrap(brandId, 14)}<span>${text}</span>`;
}

type TabIndicatorChip = { icon: string; label: string; value: string; cls?: string; title?: string };

function appendTabIndicators(mount: HTMLElement, chips: TabIndicatorChip[]): void {
  if (chips.length === 0) return;
  const row = el('div', 'chip-row civ-tab-indicators');
  row.innerHTML = chips.map(c => {
    const chipHtml = statChip(c.icon, c.label, c.value, c.cls ?? '');
    if (!c.title) return chipHtml;
    return chipHtml.replace('<span class="chip">', `<span class="chip" title="${c.title.replace(/"/g, '&quot;')}">`);
  }).join('');
  mount.appendChild(row);
}

function appendWealthCompactStrip(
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
  szStat.setAttribute('aria-label', `Szczęście z zamożności ${opts.szBonus >= 0 ? '+' : ''}${Math.round(opts.szBonus)}`);
  badges.appendChild(szStat);
  wrap.appendChild(badges);

  const track = el('div', 'food-grow-track wealth-compact-bar');
  const barLabel = opts.atCap ? `W${opts.poziom} — MAX` : `${Math.round(opts.pula)} / ${Math.round(opts.prog)}`;
  track.innerHTML =
    `<div class="food-grow-fill" style="width:${opts.pct}%"></div>` +
    `<span class="fbtxt">${barLabel}</span>`;
  wrap.appendChild(track);

  if (!opts.atCap && opts.etaW != null) {
    const eta = el('div', 'wealth-compact-eta ok');
    eta.textContent = `Kolejny W${nextW} za ok. ${opts.etaW} ${tury(opts.etaW)}.`;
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

/** Tooltip zamożności — pełne wyjaśnienia (poza głównym widokiem). */
function buildWealthCompactTooltipCard(opts: {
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
  card.appendChild(el('div', 'dc-h', '<span>Zamożność — szczegóły</span>'));
  const g = appendDetailGrid(card);
  gridDetailRow(g, 'Poziom W', opts.atCap
    ? `W${opts.poziom} — maksimum w epoce ${opts.epoch} (limit W${opts.cap})`
    : `W${opts.poziom} (limit W${opts.cap} w epoce ${opts.epoch})`);
  gridDetailRow(g, 'Pula', opts.atCap
    ? 'Pełna — brak kolejnego poziomu w tej epoce'
    : `${Math.round(opts.pula)} / ${Math.round(opts.prog)} 💰 do W${nextW}`);
  gridDetailRow(g, 'Mnożnik skarbca', `×${mnozTxt}${opts.poziom <= 1 ? ' (W1 = bez bonusu)' : ''}`);
  gridDetailRow(g, 'Szczęście', `${opts.szBonus >= 0 ? '+' : ''}${Math.round(opts.szBonus)} (co 10 poziomów W +1)`);

  const note = el('div', 'dc-note');
  if (opts.atCap) {
    note.textContent = `Osiągnięto najwyższą zamożność W${opts.poziom} w epoce ${opts.epoch}.`;
  } else if (opts.zamIn <= 0) {
    note.textContent =
      `Brak wpływu do puli — przesuń suwak „Zamożność” w podziale ${opts.daninaLblGen}, żeby rosnąć do W${nextW}.`;
  } else if (opts.etaW != null) {
    note.textContent =
      `Postęp do W${nextW}: ≈ +${opts.zamIn} 💰/turę trafia do puli z udziału „Zamożność” w ${opts.daninaLblGen}. ` +
      'Nadwyżka puli zostaje po awansie.';
  } else {
    note.textContent = `Cel: W${nextW} — potrzeba ${Math.round(opts.prog)} 💰 w puli.`;
  }
  card.appendChild(note);
  return card;
}

function shortIndLabel(text: string, max = 13): string {
  const t = text.trim();
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

function orderBandEffectShort(band: ReturnType<typeof porPctBand>): string {
  switch (band) {
    case 'lad': return 'Bonus ×1,10';
    case 'spokoj': return 'Brak kar';
    case 'napiecie': return 'Praca ×0,95';
    case 'niepokoj': return 'Kary plony/wzrost';
    case 'bunt': return 'Migracja, bunt';
    case 'bunt_skrajny': return 'Grace → rebelia';
    default: return '';
  }
}

// `neg` opcjonalne (Evaluator FAIL, P-PORZADEK-PANEL-CZYTELNOSC-ROZBICIE, 2026-08-12): status
// NIE może być wywnioskowany wyłącznie ze znaku `value` — `Math.floor(pop×0,2)` dla małej
// populacji miasta (1-4 obywateli) daje dla brakującego surowca `value = -0`, a `-0 >= 0` jest
// w JS PRAWDĄ, więc wiersz renderował się jako zielony "+0" (dostępny) zamiast czerwony
// "brakujący" — łamiąc kontrakt z JSDoc `citizenUpkeepDisplayLines`. Wołający, który zna
// realny status (np. `available: boolean` z silnika), przekazuje `neg` jawnie; bez niego
// zachowanie zostaje jak dawniej (`value < 0`).
type BreakdownLine = { label: string; value: number; neg?: boolean };

function appendBreakdownLines(
  mount: HTMLElement,
  lines: BreakdownLine[] | undefined,
  emptyHint: string,
): void {
  const box = el('div', 'or-lines');
  if (!lines || lines.length === 0) {
    const none = el('div', 'muted-line');
    none.textContent = emptyHint;
    box.appendChild(none);
  } else {
    for (const l of lines) {
      const isNeg = l.neg === true || l.value < 0;
      const row = el('div', isNeg ? 'neg' : 'pos');
      // P-PORZADEK-PANEL-CZYTELNOSC (Evaluator, komit 3b851610 dot. koloru): wiersz
      // NEGATYWNY (isNeg) z wartością -0 (np. citizenUpkeepDisplayLines: -qty gdy
      // qty===0, populacja 1-4) nie może pokazać „+0" — mylące w czerwonym wierszu, bo
      // sugeruje przyrost mimo statusu "brak". `Math.abs(l.value) === 0` łapie zarówno
      // 0, jak i -0. Dla zwykłych wartości (dodatnich, i ujemnych różnych od zera)
      // zachowanie identyczne jak dawniej.
      // EN: a NEGATIVE row (isNeg) with value -0 (e.g. citizenUpkeepDisplayLines: -qty
      // when qty===0, population 1-4) must not read "+0" -- misleading in a red row,
      // implies a gain despite the "missing" status. `Math.abs(l.value) === 0` catches
      // both 0 and -0. Ordinary values (positive, and negative non-zero) keep today's
      // behavior unchanged.
      const showAsZero = isNeg && Math.abs(l.value) === 0;
      row.textContent = `${l.label}: ${showAsZero ? '0' : `${l.value >= 0 ? '+' : ''}${l.value}`}`;
      box.appendChild(row);
    }
  }
  mount.appendChild(box);
}

function appendPctBreakdownBlock(
  mount: HTMLElement,
  title: string,
  pct: number | undefined,
  barColor: string,
  lines: BreakdownLine[] | undefined,
  emptyHint: string,
): void {
  const block = el('div', 'civ-breakdown-block');
  const sub = el('div', 'subhd');
  if (title.includes('<')) sub.innerHTML = title;
  else sub.textContent = title;
  block.appendChild(sub);
  if (pct != null) {
    const row = el('div', 'or-r');
    row.innerHTML = `<span class="or-l">Stan</span><span><b>${Math.round(pct)}%</b></span>`;
    block.appendChild(row);
    const barWrap = el('div', 'or-bar');
    const fill = el('div', 'or-fill');
    fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    fill.style.background = barColor;
    barWrap.appendChild(fill);
    block.appendChild(barWrap);
  }
  appendBreakdownLines(block, lines, emptyHint);
  mount.appendChild(block);
}

function appendSignedBreakdownSections(
  mount: HTMLElement,
  title: string,
  lines: BreakdownLine[],
  emptyHint: string,
): void {
  const pos = lines.filter(l => l.value > 0);
  const neg = lines.filter(l => l.value < 0);
  const zero = lines.filter(l => l.value === 0);
  const block = el('div', 'civ-breakdown-block');
  const sub = el('div', 'subhd');
  if (title.includes('<')) sub.innerHTML = title;
  else sub.textContent = title;
  block.appendChild(sub);
  if (lines.length === 0) {
    appendBreakdownLines(block, undefined, emptyHint);
  } else {
    if (pos.length > 0) {
      const plusHd = el('div', 'muted');
      plusHd.style.cssText = 'font-size:0.68em;margin:0.08em 0 0.1em;text-transform:uppercase;letter-spacing:0.04em;';
      plusHd.textContent = 'Na plus';
      block.appendChild(plusHd);
      appendBreakdownLines(block, pos, '');
    }
    if (neg.length > 0) {
      const minusHd = el('div', 'muted');
      minusHd.style.cssText = 'font-size:0.68em;margin:0.22em 0 0.1em;text-transform:uppercase;letter-spacing:0.04em;';
      minusHd.textContent = 'Na minus';
      block.appendChild(minusHd);
      appendBreakdownLines(block, neg, '');
    }
    if (zero.length > 0) {
      appendBreakdownLines(block, zero, '');
    }
  }
  mount.appendChild(block);
}

/** Rozpiska +/- w stylu W4 v2 (Zdrowie · Kultura · Religia). */
function appendW4SignedBreakdownSections(
  mount: HTMLElement,
  titleHtml: string,
  lines: BreakdownLine[],
  emptyHint: string,
): void {
  const pos = lines.filter(l => l.value > 0);
  const neg = lines.filter(l => l.value < 0);
  const zero = lines.filter(l => l.value === 0);
  const block = el('div', 'civ-breakdown-block');
  const sub = el('div', 'civ-w4-subhd');
  if (titleHtml.includes('<')) sub.innerHTML = titleHtml;
  else sub.textContent = titleHtml;
  block.appendChild(sub);
  if (lines.length === 0) {
    const empty = el('div', 'civ-w4-inline-breakdown');
    empty.innerHTML = `<span class="muted">${emptyHint}</span>`;
    block.appendChild(empty);
  } else {
    if (pos.length > 0) {
      const plusHd = el('div', 'muted');
      plusHd.style.cssText = 'font-size:0.68em;margin:0.08em 0 0.1em;text-transform:uppercase;letter-spacing:0.1em;';
      plusHd.textContent = 'Na plus';
      block.appendChild(plusHd);
      appendBreakdownLines(block, pos, '');
    }
    if (neg.length > 0) {
      const minusHd = el('div', 'muted');
      minusHd.style.cssText = 'font-size:0.68em;margin:0.22em 0 0.1em;text-transform:uppercase;letter-spacing:0.1em;';
      minusHd.textContent = 'Na minus';
      block.appendChild(minusHd);
      appendBreakdownLines(block, neg, '');
    }
    if (zero.length > 0) {
      appendBreakdownLines(block, zero, '');
    }
  }
  mount.appendChild(block);
}

/**
 * R-ZUZYCIE-SUROWCOW-OBYWATELE (Maciej 2026-08-10, ECHO Q4): wiersz zaraz POD Szczęściem —
 * lista surowców budowlanych wymaganych przez obywateli TEJ epoki, pokrytych/brakujących wg
 * magazynu CENTRALNEGO imperium (`citizen-resource-upkeep.ts`; nie lokalny magazyn tego
 * miasta — ECHO Q1). Brak wymaganych surowców w tej epoce (np. dane niekompletne) → blok się
 * nie renderuje.
 *
 * P-PORZADEK-PANEL-CZYTELNOSC-ROZBICIE (Maciej 2026-08-12): liczby obok surowców to ŁĄCZNE
 * zużycie WSZYSTKICH obywateli TEGO miasta (`cityPopulation × stawka`,
 * `citizenUpkeepDisplayLines`), nie stawka per capita (poprzedni błąd — panel pokazywał zawsze
 * ±1, czyli samą karę Szczęścia za surowiec, nie ilość). Status dostępny/brakujący (kolor)
 * zostaje WERDYKTEM SILNIKA z `upkeep` bez zmian — przelicza się wyłącznie WIELKOŚĆ liczby.
 *
 * ⚠️ Ta liczba jest floorowana PER MIASTO (`cityPopulation` przekazane niżej), a silnik floruje
 * RAZ na sumie populacji CAŁEGO ownera — przy >1 mieście `Σfloor ≤ floor(Σ)`, więc suma liczb na
 * osobnych kartach miast tego ownera może wyjść mniejsza niż realny drenaż silnika. Znany,
 * świadomie nienaprawiony rozjazd (produktowa decyzja, nie technika) — pełne uzasadnienie w
 * JSDoc `citizenUpkeepDisplayLines()` (`game/citizen-resource-upkeep.ts`). Kosmetyczny: nie
 * wpływa na Szczęście/Rozwój (te czytają wyłącznie werdykt binarny available/missing).
 */
function appendCitizenUpkeepBlock(mount: HTMLElement, upkeep: CitizenUpkeepCoverage | undefined, cityPopulation: number): void {
  if (!upkeep || upkeep.required.length === 0) return;
  const lines: BreakdownLine[] = citizenUpkeepDisplayLines(upkeep, cityPopulation)
    .map(l => ({ label: stockResourceLabel(l.key), value: l.value, neg: !l.available }));
  appendW4PctMetricBlock(
    mount,
    pctSubheadHtml('chip-crate', 'Zaopatrzenie obywateli'),
    undefined,
    'linear-gradient(90deg,#3a8a5a,#7ad0a0)',
    lines,
    'Brak surowców wymaganych przez obywateli w tej epoce.',
  );
}

/**
 * Pasek procentowy W4 v2 (Szczęście / Prawo / Porządek / Zaopatrzenie obywateli) — mockup 1E.
 *
 * P-PORZADEK-PANEL-CZYTELNOSC-ROZBICIE (Maciej 2026-08-12): rozpiska składników renderuje się
 * BLOKOWO — jeden składnik na osobnej linii (`appendBreakdownLines`, ten sam wzorzec co blok
 * „Zdrowie miasta") — NIE jako jeden zbity ciąg tekstu łączony `" · "` (poprzedni błąd:
 * `formatW4InlineBreakdown`, właściciel: „za bardzo nadziubdziane i nieczytelne").
 */
function appendW4PctMetricBlock(
  mount: HTMLElement,
  titleHtml: string,
  pct: number | undefined,
  barGradient: string,
  lines: BreakdownLine[] | undefined,
  emptyHint: string,
  afterBar?: (block: HTMLElement) => void,
  // R-PORZADEK-PANEL-PUNKTY-ABSOLUTNE-Q1: netto/max w punktach obok procentu, np. "(30/30 pkt)"
  // — WYŁĄCZNIE dodatkowe wyświetlanie, żadna z tych liczb nie jest tu liczona od nowa.
  pointsLabel?: string,
): void {
  const block = el('div', 'civ-breakdown-block civ-w4-metric');
  const sub = el('div', 'civ-w4-subhd');
  if (pct != null) {
    const ptsHtml = pointsLabel
      ? `<span class="civ-w4-subhd-pts">${pointsLabel}</span>`
      : '';
    sub.innerHTML = `${titleHtml}<span class="civ-w4-subhd-pct">${Math.round(pct)}%${ptsHtml}</span>`;
  } else if (titleHtml.includes('<')) {
    sub.innerHTML = titleHtml;
  } else {
    sub.textContent = titleHtml;
  }
  block.appendChild(sub);
  if (pct != null) {
    const barWrap = el('div', 'civ-w4-pct-bar');
    const fill = el('div', 'civ-w4-pct-fill');
    fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    fill.style.background = barGradient;
    barWrap.appendChild(fill);
    block.appendChild(barWrap);
  }
  if ((lines && lines.length > 0) || emptyHint) {
    appendBreakdownLines(block, lines, emptyHint);
  }
  if (afterBar) afterBar(block);
  mount.appendChild(block);
}

/**
 * R-USTAWIENIA-GLOBALNE-LOKALNE (Maciej 2026-08-10, żywa rozmowa): przycisk "Indywidualne"
 * — pin/odpin lokalnego override od globalnego ustawienia imperium. Wzorem istniejącego
 * auto-wyzywienie-btn (checkbox→button, naprawa 2026-08). WŁ (active) = to miasto ma
 * WŁASNĄ wartość, ignoruje zmiany globalnego suwaka w panelu cywilizacji na mapie świata.
 * WYŁ = miasto dziedziczy globalne ustawienie. Współdzielone przez TRZY grupy (Żywność /
 * Skarbiec+Nauka / Praca) — każda wywołuje to z własnym stanem/hookiem, niezależnie.
 */
function appendIndywidualneToggle(
  mount: HTMLElement,
  overrideOn: boolean,
  onToggle: () => void,
  rowCls: string,
): void {
  const row = el('div', 'slider-row ' + rowCls);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'hbtn indywidualne-btn';
  btn.textContent = 'Indywidualne';
  // R-AUTOWYZYWIENIE-STAN-PRZYCISKU-Q1-B: stan czytelny BEZ klikania — WL swieci
  // (`.active`), WYL jest WYGASZONY (`.off`). Wczesniej istniala tylko klasa `.active`,
  // wiec „brak swiecenia" nie odroznial sie niczym od zwyklego, klikalnego przycisku.
  // `data-stan` to jawna, mierzalna kotwica dla bramki (rozroznia stany, nie sam fakt
  // istnienia klasy). Logika przelaczania (`onToggle`) NIETKNIETA.
  btn.classList.add(overrideOn ? 'active' : 'off');
  btn.dataset.stan = overrideOn ? 'wl' : 'wyl';
  btn.setAttribute('aria-pressed', String(overrideOn));
  btn.title = overrideOn
    ? 'WŁ: to miasto ma własne ustawienie — ignoruje zmiany globalne z panelu cywilizacji (mapa świata).'
    : 'WYŁ: to miasto dziedziczy globalne ustawienie imperium (panel cywilizacji na mapie świata, np. „Grecy”).';
  row.appendChild(btn);
  btn.addEventListener('click', () => {
    onToggle();
    rerender();
  });
  mount.appendChild(row);
}

function renderEkonomiaStrip(mount: HTMLElement, city: City, view: CityView | null, data: GameData | null): void {
  mount.innerHTML = '';
  mount.appendChild(el('div', 'ptitle', `<span>Plony i ${daninaLabelForCity(city).toLowerCase()}</span>`));
  if (!view) {
    mount.appendChild(el('div', 'muted', 'Brak danych gry'));
    return;
  }

  const foodCls = view.zywnoscNetto > 0 ? 'green' : view.zywnoscNetto < 0 ? 'red' : 'gold';
  const plony = el('div', 'chip-row');
  plony.innerHTML = plonyChipRowHtml(view);
  mount.appendChild(plony);

  appendPodzialHandlu(mount, city, view, data);
}

function appendPodzialHandlu(
  mount: HTMLElement,
  city: City,
  view: CityView | null,
  data: GameData | null,
  opts?: { skipSubhd?: boolean },
): void {
  if (!opts?.skipSubhd) {
    const sub = el('div', 'subhd');
    sub.textContent = `Podział ${daninaLabelGenitive(daninaLabelForCity(city))}`;
    mount.appendChild(sub);
  }

  const split = readPodzialHandlu(city, data);
  const player = isMeCity(city.ownerId);
  const editable = player && !!cfg.onPodzialHandluChange;
  const est = estimateHandelChips(view, split);

  const grid = el('div', 'handel-chip-grid');
  grid.innerHTML =
    statChipBrand('res-treasury', 'Skarb', `+${est.skarb} · ${split.procentPieniadz}%`, resourceTextClass('skarbiec'))
      .replace('<span class="chip">', '<span class="chip handel-card-skarb">') +
    statChipBrand('res-science', 'Nauka', `+${est.nauka} · ${split.procentNauka}%`, resourceTextClass('nauka'))
      .replace('<span class="chip">', '<span class="chip handel-card-nauka">') +
    statChipBrand('chip-happiness', HANDEL_ZAMOZNOSC_LABEL, `+${est.zam} · ${split.procentLuksus}%`, 'happy')
      .replace('<span class="chip">', '<span class="chip handel-card-zam">') +
    statChipBrand('chip-warning', 'Korupcja', `−${est.korupcja} · ${HANDEL_KORUPCJA_PCT_PLACEHOLDER}%`, 'red')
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
  makeSlider('procentPieniadz', 'Skarb', resourceTextClass('skarbiec'));
  makeSlider('procentNauka', 'Nauka', resourceTextClass('nauka'), 'slider-nauka');
  makeSlider('procentLuksus', HANDEL_ZAMOZNOSC_LABEL, 'happy');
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
    sumRow.textContent = `Suma ${sum}% (korygowane)`;
    mount.appendChild(sumRow);
  }

  appendCitySkarbiecBalance(mount, city);
}

/** Bilans pieniędzy tego miasta — przychody i koszty lokalne. */
function appendCitySkarbiecBalance(mount: HTMLElement, city: City): void {
  const snap = cfg.getCityMoneySnap?.(city.id);
  if (!snap) return;

  const sub = el('div', 'subhd');
  sub.textContent = 'Bilans pieniędzy miasta';
  sub.style.marginTop = '0.65em';
  mount.appendChild(sub);

  const rows: Array<{ label: string; value: string; cls?: string; html?: boolean }> = [
    { label: 'Pieniądz brutto (pola + budynki)', value: signed(snap.pieniadzBrutto) },
    { label: 'Mnożnik zamożności W', value: `×${snap.wealthMnoznik.toFixed(2)}` },
    { label: 'Handel ze szlaków', value: signed(snap.handelZeSzlakow) },
    { label: '→ Wpływ do skarbca imperium', value: signed(snap.doSkarbca), cls: snap.doSkarbca > 0 ? 'green' : snap.doSkarbca < 0 ? 'red' : 'muted' },
    { label: 'Utrzymanie budynków (to miasto)', value: snap.utrzymanieBudynkow > 0 ? `−${snap.utrzymanieBudynkow}` : '—', cls: snap.utrzymanieBudynkow > 0 ? 'red' : undefined },
    { label: 'Utrzymanie surowców budynków', value: formatResourceUpkeepSummary(snap.utrzymanieSurowcowBudynkow ?? {}), html: true, cls: Object.keys(snap.utrzymanieSurowcowBudynkow ?? {}).length > 0 ? 'red' : undefined },
    { label: 'Utrzymanie garnizonu (hex miasta)', value: snap.utrzymanieGarnizonu > 0 ? `−${snap.utrzymanieGarnizonu}` : '—', cls: snap.utrzymanieGarnizonu > 0 ? 'red' : undefined },
    // R-WEB-UI-ADMINISTRATOR-ICON-EVERYWHERE-Q1 (zarzut 1): wiersz tylko gdy opcja „Administratorzy” ON (main.ts podaje wartość); OFF = brak wiersza.
    ...(snap.utrzymanieAdministratora !== undefined ? [{ label: 'Utrzymanie administratorów (to miasto)', value: administratorUpkeepValueHtml(snap.utrzymanieAdministratora), html: true, cls: snap.utrzymanieAdministratora > 0 ? 'red' : undefined }] : []),
  ];

  const grid = el('div', 'city-money-grid');
  for (const r of rows) {
    const row = el('div', 'city-money-row');
    const lbl = el('span', 'city-money-lbl');
    lbl.textContent = r.label;
    const val = el('span', `city-money-val${r.cls ? ' ' + r.cls : ''}`);
    // Wiersz z ikonami surowców (formatResourceUpkeepSummary zwraca HTML) — innerHTML;
    // pozostałe wartości są czysto tekstowe — textContent.
    if (r.html) val.innerHTML = r.value;
    else val.textContent = r.value;
    row.appendChild(lbl);
    row.appendChild(val);
    grid.appendChild(row);
  }
  mount.appendChild(grid);
}

/** @deprecated używane przez testy / kompat — prefer renderEkonomiaStrip */
function renderPodzialHandlu(mount: HTMLElement, city: City, view: CityView | null, data: GameData | null): void {
  mount.innerHTML = '';
  mount.appendChild(el('div', 'ptitle', '<span>Podział podatku</span>'));
  appendPodzialHandlu(mount, city, view, data);
}

function renderWealth(mount: HTMLElement, city: City, data: GameData | null, view: CityView | null = null): void {
  mount.innerHTML = '';
  const ws = city.wealthState ?? freshWealthState();
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const wealthParams = data
    ? loadWealthParams(data.econParams as unknown as RawWealthParamsJson, cfg.difficulty ?? 'normal')
    : null;

  appendSectionTitleWithDetails(mount, '<span>Zamożność</span>', () => {
    if (!wealthParams) {
      const c = el('div', 'detail-card');
      c.appendChild(el('div', 'dc-note', 'Brak danych parametrów zamożności.'));
      return c;
    }
    return buildWealthDetailCard(city, ws, epoch, wealthParams, view);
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
  const daninaLblGen = daninaLabelGenitive(daninaLabelForCity(city));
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

function buildWealthDetailCard(
  city: City,
  ws: { poziom: number; pula: number },
  epoch: number,
  p: WealthParams,
  view: CityView | null,
): HTMLDivElement {
  const cap = wealthCap(epoch, p);
  const prog = wealthProg(ws.poziom, epoch, p);
  const mnoz = wealthMnoznik(ws.poziom, p);
  const szcz = wealthZadowolenie(ws.poziom, p, epoch);
  const daninaLbl = daninaLabelForCity(city);
  const daninaLblGen = daninaLabelGenitive(daninaLbl);
  const rown = wealthRownowaga(ws.poziom, epoch, p);
  const podzial = readPodzialHandlu(city, gameData());
  const pctSpol = podzial.procentLuksus;
  const miastoMoney = view?.pieniadz ?? null;
  const spolEst = miastoMoney !== null ? Math.round(miastoMoney * pctSpol / 100) : null;
  const utrzymEst = miastoMoney !== null ? Math.round(rown * miastoMoney) : null;
  const data = gameData();
  const zamIn = view && data ? estimateHandelChips(view, readPodzialHandlu(city, data)).zam : 0;
  const atCap = ws.poziom >= cap;
  const etaW = !atCap && prog > ws.pula && zamIn > 0
    ? Math.max(1, Math.ceil((prog - ws.pula) / zamIn))
    : null;

  const card = el('div', 'detail-card wealth-detail-card');
  const head = el('div', 'dc-h');
  head.innerHTML = '<span>Zamożność — ściąga</span>';
  card.appendChild(head);

  const summary = el('div', 'dc-summary muted');
  summary.style.cssText = 'font-size:0.88em;margin-bottom:0.35em;';
  summary.textContent = ws.poziom >= cap
    ? `W${ws.poziom} · MAX (epoka ${epoch}) · ×Skarb ${mnoz.toFixed(2)}`
    : `W${ws.poziom} · pula ${Math.round(ws.pula)} / ${Math.round(prog)} · ×Skarb ${mnoz.toFixed(2)}`;
  card.appendChild(summary);

  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    'Pasek w panelu pokazuje tylko postęp puli do następnego poziomu W — jak spichlerz dla wzrostu ludności. ' +
    `Część ${daninaLblGen} (suwak Zamożność) trafia do puli; wyższy W mnoży pieniądze do skarbca, ale utrzymanie W też kosztuje.`;
  card.appendChild(intro);

  appendDetailSection(card, 'Co oznaczają liczby');
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, 'Pasek (główny widok)', ws.poziom >= cap
    ? 'Pełny — osiągnięto max W w tej epoce'
    : `${Math.round(ws.pula)} / ${Math.round(prog)} — ile zebrano z puli potrzebnej do W${ws.poziom + 1}`);
  gridDetailRow(g0, 'W (poziom Wealth)', `W${ws.poziom} — poziom zamożności obywateli (max W${cap} w epoce ${epoch}). Wyższe W = bogatsze miasto i bonus do szczęścia co 10 poziomów.`);
  gridDetailRow(g0, '×Skarb (mnożnik)', `×${mnoz.toFixed(2)} — ile razy mnożony jest strumień pieniędzy do skarbca przy obecnym W. W1 = ×1,00 (bez bonusu); każdy kolejny poziom W podnosi mnożnik.`);
  gridDetailRow(g0, 'Próg awansu', ws.poziom >= cap
    ? 'Brak — cap epoki'
    : `${Math.round(prog)} 💰 w puli → awans na W${ws.poziom + 1} (zostaje ${Math.round(p.zachowaniePoAwansie * 100)}% puli)`);

  appendDetailSection(card, 'Stan miasta');
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, 'Poziom W', `W${ws.poziom} (max W${cap} w epoce ${epoch})`);
  gridDetailRow(g1, 'Pula zamożności', `${Math.round(ws.pula)} / ${Math.round(prog)} do W${Math.min(cap, ws.poziom + 1)}`);
  gridDetailRow(g1, 'Postęp paska', ws.poziom >= cap
    ? 'Maks. poziom zamożności w tej epoce'
    : `→ W${ws.poziom + 1}: ${Math.round(ws.pula)} / ${Math.round(prog)} (${Math.round(prog > 0 ? (ws.pula / prog) * 100 : 0)}%)`);
  gridDetailRow(g1, 'Mnożnik skarbca', `×${mnoz.toFixed(2).replace('.', ',')}`);
  gridDetailRow(g1, 'Wpływ na szczęście', `${signed(szcz)} zadowolonych`);
  gridDetailRow(g1, 'Kolejny poziom W', atCap
    ? 'Maks. poziom w tej epoce'
    : (etaW != null
      ? `W${ws.poziom + 1} za ok. ${etaW} ${tury(etaW)} przy ~${zamIn} 💰/turę do puli (udział „Zamożność” w ${daninaLblGen})`
      : 'Brak wpływu do puli — zwiększ udział „Zamożność” w podziale podatku'));

  appendDetailSection(card, 'Wzory');
  appendDetailFormula(card, `×Skarb = max(1, 1 + (W−1) × ${p.mnoznikNaPoziom})`);
  appendDetailFormula(card, `Próg W(L→L+1) = ${p.progNaPoziom} × (L+1) × epoka`);
  appendDetailFormula(card, `Utrzymanie = Równowaga(W) × pieniądz miasta`);
  appendDetailFormula(card, `Równowaga(W) = ${Math.round(p.utrzymanieBaza * 100)}% + (W/cap)×(${Math.round(p.utrzymaniePrzyCap * 100)}%−${Math.round(p.utrzymanieBaza * 100)}%)`);

  appendDetailSection(card, 'Skąd bierze się pula');
  const g2 = appendDetailGrid(card);
  gridDetailRow(g2, `Suwak ${HANDEL_ZAMOZNOSC_LABEL}`, `${pctSpol}% udziału ${daninaLblGen}`);
  if (miastoMoney !== null) {
    gridDetailRow(g2, 'Pieniądz miasta', `${signed(miastoMoney)} 💰`);
    if (spolEst !== null) gridDetailRow(g2, '→ do puli zamożności', `~${signed(spolEst)}`);
    if (utrzymEst !== null) gridDetailRow(g2, '→ koszt utrzymania W', `~${signed(utrzymEst)}`);
    if (spolEst !== null && utrzymEst !== null) {
      const net = spolEst - utrzymEst;
      gridDetailRow(g2, 'Saldo puli', `${signed(net)} (${net >= 0 ? 'rośnie' : 'maleje'})`);
    }
  } else {
    gridDetailRow(g2, 'Pieniądz miasta', '— (brak podglądu tury)');
  }

  appendDetailSection(card, 'Mechanika');
  const g3 = appendDetailGrid(card);
  gridDetailRow(g3, 'Awans', `Pula ≥ próg → W+1, zostaje ${Math.round(p.zachowaniePoAwansie * 100)}% puli`);
  gridDetailRow(g3, 'Spadek', 'Gdy pula spadnie poniżej 0 → W−1 (bufor wyczerpany)');
  gridDetailRow(g3, 'Równowaga W', `${Math.round(p.utrzymanieBaza * 100)}%→${Math.round(p.utrzymaniePrzyCap * 100)}% pieniędzy (W0→cap)`);
  gridDetailRow(g3, 'Szczęście', `W=0: ${p.karaZero}; dalej floor(W × ${p.zadowolenieMax} / cap epoki) — max +${p.zadowolenieMax} w każdej epoce (cap ${cap})`);

  appendDetailAlgo(card, 'Kolejność ticku zamożności', [
    `Wejście: strumień z ${daninaLblGen} = floor(podatek netto × %${HANDEL_ZAMOZNOSC_LABEL}) — nie trafia do skarbca.`,
    'Koszt utrzymania = Równowaga(W) × pieniądz brutto miasta tej tury.',
    `Pula += wpływ z ${daninaLblGen} − utrzymanie. Gdy pula < 0 → pula=0 i W−1.`,
    'Dopóki pula ≥ próg awansu i W < cap: W+1, pula −= próg, pula ×= zachowanie po awansie.',
    'Mnożnik skarbca rośnie z poziomem W — stosowany do pieniędzy miasta (nie do nauki).',
  ]);

  appendDetailAlgo(card, 'Skąd bierze się wpływ do puli', [
    `${daninaLbl} brutto z pól i budynków → lokalny podatek netto (po korupcji; ×Mennica, gdy aktywna).`,
    'Dochód tras z premią Targowiska trafia osobno do skarbca i nie wchodzi do lokalnego podatku ani puli zamożności.',
    `Podział ${daninaLblGen}: %${HANDEL_ZAMOZNOSC_LABEL} × podatek netto → wpływ do puli zamożności.`,
    `Więcej % na Skarb = mniej ${HANDEL_ZAMOZNOSC_LABEL} = wolniejszy W, ale więcej 💰 od razu.`,
    `Więcej % na ${HANDEL_ZAMOZNOSC_LABEL} = szybszy W, ale mniej gotówki — ×Skarb rośnie z opóźnieniem.`,
  ]);

  const note = el('div', 'dc-note');
  note.textContent =
    `Trade-off: więcej % na ${HANDEL_ZAMOZNOSC_LABEL} = wolniejszy skarbiec dziś, ale wyższe W jutro mnoży podatki. ` +
    `Więcej % na Skarb = gotówka teraz, zamożność stoi w miejscu lub spada.`;
  card.appendChild(note);
  return card;
}

function buildPracaDetailCard(
  city: City,
  view: CityView | null,
  data: GameData | null,
): HTMLDivElement {
  const pctCfg = readPodzialPracy(city, data);
  const praca = view ? cityPracaSplit(city, view, data) : null;
  const built = cfg.getBuiltBuildingIds?.(city.id) ?? [];
  const maTargowisko = built.includes('targowisko');

  const card = el('div', 'detail-card');
  const head = el('div', 'dc-h');
  head.innerHTML = '<span>Lokalny przyrost Pracy — ściąga</span>';
  card.appendChild(head);

  const pctB = praca?.pctBudynki ?? pctCfg.procentBudynki;
  const pctU = praca?.pctPuli ?? procentPuliImperiumZBudynkow(pctB);
  const summary = el('div', 'dc-summary muted');
  summary.style.cssText = 'font-size:0.88em;margin-bottom:0.35em;';
  summary.innerHTML = praca
    ? `${pctB}% ${cityPanelChipIconWrap('cp-buildings', 14)} budynki · ${pctU}% ${cityPanelChipIconWrap('chip-crate', 14)} pula · ${signed(praca.total)} ${cityPanelChipIconWrap('res-work', 14)}`
    : `${pctB}% ${cityPanelChipIconWrap('cp-buildings', 14)} · ${pctU}% ${cityPanelChipIconWrap('chip-crate', 14)} (brak podglądu tury)`;
  card.appendChild(summary);

  const intro = el('div', 'dc-note');
  setNoteHtml(intro,
    'Praca 🔨 to surowiec z pól okolicy (👤 na heksach). Lokalny suwak dzieli przyrost między ' +
    'kolejkę budowy/rekrutacji a pulę imperium. Nadrzędny podział puli na budynki i ulepszenia jest ustawiany osobno.',
  );
  card.appendChild(intro);

  appendDetailSection(card, 'Co widać w panelu');
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, 'Suwak (jak Wyżywienie)', `Etykieta: ${pctB}% 🏛 · ${pctU}% 📦 — jeden pasek przesuwania, bez osobnego paska podglądu.`);
  gridDetailRow(g0, 'Lewo / prawo', 'W lewo → więcej do puli imperium; w prawo → szybsza kolejka budowy. Kroki co 10%.');
  gridDetailRow(g0, 'Dlaczego tu, po lewej', 'Podział pracy karmi produkcję i budowę — garnizon jest w pasku u góry obok nazwy miasta.');

  appendDetailSection(card, 'Aktualny podział');
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, 'Praca', praca ? `${signed(praca.total)} 🔨` : '—');
  gridDetailRow(g1, '→ Budynki', praca ? `${signed(praca.doBudynkow)} (${praca.pctBudynki}%)` : '—');
  gridDetailRow(g1, `→ ${PULA_LBL_PELNA}`, praca ? `${signed(praca.doPuli)} (${praca.pctPuli}%)` : '—');

  appendDetailFormula(card, 'doBudynkow = round(praca × %Budynki)');
  appendDetailFormula(card, 'doPuli = praca − doBudynkow  (nigdy nie gubi reszty)');

  appendDetailSection(card, 'Trade-off (po co ten wybór)');
  const gt = appendDetailGrid(card);
  gridDetailRow(gt, 'Więcej 🏛', 'Szybciej kończysz budynki i rekrutację w kolejce — miasto rośnie „w pionie”.');
  gridDetailRow(gt, 'Więcej 📦', 'Szybciej kumulujesz pulę Pracy imperium — załóż miasto i finansuj nadrzędnie limitowane ulepszenia terenu.');
  gridDetailRow(gt, 'Skrajności', '100% 🏛 = zero wpływu do puli. 100% 📦 = kolejka stoi w miejscu; to lokalny podział przyrostu, nie limit automatu.');
  gridDetailRow(gt, 'Brak pracy', 'Gdy 🔨 = 0, suwak nic nie da — przypisz 👤 w okolicy (prawa kolumna).');

  appendDetailAlgo(card, 'Algorytm (splitPraca + productionProgress)', [
    'Praca netto = suma z obrabianych pól + budynki − strata (korupcja).',
    'doBudynkow idzie do kolejki produkcji (budynki, jednostki) co turę.',
    'doPuli trafia do zapasu Pracy imperium (nie oznacza automatycznie wydatku na ulepszenia pól).',
    'Kolejka pusta: cała Praca miasta (doBudynkow + doPuli) idzie do puli imperium.',
    'Kolejka zajęta: postęp += doBudynkow; gdy postęp ≥ koszt → budynek gotowy; reszta → doPuli.',
    maTargowisko
      ? 'Targowisko odblokowuje ręczną konwersję wybranej części puli Pracy imperium na podatek; to nie jest stały dochód miasta.'
      : 'Bez Targowiska ręczna konwersja puli Pracy imperium na podatek jest niedostępna.',
    'Brak pracy = brak postępu budowy i brak wpływu do puli — przypisz 👤 w okolicy.',
  ]);

  appendDetailAlgo(card, 'Suwak UI', [
    'Kroki co 10%. Zmiana %Budynki automatycznie ustawia resztę na pulę Pracy imperium.',
    'Per miasto — każde miasto może mieć inny podział.',
    'Brak pracy w turze — przypisz 👤 na mapie okolicy. Miasto rywala: tylko podgląd.',
  ]);

  return card;
}

/**
 * P-PRACA-PANEL-IKONY-NIESPOJNE-Q1 (Maciej 2026-08-22, ECHO (a)+(b)): pojęcie „Ulepszenia" miało
 * w tym panelu DWIE różne ikony — `tb-build` (młotek) tutaj i `chip-crate` (skrzynka) w
 * `renderPodzialPracy()` niżej (dodane `bd03ed3e`). Ujednolicone do `chip-crate` we WSZYSTKICH
 * wystąpieniach; ikony zostają (właściciel odrzucił wariant czysto tekstowy).
 * Uwaga przy edycji: „Ulepszenia" = pula Pracy imperium (skrzynka/zapas), a nie akt budowania —
 * młotek `tb-build`/`res-work` jest zarezerwowany dla samego surowca Praca.
 */
function appendPodzialPracyInfo(
  mount: HTMLElement,
  city: City,
  view: CityView | null,
  data: GameData | null,
): void {
  const praca = view ? cityPracaSplit(city, view, data) : null;
  const empire = resolveEmpireSnap(city, activeMap, data);
  const pool = Math.round(empire.pracaPool ?? empire.pracaRate ?? 0);
  const skarb = Math.round(empire.zloto ?? cfg.getTreasury?.(city.ownerId) ?? 0);
  const skarbDelta = view ? Math.round(view.pieniadz) : 0;
  const prod = getProd(city.id);
  const front = frontItem(prod);
  const rq = prod.rekrutacja ?? [];

  const chips = el('div', 'chip-row praca-split-chips');
  chips.innerHTML =
    statChipBrand('res-work', 'Miasto', praca ? signed(praca.total) : '—', resourceTextClass('praca')) +
    statChipBrand('cp-buildings', 'Budynki', praca ? `+${praca.doBudynkow}` : '—', 'gold') +
    statChipBrand('chip-crate', PULA_LBL, praca ? `+${praca.doPuli}` : '—', 'blue');
  mount.appendChild(chips);

  // R-WEB-UI-CITY-EMPTY-QUEUE-WORK-TO-POOL-HINT-Q1: tylko gdy kolejka pusta i Praca faktycznie
  // trafia do puli (wyjatek silnika `pracaImperialPoolGain`); znika po dodaniu pozycji.
  if (praca?.kolejkaPustaDoPuli) {
    const hint = el('div', 'praca-empty-queue-hint muted');
    hint.setAttribute('data-testid', 'praca-empty-queue-hint');
    hint.style.cssText = 'font-size:0.74em;margin:0.2em 0;';
    hint.textContent = KOLEJKA_PUSTA_PRACA_DO_PULI_HINT;
    mount.appendChild(hint);
  }

  const info = el('div', 'praca-split-info');

  const rowTotal = el('div', 'psi-row');
  rowTotal.innerHTML =
    `<span class="psi-lbl">${psiRowLabel('res-work', 'Praca w mieście')}</span>` +
    `<span class="psi-val ${resourceTextClass('praca')}">${praca ? signed(praca.total) + cityPanelChipIconWrap('res-work', 16) : '—'}</span>`;
  info.appendChild(rowTotal);

  const rowBud = el('div', 'psi-row');
  let budVal = praca ? `${signed(praca.doBudynkow)} (${praca.pctBudynki}%)` : '—';
  let budSub = '';
  if (front && praca) {
    const paused = prod.wstrzymana === true;
    const eta = paused ? null : etaTurns(
      front.koszt,
      prod.postep,
      front.kind === 'budynek'
        ? buildingWorkPerTurnForCity(city, praca.doBudynkow)
        : praca.doBudynkow,
    );
    budSub =
      `${front.nazwa}: ${prod.postep}/${front.koszt}${cityPanelChipIconWrap('res-work', 14)}` +
      (paused ? ' · wstrzymana' : eta != null ? ` · ~${eta} ${tury(eta)}` : praca.doBudynkow > 0 ? '' : ' · brak pracy');
  }
  const budLbl = psiRowLabel(
    'cp-buildings',
    'Kolejka budowy',
    front ? undefined : 'Kolejka budowy pusta — wybierz Buduj w lewym railu',
  );
  rowBud.innerHTML =
    `<span class="psi-lbl">${budLbl}</span>` +
    `<span class="psi-val gold">${budVal}${budSub ? `<div class="psi-sub">${budSub}</div>` : ''}</span>`;
  info.appendChild(rowBud);

  const rowPool = el('div', 'psi-row');
  const poolTip = `${PULA_TIP} Zapas całej cywilizacji: ${pool} Pracy.`;
  rowPool.innerHTML =
    `<span class="psi-lbl">${psiRowLabel('chip-crate', PULA_LBL_PELNA, poolTip)}</span>` +
    `<span class="psi-val blue">${praca ? `${signed(praca.doPuli)} (${praca.pctPuli}%)` : '—'}` +
    `<div class="psi-sub">Zapas Pracy na ulepszenia pól: ${pool}${cityPanelChipIconWrap('res-work', 14)} · farma, kamieniołom, projekty mapy</div></span>`;
  info.appendChild(rowPool);

  const rowSkarb = el('div', 'psi-row');
  const rqSub = rq.length > 0 ? `Kolejka rekrutacji: ${rq.length} · opłacone złotem` : '';
  const skarbTip = rq.length > 0
    ? undefined
    : 'Jednostki kupujesz za złoto ze skarbca (zakładka Rekrut.)';
  rowSkarb.innerHTML =
    `<span class="psi-lbl">${psiRowLabel('res-treasury', 'Skarbiec', skarbTip)}</span>` +
    `<span class="psi-val ${resourceTextClass('skarbiec')}">${skarb}${skarbDelta !== 0 ? ` (${signed(skarbDelta)})` : ''}` +
    `${rqSub ? `<div class="psi-sub">${rqSub}</div>` : ''}</span>`;
  info.appendChild(rowSkarb);

  mount.appendChild(info);
}

/**
 * R-PRACA-SUWAKI-DUPLIKAT-I-CAP-MIASTO-Q1 (Wątek F, przeprojektowanie prezentacji — Maciej
 * 2026-08-21): czysto wizualna zmiana, ŻADNEJ zmiany logiki procentów poza tym, co wymusza
 * Wątek C gdzie indziej (ten konkretny suwak, kontrolka #4, MIN=50/MAX=100 na Budynki, JUŻ miał
 * cap 50% na Ulepszenia — nietknięty tu).
 * - Sygnał „Ulepszenia" na samej górze panelu (przed suwakiem), zamiast dopiero w wierszu info.
 * - Budynki po lewej / Ulepszenia po prawej, w dwóch wyraźnie oddzielonych kolumnach (ikona +
 *   etykieta + wartość), zamiast jednego zdania tekstowego powtarzającego to, co mówi ikona.
 * - Nazewnictwo: „Pula Pracy" (myliło z realną, akumulowaną PULA IMPERIUM) → „Ulepszenia",
 *   zgodnie z tym, co Wątek B ustalił już dla suwaka #1/#2 w `empireDetailPanel.ts` — tu ta sama
 *   zmiana zastosowana w kontrolce #4 (nie była dotąd zrobiona, sprawdzone przed zmianą).
 */
function renderPodzialPracy(
  mount: HTMLElement,
  city: City,
  view: CityView | null,
  data: GameData | null,
): void {
  if (!cfg.onPodzialPracyChange) return;
  mount.innerHTML = '';
  appendSectionTitleWithDetails(mount, '<span>Podział pracy</span>', () => buildPracaDetailCard(city, view, data));
  const pctCfg = readPodzialPracy(city, data);
  const praca = view ? cityPracaSplit(city, view, data) : null;
  const pctB = praca?.pctBudynki ?? pctCfg.procentBudynki;
  const pctU = praca?.pctPuli ?? procentPuliImperiumZBudynkow(pctB);
  const player = isMeCity(city.ownerId);
  // R-PRACA-JEDEN-PODZIAL-Q1 pkt 5: suwak NIE jest zablokowany. Ustawia lokalna
  // wartosc; gdy rozni sie od globalnej, „Indywidualne" zapala sie SAMO, a powrot do
  // wartosci globalnej je gasi (logika: `applyCityPodzialPracyChange` w main.ts).
  const podzialTip = `Podział przyrostu Pracy tego miasta: Budynki ${MIN_PODZIAL_PRACY_BUDYNKI_PERCENT}–100%, `
    + `${PULA_LBL_PELNA} 0–${MAX_PROCENT_PULI_IMPERIUM}% — zawsze razem 100%. Kroki co ${HANDEL_PCT_STEP}%. `
    + 'Ustawienie inne niż globalne włącza „Indywidualne” samo; powrót do globalnego je gasi.';

  // Sygnał na samej górze: ile z tegorocznego przyrostu Pracy trafia do Ulepszeń.
  const summary = el('div', 'praca-split-summary');
  summary.innerHTML = `${cityPanelChipIconWrap('chip-crate', 16)} ${PULA_LBL_PELNA} <b>${pctU}%</b>`
    // P-PRACA-PANEL-EMOJI-ZAMIAST-IKON-Q1: ten string jest sklejany wprost do `innerHTML`,
    // z pominięciem `cpInlineIcons()` — literalny 🔨 docierał do gracza jako goły glif.
    // Ikona wstawiana tak samo jak w sąsiednich liniach tej samej funkcji (kolumny
    // Budynki/Ulepszenia niżej), żeby nie wprowadzać trzeciego wzorca.
    + (praca ? ` <span class="muted" style="font-weight:400">(+${praca.doPuli} ${cityPanelChipIconWrap('res-work', 13)}/turę)</span>` : '');
  mount.appendChild(summary);

  const sliderWrap = el('div', 'praca-w4-sliders');

  const cols = el('div', 'praca-split-cols');
  const colBud = el('div', 'praca-split-col left');
  colBud.innerHTML = `<div class="praca-split-col-lbl">${cityPanelChipIconWrap('cp-buildings', 13)} Budynki</div>`
    + `<b>${pctB}%${praca ? ` · +${praca.doBudynkow}` : ''}</b>`;
  const colUle = el('div', 'praca-split-col right');
  colUle.innerHTML = `<div class="praca-split-col-lbl">${cityPanelChipIconWrap('chip-crate', 13)} ${PULA_LBL}</div>`
    + `<b>${pctU}%${praca ? ` · +${praca.doPuli}` : ''}</b>`;
  cols.appendChild(colBud);
  cols.appendChild(colUle);
  sliderWrap.appendChild(cols);

  if (player) {
    const inp = document.createElement('input');
    inp.type = 'range';
    inp.min = String(MIN_PODZIAL_PRACY_BUDYNKI_PERCENT);
    inp.max = String(MAX_PODZIAL_PRACY_BUDYNKI_PERCENT);
    inp.step = String(HANDEL_PCT_STEP);
    inp.value = String(pctB);
    inp.setAttribute('aria-label', 'Podział przyrostu Pracy tego miasta: budynki versus ulepszenia (pula imperium)');
    inp.title = podzialTip;
    inp.addEventListener('input', () => {
      const v = clampPodzialPracyBudynkiPercent(Number(inp.value));
      cfg.onPodzialPracyChange?.(city.id, { procentBudynki: v });
      rerender();
    });
    sliderWrap.appendChild(inp);
  } else {
    const ro = el('div', 'muted');
    ro.style.cssText = 'font-size:0.68em;margin-top:0.06em;';
    ro.textContent = 'Tylko podgląd (miasto rywala).';
    sliderWrap.appendChild(ro);
  }
  if (player && cfg.onPodzialPracyOverrideToggle) {
    appendIndywidualneToggle(
      sliderWrap,
      cfg.getPodzialPracyOverride?.(city.id) === true,
      () => cfg.onPodzialPracyOverrideToggle?.(city.id),
      'indywidualne-row-praca',
    );
  }
  mount.appendChild(sliderWrap);

  appendPodzialPracyInfo(mount, city, view, data);
}

// ---------------------------------------------------------------------------
// Real sections
// ---------------------------------------------------------------------------

function renderBilans(mount: HTMLElement, view: CityView | null): void {
  mount.innerHTML = '';
  mount.appendChild(el('div', 'ptitle', '<span>Bilans plonów</span>'));
  if (!view) { mount.appendChild(el('div', 'muted', 'Brak danych gry')); return; }
  const row = el('div', 'chip-row');
  row.innerHTML = plonyChipRowHtml(view);
  mount.appendChild(row);
}

function renderMagazyn(mount: HTMLElement, city: City, view: CityView | null): void {
  mount.innerHTML = '';
  mount.style.display = '';
  const data = gameData();
  appendSectionTitleWithDetails(mount, '<span>Wyżywienie i wzrost</span>', () => {
    const st = cfg.getEmpireFoodState?.(city.ownerId);
    const tick = cfg.getEmpireFoodTick?.(city.ownerId);
    return view ? buildRacjeWzrostDetailCard(city, view, st, tick, data) : el('div', 'muted', '—');
  });
  if (!view || !data) { mount.appendChild(el('div', 'muted', '—')); return; }

  const rationParams = buildRationParams(data.econParams, cfg.difficulty ?? 'normal');
  // Bug #2 (P-AUTO-WYZYWIENIE-PODWOJNY-BLAD): maxSafe policzony TU, PRZED foodSplit,
  // żeby wiersz Bilans użył tego samego przyciętego poziomu co suwak niżej w tej
  // funkcji (który już wcześniej liczył `Math.min(view.poziomRacji, maxSafe)`).
  // / EN: maxSafe computed HERE, BEFORE foodSplit, so the Balance row uses the same
  // clamped level the slider further down this function already used.
  const maxSafe = cfg.getMaxSafePoziomRacji?.(city.id) ?? WYZYWIENIE_MAX;
  const foodSplit = cityFoodSplit(view, maxSafe);
  const bilansCls = foodSplit.total > 0 ? 'green' : foodSplit.total < 0 ? 'red' : 'gold';
  const bilansDisplayLevel = Math.min(view.poziomRacji, maxSafe);
  // P-WZROSTPROCENT-SUROWY-POZIOM: `bd`/WZROST% przycięte do TEGO SAMEGO maxSafe co Bilans
  // wyżej (e4155972) — wcześniej ten wiersz liczył z surowego, nieprzyciętego poziomu.
  // / EN: `bd`/WZROST% clamped to the SAME maxSafe as the Balance above (e4155972) --
  // previously this row was computed from the raw, unclamped level.
  const bd = clampedGrowthBreakdown(view, maxSafe);
  const wzrostProcentUi = bd.total;
  const atPopCap = view.atPopCap;
  const tick = cfg.getEmpireFoodTick?.(city.ownerId);
  const cityRow = tick?.perCityRows?.find(r => r.cityId === city.id);
  const fed = resolveCityFedForUi(city.id, foodSplit.total, tick);
  const growthPctUi = effectiveGrowthPctForUi(wzrostProcentUi, fed);
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const osobRazem = cityLudnoscAbsolutna(city.population, epoch);
  const osobNaObywatela = cityLudnoscAbsolutna(1, epoch);
  const growthUi = buildGrowthProgressUi(city.population, view, epoch, fed, atPopCap, growthPctUi);

  const popHero = el('div', 'food-pop-hero');
  popHero.innerHTML =
    `<div class="pop-slots">${cityPanelChipIcon('res-population', 14)} Ludność ${city.population}</div>` +
    `<div class="pop-abs">≈ ${formatManpowerCompact(osobRazem)} osób` +
    ` (1 obywatel = ${formatManpowerCompact(osobNaObywatela)})</div>`;
  mount.appendChild(popHero);

  const chips: TabIndicatorChip[] = [
    {
      icon: loafIconHtml('civ-v-loaf-chip'),
      label: 'Produkcja',
      value: `${signed(foodSplit.produkcja)}/t`,
      cls: foodSplit.produkcja > 0 ? 'green' : foodSplit.produkcja < 0 ? 'red' : 'muted',
      title: 'Uprawa i hodowla w tym mieście (brutto)',
    },
    {
      icon: loafIconHtml('civ-v-loaf-chip'),
      label: 'Racje',
      value: `−${foodSplit.racje}/t`,
      cls: 'red',
      title: `Koszt wyżywienia przy poziomie ${formatWyzwienieLabel(bilansDisplayLevel)}`,
    },
    {
      icon: loafIconHtml('civ-v-loaf-chip'),
      label: 'Bilans',
      value: `${signed(foodSplit.total)}/t`,
      cls: bilansCls,
      title: foodSplit.clamped
        ? `Produkcja − racje = bilans lokalny · już uwzględnia auto-korektę do limitu Spichlerza (Wyżywienie ${formatWyzwienieLabel(bilansDisplayLevel)} zamiast ustawionego ${formatWyzwienieLabel(view.poziomRacji)})`
        : 'Produkcja − racje = bilans lokalny',
    },
    {
      icon: cityPanelChipIcon('chip-map', 14),
      label: 'WZROST%',
      // P-ETYKIETA-WZROST-SEPARATOR-ROZJAZD: przecinek polski, zgodnie z plakietką mapy
      // (formatCityGrowthPercentLabel w cityMapStatChip.ts) — ta sama liczba źródłowo
      // (view.wzrostProcent), więc oba miejsca UI mają pokazywać ten sam separator.
      // P-WZROSTPROCENT-SUROWY-POZIOM: `wzrostProcentUi` (przycięty do maxSafe) zamiast
      // surowego view.wzrostProcent -- plakietka mapy (cityGrowthLive) czyta TEN SAM
      // maxSafe z cache (cfg.getCachedMaxSafePoziomRacji), zapisany tu przy tym liczeniu
      // (P-WZROSTPROCENT-PLAKIETKA-ROZJAZD) -- poza świeżością cache oba miejsca się zgadzają.
      // / EN: P-ETYKIETA-WZROST-SEPARATOR-ROZJAZD: Polish comma separator, matching the map
      // badge (formatCityGrowthPercentLabel in cityMapStatChip.ts) -- same source number
      // (view.wzrostProcent), so both UI spots must show the same separator.
      // P-WZROSTPROCENT-SUROWY-POZIOM: `wzrostProcentUi` (clamped to maxSafe) instead of the
      // raw view.wzrostProcent -- the map badge (cityGrowthLive) reads the SAME maxSafe from
      // the cache (cfg.getCachedMaxSafePoziomRacji), written here at this very computation
      // (P-WZROSTPROCENT-PLAKIETKA-ROZJAZD) -- outside of cache freshness both spots agree.
      value: fed ? `${formatLiczbaPl(wzrostProcentUi)}%` : '—',
      cls: fed && wzrostProcentUi > 0 ? 'gold' : fed ? 'muted' : 'red',
      title: fed
        ? 'Łączny procent wzrostu ludności w tej turze'
        : 'Brak wzrostu — miasto nie jest w pełni nakarmione ze Spichlerza',
    },
  ];
  if (!fed) {
    chips.push({
      icon: cityPanelChipIcon('chip-warning', 14),
      label: 'Głód',
      value: 'brak dopłaty',
      cls: 'red',
      title: 'Miasto na minusie bez pokrycia z magazynu centralnego — brak wzrostu',
    });
  }
  if (atPopCap) {
    chips.push({
      icon: cityPanelChipIcon('cp-buildings', 14),
      label: 'Limit',
      value: `max ${view.popCapAktualny}`,
      cls: 'red',
      title: view.maAkwedukt
        ? `Cap ${view.popCapAktualny} z Akweduktem`
        : `Bez Akweduktu max ${view.popCapBezAkweduktu}`,
    });
  } else if (view.maAkwedukt) {
    chips.push({
      icon: cityPanelChipIcon('cp-buildings', 14),
      label: 'Akwedukt',
      value: `cap ${view.popCapZAkweduktem}`,
      cls: 'green',
    });
  }
  appendTabIndicators(mount, chips);

  const bilans = el('div', 'food-bilans-row');
  bilans.innerHTML =
    `<span>Produkcja <span class="pos">${signed(foodSplit.produkcja)}</span> − racje <span class="neg">−${foodSplit.racje}</span></span>` +
    `<span class="${bilansCls}">= ${signed(foodSplit.total)} 🍞/t</span>`;
  // Bug #2 (P-AUTO-WYZYWIENIE-PODWOJNY-BLAD): gdy Bilans już liczy z przyciętego
  // poziomu (auto-korekta na koniec tury), zasygnalizuj to w tooltipie -- analogicznie
  // do istniejącej podpowiedzi przy suwaku niżej ("poziom zostanie obniżony...").
  // / EN: when the Balance already uses the clamped level (end-of-turn
  // auto-correction), signal it in the tooltip -- analogous to the existing hint
  // next to the slider below ("level will be lowered...").
  if (foodSplit.clamped) {
    bilans.title = `Bilans uwzględnia auto-korektę Spichlerza: liczony przy Wyżywieniu ${formatWyzwienieLabel(bilansDisplayLevel)} (ustawione ${formatWyzwienieLabel(view.poziomRacji)} zostanie obniżone na koniec tury)`;
  }
  mount.appendChild(bilans);

  const player = isMeCity(city.ownerId);
  const rationEditable = player && !!cfg.onCityRationChange;
  // maxSafe już policzony wyżej (przed foodSplit) -- nie duplikuj wywołania.
  // / EN: maxSafe already computed above (before foodSplit) -- do not duplicate the call.
  const maxSlider = maxSafe / WYZYWIENIE_STEP;
  const sliderWrap = el('div', 'wyzwienie-w4-sliders');
  const sliderRow = el('div', 'slider-row');
  const sliderLabel = el('label');
  const displayLevel = Math.min(view.poziomRacji, maxSafe);
  const growPct = rationGrowthPercent(displayLevel, rationParams);
  const growTxt = growPct > 0 ? `+${growPct}` : String(growPct);
  sliderLabel.innerHTML =
    `<span>${loafIconHtml('civ-v-loaf-chip')} Wyżywienie</span>` +
    `<span>${formatWyzwienieLabel(displayLevel)} · ${growTxt}%</span>`;
  sliderRow.appendChild(sliderLabel);
  const inp = document.createElement('input');
  inp.type = 'range';
  inp.min = String(WYZYWIENIE_MIN / WYZYWIENIE_STEP);
  inp.max = String(maxSlider);
  inp.step = '1';
  inp.value = String(displayLevel / WYZYWIENIE_STEP);
  inp.disabled = !rationEditable;
  inp.title = maxSafe < WYZYWIENIE_MAX
    ? `Wyżywienie — limit Spichlerza: max ${formatWyzwienieLabel(maxSafe)}`
    : 'Wyżywienie — koszt żywności na mieszkańca i tempo wzrostu ludności';
  if (rationEditable) {
    inp.addEventListener('input', () => {
      const rawLevel = Number(inp.value) * WYZYWIENIE_STEP;
      const level = Math.min(rawLevel, maxSafe);
      if (level < rawLevel) {
        inp.value = String(level / WYZYWIENIE_STEP);
      }
      if (level === view.poziomRacji) return;
      cfg.onCityRationChange?.(city.id, level);
      rerender();
    });
  }
  sliderRow.appendChild(inp);
  sliderWrap.appendChild(sliderRow);
  if (rationEditable && cfg.onCityAutoWyzywienieChange) {
    const autoRow = el('div', 'slider-row auto-wyzywienie-row');
    const autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.className = 'hbtn auto-wyzywienie-btn';
    autoBtn.textContent = 'Auto Wyżywienie';
    const autoWyzywienieOn = city.autoWyzywienie === true;
    // R-AUTOWYZYWIENIE-STAN-PRZYCISKU-Q1-B — patrz appendIndywidualneToggle: ta sama
    // para klas dla obu polowek przelacznika wyzywienia, zeby „auto" i „indywidualne"
    // dalo sie odczytac z jednego spojrzenia. Zmiana WYLACZNIE prezentacyjna.
    autoBtn.classList.add(autoWyzywienieOn ? 'active' : 'off');
    autoBtn.dataset.stan = autoWyzywienieOn ? 'wl' : 'wyl';
    autoBtn.setAttribute('aria-pressed', String(autoWyzywienieOn));
    // Bug #1 (P-AUTO-WYZYWIENIE-PODWOJNY-BLAD) JEST naprawiony (runda 1, applyLiveSafeRationForCity):
    // obniżenie działa NA ŻYWO, w trakcie tury, przy każdej zmianie wpływającej na produkcję
    // żywności -- nie tylko na koniec tury. Podniesienie (autoRaiseRationsForGrowth) nadal
    // działa WYŁĄCZNIE na koniec tury -- silnik nigdy nie podnosi racji w trakcie tury. Tooltip
    // musi odróżniać te dwa kierunki, żeby nie sugerować, że obniżenie czeka do końca tury.
    // N2 (runda 4): fraza „WYŁ: ... bez auto-obniżenia przy deficycie" była NIEPRAWDZIWA --
    // clamp na koniec tury (Q3=A, main.ts triggerPlayerEndTurn) obniża poziom racji dla
    // WSZYSTKICH miast gracza NIEZALEŻNIE od tej flagi (to siatka bezpieczeństwa silnika, nie
    // funkcja Auto Wyżywienia). Różnica jest wyłącznie w tym, CZY obniżenie dzieje się też
    // W TRAKCIE tury (tylko przy Auto WŁ) czy TYLKO na końcu (zawsze, niezależnie od flagi).
    // / EN: Bug #1 IS fixed (round 1, applyLiveSafeRationForCity): lowering happens LIVE, during
    // the turn, on every change affecting food production -- not only at end of turn. Raising
    // (autoRaiseRationsForGrowth) still happens ONLY at end of turn -- the engine never raises
    // rations mid-turn. The tooltip must distinguish these two directions.
    // N2 (round 4): the phrase "WYŁ: ... bez auto-obniżenia przy deficycie" was UNTRUE -- the
    // end-of-turn clamp (Q3=A, main.ts triggerPlayerEndTurn) lowers the ration level for ALL
    // player cities REGARDLESS of this flag (it's an engine backstop, not an Auto Wyżywienie
    // feature). The only real difference is whether lowering also happens DURING the turn
    // (only when Auto is ON) or ONLY at the end (always, flag or not).
    autoBtn.title =
      'WŁ: obniża Wyżywienie NA ŻYWO w trakcie tury (przy spadku produkcji żywności), a podnosi na koniec tury (Spichlerz ≥ 0). ' +
      'WYŁ: w trakcie tury tylko ręczny suwak (bez auto-obniżania/podnoszenia na żywo) — ale na koniec KAŻDEJ tury silnik i tak przytnie poziom do bezpiecznego, niezależnie od tej flagi (siatka bezpieczeństwa, nie funkcja Auto Wyżywienia).' +
      (autoWyzywienieOn ? '' : ' Auto WYŁ — bez auto-obniżania/podnoszenia NA ŻYWO w trakcie tury; backstop końca tury działa zawsze.');
    autoRow.appendChild(autoBtn);
    autoBtn.addEventListener('click', () => {
      cfg.onCityAutoWyzywienieChange?.(city.id, !city.autoWyzywienie);
      rerender();
    });
    sliderWrap.appendChild(autoRow);
  }
  // R-USTAWIENIA-GLOBALNE-LOKALNE (grupa "Żywność", Maciej 2026-08-10): niezależny od
  // Auto Wyżywienie -- Indywidualne odpina poziom Racji od globalnego suwaka imperium
  // (panel cywilizacji na mapie świata), Auto Wyżywienie dalej auto-dostraja WEWNĄTRZ
  // tego, co ten przycisk aktualnie kontroluje (lokalne albo globalne).
  if (rationEditable && cfg.onPoziomRacjiOverrideToggle) {
    appendIndywidualneToggle(
      sliderWrap,
      cfg.getPoziomRacjiOverride?.(city.id) === true,
      () => cfg.onPoziomRacjiOverrideToggle?.(city.id),
      'indywidualne-row-zywnosc',
    );
  }
  const hint = el('div', 'wyzwienie-w4-hint');
  hint.textContent = wyzwienieSummaryLabel(displayLevel, rationParams, view.ownerEra);
  if (maxSafe < WYZYWIENIE_MAX && rationEditable) {
    hint.textContent += ` · Limit Spichlerza: ${formatWyzwienieLabel(maxSafe)}`;
  }
  if (view.poziomRacji > maxSafe) {
    hint.textContent += ' · poziom zostanie obniżony do limitu na koniec tury';
  }
  sliderWrap.appendChild(hint);
  mount.appendChild(sliderWrap);
  if (!rationEditable && player) {
    const ro = el('div', 'muted');
    ro.style.cssText = 'font-size:0.62em;text-align:center;';
    ro.textContent = 'Suwak Wyżywienie — po wpieciu silnika.';
    mount.appendChild(ro);
  }

  const growBlock = el('div', 'growth-bd-block');
  growBlock.innerHTML =
    `<div class="growth-bd-hd">WZROST ludności</div>` +
    `<div class="growth-bd-total">Łącznie ${fed ? wzrostProcentUi : 0}%${fed ? '' : ' <span class="muted">(brak — głód)</span>'}</div>` +
    growthPaceRowHtml(bd.paceMultiplier ?? 1, bd.paceDelta ?? 0) +
    growthBreakdownRow('Wyżywienie', bd.racje, true) +
    growthBreakdownRow('Małe miasto', bd.maleMiasto) +
    growthBreakdownRow('Spichlerz', bd.spichlerz) +
    growthBreakdownRow('Zdrowie', bd.zdrowie) +
    growthBreakdownRow('Szczęście', bd.szczescie) +
    growthBreakdownRow('Cywilizacja', bd.cywilizacja) +
    growthBreakdownRow(trudnoscRowLabel(city), bd.trudnoscGracza) +
    growthBreakdownRow('Zaopatrzenie obywateli', bd.zaopatrzenie) +
    `<div class="growth-progress-block">${growthUi.progressHtml}${growthUi.etaHtml}</div>`;
  mount.appendChild(growBlock);
  const progressBlock = growBlock.querySelector('.growth-progress-block') as HTMLElement | null;
  if (progressBlock) {
    attachHoverDetail(
      progressBlock,
      () => buildGrowthProgressTooltipCard(city.population, view, epoch, fed, atPopCap, growthPctUi),
      220,
      'left',
    );
  }
}

function buildRacjeWzrostDetailCard(
  city: City,
  view: CityView,
  st: EmpireFoodState | null | undefined,
  tick: EmpireFoodTick | null | undefined,
  data: GameData | null,
): HTMLDivElement {
  const rationParams = data ? buildRationParams(data.econParams, cfg.difficulty ?? 'normal') : null;
  const maxSafe = cfg.getMaxSafePoziomRacji?.(city.id) ?? WYZYWIENIE_MAX;
  const foodSplit = cityFoodSplit(view, maxSafe);
  const bilansDisplayLevel = Math.min(view.poziomRacji, maxSafe);
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const tickRow = tick?.perCityRows?.find(r => r.cityId === city.id);
  const fed = resolveCityFedForUi(city.id, foodSplit.total, tick);
  // P-WZROSTPROCENT-SUROWY-POZIOM: przycięte do maxSafe (spójne z Bilansem wyżej).
  // / EN: clamped to maxSafe (consistent with the Balance row above).
  const bd = clampedGrowthBreakdown(view, maxSafe);
  const growthPctUi = effectiveGrowthPctForUi(bd.total, fed);
  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>Wyżywienie i wzrost — szczegóły</span>'));
  const intro = el('div', 'dc-note');
  setNoteHtml(intro,
    'Lokalnie: produkcja żywności minus koszt racji = bilans miasta. Nadwyżka trafia do magazynu centralnego, niedobór jest pokrywany stamtąd.',
  );
  card.appendChild(intro);

  appendDetailSection(card, 'Ludność miasta');
  const g0 = appendDetailGrid(card);
  const osobRazem = cityLudnoscAbsolutna(city.population, epoch);
  gridDetailRow(g0, 'Obywatele (sloty)', String(city.population));
  gridDetailRow(g0, 'Ludność absolutna', `≈ ${formatManpowerCompact(osobRazem)} osób`);
  gridDetailRow(g0, 'Skala epoki', `1 obywatel = ${formatManpowerCompact(cityLudnoscAbsolutna(1, epoch))}`);

  appendDetailSection(card, 'Bilans lokalny (to miasto)');
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, 'Produkcja brutto', `${signed(foodSplit.produkcja)} 🍞/t`);
  gridDetailRow(g1, 'Koszt wyżywienia', `−${foodSplit.racje} 🍞/t (Wyżywienie ${formatWyzwienieLabel(bilansDisplayLevel)})`);
  gridDetailRow(g1, 'Bilans', `${signed(foodSplit.total)} 🍞/t`);
  if (foodSplit.clamped) {
    gridDetailRow(g1, 'Auto-korekta', `ustawione Wyżywienie ${formatWyzwienieLabel(view.poziomRacji)} przekracza limit Spichlerza — Bilans liczony przy ${formatWyzwienieLabel(bilansDisplayLevel)}, poziom zostanie obniżony na koniec tury`);
  }
  if (rationParams) {
    gridDetailRow(g1, 'Wyżywienie', wyzwienieSummaryLabel(view.poziomRacji, rationParams, view.ownerEra));
  }

  appendDetailSection(card, 'WZROST% — składniki');
  const g2 = appendDetailGrid(card);
  gridDetailRow(g2, 'Wyżywienie', `${signed(bd.racje)}%`);
  gridDetailRow(g2, 'Małe miasto', `${signed(bd.maleMiasto)}%`);
  gridDetailRow(g2, 'Spichlerz', `${signed(bd.spichlerz)}%`);
  gridDetailRow(g2, 'Zdrowie', `${signed(bd.zdrowie)}%`);
  gridDetailRow(g2, 'Szczęście', `${signed(bd.szczescie)}%`);
  gridDetailRow(g2, 'Cywilizacja', `${signed(bd.cywilizacja)}%`);
  gridDetailRow(g2, trudnoscRowLabel(city), `${signed(bd.trudnoscGracza)}%`);
  // R-ZUZYCIE-SUROWCOW-OBYWATELE (Maciej 2026-08-10): 7. składnik WZROST% — kara za surowce
  // budowlane obywateli brakujące w magazynie centralnym (-1%/surowiec, ECHO Q3=A). Musi być
  // wypisany tu, inaczej „Łącznie” niżej zsumowałaby coś, czego karta nie pokazuje.
  gridDetailRow(g2, 'Zaopatrzenie obywateli', `${signed(bd.zaopatrzenie)}%`);
  // P-ETYKIETA-KARTA-4750-MIESZANE-SEPARATORY: składniki nad tym wierszem (racje, małe miasto,
  // spichlerz, zdrowie, szczęście, cywilizacja, zaopatrzenie obywateli) idą przez signed()
  // (przecinek polski) -- suma musi iść tym samym formaterem, inaczej jedna karta miesza
  // separatory (przecinek vs kropka).
  gridDetailRow(g2, 'Łącznie', fed ? `${signed(bd.total)}%` : '— (głód)');
  gridDetailRow(g2, 'Postęp do +1 obywatela', `${fmtDecPl(view.wzrostUlamkowy)} / 1`);
  const gainSlots = growthGainPerTurnSlots(city.population, growthPctUi, fed, view.atPopCap);
  const turns = turnsUntilNextCitizen(view.wzrostUlamkowy, gainSlots);
  gridDetailRow(
    g2,
    'Kolejny obywatel',
    view.atPopCap ? 'limit ludności'
      : !fed ? 'brak — głód'
        : turns === 0 ? 'w tej turze'
          : turns != null ? `za ≈ ${turns} ${pluralTur(turns)}`
            : '—',
  );

  appendDetailFormula(card, 'bilans = produkcja_brutto − (ludność × koszt_racji)');
  appendDetailFormula(card, 'wzrost = ludność × WZROST% / 100 — ułamek <1 zostaje w buforze na kolejną turę');

  if (view.maSpichlerz || view.maAkwedukt) {
    appendDetailSection(card, 'Budynki wpływające na wzrost');
    const gB = appendDetailGrid(card);
    if (view.maSpichlerz) {
      gridDetailRow(gB, 'Spichlerz', `+${bd.spichlerz}% WZROST · limit ludności ${view.popCapSpichlerz} bez Akweduktu · niższy koszt racji (Ceramika −25%, pełny II −50%)`);
    }
    if (view.maAkwedukt) {
      gridDetailRow(gB, 'Akwedukt', `Limit ludności ${view.popCapZAkweduktem} (bez niego max ${view.popCapBezAkweduktu})`);
    }
  }

  if (tick) {
    appendDetailSection(card, 'Magazyn centralny (ostatnia tura)');
    const g3 = appendDetailGrid(card);
    gridDetailRow(g3, 'Uprawa i hodowla', `+${Math.round(tick.uprawaHodowla)} 🍞`);
    gridDetailRow(g3, 'Wyżywienie ludności', `−${Math.round(tick.wyzwienieLudnosci)} 🍞`);
    gridDetailRow(g3, 'Pomoc miastom', `−${Math.round(tick.pomocMiastom)} 🍞`);
    gridDetailRow(g3, 'Wojsko', `−${Math.round(tick.wojsko)} 🍞`);
    gridDetailRow(g3, 'W magazynie', `${Math.round(st?.zapasyPanstwa ?? tick.zapasyPo)} / ${Math.round(tick.maxCap)} 🍞`);
  }

  appendDetailAlgo(card, 'Gdzie zarządzać', [
    'Suwak Wyżywienie (0–6) — koszt żywności i tempo wzrostu tego miasta.',
    'Magazyn centralny — panel imperium (Spichlerz stolicy).',
    'Pola 🌾 w okolicy — podnoszą produkcję brutto.',
  ]);
  return card;
}

/** Karta szczegółów 🍞 z górnego paska — co znaczą liczby i skąd się biorą. */
function buildTopBarZywnoscDetailCard(
  city: City,
  view: CityView,
  empire: EmpireHudSnap,
  data: GameData | null,
): HTMLDivElement {
  const tick = cfg.getEmpireFoodTick?.(city.ownerId);
  const st = cfg.getEmpireFoodState?.(city.ownerId);
  const maxSafe = cfg.getMaxSafePoziomRacji?.(city.id) ?? WYZYWIENIE_MAX;
  const foodSplit = cityFoodSplit(view, maxSafe);
  const bilansDisplayLevel = Math.min(view.poziomRacji, maxSafe);
  const rationParams = data ? buildRationParams(data.econParams, cfg.difficulty ?? 'normal') : null;
  // P-WZROSTPROCENT-SUROWY-POZIOM: przycięte do maxSafe (spójne z Bilansem powyżej).
  // / EN: clamped to maxSafe (consistent with the Balance row above).
  const bd = clampedGrowthBreakdown(view, maxSafe);

  const card = el('div', 'detail-card');
  const head = el('div', 'dc-h');
  head.innerHTML = `<span>${loafIconHtml('civ-v-loaf-chip')} Żywność — co to znaczy</span>`;
  card.appendChild(head);

  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    'Bilans lokalny tego miasta: produkcja żywności minus koszt racji. Nadwyżka idzie do magazynu centralnego.';
  card.appendChild(intro);

  appendDetailSection(card, 'Co widzisz na pasku miasta');
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, 'Zielony dopisek', `${signed(foodSplit.total)} — bilans lokalny (produkcja − racje)`);
  gridDetailRow(g0, 'WZROST%', `${bd.total}% — tempo wzrostu ludności`);

  appendDetailSection(card, 'Skąd bierze się żywność (to miasto)');
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, 'Produkcja brutto', `${signed(foodSplit.produkcja)} 🍞/t`);
  gridDetailRow(g1, 'Koszt wyżywienia', `−${foodSplit.racje} 🍞/t (Wyżywienie ${formatWyzwienieLabel(bilansDisplayLevel)})`);
  gridDetailRow(g1, 'Bilans lokalny', `${signed(foodSplit.total)} 🍞/t`);
  if (foodSplit.clamped) {
    gridDetailRow(g1, 'Auto-korekta', `ustawione Wyżywienie ${formatWyzwienieLabel(view.poziomRacji)} przekracza limit Spichlerza — Bilans liczony przy ${formatWyzwienieLabel(bilansDisplayLevel)}, poziom zostanie obniżony na koniec tury`);
  }
  if (rationParams) {
    gridDetailRow(g1, 'Wyżywienie aktywne', wyzwienieSummaryLabel(view.poziomRacji, rationParams, view.ownerEra));
  }

  appendDetailSection(card, 'WZROST ludności');
  const g2 = appendDetailGrid(card);
  gridDetailRow(g2, 'Łącznie', `${signed(bd.total)}%`);
  gridDetailRow(g2, 'Ułamek', view.wzrostUlamkowy.toFixed(2));
  gridDetailRow(g2, 'Składniki', `racje ${signed(bd.racje)}% · małe miasto ${signed(bd.maleMiasto)}% · Spichlerz ${signed(bd.spichlerz)}%`);

  if (tick) {
    appendDetailSection(card, 'Magazyn centralny (ostatnia tura)');
    const g3 = appendDetailGrid(card);
    gridDetailRow(g3, 'W magazynie', `${Math.round(st?.zapasyPanstwa ?? tick.zapasyPo)} / ${Math.round(tick.maxCap)} 🍞`);
    gridDetailRow(g3, 'Pomoc miastom', `−${Math.round(tick.pomocMiastom)} 🍞`);
    gridDetailRow(g3, 'Wojsko', `−${Math.round(tick.wojsko)} 🍞`);
  }

  appendDetailFormula(card, 'bilans = produkcja_brutto − koszt_racji');
  appendDetailFormula(card, 'wzrost = ludność × WZROST% / 100');

  appendDetailAlgo(card, 'Gdzie zarządzać', [
    'Prawa kolumna → Wyżywienie i wzrost: suwak Wyżywienie 0–6.',
    'Mapa okolicy → przypisz 👤 na pola żywnościowe (🌾).',
    'Magazyn centralny → panel imperium (Spichlerz stolicy).',
  ]);

  return card;
}

function buildTopBarRekruciDetailCard(
  city: City,
  mp: CityManpowerSnapshot,
): HTMLDivElement {
  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>⚔ Rekruci (pobór wojskowy)</span>'));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    'Pula rekrutów tego miasta (składnik sumy imperium). Werb jednostki zużywa rekrutów ' +
    'z puli całej cywilizacji — ludność miasta nie spada. ' +
    'Zwiadowca — 0 kosztu Manpower. Co turę pula rośnie (regen), chyba że miasto jest oblężone.';
  card.appendChild(intro);

  appendDetailSection(card, 'Stan puli');
  const g = appendDetailGrid(card);
  gridDetailRow(g, 'Bieżąca pula', formatManpowerCompact(mp.manpowerBiezacy));
  gridDetailRow(g, 'Maksimum', formatManpowerCompact(mp.manpowerMax));
  if (mp.empireAvailable !== undefined && mp.empireOccupiedLiving !== undefined
    && mp.empireReservedOrders !== undefined && mp.empireMaximum !== undefined) {
    gridDetailRow(g, 'Dostępne imperium', formatManpowerCompact(mp.empireAvailable));
    gridDetailRow(g, 'Zajęte przez jednostki', formatManpowerCompact(mp.empireOccupiedLiving));
    gridDetailRow(g, 'Zarezerwowane w kolejce', formatManpowerCompact(mp.empireReservedOrders));
    gridDetailRow(g, 'Maksimum imperium', formatManpowerCompact(mp.empireMaximum));
    if ((mp.empireOverLimit ?? 0) > 0) {
      gridDetailRow(g, 'Ponad limitem', formatManpowerCompact(mp.empireOverLimit ?? 0));
    }
  }
  gridDetailRow(g, 'Odnowa', `+${formatManpowerCompact(mp.regenPerTurn)}`);
  gridDetailRow(g, 'Koszt 1 jednostki', formatManpowerCompact(mp.kosztJednostki));
  gridDetailRow(g, 'Werb przy pełnej puli', String(mp.werbMaxPrzyPelnejPuli));
  gridDetailRow(g, 'Ludność abs.', formatManpowerCompact(mp.ludnoscAbsolutna));
  gridDetailRow(g, 'Obywatele', `${mp.ludki} · epoka ${mp.epoka}`);

  appendDetailAlgo(card, 'Skąd bierze się pula', [
    'Max ≈ 10% ludności absolutnej miasta (tabela epok).',
    'Regen = % max (parametr balansu, patrz "Odnowa" wyżej) × modyfikator regeneracji z macierzy cywilizacji.',
    'Oblężenie blokuje odnowę do czasu zdjęcia oblężenia.',
  ]);
  return card;
}

function buildTopBarLudnoscDetailCard(
  city: City,
  view: CityView | null,
  data: GameData | null,
  map: GameMap | null,
): HTMLDivElement {
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const health = data && map
    ? resolveCityHealth(city, map, data)
    : null;
  const osobRazem = cityLudnoscAbsolutna(city.population, epoch);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>👥 Ludność — co to znaczy</span>'));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    'Liczba przy nazwie miasta to wyłącznie mieszkańcy tego grodu — nie całego państwa. ' +
    'Wpływa na koszt racji, limit pól do pracy (👤) i koszty utrzymania.';
  card.appendChild(intro);

  // P-WZROSTPROCENT-SUROWY-POZIOM: maxSafe/bd policzone TU (przed g0), żeby wiersz
  // WZROST% na pasku i w sekcji „Wzrost ludności" niżej używały tego samego przyciętego
  // poziomu co Bilans w innych kartach.
  // / EN: maxSafe/bd computed HERE (before g0), so the WZROST% row on the bar and in the
  // "Population growth" section below use the same clamped level as the Balance elsewhere.
  const maxSafe = view ? cfg.getMaxSafePoziomRacji?.(city.id) ?? WYZYWIENIE_MAX : WYZYWIENIE_MAX;
  const bd = view ? clampedGrowthBreakdown(view, maxSafe) : null;

  appendDetailSection(card, 'Co widzisz na pasku');
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, 'Duża liczba 👥', `${city.population} — obywatele (sloty) tego miasta`);
  gridDetailRow(g0, 'Ludność absolutna', `≈ ${formatManpowerCompact(osobRazem)} osób`);
  gridDetailRow(g0, 'Epoka', String(epoch));
  gridDetailRow(g0, 'WZROST%', bd ? `${bd.total}%` : '—');

  if (view && bd) {
    const foodSplit = cityFoodSplit(view, maxSafe);
    const tick = cfg.getEmpireFoodTick?.(city.ownerId);
    const tickRow = tick?.perCityRows?.find(r => r.cityId === city.id);
    const fed = resolveCityFedForUi(city.id, foodSplit.total, tick);
    const growthPctUi = effectiveGrowthPctForUi(bd.total, fed);
    const gainSlots = growthGainPerTurnSlots(city.population, growthPctUi, fed, view.atPopCap);
    const turns = turnsUntilNextCitizen(view.wzrostUlamkowy, gainSlots);
    appendDetailSection(card, 'Wzrost ludności');
    const g1 = appendDetailGrid(card);
    gridDetailRow(g1, 'Wyżywienie', formatWyzwienieLabel(view.poziomRacji));
    gridDetailRow(g1, 'WZROST%', fed ? `${bd.total}%` : '— (głód)');
    gridDetailRow(g1, 'Postęp do +1', `${fmtDecPl(view.wzrostUlamkowy)} / 1 obywatela`);
    gridDetailRow(
      g1,
      'Kolejny obywatel',
      view.atPopCap ? 'limit ludności'
        : !fed ? 'brak — głód'
          : turns === 0 ? 'w tej turze'
            : turns != null ? `za ≈ ${turns} ${pluralTur(turns)}`
              : '—',
    );
    // C-039 / P-WZROSTPROCENT-SUROWY-POZIOM: przycięty bilans (foodSplit.total, jak WZROST%
    // wyżej w tej samej karcie), nie surowy view.bilansLokalny — inaczej ten sam widok mieszał
    // przycięty WZROST% z surowym Bilansem żywności obok.
    // / EN: clamped balance (foodSplit.total, same as WZROST% above in this card), not the raw
    // view.bilansLokalny — otherwise this view mixed a clamped WZROST% with a raw food balance.
    gridDetailRow(g1, 'Bilans żywności', `${signed(foodSplit.total)} 🍞/t`);
    if (view.atPopCap) {
      gridDetailRow(g1, 'Limit', `max ${view.popCapAktualny} mieszkańców`);
    }
  }

  if (health) {
    appendDetailSection(card, 'Zdrowie (wpływ na wzrost)');
    const gh = appendDetailGrid(card);
    gridDetailRow(gh, 'Zdrowie łącznie', `${health.total >= 0 ? '+' : ''}${health.total}`);
    for (const l of health.lines.slice(0, 6)) {
      gridDetailRow(gh, l.label, `${l.value >= 0 ? '+' : ''}${l.value}`);
    }
  }

  appendDetailFormula(card, 'wzrost = ludność × WZROST% / 100 — ułamek <1 zostaje w buforze');
  appendDetailAlgo(card, 'Gdzie zarządzać', [
    'Prawa kolumna → Wyżywienie i wzrost: suwak Wyżywienie 0–6.',
    'Mapa okolicy → max 👤 obok centrum = populacja (kto pracuje pola).',
  ]);
  return card;
}

function buildTopBarPracaDetailCard(
  city: City,
  view: CityView,
  empire: EmpireHudSnap,
  map: GameMap | null,
  data: GameData | null,
): HTMLDivElement {
  const pracaSplit = cityPracaSplit(city, view, data);
  const pctCfg = readPodzialPracy(city, data);
  const pctB = pracaSplit.pctBudynki;
  const pctU = pracaSplit.pctPuli;
  const pool = Math.round(empire.pracaPool ?? empire.pracaRate ?? 0);
  let empireSum = 0;
  if (map && data) {
    for (const c of (cfg.getCities?.() ?? []).filter(x => x.ownerId === city.ownerId)) {
      const v = computeView(c, map, data);
      if (v) empireSum += v.praca;
    }
  }

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>🔨 Praca — co to znaczy</span>'));
  const intro = el('div', 'dc-note');
  // P-PRACA-PANEL-EMOJI-ZAMIAST-IKON-Q1: było `.textContent =`, które z definicji NIE renderuje
  // HTML — nawet zmapowany 👤 lądował u gracza jako goły glif. `setNoteHtml` to ten sam helper
  // (`fontStyle:'normal'` + `innerHTML = cpInlineIcons(...)`), którym intro karty „Podział pracy"
  // już jest ustawiane w `buildPracaDetailCard`.
  setNoteHtml(intro,
    'Praca to surowiec z pól okolicy (👤). Duża liczba to pula imperium; złoty i niebieski dopisek to podział pracy tylko tego miasta.');
  card.appendChild(intro);

  appendDetailSection(card, 'Co widzisz na pasku');
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, 'Duża liczba 🔨', `${pool} — pula Pracy imperium (zapas / suma tur)`);
  gridDetailRow(g0, 'Złoty dopisek', `${signed(pracaSplit.doBudynkow)} — ten gród → kolejka budowy (${pctB}%)`);
  gridDetailRow(g0, 'Niebieski dopisek', `${signed(pracaSplit.doPuli)} — ten gród → pula imperium (${pctU}%)`);
  gridDetailRow(g0, 'Suma miast', empireSum > 0 ? `${signed(empireSum)} łącznie z wszystkich grodów` : '—');

  appendDetailSection(card, 'Skąd bierze się praca (to miasto)');
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, 'Praca brutto', `${signed(pracaSplit.total)} 🔨`);
  gridDetailRow(g1, '→ Budynki', `${signed(pracaSplit.doBudynkow)} — postęp w kolejce produkcji`);
  gridDetailRow(g1, `→ ${PULA_LBL_PELNA}`, `${signed(pracaSplit.doPuli)} — ${PULA_TIP}`);

  appendDetailFormula(card, 'doBudynkow = round(praca × %Budynki)');
  appendDetailFormula(card, 'doPuli = praca − doBudynkow  (nigdy nie gubi reszty)');
  appendDetailAlgo(card, 'Gdzie zarządzać', [
    'Lewa kolumna → „Podział pracy”: suwak 🏛 vs 📦 pula (per miasto).',
    'Mapa okolicy → przypisz 👤 na heksy z 🔨 (pola, lasy, kamieniołomy).',
    'Kolejka produkcji po lewej zużywa strumień „budynki”.',
  ]);
  return card;
}

function buildTopBarZlotoDetailCard(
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
  const daninaLbl = daninaLabelForCity(city);
  const daninaLblGen = daninaLabelGenitive(daninaLbl);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>💰 Pieniądz — co to znaczy</span>'));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    'Skarbiec imperium to gotówka na wykupy, rekrutację za złoto i utrzymanie. Poniżej: bilans całego państwa oraz wpływ tego miasta.';
  card.appendChild(intro);

  const moneySnap = cfg.getCityMoneySnap?.(city.id);

  appendDetailSection(card, 'Skarbiec imperium (bilans / turę)');
  const gImp = appendDetailGrid(card);
  const wplywy = empire.bogactwoWplywyBrutto ?? 0;
  const handel = empire.bogactwoHandel ?? 0;
  const utrzB = empire.bogactwoUtrzymanieBudynkow ?? 0;
  const utrzRes = empire.bogactwoUtrzymanieSurowcowBudynkow ?? {};
  const utrzJ = empire.bogactwoUtrzymanieJednostek ?? 0;
  const netto = empire.bogactwoRate ?? empire.zlotoRate ?? 0;
  gridDetailRow(gImp, 'Stan skarbca', `${skarb}`);
  gridDetailRow(gImp, 'Wpływy brutto', signed(wplywy - handel));
  gridDetailRow(gImp, 'Handel ze szlaków', signed(handel));
  gridDetailRow(gImp, 'Utrzymanie budynków', utrzB > 0 ? `−${utrzB}` : '—');
  gridDetailRow(gImp, 'Utrzymanie surowców budynków', formatResourceUpkeepSummary(utrzRes));
  gridDetailRow(gImp, 'Utrzymanie jednostek', utrzJ > 0 ? `−${utrzJ}` : '—');
  // R-WEB-UI-ADMINISTRATOR-ICON-EVERYWHERE-Q1 (zarzut 1): wiersz tylko przy opcji „Administratorzy” ON.
  if (empire.bogactwoUtrzymanieAdministratorow !== undefined) {
    gridDetailRow(gImp, 'Utrzymanie administratorów', administratorUpkeepValueHtml(empire.bogactwoUtrzymanieAdministratorow));
  }
  gridDetailRow(gImp, 'Netto / turę', signed(netto));

  appendDetailSection(card, 'Ten gród — przychody i koszty lokalne');
  const gCity = appendDetailGrid(card);
  if (moneySnap) {
    gridDetailRow(gCity, 'Pieniądz brutto', signed(moneySnap.pieniadzBrutto));
    gridDetailRow(gCity, 'Mnożnik zamożności W', `×${moneySnap.wealthMnoznik.toFixed(2)}`);
    gridDetailRow(gCity, 'Handel ze szlaków', signed(moneySnap.handelZeSzlakow));
    gridDetailRow(gCity, '→ Do skarbca imperium', signed(moneySnap.doSkarbca));
    gridDetailRow(gCity, 'Utrzymanie budynków', moneySnap.utrzymanieBudynkow > 0 ? `−${moneySnap.utrzymanieBudynkow}` : '—');
    gridDetailRow(gCity, 'Utrzymanie surowców budynków', formatResourceUpkeepSummary(moneySnap.utrzymanieSurowcowBudynkow ?? {}));
    gridDetailRow(gCity, 'Utrzymanie garnizonu', moneySnap.utrzymanieGarnizonu > 0 ? `−${moneySnap.utrzymanieGarnizonu}` : '—');
    if (moneySnap.utrzymanieAdministratora !== undefined) {
      gridDetailRow(gCity, 'Utrzymanie administratorów', administratorUpkeepValueHtml(moneySnap.utrzymanieAdministratora));
    }
    gridDetailRow(gCity, 'Nauka (osobny bank)', signed(moneySnap.nauka));
  } else {
    gridDetailRow(gCity, 'Wpływ do skarbca', signed(cityMoney));
  }

  appendDetailSection(card, 'Co widzisz na pasku');
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, 'Duża liczba 💰', `${skarb} — skarbiec całego państwa`);
  gridDetailRow(g0, 'Dopisek +X', `${signed(cityMoney)} — netto z tego grodu do skarbca`);

  appendDetailSection(card, 'Skąd bierze się pieniądz (to miasto)');
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, 'Plony + budynki', 'Targowisko, Mennica, podatki z pól — patrz okolica.');
  gridDetailRow(g1, `Podział ${daninaLblGen}`, `${split.procentPieniadz}% Skarb · ${split.procentNauka}% Nauka · ${split.procentLuksus}% Zamożność`);
  if (est.netto) {
    gridDetailRow(g1, `${daninaLbl} netto (szac.)`, `~${est.netto} → split suwaków`);
    gridDetailRow(g1, '→ do Skarbu', est.skarb ? `~+${est.skarb}` : '—');
  }
  gridDetailRow(g1, 'Zamożność W', `W${ws.poziom} — część ${daninaLblGen} karmi pulę W (mnożnik podatków)`);

  appendDetailFormula(card, 'pieniadzNetto = podatki + handel_netto + budynki − utrzymanie');
  appendDetailFormula(card, 'Skarbiec += Σ pieniadzNetto_miast − wydatki');
  appendDetailAlgo(card, 'Gdzie zarządzać', [
    `Prawa kolumna → „Podział ${daninaLblGen}”: Skarb vs Nauka vs Zamożność.`,
    'Prawa kolumna → „Zamożność”: pasek puli W.',
    'Lewa kolumna → Wykup / Rekrutuj za złoto ze skarbca.',
  ]);
  return card;
}

function buildTopBarNaukaDetailCard(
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
  card.appendChild(el('div', 'dc-h', '<span>Nauka — co to znaczy</span>'));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent = isBank
    ? 'Bank nauki to zebrane punkty na odblokowanie technologii. Dopisek +X to wkład tego miasta co turę.'
    : 'Duża liczba to suma nauki imperium. Dopisek +X to wkład tego grodu.';
  card.appendChild(intro);

  appendDetailSection(card, 'Co widzisz na pasku');
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, 'Duża liczba (bank nauki)', isBank
    ? `${mainVal} — bank nauki (zebrane punkty)`
    : `${mainVal} — produkcja nauki imperium`);
  gridDetailRow(g0, 'Dopisek +X', `${signed(cityNauka)} — ten gród`);

  appendDetailSection(card, 'Skąd bierze się nauka');
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, 'Pola i budynki', maBiblioteka ? 'Biblioteka + pola z nauką' : 'Głównie pola z nauką + budynki');
  gridDetailRow(g1, 'Udział podatku', `${split.procentNauka}% podatku netto → nauka`);
  if (est.nauka) gridDetailRow(g1, '→ z podatku (szac.)', `~+${est.nauka}`);

  appendDetailFormula(card, 'nauka += plony + budynki + % podatku');
  appendDetailAlgo(card, 'Gdzie zarządzać', [
    'Panel badań (mapa) — wydajesz bank na tech.',
    'Podział podatku → więcej % na Naukę = szybsze tech, mniej złota.',
    'Buduj Bibliotekę, przypisuj 👤 na pola z nauką.',
  ]);
  return card;
}

function buildTopBarKulturaDetailCard(
  city: City,
  view: CityView,
  empire: EmpireHudSnap,
): HTMLDivElement {
  const empRate = Math.round(empire.kulturaRate ?? view.kultura);
  const cityKult = Math.round(view.kultura);
  const cultState = cfg.getCultureState?.(city.id);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>🎭 Kultura — co to znaczy</span>'));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    'Kultura poszerza granice miasta (więcej pól 👤) i wpływa na szczęście. Duża liczba to suma imperium; dopisek to ten gród.';
  card.appendChild(intro);

  appendDetailSection(card, 'Co widzisz na pasku');
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, 'Duża liczba 🎭', `${empRate} — suma kultury imperium`);
  gridDetailRow(g0, 'Dopisek +X', `${signed(cityKult)} — ten gród`);

  if (cultState) {
    appendDetailSection(card, 'Stan miasta (silnik)');
    const g1 = appendDetailGrid(card);
    gridDetailRow(g1, 'Suma kultury', String(cultState.kulturaSuma));
    gridDetailRow(g1, 'Przyrost', `+${cultState.przyrost}`);
    gridDetailRow(g1, 'Granice', `+${cultState.borderRadius} pierścieni wokół miasta`);
  } else {
    appendDetailSection(card, 'Skąd bierze się kultura');
    const g1 = appendDetailGrid(card);
    gridDetailRow(g1, 'Plony + budynki', 'Akademia, Świątynia, cuda — patrz karta miasta.');
    gridDetailRow(g1, 'Efekt', 'Więcej kultury → dalsze granice terytorium na mapie okolicy.');
  }

  appendDetailAlgo(card, 'Gdzie zarządzać', [
    'Prawa kolumna → „Kultura i Religia”: pasek postępu granic.',
    'Mapa okolicy — fioletowe pierścienie = zasięg kultury.',
    'Budynki kulturalne w lewej kolumnie produkcji.',
  ]);
  return card;
}

function buildTopBarReligiaDetailCard(
  city: City,
  view: CityView,
  empire: EmpireHudSnap,
  data: GameData | null,
): HTMLDivElement {
  const relSt = cfg.getReligionState?.(city.id);
  const relName = empire.stateReligion ?? relSt?.dominujaca ?? '—';
  const relStock = Math.round(empire.religionStock ?? 0);
  const cityRel = Math.round(relSt?.przyrostWiernych ?? 0);
  const relRateEmp = Math.round(empire.religionRate ?? 0);
  const share = empire.religionSharePct ?? relSt?.udzialPct ?? 0;
  const diff = cfg.difficulty ?? 'normal';
  const relParams = data
    ? loadReligionParams(data.societyParams, diff)
    : FALLBACK_RELIGION_PARAMS;

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>🛕 Religia — co to znaczy</span>'));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    'Religia państwowa to tożsamość cywilizacji. Duża liczba to wierni w imperium; dopisek to ile ten gród szerzy wiarę co turę.';
  card.appendChild(intro);

  appendDetailSection(card, 'Co widzisz na pasku');
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, 'Duża liczba 🛕', `${relStock} — wierni „${relName}” w państwie`);
  gridDetailRow(g0, 'Udział wiary', `${share}% ludności`);
  gridDetailRow(g0, 'Dopisek +X', `${signed(cityRel)} — ten gród szerzy religię`);
  gridDetailRow(g0, 'Imperium łącznie', `${signed(relRateEmp)}`);

  appendDetailSection(card, 'Po co religia w grze');
  const g1 = appendDetailGrid(card);
  const xRelTop = kultReligScaleForEra(
    cfg.getEpoch?.(city.ownerId) ?? 1,
    loadSocietyScaleParams(data?.societyParams ?? null, diff),
  );
  gridDetailRow(g1, 'Szczęście z wiary', `proporcjonalnie do udziału: 100% własnej +${xRelTop}, 50/50 = 0, 100% obcej −${xRelTop}`);
  gridDetailRow(g1, 'Szerzenie', 'Sąsiednie miasta + Świątynia przyspieszają konwersję');

  appendDetailAlgo(card, 'Gdzie zarządzać', [
    'Prawa kolumna → ikona Religia.',
    'Buduj Świątynię — więcej presji religijnej.',
    'Podbój = stopniowa konwersja ku wierze właściciela.',
  ]);
  return card;
}

function attachTopBarStat(
  mount: HTMLElement,
  statId: string,
  build: () => HTMLElement,
  sideHint: 'left' | 'right' = 'right',
): void {
  const node = mount.querySelector(`[data-res-stat="${statId}"]`) as HTMLElement | null;
  if (node) attachInteractiveDetail(node, build, { delayMs: 220, sideHint });
}

function wireTopBarStatDetails(
  mount: HTMLElement,
  city: City,
  view: CityView | null,
  map: GameMap | null,
  data: GameData | null,
): void {
  const empire = resolveEmpireSnap(city, map, data);

  attachTopBarStat(mount, 'ludnosc', () => buildTopBarLudnoscDetailCard(city, view, data, map));
  const mpSnap = cfg.getManpowerSnapshot?.(city.id);
  if (mpSnap) {
    attachTopBarStat(mount, 'rekruci', () => buildTopBarRekruciDetailCard(city, mpSnap));
  }

  if (view) {
    attachTopBarStat(mount, 'zywnosc', () => buildTopBarZywnoscDetailCard(city, view, empire, data));
    attachTopBarStat(mount, 'praca', () => buildTopBarPracaDetailCard(city, view, empire, map, data));
    attachTopBarStat(mount, 'zloto', () => buildTopBarZlotoDetailCard(city, view, empire, data));
    attachTopBarStat(mount, 'nauka', () => buildTopBarNaukaDetailCard(city, view, empire, data));
    attachTopBarStat(mount, 'kultura', () => buildTopBarKulturaDetailCard(city, view, empire));
    attachTopBarStat(mount, 'religia', () => buildTopBarReligiaDetailCard(city, view, empire, data));
  }

  if (data) {
    const orderResolved = resolveOrderState(city, data);
    if (orderResolved.state.porPct != null) {
      attachTopBarStat(
        mount,
        'porzadek',
        () => buildPorzadekDetailCard(city, orderResolved.state),
      );
    }
  }
}

/**
 * TEMAT #6 (2026-07-23): koszt surowcowy budynku (cegła/ceramika — buildings.json
 * `koszt_surowce`) pobierany z magazynu MIASTA (City.surowce) RAZ, przy starcie
 * budowy (enqueue) — nie przy ukończeniu. Pusty obiekt = budynek bez kosztu
 * surowcowego (zachowanie sprzed TEMAT #6). Patrz game/building-stock-cost.ts.
 */
function buildingStockCostForItem(item: ProductionItem): Record<string, number> {
  if (item.kind !== 'budynek') return {};
  const def = gameData()?.buildings.find(b => b.id === item.id);
  return buildingStockCost(def);
}

/**
 * JEDNOSTKI-SUROWIEC-01 (Maciej 2026-07-24): koszt surowcowy jednostki (units.json
 * `Surowiec` / `Surowiec (ilość)`) pobierany z puli PAŃSTWA RAZ, przy starcie budowy
 * (enqueue) -- symetrycznie z buildingStockCostForItem powyżej. Puste dla jednostek
 * bez surowca (Surowiec='-' lub ilość<=0). Patrz game/building-stock-cost.ts unitStockCost.
 */
function unitStockCostForItem(item: ProductionItem): Record<string, number> {
  if (item.kind !== 'jednostka') return {};
  const def = gameData()?.units.find(u => u.Jednostka === item.id);
  return unitStockCost(def);
}

/** Koszt surowcowy pobrany przy enqueue — do zwrotu przy anulowaniu z kolejki. */
function stockCostForQueueItem(item: ProductionItem): Record<string, number> {
  if (item.kind === 'budynek') return buildingStockCostForItem(item);
  if (item.kind === 'jednostka') return unitStockCostForItem(item);
  return {};
}

/**
 * Usuń pozycję z kolejki Pracy i zwróć jednorazowy koszt surowcowy do puli
 * państwa. R-PRODUKCJA-POSTEP-PAMIEC-PO-USUNIECIU-Q1: `dequeue(prod, index,
 * city)` bankuje PRZED usunięciem Pracę usuwanej pozycji (front LUB
 * oczekująca) do `city.postepBudynkowUsuniete` -- osobny mechanizm od tego
 * zwrotu surowcowego (cegła/kamień), który zostaje bez zmian.
 */
function cancelQueueItem(city: City, index: number): void {
  const prod = getProd(city.id);
  if (index < 0 || index >= prod.kolejka.length) return;
  const item = prod.kolejka[index] as ProductionItem;
  const cost = stockCostForQueueItem(item);
  if (Object.keys(cost).length > 0) {
    refundBuildingStockCostAcrossCities(cfg.getCities?.() ?? [city], city.ownerId, cost);
  }
  setProd(city.id, dequeue(prod, index, city));
  rerender();
}

/**
 * SUROW-CIV-01 (Maciej 2026-07-24): magazyn surowcow = pula PANSTWA (civ-wide, suma po
 * WSZYSTKICH miastach ownera), nie tylko lokalne City.surowce. Brak cfg.getCities (np.
 * testy panelu bez pelnego silnika) -> fallback na [city] (zachowanie sprzed SUROW-CIV-01).
 * OWNERID-AGNOSTIC: dziala identycznie dla gracza i kazdej cywilizacji AI (ownerId zwykly
 * parametr, panel miasta nie ma pojecia "gracz vs AI").
 */
function ownerSurowcePoolFor(city: City): Record<string, number> {
  const allCities = cfg.getCities?.() ?? [city];
  return ownerResourceStockAll(allCities, city.ownerId);
}

/**
 * SUROW-UI-B1 (Maciej 2026-07-24): kolejność surowców magazynowanych (pula PAŃSTWA,
 * civ-wide) w paskach uproszczonych — Ceramika CELOWO pominięta (dostęp, nie stock —
 * patrz main.ts buildEmpireResourceRows). Klucze ASCII zgodne z City.surowce /
 * STOCK_RESOURCE_LABEL (game/building-stock-cost.ts).
 */
const CS_RES_STRIP_ORDER: readonly string[] = [
  'drewno', 'kamien', 'glina', 'ruda', 'ruda_zelaza', 'ruda_cyny', 'cegla', 'braz', 'zelazo', 'stal',
];

/** Rdzeń paska budowy — ZAWSZE widoczny, także przy 0 (podstawowe materiały budowlane),
 *  żeby UI surowców był obecny od tury 1 (C-SURUI=A, Maciej 2026-07-24). */
const CS_RES_STRIP_CORE: ReadonlySet<string> = new Set(['drewno', 'kamien']);

/** Rozmiar ikon surowców na pasku budowy/rekrutacji (2× względem pierwotnych 16px). */
const CS_RES_STRIP_ICON_PX = 32;

/**
 * SUROW-UI-B1: pasek „ikona + ilość" surowców magazynowanych (pula PAŃSTWA ownera) —
 * forma uproszczona wg mockupu (Total War-style, bez przyrostu/turę — w mieście liczy
 * się tylko „ile mam"). C-SURUI=A: rdzeń (drewno+kamień) pokazywany ZAWSZE, także przy 0;
 * pozostałe surowce tylko gdy owner ma > 0 (żeby nie zaśmiecać zerami metali/rud epok, których
 * jeszcze nie ma). Dzięki temu pasek jest widoczny od startu gry, a nie chowa się przy pustej puli.
 */
function appendCityResourceStockStrip(mount: HTMLElement, city: City): void {
  const pool = ownerSurowcePoolFor(city);
  const entries = CS_RES_STRIP_ORDER
    .map(k => ({ k, v: Math.floor(pool[k] ?? 0) }))
    .filter(e => e.v > 0 || CS_RES_STRIP_CORE.has(e.k));
  if (entries.length === 0) return;
  const strip = el('div', 'civ-cs-res-strip');
  for (const e of entries) {
    const label = stockResourceLabel(e.k);
    const chip = el('span', 'civ-cs-res-chip');
    chip.title = label;
    const ic = el('span', 'civ-cs-res-chip-ic');
    ic.innerHTML = mapResourceIconSvg(label, CS_RES_STRIP_ICON_PX);
    chip.appendChild(ic);
    const val = el('b');
    val.textContent = String(e.v);
    chip.appendChild(val);
    strip.appendChild(chip);
  }
  mount.appendChild(strip);
}

/**
 * R-REKRUTACJA-PODGLAD-SUROWCOW-Q1 (2026-09-01): pasek rekrutacji — surowce
 * faktycznie uczestniczące w koszcie (unitStockCost) i/lub utrzymaniu
 * (unitResourceUpkeep) WSZYSTKICH jednostek zwracanych przez purchasableUnits(...)
 * dla danego miasta/epoki. Zamienia poprzednią zahardkodowaną listę „jeden surowiec
 * militarny epoki" (Brąz epoka 2 / Żelazo epoka 3, Kamień pomijana w ogóle), która
 * gubiła np. Drewno (jedyny koszt epoki Kamień, i część jednostek Brązu takich jak
 * Procarz). Renderuje tym samym mechanizmem chipów co appendCityResourceStockStrip
 * (`.civ-cs-res-chip`, mapResourceIconSvg) — spójność wizualna z panelem budowy.
 * Zero zmian w unitStockCost/unitResourceUpkeep/purchasableUnits — wyłącznie odczyt.
 */
export function appendRecruitMilitaryResourceStrip(
  mount: HTMLElement,
  city: City,
  data: GameData,
  units: readonly ProductionItem[],
): void {
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const keysInOrder: string[] = [];
  const seen = new Set<string>();
  for (const item of units) {
    if (item.kind !== 'jednostka') continue;
    const udef = findUnitDef(data, item.id);
    if (!udef) continue;
    const cost = unitStockCost(udef);
    const upkeep = unitResourceUpkeep(udef, biezacyKosztJednostekPace());
    for (const k of [...Object.keys(cost), ...Object.keys(upkeep)]) {
      if (!seen.has(k)) {
        seen.add(k);
        keysInOrder.push(k);
      }
    }
  }
  if (keysInOrder.length === 0) return;
  // Kolejność wizualna: najpierw znane surowce magazynowe wg CS_RES_STRIP_ORDER
  // (spójność z panelem budowy), potem ewentualne pozostałe klucze (np. 'kon')
  // w kolejności napotkania.
  const ordered = [
    ...CS_RES_STRIP_ORDER.filter(k => seen.has(k)),
    ...keysInOrder.filter(k => !(CS_RES_STRIP_ORDER as readonly string[]).includes(k)),
  ];
  const pool = ownerSurowcePoolFor(city);
  const eraName = EPOCH_NUMBER_TO_NAME[epoch] ?? `Epoka ${epoch}`;
  const strip = el('div', 'civ-cs-res-strip civ-cs-mil-strip');
  const eraTag = el('span', 'civ-cs-mil-era');
  eraTag.textContent = `Epoka ${eraName}`;
  strip.appendChild(eraTag);
  for (const key of ordered) {
    const qty = Math.floor(pool[key] ?? 0);
    const label = stockResourceLabel(key);
    const chip = el('span', 'civ-cs-res-chip');
    chip.title = `${label} — pula państwa`;
    const ic = el('span', 'civ-cs-res-chip-ic');
    ic.innerHTML = mapResourceIconSvg(label, CS_RES_STRIP_ICON_PX);
    chip.appendChild(ic);
    const val = el('b');
    val.textContent = String(qty);
    chip.appendChild(val);
    strip.appendChild(chip);
  }
  mount.appendChild(strip);
}

/**
 * R-PRODUKCJA-POSTEP-PAMIEC-PO-USUNIECIU-Q1: `enqueue(prod, item, city)`
 * sprawdza `city.postepBudynkowUsuniete` dla `item.id` i, jeśli ten budynek
 * miał wcześniej zbankowany postęp w TYM mieście (usunięty z kolejki, nigdy
 * odtąd nie dodany ponownie), nowa pozycja startuje z TYM postępem zamiast
 * od zera -- zapis jest przy tym konsumowany (usuwany z mapy).
 */
function addItem(city: City, item: ProductionItem, opts?: { upgrade?: boolean; silent?: boolean }): boolean {
  if (item.kind === 'budynek') {
    const prod = getProd(city.id);
    if (buildingTypeQueued(item.id, prod.kolejka)) return false;
    if (!opts?.upgrade) {
      const built = cfg.getBuiltBuildingIds?.(city.id) ?? [];
      if (built.includes(item.id)) return false;
    }
    const cost = buildingStockCostForItem(item);
    if (Object.keys(cost).length > 0) {
      if (!canAffordBuildingStock(ownerSurowcePoolFor(city), cost)) return false; // blokada: pula panstwa nie starcza
      // pobór RAZ, przy starcie budowy — rozłożony po miastach ownera (pula PAŃSTWA).
      deductBuildingStockCostAcrossCities(cfg.getCities?.() ?? [city], city.ownerId, cost, pendingLedgerSink(city.ownerId, 'budowa', 'Budowa budynku'));
    }
  } else if (item.kind === 'jednostka') {
    // P-REKRUTACJA-JEDNOSTEK-TYLKO-SKARBIEC-Q1=B: jednostki nie są
    // budowane za Pracę. Rekrutacja ma własną ścieżkę zakupu poniżej.
    return false;
  }
  setProd(city.id, enqueue(getProd(city.id), item, city));
  if (!opts?.silent) rerender();
  return true;
}

/**
 * „Ulepsz wszystko” (R-WEB-UI-CITY-UPGRADE-ALL-BUTTON-Q1): dla każdego aktywnego wiersza listy
 * „Ulepsz" wykonuje DOKŁADNIE tę samą akcję co klik „Ulepsz" tego wiersza (ta sama addItem,
 * te same walidacje, koszt i kolejność listy). Kup nie jest wołane. Nie odświeża panelu (`silent`):
 * wywołujący robi jeden rerender po całej serii. Zwraca liczbę pozycji faktycznie dodanych do kolejki.
 */
function enqueueActiveUpgradeRows(city: City, activeItems: ProductionItem[]): number {
  let added = 0;
  for (const item of activeItems) {
    if (addItem(city, item, { upgrade: true, silent: true })) added++;
  }
  return added;
}

/** Komunikat po „Ulepsz wszystko” — pokazany w następnym renderze listy budowy (panel jest odtwarzany). */
let pendingUpgradeAllMsg: string | null = null;

/** Dokleja komunikat „Ulepsz wszystko” (jeśli czeka) i zeruje go — wywoływane w każdym renderze listy budowy. */
function appendUpgradeAllStatus(parent: HTMLElement): void {
  if (!pendingUpgradeAllMsg) return;
  const msg = el('div', 'muted', pendingUpgradeAllMsg);
  msg.setAttribute('role', 'status');
  msg.style.cssText = 'font-size:0.72em;margin:0 0 0.2em;';
  parent.appendChild(msg);
  pendingUpgradeAllMsg = null;
}

/** Polska odmiana rzeczownika „ulepszenie” dla liczby n (1 ulepszenie, 2-4 ulepszenia, 5+ ulepszeń). */
function pluralUlepszenia(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (n === 1) return 'ulepszenie';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'ulepszenia';
  return 'ulepszeń';
}

function applyBuildButtonVisualState(btn: HTMLButtonElement, canAct: boolean, title: string): void {
  btn.disabled = !canAct;
  btn.title = title;
  btn.classList.remove('can-build', 'cannot-build');
  btn.classList.add(canAct ? 'can-build' : 'cannot-build');
}

/** Kup (zloty, lewo) + Buduj/Ulepsz (Praca, niebieski, prawo). */
function appendBuildActionButtons(
  btnWrap: HTMLElement,
  city: City,
  item: ProductionItem,
  skarb: number | undefined,
  buildLabel: 'Buduj' | 'Ulepsz',
  upgrade?: boolean,
  opts?: { requirementsMet?: boolean; showPurchase?: boolean },
): void {
  const goldKoszt = buildingGoldPurchaseCost(item.koszt);
  const purchaseHook = !!cfg.onPurchaseBuilding && !!cfg.getTreasury;
  const stac = skarb === undefined ? true : skarb >= goldKoszt;
  const stockCost = buildingStockCostForItem(item);
  const missing = missingStockFor(ownerSurowcePoolFor(city), stockCost); // SUROW-CIV-01: pula PAŃSTWA
  const stockOk = Object.keys(missing).length === 0;
  const canBuild = opts?.requirementsMet ?? stockOk;
  const showPurchase = opts?.showPurchase !== false;

  if (showPurchase) {
    const bBuy = el('button', 'btn btn-sm btn-g', 'Kup') as HTMLButtonElement;
    const canBuy = !!(purchaseHook && stac && canBuild);
    let buyTitle: string;
    if (!purchaseHook) buyTitle = 'Zakup niedostępny w tej wersji gry';
    else if (!canBuild) buyTitle = 'Najpierw spełnij wymagania budowy';
    else if (!stac) buyTitle = `Za mało złota (${skarb ?? 0}/${goldKoszt})`;
    else buyTitle = `Kup natychmiast za ${goldKoszt} złota (×2 kosztu Pracy)`;
    applyBuildButtonVisualState(bBuy, canBuy, buyTitle);
    bBuy.addEventListener('click', () => {
      if (!canBuy) return;
      cfg.onPurchaseBuilding?.(city.id, item, goldKoszt);
      rerender();
    });
    btnWrap.appendChild(bBuy);
  }

  const bBuild = el('button', 'btn btn-sm btn-b', buildLabel) as HTMLButtonElement;
  const buildTitle = canBuild
    ? `Dodaj do kolejki · ${item.koszt} pracy`
    : (!stockOk
      ? 'Brakuje w magazynie: ' + Object.entries(missing)
        .map(([k, v]) => `${v} ${stockResourceLabel(k)}`)
        .join(', ')
      : 'Nie spełniono wymagań budowy — najedź po szczegóły');
  applyBuildButtonVisualState(bBuild, canBuild, buildTitle);
  bBuild.addEventListener('click', () => {
    if (!canBuild) return;
    addItem(city, item, upgrade ? { upgrade: true } : undefined);
  });
  btnWrap.appendChild(bBuild);
}

/** Wyłączony zestaw Kup + Buduj na wierszu podglądu (zablokowane budynki). */
function appendDisabledBuildActionButtons(
  btnWrap: HTMLElement,
  buildLabel: 'Buduj' | 'Ulepsz',
  lockHint: string,
  opts?: { showPurchase?: boolean },
): void {
  if (opts?.showPurchase !== false) {
    const bBuy = el('button', 'btn btn-sm btn-g', 'Kup') as HTMLButtonElement;
    applyBuildButtonVisualState(bBuy, false, lockHint);
    btnWrap.appendChild(bBuy);
  }
  const bBuild = el('button', 'btn btn-sm btn-b', buildLabel) as HTMLButtonElement;
  applyBuildButtonVisualState(bBuild, false, lockHint);
  btnWrap.appendChild(bBuild);
}

// ---------------------------------------------------------------------------
// Mini-karty budynków / jednostek (miniatura + rozwijana karta ⓘ)
// ---------------------------------------------------------------------------

function findBuildingDef(data: GameData, id: string): BuildingDef | undefined {
  return data.buildings.find(b => b.id === id);
}

function findUnitDef(data: GameData, id: string): UnitDef | undefined {
  return data.units.find(u => u.Jednostka === id);
}

function customBuildingIconClass(_def: BuildingDef | undefined): string | null {
  return null;
}

function buildingIconHtml(def: BuildingDef | undefined, buildingId?: string): string {
  return buildingIconSvg(def, buildingId ?? def?.id);
}

function unitIconHtml(u: UnitDef | undefined, id?: string): string {
  const key = id ?? u?.Jednostka;
  const svg = unitInfographicSvg(u, key, 22);
  if (svg) return svg;
  return unitIconSvg(u, key);
}

function unitMedallionHtml(u: UnitDef | undefined, id?: string, size = 22): string {
  const key = id ?? u?.Jednostka;
  const medallion = unitInfographicMedallionHtml(u, key, size);
  if (medallion) return medallion;
  const svg = unitIconSvg(u, key);
  return svg ? `<span class="unit-infographic-medallion" aria-hidden="true">${svg}</span>` : '';
}

function productionItemIconHtml(data: GameData | null, item: ProductionItem): string {
  if (!data) {
    return item.kind === 'budynek'
      ? buildingIconSvg(undefined, item.id)
      : unitIconSvg(undefined, item.id);
  }
  return item.kind === 'budynek'
    ? buildingIconHtml(findBuildingDef(data, item.id), item.id)
    : unitIconHtml(findUnitDef(data, item.id), item.id);
}

function fillIconElement(el: HTMLElement, iconHtml: string): void {
  if (iconHtml.startsWith('<svg')) el.innerHTML = iconHtml;
  else if (iconHtml) el.textContent = iconHtml;
}

function makeMiniThumb(iconHtml: string): HTMLDivElement {
  const t = el('div', 'mini-thumb');
  fillIconElement(t, iconHtml);
  return t;
}

function makeBuildingThumb(def: BuildingDef | undefined): HTMLDivElement {
  return makeMiniThumb(buildingIconHtml(def));
}

function appendBuildingInlineIcon(parent: HTMLElement, def: BuildingDef | undefined): void {
  const bi = el('span', 'bi');
  fillIconElement(bi, buildingIconHtml(def));
  parent.appendChild(bi);
}

function appendProductionPicon(parent: HTMLElement, data: GameData | null, item: ProductionItem): void {
  const iconEl = el('div', 'picon');
  fillIconElement(iconEl, productionItemIconHtml(data, item));
  parent.appendChild(iconEl);
}

function productionQueueIconSpan(data: GameData | null, item: ProductionItem): HTMLElement {
  const s = el('span');
  fillIconElement(s, productionItemIconHtml(data, item));
  return s;
}

function createScrollList(
  className = 'list-scroll',
  opts?: { visible?: number; rowEm?: number; fill?: boolean },
): HTMLDivElement {
  const sc = el('div', className);
  if (opts?.fill) {
    sc.classList.add('list-scroll-fill');
  } else if (opts?.visible != null) {
    const rowH = opts.rowEm ?? LIST_ROW_HEIGHT_EM;
    sc.style.maxHeight = `calc(${opts.visible} * ${rowH}em)`;
    sc.style.overflowY = 'auto';
    sc.style.overflowX = 'hidden';
    sc.style.scrollbarWidth = 'thin';
    sc.style.paddingRight = '0.1em';
  }
  return sc;
}

const YIELD_BRAND: { key: keyof BuildingDef['baza']; brandId: string; label: string }[] = [
  { key: 'praca', brandId: 'res-work', label: 'Praca' },
  { key: 'pieniadz', brandId: 'res-treasury', label: 'Pieniądz' },
  { key: 'zywnosc', brandId: 'loaf', label: 'Żywność' },
  { key: 'nauka', brandId: 'science-owl', label: 'Nauka' },
  { key: 'kultura', brandId: 'res-culture', label: 'Kultura' },
  { key: 'zadowolenie', brandId: 'chip-happiness', label: 'Zadowolenie' },
  { key: 'obrona', brandId: 'chip-garrison', label: 'Obrona' },
];

function yieldBrandIconHtml(brandId: string, size: BrandIconSize = 14): string {
  if (brandId === 'loaf') return `<span class="civ-cs-inline-loaf">${loafIconHtml('civ-v-loaf-chip')}</span>`;
  if (brandId === 'science-owl') return `<span class="civ-cs-chip-ic-wrap">${scienceOwlIconHtml()}</span>`;
  return cityPanelChipIconWrap(brandId, size);
}

/** Poziom budynku do wyświetlenia w katalogu / karcie (C-PRZYROST=A — jak silnik). */
function buildingUiDisplayLevel(def: BuildingDef, city?: City): number {
  if (!city) return 1;
  return buildingOwnedLevel(def, city);
}

/** Przychód budynku na turę — wartość z buildingEffectAtLevel (C-PRZYROST=A). */
function formatBuildingYieldDetailValue(baza: number, przyrost: number, level: number): string {
  const effect = buildingEffectAtLevel(baza, przyrost, level);
  if (effect === 0 && baza === 0 && przyrost === 0) return '—';
  const sign = effect >= 0 ? '+' : '';
  const main = `${sign}${effect} pkt/turę`;
  if (przyrost !== 0 && level > 1) {
    return `${main} (poziom ${level}: baza ${baza} + przyrost ${przyrost} × ${level - 1})`;
  }
  return main;
}

/** Skrót przychodu na chipie infokarty budynku — realna wartość na poziomie miasta. */
function formatBuildingYieldChipText(baza: number, przyrost: number, label: string, level: number): string {
  const effect = buildingEffectAtLevel(baza, przyrost, level);
  const sign = effect >= 0 ? '+' : '';
  const base = `${sign}${effect} ${label}/turę`;
  if (level > 1) return `${base} (L${level})`;
  return base;
}

/** Wiersze skali L1…Ln gdy budynek rośnie z epoką miasta (bez mylącego „+X/poz.”). */
function formatBuildingYieldScaleRow(def: BuildingDef, baza: number, przyrost: number): string | null {
  if (przyrost === 0 || def.maksPoziom <= 1) return null;
  const parts: string[] = [];
  for (let l = 1; l <= def.maksPoziom; l++) {
    const v = buildingEffectAtLevel(baza, przyrost, l);
    parts.push(`L${l}: ${v >= 0 ? '+' : ''}${v}`);
  }
  return parts.join(' · ');
}

/** Chipy bonusów (max 3) — mockup Poziom B budynków 1E. */
function buildingBonusChipsHtml(
  def: BuildingDef,
  buildings: readonly BuildingDef[],
  max = 3,
  level = 1,
): string {
  const chips: string[] = [];
  for (const y of YIELD_BRAND) {
    if (chips.length >= max) break;
    const base = def.baza[y.key] ?? 0;
    const inc = def.przyrost[y.key] ?? 0;
    if (base === 0 && inc === 0) continue;
    const val = formatBuildingYieldChipText(base, inc, y.label, level);
    chips.push(
      `<span class="bld-infocard-chip">${yieldBrandIconHtml(y.brandId, 13)}${val}</span>`,
    );
  }
  // Sciezki ulepszen jednostek (2026-07-25, druga tura -- suma lancucha
  // upgradeFrom): mnoznik nie idzie juz do Pracy -- pokaz PRAWDZIWY,
  // SKUMULOWANY efekt (Pancerz / Parametry, wlasny % + cala sciezka
  // poprzednikow) tylko dla 6 rozpoznanych budynkow; dla reszty
  // (Targowisko/Akademia/Pretorium) mnoznik jest odtad calkowicie martwy,
  // wiec chip znika (nie obiecujemy nieistniejacego).
  const role = mnoznikRoleForBuildingId(def.id);
  if (role) {
    const cumulative = cumulativeMnoznikForBuildingId(def.id, buildings);
    if (cumulative !== 0 && chips.length < max) {
      const label = role === 'pancerz' ? 'Pancerz' : 'Parametry';
      chips.push(`<span class="bld-infocard-chip">+${cumulative}% ${label}</span>`);
    }
  }
  const defenseProc = buildingStructuralDefenseBonusPercent(def.id);
  if (defenseProc != null && chips.length < max) {
    chips.push(
      `<span class="bld-infocard-chip">${yieldBrandIconHtml('chip-garrison', 13)}+${defenseProc}% Obrona</span>`,
    );
  }
  return chips.join('');
}

function buildingOwnedLevel(def: BuildingDef, city: City): number {
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const techs = cfg.getUnlockedTechs?.(city.ownerId) ?? [];
  return buildingLevelForEpoch(
    def.epokaWejscia,
    epoch,
    def.maksPoziom,
    def.poziomTechGate ?? null,
    techs,
  );
}

function sumOwnedBuildingsUpkeep(built: readonly string[], data: GameData, city: City): number {
  let sum = 0;
  // R-WEB-RESOURCE-BUILDING-ENABLE-TOGGLE-Q1: wyłączony budynek nie kosztuje utrzymania.
  for (const id of operationalBuiltIds(city, built)) {
    const def = data.buildings.find(b => b.id === id);
    if (!def) continue;
    sum += buildingUpkeep(def as unknown as BuildingRecord, buildingOwnedLevel(def, city));
  }
  return sum;
}

/** Skompresowane chipy bonusów zbudowanego budynku (poziom epoki miasta). */
function buildingOwnedBonusCompactHtml(
  def: BuildingDef,
  level: number,
  buildings: readonly BuildingDef[],
  opts?: { max?: number; iconSize?: BrandIconSize; compact?: boolean },
): string {
  const max = opts?.max ?? (opts?.compact ? 3 : 5);
  const iconSize = opts?.iconSize ?? (opts?.compact ? 8 : 10);
  const chips: string[] = [];
  for (const y of YIELD_BRAND) {
    if (chips.length >= max) break;
    const val = buildingEffectAtLevel(def.baza[y.key] ?? 0, def.przyrost[y.key] ?? 0, level);
    if (val === 0) continue;
    chips.push(
      `<span class="bld-owned-chip">${val > 0 ? '+' : ''}${val}${yieldBrandIconHtml(y.brandId, iconSize)}</span>`,
    );
  }
  const role = mnoznikRoleForBuildingId(def.id);
  if (role && chips.length < max) {
    const cumulative = cumulativeMnoznikForBuildingId(def.id, buildings);
    if (cumulative !== 0) {
      chips.push(`<span class="bld-owned-chip">+${cumulative}%</span>`);
    }
  }
  if (chips.length === 0) return '';
  return opts?.compact
    ? chips.join('<span class="bld-owned-sep">·</span>')
    : chips.join('');
}

/**
 * TEMAT #6 / SUROW-CIV-01: chip(y) kosztu surowcowego budynku (koszt_surowce w
 * buildings.json, np. cegła/ceramika) obok kosztów Pracy/Pieniądza — czerwony gdy
 * pula PAŃSTWA ownera (suma City.surowce po wszystkich miastach) nie starcza.
 * Pusty string gdy budynek nie ma kosztu surowcowego.
 */
function buildingStockCostChipsHtml(def: BuildingDef, city: City | undefined): string {
  const cost = buildingStockCost(def);
  const keys = Object.keys(cost);
  if (keys.length === 0) return '';
  const pool = city !== undefined ? ownerSurowcePoolFor(city) : undefined;
  const chips: BuildingReqChip[] = keys.map(k => {
    const need = cost[k]!;
    const have = pool?.[k] ?? 0;
    const met = pool !== undefined && have >= need;
    return {
      label: pool !== undefined ? `(masz ${have})` : '',
      iconHtml: resourceAmountChipHtml(k, `${need}`),
      met,
      kind: 'stock' as const,
    };
  });
  return buildingRequirementChipsHtml(chips);
}

const BUILDING_UPKEEP_ZERO_LABEL = 'utrzymanie zero';

/**
 * Utrzymanie surowcowe jako chipy „liczba + ikona surowca" (R-WEB-UI-CITY-BUILDINGS-RESOURCE-ICONS-Q1):
 * nazwa surowca nie jest widocznym tekstem wiersza, tylko title/aria-label ikony.
 * `perTurnUnit` dokłada "/t" (wiersz budynku, karta); łączna suma w nagłówku pomija je.
 */
function formatResourceUpkeepText(
  resources: Record<string, number>,
  compact: boolean,
  perTurnUnit: boolean = !compact,
): string {
  const keys = Object.keys(resources);
  if (keys.length === 0) return '';
  return keys
    .map(k => resourceAmountChipHtml(k, `−${resources[k]}`, perTurnUnit ? '/t' : ''))
    .join(' · ');
}

/** R-WEB-BUILDING-UPKEEP-RESOURCES-IMPL-Q1: współczynnik utrzymania surowcowego dla widoku (jak w ticku). */
function buildingResourceUpkeepRatioForView(): number {
  const d = gameData();
  if (!d?.econParams) return 1;
  return readBuildingResourceUpkeepRatio(
    d.econParams as unknown as Parameters<typeof readBuildingResourceUpkeepRatio>[0],
    cfg.difficulty ?? 'normal',
  );
}

function buildingUpkeepDisplay(
  def: BuildingDef,
  level: number,
): { gold: number; resources: Record<string, number> } {
  return {
    gold: buildingUpkeep(def as unknown as BuildingRecord, level),
    resources: buildingResourceUpkeep(def, level, buildingResourceUpkeepRatioForView()),
  };
}

function sumOwnedBuildingsResourceUpkeep(
  built: readonly string[],
  data: GameData,
  city?: City,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of operationalBuiltIds(city, built)) {
    const def = data.buildings.find(b => b.id === id);
    if (!def) continue;
    addResourceCosts(out, buildingResourceUpkeep(def, city ? buildingOwnedLevel(def, city) : 1, buildingResourceUpkeepRatioForView()));
  }
  return out;
}

function formatBuildingUpkeepGridValue(display: { gold: number; resources: Record<string, number> }): string {
  if (display.gold === 0 && Object.keys(display.resources).length === 0) {
    return BUILDING_UPKEEP_ZERO_LABEL;
  }
  const parts: string[] = [];
  if (display.gold > 0) {
    parts.push(`${display.gold} ${cityPanelChipIconWrap('res-treasury', 14)}`);
  }
  const res = formatResourceUpkeepText(display.resources, false);
  if (res) parts.push(res);
  return parts.join(' + ');
}

function formatBuildingUpkeepRowHtml(
  display: { gold: number; resources: Record<string, number> },
  compact: boolean,
): string {
  if (display.gold === 0 && Object.keys(display.resources).length === 0) {
    return BUILDING_UPKEEP_ZERO_LABEL;
  }
  const parts: string[] = [];
  if (display.gold > 0) {
    parts.push(compact
      ? `−${display.gold}${cityPanelChipIconWrap('res-treasury', 8)}`
      : `−${display.gold}${cityPanelChipIconWrap('res-treasury', 10)}/t`);
  }
  const res = formatResourceUpkeepText(display.resources, compact);
  if (res) parts.push(res);
  return parts.join(compact ? ' ' : ' · ');
}

function formatBuildingUpkeepTotalHtml(
  totalGold: number,
  totalResources: Record<string, number>,
): string {
  if (totalGold === 0 && Object.keys(totalResources).length === 0) {
    return `Utrzymanie łącznie: <b>${BUILDING_UPKEEP_ZERO_LABEL}</b>`;
  }
  const parts: string[] = [];
  if (totalGold > 0) {
    parts.push(`−${totalGold}${cityPanelChipIconWrap('res-treasury', 12)}`);
  }
  const res = formatResourceUpkeepText(totalResources, false, false);
  if (res) parts.push(res);
  return `Utrzymanie łącznie: <b>${parts.join(' · ')}</b>/turę`;
}

function formatResourceUpkeepSummary(resources: Record<string, number>, unitSuffix = ''): string {
  const keys = Object.keys(resources);
  if (keys.length === 0) return '—';
  return keys.map(k => resourceAmountChipHtml(k, `−${resources[k]}`, unitSuffix)).join(' · ');
}

/**
 * P-CITYPANEL-BUDYNKI-BRAK-PRODUKCJI-W-LISCIE (Maciej 2026-08-14, runda 2 po
 * werdykcie FAIL Evaluatora — N1/N3): strona PRODUKCYJNA budynku-konwertera
 * (np. Garncarnia glina+drewno→ceramika) — ODRĘBNA od `buildingUpkeepDisplay`
 * (koszt utrzymania, koszt_surowce). Cienka otoczka wołająca WPROST czystą
 * funkcję domenową `converterProductionDisplayForBuilding` z `../game/converters`
 * (era/trudność właściciela z `cfg`) — cała logika (receptury, throughput,
 * skalowanie epoką) żyje TYLKO w converters.ts, testowalna bez UI/DOM (N1).
 * Liczba jest CELOWO BRUTTO (nominalna przepustowość, NIE pomniejszona o brak
 * wejścia tej konkretnej tury).
 * SPROSTOWANIE (Evaluator N3, runda 1; naprawione commitem `9482117f`,
 * `P-HUD-KONWERTER-DOPASOWANIE-BUDYNKI-NIESPOJNE`): dopasowanie budynek↔receptura
 * tutaj (`converterBuildingIdForRecipe`, jak `turn-economy.ts`) jest DZIŚ TAKIE
 * SAMO jak w HUD-zie imperium (`empireConverterResourceRatesForOwner` w main.ts,
 * `gra/src/main.ts:2789`) — obie strony spójne z SILNIKIEM
 * (`runConverter`/`converterBuildingIdForRecipe`). Wcześniej (przed `9482117f`)
 * HUD gubił część receptur (Odlewnia żelaza, Wielka odlewnia); to już naprawione.
 * / EN: converter PRODUCTION side of a building (e.g. Pottery clay+wood→pottery)
 * — SEPARATE from `buildingUpkeepDisplay` (upkeep). Thin wrapper calling the
 * pure domain function `converterProductionDisplayForBuilding` from
 * `../game/converters` directly — all logic (recipes, throughput, era scaling)
 * lives ONLY in converters.ts, testable without UI/DOM (N1). The number is
 * DELIBERATELY BRUTTO (nominal throughput, not reduced for this turn's actual
 * input availability).
 * CORRECTION (Evaluator N3, round 1; fixed by `9482117f`,
 * `P-HUD-KONWERTER-DOPASOWANIE-BUDYNKI-NIESPOJNE`): the building↔recipe matching
 * here now MATCHES the empire HUD counter's (`empireConverterResourceRatesForOwner`
 * in main.ts) — both consistent with the ENGINE (`runConverter`/
 * `converterBuildingIdForRecipe`). Before `9482117f` the HUD dropped some
 * recipes (Iron/Great Foundry); that is now fixed.
 */
function buildingConverterProductionDisplay(
  def: BuildingDef,
  city: City,
  data: GameData,
): { consumed: Record<string, number>; produced: Record<string, number> } | null {
  const era = cfg.getEpoch?.(city.ownerId) ?? 1;
  const difficulty = cfg.difficulty ?? 'normal';
  const rawParams = data.econParams as unknown as RawConverterParamsJson;
  return converterProductionDisplayForBuilding(def.id, rawParams, difficulty, era);
}

/**
 * Formatuje jedną ilość wiersza produkcji: całkowite bez przecinka (np. „50"),
 * niecałkowite z 1 miejscem po przecinku po polsku (np. Ruda cyny 2,5 → „2,5",
 * nie zaokrąglone `Math.round` do „3" — N4, Maciej werdykt runda 1).
 * / EN: formats one production-row amount: integers with no decimal (e.g. "50"),
 * non-integers with 1 Polish decimal place (e.g. Tin ore 2.5 → "2,5", not
 * rounded to "3" — N4).
 */
function formatConverterAmount(v: number): string {
  const r1 = Math.round(v * 10) / 10;
  return Number.isInteger(r1) ? String(r1) : fmtDecPl(r1, 1);
}

/**
 * Wiersz HTML „bilansu produkcji" konwertera — wejścia na pomarańczowo, wyjście
 * na zielono (N6, Maciej werdykt runda 1: odcień wejść odróżnialny od koloru
 * utrzymania `bld-owned-upkeep`, plus prefiks „Prod.:" — rozdzielenie
 * SEMANTYCZNE, nie tylko strukturalne, „kosztu utrzymania" od „kosztu
 * produkcji"). Decyzja prowizoryczna orkiestratora pod presją czasu (Maciej
 * upoważnił pracę autonomiczną bez ABC) — może zostać odwrócona na jego słowo.
 */
function formatConverterProductionRowHtml(
  display: { consumed: Record<string, number>; produced: Record<string, number> },
  compact: boolean,
): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(display.consumed)) {
    const r1 = Math.round(v * 10) / 10;
    if (r1 <= 0) continue;
    const amtTxt = formatConverterAmount(v);
    const txt = resourceAmountChipHtml(k, `−${amtTxt}`, compact ? '' : '/t');
    parts.push(`<span class="bld-owned-conv-in">${txt}</span>`);
  }
  for (const [k, v] of Object.entries(display.produced)) {
    const r1 = Math.round(v * 10) / 10;
    if (r1 <= 0) continue;
    const amtTxt = formatConverterAmount(v);
    const txt = resourceAmountChipHtml(k, `+${amtTxt}`, compact ? '' : '/t');
    parts.push(`<span class="bld-owned-conv-out">${txt}</span>`);
  }
  if (parts.length === 0) return '';
  return `<span class="bld-owned-conv-label">Prod.:</span>` + parts.join(compact ? ' ' : ' · ');
}

type BuildingReqChipKind = 'tech' | 'stock' | 'other';

interface BuildingReqChip {
  label: string;
  met: boolean;
  iconHtml?: string;
  kind: BuildingReqChipKind;
}

function buildingLocationRequirementMet(
  lokalizacja: 'stolica' | 'region' | undefined,
  isCapital: boolean | undefined,
): boolean {
  if (lokalizacja === 'stolica') return isCapital === true;
  if (lokalizacja === 'region') return isCapital === false;
  return true;
}

/** Warunki budowy z oceną spełnienia (niebieski = OK, czerwony = brak). */
function buildingRequirementChips(
  def: BuildingDef,
  city: City | undefined,
  data: GameData,
  ctx: AvailabilityContext,
  unlockedTechs: readonly string[],
): BuildingReqChip[] {
  const chips: BuildingReqChip[] = [];
  const techSet = new Set(unlockedTechs);
  const built = ctx.builtBuildingIds ?? [];
  const buildings = data.buildings;
  const pool = city !== undefined
    ? ownerSurowcePoolFor(city)
    : (ctx.empireResourceStock ?? {});

  const tech = (def.techUnlock ?? '').trim();
  if (tech && tech !== '-' && tech !== '—') {
    const steps = missingTechSteps(data, tech, techSet);
    const met = steps.length === 0;
    chips.push({
      label: met ? tech : steps.join(' → '),
      met,
      iconHtml: techIconHintSpan(tech, 14, { inheritColor: true }),
      kind: 'tech',
    });
  }

  const parentId = def.upgradeFrom?.trim();
  if (parentId && def.upgradeSkip === true) {
    // Łańcuch fortyfikacji z przeskokiem: poprzednik NIE jest wymagany (budowa od zera jest dozwolona).
    const parentName = parentBuildingName(data, parentId) ?? parentId;
    chips.push({ label: `Awans z: ${parentName} (opcjonalnie)`, met: true, kind: 'other' });
  } else if (parentId) {
    const parentName = parentBuildingName(data, parentId) ?? parentId;
    const met = built.includes(parentId)
      || isBuildingSupersededByUpgrade(parentId, built, buildings);
    chips.push({ label: `Rozbudowa: ${parentName}`, met, kind: 'other' });
  }

  const cityPrereq = CITY_BUILDING_PREREQ[def.id];
  if (cityPrereq) {
    const ids = typeof cityPrereq === 'string' ? [cityPrereq] : [...cityPrereq];
    const names = ids.map(id => findBuildingDef(data, id)?.nazwa ?? humanizeId(id));
    const met = cityBuildingPrereqMet(
      cityPrereq, built, buildings, isBuildingSupersededByUpgrade,
    );
    const label = names.length > 1
      ? `W mieście: ${names.join(' lub ')}`
      : `W mieście: ${names[0]}`;
    chips.push({ label, met, kind: 'other' });
  }

  if (WATER_ACCESS_BUILDING_IDS.has(def.id)) {
    chips.push({
      label: 'Wybrzeże lub rzeka przy mieście',
      met: ctx.cityHasCoastOrRiver === true,
      kind: 'other',
    });
  }

  // R-WEB-MILL-RIVER-ONLY-GATE-Q1: młyn — blokada z tekstem „wymaga rzeki" (morze/jezioro nie wystarcza).
  if (RIVER_ONLY_BUILDING_IDS.has(def.id)) {
    chips.push({
      label: 'Wymaga rzeki przy mieście',
      met: ctx.cityHasRiver === true,
      kind: 'other',
    });
  }

  if (def.lokalizacja === 'stolica' || def.lokalizacja === 'region') {
    chips.push({
      label: def.lokalizacja === 'stolica' ? 'Tylko stolica' : 'Tylko poza stolicą',
      met: buildingLocationRequirementMet(def.lokalizacja, ctx.isCapital),
      kind: 'other',
    });
  }

  const stockCost = buildingStockCost(def);
  for (const [k, need] of Object.entries(stockCost)) {
    const have = pool[k] ?? 0;
    chips.push({
      label: ` w magazynie (masz ${have})`,
      iconHtml: resourceAmountChipHtml(k, `${need}`),
      met: have >= need,
      kind: 'stock',
    });
  }

  const LABEL_STOCK_KEY: Record<string, string> = {
    Drewno: 'drewno', Kamień: 'kamien', Glina: 'glina', Ruda: 'ruda',
    Żelazo: 'zelazo', Stal: 'stal', Brąz: 'braz', Sól: 'sol', Cegła: 'cegla',
    Ceramika: 'ceramika', Złoto: 'zloto', Koń: 'kon',
  };
  for (const label of buildingRequiredActiveLabels(def)) {
    const asciiKey = LABEL_STOCK_KEY[label];
    const have = asciiKey ? (pool[asciiKey] ?? 0) : 0;
    const met = empireResourceLabelSatisfied(
      label, undefined, ctx.empireBuiltIds ?? built, pool, def.id,
    );
    chips.push({
      label: `${label} w magazynie państwa (masz ${have})`,
      met,
      kind: 'stock',
    });
  }

  const accessReq = (def.wymagania && !isEmptyDataVal(def.wymagania)) ? String(def.wymagania) : '';
  if (accessReq && chips.length === 0) {
    chips.push({ label: accessReq, met: false, kind: 'other' });
  }

  return chips;
}

/** Czy gracz może TERAZ kliknąć Buduj — wszystkie chipy wymagań spełnione (tech, magazyn…). */
export function buildingCanBuildNow(
  def: BuildingDef,
  city: City,
  data: GameData,
  ctx: AvailabilityContext,
  techs: readonly string[],
): boolean {
  const chips = buildingRequirementChips(def, city, data, ctx, techs);
  return chips.length === 0 || chips.every(c => c.met);
}

/**
 * Sortuje pulę budynków: najpierw te, które można wybudować teraz, potem zablokowane
 * (np. brak surowców w magazynie). W obrębie tieru zachowuje kolejność wejściową
 * (koszt → nazwa z buildableProduction).
 */
function sortProductionItemsByBuildability(
  items: readonly ProductionItem[],
  city: City,
  data: GameData,
  ctx: AvailabilityContext,
  techs: readonly string[],
): ProductionItem[] {
  const buildable: ProductionItem[] = [];
  const blocked: ProductionItem[] = [];
  for (const item of items) {
    const def = findBuildingDef(data, item.id);
    if (def && buildingCanBuildNow(def, city, data, ctx, techs)) buildable.push(item);
    else blocked.push(item);
  }
  return [...buildable, ...blocked];
}

function buildingReqChipSpan(chip: Pick<BuildingReqChip, 'label' | 'met' | 'iconHtml'>): string {
  const cls = chip.met ? 'bld-req-chip met' : 'bld-req-chip unmet';
  return `<span class="${cls}">${chip.iconHtml ?? ''}${chip.label}</span>`;
}

function buildingRequirementChipsHtml(chips: BuildingReqChip[]): string {
  return chips.map(c => buildingReqChipSpan(c)).join('');
}

const BUILDING_REQ_SECTION_LABELS: Record<BuildingReqChipKind, string> = {
  tech: 'Wymagane badania',
  stock: 'Wymagane surowce',
  other: 'Wymagane warunki',
};

function appendBuildingRequirementChipSections(parent: HTMLElement, chips: BuildingReqChip[]): boolean {
  if (chips.length === 0) return false;
  const groups: BuildingReqChipKind[] = ['tech', 'stock', 'other'];
  for (const kind of groups) {
    const group = chips.filter(c => c.kind === kind);
    if (group.length === 0) continue;
    parent.appendChild(el('div', 'bld-infocard-eyebrow req', BUILDING_REQ_SECTION_LABELS[kind]));
    const wrap = el('div', 'bld-infocard-chips');
    wrap.innerHTML = buildingRequirementChipsHtml(group);
    parent.appendChild(wrap);
  }
  return true;
}

function appendBuildingRequirementsBlock(
  parent: HTMLElement,
  def: BuildingDef,
  city: City | undefined,
  data: GameData,
  ctx: AvailabilityContext,
  unlockedTechs: readonly string[],
): boolean {
  const chips = buildingRequirementChips(def, city, data, ctx, unlockedTechs);
  return appendBuildingRequirementChipSections(parent, chips);
}

function parentBuildingName(data: GameData, upgradeFromId: string | undefined): string | null {
  const id = upgradeFromId?.trim();
  if (!id) return null;
  return findBuildingDef(data, id)?.nazwa ?? humanizeId(id);
}

/** Karta infografiki budynku (Design Poziom B · 2026-07-05). */
function buildBuildingInfocard(
  def: BuildingDef,
  data: GameData,
  opts?: {
    locked?: boolean;
    lockHint?: string;
    readyTag?: string;
    item?: ProductionItem;
    praca?: number;
    skarb?: number;
    buildLabel?: 'Buduj' | 'Ulepsz';
    upgrade?: boolean;
    city?: City;
    ctx?: AvailabilityContext;
    techs?: readonly string[];
  },
): HTMLDivElement {
  const card = el('div', 'bld-infocard');
  if (opts?.locked) card.classList.add('is-catalog-locked');

  const hd = el('div', 'bld-infocard-hd');
  const ic = el('div', 'bld-infocard-ic');
  fillIconElement(ic, buildingIconHtml(def));
  hd.appendChild(ic);
  const titWrap = el('div');
  titWrap.style.cssText = 'flex:1;min-width:0;';
  titWrap.innerHTML = `<div class="bld-infocard-title">${def.nazwa}</div>`;
  if (def.kategoria) {
    const cat = el('span', 'bld-infocard-cat');
    cat.textContent = def.kategoria;
    titWrap.appendChild(cat);
  }
  hd.appendChild(titWrap);
  card.appendChild(hd);

  const bd = el('div', 'bld-infocard-bd');
  // DAJE (efekty) — bonusy budynku, wyraźnie oddzielone od tego, co jest WYMAGANE do budowy
  // (Maciej 2026-07-24: gracz musi wiedzieć, czego mu brakuje i dlaczego nie może budować).
  const displayLevel = buildingUiDisplayLevel(def, opts?.city);
  const chipsHtml = buildingBonusChipsHtml(def, data.buildings, 3, displayLevel);
  if (chipsHtml) {
    bd.appendChild(el('div', 'bld-infocard-eyebrow', 'Daje'));
    const chips = el('div', 'bld-infocard-chips');
    chips.innerHTML = chipsHtml;
    bd.appendChild(chips);
  }
  // WYMAGANE — badania / budynki / surowce (niebieski = spełnione, czerwony = brak).
  const techs = opts?.techs ?? (opts?.city ? (cfg.getUnlockedTechs?.(opts.city.ownerId) ?? []) : []);
  const ctx = opts?.ctx ?? (opts?.city ? productionCtxForCity(opts.city) : undefined);
  const hasReqBlock = ctx
    ? appendBuildingRequirementsBlock(bd, def, opts?.city, data, ctx, techs)
    : false;
  if (!hasReqBlock) {
    const stockChipsHtml = buildingStockCostChipsHtml(def, opts?.city);
    const accessReq = (def.wymagania && !isEmptyDataVal(def.wymagania)) ? String(def.wymagania) : '';
    if (stockChipsHtml) {
      bd.appendChild(el('div', 'bld-infocard-eyebrow req', BUILDING_REQ_SECTION_LABELS.stock));
      const stockChips = el('div', 'bld-infocard-chips');
      stockChips.innerHTML = stockChipsHtml;
      bd.appendChild(stockChips);
    }
    if (accessReq) {
      bd.appendChild(el('div', 'bld-infocard-eyebrow req', BUILDING_REQ_SECTION_LABELS.other));
      const acc = el('div', 'bld-infocard-req-access');
      acc.textContent = '⛰️ ' + accessReq;
      bd.appendChild(acc);
    }
  }

  const parentName = parentBuildingName(data, def.upgradeFrom);
  if (parentName) {
    const upg = el('div', 'bld-infocard-upg');
    upg.innerHTML = `<span style="color:var(--gold);font-size:1.1em;line-height:1;">↗</span>` +
      `<span>Rozbudowa z <span style="color:var(--gold);">${parentName}</span></span>`;
    bd.appendChild(upg);
  }

  const ft = el('div', 'bld-infocard-ft');
  const era = el('span', 'bld-infocard-era');
  era.innerHTML = `<span class="bld-infocard-era-dot"></span>Epoka ${epochLabelNum(def.epokaWejscia).toLowerCase()}`;
  ft.appendChild(era);
  const upkeepLine = formatBuildingUpkeepRowHtml(buildingUpkeepDisplay(def, 1), true);
  if (upkeepLine !== BUILDING_UPKEEP_ZERO_LABEL) {
    const up = el('span', 'bld-infocard-upkeep');
    up.innerHTML = upkeepLine;
    // R-WEB-UI-GARRISON-UPKEEP-TOOLTIP-EXPLAIN-Q1: stopka karty — to samo wyjaśnienie co w liście miasta.
    up.title = buildingUpkeepExplanation(buildingUpkeepBreakdown(def as unknown as BuildingRecord, 1)) ?? 'Utrzymanie co turę';
    ft.appendChild(up);
  }
  const ftR = el('span');
  ftR.textContent = def.maksPoziom > 1 ? `max ${def.maksPoziom} poz.` : 'bez upgrade';
  if (parentName) {
    ftR.innerHTML = def.techUnlock && !isEmptyDataVal(def.techUnlock)
      ? `${techIconHintSpan(def.techUnlock, 12)}${String(def.techUnlock)}`
      : '↗ upgrade';
  }
  ft.appendChild(ftR);
  bd.appendChild(ft);

  if (opts?.item && opts.city) {
    const act = el('div', 'bld-infocard-actions');
    const e = etaTurns(opts.item.koszt, 0, buildingWorkPerTurnForCity(opts.city, opts.praca ?? 0));
    const workIc = cityPanelChipIconWrap('res-work', 12);
    const cost = el('div', 'bld-infocard-cost');
    cost.innerHTML = `${opts.item.koszt}${workIc}${e !== null ? ' · ~' + e + ' ' + tury(e) : ''}`;
    act.appendChild(cost);
    const btnWrap = el('div', 'civ-v-bld-btns');
    appendBuildActionButtons(btnWrap, opts.city, opts.item, opts.skarb, opts.buildLabel ?? 'Buduj', opts.upgrade);
    act.appendChild(btnWrap);
    bd.appendChild(act);
  } else if (opts?.readyTag) {
    const tag = el('div', 'bld-catalog-ready-tag');
    tag.textContent = opts.readyTag;
    bd.appendChild(tag);
  } else if (opts?.lockHint && !hasReqBlock) {
    const lock = el('div', 'bld-infocard-lock');
    lock.innerHTML = opts.lockHint;
    bd.appendChild(lock);
  }

  card.appendChild(bd);
  return card;
}

const EPOCH_LABEL: Record<number, string> = { 1: 'Kamień', 2: 'Brąz', 3: 'Żelazo' };

function epochLabelNum(n: number): string {
  return EPOCH_LABEL[n] ?? `Epoka ${n}`;
}

/** Świątynia/kolumny — emblemat „Cuda świata” (KANON 1E, ten sam glif co dawny toolbar). */
function isEmptyDataVal(v: unknown): boolean {
  return v == null || v === '' || v === '—' || v === '-';
}

/**
 * Ukrywa wewnętrzne notatki decyzyjne (PYTANIE/DECYZJA/DEC-...) przed graczem, gdy CAŁA
 * notatka jest wewnętrzna (nic legalnego do pokazania). Odniesienia „ABC-<numer>:"
 * współistniejące z legalnym tekstem w tej samej notatce (np. „kończy Epokę 1; ABC-7:
 * Popalnia brązu na mapie") NIE mają trafiać tutaj — patrz `stripInlineDevAnnotations()`
 * niżej i P-TECH-UWAGI-WYCIEK-CITYPANEL-Q1 runda 2.
 */
function isDevOnlyPlayerText(text: string): boolean {
  const t = text.trim();
  return /^PYTANIE\s+\d+/i.test(t)
    || /^DECYZJA\b/i.test(t)
    || /^DEC-\d{8}/i.test(t)
    || /\bpatrz\s+unit-building-bonuses/i.test(t);
}

/**
 * NAPRAWA (P-TECH-UWAGI-WYCIEK-CITYPANEL-Q1, runda 2): runda 1 dodała rozpoznawanie
 * wzorca „ABC-<numer>" do `isDevOnlyPlayerText()` (funkcja odrzucająca CAŁĄ notatkę),
 * co spowodowało REGRES — dla `tech.json` Brązownictwo, Uwagi = „kończy Epokę 1; ABC-7:
 * Popalnia brązu na mapie", cała notatka znikała graczowi, w tym legalna część „kończy
 * Epokę 1", nie tylko dev-adnotacja „ABC-7: ...". Naprawa: wzorzec „ABC-<numer>:" (wraz z
 * otaczającą interpunkcją, np. „; ABC-7: ...", aż do końca zdania/stringa) jest tu
 * WYCINANY, a reszta notatki (legalny tekst) zostaje — analogicznie do już istniejącego
 * wzorca „PYTANIE ...=.../(Maciej daty)" niżej.
 *
 * NAPRAWA 2 (P-BUDYNKI-UWAGI-ABC-CZESCIOWY-WYCIEK-Q1): dwie dodatkowe klasy wycieku,
 * potwierdzone realnymi wpisami `uwagi` w `buildings.json`:
 *
 * 1. Partial-strip do pierwszej kropki — powyższy regex `[^.]*\.?` wycinał notatkę dev
 *    tylko do PIERWSZEGO zdania, więc notatka wielozdaniowa (np. Port, linia ok. 442:
 *    „ABC-20 B: ... . LANCUCH W GORE: ... . Pole 'przyrost' ... martwe. Budowla portowa
 *    ...") zostawiała środkowe zdania dev-tekstu graczowi. Naprawa: gdy w całym tekście
 *    są ≥2 kropki, adnotację „ABC-<numer>:" wycinamy od jej początku AŻ DO POCZĄTKU
 *    OSTATNIEGO zdania całego tekstu (traktowanego jako potencjalnie legalna końcówka),
 *    zamiast tylko do najbliższej kropki — patrz `boundary` niżej. Gdy marker sam
 *    znajduje się w tym ostatnim zdaniu (albo kropek jest <2), zachowanie jest identyczne
 *    jak dawniej (wycięcie tylko jednego zdania z markerem) — zero regresu dla
 *    dotychczasowych, jednozdaniowych przypadków (w tym wszystkie istniejące wpisy
 *    `tech.json`).
 * 2. Brak dwukropka po numerze ABC — adnotacje parentetyczne w stylu „(merge bez zmian,
 *    ABC-21 B)." (numer ABC na KOŃCU nawiasu, bez dwukropka zaraz po nim) w ogóle nie
 *    pasowały do wzorca `ABC-\d+...\s*:`. Naprawa: osobny krok wycina W CAŁOŚCI każdy
 *    nawias `(...)`, który zawiera gdziekolwiek w środku wzorzec „ABC-<numer>[litera]"
 *    — niezależnie od pozycji dwukropka (a właściwie jego braku) wewnątrz nawiasu.
 */
function stripInlineDevAnnotations(text: string): string {
  let out = text
    .replace(/^PYTANIE\s+\d+\s*=\s*[ABC]\s*\([^)]*\)\s*:?\s*/i, '')
    .replace(/\bPYTANIE\s+\d+\s*=\s*[ABC]\s*\([^)]*\)/gi, '')
    .replace(/\(Maciej\s+\d{4}-\d{2}-\d{2}\)/g, '')
    .replace(/\bdecyzj[aą]\s+Maciej\s+\d{4}-\d{2}-\d{2}/gi, '')
    // Adnotacja ABC- w nawiasie, NIEZALEŻNIE od pozycji dwukropka (a właściwie jego
    // braku) w środku, np. „(merge bez zmian, ABC-21 B)." — cały nawias wycinany.
    .replace(/\s*\([^()]*\bABC-\d+(?:\s?[A-Za-z])?\b[^()]*\)/gi, '');

  // Adnotacja ABC- z dwukropkiem: „ABC-<numer>[litera]: ...". Może obejmować więcej niż
  // jedno zdanie (ciąg dev-tekstu bez własnego markera w kolejnych zdaniach — patrz opis
  // NAPRAWA 2 pkt 1 wyżej). Wycinamy od początku markera (wraz z otaczającą interpunkcją)
  // do początku OSTATNIEGO zdania całego tekstu — chyba że marker sam jest w tym ostatnim
  // zdaniu (albo kropek jest <2), wtedy jak dawniej: tylko to jedno zdanie z markerem.
  const leadRe = /[\s;,.]*\bABC-\d+(?:\s?[A-Za-z])?\s*:\s*/i;
  const m = leadRe.exec(out);
  if (m) {
    const spanStart = m.index;
    const markerStart = out.indexOf('ABC-', spanStart);
    const dots = [];
    for (let i = 0; i < out.length; i++) if (out[i] === '.') dots.push(i);
    // Początek ostatniego zdania = tuż po przedostatniej kropce; przy <2 kropkach cały
    // tekst liczy się jako „ostatnie zdanie" (boundary=0 -> zawsze stara ścieżka niżej).
    const secondLastDot = dots.length >= 2 ? dots[dots.length - 2] : undefined;
    const boundary = secondLastDot !== undefined ? secondLastDot + 1 : 0;
    if (markerStart < boundary) {
      out = out.slice(0, spanStart) + ' ' + out.slice(boundary);
    } else {
      out = out.replace(/[\s;,.]*\bABC-\d+(?:\s?[A-Za-z])?\s*:\s*[^.]*\.?/i, ' ');
    }
  }

  return out
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function playerFacingNote(text: string | null | undefined): string | null {
  if (!text || isEmptyDataVal(text)) return null;
  const raw = String(text).trim();
  if (isDevOnlyPlayerText(raw)) return null;
  const cleaned = stripInlineDevAnnotations(raw);
  return cleaned || null;
}

/**
 * Mały medalion ikony technologii (14px) do wklejenia w tekst-podpowiedzi (innerHTML).
 * Klikalny link do karty podglądu technologii (`showTechDiscoveryNotice(..., kind:'preview')`)
 * — ta sama karta co w hubie badań / drzewku tech (R-FEATURE-KARTY-ENCYKLOPEDIA-CIVPEDIA-Q1
 * faza 1). Klik obsłużony przez delegację na `document` (`bindTechHintLinkDelegation`
 * niżej), bo ten span jest wklejany jako string przez `innerHTML` w wielu miejscach karty
 * miasta — nie ma tu bezpośredniego uchwytu DOM w momencie tworzenia.
 */
function techIconHintSpan(
  techName: string | null | undefined,
  sizePx = 14,
  opts?: { inheritColor?: boolean },
): string {
  if (!techName) return '';
  const svg = techIconSvg(techName, sizePx);
  if (!svg) return '';
  const icCls = 'cp-tech-hint-link' + (opts?.inheritColor ? ' bld-req-tech-ic' : '');
  const color = opts?.inheritColor ? 'currentColor' : 'var(--gold)';
  return `<span class="${icCls}" data-tech-hint-name="${techName}" role="button" tabindex="0" `
    + `title="Podgląd karty technologii" aria-label="Podgląd karty: ${techName}" `
    + `style="display:inline-flex;width:${sizePx}px;height:${sizePx}px;vertical-align:-3px;margin-right:4px;color:${color};cursor:pointer;">${svg}</span>`;
}

let techHintLinkDelegationBound = false;

/**
 * Jednorazowa delegacja kliknięcia/klawiatury na `document` dla ikon-linków z
 * `techIconHintSpan()` — otwiera tę samą kartę podglądu co hub badań i drzewko tech.
 * Bezpieczne wołanie wielokrotne (flaga chroni przed podwójnym bindowaniem).
 */
function bindTechHintLinkDelegation(): void {
  if (techHintLinkDelegationBound) return;
  techHintLinkDelegationBound = true;
  const openPreview = (techName: string): void => {
    showTechDiscoveryNotice({ techName, eraIndex: 1, kind: 'preview' });
  };
  document.addEventListener('click', (e: MouseEvent) => {
    const link = (e.target as Element | null)?.closest('.cp-tech-hint-link');
    if (!link) return;
    const name = link.getAttribute('data-tech-hint-name');
    if (!name) return;
    e.stopPropagation();
    openPreview(name);
  });
  document.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const link = (e.target as Element | null)?.closest('.cp-tech-hint-link');
    if (!link) return;
    const name = link.getAttribute('data-tech-hint-name');
    if (!name) return;
    e.preventDefault();
    e.stopPropagation();
    openPreview(name);
  });
}
bindTechHintLinkDelegation();

function unitExtraField(u: UnitDef, key: string): string | number | null {
  const v = (u as unknown as Record<string, unknown>)[key];
  if (isEmptyDataVal(v)) return null;
  return v as string | number;
}

/**
 * Pełny łańcuch wymaganych technologii (rekurencyjnie, wszystkie gałęzie AND) — do
 * podglądu w karcie budynku i do oceny „spełnione/niespełnione".
 * NAPRAWA (P-TARGOWISKO-BLEDNA-BRAMKA-BADAN, 2026-08-12): pole „Wymaga (prereq)" bywa
 * listą złączoną „+" (np. „Garncarstwo + Rolnictwo + Oswojenie zwierząt" dla Wymiany).
 * Stara wersja traktowała cały ten napis jako JEDNĄ nazwę technologii (bez rozbicia po
 * „+"), więc getTechDef() jej nie znajdował, a ten sztuczny wpis nigdy nie trafiał do
 * zbioru zbadanych — karta budynku pokazywała czerwono nawet gdy gracz miał wszystkie
 * trzy techy. Naprawa: parsePrerequisites (research.ts, ta sama funkcja co silnik badań)
 * rozbija listę na pojedyncze nazwy i rekurencyjnie odwiedza KAŻDĄ z nich (AND), nie
 * tylko pierwszą.
 * EN: „Wymaga (prereq)" can be a „+"-joined list (e.g. "Garncarstwo + Rolnictwo +
 * Oswojenie zwierząt" for Wymiana). The old version treated the whole string as a
 * SINGLE tech name (no "+" split), so getTechDef() never found it and that synthetic
 * entry could never be marked as researched — the building card showed red even when
 * the player had all three techs. Fix: parsePrerequisites (research.ts, the same
 * function the research engine uses) splits the list and recursively visits EVERY
 * entry (AND), not just the first.
 */
function techPrereqChain(data: GameData, techName: string): string[] {
  const chain: string[] = [];
  const seen = new Set<string>();

  function visit(name: string): void {
    const trimmed = name.trim();
    if (!trimmed || isEmptyDataVal(trimmed) || seen.has(trimmed)) return;
    seen.add(trimmed);
    const t = getTechDef(data, trimmed);
    const prereqRaw = t?.['Wymaga (prereq)'];
    if (prereqRaw && !isEmptyDataVal(prereqRaw)) {
      for (const p of parsePrerequisites(String(prereqRaw))) {
        visit(p);
      }
    }
    chain.push(trimmed);
  }

  visit(techName);
  return chain;
}

function appendDetailSection(card: HTMLElement, title: string): void {
  const s = el('div', 'dc-section');
  s.innerHTML = cpInlineIcons(title);
  card.appendChild(s);
}

/** Kafelek sekcji w karcie szczegółów budynku (hover / panel boczny). */
function beginBuildingDetailTile(card: HTMLElement, title: string): HTMLElement {
  const tile = el('div', 'bld-detail-tile');
  const hd = el('div', 'bld-detail-tile-hd');
  hd.innerHTML = cpInlineIcons(title);
  tile.appendChild(hd);
  const bd = el('div', 'bld-detail-tile-bd');
  tile.appendChild(bd);
  card.appendChild(tile);
  return bd;
}

function appendDetailGridIn(parent: HTMLElement): HTMLDivElement {
  const g = el('div', 'dc-grid');
  parent.appendChild(g);
  return g;
}

function appendDetailGrid(card: HTMLElement): HTMLDivElement {
  const g = el('div', 'dc-grid');
  card.appendChild(g);
  return g;
}

function gridDetailRow(grid: HTMLElement, label: string, val: string | null | undefined, hint?: string): void {
  if (!val || isEmptyDataVal(val)) return;
  const lEl = el('span', 'dc-l');
  lEl.innerHTML = cpInlineIcons(label);
  grid.appendChild(lEl);
  const vEl = el('span', 'dc-v');
  if (hint) vEl.title = hint;
  vEl.innerHTML = cpInlineIcons(val);
  grid.appendChild(vEl);
}

function appendDetailAlgo(card: HTMLElement, title: string, steps: string[]): void {
  appendDetailSection(card, title);
  for (let i = 0; i < steps.length; i++) {
    const line = el('div', 'dc-algo-step');
    line.innerHTML = cpInlineIcons(`${i + 1}. ${steps[i]}`);
    card.appendChild(line);
  }
}

function appendDetailFormula(card: HTMLElement, text: string): void {
  const f = el('div', 'dc-formula');
  f.innerHTML = cpInlineIcons(text);
  card.appendChild(f);
}

function appendTechDetailBlock(parent: HTMLElement, data: GameData, techName: string | null | undefined): void {
  if (!techName || isEmptyDataVal(techName)) {
    const g = appendDetailGridIn(parent);
    gridDetailRow(g, 'Technologia', 'Brak wymogu (startowa)');
    return;
  }
  const t = getTechDef(data, techName);
  const grid = appendDetailGridIn(parent);
  gridDetailRow(grid, 'Odblokowuje tech', `${techIconHintSpan(techName)}${techName}`);
  if (!t) return;

  if (t.Epoka) gridDetailRow(grid, 'Epoka tech', t.Epoka);
  if (t.Poziom != null) gridDetailRow(grid, 'Poziom drzewka', String(t.Poziom));
  if (t['Koszt nauki'] != null) gridDetailRow(grid, 'Koszt badania', `${t['Koszt nauki']}${naukaCostSuffix()}`);

  const chain = techPrereqChain(data, techName);
  if (chain.length > 1) {
    gridDetailRow(grid, 'Łańcuch wymagań', chain.map(n => `${techIconHintSpan(n, 12)}${n}`).join(' → '));
  } else {
    const prereq = t['Wymaga (prereq)'];
    if (prereq && !isEmptyDataVal(prereq)) {
      gridDetailRow(grid, 'Bezpośredni prereq', `${techIconHintSpan(String(prereq))}${String(prereq)}`);
    }
  }

  // R-WEB-CITYPANEL-TECH-TILE-DEAD-EFFECTS-Q1: wiersze tekstowe przechodzą przez WSPÓLNY filtr
  // efektów martwych (ten sam co karta odkrycia: `ukryte` z tech-cards-top5.json + budynki
  // suppressed / epoka > 3) — bez tego kafelek pokazywał np. „Teatr” przy Filozofii.
  const wymagaBudynek = filterDeadEffectText(t['wymagany budynek'], techName);
  if (wymagaBudynek) gridDetailRow(grid, 'Wymaga budynek', wymagaBudynek);
  if (t['Dostęp do surowca.'] && !isEmptyDataVal(t['Dostęp do surowca.'])) {
    gridDetailRow(grid, 'Surowiec (tech)', nazwyZListyId(String(t['Dostęp do surowca.'])));
  }
  const odblokowujeBudynek = filterDeadEffectText(t['Odblokowuje budynek'], techName);
  if (odblokowujeBudynek) gridDetailRow(grid, 'Odblokowuje budynek', odblokowujeBudynek);
  const odblokowujeSurowiec = filterDeadEffectText(t['Odblokowuje surowiec.'], techName);
  if (odblokowujeSurowiec) gridDetailRow(grid, 'Odblokowuje surowiec', nazwyZListyId(odblokowujeSurowiec));
  const terrainUnlock = (t as unknown as Record<string, unknown>)['Odblokowuje ulepszenie terenu'];
  const odblokowujePole = filterDeadEffectText(terrainUnlock == null ? null : String(terrainUnlock), techName);
  if (odblokowujePole) gridDetailRow(grid, 'Odblokowuje pole', odblokowujePole);
  const techNote = filterDeadEffectText(playerFacingNote(t.Uwagi), techName);
  if (techNote) gridDetailRow(grid, 'Uwagi tech', techNote);

  // T10 LINKOWANIE-KRZYZOWE: JEDEN nowy link wyjścia z tego wbudowanego bloku (celowo
  // NIE migrowanego do entityCards, patrz nagłówek funkcji) do PEŁNEJ karty technologii
  // (T3, `technologyAdapter.ts` + `renderEntityCard`) jako OSOBNY, zagnieżdżony overlay
  // — `openEntityCard('technology', slug, {mode:'dialog'})` korzysta z tego samego
  // `pushOverlay`/`popOverlay` (`escapeOverlayStack.ts`) co reszta kart, więc Esc na
  // wierzchu zamyka TYLKO tę nową kartę, karta budynku/jednostki pod spodem zostaje.
  // Wzorem `improvementRangeRow()` wyżej (`.dc-v.dc-v-btn`, T7b) — przycisk jako
  // WŁASNA wartość wiersza (`.dc-v`), nie jako `techIconHintSpan()` wstrzykiwany przez
  // `.innerHTML` (ikonka pozostaje jak dziś, osobno, w wierszu „Odblokowuje tech" wyżej).
  const techSlug = technologyIdFromName(techName);
  if (resolveTechnologyRow(techSlug) != null) {
    const lEl = el('span', 'dc-l');
    lEl.textContent = 'Pełna karta';
    grid.appendChild(lEl);
    const vBtn = el('button', 'dc-v dc-v-btn');
    vBtn.type = 'button';
    vBtn.textContent = 'Zobacz pełną kartę technologii →';
    vBtn.setAttribute('data-entity-kind', 'technology');
    vBtn.setAttribute('data-entity-id', techSlug);
    vBtn.addEventListener('click', () => openEntityCard('technology', techSlug, { mode: 'dialog' }));
    grid.appendChild(vBtn);
  }
}

const ENTITY_CARD_BUILDING_STYLE_ID = 'civ-city-panel-entity-card-css-v1';

/** Wstrzykuje `ENTITY_CARD_CSS` (bazowe style `.entity-card*` z `entityCards/renderer.ts`)
 * raz do dokumentu, plus lokalne dopasowanie szerokości karty (434px domyślnie) do
 * hover-docku panelu miasta (`HOVER_DETAIL_DOCK_W`=400px, `hoverDetailDock.ts`) i
 * pływającego tooltipu poza dockiem — bez tego karta (dziś renderowana przez wspólny
 * `renderEntityCard`) przycinałaby się w docku. Zaimplementowane TUTAJ (wewnątrz
 * `buildBuildingDetailCard`, jedynej funkcji z allowlisty T5 dotykającej stylów) zamiast
 * w głównym `ensureStyles()`/`css` template (poza allowlistą T5) — wzorem
 * `ensureUnitInfoCardStyles()` z T4 (`unitInfoCard.ts`), tylko wołane lazily przy
 * pierwszym zbudowaniu karty budynku zamiast osobnej eksportowanej funkcji. */
function ensureEntityCardBuildingStyles(): void {
  if (document.getElementById(ENTITY_CARD_BUILDING_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = ENTITY_CARD_BUILDING_STYLE_ID;
  style.textContent = `${ENTITY_CARD_CSS}
.civ-hover-detail-content .entity-card,
.civ-hover-detail-float .entity-card{width:100%;max-width:100%;box-sizing:border-box;}
/* P-CIVPEDIA-KARTY-LINKI-NIEOSTYLOWANE-REGRES-T10-Q1 (trzeci komponent ze zgloszenia).
   Sekcje "Technologie"/"Uwagi" tej karty buduje beginBuildingDetailTile() +
   appendTechDetailBlock() (.bld-detail-tile*, .dc-grid, .dc-l, .dc-v, .dc-note) — czyli
   STARY, wbudowany renderer panelu miasta, swiadomie NIE migrowany do entityCards.
   Caly jego CSS jest jednak zapisany WYLACZNIE pod selektorami zakotwiczonymi w klasie
   detail-card (.civ-detail-scope .detail-card .dc-grid, .civ-cs .detail-card .dc-grid,
   linie ~2529 i ~2618) — a karta z T5/T6 dostaje tylko bld-detail-card/unit-detail-card
   dopiete do .entity-card (stary _legacyBuildBuildingDetailCard tworzyl div o klasach
   "detail-card bld-detail-card", migracja te klase zgubila). Efekt: .dc-grid zostawal
   zwyklym blokiem, a .dc-l/.dc-v inline'owymi spanami bez odstepu — pola zlewaly sie
   w jeden ciag ("Odblokowuje techObrobka drewnaEpoka techKamienPoziom drzewka...").
   Nie dopinamy klasy detail-card (nalozylaby drugie tlo/ramke/padding na i tak juz
   oprawiona .entity-card — podwojna ramka), tylko odtwarzamy TE SAME reguly siatki i
   kafla pod selektorem .entity-card.bld-detail-card, w jednostkach px pasujacych do
   typografii karty encji (13px) zamiast em-ow starej karty (0.78em). */
.entity-card.bld-detail-card .bld-detail-tile{margin:0 14px 10px;padding:6px 9px 7px;
  background:rgba(0,0,0,.24);border:1px solid rgba(212,175,90,.18);border-radius:6px;
  box-shadow:inset 0 1px 0 rgba(232,216,138,.04);}
.entity-card.bld-detail-card .bld-detail-tile-hd{font-size:11px;font-weight:700;
  text-transform:uppercase;letter-spacing:.08em;color:#d4af5a;margin:0 0 4px;
  padding-bottom:3px;border-bottom:1px solid rgba(212,175,90,.2);}
.entity-card.bld-detail-card .dc-grid{display:grid;
  grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:2px 8px;margin-top:2px;
  font-size:13px;line-height:1.35;align-items:baseline;}
.entity-card.bld-detail-card .dc-l{min-width:0;word-break:break-word;
  color:var(--tg-text-muted,#9aa6b6);}
.entity-card.bld-detail-card .dc-v{min-width:0;word-break:break-word;}
.entity-card.bld-detail-card .dc-v .civ-cs-chip-ic-wrap,
.entity-card.bld-detail-card .dc-note .civ-cs-chip-ic-wrap{display:inline-flex;
  align-items:center;vertical-align:middle;margin-right:.08em;}
/* Link "Zobacz pelna karte technologii ->" (T10) — P-ENTITYCARD-LINKI-KRZYZOWE-NA-PRZYCISKI-Q1
   (kopia 3/3 .dc-v-btn): ten sam jezyk wizualny co linki krzyzowe w ENTITY_CARD_CSS, czyli
   od tego tematu PRZYCISK (1px zlota obwodka + ciemne tlo), nie zloty podkreslony link. */
.entity-card.bld-detail-card .dc-v-btn{-webkit-appearance:none;appearance:none;
  display:inline-block;justify-self:start;margin:0;padding:2px 10px;font:inherit;line-height:1.35;
  text-align:left;cursor:pointer;color:var(--tg-gold-primary,#e8d88a);text-decoration:none;
  border:1px solid rgba(232,216,138,.42);border-radius:var(--tg-radius-btn,8px);
  background:linear-gradient(180deg,#161c28,#0a0d14);
  box-shadow:inset 0 1px 0 rgba(232,216,138,.1);}
.entity-card.bld-detail-card .dc-v-btn:hover{color:#f4e6a8;border-color:var(--tg-gold-primary,#e8d88a);}
.entity-card.bld-detail-card .dc-v-btn:focus-visible{outline:2px solid var(--tg-focus-ring,var(--tg-gold-primary,#e8d88a));
  outline-offset:2px;}
.entity-card.bld-detail-card .dc-note{margin-top:4px;font-size:12px;line-height:1.35;
  color:var(--tg-text-muted,#9aa6b6);}`;
  document.head.appendChild(style);
}

/** Buduje kartę budynku przez `buildingAdapter` + wspólny `renderEntityCard`
 * (T5 MIGRACJA-KARTA-BUDYNKU-PANEL-MIASTA), zamiast własnego DOM-buildera — wzorem T3/T4.
 * Sekcje „Technologie"/„Uwagi" dopełnione TU (host), bo zależą od `data: GameData`/
 * `appendTechDetailBlock` — funkcji świadomie NIE migrowanej w tym kroku (plan
 * architektury §3 krok 2: `appendTechDetailBlock` zostaje nietknięta do T10, współdzielona
 * też z kartą jednostki). Adapter dostarcza WSZYSTKO, co da się policzyć z samego
 * `BuildingDef` + czystych funkcji `game/*` (patrz `buildingAdapter.ts` nagłówek). */
function buildBuildingDetailCardViaEntityCard(def: BuildingDef, data: GameData, city?: City): HTMLDivElement {
  ensureEntityCardBuildingStyles();
  const displayLevel = buildingUiDisplayLevel(def, city);
  const ownerId = city?.ownerId ?? 0;
  const cityState: BuildingCardCityState = {
    hasCity: city !== undefined,
    displayLevel,
    buildCostPace: cfg.getBuildingCostPace?.() ?? 'niski',
    difficulty: cfg.getDifficulty?.() ?? 'normal',
    ownerId,
    civBonusy: cfg.getCivBonusy?.(ownerId),
  };
  const built = buildingAdapter(def, { city: cityState });
  const card = renderEntityCard(built) as HTMLDivElement;
  card.classList.add('bld-detail-card');

  // --- Technologie / Uwagi — dopełnione TU (host), NIE w adapterze; patrz komentarz wyżej ---
  const techBody = beginBuildingDetailTile(card, 'Technologie');
  appendTechDetailBlock(techBody, data, def.techUnlock);

  return card;
}

/** Publiczna sygnatura BEZ ZMIAN. Próbuje ścieżkę entityCards (T5), fallback do starej
 * implementacji (`_legacyBuildBuildingDetailCard`) w razie wyjątku — wzorem T3/T4, dopóki
 * Final Control nie potwierdzi parytetu. */
function buildBuildingDetailCard(def: BuildingDef, data: GameData, city?: City): HTMLDivElement {
  try {
    return buildBuildingDetailCardViaEntityCard(def, data, city);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[cityPanel] buildBuildingDetailCard: błąd ścieżki entityCards, fallback do starej implementacji:', err);
    return _legacyBuildBuildingDetailCard(def, data, city);
  }
}

/** Stara implementacja (DOM-builder własny) — zachowana pod prywatną nazwą jako fallback
 * (wzorem `_legacyBuildUnitInfoCard`/`_legacyShowTechDiscoveryNotice`). ZERO zmian treści. */
function _legacyBuildBuildingDetailCard(def: BuildingDef, data: GameData, city?: City): HTMLDivElement {
  const card = el('div', 'detail-card bld-detail-card');
  const head = el('div', 'dc-h');
  head.appendChild(makeBuildingThumb(def));
  const ht = el('span');
  ht.textContent = def.nazwa;
  head.appendChild(ht);
  card.appendChild(head);

  const displayLevel = buildingUiDisplayLevel(def, city);

  const charBody = beginBuildingDetailTile(card, 'Charakterystyka');
  const gChar = appendDetailGridIn(charBody);
  gridDetailRow(gChar, 'Kategoria', def.kategoria);
  gridDetailRow(gChar, 'Epoka wejścia', epochLabelNum(def.epokaWejscia));
  gridDetailRow(gChar, 'Typ', def.wielokrotny ? 'Wielokrotny' : 'Unikalny w mieście');
  if (displayLevel > 1 || def.maksPoziom > 1) {
    gridDetailRow(
      gChar,
      'Poziom w tym mieście',
      city
        ? `L${displayLevel} (epoka miasta — jak liczy silnik)`
        : `L1 (podgląd; w mieście rośnie z epoką, max ${def.maksPoziom})`,
    );
  }

  const yieldBody = beginBuildingDetailTile(card, 'Plony i efekty (przychód na turę)');
  const gYield = appendDetailGridIn(yieldBody);
  let anyYield = false;
  for (const y of YIELD_BRAND) {
    const base = def.baza[y.key] ?? 0;
    const inc = def.przyrost[y.key] ?? 0;
    if (base !== 0 || inc !== 0) {
      anyYield = true;
      gridDetailRow(
        gYield,
        y.label,
        `${formatBuildingYieldDetailValue(base, inc, displayLevel)} ${yieldBrandIconHtml(y.brandId)}`,
      );
      const scale = formatBuildingYieldScaleRow(def, base, inc);
      if (scale) {
        gridDetailRow(gYield, `${y.label} — skala poziomów`, scale);
      }
    }
  }
  // Sciezki ulepszen jednostek (2026-07-25, druga tura -- suma lancucha
  // upgradeFrom): jak w buildingBonusChipsHtml powyzej -- mnoznik nie idzie juz
  // do Pracy, wiec pokazujemy PRAWDZIWY SKUMULOWANY efekt tylko dla 6
  // rozpoznanych budynkow (Pancerz / Parametry); dla reszty jest martwy -> ukryty.
  {
    const role = mnoznikRoleForBuildingId(def.id);
    if (role) {
      const cumulative = cumulativeMnoznikForBuildingId(def.id, data.buildings);
      if (cumulative !== 0) {
        anyYield = true;
        const label = role === 'pancerz' ? 'Pancerz (jednostki, trwale)' : 'Parametry poza Pancerzem (jednostki, trwale)';
        gridDetailRow(gYield, label, `+${cumulative}%`);
      }
    }
  }
  const defenseLine = buildingStructuralDefenseBonusLine(def.id);
  if (defenseLine) {
    anyYield = true;
    gridDetailRow(gYield, 'Obrona strukturalna', defenseLine);
  }
  if (!anyYield) gridDetailRow(gYield, 'Efekty', '—');

  const costBody = beginBuildingDetailTile(card, 'Koszty budowy i utrzymania');
  const gCost = appendDetailGridIn(costBody);
  const pace = cfg.getBuildingCostPace?.() ?? 'niski';
  const difficulty = cfg.getDifficulty?.() ?? 'normal';
  const ownerId = city?.ownerId ?? 0;
  const baseWork = itemCost('budynek', def.id, { buildings: data.buildings, units: data.units }, 1);
  const workCost = buildingWorkCost(baseWork, cfg.getCivBonusy?.(ownerId), pace, ownerId, difficulty);
  gridDetailRow(gCost, 'Koszt budowy (jednorazowy)', `${workCost} pkt Pracy ${cityPanelChipIconWrap('res-work', 14)}`);
  if (def.przyrostKosztu) {
    gridDetailRow(
      gCost,
      'Przyrost kosztu budowy',
      `+${def.przyrostKosztu} pkt Pracy ${cityPanelChipIconWrap('res-work', 14)} / poziom`,
    );
  }
  gridDetailRow(
    gCost,
    'Utrzymanie (co turę)',
    formatBuildingUpkeepGridValue(buildingUpkeepDisplay(def, 1)),
    // R-WEB-UI-GARRISON-UPKEEP-TOOLTIP-EXPLAIN-Q1: wiersz szczegółowej karty — ta sama podpowiedź.
    buildingUpkeepExplanation(buildingUpkeepBreakdown(def as unknown as BuildingRecord, 1)) ?? undefined,
  );
  if (def.przyrostUtrzymania) {
    gridDetailRow(
      gCost,
      'Przyrost utrzymania',
      `+${def.przyrostUtrzymania} pkt Pieniądza ${cityPanelChipIconWrap('res-treasury', 14)} / poziom`,
    );
  }
  const stockCostDetail = buildingStockCost(def);
  if (Object.keys(stockCostDetail).length > 0) {
    gridDetailRow(
      gCost,
      'Koszt surowcowy (jednorazowy)',
      Object.entries(stockCostDetail).map(([k, v]) => resourceAmountChipHtml(k, `${v}`)).join(' + ')
        + ' — z magazynu państwa',
    );
  }

  if (def.maksPoziom > 1) {
    const lvlBody = beginBuildingDetailTile(card, 'Poziomy');
    const gLvl = appendDetailGridIn(lvlBody);
    gridDetailRow(gLvl, 'Maks. poziom', String(def.maksPoziom));
    // Przytnij WYŚWIETLANIE do maksPoziom -- nazwyPoziomow bywa dłuższe w danych
    // (zarezerwowane pod przyszłe epoki), ale pokazujemy tylko realnie osiągalne.
    const names = def.nazwyPoziomow.slice(0, def.maksPoziom).filter(Boolean);
    if (names.length) gridDetailRow(gLvl, 'Nazwy', names.join(' → '));
  }

  if (def.wymagania && !isEmptyDataVal(def.wymagania)) {
    const reqBody = beginBuildingDetailTile(card, 'Wymagania budynku');
    const gReq = appendDetailGridIn(reqBody);
    gridDetailRow(gReq, 'Wymagania', def.wymagania);
  }

  const techBody = beginBuildingDetailTile(card, 'Technologie');
  appendTechDetailBlock(techBody, data, def.techUnlock);

  return card;
}

/**
 * Karta szczegółów budynku w zakładce Budowa — pełne info (bonusy, koszty,
 * utrzymanie, wymagania, epoka) w panelu bocznym po najechaniu / kliknięciu.
 * Na liście zostaje tylko ikona + nazwa + Buduj.
 */
function buildBuildingBuildTabDetailCard(
  def: BuildingDef,
  data: GameData,
  city: City | undefined,
  opts?: {
    item?: ProductionItem;
    praca?: number;
    skarb?: number;
    lockHint?: string;
    locked?: boolean;
    buildLabel?: 'Buduj' | 'Ulepsz';
    upgrade?: boolean;
    ctx?: AvailabilityContext;
    techs?: readonly string[];
  },
): HTMLDivElement {
  const card = buildBuildingDetailCard(def, data, city);

  const techs = opts?.techs ?? (city ? (cfg.getUnlockedTechs?.(city.ownerId) ?? []) : []);
  const ctx = opts?.ctx ?? (city ? productionCtxForCity(city) : undefined);
  let hasReqBlock = false;
  if (ctx) {
    const reqBody = beginBuildingDetailTile(card, 'Wymagane');
    const reqTile = reqBody.parentElement as HTMLElement;
    hasReqBlock = appendBuildingRequirementsBlock(reqBody, def, city, data, ctx, techs);
    if (hasReqBlock) {
      card.insertBefore(reqTile, card.children[1] ?? null);
    } else {
      reqTile.remove();
    }
  }

  if (opts?.lockHint && !hasReqBlock) {
    const lockBody = beginBuildingDetailTile(card, 'Niedostępne');
    const lockTile = lockBody.parentElement as HTMLElement;
    const lock = el('div', 'dc-note');
    lock.style.cssText = 'color:#d36b5e;font-style:normal;';
    lock.textContent = opts.lockHint;
    lockBody.appendChild(lock);
    card.insertBefore(lockTile, card.children[1] ?? null);
  }

  if (!hasReqBlock) {
    const stockChipsHtml = city ? buildingStockCostChipsHtml(def, city) : '';
    const accessReq = (def.wymagania && !isEmptyDataVal(def.wymagania)) ? String(def.wymagania) : '';
    if (stockChipsHtml) {
      const stockBody = beginBuildingDetailTile(card, BUILDING_REQ_SECTION_LABELS.stock);
      const chips = el('div', 'bld-infocard-chips');
      chips.innerHTML = stockChipsHtml;
      stockBody.appendChild(chips);
    }
    if (accessReq) {
      const accessBody = beginBuildingDetailTile(card, BUILDING_REQ_SECTION_LABELS.other);
      const acc = el('div', 'dc-note');
      acc.style.fontStyle = 'normal';
      acc.textContent = accessReq;
      accessBody.appendChild(acc);
    }
  }

  const displayLevel = city ? buildingUiDisplayLevel(def, city) : 1;
  const chipsHtml = buildingBonusChipsHtml(def, data.buildings, 3, displayLevel);
  if (chipsHtml) {
    const givesBody = beginBuildingDetailTile(card, 'Daje');
    const chips = el('div', 'bld-infocard-chips');
    chips.innerHTML = chipsHtml;
    givesBody.appendChild(chips);
  }

  const parentName = parentBuildingName(data, def.upgradeFrom);
  if (parentName) {
    const chainBody = beginBuildingDetailTile(card, 'Łańcuch');
    const note = el('div', 'dc-note');
    note.style.fontStyle = 'normal';
    note.textContent = `Rozbudowa z: ${parentName}`;
    chainBody.appendChild(note);
  }

  if (opts?.item && city && !opts.locked) {
    const act = el('div', 'bld-detail-actions');
    const e = etaTurns(opts.item.koszt, 0, buildingWorkPerTurnForCity(city, opts.praca ?? 0));
    const workIc = cityPanelChipIconWrap('res-work', 12);
    const cost = el('div', 'bld-infocard-cost');
    cost.style.cssText = 'flex:1 1 100%;margin-bottom:0.2em;';
    cost.innerHTML = `Koszt kolejki: ${opts.item.koszt}${workIc}${e !== null ? ' · ~' + e + ' ' + tury(e) : ''}`;
    act.appendChild(cost);
    const btnWrap = el('div', 'civ-v-bld-btns');
    appendBuildActionButtons(btnWrap, city, opts.item, opts.skarb, opts.buildLabel ?? 'Buduj', opts.upgrade);
    act.appendChild(btnWrap);
    card.appendChild(act);
  } else if (!opts?.locked && opts?.item) {
    const e = city
      ? etaTurns(opts.item.koszt, 0, buildingWorkPerTurnForCity(city, opts.praca ?? 0))
      : etaTurns(opts.item.koszt, 0, opts.praca ?? 0);
    const workIc = cityPanelChipIconWrap('res-work', 12);
    const note = el('div', 'dc-note');
    note.style.fontStyle = 'normal';
    note.textContent = `Koszt: ${opts.item.koszt} pracy${e !== null ? ' · ~' + e + ' ' + tury(e) : ''}`;
    card.appendChild(note);
  }

  return card;
}

function buildOwnedBuildingsDetailCard(city: City, data: GameData | null): HTMLDivElement {
  const card = el('div', 'detail-card');
  const built = cfg.getBuiltBuildingIds?.(city.id);
  card.appendChild(el('div', 'dc-h',
    `<span>Budynki w mieście${built ? ' (' + built.length + ')' : ''}</span>`));
  if (!data) {
    card.appendChild(el('div', 'dc-note', 'Brak danych gry'));
    return card;
  }
  if (!built || built.length === 0) {
    card.appendChild(el('div', 'dc-note', '(brak — zbuduj pierwszy)'));
    return card;
  }
  const totalUpkeep = sumOwnedBuildingsUpkeep(built, data, city);
  const totalResUpkeep = sumOwnedBuildingsResourceUpkeep(built, data, city);
  const summary = el('div', 'bld-owned-summary');
  summary.innerHTML =
    formatBuildingUpkeepTotalHtml(totalUpkeep, totalResUpkeep) +
  ` · kliknij budynek — pełne szczegóły`;
  card.appendChild(summary);
  const groups = groupBuiltBuildingIds(built, data.buildings);
  for (const { grupa, ids } of groups) {
    if (ids.length === 0) continue;
    // Etykieta wyświetlana (klucz `grupa` z danych bez zmian — patrz BUILDING_GROUP_ORDER).
    appendDetailSection(card, buildingGroupDisplayLabel(grupa));
    const list = el('div');
    list.style.cssText = 'display:flex;flex-direction:column;gap:0.1em;margin-bottom:0.28em;';
    for (const id of ids) appendOwnedBuildingRow(list, id, data, city);
    card.appendChild(list);
  }
  return card;
}

/**
 * Karta szczegółów jednostki w panelu miasta/rekrutacji (T6 MIGRACJA-KARTA-JEDNOSTKI-
 * PANEL-MIASTA). Buduje treść przez WSPÓLNY `unitAdapter` (`entityCards/unitAdapter.ts`)
 * — TEN SAM adapter co karta jednostki na mapie (`unitInfoCard.ts`, T4) — i renderuje
 * przez wspólny `renderEntityCard`, zamiast własnego DOM-buildera — wzorem T3/T4/T5.
 * Stara implementacja zostaje pod prywatną nazwą (`_legacyBuildUnitDetailCard`) jako
 * fallback, dopóki Final Control nie potwierdzi parytetu (wzorem T5).
 *
 * Sekcje „Technologie"/„Uwagi" dopełnione TU (host), NIE w adapterze — 1:1 z tym, jak
 * `buildBuildingDetailCardViaEntityCard` dopełnia te same dwie sekcje dla budynków
 * (`appendTechDetailBlock` świadomie NIE migrowane w tym kroku, plan architektury §3
 * krok 2/§7 pkt 2) — więc pozostają WYŁĄCZNIE w karcie rekrutacji, karta mapy
 * (`unitInfoCard.ts`, poza allowlistą T6) ich nie dostaje; udokumentowane w tabeli
 * porównawczej raportu T6 jako świadoma, uzasadniona różnica (dziedziczona z T5, nie
 * nowa w T6).
 *
 * Pola „Charakterystyka"/dodatkowe wiersze „Statystyki bojowe" (Obrażenia broni, Bonus
 * szarży, Ruch w bitwie, Pociski, Widok pola, Kara flanki, Kara od tyłu, Próg dezercji,
 * Morale bazowe/ucieczki, Linia, Klasa) — dotąd TYLKO w tej karcie — zostały w T6
 * DOPISANE do wspólnego `unitAdapter.ts` (patrz nagłówek tego pliku), więc karta mapy
 * zaczyna je też pokazywać. To świadoma decyzja Operatora T6 (bez ABC): czysto
 * addytywne wzbogacenie, zero utraconej treści po żadnej stronie.
 */
function buildUnitDetailCardViaEntityCard(u: UnitDef, data: GameData): HTMLDivElement {
  ensureEntityCardBuildingStyles();
  const built = unitAdapter(u, {});
  // Podgląd 3D w medalionie nagłówka — wzorem `unitInfoCard.ts::buildUnitInfoCardViaEntityCard`
  // (ten sam mechanizm `mountUnitMiniPreview`/`defaultOwnerColor`, R-KARTA-JEDNOSTKI-3D-PODGLAD-BRAKUJACY-Q1).
  const cardData: EntityCardData = {
    ...built,
    medallion: {
      kind: 'unit3d',
      mount: (slot: HTMLElement) =>
        mountUnitMiniPreview(slot, u, defaultOwnerColor(), 'Render 3D niedostępny w tym środowisku'),
    },
  };
  const card = renderEntityCard(cardData) as HTMLDivElement;
  card.classList.add('unit-detail-card', 'bld-detail-card');

  const techBody = beginBuildingDetailTile(card, 'Technologie');
  appendTechDetailBlock(techBody, data, u.Tech);

  return card;
}

/** Publiczna sygnatura BEZ ZMIAN. Próbuje ścieżkę entityCards (T6), fallback do starej
 * implementacji (`_legacyBuildUnitDetailCard`) w razie wyjątku — wzorem T3/T4/T5. */
function buildUnitDetailCard(u: UnitDef, data: GameData): HTMLDivElement {
  try {
    return buildUnitDetailCardViaEntityCard(u, data);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[cityPanel] buildUnitDetailCard: błąd ścieżki entityCards, fallback do starej implementacji:', err);
    return _legacyBuildUnitDetailCard(u, data);
  }
}

/** Stara implementacja (DOM-builder własny) — zachowana pod prywatną nazwą jako fallback
 * (wzorem `_legacyBuildBuildingDetailCard`/`_legacyBuildUnitInfoCard`). ZERO zmian treści. */
function _legacyBuildUnitDetailCard(u: UnitDef, data: GameData): HTMLDivElement {
  const card = el('div', 'detail-card');
  const head = el('div', 'dc-h');
  const thumb = el('span');
  thumb.innerHTML = unitInfographicMedallionHtml(u, u.Jednostka, 28);
  head.appendChild(thumb);
  const ht = el('span');
  const role = u['Rola (linia)'] ?? '';
  ht.textContent = `${u.Jednostka}${role ? ' · ' + role : ''}`;
  head.appendChild(ht);
  card.appendChild(head);

  appendDetailSection(card, 'Charakterystyka');
  const gChar = appendDetailGrid(card);
  if (role) gridDetailRow(gChar, 'Linia', role);
  if (u.Epoka) gridDetailRow(gChar, 'Epoka', u.Epoka);
  if (u.Kultura && !isEmptyDataVal(u.Kultura)) gridDetailRow(gChar, 'Wymaga kultura', String(u.Kultura));
  const typ = unitExtraField(u, 'Typ');
  if (typ) gridDetailRow(gChar, 'Typ', String(typ));
  const klasa = unitExtraField(u, 'Klasa');
  if (klasa) gridDetailRow(gChar, 'Klasa', String(klasa));
  if (u['Super-jednostka'] === 'TAK') gridDetailRow(gChar, 'Super-jednostka', 'Tak');
  const wZa = u['W zamian za'];
  if (wZa && !isEmptyDataVal(wZa)) gridDetailRow(gChar, 'W zamian za', String(wZa));

  appendDetailSection(card, 'Walka');
  const gFight = appendDetailGrid(card);
  const fight = (label: string, val: string | number | null | undefined, fmt?: (n: number) => string) => {
    if (val == null || isEmptyDataVal(val)) return;
    gridDetailRow(gFight, label, fmt && typeof val === 'number' ? fmt(val) : String(val));
  };
  // Wartości bojowe = silnik walki (ABC nr 8 = A, 2026-11-14), nie kolumny PL.
  const es = unitEngineStats(u as unknown as Record<string, unknown>);
  fight('Atak w zwarciu', es.atak);
  fight('Obrona', es.obrona);
  fight('Obrażenia broni', es.obrazeniaBroni);
  fight('Pancerz', es.pancerz);
  fight('Przebicie', es.przebicie);
  fight('Bonus szarży', unitExtraField(u, 'Bonus szarży'));
  fight('Atak dystansowy', es.atakDystansowy > 0 ? es.atakDystansowy : null);
  fight('HP', es.hp);
  fight('Ruch (mapa)', u.Ruch, n => `${n} hex`);
  fight('Ruch (bitwa)', u['Ruch w bitwie (heksy)'], n => `${n} hex`);
  const hybrydaMiasto = isHybridThrower(u as unknown as Record<string, unknown>, es.atakDystansowy);
  fight(hybrydaMiasto ? 'Zasięg wręcz' : 'Zasięg', u['Zasięg ataku (hex)']);
  if (hybrydaMiasto) fight('Rzut (siła)', es.atakDystansowy);
  fight('Pociski', u['Ilość pocisków']);
  fight('Widok pola', u['Widok pola'], n => `${n} hex`);
  fight('Kara flanki', u['Kara obrony z flanki (%)'], n => `${n}%`);
  fight('Kara od tyłu', u['Kara obrony z tyłu (%)'], n => `${n}%`);
  fight('Próg dezercji', u['Próg dezercji (% health)'], n => `${Math.round(n * 100)}% HP`);
  fight('Morale bazowe', unitExtraField(u, 'Morale bazowe'));
  fight('Morale ucieczki', unitExtraField(u, 'Morale ucieczki'));

  appendDetailSection(card, 'Ekonomia');
  const gEco = appendDetailGrid(card);
  gridDetailRow(gEco, 'Koszt rekrutacji', u['Pieniądz (koszt)'] != null ? `${u['Pieniądz (koszt)']} 💰` : null);
  const pieniadzUtrzymanie = unitPieniadzUpkeepCardValue(u, biezacyKosztJednostekPace());
  gridDetailRow(gEco, 'Utrzymanie', pieniadzUtrzymanie != null
    ? `${pieniadzUtrzymanie} ${cityPanelChipIconWrap('res-treasury', 14)}`
    : null);
  const resUpkeep = unitResourceUpkeep(u, biezacyKosztJednostekPace());
  const resUpkeepKeys = Object.keys(resUpkeep);
  if (resUpkeepKeys.length > 0) {
    gridDetailRow(
      gEco,
      'Utrzymanie surowców',
      formatResourceUpkeepSummary(resUpkeep, '/t'),
    );
  }
  gridDetailRow(gEco, 'Żywność', u['żywność/turę'] != null ? `${u['żywność/turę']}` : null);
  gridDetailRow(gEco, 'Ludność', u.Ludność != null ? String(u.Ludność) : null);
  const surow = u.Surowiec;
  const surowIl = u['Surowiec (ilość)'];
  if (surow && !isEmptyDataVal(surow)) {
    gridDetailRow(gEco, 'Surowiec', surowIl != null ? `${surow} × ${surowIl}` : String(surow));
  }

  appendDetailSection(card, 'Technologie');
  appendTechDetailBlock(card, data, u.Tech);

  return card;
}

function attachUnitRowThumb(
  row: HTMLElement,
  udef: UnitDef | undefined,
  id: string,
  data: GameData | null,
  ownerId: number,
): void {
  const thumb = el('div', 'item-thumb unit-row-thumb');
  thumb.style.cssText = 'width:2.6em;height:2.6em;flex-shrink:0;overflow:hidden;border-radius:4px;';
  row.appendChild(thumb);
  if (udef && data) {
    const color = cfg.getOwnerColor?.(ownerId) ?? defaultOwnerColor();
    mountUnitMiniPreview(thumb, udef, color);
    attachHoverDetail(thumb, () => buildUnitDetailCard(udef, data), 180);
  } else {
    const fallback = el('div', 'mini-thumb');
    fillIconElement(fallback, unitIconHtml(udef, id));
    thumb.appendChild(fallback);
  }
}

function appendBuildableItemRow(
  scroll: HTMLElement,
  city: City,
  item: ProductionItem,
  data: GameData,
  opts: { praca: number; skarb: number | undefined; buildLabel: 'Buduj' | 'Ulepsz'; upgrade?: boolean; fromName?: string },
): void {
  const def = findBuildingDef(data, item.id);
  if (!def) {
    const row = el('div', 'item-row');
    row.textContent = item.nazwa;
    scroll.appendChild(row);
    return;
  }

  const prodCtx = productionCtxForCity(city);
  const techs = cfg.getUnlockedTechs?.(city.ownerId) ?? [];
  const canBuild = buildingCanBuildNow(def, city, data, prodCtx, techs);

  const row = el('div', `bld-compact-row${canBuild ? ' can-build-row' : ' cannot-build-row'}`);
  const ic = el('div', 'bld-compact-ic');
  fillIconElement(ic, buildingIconHtml(def));
  row.appendChild(ic);
  const name = el('span', 'bld-compact-name');
  // Awans w łańcuchu (Palisada -> Mury kamienne): „Ulepsz → Mury kamienne” z nazwą źródła w tooltipie.
  // Pozostałe wiersze (w tym awans POZIOMU) zachowują dotychczasową etykietę def.nazwa (bez zmiany zachowania).
  name.textContent = opts.fromName ? `Ulepsz → ${def.nazwa}` : def.nazwa;
  if (opts.fromName) name.title = `${opts.fromName} → ${def.nazwa}`;
  row.appendChild(name);

  const actions = el('div', 'bld-compact-actions');
  appendBuildActionButtons(actions, city, item, opts.skarb, opts.buildLabel, opts.upgrade, {
    requirementsMet: canBuild,
  });
  actions.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', (e: MouseEvent) => e.stopPropagation());
  });
  row.appendChild(actions);

  attachHoverDetail(
    row,
    () => buildBuildingBuildTabDetailCard(def, data, city, {
      item,
      praca: opts.praca,
      skarb: opts.skarb,
      buildLabel: opts.buildLabel,
      upgrade: opts.upgrade,
      ctx: prodCtx,
      techs,
    }),
    220,
    'left',
  );
  scroll.appendChild(row);
}

function recruitManpowerCost(city: City, typeId: string): number {
  const ep = cfg.getEpoch?.(city.ownerId) ?? 1;
  const multipliers = cfg.getManpowerMultipliers?.(city.ownerId);
  const maxMult = multipliers?.maxMult ?? civManpowerMaxMult(cfg.getCivBonusy?.(city.ownerId));
  return unitManpowerCostForType(typeId, ep, maxMult, multipliers?.costMult ?? maxMult);
}

/** Pula i jawna flaga owner-wide odczytane razem dla jednego montowania kart. */
function empireManpowerRenderState(city: City): EmpireManpowerRenderState {
  const cached = empireManpowerRenderReadScope?.get(city.ownerId);
  if (cached !== undefined) return cached;
  const empireTotal = cfg.getEmpireRekruciTotal?.(city.ownerId);
  const state = {
    available: empireTotal ?? cfg.getManpowerSnapshot?.(city.id)?.manpowerBiezacy,
    overLimit: cfg.isEmpireManpowerOverLimit?.(city.ownerId) === true,
  };
  empireManpowerRenderReadScope?.set(city.ownerId, state);
  return state;
}

/** Bieżąca pula rekrutów używana przez bramkę zakupu (fallback: pula miasta). */
function empireRekruciTotal(city: City): number | undefined {
  return empireManpowerRenderState(city).available;
}

function empireManpowerOverLimit(city: City): boolean {
  return empireManpowerRenderState(city).overLimit;
}

/** Share one owner ledger read across a synchronous multi-city card mount only. */
export function withEmpireManpowerRenderReadScope<T>(render: () => T): T {
  const previous = empireManpowerRenderReadScope;
  empireManpowerRenderReadScope = new Map<number, EmpireManpowerRenderState>();
  try {
    return render();
  } finally {
    empireManpowerRenderReadScope = previous;
  }
}

/** Czy imperium ma wystarczającą pulę rekrutów na werb (fallback: pula miasta). */
function empireRekruciAffordable(
  city: City,
  mpCost: number,
  available = empireRekruciTotal(city),
): boolean {
  if (empireManpowerOverLimit(city)) return false;
  if (mpCost <= 0) return true;
  return available == null || available >= mpCost;
}

/**
 * Sufit licznika na karcie z bieżącego snapshotu zasobów.
 * To tylko informacyjny max dla draftu UI — nie rezerwuje i nie zmienia kolejki.
 * Brak wiarygodnego snapshotu oznacza brak bezpiecznego maxa.
 */
function maxAffordableRecruitQuantity(
  city: City,
  item: ProductionItem,
  mpCost: number,
  skarb: number | undefined,
  stockCost: Readonly<Record<string, number>>,
  manpowerAvailable = empireRekruciTotal(city),
): number | undefined {
  let max = Number.POSITIVE_INFINITY;
  let constrained = false;
  const applyLimit = (available: number | undefined, cost: number): void => {
    if (available == null || !Number.isFinite(available) || cost <= 0) return;
    constrained = true;
    max = Math.min(max, Math.max(0, Math.floor(available / cost)));
  };

  applyLimit(skarb, item.koszt);
  applyLimit(manpowerAvailable, mpCost);
  const pool = ownerSurowcePoolFor(city);
  for (const [key, cost] of Object.entries(stockCost)) {
    applyLimit(pool[key] ?? 0, cost);
  }
  return constrained ? Math.max(1, max) : undefined;
}

/**
 * JEDNOSTKI-SUROWIEC-01 (Maciej 2026-07-24): chip(y) kosztu surowcowego jednostki
 * (units.json Surowiec/Surowiec (ilość)) na karcie rekrutacji — czerwony gdy pula
 * PAŃSTWA ownera (suma City.surowce po wszystkich miastach) nie starcza na SAM
 * jednorazowy koszt zakupu (unitStockCost). R-REKRUTACJA-SUROWIEC-BEZ-UPKEEP-Q1
 * (2026-08-26): brak zapasu na utrzymanie NIE czerwieni chipa i nie blokuje przycisku
 * — utrzymanie jest pobierane dopiero w następnej turze.
 * Pusty string gdy jednostka nie ma kosztu surowcowego.
 * Wzorzec: buildingStockCostChipsHtml; bramka: isUnitRecruitStockChipMissing.
 */
function unitStockCostChipsHtml(u: UnitDef, city: City): string {
  const cost = unitStockCost(u);
  const keys = Object.keys(cost);
  if (keys.length === 0) return '';
  const pool = ownerSurowcePoolFor(city);
  const chips = keys.map(k => {
    const need = cost[k]!;
    const missing = isUnitRecruitStockChipMissing(pool, u, k);
    const cls = missing ? 'bld-infocard-chip stock-missing' : 'bld-infocard-chip';
    // R-WEB-RECRUIT-LIST-REGRESSION-Q1: brak surowca widoczny tekstem w chipie („13 Drewno (brak)").
    const chip = resourceAmountChipHtml(k, `${need}`);
    const text = missing ? `${chip} (brak)` : chip;
    return `<span class="${cls}">${text}</span>`;
  });
  return chips.join('');
}

/** Chip(y) utrzymania surowcowego jednostki (units.json Utrzymanie surowiec). */
function unitResourceUpkeepChipsHtml(u: UnitDef): string {
  const upkeep = unitResourceUpkeep(u, biezacyKosztJednostekPace());
  const keys = Object.keys(upkeep);
  if (keys.length === 0) return '';
  return keys
    .map(k => `<span class="bld-infocard-chip">${resourceAmountChipHtml(k, `−${upkeep[k]}`, '/t')}</span>`)
    .join('');
}

/**
 * Lista jednostek panelu rekrutacji (R-WEB-RECRUIT-LIST-REGRESSION-Q1, 2026-10-24).
 * Jedyne miejsce, gdzie panel wywołuje `purchasableUnits` z `showStockGatedUnits: true`:
 * jednostka bez zapasu surowca (Braz/Zelazo/Drewno) zostaje na liście jako wyszarzona
 * z przyczyną (appendUnitRecruitCompactRow). Logika gry (AI, walidacja) używa flagi domyślnie false.
 * Eksportowane pod test regresji tools/recruit-list-visibility-ui-test.cjs.
 */
export function recruitPanelPurchasableUnits(city: City, data: GameData) {
  const techs = cfg.getUnlockedTechs?.(city.ownerId) ?? [];
  // R-WEB-RECRUIT-LIST-ORDER-BY-ERA-Q1: epoka malejąco, w epoce siła malejąco (jeden komparator
  // dla panelu miasta i panelu Armia — oba renderują tę listę przez renderPurchasableUnits).
  return sortRecruitListByEra(
    purchasableUnits(city, data, techs, { ...productionCtxForCity(city), showStockGatedUnits: true }),
    unit => getUnitDef(data, unit.id) as unknown as RecruitOrderInput,
  );
}

/**
 * R-WEB-UI-EMPIRE-RECRUIT-PANEL-Q1 (część A): liczniki ilości rekrutacji per miasto+typ jednostki,
 * niezależne i NIE zerowane po „Rekrutuj” ani po przebudowie panelu (stan UI sesji, poza zapisem gry).
 */
const recruitQuantityDrafts = new Map<string, number>();
const recruitDraftKey = (cityId: string, itemId: string): string => `${cityId}|${itemId}`;
const armyRecruitDrafts = new Map<string, number>();
const ARMY_RECRUIT_DRAFTS_STORAGE_KEY = 'civ-army-recruit-drafts-v1';
try {
  const saved = localStorage.getItem(ARMY_RECRUIT_DRAFTS_STORAGE_KEY);
  if (saved) {
    const parsed: unknown = JSON.parse(saved);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
          armyRecruitDrafts.set(key, Math.min(999, Math.floor(value)));
        }
      }
    }
  }
} catch { /* storage can be unavailable in private/restricted contexts */ }
function saveArmyRecruitDrafts(): void {
  try { localStorage.setItem(ARMY_RECRUIT_DRAFTS_STORAGE_KEY, JSON.stringify(Object.fromEntries(armyRecruitDrafts))); }
  catch { /* best effort; the in-memory drafts still work for this session */ }
}
function setArmyRecruitDraft(cityId: string, itemId: string, quantity: number, syncButtons = true): void {
  const key = recruitDraftKey(cityId, itemId);
  const safe = Math.min(999, Math.max(0, Math.floor(Number.isFinite(quantity) ? quantity : 0)));
  if (safe > 0) armyRecruitDrafts.set(key, safe);
  else armyRecruitDrafts.delete(key);
  saveArmyRecruitDrafts();
  if (syncButtons) syncArmyRecruitButtons();
}
function syncArmyRecruitButtons(): void {
  const sum = getVisibleArmyRecruitDraftTotal();
  document.querySelectorAll<HTMLButtonElement>('[data-army-recruit-all]').forEach(button => { button.disabled = sum <= 0; });
}
export function getArmyRecruitDraftTotal(): number {
  return Array.from(armyRecruitDrafts.values()).reduce((sum, quantity) => sum + quantity, 0);
}
/** Drafts that can be submitted from the currently mounted Army city/type rows. */
export function getVisibleArmyRecruitDraftTotal(root: ParentNode = document): number {
  let total = 0;
  for (const row of Array.from(root.querySelectorAll<HTMLElement>('[data-army-recruit-city][data-army-recruit-unit]'))) {
    const cityId = row.dataset.armyRecruitCity;
    const unitId = row.dataset.armyRecruitUnit;
    if (cityId && unitId) total += armyRecruitDrafts.get(recruitDraftKey(cityId, unitId)) ?? 0;
  }
  return total;
}
/**
 * Zamknięcie panelu rekrutacji (Zamknij / Esc / tło): wszystkie szkice liczników Armii -> 0
 * (pamięć + localStorage). Dopóki panel jest otwarty, szkice są zachowywane przy odświeżeniach.
 */
export function clearArmyRecruitDraftsOnPanelClose(): void {
  if (armyRecruitDrafts.size === 0) return;
  resetArmyRecruitDraftsSession();
}
/** New/load game boundary: do not carry one save's unpublished Army drafts into another. */
export function resetArmyRecruitDraftsSession(): void {
  armyRecruitDrafts.clear();
  try { localStorage.removeItem(ARMY_RECRUIT_DRAFTS_STORAGE_KEY); } catch { /* best effort */ }
  document.querySelectorAll<HTMLButtonElement>('[data-army-recruit-all]').forEach(button => { button.disabled = true; });
}

/** Apply only selected Army city/type drafts through the existing guarded purchase path. */
export function submitArmyRecruitmentDrafts(
  cityIds: string[],
  onResult?: (result: { accepted: number; requested: number; message: string }) => void,
): { accepted: number; requested: number; message: string } {
  const submit = (): { accepted: number; requested: number; message: string } => {
  const data = gameData();
  if (!data) return { accepted: 0, requested: 0, message: 'Brak danych gry.' };
  const entries = cityIds.flatMap(cityId => {
    const city = cfg.getCities?.().find(item => item.id === cityId);
    if (!city || !isMeCity(city.ownerId)) return [];
    return recruitPanelPurchasableUnits(city, data).flatMap(item => {
      const quantity = armyRecruitDrafts.get(recruitDraftKey(cityId, item.id)) ?? 0;
      return quantity > 0 ? [{ city, item, quantity }] : [];
    });
  });
  let requested = 0;
  let accepted = 0;
  const notAccepted: string[] = [];
  for (const entry of entries) {
    requested += entry.quantity;
    let remaining = entry.quantity;
    const cap = cfg.getArmyRecruitmentBatchLimit?.(entry.city.id, entry.item.id, remaining);
    if (cap != null) {
      const batch = Math.min(remaining, Math.max(0, Math.floor(cap)));
      if (batch > 0 && recruitUnit(entry.city, entry.item, batch, false, 'army')) {
        accepted += batch;
        remaining -= batch;
      }
    } else {
      // Legacy callback: cap by the current pure resource snapshot, then retain the historical
      // exact-batch acceptance contract for callbacks with additional private limits.
      const stockCost = unitStockCost(data.units.find(unit => unit.Jednostka === entry.item.id));
      while (remaining > 0) {
        const resourceCap = maxAffordableRecruitQuantity(
          entry.city,
          entry.item,
          recruitManpowerCost(entry.city, entry.item.id),
          cfg.getTreasury?.(entry.city.ownerId),
          stockCost,
        );
        const upper = Math.min(remaining, resourceCap ?? remaining);
        let acceptedBatch = 0;
        for (let batch = upper; batch > 0; batch--) {
          if (!recruitUnit(entry.city, entry.item, batch, false, 'army')) continue;
          acceptedBatch = batch;
          break;
        }
        if (acceptedBatch < 1) break;
        accepted += acceptedBatch;
        remaining -= acceptedBatch;
      }
    }
    setArmyRecruitDraft(entry.city.id, entry.item.id, remaining, false);
    if (remaining > 0) notAccepted.push(`${entry.city.name}: ${entry.item.nazwa} — nie przyjęto ${remaining}.`);
  }
  // Rebuild each mounted Army city list through the same renderer so its local quantity controls
  // reflect the accepted/remainder draft while retaining the persistent city/type values.
  withEmpireManpowerRenderReadScope(() => {
    const cityIdsToRemount = [...new Set(entries.map(entry => entry.city.id))];
    if (cityIdsToRemount.length === 0) return;
    const mountedTargets = new Map<string, HTMLElement>();
    for (const node of Array.from(document.querySelectorAll<HTMLElement>('[data-mass-recruitment-cards]'))) {
      const cityId = node.dataset.massRecruitmentCards;
      if (cityId !== undefined && !mountedTargets.has(cityId)) mountedTargets.set(cityId, node);
    }
    for (const cityId of cityIdsToRemount) {
      let target = mountedTargets.get(cityId);
      // A preceding render can replace, relabel, or newly create another city host.
      if (!target?.isConnected || target.dataset.massRecruitmentCards !== cityId) {
        target = Array.from(document.querySelectorAll<HTMLElement>('[data-mass-recruitment-cards]'))
          .find(node => node.dataset.massRecruitmentCards === cityId);
        if (target) mountedTargets.set(cityId, target);
      }
      if (target?.isConnected) mountCityRecruitmentCardsForArmy(cityId, target);
    }
  });
  syncArmyRecruitButtons();
  if (accepted > 0) rerender();
  const message = `Rekrutacja: przyjęto ${accepted} z ${requested} jednostek.`
    + (notAccepted.length ? ` Pozostało: ${notAccepted.join(' ')}` : '');
  const result = { accepted, requested, message };
  onResult?.(result);
  return result;
  };
  return cfg.withArmyRecruitmentBatch ? cfg.withArmyRecruitmentBatch(submit) : submit();
}
/** Test: odczyt zapamiętanego licznika (1 = domyślny). */
export function getRecruitQuantityDraft(cityId: string, itemId: string): number {
  return recruitQuantityDrafts.get(recruitDraftKey(cityId, itemId)) ?? 1;
}

/** Render one recruitment card; exported for the real DOM regression gate. */
export function appendUnitRecruitCompactRow(
  scroll: HTMLElement,
  city: City,
  item: ProductionItem,
  data: GameData,
  skarb: number | undefined,
  opts?: { unitLabel?: string; disabledReason?: string; onRecruit?: (quantity: number) => boolean | void; armyBatch?: boolean; manpowerAvailable?: number },
): void {
  const udef = findUnitDef(data, item.id);
  if (!udef) return;
  const mpCost = recruitManpowerCost(city, item.id);
  const mpAvailable = opts?.manpowerAvailable ?? empireRekruciTotal(city);
  const overLimit = empireManpowerOverLimit(city);
  const canMp = empireRekruciAffordable(city, mpCost, mpAvailable);
  const mpMissing = mpAvailable == null ? undefined : Math.max(0, mpCost - mpAvailable);
  // JEDNOSTKI-SUROWIEC-01 + R-REKRUTACJA-SUROWIEC-BEZ-UPKEEP-Q1: bramka na puli
  // państwa liczy WYŁĄCZNIE jednorazowy koszt zakupu; utrzymanie idzie w następnej turze.
  const stockCost = unitStockCost(udef);
  const stockMissing = missingStockFor(ownerSurowcePoolFor(city), stockCost);
  const recruitOk = Object.keys(stockMissing).length === 0;
  // R-WEB-SIEGE-BLOCKADE-NO-RECRUIT-REINFORCE-Q1: oblężone miasto -- przycisk nieaktywny z powodem (PL).
  const siegeBlocked = isCityUnderSiege([city], city);
  const effectiveDisabledReason = siegeBlocked
    ? CITY_SIEGE_RECRUIT_BLOCK_PL
    : opts?.disabledReason ?? (overLimit ? 'Nadmiar jednostek ponad limit Manpower — rekrutacja wstrzymana do odzyskania miejsca.' : undefined);
  const row = buildUnitRecruitCard({
    udef,
    unitLabel: opts?.unitLabel,
    item,
    data,
    skarb,
    canPurchase: !siegeBlocked && (opts?.onRecruit ? !effectiveDisabledReason : !!cfg.onPurchaseUnit)
      && !overLimit && canMp && recruitOk,
    armyBatch: opts?.armyBatch,
    treasuryIconHtml: cityPanelChipIconWrap('res-treasury', 14),
    mpCost,
    mpCostLabel: formatManpowerCompact(mpCost),
    // R-WEB-SUPER-UNIT-LIMIT-ONE-NOT-ENFORCED-Q1: Super-jednostka = max 1 sztuka w jednym zamówieniu.
    maxQuantity: opts?.armyBatch
      ? (udef['Super-jednostka'] === 'TAK' ? 1 : 999)
      : (udef['Super-jednostka'] === 'TAK' ? 1 : maxAffordableRecruitQuantity(city, item, mpCost, skarb, stockCost, mpAvailable)),
    manpowerAvailable: mpAvailable,
    manpowerRequired: mpCost,
    stockChipsHtml: unitStockCostChipsHtml(udef, city),
    resourceUpkeepChipsHtml: unitResourceUpkeepChipsHtml(udef),
    stockMissingLabel: !recruitOk
      ? 'Brakuje w magazynie: ' + Object.entries(stockMissing)
        .map(([k, v]) => `${v} ${stockResourceLabel(k)}`)
        .join(', ')
      : undefined,
    disabledReason: effectiveDisabledReason,
    manpowerMissingLabel: mpMissing != null && mpMissing > 0
      ? `Brakuje rekrutów: ${formatManpowerCompact(mpMissing)}`
      : undefined,
    initialQuantity: opts?.armyBatch
      ? (armyRecruitDrafts.get(recruitDraftKey(city.id, item.id)) ?? 0)
      : recruitQuantityDrafts.get(recruitDraftKey(city.id, item.id)),
    minQuantity: opts?.armyBatch ? 0 : 1,
    onQuantityChange: (q) => {
      if (opts?.armyBatch) setArmyRecruitDraft(city.id, item.id, q);
      else recruitQuantityDrafts.set(recruitDraftKey(city.id, item.id), q);
    },
    onRecruit: (quantity) => opts?.onRecruit
      ? opts.onRecruit(quantity)
      : recruitUnit(city, item, quantity, true, opts?.armyBatch ? 'army' : 'city'),
  });
  if (opts?.armyBatch) {
    row.dataset.armyRecruitCity = city.id;
    row.dataset.armyRecruitUnit = item.id;
  }
  attachHoverDetail(row, () => buildUnitDetailCard(udef, data), 220, 'left');
  scroll.appendChild(row);
}

/** Mount the single capital-only commander offer, shared by both Army recruitment views. */
export function mountGeneralRecruitmentCardForArmy(cityId: string, host: HTMLElement): boolean {
  const city = cfg.getCities?.().find(item => item.id === cityId);
  const data = gameData();
  if (!city || !data || !isMeCity(city.ownerId)) return false;
  if (!document.getElementById(STYLE_ID)) ensureStyles();
  host.classList.add('civ-cs', 'civ-emp-mass-city-recruit-list');
  const offer = cfg.getGeneralRecruitmentOffer?.(cityId);
  if (!offer) return false;
  if (!offer.item) {
    host.textContent = 'Dowódca jest rekrutowany w stolicy, gdy dostępna jest jednostka do werbunku.';
    return true;
  }
  const generalDef = findUnitDef(data, offer.item.id);
  if (!generalDef) return false;
  const generalMpCost = recruitManpowerCost(city, offer.item.id);
  const generalMpAvailable = empireRekruciTotal(city);
  const generalMpOk = empireRekruciAffordable(city, generalMpCost, generalMpAvailable);
  const generalStockMissing = missingStockFor(ownerSurowcePoolFor(city), unitStockCost(generalDef));
  const generalStockOk = Object.keys(generalStockMissing).length === 0;
  const summary = el('div', 'unit-recruit-pool');
  const leaderTitle = offer.title ?? 'Wódz';
  summary.textContent = `${leaderTitle}: ${offer.alive} / ${offer.limit} · w kolejce ${offer.queued}`;
  host.appendChild(summary);
  const generalRow = buildUnitRecruitCard({
    udef: generalDef,
    unitLabel: leaderTitle,
    item: offer.item,
    data,
    skarb: cfg.getTreasury?.(city.ownerId),
    canPurchase: !!cfg.onPurchaseGeneral && !offer.disabledReason && generalMpOk && generalStockOk,
    treasuryIconHtml: cityPanelChipIconWrap('res-treasury', 14),
    mpCost: generalMpCost,
    mpCostLabel: formatManpowerCompact(generalMpCost),
    manpowerAvailable: generalMpAvailable,
    manpowerRequired: generalMpCost,
    maxQuantity: 1,
    stockChipsHtml: unitStockCostChipsHtml(generalDef, city),
    resourceUpkeepChipsHtml: unitResourceUpkeepChipsHtml(generalDef),
    stockMissingLabel: generalStockOk ? undefined : 'Brakuje w magazynie: ' + Object.entries(generalStockMissing)
      .map(([key, amount]) => `${amount} ${stockResourceLabel(key)}`).join(', '),
    manpowerMissingLabel: !generalMpOk && generalMpAvailable != null
      ? `Brakuje rekrutów: ${formatManpowerCompact(Math.max(0, generalMpCost - generalMpAvailable))}`
      : undefined,
    disabledReason: offer.disabledReason,
    onRecruit: () => cfg.onPurchaseGeneral?.(cityId, offer.item!.id, offer.item!.koszt, 'army'),
  });
  generalRow.dataset.generalRecruit = 'true';
  host.appendChild(generalRow);
  // R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1: powod blokady widoczny w tekscie (nie tylko w tooltipie).
  if (offer.disabledReason) {
    const reason = el('div', 'unit-recruit-pool');
    reason.dataset.generalDisabledReason = 'true';
    reason.setAttribute('role', 'status');
    reason.textContent = offer.disabledReason;
    host.appendChild(reason);
  }
  // R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1: gdy pole stolicy jest pełne, opłacony generał czeka
  // (stały komunikat pod kartą, do zwolnienia miejsca w stosie; znika po narodzinach).
  if (offer.stackWaitNote) {
    const waitNote = el('div', 'unit-recruit-pool');
    waitNote.dataset.generalStackWait = 'true';
    waitNote.setAttribute('role', 'status');
    waitNote.textContent = offer.stackWaitNote;
    host.appendChild(waitNote);
  }
  return true;
}

/** Mount the exact city recruitment UI inside the map's Empire/Army panel. */
export function mountCityRecruitmentCardsForArmy(cityId: string, host: HTMLElement): boolean {
  const city = cfg.getCities?.().find(item => item.id === cityId);
  const data = gameData();
  if (!city || !data || !isMeCity(city.ownerId)) return false;
  if (!document.getElementById(STYLE_ID)) ensureStyles();
  host.classList.add('civ-cs', 'civ-emp-mass-city-recruit-list');
  // R-WEB-UI-EMPIRE-RECRUIT-PANEL-NO-INNER-SCROLL-Q1: bez wewnętrznego suwaka listy (pełna wysokość).
  renderPurchasableUnits(host, city, data, { w4: true, noInnerScroll: true, armyBatch: true });
  // R-WEB-ARMY-PANEL-RECRUIT-REMOVE-Q1: ta sama „Kolejka rekrutacji:” co w panelu miasta
  // (uchwyt, ikona, koszt, ETA, ↑ ↓ ✕, przeciąganie) -- ten sam appendRecruitmentQueue.
  appendRecruitmentQueueForArmy(host, city);
  return true;
}

function appendRecruitmentQueueForArmy(host: HTMLElement, city: City): void {
  host.querySelectorAll(':scope > .civ-army-recruit-queue').forEach(n => n.remove());
  const holder = el('div', 'civ-army-recruit-queue');
  appendRecruitmentQueue(holder, city, true, {
    // Gdy updateHud() odświeżył cały panel, stary host jest odpięty -- wtedy nic nie robimy.
    onMutated: () => { if (host.isConnected) appendRecruitmentQueueForArmy(host, city); },
  });
  if (holder.childElementCount > 0) host.appendChild(holder);
}

function recruitUnit(city: City, item: ProductionItem, quantity = 1, refresh = true, origin: RecruitOrigin = 'city'): boolean {
  if (isCityUnderSiege([city], city)) return false; // R-WEB-SIEGE-BLOCKADE-NO-RECRUIT-REINFORCE-Q1
  const requestedQuantity = Number.isFinite(quantity)
    ? Math.max(1, Math.floor(quantity))
    : 1;
  const skarb = cfg.getTreasury?.(city.ownerId);
  if (skarb !== undefined && skarb < item.koszt * requestedQuantity) return false;
  const mpCost = recruitManpowerCost(city, item.id);
  if (!empireRekruciAffordable(city, mpCost * requestedQuantity)) return false;
  const data = gameData();
  const udef = data ? findUnitDef(data, item.id) : undefined;
  const pool = ownerSurowcePoolFor(city);
  if (requestedQuantity === 1) {
    if (!canAffordUnitRecruitStock(pool, udef)) return false;
  } else {
    const batchStockCost = Object.fromEntries(
      Object.entries(unitStockCost(udef)).map(([key, cost]) => [key, cost * requestedQuantity]),
    );
    if (Object.keys(missingStockFor(pool, batchStockCost)).length > 0) return false;
  }
  if (cfg.onPurchaseUnit) {
    const accepted = cfg.onPurchaseUnit(city.id, item.id, item.koszt, requestedQuantity, origin);
    if (accepted === false) return false;
  }
  if (refresh) rerender();
  return true;
}

/**
 * R-WEB-ARMY-PANEL-RECRUIT-REMOVE-Q1: JEDNA logika mutacji kolejki rekrutacji, wspólna dla panelu
 * miasta i panelu armii (Imperium → Armia). Każda mutacja idzie przez setProd (→ cfg.onChange →
 * updateHud → odświeżenie panelu armii) i rerender() (panel miasta).
 * `onMutated` pozwala widokowi spoza panelu miasta odświeżyć się, gdy host nadal jest w DOM.
 */
function cancelRecruitmentQueueItem(
  city: City, index: number, ownerId: number,
  queueSnapshot: readonly { item: ProductionItem; id: string; nazwa: string; koszt: number; manpowerCostPaid?: number }[],
  host: HTMLElement, onMutated?: () => void,
): void {
  if (!isRecruitmentQueueSnapshotCurrent(city, ownerId, queueSnapshot, host)) return;
  const it = queueSnapshot[index]?.item;
  if (!it) return;
  // A paid queue entry must carry its historical gold cost. Never infer a
  // refund from today's unit price: reject malformed legacy data before the
  // dequeue releases its Manpower reservation. Zero is a valid stored cost.
  if (typeof it.koszt !== 'number' || !Number.isSafeInteger(it.koszt) || it.koszt < 0) return;
  // Remove the order from the reservation ledger before refunding it, but defer
  // onChange/HUD until the refund has restored all three paid resources.
  setProd(city.id, dequeueRecruitment(getProd(city.id), index), false);
  // Release the paid-order reservation before refunding MP in the host callback.
  cfg.onCancelRecruitment?.(city.id, it.id, it.koszt, true, it.manpowerCostPaid);
  cfg.onChange?.(city.id);
  rerender();
  onMutated?.();
}

function moveRecruitmentQueueItemBy(
  city: City, index: number, dir: -1 | 1, ownerId: number,
  queueSnapshot: readonly { item: ProductionItem; id: string; nazwa: string; koszt: number; manpowerCostPaid?: number }[],
  host: HTMLElement, onMutated?: () => void,
): void {
  if (!isRecruitmentQueueSnapshotCurrent(city, ownerId, queueSnapshot, host)) return;
  setProd(city.id, moveRecruitQueueItem(getProd(city.id), index, dir));
  rerender();
  onMutated?.();
}

function isRecruitmentQueueSnapshotCurrent(
  city: City, ownerId: number,
  queueSnapshot: readonly { item: ProductionItem; id: string; nazwa: string; koszt: number; manpowerCostPaid?: number }[],
  host: HTMLElement,
): boolean {
  if (!host.isConnected || city.ownerId !== ownerId || !isMeCity(ownerId)) return false;
  const liveCity = cfg.getCities?.().find(candidate => candidate.id === city.id);
  if (liveCity && liveCity !== city) return false;
  if (cfg.getCities && !liveCity) return false;
  const liveQueue = getProd(city.id).rekrutacja ?? [];
  return liveQueue.length === queueSnapshot.length
    && liveQueue.every((item, index) => {
      const expected = queueSnapshot[index];
      return !!expected && item === expected.item && item.id === expected.id && item.nazwa === expected.nazwa
        && item.koszt === expected.koszt && item.manpowerCostPaid === expected.manpowerCostPaid;
    });
}

function appendRecruitmentQueue(
  mount: HTMLElement,
  city: City,
  player: boolean,
  opts?: { w4?: boolean; onMutated?: () => void },
): void {
  const prod = getProd(city.id);
  const rq = prod.rekrutacja ?? [];
  if (rq.length === 0) return;
  // Keep exact item references: production state getters copy queue arrays shallowly,
  // so order identity survives legitimate reads while replacements remain detectable.
  const queueSnapshot = rq.map(item => ({
    item, id: item.id, nazwa: item.nazwa, koszt: item.koszt, manpowerCostPaid: item.manpowerCostPaid,
  }));
  const queueOwnerId = city.ownerId;
  const data = gameData();
  const wrap = el('div');
  wrap.style.cssText = opts?.w4
    ? 'margin-bottom:0.45em;padding-bottom:0.35em;border-bottom:1px solid rgba(232,216,138,.12);'
    : 'margin-top:0.5em;border-top:1px solid var(--border);padding-top:0.35em;';
  const qh = el('div', opts?.w4 ? 'civ-w4-section-hd' : 'gold');
  if (opts?.w4) {
    qh.textContent = 'Kolejka rekrutacji';
  } else {
    qh.textContent = 'Kolejka rekrutacji:';
    qh.style.cssText = 'font-size:0.78em;font-weight:700;margin-bottom:0.22em;';
  }
  wrap.appendChild(qh);
  {
    const sc = createScrollList('recruit-queue-scroll', {
      visible: RECRUIT_QUEUE_VISIBLE,
      rowEm: QUEUE_ROW_EM,
    });
    if (opts?.w4) sc.classList.add('list-scroll-fill');
    for (let i = 0; i < rq.length; i++) {
      const it = rq[i]!;
      const udef = data ? findUnitDef(data, it.id) : undefined;
      const qi = el('div', 'qitem');
      qi.style.marginBottom = '0.15em';
      qi.dataset.recruitIdx = String(i);
      if (player) qi.classList.add('qitem-draggable');
      if (player) {
        const grip = el('span', 'qitem-grip', '⋮⋮');
        grip.title = 'Przeciągnij, aby zmienić kolejność';
        qi.appendChild(grip);
      }
      const iconSpan = productionQueueIconSpan(data, it);
      iconSpan.classList.add('qitem-ic');
      if (udef && data) {
        attachHoverDetail(iconSpan, () => buildUnitDetailCard(udef, data), 180);
      }
      qi.appendChild(iconSpan);
      const qLabel = el('span');
      qLabel.style.cssText = 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
      qLabel.textContent = it.nazwa;
      qi.appendChild(qLabel);
      const costEl = el('span', 'qitem-cost');
      costEl.innerHTML = `${it.koszt} ${cityPanelChipIconWrap('res-treasury', 14)}`;
      costEl.title = `Opłacone ze skarbca: ${it.koszt}`;
      qi.appendChild(costEl);
      const unitsPerTurn = unitRecruitmentCapacityForCity(city, 1);
      const recruitmentEtaTurns = unitsPerTurn > 0 ? Math.ceil((i + 1) / unitsPerTurn) : null;
      const etaEl = el('span', 'qitem-eta');
      etaEl.textContent = recruitmentEtaTurns === null
        ? 'brak tempa'
        : recruitmentEtaTurns === 1 ? 'nast. tura' : `~${recruitmentEtaTurns} ${tury(recruitmentEtaTurns)}`;
      etaEl.title = recruitmentEtaTurns === null
        ? 'Brak dostępnego limitu rekrutacji na turę'
        : `Szacunek: ${recruitmentEtaTurns} ${tury(recruitmentEtaTurns)} (limit rekrutacji na turę: ${unitsPerTurn})`;
      qi.appendChild(etaEl);
      if (player) {
        const up = el('button', 'btn btn-sm', '↑');
        up.style.cssText = 'padding:0 0.35em;';
        (up as HTMLButtonElement).disabled = i <= 0;
        up.setAttribute('aria-label', `Przesuń „${it.nazwa}” wyżej w kolejce rekrutacji`);
        up.addEventListener('click', () => moveRecruitmentQueueItemBy(city, i, -1, queueOwnerId, queueSnapshot, sc, opts?.onMutated));
        const down = el('button', 'btn btn-sm', '↓');
        down.style.cssText = 'padding:0 0.35em;';
        (down as HTMLButtonElement).disabled = i >= rq.length - 1;
        down.setAttribute('aria-label', `Przesuń „${it.nazwa}” niżej w kolejce rekrutacji`);
        down.addEventListener('click', () => moveRecruitmentQueueItemBy(city, i, 1, queueOwnerId, queueSnapshot, sc, opts?.onMutated));
        const x = el('button', 'btn btn-sm', '✕');
        x.style.cssText = 'padding:0 0.35em;';
        x.title = 'Usuń z kolejki (zwrot opłaty do skarbca)';
        x.setAttribute('aria-label', `Usuń „${it.nazwa}” z kolejki rekrutacji (zwrot opłaty)`);
        x.addEventListener('click', () => cancelRecruitmentQueueItem(city, i, queueOwnerId, queueSnapshot, sc, opts?.onMutated));
        qi.appendChild(up);
        qi.appendChild(down);
        qi.appendChild(x);
      }
      sc.appendChild(qi);
    }
    if (player) bindRecruitQueueDragReorder(sc, city, opts?.onMutated, queueOwnerId, queueSnapshot);
    wrap.appendChild(sc);
  }
  mount.appendChild(wrap);
}

/** Kolejka budynków (pozycje 2+ w kolejce produkcji). */
function appendBuildQueueSection(
  mount: HTMLElement,
  city: City,
  player: boolean,
  prod: CityProduction,
  pracaBudynki: number,
): void {
  if (prod.kolejka.length <= 1) return;
  const data = gameData();
  // P-PRODUKCJA-BRAK-PROMOCJI-NA-GORE-KOLEJKI: front do zamiany przyciskiem "⇈"/strzałką ↑ na 1. pozycji.
  // / EN: front item, used by the "⇈"/first-row ↑ swap-with-front button below.
  const front = prod.kolejka[0] as ProductionItem;
  const qWrap = el('div');
  qWrap.style.cssText = 'margin-top:0.5em;padding-top:0.35em;border-top:1px solid var(--border);';
  const qh = el('div', 'gold', 'Kolejka budowy:');
  qh.style.cssText = 'font-size:0.78em;font-weight:700;margin-bottom:0.22em;';
  qWrap.appendChild(qh);
  {
    const sc = createScrollList('build-queue-scroll', {
      visible: BUILD_QUEUE_VISIBLE,
      rowEm: QUEUE_ROW_EM,
    });
    for (let i = 1; i < prod.kolejka.length; i++) {
      const it = prod.kolejka[i] as ProductionItem;
      const qi = el('div', 'qitem');
      qi.style.marginBottom = '0.15em';
      qi.dataset.queueIdx = String(i);
      if (player) qi.classList.add('qitem-draggable');
      if (player) {
        const grip = el('span', 'qitem-grip', '⋮⋮');
        grip.title = 'Przeciągnij, aby zmienić kolejność';
        qi.appendChild(grip);
      }
      const queueIcon = productionQueueIconSpan(data, it);
      qi.appendChild(queueIcon);
      if (data && it.kind === 'budynek') {
        const queueDef = findBuildingDef(data, it.id);
        if (queueDef) {
          // Read-only karta kolejki: celowo bez `item`, aby karta nie dostała
          // przycisków budowy/usunięcia ani żadnego callbacku mutującego kolejkę.
          attachInteractiveDetail(
            queueIcon,
            () => buildBuildingBuildTabDetailCard(queueDef, data, city, {
              ctx: productionCtxForCity(city),
              techs: cfg.getUnlockedTechs?.(city.ownerId) ?? [],
            }),
            { delayMs: 260, sideHint: 'auto' },
          );
        }
      }
      const qLabel = el('span');
      qLabel.style.cssText = 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
      qLabel.textContent = it.nazwa;
      qi.appendChild(qLabel);
      const buildingPracaBudynki = buildingWorkPerTurnForCity(city, pracaBudynki);
      const cumEta = queueItemCumulativeEta(prod, i, pracaBudynki, buildingPracaBudynki);
      const ownEta = queueItemOwnEta(
        it.koszt,
        it.kind === 'budynek' ? buildingWorkPerTurnForCity(city, pracaBudynki) : pracaBudynki,
      );
      const etaEl = el('span', 'qitem-eta');
      if (cumEta !== null) {
        etaEl.textContent = `gotowy za ~${cumEta} ${tury(cumEta)}`;
        etaEl.title =
          `Szacunek przy +${pracaBudynki} Pracy/turę do budynków` +
          (ownEta !== null && ownEta !== cumEta ? ` · sam budynek: ~${ownEta} ${tury(ownEta)}` : '');
      } else if (ownEta !== null) {
        etaEl.textContent = `~${ownEta} ${tury(ownEta)}`;
        etaEl.classList.add('muted-eta');
        etaEl.title =
          prod.wstrzymana === true
            ? `Budynek: ~${ownEta} ${tury(ownEta)} po wznowieniu (kolejka wstrzymana)`
            : `Sam budynek: ~${ownEta} ${tury(ownEta)} przy +${pracaBudynki} Pracy/turę`;
      } else {
        etaEl.textContent = 'brak Pracy';
        etaEl.classList.add('muted-eta');
        etaEl.title = 'Brak Pracy skierowanej do budynków — ustaw suwak „Budynki”';
      }
      qi.appendChild(etaEl);
      const idx = i;
      // P-PRODUKCJA-BRAK-PROMOCJI-NA-GORE-KOLEJKI (Maciej): dotąd ↑↓ przesuwały pozycję
      // WYŁĄCZNIE wewnątrz kolejki oczekujących -- nie dało się "wciągnąć" żadnej pozycji na
      // sam szczyt (zamieniając ją z aktualnie budowanym elementem). "⇈" zamienia od razu z
      // frontem z dowolnej pozycji; na 1. pozycji kolejki (idx===1) robi to teraz też ↑ -- była
      // martwa (zawsze disabled, i<=1), więc "utykała na granicy" zamiast dokończyć ruch.
      // P-PROMOCJA-FRONT-RESET-POSTEPU-Q1=B (Maciej 2026-08-13): postęp Pracy frontu
      // (prod.postep) NIE resetuje się już do 0 przy zamianie -- jest bankowany NA itemie,
      // który schodzi z frontu (patrz promoteToFront() -- pole ProductionItem.postep), i wraca
      // do niego w całości, gdy ten wróci na front. RUNDA 2 (naprawa B1, dropFrontItem):
      // powrót na front działa TAKŻE przy naturalnym dokończeniu poprzedzającego elementu
      // (advanceProduction) i przy wykupie (rushProduction), nie tylko przy ponownej ręcznej
      // zamianie -- tooltip niżej odzwierciedla wszystkie trzy ścieżki.
      // / EN: the front's Praca progress (prod.postep) no longer resets to 0 on swap -- it is
      // banked ON the item leaving the front (see promoteToFront() -- ProductionItem.postep)
      // and returns to it in full once it becomes the front again. ROUND 2 (B1 fix,
      // dropFrontItem): the return also happens on the preceding item's natural completion
      // (advanceProduction) and on rush-buy (rushProduction), not only on a manual re-swap --
      // the tooltip below reflects all three paths.
      const promote = el('button', 'btn btn-sm', '⇈');
      promote.style.cssText = 'padding:0 0.35em;';
      promote.title =
        `Ustaw jako aktualnie budowane — zamienia miejscami z „${front.nazwa}” ` +
        `(zebrana Praca „${front.nazwa}”: ${Math.round(prod.postep)}/${front.koszt} — zostanie zachowana i wróci na front, ` +
        `gdy ten element ponownie stanie się aktualnie budowanym — czy to przez kolejną zamianę, czy przez naturalne dokończenie poprzedzającego elementu)`;
      promote.addEventListener('click', () => { setProd(city.id, promoteToFront(getProd(city.id), idx)); rerender(); });
      const up = el('button', 'btn btn-sm', '↑');
      up.style.cssText = 'padding:0 0.35em;';
      (up as HTMLButtonElement).disabled = false;
      up.title = idx === 1
        ? `Ustaw jako aktualnie budowane — zamienia miejscami z „${front.nazwa}”`
        : 'Przesuń w górę kolejki oczekujących';
      up.addEventListener('click', () => {
        if (idx === 1) { setProd(city.id, promoteToFront(getProd(city.id), idx)); }
        else { setProd(city.id, moveQueueItem(getProd(city.id), idx, -1)); }
        rerender();
      });
      const down = el('button', 'btn btn-sm', '↓');
      down.style.cssText = 'padding:0 0.35em;';
      (down as HTMLButtonElement).disabled = i >= prod.kolejka.length - 1;
      down.addEventListener('click', () => { setProd(city.id, moveQueueItem(getProd(city.id), idx, 1)); rerender(); });
      const x = el('button', 'btn btn-sm', '✕');
      x.style.cssText = 'padding:0 0.35em;';
      x.title = 'Usuń z kolejki (zwrot surowców do puli państwa)';
      x.addEventListener('click', () => { cancelQueueItem(city, idx); });
      if (player) { qi.appendChild(promote); qi.appendChild(up); qi.appendChild(down); qi.appendChild(x); }
      sc.appendChild(qi);
    }
    if (player) bindBuildQueueDragReorder(sc, city);
    qWrap.appendChild(sc);
  }
  mount.appendChild(qWrap);
}

function renderProd(mount: HTMLElement, city: City, view: CityView | null): void {
  mount.innerHTML = '';
  const prod = getProd(city.id);
  const front = frontItem(prod);
  const data = gameData();
  const pracaSplit = view ? cityPracaSplit(city, view, data) : null;
  const pracaBud = pracaSplit?.doBudynkow ?? 0;
  const pracaBudForEta = front?.kind === 'budynek'
    ? buildingWorkPerTurnForCity(city, pracaBud)
    : pracaBud;
  const player = isMeCity(city.ownerId); // AI cities -> read-only (no build/queue controls)
  const hasBuildQueue = prod.kolejka.length > 1;
  const hasRecruitQueue = (prod.rekrutacja ?? []).length > 0;
  const hasAutoToolbar = !!(player && cfg.getBudowaState?.(city.id));
  if (!front && !hasBuildQueue && !hasRecruitQueue && !hasAutoToolbar) {
    mount.style.display = 'none';
    return;
  }
  mount.style.display = '';
  mount.appendChild(el('div', 'ptitle', '<span>Produkcja</span>'));

  if (player && cfg.getBudowaState) {
    const bState = cfg.getBudowaState(city.id);
    if (bState) {
      const bToolbar = el('div', 'okolica-toolbar budowa-toolbar');
      bToolbar.style.cssText = 'margin:0.06em 0 0.18em;';
      const bProfiles = el('div', 'okolica-toolbar-profiles');
      appendBudowaToolbarProfiles(bProfiles, city, bState.priorytetTypow, bState.tryb, bState.lista);
      const globalAutoBuildOn = cfg.isAutoBuildEnabled ? cfg.isAutoBuildEnabled() : true;
      // R-WEB-CITY-ADMINISTRATOR-Q1: autobudowa w mieście wymaga DZIAŁAJĄCEGO administratora.
      const admStProd = cfg.getCityAdministratorState?.(city.id) ?? null;
      const adminMissing = admStProd !== null && !admStProd.working;
      const autoBuildOn = globalAutoBuildOn && !adminMissing;
      const autoLockHint = !globalAutoBuildOn ? AUTO_BUILD_DISABLED_HINT : AUTO_BUILD_NEEDS_ADMINISTRATOR_HINT;
      if (!autoBuildOn) {
        // R-WEB-SETTINGS-AUTOBUILD-TOGGLE-Q1: wszystkie przyciski AUTO budowy wyszarzone (zostaje „Ręczny”).
        bProfiles.querySelectorAll('button').forEach(btn => {
          if (btn.classList.contains('reczny')) return;
          btn.disabled = true;
          btn.classList.remove('on');
          btn.classList.add('auto-build-locked');
          btn.style.opacity = '0.4';
          btn.title = autoLockHint;
        });
        bProfiles.querySelectorAll('.budowa-prio-badge').forEach(b => b.remove());
        bProfiles.setAttribute('data-auto-build-locked', '1');
        const note = el('div', 'muted', autoLockHint);
        note.style.cssText = 'font-size:0.68em;margin-top:0.1em;';
        note.setAttribute('data-auto-build-hint', '1');
        bToolbar.appendChild(bProfiles);
        bToolbar.appendChild(note);
      } else {
        bToolbar.appendChild(bProfiles);
      }
      if (bState.tryb === 'lista' && autoBuildOn) {
        appendBudowaListaBar(bToolbar, city, bState.lista, bState.biblioteka);
      }
      mount.appendChild(bToolbar);
    }
  }

  if (front) {
    const paused = getProd(city.id).wstrzymana === true;
    const e = paused ? null : etaTurns(front.koszt, prod.postep, pracaBudForEta);
    const pct = front.koszt > 0 ? Math.round(Math.min(1, prod.postep / front.koszt) * 100) : 100;
    const workIc = cityPanelChipIconWrap('res-work', 12);
    const pauseBadge = paused
      ? ' <span style="font-size:0.7em;background:#7a4800;color:#ffd090;border:1px solid #c07020;border-radius:3px;padding:0 0.35em;vertical-align:middle;">wstrzymana</span>'
      : '';
    const row = el('div');
    row.style.cssText = 'display:flex;gap:0.55em;align-items:flex-start;';
    appendProductionPicon(row, data, front);
    if (data && front.kind === 'budynek') {
      const frontIcon = row.querySelector('.picon') as HTMLElement | null;
      const frontDef = findBuildingDef(data, front.id);
      if (frontIcon && frontDef) {
        // Read-only karta aktywnego budynku; podgląd nie dotyka `setProd`.
        attachInteractiveDetail(
          frontIcon,
          () => buildBuildingBuildTabDetailCard(frontDef, data, city, {
            ctx: productionCtxForCity(city),
            techs: cfg.getUnlockedTechs?.(city.ownerId) ?? [],
          }),
          { delayMs: 260, sideHint: 'auto' },
        );
      }
    }
    const body = el('div');
    body.style.flex = '1';
    body.innerHTML =
        `<div style="font-size:1.05em;font-weight:700;" class="gold">${front.nazwa}${pauseBadge}</div>` +
        `<div class="muted" style="font-size:0.78em;">${front.kind === 'budynek' ? 'Budynek' : 'Jednostka'} • Koszt: ${front.koszt} ${workIc}</div>` +
        `<div class="rsb" style="font-size:0.78em;margin:0.22em 0 0.15em;">` +
          `<span class="muted">Zebrana Praca: <span class="gold">${Math.round(prod.postep)} / ${front.koszt}</span> ${workIc}</span>` +
          (paused
            ? `<span style="color:#e08030;font-weight:600;">Wstrzymane — brak postępu</span>`
            : `<span class="blue">${formatBuildEtaLabel(e)}</span>`) +
        `</div>` +
        `<div class="bwrap"><div class="bfill" style="width:${pct}%;background:linear-gradient(90deg,#8a6418,var(--gold));"></div></div>`;
    row.appendChild(body);
    mount.appendChild(row);

    const actions = el('div');
    actions.style.cssText = 'margin-top:0.35em;display:flex;gap:0.3em;flex-wrap:wrap;';
    // Wykup (rush-buy) -- only when the engine exposes treasury + a spend hook.
    if (cfg.getTreasury && cfg.onRushBuy) {
      const koszt = rushCost(prod, rushCostModifierForCity(city));
      const skarb = cfg.getTreasury(city.ownerId);
      const stac = skarb >= koszt;
      const wykup = el('button', 'btn btn-g');
      wykup.innerHTML = `${cityPanelChipIconWrap('res-treasury', 14)} Wykup (${koszt})`;
      (wykup as HTMLButtonElement).disabled = !stac;
      wykup.title = stac ? 'Zapłać złotem i ukończ natychmiast' : 'Za mało złota (' + skarb + '/' + koszt + ')';
      wykup.addEventListener('click', () => { cfg.onRushBuy?.(city.id, front, koszt); rerender(); });
      actions.appendChild(wykup);
    }
    // Wstrzymaj / Wznów — przełącza flagę wstrzymana dla pozycji w budowie.
    const wstBtn = el('button', 'btn btn-sm', paused ? 'Wznów' : 'Wstrzymaj');
    wstBtn.title = paused ? 'Wznów produkcję' : 'Wstrzymaj produkcję (postęp zachowany)';
    wstBtn.addEventListener('click', () => {
      const cur = getProd(city.id);
      setProd(city.id, setPaused(cur, !cur.wstrzymana));
      rerender();
    });
    actions.appendChild(wstBtn);
    const usun = el('button', 'btn btn-sm', '✕ Usuń');
    usun.title = 'Usuń z kolejki (zwrot surowców do puli państwa)';
    usun.addEventListener('click', () => { cancelQueueItem(city, 0); });
    actions.appendChild(usun);
    if (player) mount.appendChild(actions);
  }

  appendBuildQueueSection(mount, city, player, prod, pracaBud);
  appendRecruitmentQueue(mount, city, player);
}

function missingTechSteps(data: GameData, techName: string, unlocked: ReadonlySet<string>): string[] {
  const chain = techPrereqChain(data, techName);
  return chain.filter(t => !unlocked.has(t));
}

function formatBuildingCatalogLockHint(
  entry: BuildingCatalogEntry,
  data: GameData,
  unlockedTechs: readonly string[],
  brakZasobow: readonly string[] = [],
  builtBuildingIds: readonly string[] = [],
): string {
  if (entry.status === 'built') return 'Już wybudowany w tym mieście';
  if (entry.status === 'queued') return '⏳ W kolejce produkcji';
  if (entry.status === 'ready') return '';
  if (entry.locationBlocked === 'stolica') return '🔒 Tylko w stolicy';
  if (entry.locationBlocked === 'region') return '🔒 Tylko poza stolicą';

  const parts: string[] = [];
  // R-WEB-RECRUIT-LIST-REGRESSION-Q1 r3: brak surowca wprost (czego brakuje), nie tylko „Niedostępny”.
  if (brakZasobow.length > 0) parts.push(`Brakuje: ${brakZasobow.join(' · ')}`);
  let techIc = '';
  if (entry.missingTech) {
    techIc = techIconHintSpan(entry.missingTech);
    const unlocked = new Set(unlockedTechs);
    const steps = missingTechSteps(data, entry.missingTech, unlocked);
    if (steps.length > 0) {
      parts.push(`Zbadaj: ${steps.join(' → ')}`);
    } else {
      parts.push(`Zbadaj: ${entry.missingTech}`);
    }
    const tdef = getTechDef(data, entry.missingTech);
    if (tdef?.['wymagany budynek'] && !isEmptyDataVal(tdef['wymagany budynek'])) {
      parts.push(`wymaga budynku: ${tdef['wymagany budynek']}`);
    }
    if (tdef?.['Koszt nauki'] != null) {
      parts.push(`koszt badania ${tdef['Koszt nauki']}${naukaCostSuffix()}`);
    }
  }
  const missingBuildings = (CITY_BUILDING_PREREQ_ALL[entry.id] ?? [])
    .filter(id => !builtBuildingIds.includes(id))
    .map(id => data.buildings.find(b => b.id === id)?.nazwa ?? id);
  if (missingBuildings.length > 0) {
    parts.push(`Najpierw ukończ: ${missingBuildings.join(' i ')}`);
  }
  if (entry.wymagania && !isEmptyDataVal(entry.wymagania)) {
    parts.push(entry.wymagania);
  }
  return parts.length > 0 ? `🔒 ${techIc}${parts.join(' · ')}` : '🔒 Niedostępny';
}

/** Podpowiedź badań do podglądu epoki (toggle B) — łańcuch tech nawet gdy gracz już ma odblokowane. */
function formatBuildingPreviewHint(
  def: BuildingDef,
  data: GameData,
  unlockedTechs: readonly string[],
): string {
  const parts: string[] = [];
  const tech = (def.techUnlock ?? '').trim();
  const unlocked = new Set(unlockedTechs);
  if (tech) {
    const steps = missingTechSteps(data, tech, unlocked);
    if (steps.length > 0) {
      parts.push(`🔒 ${techIconHintSpan(tech)}Zbadaj: ${steps.join(' → ')}`);
    } else {
      parts.push('Badania OK — można budować (lista powyżej)');
    }
    const tdef = getTechDef(data, tech);
    if (tdef?.['wymagany budynek'] && !isEmptyDataVal(tdef['wymagany budynek'])) {
      parts.push(`wymaga budynku: ${tdef['wymagany budynek']}`);
    }
    if (tdef?.['Koszt nauki'] != null) {
      parts.push(`koszt badania ${tdef['Koszt nauki']}${naukaCostSuffix()}`);
    }
  } else {
    parts.push('Brak wymogu badań');
  }
  const wym = (def as unknown as Record<string, unknown>).wymagania;
  if (typeof wym === 'string' && !isEmptyDataVal(wym)) {
    parts.push(wym);
  }
  return parts.join(' · ');
}

function productionCtxForCity(city: City): AvailabilityContext {
  const raw = cfg.getResourceAccess?.(city.id);
  const activeResourceLabels = Array.isArray(raw)
    ? raw
    : (raw?.active ?? []);
  const empireActiveResourceLabels = cfg.getEmpireResourceAccess?.(city.ownerId);
  const empireBuiltIds = cfg.getEmpireBuiltIds?.(city.ownerId);
  return {
    epoch: cfg.getEpoch?.(city.ownerId) ?? 1,
    builtBuildingIds: cfg.getBuiltBuildingIds?.(city.id) ?? [],
    productionQueue: getProd(city.id).kolejka,
    buildingLevel: 1,
    civBonusy: cfg.getCivBonusy?.(city.ownerId) ?? [],
    civUnitNacja: unitNacjaForCivKey(cfg.getCivKey?.(city.ownerId)),
    placedImprovements: cfg.getPlacedImprovements?.() ?? null,
    hasKopalniaNaZlozuZelaza: cfg.getHasKopalniaNaZlozuZelaza?.() ?? false,
    aliveUnitTypeNames: cfg.getAliveUnitTypeNames?.(city.ownerId),
    buildingCostPace: cfg.getBuildingCostPace?.() ?? 'niski',
    kosztJednostekPace: cfg.getKosztJednostekPace?.() ?? 'niski',
    ownerId: city.ownerId,
    difficulty: cfg.getDifficulty?.() ?? 'normal',
    activeResourceLabels,
    empireActiveResourceLabels,
    empireBuiltIds,
    empireResourceStock: cfg.getEmpireStock?.(city.ownerId),
    cityHasCoastOrRiver: cfg.getCityHasCoastOrRiver?.(city.id) ?? false,
    cityHasRiver: cfg.getCityHasRiver?.(city.id) ?? false,
    // ADMIN-STOLICA (2026-07-25): jedno źródło prawdy o stolicy — capitalCityIdForOwner
    // (main.ts), tu przez cfg.getCapitalCityId (patrz getCapitalCityId doc powyżej —
    // wyznaczona stolica z fallbackiem na najstarsze miasto, NIE heurystyka
    // turn-economy.ts "pierwsze miasto w tablicy"). Ownerid-agnostyczne (parytet AI).
    isCapital: (cfg.getCapitalCityId?.(city.ownerId) ?? null) === city.id,
  };
}

function collectEraPreviewEntries(
  data: GameData,
  techs: readonly string[],
  prodCtx: {
    epoch?: number;
    builtBuildingIds?: readonly string[];
    productionQueue?: readonly ProductionItem[];
    buildingLevel?: number;
    civBonusy?: readonly CivBonusLite[];
  },
  fullEraPreview: boolean,
): BuildingCatalogEntry[] {
  const catalog = eraBuildingCatalog(data, techs, prodCtx);
  const built = new Set(prodCtx.builtBuildingIds ?? []);
  const queued = new Set(
    (prodCtx.productionQueue ?? [])
      .filter(it => it.kind === 'budynek')
      .map(it => it.id),
  );
  return catalog.filter(e => {
    if (built.has(e.id) || queued.has(e.id)) return false;
    // ADMIN-STOLICA (Maciej 2026-07-26 playtest): budynek z `lokalizacja: 'stolica'|'region'`
    // odrzucony WYŁĄCZNIE przez bramkę lokalizacji (locationBlocked) nigdy nie stanie się
    // budowalny w TYM mieście — to ograniczenie jest trwałe (nie "jeszcze niedostępne", jak
    // brak tech/surowca/budynku-warunku), więc karta w ogóle nie trafia na listę (ani do
    // "Jeszcze zablokowane", ani do "Podgląd epoki"/"Podgląd badań" — tam też byłaby myląca,
    // bo formatBuildingPreviewHint nie zna bramki lokalizacji i pokazałby "Badania OK").
    // eraBuildingCatalog (production.ts) CELOWO nadal zwraca ten wpis jako status='locked' +
    // locationBlocked — to surowe źródło prawdy silnika (testowane wprost w
    // administracja-stolica-test.cjs); filtrowanie dla UI robimy tutaj, jednym miejscem.
    if (e.locationBlocked) return false;
    if (fullEraPreview) return true;
    return e.status === 'locked';
  });
}

const COMPACT_PRODUCTION_MEDIA = '(max-width: 603px) and (pointer: coarse)';
let productionNamesMedia: AbortController | undefined;
type CompactBuildingName = { opener: HTMLElement; def: BuildingDef };

function openCompactProductionBuilding(opener: HTMLElement, def: BuildingDef): void {
  ensureEntityCardBuildingStyles();
  openEntityCard('building', def.id, { mode: 'dialog' });
  const overlayId = topEscapeOverlay()?.id;
  if (!overlayId?.startsWith(`entity-card-building-${def.id}-`)) return;
  const dialog = Array.from(document.querySelectorAll<HTMLElement>('.entity-card-dialog')).reverse().find(
    el => el.firstElementChild?.getAttribute('data-entity-id') === def.id
      && el.firstElementChild?.getAttribute('data-entity-kind') === 'building',
  );
  const backdrop = dialog?.parentElement;
  if (!dialog || !backdrop || dialog.hasAttribute('data-compact-production-dialog')) return;
  dialog.setAttribute('data-compact-production-dialog', '');
  dialog.setAttribute('aria-modal', 'true');
  dialog.tabIndex = -1;
  const controller = new AbortController();
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || event.defaultPrevented || topEscapeOverlay()?.id !== overlayId) return;
    const items = Array.from(dialog.querySelectorAll<HTMLElement>(
      'button, a[href], input, select, textarea, summary, [tabindex], [contenteditable="true"]',
    )).filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]')
      && el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible');
    const active = document.activeElement;
    const boundary = event.shiftKey ? items[0] : items[items.length - 1];
    if (items.some(el => el === active) && active !== boundary) return;
    event.preventDefault();
    (event.shiftKey ? items[items.length - 1] ?? dialog : items[0] ?? dialog).focus();
  }, { signal: controller.signal });
  const removed = new MutationObserver(() => {
    if (backdrop.isConnected) return;
    removed.disconnect();
    controller.abort();
    if (topEscapeOverlay()?.id === 'city-panel' && opener.isConnected
        && opener.getAttribute('role') === 'button') opener.focus({ preventScroll: true });
  });
  removed.observe(document.body, { childList: true });
  dialog.focus({ preventScroll: true });
}

function syncCompactProductionNames(names: readonly CompactBuildingName[]): void {
  productionNamesMedia?.abort();
  const controller = new AbortController();
  productionNamesMedia = controller;
  const media = window.matchMedia(COMPACT_PRODUCTION_MEDIA);
  const sync = (): void => {
    for (const { opener, def } of names) {
      if (media.matches) {
        opener.setAttribute('role', 'button');
        opener.tabIndex = 0;
        opener.setAttribute('aria-label', `Otwórz kartę budynku: ${def.nazwa}`);
      } else {
        opener.removeAttribute('role');
        opener.removeAttribute('tabindex');
        opener.removeAttribute('aria-label');
      }
    }
  };
  sync();
  media.addEventListener('change', sync, { signal: controller.signal });
}

/** Wiersz podglądu budynku epoki (zablokowany / w kolejce / wybudowany — bez duplikatu listy akcji). */
function appendCatalogBuildingRow(
  scroll: HTMLElement,
  entry: BuildingCatalogEntry,
  def: BuildingDef | undefined,
  data: GameData,
  city: City,
  prodCtx: AvailabilityContext,
  techs: readonly string[],
  lockHint: string,
  opts?: { forceLocked?: boolean; compactBuildingNames?: CompactBuildingName[] },
): void {
  const previewLocked = opts?.forceLocked === true;
  if (!def) {
    const row = el('div', 'item-row');
    row.textContent = entry.nazwa;
    scroll.appendChild(row);
    return;
  }

  const row = el('div', 'bld-compact-row is-locked cannot-build-row');
  const ic = el('div', 'bld-compact-ic');
  fillIconElement(ic, buildingIconHtml(def));
  row.appendChild(ic);
  const name = el('span', 'bld-compact-name');
  name.textContent = def.nazwa;
  if (opts?.compactBuildingNames) {
    // Desktop keeps its original hover detail; mobile gets a separate real name target.
    opts.compactBuildingNames.push({ opener: name, def });
    const open = (event: Event): void => {
      if (name.getAttribute('role') !== 'button') return;
      event.preventDefault();
      event.stopPropagation();
      openCompactProductionBuilding(name, def);
    };
    name.addEventListener('click', open);
    name.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') open(event);
    });
    row.addEventListener('mouseenter', event => {
      if (name.getAttribute('role') === 'button') event.stopImmediatePropagation();
    });
  }
  row.appendChild(name);

  const actions = el('div', 'bld-compact-actions');
  appendDisabledBuildActionButtons(actions, 'Buduj', lockHint);
  row.appendChild(actions);

  if (!previewLocked && entry.status === 'ready') {
    const tag = el('span', 'bld-catalog-ready-tag');
    tag.style.fontSize = '0.62em';
    tag.textContent = 'Można budować';
    actions.insertBefore(tag, actions.firstChild);
  }

  attachHoverDetail(
    row,
    () => buildBuildingBuildTabDetailCard(def, data, city, {
      locked: previewLocked || entry.status === 'locked',
      lockHint: previewLocked || entry.status === 'locked' ? lockHint : undefined,
      ctx: prodCtx,
      techs,
    }),
    220,
    'left',
  );
  scroll.appendChild(row);
}

/** Lista „Dostępne do budowy” (R-WEB-RECRUIT-LIST-REGRESSION-Q1 r3: eksport pod test regresji
 *  tools/building-resource-visibility-ui-test.cjs — ten sam kod co w panelu miasta). */
export function renderBuildList(
  mount: HTMLElement,
  city: City,
  data: GameData | null,
  view: CityView | null,
  opts?: { visibleRows?: number; scrollFill?: boolean; compactBuildingNames?: CompactBuildingName[] },
): void {
  mount.innerHTML = '';
  const titleRow = el('div');
  titleRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:0.35em;flex-wrap:wrap;margin-bottom:0.12em;';
  titleRow.appendChild(el('div', 'ptitle', '<span>Dostępne do budowy</span>'));
  const previewLbl = el('label');
  previewLbl.style.cssText = 'display:flex;align-items:center;gap:0.28em;font-size:0.68em;color:var(--muted);cursor:pointer;user-select:none;white-space:nowrap;';
  const previewChk = document.createElement('input');
  previewChk.type = 'checkbox';
  previewChk.checked = showEraBuildingPreview;
  previewChk.setAttribute('aria-label', 'Podgląd badań — cała epoka na dole listy');
  previewChk.addEventListener('change', () => {
    setShowEraBuildingPreview(previewChk.checked);
    rerender();
  });
  previewLbl.appendChild(previewChk);
  previewLbl.appendChild(document.createTextNode('Podgląd badań'));
  titleRow.appendChild(previewLbl);
  mount.appendChild(titleRow);
  if (!data) { mount.appendChild(el('div', 'muted', 'Brak danych gry')); return; }
  if (!isMeCity(city.ownerId)) { mount.appendChild(el('div', 'muted', 'Miasto rywala — budowa niedostępna (podgląd).')); return; }
  // SUROW-UI-B1: pasek „ikona + ilość" surowców magazynowanych (Total War-style),
  // nad listą budowy — patrz mockup „Surowce magazyn i formy v1" KLATKA B kontekst 2.
  appendCityResourceStockStrip(mount, city);
  const praca = view ? view.praca : 0;
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const techs = cfg.getUnlockedTechs?.(city.ownerId) ?? [];
  const built = cfg.getBuiltBuildingIds?.(city.id) ?? [];
  const civBonusy = cfg.getCivBonusy?.(city.ownerId) ?? [];
  const prodState = getProd(city.id);
  const prodCtx = productionCtxForCity(city);
  // R-WEB-RECRUIT-LIST-REGRESSION-Q1 r3 (2026-10-24): lista budowy pokazuje budynki możliwe do
  // wybudowania, których brakuje surowca etykietowego (Glina/Drewno/…) — wyszarzone z chipem
  // przyczyny. Tylko widok: AI i walidacja używają buildableProduction bez tej flagi.
  const allBuildable = sortProductionItemsByBuildability(
    buildableProduction(city, data, techs, { ...prodCtx, showResourceGatedBuildings: true }),
    city,
    data,
    prodCtx,
    techs,
  );
  // Łańcuch fortyfikacji: etap, do którego stoi niższy etap, to AWANS („Ulepsz”), nie „Buduj”.
  const chainSource = (it: ProductionItem): string | null =>
    it.kind === 'budynek' ? skipChainUpgradeSource(it.id, built, data.buildings) : null;
  const items = allBuildable.filter(it => chainSource(it) === null);
  const chainUps = allBuildable.filter(it => chainSource(it) !== null);
  const itemIds = new Set(allBuildable.map(it => it.id));

  const skarb = cfg.getTreasury?.(city.ownerId);

  const ups: ProductionItem[] = [];
  if (built.length > 0) {
    const seenUpgrade = new Set<string>();
    for (const id of built) {
      if (seenUpgrade.has(id)) continue;
      seenUpgrade.add(id);
      const def = data.buildings.find(b => b.id === id);
      if (!def || def.maksPoziom <= 1) continue;
      if (buildingTypeQueued(id, prodState.kolejka)) continue;
      const targetLevel = buildingLevelForEpoch(def.epokaWejscia, epoch, def.maksPoziom, def.poziomTechGate, techs);
      if (targetLevel <= 1) continue;
      const item = buildingProductionItem(
        id,
        data,
        targetLevel,
        civBonusy,
        cfg.getBuildingCostPace?.() ?? 'niski',
        city.ownerId,
        cfg.getDifficulty?.() ?? 'normal',
      );
      if (!item) continue;
      const nazwaPoziom: string = (def.nazwyPoziomow[targetLevel - 1] ?? '');
      const levelLabel = nazwaPoziom.length > 0
        ? `${def.nazwa} → poz. ${targetLevel} (${nazwaPoziom})`
        : `${def.nazwa} → poziom ${targetLevel}`;
      ups.push({ ...item, nazwa: levelLabel });
    }
  }

  const eraName = EPOCH_NUMBER_TO_NAME[epoch] ?? `Epoka ${epoch}`;
  const fullEraPreview = showEraBuildingPreview;
  const previewEntries = collectEraPreviewEntries(data, techs, prodCtx, fullEraPreview);

  const sortedUps = sortProductionItemsByBuildability([...chainUps, ...ups], city, data, prodCtx, techs);

  if (items.length === 0 && sortedUps.length === 0 && previewEntries.length === 0) {
    mount.appendChild(el('div', 'muted', '(brak budynków — zbadaj technologie)'));
    appendUpgradeAllStatus(mount);
    return;
  }

  const scroll = createScrollList(
    'list-scroll',
    opts?.scrollFill
      ? { fill: true }
      : opts?.visibleRows != null
        ? { visible: opts.visibleRows, rowEm: LIST_ROW_HEIGHT_COMPACT }
        : undefined,
  );
  for (const it of items) {
    appendBuildableItemRow(scroll, city, it, data, { praca, skarb, buildLabel: 'Buduj' });
  }
  if (sortedUps.length > 0) {
    const hRow = el('div');
    hRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:0.35em;margin:0.35em 0 0.2em;padding-top:0.25em;border-top:1px solid var(--border);';
    const h = el('div', 'muted', 'Ulepsz');
    h.style.cssText = 'font-size:0.72em;';
    hRow.appendChild(h);
    // Aktywne wiersze „Ulepsz" = te, których przycisk Ulepsz jest włączony (wymagania spełnione)
    // i które NIE są już w kolejce (klik Ulepsz na pozycji już zakolejkowanej i tak nic nie robi).
    const activeUpgrades: ProductionItem[] = [];
    let readyButQueued = 0;
    for (const u of sortedUps) {
      const uDef = findBuildingDef(data, u.id);
      if (!uDef || !buildingCanBuildNow(uDef, city, data, prodCtx, techs)) continue;
      if (buildingTypeQueued(u.id, prodState.kolejka)) readyButQueued++;
      else activeUpgrades.push(u);
    }
    const bAll = el('button', 'btn btn-sm btn-b', 'Ulepsz wszystko') as HTMLButtonElement;
    // Liczba w tooltipie to górna granica: kolejne pozycje podlegają tym samym warunkom zasobów
    // co pojedynczy „Ulepsz" (addItem), więc faktyczny wynik może być mniejszy.
    const allTitle = activeUpgrades.length > 0
      ? `Dodaj do kolejki dostępne ulepszenia (do ${activeUpgrades.length}, zależnie od zasobów)`
      : (readyButQueued > 0
        ? 'Wszystkie dostępne ulepszenia są już w kolejce'
        : 'Brak ulepszeń do dodania — wymagania budowy nie są spełnione');
    applyBuildButtonVisualState(bAll, activeUpgrades.length > 0, allTitle);
    bAll.addEventListener('click', () => {
      if (activeUpgrades.length === 0) return;
      const n = enqueueActiveUpgradeRows(city, activeUpgrades);
      pendingUpgradeAllMsg = n > 0
        ? `Dodano do kolejki: ${n} ${pluralUlepszenia(n)}`
        : 'Brak ulepszeń do dodania';
      rerender();
    });
    hRow.appendChild(bAll);
    scroll.appendChild(hRow);
    appendUpgradeAllStatus(scroll);
    for (const u of sortedUps) {
      const srcId = chainSource(u);
      const fromName = srcId ? (findBuildingDef(data, srcId)?.nazwa ?? srcId) : undefined;
      appendBuildableItemRow(scroll, city, u, data, { praca, skarb, buildLabel: 'Ulepsz', upgrade: true, fromName });
    }
  }
  // Budynek już widoczny w liście budowy (wyszarzony z przyczyną) nie powtarza się w „Jeszcze
  // zablokowane” — ten sam wiersz, jedna informacja (tryb pełnego podglądu epoki zostaje bez zmian).
  const lockedPreview = fullEraPreview
    ? previewEntries
    : previewEntries.filter(e => !itemIds.has(e.id));
  if (lockedPreview.length > 0) {
    const h = el('div', 'muted');
    h.style.cssText = 'font-size:0.72em;margin:0.35em 0 0.2em;padding-top:0.25em;border-top:1px solid var(--border);';
    h.textContent = fullEraPreview
      ? `Podgląd epoki ${eraName} (badania)`
      : `Jeszcze zablokowane (epoka ${eraName})`;
    scroll.appendChild(h);
    for (const entry of lockedPreview) {
      const def = findBuildingDef(data, entry.id);
      const brakZasobow = def
        ? buildingRequirementChips(def, city, data, prodCtx, techs)
          .filter(c => c.kind === 'stock' && !c.met)
          .map(c => c.label)
        : [];
      const lockHint = fullEraPreview && def
        ? formatBuildingPreviewHint(def, data, techs)
        : formatBuildingCatalogLockHint(entry, data, techs, brakZasobow, prodCtx.builtBuildingIds);
      appendCatalogBuildingRow(scroll, entry, def, data, city, prodCtx, techs, lockHint, {
        forceLocked: fullEraPreview || entry.status === 'locked',
        compactBuildingNames: opts?.compactBuildingNames,
      });
    }
  }
  // Po „Ulepsz wszystko” wszystkie pozycje mogły wyjść z listy „Ulepsz” (przeszły do kolejki),
  // więc nagłówek sekcji mógł zniknąć — komunikat dokładamy tu, żeby zawsze był widoczny.
  appendUpgradeAllStatus(scroll);
  mount.appendChild(scroll);
}

function buildRecruitTabDetailCard(city: City, unitCount: number, skarb: number | undefined): HTMLDivElement {
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const mpSnap = cfg.getManpowerSnapshot?.(city.id);
  const multipliers = cfg.getManpowerMultipliers?.(city.ownerId);
  const maxMult = multipliers?.maxMult ?? civManpowerMaxMult(cfg.getCivBonusy?.(city.ownerId));
  const mpCostStd = unitManpowerCost(epoch, multipliers?.costMult ?? maxMult);

  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', '<span>Rekrutacja — szczegóły</span>'));
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    'Jednostki kupujesz za pieniądz ze skarbca imperium oraz rekrutów (Manpower) z puli całej cywilizacji. ' +
    'Werb zużywa tylko rekrutów imperium — ludność miasta nie spada. Zwiadowca — 0 kosztu Manpower. ' +
    'Opłacone pozycje trafiają do kolejki — max 1 gotowa na turę (v0.1).';
  card.appendChild(intro);
  appendDetailSection(card, 'Stan');
  const g = appendDetailGrid(card);
  gridDetailRow(g, 'Dostępne jednostki', String(unitCount));
  gridDetailRow(g, 'Skarb imperium', skarb != null ? `${skarb} 💰` : '—');
  if (mpSnap) {
    gridDetailRow(g, 'Rekruci (pula miasta)', `${formatManpowerCompact(mpSnap.manpowerBiezacy)} / ${formatManpowerCompact(mpSnap.manpowerMax)}`);
    if (mpSnap.empireAvailable !== undefined && mpSnap.empireOccupiedLiving !== undefined
      && mpSnap.empireReservedOrders !== undefined && mpSnap.empireMaximum !== undefined) {
      gridDetailRow(g, 'Dostępne MP imperium', formatManpowerCompact(mpSnap.empireAvailable));
      gridDetailRow(g, 'Zajęte przez jednostki', formatManpowerCompact(mpSnap.empireOccupiedLiving));
      gridDetailRow(g, 'Rezerwacje kolejek', formatManpowerCompact(mpSnap.empireReservedOrders));
      gridDetailRow(g, 'Maksimum MP imperium', formatManpowerCompact(mpSnap.empireMaximum));
      if ((mpSnap.empireOverLimit ?? 0) > 0) {
        gridDetailRow(g, 'MP ponad limitem', formatManpowerCompact(mpSnap.empireOverLimit ?? 0));
      }
    }
    gridDetailRow(g, 'Odnowa rekrutów (miasto / turę)', `+${formatManpowerCompact(mpSnap.regenPerTurn)}`);
    gridDetailRow(g, 'Koszt Manpower (typowy)', `${formatManpowerCompact(mpSnap.kosztJednostki)} · epoka ${mpSnap.epoka}`);
  } else {
    gridDetailRow(g, 'Koszt Manpower (typowy)', `${formatManpowerCompact(mpCostStd)} · epoka ${epoch}`);
  }
  const rq = getProd(city.id).rekrutacja?.length ?? 0;
  gridDetailRow(g, 'W kolejce', String(rq));
  return card;
}

function renderPurchasableUnits(
  mount: HTMLElement,
  city: City,
  data: GameData | null,
  opts?: { visibleRows?: number; w4?: boolean; scrollFill?: boolean; noInnerScroll?: boolean; armyBatch?: boolean },
): void {
  mount.innerHTML = '';
  const w4 = opts?.w4 === true;
  if (w4) {
    appendSectionTitleWithDetails(
      mount,
      '<span>Rekrutacja</span>',
      () => {
        if (!data) {
          const c = el('div', 'detail-card');
          c.appendChild(el('div', 'dc-note', 'Brak danych gry'));
          return c;
        }
        const units = recruitPanelPurchasableUnits(city, data);
        return buildRecruitTabDetailCard(city, units.length, cfg.getTreasury?.(city.ownerId));
      },
    );
  } else {
    mount.appendChild(el('div', 'ptitle', '<span>Rekrutuj jednostkę (za Pieniądz)</span>'));
  }
  if (!data) { mount.appendChild(el('div', 'muted', 'Brak danych gry')); return; }
  if (!isMeCity(city.ownerId)) {
    mount.appendChild(el('div', 'muted', 'Miasto rywala — zakup niedostępny (podgląd).'));
    return;
  }
  // R-REKRUTACJA-PODGLAD-SUROWCOW-Q1: pasek surowców faktycznie uczestniczących
  // w koszcie/utrzymaniu jednostek dostępnych do rekrutacji w tym mieście/epoce
  // (dynamicznie, patrz appendRecruitMilitaryResourceStrip).
  const units = recruitPanelPurchasableUnits(city, data);
  appendRecruitMilitaryResourceStrip(mount, city, data, units);
  const skarb = cfg.getTreasury?.(city.ownerId);
  const rqLen = getProd(city.id).rekrutacja?.length ?? 0;
  // One owner ledger read covers the entire synchronous card list. Click handlers
  // still query the live ledger again before accepting a purchase.
  const manpowerAvailable = empireRekruciTotal(city);

  if (w4) {
    appendTabIndicators(mount, [
      {
        icon: cityPanelChipIcon('res-treasury', 14),
        label: 'Skarb',
        value: skarb != null ? String(skarb) : '—',
        cls: 'gold',
      },
      {
        icon: cityPanelChipIcon('cp-recruit', 14),
        label: 'Dostępne',
        value: String(units.length),
        cls: units.length > 0 ? 'green' : 'muted',
      },
      {
        icon: cityPanelChipIcon('tb-army', 14),
        label: 'Kolejka',
        value: String(rqLen),
        cls: rqLen > 0 ? 'blue' : 'muted',
      },
    ]);
  }

  if (units.length === 0) {
    mount.appendChild(el('div', 'muted', '(brak jednostek do kupienia — zbadaj technologie / Koszary)'));
    return;
  }

  // R-WEB-REKRUTACJA-PANEL-UX-IMPL-Q1: pula rekrutów PAŃSTWA raz, jedną linią nad listą
  // (wcześniej powtarzana w każdej karcie); wiersz pokazuje już tylko „potrzebne” i „brak N”.
  const poolAvailable = manpowerAvailable;
  if (poolAvailable != null && Number.isFinite(poolAvailable)) {
    const pool = el('div', 'unit-recruit-pool');
    const poolValue = Math.max(0, Math.floor(poolAvailable));
    pool.dataset.available = String(poolValue);
    pool.title = 'Pula rekrutów imperium — wspólna dla wszystkich jednostek; '
      + 'wiersz jednostki pokazuje, ile potrzebuje i ile brakuje'
      + ` · Dostępne dokładnie: ${formatFullNumber(poolValue)}`;
    pool.textContent = 'Rekruci: dostępne ';
    const b = document.createElement('b');
    // R-WEB-HUD-NUMBER-ABBREV-Q1: pula rekrutów skrócona do „71,7k" (pełna wartość w title/aria-label).
    b.textContent = formatCompactNumber(poolValue);
    pool.setAttribute('aria-label', `Rekruci: dostępne ${formatFullNumber(poolValue)}`);
    pool.appendChild(b);
    mount.appendChild(pool);
  }

  // R-WEB-UI-EMPIRE-RECRUIT-PANEL-NO-INNER-SCROLL-Q1: w panelu armii/imperium (noInnerScroll)
  // lista jednostek ma pełną wysokość — bez max-height i bez wewnętrznego suwaka; przewija się panel.
  const scroll = opts?.noInnerScroll
    ? el('div', 'unit-recruit-list-full')
    : createScrollList(
      'list-scroll',
      opts?.scrollFill
        ? { fill: true }
        : opts?.visibleRows != null
          ? { visible: opts.visibleRows, rowEm: LIST_ROW_HEIGHT_COMPACT }
          : { visible: LIST_SCROLL_VISIBLE_CATALOG, rowEm: LIST_ROW_HEIGHT_COMPACT },
    );
  for (const it of units) {
    appendUnitRecruitCompactRow(scroll, city, it, data, skarb, {
      armyBatch: opts?.armyBatch,
      manpowerAvailable,
    });
  }
  mount.appendChild(scroll);
}

function buildUpgradeBonusDetailCard(
  def: BuildingDef,
  data: GameData,
  city?: City,
): HTMLDivElement {
  const card = el('div', 'detail-card');
  card.appendChild(el('div', 'dc-h', `<span>Skład bonusów — ${def.nazwa}</span>`));
  const chain = upgradeChainSteps(def.id, data.buildings);
  if (chain.length > 1) {
    appendDetailSection(card, 'Łańcuch upgrade');
    const g0 = appendDetailGrid(card);
    gridDetailRow(g0, 'Poziomy', chain.map(c => c.nazwa).join(' → '));
    for (const line of upgradeCompositionLines(def.id, data.buildings)) {
      const note = el('div', 'dc-note');
      note.style.fontStyle = 'normal';
      note.textContent = line;
      card.appendChild(note);
    }
  }
  const displayLevel = buildingUiDisplayLevel(def, city);
  appendDetailSection(card, 'Statystyki (silnik)');
  const g1 = appendDetailGrid(card);
  let anyStat = false;
  for (const y of YIELD_BRAND) {
    const baza = def.baza[y.key] ?? 0;
    const przyrost = def.przyrost[y.key] ?? 0;
    if (baza === 0 && przyrost === 0) continue;
    anyStat = true;
    gridDetailRow(
      g1,
      y.label,
      formatBuildingYieldDetailValue(baza, przyrost, displayLevel),
    );
    const scale = formatBuildingYieldScaleRow(def, baza, przyrost);
    if (scale) gridDetailRow(g1, `${y.label} — skala`, scale);
  }
  const role = mnoznikRoleForBuildingId(def.id);
  if (role) {
    const cumulative = cumulativeMnoznikForBuildingId(def.id, data.buildings);
    if (cumulative !== 0) {
      anyStat = true;
      const label = role === 'pancerz' ? 'Pancerz (jednostki)' : 'Parametry poza Pancerzem (jednostki)';
      gridDetailRow(g1, label, `+${cumulative}%`);
    }
  }
  if (!anyStat) {
    const note = el('div', 'dc-note');
    note.textContent = 'Brak statów bazowych w definicji.';
    card.appendChild(note);
  }
  return card;
}

/** Jeden wiersz budynku w panelu „Budynki w mieście" — skrót utrzymania + bonusów. */
function appendOwnedBuildingRow(
  target: HTMLElement,
  id: string,
  data: GameData,
  city?: City,
  opts?: { compact?: boolean; detailSide?: 'left' | 'right' },
): void {
  const compact = opts?.compact === true;
  // P-PRODUKCJA-BUDYNKI-WYBUDOWANE-PRAWA-KOLUMNA, znalezisko Evaluatora (2026-08-12): karty
  // szczegółów muszą dokować po TEJ SAMEJ stronie co lista, która je wywołuje -- '`left'
  // zahardkodowane tu było poprawne, gdy lista żyła wyłącznie w lewej kolumnie (legacy
  // #cs-owned), ale po przeniesieniu do prawej kolumny wymuszało dok po przeciwnej stronie
  // ekranu niż kliknięcie/hover.
  // / EN: detail cards must dock on the SAME side as the list that triggers them --
  // hardcoded 'left' was correct while the list only lived in the left column (legacy
  // #cs-owned), but after moving to the right column it forced the dock to the wrong side.
  const detailSide: 'left' | 'right' = opts?.detailSide ?? 'left';
  const def = data.buildings.find(b => b.id === id);
  const row = el('div', compact ? 'bld-owned-row bld-owned-row--tight' : 'bld-owned-row');
  const hd = el('div', 'bld-owned-hd');
  appendBuildingInlineIcon(hd, def);
  const bn = el('span', 'bld-owned-name');
  bn.textContent = def ? def.nazwa : id;
  // R-WEB-UI-CITY-BUILDINGS-RESOURCE-ICONS-Q1: pełna nazwa w tooltipie przy obcięciu (ellipsis).
  bn.title = bn.textContent ?? '';
  let upgradeChainTitle = '';
  if (def && (def.upgradeFrom ?? '').trim().length > 0) {
    upgradeChainTitle = upgradeChainSteps(def.id, data.buildings).map(c => c.nazwa).join(' → ');
  }
  // N2 (werdykt Evaluatora, runda 1): hoisted na zasięg całej funkcji -- wiersz
  // produkcji konwertera (dalej niżej) MUSI wiedzieć, czy budynek jest
  // runtime-nieaktywny, i NIE liczyć tego drugi raz. / EN: hoisted to function
  // scope -- the converter production row (further below) needs to know
  // whether the building is runtime-inactive, without recomputing it.
  let inactiveStatus: ReturnType<typeof resolveOwnedBuildingInactiveStatus> | undefined;
  if (def && city) {
    const builtIds = cfg.getBuiltBuildingIds?.(city.id) ?? [];
    const allCities = cfg.getCities?.() ?? [];
    const empireStock = cfg.getEmpireStock?.(city.ownerId);
    let empireBuiltIds = cfg.getEmpireBuiltIds?.(city.ownerId);
    if (!empireBuiltIds) {
      const collected: string[] = [];
      for (const c of allCities) {
        if (c.ownerId !== city.ownerId) continue;
        collected.push(...(cfg.getBuiltBuildingIds?.(c.id) ?? []));
      }
      empireBuiltIds = collected;
    }
    const activeLabels = cfg.getEmpireResourceAccess?.(city.ownerId) ?? [];
    const runtimeActiveBuiltIds = filterRuntimeActiveBuiltIds(
      empireBuiltIds,
      activeLabels,
      empireStock,
      { ownerId: city.ownerId, resolveOwnerZlotoAccess: cfg.getOwnerHasZlotoAccess },
    );
    inactiveStatus = resolveOwnedBuildingInactiveStatus(id, {
      builtIds,
      allCities,
      ownerId: city.ownerId,
      runtimeActiveBuiltIds,
      empireStock,
      building: def,
      resolveOwnerZlotoAccess: cfg.getOwnerHasZlotoAccess,
      // R-WEB-SPICHLERZ-HUD-PARAMS-Q1: parametry zużycia Spichlerza jak w silniku.
      drainParams: loadSpichlerzDrainParams(
        data.econParams as unknown as RawConverterParamsJson,
        cfg.difficulty ?? 'normal',
      ),
    });
    if (inactiveStatus.inactive) {
      bn.classList.add('bld-owned-name--inactive');
      bn.title = inactiveStatus.tooltip
        + (upgradeChainTitle ? '\n' + upgradeChainTitle : '');
    } else if (upgradeChainTitle) {
      bn.title = upgradeChainTitle;
    }
  } else if (upgradeChainTitle) {
    bn.title = upgradeChainTitle;
  }
  // R-WEB-RESOURCE-BUILDING-ENABLE-TOGGLE-Q1: wyłączony budynek produkcyjny (stan z silnika ekonomii).
  const toggledOff = !!(def && city && !isProductionBuildingEnabled(city, def.id));
  if (toggledOff) {
    bn.classList.add('bld-owned-name--inactive');
    bn.title = 'Wyłączony ręcznie: nie produkuje, nie zużywa surowców i nie kosztuje utrzymania. Włączysz go w panelu Imperium, zakładka Miasta.';
    const offTag = el('span', 'bld-owned-lvl');
    offTag.textContent = 'wyłączony';
    offTag.title = bn.title;
    hd.appendChild(bn);
    hd.appendChild(offTag);
  } else {
    hd.appendChild(bn);
  }
  if (def && city) {
    const level = buildingOwnedLevel(def, city);
    if (!compact && (level > 1 || def.maksPoziom > 1)) {
      const lv = el('span', 'bld-owned-lvl');
      lv.textContent = `L${level}`;
      lv.title = `Poziom ${level}${def.nazwyPoziomow[level - 1] ? ' · ' + def.nazwyPoziomow[level - 1] : ''}`;
      hd.appendChild(lv);
    } else if (compact && level > 1) {
      bn.textContent = `${def.nazwa} L${level}`;
    }
  }
  // Łańcuch fortyfikacji (upgradeSkip): bez przycisku „Skład bonusów” -- to zamiana, nie suma poziomów.
  if (def && (def.upgradeFrom ?? '').trim().length > 0 && def.upgradeSkip !== true) {
    const upBtn = el('button', 'bld-upg');
    upBtn.type = 'button';
    upBtn.textContent = '↗';
    upBtn.title = 'Skład bonusów upgrade';
    upBtn.setAttribute('aria-label', `Skład bonusów ${def.nazwa}`);
    attachInteractiveDetail(upBtn, () => buildUpgradeBonusDetailCard(def, data, city), { delayMs: 260, sideHint: detailSide });
    hd.appendChild(upBtn);
  }
  row.appendChild(hd);

  if (def && city) {
    const level = buildingOwnedLevel(def, city);
    const tail = el('div', 'bld-owned-tail');
    const upkeepDisplay = toggledOff
      ? { gold: 0, resources: {} as Record<string, number> }
      : buildingUpkeepDisplay(def, level);
    const upSpan = el('span', 'bld-owned-upkeep' + (upkeepDisplay.gold === 0 && Object.keys(upkeepDisplay.resources).length === 0 ? ' muted' : ''));
    upSpan.innerHTML = formatBuildingUpkeepRowHtml(upkeepDisplay, compact);
    if (!toggledOff) {
      // R-WEB-UI-GARRISON-UPKEEP-TOOLTIP-EXPLAIN-Q1: „baza × mnożnik silnika = wynik” z tego samego rozbicia co silnik.
      const upHint = buildingUpkeepExplanation(buildingUpkeepBreakdown(def as unknown as BuildingRecord, level));
      if (upHint) upSpan.title = upHint;
    }
    tail.appendChild(upSpan);
    const bonusHtml = buildingOwnedBonusCompactHtml(def, level, data.buildings, { compact });
    if (bonusHtml) {
      const bon = el('span', 'bld-owned-bonus');
      bon.innerHTML = bonusHtml;
      tail.appendChild(bon);
    }
    if (tail.childElementCount > 0) row.appendChild(tail);
    // R-WEB-BUILDING-DEMOLISH-Q1 (odp. 22C): przycisk „Wyburz” z podglądem zwrotu 50% surowców.
    if (!compact && cfg.onDemolishBuilding) {
      const demoBtn = document.createElement('button');
      demoBtn.type = 'button';
      demoBtn.className = 'hbtn bld-demolish-btn';
      demoBtn.textContent = 'Wyburz';
      demoBtn.setAttribute('aria-label', `Wyburz budynek ${def.nazwa}`);
      // Oblężenie miasta blokuje wyburzanie (bez wyjątków, także Mennica/Pałac/mury): przycisk
      // nieaktywny z powodem (PL) w podpowiedzi. Silnik i tak odrzuca (demolishBuilding blocked).
      const demoSiegeBlocked = isDemolishBlockedBySiege([city], city.id);
      if (demoSiegeBlocked) {
        demoBtn.disabled = true;
        demoBtn.title = DEMOLISH_SIEGE_BLOCK_PL;
      }
      demoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isDemolishBlockedBySiege([city], city.id)) return;
        const refund = demolishRefundFor(def.id);
        const refundTxt = Object.entries(refund).map(([k, v]) => `${k}: +${v}`).join(', ');
        const msg = `Wyburzyć „${def.nazwa}”?\nZwrot surowców: ${refundTxt || 'brak'} (połowa kosztu, w dół).\nPieniądz i Praca nie wracają. Efekty budynku znikną od następnej tury.`;
        if (typeof window !== 'undefined' && window.confirm(msg)) {
          cfg.onDemolishBuilding?.(city.id, def.id);
          rerender();
        }
      });
      tail.appendChild(demoBtn);
      // Widoczny komunikat blokady (odp. 28a): sama podpowiedź (title) nie jest widoczna w panelu.
      if (demoSiegeBlocked) {
        const demoNote = document.createElement('div');
        demoNote.className = 'bld-demolish-siege-note';
        demoNote.textContent = DEMOLISH_SIEGE_BLOCK_PL;
        demoNote.style.cssText = 'font-size:12px;opacity:0.85;margin-top:4px;';
        tail.appendChild(demoNote);
      }
    }
    // P-CITYPANEL-BUDYNKI-BRAK-PRODUKCJI-W-LISCIE: DRUGA linia, oddzielona od
    // `tail` (koszt utrzymania) -- bilans produkcji konwertera (Garncarnia i in.).
    // / EN: SECOND line, kept separate from `tail` (upkeep) -- converter
    // production balance (Pottery and other converter buildings).
    const convDisplay = buildingConverterProductionDisplay(def, city, data);
    if (convDisplay) {
      const convHtml = formatConverterProductionRowHtml(convDisplay, compact);
      if (convHtml) {
        // N2 (werdykt Evaluatora, runda 1): budynek runtime-nieaktywny nie
        // wykonuje konwersji -- wyszarz linię produkcji zamiast pokazywać ją
        // jakby budynek działał; `inactiveStatus` już policzone wyżej (hoisted),
        // bez ponownego liczenia. / EN: a runtime-inactive building performs no
        // conversion -- grey out the production row instead of showing it as
        // if the building were active; `inactiveStatus` already computed above
        // (hoisted), not recomputed.
        const convInactive = toggledOff || inactiveStatus?.inactive === true;
        const convRow = el('div', 'bld-owned-conv-row' + (convInactive ? ' bld-owned-conv-row--inactive' : ''));
        convRow.innerHTML = convHtml;
        if (toggledOff) convRow.title = bn.title;
        else if (convInactive && inactiveStatus?.tooltip) convRow.title = inactiveStatus.tooltip;
        row.appendChild(convRow);
      }
    }
    attachHoverDetail(row, () => buildBuildingDetailCard(def, data, city), 280, detailSide);
    row.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('.bld-upg')) return;
      e.stopPropagation();
      showHoverDetailNow(row, () => buildBuildingDetailCard(def, data, city), detailSide);
    });
  }

  target.appendChild(row);
}

/**
 * Panel „Budynki w mieście" — GRUPY-BUDYNKOW (Maciej 2026-07-25): zamiast
 * płaskiej listy do 38 budynków, osiem grup dziedzinowych (`<details>`,
 * kliknięcie rozwija). Przypisanie budynek→grupa czyta się z danych
 * (BuildingDef.grupa, patrz data/loader.ts) — grupowanie samo w sobie jest
 * WYŁĄCZNIE prezentacją, nie zmienia żadnej wartości silnika. Grupa bez
 * zbudowanych budynków zostaje widoczna (wymóg #3 zadania), ale w stanie
 * odróżnionym (`bld-group-empty`, zwinięta, „— brak —").
 */
function renderBuildingsOwned(
  mount: HTMLElement,
  city: City,
  data: GameData | null,
  opts?: { visibleRows?: number; scrollFill?: boolean; compact?: boolean },
): void {
  mount.innerHTML = '';
  const compact = opts?.compact === true;
  if (compact) mount.classList.add('bld-owned-compact-mount');
  // P-PRODUKCJA-BUDYNKI-WYBUDOWANE-PRAWA-KOLUMNA, znalezisko Evaluatora (2026-08-12): mount
  // jest już w DOM w tym miejscu (withW4TabCard robi appendChild PRZED render(body)), więc
  // closest('.civ-ux-right') poprawnie rozstrzyga stronę -- karty szczegółów muszą dokować
  // po tej samej stronie co lista wywołująca, nie zawsze po lewej.
  const detailSide: 'left' | 'right' = mount.closest('.civ-ux-right') ? 'right' : 'left';
  const built = cfg.getBuiltBuildingIds?.(city.id);
  const builtCount = built?.length ?? 0;
  let titleHtml = compact
    ? `<span>Budynki (${builtCount})</span>`
    : `<span>Budynki w mieście${built ? ' (' + built.length + ')' : ''}</span>${built ? '' : PH()}`;
  if (built && data && built.length > 0 && compact) {
    const totalUpkeep = sumOwnedBuildingsUpkeep(built, data, city);
    const totalResUpkeep = sumOwnedBuildingsResourceUpkeep(built, data, city);
    if (totalUpkeep === 0 && Object.keys(totalResUpkeep).length === 0) {
      titleHtml += `<span class="bld-owned-title-upkeep">· ${BUILDING_UPKEEP_ZERO_LABEL}</span>`;
    } else {
      const parts: string[] = [];
      if (totalUpkeep > 0) parts.push(`−${totalUpkeep}${cityPanelChipIconWrap('res-treasury', 9)}`);
      const res = formatResourceUpkeepText(totalResUpkeep, true);
      if (res) parts.push(res);
      titleHtml += `<span class="bld-owned-title-upkeep">· ${parts.join(' ')}</span>`;
    }
  }
  mount.appendChild(el('div', 'ptitle', titleHtml));
  if (built && data) {
    if (built.length === 0) { mount.appendChild(el('div', 'muted', '(brak)')); return; }
    if (!compact) {
      const totalUpkeep = sumOwnedBuildingsUpkeep(built, data, city);
      const totalResUpkeep = sumOwnedBuildingsResourceUpkeep(built, data, city);
      const summary = el('div', 'bld-owned-summary');
      summary.innerHTML = formatBuildingUpkeepTotalHtml(totalUpkeep, totalResUpkeep);
      mount.appendChild(summary);
    }
    const scroll = opts?.scrollFill
      ? createScrollList('list-scroll', { fill: true })
      : opts?.visibleRows != null
        ? createScrollList('list-scroll', { visible: opts.visibleRows })
        : null;
    const target = scroll ?? mount;
    const groups = groupBuiltBuildingIds(built, data.buildings);
    for (const { grupa, ids } of groups) {
      const isEmpty = ids.length === 0;
      if (compact && isEmpty) continue;
      const details = el('details', `bld-group${isEmpty ? ' bld-group-empty' : ''}`);
      details.open = !isEmpty;
      const summary = el('summary', 'bld-group-h');
      const grupaLabel = buildingGroupDisplayLabel(grupa);
      summary.textContent = isEmpty ? `${grupaLabel} —` : `${grupaLabel} (${ids.length})`;
      details.appendChild(summary);
      if (isEmpty) {
        if (!compact) {
          details.appendChild(el('div', 'muted bld-group-empty-note', '(brak)'));
        }
      } else {
        for (const id of ids) appendOwnedBuildingRow(details, id, data, city, { compact, detailSide });
      }
      target.appendChild(details);
    }
    if (scroll) mount.appendChild(scroll);
  } else if (!compact) {
    ['Spichlerz', 'Cegielnia', 'Targowisko', 'Świątynia'].forEach(n =>
      mount.appendChild(el('div', 'bld', `${cityPanelChipIconWrap('cp-buildings', 14)}<span class="bn">${n}</span>`)));
  }
}

function renderSplitPane(
  mount: HTMLElement,
  topRender: (row: HTMLElement) => void,
  bottomRender: (row: HTMLElement) => void,
): void {
  mount.innerHTML = '';
  const split = el('div', 'civ-v-split-pane');
  const rowTop = el('div', 'civ-v-split-col');
  const rowBot = el('div', 'civ-v-split-col');
  topRender(rowTop);
  bottomRender(rowBot);
  split.appendChild(rowTop);
  split.appendChild(rowBot);
  mount.appendChild(split);
}

function renderOwnedBuildingsBar(mount: HTMLElement, city: City, data: GameData | null): void {
  mount.innerHTML = '';
  const built = cfg.getBuiltBuildingIds?.(city.id);
  const count = built?.length ?? 0;
  const bar = el('button', 'bld-owned-bar');
  bar.type = 'button';
  bar.setAttribute('aria-label', `Budynki w mieście (${count}) — pokaż szczegóły`);
  const left = el('span');
  left.innerHTML = `${cityPanelChipIconWrap('cp-buildings', 16)}<span>Budynki w mieście (${count})</span>`;
  left.style.cssText = 'display:inline-flex;align-items:center;gap:0.4em;';
  bar.appendChild(left);
  const chev = el('span', 'bld-owned-chevron');
  chev.textContent = 'ℹ szczegóły';
  bar.appendChild(chev);
  bar.addEventListener('click', (e) => {
    e.stopPropagation();
    showHoverDetailNow(bar, () => buildOwnedBuildingsDetailCard(city, data), 'left');
  });
  attachHoverDetail(bar, () => buildOwnedBuildingsDetailCard(city, data), 280, 'left');
  mount.appendChild(bar);
}

/**
 * Panel „Dostępne do budowy" (lewa kolumna, zakładka Budowa) — CAŁĄ wysokość
 * lewej kolumny, bez dolnego paska „Budynki". Sekcja wybudowanych budynków
 * przeniesiona do `renderBuildingsOwnedRightPanel` (prawa kolumna) —
 * P-PRODUKCJA-BUDYNKI-WYBUDOWANE-PRAWA-KOLUMNA (Maciej 2026-08-12, rekomendacja
 * B): obie listy dostają pełną niezależną wysokość zamiast dzielić jedną wąską
 * kolumnę (dawniej pasek „Budynki" miał max-height 68% i wymagał mocnego
 * przewijania). / EN: "Available to build" now fills the whole left column —
 * the built-buildings section moved to the right column so both lists get
 * full independent height instead of splitting one narrow column.
 */
function renderBuildSplitPanel(
  mount: HTMLElement,
  city: City,
  data: GameData | null,
  view: CityView | null,
): void {
  mount.innerHTML = '';
  const pane = el('div', 'civ-v-build-pane');
  const mainCol = el('div', 'civ-v-build-main');
  const compactBuildingNames = mount.closest('.civ-ux-left') && hasKnownEmptyOwnedBuildings(city)
    ? [] as CompactBuildingName[] : undefined;
  renderBuildList(
    appendPanel(mainCol, 'cs-build'),
    city,
    data,
    view,
    {
      scrollFill: true,
      compactBuildingNames,
    },
  );
  pane.appendChild(mainCol);
  mount.appendChild(pane);
  if (compactBuildingNames?.length) syncCompactProductionNames(compactBuildingNames);
}

/**
 * Sekcja „Budynki w mieście (N)" w PRAWEJ kolumnie panelu miasta — widoczna
 * gdy aktywna zakładka to Budowa (produkcja budynków). Prawa kolumna
 * (`.civ-ux-right`) jest tym samym slotem co pozostałe zakładki miasta
 * (Spichlerz/Handel/Praca/Porządek/Zdrowie/Kultura/Religia) — dziś pusta
 * (ukryta) przy zakładce Budowa, więc nie ma tu kolizji z żadnym innym
 * panelem: reużywamy istniejący, już zarezerwowany slot, nie tworzymy nowej
 * kolumny. Tryb PEŁNY (compact:false) — bogatszy niż dawny pasek kompaktowy
 * (odznaka poziomu budynku widoczna też przy L1, gdy budynek ma wyższe
 * poziomy; podsumowanie łącznego utrzymania). / EN: "Buildings in city"
 * section in the RIGHT column, shown while the Budowa tab is active — reuses
 * the existing right-column slot (already empty/hidden for this tab), so no
 * new column and no collision with other city-panel tabs. Full (non-compact)
 * mode is a superset of the old compact bar's info.
 */
function hasKnownEmptyOwnedBuildings(city: City): boolean {
  return cfg.getBuiltBuildingIds?.(city.id)?.length === 0;
}

function renderBuildingsOwnedRightPanel(
  mount: HTMLElement,
  city: City,
  data: GameData | null,
): void {
  mount.innerHTML = '';
  withW4TabCard(mount, 'cs-owned-right', city, body => {
    // Bez scrollFill/visibleRows celowo — `target` w renderBuildingsOwned staje
    // się wtedy `mount` (bez wewnętrznego list-scroll o ograniczonej wysokości),
    // więc JEDYNY scroll to ten z `.civ-w4-tab-body--scroll` (cała karta), a nie
    // podwójny/zagnieżdżony pasek. / EN: intentionally no scrollFill/visibleRows
    // — this makes renderBuildingsOwned append groups straight into `mount`
    // (no capped-height inner list-scroll), so the card's own body scrollbar is
    // the single scroll region instead of a nested one.
    renderBuildingsOwned(body, city, data);
  }, { scrollable: true });
}

function appendGarrisonUnitChip(parent: HTMLElement, u: GarrisonUnit): void {
  const hp = u.health ?? 100;
  const max = u.maxHealth ?? 100;
  const pct = Math.max(0, Math.min(100, Math.round((hp / Math.max(1, max)) * 100)));
  const low = pct < 40;
  const isHidden = u.inGarnizon === true;
  const chip = el('div', 'civ-v-garrison-chip' + (isHidden ? ' in-garnizon' : ''));
  chip.innerHTML =
    `<span class="gi">${cityPanelChipIconWrap('tb-army', 14)}</span><span class="gn">${u.nazwa}</span>` +
    `<span class="hpb"><span class="hpf ${low ? 'hpl' : ''}" style="width:${pct}%"></span></span>`;
  chip.title = `${u.nazwa} · ${hp}/${max} HP`
    + (isHidden ? ' · w koszarach (ufortyfikowana)' : '');
  if (cfg.onLeaveGarrison) {
    const leaveBtn = document.createElement('button');
    leaveBtn.type = 'button';
    leaveBtn.className = 'civ-v-garrison-leave-btn';
    leaveBtn.textContent = '−';
    leaveBtn.disabled = !isHidden;
    leaveBtn.title = isHidden
      ? `Odfortyfikuj — ${u.nazwa} zostaje na heksie miasta`
      : `${u.nazwa} — już na heksie miasta (sterowanie z mapy)`;
    leaveBtn.setAttribute('aria-label', isHidden ? `Odfortyfikuj — ${u.nazwa}` : u.nazwa);
    if (isHidden) {
      leaveBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        cfg.onLeaveGarrison?.(u.id);
      });
    }
    chip.appendChild(leaveBtn);
  }
  parent.appendChild(chip);
}

function renderTopBarGarrison(mount: HTMLElement, city: City): void {
  mount.innerHTML = '';
  const units = cfg.getUnitsAt?.(city.q, city.r);
  const count = units?.length ?? 0;
  const showDetail = () => buildGarnizonDetailCard(units ?? null, count, city.q, city.r);
  const isPinned = pinnedGarrisonCityId === city.id;

  const label = el('button', 'civ-v-garrison-label');
  label.type = 'button';
  label.setAttribute('aria-label', count === 0
    ? 'Garnizon pusty — kliknij, aby zobaczyć szczegóły'
    : `Garnizon — ${count} jedn. w mieście — kliknij, aby zobaczyć listę`);
  setGarrisonLabelPinned(label, isPinned);
  label.title = count === 0
    ? 'Garnizon pusty — kliknij, aby zobaczyć szczegóły'
    : `Garnizon — ${count} jedn. w mieście · kliknij, aby zobaczyć listę`;
  const icon = el('span', 'civ-v-garrison-icon');
  icon.innerHTML = cityPanelChipIconWrap('chip-garrison', 18);
  label.appendChild(icon);
  const name = el('span');
  name.textContent = 'Garnizon';
  label.appendChild(name);
  const cnt = el('span', 'civ-v-garrison-count');
  cnt.textContent = units !== undefined ? String(count) : '—';
  label.appendChild(cnt);
  mount.appendChild(label);
  // R-WEB-CITY-ADMINISTRATOR-Q1: chip „Administrator" pod nazwą miasta (obok Garnizonu).
  const admSt = isMeCity(city.ownerId) ? cfg.getCityAdministratorState?.(city.id) : null;
  if (admSt && admSt.hired) {
    const chip = el('span', 'civ-v-garrison-label civ-v-adm-chip' + (admSt.working ? '' : ' is-idle'));
    chip.setAttribute('data-adm-chip', admSt.working ? 'working' : 'idle');
    chip.title = administratorTooltipText(admSt);
    chip.innerHTML = administratorChipInnerHtml('city', admSt.working, 'Administrator');
    mount.appendChild(chip);
  }
  // R-WEB-UI-ADMINISTRATOR-ICON-EVERYWHERE-Q1: chip „Administrator ulepszeń” obok administratora miasta.
  const impSt = isMeCity(city.ownerId) ? (cfg.getImprovementAdministratorState?.(city.id) ?? null) : null;
  if (impSt && impSt.hired) {
    const impChip = el('span', 'civ-v-garrison-label civ-v-adm-chip' + (impSt.working ? '' : ' is-idle'));
    impChip.setAttribute('data-imp-adm-chip', impSt.working ? 'working' : 'idle');
    impChip.title = impSt.working
      ? 'Administrator państwa: pracuje'
      : 'Administrator państwa: nie pracuje — brak środków w skarbcu państwa';
    impChip.innerHTML = administratorChipInnerHtml('improvements', impSt.working, 'Administrator państwa');
    mount.appendChild(impChip);
  }
  attachInteractiveDetail(label, showDetail, {
    delayMs: 220,
    sideHint: 'left',
    pinOnActivate: () => {
      pinGarrisonPanel(city.id, label);
    },
  });
  if (isPinned) showPinnedDetail(label, showDetail, 'left');
}

function buildGarnizonDetailCard(
  units: GarrisonUnit[] | null,
  count: number,
  cityQ?: number,
  cityR?: number,
): HTMLDivElement {
  const card = el('div', 'detail-card');
  const header = el('div', 'dc-h');
  const headerTitle = el('span');
  headerTitle.textContent = 'Garnizon — szczegóły';
  header.appendChild(headerTitle);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'civ-v-garrison-detail-close';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Zamknij szczegóły garnizonu');
  close.title = 'Zamknij szczegóły garnizonu';
  close.addEventListener('click', (ev) => {
    ev.stopPropagation();
    clearGarrisonPanel();
  });
  header.appendChild(close);
  card.appendChild(header);
  const intro = el('div', 'dc-note');
  intro.style.fontStyle = 'normal';
  intro.textContent =
    'Jednostki w mieście — wzmacniają prawo (porządek) i bronią przed atakiem.';
  card.appendChild(intro);
  appendDetailSection(card, 'Stan');
  const g = appendDetailGrid(card);
  gridDetailRow(g, 'Jednostki', units === null ? '— (brak hooka silnika)' : count === 0 ? 'Brak garnizonu' : String(count));
  if (units && units.length > 0) {
    appendDetailSection(card, 'Lista jednostek');
    const list = el('div', 'civ-v-garrison-detail-list');
    for (const u of units) appendGarrisonUnitChip(list, u);
    card.appendChild(list);
    const hiddenCount = units.filter(u => u.inGarnizon === true).length;
    if (hiddenCount >= 1 && cfg.onLeaveAllGarrison && cityQ !== undefined && cityR !== undefined) {
      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'civ-v-garrison-leave-all-btn';
      allBtn.textContent = hiddenCount > 1 ? 'Odfortyfikuj wszystkie' : 'Odfortyfikuj';
      allBtn.title = hiddenCount > 1
        ? `Odfortyfikuj wszystkie (${formatJednostkiCount(hiddenCount)}) — zostają na heksie miasta`
        : 'Odfortyfikuj jednostkę — zostaje na heksie miasta';
      allBtn.addEventListener('click', () => cfg.onLeaveAllGarrison?.(cityQ, cityR));
      card.appendChild(allBtn);
    }
  }
  appendDetailSection(card, 'Wpływ na Prawo');
  const gp = appendDetailGrid(card);
  gridDetailRow(gp, '1 jednostka', '+20 pkt Prawa (szac.)');
  gridDetailRow(gp, '5+ jednostek', 'PrawPct do 100% (cap)');
  gridDetailRow(gp, 'Duże miasto bez wojska', 'Kara Prawa (≥6 mieszk.)');
  appendDetailAlgo(card, 'Mechanika', [
    'Garnizon podnosi Prawo — tłumi bunt i niepokoje; nie podnosi znacząco Szczęścia.',
    'Podczas oblężenia jednostki zużywają żywność z puli imperium / miasta.',
    'Słaby garnizon = łatwiejsze zdobycie miasta przez wroga.',
    'Utrzymanie wojska kosztuje — stacjonuj tam, gdzie naprawdę potrzebujesz porządku lub obrony.',
  ]);
  return card;
}

// ---------------------------------------------------------------------------
// Okolica hex grid (real, drawn from the map around the city)
// ---------------------------------------------------------------------------

const TEREN_COL: Record<TerenBazowy, string> = {
  [TerenBazowy.Morze]: '#0d2236', [TerenBazowy.PlytkieMorze]: '#14506a',
  [TerenBazowy.Laka]: '#243a24', [TerenBazowy.Rownina]: '#3f3815',
  [TerenBazowy.Pustynia]: '#4a3a18', [TerenBazowy.Wzgorza]: '#3a2f18', [TerenBazowy.Gory]: '#2e2e2e',
  [TerenBazowy.Polarny]: '#d8e4f0',
};
const TEREN_LETTER: Record<TerenBazowy, string> = {
  [TerenBazowy.Morze]: '~', [TerenBazowy.PlytkieMorze]: '~',
  [TerenBazowy.Laka]: 'Ł', [TerenBazowy.Rownina]: 'R',
  [TerenBazowy.Pustynia]: 'P', [TerenBazowy.Wzgorza]: 'W', [TerenBazowy.Gory]: 'G',
  [TerenBazowy.Polarny]: '❄',
};
function hexDist(q1: number, r1: number, q2: number, r2: number): number {
  const dq = q2 - q1, dr = r2 - r1;
  return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
}

/** Kompaktowy podgląd (ui-params) rozszerzany o heksy z faktycznym 👤 / auto-przydziałem. */
function okolicaPreviewRadius(
  city: City,
  Rwork: number | undefined,
  worked: { q: number; r: number }[] | undefined,
  reczne: Record<string, number> | undefined,
  tryb: OkolicaTryb,
): number {
  const fallback = Math.max(UI_PARAMS.panel_miasta.okolica_promien, 3);
  const cap = Rwork ?? fallback;
  let displayR = Math.min(fallback, cap);
  const bump = (q: number, r: number) => {
    const d = hexDist(city.q, city.r, q, r);
    if (d <= cap && d > displayR) displayR = d;
  };
  if (tryb === 'reczny') {
    for (const [key, count] of Object.entries(reczne ?? {})) {
      if (!count || count <= 0) continue;
      const parts = key.split(',');
      const q = Number(parts[0]);
      const r = Number(parts[1]);
      if (Number.isFinite(q) && Number.isFinite(r)) bump(q, r);
    }
  } else {
    for (const t of worked ?? []) bump(t.q, t.r);
  }
  return displayR;
}

function rangeName(R: number): string {
  if (R <= 5) return 'małe miasto';
  if (R <= 10) return 'średnie miasto';
  return 'duże miasto';
}
/** Liczba heksów dodanych przez `rings` pierścieni kultury poza promieniem R. */
function ringsTiles(R: number, rings: number): number {
  let n = 0;
  for (let k = 1; k <= rings; k++) n += 6 * (R + k);
  return n;
}
function okStat(key: string, val: string, sub: string): string {
  return `<div class="okstat"><span class="ks">${key}</span><b>${val}</b> <span class="muted">${sub}</span></div>`;
}

/** Mapa `ImprovementKey` (klucz obiektu w `terrain-improvements.json`) → nazwa gracza
 * (`row.nazwa`) — T7b (KARTA-ULEPSZENIA-TERENU), call-site 3/3, sekcja „Ulepszenia
 * w zasięgu". Ten sam wzorzec odwrotny co `IMPROVEMENT_NAME_TO_KEY` w
 * `techDiscoveryNotice.ts`/`technologyAdapter.ts` (Bug B, R-TECH-ULEPSZENIA-TERENU-SYNC-Q1),
 * tylko w drugą stronę (tu KLUCZ jest już znany — z `improvementKeysForHex` — brakuje
 * tylko etykiety do wyświetlenia w wierszu). */
const IMPROVEMENT_KEY_TO_NAME: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const [key, row] of Object.entries(terrainImprovementsData as Record<string, { nazwa?: string }>)) {
    if (key.startsWith('_')) continue;
    if (typeof row?.nazwa === 'string' && row.nazwa) map[key] = row.nazwa;
  }
  return map;
})();

/**
 * Zbiera unikalne typy ulepszeń terenu (i liczbę heksów każdego typu) w zasięgu
 * roboczym miasta (`Rwork`) — T7b, call-site 3/3. Recon (T7a) potwierdził: dziś w
 * `cityPanel.ts` nie istnieje żadna lista ulepszeń terenu z nazwami w zakładce
 * „Okolica" (tylko zagregowane plony per-hex) — to jest pierwsza taka lista.
 * Czyta WSZYSTKIE warstwy ulepszeń przez `improvementKeysForHex` (nie legacy
 * `hex.ulepszenie`), tak jak `tileYieldLabel`/`appendOkolicaYieldLabel` niżej w pliku.
 */
function improvementsInCityRange(
  city: City,
  map: GameMap | undefined,
  Rwork: number | undefined,
): Map<string, number> {
  const counts = new Map<string, number>();
  if (!map || Rwork === undefined) return counts;
  for (let dq = -Rwork; dq <= Rwork; dq++) {
    for (let dr = -Rwork; dr <= Rwork; dr++) {
      const q = city.q + dq;
      const r = city.r + dr;
      if (hexDist(city.q, city.r, q, r) > Rwork) continue;
      const hex = map.hexes[`${q},${r}`];
      if (!hex) continue;
      for (const key of improvementKeysForHex(hex)) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
  }
  return counts;
}

/** Jeden wiersz klikalny w gridzie „Ulepszenia w zasięgu" — cała wartość (`.dc-v`) jest
 * przyciskiem otwierającym tę samą kartę encji co pozostałe 2 miejsca wywołania T7b
 * (`openEntityCard('improvement', key, {mode:'dialog'})`). */
function improvementRangeRow(grid: HTMLElement, key: string, nazwa: string, count: number): void {
  const lEl = el('span', 'dc-l');
  lEl.textContent = nazwa;
  grid.appendChild(lEl);
  const vBtn = el('button', 'dc-v dc-v-btn');
  vBtn.type = 'button';
  vBtn.textContent = `${count}× — szczegóły →`;
  vBtn.setAttribute('data-entity-kind', 'improvement');
  vBtn.setAttribute('data-entity-id', key);
  vBtn.addEventListener('click', () => openEntityCard('improvement', key, { mode: 'dialog' }));
  grid.appendChild(vBtn);
}

function buildOkolicaDetailCard(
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
  head.innerHTML = '<span>Okolica — ściąga</span>';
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

  appendDetailSection(card, 'Zasięg i pola');
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, 'Zasięg roboczy', Rwork !== undefined ? `r${Rwork} (${rangeName(Rwork)})` : '—');
  gridDetailRow(g1, 'Pól w zasięgu', tilesInRange !== undefined ? `${tilesInRange} heksów` : '—');
  gridDetailRow(g1, 'Pól obrabianych', workedCount !== undefined
    ? `${workedCount} 👤 (max ${city.population} obok miasta)`
    : '—');
  gridDetailRow(g1, 'Centrum miasta', 'Plony z terenu bez 👤 (jak Civ V)');

  appendDetailSection(card, 'Kultura i terytorium');
  const g2 = appendDetailGrid(card);
  gridDetailRow(g2, 'Granica kultury', borderR > 0 ? `+${borderR} pierścień(e) poza zasięgiem` : 'Brak dodatkowego pierścienia');
  if (Rwork !== undefined) {
    const total = 1 + 3 * Rwork * (Rwork + 1) + (borderR > 0 ? ringsTiles(Rwork, borderR) : 0);
    gridDetailRow(g2, 'Pełny zasięg', `~${total} pól (roboczy + kultura)`);
  }
  gridDetailRow(g2, 'Mapa świata', 'Granice i pełny zasięg widoczne na mapie');

  appendDetailSection(card, 'Profile i tryb');
  const g3 = appendDetailGrid(card);
  const focusLbl: Record<OkolicaFocus, string> = {
    zywnosc: `${cityPanelChipIconWrap('chip-grain', 14)} Żywność`,
    produkcja: `${cityPanelChipIconWrap('res-work', 14)} Produkcja`,
    podatki: `${cityPanelChipIconWrap('res-treasury', 14)} Podatki`,
    zrownowazone: `${cityPanelChipIconWrap('field-balanced', 14)} Zrównoważone`,
  };
  gridDetailRow(g3, 'Profil auto', focusLbl[focus] ?? focus);
  gridDetailRow(g3, 'Tryb', tryb === 'reczny' ? 'Ręczny 👤 na mapie' : 'Automatyczny');

  appendDetailFormula(card, `score = w🌾×żywność + w🔨×praca + w💰×${daninaLabelForCity(city).toLowerCase()}`);
  appendDetailFormula(card, 'Zasięg: r = min(max(5, populacja), 15)');

  appendDetailAlgo(card, 'Auto-przydział pól (assignWorkedTiles)', [
    'Zbierz wszystkie heksy w promieniu r od centrum (bez centrum miasta).',
    'Dla każdego pola oblicz plony (teren + rzeka + las + ulepszenie).',
    `Profil „${focusLbl[focus] ?? focus}”: wagi wyniku — np. Żywność 3/0.5/0.5, Zrównoważony 1/1/1.`,
    'Posortuj malejąco po wyniku; remis → bliżej centrum → współrzędne „q,r”.',
    `Weź top N pól, gdzie N = populacja (${city.population} 👤).`,
    'Centrum miasta daje plony bez pracownika (jak Civ V).',
  ]);

  appendDetailAlgo(card, 'Tryb ręczny', [
    'Klik +👤 / PPM −👤 przypisuje pracownika na heksie.',
    'Max 👤 = populacja; nadmiarowe kliknięcia ignorowane.',
    '„↩ Przywróć auto” kopiuje bieżący auto-przydział i wraca do profilu.',
  ]);

  appendDetailSection(card, 'Sterowanie');
  const g4 = appendDetailGrid(card);
  gridDetailRow(g4, 'Mapa', 'Klik heks = +👤 · PPM = −👤');
  gridDetailRow(g4, 'Zoom', 'Kółko myszy na mapie okolicy');
  gridDetailRow(g4, 'Pełna pula', 'Brak efektu gdy brak wolnego pola');
  gridDetailRow(g4, 'Auto', 'Przycisk „↩ Przywróć auto” po ręcznych zmianach');
  gridDetailRow(
    g4,
    'Stan',
    `${tryb === 'reczny' ? 'Ręczny' : 'Auto'} · ${focusLbl[focus] ?? focus} · ${wN}/${city.population} 👤`,
  );

  // T7b (KARTA-ULEPSZENIA-TERENU), call-site 3/3 — recon T7a potwierdził brak dziś
  // jakiejkolwiek listy ulepszeń terenu z nazwami w tej zakładce (tylko zagregowane
  // plony per-hex). Unikalne typy w zasięgu roboczym miasta + licznik heksów, każdy
  // wiersz klikalny → ta sama karta co pozostałe 2 miejsca wywołania.
  const improvementCounts = improvementsInCityRange(city, map, Rwork);
  if (improvementCounts.size > 0) {
    appendDetailSection(card, 'Ulepszenia w zasięgu');
    const gImp = appendDetailGrid(card);
    const sortedImprovements = [...improvementCounts.entries()].sort((a, b) => b[1] - a[1]);
    for (const [key, count] of sortedImprovements) {
      improvementRangeRow(gImp, key, IMPROVEMENT_KEY_TO_NAME[key] ?? nazwaWyswietlana(key), count);
    }
  }

  const note = el('div', 'dc-note');
  setNoteHtml(note, clickHint.trim()
    || `Profile ustawiają priorytet pól (${cityPanelChipIconWrap('chip-grain', 14)} ${cityPanelChipIconWrap('res-work', 14)} ${cityPanelChipIconWrap('res-treasury', 14)}). Pełne statystyki i algorytm powyżej.`);
  card.appendChild(note);
  return card;
}

function okolicaHexPoints(cx: number, cy: number, size: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (60 * i - 30) * Math.PI / 180;
    pts.push((cx + size * Math.cos(ang)).toFixed(1) + ',' + (cy + size * Math.sin(ang)).toFixed(1));
  }
  return pts.join(' ');
}

function okolicaTileHasWorkerAt(
  city: City,
  q: number,
  r: number,
  tryb: OkolicaTryb,
  reczne?: Record<string, number>,
  workedSet?: Set<string> | null,
  distFromCity?: number,
): boolean {
  const key = `${q},${r}`;
  if (tryb === 'reczny') return (reczne?.[key] ?? 0) > 0;
  return workedSet ? workedSet.has(key) : (distFromCity ?? 1) <= 1;
}

function fireOkolicaTileToggle(city: City, q: number, r: number): void {
  if (!cfg.onOkolicaTileAdjust) return;
  cfg.onOkolicaTileAdjust(city.id, q, r, 0);
}

function formatTileYieldShort(y: { zywnosc: number; praca: number; handel: number }): string {
  const parts: string[] = [];
  if (y.zywnosc !== 0) parts.push(`${y.zywnosc > 0 ? '+' : ''}${y.zywnosc} ${cityPanelChipIconWrap('chip-grain', 12)}`);
  if (y.praca !== 0) parts.push(`${y.praca > 0 ? '+' : ''}${y.praca} ${cityPanelChipIconWrap('res-work', 12)}`);
  if (y.handel !== 0) parts.push(`${y.handel > 0 ? '+' : ''}${y.handel} ${cityPanelChipIconWrap('res-treasury', 12)}`);
  return parts.length ? parts.join(' ') : '0';
}

/**
 * P-HEKS-PANEL-TOOLTIP-WARSTWA-OSTATNIA (2026-08-09): musi czytać WSZYSTKIE warstwy
 * ulepszeń (`hex.ulepszenia`) przez `improvementKeysForHex`, tak jak silnik
 * (`hexToWorkedTile` w turn-economy.ts) i naprawione już `yieldOfMapHex` /
 * `foodPotentialOfMapHex` w okolica.ts — nie tylko legacy pojedyncze pole
 * `hex.ulepszenie` (ostatnia postawiona warstwa).
 */
function tileYieldLabel(hex: Hex, ownerEra?: number): string {
  const ulepszeniaKeys = improvementKeysForHex(hex);
  const y = tileYield({
    terenBazowy: hex.terenBazowy,
    nakladka: hex.nakladka ?? Nakladka.Brak,
    maRzeke: !!(hex.rzeka && hex.rzeka.obecna),
    zloze: (hex as { zloze?: string }).zloze,
    ulepszenieKey: ulepszeniaKeys[0],
    ulepszeniaKeys: ulepszeniaKeys.length ? ulepszeniaKeys : undefined,
    wlascicielEra: ownerEra,
  });
  return formatTileYieldShort(y);
}

function appendOkolicaYieldLabel(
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

/**
 * Kompaktowy podgląd pól obrabianych wokół miasta (ograniczone okno DISPLAY_R).
 * Pełna okolica (do r15) i granice kultury renderuje MAPA na świecie — tu tylko zerknięcie.
 * worked = realny zbiór z getWorkedTiles; brak haka -> fallback (pierścień d<=1).
 */
function renderWorkedPreview(
  gridEl: HTMLElement, city: City, map: GameMap,
  worked: { q: number; r: number }[] | undefined,
  reczne?: Record<string, number>,
  tryb: OkolicaTryb = 'auto',
  illegalReczneKeys?: Set<string>,
): void {
  gridEl.innerHTML = '';
  const Rwork = cfg.getCityWorkedRange?.(city.id);
  const DISPLAY_R = okolicaPreviewRadius(city, Rwork, worked, reczne, tryb);
  const SIZE = UI_PARAMS.panel_miasta.okolica_hex_px, HEX_W = Math.sqrt(3) * SIZE, ROW = 1.5 * SIZE;
  const workedSet = worked ? new Set(worked.map(t => `${t.q},${t.r}`)) : null;
  type Cell = {
    q: number; r: number; cx: number; cy: number; d: number;
    isCity: boolean; hex: Hex | null;
    fill: string; isWorked: boolean; isIllegal: boolean; isLas: boolean; teren: TerenBazowy;
  };
  const cells: Cell[] = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let dq = -DISPLAY_R; dq <= DISPLAY_R; dq++) {
    for (let dr = -DISPLAY_R; dr <= DISPLAY_R; dr++) {
      const q = city.q + dq, r = city.r + dr;
      const d = hexDist(city.q, city.r, q, r);
      if (d > DISPLAY_R) continue;
      const cx = HEX_W * (q + r / 2), cy = ROW * r;
      cells.push({
        q, r, cx, cy, d,
        isCity: d === 0,
        hex: null,
        fill: '',
        isWorked: false,
        isIllegal: false,
        isLas: false,
        teren: TerenBazowy.Morze,
      });
      minX = Math.min(minX, cx - HEX_W / 2); maxX = Math.max(maxX, cx + HEX_W / 2);
      minY = Math.min(minY, cy - SIZE); maxY = Math.max(maxY, cy + SIZE);
    }
  }
  for (const c of cells) {
    const hex = map.hexes[`${c.q},${c.r}`] ?? null;
    const teren = hex ? hex.terenBazowy : TerenBazowy.Morze;
    const isLas = !!(hex && hex.nakladka === Nakladka.Las);
    c.hex = hex;
    c.teren = teren;
    c.isLas = isLas;
    c.isCity = c.d === 0;
    c.fill = hex ? (isLas ? '#142714' : (TEREN_COL[teren] ?? '#2a2a2a')) : '#10141a';
    const tileKey = `${c.q},${c.r}`;
    // R-HEKS-ISWORKABLE-STARE-ZAPISY-Q1 (decyzja Maciej 2026-08-09): w trybie recznym
    // isWorked celowo czyta SUROWY stan `reczne`, bez filtra terenu -- to WYLACZNIE
    // wybor WIZUALNY (czy pole dostaje zielone pasmo + ikonke 👤 licznika ponizej).
    // Klikalnosc pola NIE zalezy od isWorked ani od legalnosci terenu: przycisk
    // trafienia dla kazdego pola powstaje bezwarunkowo w petli `if (canAdjust)`
    // nizej, wiec robotnik na Gorach/Morzu ze STAREGO zapisu (legalny przed naprawa
    // filtra terenu) daje sie zdjac klikiem niezaleznie od tego jak renderuje sie
    // isWorked (patrz fireOkolicaTileToggle -> toggleTileWorker, ktory zdejmowanie
    // zawsze przepuszcza bez filtra terenu). Silnik (cityWorkedTilesForEconomy) juz
    // filtruje takie wpisy z produkcji po cichu, bez komunikatu -- zgodnie z
    // kanonem decyzji.
    // P-MILET-ATENY-OKOLICA-RECZNE-PRZY-PRZEJECIU-PANEL (2026-08-14, N2 punkt 3):
    // wczesniej swiadomie NIE bylo tu osobnego wizualnego oznaczenia "legalne
    // pracujace" vs "stary nielegalny wpis, nie liczy sie do produkcji" -- teraz
    // JEST: `illegalReczneKeys` (main.ts::getOkolicaState, reuzywa isReczneKeyLegal
    // z territory-work.ts, ta sama regula co reconcileWorkedTilesForOwner) oznacza
    // dokladnie te wpisy, ktore reconcile i tak usunie przy najblizszej okazji.
    const inReczne = (reczne?.[tileKey] ?? 0) > 0;
    const inAutoWorked = workedSet ? workedSet.has(tileKey) : c.d <= 1;
    c.isWorked = !c.isCity && (tryb === 'reczny' ? inReczne : inAutoWorked);
    c.isIllegal = tryb === 'reczny' && inReczne && !!illegalReczneKeys?.has(tileKey);
  }
  const ns = 'http://www.w3.org/2000/svg';
  const vbX = minX - 2, vbY = minY - 2;
  const w = Math.ceil(maxX - minX) + 4, h = Math.ceil(maxY - minY) + 4;
  const wrap = document.createElement('div');
  wrap.className = 'okolica-grid-wrap';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(w));
  svg.setAttribute('height', String(h));
  svg.setAttribute('viewBox', `${vbX} ${vbY} ${w} ${h}`);
  const canAdjust = !!cfg.onOkolicaTileAdjust;

  for (const c of cells) {
    const pts = okolicaHexPoints(c.cx, c.cy, SIZE);
    const poly = document.createElementNS(ns, 'polygon');
    poly.setAttribute('points', pts);
    poly.setAttribute('fill', c.fill);
    poly.setAttribute('stroke', c.isCity ? '#66aaff' : 'rgba(224,178,74,0.22)');
    poly.setAttribute('stroke-width', c.isCity ? '3.5' : '1');
    poly.setAttribute('pointer-events', 'none');
    if (c.hex && (c.isCity || c.isWorked || (!c.isCity && canAdjust))) {
      const tip = document.createElementNS(ns, 'title');
      const hasW = okolicaTileHasWorkerAt(city, c.q, c.r, tryb, reczne, workedSet, c.d);
      // P-MILET-ATENY-OKOLICA-RECZNE-PRZY-PRZEJECIU-PANEL: wpis oznaczony jako
      // nielegalny (poza terytorium / centrum cudzego miasta / przegrany sąsiadowi)
      // dostaje ostrzeżenie w tooltipie zamiast zwykłego opisu "zabierz 👤".
      tip.textContent = c.isCity
        ? `Centrum — plony z terenu (bez 👤) · ${tileYieldLabel(c.hex, cfg.getEpoch?.(city.ownerId) ?? 1)}`
        : c.isIllegal
          ? `⚠ Nielegalny wpis (poza terytorium) — zniknie automatycznie na koniec tury. Klik: usuń teraz`
          : hasW
            ? `Plon: ${tileYieldLabel(c.hex, cfg.getEpoch?.(city.ownerId) ?? 1)} · Klik: zabierz 👤`
            : `Plon: ${tileYieldLabel(c.hex, cfg.getEpoch?.(city.ownerId) ?? 1)} · Klik: przypisz 👤`;
      poly.appendChild(tip);
    }
    svg.appendChild(poly);

    if (c.isCity) {
      const cityBand = document.createElementNS(ns, 'polygon');
      cityBand.setAttribute('points', pts);
      cityBand.setAttribute('fill', 'rgba(48,128,224,0.28)');
      cityBand.setAttribute('stroke', 'rgba(102,170,255,0.95)');
      cityBand.setAttribute('stroke-width', '5.5');
      cityBand.setAttribute('pointer-events', 'none');
      if (poly.querySelector('title')) cityBand.appendChild(poly.querySelector('title')!.cloneNode(true));
      svg.appendChild(cityBand);
    }

    if (c.isWorked) {
      // P-MILET-ATENY-OKOLICA-RECZNE-PRZY-PRZEJECIU-PANEL: pasmo nielegalnego wpisu
      // renderuje się na czerwono/pomarańczowo zamiast zielonego "legalnie pracujące".
      const band = document.createElementNS(ns, 'polygon');
      band.setAttribute('points', pts);
      band.setAttribute('fill', c.isIllegal ? 'rgba(255,90,40,0.44)' : 'rgba(40,255,120,0.44)');
      band.setAttribute('stroke', c.isIllegal ? 'rgba(255,140,60,0.92)' : 'rgba(100,255,170,0.88)');
      band.setAttribute('stroke-width', '5.5');
      band.setAttribute('stroke-dasharray', c.isIllegal ? '4,3' : '');
      band.setAttribute('pointer-events', 'none');
      if (poly.querySelector('title')) band.appendChild(poly.querySelector('title')!.cloneNode(true));
      svg.appendChild(band);
    }

    const txt = document.createElementNS(ns, 'text');
    txt.setAttribute('x', String(c.cx)); txt.setAttribute('y', String(c.cy));
    txt.setAttribute('text-anchor', 'middle'); txt.setAttribute('dominant-baseline', 'central');
    txt.setAttribute('font-size', String(Math.round(SIZE * 0.8)));
    txt.setAttribute('pointer-events', 'none');
    txt.textContent = c.isCity ? 'M' : (c.hex ? (c.isLas ? 'L' : (TEREN_LETTER[c.teren] ?? '')) : '');
    svg.appendChild(txt);

    if (c.hex) {
      appendOkolicaYieldLabel(svg, c, SIZE, c.isCity ? 0.35 : 0.35, cfg.getEpoch?.(city.ownerId) ?? 1);
    }

    const workers = c.isWorked ? (reczne?.[`${c.q},${c.r}`] ?? 1) : undefined;
    if (!c.isCity && workers !== undefined && workers > 0) {
      const fo = document.createElementNS(ns, 'foreignObject');
      fo.setAttribute('x', String(c.cx - SIZE * 0.35));
      fo.setAttribute('y', String(c.cy + SIZE * 0.15));
      fo.setAttribute('width', String(SIZE * 0.9));
      fo.setAttribute('height', String(SIZE * 0.55));
      fo.setAttribute('pointer-events', 'none');
      fo.innerHTML =
        `<div xmlns="http://www.w3.org/1999/xhtml" style="display:flex;align-items:center;justify-content:center;gap:0.06em;font-size:${Math.round(SIZE * 0.42)}px;color:#e0b24a;line-height:1">` +
        `${cityPanelChipIconWrap('chip-manpower', 12)}<span>${workers}</span></div>`;
      svg.appendChild(fo);
    }
  }

  wrap.appendChild(svg);

  if (canAdjust) {
    for (const c of cells) {
      if (c.isCity || !c.hex) continue;
      const pctX = ((c.cx - vbX) / w) * 100;
      const pctY = ((c.cy - vbY) / h) * 100;
      const pctD = (SIZE * 2 / Math.min(w, h)) * 100;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ok-hex-hit';
      btn.style.left = `${pctX - pctD / 2}%`;
      btn.style.top = `${pctY - pctD / 2}%`;
      btn.style.width = `${pctD}%`;
      btn.style.height = `${pctD}%`;
      const hasW = okolicaTileHasWorkerAt(city, c.q, c.r, tryb, reczne, workedSet, c.d);
      btn.title = hasW
        ? `Zabierz pracownika · plon: ${tileYieldLabel(c.hex, cfg.getEpoch?.(city.ownerId) ?? 1)}`
        : `Przypisz pracownika · plon: ${tileYieldLabel(c.hex, cfg.getEpoch?.(city.ownerId) ?? 1)}`;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
        fireOkolicaTileToggle(city, c.q, c.r);
      });
      wrap.appendChild(btn);
    }
  }

  gridEl.appendChild(wrap);
}

/**
 * Sekcja „Okolica" — kompaktowa (wariant B):
 *  - statystyki: zasięg roboczy (r5/10/15), pól w zasięgu, pól obrabianych (N=ludność), granica kultury,
 *  - mały podgląd pól obrabianych (ograniczone okno),
 *  - hint: pełne terytorium + granice kultury renderuje MAPA na mapie świata.
 * Dane wg haków EKONOMII (getCityWorkedRange / getWorkedTiles); brak haka -> łagodny fallback.
 */
function renderOkolica(root: HTMLElement, city: City, map: GameMap): void {
  const statsEl = root.querySelector('#cs-okstats') as HTMLElement | null;
  const gridEl = root.querySelector('#cs-okolica') as HTMLElement | null;
  const hintEl = root.querySelector('#cs-okhint') as HTMLElement | null;
  const uxMap = isCityUxFrameOpen();
  const toolbarEl = uxMap
    ? document.getElementById('cs-oktoolbar-ux')
    : (document.getElementById('cs-oktoolbar')
      ?? root.querySelector('#cs-oktoolbar') as HTMLElement | null);
  const modeEl = root.querySelector('#cs-okmode') as HTMLElement | null;
  const headEl = uxMap
    ? document.getElementById('cs-okhead-ux')
    : (document.getElementById('cs-okhead')
      ?? root.querySelector('#cs-okhead') as HTMLElement | null);
  const profEl = root.querySelector('#cs-okprof') as HTMLElement | null;
  const compactEl = root.querySelector('#cs-okcompact') as HTMLElement | null;

  const okState = cfg.getOkolicaState?.(city.id);
  const focus = okState?.focus ?? city.okolicaFocus ?? 'zrownowazone';
  const tryb  = okState?.tryb ?? city.okolicaTryb ?? 'auto';

  const Rwork = cfg.getCityWorkedRange?.(city.id);
  const worked = cfg.getWorkedTiles?.(city.id);
  const borderR = cfg.getCultureState?.(city.id)?.borderRadius ?? 0;
  const tilesInRange = Rwork !== undefined ? 1 + 3 * Rwork * (Rwork + 1) : undefined;
  const clickHint = cfg.onOkolicaTileAdjust
    ? 'Klik heks = przypisz/zabierz pracownika. Centrum daje plony bez pracownika. Scroll = zoom.'
    : '';

  const buildDetail = () => buildOkolicaDetailCard(city, {
    Rwork,
    workedCount: worked?.length,
    tilesInRange,
    borderR,
    focus,
    tryb,
    clickHint: Rwork !== undefined
      ? `Pełny zasięg (~${1 + 3 * Rwork * (Rwork + 1) + (borderR > 0 ? ringsTiles(Rwork, borderR) : 0)} pól) na mapie świata.${clickHint ? ' ' + clickHint : ''}`
      : clickHint,
    map,
  });

  if (headEl) {
    headEl.innerHTML = '';
    headEl.className = 'ptitle';
    headEl.style.cssText = 'display:flex;justify-content:space-between;align-items:baseline;gap:0.35em;';
    const left = el('span', '');
    left.textContent = 'Zarządzanie polami';
    if (tryb === 'reczny') {
      // R-WEB-UI-FARM-ASSIGN-CITIZEN-HINT-MANUAL-MODE-Q1: wyraźny znacznik trybu ręcznego.
      const manualBadge = el('span', 'okolica-manual-badge');
      manualBadge.textContent = 'Tryb ręczny';
      manualBadge.title = 'Obywatele nie są przydzielani automatycznie. Przydzielaj ręcznie: klik heksu = +👤, PPM = −👤.';
      manualBadge.style.cssText = 'margin-left:0.45em;font-size:0.72em;font-weight:bold;padding:0 0.35em;border:1px solid currentColor;border-radius:4px;';
      left.appendChild(manualBadge);
    }
    headEl.appendChild(left);
    const infoLink = el('button', 'okolica-info-link gold');
    infoLink.type = 'button';
    infoLink.textContent = 'ℹ szczegóły';
    infoLink.setAttribute('aria-label', 'Pokaż szczegóły okolicy');
    headEl.appendChild(infoLink);
    attachInteractiveDetail(infoLink, buildDetail, { delayMs: 220, sideHint: 'right' });
  }

  const host = toolbarEl ?? compactEl;
  const useCompactStats = host !== null;

  if (host) {
    host.innerHTML = '';
    host.className = toolbarEl ? 'okolica-toolbar' : 'okolica-compact-row';
    if (profEl) {
      profEl.innerHTML = '';
      profEl.style.display = 'none';
    }

    const profilesWrap = el('div', 'okolica-toolbar-profiles');
    appendOkolicaToolbarProfiles(profilesWrap, city, focus, tryb);
    host.appendChild(profilesWrap);
  } else if (profEl) {
    profEl.style.display = '';
    profEl.innerHTML = '';
    const profilesWrap = el('div', 'okolica-toolbar-profiles');
    appendOkolicaToolbarProfiles(profilesWrap, city, focus, tryb);
    profEl.appendChild(profilesWrap);
    if (tryb === 'reczny') {
      const tag = el('span', 'muted');
      tag.style.cssText = 'font-size:0.72em;margin-left:0.35em;';
      tag.textContent = 'Tryb ręczny';
      profEl.appendChild(tag);
    }
  }

  if (modeEl) {
    if (uxMap) {
      modeEl.textContent = '';
      modeEl.style.display = 'none';
    } else {
      modeEl.style.display = '';
      modeEl.className = 'okolica-mode-hint';
      modeEl.innerHTML = cpInlineIcons(
        `${tryb === 'reczny' ? 'Ręczny' : 'Auto'} · ${worked?.length ?? 0}/${city.population} ${cityPanelChipIconWrap('chip-manpower', 14)}`,
      );
    }
  }

  if (useCompactStats) {
    if (statsEl) {
      statsEl.innerHTML = '';
      statsEl.classList.add('is-collapsed');
    }
    if (hintEl) {
      hintEl.textContent = '';
      hintEl.classList.add('is-collapsed');
    }
  } else if (statsEl) {
    statsEl.classList.remove('is-collapsed');
    statsEl.innerHTML = [
      okStat('Zasięg roboczy', Rwork !== undefined ? `r${Rwork}` : '—', Rwork !== undefined ? rangeName(Rwork) : 'gdy silnik dostarczy'),
      okStat('Pól w zasięgu', tilesInRange !== undefined ? String(tilesInRange) : '—', 'heksów'),
      okStat('Pól obrabianych', worked ? String(worked.length) : '—', cpInlineIcons(`${cityPanelChipIconWrap('chip-manpower', 12)} max ${city.population} obok + ${cityPanelChipIconWrap('cp-buildings', 12)} centrum`)),
      okStat('Granica kultury', borderR > 0 ? `+${borderR}` : '0', borderR > 0 ? 'pierścień(e)' : 'brak'),
    ].join('');
    if (hintEl) {
      hintEl.classList.remove('is-collapsed');
      const fullClick = cfg.onOkolicaTileAdjust
        ? cpInlineIcons(` ${cityPanelChipIconWrap('cp-buildings', 12)} = plony z terenu (bez ${cityPanelChipIconWrap('chip-manpower', 12)}). Max ${cityPanelChipIconWrap('chip-manpower', 12)} obok = ludność. Klik: przypisz/zabierz. Pełna pula + wolne pole = brak efektu. „↩ Przywróć auto”.`)
        : '';
      if (Rwork !== undefined) {
        const total = 1 + 3 * Rwork * (Rwork + 1) + (borderR > 0 ? ringsTiles(Rwork, borderR) : 0);
        hintEl.textContent = `Pełny zasięg (~${total} pól) i granice kultury widoczne na mapie świata.${fullClick}`;
      } else {
        hintEl.textContent = `Pełna okolica widoczna na mapie świata (render po stronie MAPY).${fullClick}`;
      }
    }
  }
  if (gridEl) renderWorkedPreview(gridEl, city, map, worked, okState?.reczne, tryb, okState?.illegalReczneKeys);

  const surowceHost = root.querySelector('#cs-oksurowce') as HTMLElement | null;
  if (surowceHost) {
    renderSurowce(surowceHost, city, true);
  }
}

// ---------------------------------------------------------------------------
// Compose + render
// ---------------------------------------------------------------------------

let rootEl: HTMLDivElement | null = null;
let activeCity: City | null = null;
let activeMap: GameMap | null = null;
let activeOnClose: () => void = () => {};
/** City id whose garrison detail is explicitly selected by click/keyboard. */
let pinnedGarrisonCityId: string | null = null;

function setGarrisonLabelPinned(label: HTMLElement, pinned: boolean): void {
  label.classList.toggle('is-pinned', pinned);
  label.setAttribute('aria-pressed', pinned ? 'true' : 'false');
}

function pinGarrisonPanel(cityId: string, label: HTMLElement): void {
  pinnedGarrisonCityId = cityId;
  setGarrisonLabelPinned(label, true);
}

function clearGarrisonPanel(): void {
  pinnedGarrisonCityId = null;
  clearPinnedDetail();
  document.querySelectorAll<HTMLElement>('.civ-v-garrison-label').forEach(label => {
    setGarrisonLabelPinned(label, false);
  });
}

/** Cities of the active city's owner (for prev/next navigation). */
function ownerCities(city: City): City[] {
  const all = cfg.getCities?.();
  if (!all) return [city];
  const list = all.filter(c => c.ownerId === city.ownerId);
  return list.length > 0 ? list : [city];
}

/** Kolejność nawigacji między miastami — od lewej do prawej na mapie (świat X, potem Z). */
function ownerCitiesForNav(city: City): City[] {
  const list = ownerCities(city);
  if (list.length < 2) return list;
  return [...list].sort((a, b) => {
    const aw = axialToWorld(a.q, a.r, HEX_R);
    const bw = axialToWorld(b.q, b.r, HEX_R);
    if (Math.abs(aw.x - bw.x) > 0.01) return aw.x - bw.x;
    if (Math.abs(aw.z - bw.z) > 0.01) return aw.z - bw.z;
    return a.name.localeCompare(b.name, 'pl');
  });
}

/** Tytuł miasta w panelu — dopisek miasto-państwo dla obcych klastrowych (Maciej 2026-07-07). */
function cityPanelTitle(city: City): string {
  return formatCityMapLabel(city);
}

function switchCity(dir: -1 | 1): void {
  if (activeCity === null) return;
  const list = ownerCitiesForNav(activeCity);
  if (list.length < 2) return;
  const idx = list.findIndex(c => c.id === activeCity!.id);
  if (idx < 0) return;
  const next = list[(idx + dir + list.length) % list.length];
  if (!next || next.id === activeCity.id) return;
  clearGarrisonPanel();
  activeCity = next;
  cfg.onSwitchCity?.(next.id);
  rerender();
}

/** Nawigacja ← → — eksport dla skrótów klawiszowych w cityUxFrame. */
export function navigateCityPanel(dir: -1 | 1): void {
  switchCity(dir);
}

function headerOrderBadge(city: City): string {
  const st = cfg.getOrderState?.(city.id);
  if (!st || st.szPct == null) {
    return `<div class="mbadge muted" style="font-size:0.78em;">Porządek — szczegóły poniżej</div>`;
  }
  const por = st.porPct ?? 0;
  const cls = por >= 60 ? 'green' : por >= 30 ? 'gold' : 'red';
  const warn = st.revoltWarning ? ' \u26a0\ufe0f' : '';
  return `<div class="mbadge"><span class="muted">Porządek:</span> <b class="${cls}">${por.toFixed(0)}%</b>${warn}</div>`;
}

function drawerTabButtons(): string {
  return CITY_TABS.map(t => {
    const on = activeDrawerTab === t.id;
    return `<button type="button" class="civ-cs-tab${on ? ' on' : ''}" data-tab="${t.id}" role="tab" aria-selected="${on}">`
      + `<span class="civ-cs-tab-inner">${cityTabIconHtml(t.id)}<span class="civ-cs-tab-lbl">${t.short}</span></span></button>`;
  }).join('');
}

function skeleton(city: City, view: CityView | null): string {
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const owner = isMeCity(city.ownerId) ? 'Gracz' : 'AI';
  const multi = ownerCities(city).length > 1;
  const navDis = multi ? '' : 'disabled';
  const fsbtns = SCALES.map(s =>
    `<button class="fsbtn ${s.px === scalePx ? 'active' : ''}" data-px="${s.px}">${s.label}</button>`).join('');
  const tabPanel = (id: CityDrawerTab, inner: string) =>
    `<div class="civ-cs-tab-panel" data-tab="${id}" role="tabpanel"${activeDrawerTab === id ? '' : ' hidden'}>${inner}</div>`;
  return `
  <div class="civ-cs-backdrop" aria-hidden="true"></div>
  <div class="civ-cs-drawer" role="dialog" aria-label="Panel miasta">
    <div id="hdr">
      <button class="nav-arr" id="cs-prev" ${navDis} title="Poprzednie miasto">◀</button>
      <span class="hdr-ic">${cityPanelBrandIcon('chip-star', 18)}</span>
      <span id="cname">${cityPanelTitle(city)}</span>
      <button class="nav-arr" id="cs-next" ${navDis} title="Następne miasto">▶</button>
      <div class="mbadge"><span class="hdr-ic">${cityPanelBrandIcon('res-population', 18)}</span> <b>${city.population}</b></div>
      <div class="era-b">Epoka ${epoch}</div>
      ${headerOrderBadge(city)}
      <div id="hdr-r">
        <button class="hbtn" id="cs-rename" title="Zmień nazwę miasta">✏</button>
        <button class="hbtn" id="cs-manager" title="Zarządca automatyczny"><span class="hdr-ic">${cityPanelBrandIcon('menu-settings', 18)}</span></button>
        <button class="hbtn" id="cs-artview" title="Widok artystyczny"><span class="hdr-ic">${cityPanelBrandIcon('cp-buildings', 18)}</span></button>
        <span class="muted" style="font-size:0.68em;">Aa</span> ${fsbtns}
        <button class="closeb" id="cs-close" title="Zamknij (Esc)"><span class="hdr-ic">${cityPanelBrandIcon('ui-close', 20)}</span></button>
      </div>
    </div>
    <div class="civ-cs-tabs" role="tablist">${drawerTabButtons()}</div>
    <div class="civ-cs-drawer-scroll">
      ${tabPanel('plony', `
        <div class="panel panel-tight" id="cs-magazyn"></div>
        <div class="panel panel-tight" id="cs-ekonomia"></div>
        <div class="panel panel-tight" id="cs-wealth"></div>
        <div class="panel panel-tight" id="cs-imperium"></div>
      `)}
      ${tabPanel('produkcja', `
        <div class="panel panel-tight" id="cs-praca"></div>
        <div class="panel" id="cs-prod"></div>
        <div class="panel" id="cs-build"></div>
        <div class="panel" id="cs-units"></div>
      `)}
      ${tabPanel('miasto', `
        <div class="panel panel-tight" id="cs-spoleczenstwo"></div>
        <div class="panel" id="cs-zdrowie"></div>
        <div class="panel" id="cs-owned"></div>
        <div class="panel" id="cs-kultura"></div>
        <div class="panel" id="cs-religia"></div>
        <div class="mbadge muted" style="align-self:flex-start;">Właściciel: <b class="gold">${owner}</b></div>
      `)}
      ${tabPanel('okolica', `
        <div class="okolica">
          <div id="cs-okhead" class="ptitle"></div>
          <div id="cs-oktoolbar" class="okolica-toolbar"></div>
          <div id="cs-oksurowce" class="okolica-surowce-host"></div>
          <div id="cs-okstats" class="okstats"></div>
          <div class="okwrap">
            <div id="cs-okolica" style="background:var(--panel2);border:1px solid var(--border);border-radius:4px;padding:6px;"></div>
            <div class="oklegend">
              <div class="gold" style="font-weight:700;">Podgląd — pola obrabiane</div>
              <div><span class="sw" style="background:#243a24;"></span>Łąka</div>
              <div><span class="sw" style="background:#3f3815;"></span>Równina</div>
              <div><span class="sw" style="background:#3a2f18;"></span>Wzgórza</div>
              <div><span class="sw" style="background:#142714;"></span>Las</div>
              <div><span class="sw" style="background:#2e2e2e;"></span>Góry</div>
              <div><span class="sw" style="background:#0d2236;"></span>Woda</div>
              <div><span class="sw" style="outline:2px solid #66aaff;"></span>Centrum miasta</div>
              <div style="margin-top:0.3em;"><span class="sw" style="outline:2px solid rgba(107,191,89,.9);"></span>Obrabiane (W = ludność N)</div>
              <div><span class="sw" style="outline:2px solid #e0b24a;"></span>Centrum — plony z terenu (bez W)</div>
            </div>
            <div id="cs-okhint" class="okhint"></div>
          </div>
        </div>
      `)}
    </div>
    <div id="ftr">
      <button class="btn" title="Wróć do mapy" id="cs-mapbtn"><span class="hdr-ic">${cityPanelBrandIcon('chip-map', 18)}</span> Mapa</button>
      <div id="ftr-r"><span class="muted">Esc — zamknij</span><span>Skarb: <span class="gold">${PH()}</span></span></div>
    </div>
  </div>`;
}

function resolveActiveCity(): City | null {
  if (activeCity === null) return null;
  const fresh = cfg.getCities?.().find(c => c.id === activeCity!.id);
  if (fresh) activeCity = fresh;
  return activeCity;
}

/** Odśwież panel jeśli otwarty (np. po zmianie okolicy w silniku). */
export function refreshCityPanelIfOpen(): void {
  if (uxSectionRefresh) {
    resolveActiveCity();
    uxSectionRefresh();
    return;
  }
  if (!isCityPanelOpen()) return;
  resolveActiveCity();
  rerender();
}

/** Prototyp UX (okolicapreview): mounty zamiast fullscreen drawera. */
export interface CityPanelUxMounts {
  top: HTMLElement;
  left: HTMLElement;
  /** Pionowy pasek ikon produkcji (budowa, rekrutacja). */
  leftIconRail?: HTMLElement;
  /** Pionowy pasek ikon parametrów miasta (spichlerz, handel…). */
  rightIconRail?: HTMLElement;
  /** Panel szczegółów na prawo od lewej kolumny (garnizon, produkcja…). */
  leftDetailDock?: HTMLElement;
  /** Panel szczegółów na lewo od prawej kolumny (okolica, ekonomia…). */
  detailDock?: HTMLElement;
  right: HTMLElement;
  /** Pływające elementy na mapie (tabliczka miasta, przyciski u dołu). */
  mapChrome?: HTMLElement;
}

let uxSectionRefresh: (() => void) | null = null;

export function clearCityPanelUxMode(): void {
  productionNamesMedia?.abort();
  productionNamesMedia = undefined;
  clearGarrisonPanel();
  uxSectionRefresh = null;
  activeCityPanelTab = 'budowa';
  activeCity = null;
  activeMap = null;
  disposeHoverDetailDock();
}

/**
 * P-KOLOR-SUROWCE-MIASTO-VS-MAPA-Q1: `data-res-stat` chipa JEST tożsamością surowca,
 * więc kolor bierzemy z niego, a nie z dodatkowego argumentu — dzięki temu ikona,
 * wartość i zapas jednego chipa nie mogą wskazać dwóch różnych surowców, a sygnatura
 * `w3CityChip(...)` (pilnowana pozycyjnie przez hud-miasto-stock-tempo-test.cjs
 * z R-HUD-MIASTO-STOCK-TEMPO-TRZY-ELEMENTY) zostaje nietknięta.
 * `zloto` to historyczny identyfikator statystyki Skarbca.
 */
const W3_STAT_RES_KEY: Record<string, ResourceColorKey | undefined> = {
  praca: 'praca',
  zywnosc: 'zywnosc',
  zloto: 'skarbiec',
  nauka: 'nauka',
  kultura: 'kultura',
  religia: 'religia',
};

function w3CityChip(
  icon: string,
  label: string,
  val: string,
  cls: string,
  statId: string,
  hint: string,
  /** R-HUD-MIASTO-STOCK-TEMPO-TRZY-ELEMENTY: mała liczba (+N) = tempo CAŁEJ
   *  cywilizacji (suma wszystkich miast). Duża liczba (`val`) = tempo TEGO miasta.
   *  / EN: small number = civ-wide rate; big number (`val`) = this city's rate. */
  civRate?: number,
  /** Trzeci element `(N)`: realny ZAPAS całej cywilizacji — ta sama wielkość co duża
   *  liczba na głównym HUD mapy, więc od P-KOLOR-SUROWCE-MIASTO-VS-MAPA-Q1 nosi ten sam
   *  kolor TOŻSAMOŚCI surowca co tam (paleta), a nie własny odcień złota.
   *  / EN: civ-wide stock — same quantity as the map HUD big number, same palette color. */
  civStock?: number,
): string {
  const resKey = W3_STAT_RES_KEY[statId];
  const resScope = resKey ? ` ${resourceScopeClass(resKey)}` : '';
  return `<button type="button" class="civ-v-w3-chip${resScope} civ-v-res-interactive" data-res-stat="${statId}" ` +
    `title="${hint.replace(/"/g, '&quot;')}" aria-label="${hint.replace(/"/g, '&quot;')}">` +
    `<span class="civ-v-w3-chip-icon">${icon}</span>` +
    `<span class="civ-v-w3-chip-lbl">${label}</span>` +
    `<span class="civ-v-w3-chip-val ${cls}">${val}</span>` +
    buildChipDeltaStockHtml(civRate, civStock) +
    `</button>`;
}

/**
 * Górny pasek widoku miasta — chipy po bokach nazwy miasta (lewo: ekonomia, prawo: kultura/nauka).
 * R-HUD-MIASTO-STOCK-TEMPO-TRZY-ELEMENTY (2026-08-09, zastępuje układ z R-HUD-MIASTO-STAN-CYWILIZACJI
 * 2026-08-08): każdy chip pokazuje TRZY elementy —
 *   1. duża liczba  = tempo TEGO miasta (przyrost/turę wkładu tego miasta);
 *   2. mała liczba (`+N`/`−N`) = tempo CAŁEJ cywilizacji (suma wszystkich miast,
 *      `civWideSixStatsFromEmpireSnap`);
 *   3. `(N)` złote = realny ZAPAS całej cywilizacji (`resolveEmpireSnap`, ta sama
 *      wielkość co duża liczba na głównym HUD mapy: skarbiec / magazyn / nauka nagromadzona).
 * / EN: three chip elements — this city's rate, civ-wide rate, gold civ-wide stock.
 */
function buildCityOnlyW3FlankChips(
  city: City,
  view: CityView,
  data: GameData | null,
  map: GameMap | null,
): { left: string; right: string } {
  const pracaSplit = cityPracaSplit(city, view, data);

  const splitHandel = readPodzialHandlu(city, data);
  const est = estimateHandelChips(view, splitHandel);
  const skarbHandel = est.skarb;
  const wealthHandel = est.zam;
  const daninaLblChip = daninaLabelForCity(city);

  const maxSafe = cfg.getMaxSafePoziomRacji?.(city.id) ?? WYZYWIENIE_MAX;
  const foodSplit = cityFoodSplit(view, maxSafe);
  // P-WZROSTPROCENT-SUROWY-POZIOM: WZROST% w tooltipie chipu Żywność przycięty do maxSafe.
  // / EN: WZROST% in the Food chip tooltip, clamped to maxSafe.
  const wzrostProcentUi = clampedGrowthBreakdown(view, maxSafe).total;

  const relSt = cfg.getReligionState?.(city.id);
  const cityRel = Math.round(relSt?.przyrostWiernych ?? 0);

  const empire = resolveEmpireSnap(city, map, data);
  const civ = civWideSixStatsFromEmpireSnap(empire, {
    praca: pracaSplit.total,
    zywnosc: foodSplit.total,
    zloto: view.pieniadz,
    nauka: view.nauka,
    kultura: view.kultura,
    religia: cityRel,
  });
  /**
   * Trzy elementy każdego chipu, zebrane per surowiec, żeby 7. i 8. argument
   * `w3CityChip(...)` NIGDY nie rozjechały się na różne surowce.
   * `big`   — tempo TEGO miasta (duża liczba);
   * `small` — tempo CAŁEJ cywilizacji (mała liczba `+N`);
   * `stock` — realny ZAPAS całej cywilizacji (trzeci element, złoty, w nawiasie).
   * / EN: per-resource triple (this-city rate, civ-wide rate, civ-wide stock).
   *
   * ⚠ Zastrzeżenie (N3 z R-HUD-MIASTO-KOREKTA-ZAPAS-VS-TEMPO, przeniesione 1:1):
   * dla Pracy i Żywności `big` (tempo tego miasta) NIE jest w całości tym, co
   * dolicza się do `stock` — Praca dzieli się na `doBudynkow` (kolejka budowy
   * tego miasta) i `doPuli` (pula imperium); `doBudynkow` NIE trafia do puli,
   * DOPÓKI kolejka budowy nie jest pusta (`game/production.ts`, przelew reszty
   * do puli przy pustej kolejce). Analogicznie Żywność: `big` to netto miasta,
   * `stock` to zapasy państwa. Obie liczby są uczciwie nazwane w podpowiedzi.
   */
  const chip = {
    praca:   { big: pracaSplit.total, small: civ.praca,   stock: empire.pracaPool ?? 0 },
    zywnosc: { big: foodSplit.total,  small: civ.zywnosc, stock: empire.zywnoscReserve ?? 0 },
    zloto:   { big: view.pieniadz,    small: civ.zloto,   stock: empire.zloto ?? 0 },
    nauka:   { big: view.nauka,       small: civ.nauka,   stock: empire.nauka ?? 0 },
    kultura: { big: view.kultura,     small: civ.kultura, stock: empire.kultura ?? 0 },
    religia: { big: cityRel,          small: civ.religia, stock: empire.religionStock ?? 0 },
  };
  // R-WEB-HUD-GROSS-NET-REST-Q1: BRUTTO Pracy cywilizacji = netto + utrzymanie + auto-ulepszenia + Cuda
  // (ten sam wzór co `pracaWplywBrutto` w hud.ts); Skarbiec: BRUTTO tylko na poziomie cywilizacji (brutto miasta NIE_ZMIERZONO w tej funkcji).
  const pracaCivBrutto = (chip.praca.small ?? 0) + (empire.pracaUpkeep ?? 0)
    + (empire.pracaAutoUlepszeniaKoszt ?? 0) + (empire.pracaCudaKoszt ?? 0);
  const pracaCls = chip.praca.big > 0 ? 'green' : chip.praca.big < 0 ? 'red' : '';
  const foodCls = chip.zywnosc.big > 0 ? 'green' : chip.zywnosc.big < 0 ? 'red' : '';
  const goldCls = chip.zloto.big > 0 ? 'green' : chip.zloto.big < 0 ? 'red' : '';
  // P-KOLOR-SUROWCE-MIASTO-VS-MAPA-Q1: klasa niesie już WYŁĄCZNIE stan (deficyt),
  // tożsamość surowca daje paleta przez `--civ-res-self`. Wcześniej Nauka wpisywała tu
  // 'blue', a Kultura/Religia 'gold' — dwa literały tożsamości poza jakimkolwiek kanonem.
  const naukaCls = chip.nauka.big < 0 ? 'red' : '';
  const kultCls = chip.kultura.big < 0 ? 'red' : '';
  const relCls = chip.religia.big < 0 ? 'red' : '';

  const economyRow = [
    w3CityChip(
      cityPanelChipIcon('res-work', 20),
      'Praca',
      signed(chip.praca.big),
      pracaCls,
      'praca',
      `Praca TEGO miasta ${signed(chip.praca.big)} ` +
        `(budynki ${signed(pracaSplit.doBudynkow)} · pula ${signed(pracaSplit.doPuli)}) · ` +
        `cała cywilizacja ${signed(chip.praca.small)} / turę netto` +
        (empire.pracaUpkeep != null
          ? ` (wpływ do puli ${signed((chip.praca.small ?? 0) + empire.pracaUpkeep)} ` +
            `− utrzymanie ulepszeń surowcowych ${empire.pracaUpkeep} pkt Pracy/turę)`
          : '') +
        ` · to miasto: ${formatGrossNet(chip.praca.big, chip.praca.big, 'pkt Pracy/turę')} (miasto nie ma własnych drenaży)` +
        ` · cywilizacja: ${formatGrossNet(pracaCivBrutto, chip.praca.small, 'pkt Pracy/turę')}` +
        ` · zapas cywilizacji ${chip.praca.stock}`,
      chip.praca.small,
      chip.praca.stock,
    ),
    w3CityChip(
      cityPanelChipIcon('res-food', 20),
      'Żywność',
      signed(chip.zywnosc.big),
      foodCls,
      'zywnosc',
      `Żywność TEGO miasta: produkcja ${signed(foodSplit.produkcja)} − racje ${foodSplit.racje} = ` +
        `${signed(chip.zywnosc.big)} · WZROST ${wzrostProcentUi}% · cała cywilizacja ` +
        `${signed(chip.zywnosc.small)} / turę · zapas cywilizacji ${chip.zywnosc.stock}` +
        ` · to miasto: ${formatGrossNet(foodSplit.produkcja, chip.zywnosc.big, '🍞/turę')} (produkcja − racje)` +
        (empire.zywnoscWplywMiast != null
          ? ` · cywilizacja: ${formatGrossNet(empire.zywnoscWplywMiast, chip.zywnosc.small, '🍞/turę')} (nadwyżka miast → centrala; netto po deficytach i armii)`
          : ''),
      chip.zywnosc.small,
      chip.zywnosc.stock,
    ),
    w3CityChip(
      cityPanelChipIcon('res-treasury', 20),
      'Skarbiec',
      signed(chip.zloto.big),
      goldCls,
      'zloto',
      `Netto pieniędzy TEGO miasta ${signed(chip.zloto.big)} → skarbiec · ` +
        `${daninaLblChip.toLowerCase()} → skarb ${signed(skarbHandel)} · zamożność ${signed(wealthHandel)} · ` +
        `cała cywilizacja ${signed(chip.zloto.small)} / turę · zapas skarbca ${chip.zloto.stock}` +
        (empire.bogactwoWplywyBrutto != null
          ? ` · cywilizacja: ${formatGrossNet(empire.bogactwoWplywyBrutto, empire.bogactwoRate ?? chip.zloto.small, 'pkt Pieniądza/turę')} (netto po utrzymaniu)`
          : ''),
      chip.zloto.small,
      chip.zloto.stock,
    ),
  ].join('');

  const cultureRow = [
    w3CityChip(
      cityPanelChipIcon('res-science', 20),
      'Nauka',
      signed(chip.nauka.big),
      naukaCls,
      'nauka',
      `Nauka TEGO miasta ${signed(chip.nauka.big)} / turę · cała cywilizacja ` +
        `${signed(chip.nauka.small)} / turę · nauka nagromadzona cywilizacji ${chip.nauka.stock}` +
        ` · to miasto: ${formatGrossNet(chip.nauka.big, chip.nauka.big, 'pkt Nauki/turę')} · cywilizacja: ` +
        `${formatGrossNet(chip.nauka.small, chip.nauka.small, 'pkt Nauki/turę')} (brak dziś drenaży Nauki)`,
      chip.nauka.small,
      chip.nauka.stock,
    ),
    w3CityChip(
      cityPanelChipIcon('res-culture', 20),
      'Kultura',
      signed(chip.kultura.big),
      kultCls,
      'kultura',
      `Kultura TEGO miasta ${signed(chip.kultura.big)} / turę · cała cywilizacja ` +
        `${signed(chip.kultura.small)} / turę · kultura nagromadzona cywilizacji ${chip.kultura.stock}` +
        ` · to miasto: ${formatGrossNet(chip.kultura.big, chip.kultura.big, 'pkt Kultury/turę')} · cywilizacja: ` +
        `${formatGrossNet(chip.kultura.small, chip.kultura.small, 'pkt Kultury/turę')} (brak dziś drenaży Kultury)`,
      chip.kultura.small,
      chip.kultura.stock,
    ),
    w3CityChip(
      cityPanelChipIcon('res-religion', 20),
      'Religia',
      signed(chip.religia.big),
      relCls,
      'religia',
      `Przyrost wiernych TEGO miasta ${signed(chip.religia.big)} / turę · cała cywilizacja ` +
        `${signed(chip.religia.small)} / turę · wierni religii państwa ${chip.religia.stock}` +
        ` · to miasto: ${formatGrossNet(chip.religia.big, chip.religia.big, 'wiernych/turę')} · cywilizacja: ` +
        `${formatGrossNet(chip.religia.small, chip.religia.small, 'wiernych/turę')} (brak dziś drenaży wiernych)`,
      chip.religia.small,
      chip.religia.stock,
    ),
  ].join('');

  return { left: economyRow, right: cultureRow };
}

function buildCityResourceStatItems(
  city: City,
  view: CityView | null,
  map: GameMap | null,
  data: GameData | null,
  w3 = false,
): string {
  const empire = resolveEmpireSnap(city, map, data);
  if (w3) {
    return '';
  }

  let items = resLocalOnly(
    cityPanelChipIcon('res-population', 20),
    String(city.population),
    'muted',
    'Ludność tego miasta — kliknij po szczegóły',
    'ludnosc',
  );

  const mpSnap = cfg.getManpowerSnapshot?.(city.id);
  if (mpSnap) {
    items += `<span class="civ-v-res-sep"></span>`;
    items += resLocalOnly(
      cityPanelChipIcon('tb-army', 20),
      `${formatManpowerCompact(mpSnap.manpowerBiezacy)}/${formatManpowerCompact(mpSnap.manpowerMax)}`,
      'gold',
      `Rekruci (Manpower) · +${formatManpowerCompact(mpSnap.regenPerTurn)} · kliknij po szczegóły`,
      'rekruci',
    );
  }

  if (view) {
    const pracaPool = empire.pracaPool ?? empire.pracaRate ?? 0;
    const pracaSplit = cityPracaSplit(city, view, data);
    items += `<span class="civ-v-res-sep"></span>`;
    const foodCls = view.zywnoscNetto > 0 ? 'green' : view.zywnoscNetto < 0 ? 'red' : 'gold';
    items += resLocalOnly(
      loafIconHtml(),
      signed(view.zywnoscNetto),
      foodCls,
      `Netto żywności tego miasta · zapasy armii na HUD mapy · kliknij po szczegóły`,
      'zywnosc',
    );
    items += resPracaSplitBar(
      String(Math.round(pracaPool)),
      pracaSplit.doBudynkow,
      pracaSplit.doPuli,
      `Pula Pracy imperium · to miasto ${signed(pracaSplit.total)} · kliknij po szczegóły`,
      'praca',
    );
    items += resGlobalLocal(
      cityPanelChipIcon('res-treasury', 20),
      String(Math.round(empire.zloto ?? cfg.getTreasury?.(city.ownerId) ?? 0)),
      view.pieniadz,
      'gold',
      `Skarbiec imperium · ten gród: ${signed(view.pieniadz)} · kliknij po szczegóły`,
      'zloto',
    );
    if (empire.nauka != null) {
      items += resGlobalLocal(
        scienceOwlIconHtml(),
        String(Math.round(empire.nauka)),
        view.nauka,
        'blue',
        `Bank nauki imperium · ten gród: ${signed(view.nauka)} · kliknij po szczegóły`,
        'nauka',
      );
    } else {
      items += resGlobalLocal(
        scienceOwlIconHtml(),
        String(Math.round(empire.naukaRate ?? view.nauka)),
        view.nauka,
        'blue',
        `Nauka imperium · ten gród: ${signed(view.nauka)} · kliknij po szczegóły`,
        'nauka',
      );
    }
    items += resGlobalLocal(
      cityPanelChipIcon('res-culture', 20),
      String(Math.round(empire.kulturaRate ?? view.kultura)),
      view.kultura,
      'gold',
      `Kultura imperium · ten gród: ${signed(view.kultura)} · kliknij po szczegóły`,
      'kultura',
    );
    const relSt = cfg.getReligionState?.(city.id);
    const relName = empire.stateReligion ?? relSt?.dominujaca ?? '—';
    const relStock = empire.religionStock ?? 0;
    const cityRelDelta = relSt?.przyrostWiernych ?? 0;
    items += resGlobalLocal(
      cityPanelChipIcon('res-religion', 20),
      String(Math.round(relStock)),
      cityRelDelta,
      'gold',
      `Wierni „${relName}” (${empire.religionSharePct ?? relSt?.udzialPct ?? 0}%) · kliknij po szczegóły`,
      'religia',
    );
  }
  const orderSt = cfg.getOrderState?.(city.id);
  const porPct = orderSt?.porPct ?? (data ? resolveOrderState(city, data).state.porPct : null);
  if (porPct != null) {
    items += resLocalOnly(
      cityPanelChipIcon('cp-order', 20),
      `${porPct.toFixed(0)}%`,
      porPct >= 60 ? 'green' : 'gold',
      'Porządek w tym mieście — kliknij po szczegóły',
      'porzadek',
    );
  }
  return items;
}

function closeCityView(onClose?: () => void): void {
  clearCityPanelUxMode();
  if (onClose) onClose();
  else activeOnClose();
}

function renderCityExitFooter(mount: HTMLElement, onClose?: () => void): void {
  const wrap = el('div', 'civ-v-exit-foot');
  wrap.innerHTML =
    `<button type="button" class="civ-v-exit-map-btn civ-v-exit-foot-btn" data-city-exit title="Wróć na mapę świata (Esc)">` +
    `<span class="civ-v-exit-ic">${cityPanelBrandIcon('menu-exit', 24)}</span>` +
    `<span>Wróć na mapę</span>` +
    `</button>` +
    `<span class="civ-v-exit-foot-hint">Esc — szybkie zamknięcie</span>`;
  wrap.querySelector('[data-city-exit]')?.addEventListener('click', () => closeCityView(onClose));
  mount.appendChild(wrap);
}

/**
 * Follow-up „przenieś stolicę" (2026-07-21): ★ Stolica (badge) gdy `city` jest
 * aktualną wyznaczoną stolicą swojego ownera; w przeciwnym razie — dla miast
 * GRACZA — przycisk „Ustaw jako stolicę" (widoczny tylko gdy silnik udostępnia
 * `onSetCapital`), wyłączony (disabled) gdy obecna stolica gracza jest oblegana
 * (Q1=A: bez kosztu/cooldownu poza tym warunkiem).
 */
function capitalBadgeOrButtonHtml(city: City): string {
  const capitalId = cfg.getCapitalCityId?.(city.ownerId) ?? null;
  if (capitalId != null && capitalId === city.id) {
    return `<span class="civ-v-w3-capital-badge" title="Stolica">★ Stolica</span>`;
  }
  if (!isMeCity(city.ownerId) || !cfg.onSetCapital) return '';
  const allCitiesForCapital = cfg.getCities?.() ?? [];
  const capitalCity = capitalId ? allCitiesForCapital.find(c => c.id === capitalId) : null;
  const besieged = !!capitalCity?.oblegane;
  if (besieged) {
    return `<button type="button" class="civ-v-w3-capital-btn" disabled ` +
      `title="Obecna stolica (${capitalCity?.name ?? '?'}) jest oblegana — nie można przenieść">Ustaw jako stolicę</button>`;
  }
  return `<button type="button" class="civ-v-w3-capital-btn" id="civ-v-set-capital" ` +
    `title="Przenieś stolicę do tego miasta (za darmo)">Ustaw jako stolicę</button>`;
}

function renderCivResourceTopBar(
  mount: HTMLElement,
  city: City,
  view: CityView | null,
  map: GameMap | null,
  data: GameData | null,
  _onClose?: () => void,
): void {
  const flank = view ? buildCityOnlyW3FlankChips(city, view, data, map) : { left: '', right: '' };
  const multi = ownerCities(city).length > 1;
  const navDis = multi ? '' : 'disabled';
  mount.innerHTML =
    `<div class="civ-v-top-stack">` +
    `<div class="civ-v-top-flank-row">` +
    `<div class="civ-v-w3-chips-flank civ-v-w3-chips-left">${flank.left}</div>` +
    `<div class="civ-v-w3-city-col">` +
    `<div class="civ-v-w3-city-badge">` +
    `<button type="button" class="civ-v-w3-city-nav" id="civ-v-city-prev" ${navDis} title="Poprzednie miasto (←)" aria-label="Poprzednie miasto">‹</button>` +
    `<span class="civ-v-w3-city-name">${cityPanelTitle(city)}</span>` +
    `<button type="button" class="civ-v-w3-city-nav" id="civ-v-city-next" ${navDis} title="Następne miasto (→)" aria-label="Następne miasto">›</button>` +
    `<span class="civ-v-w3-city-pop">${city.population}</span>` +
    capitalBadgeOrButtonHtml(city) +
    administratorHeaderHtml(city) +
    `</div>` +
    `<div id="civ-v-garrison-row" class="civ-v-garrison-inline"></div>` +
    `</div>` +
    `<div class="civ-v-w3-chips-flank civ-v-w3-chips-right">${flank.right}</div>` +
    `</div>` +
    `</div>`;
  mount.querySelector('#civ-v-city-prev')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    switchCity(-1);
  });
  mount.querySelector('#civ-v-city-next')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    switchCity(1);
  });
  mount.querySelector('#civ-v-set-capital')?.addEventListener('click', () => {
    cfg.onSetCapital?.(city.id);
    rerender();
  });
  mount.querySelector('#civ-v-administrator')?.addEventListener('click', () => {
    const st = cfg.getCityAdministratorState?.(city.id);
    if (!st || isAdministratorPanelOpen()) return;
    // Przycisk „Administrator +/✓” otwiera mały panel wyboru (opis, bonusy, koszt, utrzymanie, Zatrudnij/Zwolnij).
    openAdministratorPanel({
      getModel: () => {
        const cur = cfg.getCityAdministratorState?.(city.id) ?? null;
        return cur ? cityAdministratorPanelModel(cur, city.name) : null;
      },
      onHire: () => cfg.onHireAdministrator?.(city.id) ?? false,
      onDismiss: () => cfg.onDismissAdministrator?.(city.id) ?? false,
      onClose: () => rerender(),
    });
  });
  const garrisonRow = mount.querySelector('#civ-v-garrison-row') as HTMLElement | null;
  if (garrisonRow) renderTopBarGarrison(garrisonRow, city);
  wireTopBarStatDetails(mount, city, view, map, data);
}

function renderCityIconLeftRail(mount: HTMLElement): void {
  mount.innerHTML = '';
  const scope = el('div', 'civ-cs civ-ux-panel-scope');
  mount.appendChild(scope);
  const iconMount = el('div', 'civ-v-icon-rail-mount');
  iconMount.id = 'cs-icon-rail-left';
  scope.appendChild(iconMount);
  renderCityIconRail(iconMount, CITY_PANEL_ICONS_LEFT, true, true);
}

function renderCityIconRightRail(mount: HTMLElement, city: City): void {
  mount.innerHTML = '';
  const scope = el('div', 'civ-cs civ-ux-panel-scope');
  mount.appendChild(scope);
  const iconMount = el('div', 'civ-v-icon-rail-mount');
  iconMount.id = 'cs-icon-rail-right';
  scope.appendChild(iconMount);
  // Decyzje 65B/66B: tytul zakladki 'handel' (tooltip ikony) odzwierciedla
  // Danina/Podatek tej cywilizacji -- CITY_PANEL_ICONS_RIGHT jest stalym
  // modulowym configiem, wiec podmieniamy title per-render zamiast trzymac
  // dynamiczny tekst w stalej.
  const daninaLbl = daninaLabelForCity(city);
  const items = CITY_PANEL_ICONS_RIGHT.map(item => item.id === 'handel'
    ? { ...item, title: `Podział ${daninaLabelGenitive(daninaLbl)} i zamożność — suwaki Skarb / Nauka / Zamożność` }
    : item);
  renderCityIconRail(iconMount, items, true, true);
}

/** Prawy panel (góra): nazwa miasta, ludność, pasek wzrostu. */
function renderCityHeaderCompact(mount: HTMLElement, city: City, view: CityView | null): void {
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const osobRazem = cityLudnoscAbsolutna(city.population, epoch);
  mount.innerHTML =
    `<div class="civ-v-city-name">${city.name}</div>` +
    `<div class="civ-v-city-pop">${formatObywateleLabel(city.population)} · ≈ ${formatManpowerCompact(osobRazem)} · epoka ${epoch}</div>`;
  if (!view) {
    mount.appendChild(el('div', 'muted', 'Brak danych ekonomii'));
    return;
  }
  const maxSafe = cfg.getMaxSafePoziomRacji?.(city.id) ?? WYZYWIENIE_MAX;
  const foodSplit = cityFoodSplit(view, maxSafe);
  const tick = cfg.getEmpireFoodTick?.(city.ownerId);
  const tickRow = tick?.perCityRows?.find(r => r.cityId === city.id);
  const fed = resolveCityFedForUi(city.id, foodSplit.total, tick);
  // P-WZROSTPROCENT-SUROWY-POZIOM: przycięte do maxSafe (spójne z Bilansem w innych kartach).
  // / EN: clamped to maxSafe (consistent with the Balance shown in other cards).
  const wzrostProcentUi = clampedGrowthBreakdown(view, maxSafe).total;
  const growthPctUi = effectiveGrowthPctForUi(wzrostProcentUi, fed);
  const gainSlots = growthGainPerTurnSlots(city.population, growthPctUi, fed, view.atPopCap);
  const turns = turnsUntilNextCitizen(view.wzrostUlamkowy, gainSlots);
  const etaTxt = view.atPopCap ? 'limit'
    : !fed ? 'brak wzrostu'
      : turns === 0 ? 'w tej turze'
        : turns != null ? `za ≈ ${turns} ${pluralTur(turns)}`
          : '—';
  const grow = el('div', 'civ-v-growth');
  grow.innerHTML =
    `<div class="civ-v-growth-lbl">WZROST · ${fed ? wzrostProcentUi : '—'}% ${loafIconHtml('civ-v-loaf-chip')}</div>` +
    `<div class="muted" style="font-size:0.68em;margin-top:0.12em">Wyżywienie ${formatWyzwienieLabel(view.poziomRacji)} · postęp ${fmtDecPl(view.wzrostUlamkowy)}/1 · ${etaTxt}</div>`;
  mount.appendChild(grow);
}

function buildHandelDetailCard(
  city: City,
  view: CityView | null,
  data: GameData | null,
): HTMLDivElement {
  const split = readPodzialHandlu(city, data);
  const params = data ? buildEconParams(data, cfg.difficulty ?? 'normal') : null;
  const built = cfg.getBuiltBuildingIds?.(city.id) ?? [];
  const maTargowisko = built.includes('targowisko');
  // Pytanie 71/C (Maciej 2026-07-25): Mennica stoi wyłącznie w stolicy (pytanie
  // 70/B) -> bramka Efektu 1 patrzy na CAŁE imperium, nie tylko to miasto.
  // maMennicaBudynek = budynek fizycznie istnieje (nie burzymy go po utracie
  // złota -- "budynek stoi, efekt śpi", ten sam wzorzec co
  // maMennicaBuiltEmpireWide w turn-economy.ts). Rozdzielone od maDostepDoZlota
  // (PYTANIE 83=B), zeby ponizej dalo sie rozroznic w tekscie DLACZEGO mnoznik
  // nie dziala: brak Mennicy vs brak Waluty vs Mennica usnieta bez zlota.
  const maMennicaBudynek = ownerHasMennica(city.ownerId);
  const maDostepDoZlota = cfg.getOwnerHasZlotoAccess?.(city.ownerId) ?? true;
  const maBiblioteka = cityHasBibliotekaLine(built);
  const techs = cfg.getUnlockedTechs?.(city.ownerId) ?? [];
  const walutaOdkryta = techs.includes('Waluta') || techs.includes('waluta');
  // Zadanie 1 (E1) + PYTANIE 83=B + R-WEB-MINT-CAPITAL-ONLY-Q1: Mennica dziala TYLKO gdy zbudowana
  // W AKTUALNEJ STOLICY ORAZ Waluta odkryta ORAZ cywilizacja MA TERAZ
  // dostep do zlota (turn-economy.ts ownersWithMennica && walutaOdkryta) --
  // identyczna bramka jak silnik, zeby panel nigdy nie pokazywal aktywnego
  // mnoznika, ktorego silnik juz nie liczy.
  const maMennica = maMennicaBudynek && maDostepDoZlota;
  const mennicaAktywna = maMennica && walutaOdkryta;
  // Mennica fizycznie stoi + Waluta odkryta, ale mnoznik SPI bo brak zlota TERAZ.
  const mennicaSpiZBrakuZlota = maMennicaBudynek && walutaOdkryta && !maDostepDoZlota;
  // R-WEB-CURRENCY-MULT-PER-CIV-Q1: ta sama wartosc per cywilizacja co w silniku (economy.ts).
  const mennicaMnoznikTxt = params
    ? `×${Number(mennicaMnoznikForCiv(cfg.getCivKey?.(city.ownerId), params).toFixed(2))}`
    : '×?';
  const est = estimateHandelChips(view, split);
  // Decyzje 65B/66B: etykieta widoczna dla gracza (Danina domyslnie, Podatek gdy
  // Waluta+Mennica W STOLICY -- scislejsze niz `mennicaAktywna` powyzej, ktore
  // opisuje REALNY mnoznik ekonomiczny (gdziekolwiek w imperium, patrz komentarz
  // przy `maMennica`) i NIE jest tu zmieniane.
  const daninaLbl = daninaLabelForCity(city);
  const daninaLblGen = daninaLabelGenitive(daninaLbl);
  const daninaLblAcc = daninaLabelAccusative(daninaLbl);
  // DYSPOZYCJA 85 (Maciej 2026-07-26) + T4 (runda 2, naprawa napisu po przebudowie
  // mnoznika): premia za trasy handlowe realnie DOLICZA SIE (addytywnie) do
  // handelBrutto w silniku (economy.ts, ctx.premiaHandluTrasHandlowych -- NIE
  // ruszane tutaj), TYLKO dla tras Z BUDYNKIEM (budynekOdblokowany===true). W UI
  // zostaje WYŁĄCZNIE ta jedna zbiorcza linia (bez listy szlaków, bez nazw
  // partnerów, bez dochodu ze szlaków — to przeniesione do panelu Handel,
  // empireDetailPanel.ts, zgodnie z zasadą rozdziału z dyspozycji).
  const aktywneTrasyCount = activeTradeRouteCountForCity(city);
  const premiaTrasHandlowych = computeTradeRouteBuildingBonusByCity(cfg.getTradeRoutes?.() ?? []).get(city.id) ?? 0;

  const card = el('div', 'detail-card');
  const head = el('div', 'dc-h');
  head.innerHTML = `<span>Podział ${daninaLblGen} — szczegóły</span>`;
  card.appendChild(head);

  const intro = el('div', 'dc-note');
  setNoteHtml(intro,
    `${daninaLbl} z pól okolicy to osobny strumień 💰. Najpierw odejmujemy stratę (korupcję), potem suwaki dzielą resztę między skarbiec, naukę i ${HANDEL_ZAMOZNOSC_LABEL.toLowerCase()}. Suma suwaków = 100%, kroki 10%.`,
  );
  card.appendChild(intro);

  const todo = el('div', 'dc-note');
  todo.style.cssText = 'font-style:normal;border-left:2px solid var(--gold);padding-left:0.45em;margin-top:0.35em;';
  todo.innerHTML =
    `<b class="gold">Korupcja:</b> dziś to stały procent <b>${HANDEL_KORUPCJA_PCT_PLACEHOLDER}%</b> ${daninaLblGen} brutto. ` +
    'W przyszłej aktualizacji ma zależeć też od odległości miasta od stolicy i liczby miast w imperium.';
  card.appendChild(todo);

  // PYTANIE 83=B: Mennica fizycznie stoi (nie burzymy jej), ale mnoznik SPI bez
  // aktualnego dostepu do zlota -- gracz musi wiedziec DLACZEGO i CO zrobic.
  if (mennicaSpiZBrakuZlota) {
    const mennicaWarn = el('div', 'dc-note');
    mennicaWarn.style.cssText = 'font-style:normal;border-left:2px solid #e08a8a;padding-left:0.45em;margin-top:0.35em;color:#f0c8c8;';
    mennicaWarn.textContent =
      'Mennica nieaktywna: brak Złota w magazynie państwa (Kopalnia złota lub zapas). ' +
      'Uzupełnij magazyn Złotem, żeby mnożnik znów zadziałał — budynek nie jest burzony, tylko czeka.';
    card.appendChild(mennicaWarn);
  }

  appendDetailSection(card, 'Korupcja');
  const g0 = appendDetailGrid(card);
  gridDetailRow(g0, `${daninaLbl} brutto (szac.)`, est.brutto ? `~${est.brutto}` : '—');
  gridDetailRow(g0, 'Strata korupcji', `−${est.korupcja} (${HANDEL_KORUPCJA_PCT_PLACEHOLDER}% brutto)`);
  gridDetailRow(g0, `${daninaLbl} netto`, est.netto ? `~${est.netto} → split suwaków` : '—');
  if (params) {
    gridDetailRow(g0, 'Planowane zmiany', `dystans×${params.korupcjaWspolczynnikDystansu} + miasta×${params.korupcjaWspolczynnikMiast}, cap ${Math.round(params.korupcjaCap * 100)}%`);
  }
  gridDetailRow(
    g0,
    'Premia za trasy handlowe',
    aktywneTrasyCount > 0
      ? `+${Math.round(premiaTrasHandlowych)} Handlu (${aktywneTrasyCount} z budynkiem) — już w brutto powyżej`
      : 'brak tras z budynkiem handlowym',
  );

  appendDetailSection(card, 'Aktualny podział');
  const g1 = appendDetailGrid(card);
  gridDetailRow(g1, 'Skarb', `${split.procentPieniadz}%${est.skarb ? ` · ~+${est.skarb} z ${daninaLblGen}` : ''}`);
  gridDetailRow(g1, 'Nauka', `${split.procentNauka}%${est.nauka ? ` · ~+${est.nauka} z ${daninaLblGen}` : ''}`);
  gridDetailRow(g1, HANDEL_ZAMOZNOSC_LABEL, `${split.procentLuksus}%${est.zam ? ` · ~+${est.zam} → pula` : ' → pula'}`);
  if (view) {
    gridDetailRow(g1, 'Uwaga', `* Pieniądz i Nauka zawierają też budynki (chipy = tylko udział z ${daninaLblGen} netto)`);
  }

  appendDetailFormula(card, `podatek brutto = Σ ${daninaLblGen} pól`
    + (aktywneTrasyCount > 0 ? ' + premia tras handlowych (z budynkiem)' : ''));
  if (maTargowisko) appendDetailFormula(card, 'Targowisko: premia procentowa zwiększa dochód ze szlaków; te wpływy trafiają do skarbca osobno, poza podatkiem miejskim.');
  appendDetailFormula(card, `strata korupcji = podatek brutto × ${HANDEL_KORUPCJA_PCT_PLACEHOLDER}% (dziś: stały %)`);
  appendDetailFormula(card, 'podatek netto = podatek brutto − strata korupcji' + (
    mennicaAktywna
      ? ` × Waluta+Mennica (${mennicaMnoznikTxt})`
      : mennicaSpiZBrakuZlota
        ? ' × ×1 (Mennica śpi — brak Złota w magazynie)'
        : ' × ×1 (brak Waluty lub Mennicy)'
  ));
  appendDetailFormula(card, 'nauka = floor(podatek netto × %Nauka) + budynki  ← już zawiera mnożnik Waluty+Mennicy powyżej');
  appendDetailFormula(card, 'skarb z podatku = floor(podatek netto × %Skarb)  ← już zawiera mnożnik Waluty+Mennicy powyżej');
  appendDetailFormula(card, `${HANDEL_ZAMOZNOSC_LABEL} = floor(podatek netto × %${HANDEL_ZAMOZNOSC_LABEL}) → pula zamożności  ← też już zawiera mnożnik`);

  appendDetailAlgo(card, `Algorytm podziału ${daninaLblGen} (cityYieldPerTurn)`, [
    `Zbierz ${daninaLblAcc} ze wszystkich obrabianych pól + centrum miasta.`,
    maTargowisko ? 'Targowisko zwiększa dochód ze szlaków; przychód ten trafia w całości do skarbca poza podatkiem miejskim.' : 'Bez Targowiska — szlaki nie otrzymują premii Targowiska.',
    aktywneTrasyCount > 0
      ? `Trasy handlowe z budynkiem: +${Math.round(premiaTrasHandlowych)} do podatku brutto (${aktywneTrasyCount} aktywnych — szczegóły szlaków i partnerów w panelu Handel, żeton paska zasobów).`
      : 'Bez aktywnych tras handlowych z budynkiem — brak premii do podatku brutto.',
    `Odejmij korupcję (dziś: stały ${HANDEL_KORUPCJA_PCT_PLACEHOLDER}% brutto; docelowo: dystans, miasta, cap) → podatek netto.`,
    `Jeśli bramka Mennica + Waluta + dostęp do Złota jest aktywna, po korupcji mnożnik ${mennicaMnoznikTxt} zwiększa lokalny podatek miejski przed podziałem suwakami; szlaki handlowe są rozliczane osobno i nie podlegają temu mnożnikowi.`,
    `Podziel podatek netto suwakami: Skarb / Nauka / ${HANDEL_ZAMOZNOSC_LABEL} (suma 100%).`,
    mennicaAktywna
      ? `Mennica + Waluta mnożą lokalny podatek ${daninaLbl} ${mennicaMnoznikTxt} przed podziałem suwakami; wpływy ze szlaków pozostają osobne.`
      : mennicaSpiZBrakuZlota
        ? `Mennica zbudowana i Waluta odkryta, ale mnożnik ŚPI: brak Złota w magazynie państwa — wraca sam po uzupełnieniu zapasu.`
        : maMennicaBudynek
          ? 'Mennica zbudowana, ale bez Waluty jeszcze nic nie mnoży (bramka: budynek + technologia, obie wymagane).'
          : ownerHasOrphanMennica(city.ownerId)
            ? 'Mennica stoi poza stolicą — jest nieaktywna; bonus liczy się tylko z Mennicy w stolicy.'
            : `Bez Mennicy — ${daninaLbl} netto bez mnożnika, niezależnie od tego czy Waluta jest odkryta.`,
    maBiblioteka ? `Biblioteka dodaje % bonusu do Nauki (łącznie z Nauką z ${daninaLblGen}).` : `Nauka = wyłącznie udział z ${daninaLblGen} + budynki.`,
    `${HANDEL_ZAMOZNOSC_LABEL} nie trafia do skarbca — idzie do puli zamożności miasta.`,
    'Wealth mnoży pieniądz z lokalnego podatku po podziale. Dochód ze szlaków trafia osobno do skarbca i omija Wealth.',
  ]);

  appendDetailAlgo(card, 'Suwak UI (adjustHandelSplit)', [
    'Zmieniasz jeden suwak — pozostałe dwa dostosowują się proporcjonalnie.',
    'Kroki co 10% (HANDEL_PCT_STEP). Suma zawsze 100%.',
    `Przesunięcie na ${HANDEL_ZAMOZNOSC_LABEL} = mniej 💰 teraz, wyższe W później (×Skarb rośnie z W).`,
    `Przesunięcie na Skarb = więcej 💰 teraz, wolniejszy W lub spadek W przy zbyt niskim udziale ${HANDEL_ZAMOZNOSC_LABEL}.`,
  ]);

  appendDetailSection(card, 'Kontekst kolumny');
  const note = el('div', 'dc-note');
  note.style.fontStyle = 'normal';
  note.textContent =
    `${daninaLbl}, zamożność, racje/wzrost i porządek — ustawienia w tej kolumnie wpływają na każdą turę. ` +
    `Podział ${daninaLblGen} jest per miasto; racje żywności — per miasto (batony 1/2/3).`;
  card.appendChild(note);
  return card;
}

function renderHandelSlidersPanel(mount: HTMLElement, city: City, view: CityView | null, data: GameData | null): void {
  mount.innerHTML = '';
  const daninaLbl = daninaLabelForCity(city);
  appendSectionTitleWithDetails(mount, `<span>Podział ${daninaLabelGenitive(daninaLbl)}</span>`, () => buildHandelDetailCard(city, view, data));
  const split = readPodzialHandlu(city, data);
  const est = estimateHandelChips(view, split);
  if (view) {
    appendTabIndicators(mount, [
      {
        icon: cityPanelChipIcon('cp-trade', 14),
        label: daninaLbl,
        value: `${est.netto}`,
        cls: 'gold',
        title: `Brutto ~${est.brutto} · korupcja −${est.korupcja}`,
      },
      { icon: cityPanelChipIcon('res-treasury', 14), label: 'Pieniądz', value: `${signed(view.pieniadz)}`, cls: resourceTextClass('skarbiec') },
      { icon: cityPanelChipIcon('res-science', 14), label: 'Nauka', value: `${signed(view.nauka)}`, cls: resourceTextClass('nauka') },
      {
        icon: cityPanelChipIcon('res-culture', 14),
        label: 'Kultura',
        value: `${signed(view.kultura)}`,
        cls: resourceTextClass('kultura'),
      },
    ]);
  }
  appendPodzialHandlu(mount, city, view, data, { skipSubhd: true });
}

/**
 * DYSPOZYCJA 85 (Maciej 2026-07-26) + T4 (runda 2): panel miasta NIE pokazuje już
 * listy szlaków/partnerów/dochodu z tras (to poszło do panelu Handel — imperium,
 * empireDetailPanel.ts). Tu zostaje WYŁĄCZNIE liczba tras tego miasta Z BUDYNKIEM
 * (budynekOdblokowany===true) — potrzebna do JEDNEJ linii "premia za trasy
 * handlowe: +X Handlu" w rozbiciu Podatku/Daniny (ta premia realnie dolicza się
 * do handelBrutto w silniku, patrz economy.ts ctx.premiaHandluTrasHandlowych —
 * silnik NIE jest tu ruszany, tylko odczytany ten sam fakt co silnik już liczy).
 * Trasa BEZ budynku nie liczy się tutaj (dokładnie jak w silniku, T4 kryterium 2).
 */
function activeTradeRouteCountForCity(city: City): number {
  const all = cfg.getTradeRoutes?.() ?? [];
  let n = 0;
  for (const route of all) {
    if (route.status !== 'polaczony') continue;
    if (!route.budynekOdblokowany) continue;
    if (route.fromCityId === city.id || route.toCityId === city.id) n++;
  }
  return n;
}

function renderCivMapChrome(mount: HTMLElement, city: City, onClose?: () => void): void {
  mount.innerHTML =
    `<div class="civ-v-map-bottom-stack">` +
    `<div class="civ-v-exit-bottom-row">` +
    `<button type="button" class="civ-v-exit-map-btn" id="civ-v-map-close" title="Wróć na mapę świata (Esc)">` +
    `<span class="civ-v-exit-ic">${cityPanelBrandIcon('menu-exit', 24)}</span>` +
    `<span>Wróć na mapę</span>` +
    `</button>` +
    `<span class="civ-v-exit-foot-hint">Esc — szybkie wyjście</span>` +
    `</div>` +
    `<div id="cs-okolica-center" class="civ-v-okolica-center">` +
    `<div id="cs-okhead-ux" class="ptitle civ-v-okolica-head"></div>` +
    `<div id="cs-oktoolbar-ux" class="okolica-toolbar okolica-toolbar-map"></div>` +
    `<div id="cs-okmode" class="okolica-mode-hint civ-v-okmode-map"></div>` +
    `</div>` +
    `</div>` +
    `<div id="cs-okolica-aux" hidden aria-hidden="true">` +
    `<div id="cs-oksurowce" class="okolica-surowce-host"></div>` +
    `<div id="cs-okolica" class="okolica-grid-host"></div>` +
    `<div id="cs-okstats" class="okstats is-collapsed"></div>` +
    `<div id="cs-okhint" class="okhint is-collapsed"></div>` +
    `</div>`;
  mount.querySelector('#civ-v-map-close')?.addEventListener('click', () => closeCityView(onClose));
}

function appendOkolicaToolbarProfiles(
  wrap: HTMLElement,
  city: City,
  focus: OkolicaFocus,
  tryb: OkolicaTryb,
): void {
  const profiles: { id: OkolicaFocus; title: string }[] = [
    { id: 'zywnosc', title: 'Żywność' },
    { id: 'produkcja', title: 'Produkcja' },
    { id: 'podatki', title: 'Podatki' },
    { id: 'zrownowazone', title: 'Zrównoważone' },
  ];
  for (const p of profiles) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = tryb !== 'reczny' && p.id === focus ? 'on' : '';
    setOkolicaProfileButtonContent(b, OKOLICA_FOCUS_BRAND[p.id], OKOLICA_FOCUS_SHORT[p.id]);
    b.title = p.title;
    b.disabled = !cfg.onOkolicaFocusChange;
    b.addEventListener('click', () => { cfg.onOkolicaFocusChange?.(city.id, p.id); rerender(); });
    wrap.appendChild(b);
  }
  if (cfg.onOkolicaEnterManual) {
    const recBtn = document.createElement('button');
    recBtn.type = 'button';
    recBtn.className = 'reczny' + (tryb === 'reczny' ? ' on' : '');
    setOkolicaProfileButtonContent(recBtn, 'chip-manpower', 'Ręczny');
    recBtn.title = 'Ręczne przypisywanie pól na mapie';
    recBtn.addEventListener('click', () => { cfg.onOkolicaEnterManual?.(city.id); rerender(); });
    wrap.appendChild(recBtn);
  }
  if (tryb === 'reczny' && cfg.onOkolicaRestoreAuto) {
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'okolica-restore-btn';
    reset.textContent = '↩';
    reset.title = 'Przywróć auto';
    reset.addEventListener('click', () => { cfg.onOkolicaRestoreAuto?.(city.id); rerender(); });
    wrap.appendChild(reset);
  }
}

function appendBudowaToolbarProfiles(
  wrap: HTMLElement,
  city: City,
  priorytetTypow: BudowaFocus[],
  tryb: BudowaTryb,
  lista: string[],
): void {
  const profiles = BUDOWA_TYP_FOCUS;
  const active = tryb === 'priorytet' ? priorytetTypow : [];
  for (const id of profiles) {
    const idx = active.indexOf(id);
    const inList = idx >= 0;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = tryb === 'priorytet' && inList ? 'on' : '';
    setOkolicaProfileButtonIconOnly(b, BUDOWA_FOCUS_BRAND[id]);
    const prioLabel = inList ? `${idx + 1}. ` : '';
    b.title = `${prioLabel}${BUDOWA_FOCUS_TITLE[id]}${inList ? ` (priorytet ${idx + 1})` : ''}`;
    b.disabled = !cfg.onBudowaPriorytetChange;
    if (inList && tryb === 'priorytet') {
      const badge = document.createElement('span');
      badge.className = 'budowa-prio-badge';
      badge.textContent = String(idx + 1);
      badge.style.cssText =
        'position:absolute;top:-0.15em;right:-0.15em;font-size:0.62em;font-weight:700;' +
        'background:var(--gold);color:#1a1208;border-radius:50%;min-width:1.1em;height:1.1em;' +
        'line-height:1.1em;text-align:center;pointer-events:none;';
      b.style.position = 'relative';
      b.appendChild(badge);
    }
    if (tryb === 'lista') {
      b.title = `Wyjdź z Listy → Priorytet: ${BUDOWA_FOCUS_TITLE[id]}`;
    }
    b.addEventListener('click', () => {
      if (!cfg.onBudowaPriorytetChange) return;
      let next: BudowaFocus[];
      let nextTryb: BudowaTryb;
      if (tryb === 'lista') {
        // Wyjście z Listy — bez duplikowania typów w priorytecie.
        nextTryb = 'priorytet';
        next = priorytetTypow.includes(id) ? [...priorytetTypow] : [...priorytetTypow, id];
        if (next.length === 0) next = [id];
      } else if (tryb === 'zrownowazone') {
        // Wyjście ze zrównoważonego: start od klikniętego typu (nie włączaj całej zapisanej piątki).
        nextTryb = 'priorytet';
        next = [id];
      } else if (tryb === 'reczny') {
        nextTryb = 'priorytet';
        next = priorytetTypow.includes(id) ? [...priorytetTypow] : [...priorytetTypow, id];
        if (next.length === 0) next = [id];
      } else if (inList) {
        nextTryb = 'priorytet';
        next = priorytetTypow.filter(f => f !== id);
        if (next.length === 0) next = [id];
      } else {
        nextTryb = 'priorytet';
        next = [...priorytetTypow, id];
      }
      cfg.onBudowaPriorytetChange?.(city.id, sanitizeBudowaPriorytetTypow(next), nextTryb);
      rerender();
    });
    wrap.appendChild(b);
  }
  if (cfg.onBudowaPriorytetChange) {
    const zrownBtn = document.createElement('button');
    zrownBtn.type = 'button';
    zrownBtn.className = tryb === 'zrownowazone' ? 'on' : '';
    setOkolicaProfileButtonIconOnly(zrownBtn, BUDOWA_FOCUS_BRAND.zrownowazone);
    zrownBtn.title = tryb === 'zrownowazone'
      ? 'Auto zrównoważone (wszystkie kategorie)'
      : BUDOWA_FOCUS_TITLE.zrownowazone;
    zrownBtn.addEventListener('click', () => {
      cfg.onBudowaPriorytetChange?.(
        city.id,
        sanitizeBudowaPriorytetTypow(priorytetTypow),
        'zrownowazone',
      );
      rerender();
    });
    wrap.appendChild(zrownBtn);
  }
  if (cfg.onBudowaListaChange) {
    const listaBtn = document.createElement('button');
    listaBtn.type = 'button';
    listaBtn.className = tryb === 'lista' ? 'on' : '';
    listaBtn.textContent = 'Lista';
    listaBtn.title = tryb === 'lista'
      ? 'Wyjdź z Listy (wróć do Priorytetu) — albo kliknij Ręczny / ikonę typu'
      : 'Lista nazwana — buduj wg kolejności';
    listaBtn.style.cssText = 'font-size:0.68em;padding:0.15em 0.45em;min-width:auto;';
    listaBtn.addEventListener('click', () => {
      if (tryb === 'lista') {
        // Ponowne kliknięcie „Lista” zamyka edytor → Priorytet.
        const next = sanitizeBudowaPriorytetTypow(priorytetTypow);
        cfg.onBudowaPriorytetChange?.(city.id, next, 'priorytet');
      } else {
        cfg.onBudowaListaChange?.(city.id, [...lista], 'lista');
      }
      rerender();
    });
    wrap.appendChild(listaBtn);
  }
  if (cfg.onBudowaEnterManual) {
    const recBtn = document.createElement('button');
    recBtn.type = 'button';
    recBtn.className = 'reczny' + (tryb === 'reczny' ? ' on' : '');
    setOkolicaProfileButtonIconOnly(recBtn, 'chip-manpower');
    recBtn.title = tryb === 'lista'
      ? 'Wyjdź z Listy → Ręczny (własna kolejka budynków)'
      : 'Ręczny — własny wybór budynków w kolejce';
    recBtn.addEventListener('click', () => { cfg.onBudowaEnterManual?.(city.id); rerender(); });
    wrap.appendChild(recBtn);
  }
}

function appendBudowaListaBar(
  parent: HTMLElement,
  city: City,
  lista: string[],
  biblioteka?: BudowaListaBiblioteka,
): void {
  const data = gameData();
  const bar = el('div', 'budowa-lista-bar');
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const buildingName = (id: string): string => {
    const def = data?.buildings.find(b => b.id === id);
    return def?.nazwa ?? humanizeId(id);
  };

  // Jawne wyjście z edytora Listy (Maciej 2026-08-04) — profil typów / Ręczny też działają.
  const head = el('div');
  head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:0.4em;margin-bottom:0.12em;';
  const headLbl = el('span', 'muted');
  headLbl.style.fontSize = '0.72em';
  headLbl.textContent = 'Edycja listy budowy';
  head.appendChild(headLbl);
  if (cfg.onBudowaPriorytetChange || cfg.onBudowaEnterManual) {
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Zamknij listę';
    closeBtn.title = 'Wyjdź z Listy — wróć do Priorytetu typów (albo Ręczny obok)';
    closeBtn.style.cssText = 'font-size:0.68em;padding:0.12em 0.4em;cursor:pointer;';
    closeBtn.addEventListener('click', () => {
      if (cfg.onBudowaPriorytetChange) {
        const prio = sanitizeBudowaPriorytetTypow(
          city.budowaPriorytetTypow?.length
            ? city.budowaPriorytetTypow
            : DEFAULT_BUDOWA_PRIORYTET_TYPOW,
        );
        cfg.onBudowaPriorytetChange(city.id, prio, 'priorytet');
      } else {
        cfg.onBudowaEnterManual?.(city.id);
      }
      rerender();
    });
    head.appendChild(closeBtn);
  }
  bar.appendChild(head);

  if (lista.length === 0) {
    bar.appendChild(el('div', 'muted', 'Lista pusta — dodaj budynki (+)'));
  } else {
    for (let i = 0; i < lista.length; i++) {
      const id = lista[i];
      if (!id) continue;
      const def = data?.buildings.find(b => b.id === id);
      const bEpoch = def?.epokaWejscia ?? 1;
      const epochLocked = bEpoch > epoch;
      const row = el('div', 'budowa-lista-row');
      if (epochLocked) row.style.opacity = '0.55';
      const name = el('span', 'budowa-lista-name');
      name.textContent = `${i + 1}. ${buildingName(id)}${epochLocked ? ' 🔒' : ''}`;
      row.appendChild(name);
      if (cfg.onBudowaListaChange) {
        const up = document.createElement('button');
        up.type = 'button';
        up.textContent = '↑';
        up.title = 'Wyżej';
        up.disabled = i === 0;
        up.addEventListener('click', () => {
          const next = [...lista];
          const a = next[i - 1];
          const b = next[i];
          if (!a || !b) return;
          next[i - 1] = b;
          next[i] = a;
          cfg.onBudowaListaChange?.(city.id, next, 'lista');
          rerender();
        });
        row.appendChild(up);
        const down = document.createElement('button');
        down.type = 'button';
        down.textContent = '↓';
        down.title = 'Niżej';
        down.disabled = i === lista.length - 1;
        down.addEventListener('click', () => {
          const next = [...lista];
          const a = next[i];
          const b = next[i + 1];
          if (!a || !b) return;
          next[i] = b;
          next[i + 1] = a;
          cfg.onBudowaListaChange?.(city.id, next, 'lista');
          rerender();
        });
        row.appendChild(down);
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.textContent = '✕';
        rm.title = 'Usuń z listy';
        rm.addEventListener('click', () => {
          const next = lista.filter((_, j) => j !== i);
          cfg.onBudowaListaChange?.(city.id, next, 'lista');
          rerender();
        });
        row.appendChild(rm);
      }
      bar.appendChild(row);
    }
  }

  const addRow = el('div');
  addRow.style.cssText = 'display:flex;gap:0.3em;align-items:center;margin-top:0.12em;flex-wrap:wrap;';
  if (cfg.onBudowaListaChange && data) {
    const sel = document.createElement('select');
    sel.style.cssText = 'font-size:0.68em;max-width:9em;';
    const ph = document.createElement('option');
    ph.value = '';
    ph.textContent = '+ dodaj…';
    sel.appendChild(ph);
    const techs = cfg.getUnlockedTechs?.(city.ownerId) ?? [];
    const prodCtx = productionCtxForCity(city);
    const buildableIds = new Set(
      buildableProduction(city, data, techs, prodCtx).map(it => it.id),
    );
    const allBuildings = [...data.buildings].sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl'));
    for (const b of allBuildings) {
      if (lista.includes(b.id)) continue;
      const epochLocked = (b.epokaWejscia ?? 1) > epoch;
      const opt = document.createElement('option');
      opt.value = b.id;
      opt.textContent = b.nazwa;
      if (epochLocked) {
        opt.style.color = '#888';
        opt.textContent += ' 🔒';
      } else if (!buildableIds.has(b.id)) {
        opt.style.color = '#888';
        opt.textContent += ' (zabl.)';
      }
      sel.appendChild(opt);
    }
    sel.addEventListener('change', () => {
      const id = sel.value;
      if (!id || lista.includes(id)) return;
      cfg.onBudowaListaChange?.(city.id, dedupeBudowaLista([...lista, id]), 'lista');
      sel.value = '';
      rerender();
    });
    addRow.appendChild(sel);
  }
  bar.appendChild(addRow);

  if (
    cfg.onBudowaListaCreateTemplate
    || cfg.onBudowaListaLoadTemplate
    || cfg.onBudowaListaRenameTemplate
    || cfg.onBudowaListaDeleteTemplate
    || cfg.onBudowaListaLoadAllCities
  ) {
    const tplBar = el('div', 'budowa-lista-slots');
    tplBar.style.cssText = 'display:flex;flex-direction:column;gap:0.2em;margin-top:0.2em;';

    if (cfg.onBudowaListaCreateTemplate && lista.length > 0) {
      const createBtn = document.createElement('button');
      createBtn.type = 'button';
      createBtn.textContent = 'Stwórz listę';
      createBtn.title = 'Zapisz bieżącą listę budynków jako nowy szablon';
      createBtn.addEventListener('click', () => {
        const defaultName = defaultBudowaListaNazwa(biblioteka ?? []);
        const nazwa = window.prompt('Nazwa listy:', defaultName)?.trim();
        if (!nazwa) return;
        cfg.onBudowaListaCreateTemplate?.(city.id, nazwa);
        rerender();
      });
      tplBar.appendChild(createBtn);
    }

    for (const tpl of biblioteka ?? []) {
      const row = el('div');
      row.style.cssText = 'display:flex;gap:0.25em;align-items:center;flex-wrap:wrap;';
      const label = el('span');
      label.textContent = tpl.nazwa;
      label.style.cssText = 'font-size:0.68em;min-width:4em;';
      row.appendChild(label);
      if (cfg.onBudowaListaLoadTemplate) {
        const loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.textContent = 'Wgraj';
        loadBtn.title = `Wgraj „${tpl.nazwa}” (${tpl.budynki.length} pozycji)`;
        loadBtn.addEventListener('click', () => {
          cfg.onBudowaListaLoadTemplate?.(city.id, tpl.id);
          rerender();
        });
        row.appendChild(loadBtn);
      }
      if (cfg.onBudowaListaRenameTemplate) {
        const renameBtn = document.createElement('button');
        renameBtn.type = 'button';
        renameBtn.textContent = 'Zmień nazwę';
        renameBtn.title = `Zmień nazwę „${tpl.nazwa}”`;
        renameBtn.addEventListener('click', () => {
          const nazwa = window.prompt('Nowa nazwa listy:', tpl.nazwa)?.trim();
          if (!nazwa || nazwa === tpl.nazwa) return;
          cfg.onBudowaListaRenameTemplate?.(tpl.id, nazwa);
          rerender();
        });
        row.appendChild(renameBtn);
      }
      if (cfg.onBudowaListaDeleteTemplate) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.textContent = 'Usuń';
        delBtn.title = `Usuń szablon „${tpl.nazwa}”`;
        delBtn.addEventListener('click', () => {
          if (!window.confirm(`Usunąć listę „${tpl.nazwa}”?`)) return;
          cfg.onBudowaListaDeleteTemplate?.(tpl.id);
          rerender();
        });
        row.appendChild(delBtn);
      }
      tplBar.appendChild(row);
    }

    if (cfg.onBudowaListaLoadAllCities && lista.length > 0) {
      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.textContent = 'Wgraj do wszystkich miast';
      allBtn.title = 'Nadpisze Listę i tryb Lista we wszystkich twoich miastach';
      allBtn.addEventListener('click', () => {
        cfg.onBudowaListaLoadAllCities?.(city.id, [...lista]);
        rerender();
      });
      tplBar.appendChild(allBtn);
    }

    if (tplBar.childNodes.length > 0) {
      bar.appendChild(tplBar);
    }
  }
  parent.appendChild(bar);
}

function renderTopStatsBar(mount: HTMLElement, city: City, view: CityView | null): void {
  const epoch = cfg.getEpoch?.(city.ownerId) ?? 1;
  const skarb = cfg.getTreasury?.(city.ownerId);
  const orderSt = cfg.getOrderState?.(city.id);
  const por = orderSt?.porPct;
  const cell = (iconId: string, label: string, val: string, cls = '') =>
    `<td class="civ-ux-td"><span class="civ-ux-tl">${cityPanelChipIconWrap(iconId, 14)}<span>${label}</span></span><span class="civ-ux-tv ${cls}">${val}</span></td>`;

  const rows = view
    ? [
        cell('res-population', 'Ludność', String(city.population)),
        cell('cp-order', 'Epoka', String(epoch)),
        cell('field-food', 'Żywność', signed(view.zywnoscNetto), view.zywnoscNetto >= 0 ? 'green' : 'red'),
        cell('res-work', 'Praca', signed(view.praca), resourceTextClass('praca')),
        cell('res-treasury', 'Pieniądz', signed(view.pieniadz), resourceTextClass('skarbiec')),
        cell('res-science', 'Nauka', signed(view.nauka), resourceTextClass('nauka')),
        cell('res-culture', 'Kultura', signed(view.kultura), resourceTextClass('kultura')),
        por != null ? cell('cp-order', 'Porządek', `${por.toFixed(0)}%`, por >= 60 ? 'green' : por >= 30 ? 'gold' : 'red') : '',
        skarb != null ? cell('res-treasury', 'Skarb', String(skarb), resourceTextClass('skarbiec')) : '',
      ].join('')
    : cell('cp-order', '—', 'Brak danych', 'muted');

  mount.innerHTML =
    `<div class="civ-ux-top-bar">` +
    `<span class="civ-ux-top-city">${cityPanelChipIconWrap('chip-star', 14)} ${cityPanelTitle(city)}</span>` +
    `<table class="civ-ux-top-table"><tr>${rows}</tr></table>` +
    `<button type="button" class="civ-ux-top-close" id="civ-ux-close" title="Zamknij (Esc)">✕</button>` +
    `</div>`;
}

function appendPanel(parent: HTMLElement, id?: string): HTMLElement {
  const p = el('div', 'panel panel-tight');
  if (id) p.id = id;
  parent.appendChild(p);
  return p;
}

function resolveDetailSideHint(mount: HTMLElement): 'left' | 'right' | 'auto' {
  if (mount.closest('.civ-ux-left')) return 'left';
  if (mount.closest('.civ-ux-right')) return 'right';
  return 'auto';
}

function appendSectionTitleWithDetails(
  mount: HTMLElement,
  titleHtml: string,
  buildDetail: () => HTMLElement,
): void {
  const head = el('div', 'ptitle');
  const left = el('span', '');
  left.innerHTML = titleHtml;
  head.appendChild(left);
  const infoLink = el('button', 'okolica-info-link civ-w4-panel-detail gold');
  infoLink.type = 'button';
  infoLink.textContent = 'i szczegóły';
  infoLink.setAttribute('aria-label', 'Pokaż szczegóły sekcji');
  head.appendChild(infoLink);
  mount.appendChild(head);
  attachInteractiveDetail(infoLink, buildDetail, {
    delayMs: 220,
    sideHint: resolveDetailSideHint(mount),
  });
}

/** Zakładki panelu miasta — produkcja (lewy rail + lewy panel) vs parametry (prawy rail + prawy panel). */
type CityPanelIconTab =
  | 'budowa'
  | 'rekrutacja'
  | 'spichlerz'
  | 'handel'
  | 'praca'
  | 'porzadek'
  | 'zdrowie'
  | 'kultura'
  | 'religia';

type CityPanelProductionTab = 'budowa' | 'rekrutacja';
type CityPanelCityParamTab = Exclude<CityPanelIconTab, CityPanelProductionTab>;

const CITY_PANEL_ICONS_LEFT: { id: CityPanelProductionTab; iconId: string; title: string }[] = [
  { id: 'budowa', iconId: 'cp-buildings', title: 'Budowa — dostępne i w mieście' },
  { id: 'rekrutacja', iconId: 'cp-recruit', title: 'Jednostki do rekrutacji' },
];

const CITY_PANEL_ICONS_RIGHT: { id: CityPanelCityParamTab; iconId: string; title: string }[] = [
  { id: 'spichlerz', iconId: 'cp-granary', title: 'Wyżywienie i wzrost — suwak 0–6' },
  // Tytuł poniżej to fallback modułowej stałej — DYSPOZYCJA 85 (Maciej 2026-07-26):
  // realny tooltip gracza podmienia renderCityIconRightRail() na "Podział daniny/podatku"
  // (daninaLabelGenitive), więc ten string nigdy nie trafia na ekran. Celowo bez słowa
  // "handel" mimo to — Handel jest WYŁĄCZNIE zakładką imperium, nie miasta.
  { id: 'handel', iconId: 'cp-trade', title: 'Podział daniny/podatku i zamożność — suwaki Skarb / Nauka / Zamożność' },
  { id: 'praca', iconId: 'cp-labor', title: 'Podział pracy — budynki i pula imperium' },
  { id: 'porzadek', iconId: 'cp-order', title: 'Społeczeństwo i porządek' },
  { id: 'zdrowie', iconId: 'cp-health', title: 'Zdrowie miasta' },
  { id: 'kultura', iconId: 'cp-culture', title: 'Kultura — granice i progi' },
  { id: 'religia', iconId: 'cp-religion', title: 'Religia — wiara i szerzenie' },
];

function isProductionPanelTab(tab: CityPanelIconTab): tab is CityPanelProductionTab {
  return tab === 'budowa' || tab === 'rekrutacja';
}

const CADUCEUS_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<line x1="12" y1="9.2" x2="12" y2="21.5"/>' +
  '<circle cx="12" cy="7.4" r="1.35" fill="currentColor" stroke="none"/>' +
  '<path d="M12 8.6 C8.2 6.2 5.2 7.1 4 9.2"/>' +
  '<path d="M12 8.6 C15.8 6.2 18.8 7.1 20 9.2"/>' +
  '<path d="M9.6 10.8 C7.2 13.2 7.8 16.8 12 19.2"/>' +
  '<path d="M14.4 10.8 C16.8 13.2 16.2 16.8 12 19.2"/>' +
  '</svg>';

function cityRailIconHtml(iconId: string): string {
  const svg = brandIconSvg(iconId, 24);
  if (!svg) return '';
  return svg.replace('<svg ', '<svg class="civ-cp-rail-ic" ');
}

let activeCityPanelTab: CityPanelIconTab = 'budowa';

function renderOkolicaPanel(mount: HTMLElement, city: City, map: GameMap): void {
  mount.innerHTML =
    `<div id="cs-okmode" class="okolica-mode-hint"></div>` +
    `<div id="cs-oksurowce" class="okolica-surowce-host"></div>` +
    `<div id="cs-okolica" class="okolica-grid-host"></div>` +
    `<div id="cs-okstats" class="okstats is-collapsed"></div>` +
    `<div id="cs-okhint" class="okhint is-collapsed"></div>`;
  renderOkolica(mount, city, map);
}

function renderCityIconRail(
  mount: HTMLElement,
  items: ReadonlyArray<{ id: CityPanelIconTab; iconId: string; title: string }>,
  vertical = false,
  w3Medallions = false,
): void {
  mount.innerHTML = '';
  const railCls = vertical
    ? (w3Medallions ? 'civ-v-icon-rail civ-v-icon-rail-vert civ-v-icon-rail-w3' : 'civ-v-icon-rail civ-v-icon-rail-vert')
    : 'civ-v-icon-rail';
  const rail = el('div', railCls);
  const iconPx = vertical && !w3Medallions ? Math.round(scalePx * CITY_PANEL_ICON_RAIL_VERT_EM) : 0;
  for (const item of items) {
    const btn = el('button', `civ-v-icon-btn${activeCityPanelTab === item.id ? ' on' : ''}`);
    btn.type = 'button';
    btn.title = item.title;
    btn.setAttribute('aria-label', item.title);
    btn.setAttribute('aria-pressed', activeCityPanelTab === item.id ? 'true' : 'false');
    const glyph = el('span', 'civ-v-icon-glyph');
    glyph.innerHTML = cityRailIconHtml(item.iconId);
    if (w3Medallions) {
      glyph.style.width = '26px';
      glyph.style.height = '26px';
      glyph.style.fontSize = '';
    } else if (vertical) {
      glyph.style.width = '24px';
      glyph.style.height = '24px';
      glyph.style.fontSize = '';
    } else if (iconPx > 0) {
      glyph.style.fontSize = iconPx + 'px';
      glyph.style.width = iconPx + 'px';
      glyph.style.height = iconPx + 'px';
    }
    btn.appendChild(glyph);
    btn.addEventListener('click', () => {
      if (activeCityPanelTab !== item.id) {
        clearGarrisonPanel();
        activeCityPanelTab = item.id;
        rerender();
      }
    });
    rail.appendChild(btn);
  }
  mount.appendChild(rail);
}

function withW4TabCard(
  parent: HTMLElement,
  id: string | undefined,
  city: City,
  render: (body: HTMLElement) => void,
  opts?: { scrollable?: boolean },
): void {
  const cardCls = opts?.scrollable ? 'civ-w4-tab-card civ-w4-tab-card--scroll' : 'civ-w4-tab-card';
  const card = el('div', cardCls);
  if (id) card.id = id;
  const bodyCls = opts?.scrollable ? 'civ-w4-tab-body civ-w4-tab-body--scroll' : 'civ-w4-tab-body';
  const body = el('div', bodyCls);
  card.appendChild(body);
  parent.appendChild(card);
  render(body);
}

function renderLeftPanelTab(
  mount: HTMLElement,
  tab: CityPanelProductionTab,
  city: City,
  map: GameMap,
  view: CityView | null,
  data: GameData | null,
): void {
  mount.classList.toggle('civ-v-left-main-split', tab === 'budowa' || tab === 'rekrutacja');
  mount.innerHTML = '';
  switch (tab) {
    case 'budowa':
      renderBuildSplitPanel(mount, city, data, view);
      break;
    case 'rekrutacja':
      withW4TabCard(mount, 'cs-units', city, body => {
        body.classList.add('civ-v-recruit-body');
        renderPurchasableUnits(body, city, data, {
          w4: true,
          // Ten sam flex-fill co lista budynków; nagłówek i pasek zasobów zostają stałe,
          // a lista jest jedynym przewijanym obszarem.
          scrollFill: true,
        });
      }, { scrollable: true });
      break;
    default:
      mount.appendChild(el('div', 'muted', '—'));
  }
}

function renderRightPanelTab(
  mount: HTMLElement,
  tab: CityPanelCityParamTab,
  city: City,
  map: GameMap,
  view: CityView | null,
  data: GameData | null,
): void {
  mount.classList.remove('civ-v-right-main-split');
  mount.innerHTML = '';
  switch (tab) {
    case 'spichlerz':
      withW4TabCard(mount, 'cs-magazyn', city, body => renderMagazyn(body, city, view));
      break;
    case 'handel':
      withW4TabCard(mount, undefined, city, body => {
        const slidersHost = el('div', 'civ-handel-sliders-host');
        const wealthHost = el('div', 'civ-handel-wealth-host');
        body.appendChild(slidersHost);
        body.appendChild(wealthHost);
        renderHandelSlidersPanel(slidersHost, city, view, data);
        renderWealth(wealthHost, city, data, view);
      }, { scrollable: true });
      break;
    case 'praca':
      withW4TabCard(mount, 'cs-praca', city, body => {
        if (cfg.onPodzialPracyChange) {
          renderPodzialPracy(body, city, view, data);
        } else {
          body.appendChild(el('div', 'muted', 'Podział pracy niedostępny (brak hooka silnika).'));
        }
      });
      break;
    case 'porzadek':
      if (data) {
        withW4TabCard(mount, 'cs-spoleczenstwo', city, body => renderSpoleczenstwo(body, city, data));
      } else mount.appendChild(el('div', 'muted', 'Brak danych społeczeństwa'));
      break;
    case 'zdrowie':
      if (data) {
        withW4TabCard(mount, 'cs-zdrowie', city, body => renderZdrowie(body, city, map, data));
      } else mount.appendChild(el('div', 'muted', 'Brak danych zdrowia'));
      break;
    case 'kultura':
      withW4TabCard(mount, 'cs-kultura', city, body => renderKultura(body, city, view));
      break;
    case 'religia':
      withW4TabCard(mount, 'cs-religia', city, body => renderReligia(body, city, view));
      break;
    default:
      mount.appendChild(el('div', 'muted', '—'));
  }
}

/**
 * Rysuje sekcje panelu miasta w zewnętrznych mountach (prototyp Civ V: lewo=produkcja, prawo=społeczeństwo).
 * Wywołuj `refresh` po każdej zmianie stanu; suwaki wewnątrz sekcji wołają rerender() → refresh.
 */
export function paintCityPanelSections(
  mounts: CityPanelUxMounts,
  city: City,
  map: GameMap,
  refresh: () => void,
  onClose?: () => void,
): void {
  if (pinnedGarrisonCityId !== null && pinnedGarrisonCityId !== city.id) {
    clearGarrisonPanel();
  }
  uxSectionRefresh = refresh;
  activeCity = city;
  activeMap = map;
  if (onClose) activeOnClose = onClose;
  ensureStyles();

  setHoverDetailDocks(
    mounts.leftDetailDock || mounts.detailDock
      ? { left: mounts.leftDetailDock ?? null, right: mounts.detailDock ?? null }
      : null,
  );

  mounts.top.style.fontSize = scalePx + 'px';
  mounts.left.style.fontSize = scalePx + 'px';
  if (mounts.leftIconRail) mounts.leftIconRail.style.fontSize = scalePx + 'px';
  if (mounts.rightIconRail) mounts.rightIconRail.style.fontSize = scalePx + 'px';
  if (mounts.leftDetailDock) mounts.leftDetailDock.style.fontSize = scalePx + 'px';
  if (mounts.detailDock) mounts.detailDock.style.fontSize = scalePx + 'px';
  mounts.right.style.fontSize = scalePx + 'px';

  const data = gameData();
  const view = data ? computeView(city, map, data) : null;

  mounts.top.innerHTML = '';
  const topScope = el('div', 'civ-cs civ-ux-panel-scope');
  mounts.top.appendChild(topScope);
  renderCivResourceTopBar(topScope, city, view, map, data, onClose);

  if (mounts.leftIconRail) {
    renderCityIconLeftRail(mounts.leftIconRail);
  }
  if (mounts.rightIconRail) {
    renderCityIconRightRail(mounts.rightIconRail, city);
  }

  if (mounts.mapChrome) {
    mounts.mapChrome.innerHTML = '';
    renderCivMapChrome(mounts.mapChrome, city, onClose);
    renderOkolica(mounts.mapChrome, city, map);
  }

  productionNamesMedia?.abort();
  productionNamesMedia = undefined;
  mounts.left.innerHTML = '';
  const leftScope = el('div', 'civ-cs civ-ux-panel-scope civ-v-left-col');
  leftScope.style.display = 'flex';
  leftScope.style.flexDirection = 'column';
  leftScope.style.minHeight = '0';
  leftScope.style.height = '100%';
  mounts.left.appendChild(leftScope);

  renderProd(appendPanel(leftScope, 'cs-prod'), city, view);

  const leftMainEl = el('div', 'civ-v-left-main');
  leftMainEl.id = 'cs-left-main';
  leftScope.appendChild(leftMainEl);
  if (isProductionPanelTab(activeCityPanelTab)) {
    renderLeftPanelTab(leftMainEl, activeCityPanelTab, city, map, view, data);
  } else {
    leftMainEl.style.display = 'none';
  }

  mounts.right.innerHTML = '';
  mounts.right.toggleAttribute('data-empty-owned-buildings', activeCityPanelTab === 'budowa' && hasKnownEmptyOwnedBuildings(city));
  const rightScope = el('div', 'civ-cs civ-ux-panel-scope civ-v-right-col');
  mounts.right.appendChild(rightScope);

  const mainEl = el('div', 'civ-v-right-main');
  mainEl.id = 'cs-right-main';
  rightScope.appendChild(mainEl);
  if (activeCityPanelTab === 'budowa') {
    // P-PRODUKCJA-BUDYNKI-WYBUDOWANE-PRAWA-KOLUMNA (Maciej 2026-08-12): zakładka
    // Budowa reużywa prawą kolumnę (dziś pustą przy tej zakładce) pod listę
    // wybudowanych budynków, żeby lewa kolumna mogła oddać "Dostępne do budowy"
    // pełną wysokość. / EN: Budowa tab reuses the right column (empty today for
    // this tab) for the built-buildings list, freeing full height on the left.
    mainEl.style.display = '';
    mainEl.style.flex = '1 1 auto';
    renderBuildingsOwnedRightPanel(mainEl, city, data);
  } else if (isProductionPanelTab(activeCityPanelTab)) {
    mainEl.style.display = 'none';
    mainEl.innerHTML = '';
  } else {
    mainEl.style.display = '';
    mainEl.style.flex = '1 1 auto';
    renderRightPanelTab(mainEl, activeCityPanelTab, city, map, view, data);
  }

  const footEl = rightScope.querySelector('#cs-surowce-foot');
  if (footEl) footEl.remove();
}

function rerender(): void {
  if (uxSectionRefresh) {
    uxSectionRefresh();
    return;
  }
  setHoverDetailDocks(null);
  if (rootEl === null || activeMap === null) return;
  const city = resolveActiveCity();
  if (!city) return;
  const map = activeMap, data = gameData();
  const view = data ? computeView(city, map, data) : null;

  rootEl.style.fontSize = scalePx + 'px';
  rootEl.innerHTML = skeleton(city, view);

  rootEl.querySelectorAll('.civ-cs-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = (btn as HTMLElement).getAttribute('data-tab') as CityDrawerTab | null;
      if (tab && tab !== activeDrawerTab) {
        activeDrawerTab = tab;
        rerender();
      }
    });
  });

  const q = (id: string) => rootEl!.querySelector('#' + id) as HTMLElement | null;
  const eko = q('cs-ekonomia'); if (eko) renderEkonomiaStrip(eko, city, view, data);
  const wealth = q('cs-wealth'); if (wealth) renderWealth(wealth, city, data, view);
  const pracaEl = q('cs-praca');
  if (pracaEl) {
    if (cfg.onPodzialPracyChange) {
      pracaEl.style.display = '';
      renderPodzialPracy(pracaEl, city, view, data);
    } else {
      pracaEl.style.display = 'none';
      pracaEl.innerHTML = '';
    }
  }
  const mag = q('cs-magazyn'); if (mag) renderMagazyn(mag, city, view);
  const imp = q('cs-imperium'); if (imp) renderImperiumZywnosc(imp, city);
  const prod = q('cs-prod'); if (prod) renderProd(prod, city, view);
  const build = q('cs-build'); if (build) renderBuildList(build, city, data, view);
  const units = q('cs-units'); if (units) renderPurchasableUnits(units, city, data);
  const owned = q('cs-owned'); if (owned) renderBuildingsOwned(owned, city, data);
  const spol = q('cs-spoleczenstwo'); if (spol && data) renderSpoleczenstwo(spol, city, data);
  const zdr = q('cs-zdrowie'); if (zdr && data) renderZdrowie(zdr, city, map, data);
  renderOkolica(rootEl, city, map);
  const kult = q('cs-kultura'); if (kult) renderKultura(kult, city, view);
  const relig = q('cs-religia'); if (relig) renderReligia(relig, city, view);

  const close = q('cs-close'); if (close) close.addEventListener('click', () => { activeOnClose(); hideCityPanel(); });
  const mapbtn = q('cs-mapbtn');
  if (mapbtn) {
    mapbtn.addEventListener('click', () => {
      if (cfg.onOpenMapForOkolica) {
        cfg.onOpenMapForOkolica(city.id);
      } else {
        activeOnClose();
        hideCityPanel();
      }
    });
  }
  const prev = q('cs-prev'); if (prev) prev.addEventListener('click', () => switchCity(-1));
  const next = q('cs-next'); if (next) next.addEventListener('click', () => switchCity(1));
  const rename = q('cs-rename'); if (rename) rename.addEventListener('click', () => {
    const nn = window.prompt('Nowa nazwa miasta:', city.name);
    if (nn && nn.trim()) { cfg.onRename?.(city.id, nn.trim()); rerender(); }
  });
  const manager = q('cs-manager');
  if (manager) {
    if (cfg.isAutoManageEnabled?.(city.id)) {
      manager.classList.add('active');
      manager.setAttribute('title', 'Zarządca automatyczny — WŁĄCZONY');
    } else {
      manager.classList.remove('active');
      manager.setAttribute('title', 'Zarządca automatyczny — wyłączony');
    }
    const mgrAdm = cfg.getCityAdministratorState?.(city.id) ?? null;
    const mgrAdminMissing = mgrAdm !== null && !mgrAdm.working && !!city && isMeCity(city.ownerId);
    if ((cfg.isAutoBuildEnabled && !cfg.isAutoBuildEnabled()) || mgrAdminMissing) {
      // R-WEB-SETTINGS-AUTOBUILD-TOGGLE-Q1: Zarządca ⚙ nie kolejkuje budynków przy wyłączonej automatyzacji budowy.
      // R-WEB-CITY-ADMINISTRATOR-Q1: ani w mieście bez działającego administratora.
      manager.classList.remove('active');
      manager.setAttribute('title', 'Zarządca automatyczny — ' + (mgrAdminMissing && (!cfg.isAutoBuildEnabled || cfg.isAutoBuildEnabled())
        ? AUTO_BUILD_NEEDS_ADMINISTRATOR_HINT : AUTO_BUILD_DISABLED_HINT));
      (manager as HTMLButtonElement).style.opacity = '0.4';
      // Obrona zarzutu 2: kontrolka naprawdę nieaktywna (disabled), nie tylko przyciemniona.
      (manager as HTMLButtonElement).disabled = true;
      manager.setAttribute('aria-disabled', 'true');
    }
    manager.addEventListener('click', () => {
      if (cfg.isAutoBuildEnabled && !cfg.isAutoBuildEnabled()) return;
      if (mgrAdminMissing) return;
      cfg.onAutoManage?.(city.id); rerender();
    });
  }
  const artview = q('cs-artview'); if (artview) artview.addEventListener('click', () => { cfg.onArtView?.(city.id); });
  rootEl.querySelectorAll('.fsbtn').forEach(b => {
    b.addEventListener('click', () => {
      const px = Number((b as HTMLElement).getAttribute('data-px'));
      if (Number.isFinite(px) && px > 0) { scalePx = px; rerender(); }
    });
  });
}

// ---------------------------------------------------------------------------
// Public API (unchanged signatures)
// ---------------------------------------------------------------------------

/** Show the Civ V city view (panels + map centre). */
export function showCityPanel(city: City, map: GameMap, onClose: () => void): void {
  if (rootEl) rootEl.style.display = 'none';
  activeCity = city;
  activeMap = map;
  activeOnClose = onClose;
  ensureStyles();
  setMapHudChromeSuppressed(true);
  const refresh = () => {
    const c = resolveActiveCity();
    if (!c || activeMap === null) return;
    refreshCityUxFrame(c, activeMap, refresh);
  };
  showCityUxFrame(city, map, refresh, onClose);
}

/** Hide the city view. */
export function hideCityPanel(): void {
  hideCityUxFrame();
  setMapHudChromeSuppressed(false);
  if (rootEl) rootEl.style.display = 'none';
}

/** Zamknij panel jeśli otwarty (Esc / skrót z mapy) — wywołuje ten sam onClose co przycisk „Wróć na mapę”. */
export function closeCityPanelIfOpen(): boolean {
  if (!isCityPanelOpen()) return false;
  clearGarrisonPanel();
  activeOnClose();
  return true;
}

/** Return true if the city panel is currently visible. */
export function isCityPanelOpen(): boolean {
  return isCityUxFrameOpen();
}

/** Id miasta w aktualnie otwartym panelu (null gdy zamknięty). */
export function getOpenCityPanelCityId(): string | null {
  return activeCity?.id ?? null;
}
