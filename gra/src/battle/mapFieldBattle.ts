/**
 * mapFieldBattle.ts — atak miasta bez muru z mapy (F-P1-01 / C1).
 * Logika lane C: preBattle → Auto / Ręczna / Wycofaj → capture po wygranej.
 * Wpięcie UI/stanu → Grupa F (main.ts).
 * Spec: dyspozycje/_handoff/A-do-C_map-attack-city-F-P1-01.md
 */

import type { City } from '../game/cities';
import { isBarbarian } from '../game/barbarians';
import type { MapSiegeContext } from '../game/mapSiegeDetect';
import {
  collectCityDefRoster,
  defenderSideTitle,
  hasCityDefenders,
} from '../game/siegeDefenders';
import type { TerrainEntry } from '../game/combat';
import { cityGatedTerrainMultiplier } from '../game/city-defense';
import {
  autoBattleWinPct,
  resolveAutoBattleByPower,
  sumRosterFieldM,
  sumRosterFieldMSplit,
} from '../game/auto-battle-power';
import type { UnitPowerInput } from '../game/unit-power';
import { armyFieldPower } from '../game/unit-power';
import { veteranCombatBonusFrac, applyVeteranFracToCombatUnit } from '../game/veteran';
import { snapshotRosterPositions } from '../game/post-battle-map';
import type { RuntimeUnit } from '../units/setup';
import { collectAtkRosterNearCity } from '../units/battleRoster';
import type { BattleEventLog } from '../units/battleRoster';
import { battleReserveNotice } from '../game/post-battle-map';
import type { PreBattleInfo, PreBattleCallbacks, PreBattleOptions } from '../ui/preBattle';
import type { WeakenedNote } from '../ui/battle-weakened-note';
import type { BattleOpts, BattleResult, BattleUnit } from './battleScene';
import type { CivBonusEntry } from '../game/civ-bonuses';
import { setMood } from '../audio/muzyka-antyczna';

export interface MapFieldBattleAction {
  attacker: RuntimeUnit;
  ctx: MapSiegeContext;
}

export interface OpenCityFieldBattlePlan {
  city: City;
  anchor: RuntimeUnit;
  atkRoster: RuntimeUnit[];
  defRoster: RuntimeUnit[];
  militiaDefs: Map<string, Record<string, unknown>>;
  terrain: string;
  structBonusPct: number;
  preBattle: PreBattleInfo;
  battleHex: { q: number; r: number };
}

export interface MapFieldBattleLaunchDeps {
  cities: City[];
  units: RuntimeUnit[];
  turn: number;
  /** R-WEB-DETERMINISM-AUTO-BATTLE-RNG-Q1: strumien z ziarna gry dla rzutu upsetu auto-walki (main.ts). */
  autoBattleRng?: (defQ: number, defR: number, atkId: string | number) => () => number;
  getTerrainAt: (q: number, r: number) => string;
  getStructBonus: (q: number, r: number) => number;
  unitDefFor: (u: RuntimeUnit) => UnitPowerInput & Record<string, unknown>;
  unitHealth: (def: UnitPowerInput) => number;
  /** Canonical runtime maximum including game HP pace and unit bonuses. */
  maxHpForRuntime?: (u: RuntimeUnit) => number;
  unitAtak: (def: UnitPowerInput) => number;
  civLabelForOwner: (ownerId: number) => string;
  civBonusyForOwnerId: (ownerId: number) => readonly CivBonusEntry[];
  /** Portrety wladcow (leaderPortraits.ts) w medalionach BattleScene/preBattle -- opcjonalne,
   *  brak = BattleScene domyslnie era=1 (kamien), zero regresji dla starych wywolan. */
  eraForOwnerId?: (ownerId: number) => number;
  /** ikonaId cywilizacji (civs.json) dla ownerId -- portret wladcy w medalionie preBattle. */
  civIdForOwner?: (ownerId: number) => string;
  /**
   * R-MP-PORTRET (2026-07-24): ownerId to miasto-panstwo klastra (isOwnerClusterCityState)?
   * Opcjonalne -- brak = false dla wszystkich (zero regresji dla starych wywolan), medalion
   * dowodcy MP wraca wtedy do ikony-symbolu kultury zamiast portretu-zdjecia glownej cyw.
   */
  isCityStateForOwner?: (ownerId: number) => boolean;
  /** R-WEB-BATTLE-WEAKENED-HUNGER-DEFICIT-WARNING-Q1: kara głodu/deficytu strony (tylko okno preBattle). */
  oslabienieForRoster?: (roster: RuntimeUnit[]) => WeakenedNote | undefined;
  lookupUnitDef: (typeId: string) => unknown;
  runtimeToBattleUnit: (u: RuntimeUnit, def: unknown, color: number) => BattleUnit;
  /** Auto-moc M: veteran + fortify (+50% Obr. gdy pole lub garnizon bez muru). */
  fortifyScaledDefFor: (u: RuntimeUnit) => UnitPowerInput & Record<string, unknown>;
  terrainCombatData: readonly TerrainEntry[];
  battleData: { terrainData?: unknown[]; counters?: unknown[]; units?: unknown[] };
  showHint: (msg: string, ms?: number, aboveBattle?: boolean) => void;
  showPreBattle: (
    info: PreBattleInfo,
    cb: PreBattleCallbacks,
    opts?: PreBattleOptions,
  ) => void;
  hidePreBattle: () => void;
  applyMapBattleOutcomeWithSummary: (
    atkRoster: RuntimeUnit[],
    defRoster: RuntimeUnit[],
    winner: BattleResult['winner'] | 'remis',
    survivors: BattleUnit[] | undefined,
    opts: {
      battleQ: number;
      battleR: number;
      atkStart: Map<string | number, { q: number; r: number }>;
      lossAtkPct?: number;
      lossDefPct?: number;
      allowCityCapture?: boolean;
      /** Faktycznie wystawieni (R-WEB-BATTLE-UNDEPLOYED-UNITS-LOST-Q1). */
      battleEventLog?: BattleEventLog;
    },
    summary: {
      mode: 'auto' | 'manual';
      atkLabel: string;
      defLabel: string;
      atkCivLabel?: string;
      defCivLabel?: string;
      /** R-BITWA-PORTRET-GRACZA-ZNIKNIETY-Q1 (runda 2): bez tych pól medaliony
       * mapowego podsumowania (postBattleSummary.buildCommanderCorner) spadały na
       * generyczny PB_SVG.commander dla OBU stron -- `civIconId` brakujący czyni
       * `leaderPortraitUrl` niewywoływalnym (`!civIconId` gate), a brakujące
       * `isCityState`/`isBarbarian` nie zmieniają tego wyniku (oba `undefined` są
       * falsy), więc żadna z trzech gałęzi ikony (portret/symbol kultury/czaszka)
       * się nie trafia. Dotyczy WYŁĄCZNIE ataku na miasto BEZ MURU z mapy świata
       * (`launchFieldBattleFromMap` -- jedyny wołający tego typu w main.ts) --
       * siostrzana ścieżka szturmu oblężniczego (main.ts, mur) ma te pola od
       * dawna. Dane są już policzone przez `preBattleSideFromRoster` w tym samym
       * pliku (`civId`/`era`/`isCityState`/`isBarbarian`) -- tu WYŁĄCZNIE
       * przekazanie, zero nowego liczenia. */
      atkCivIconId?: string;
      defCivIconId?: string;
      atkIsCityState?: boolean;
      defIsCityState?: boolean;
      atkIsBarbarian?: boolean;
      defIsBarbarian?: boolean;
      atkEra?: number;
      defEra?: number;
      teren?: string;
      placeLabel?: string;
    },
    onContinue: () => void,
  ) => void;
  clearBattleUiState: () => void;
  /** Limit jednostek na strone na polu bitwy (komunikat o rezerwie; brak = bez komunikatu). */
  battleMaxPerSide?: number;
  createBattleScene: (opts: BattleOpts) => { play: (cb: (res: BattleResult) => void) => void; dispose: () => void };
  /** Głód wojska — opcje do BattleOpts (PYTANIE-85). */
  armyHungerBattleOpts?: (atkOwnerId: number, defOwnerId: number) => Pick<BattleOpts, 'attackerArmyHungry' | 'defenderArmyHungry' | 'armyHungerStatMult'>;
  /** Deficyt Złota — opcje do BattleOpts (gold-deficit.ts, R-DEFICYT-ZLOTA-KARA-Q1). */
  goldDeficitBattleOpts?: (atkOwnerId: number, defOwnerId: number) => Pick<BattleOpts, 'attackerGoldDeficit' | 'defenderGoldDeficit' | 'goldDeficitStatMult'>;
  /** P-AI-MOC-BONUS=A: mnożnik walki major AI z bonusWalka (manual battlefield). */
  difficultyBattleOpts?: (atkOwnerId: number, defOwnerId: number) => Pick<BattleOpts, 'attackerDifficultyCombatMult' | 'defenderDifficultyCombatMult'>;
  registerMilitiaDef?: (id: string, def: Record<string, unknown>) => void;
  /** Completed building ids for a city; queued production is not included. */
  getCompletedBuildingIds?: (cityId: string) => readonly string[];
  /** MIGRACJA IDB: Promise -- doQuickSave (main.ts) zapisuje teraz do IndexedDB. */
  onQuickSave?: () => Promise<boolean>;
}

function normFieldVal(v: unknown, fallback: number): number {
  if (v === null || v === undefined || v === '' || v === '—') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function preBattleUnitFromRuntime(
  u: RuntimeUnit,
  unitDefFor: MapFieldBattleLaunchDeps['unitDefFor'],
  unitHealth: MapFieldBattleLaunchDeps['unitHealth'],
  maxHpForRuntime: MapFieldBattleLaunchDeps['maxHpForRuntime'],
  unitAtak: MapFieldBattleLaunchDeps['unitAtak'],
): PreBattleInfo['atakujacy']['units'][0] {
  const def = unitDefFor(u);
  const maxHp = maxHpForRuntime?.(u) ?? u.hpMax ?? unitHealth(def);
  const hp = u.hp == null ? maxHp : Math.max(0, Math.min(maxHp, u.hp));
  return {
    nazwa: u.typeId,
    kategoria: u.category,
    hp,
    maxHp,
    atak: unitAtak(def),
    moc: armyFieldPower(def),
  };
}

function preBattleSideFromRoster(
  roster: RuntimeUnit[],
  title: string,
  civLabel: string,
  unitDefFor: MapFieldBattleLaunchDeps['unitDefFor'],
  unitHealth: MapFieldBattleLaunchDeps['unitHealth'],
  maxHpForRuntime: MapFieldBattleLaunchDeps['maxHpForRuntime'],
  unitAtak: MapFieldBattleLaunchDeps['unitAtak'],
  civIdForOwner?: MapFieldBattleLaunchDeps['civIdForOwner'],
  eraForOwnerId?: MapFieldBattleLaunchDeps['eraForOwnerId'],
  isCityStateForOwner?: MapFieldBattleLaunchDeps['isCityStateForOwner'],
): PreBattleInfo['atakujacy'] {
  const ownerId = roster[0]?.ownerId;
  return {
    nazwa: title,
    cywilizacja: civLabel,
    ownerId,
    civId: ownerId !== undefined ? civIdForOwner?.(ownerId) : undefined,
    era: ownerId !== undefined ? eraForOwnerId?.(ownerId) : undefined,
    isCityState: ownerId !== undefined ? isCityStateForOwner?.(ownerId) : undefined,
    // TEMAT 11 (2026-07-24): isBarbarian(ownerId) jest czysta funkcja (game/barbarians.ts) --
    // nie wymaga osobnego callbacku deps jak isCityStateForOwner (kontekst klastra/miast).
    isBarbarian: ownerId !== undefined ? isBarbarian(ownerId) : undefined,
    units: roster.map(u => preBattleUnitFromRuntime(u, unitDefFor, unitHealth, maxHpForRuntime, unitAtak)),
  };
}

/**
 * unitDefFor(u) + premia weterana (TRZECI SYSTEM, game/veteran.ts) -- audyt
 * 2026-07-26: ta ścieżka (atak na miasto BEZ muru z mapy świata) czytała
 * statystyki wprost z unitDefFor(), bez skalowania weterańskiego, tak samo
 * jak main.ts effectiveDefenderM przed naprawą. Woła TĘ SAMĄ
 * applyVeteranFracToCombatUnit() z veteran.ts co bitwa oglądana/"Pomiń"
 * (battleScene.ts toCombatUnit) -- zero drugiej implementacji premii.
 * Celowo NIE podpięte pod unitDefFor() samo w sobie: unitDefFor() zasila też
 * preBattleUnitFromRuntime (wyświetlanie "moc"/atak w preBattle) i
 * runtimeToBattleUnit (bitwa oglądana), która ma WŁASNĄ warstwę weterana --
 * podmiana globalna podwoiłaby premię tam.
 *
 * PUŁAPKA (patrz main.ts veteranScaledDefFor dla pełnego uzasadnienia,
 * znaleziona przez tools/weterani-test.cjs sekcja 9): unit-power.ts
 * armyFieldPower() zwraca WPROST def.fieldPower (cache eksportu units.json),
 * jeśli jest liczbą -- ignorując przeskalowane surowe pola. Usuwamy to pole
 * po skalowaniu, żeby wymusić przeliczenie z (już przeskalowanych) statystyk.
 */
function veteranScaledDef(
  u: RuntimeUnit,
  unitDefFor: MapFieldBattleLaunchDeps['unitDefFor'],
): UnitPowerInput & Record<string, unknown> {
  const def = unitDefFor(u);
  const frac = veteranCombatBonusFrac(u);
  if (!frac) return def;
  const scaled = applyVeteranFracToCombatUnit(def as any, frac);
  const { fieldPower: _staleFieldPower, ...rest } = scaled;
  return rest;
}

function rosterFieldPowerM(
  roster: RuntimeUnit[],
  powerScaledDefFor: MapFieldBattleLaunchDeps['fortifyScaledDefFor'],
): number {
  return sumRosterFieldM(roster.map(u => ({ typeId: u.typeId, def: powerScaledDefFor(u) })));
}

function effectiveDefenderM(
  defRoster: RuntimeUnit[],
  terrain: string,
  structBonusPct: number,
  atkLeadDef: UnitPowerInput & Record<string, unknown>,
  fortifyScaledDefFor: MapFieldBattleLaunchDeps['fortifyScaledDefFor'],
  terrainCombatData: readonly TerrainEntry[],
): number {
  // C-COMBAT-Q1 (Maciej, 2026-07-26): sam bug jak w main.ts effectiveDefenderM
  // (M = atak+obrona zlane, mnożnik struktury -- fort/posterunek -- mnożył
  // całość) — ten duplikat obsługuje atak na miasto BEZ muru z mapy świata.
  // Wyrównane identycznie: sumRosterFieldMSplit dzieli M na attack/defense,
  // structMult mnożony TYLKO przez defense.
  //
  // C-COMBAT-Q2 (Maciej, 2026-07-26): domyka punkt 3 (kiedyś "WSTRZYMANY") --
  // bonus terenu w obronie MIASTA liczy się WYŁĄCZNIE gdy miasto ma mur. Ta
  // ścieżka obsługuje WYŁĄCZNIE miasto BEZ MURU (validateOpenCityFieldBattle
  // odrzuca city.maMur), więc hasMur jest tu ZAWSZE false -->
  // cityGatedTerrainMultiplier upraszcza się do stałej 1.0 (żaden teren, w tym
  // wzniesienie, nie daje bonusu) -- dokładnie jak main.ts effectiveDefenderM
  // (gałąź miasta), z którą ta funkcja musi liczyć identycznie (patrz tam po
  // pełne uzasadnienie kombinacji ADDYTYWNEJ struct%+teren% i zerowego bonusu
  // terenu na część Ataku obrońcy).
  const split = sumRosterFieldMSplit(
    defRoster.map(u => ({ typeId: u.typeId, def: fortifyScaledDefFor(u) })),
  );
  const cityTerrMult = cityGatedTerrainMultiplier(false, terrain, terrainCombatData as TerrainEntry[]);
  const combinedDefPct = structBonusPct + (cityTerrMult - 1) * 100;
  const terrAdjAttack = split.attack;
  const terrAdjDefense = split.defense * (1 + combinedDefPct / 100);
  return Math.round((terrAdjAttack + terrAdjDefense) * 10) / 10;
}

function preBattleSzanseAtkPct(
  atkRoster: RuntimeUnit[],
  defRoster: RuntimeUnit[],
  terrain: string,
  structBonusPct: number,
  unitDefFor: MapFieldBattleLaunchDeps['unitDefFor'],
  fortifyScaledDefFor: MapFieldBattleLaunchDeps['fortifyScaledDefFor'],
  terrainCombatData: readonly TerrainEntry[],
): number {
  const aLeadDef = unitDefFor(atkRoster[0]!);
  const mAtk = rosterFieldPowerM(atkRoster, fortifyScaledDefFor);
  const mDef = effectiveDefenderM(defRoster, terrain, structBonusPct, aLeadDef, fortifyScaledDefFor, terrainCombatData);
  return autoBattleWinPct(mAtk, mDef);
}

/** Walidacja przed startem potyczki o miasto otwarte. Zwraca komunikat błędu lub null. */
export function validateOpenCityFieldBattle(
  city: City | undefined,
  anchor: RuntimeUnit | undefined,
): string | null {
  if (!city || !anchor) return 'Bitwa: brak miasta lub jednostki atakujacej na mapie.';
  if (city.maMur) return 'Miasto z murem — uzyj Oblezaj/Szturm, nie potyczki polowej.';
  return null;
}

/**
 * PURE poza opcjonalnym registerMilitiaDef: plan potyczki (rostery + preBattle) dla miasta bez muru.
 * #53: militiaDefs rejestrujemy w silniku ZARAZ po ich obliczeniu, PRZED preBattleSzanseAtkPct —
 * inaczej unitDefFor(Milicja) spada na fallback 'wojownika' w prognozie, a walka/Auto liczy na realnej Milicji.
 */
export function planOpenCityFieldBattle(
  action: MapFieldBattleAction,
  city: City,
  anchor: RuntimeUnit,
  units: readonly RuntimeUnit[],
  deps: Pick<
    MapFieldBattleLaunchDeps,
    | 'turn'
    | 'getTerrainAt'
    | 'getStructBonus'
    | 'unitDefFor'
    | 'fortifyScaledDefFor'
    | 'unitHealth'
    | 'maxHpForRuntime'
    | 'unitAtak'
    | 'civLabelForOwner'
    | 'terrainCombatData'
    | 'registerMilitiaDef'
    | 'eraForOwnerId'
    | 'civIdForOwner'
    | 'isCityStateForOwner'
    | 'oslabienieForRoster'
    | 'getCompletedBuildingIds'
  >,
): OpenCityFieldBattlePlan | null {
  if (city.maMur) return null;
  const defenderOptions = {
    completedBuildingIds: deps.getCompletedBuildingIds?.(city.id),
    ownerEra: deps.eraForOwnerId?.(city.ownerId),
  };
  if (!hasCityDefenders(city, units, defenderOptions)) return null;

  const { roster: defRoster, militiaDefs } = collectCityDefRoster(city, units, defenderOptions);
  if (defRoster.length === 0) return null;

  if (deps.registerMilitiaDef) {
    for (const [id, def] of militiaDefs) {
      deps.registerMilitiaDef(id, def);
    }
  }

  const atkRoster = collectAtkRosterNearCity(city, anchor, units);
  const terrain = deps.getTerrainAt(city.q, city.r);
  const structBonusPct = deps.getStructBonus(city.q, city.r);
  const atkLead = atkRoster[0]!;
  const defLead = defRoster[0]!;
  const szanse = preBattleSzanseAtkPct(
    atkRoster,
    defRoster,
    terrain,
    structBonusPct,
    deps.unitDefFor,
    deps.fortifyScaledDefFor,
    deps.terrainCombatData,
  );

  const atkTitle = atkRoster.length > 1
    ? 'Sklad (' + atkRoster.length + ')'
    : anchor.typeId;
  const defTitle = defenderSideTitle(city, defRoster);

  const preBattle: PreBattleInfo = {
    atakujacy: {
      ...preBattleSideFromRoster(
        atkRoster,
        atkTitle,
        deps.civLabelForOwner(anchor.ownerId),
        deps.unitDefFor,
        deps.unitHealth,
        deps.maxHpForRuntime,
        deps.unitAtak,
        deps.civIdForOwner,
        deps.eraForOwnerId,
        deps.isCityStateForOwner,
      ),
      oslabienie: deps.oslabienieForRoster?.(atkRoster),
    },
    obronca: {
      ...preBattleSideFromRoster(
        defRoster,
        defTitle,
        deps.civLabelForOwner(defLead.ownerId),
        deps.unitDefFor,
        deps.unitHealth,
        deps.maxHpForRuntime,
        deps.unitAtak,
        deps.civIdForOwner,
        deps.eraForOwnerId,
        deps.isCityStateForOwner,
      ),
      oslabienie: deps.oslabienieForRoster?.(defRoster),
    },
    teren: terrain,
    szanseAtkPct: szanse,
    miejsce: city.name,
    lokacja: '(' + city.q + ',' + city.r + ')',
    tura: deps.turn,
    canRetreat: true,
  };

  return {
    city,
    anchor,
    atkRoster,
    defRoster,
    militiaDefs,
    terrain,
    structBonusPct,
    preBattle,
    battleHex: { q: city.q, r: city.r },
  };
}

/**
 * C1: klik wrogie miasto bez muru + obrońcy → preBattle → bitwa → capture.
 * F woła z gałęzi `field_battle` routera map-attack-city.
 */
export function launchFieldBattleFromMap(
  action: MapFieldBattleAction,
  deps: MapFieldBattleLaunchDeps,
): void {
  const city = deps.cities.find(c => c.id === action.ctx.city.id);
  const anchor = deps.units.find(u => u.id === action.attacker.id);

  const err = validateOpenCityFieldBattle(city, anchor);
  if (err) {
    deps.showHint(err, 4000);
    return;
  }

  const planOrNull = planOpenCityFieldBattle(action, city!, anchor!, deps.units, deps);
  if (!planOrNull) {
    deps.showHint('Bitwa: brak obrońców — użyj zdobycia bez walki.', 4000);
    return;
  }
  const plan = planOrNull;
  // #53: militiaDefs sa juz zarejestrowane wewnatrz planOpenCityFieldBattle (przed prognoza szans).

  const atkRosterRef = plan.atkRoster.slice();
  const defRosterRef = plan.defRoster.slice();
  const atkStartSnap = snapshotRosterPositions(atkRosterRef);
  const pbInfo = plan.preBattle;

  function rosterToBattleUnits(roster: RuntimeUnit[], color: number): BattleUnit[] {
    return roster.map(u =>
      deps.runtimeToBattleUnit(u, deps.lookupUnitDef(u.typeId), color),
    );
  }

  function summaryMeta(mode: 'auto' | 'manual') {
    return {
      mode,
      atkLabel: pbInfo.atakujacy.nazwa,
      defLabel: pbInfo.obronca.nazwa,
      atkCivLabel: pbInfo.atakujacy.cywilizacja,
      defCivLabel: pbInfo.obronca.cywilizacja,
      // R-BITWA-PORTRET-GRACZA-ZNIKNIETY-Q1 (runda 2): patrz komentarz przy typie
      // `summary` w MapFieldBattleLaunchDeps -- pbInfo już liczy te pola
      // (preBattleSideFromRoster wyżej w tym pliku), tu wyłącznie przekazanie.
      atkCivIconId: pbInfo.atakujacy.civId,
      defCivIconId: pbInfo.obronca.civId,
      atkIsCityState: pbInfo.atakujacy.isCityState,
      defIsCityState: pbInfo.obronca.isCityState,
      atkIsBarbarian: pbInfo.atakujacy.isBarbarian,
      defIsBarbarian: pbInfo.obronca.isBarbarian,
      atkEra: pbInfo.atakujacy.era,
      defEra: pbInfo.obronca.era,
      teren: plan.terrain,
      placeLabel: plan.city.name,
    };
  }

  function doAutoResolve(): void {
    try {
      const aLeadDef = deps.unitDefFor(atkRosterRef[0]!);
      const mAtk = rosterFieldPowerM(atkRosterRef, deps.fortifyScaledDefFor);
      const mDef = effectiveDefenderM(
        defRosterRef,
        plan.terrain,
        plan.structBonusPct,
        aLeadDef,
        deps.fortifyScaledDefFor,
        deps.terrainCombatData,
      );
      const powerRes = resolveAutoBattleByPower({
        mAtk,
        mDef,
        rng: deps.autoBattleRng?.(city!.q, city!.r, anchor!.id),
      });
      if (powerRes.winner === 'none') {
        deps.showHint('Atak: brak sil bojowych w skladzie', 3000);
        deps.clearBattleUiState();
        return;
      }
      const winner: BattleResult['winner'] | 'remis' =
        powerRes.winner === 'tie' ? 'remis'
          : powerRes.winner === 'attacker' ? 'atakujacy'
            : 'obronca';

      deps.applyMapBattleOutcomeWithSummary(
        atkRosterRef,
        defRosterRef,
        winner,
        undefined,
        {
          battleQ: plan.battleHex.q,
          battleR: plan.battleHex.r,
          atkStart: atkStartSnap,
          lossAtkPct: powerRes.lossAtkPct,
          lossDefPct: powerRes.lossDefPct,
          allowCityCapture: true,
        },
        summaryMeta('auto'),
        deps.clearBattleUiState,
      );
    } catch (e) {
      console.error('[MapFieldBattle] auto resolve:', e);
      deps.clearBattleUiState();
    }
  }

  deps.showPreBattle(pbInfo, {
    onAuto: () => {
      deps.hidePreBattle();
      doAutoResolve();
    },
    onBattlefield: () => {
      deps.hidePreBattle();
      const atkLead = atkRosterRef[0]!;
      const defLead = defRosterRef[0]!;
      if (deps.battleMaxPerSide != null) {
        const note = battleReserveNotice(
          atkRosterRef.length, defRosterRef.length, deps.battleMaxPerSide,
          atkLead.ownerId === 0 ? 'atk' : defLead.ownerId === 0 ? 'def' : null,
        );
        if (note) deps.showHint(note, 5000, true);
      }
      setMood('bitwa');
      const bs = deps.createBattleScene({
        attacker: rosterToBattleUnits(atkRosterRef, 0xffd54a),
        defender: rosterToBattleUnits(defRosterRef, 0xc84040),
        teren: plan.terrain,
        data: deps.battleData,
        deploy: true,
        // R-WEB-UI-BATTLE-3D-SIDE-COLORS-BLUE-RED-Q1: rola gracza w scenie 3D (kolor niebieski = gracz).
        // Gdy gracz broni (defLead.ownerId === 0), scena musi dostać 'def'; inaczej domyślne 'atk'
        // malowałoby gracza na czerwono. Brak gracza w obu rolach -> 'atk' (jak dotąd).
        deployPlayerSide: defLead.ownerId === 0 && atkLead.ownerId !== 0 ? 'def' : 'atk',
        // C-COMBAT-Q2 (Maciej 2026-07-26): to ZAWSZE obrona miasta BEZ MURU
        // (validateOpenCityFieldBattle odrzuca city.maMur) -- battleScene.ts
        // gate'uje bonus terenu (Wzgorza/Gory) na obrone miasta wylacznie gdy
        // ma mur; tu hasMur jest zawsze false, wiec bonus terenu wychodzi 0,
        // zgodnie z tabela decyzji ("Miasto bez budynku obronnego" -> 0%).
        cityDefense: true,
        attackerCivBonusy: deps.civBonusyForOwnerId(atkLead.ownerId),
        defenderCivBonusy: deps.civBonusyForOwnerId(defLead.ownerId),
        attackerCivLabel: pbInfo.atakujacy.cywilizacja,
        defenderCivLabel: pbInfo.obronca.cywilizacja,
        attackerSideLabel: pbInfo.atakujacy.nazwa,
        defenderSideLabel: pbInfo.obronca.nazwa,
        attackerEra: deps.eraForOwnerId?.(atkLead.ownerId),
        defenderEra: deps.eraForOwnerId?.(defLead.ownerId),
        attackerIsCityState: pbInfo.atakujacy.isCityState,
        defenderIsCityState: pbInfo.obronca.isCityState,
        attackerIsBarbarian: pbInfo.atakujacy.isBarbarian,
        defenderIsBarbarian: pbInfo.obronca.isBarbarian,
        ...(deps.armyHungerBattleOpts?.(atkLead.ownerId, defLead.ownerId) ?? {}),
        ...(deps.goldDeficitBattleOpts?.(atkLead.ownerId, defLead.ownerId) ?? {}),
        ...(deps.difficultyBattleOpts?.(atkLead.ownerId, defLead.ownerId) ?? {}),
        onCancel: () => setMood('mapa'),
      });
      bs.play((res) => {
        deps.applyMapBattleOutcomeWithSummary(
          atkRosterRef,
          defRosterRef,
          res.winner,
          res.survivors,
          {
            battleQ: plan.battleHex.q,
            battleR: plan.battleHex.r,
            atkStart: atkStartSnap,
            allowCityCapture: true,
            battleEventLog: res.eventLog,
          },
          summaryMeta('manual'),
          () => {
            setMood('mapa');
            deps.clearBattleUiState();
            bs.dispose();
          },
        );
      });
    },
    onCancel: () => {
      deps.hidePreBattle();
    },
    onSave: deps.onQuickSave
      ? () => deps.onQuickSave!()
      : undefined,
  }, { defaultAction: 'manual' });

  console.log(
    '[MapFieldBattle] preBattle',
    plan.city.name,
    'atk=',
    plan.atkRoster.length,
    'def=',
    plan.defRoster.length,
  );
}

/** Eksport pomocniczy dla testów — normFieldVal używany w preBattleUnit. */
export { normFieldVal as _normFieldValForTest };
