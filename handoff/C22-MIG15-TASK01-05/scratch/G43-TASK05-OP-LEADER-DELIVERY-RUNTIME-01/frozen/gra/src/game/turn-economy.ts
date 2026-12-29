/**
 * turn-economy.ts
 * Per-turn economy tick: wires the pure economy module (game/economy.ts) into
 * the runtime so that ending a turn advances each city's economy.
 *
 * Pure logic -- no DOM, no THREE, no side effects beyond mutating the City
 * objects passed in (population + magazynZywnosci).  This makes it directly
 * unit-testable (see tools/logic-test.cjs).
 *
 * Why an adapter:
 *   The runtime City (game/cities.ts) is sparse: { id, ownerId, q, r, name,
 *   population, magazynZywnosci? }.  economy.ts works on a richer EconomyCity.
 *   We map runtime -> EconomyCity each turn, run cityYieldPerTurn(), then
 *   compute local food balance (PYTANIE-85). Population growth runs centrally
 *   after advanceEmpireFood via applyCentralFoodPopulationGrowth (empire-food.ts).
 *
 * Scope (task 13B):
 *   - Real terrain-driven yields from the city centre + its 6 neighbour hexes.
 *   - Population growth / starvation: PYTANIE-85 central path (empire-food +
 *     population-growth-v85). magazynZywnosci kept for save compat only.
 *   - Aggregate per-owner yields (food / production / money / science / culture)
 *     are returned for HUD display.  There is no Player/treasury/science runtime
 *     state yet, so those streams are reported, not banked -- that is a later task.
 *   - No buildings, specialists, production queue, corruption-from-distance, AI,
 *     or trade-slider UI: those subsystems do not exist at runtime in 13B.
 *
 * EKONOMIA wpiecia (2026-06-25):
 *   WIRE 1: zdrowie -- computeCityHealth() per miasto, wchodzi do toEconomyCity().
 *   WIRE 2: splitPraca -- dziela Prace na doBudynkow/doPuli per miasto.
 *   WIRE 3: Luksus->Wealth -- advanceWealth() per miasto, mnoznik na pieniadz.
 *   WIRE 4: oblezenie -- gdy city.oblegane=true: brak dochodu zywnosci z pol,
 *           magazyn maleje o (population+garnizon)/ture, clamp do 0.
 *   WIRE 5: B5 hybryda -- split % rozwój miast (getCityFoodSplit per miasto); koszt wojska
 *           NIE schodzi z netto miasta (advanceEmpireFood + zapasy państwa).
 */

import {
  type WzrostLudnosciPace,
} from './population-growth-tempo';
import {
  applyPopulationGrowthThreshold,
  getPopulationGrowthThresholdMultiplier,
  type GameDifficulty,
} from './difficulty-cost';
import {
  createLedgerTurn,
  recordLedgerFlow,
  recordStockDeltaToTurn,
  type ResourceLedgerTurn,
} from './resource-ledger';
import type { Hex } from '../types/hex';
import type { GameMap } from '../types/map';
import { Nakladka, TerenBazowy } from '../types/hex';
import { hasFreshwaterAccess, hasRiverWaterAccess } from '../map/freshwater';
import type { GameData } from '../data/loader';
import type { City, CityPodzialHandlu, CityPodzialPracy } from './cities';
import { resolveCityPodzialHandlu } from './empire-handel-split';
import { resolveCityPodzialPracy } from './empire-city-defaults';
import {
  cityYieldPerTurn,
  civBonusyForCivKey,
  civEconomyYieldMultipliers,
  tileYield,
  type EconParams,
  type EconomyCity,
  type WorkedTile,
  type CityYieldContext,
  type BuildingRecord,
  cityBuildingEntriesFromBuiltIds,
  corruptionRate,
  corruptionBuildingReduction,
} from './economy';
import { administratorEffectsFor, totalAdministratorUpkeepForOwner, type CityAdministrator } from './city-administrator';
import {
  improvementKeysForHex,
  territoryResourceYieldForImprovement,
  RESOURCE_UPKEEP_IMPROVEMENT_KEYS,
  terrainImprovementEraForKey,
  terrainImprovementEraMultiplier,
  type TerritoryResourceKey,
} from './terrain-improvements';
import { applyCivMatrixParam, civMatrixParam } from './civ-matrix';
import { cityManpowerMax, refreshManpowerAfterPopChange, tickManpowerRegen, civManpowerMults, civManpowerMatrixMults, loadManpowerRegenParams, tickManpowerUnitReplenishment, clampEmpireManpowerAvailable, type ManpowerHealUnit } from './manpower';
import {
  loadStorageParams,
  foodStorageCapacity,
  readCityFoodBuffer,
  loadUpkeepParams,
  buildUnitUpkeepTable,
  upkeepBalance,
  totalBuildingResourceUpkeep,
  readBuildingResourceUpkeepRatio,
  totalUnitResourceUpkeep,
  addResourceCosts,
  unitFoodPerTurn,
  loadOwnerStorageParams,
  ownerResourceCapacityPerType,
  reconcileOwnerResourceCaps,
  type UpkeepParams,
  type UnitFoodLike,
  type UnitFoodTable,
  type UnitUpkeepLike,
  type UpkeepBalance,
  type StorageParams,
  type OwnerStorageParams,
  type BuildingInstanceLike,
} from './economy-upkeep';
import type { KosztJednostekPace } from './unit-cost-tempo';
// R-WEB-AI-FREE-UNIT-UPKEEP-40-TURNS-Q1: okno darmowego utrzymania jednostek AI (tury 1..40) — tempo 0.
import { paceUtrzymaniaWlasciciela } from './ai-free-unit-upkeep';
import { operationalBuiltByCity } from './building-toggle';
import {
  runConverters,
  loadThroughput,
  DEFAULT_CONVERTER_RECIPES,
  converterBuildingIdForRecipe,
  converterThroughputEraParamKey,
  converterThroughputsForEra,
  computeGarncarniaSurplusBonus,
  summarizeBuildingUtilization,
  type ConvertResult,
  type ConverterBuildingUtilization,
  type RawConverterParamsJson,
} from './converters';
import {
  ownerResourceStockAll,
  ownerResourceStock,
  creditOwnerResourceStock,
  assignOwnerResourceStockFromPool,
} from './building-stock-cost';
import {
  splitPraca,
  cityPracaInteger,
  buildingLevelForEpoch,
} from './production';
import {
  builtIdsForSpichlerzYields,
  cityHasSpichlerzBuilding,
  filterRuntimeActiveBuiltIds,
  paySpichlerzDrainForCity,
  resolveSpichlerzCityBonusState,
  spichlerzArmyFoodCostMultiplier,
  spichlerzHealthBonus,
  loadSpichlerzDrainParams,
  spichlerzCeramikaDrainAmount,
  type BuildingRuntimeGateOptions,
  type SpichlerzCityBonusState,
  type SpichlerzDrainParams,
} from './building-resource-gate';
import {
  deductMennicaZlotoDrain,
  empireZlotoStock,
  MENNICA_ZLOTO_DRAIN_PER_TURN,
} from './zloto-access';
import {
  advanceWealth,
  loadWealthParams,
  wealthParamsWithCapModifier,
  wealthParamsWithMultiplierModifier,
  freshWealthState,
  type WealthParams,
  type WealthState,
  type WealthTickResult,
} from './wealth';
import {
  assignWorkedTiles,
  cityRangeForPopulation,
  resolveWorkedTiles,
  rebalanceWorkersAfterPopulationChange,
  reconcileAllWorkedTiles,
  hexKeysWithinRadius,
  isLandWorkableHex,
  computeLostToNearerSiblingByCity,
  type TileYield as OkolicaTileYield,
} from './okolica';
import { buildTerritoryNodesFromCities } from '../map/territory-work';
import { territoryOwnerAt, territoryNodesContentId, type TerritoryNode } from '../map/territory';
import { hudPureScope, scopeObjectId } from './frame-memo';
import type { ReligionState } from './culture-religion';
import type { OrderYieldMults } from './order';
import {
  buildRationParams,
  computeCityRationCost,
  computeGrowthPercentV85,
  getCityRationLevel,
  growthCivMapForSameTypeRivals,
  type RationParams,
} from './population-growth-v85';
import { pickOsiedlePopBonus, osiedlePopLabel } from './society-breakdown';
import { computeGrowthHappinessNetto } from './growth-happiness';
import { hexDistance } from '../units/setup';
import { type WonderYieldBonus } from './wonders-data';

/** Stosuje mnożniki Porządku na plony (B2-Q6) — przed Wealth i splitPraca. */
export function applyOrderYieldMults(
  yld: { praca: number; pieniadz: number; nauka: number; kultura: number },
  mults: OrderYieldMults,
): void {
  if (mults.productionMult !== 1) yld.praca *= mults.productionMult;
  if (mults.pieniadzMult !== 1) yld.pieniadz *= mults.pieniadzMult;
  if (mults.naukaMult !== 1) yld.nauka *= mults.naukaMult;
  if (mults.kulturaMult !== 1) yld.kultura *= mults.kulturaMult;
}

/** Resolve all approved owner-specific Wealth parameters through the shared owner map. */
export function wealthParamsForOwner(
  baseParams: WealthParams,
  wealthCivKey: string | undefined,
): WealthParams {
  if (!wealthCivKey) return baseParams;
  const withCap = wealthParamsWithCapModifier(
    baseParams,
    civMatrixParam(wealthCivKey, 'wealth_cap_proc'),
  );
  return wealthParamsWithMultiplierModifier(
    withCap,
    civMatrixParam(wealthCivKey, 'wealth_mnoznik_proc'),
  );
}

// ---------------------------------------------------------------------------
// CUDA-EKON-01 (2026-07-23): "+wonder yields" — KROK CELOWO ODDZIELNY od reszty
// ekonomii/Pracy (patrz raport C-CUDA-BONUS=A). Dolicza flat bonusy.miasto
// ukończonych cudów świata (sumWonderCityYieldsForOwner, wonders-data.ts) DO
// KAŻDEGO miasta właściciela, PO cityYieldPerTurn()/cityPracaInteger(), PRZED
// Wealth/splitPraca (traktowane jak zwykły dochód bazowy miasta — tak samo jak
// dochody z budynków). Nie modyfikuje economy.ts/cityYieldPerTurn w ogóle —
// zero konfliktu z równoległymi zmianami w formułach Pracy z terenu/ulepszeń.
// Obrona (miasto.obrona z Dur-Sharrukin/Yerkapı) NIE ma dziś odpowiednika w
// CityYieldResult (brak city-defense yield) — TODO, poza zakresem ekonomii.
function applyWonderCityYields(
  yld: { pieniadz: number; zywnosc: number; nauka: number; kultura: number; praca: number },
  bonus: Readonly<WonderYieldBonus> | undefined,
): void {
  if (!bonus) return;
  if (bonus.pieniadz) yld.pieniadz += bonus.pieniadz;
  if (bonus.zywnosc) yld.zywnosc += bonus.zywnosc;
  if (bonus.nauka) yld.nauka += bonus.nauka;
  if (bonus.kultura) yld.kultura += bonus.kultura;
  if (bonus.praca) yld.praca += bonus.praca;
  // zadowolenie: patrz society-breakdown.ts computeHappinessBreakdown (haCuda) —
  // to jest realny happiness pipeline; CityYieldResult.zadowolenie nie jest
  // dziś propagowane do CityEconomyTick (pre-istniejący dead field), więc
  // dopisywanie tu nic by nie zmieniło w rozgrywce.
}

/** Route proceeds settle separately from tax; maritime income keeps its city coefficient. */
function routeCashForCity(total: number, maritime: number, civKey: string | undefined): number {
  const sea = Math.min(total, Math.max(0, maritime));
  return total - sea + (civKey ? applyCivMatrixParam(sea, civKey, 'eko_pieniadz_port_proc') : sea);
}

/**
 * Resolver AKTUALNEJ stolicy ownera (ownerId -> cityId | null). Ustawiany raz przez main.ts
 * (ten sam `capitalCityIdForOwner`, z którego korzysta panel miasta). Brak resolvera (testy,
 * stare wywołania) = heurystyka: pierwsze miasto ownera w tablicy `cities`.
 */
let _ownerCapitalCityResolver: ((ownerId: number) => string | null) | null = null;

export function setOwnerCapitalCityResolver(
  resolver: ((ownerId: number) => string | null) | null,
): void {
  _ownerCapitalCityResolver = resolver;
}

/**
 * Stolica każdego ownera w TYM ticku (ownerId -> cityId). JEDNO źródło prawdy dla efektów stolicy
 * w tickach ekonomii (R-WEB-CAPITAL-RESOLVER-ECONOMY-Q1, MINTDEBT #165): korupcja (dystans 0 dla
 * stolicy, odległość od niej dla reszty miast) i Mennica. Używane jest wskazanie resolvera
 * (capitalCityIdForOwner z main.ts), gdy wskazuje miasto tego ownera obecne w `cities`; w pozostałych
 * przypadkach (brak resolvera w testach) -- pierwsze miasto ownera w tablicy (heurystyka dotychczasowa).
 */
export function capitalCityIdByOwnerForTick(
  cities: ReadonlyArray<{ id: string; ownerId: number }>,
): Map<number, string> {
  const firstByOwner = new Map<number, string>();
  for (const c of cities) {
    if (!firstByOwner.has(c.ownerId)) firstByOwner.set(c.ownerId, c.id);
  }
  const resolver = _ownerCapitalCityResolver;
  if (!resolver) return firstByOwner;
  const ownerOfCity = new Map<string, number>();
  for (const c of cities) ownerOfCity.set(c.id, c.ownerId);
  const result = new Map<number, string>();
  for (const [ownerId, firstId] of firstByOwner) {
    const capId = resolver(ownerId);
    result.set(ownerId, capId !== null && ownerOfCity.get(capId) === ownerId ? capId : firstId);
  }
  return result;
}

/**
 * Właściciele (ownerId), którzy mają Mennicę zbudowaną w AKTUALNEJ stolicy (R-WEB-MINT-CAPITAL-ONLY-Q1,
 * odp. 8A, 2026-11-26): bonus Waluta+Mennica działa na całą cywilizację, ale liczy się WYŁĄCZNIE z
 * Mennicy stojącej w stolicy (pytanie 71/C: bramka Efektu 1 patrzy na imperium, nie na pojedyncze
 * miasto). Mennica osierocona poza stolicą nie daje bonusu. Set = bonus raz na cywilizację, nawet
 * gdy stoją dwie. Liczone RAZ na tick.
 */
export function ownersWithMennica(
  cities: ReadonlyArray<{ id: string; ownerId: number }>,
  builtByCity: ReadonlyMap<string, readonly string[]>,
): Set<number> {
  const owners = new Set<number>();
  const capitalByOwner = capitalCityIdByOwnerForTick(cities);
  for (const c of cities) {
    if (capitalByOwner.get(c.ownerId) === c.id && (builtByCity.get(c.id) ?? []).includes('mennica')) {
      owners.add(c.ownerId);
    }
  }
  return owners;
}

// ---------------------------------------------------------------------------
// Difficulty
// ---------------------------------------------------------------------------

export type Difficulty = 'easy' | 'normal' | 'hard';

/**
 * R-WEB-AI-PLAYER-PARITY-FIXES-Q1 (poprawka 4): JEDYNE miejsce zastępczej epoki właściciela
 * (dawniej 12 rozproszonych literałów `ownerId === 0 ? playerEra : 1`).
 *
 * Używane WYŁĄCZNIE, gdy wołający NIE poda `resolveOwnerEra`. W grze (main.ts) KAŻDE wywołanie
 * advanceCityEconomy/previewCityEconomy podaje `empireEpochForOwner`, więc ta gałąź jest tam
 * martwa (pilnuje tego tools/ai-player-parity-fixes-test.cjs). Zostaje świadomie, bo żyje w
 * harnessach `gra/tools/*-test.cjs`, które liczą ekonomię pojedynczego miasta bez resolvera
 * (np. ai-nauka-podzial-tura1-seed-test) -- usunięcie wymagałoby zmiany sygnatur i ok. 20
 * testów poza allowlistą. UWAGA: to NIE jest bezpieczna reguła dla gry -- dla ownera != 0
 * zwraca epokę 1 (także dla drugiego człowieka w hot-seat), więc nowy kod w main.ts ma zawsze
 * przekazywać resolver, nigdy polegać na tym fallbacku.
 */
function legacyEraForOwner(ownerId: number, playerEra: number): number {
  return ownerId === 0 ? playerEra : 1;
}

// ---------------------------------------------------------------------------
// EconParams builder
// ---------------------------------------------------------------------------

/**
 * Build the EconParams struct from the raw econ-params.json blob.
 *
 * NOTE: we deliberately do NOT call economy.loadEconParams() here.  That helper
 * reads the ASCII key `prog_wzrostu_wspolczynnik`, but the actual JSON key is
 * `og_wzrostu_wspolczynnik` (with a diacritic), so loadEconParams() throws at
 * runtime.  We read the real keys directly, with safe numeric fallbacks, so a
 * single odd key can never crash the whole turn.
 */
export function buildEconParams(data: GameData, difficulty: Difficulty = 'normal'): EconParams {
  // data.econParams is typed as a flat record by the loader, but the underlying
  // JSON is the nested { ekonomia_miasta, budynki, ... } shape that economy.ts
  // formulas were written against.  Read it back through `any` to reach both.
  const raw = data.econParams as unknown as {
    ekonomia_miasta?: Record<string, Record<string, number>>;
    budynki?: Record<string, Record<string, number>>;
    globalne?: Record<string, Record<string, number>>;
  };
  const em = raw.ekonomia_miasta ?? {};
  const bu = raw.budynki ?? {};
  const gl = raw.globalne ?? {};
  const d = difficulty;

  const num = (group: Record<string, Record<string, number>>, key: string, fallback: number): number => {
    const row = group[key];
    const v = row ? row[d] : undefined;
    return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  };

  return {
    progWzrostuWspolczynnik:        num(em, 'próg_wzrostu_wspolczynnik', 16),
    spichlerzZachowaniePoPrzroscie: num(em, 'spichlerz_zachowanie_po_wzroscie', 0.5),
    akweduktProgLudnosci:           num(em, 'akwedukt_prog_ludnosci', 5),
    spichlerzProgLudnosci:          num(em, 'spichlerz_prog_ludnosci', 8),
    spichlerzIIProgLudnosci:        num(em, 'spichlerz_ii_prog_ludnosci', 12),
    akweduktMaxLudnosci:            num(em, 'akwedukt_max_ludnosci', 20),
    zywnoscZuzytkaPopulacja:        num(em, 'zywnosc_zuzytka_populacja', 1),
    zdrowieModyfikatorWspolczynnik: num(em, 'zdrowie_modyfikator_wspolczynnik', 0.05),
    korupcjaWspolczynnikDystansu:   num(em, 'korupcja_wspolczynnik_dystansu', 2),
    korupcjaWspolczynnikMiast:      num(em, 'korupcja_wspolczynnik_miast', 1),
    korupcjaCap:                    num(em, 'korupcja_cap', 50) / 100,
    budynekMlynMnoznikPracy:        num(bu, 'budynek_mlyn_mnoznik_pracy', 2),
    budynekMlynBonusPracy:          num(bu, 'budynek_mlyn_bonus_pracy', 2),
    budynekCegielniBonusPracy:      num(bu, 'budynek_cegielnia_bonus_pracy', 0.25),
    budynekTargowiskoBonusHandlu:   num(bu, 'budynek_targowisko_bonus_handlu', 0.5),
    budynekBibliotekaBonusNauki:    num(bu, 'budynek_biblioteka_bonus_nauki', 0.5),
    budynekAkademiaBonusNauki:      num(bu, 'budynek_akademia_bonus_nauki', 0.10),
    budynekGarncarniaBonusZywnosci: num(bu, 'budynek_garncarnia_bonus_zywnosci_lokalnie', 0.10),
    budynekMennicaMnoznik:          num(bu, 'budynek_mennica_mnoznik', 1),      // NIEUZYWANE 2026-07-25 (patrz economy.ts)
    mennicaMnoznikPoWalucie:        num(gl, 'mennica_mnoznik_po_walucie', 1.5), // fallback globalny Efektu 1 (gdy brak wartosci civ)
    trudnosc:                       d,
    mennicaMnoznikPoWalucieMinimum: num(gl, 'mennica_mnoznik_po_walucie_minimum', 1.38),
    walutaMnoznik:                  num(bu, 'waluta_mnoznik', 2),               // NIEUZYWANE 2026-07-25 (patrz economy.ts)
    suwaakHandelNaukaDefault:       num(em, 'suwak_handel_nauka_domyslnie', 60),
    suwaakHandelPieniadz:           num(em, 'suwak_handel_pieniadz_domyslnie', 30),
    suwaakHandelLuksus:             num(em, 'suwak_handel_luksus_domyslnie', 10),
    suwaakPracaBudynki:             num(em, 'suwak_praca_budynki_domyslnie', 50),
  };
}

// ---------------------------------------------------------------------------
// WIRE 1: Zdrowie -- parametry ze society-params.json["zdrowie"]
// ---------------------------------------------------------------------------

/**
 * Parametry zdrowia odczytane z society-params.json (sekcja "zdrowie"),
 * dla konkretnego poziomu trudnosci.
 */
interface HealthParams {
  rzeka:            number;  // bonus: miasto przy rzece
  akwedukt:         number;  // bonus: wybudowany Akwedukt
  studnia:          number;  // bonus: Studnia
  targowisko:       number;  // bonus: Targowisko
  lazniaPubliczna:  number;  // bonus: Łaźnia publiczna (PYTANIE-85-Q9)
  ceramika:         number;  // bonus: Ceramika
  /** D-START-OSIEDLE: bonus zdrowia malejący pop 1→4. */
  osiedlePopBonus:  (pop: number) => number;
  karaZagoszczenie: number;  // kara/1 pop > prog (ujemna)
  progZagoszczenia: number;  // prog populacji dla zagoszczenia
  karaBagno:        number;  // kara: bagno w okolicy (ujemna; teren 'bagno' — gdy dodany)
  bonusLas:         number;  // bonus: las (Nakladka.Las) w promieniu okolicy miasta
  karaDzungla:      number;  // rezerwa: prawdziwa dżungla (osobna nakładka — nie Las)
  karaBrakWody:     number;  // kara: brak rzeki+studni+akweduktu (ujemna)
}

/** Kontekst mapy do zdrowia: woda (D17-A) + skan okolicy (las/bagno). */
export interface CityHealthMapContext {
  city: Pick<City, 'q' | 'r' | 'population'>;
  map: GameMap;
}

interface CityVicinityTerrain {
  hasLas: boolean;
  hasBagno: boolean;
}

/** Skan heksów w promieniu okolicy miasta pod modyfikatory zdrowia terenu. */
function scanCityVicinityTerrain(ctx: CityHealthMapContext): CityVicinityTerrain {
  const radius = cityRangeForPopulation(ctx.city.population);
  let hasLas = false;
  let hasBagno = false;
  // D5: lokalna enumeracja heksów w promieniu (jak D1) zamiast skanu CAŁEJ mapy.
  // Ta funkcja leci per computeView, a computeView jest wołane w pętli po miastach
  // (panel miasta) → stary skan 320k dawał O(miasta × 320k) = kilkadziesiąt sekund na Super Huge.
  for (const key of hexKeysWithinRadius(ctx.city.q, ctx.city.r, radius, ctx.map)) {
    const hex = ctx.map.hexes[key];
    if (!hex) continue;
    if (!hasLas && hex.nakladka === Nakladka.Las) hasLas = true;
    if (!hasBagno && (hex.terenBazowy as string) === 'bagno') hasBagno = true;
    if (hasLas && hasBagno) break;
  }
  return { hasLas, hasBagno };
}

/**
 * Wczytaj HealthParams z surowego society-params.json, sekcja "zdrowie".
 * Brak wpisu lub zla wartosc -> safe fallback (normal).
 */
function loadHealthParams(
  raw: unknown,
  difficulty: Difficulty,
): HealthParams {
  const sp = raw as Record<string, unknown> | undefined;
  const zd = (sp && typeof sp === 'object' && sp['zdrowie'])
    ? sp['zdrowie'] as Record<string, Record<string, unknown>>
    : {};

  const rd = (key: string, fallback: number): number => {
    const row = zd[key];
    if (!row || typeof row !== 'object') return fallback;
    const v = row[difficulty];
    return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  };

  const progZagoszczenia = rd('zdrowie_prog_zagęszczenia', 4);
  const legacyMaleMiasto = rd('zdrowie_male_miasto_bonus', 1);

  return {
    rzeka:            rd('zdrowie_rzeka', 2),
    akwedukt:         rd('zdrowie_akwedukt', 4),
    studnia:          rd('zdrowie_studnia', 2),
    targowisko:       rd('zdrowie_targowisko', 2),
    lazniaPubliczna:  rd('zdrowie_laznia_publiczna', 5),
    ceramika:         rd('zdrowie_ceramika', 1),
    osiedlePopBonus: (pop: number) => {
      const legacy = pop <= progZagoszczenia ? legacyMaleMiasto : 0;
      return pickOsiedlePopBonus(zd, 'zdrowie_bonus_osiedle_pop', pop, difficulty, legacy);
    },
    karaZagoszczenie: rd('zdrowie_kara_zagęszczenie', -1),
    progZagoszczenia,
    karaBagno:        rd('zdrowie_kara_bagno', -1),
    bonusLas:         rd('zdrowie_bonus_las', 1),
    karaDzungla:      rd('zdrowie_kara_dzungla', -1),
    karaBrakWody:     rd('zdrowie_kara_brak_wody', -2),
  };
}

/**
 * Czy miasto ma dostęp do wody (D17-A): SŁODKA woda — rzeka (centrum lub sąsiad z rzeką / riverPaths)
 * LUB jezioro na heksie miasta/sąsiedzie. Morze/ocean NIE (R-WEB-FRESHWATER-ACCESS-LAKE-Q1, decyzja
 * właściciela 2026-11-02). Definicja i cache D6 (zbiór rzek per `riverPaths`, zbiór jezior per `map.hexes`)
 * żyją w `map/freshwater.ts`; dla map bez jezior wynik jest identyczny z dawną wersją rzeka-only.
 */
export function cityHasWaterAccess(city: Pick<City, 'q' | 'r'>, map: GameMap): boolean {
  return hasFreshwaterAccess(city, map);
}

/**
 * Oblicz punkty zdrowia miasta na podstawie terenu i budynkow.
 *
 * @param ludnosc       populacja miasta
 * @param tiles         obrobione heksy miasta (centrum + sasiedzi) — legacy fallback
 * @param builtIds      id wybudowanych budynkow w miescie
 * @param hp            parametry zdrowia z society-params.json
 * @param hasWaterAccess dostęp do wody (D17-A); gdy brak — skan tiles[].maRzeke
 */
function computeCityHealth(
  ludnosc: number,
  tiles: WorkedTile[],
  builtIds: readonly string[],
  hp: HealthParams,
  hasWaterAccess?: boolean,
  mapCtx?: CityHealthMapContext,
  spichlerzZdrowieBonus = 0,
  /** U-14bA: nadwyżka Ceramiki w imperium po drain Spichlerza (tylko miasto z Garncarnią). */
  garncarniaSurplusZdrowie = 0,
): number {
  let z = 0;

  let maRzeke = hasWaterAccess === true;
  if (hasWaterAccess === undefined) {
    for (const t of tiles) {
      if (t.maRzeke) { maRzeke = true; break; }
    }
  }

  // Flagi budynkow
  const maStudnie    = builtIds.includes('studnia');
  const maTargowisko = builtIds.includes('targowisko');
  const maAkwedukt   = builtIds.includes('akwedukt');
  const maLaznia     = builtIds.includes('laznia_publiczna');

  // Bonusy
  if (maRzeke)      z += hp.rzeka;
  if (maAkwedukt)   z += hp.akwedukt;
  if (maStudnie)    z += hp.studnia;
  if (maTargowisko) z += hp.targowisko;
  if (maLaznia)     z += hp.lazniaPubliczna;

  // Bonus osiedla (pop 1–4, malejący — D-START-OSIEDLE)
  const osiedleV = hp.osiedlePopBonus(ludnosc);
  if (osiedleV) z += osiedleV;

  // Kara zagoszczenia (per dodatkowy punkt pop powyzej progu)
  if (ludnosc > hp.progZagoszczenia) {
    z += hp.karaZagoszczenie * (ludnosc - hp.progZagoszczenia);
  }

  // Kara brak wody
  if (!maRzeke && !maStudnie && !maAkwedukt) z += hp.karaBrakWody;

  // Okolica: las = bonus zdrowia; bagno = kara (gdy teren istnieje na mapie)
  if (mapCtx) {
    const vicinity = scanCityVicinityTerrain(mapCtx);
    if (vicinity.hasLas) z += hp.bonusLas;
    if (vicinity.hasBagno) z += hp.karaBagno;
  }

  if (spichlerzZdrowieBonus) z += spichlerzZdrowieBonus;
  if (garncarniaSurplusZdrowie) z += garncarniaSurplusZdrowie;

  return Math.round(z);  // zwracamy integer (pkt zdrowia)
}

/** Jedna linia rozkladu zdrowia miasta (UI panel miasta, B2-Q3). */
export interface CityHealthLine {
  label: string;
  value: number;
}

/**
 * Rozklad punktow zdrowia miasta na zrodla (+/-) — do sekcji Zdrowie w panelu miasta.
 * Logika zgodna z {@link computeCityHealth}; zwraca tez sume zaokraglona.
 */
export function computeCityHealthBreakdown(
  ludnosc: number,
  tiles: WorkedTile[],
  builtIds: readonly string[],
  societyRaw: unknown,
  difficulty: Difficulty,
  mapCtx?: CityHealthMapContext,
): { total: number; lines: CityHealthLine[] } {
  const hp = loadHealthParams(societyRaw, difficulty);
  const lines: CityHealthLine[] = [];

  const hasWaterAccess = mapCtx
    ? cityHasWaterAccess(mapCtx.city, mapCtx.map)
    : undefined;

  let maRzeke = hasWaterAccess === true;
  if (hasWaterAccess === undefined) {
    for (const t of tiles) {
      if (t.maRzeke) { maRzeke = true; break; }
    }
  }

  const maStudnie    = builtIds.includes('studnia');
  const maTargowisko = builtIds.includes('targowisko');
  const maAkwedukt   = builtIds.includes('akwedukt');
  const maLaznia     = builtIds.includes('laznia_publiczna');
  // Etykieta: „Rzeka” (jak dotąd) albo „Jezioro”, gdy słodką wodę daje wyłącznie jezioro (FRESHWATER-LAKE-Q1).
  const wodaEtykieta = mapCtx && !hasRiverWaterAccess(mapCtx.map, mapCtx.city.q, mapCtx.city.r) ? 'Jezioro' : 'Rzeka';
  if (maRzeke)      lines.push({ label: wodaEtykieta, value: hp.rzeka });
  if (maAkwedukt)   lines.push({ label: 'Akwedukt', value: hp.akwedukt });
  if (maStudnie)    lines.push({ label: 'Studnia', value: hp.studnia });
  if (maTargowisko) lines.push({ label: 'Targowisko', value: hp.targowisko });
  if (maLaznia)     lines.push({ label: 'Łaźnia publiczna', value: hp.lazniaPubliczna });

  const osiedleV = hp.osiedlePopBonus(ludnosc);
  if (osiedleV) {
    lines.push({ label: osiedlePopLabel(ludnosc), value: osiedleV });
  }
  if (ludnosc > hp.progZagoszczenia) {
    const over = ludnosc - hp.progZagoszczenia;
    lines.push({ label: `Zagęszczenie (×${over})`, value: hp.karaZagoszczenie * over });
  }

  if (!maRzeke && !maStudnie && !maAkwedukt) {
    lines.push({ label: 'Brak wody', value: hp.karaBrakWody });
  }

  if (mapCtx) {
    const vicinity = scanCityVicinityTerrain(mapCtx);
    if (vicinity.hasLas) lines.push({ label: 'Las w okolicy', value: hp.bonusLas });
    if (vicinity.hasBagno) lines.push({ label: 'Bagno w okolicy', value: hp.karaBagno });
  }

  const total = computeCityHealth(ludnosc, tiles, builtIds, hp, maRzeke, mapCtx);
  return { total, lines };
}

// ---------------------------------------------------------------------------
// Worked-tile gathering
// ---------------------------------------------------------------------------

/** Pointy-top axial neighbour offsets (matches units/setup.ts HEX_NEIGHBORS). */
const HEX_NEIGHBORS: ReadonlyArray<readonly [number, number]> = [
  [+1,  0], [-1,  0], [ 0, +1], [ 0, -1], [+1, -1], [-1, +1],
];

export function hexToWorkedTile(
  hex: Hex & { ulepszenia?: readonly string[] | null; zloze?: string },
  /** R-WEB-IMPROVEMENT-ERA-SCALING-Q1: aktualna epoka właściciela (skaluje plony ulepszeń). */
  ownerEra?: number,
): WorkedTile {
  const ulepszeniaKeys = improvementKeysForHex(hex);
  return {
    terenBazowy: hex.terenBazowy,
    nakladka:    hex.nakladka ?? Nakladka.Brak,
    maRzeke:     !!(hex.rzeka && hex.rzeka.obecna),
    zloze:       hex.zloze,
    ulepszenieKey: ulepszeniaKeys[0],
    ulepszeniaKeys: ulepszeniaKeys.length ? ulepszeniaKeys : undefined,
    wlascicielEra: ownerEra,
  };
}

/**
 * Tiles worked by a city in v0.1: its own centre hex plus the (up to) 6 adjacent
 * hexes that exist on the map.  Off-map / missing hexes are skipped.
 * @deprecated Uzywane przez logic-test (wsteczna zgodnosc). W logice tury uzyj cityWorkedTilesForEconomy.
 */
export function workedTilesForCity(city: City, map: GameMap): WorkedTile[] {
  const tiles: WorkedTile[] = [];
  const centre = map.hexes[`${city.q},${city.r}`];
  if (centre) tiles.push(hexToWorkedTile(centre));
  for (const [dq, dr] of HEX_NEIGHBORS) {
    const h = map.hexes[`${city.q + dq},${city.r + dr}`];
    if (h) tiles.push(hexToWorkedTile(h));
  }
  return tiles;
}

/**
 * Plony miasta (Maciej B1 / 4C):
 *   - Centrum (hex miasta) ZAWSZE daje plony z własnego terenu — bez 👤.
 *   - N = populacja = max N obywateli 👤 na otaczających heksach (suma 👤 = pop).
 *   - Razem: N+1 źródeł (centrum + N pól obok), ale tylko N slotów 👤 do ręcznego ustawienia.
 *
 * Zwraca WorkedTile[] = [centrum, ...przypisane_pola_obok].
 */
export function cityWorkedTilesForEconomy(
  city: City,
  map: GameMap,
  territoryNodes?: readonly TerritoryNode[],
  excludeHexKeys?: ReadonlySet<string>,
  ownerEra?: number,
): WorkedTile[] {
  // R-WEB-PERF-LATE-GAME-LAG-HUD-Q2 (R6): wewnątrz zakresu czystego odczytu HUD (buildHudState) wynik jest liczony raz na
  // (miasto, parametry okolicy, mapa, zawartość węzłów, zbiór wykluczeń, epoka). Poza zakresem - bez zmian.
  if (hudPureScope.active) {
    const nid = territoryNodes ? territoryNodesContentId(territoryNodes) : -2;
    if (nid !== -1) {
      const key = 'cwt:' + scopeObjectId(city) + ':' + scopeObjectId(map.hexes) + ':' + nid + ':' + scopeObjectId(excludeHexKeys)
        + ':' + (ownerEra ?? 'u') + ':' + city.q + ',' + city.r + ',' + city.population + ',' + (city.okolicaFocus ?? '') + ',' + (city.okolicaTryb ?? '')
        + (city.okolicaTryb === 'reczny' ? ',' + JSON.stringify(city.okolicaReczne ?? {}) : '');
      return hudPureScope.cached(key, () => cityWorkedTilesForEconomyRaw(city, map, territoryNodes, excludeHexKeys, ownerEra), v => v.slice());
    }
  }
  return cityWorkedTilesForEconomyRaw(city, map, territoryNodes, excludeHexKeys, ownerEra);
}

function cityWorkedTilesForEconomyRaw(
  city: City,
  map: GameMap,
  territoryNodes?: readonly TerritoryNode[],
  /**
   * P-HEKS-SPOR-SASIAD (Maciej 2026-08-13): heksy w promieniu TEGO miasta przegrane na rzecz
   * bliższego miasta TEGO SAMEGO właściciela — wynik
   * `computeLostToNearerSiblingByCity(cities, map).get(city.id)`, liczony RAZ na tick
   * przez wołającego (advanceCityEconomy/previewCityEconomy), nie tutaj.
   */
  excludeHexKeys?: ReadonlySet<string>,
  /** R-WEB-IMPROVEMENT-ERA-SCALING-Q1: aktualna epoka właściciela miasta (brak = Kamień). */
  ownerEra?: number,
): WorkedTile[] {
  const tiles: WorkedTile[] = [];

  const centreHex = map.hexes[`${city.q},${city.r}`];
  if (centreHex) tiles.push(hexToWorkedTile(centreHex, ownerEra));

  const pop = Math.max(0, Math.floor(city.population ?? 0));
  if (pop <= 0) return tiles;

  // Zasieg okolicy wg nowego modelu: min(pop, cap=15).
  const radius = cityRangeForPopulation(pop);

  const yieldOf = (q: number, r: number): OkolicaTileYield => {
    const h = map.hexes[`${q},${r}`];
    if (!h) return {};
    const wt = hexToWorkedTile(h, ownerEra);
    const y = tileYield(wt);
    return {
      zywnosc: y.zywnosc,
      praca:   y.praca,
      handel:  y.handel,
    };
  };

  // Przypisz N najlepszych pol (auto lub reczny) w zasiegu.
  // P-HEKS-ISWORKABLE-OVERLAY-VS-SILNIK-HIPOTEZA: isWorkable musi byc identyczny z
  // overlay renderowania (main.ts::okolicaHexWorkable) -- inaczej silnik przypisuje
  // (i w AUTO faktycznie wybiera) robotnikow na Gorach/Morzu, ktorych gracz nigdy
  // nie widzi jako mozliwe. W trybie recznym z NIELEGALNYM starym wpisem: filtr tu
  // powoduje ze ten wpis po prostu nie liczy sie do produkcji (bez komunikatu, bez
  // auto-naprawy danych) -- zgodnie z R-HEKS-ISWORKABLE-STARE-ZAPISY-Q1.
  const assigned = resolveWorkedTiles(city, map, yieldOf, {
    radius,
    territoryNodes,
    ownerId: city.ownerId,
    isWorkable: (q, r, key) => isLandWorkableHex(map, q, r, key),
    excludeHexKeys,
  });

  // Konwertuj przypisane pozycje na WorkedTile.
  for (const t of assigned) {
    const h = map.hexes[t.key];
    if (h) tiles.push(hexToWorkedTile(h, ownerEra));
  }

  return tiles;
}

/** Współrzędne pól obrabianych (bez centrum) — podgląd okolicy w panelu miasta. */
export function workedHexCoordsForCity(
  city: City,
  map: GameMap,
  territoryNodes?: readonly TerritoryNode[],
  /** P-HEKS-SPOR-SASIAD: patrz `cityWorkedTilesForEconomy`. */
  excludeHexKeys?: ReadonlySet<string>,
  /** R-WEB-IMPROVEMENT-ERA-SCALING-Q1: epoka właściciela (ranking pól wg plonów skalowanych epoką). */
  ownerEra?: number,
): Array<{ q: number; r: number }> {
  const pop = Math.max(0, Math.floor(city.population ?? 0));
  if (pop <= 0) return [];
  const radius = cityRangeForPopulation(pop);
  const yieldOf = (q: number, r: number): OkolicaTileYield => {
    const h = map.hexes[`${q},${r}`];
    if (!h) return {};
    const wt = hexToWorkedTile(h, ownerEra);
    const y = tileYield(wt);
    return { zywnosc: y.zywnosc, praca: y.praca, handel: y.handel };
  };
  const assigned = resolveWorkedTiles(city, map, yieldOf, {
    radius,
    territoryNodes,
    ownerId: city.ownerId,
    isWorkable: (q, r, key) => isLandWorkableHex(map, q, r, key),
    excludeHexKeys,
  });
  return assigned.map(t => ({ q: t.q, r: t.r }));
}

// ---------------------------------------------------------------------------
// SUROW-TERYT-01 (Maciej 2026-07-23): surowce logistyczne PER ZBUDOWANE
// ULEPSZENIE w terytorium, niezaleznie od workedTiles.
// ---------------------------------------------------------------------------

/** Suma surowcow logistycznych/ture per miasto (klucz = City.id). */
export type TerritoryResourceYieldByCity = ReadonlyMap<string, Partial<Record<TerritoryResourceKey, number>>>;

/**
 * R-WEB-PERF-LATE-GAME-LAG-HUD-Q2 (R6): lista obiektów heksów w kolejności `Object.keys(map.hexes)` (= kolejność wstawienia,
 * ta sama co w poprzedniej pętli), pamiętana per obiekt `map.hexes`. Zbiór kluczy i obiekty heksów są po wygenerowaniu/
 * wczytaniu mapy stałe (jedyne zapisy `hexes[key] =` to generator.ts i mapSnapshot.ts); mutowane są POLA heksów (ulepszenia),
 * które pętla czyta na żywo przez referencję. Nowa mapa/wczytany zapis = nowy obiekt `hexes` = nowa lista.
 */
const hexListCache = new WeakMap<object, Array<GameMap['hexes'][string]>>();
function hexListOf(map: GameMap): Array<GameMap['hexes'][string]> {
  let list = hexListCache.get(map.hexes);
  if (!list) {
    list = [];
    for (const k of Object.keys(map.hexes)) { const h = map.hexes[k]; if (h) list.push(h); }
    hexListCache.set(map.hexes, list);
  }
  return list;
}

/**
 * Nalicza surowce logistyczne (drewno/kamien/glina/ruda/ruda_zelaza) z KAŻDEGO
 * zbudowanego ulepszenia (tartak/kamieniolom/glinianka/kopalnia_miedzi/kopalnia)
 * leżącego w terytorium właściciela — niezależnie od tego, czy pole jest
 * obsadzone populacją (workedTiles). Argumenty Macieja (2026-07-23): złoża bywają
 * poza zasięgiem pracy miast; na starcie za mało populacji, by obsadzić
 * wszystkie ulepszenia.
 *
 * Przypisanie do miasta: heks → territoryOwnerAt (najbliższy węzeł terytorium,
 * dowolny właściciel) → jeśli to ten sam ownerId → NAJBLIŻSZE miasto TEGO
 * ownera (hexDistance). Ulepszenie poza terytorium jakiegokolwiek miasta
 * (territoryOwnerAt zwraca null) jest pomijane — nie ma właściciela.
 *
 * Żywność i Praca — BEZ ZMIAN (zostają przy workedTiles, patrz cityYieldPerTurn).
 *
 * Deterministyczne: iteracja po Object.keys(map.hexes) w kolejności wstawienia
 * (generator mapy jest deterministyczny), zero Math.random(); przy remisie
 * odległości do miasta wygrywa PIERWSZE miasto w tablicy `cities`.
 */
export function computeTerritoryResourceYieldByCity(
  cities: ReadonlyArray<Pick<City, 'id' | 'q' | 'r' | 'ownerId'>>,
  map: GameMap,
  territoryNodes: readonly TerritoryNode[],
  resolveOwnerEra: OwnerEraResolver = () => 1,
  /**
   * R-WEB-UI-RESOURCE-SOURCE-LEDGER-SKAD-ZAPASY-Q1 (runda 5): opcjonalnie sól rozbita PER ULEPSZENIE
   * (heks Warzelni) per miasto -- tylko do dziennika, bez wpływu na stan gry (ta sama suma co `sol`).
   */
  solBreakdownOut?: Map<string, Array<{ hexKey: string; amount: number }>>,
): TerritoryResourceYieldByCity {
  const out = new Map<string, Partial<Record<TerritoryResourceKey, number>>>();
  if (!cities.length) return out;

  function nearestOwnerCityId(q: number, r: number, ownerId: number): string | null {
    let best: string | null = null;
    let bestDist = Infinity;
    for (const c of cities) {
      if (c.ownerId !== ownerId) continue;
      const d = hexDistance(q, r, c.q, c.r);
      if (d < bestDist) { bestDist = d; best = c.id; }
    }
    return best;
  }

  for (const hex of hexListOf(map)) {
    const impKeys = improvementKeysForHex(hex);
    if (!impKeys.length) continue;

    const { q, r } = hex.coords;
    const owner = territoryOwnerAt(q, r, territoryNodes);
    if (owner == null) continue;
    const cityId = nearestOwnerCityId(q, r, owner);
    if (!cityId) continue;

    for (const key of impKeys) {
      const yieldRow = territoryResourceYieldForImprovement(
        key, (hex as { zloze?: string }).zloze, resolveOwnerEra(owner),
      );
      if (!yieldRow) continue;
      const rec = out.get(cityId) ?? {};
      rec[yieldRow.resourceKey] = (rec[yieldRow.resourceKey] ?? 0) + yieldRow.amount;
      out.set(cityId, rec);
      if (solBreakdownOut && yieldRow.resourceKey === 'sol') {
        const parts = solBreakdownOut.get(cityId) ?? [];
        parts.push({ hexKey: `${q},${r}`, amount: yieldRow.amount });
        solBreakdownOut.set(cityId, parts);
      }
    }
  }

  return out;
}

// ---------------------------------------------------------------------------
// PYTANIE-84 R5+D2: Stolarnia — +10%/szt. na wpływie drewna z mapy (addytywnie).
// R-HEX-PLONY-MAGAZYN (Maciej 2026-07-29, B): drewno/kamień/glina z tileYield
// na KAŻDYM heksie cityWorkedTilesForEconomy (centrum + 👤) + ulepszenia
// surowiec_ilosc_tura (terrYield) addytywnie — patrz computeWorkedMagazynYieldsByCity.
// ---------------------------------------------------------------------------

/** Mnożnik wpływu drewna z mapy: 1 + bonus×liczbaStolarni (addytywnie). */
export function stolarniaDrewnoMapInflowMult(
  stolarniaCount: number,
  bonusPerBuilding: number,
): number {
  const n = Math.max(0, Math.floor(stolarniaCount));
  return 1 + bonusPerBuilding * n;
}

/** floor(baza × mnożnik Stolarnii) — wpływ do magazynu państwa z mapy. */
export function applyStolarniaDrewnoMapInflow(
  baseDrewno: number,
  stolarniaCount: number,
  bonusPerBuilding: number,
): number {
  if (!Number.isFinite(baseDrewno) || baseDrewno <= 0) return 0;
  return Math.floor(baseDrewno * stolarniaDrewnoMapInflowMult(stolarniaCount, bonusPerBuilding));
}

/** Plony magazynowe z obrabianych pól (centrum miasta + 👤) — R-HEX-PLONY-MAGAZYN B. */
export interface WorkedMagazynYield {
  drewno: number;
  kamien: number;
  glina: number;
}

const ZERO_WORKED_MAGAZYN: WorkedMagazynYield = { drewno: 0, kamien: 0, glina: 0 };

/**
 * Suma drewno/kamień/glina z tileYield na każdym heksie cityWorkedTilesForEconomy.
 * Pełne plony terenu (terrain-yields + nakładki + bonusy pól ulepszeń w tileYield),
 * BEZ surowiec_ilosc_tura (to osobno w computeTerritoryResourceYieldByCity).
 */
export function computeWorkedMagazynYieldsByCity(
  cities: ReadonlyArray<Pick<City, 'id' | 'q' | 'r' | 'ownerId' | 'population'>>,
  map: GameMap,
  territoryNodes: readonly TerritoryNode[],
  /**
   * P-HEKS-SPOR-SASIAD: wynik `computeLostToNearerSiblingByCity(cities, map)` — gdy pominięty,
   * liczony WEWNĘTRZNIE (fallback), żeby wołanie bez tego argumentu (istniejące testy/
   * przyszli callerzy) dalej dawało poprawny wynik zamiast po cichu pomijać spór.
   * `advanceCityEconomy` przekazuje go jawnie (liczony RAZ na tick, patrz tam).
   */
  lostToSiblingByCity?: ReadonlyMap<string, ReadonlySet<string>>,
  /** R-WEB-IMPROVEMENT-ERA-SCALING-Q1: epoka właściciela (plony pól skalowane epoką). */
  resolveOwnerEra?: OwnerEraResolver,
): ReadonlyMap<string, WorkedMagazynYield> {
  const lostMap = lostToSiblingByCity ?? computeLostToNearerSiblingByCity(cities, map);
  const out = new Map<string, WorkedMagazynYield>();
  for (const city of cities) {
    const worked = cityWorkedTilesForEconomy(
      city as City, map, territoryNodes, lostMap.get(city.id), resolveOwnerEra?.(city.ownerId),
    );
    let drewno = 0;
    let kamien = 0;
    let glina = 0;
    for (const tile of worked) {
      const y = tileYield(tile);
      drewno += y.drewno;
      kamien += y.kamien;
      glina += y.glina;
    }
    if (drewno > 0 || kamien > 0 || glina > 0) {
      out.set(city.id, { drewno, kamien, glina });
    }
  }
  return out;
}

/** @deprecated alias — użyj computeWorkedMagazynYieldsByCity().drewno */
export function computeWorkedDrewnoByCity(
  cities: ReadonlyArray<Pick<City, 'id' | 'q' | 'r' | 'ownerId' | 'population'>>,
  map: GameMap,
  territoryNodes: readonly TerritoryNode[],
): ReadonlyMap<string, number> {
  const out = new Map<string, number>();
  for (const [id, y] of computeWorkedMagazynYieldsByCity(cities, map, territoryNodes)) {
    if (y.drewno > 0) out.set(id, y.drewno);
  }
  return out;
}

// ---------------------------------------------------------------------------
// ZADANIE 1 (Maciej 2026-07-23): upkeep Pracy civ-wide za ulepszenia terenu.
// Wariant B: bazowy koszt Pracy/turę PER OWNER (nie per-city -- płynie z
// globalnej puli produkcji cywilizacji) za KAŻDĄ trwałą warstwę z
// RESOURCE_UPKEEP_IMPROVEMENT_KEYS w terytorium właściciela. Koszt warstwy jest
// dodatkowo ważony epoką jej ulepszenia: Kamień ×1, Brąz ×2, Żelazo ×4.
// Ciągły koszt jest niezależny od obsadzenia pola ludnością.
// ---------------------------------------------------------------------------

/** Liczba ulepszeń płacących upkeep Pracy, per ownerId (civ-wide, nie per-city). */
export function countResourceUpkeepImprovementsByOwner(
  map: GameMap,
  territoryNodes: readonly TerritoryNode[],
): ReadonlyMap<number, number> {
  const out = new Map<number, number>();
  for (const hexKey of Object.keys(map.hexes)) {
    const hex = map.hexes[hexKey];
    if (!hex) continue;
    const impKeys = improvementKeysForHex(hex);
    if (!impKeys.length) continue;
    let n = 0;
    for (const key of impKeys) {
      if (RESOURCE_UPKEEP_IMPROVEMENT_KEYS.has(key)) n += 1;
    }
    if (n === 0) continue;
    const { q, r } = hex.coords;
    const owner = territoryOwnerAt(q, r, territoryNodes);
    if (owner == null) continue;
    out.set(owner, (out.get(owner) ?? 0) + n);
  }
  return out;
}

/** Koszt Pracy/turę/ulepszenie -- econ-params.json budynki.ulepszenie_surowcowe_upkeep_praca (placeholder=1). */
export function loadResourceImprovementUpkeepCost(
  data: GameData,
  difficulty: Difficulty,
): number {
  const raw = (data.econParams ?? {}) as unknown as RawConverterParamsJson;
  return loadThroughput(raw, 'ulepszenie_surowcowe_upkeep_praca', difficulty, 1);
}

/**
 * Praca/turę do odjęcia z globalnej puli produkcji cywilizacji (civ-wide), per
 * ownerId, za utrzymanie trwałych ulepszeń terenu tej tury. Brak wpisu / 0 = brak
 * ulepszeń płatnych u tego ownera. Odejmowanie i clamp do 0 -- odpowiedzialność
 * wołającego (main.ts: playerPracaPool / aiPracaPoolByOwner), nie tego modułu.
 */
export function computePracaUpkeepByOwner(
  map: GameMap,
  territoryNodes: readonly TerritoryNode[],
  data: GameData,
  difficulty: Difficulty,
): ReadonlyMap<number, number> {
  const cost = Math.max(0, loadResourceImprovementUpkeepCost(data, difficulty));
  const out = new Map<number, number>();
  for (const hexKey of Object.keys(map.hexes)) {
    const hex = map.hexes[hexKey];
    if (!hex) continue;
    const impKeys = improvementKeysForHex(hex);
    if (!impKeys.length) continue;
    const { q, r } = hex.coords;
    const owner = territoryOwnerAt(q, r, territoryNodes);
    if (owner == null) continue;
    let upkeep = 0;
    for (const key of impKeys) {
      if (!RESOURCE_UPKEEP_IMPROVEMENT_KEYS.has(key)) continue;
      upkeep += Math.max(
        0,
        Math.round(cost * terrainImprovementEraMultiplier(terrainImprovementEraForKey(key))),
      );
    }
    if (upkeep > 0) out.set(owner, (out.get(owner) ?? 0) + upkeep);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Runtime City -> EconomyCity adapter
// ---------------------------------------------------------------------------

/**
 * Build the EconomyCity input from a sparse runtime City.
 * `czyStolica` marks the owner's first city as their capital (no corruption).
 * `zdrowie` pre-computed per-city (WIRE 1); defaults to 0 for backward compat.
 * Buildings / specialists / production queue are empty in 13B.
 */
export function toEconomyCity(
  city: City,
  params: EconParams,
  isCapital: boolean,
  zdrowie: number = 0,
  buildings: { maSpichlerz?: boolean; maSpichlerzII?: boolean; maStudnia?: boolean; maAkwedukt?: boolean; maLaznia?: boolean } = {},
  ownerDefaultPodzial?: CityPodzialHandlu,
  ownerDefaultPodzialPracy?: CityPodzialPracy,
  ownerCivKey?: string | null,
): EconomyCity {
  const paramsFallback: CityPodzialHandlu = {
    procentNauka:    params.suwaakHandelNaukaDefault,
    procentPieniadz: params.suwaakHandelPieniadz,
    procentLuksus:   params.suwaakHandelLuksus,
  };
  const pracaParamsFallback: CityPodzialPracy = {
    procentBudynki: params.suwaakPracaBudynki,
  };
  return {
    id:              city.id,
    ludnosc:         city.population,
    civKey:          ownerCivKey ?? null,
    zdrowie,
    czyStolica:      isCapital,
  maSpichlerz:     buildings.maSpichlerz ?? false,
  maSpichlerzII:   buildings.maSpichlerzII ?? false,
  maStudnia:       buildings.maStudnia ?? false,
  maAkwedukt:      buildings.maAkwedukt ?? false,
  maLaznia:        buildings.maLaznia ?? false,
    magazynZywnosci: readCityFoodBufferFromCity(city),
    specjalisci:     [],
    kolejkaProdukcji: [],
    podziałHandlu: resolveCityPodzialHandlu(city, ownerDefaultPodzial, paramsFallback),
    // R-MIASTO-USTAWIENIA-GLOBALNE-VS-LOKALNE=A (Maciej 2026-08-09): global/override
    // wzorem podziałHandlu (empire-city-defaults.ts resolveCityPodzialPracy).
    podziałPracy: resolveCityPodzialPracy(city, ownerDefaultPodzialPracy, pracaParamsFallback),
  };
}

// ---------------------------------------------------------------------------
// WIRE 4: Oblezenie -- accessor + logika zegara glodu
// ---------------------------------------------------------------------------

/**
 * Bufor wzrostu (magazynZywnosci) — skalar >= 0 (patrz readCityFoodBuffer w economy-upkeep).
 */
export function readCityFoodBufferFromCity(city: Pick<City, 'magazynZywnosci'>): number {
  return readCityFoodBuffer(city.magazynZywnosci);
}

/** Próg bufora wzrostu: (20 + N × wsp.) × tempo kreatora × asymetria trudności. */
export function growthFoodThreshold(
  population: number,
  params: EconParams,
  pace: WzrostLudnosciPace = 'wysoki',
  ownerId: number = 0,
  difficulty: GameDifficulty = 'normal',
): number {
  const base = 20 + population * params.progWzrostuWspolczynnik; // Próg wzrostu — wartości finalne (baza 20, wsp. w econ-params)
  return applyPopulationGrowthThreshold(base, ownerId, pace, difficulty);
}

/**
 * Pojemność bufora wzrostu — co najmniej próg wzrostu, żeby cap < próg
 * nie blokował wzrostu przy małym napływie żywności/turę.
 */
export function growthFoodStorageCap(
  population: number,
  maSpichlerz: boolean,
  params: EconParams,
  storageParams: StorageParams,
  pace: WzrostLudnosciPace = 'wysoki',
  ownerId: number = 0,
  difficulty: GameDifficulty = 'normal',
): number {
  const base = foodStorageCapacity(maSpichlerz, storageParams);
  return Math.max(base, growthFoodThreshold(population, params, pace, ownerId, difficulty));
}

/**
 * getCityFood -- zwraca biezacy zapas zywnosci miasta.
 * Pole magazynZywnosci na runtime City jest skalarem (number | undefined).
 * Brak pola = magazyn pusty (0).
 *
 * Uzycie przez UNITS/SILNIK: getCityFood(city) zamiast city.magazynZywnosci ?? 0.
 */
export function getCityFood(city: City): number {
  return readCityFoodBufferFromCity(city);
}

// ---------------------------------------------------------------------------
// Per-turn tick
// ---------------------------------------------------------------------------

/** Result for a single city after one economy tick. */
export interface CityEconomyTick {
  cityId:         string;
  ownerId:        number;
  /** Owner civilization era used for era-scaled citizen food upkeep. */
  ownerEra?:      number;
  praca:          number;
  pieniadz:       number;  // po mnozniku Wealth (strumien do skarbca gracza)
  pieniadzBrutto: number;  // pieniadz przed mnoznikiem Wealth (z economy.ts)
  zywnoscNetto:   number;
  nauka:          number;
  luksus:         number;
  kultura:        number;
  ludnoscPrzed:   number;
  ludnoscPo:      number;
  wzrost:         boolean;
  ubytek:         boolean;
  zdrowie:        number;          // WIRE 1: obliczone zdrowie miasta
  doBudynkow:     number;          // WIRE 2: czesc Pracy na kolejke budynkow
  doPuli:         number;          // WIRE 2: czesc Pracy do puli globalnej
  wealthMnoznik:  number;          // WIRE 3: mnoznik podatku z Wealth
  wealthZadowolenie: number;       // WIRE 3: wklad do zadowolenia
  /** R7-C: nadwyżka Ceramiki po Spichlerzu → +Zadowolenie (miasto z Garncarnią). */
  garncarniaSurplusZadowolenie?: number;
  pieniadzZPracy: number;          // deprecated compatibility field; always 0
  /**
   * Handel E3: route proceeds credited separately from tax, corruption, sliders,
   * Mint and Wealth. Included once in `pieniadz` and separately exposed here for
   * the existing Handel breakdown. Includes the maritime city coefficient.
   */
  pieniadzZTras: number;
  // WIRE 4: oblezenie
  oblegany:       boolean;         // czy miasto bylo oblegane w tej turze
  obleganyGlod:   boolean;         // true gdy magazyn osiagnal 0 (ryzyko kapitulacji)
  magazynPoTurze: number;          // stan bufora wzrostu (magazynZywnosci) po turze
  /** B5-SPICH: miasto ma wybudowany Spichlerz (wpływa na zapasy państwa imperium). */
  maSpichlerz:    boolean;
  /** B-SPIC: tier II — cap 150, bufor 70%. */
  maSpichlerzII?: boolean;
  /** PYTANIE-84 U-5: tor Ceramiki aktywny w tym mieście (drain B6/B8). */
  spichlerzCeramika?: boolean;
  /** PYTANIE-84 U-5: tor Soli aktywny w tym mieście (drain B7). */
  spichlerzSol?: boolean;
  /** @deprecated PYTANIE-85 — suwak zastąpiony racjami. */
  procentRozwoj?: number;
  /** PYTANIE-85: produkcja brutto (teren + budynki). */
  zywnoscBrutto?: number;
  /** PYTANIE-85: koszt racji (pop × żywność/rację). */
  kosztRacji?: number;
  /** PYTANIE-85: bilans lokalny = brutto − racje. */
  bilansLokalny?: number;
  /** PYTANIE-85: poziom racji 1|2|3. */
  poziomRacji?: number;
  /** PYTANIE-85: łączny WZROST% (szacunek bez Szczęścia jeśli brak). */
  wzrostProcent?: number;
  /** PYTANIE-85: ułamkowy bufor wzrostu po turze. */
  wzrostUlamkowyPo?: number;
}

/** Aggregate of one full economy tick across all processed cities. */
export interface EconomyTickResult {
  perCity:        CityEconomyTick[];
  cities:         number;
  totalPraca:     number;
  totalPieniadz:  number;   // suma po mnoznikach Wealth
  totalNauka:     number;
  totalLuksus:    number;
  totalKultura:   number;
  totalZywnosc:   number;
  totalPracaPula: number;   // WIRE 2: suma doPuli ze wszystkich miast
  growth:         number;   // cities that grew this turn
  starved:        number;   // cities that lost population this turn
  /** Per-owner upkeep balance (buildings + units). Keyed by ownerId. */
  upkeepByOwner:  Map<number, UpkeepBalance>;
  /** Per-owner building resource upkeep (1/turę per koszt_surowce type). Keyed by ownerId. */
  resourceUpkeepByOwner: Map<number, Record<string, number>>;
  /**
   * R-WEB-UI-RESOURCE-SOURCE-LEDGER-SKAD-ZAPASY-Q1 (partia 1): dziennik źródeł zmian magazynu
   * państwa z tej tury, per owner (mapa z pipeline: teren, konwersja, wejścia, drain Spichlerza).
   * Tylko zapis -- nie wpływa na stan gry. Pusty dla productionForecastOnly.
   */
  resourceLedgerByOwner: Map<number, ResourceLedgerTurn>;
  /**
   * P-SUROWCE-BRAK-SZCZEGOLOW-ZUZYCIA (Maciej 2026-08-12): rozbicie `resourceUpkeepByOwner`
   * na dwa źródła, TĘ SAMĄ wartość, zanim zostaną scalone `addResourceCosts` — panel Surowców
   * (empireDetailPanel.ts „Zobacz szczegóły") czyta te dwie mapy zamiast przeliczać osobno.
   * Dla każdego ownera i surowca: `resourceUpkeepBuildingsByOwner[o][k] +
   * resourceUpkeepUnitsByOwner[o][k] === resourceUpkeepByOwner[o][k]` (dokładnie — to jest
   * ten sam wynik `totalBuildingResourceUpkeep`/`totalUnitResourceUpkeep` niżej, tylko
   * przechwycony PRZED `addResourceCosts`, nie osobne, mogące się rozjechać przeliczenie).
   * / EN: split of `resourceUpkeepByOwner` into its two source computations, captured BEFORE
   * they are merged via `addResourceCosts` — buildings[o][k] + units[o][k] === total[o][k]
   * exactly, by construction (same totalBuildingResourceUpkeep/totalUnitResourceUpkeep calls
   * below, not a second independent calculation).
   */
  resourceUpkeepBuildingsByOwner: Map<number, Record<string, number>>;
  /**
   * R-WEB-RESOURCE-BUILDING-ENABLE-TOGGLE-Q1: FAKTYCZNA produkcja konwerterow w TYM ticku (historia
   * ostatniej tury, nie prognoza): ownerId -> klucz surowca wyjsciowego -> sztuki wyprodukowane
   * (po ograniczeniach wejsc, przepustowosci i miejsca w magazynie). Wylaczone budynki nie licza sie.
   */
  converterProducedByOwner: Map<number, Record<string, number>>;
  /**
   * R-WEB-RESOURCE-BUILDING-PANEL-FORECAST-Q1: faktyczny dopływ Drewna/Kamienia z mapy w tym ticku
   * (po bonusie Stolarni / Warsztatu kamieniarskiego i po przycięciu do limitu magazynu) per owner.
   * Tylko odczyt dla panelu imperium -- zapas zmienia kod kredytowania, nie to pole.
   */
  rawInflowByOwner?: Map<number, Record<string, number>>;
  /** Analogiczne do `resourceUpkeepBuildingsByOwner`, tylko utrzymanie surowcowe jednostek. */
  resourceUpkeepUnitsByOwner: Map<number, Record<string, number>>;
  /**
   * ZADANIE 1 (Maciej 2026-07-23): Praca/turę do odjęcia z globalnej puli
   * produkcji cywilizacji (civ-wide -- playerPracaPool/aiPracaPoolByOwner w
   * main.ts) za utrzymanie ulepszeń surowcowych. Keyed by ownerId; brak wpisu = 0.
   * Silnik (turn-economy.ts) tylko OBLICZA -- odjęcie + clamp do 0 robi main.ts,
   * bo tylko tam istnieje realna pula Pracy (nie ma jej na City/EconomyTickResult).
   */
  pracaUpkeepByOwner: ReadonlyMap<number, number>;
}

export interface OwnerEconomySum {
  pieniadz: number;
  nauka: number;
  doPuli: number;
  praca: number;
  kultura: number;
  /** Handel E3: route cash component of `pieniadz` (breakdown UI). */
  pieniadzZTras: number;
}

/** Sum per-city tick yields for one owner (HUD / treasury — not econ.total*). */
export function sumEconomyForOwner(
  result: Pick<EconomyTickResult, 'perCity'>,
  ownerId: number,
): OwnerEconomySum {
  let pieniadz = 0;
  let nauka = 0;
  let doPuli = 0;
  let praca = 0;
  let kultura = 0;
  let pieniadzZTras = 0;
  for (const tk of result.perCity) {
    if (tk.ownerId !== ownerId) continue;
    pieniadz += tk.pieniadz;
    nauka += tk.nauka;
    doPuli += tk.doPuli;
    praca += tk.praca;
    kultura += tk.kultura;
    pieniadzZTras += tk.pieniadzZTras;
  }
  return { pieniadz, nauka, doPuli, praca, kultura, pieniadzZTras };
}

/**
 * HUD gracza — suma tylko z miast JEDNEGO ownera obecnych w `cities` (domyślnie
 * ownerId 0 -- zachowanie sprzed R-HOTSEAT-ETAP6C-ECONOMY-Q1, gdy parametr pominięty).
 * Bezpieczniejsze niż sam ownerId w ticku (ochrona przed starymi save / rozjazdem).
 * R-HOTSEAT-ETAP6C-ECONOMY-Q1: `ownerId` parametryzowalny -- wołający (main.ts) decyduje
 * per fotel (`isHuman`/`humanOwnerIds`), zamiast zaszytego literału `0`.
 */
export function sumEconomyForPlayerCities(
  result: Pick<EconomyTickResult, 'perCity'>,
  cities: ReadonlyArray<{ id: string; ownerId: number }>,
  ownerId = 0,
): OwnerEconomySum {
  const playerCityIds = new Set(
    cities.filter(c => c.ownerId === ownerId).map(c => c.id),
  );
  let pieniadz = 0;
  let nauka = 0;
  let doPuli = 0;
  let praca = 0;
  let kultura = 0;
  let pieniadzZTras = 0;
  for (const tk of result.perCity) {
    if (!playerCityIds.has(tk.cityId)) continue;
    pieniadz += tk.pieniadz;
    nauka += tk.nauka;
    doPuli += tk.doPuli;
    praca += tk.praca;
    kultura += tk.kultura;
    pieniadzZTras += tk.pieniadzZTras;
  }
  return { pieniadz, nauka, doPuli, praca, kultura, pieniadzZTras };
}

/**
 * SUROW-CIV-01 (Maciej 2026-07-24) -- czysty getter civ-wide capu surowca dla JEDNEGO
 * ownera, przeznaczony dla wywolujacych spoza advanceCityEconomy (UI licznik imperium,
 * przyszly handel/dyplomacja -- patrz komentarz w building-stock-cost.ts). Liczy Magazyny
 * ownera z builtByCity, wczytuje te same parametry co advanceCityEconomy.
 *
 * OWNERID-AGNOSTIC: formula identyczna dla gracza (ownerId=0) i kazdej cywilizacji AI --
 * jedyna zmienna to FAKTYCZNA liczba Magazynow tego konkretnego ownera.
 *
 * Zapas (stock) per typ: patrz ownerResourceStock / ownerResourceStockAll w
 * game/building-stock-cost.ts (dziala na tym samym `cities`, bez potrzeby builtByCity).
 */
/**
 * P-MAGAZYN-SKALOWANIE-EPOKA-Q1 (Maciej 2026-08-12): `era` (epoka CYWILIZACJI
 * WŁAŚCICIELA -- opcjonalny, domyślnie 1 -> mnożnik ×1, zachowanie identyczne
 * jak przed tą zmianą dla wywołań, które go nie podają) podwaja cap co epokę,
 * wzorem converterThroughputsForOwner/empireEpochForOwner w main.ts (PARYTET AI).
 */
export function ownerResourceCap(
  cities: ReadonlyArray<{ id: string; ownerId: number }>,
  builtByCity: ReadonlyMap<string, readonly string[]>,
  ownerId: number,
  data: GameData,
  difficulty: Difficulty = 'normal',
  era: number = 1,
): number {
  let magazynCount = 0;
  for (const c of cities) {
    if (c.ownerId !== ownerId) continue;
    if ((builtByCity.get(c.id) ?? []).includes('magazyn')) magazynCount++;
  }
  const rawEconParams = data.econParams as unknown as Parameters<typeof loadOwnerStorageParams>[0];
  const params = loadOwnerStorageParams(rawEconParams, difficulty);
  return ownerResourceCapacityPerType(magazynCount, params, era);
}

/**
 * Advance the economy for every city by one turn.
 *
 * For each city this:
 *   1. Adapts the runtime City -> EconomyCity (with computed health WIRE 1).
 *   2. Computes per-turn yields from worked terrain (cityYieldPerTurn).
 *   3. Applies Wealth tick per city: luksus -> advanceWealth -> mnoznik (WIRE 3).
 *   4. Applies splitPraca: splits Praca into doBudynkow/doPuli (WIRE 2).
 *   5. Applies growthMult (7.4): scales food inflow before populationGrowth.
 *   6. WIRE 4 -- oblezenie: gdy city.oblegane=true pomija dochod zywnosci z pol,
 *      odejmuje (population+garnizon) od magazynu, clamp do 0, brak wzrostu populacji.
 *      Gdy city.oblegane=false/undefined -- zachowanie BEZ ZMIAN (pelna compat).
 *   7. Applies population growth/starvation from net food (populationGrowth).
 *   8. Writes population + magazynZywnosci back onto the runtime City.
 *
 * Mutates the City objects in `cities` (population, magazynZywnosci, wealthState).
 * Returns the aggregate for the HUD.
 *
 * @param cities          runtime cities (mutated in place)
 * @param map             world map (read-only)
 * @param data            loaded game data (econ params, society params)
 * @param difficulty      difficulty level (default 'normal')
 * @param econUnits       units for food/upkeep accounting
 * @param growthMultByCity optional growthMult map from order.ts (order lane)
 * @param orderMultByCity optional yield mults from order.ts (B2-Q6; następna tura jak growthMult)
 * @param builtByCity     optional map cityId->string[] of built building ids
 * @param playerEra       current era of the player (for Wealth cap/prog)
 * @param ownerCivByOwnerId optional map ownerId -> civ key (ikonaId); enables per-cyw Handel->Pieniadz mnoznik
 */
/** Minimal unit info needed by the economy tick for food/upkeep accounting. */
export interface EconUnit {
  ownerId: number;
  typeId:  string;
  camping: boolean;
  /** C-GLOD-Q2=B (Maciej 2026-07-26): true = unit stoi na WŁASNYM terytorium
   *  (mnożnik zużycia żywności x1,0), false = poza (x2,0). Brak pola = domyślnie
   *  własne terytorium -- patrz UnitFoodLike w economy-upkeep.ts. */
  onOwnTerritory?: boolean;
}

export type OwnerEraResolver = (ownerId: number) => number;
export type OwnerTechResolver = (ownerId: number) => ReadonlySet<string>;
/**
 * PYTANIE 83=B (Maciej 2026-07-25) + PYTANIE-77-DOP=B (2026-07-27): dostęp do złota
 * per owner — wołający liczy TO RAZ PER OWNER PER TICK (memoizowany resolver),
 * łącząc dostęp natywny ORAZ grant handlowy ORAZ łaskę 1 tury po utracie
 * (mennica-zloto-grace.ts / main.ts prepareMennicaZlotoGraceForTick).
 */
export type OwnerZlotoAccessResolver = (ownerId: number) => boolean;

/** PYTANIE-84: aktywne etykiety surowców imperium (źródła terenowe + granty handlowe). */
export type OwnerActiveLabelsResolver = (ownerId: number) => readonly string[];

/** PYTANIE-84: suma City.surowce po imperium (magazyn państwa per typ). */
export type OwnerEmpireStockResolver = (ownerId: number) => Readonly<Record<string, number>>;

/** PYTANIE-84 U-10: ostatni tick — bonus wojska z Soli (≥1 Spichlerz II płaci). */
let _spichlerzSolArmyByOwner = new Map<number, boolean>();
/** Miasta z aktywną Solią w tym ticku (garnizon ½ żywności U-10B). */
let _spichlerzSolCityIdsByOwner = new Map<number, ReadonlySet<string>>();

export function spichlerzSolArmyBonusActive(ownerId: number): boolean {
  return _spichlerzSolArmyByOwner.get(ownerId) ?? false;
}

export function spichlerzSolPayingCityIds(ownerId: number): ReadonlySet<string> {
  return _spichlerzSolCityIdsByOwner.get(ownerId) ?? new Set<string>();
}

/**
 * R-WEB-CITYSTATE-ARMY-FOOD-DIFFICULTY-Q1: resolver parametrów utrzymania żywności
 * WG WŁAŚCICIELA (miasto-państwo -> cityStateDifficulty, reszta -> trudność menu).
 * Ustawiany raz przez main.ts. Brak resolvera (testy, stare wywołania) = dotychczasowe
 * zachowanie: używany jest parametr `upkeep` przekazany przez wołającego.
 */
let _armyFoodUpkeepResolver: ((ownerId: number) => UpkeepParams) | null = null;

export function setArmyFoodUpkeepResolver(
  resolver: ((ownerId: number) => UpkeepParams) | null,
): void {
  _armyFoodUpkeepResolver = resolver;
}

/**
 * Koszt żywności armii z mnożnikami Spichlerza II / Sól (U-10B).
 * Wołający musi przekazać inGarnizon + garrisonCityId na jednostkach garnizonu.
 * R-WEB-CITYSTATE-ARMY-FOOD-DIFFICULTY-Q1: gdy zainstalowano `setArmyFoodUpkeepResolver`,
 * zużycie jednostek właściciela liczy się z JEGO poziomu trudności (parametr `upkeep`
 * jest wtedy tylko fallbackiem). Dla gracza i AI wynik identyczny jak dotąd.
 */
export function militaryFoodConsumptionWithSpichlerz(
  units: ReadonlyArray<EconUnit & { inGarnizon?: boolean; garrisonCityId?: string }>,
  ownerId: number,
  upkeep: UpkeepParams,
  foodTable: UnitFoodTable = {},
  opts?: {
    solArmyOverride?: boolean;
    solCityIdsOverride?: ReadonlySet<string>;
    /** R-WEB-ECONOMY-UNIT-UPKEEP-COST-PACE-MULT-Q1: tempo „Koszty jednostek" (domyślnie Niski ×1). */
    kosztJednostekPace?: KosztJednostekPace;
  },
): number {
  const solArmy = opts?.solArmyOverride ?? spichlerzSolArmyBonusActive(ownerId);
  const solCities = opts?.solCityIdsOverride ?? spichlerzSolPayingCityIds(ownerId);
  const upkeepForOwner = _armyFoodUpkeepResolver ? _armyFoodUpkeepResolver(ownerId) : upkeep;
  let sum = 0;
  for (const u of units) {
    if (u.ownerId !== ownerId) continue;
    const base = unitFoodPerTurn(u, upkeepForOwner, foodTable, paceUtrzymaniaWlasciciela(ownerId, opts?.kosztJednostekPace ?? 'niski'));
    const mult = spichlerzArmyFoodCostMultiplier({
      solArmyBonusActive: solArmy,
      onOwnTerritory: u.onOwnTerritory ?? true,
      isGarrisonInSolCity: !!(u.inGarnizon && u.garrisonCityId && solCities.has(u.garrisonCityId)),
    });
    sum += base * mult;
  }
  return sum;
}

function resolveSpichlerzForCity(
  cities: ReadonlyArray<City>,
  ownerId: number,
  builtIds: readonly string[],
  dryRun: boolean,
  drainParams: SpichlerzDrainParams,
): SpichlerzCityBonusState {
  const drain = paySpichlerzDrainForCity(cities, ownerId, builtIds, dryRun, drainParams);
  return resolveSpichlerzCityBonusState(builtIds, drain);
}

/** Symulacja puli Ceramiki po drainach Spichlerzy w imperium (dry-run, bez mutacji). */
function simulateCeramikaAfterSpichlerzDrains(
  cities: ReadonlyArray<City>,
  ownerId: number,
  builtByCity: ReadonlyMap<string, readonly string[]>,
  drainParams: SpichlerzDrainParams,
): number {
  let ceramika = ownerResourceStock(cities, ownerId, 'ceramika');
  for (const city of cities) {
    if (city.ownerId !== ownerId) continue;
    const builtIds = builtByCity.get(city.id) ?? [];
    const hasSpichlerz = cityHasSpichlerzBuilding(builtIds);
    const ceramikaAmount = spichlerzCeramikaDrainAmount(builtIds, drainParams);
    if (hasSpichlerz && ceramika >= ceramikaAmount) {
      ceramika -= ceramikaAmount;
    }
  }
  return ceramika;
}

/**
 * Preview counterpart of the runtime resource pipeline.  Runtime runs
 * converters before the Spichlerz drain, so a Garncarnia can create the
 * Ceramika that keeps the Spichlerz active in the same turn.  The HUD preview
 * must inspect that same post-production snapshot; looking only at the stock
 * at function entry creates a one-turn preview/runtime split.
 */
function simulateResourcePipelineForPreview(
  cities: ReadonlyArray<City>,
  map: GameMap,
  builtByCity: ReadonlyMap<string, readonly string[]>,
  data: GameData,
  difficulty: Difficulty,
  playerEra: number,
  territoryNodes: readonly TerritoryNode[],
  resolveOwnerEra: OwnerEraResolver | undefined,
  resolveOwnerActiveLabels: OwnerActiveLabelsResolver | undefined,
  resolveOwnerEmpireStock: OwnerEmpireStockResolver | undefined,
  resolveOwnerZlotoAccess: OwnerZlotoAccessResolver,
): {
  spichlerzByCity: Map<string, SpichlerzCityBonusState>;
  ceramikaByOwner: Map<number, number>;
} {
  const raw = data.econParams as unknown as RawConverterParamsJson;
  const spichlerzDrainParams = loadSpichlerzDrainParams(raw, difficulty);
  const ownerIds = new Set(cities.map(city => city.ownerId));
  const storageParams = loadOwnerStorageParams(
    raw as unknown as Parameters<typeof loadOwnerStorageParams>[0],
    difficulty,
  );
  const magazynCountByOwner = new Map<number, number>();
  for (const city of cities) {
    for (const id of builtByCity.get(city.id) ?? []) {
      if (id === 'magazyn') {
        magazynCountByOwner.set(city.ownerId, (magazynCountByOwner.get(city.ownerId) ?? 0) + 1);
      }
    }
  }
  const eraForOwner = (ownerId: number): number => resolveOwnerEra
    ? resolveOwnerEra(ownerId)
    : legacyEraForOwner(ownerId, playerEra);
  const capForOwner = (ownerId: number): number => ownerResourceCapacityPerType(
    magazynCountByOwner.get(ownerId) ?? 0,
    storageParams,
    eraForOwner(ownerId),
  );
  const throughputsForOwner = (ownerId: number): Record<string, number> => {
    const era = eraForOwner(ownerId);
    return converterThroughputsForEra(
      (recipe, ownerEra) => {
        const eraParamKey = converterThroughputEraParamKey(recipe, ownerEra);
        return loadThroughput(raw, eraParamKey ?? recipe.throughputParamKey, difficulty, recipe.throughputFallback);
      },
      era,
    );
  };

  // Keep preview's pre-converter inflow identical to tickEmpireResourcePipeline:
  // both territory improvements and the current worked tiles credit the shared
  // owner pool before Garncarnia/Cegielnia run.  This is deliberately computed
  // from snapshots so preview remains read-only.
  const lostToSiblingByCity = computeLostToNearerSiblingByCity(cities, map);
  const territoryResourceByCity = computeTerritoryResourceYieldByCity(
    cities,
    map,
    territoryNodes,
    resolveOwnerEra ?? ((ownerId: number) => legacyEraForOwner(ownerId, playerEra)),
  );
  const workedMagazynByCity = computeWorkedMagazynYieldsByCity(
    cities, map, territoryNodes, lostToSiblingByCity, eraForOwner,
  );
  const stolarniaCountByOwner = new Map<number, number>();
  const kamieniarskiCountByOwner = new Map<number, number>();
  for (const city of cities) {
    const builtIds = builtByCity.get(city.id) ?? [];
    const activeBuiltIds = runtimeActiveBuiltIdsForCity(
      builtIds,
      city.ownerId,
      resolveOwnerActiveLabels,
      resolveOwnerEmpireStock,
      resolveOwnerZlotoAccess,
    );
    if (activeBuiltIds.includes('stolarnia')) {
      stolarniaCountByOwner.set(city.ownerId, (stolarniaCountByOwner.get(city.ownerId) ?? 0) + 1);
    }
    if (activeBuiltIds.includes('kamieniarski')) {
      kamieniarskiCountByOwner.set(city.ownerId, (kamieniarskiCountByOwner.get(city.ownerId) ?? 0) + 1);
    }
  }
  const stolarniaBonusDrewnaCiv = loadThroughput(
    raw, 'budynek_stolarnia_bonus_drewna_civ', difficulty, 0.10,
  );
  const kamieniarskiBonusKamieniaCiv = loadThroughput(
    raw, 'budynek_kamieniarski_bonus_kamienia_civ', difficulty, 0.10,
  );

  // Match tickEmpireResourcePipeline's converter order and runtime gates, but
  // keep the result local so preview remains read-only.
  const spichlerzByCity = new Map<string, SpichlerzCityBonusState>();
  const ceramikaByOwner = new Map<number, number>();
  for (const ownerId of ownerIds) {
    let pool = { ...ownerResourceStockAll(cities, ownerId) };
    const cap = capForOwner(ownerId);
    for (const city of cities) {
      if (city.ownerId !== ownerId) continue;
      const terrYield = territoryResourceByCity.get(city.id);
      const worked = workedMagazynByCity.get(city.id) ?? ZERO_WORKED_MAGAZYN;
      const kamienMult = 1 + kamieniarskiBonusKamieniaCiv
        * (kamieniarskiCountByOwner.get(ownerId) ?? 0);
      const credit = (key: TerritoryResourceKey, rawAmount: number | undefined, mult = 1): void => {
        if (rawAmount == null || !(rawAmount > 0)) return;
        const current = pool[key] ?? 0;
        pool[key] = Math.min(cap, current + Math.floor(rawAmount * mult));
      };
      const drewnoMapBase = (terrYield?.drewno ?? 0) + worked.drewno;
      const drewnoCredit = applyStolarniaDrewnoMapInflow(
        drewnoMapBase,
        stolarniaCountByOwner.get(ownerId) ?? 0,
        stolarniaBonusDrewnaCiv,
      );
      if (drewnoCredit > 0) credit('drewno', drewnoCredit);
      credit('kamien', (terrYield?.kamien ?? 0) + worked.kamien, kamienMult);
      credit('glina', (terrYield?.glina ?? 0) + worked.glina);
      // Keep every non-worked territory resource in preview, matching the
      // runtime creditTerritory calls below. These resources feed the shared
      // owner pool and, in particular, Sól gates Spichlerz II.
      if (terrYield) {
        credit('ruda', terrYield.ruda);
        credit('ruda_zelaza', terrYield.ruda_zelaza);
        credit('ruda_cyny', terrYield.ruda_cyny);
        credit('sol', terrYield.sol);
        credit('zloto', terrYield.zloto);
        credit('kon', terrYield.kon);
      }
    }
    for (const city of cities) {
      if (city.ownerId !== ownerId) continue;
      const builtIds = builtByCity.get(city.id) ?? [];
      const activeBuiltIds = runtimeActiveBuiltIdsForCity(
        builtIds,
        ownerId,
        resolveOwnerActiveLabels,
        resolveOwnerEmpireStock,
        resolveOwnerZlotoAccess,
        pool,
      );
      const recipes = DEFAULT_CONVERTER_RECIPES.filter(recipe =>
        activeBuiltIds.includes(converterBuildingIdForRecipe(recipe)),
      );
      if (recipes.length === 0) continue;
      pool = runConverters(recipes, pool, throughputsForOwner(ownerId), () => capForOwner(ownerId)).stores;
    }
    // Runtime consumes the shared owner pool once per city, in city order.
    // Keep the same order here so multiple Spichlerze do not all inspect the
    // same pre-drain stock and incorrectly receive the same active state.
    for (const city of cities) {
      if (city.ownerId !== ownerId) continue;
      const builtIds = builtByCity.get(city.id) ?? [];
      const hasI = builtIds.includes('spichlerz');
      const hasII = builtIds.includes('spichlerz_ii');
      if (!hasI && !hasII) {
        spichlerzByCity.set(city.id, resolveSpichlerzCityBonusState(builtIds, {
          ceramikaPaid: false,
          solPaid: false,
        }));
        continue;
      }
      const ceramikaAmount = spichlerzCeramikaDrainAmount(builtIds, spichlerzDrainParams);
      const ceramikaPaid = (pool.ceramika ?? 0) >= ceramikaAmount;
      const solPaid = hasII && (pool.sol ?? 0) >= spichlerzDrainParams.solII;
      if (ceramikaPaid) pool.ceramika = (pool.ceramika ?? 0) - ceramikaAmount;
      if (solPaid) pool.sol = (pool.sol ?? 0) - spichlerzDrainParams.solII;
      spichlerzByCity.set(city.id, resolveSpichlerzCityBonusState(builtIds, {
        ceramikaPaid,
        solPaid,
      }));
    }
    ceramikaByOwner.set(ownerId, pool.ceramika ?? 0);
  }
  return { spichlerzByCity, ceramikaByOwner };
}

/** R-GARNCARNIA-CERAMIKA-SZCZESCIE-111-Q1: +1 z dostępu do Ceramiki per miasto z Garncarnią. */
export function computeGarncarniaSurplusZadowolenieByOwner(
  cities: ReadonlyArray<City>,
  builtByCity: ReadonlyMap<string, readonly string[]>,
  /** true po tickEmpireResourcePipeline (drain już w puli); false w podglądzie HUD. */
  stockAlreadyDrained: boolean,
  drainParams: SpichlerzDrainParams,
): Map<number, number> {
  const out = new Map<number, number>();
  const ownerIds = new Set(cities.map(c => c.ownerId));
  for (const ownerId of ownerIds) {
    let maGarncarnie = false;
    for (const city of cities) {
      if (city.ownerId !== ownerId) continue;
      if ((builtByCity.get(city.id) ?? []).includes('garncarnia')) {
        maGarncarnie = true;
        break;
      }
    }
    const ceramikaAfter = stockAlreadyDrained
      ? ownerResourceStock(cities, ownerId, 'ceramika')
      : simulateCeramikaAfterSpichlerzDrains(cities, ownerId, builtByCity, drainParams);
    const { zadowolenieBonus } = computeGarncarniaSurplusBonus({
      ceramikaPoDrainSpichlerza: ceramikaAfter,
      maGarncarnie,
      efekt: 'zadowolenie',
      zadowolenieNaSztuke: 1,
    });
    out.set(ownerId, zadowolenieBonus);
  }
  return out;
}

/** PYTANIE-85: bilans żywności miasta (brutto − racje). */
export function computeCityFoodBalanceV85(
  zywnoscBrutto: number,
  population: number,
  city: Pick<City, 'poziomRacji' | 'procentRozwoj'>,
  rationParams: RationParams,
  spichlerzState?: SpichlerzCityBonusState,
  ownerEra = 1,
): { kosztRacji: number; bilansLokalny: number; poziomRacji: number } {
  const poziomRacji = getCityRationLevel(city);
  const kosztRacji = computeCityRationCost(
    population,
    poziomRacji,
    rationParams,
    spichlerzState,
    ownerEra,
  );
  return {
    kosztRacji,
    bilansLokalny: zywnoscBrutto - kosztRacji,
    poziomRacji,
  };
}

/** SPICH-AUTO-Q1: przelicz koszt racji / bilans lokalny po zmianie poziomRacji (bez pełnego ticku). */
export function recomputeCityFoodBalancesInEcon(
  perCity: CityEconomyTick[],
  cities: City[],
  rationParams: RationParams,
  spichlerzByCity?: ReadonlyMap<string, SpichlerzCityBonusState>,
): void {
  const cityById = new Map(cities.map(c => [c.id, c]));
  for (const tick of perCity) {
    const city = cityById.get(tick.cityId);
    if (!city) continue;
    const spichlerz = spichlerzByCity?.get(tick.cityId) ?? {
      ceramikaActive: tick.spichlerzCeramika ?? false,
      solActive: tick.spichlerzSol ?? false,
      maSpichlerzPop: tick.maSpichlerz ?? false,
      maSpichlerzIIPop: tick.maSpichlerzII ?? false,
    };
    const produkcja = tick.zywnoscBrutto
      ?? Math.max(0, (tick.zywnoscNetto ?? 0) + (tick.kosztRacji ?? 0));
    const foodBal = computeCityFoodBalanceV85(
      produkcja,
      city.population,
      city,
      rationParams,
      spichlerz,
      tick.ownerEra ?? 1,
    );
    tick.kosztRacji = foodBal.kosztRacji;
    tick.bilansLokalny = foodBal.bilansLokalny;
    tick.zywnoscNetto = foodBal.bilansLokalny;
    tick.poziomRacji = foodBal.poziomRacji;
  }
}

/** Odśwież totalZywnosc w wyniku ticku po zmianie bilansów lokalnych. */
export function refreshEconomyFoodTotals(result: EconomyTickResult): void {
  let total = 0;
  for (const tick of result.perCity) {
    total += tick.bilansLokalny ?? tick.zywnoscNetto ?? 0;
  }
  result.totalZywnosc = total;
}

function runtimeActiveBuiltIdsForCity(
  builtIds: readonly string[],
  ownerId: number,
  resolveOwnerActiveLabels: OwnerActiveLabelsResolver | undefined,
  resolveOwnerEmpireStock: OwnerEmpireStockResolver | undefined,
  resolveOwnerZlotoAccess: OwnerZlotoAccessResolver | undefined,
  empireStockOverride?: Readonly<Record<string, number>>,
): readonly string[] {
  if (!resolveOwnerActiveLabels) return builtIds;
  const gateOptions: BuildingRuntimeGateOptions = {
    ownerId,
    resolveOwnerZlotoAccess,
  };
  return filterRuntimeActiveBuiltIds(
    builtIds,
    resolveOwnerActiveLabels(ownerId),
    empireStockOverride ?? resolveOwnerEmpireStock?.(ownerId),
    gateOptions,
  );
}

/**
 * PYTANIE-84 R1/R2/R3/Q5 — rdzeń magazynu państwa (przed plonami miast, po reconcile cap z poprzedniej tury):
 *   (1) wpływ z mapy → pula imperium (Stolarnia/Warsztat mnożą drewno/kamień — D2);
 *   (2) konwertery / odlewnie czytają i zapisują wspólną pulę (ownerResourceStockAll);
 *   (3) Spichlerz drain B6/B7/B8 (U-5/U-11) — przed plonami tej tury (R2).
 *
 * HANDOFF main.ts: wołający advanceCityEconomy bez zmian — pipeline wewnątrz ticku.
 */
/** Rekord tury księgi dla ownera (tworzy przy pierwszym zapisie). Brak mapy = null (bez księgi). */
function ledgerTurnFor(
  ledgerOut: Map<number, ResourceLedgerTurn> | undefined,
  ownerId: number,
): ResourceLedgerTurn | null {
  if (!ledgerOut) return null;
  let turn = ledgerOut.get(ownerId);
  if (!turn) {
    turn = createLedgerTurn();
    ledgerOut.set(ownerId, turn);
  }
  return turn;
}

export function tickEmpireResourcePipeline(
  cities: City[],
  builtByCity: ReadonlyMap<string, readonly string[]>,
  territoryResourceByCity: TerritoryResourceYieldByCity,
  workedMagazynByCity: ReadonlyMap<string, WorkedMagazynYield>,
  stolarniaCountByOwner: ReadonlyMap<number, number>,
  kamieniarskiCountByOwner: ReadonlyMap<number, number>,
  stolarniaBonusDrewnaCiv: number,
  kamieniarskiBonusKamieniaCiv: number,
  /**
   * P-KONWERTERY-PRZEPUSTOWOSC-Q1 (Maciej 2026-08-12): funkcja, nie stała mapa --
   * Garncarnia skaluje cykle +10% bazy/epokę, Cegielnia WYJŚCIE ×(1+0,5·(e−1)) (epoka WŁAŚCICIELA konwertera (owner
   * to zwykły parametr, PARYTET AI: identyczna funkcja dla ownerId=0 i AI). Wołana
   * raz na ownera w pętli Faza 2 niżej.
   */
  converterThroughputsForOwner: (ownerId: number) => Record<string, number>,
  ownerResourceCapFor: (ownerId: number) => number,
  resolveOwnerActiveLabels: OwnerActiveLabelsResolver | undefined,
  resolveOwnerZlotoAccess: OwnerZlotoAccessResolver | undefined,
  /** R-WEB-SPICHLERZ-DRAIN-KEYS-Q1: zużycie Spichlerza z econ-params (wg trudności). Wymagane — bez domyślnej wartości. */
  spichlerzDrainParams: SpichlerzDrainParams,
  /** R-WEB-RESOURCE-BUILDING-ENABLE-TOGGLE-Q1: wypelniane faktyczna produkcja konwerterow (historia ticku). */
  producedOut?: Map<number, Record<string, number>>,
  /** R-WEB-RESOURCE-BUILDING-PANEL-FORECAST-Q1: wypelniany faktyczny dopyw Drewna/Kamienia z mapy (po cap). */
  inflowOut?: Map<number, Record<string, number>>,
  /**
   * R-WEB-RESOURCE-BUILDING-PANEL-FORECAST-Q1: tylko prognoza -- konczy po Fazie 2 (produkcja),
   * PRZED Faza 3 (drain Spichlerza zapisuje stan modulu `_spichlerz*`). Wolacy podaje KLON miast.
   */
  stopAfterProduction?: boolean,
  /** R-WEB-UI-RESOURCE-BUILDING-UTILIZATION-PERCENT-Q1: cityId -> buildingId -> wykorzystanie mocy konwertera w tym ticku. */
  utilizationOut?: Map<string, Record<string, ConverterBuildingUtilization>>,
  /**
   * R-WEB-UI-RESOURCE-SOURCE-LEDGER-SKAD-ZAPASY-Q1: dziennik źródeł (tylko zapis, bez wpływu na stan).
   * Suma przepływów per surowiec = zmiana magazynu państwa tej tury (test: resource-ledger-test.cjs).
   */
  ledgerOut?: Map<number, ResourceLedgerTurn>,
  /** Etykieta budynku po polsku do dziennika (fallback: identyfikator). */
  buildingLabelOf?: (buildingId: string) => string,
  /** R-WEB-UI-RESOURCE-SOURCE-LEDGER-SKAD-ZAPASY-Q1 (runda 5): sól per Warzelnia (heks) per miasto -- tylko dziennik. */
  solBreakdownByCity?: Map<string, Array<{ hexKey: string; amount: number }>>,
): Map<string, SpichlerzCityBonusState> {
  const ownerIds = new Set(cities.map(c => c.ownerId));
  const labelOf = (id: string): string => buildingLabelOf?.(id) ?? id;

  // Faza 1 (R2): wpływ z mapy do magazynu państwa — przed konwerterami.
  for (const city of cities) {
    const terrYield = territoryResourceByCity.get(city.id);
    const worked = workedMagazynByCity.get(city.id) ?? ZERO_WORKED_MAGAZYN;
    const ownerId = city.ownerId;
    const cap = ownerResourceCapFor(ownerId);
    const stolarniaCount = stolarniaCountByOwner.get(ownerId) ?? 0;
    const kamienMult = 1 + kamieniarskiBonusKamieniaCiv * (kamieniarskiCountByOwner.get(ownerId) ?? 0);
    const ledgerTurn = ledgerTurnFor(ledgerOut, ownerId);
    const recordTerrain = (resourceKey: string, got: number): void => {
      if (ledgerTurn) {
        // Sól pochodzi WYŁĄCZNIE z Warzelni soli (territoryResourceYieldForImprovement) —
        // osobne źródło „Warzelnia (<miasto>)” zamiast ogólnego „Teren i plony z mapy”.
        if (resourceKey === 'sol') {
          // Rozbicie PER BUDYNEK (heks Warzelni): `got` (po capie) przydzielane kolejno do
          // ulepszeń miasta; suma = got, więc księga nadal zgodna z magazynem.
          const parts = solBreakdownByCity?.get(city.id) ?? [];
          let remaining = got;
          for (let i = 0; i < parts.length && remaining > 0; i++) {
            const part = parts[i];
            if (!part) break;
            const take = i === parts.length - 1 ? remaining : Math.min(part.amount, remaining);
            recordLedgerFlow(
              ledgerTurn,
              resourceKey,
              `warzelnia|${part.hexKey}`,
              { kind: 'warzelnia', label: `Warzelnia (${city.name})` },
              take,
            );
            remaining -= take;
          }
          if (remaining > 0) {
            recordLedgerFlow(
              ledgerTurn,
              resourceKey,
              `warzelnia|${city.id}`,
              { kind: 'warzelnia', label: `Warzelnia (${city.name})` },
              remaining,
            );
          }
          return;
        }
        recordLedgerFlow(
          ledgerTurn,
          resourceKey,
          `teren|${city.id}`,
          { kind: 'teren', label: `Teren i plony z mapy (${city.name})` },
          got,
        );
      }
    };

    const creditTerritory = (key: TerritoryResourceKey, raw: number | undefined, mult = 1): void => {
      if (raw == null || !(raw > 0)) return;
      const got = creditOwnerResourceStock(cities, ownerId, key, Math.floor(raw * mult), cap);
      recordTerrain(key, got);
      if (inflowOut && key === 'kamien') {
        const acc = inflowOut.get(ownerId) ?? {};
        acc.kamien = (acc.kamien ?? 0) + got;
        inflowOut.set(ownerId, acc);
      }
    };

    // R-HEX-PLONY-MAGAZYN B: ulepszenie (terrYield) + plony terenu z 👤 (worked) addytywnie.
    const drewnoMapBase = (terrYield?.drewno ?? 0) + worked.drewno;
    const drewnoCredit = applyStolarniaDrewnoMapInflow(
      drewnoMapBase,
      stolarniaCount,
      stolarniaBonusDrewnaCiv,
    );
    if (drewnoCredit > 0) {
      const got = creditOwnerResourceStock(cities, ownerId, 'drewno', drewnoCredit, cap);
      // Część ponad bazę mapy = bonus Stolarni (dziennik: osobne źródło). Przy ucięciu capem
      // bonus liczony jest pierwszy; reszta to plon terenu. Suma nadal = got (księga zgodna).
      const stolarniaBonusPart = Math.max(0, drewnoCredit - drewnoMapBase);
      const stolarniaGot = Math.min(got, stolarniaBonusPart);
      recordTerrain('drewno', got - stolarniaGot);
      if (stolarniaGot > 0 && ledgerTurn) {
        recordLedgerFlow(
          ledgerTurn,
          'drewno',
          `stolarnia|${city.id}`,
          { kind: 'stolarnia', label: `Stolarnia (${city.name})` },
          stolarniaGot,
        );
      }
      if (inflowOut) {
        const acc = inflowOut.get(ownerId) ?? {};
        acc.drewno = (acc.drewno ?? 0) + got;
        inflowOut.set(ownerId, acc);
      }
    }

    const kamienMapBase = (terrYield?.kamien ?? 0) + worked.kamien;
    creditTerritory('kamien', kamienMapBase, kamienMult);

    const glinaMapBase = (terrYield?.glina ?? 0) + worked.glina;
    creditTerritory('glina', glinaMapBase);

    if (!terrYield) continue;
    creditTerritory('ruda', terrYield.ruda);
    creditTerritory('ruda_zelaza', terrYield.ruda_zelaza);
    creditTerritory('ruda_cyny', terrYield.ruda_cyny);
    creditTerritory('sol', terrYield.sol);
    creditTerritory('zloto', terrYield.zloto);
    creditTerritory('kon', terrYield.kon);
  }

  // Faza 2 (R2/Q5): budynki przetwórcze / odlewnie ze skarbca państwa (R3=B).
  for (const ownerId of ownerIds) {
    const cap = ownerResourceCapFor(ownerId);
    let pool: Record<string, number> = { ...ownerResourceStockAll(cities, ownerId) };
    // P-KONWERTERY-PRZEPUSTOWOSC-Q1: przepustowość TEGO ownera (Cegielnia/Garncarnia
    // skalowane epoką właściciela, Odlewnie płaskie) -- liczona raz/ownera, nie/miasto.
    const ownerThroughputs = converterThroughputsForOwner(ownerId);

    for (const city of cities) {
      if (city.ownerId !== ownerId) continue;
      const builtIds = builtByCity.get(city.id) ?? [];
      const runtimeBuiltIds = runtimeActiveBuiltIdsForCity(
        builtIds,
        ownerId,
        resolveOwnerActiveLabels,
        undefined,
        resolveOwnerZlotoAccess,
        pool,
      );
      const activeRecipes = DEFAULT_CONVERTER_RECIPES.filter(r =>
        runtimeBuiltIds.includes(converterBuildingIdForRecipe(r)),
      );
      if (activeRecipes.length === 0) continue;

      const convResult = runConverters(
        activeRecipes,
        pool,
        ownerThroughputs,
        () => cap,
      );
      pool = convResult.stores;
      if (utilizationOut) {
        const byBuilding = new Map<string, ConvertResult[]>();
        for (const recipe of activeRecipes) {
          const res = convResult.perBuilding[recipe.id];
          if (!res) continue;
          const bid = converterBuildingIdForRecipe(recipe);
          const arr = byBuilding.get(bid) ?? [];
          arr.push(res);
          byBuilding.set(bid, arr);
        }
        const rec: Record<string, ConverterBuildingUtilization> = {};
        for (const [bid, arr] of byBuilding) rec[bid] = summarizeBuildingUtilization(arr);
        utilizationOut.set(city.id, rec);
      }
      if (producedOut) {
        const acc = producedOut.get(ownerId) ?? {};
        for (const recipe of activeRecipes) {
          const r = convResult.perBuilding[recipe.id];
          if (r && r.produced > 0) acc[recipe.output] = (acc[recipe.output] ?? 0) + r.produced;
        }
        producedOut.set(ownerId, acc);
      }
      // R-WEB-UI-RESOURCE-SOURCE-LEDGER-SKAD-ZAPASY-Q1: wyjście (+) i wejście (−) każdej receptury.
      const ledgerTurn = ledgerTurnFor(ledgerOut, ownerId);
      if (ledgerTurn) {
        for (const recipe of activeRecipes) {
          const r = convResult.perBuilding[recipe.id];
          if (!r) continue;
          const bName = `${labelOf(converterBuildingIdForRecipe(recipe))} (${city.name})`;
          recordLedgerFlow(
            ledgerTurn,
            recipe.output,
            `konwersja|${city.id}|${recipe.id}`,
            { kind: 'konwersja', label: bName },
            r.produced,
          );
          for (const inKey of Object.keys(r.consumed)) {
            recordLedgerFlow(
              ledgerTurn,
              inKey,
              `wejscie|${city.id}|${recipe.id}`,
              { kind: 'wejscie', label: `${bName} — zużyte wejście` },
              -(r.consumed[inKey] ?? 0),
            );
          }
        }
      }
    }
    if (producedOut && !producedOut.has(ownerId)) producedOut.set(ownerId, {});

    assignOwnerResourceStockFromPool(cities, ownerId, pool);
  }

  if (stopAfterProduction) return new Map<string, SpichlerzCityBonusState>();

  // Faza 3 (PYTANIE-84 U-5/U-10/U-11): drain Spichlerza ze skarbca po świeżej produkcji/konwersji.
  const spichlerzByCity = new Map<string, SpichlerzCityBonusState>();
  _spichlerzSolArmyByOwner.clear();
  _spichlerzSolCityIdsByOwner.clear();
  // R-WEB-UI-RESOURCE-SOURCE-LEDGER-SKAD-ZAPASY-Q1: migawka puli przed drainem (zapis do księgi tylko).
  const drainSnapshot = new Map<number, Record<string, number>>();
  if (ledgerOut) {
    for (const ownerId of ownerIds) drainSnapshot.set(ownerId, { ...ownerResourceStockAll(cities, ownerId) });
  }
  for (const city of cities) {
    const builtIds = builtByCity.get(city.id) ?? [];
    const drain = paySpichlerzDrainForCity(cities, city.ownerId, builtIds, false, spichlerzDrainParams);
    const state = resolveSpichlerzCityBonusState(builtIds, drain);
    spichlerzByCity.set(city.id, state);
    if (state.solActive) {
      _spichlerzSolArmyByOwner.set(city.ownerId, true);
      const prev = new Set(_spichlerzSolCityIdsByOwner.get(city.ownerId) ?? []);
      prev.add(city.id);
      _spichlerzSolCityIdsByOwner.set(city.ownerId, prev);
    }
  }
  if (ledgerOut) {
    for (const ownerId of ownerIds) {
      const before = drainSnapshot.get(ownerId) ?? {};
      const after = ownerResourceStockAll(cities, ownerId);
      const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
      const ledgerTurn = ledgerTurnFor(ledgerOut, ownerId);
      if (!ledgerTurn) continue;
      for (const key of keys) {
        const delta = (after[key] ?? 0) - (before[key] ?? 0);
        recordLedgerFlow(
          ledgerTurn,
          key,
          `spichlerz|${ownerId}`,
          { kind: 'spichlerz', label: 'Spichlerz (zużycie zapasów)' },
          delta,
        );
      }
    }
  }
  return spichlerzByCity;
}

/**
 * PYTANIE-84-U-13: po plonach miast (mnożnik Mennicy już policzony) — pobierz 1 Złoto/t
 * ze skarbca państwa. Tura łaski (grace): efekt bez zużycia, gdy brak zapasu w puli.
 */
function applyMennicaZlotoDrainForOwners(
  cities: City[],
  mennicaOwners: ReadonlySet<number>,
  resolveOwnerTech: OwnerTechResolver | undefined,
  playerZbadane: ReadonlySet<string>,
  resolveOwnerZlotoAccess: OwnerZlotoAccessResolver,
): void {
  for (const ownerId of mennicaOwners) {
    const ownerTech = resolveOwnerTech ? resolveOwnerTech(ownerId) : playerZbadane;
    const walutaOdkryta = ownerTech.has('Waluta') || ownerTech.has('waluta');
    if (!walutaOdkryta) continue;
    if (!resolveOwnerZlotoAccess(ownerId)) continue;
    const pool = ownerResourceStockAll(cities, ownerId);
    if (empireZlotoStock(pool) < MENNICA_ZLOTO_DRAIN_PER_TURN) continue;
    assignOwnerResourceStockFromPool(cities, ownerId, deductMennicaZlotoDrain(pool));
  }
}

/**
 * Live preview of per-city yields — same formulas as advanceCityEconomy, but
 * read-only (no population / wealth / magazyn mutation). For HUD before end turn.
 */
export function previewCityEconomy(
  cities: ReadonlyArray<City>,
  map: GameMap,
  data: GameData,
  difficulty: Difficulty = 'normal',
  builtByCity: ReadonlyMap<string, readonly string[]> = new Map(),
  playerEra: number = 1,
  playerZbadane: ReadonlySet<string> = new Set(),
  ownerCivByOwnerId: ReadonlyMap<number, string> = new Map(),
  orderMultByCity: ReadonlyMap<string, OrderYieldMults> = new Map(),
  resolveOwnerEra?: OwnerEraResolver,
  resolveOwnerTech?: OwnerTechResolver,
  /** T4 (runda 2): cityId -> suma premii Handlu z tras Z BUDYNKIEM (0.05*dochod dystansowy per trasa). */
  tradeRouteBuildingBonusByCity: ReadonlyMap<string, number> = new Map(),
  tradeIncomeByCity: ReadonlyMap<string, number> = new Map(),
  territoryNodes?: readonly TerritoryNode[],
  cityReligionByCityId: ReadonlyMap<string, ReligionState> = new Map(),
  /** CUDA-EKON-01: ownerId -> suma bonusy.miasto cudów ukończonych (× każde miasto ownera). */
  wonderCityYieldsByOwner: ReadonlyMap<number, WonderYieldBonus> = new Map(),
  /** PYTANIE 83=B: dostęp do złota per owner (patrz OwnerZlotoAccessResolver powyżej). */
  resolveOwnerZlotoAccess: OwnerZlotoAccessResolver = () => true,
  /** PYTANIE-84: runtime gate dostęp/magazyn — gdy podane, budynki z DEPOSIT_LINKED śpią bez surowca. */
  resolveOwnerActiveLabels?: OwnerActiveLabelsResolver,
  resolveOwnerEmpireStock?: OwnerEmpireStockResolver,
  /** DYSPOZYCJA-85-SUWAK: domyślny podział Daniny/Podatku per owner. */
  ownerDefaultPodzialHandluByOwner: ReadonlyMap<number, CityPodzialHandlu> = new Map(),
  /** R-MIASTO-USTAWIENIA-GLOBALNE-VS-LOKALNE=A: domyślny podział Pracy per owner. */
  ownerDefaultPodzialPracyByOwner: ReadonlyMap<number, CityPodzialPracy> = new Map(),
  /** F-04: connected sea-route income subset, including existing sea-route cash bonus. */
  maritimeTradeIncomeByCity: ReadonlyMap<string, number> = new Map(),
  /** One-shot owner-selected Work tax. Distinct from route income. */
  additionalTaxByCity: ReadonlyMap<string, number> = new Map(),
  /** Human-controlled owners (hotseat included) for the difficulty-only growth bonus. */
  humanOwnerIds: readonly number[] = [0],
): Pick<EconomyTickResult, 'perCity'> {
  // R-WEB-CITYSTATE-NEUTRAL-GROWTH-PREVIEW-Q1: podgląd wzrostu = ścieżka rzeczywistego wzrostu (main.ts
  // growthCivMap): miasta-państwa tego samego typu co gracz liczone bez premii cywilizacji.
  const growthCivByOwner = growthCivMapForSameTypeRivals(ownerCivByOwnerId, humanOwnerIds);
  // R-WEB-RESOURCE-BUILDING-ENABLE-TOGGLE-Q1: wylaczone (City.wylaczoneBudynki) budynki produkcyjne
  // nie biora udzialu w ekonomii -- brak produkcji/zuzycia wejsc/utrzymania/plonu z budynku.
  // Nadal stoja (prereq, odblokowania techow, zapis -- po stronie main.ts, bez zmian).
  // Te same reguly dla gracza i AI (zero galezi po ownerId).
  builtByCity = operationalBuiltByCity(cities, builtByCity);
  const params = buildEconParams(data, difficulty);
  const buildingCatalog = data.buildings as unknown as BuildingRecord[];
  const rawEconParams = data.econParams as unknown as Parameters<typeof loadUpkeepParams>[0];
  const wealthParams = loadWealthParams(
    data.econParams as unknown as import('./wealth').RawWealthParamsJson,
    difficulty,
  );
  const healthParams = loadHealthParams(
    (data as unknown as Record<string, unknown>).societyParams,
    difficulty,
  );
  const rationParams = buildRationParams(rawEconParams, difficulty);
  // Stolice ownerów w tym ticku: jedno źródło (resolver main.ts), patrz capitalCityIdByOwnerForTick.
  const capitalIdByOwner = capitalCityIdByOwnerForTick(cities);
  // Pytanie 71/C (Maciej 2026-07-25): Mennica stoi wyłącznie w stolicy (pytanie 70/B)
  // -> bramka Efektu 1 musi patrzeć na CAŁE imperium ownera, nie tylko to miasto.
  // Liczone RAZ na tick, nie per-city.
  const mennicaOwners = ownersWithMennica(cities, builtByCity);
  // D2 (Maciej 2026-07-25): pre-pass dla korupcji -- wspolrzedne "stolicy" per owner wg
  // TEGO SAMEGO resolvera co isCapital nizej (capitalCityIdByOwnerForTick). Musi
  // powstac PRZED glowna petla, bo miasto regionalne moze byc iterowane przed swoja
  // stolica. Rownolegle: liczbaWszystkichMiast per owner (PARYTET AI -- ta sama liczba
  // dla gracza i AI, zero galezi po ownerId).
  const capitalCoordsByOwner = new Map<number, { q: number; r: number }>();
  const cityCountByOwner = new Map<number, number>();
  for (const c of cities) {
    if (capitalIdByOwner.get(c.ownerId) === c.id) {
      capitalCoordsByOwner.set(c.ownerId, { q: c.q, r: c.r });
    }
    cityCountByOwner.set(c.ownerId, (cityCountByOwner.get(c.ownerId) ?? 0) + 1);
  }

  const previewResourcePipeline = simulateResourcePipelineForPreview(
    cities,
    map,
    builtByCity,
    data,
    difficulty,
    playerEra,
    territoryNodes ?? buildTerritoryNodesFromCities(cities),
    resolveOwnerEra,
    resolveOwnerActiveLabels,
    resolveOwnerEmpireStock,
    resolveOwnerZlotoAccess,
  );
  const garncarniaSurplusZadowolenieByOwner = new Map<number, number>();
  for (const ownerId of new Set(cities.map(city => city.ownerId))) {
    const hasGarncarnia = cities.some(city => city.ownerId === ownerId
      && (builtByCity.get(city.id) ?? []).includes('garncarnia'));
    garncarniaSurplusZadowolenieByOwner.set(ownerId, computeGarncarniaSurplusBonus({
      ceramikaPoDrainSpichlerza: previewResourcePipeline.ceramikaByOwner.get(ownerId) ?? 0,
      maGarncarnie: hasGarncarnia,
      efekt: 'zadowolenie',
      zadowolenieNaSztuke: 1,
    }).zadowolenieBonus);
  }

  // P-HEKS-SPOR-SASIAD (Maciej 2026-08-13): rozstrzygnięcie sporu o zwykły heks między miastami
  // TEGO SAMEGO właściciela -- liczone RAZ dla całego podglądu (jak w advanceCityEconomy
  // poniżej), bo zależy tylko od pozycji/populacji miast, nie od kolejności przetwarzania.
  const lostToSiblingByCity = computeLostToNearerSiblingByCity(cities, map);

  const perCity: CityEconomyTick[] = [];

  for (const city of cities) {
    const isCapital = capitalIdByOwner.get(city.ownerId) === city.id;

    const worked = cityWorkedTilesForEconomy(
      city, map, territoryNodes, lostToSiblingByCity.get(city.id),
      resolveOwnerEra ? resolveOwnerEra(city.ownerId) : legacyEraForOwner(city.ownerId, playerEra),
    );
    const builtIds = builtByCity.get(city.id) ?? [];
    const runtimeBuiltIds = runtimeActiveBuiltIdsForCity(
      builtIds,
      city.ownerId,
      resolveOwnerActiveLabels,
      resolveOwnerEmpireStock,
      resolveOwnerZlotoAccess,
    );
    const spichlerzState = previewResourcePipeline.spichlerzByCity.get(city.id)
      ?? resolveSpichlerzCityBonusState(builtIds, { ceramikaPaid: false, solPaid: false });
    const hasWater = cityHasWaterAccess(city, map);
    const garncarniaZadowolenie = runtimeBuiltIds.includes('garncarnia')
      ? (garncarniaSurplusZadowolenieByOwner.get(city.ownerId) ?? 0)
      : 0;
    const zdrowie = computeCityHealth(
      city.population, worked, runtimeBuiltIds, healthParams, hasWater, { city, map },
      spichlerzHealthBonus(spichlerzState),
    );

    const maSpichlerzII = spichlerzState.maSpichlerzIIPop;
    const maSpichlerz = spichlerzState.maSpichlerzPop;
    const maAkwedukt = runtimeBuiltIds.includes('akwedukt');
    const poziomRacji = getCityRationLevel(city);
    const ownerDefaultPodzial = ownerDefaultPodzialHandluByOwner.get(city.ownerId);
    const ownerDefaultPodzialPracy = ownerDefaultPodzialPracyByOwner.get(city.ownerId);
    const ownerCivKey = ownerCivByOwnerId.get(city.ownerId);
    const econCity = toEconomyCity(
      city, params, isCapital, zdrowie,
      {
        maSpichlerz, maSpichlerzII, maAkwedukt,
        maStudnia: builtIds.includes('studnia'),
        maLaznia: builtIds.includes('laznia_publiczna'),
      },
      ownerDefaultPodzial,
      ownerDefaultPodzialPracy,
      ownerCivKey,
    );

    const ownerEra = resolveOwnerEra
      ? resolveOwnerEra(city.ownerId)
      : legacyEraForOwner(city.ownerId, playerEra);
    const ownerTech = resolveOwnerTech
      ? resolveOwnerTech(city.ownerId)
      : playerZbadane;
    const walutaOdkryta = ownerTech.has('Waluta') || ownerTech.has('waluta');
    const maMennicaBuiltEmpireWide = mennicaOwners.has(city.ownerId);
    // PYTANIE 83=B (Maciej 2026-07-25): "Mennica przestaje działać po utracie dostępu
    // do złota. Mnożnik znika, Podatek wraca do Daniny." Budynek NIE jest burzony
    // (maMennicaBuiltEmpireWide zostaje true) -- tylko EFEKT śpi, gdy cywilizacja
    // aktualnie nie ma dostępu do złota (ani własna Kopalnia złota, ani szlak).
    // resolveOwnerZlotoAccess to memoizowany resolver ownera (RAZ per owner per tick,
    // main.ts) -- patrz OwnerZlotoAccessResolver powyżej.
    const maMennicaEmpireWide = maMennicaBuiltEmpireWide && resolveOwnerZlotoAccess(city.ownerId);
    const ownerBonusy = ownerCivKey
      ? civBonusyForCivKey(ownerCivKey, data.civs)
      : [];
    const { handel: civHandelMult, nauka: civNaukaMult } = civEconomyYieldMultipliers(ownerBonusy);
    const premiaTrasHandlowych = tradeRouteBuildingBonusByCity.get(city.id) ?? 0;
    // D2 (Maciej 2026-07-25): korupcja wpięta -- dystansOdStolicy=0 dla stolicy (i gdy
    // brak zarejestrowanej stolicy tego ownera, co w praktyce nie wystepuje bo kazdy
    // wlasciciel rejestruje swoje pierwsze miasto w pre-passie powyzej). D4: redukcja
    // Sad/Pretorium/Palac TYLKO w tym miescie, mnozona na strataBazowa. PARYTET AI --
    // brak galezi po ownerId.
    const capCoords = capitalCoordsByOwner.get(city.ownerId);
    const dystansOdStolicy = (isCapital || !capCoords)
      ? 0
      : hexDistance(city.q, city.r, capCoords.q, capCoords.r);
    const liczbaWszystkichMiast = cityCountByOwner.get(city.ownerId) ?? 1;
    const strataBazowa = corruptionRate(dystansOdStolicy, liczbaWszystkichMiast, params);
    // R-WEB-CITY-ADMINISTRATOR-Q1: działający administrator miasta — korupcja −10% × skala tieru
    // (addytywnie z Sądem/Pretorium/Pałacem, wspólny sufit), Praca +3% i ściągalność podatków +3%
    // (× skala tieru). Ten sam kod w podglądzie HUD i w realnym ticku; PARYTET AI (brak gałęzi po ownerId).
    const administratorEfekty = administratorEffectsFor(city, builtIds);
    const redukcjaBudynkowKorupcji = corruptionBuildingReduction(builtIds, administratorEfekty.korupcjaRedukcja);
    const strataFraction = strataBazowa * (1 - redukcjaBudynkowKorupcji);
    const ctx: CityYieldContext = {
      administratorProdukcjaMult: administratorEfekty.produkcjaMult,
      administratorPodatkiMult: administratorEfekty.podatkiMult,
      wojskoZuzycieZywnosci: 0,
      strataFraction,
      maMlyn: runtimeBuiltIds.includes('mlyn'),
      maCegielnia: runtimeBuiltIds.includes('cegielnia'),
      maTargowisko: runtimeBuiltIds.includes('targowisko'),
      maBiblioteka: runtimeBuiltIds.includes('biblioteka'),
      maAkademia: runtimeBuiltIds.includes('akademia'),
      // Mint multiplies tax using the fixed difficulty rate when both gates are open.
      // It is empire-wide because the building is placed in the capital.
      // (pytanie 71/C), bo stoi wylacznie w stolicy (pytanie 70/B). PYTANIE 83=B:
      // maMennicaEmpireWide juz zawiera bramke dostepu do zlota (patrz wyzej) --
      // gdy zlota brak, ta flaga jest false mimo ze budynek dalej stoi.
      maMennica: maMennicaEmpireWide,
      walutaOdkryta,
      civHandelMult,
      civNaukaMult,
      premiaHandluTrasHandlowych: premiaTrasHandlowych,
      additionalTax: additionalTaxByCity.get(city.id) ?? 0,
      // Zadanie 2 (2026-07-23): Garncarnia +Zywnosc% LOKALNIE -- liczba sztuk w TYM miescie.
      liczbaGarncarni: runtimeBuiltIds.filter(id => id === 'garncarnia').length,
    };

    // Naprawa 2026-07-25: budynki miasta -> plony flat (Praca/Pieniadz/Zywnosc/Nauka/
    // Kultura) przez cityBuildingEntriesFromBuiltIds (economy.ts) -- ta sama funkcja
    // uzywana w advanceCityEconomy i cityPanel "Bilans plonow", zeby podglad HUD
    // pokazywal identyczne liczby co realny silnik tury.
    // U-22B: efektywny id Spichlerza (I vs II + Zadowolenie z JSON) zamiast surowych builtIds.
    const yieldBuiltIds = builtIdsForSpichlerzYields(runtimeBuiltIds, spichlerzState);
    const cityBuildings = cityBuildingEntriesFromBuiltIds(yieldBuiltIds, buildingCatalog, ownerEra, ownerTech);
    const yld = cityYieldPerTurn(econCity, worked, cityBuildings, params, ctx);
    const orderMult = orderMultByCity.get(city.id);
    if (orderMult) applyOrderYieldMults(yld, orderMult);
    yld.praca = cityPracaInteger(yld.praca);
    const zywnoscBrutto = yld.zywnoscBrutto;
    const foodBal = computeCityFoodBalanceV85(zywnoscBrutto, city.population, city, rationParams, spichlerzState, ownerEra);
    yld.zywnosc = foodBal.bilansLokalny;
    // +wonder yields (CUDA-EKON-01) — patrz applyWonderCityYields, krok osobny od reszty.
    applyWonderCityYields(yld, wonderCityYieldsByOwner.get(city.ownerId));

    const wealthCivKey = ownerCivByOwnerId.get(city.ownerId);
    const cityWealthParams = wealthParamsForOwner(wealthParams, wealthCivKey);
    const prevWealth: WealthState = city.wealthState ?? freshWealthState();
    const wealthImmunity = (city.wealthImmunityRemaining ?? 0) > 0;
    const wt: WealthTickResult = advanceWealth(
      prevWealth,
      yld.luksus,
      yld.pieniadz,
      ownerEra,
      cityWealthParams,
      wealthImmunity ? { minPoziom: 1 } : undefined,
    );
    // Wealth applies to tax cash only; route proceeds settle separately.
    const pieniadzPoWealth = Math.floor(yld.pieniadz * wt.mnoznik);
    const pieniadzZTras = routeCashForCity(
      tradeIncomeByCity.get(city.id) ?? 0,
      maritimeTradeIncomeByCity.get(city.id) ?? 0,
      ownerCivByOwnerId.get(city.ownerId),
    );

    // NAPRAWA CACHE/LIVE (Maciej 2026-08-10, znalezisko B): PRZEDTEM czytano `city.podzialPracy`
    // wprost -- pole wypełnione WYŁĄCZNIE gdy miasto ma aktywny lokalny override
    // (podzialPracyOverride=true). Bez override to pole jest `undefined`
    // (seedCityOwnerDefaults/onPodzialPracyOverrideToggle je usuwają), więc split cicho spadał
    // do statycznego `params.suwaakPracaBudynki` z JSON-a -- IGNORUJĄC globalny suwak Pracy
    // gracza (ownerDefaultPodzialPracy), mimo że `econCity.podziałPracy` dwadzieścia linii
    // wyżej (toEconomyCity → resolveCityPodzialPracy) już poprawnie go rozwiązuje. Efekt: panel
    // miasta (cityPanel, effectivePodzialPracy → ten sam resolveCityPodzialPracy) pokazywał
    // ustawioną wartość (np. 50/50 → +6/+6), a silnik/HUD cywilizacji liczył zawsze na
    // domyślnych 70/30 (round(6×0,70)=4 → doPuli=2) — DOKŁADNIE zgłoszony rozjazd „plus sześć
    // vs plus dwa". `econCity.podziałPracy` już niesie poprawną wartość — czytamy z niego.
    // / EN: previously read `city.podzialPracy` directly -- only populated when the city has an
    // active local override; without override it is `undefined`, so the split silently fell
    // back to the static JSON default, ignoring the player's global Praca slider
    // (ownerDefaultPodzialPracy) even though `econCity.podziałPracy` above already resolves it
    // correctly. This was the actual root cause of the reported mismatch, not merely a cache
    // staleness issue.
    const udzialBudynki = econCity.podziałPracy.procentBudynki / 100;
    const { doBudynkow, doPuli } = splitPraca(yld.praca, udzialBudynki);

    const isOblegane = city.oblegane === true;
    if (isOblegane) {
      perCity.push({
        cityId: city.id,
        ownerId: city.ownerId,
        ownerEra,
        praca: yld.praca,
        pieniadz: pieniadzPoWealth + pieniadzZTras,
        pieniadzBrutto: yld.pieniadz,
        zywnoscNetto: 0,
        nauka: yld.nauka,
        luksus: yld.luksus,
        kultura: yld.kultura,
        ludnoscPrzed: city.population,
        ludnoscPo: city.population,
        wzrost: false,
        ubytek: false,
        zdrowie,
        doBudynkow,
        doPuli,
        wealthMnoznik: wt.mnoznik,
        wealthZadowolenie: wt.zadowolenie,
        garncarniaSurplusZadowolenie: garncarniaZadowolenie,
        pieniadzZPracy: yld.pieniadzZPracy,
        pieniadzZTras,
        oblegany: true,
        obleganyGlod: getCityFood(city) <= 0,
        magazynPoTurze: getCityFood(city),
        maSpichlerz,
        maSpichlerzII,
        spichlerzCeramika: spichlerzState.ceramikaActive,
        spichlerzSol: spichlerzState.solActive,
        procentRozwoj: Math.round((poziomRacji / 6) * 100),
        zywnoscBrutto: 0,
        kosztRacji: 0,
        bilansLokalny: 0,
        poziomRacji,
      });
      continue;
    }

    const growthPreview = computeGrowthPercentV85({
      population: city.population,
      poziomRacji: foodBal.poziomRacji,
      zdrowie,
      szczescieNetto: computeGrowthHappinessNetto(
        wt.zadowolenie,
        garncarniaZadowolenie > 0,
        maSpichlerz || maSpichlerzII,
      ),
      wealthPoziom: wt.poziom,
      spichlerzState,
      civKey: growthCivByOwner.get(city.ownerId) ?? null,
      // R-WEB-GROWTH-DIFFICULTY-BONUS-AI-INVERSE-AND-DESC-Q1 r2 (Q103=B): premia trudności AI dla każdej cywilizacji AI, także rywala.
      difficultyCivKey: ownerCivByOwnerId.get(city.ownerId) ?? null,
      ownerEra: resolveOwnerEra?.(city.ownerId) ?? playerEra,
      isHumanOwner: humanOwnerIds.includes(city.ownerId),
      difficulty,
      rationParams,
    });

    perCity.push({
      cityId: city.id,
      ownerId: city.ownerId,
      ownerEra,
      praca: yld.praca,
      // Route proceeds are added after local tax modifiers and Wealth.
      pieniadz: pieniadzPoWealth + pieniadzZTras,
      pieniadzBrutto: yld.pieniadz,
      zywnoscNetto: foodBal.bilansLokalny,
      nauka: yld.nauka,
      luksus: yld.luksus,
      kultura: yld.kultura,
      ludnoscPrzed: city.population,
      ludnoscPo: city.population,
      wzrost: false,
      ubytek: false,
      zdrowie,
      doBudynkow,
      doPuli,
      wealthMnoznik: wt.mnoznik,
      wealthZadowolenie: wt.zadowolenie,
      garncarniaSurplusZadowolenie: garncarniaZadowolenie,
      pieniadzZPracy: yld.pieniadzZPracy,
      pieniadzZTras,
      oblegany: false,
      obleganyGlod: false,
      magazynPoTurze: city.wzrostUlamkowy ?? 0,
      maSpichlerz,
      maSpichlerzII,
      spichlerzCeramika: spichlerzState.ceramikaActive,
      spichlerzSol: spichlerzState.solActive,
      procentRozwoj: Math.round((poziomRacji / 6) * 100),
      zywnoscBrutto,
      kosztRacji: foodBal.kosztRacji,
      bilansLokalny: foodBal.bilansLokalny,
      poziomRacji,
      wzrostProcent: growthPreview.total,
      wzrostUlamkowyPo: city.wzrostUlamkowy ?? 0,
    });
  }

  return { perCity };
}

/**
 * R-WEB-CITY-ADMINISTRATOR-Q1: utrzymanie DZIAŁAJĄCYCH administratorów miast płaci SKARBIEC PAŃSTWA —
 * wchodzi do `utrzymanieRazem` (a więc do salda/deficytu i do banku skarbca w main.ts) razem
 * z utrzymaniem budynków i jednostek. Brak administratorów = bilans bez zmian.
 */
function withAdministratorUpkeep(balance: UpkeepBalance, adminUpkeep: number): UpkeepBalance {
  if (!(adminUpkeep > 0)) return balance;
  const utrzymanieRazem = balance.utrzymanieRazem + adminUpkeep;
  const saldo = balance.saldo - adminUpkeep;
  return {
    ...balance,
    utrzymanieAdministratorow: adminUpkeep,
    utrzymanieRazem,
    saldo,
    deficyt: saldo < 0,
  };
}

/**
 * Live preview of one owner's gold upkeep balance (building + unit maintenance,
 * Spec s.6.4) — same primitives as advanceCityEconomy's real end-of-turn tick
 * (upkeepBalance over buildingsByOwner/econUnits, s.1878-1913 below), but pure
 * and read-only, so it can run BEFORE end of turn (HUD "Skarbiec" chip rate).
 *
 * NAPRAWA HUD-SKARBIEC (Maciej 2026-07-26, zgloszenie z playtestu, bundle
 * 2f928932): HUD-owy chip Skarbca pokazywal WPLYWY BRUTTO (suma Pieniadza z
 * miast, playerEcon.pieniadz) jako "przyrost/ture", pomijajac utrzymanie
 * budynkow i jednostek ktore Skarbiec realnie odejmuje przy koncu tury (main.ts
 * "Bank treasury" blok, `player.skarbiec -= playerBalance.utrzymanieRazem`).
 * Ta funkcja daje wolajacemu (main.ts refreshLiveEmpireRates) dokladnie te same
 * dwie sumy PRZED koncem tury, zeby wyswietlany "+N" byl realna projekcja
 * netto, nie samym przychodem.
 *
 * `econUnits` celowo tego samego typu co advanceCityEconomy uzywa (EconUnit,
 * bez pola `category`) -- upkeepBalance/totalUnitUpkeep i tak dostaje go przez
 * `as unknown as UnitUpkeepLike[]` (identycznie jak nizej w advanceCityEconomy),
 * wiec zachowanie (dopasowanie po typeId / fallback standardowy) jest IDENTYCZNE
 * w podglodzie i w realnym ticku -- zaden rozjazd z powodu innego ksztaltu danych.
 * PARYTET AI: ownerId to zwykly parametr, zero galezi warunkowych po jego wartosci.
 */
export function previewOwnerUpkeep(
  ownerId: number,
  cities: ReadonlyArray<City>,
  data: GameData,
  difficulty: Difficulty = 'normal',
  builtByCity: ReadonlyMap<string, readonly string[]> = new Map(),
  econUnits: ReadonlyArray<EconUnit> = [],
  playerEra: number = 1,
  playerZbadane: ReadonlySet<string> = new Set(),
  resolveOwnerEra?: OwnerEraResolver,
  resolveOwnerTech?: OwnerTechResolver,
  /** R-WEB-ADMIN-PANSTWO-MIASTO-TWO-TYPES-Q1: administrator Państwa per owner (utrzymanie raz na Państwo). */
  stateAdmByOwner: ReadonlyMap<number, CityAdministrator> = new Map(),
  /** R-WEB-ECONOMY-UNIT-UPKEEP-COST-PACE-MULT-Q1: tempo „Koszty jednostek" (utrzymanie jednostek). */
  kosztJednostekPace: KosztJednostekPace | number = 'niski',
): UpkeepBalance {
  // R-WEB-RESOURCE-BUILDING-ENABLE-TOGGLE-Q1: wylaczone (City.wylaczoneBudynki) budynki produkcyjne
  // nie biora udzialu w ekonomii -- brak produkcji/zuzycia wejsc/utrzymania/plonu z budynku.
  // Nadal stoja (prereq, odblokowania techow, zapis -- po stronie main.ts, bez zmian).
  // Te same reguly dla gracza i AI (zero galezi po ownerId).
  builtByCity = operationalBuiltByCity(cities, builtByCity);
  const rawEconParams = data.econParams as unknown as Parameters<typeof loadUpkeepParams>[0];
  const upkeepParams  = loadUpkeepParams(rawEconParams, difficulty);
  const unitUpkeepTbl = buildUnitUpkeepTable(data.units as unknown as Parameters<typeof buildUnitUpkeepTable>[0]);

  const buildings: BuildingInstanceLike[] = [];
  for (const city of cities) {
    if (city.ownerId !== ownerId) continue;
    const builtIds = builtByCity.get(city.id) ?? [];
    if (builtIds.length === 0) continue;
    const ownerEra = resolveOwnerEra
      ? resolveOwnerEra(city.ownerId)
      : legacyEraForOwner(city.ownerId, playerEra);
    const ownerTech = resolveOwnerTech
      ? resolveOwnerTech(city.ownerId)
      : playerZbadane;
    for (const bid of builtIds) {
      const bdef = data.buildings.find(b => b.id === bid);
      if (!bdef) continue;
      const level = buildingLevelForEpoch(
        bdef.epokaWejscia, ownerEra, bdef.maksPoziom, bdef.poziomTechGate, ownerTech,
      );
      buildings.push({ record: bdef as unknown as BuildingRecord, level });
    }
  }
  const ounits = econUnits.filter(u => u.ownerId === ownerId) as unknown as UnitUpkeepLike[];
  // `income` nie jest tu potrzebny (wolacy chce tylko utrzymanieBudynki/Jednostki/Razem,
  // nie salda) -- 0 jest neutralne, wplywa wylacznie na pola saldo/deficyt ponizej.
  return withAdministratorUpkeep(
    upkeepBalance(0, buildings, ounits, unitUpkeepTbl, upkeepParams, paceUtrzymaniaWlasciciela(ownerId, kosztJednostekPace)),
    totalAdministratorUpkeepForOwner(cities, builtByCity, ownerId, stateAdmByOwner.get(ownerId)),
  );
}

export function advanceCityEconomy(
  cities: City[],
  map: GameMap,
  data: GameData,
  difficulty: Difficulty = 'normal',
  econUnits: ReadonlyArray<EconUnit> = [],
  growthMultByCity: ReadonlyMap<string, number> = new Map(),
  builtByCity: ReadonlyMap<string, readonly string[]> = new Map(),
  playerEra: number = 1,
  playerZbadane: ReadonlySet<string> = new Set(),
  ownerCivByOwnerId: ReadonlyMap<number, string> = new Map(),
  orderMultByCity: ReadonlyMap<string, OrderYieldMults> = new Map(),
  resolveOwnerEra?: OwnerEraResolver,
  resolveOwnerTech?: OwnerTechResolver,
  wzrostLudnosciPace: WzrostLudnosciPace = 'wysoki',
  /** T4 (runda 2): cityId -> suma premii Handlu z tras Z BUDYNKIEM (0.05*dochod dystansowy per trasa). */
  tradeRouteBuildingBonusByCity: ReadonlyMap<string, number> = new Map(),
  /** Handel E3: cityId -> dochod dystansowy z tras tej tury (czysto do skarbca). */
  tradeIncomeByCity: ReadonlyMap<string, number> = new Map(),
  cityReligionByCityId: ReadonlyMap<string, ReligionState> = new Map(),
  /** CUDA-EKON-01: ownerId -> suma bonusy.miasto cudów ukończonych (× każde miasto ownera). */
  wonderCityYieldsByOwner: ReadonlyMap<number, WonderYieldBonus> = new Map(),
  /** PYTANIE 83=B: dostęp do złota per owner (patrz OwnerZlotoAccessResolver powyżej). */
  resolveOwnerZlotoAccess: OwnerZlotoAccessResolver = () => true,
  /** PYTANIE-84: runtime gate dostęp/magazyn — gdy podane, budynki z DEPOSIT_LINKED śpią bez surowca. */
  resolveOwnerActiveLabels?: OwnerActiveLabelsResolver,
  resolveOwnerEmpireStock?: OwnerEmpireStockResolver,
  /** DYSPOZYCJA-85-SUWAK: domyślny podział Daniny/Podatku per owner. */
  ownerDefaultPodzialHandluByOwner: ReadonlyMap<number, CityPodzialHandlu> = new Map(),
  /** Faza 3 Manpower: leczenie HP jednostek z puli imperium (po regen w pętli miast). */
  manpowerHeal?: {
    units: ManpowerHealUnit[];
    getMaxHp: (typeId: string) => number;
    onUnitHpChanged?: (unitId: string, hp: number, hpMax: number) => void;
  },
  /** R-MIASTO-USTAWIENIA-GLOBALNE-VS-LOKALNE=A: domyślny podział Pracy per owner. */
  ownerDefaultPodzialPracyByOwner: ReadonlyMap<number, CityPodzialPracy> = new Map(),
  /** F-04: connected sea-route income subset, including existing sea-route cash bonus. */
  maritimeTradeIncomeByCity: ReadonlyMap<string, number> = new Map(),
  /** One-shot owner-directed Work tax, distinct from land/sea route income. */
  manualWorkTaxByCity: ReadonlyMap<string, number> = new Map(),
  /**
   * R-WEB-CITYSTATE-UPKEEP-DIFFICULTY-Q1: poziom trudności wg OWNERA dla utrzymania
   * (budynki + jednostki) w `upkeepByOwner`. Brak = globalny `difficulty` (dawne zachowanie).
   * main.ts podaje effectiveGameDifficultyForOwner: miasto-państwo -> cityStateDifficulty,
   * reszta -> trudność menu. Tylko WYBÓR poziomu, liczby z econ-params.json bez zmian.
   */
  resolveOwnerUpkeepDifficulty?: (ownerId: number) => Difficulty,
  /** R-WEB-ADMIN-PANSTWO-MIASTO-TWO-TYPES-Q1: administrator Państwa per owner (utrzymanie raz na Państwo). */
  stateAdmByOwner: ReadonlyMap<number, CityAdministrator> = new Map(),
  /**
   * R-WEB-RESOURCE-BUILDING-PANEL-FORECAST-Q1: `productionForecastOnly` = tylko faza produkcji surowcow
   * (dopyw z mapy + konwertery) i powrot. Wolacy MUSI podac klon miast (stan jest mutowany).
   */
  options?: {
    productionForecastOnly?: boolean;
    /** R-WEB-UI-RESOURCE-BUILDING-UTILIZATION-PERCENT-Q1: wypelniane wykorzystaniem mocy konwerterow per miasto/budynek. */
    utilizationOut?: Map<string, Record<string, ConverterBuildingUtilization>>;
    /** R-WEB-ECONOMY-UNIT-UPKEEP-COST-PACE-MULT-Q1: tempo „Koszty jednostek" dla utrzymania jednostek (Pieniądz/surowce). */
    kosztJednostekPace?: KosztJednostekPace;
    /** Human-controlled owners (hotseat included) for the difficulty-only growth bonus. */
    humanOwnerIds?: readonly number[];
    /** Live + already-paid queue reservations from the canonical roster. */
    manpowerOccupiedByOwner?: ReadonlyMap<number, number>;
  },
): EconomyTickResult {
  // R-WEB-CITYSTATE-NEUTRAL-GROWTH-PREVIEW-Q1: wynik perCity.wzrostProcent = ścieżka rzeczywistego wzrostu
  // (main.ts growthCivMap); ten sam mechanizm co w previewCityEconomy.
  const growthCivByOwner = growthCivMapForSameTypeRivals(ownerCivByOwnerId, options?.humanOwnerIds ?? [0]);
  // R-WEB-RESOURCE-BUILDING-ENABLE-TOGGLE-Q1: wylaczone (City.wylaczoneBudynki) budynki produkcyjne
  // nie biora udzialu w ekonomii -- brak produkcji/zuzycia wejsc/utrzymania/plonu z budynku.
  // Nadal stoja (prereq, odblokowania techow, zapis -- po stronie main.ts, bez zmian).
  // Te same reguly dla gracza i AI (zero galezi po ownerId).
  builtByCity = operationalBuiltByCity(cities, builtByCity);
  const gameDifficulty = difficulty as GameDifficulty;
  const params = buildEconParams(data, difficulty);
  const buildingCatalog = data.buildings as unknown as BuildingRecord[];

  const territoryNodes = buildTerritoryNodesFromCities(cities);

  // P-HEKS-SPOR-SASIAD (Maciej 2026-08-13): rozstrzygnięcie sporu o zwykły heks
  // między miastami TEGO SAMEGO właściciela -- liczone RAZ na tick (jak
  // territoryResourceByCity/workedMagazynByCity ponizej), bo zalezy tylko od
  // pozycji/populacji miast w tym ticku, nie od kolejnosci przetwarzania.
  // Policzone PRZED reconcile (runda 2 nota D), zeby reconcile mogl tym samym
  // zbiorem posprzatac tez kolizje wewnatrz-wlascicielskie na zwyklych polach,
  // nie tylko wpisy na centrach.
  const lostToSiblingByCity = computeLostToNearerSiblingByCity(cities, map);
  reconcileAllWorkedTiles(cities, territoryNodes, lostToSiblingByCity);

  // SUROW-TERYT-01 (Maciej 2026-07-23): surowce logistyczne per ulepszenie w
  // terytorium, niezaleznie od workedTiles -- liczone RAZ dla calej tury (nie per-city).
  const solBreakdownByCity = new Map<string, Array<{ hexKey: string; amount: number }>>();
  const territoryResourceByCity = computeTerritoryResourceYieldByCity(
    cities,
    map,
    territoryNodes,
    resolveOwnerEra ?? ((ownerId: number) => legacyEraForOwner(ownerId, playerEra)),
    solBreakdownByCity,
  );

  // R-KOSZTY-EPOKOWE-ULEPSZENIA-Q1: upkeep Pracy civ-wide za trwałe ulepszenia terenu
  // -- liczone RAZ dla calej tury (per owner, nie per-city, patrz komentarz przy
  // computePracaUpkeepByOwner powyzej).
  const pracaUpkeepByOwner = computePracaUpkeepByOwner(map, territoryNodes, data, difficulty);

  // Load upkeep + storage params from the same econ-params.json blob.
  const rawEconParams = data.econParams as unknown as Parameters<typeof loadUpkeepParams>[0];
  const upkeepParams  = loadUpkeepParams(rawEconParams, difficulty);
  // R-WEB-CITYSTATE-UPKEEP-DIFFICULTY-Q1: parametry utrzymania per poziom (cache po poziomie).
  const upkeepParamsByLevel = new Map<Difficulty, UpkeepParams>();
  const upkeepParamsForOwner = (oid: number): UpkeepParams => {
    if (!resolveOwnerUpkeepDifficulty) return upkeepParams;
    const level = resolveOwnerUpkeepDifficulty(oid);
    if (level === difficulty) return upkeepParams;
    let cached = upkeepParamsByLevel.get(level);
    if (!cached) {
      cached = loadUpkeepParams(rawEconParams, level);
      upkeepParamsByLevel.set(level, cached);
    }
    return cached;
  };
  // R-WEB-BUILDING-UPKEEP-RESOURCES-IMPL-Q1: współczynnik utrzymania surowcowego budynków —
  // czytany z danych dla trudności właściciela (ta sama reguła co upkeepParamsForOwner), a
  // przekazywany jako argument do totalBuildingResourceUpkeep (bez stanu modułu).
  const buildingResRatioForOwner = (oid: number): number => readBuildingResourceUpkeepRatio(
    rawEconParams,
    resolveOwnerUpkeepDifficulty ? resolveOwnerUpkeepDifficulty(oid) : difficulty,
  );
  const storageParams = loadStorageParams(rawEconParams, difficulty);
  const rationParams = buildRationParams(rawEconParams, difficulty);

  // Build unit upkeep lookup table once per tick.
  const unitUpkeepTbl = buildUnitUpkeepTable(data.units as unknown as Parameters<typeof buildUnitUpkeepTable>[0]);
  // R-WEB-ECONOMY-UNIT-UPKEEP-COST-PACE-MULT-Q1: tempo „Koszty jednostek" — jedno ustawienie gry dla gracza i AI.
  const unitPace: KosztJednostekPace = options?.kosztJednostekPace ?? 'niski';

  // Pre-compute converter throughputs (from econ-params.json) -- BASE, przed
  // skalowaniem epoką (P-KONWERTERY-PRZEPUSTOWOSC-Q1 niżej).
  const rawForConverters = data.econParams as unknown as RawConverterParamsJson;
  const converterThroughputs: Record<string, number> = {};
  for (const recipe of DEFAULT_CONVERTER_RECIPES) {
    converterThroughputs[recipe.id] = loadThroughput(
      rawForConverters, recipe.throughputParamKey, difficulty, recipe.throughputFallback,
    );
  }
  // P-KONWERTERY-PRZEPUSTOWOSC-Q1 (Maciej 2026-08-12): Garncarnia +10% przepustowości
  // (Cegielnia: od BRICK-X2 mnożnik WYJŚCIA 1+0,5·(e−1), klucze '<id>#outMult') bazowej ADDYTYWNIE za każdą epokę CYWILIZACJI WŁAŚCICIELA (nie
  // globalną epokę gry) -- `resolveOwnerEra` to ten sam resolver PARYTETU AI już
  // używany dla buildingLevelForEpoch/upkeep (main.ts: empireEpochForOwner), zero
  // nowej gałęzi po ownerId; owner 0 bez resolvera spada na `playerEra` (parametr
  // funkcji), inny owner bez resolvera na erę 1 -- identycznie jak previewOwnerUpkeep
  // wyżej. Brąz używa wierszy explicit per era z econ-params; żelazo/stal zachowują
  // mnożnik foundry m(e) bez zmian.
  const converterThroughputsForOwner = (ownerId: number): Record<string, number> => {
    const era = resolveOwnerEra
      ? resolveOwnerEra(ownerId)
      : legacyEraForOwner(ownerId, playerEra);
    return converterThroughputsForEra(
      (recipe, ownerEra) => {
        const eraParamKey = converterThroughputEraParamKey(recipe, ownerEra);
        return eraParamKey
          ? loadThroughput(rawForConverters, eraParamKey, difficulty, converterThroughputs[recipe.id] ?? recipe.throughputFallback)
          : converterThroughputs[recipe.id] ?? recipe.throughputFallback;
      },
      era,
    );
  };

  // Zadanie 2 (2026-07-23): Stolarnia / Warsztat kamieniarski -- bonus CIV-WIDE do
  // produkcji Drewna/Kamienia (+10% za kazda sztuke zbudowana GDZIEKOLWIEK w imperium
  // ownera, stackuje addytywnie). Parametr 10% w econ-params.json (budynki.*) --
  // PLACEHOLDER do strojenia, wczytywany tym samym generycznym loaderem co przepustowosci
  // konwerterow (loadThroughput dziala na kazdym kluczu budynki.<key>.<difficulty>).
  const stolarniaBonusDrewnaCiv = loadThroughput(
    rawForConverters, 'budynek_stolarnia_bonus_drewna_civ', difficulty, 0.10,
  );
  const kamieniarskiBonusKamieniaCiv = loadThroughput(
    rawForConverters, 'budynek_kamieniarski_bonus_kamienia_civ', difficulty, 0.10,
  );
  // Liczba Stolarni / Warsztatow kamieniarskich PER OWNER (suma po wszystkich miastach --
  // stad "civ-wide"), policzona RAZ przed petla po miastach.
  const stolarniaCountByOwner = new Map<number, number>();
  const kamieniarskiCountByOwner = new Map<number, number>();
  // SUROW-CIV-01 (Maciej 2026-07-24): liczba Magazynow PER OWNER (civ-wide) -- wejscie
  // do capu panstwa surowcow (ownerResourceCapacityPerType). OWNERID-AGNOSTIC: liczone
  // identycznie dla gracza (ownerId=0) i kazdej cywilizacji AI, zero specjalnej sciezki.
  const magazynCountByOwner = new Map<number, number>();
  for (const c of cities) {
    const bIds = builtByCity.get(c.id) ?? [];
    const runtimeBIds = runtimeActiveBuiltIdsForCity(
      bIds,
      c.ownerId,
      resolveOwnerActiveLabels,
      resolveOwnerEmpireStock,
      resolveOwnerZlotoAccess,
    );
    if (runtimeBIds.includes('stolarnia')) {
      stolarniaCountByOwner.set(c.ownerId, (stolarniaCountByOwner.get(c.ownerId) ?? 0) + 1);
    }
    if (runtimeBIds.includes('kamieniarski')) {
      kamieniarskiCountByOwner.set(c.ownerId, (kamieniarskiCountByOwner.get(c.ownerId) ?? 0) + 1);
    }
    if (bIds.includes('magazyn')) {
      magazynCountByOwner.set(c.ownerId, (magazynCountByOwner.get(c.ownerId) ?? 0) + 1);
    }
  }

  // SUROW-CIV-01: parametry + cap panstwa per owner (jeden raz, czysty getter z cache).
  // ownerStorageParams jest wspolny dla WSZYSTKICH ownerow (gracz + AI) -- sam cap
  // rozni sie tylko przez magazynCountByOwner (rzeczywiscie zbudowane Magazyny tego
  // ownera), nigdy przez ownerId samo w sobie.
  // P-MAGAZYN-SKALOWANIE-EPOKA-Q1 (Maciej 2026-08-12): cap panstwa podwaja sie co
  // epoke CYWILIZACJI WLASCICIELA -- `resolveOwnerEra` to TEN SAM resolver PARYTETU
  // AI juz uzywany wyzej dla converterThroughputsForOwner (zero nowej galezi po
  // ownerId); owner 0 bez resolvera spada na `playerEra`, inny owner na epoke 1 --
  // identycznie jak converterThroughputsForOwner.
  const ownerStorageParams: OwnerStorageParams = loadOwnerStorageParams(rawEconParams, difficulty);
  const ownerResCapByOwner = new Map<number, number>();
  function ownerResourceCapFor(ownerId: number): number {
    const cached = ownerResCapByOwner.get(ownerId);
    if (cached !== undefined) return cached;
    const era = resolveOwnerEra
      ? resolveOwnerEra(ownerId)
      : legacyEraForOwner(ownerId, playerEra);
    const cap = ownerResourceCapacityPerType(magazynCountByOwner.get(ownerId) ?? 0, ownerStorageParams, era);
    ownerResCapByOwner.set(ownerId, cap);
    return cap;
  }

  // WIRE 1: parametry zdrowia z society-params.json
  const healthParams = loadHealthParams(
    (data as unknown as Record<string, unknown>).societyParams,
    difficulty,
  );

  // WIRE 3: parametry Wealth z econ-params.json
  const wealthParams = loadWealthParams(
    data.econParams as unknown as import('./wealth').RawWealthParamsJson,
    difficulty,
  );

  // Track the first city seen per owner -> treat as that owner's capital.
  // Stolice ownerów w tym ticku: jedno źródło (resolver main.ts), patrz capitalCityIdByOwnerForTick.
  const capitalIdByOwner = capitalCityIdByOwnerForTick(cities);
  // Pytanie 71/C (Maciej 2026-07-25): Mennica stoi wyłącznie w stolicy (pytanie 70/B)
  // -> bramka Efektu 1 musi patrzeć na CAŁE imperium ownera, nie tylko to miasto.
  // Liczone RAZ na tick, nie per-city.
  const mennicaOwners = ownersWithMennica(cities, builtByCity);
  // D2 (Maciej 2026-07-25): pre-pass dla korupcji -- wspolrzedne "stolicy" per owner wg
  // TEGO SAMEGO resolvera co isCapital nizej (capitalCityIdByOwnerForTick). Musi
  // powstac PRZED glowna petla, bo miasto regionalne moze byc iterowane przed swoja
  // stolica. Rownolegle: liczbaWszystkichMiast per owner (PARYTET AI -- ta sama liczba
  // dla gracza i AI, zero galezi po ownerId).
  const capitalCoordsByOwner = new Map<number, { q: number; r: number }>();
  const cityCountByOwner = new Map<number, number>();
  for (const c of cities) {
    if (capitalIdByOwner.get(c.ownerId) === c.id) {
      capitalCoordsByOwner.set(c.ownerId, { q: c.q, r: c.r });
    }
    cityCountByOwner.set(c.ownerId, (cityCountByOwner.get(c.ownerId) ?? 0) + 1);
  }

  const converterProducedByOwner = new Map<number, Record<string, number>>();
  const rawInflowByOwner = new Map<number, Record<string, number>>();
  const result: EconomyTickResult = {
    perCity:        [],
    cities:         0,
    totalPraca:     0,
    totalPieniadz:  0,
    totalNauka:     0,
    totalLuksus:    0,
    totalKultura:   0,
    totalZywnosc:   0,
    totalPracaPula: 0,
    growth:         0,
    starved:        0,
    upkeepByOwner:  new Map(),
    resourceUpkeepByOwner: new Map(),
    resourceUpkeepBuildingsByOwner: new Map(),
    converterProducedByOwner,
    rawInflowByOwner,
    resourceUpkeepUnitsByOwner: new Map(),
    resourceLedgerByOwner: new Map(),
    pracaUpkeepByOwner,
  };

  // --- Per-owner income accumulators (for upkeep balance after city loop) ---
  const incomeByOwner = new Map<number, number>();

  // PYTANIE-84 R2: wpływ mapy → konwertery → drain Spichlerza PRZED plonami miast.
  const workedMagazynByCity = computeWorkedMagazynYieldsByCity(
    cities, map, territoryNodes, lostToSiblingByCity,
    resolveOwnerEra ?? ((ownerId: number) => legacyEraForOwner(ownerId, playerEra)),
  );
  // R-WEB-SPICHLERZ-DRAIN-KEYS-Q1: zużycie Spichlerza z econ-params wg trudności (jedno źródło prawdy).
  const spichlerzDrainParams = loadSpichlerzDrainParams(
    data.econParams as unknown as RawConverterParamsJson,
    difficulty,
  );
  // R-WEB-UI-RESOURCE-SOURCE-LEDGER-SKAD-ZAPASY-Q1: księga tylko poza prognozą (prognoza wyrzuca wynik).
  const ledgerEnabled = options?.productionForecastOnly !== true;
  const buildingNameById = new Map<string, string>(
    (data.buildings ?? []).map(b => [b.id, String(b.nazwa ?? b.id)] as const),
  );
  const spichlerzByCity = tickEmpireResourcePipeline(
    cities,
    builtByCity,
    territoryResourceByCity,
    workedMagazynByCity,
    stolarniaCountByOwner,
    kamieniarskiCountByOwner,
    stolarniaBonusDrewnaCiv,
    kamieniarskiBonusKamieniaCiv,
    converterThroughputsForOwner,
    ownerResourceCapFor,
    resolveOwnerActiveLabels,
    resolveOwnerZlotoAccess,
    spichlerzDrainParams,
    converterProducedByOwner,
    rawInflowByOwner,
    options?.productionForecastOnly === true,
    options?.utilizationOut,
    ledgerEnabled ? result.resourceLedgerByOwner : undefined,
    (id: string) => buildingNameById.get(id) ?? id,
    solBreakdownByCity,
  );
  if (options?.productionForecastOnly === true) return result;

  // Shared owner-wide free room is allocated once across cities, preventing each
  // city from independently regenerating into a roster/queue reservation.
  const manpowerRegenRoomByOwner = new Map<number, number>();
  for (const ownerId of new Set(cities.map(c => c.ownerId))) {
    const ownerCities = cities.filter(c => c.ownerId === ownerId);
    const era = resolveOwnerEra ? resolveOwnerEra(ownerId) : legacyEraForOwner(ownerId, playerEra);
    const civKey = ownerCivByOwnerId.get(ownerId);
    const ownerBonusy = civKey ? civBonusyForCivKey(civKey, data.civs) : [];
    const mults = civManpowerMatrixMults(civKey, undefined, civManpowerMults(ownerBonusy));
    const maximum = ownerCities.reduce((sum, city) => sum + cityManpowerMax(city.population, era, mults.maxMult), 0);
    const occupied = options?.manpowerOccupiedByOwner?.get(ownerId) ?? 0;
    clampEmpireManpowerAvailable(cities, ownerId, era, occupied, mults.maxMult);
    const available = ownerCities.reduce((sum, city) => {
      const max = cityManpowerMax(city.population, era, mults.maxMult);
      const value = city.manpower;
      return sum + (value === undefined || !Number.isFinite(value)
        ? max : Math.max(0, Math.min(max, Math.floor(value))));
    }, 0);
    manpowerRegenRoomByOwner.set(ownerId, Math.max(0, maximum - available - occupied));
  }

  const garncarniaSurplusZadowolenieByOwner = computeGarncarniaSurplusZadowolenieByOwner(
    cities, builtByCity, true, spichlerzDrainParams,
  );

  for (const city of cities) {
    const isCapital = capitalIdByOwner.get(city.ownerId) === city.id;

    const worked    = cityWorkedTilesForEconomy(
      city, map, territoryNodes, lostToSiblingByCity.get(city.id),
      resolveOwnerEra ? resolveOwnerEra(city.ownerId) : legacyEraForOwner(city.ownerId, playerEra),
    );
    const builtIds  = builtByCity.get(city.id) ?? [];
    const runtimeBuiltIds = runtimeActiveBuiltIdsForCity(
      builtIds,
      city.ownerId,
      resolveOwnerActiveLabels,
      resolveOwnerEmpireStock,
      resolveOwnerZlotoAccess,
    );

    const spichlerzState = spichlerzByCity.get(city.id)
      ?? resolveSpichlerzCityBonusState(builtIds, { ceramikaPaid: false, solPaid: false });

    // WIRE 1: oblicz zdrowie miasta (D17-A: dostęp do wody z mapy, nie tylko pól plonów)
    const hasWater = cityHasWaterAccess(city, map);
    const garncarniaZadowolenie = runtimeBuiltIds.includes('garncarnia')
      ? (garncarniaSurplusZadowolenieByOwner.get(city.ownerId) ?? 0)
      : 0;
    const zdrowie = computeCityHealth(
      city.population, worked, runtimeBuiltIds, healthParams, hasWater, { city, map },
      spichlerzHealthBonus(spichlerzState),
    );

    const maSpichlerzII = spichlerzState.maSpichlerzIIPop;
    const maSpichlerz = spichlerzState.maSpichlerzPop;
    const maAkwedukt  = runtimeBuiltIds.includes('akwedukt');
    const poziomRacji = getCityRationLevel(city);
    const ownerDefaultPodzial = ownerDefaultPodzialHandluByOwner.get(city.ownerId);
    const ownerDefaultPodzialPracy = ownerDefaultPodzialPracyByOwner.get(city.ownerId);
    const ownerCivKey = ownerCivByOwnerId.get(city.ownerId);
    const econCity = toEconomyCity(
      city, params, isCapital, zdrowie,
      {
        maSpichlerz, maSpichlerzII, maAkwedukt,
        maStudnia: builtIds.includes('studnia'),
        maLaznia: builtIds.includes('laznia_publiczna'),
      },
      ownerDefaultPodzial,
      ownerDefaultPodzialPracy,
      ownerCivKey,
    );

    const ownerEra = resolveOwnerEra
      ? resolveOwnerEra(city.ownerId)
      : legacyEraForOwner(city.ownerId, playerEra);
    const ownerTech = resolveOwnerTech
      ? resolveOwnerTech(city.ownerId)
      : playerZbadane;
    const walutaOdkryta = ownerTech.has('Waluta') || ownerTech.has('waluta');
    const maMennicaBuiltEmpireWide = mennicaOwners.has(city.ownerId);
    // PYTANIE 83=B (Maciej 2026-07-25): "Mennica przestaje działać po utracie dostępu
    // do złota. Mnożnik znika, Podatek wraca do Daniny." Budynek NIE jest burzony
    // (maMennicaBuiltEmpireWide zostaje true) -- tylko EFEKT śpi, gdy cywilizacja
    // aktualnie nie ma dostępu do złota (ani własna Kopalnia złota, ani szlak).
    // resolveOwnerZlotoAccess to memoizowany resolver ownera (RAZ per owner per tick,
    // main.ts) -- patrz OwnerZlotoAccessResolver powyżej.
    const maMennicaEmpireWide = maMennicaBuiltEmpireWide && resolveOwnerZlotoAccess(city.ownerId);
    const ownerBonusy = ownerCivKey
      ? civBonusyForCivKey(ownerCivKey, data.civs)
      : [];
    const { handel: civHandelMult, nauka: civNaukaMult } = civEconomyYieldMultipliers(ownerBonusy);
    const premiaTrasHandlowych = tradeRouteBuildingBonusByCity.get(city.id) ?? 0;
    // D2 (Maciej 2026-07-25): korupcja wpięta -- dystansOdStolicy=0 dla stolicy (i gdy
    // brak zarejestrowanej stolicy tego ownera, co w praktyce nie wystepuje bo kazdy
    // wlasciciel rejestruje swoje pierwsze miasto w pre-passie powyzej). D4: redukcja
    // Sad/Pretorium/Palac TYLKO w tym miescie, mnozona na strataBazowa. PARYTET AI --
    // brak galezi po ownerId.
    const capCoords = capitalCoordsByOwner.get(city.ownerId);
    const dystansOdStolicy = (isCapital || !capCoords)
      ? 0
      : hexDistance(city.q, city.r, capCoords.q, capCoords.r);
    const liczbaWszystkichMiast = cityCountByOwner.get(city.ownerId) ?? 1;
    const strataBazowa = corruptionRate(dystansOdStolicy, liczbaWszystkichMiast, params);
    // R-WEB-CITY-ADMINISTRATOR-Q1: działający administrator miasta — korupcja −10% × skala tieru
    // (addytywnie z Sądem/Pretorium/Pałacem, wspólny sufit), Praca +3% i ściągalność podatków +3%
    // (× skala tieru). Ten sam kod w podglądzie HUD i w realnym ticku; PARYTET AI (brak gałęzi po ownerId).
    const administratorEfekty = administratorEffectsFor(city, builtIds);
    const redukcjaBudynkowKorupcji = corruptionBuildingReduction(builtIds, administratorEfekty.korupcjaRedukcja);
    const strataFraction = strataBazowa * (1 - redukcjaBudynkowKorupcji);
    const ctx: CityYieldContext = {
      administratorProdukcjaMult: administratorEfekty.produkcjaMult,
      administratorPodatkiMult: administratorEfekty.podatkiMult,
      wojskoZuzycieZywnosci: 0,   // B5: wojsko → zapasy państwa (advanceEmpireFood)
      strataFraction,
      maMlyn:                runtimeBuiltIds.includes('mlyn'),
      maCegielnia:           runtimeBuiltIds.includes('cegielnia'),
      maTargowisko:          runtimeBuiltIds.includes('targowisko'),
      maBiblioteka:          runtimeBuiltIds.includes('biblioteka'),
      maAkademia:            runtimeBuiltIds.includes('akademia'),
      // Mint multiplies tax using the fixed difficulty rate when both gates are open.
      // It is empire-wide because the building is placed in the capital.
      // (pytanie 71/C), bo stoi wylacznie w stolicy (pytanie 70/B). PYTANIE 83=B:
      // maMennicaEmpireWide juz zawiera bramke dostepu do zlota -- gdy brak, false
      // mimo ze budynek dalej stoi (nie jest burzony).
      maMennica:             maMennicaEmpireWide,
      walutaOdkryta,         // P1b: bramka Efektu 1 (razem z maMennica) w cityYieldPerTurn
      civHandelMult,         // RDY-01: bonus_zloto handel (Grecy +15%)
      civNaukaMult,          // RDY-01: bonus_nauka (Inkowie +15%)
      premiaHandluTrasHandlowych: premiaTrasHandlowych, // T4: suma 0.05*dochod per trasa Z BUDYNKIEM
      // Owner-directed Work-to-tax amount for this city, distinct from route income.
      additionalTax:        manualWorkTaxByCity.get(city.id) ?? 0,
      // Zadanie 2 (2026-07-23): Garncarnia +Zywnosc% LOKALNIE -- liczba sztuk w TYM miescie.
      liczbaGarncarni:       runtimeBuiltIds.filter(id => id === 'garncarnia').length,
    };

    // Naprawa 2026-07-25: budynki miasta -> plony flat (Praca/Pieniadz/Zywnosc/Nauka/
    // Kultura) przez cityBuildingEntriesFromBuiltIds (economy.ts) -- jedyne zrodlo,
    // wspoldzielone z previewCityEconomy i cityPanel "Bilans plonow".
    // U-22B: efektywny id Spichlerza (I vs II + Zadowolenie z JSON) zamiast surowych builtIds.
    const yieldBuiltIds = builtIdsForSpichlerzYields(runtimeBuiltIds, spichlerzState);
    const cityBuildings = cityBuildingEntriesFromBuiltIds(yieldBuiltIds, buildingCatalog, ownerEra, ownerTech);
    const yld = cityYieldPerTurn(econCity, worked, cityBuildings, params, ctx);

    const orderMult = orderMultByCity.get(city.id);
    if (orderMult) applyOrderYieldMults(yld, orderMult);
    yld.praca = cityPracaInteger(yld.praca);
    const zywnoscBrutto = yld.zywnoscBrutto;
    const foodBal = computeCityFoodBalanceV85(zywnoscBrutto, city.population, city, rationParams, spichlerzState, ownerEra);
    yld.zywnosc = foodBal.bilansLokalny;
    // +wonder yields (CUDA-EKON-01) — patrz applyWonderCityYields, krok osobny od reszty
    // ekonomii/Pracy (nie dotyka economy.ts ani formul terenu/ulepszen powyzej).
    applyWonderCityYields(yld, wonderCityYieldsByOwner.get(city.ownerId));

    // WIRE 3: Luksus -> Wealth tick
    // wealthState per miasto -- persystowane na city jako pole dynamiczne
    const wealthCivKey = ownerCivByOwnerId.get(city.ownerId);
    const cityWealthParams = wealthParamsForOwner(wealthParams, wealthCivKey);
    const prevWealth: WealthState = city.wealthState ?? freshWealthState();
    const wealthImmunity = (city.wealthImmunityRemaining ?? 0) > 0;
    const wt: WealthTickResult = advanceWealth(
      prevWealth,
      yld.luksus,      // spoleczMoney = strumien Luksus
      yld.pieniadz,    // miastoMoney  = pieniadz brutto tej tury
      ownerEra,
      cityWealthParams,
      wealthImmunity ? { minPoziom: 1 } : undefined,
    );
    if (wealthImmunity && city.wealthImmunityRemaining != null) {
      city.wealthImmunityRemaining = Math.max(0, city.wealthImmunityRemaining - 1);
    }
    // Zapisz nowy stan Wealth na obiekt City (dynamiczne pole)
    city.wealthState = { poziom: wt.poziom, pula: wt.pula };

    // Wealth modifies the local tax stream only; route cash is settled separately.
    const pieniadzPoWealth = Math.floor(yld.pieniadz * wt.mnoznik);
    const pieniadzZTras = routeCashForCity(
      tradeIncomeByCity.get(city.id) ?? 0,
      maritimeTradeIncomeByCity.get(city.id) ?? 0,
      ownerCivByOwnerId.get(city.ownerId),
    );

    // WIRE 2: splitPraca
    // NAPRAWA CACHE/LIVE (Maciej 2026-08-10, znalezisko B) -- ten sam błąd co w
    // previewCityEconomy (patrz komentarz tam): `city.podzialPracy` jest `undefined` bez
    // lokalnego override, więc realny tick końca tury liczył split ZAWSZE na statycznym
    // `params.suwaakPracaBudynki`, ignorując globalny suwak Pracy gracza. `econCity.podziałPracy`
    // (toEconomyCity → resolveCityPodzialPracy, wyżej) już rozwiązuje override/global poprawnie.
    // / EN: same bug as previewCityEconomy above -- the real end-of-turn tick ignored the
    // global Praca slider for cities without a local override; `econCity.podziałPracy` already
    // resolves it correctly.
    const udzialBudynki = econCity.podziałPracy.procentBudynki / 100;
    const { doBudynkow, doPuli } = splitPraca(yld.praca, udzialBudynki);
    // doPuli is credited to the empire pool below. Work-to-tax conversion is a
    // separate, explicit owner action, so this city tick never monetizes it.

    // WIRE 4: oblezenie -- zegar glodu
    // Gdy city.oblegane === true: pomijamy dochod zywnosci z pol, odejmujemy zuzycie.
    // Gdy false/undefined: zachowanie BEZ ZMIAN (pelna wsteczna kompatybilnosc).
    const isOblegane = city.oblegane === true;
    let magazynPoTurze: number;
    let obleganyGlod = false;

    if (isOblegane) {
      // Brak dochodu zywnosci z pol (magazyn tylko maleje).
      // Zuzycie: kazdy mieszkaniec + kazda jednostka garnizonu zjada 1/ture.
      const garnizon = (city.garnizon != null && city.garnizon > 0) ? city.garnizon : 0;
      const zuzycie = city.population + garnizon;
      const magazynPrzed = getCityFood(city);
      magazynPoTurze = Math.max(0, magazynPrzed - zuzycie);
      obleganyGlod = magazynPoTurze <= 0;

      // Podczas oblezenia: brak wzrostu populacji (populationGrowth nie wola sie).
      // Zapisz magazyn z powrotem.
      city.magazynZywnosci = magazynPoTurze;

      const tick: CityEconomyTick = {
        cityId:            city.id,
        ownerId:           city.ownerId,
        ownerEra,
        praca:             yld.praca,
        // Route proceeds are added after local tax modifiers and Wealth.
        pieniadz:          pieniadzPoWealth + pieniadzZTras,
        pieniadzBrutto:    yld.pieniadz,
        zywnoscNetto:      0,           // brak dochodu podczas oblezenia
        nauka:             yld.nauka,
        luksus:            yld.luksus,
        kultura:           yld.kultura,
        ludnoscPrzed:      city.population,
        ludnoscPo:         city.population, // populacja nie zmienia sie podczas oblezenia
        wzrost:            false,
        ubytek:            false,
        zdrowie,
        doBudynkow,
        doPuli,
        wealthMnoznik:     wt.mnoznik,
        wealthZadowolenie: wt.zadowolenie,
        garncarniaSurplusZadowolenie: garncarniaZadowolenie,
        pieniadzZPracy:    yld.pieniadzZPracy,
        pieniadzZTras,
        oblegany:          true,
        obleganyGlod,
        magazynPoTurze,
        maSpichlerz,
        maSpichlerzII,
        spichlerzCeramika: spichlerzState.ceramikaActive,
        spichlerzSol: spichlerzState.solActive,
        procentRozwoj: Math.round((poziomRacji / 6) * 100),
        zywnoscBrutto: 0,
        kosztRacji: 0,
        bilansLokalny: 0,
        poziomRacji,
      };
      result.perCity.push(tick);

      // Accumulate income for upkeep balance (wliczajac dochod z tras -- Handel E3).
      incomeByOwner.set(city.ownerId, (incomeByOwner.get(city.ownerId) ?? 0) + tick.pieniadz);

      result.cities         += 1;
      result.totalPraca      += yld.praca;
      result.totalPieniadz   += tick.pieniadz;
      result.totalNauka      += yld.nauka;
      result.totalLuksus     += yld.luksus;
      result.totalKultura    += yld.kultura;
      result.totalZywnosc    += 0;   // brak dochodu zywnosci z pol podczas oblezenia
      result.totalPracaPula  += doPuli;
      // brak wzrostu/ubytku populacji podczas oblezenia

      continue;
    }

    // --- Normalna sciezka (nie oblegane) — PYTANIE-85: bilans lokalny, wzrost po centrali ---

    const before = city.population;
    const growthPreview = computeGrowthPercentV85({
      population: city.population,
      poziomRacji: foodBal.poziomRacji,
      zdrowie,
      szczescieNetto: computeGrowthHappinessNetto(
        wt.zadowolenie,
        garncarniaZadowolenie > 0,
        maSpichlerz || maSpichlerzII,
      ),
      wealthPoziom: wt.poziom,
      spichlerzState,
      civKey: growthCivByOwner.get(city.ownerId) ?? null,
      difficultyCivKey: ownerCivByOwnerId.get(city.ownerId) ?? null,
      ownerEra,
      isHumanOwner: options?.humanOwnerIds?.includes(city.ownerId) ?? city.ownerId === 0,
      difficulty,
      rationParams,
    });

    const ownerEpoka = ownerEra;
    const mpMults = civManpowerMatrixMults(ownerCivKey, undefined, civManpowerMults(ownerBonusy));
    if (city.manpower === undefined) {
      city.manpower = cityManpowerMax(city.population, ownerEpoka, mpMults.maxMult);
    }
    const availableBeforeRegen = city.manpower;
    city.manpower = tickManpowerRegen(
      city,
      ownerEpoka,
      loadManpowerRegenParams(),
      mpMults.regenMult,
      mpMults.maxMult,
      manpowerRegenRoomByOwner.get(city.ownerId) ?? Number.POSITIVE_INFINITY,
    );
    manpowerRegenRoomByOwner.set(city.ownerId, Math.max(0,
      (manpowerRegenRoomByOwner.get(city.ownerId) ?? 0)
        - Math.max(0, city.manpower - (availableBeforeRegen ?? 0))));

    magazynPoTurze = city.wzrostUlamkowy ?? 0;

    incomeByOwner.set(city.ownerId, (incomeByOwner.get(city.ownerId) ?? 0) + pieniadzPoWealth + pieniadzZTras);

    const tick: CityEconomyTick = {
      cityId:            city.id,
      ownerId:           city.ownerId,
      ownerEra,
      praca:             yld.praca,
      pieniadz:          pieniadzPoWealth + pieniadzZTras,
      pieniadzBrutto:    yld.pieniadz,
      zywnoscNetto:      foodBal.bilansLokalny,
      nauka:             yld.nauka,
      luksus:            yld.luksus,
      kultura:           yld.kultura,
      ludnoscPrzed:      before,
      ludnoscPo:         before,
      wzrost:            false,
      ubytek:            false,
      zdrowie,
      doBudynkow,
      doPuli,
      wealthMnoznik:     wt.mnoznik,
      wealthZadowolenie: wt.zadowolenie,
      garncarniaSurplusZadowolenie: garncarniaZadowolenie,
      pieniadzZPracy:    yld.pieniadzZPracy,
      pieniadzZTras,
      oblegany:          false,
      obleganyGlod:      false,
      magazynPoTurze,
      maSpichlerz,
      maSpichlerzII,
      spichlerzCeramika: spichlerzState.ceramikaActive,
      spichlerzSol: spichlerzState.solActive,
      procentRozwoj: Math.round((poziomRacji / 6) * 100),
      zywnoscBrutto,
      kosztRacji: foodBal.kosztRacji,
      bilansLokalny: foodBal.bilansLokalny,
      poziomRacji,
      wzrostProcent: growthPreview.total,
      wzrostUlamkowyPo: city.wzrostUlamkowy ?? 0,
    };
    result.perCity.push(tick);

    result.cities         += 1;
    result.totalPraca      += yld.praca;
    result.totalPieniadz   += tick.pieniadz;
    result.totalNauka      += yld.nauka;
    result.totalLuksus     += yld.luksus;
    result.totalKultura    += yld.kultura;
    result.totalZywnosc    += foodBal.bilansLokalny;
    result.totalPracaPula  += doPuli;
  }

  // R-WEB-UI-RESOURCE-SOURCE-LEDGER-SKAD-ZAPASY-Q1 (partia 3a): migawki magazynu państwa wokół
  // Mennicy i ścięcia capu -- tylko do zapisu w dzienniku (różnica po − przed), bez wpływu na stan.
  const ledgerBeforeMennica = ledgerEnabled
    ? new Map([...new Set(cities.map(c => c.ownerId))].map(oid => [oid, { ...ownerResourceStockAll(cities, oid) }]))
    : undefined;

  // PYTANIE-84-U-13: drain Mennicy po plonach (łaska = efekt bez pobrania Złota).
  applyMennicaZlotoDrainForOwners(
    cities,
    mennicaOwners,
    resolveOwnerTech,
    playerZbadane,
    resolveOwnerZlotoAccess,
  );
  if (ledgerBeforeMennica) {
    for (const [oid, before] of ledgerBeforeMennica) {
      recordStockDeltaToTurn(
        ledgerTurnFor(result.resourceLedgerByOwner, oid),
        before,
        ownerResourceStockAll(cities, oid),
        `mennica|${oid}`,
        { kind: 'mennica', label: 'Mennica (złoto)' },
      );
    }
  }

  // SUROW-CIV-01: klamruj sumę city.surowce po pipeline (teren + konwertery + drain Spichlerza).
  const ledgerBeforeCap = ledgerEnabled
    ? new Map([...new Set(cities.map(c => c.ownerId))].map(oid => [oid, { ...ownerResourceStockAll(cities, oid) }]))
    : undefined;
  reconcileOwnerResourceCaps(cities, ownerResourceCapFor);
  if (ledgerBeforeCap) {
    for (const [oid, before] of ledgerBeforeCap) {
      recordStockDeltaToTurn(
        ledgerTurnFor(result.resourceLedgerByOwner, oid),
        before,
        ownerResourceStockAll(cities, oid),
        `limit-magazynu|${oid}`,
        { kind: 'limit_magazynu', label: 'Ścięcie nadwyżki ponad limit magazynu' },
      );
    }
  }

  // --- Compute upkeep balance per owner (s.6.4 / s.8.4) ---
  // Collect all unique owner IDs across cities + units.
  const ownerIds = new Set<number>([
    ...cities.map(c => c.ownerId),
    ...econUnits.map(u => u.ownerId),
  ]);
  const buildingsByOwner = new Map<number, BuildingInstanceLike[]>();
  for (const city of cities) {
    const builtIds = builtByCity.get(city.id) ?? [];
    if (builtIds.length === 0) continue;
    const ownerEra = resolveOwnerEra
      ? resolveOwnerEra(city.ownerId)
      : legacyEraForOwner(city.ownerId, playerEra);
    const ownerTech = resolveOwnerTech
      ? resolveOwnerTech(city.ownerId)
      : playerZbadane;
    const list = buildingsByOwner.get(city.ownerId) ?? [];
    for (const bid of builtIds) {
      const bdef = data.buildings.find(b => b.id === bid);
      if (!bdef) continue;
      const level = buildingLevelForEpoch(
        bdef.epokaWejscia,
        ownerEra,
        bdef.maksPoziom,
        bdef.poziomTechGate,
        ownerTech,
      );
      list.push({ record: bdef as unknown as BuildingRecord, level });
    }
    buildingsByOwner.set(city.ownerId, list);
  }
  for (const oid of ownerIds) {
    const income  = incomeByOwner.get(oid) ?? 0;
    const ounits  = econUnits.filter(u => u.ownerId === oid) as unknown as UnitUpkeepLike[];
    const balance = withAdministratorUpkeep(
      upkeepBalance(income, buildingsByOwner.get(oid) ?? [], ounits, unitUpkeepTbl, upkeepParamsForOwner(oid), paceUtrzymaniaWlasciciela(oid, unitPace)),
      totalAdministratorUpkeepForOwner(cities, builtByCity, oid, stateAdmByOwner.get(oid)),
    );
    result.upkeepByOwner.set(oid, balance);
    // P-SUROWCE-BRAK-SZCZEGOLOW-ZUZYCIA: liczone OSOBNO (buildingsResUpkeep / unitsResUpkeep),
    // publikowane OSOBNO do result.resourceUpkeepBuildingsByOwner/UnitsByOwner PONIŻEJ, potem
    // scalone (addResourceCosts) w jeden resUpkeep — panel Surowców czyta oba źródła wprost,
    // nie przelicza od nowa (patrz JSDoc pól wyżej).
    const buildingsResUpkeep: Record<string, number> = totalBuildingResourceUpkeep(
      buildingsByOwner.get(oid) ?? [],
      buildingResRatioForOwner(oid),
    );
    const unitsResUpkeep: Record<string, number> = totalUnitResourceUpkeep(ounits, typeId =>
      data.units.find(u => u.Jednostka === typeId),
      paceUtrzymaniaWlasciciela(oid, unitPace),
    );
    const resUpkeep: Record<string, number> = { ...buildingsResUpkeep };
    addResourceCosts(resUpkeep, unitsResUpkeep);
    result.resourceUpkeepByOwner.set(oid, resUpkeep);
    result.resourceUpkeepBuildingsByOwner.set(oid, buildingsResUpkeep);
    result.resourceUpkeepUnitsByOwner.set(oid, unitsResUpkeep);
  }

  if (manpowerHeal) {
    const manpowerHealCapByOwner = new Map<number, number>();
    for (const ownerId of new Set(manpowerHeal.units.map(u => u.ownerId))) {
      const era = resolveOwnerEra?.(ownerId) ?? (ownerId === 0 ? playerEra : 1);
      const civKey = ownerCivByOwnerId.get(ownerId);
      const ownerBonusy = civKey ? civBonusyForCivKey(civKey, data.civs) : [];
      const mults = civManpowerMatrixMults(civKey, undefined, civManpowerMults(ownerBonusy));
      const maximum = cities.filter(c => c.ownerId === ownerId)
        .reduce((sum, city) => sum + cityManpowerMax(city.population, era, mults.maxMult), 0);
      const occupied = options?.manpowerOccupiedByOwner?.get(ownerId) ?? 0;
      manpowerHealCapByOwner.set(ownerId, Math.max(0, maximum - occupied));
    }
    tickManpowerUnitReplenishment(
      cities,
      manpowerHeal.units,
      difficulty,
      resolveOwnerEra ?? ((oid: number) => (oid === 0 ? playerEra : 1)),
      (oid: number) => {
        const key = ownerCivByOwnerId.get(oid);
        return key ? civBonusyForCivKey(key, data.civs) : [];
      },
      manpowerHeal.getMaxHp,
      undefined,
      manpowerHeal.onUnitHpChanged,
      (oid: number) => {
        const key = ownerCivByOwnerId.get(oid);
        if (!key) return undefined;
        return {
          mp_regen_proc: civMatrixParam(key, 'mp_regen_proc'),
          mp_max_proc: civMatrixParam(key, 'mp_max_proc'),
          mp_koszt_jednostki_proc: civMatrixParam(key, 'mp_koszt_jednostki_proc'),
        };
      },
      manpowerHealCapByOwner,
    );
  }

  return result;
}

// ---------------------------------------------------------------------------
// R-WEB-RESOURCE-BUILDING-PANEL-FORECAST-Q1 -- prognoza produkcji surowcow na nastepna ture
// ---------------------------------------------------------------------------

export interface ProductionForecastInput {
  cities: ReadonlyArray<City>;
  map: GameMap;
  data: GameData;
  difficulty: Difficulty;
  builtByCity: ReadonlyMap<string, readonly string[]>;
  playerEra: number;
  playerZbadane: ReadonlySet<string>;
  ownerCivByOwnerId?: ReadonlyMap<number, string>;
  resolveOwnerEra?: OwnerEraResolver;
  resolveOwnerTech?: OwnerTechResolver;
  resolveOwnerZlotoAccess?: OwnerZlotoAccessResolver;
  resolveOwnerActiveLabels?: OwnerActiveLabelsResolver;
  resolveOwnerEmpireStock?: OwnerEmpireStockResolver;
  /** Gdy true: zapasy w klonie = 0 (bez przyciecia do limitu magazynu, bez wejsc konwerterow) -- do "maksimum" dopywu z mapy. */
  ignoreStock?: boolean;
}

export interface ProductionForecastResult {
  /** ownerId -> surowiec -> ile wyprodukuja konwertery w nastepnej turze (te same receptury co realny tick). */
  producedByOwner: Map<number, Record<string, number>>;
  /** ownerId -> drewno/kamien -> faktyczny dopyw z mapy (z bonusem Stolarni / Warsztatu kamieniarskiego). */
  rawInflowByOwner: Map<number, Record<string, number>>;
  /** cityId -> buildingId -> wykorzystanie mocy konwertera w nastepnej turze (ten sam przebieg co produkcja). */
  utilizationByCity: Map<string, Record<string, ConverterBuildingUtilization>>;
}

/**
 * Prognoza produkcji NASTEPNEJ tury: TEN SAM kod co realny tick (`advanceCityEconomy`, faza produkcji:
 * `tickEmpireResourcePipeline`) uruchomiony na KLONIE miast -- zadnej osobnej formuly. Uwzglednia wylaczone
 * budynki (`operationalBuiltByCity` w srodku), biezace zapasy wejsc, konkurencje o wspolne wejscia
 * (kolejnosc miast/receptur jak w ticku) i limit magazynu. Nie zmienia zadnego stanu gry ani modulu
 * (tryb `productionForecastOnly` konczy przed zapisem stanu Spichlerza). "Jesli nic sie nie zmieni
 * do konca tury": nie widzi handlu/zdarzen/zakupow, ktore zajda przed tickiem.
 */
export function forecastNextTurnProduction(input: ProductionForecastInput): ProductionForecastResult {
  const clone = structuredClone(input.cities) as City[];
  const utilizationOut = new Map<string, Record<string, ConverterBuildingUtilization>>();
  if (input.ignoreStock) for (const c of clone) c.surowce = {};
  const r = advanceCityEconomy(
    clone, input.map, input.data, input.difficulty, [], new Map(), input.builtByCity,
    input.playerEra, input.playerZbadane, input.ownerCivByOwnerId ?? new Map(), new Map(),
    input.resolveOwnerEra, input.resolveOwnerTech,
    'wysoki', new Map(), new Map(), new Map(), new Map(),
    input.resolveOwnerZlotoAccess ?? (() => true),
    input.resolveOwnerActiveLabels, input.resolveOwnerEmpireStock,
    new Map(), undefined, new Map(), new Map(), new Map(), undefined, new Map(),
    { productionForecastOnly: true, utilizationOut },
  );
  return { producedByOwner: r.converterProducedByOwner, rawInflowByOwner: r.rawInflowByOwner ?? new Map(), utilizationByCity: utilizationOut };
}
