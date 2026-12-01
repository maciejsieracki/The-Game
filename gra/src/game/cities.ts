/**
 * cities.ts
 * City founding logic: validation, creation, and name generation.
 *
 * Pure logic -- no DOM, no THREE, no side effects.
 */

import type { GameMap } from '../types/map';
import type { CityAdministrator } from './city-administrator';
import { TerenBazowy } from '../types/hex';
import type { RuntimeUnit } from '../units/setup';
import { hexDistance, isWaterTerrain } from '../units/setup';
import { freshWealthState, type WealthState } from './wealth';
import { readCityFoodBuffer } from './economy-upkeep';
import { sanitizeDisabledBuildings } from './building-toggle';
import {
  DEFAULT_POZIOM_RACJI_LEGACY,
  ensureCityRationDefaults,
  startowyPoziomRacjiDlaWlasciciela,
  WYZYWIENIE_MAX,
} from './population-growth-v85';
import type { SiegeMachinesState } from './siegeMachines';
import type { SiegeEngineTurnState } from './siege-engine-build';
import miastoParams from '../../data/miasto-params.json';
export interface CityPodzialHandlu {
  procentNauka:    number;
  procentPieniadz: number;
  procentLuksus:   number;
}

/**
 * JEDYNY podzial Pracy (R-PRACA-JEDEN-PODZIAL-Q1). Trzymamy JEDNA liczbe —
 * udzial budynkow — bo drugi udzial jest z definicji jej dopelnieniem do 100%.
 * Dwa niezalezne pola pozwalaly wczesniej ustawic stany typu „100% i 50%",
 * ktore nie sumowaly sie do 100%.
 *
 *   procentBudynki      ∈ [50,100]  → kolejka produkcji miasta
 *   procentPuliImperium = 100 − procentBudynki ∈ [0,50] → pula Pracy imperium
 *                                    (budzet ulepszen terenu i prac cywilizacji)
 *
 * To samo pole i ten sam cap obowiazuja globalnie (domyslna wartosc imperium)
 * i lokalnie w miescie (override) — jeden mechanizm, jedna jednostka miary.
 */
export interface CityPodzialPracy {
  procentBudynki: number;
}

/** Profile auto-przydziału pól okolicy (B1.4 / #4C). */
export type OkolicaFocus = 'zrownowazone' | 'zywnosc' | 'produkcja' | 'podatki';

/** Tryb przypisania pól: auto (AI) lub ręczna korekta 👤. */
export type OkolicaTryb = 'auto' | 'reczny';

/** P-MIASTO-DOMYSLNY-PODZIAL-POL-ZYWNOSC (Maciej): domyślny tryb Zarządzania polami
 * dla nowo zakładanego miasta = Żywność (był Zrównoważone). Gracz może zmienić ręcznie
 * po założeniu — to wyłącznie wartość startowa (per-owner global default, patrz
 * empire-city-defaults.ts::freshOwnerDefaultOkolicaFocus + main.ts::seedCityOwnerDefaults).
 * EN: default Field Management mode for a newly founded city = Food (was Balanced).
 * Player can still change it manually after founding — this only changes the starting value. */
export const DEFAULT_OKOLICA_FOCUS: OkolicaFocus = 'zywnosc';
export const DEFAULT_OKOLICA_TRYB: OkolicaTryb = 'auto';

/** Profile auto-kolejki budynków (panel Produkcja). */
export type BudowaFocus =
  | 'zrownowazone'
  | 'wzrost'
  | 'wojsko'
  | 'kultura'
  | 'prawo'
  | 'produkcja';

/** priorytet = AI wg budowaPriorytetTypow; zrownowazone = auto zrównoważone; lista = budowaLista; reczny = ręczna kolejka. */
export type BudowaTryb = 'reczny' | 'priorytet' | 'lista' | 'zrownowazone';

/** Nazwany szablon listy budowy (biblioteka gracza — zapis w save). */
export type BudowaListaSzablon = { id: string; nazwa: string; budynki: string[] };
export type BudowaListaBiblioteka = BudowaListaSzablon[];

export const EMPTY_BUDOWA_LISTA_BIBLIOTEKA: BudowaListaBiblioteka = [];

/** @deprecated Stary format save — tylko migracja przy wczytaniu. */
export type BudowaListaSlot = 'A' | 'B' | 'C';
/** @deprecated Stary format save — tylko migracja przy wczytaniu. */
export type BudowaListaSzablonyLegacy = Record<BudowaListaSlot, string[]>;

let _budowaListaSzablonSeq = 0;

export function newBudowaListaSzablonId(): string {
  _budowaListaSzablonSeq += 1;
  return `budowa-lista-${Date.now()}-${_budowaListaSzablonSeq}`;
}

/** Domyślna nazwa nowego szablonu (np. „Lista 1”, „Lista 2”). */
export function defaultBudowaListaNazwa(biblioteka: BudowaListaBiblioteka): string {
  const used = new Set(biblioteka.map(s => s.nazwa.trim().toLowerCase()));
  for (let i = 1; i < 1000; i++) {
    const candidate = `Lista ${i}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
  return `Lista ${biblioteka.length + 1}`;
}

function isLegacyBudowaListaSzablony(
  raw: unknown,
): raw is BudowaListaSzablonyLegacy {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const o = raw as Record<string, unknown>;
  return 'A' in o || 'B' in o || 'C' in o;
}

function isBudowaListaSzablonArray(raw: unknown): raw is BudowaListaSzablon[] {
  return Array.isArray(raw)
    && raw.every(
      item => item
        && typeof item === 'object'
        && typeof item.id === 'string'
        && typeof item.nazwa === 'string'
        && Array.isArray(item.budynki),
    );
}

/** Wczytaj bibliotekę z save meta — nowy format tablicy lub migracja A/B/C. */
export function loadBudowaListaBiblioteka(
  meta: {
    budowaListaBiblioteka?: unknown;
    budowaListaSzablony?: unknown;
  } | null | undefined,
): BudowaListaBiblioteka {
  const rawNew = meta?.budowaListaBiblioteka;
  if (isBudowaListaSzablonArray(rawNew)) {
    return rawNew.map(s => ({
      id: s.id,
      nazwa: s.nazwa,
      budynki: [...s.budynki],
    }));
  }
  const rawLegacy = meta?.budowaListaSzablony;
  if (isLegacyBudowaListaSzablony(rawLegacy)) {
    const slots: BudowaListaSlot[] = ['A', 'B', 'C'];
    const out: BudowaListaBiblioteka = [];
    for (const slot of slots) {
      const budynki = rawLegacy[slot];
      if (Array.isArray(budynki) && budynki.length > 0) {
        out.push({
          id: newBudowaListaSzablonId(),
          nazwa: `Lista ${slot}`,
          budynki: [...budynki],
        });
      }
    }
    return out;
  }
  if (isBudowaListaSzablonArray(rawLegacy)) {
    return rawLegacy.map(s => ({
      id: s.id,
      nazwa: s.nazwa,
      budynki: [...s.budynki],
    }));
  }
  return [];
}

/** Usuń duplikaty z listy budynków (zachowuje pierwsze wystąpienie). */
export function dedupeBudowaLista(budynki: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of budynki) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/** Tryb auto-enqueue: Priorytet, Zrównoważony lub Lista (nie Ręczny). */
export function isAutoBudowaTryb(t: BudowaTryb | undefined): boolean {
  const v = t ?? DEFAULT_BUDOWA_TRYB;
  return v === 'priorytet' || v === 'lista' || v === 'zrownowazone';
}

export const DEFAULT_BUDOWA_FOCUS: BudowaFocus = 'zrownowazone';
export const DEFAULT_BUDOWA_TRYB: BudowaTryb = 'reczny';

/** Profile auto-ulepszeń terenu (panel Produkcja / EOT). */
export type UlepszeniaFocus = 'zywnosc' | 'surowce' | 'infrastruktura' | 'zrownowazone';

/** auto = gra buduje ulepszenia na końcu tury; reczny = gracz klika na mapie. */
export type UlepszeniaTryb = 'auto' | 'reczny';

/**
 * R-AUTO-PRACA-BUDZET-PROCENT-Q1=B (2026-08-14): % (0–100) skumulowanej puli Pracy imperium
 * NA KONIEC TURY dostępny auto-managerowi ulepszeń terenu. 0 = auto-ulepszenia wyłączone (cała
 * Praca zostaje dla gracza), 100 = auto-manager może wydać całą dostępną pulę (do flat-rezerwy
 * AUTO_ULEPSZENIA_PRACA_RESERVE — patrz auto-improvements.ts). Liczone od puli w momencie wejścia
 * w blok auto-ulepszeń tej tury, NIE od przyrostu tej tury (wprost wykluczone przez właściciela).
 * Zastępuje dawny UlepszeniaPerTurn (1|2|3 sztuk ulepszeń/miasto/turę).
 * / EN: % (0-100) of the empire's cumulative Work pool AT TURN END available to the terrain
 * auto-improvement manager. 0 = auto-improvements disabled (all Work stays with the player), 100
 * = the auto-manager may spend the whole available pool (down to the flat reserve floor
 * AUTO_ULEPSZENIA_PRACA_RESERVE — see auto-improvements.ts). Computed from the pool at the moment
 * the auto-improvement block runs this turn, NOT from this turn's increment (explicitly ruled out
 * by the owner). Replaces the old UlepszeniaPerTurn (1|2|3 items/city/turn).
 */
export type UlepszeniaPracaPercent = number;

export const DEFAULT_ULEPSZENIA_FOCUS: UlepszeniaFocus = 'zrownowazone';
export const DEFAULT_ULEPSZENIA_TRYB: UlepszeniaTryb = 'reczny';

/**
 * R-WEB-AUTOIMPROVE-SIMPLE-FOOD-RULE-NO-TOGGLES-Q1 (właściciel 2026-11-04, ABC A + A): przełączniki „Tylko pola z obywatelami”
 * (`onlyWorked`, `City.ulepszeniaOnlyWorked`, `DEFAULT_ULEPSZENIA_ONLY_WORKED`) i „Wolno wycinać las” (`wolnoWycinacLas`,
 * `City.ulepszeniaWolnoWycinacLas`, `DEFAULT_ULEPSZENIA_WOLNO_WYCINAC_LAS`) USUNIĘTE. Zastępuje je jedna zasada w pickerze
 * (`auto-improvements.ts`): ulepszenia żywnościowe zawsze tylko na polach z obywatelami (wyjątek: obóz łowiecki), wycinka
 * zawsze dozwolona, ale wyłącznie pod farmę/irygację. Stare zapisy mogą nadal niosyć te pola — są CZYTANE bez błędu
 * i IGNOROWANE (brak migracji destrukcyjnej: pola zostają w obiekcie, nic ich nie czyta).
 */
/** Domyślny % dla świeżej polityki (nowa gra) — odpowiednik dawnego DEFAULT_ULEPSZENIA_PER_TURN=1
 *  po migracji 1→33% (patrz migrateUlepszeniaPerTurnToPercent). */
export const DEFAULT_ULEPSZENIA_PRACA_PERCENT: UlepszeniaPracaPercent = 33;

/** Decyzja właściciela R-AI-PRACA-BUDYNKI-ULEPSZENIA-Q1: pełna pula major AI. */
export const AI_MAJOR_ULEPSZENIA_PRACA_PERCENT: UlepszeniaPracaPercent = 100;

/**
 * Maksymalny udział budżetu Pracy (JUŻ przydzielonej polu ulepszeń) rozdysponowywany
 * automatycznie przez `pracaAutoPercent`/`ulepszeniaPracaPercent` — pole (b), niezależne
 * od JEDYNEGO podziału Pracy `CityPodzialPracy.procentBudynki` (pole (a), patrz
 * `MIN_PODZIAL_PRACY_BUDYNKI_PERCENT` / `MAX_PROCENT_PULI_IMPERIUM` niżej).
 */
export const MAX_ULEPSZENIA_PRACA_AUTO_PERCENT: UlepszeniaPracaPercent = 100;

/**
 * P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: naprawia regresję z
 * R-PRACA-SUWAKI-DUPLIKAT-I-CAP-MIASTO-Q1 (Wątek C = A, ECHO właściciela 2026-08-21), która
 * OMYŁKOWO ograniczyła to pole (b) — „Automatyzacja ulepszeń → Ręczny", ile z już
 * przydzielonej puli Pracy na ulepszenia automat rozdysponowuje automatycznie — do
 * capu 50% jedynego podziału Pracy (`MAX_PROCENT_PULI_IMPERIUM`), który dotyczy
 * WYŁĄCZNIE niezależnego pola (a) `CityPodzialPracy.procentBudynki`
 * (`clampPodzialPracyBudynkiPercent`, nietknięte przez tamten temat). Pole (b) wraca do
 * własnego zakresu 0–100% (`MAX_ULEPSZENIA_PRACA_AUTO_PERCENT`), zarówno globalnie
 * (empire), jak i w lokalnym override miasta w trybie „Indywidualne". Patrz
 * zaktualizowane `gra/tools/praca-miasto-limit-50-cap-test.cjs` i
 * `gra/tools/praca-limit-50-test.cjs` (scenariusze 3–9). Wpływa też na migrację starych
 * zapisów (`ensureCitySaveDefaults` niżej) — zapis z override >50% (np. z legacy
 * `ulepszeniaPerTurn=3` → 100%) NIE jest już ścinany do 50% przy wczytaniu.
 */
export function clampUlepszeniaPracaPercent(n: number | undefined | null): UlepszeniaPracaPercent {
  if (typeof n !== 'number' || !Number.isFinite(n)) return DEFAULT_ULEPSZENIA_PRACA_PERCENT;
  return Math.max(0, Math.min(MAX_ULEPSZENIA_PRACA_AUTO_PERCENT, Math.round(n)));
}

/**
 * R-PRACA-JEDEN-PODZIAL-Q1: `EmpirePracaSplit` / `DEFAULT_EMPIRE_PRACA_SPLIT` /
 * `MAX_PRACA_WSPOLNY_WOREK_PROCENT` / `clampPracaWspolnyWorekPercent` USUNIETE.
 * Byly DRUGIM, niezaleznym suwakiem dzielacym te sama Prace jeszcze raz (pula →
 * ulepszenia vs „budzet budynkow imperium"), co dawalo stany nie sumujace sie do
 * 100% („100 i 50") i realny udzial ulepszen 0% przy domyslnych ustawieniach.
 * Kanoniczny, jedyny podzial to `CityPodzialPracy.procentBudynki` (+ jego
 * dopelnienie `procentPuliImperiumZBudynkow`) wyzej — ten sam globalnie i w miescie.
 * Migracja starych zapisow: `main.ts` (blok wczytania `ownerDefaultPodzialPracy`).
 */

/**
 * Migracja starego pola `perTurn`/`ulepszeniaPerTurn` (1|2|3 sztuk/miasto/turę) → nowy %.
 * Mapowanie liniowe do starego maksimum (3 sztuk = 100%): 1→33%, 2→66%, 3→100%.
 * R-AUTO-PRACA-BUDZET-PROCENT-Q1=B — decyzja Operatora (nie było ustalonej reguły właściciela),
 * udokumentowana w raporcie Operatora.
 */
export function migrateUlepszeniaPerTurnToPercent(n: 1 | 2 | 3): UlepszeniaPracaPercent {
  if (n === 1) return 33;
  if (n === 2) return 66;
  return 100;
}

/**
 * Odczytuje % budżetu Pracy z surowego obiektu zapisu, obsługując OBA kształty: nowy
 * (`pracaAutoPercent`/`ulepszeniaPracaPercent`, w zależności od kontekstu wywołania) i stary
 * (`perTurn`/`ulepszeniaPerTurn`, wartość 1|2|3). Nowe pole ma pierwszeństwo, gdy oba obecne
 * (stabilne pod wielokrotnym wywołaniem migracji na tym samym obiekcie). Brak obu → domyślny %.
 */
export function resolveUlepszeniaPracaPercentFromRaw(
  newVal: unknown,
  legacyPerTurn: unknown,
): UlepszeniaPracaPercent {
  if (typeof newVal === 'number') return clampUlepszeniaPracaPercent(newVal);
  if (legacyPerTurn === 1 || legacyPerTurn === 2 || legacyPerTurn === 3) {
    return migrateUlepszeniaPerTurnToPercent(legacyPerTurn);
  }
  return DEFAULT_ULEPSZENIA_PRACA_PERCENT;
}

/** Domyślna polityka auto-ulepszeń imperium (R-AUTO-V2-Q3=C). */
export interface UlepszeniaEmpirePolicy {
  focus: UlepszeniaFocus;
  tryb: UlepszeniaTryb;
  pracaAutoPercent: UlepszeniaPracaPercent;
}

export function freshUlepszeniaEmpirePolicy(): UlepszeniaEmpirePolicy {
  return {
    focus: DEFAULT_ULEPSZENIA_FOCUS,
    tryb: DEFAULT_ULEPSZENIA_TRYB,
    pracaAutoPercent: DEFAULT_ULEPSZENIA_PRACA_PERCENT,
  };
}

/**
 * Domyślna polityka auto-ulepszeń konkretnego właściciela.
 * `freshUlepszeniaEmpirePolicy` pozostaje wspólnym defaultem gracza (33%);
 * każdy właściciel sterowany przez AI (major AI, państwo-miasto i kopia obronna)
 * dostaje pełną własną pulę. Predykat jest wstrzykiwany, aby nie mieszać tej
 * warstwy z klasyfikacją ownerów w main.ts.
 */
export function freshUlepszeniaEmpirePolicyForOwner(
  ownerId: number,
  isAiImprovementOwner: (ownerId: number) => boolean,
): UlepszeniaEmpirePolicy {
  const policy = freshUlepszeniaEmpirePolicy();
  if (isAiImprovementOwner(ownerId)) policy.pracaAutoPercent = AI_MAJOR_ULEPSZENIA_PRACA_PERCENT;
  return policy;
}

/** Oblicza absolutny cap automatu AI z jego skumulowanej puli Pracy. */
export function computeAiImprovementBudgetCap(
  cumulativePracaPool: number,
  pracaAutoPercent: number,
): number {
  const boundedPercent = Math.max(0, Math.min(100, pracaAutoPercent));
  return Math.floor(cumulativePracaPool * boundedPercent / 100);
}

/** Oblicza cap AI z produkcyjnej polityki konkretnego ownera i jego puli. */
export function computeAiImprovementBudgetCapForOwner(
  ownerId: number,
  cumulativePracaPool: number,
  isAiImprovementOwner: (ownerId: number) => boolean,
): number {
  const policy = freshUlepszeniaEmpirePolicyForOwner(ownerId, isAiImprovementOwner);
  return computeAiImprovementBudgetCap(cumulativePracaPool, policy.pracaAutoPercent);
}

/** Efektywne ustawienia auto-ulepszeń miasta (empire lub override lokalny). */
export interface EffectiveUlepszeniaSettings {
  focus: UlepszeniaFocus;
  tryb: UlepszeniaTryb;
  pracaAutoPercent: UlepszeniaPracaPercent;
  override: boolean;
}

export function resolveEffectiveUlepszenia(
  city: City,
  empire: UlepszeniaEmpirePolicy,
): EffectiveUlepszeniaSettings {
  if (city.ulepszeniaOverride === true) {
    return {
      focus: city.ulepszeniaFocus ?? DEFAULT_ULEPSZENIA_FOCUS,
      tryb: city.ulepszeniaTryb ?? DEFAULT_ULEPSZENIA_TRYB,
      // Historyczny budżet automatu (pole (b)) — od P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1
      // ma znów własny zakres 0–100% (`clampUlepszeniaPracaPercent` /
      // `MAX_ULEPSZENIA_PRACA_AUTO_PERCENT`), niezależny od nadrzędnego capu pola (a).
      pracaAutoPercent: clampUlepszeniaPracaPercent(city.ulepszeniaPracaPercent),
      override: true,
    };
  }
  return {
    focus: empire.focus,
    tryb: empire.tryb,
    pracaAutoPercent: empire.pracaAutoPercent,
    override: false,
  };
}

/** Domyślna kolejność typów auto-budowy (bez zrownowazone — catch-all na końcu listy gracza). */
export const DEFAULT_BUDOWA_PRIORYTET_TYPOW: readonly BudowaFocus[] = [
  'wzrost',
  'produkcja',
  'wojsko',
  'kultura',
  'prawo',
];

/** Pięć numerowanych typów priorytetu (bez zrównoważonego — osobny tryb). */
export const BUDOWA_TYP_FOCUS: readonly BudowaFocus[] = [
  'wzrost',
  'wojsko',
  'kultura',
  'prawo',
  'produkcja',
];

export function isBudowaTypFocus(f: BudowaFocus): boolean {
  return f !== 'zrownowazone';
}

/** Usuwa zrownowazone z listy priorytetów; pusta → DEFAULT_BUDOWA_PRIORYTET_TYPOW. */
export function sanitizeBudowaPriorytetTypow(
  list: readonly BudowaFocus[] | undefined | null,
): BudowaFocus[] {
  const filtered = (list ?? []).filter(isBudowaTypFocus);
  if (filtered.length === 0) return [...DEFAULT_BUDOWA_PRIORYTET_TYPOW];
  return [...filtered];
}

/**
 * Domyslny podzial Daniny netto nowego miasta i nowej gry gracza — zgodny z econ-params.json
 * (suwak_handel_*_domyslnie, wszystkie poziomy trudnosci).
 *
 * 60% Nauka / 30% Skarb / 10% Zamoznosc — decyzja wlasciciela 2026-11-14
 * (R-WEB-SETTINGS-DEFAULT-TAX-SPLIT-30-60-10-Q1). Poprzednio 20/60/20 (decyzja 2026-07-25).
 * Stary podzial NIE jest juz domyslnym podzialem gracza; AI korzysta z LEGACY ponizej.
 */
export const DEFAULT_PODZIAL_HANDLU: Readonly<CityPodzialHandlu> = {
  procentNauka:    60,
  procentPieniadz: 30,
  procentLuksus:   10,
};

/**
 * Podzial sprzed 2026-11-14 (20% Nauka / 60% Skarb / 20% Zamoznosc). Uzywany WYLACZNIE tam,
 * gdzie zachowanie AI i starych zapisow musi pozostac bez zmian: seed AI (aiSeedPodzialHandlu),
 * fallback Zamoznosci dla miasta bez podzialu (society-breakdown) i migracja starych zapisow
 * bez zapisanego podzialu imperium (migrateHandelSplitOnLoad). Nie uzywac jako domyslnego gracza.
 */
export const LEGACY_PODZIAL_HANDLU_PRZED_2026_11_14: Readonly<CityPodzialHandlu> = {
  procentNauka:    20,
  procentPieniadz: 60,
  procentLuksus:   20,
};

/** Domyslny podzial Pracy — zgodny z buildEconParams (50% budynki / 50% pula). */
export const DEFAULT_PODZIAL_PRACY: Readonly<CityPodzialPracy> = {
  procentBudynki: 50,
};

/**
 * Cap jedynego podzialu Pracy: budynki NIGDY ponizej 50%, a wiec pula imperium
 * (budzet ulepszen terenu) NIGDY powyzej 50%. Dozwolone 50/50, 70/30, 100/0 —
 * nigdy odwrotnie. To pole jest NIEZALEZNE od budzetu automatu ulepszen
 * (`pracaAutoPercent`/`ulepszeniaPracaPercent`, wlasny zakres 0–100%, warstwa
 * decydujaca ILE z juz przyznanego budzetu rozdysponuje automat — patrz
 * `MAX_ULEPSZENIA_PRACA_AUTO_PERCENT` wyzej i P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1,
 * gdzie mylne zlaczenie tych dwoch pol bylo osobnym regresem).
 */
export const MIN_PODZIAL_PRACY_BUDYNKI_PERCENT = 50;
export const MAX_PODZIAL_PRACY_BUDYNKI_PERCENT = 100;

/**
 * R-AI-PRACA-PODZIAL-STALY-50-50-Q1: podzial Pracy STANDARDOWY (poza ZASADA 3, ktora
 * PRZEKIEROWUJE nadwyzke na ture faktycznego braku kandydatow na ulepszenia — main.ts
 * ok. 29679-29719) dla KAZDEGO AI (cywilizacja glowna I miasto-panstwo, ownerId>0).
 * Zastepuje dawna dynamiczna heurystyke `decideAIEconomySliders` (early 40% / mid 50% /
 * podbicie do 100% w wojnie), ktora mogla zepchnac pule imperium (budzet ulepszen terenu)
 * do ZERA na czas wojny — dokladnie objaw zgloszony przez wlasciciela. Gracz (ownerId===0)
 * BEZ ZMIAN — jego suwak pozostaje w pelni interaktywny w zakresie [MIN_PODZIAL_PRACY_
 * BUDYNKI_PERCENT, MAX_PODZIAL_PRACY_BUDYNKI_PERCENT] powyzej.
 */
export const AI_FIXED_PROCENT_BUDYNKI = 50;

/**
 * Maksymalny udzial Pracy miasta trafiajacy do puli imperium. Z tej puli finansowane
 * sa ulepszenia terenu (przez automat, w granicach `pracaAutoPercent`), a takze cuda
 * na mapie, zakladanie miast, wycinka lasu i utrzymanie ulepszen surowcowych — pula
 * NIE JEST wiec „budzetem ulepszen" i tak tez musi byc nazywana w UI
 * (`PODZIAL_PRACY_PULA_LBL*` nizej).
 */
export const MAX_PROCENT_PULI_IMPERIUM = 100 - MIN_PODZIAL_PRACY_BUDYNKI_PERCENT;

/**
 * R-AI-ULEPSZENIA-MALO-BUDOWANE-Q1 (Krok 3): dolna granica udzialu Pracy AI CYWILIZACJI
 * w puli imperium PODCZAS przekierowania nadwyzki (ZASADA 3 automatu ulepszen,
 * R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 runda 4 — `applyAiImprovementSurplusRedirect`
 * w main.ts). NIE mylic z `MIN_PROCENT_PULI_IMPERIUM` nizej: tamten jest OGOLNYM
 * dolnym koncem calego suwaka (0%, legalny swiadomy wybor gracza „wszystko na
 * budynki"), ten jest WLASNA, WEZSZA granica, ktorej ZASADA 3 — mechanizm AI, nie
 * decyzja gracza — nie wolno przekroczyc w dol.
 *
 * Krok 1 tego tematu zmierzyl zywo (`tools/ai-ulepszenia-malo-budowane-test.cjs`),
 * ze bez tej granicy ZASADA 3 ustawia `procentBudynki` na `MAX_PODZIAL_PRACY_BUDYNKI_PERCENT`
 * (100) — ZERO Pracy do puli imperium — na WIEKSZOSC tur scenariusza bez niedoboru
 * surowca (5 ziaren x 40 tur, `tools/ai4-popyt-obywatele-measure.cjs`: 19-25/40 tur
 * w nadwyzce, pierwsza nadwyzka juz w turze 15-16; wlasny harness tego tematu,
 * populacja rosnaca 4->14 w 80 tur: udzial puli = 0% w 41-58% tur). Zero nie jest
 * tym samym co „przekierowanie nadwyzki na budynki, bo nie ma gdzie budowac
 * ulepszen": pula imperium finansuje TAKZE cuda na mapie, zakladanie miast i
 * wyreb (patrz komentarz przy `MAX_PROCENT_PULI_IMPERIUM` wyzej), wiec zerujac ja
 * calkowicie ZASADA 3 blokuje wszystkie te mechanizmy naraz — szerszy skutek, niz
 * wlasny cel „nie buduj ulepszen na zapas".
 *
 * Wartosc 10 (punkty procentowe) jest decyzja projektowa Operatora, nie wynika z
 * istniejacej stalej — zgloszona w raporcie jako punkt decyzyjny wlasciciela:
 * wystarczajaco niska, zeby przekierowanie nadal bylo WYRAZNE (z normalnego
 * pulapu AI, klamrowanego do `MAX_PROCENT_PULI_IMPERIUM`=50%, spada o 40 punktow,
 * nie o 50 — cyt. „przesuwac srodki", nie „calkowicie odciac"), i wystarczajaco
 * wysoka, zeby AI utrzymalo jakikolwiek postep ulepszen podczas dlugich okresow
 * nadwyzki (np. gdy jedynym wyjsciem z nadwyzki jest wzrost populacji odslaniajacy
 * nowe heksy obrabiane przez obywateli — patrz `getOnlyWorked` w ZASADZIE 2).
 * Przy genuinie zerowej liczbie kandydatow (miasto/terytorium w pelni zabudowane)
 * te 10% nie jest marnowane: zostaje w puli, nietkniete, dostepne na kolejna
 * tura/nowego kandydata — pula NIE jest per-tura budzetem „wydaj albo strac"
 * (`pracaAutoPercent`, warstwa 3, throttluje wydatek automatu z SKUMULOWANEJ puli,
 * nie z tegorocznego przyrostu).
 */
export const MIN_PROCENT_PULI_IMPERIUM_ZASADA3_NADWYZKA = 10;

/**
 * R-PRACA-JEDEN-PODZIAL-Q1 (pkt 6 dispatchu, runda 2/F2) — JEDNO zrodlo nazwy drugiego
 * strumienia jedynego podzialu Pracy dla CALEGO UI.
 *
 * Root cause osmiu nawrotow tego tematu byl nazewniczy: ta sama liczba nazywala sie
 * `doUlepszen` w `cityPanel.ts` (a niosla `doPuli`), „Ulepszenia" w
 * `empireDetailPanel.ts`, „Ulepszenia — pula imperium" w `buildModeHud.ts` i
 * „→ Pula imperium — zapas cywilizacji" w widoku szczegolow. Runda 1 ujednolicila
 * `cityPanel.ts` LOKALNYMI stalymi, wiec panel imperium zostal z trzecia nazwa.
 * Stale mieszkaja tutaj, przy modelu podzialu (ten sam plik co
 * `MAX_PROCENT_PULI_IMPERIUM`, importowany przez wszystkie trzy pliki UI) —
 * precedens dla etykiety domenowej w module `game/`: `stockResourceLabel`
 * (`building-stock-cost.ts`), `formatObywateleLabel` (`manpower.ts`).
 *
 * Etykieta laczy slowo wlasciciela („Ulepszenia") z PRAWDZIWYM adresatem („pula
 * imperium"), bo z tej samej puli placa takze cuda na mapie, zakladanie miast,
 * wycinka lasu i utrzymanie ulepszen surowcowych. Samo „Ulepszenia" bylo root-cause'em.
 */
export const PODZIAL_PRACY_PULA_LBL = 'Ulepszenia (pula)';
/** Pelna forma tej samej nazwy — do etykiet, ktore maja miejsce na kwalifikator. */
export const PODZIAL_PRACY_PULA_LBL_PELNA = 'Ulepszenia (pula imperium)';
/** Jedno zdanie opisujace, czym ta pula NAPRAWDE jest — do tooltipow w calym UI. */
export const PODZIAL_PRACY_PULA_TIP = 'Pula Pracy imperium — budżet ulepszeń terenu; z tej samej puli '
  + 'finansowane są też cuda na mapie, zakładanie miast, wycinka lasu i utrzymanie '
  + 'ulepszeń surowcowych.';
/** Minimalny udzial Pracy trafiajacy do puli imperium. */
export const MIN_PROCENT_PULI_IMPERIUM = 100 - MAX_PODZIAL_PRACY_BUDYNKI_PERCENT;

export function clampPodzialPracyBudynkiPercent(n: number | undefined | null): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return DEFAULT_PODZIAL_PRACY.procentBudynki;
  return Math.max(
    MIN_PODZIAL_PRACY_BUDYNKI_PERCENT,
    Math.min(MAX_PODZIAL_PRACY_BUDYNKI_PERCENT, Math.round(n)),
  );
}

/**
 * Drugi udzial JEDYNEGO podzialu — zawsze dopelnienie do 100%. Jedyne dozwolone
 * zrodlo tej liczby; nie wolno trzymac jej jako osobnego, ustawialnego pola.
 */
export function procentPuliImperiumZBudynkow(procentBudynki: number | undefined | null): number {
  return 100 - clampPodzialPracyBudynkiPercent(procentBudynki);
}

/** Odwrotnosc: suwak wyrazony w % puli imperium → kanoniczne % budynkow. */
export function podzialPracyZProcentuPuli(procentPuli: number | undefined | null): CityPodzialPracy {
  const p = typeof procentPuli === 'number' && Number.isFinite(procentPuli)
    ? Math.max(MIN_PROCENT_PULI_IMPERIUM, Math.min(MAX_PROCENT_PULI_IMPERIUM, Math.round(procentPuli)))
    : 100 - DEFAULT_PODZIAL_PRACY.procentBudynki;
  return { procentBudynki: clampPodzialPracyBudynkiPercent(100 - p) };
}

/** Domyślny suwak żywność→wzrost (reszta idzie do zapasów armii). Zgodny z suwak_zywnosc_rozwoj_domyslnie normal=100. */
export const DEFAULT_PROCENT_ROZWOJ = 100;

/** Legacy procentRozwoj odpowiadający domyślnemu Wyżywieniu (poziomRacji ma pierwszeństwo w getCityRationLevel). */
export const DEFAULT_PROCENT_ROZWOJ_WYZYWIENIE = Math.round(
  (DEFAULT_POZIOM_RACJI_LEGACY / WYZYWIENIE_MAX) * 100,
);

/** Suwak podziału handlu — tylko wielokrotności 10 (0, 10, …, 100). */
export const HANDEL_PCT_STEP = 10;

/** Maksymalny procent budżetu, który można przeznaczyć na Naukę (hard cap). / EN: maximum percentage of budget for Science. */
export const MAX_PROCENT_NAUKA = 60;

/**
 * P-AI-BADANIA-ZACOFANIE-Q1: budzet Nauki AI (cywilizacja glowna) jest teraz STALY,
 * rownie MAX_PROCENT_NAUKA — NIEZALEZNY od wojny/pokoju/fazy gry/kryzysu finansowego.
 * Zgloszenie wlasciciela: „Ja juz jestem w epoce brazu i za chwile wejde do zelaza, a oni
 * ledwo maja kilka technologii... Powinno byc ustalenie maksymalnie 60% od razu... Nie
 * powinno byc sterowania tym aspektem przez AI". Dawna dynamika w decideAIEconomySliders
 * (game/ai.ts) trzymala procentNauka na 20% przez cala faze early game (isMajorAi &&
 * isEarlyGame, ok. 25-40 tur) i cofala o krok przy kazdej wojnie/kryzysie finansowym —
 * przy typowej agresywnosci AI cywilizacje bywaly w wojnie znaczna czesc partii, wiec 60%
 * bylo osiagane bardzo pozno albo nigdy (zmierzone: diag-nauka-fixed-60.cjs PRZED fixem,
 * procentNauka spadal do 0% w oknach wojny). Dokladnie ten sam wzorzec co
 * AI_FIXED_PROCENT_BUDYNKI (R-AI-PRACA-PODZIAL-STALY-50-50-Q1) wyzej w tym pliku — tam
 * rowniez usunieto dynamike reagujaca na wojne, ktora potrafila zepchnac inny budzet do
 * skrajnej wartosci. Gracz (ownerId===0) BEZ ZMIAN — jego suwak Handlu pozostaje w pelni
 * reczny (podlega wylacznie MAX_PROCENT_NAUKA jak dotychczas, patrz clamp nizej w tym
 * pliku), bez early-game-freeze i bez war/money-crisis auto-decrementu, ktorych AI teraz
 * rowniez nie ma.
 */
export const AI_FIXED_PROCENT_NAUKA = MAX_PROCENT_NAUKA;

export function snapHandelPct(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n / HANDEL_PCT_STEP) * HANDEL_PCT_STEP));
}

/** Wymusza kroki 10% i sumę = 100 (naprawa starych zapisów / błędnego UI). */
export function normalizePodzialHandlu(split: CityPodzialHandlu): CityPodzialHandlu {
  let p = snapHandelPct(split.procentPieniadz);
  let n = snapHandelPct(split.procentNauka);
  let l = snapHandelPct(split.procentLuksus);

  // Limit na Naukę: maksymalnie 60% (R-NAUKA-LIMIT-60-PROC-BUDZETU-Q1). / EN: enforce hard cap on Science.
  n = Math.min(n, MAX_PROCENT_NAUKA);

  let sum = p + n + l;
  if (sum !== 100) {
    l = Math.max(0, Math.min(100, l + (100 - sum)));
    sum = p + n + l;
    if (sum !== 100) {
      n = Math.max(0, Math.min(100, n + (100 - sum)));
      // Po redystrybucji, ponownie limituj Naukę. / EN: re-enforce cap after redistribution.
      n = Math.min(n, MAX_PROCENT_NAUKA);
      sum = p + n + l;
      if (sum !== 100) {
        p = Math.max(0, Math.min(100, p + (100 - sum)));
      }
    }
  }
  return { procentPieniadz: p, procentNauka: n, procentLuksus: l };
}

/**
 * R-WEB-ECONOMY-CONVERTERS-MENNICA-CLAY-ORDER-Q1 (runda 2, decyzja właściciela: napraw błąd gry):
 * podział puli Handlu (Daniny netto) na Naukę / Skarb / Zamożność metodą NAJWIĘKSZYCH RESZT
 * (largest remainder). Pula = pełne jednostki (floor). Każda część = floor(pula × %/100), a
 * brakujące jednostki (pula − Σ części) trafiają do części o największej reszcie ułamkowej
 * (remis: kolejność Nauka, Skarb, Zamożność). Suma części = pula zawsze; mała pula (np. 2 przy
 * 60/30/10) nie zeruje Skarbu. Duża pula przy podziale 60/30/10 zmienia się tylko o ≤ 1 jednostkę
 * na część (proporcje zachowane). / EN: largest-remainder split of the Handel pool, so the
 * parts always sum to the pool and a small pool is not zeroed out by per-part floor().
 */
export function splitHandelLargestRemainder(
  pool: number,
  split: Pick<CityPodzialHandlu, 'procentNauka' | 'procentPieniadz' | 'procentLuksus'>,
): { nauka: number; pieniadz: number; luksus: number } {
  const total = Number.isFinite(pool) && pool > 0 ? Math.floor(pool) : 0;
  const pcts = [split.procentNauka, split.procentPieniadz, split.procentLuksus]
    .map(p => (Number.isFinite(p) && p > 0 ? p : 0));
  if (pcts.reduce((a, b) => a + b, 0) <= 0) return { nauka: 0, pieniadz: 0, luksus: 0 };
  const num = pcts.map(p => total * p);
  const base = num.map(n => Math.floor(n / 100));
  const rem = num.map((n, i) => n - base[i]! * 100);
  let left = total - base.reduce((a, b) => a + b, 0);
  const order = [0, 1, 2].sort((a, b) => (rem[b]! - rem[a]!) || (a - b));
  for (let i = 0; left > 0 && i < 3 * left; i++) {
    base[order[i % 3]!]! += 1;
    left -= 1;
  }
  return { nauka: base[0]!, pieniadz: base[1]!, luksus: base[2]! };
}

/** Redystrybucja pozostałych dwóch pól tak, by suma = 100 po zmianie jednego (kroki 10%).
 *  Nauka ma limit MAX_PROCENT_NAUKA (60%) — nigdy nie może przekroczyć tej wartości,
 *  a gdy jest już na capie, pozostałe pola są prawidłowo clampowane do [0, 100].
 *  / EN: Redistribute the other two fields so sum = 100 after one changes (10% steps).
 *  Science has a MAX_PROCENT_NAUKA cap (60%) — never exceeds it, and when at cap,
 *  other fields are properly clamped to [0, 100].
 */
export function adjustHandelSplit(
  current: CityPodzialHandlu,
  changed: keyof CityPodzialHandlu,
  newVal: number,
): CityPodzialHandlu {
  const next: CityPodzialHandlu = { ...current };
  let changedVal = snapHandelPct(newVal);

  // Jeśli zmienia się Nauka bezpośrednio, clamp do MAX_PROCENT_NAUKA. / EN: cap Science at 60% when changed directly.
  if (changed === 'procentNauka') {
    changedVal = Math.min(changedVal, MAX_PROCENT_NAUKA);
  }

  next[changed] = changedVal;
  const keys = (['procentPieniadz', 'procentNauka', 'procentLuksus'] as const)
    .filter(k => k !== changed);
  let remainder = 100 - next[changed];
  if (remainder < 0) {
    next[changed] = 100;
    keys.forEach(k => { next[k] = 0; });
    return next;
  }
  const [k0, k1] = keys;
  if (k0 === undefined || k1 === undefined) return next;

  // Obsługa limitu MAX_PROCENT_NAUKA: jeśli Nauka jest jednym z k0 lub k1,
  // to clamp ją do maximum (ale nigdy nie poniżej current value jeśli już tam była).
  const naukaKey = (k0 === 'procentNauka' ? k0 : k1 === 'procentNauka' ? k1 : null);
  const nonNaukaKey = naukaKey === k0 ? k1 : naukaKey === k1 ? k0 : null;

  if (naukaKey && nonNaukaKey) {
    // Nauka już na capie — trzymaj ją tam, clamp drugie pole.
    if (current[naukaKey] >= MAX_PROCENT_NAUKA) {
      next.procentNauka = Math.min(MAX_PROCENT_NAUKA, remainder);
      next[nonNaukaKey] = Math.max(0, remainder - next.procentNauka);
      return next;
    }
  }

  const sumOthers = current[k0] + current[k1];
  if (sumOthers <= 0) {
    const half = Math.round(remainder / 2 / HANDEL_PCT_STEP) * HANDEL_PCT_STEP;
    next[k0] = half;
    next[k1] = remainder - half;
    // Jeśli k0 to Nauka, clamp do MAX_PROCENT_NAUKA. / EN: if k0 is Science, clamp to cap.
    if (k0 === 'procentNauka' && next.procentNauka > MAX_PROCENT_NAUKA) {
      next.procentNauka = MAX_PROCENT_NAUKA;
      next[k1] = remainder - next.procentNauka;
    } else if (k1 === 'procentNauka' && next.procentNauka > MAX_PROCENT_NAUKA) {
      next.procentNauka = MAX_PROCENT_NAUKA;
      next[k0] = remainder - next.procentNauka;
    }
    // Ensure both are in [0, 100]. / EN: clamp both fields to [0, 100].
    next[k0] = Math.max(0, Math.min(100, next[k0]));
    next[k1] = Math.max(0, Math.min(100, next[k1]));
    return next;
  }

  let v0 = snapHandelPct(remainder * current[k0] / sumOthers);
  if (v0 > remainder) v0 = Math.floor(remainder / HANDEL_PCT_STEP) * HANDEL_PCT_STEP;

  // Jeśli k0 to Nauka, clamp do MAX_PROCENT_NAUKA. / EN: if k0 is Science, clamp to cap.
  if (k0 === 'procentNauka' && v0 > MAX_PROCENT_NAUKA) {
    v0 = MAX_PROCENT_NAUKA;
  }

  next[k0] = v0;
  next[k1] = remainder - v0;

  // Clamp both fields to [0, 100] — k1 może być ujemne jeśli coś poszło nie tak.
  next[k0] = Math.max(0, Math.min(100, next[k0]));
  next[k1] = Math.max(0, Math.min(100, next[k1]));

  // Jeśli k1 to Nauka, clamp do MAX_PROCENT_NAUKA. / EN: if k1 is Science, clamp to cap.
  if (k1 === 'procentNauka' && next.procentNauka > MAX_PROCENT_NAUKA) {
    next.procentNauka = MAX_PROCENT_NAUKA;
    next[k0] = remainder - next.procentNauka;
    next[k0] = Math.max(0, Math.min(100, next[k0]));
  }

  return next;
}

function freshCityPodzial(): { podzialPracy: CityPodzialPracy } {
  return {
    podzialPracy:  { ...DEFAULT_PODZIAL_PRACY },
  };
}

/** Uzupełnia brakujące pola podziału po wczytaniu starszego zapisu (SAVE_VERSION bez migracji). */
export function ensureCityPodzialDefaults(city: City): void {
  if (city.podzialHandluOverride && city.podzialHandlu) {
    city.podzialHandlu = normalizePodzialHandlu(city.podzialHandlu);
  } else if (city.podzialHandluOverride && !city.podzialHandlu) {
    city.podzialHandlu = { ...LEGACY_PODZIAL_HANDLU_PRZED_2026_11_14 };
  }
  if (!city.podzialPracy) {
    city.podzialPracy = { ...DEFAULT_PODZIAL_PRACY };
  } else {
    city.podzialPracy = {
      procentBudynki: clampPodzialPracyBudynkiPercent(city.podzialPracy.procentBudynki),
    };
  }
}

/** Migracja zapisu v0.1 — podział Handlu/Pracy + Wealth po load. */
export function ensureCitySaveDefaults(city: City): void {
  ensureCityPodzialDefaults(city);
  if (!city.wealthState) city.wealthState = freshWealthState();
  if (!city.okolicaFocus) city.okolicaFocus = DEFAULT_OKOLICA_FOCUS;
  if (!city.okolicaTryb) city.okolicaTryb = DEFAULT_OKOLICA_TRYB;
  if (!city.budowaFocus) city.budowaFocus = DEFAULT_BUDOWA_FOCUS;
  // Migracja: legacy budowaTryb 'auto' → 'priorytet' + [budowaFocus]
  const rawTryb = city.budowaTryb as BudowaTryb | 'auto' | undefined;
  if (rawTryb === 'auto') {
    city.budowaTryb = 'priorytet';
    if (!city.budowaPriorytetTypow?.length) {
      city.budowaPriorytetTypow = [city.budowaFocus ?? DEFAULT_BUDOWA_FOCUS];
    }
  } else if (!city.budowaTryb) {
    city.budowaTryb = DEFAULT_BUDOWA_TRYB;
  }
  // Migracja: legacy priorytet tylko zrownowazone → tryb zrownowazone + domyślna lista typów
  const rawPriorytet = city.budowaPriorytetTypow ?? [];
  if (city.budowaTryb === 'priorytet') {
    const onlyZrownowazone = rawPriorytet.length > 0
      && rawPriorytet.every(f => f === 'zrownowazone');
    if (onlyZrownowazone) {
      city.budowaTryb = 'zrownowazone';
      city.budowaPriorytetTypow = [...DEFAULT_BUDOWA_PRIORYTET_TYPOW];
      city.budowaFocus = 'zrownowazone';
    } else if (rawPriorytet.some(f => f === 'zrownowazone')) {
      city.budowaPriorytetTypow = sanitizeBudowaPriorytetTypow(rawPriorytet);
    }
  }
  if (city.budowaTryb === 'zrownowazone') {
    // R-WEB-SAVE-LOAD-NO-DEFAULT-BUILD-PRIORITY-ON-LOAD-Q1: brak listy = brak listy (jak w żywej grze,
    // nowe miasto ma budowaTryb 'zrownowazone' bez budowaPriorytetTypow); konsumenci mają fallback na undefined.
    // Zapisana lista jest zachowana (tylko sanitize).
    if (city.budowaPriorytetTypow?.length) {
      city.budowaPriorytetTypow = sanitizeBudowaPriorytetTypow(city.budowaPriorytetTypow);
    }
    city.budowaFocus = 'zrownowazone';
  }
  if (city.budowaTryb === 'priorytet' && !city.budowaPriorytetTypow?.length) {
    city.budowaPriorytetTypow = sanitizeBudowaPriorytetTypow(
      [city.budowaFocus ?? DEFAULT_BUDOWA_FOCUS],
    );
  }
  if (!city.budowaLista) city.budowaLista = [];
  if (city.ulepszeniaOverride === true) {
    if (!city.ulepszeniaFocus) city.ulepszeniaFocus = DEFAULT_ULEPSZENIA_FOCUS;
    if (!city.ulepszeniaTryb) city.ulepszeniaTryb = DEFAULT_ULEPSZENIA_TRYB;
    // (ulepszeniaOnlyWorked / ulepszeniaWolnoWycinacLas: pola ze starych zapisów IGNOROWANE — patrz komentarz przy DEFAULT_ULEPSZENIA_PRACA_PERCENT)
    // R-AUTO-PRACA-BUDZET-PROCENT-Q1=B: migracja starego `ulepszeniaPerTurn` (1|2|3 sztuk) →
    // nowy `ulepszeniaPracaPercent` (0-100%). Stary zapis ma tylko `ulepszeniaPerTurn` (bez
    // typu w City — czytany surowo), nowy tylko `ulepszeniaPracaPercent`; nowe pole ma
    // pierwszeństwo, więc powtórne wywołanie tej migracji na tym samym mieście jest stabilne.
    // / EN: migrate the old `ulepszeniaPerTurn` (1|2|3 items) → the new `ulepszeniaPracaPercent`
    // (0-100%). An old save only has `ulepszeniaPerTurn` (no longer typed on City — read raw), a
    // new one only `ulepszeniaPracaPercent`; the new field wins, so re-running this migration on
    // the same city is idempotent.
    const rawCity = city as unknown as { ulepszeniaPracaPercent?: unknown; ulepszeniaPerTurn?: unknown };
    // `ulepszeniaPracaPercent` jest lokalnym ustawieniem historycznego automatu (pole (b)).
    // Od P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1 `clampUlepszeniaPracaPercent` znów egzekwuje
    // własny zakres 0–100% (`MAX_ULEPSZENIA_PRACA_AUTO_PERCENT`) — stary zapis (np. legacy
    // `ulepszeniaPerTurn=3` → 100%) NIE jest tu ścinany do 50%.
    city.ulepszeniaPracaPercent = clampUlepszeniaPracaPercent(
      resolveUlepszeniaPracaPercentFromRaw(
        rawCity.ulepszeniaPracaPercent,
        rawCity.ulepszeniaPerTurn,
      )
    );
  }
  const buf = readCityFoodBuffer(city.magazynZywnosci);
  if (city.magazynZywnosci !== buf) city.magazynZywnosci = buf;
  ensureCityRationDefaults(city);
  // E1 Zadanie 2: magazyn surowcow logistycznych (drewno/kamien/glina/ruda) -- pole
  // addytywne, opcjonalne; brak bumpu SAVE_VERSION. Stary zapis (bez pola) dostaje
  // pusty magazyn.
  if (!city.surowce) city.surowce = {};
  // R-PRODUKCJA-POSTEP-PAMIEC-PO-USUNIECIU-Q1: pole addytywne/opcjonalne --
  // brak w starym zapisie (sprzed tej rundy) = pusta pamięć, zero zmiany
  // zachowania -- ten sam wzorzec co `surowce` wyżej.
  if (!city.postepBudynkowUsuniete) city.postepBudynkowUsuniete = {};
  // R-WEB-RESOURCE-BUILDING-ENABLE-TOGGLE-Q1: brak pola = wszystko wlaczone; smieci z zapisu odsiane.
  sanitizeDisabledBuildings(city);
}

export interface City {
  id: string;
  ownerId: number;
  q: number;
  r: number;
  name: string;
  population: number;
  /**
   * Radius of this city's pre-capture territory, retained when conquest loss
   * reduces population across a range threshold. Optional for legacy saves.
   */
  captureTerritoryRadius?: number;
  magazynZywnosci?: number;
  /**
   * E1 Zadanie 2: magazyn PER-MIASTO surowcow logistycznych zasilajacych converters
   * (game/converters.ts): drewno/kamien (dzis zbierane), docelowo glina/ruda.
   * Klucze ASCII zgodne z DEFAULT_CONVERTER_RECIPES (drewno/kamien/glina/
   * ruda/deski/cegla/braz/ceramika). Pole addytywne/opcjonalne -- brak w starym
   * zapisie = {} (ensureCitySaveDefaults). NIE myl z civ-wide bramkami braz/zelazo/
   * hodowla (zelazo-access.ts / braz-access.ts / livestock-unlock.ts) -- te zostaja
   * bez zmian, to osobny mechanizm (boolean dostep, nie ilosc).
   */
  surowce?: Record<string, number>;
  /**
   * Ustawiane po zbudowaniu budynku 'mury' (odblokowuje='maMur' w buildings.json).
   * Bramkuje TRYB oblezenia na mapie swiata (game/mapSiegeDetect.ts
   * classifyCityAttack/canInitiateSiege/detectAutoSiegeOnCity) oraz tag "Mur
   * miejski" w UI (siegeMapPanel.ts, cityAttackChoice.ts). NIE steruje bonusem
   * procentowym Obrony -- ten liczy sie osobno z cityBuilt (game/city-defense.ts
   * cityWallDefenseBonusPercent), niezaleznie od tej flagi.
   */
  maMur?: boolean;
  /**
   * Ustawiane po zbudowaniu budynku 'fort'/Cytadela (odblokowuje='maFort').
   * REZERWA -- decyzja wlasciciela 2026-07-25 (PYTANIE 82 = A). Flaga jest
   * ustawiana z pola `odblokowuje` w danych, ale swiadomie nie jest jeszcze
   * przez nic odczytywana: premie obronne licza sie z listy zbudowanych
   * budynkow (game/city-defense.ts cityWallDefenseBonusPercent), niezaleznie
   * od tej flagi. Zostawiona pod przyszla mechanike oblezenia.
   */
  maFort?: boolean;
  /**
   * Ustawiane po zbudowaniu budynku 'baszta' (odblokowuje='maBaszta').
   * REZERWA -- decyzja wlasciciela 2026-07-25 (PYTANIE 82 = A), jak przy
   * maFort powyzej: swiadomie jeszcze nieodczytywana, premia Baszty liczy sie
   * z cityBuilt (game/city-defense.ts). Zostawiona pod przyszla mechanike.
   */
  maBaszta?: boolean;
  /**
   * Ustawiane po zbudowaniu budynku 'warsztat_oblezniczy'
   * (odblokowuje='maWarsztatOblezniczy'). REZERWA -- decyzja wlasciciela
   * 2026-07-25 (PYTANIE 82 = A): swiadomie jeszcze nieodczytywana,
   * odblokowanie Katapulty sprawdza budynek bezposrednio (cityBuilt /
   * CITY_BUILDING_PREREQ), nie te flage. Zostawiona pod przyszla mechanike.
   */
  maWarsztatOblezniczy?: boolean;
  /**
   * Czy miasto jest aktualnie oblegane (flaga ustawiana przez UNITS/SILNIK).
   * Gdy true: turn-economy nie nalicza dochodu zywnosci z pol;
   * magazyn maleje o (population + garnizon) na ture.
   */
  oblegane?: boolean;
  /**
   * Liczba jednostek garnizonu w oblezonym miescie.
   * Kazda jednostka zuzywia 1 zywnosc/ture podczas oblezenia.
   * Domyslnie 0 (brak garnizonu / miasto nie oblegane).
   */
  garnizon?: number;
  /** C3: kto oblega (ownerId atakującego) — zapis w save przez cities[]. */
  oblegajacyOwnerId?: number;
  /** R-WEB-SIEGE-NEARBY-UNIT-LOCK-AND-JOIN-BESIEGING-ARMY-Q1: stackGroupId stosu gracza, który faktycznie oblega (brak = stary zapis / AI). */
  siegeArmyGroupId?: string;
  /** C3-Q3=B: zapasy=0 — kapitulacja następnej turze oblężenia / końca tury gracza. */
  siegeCapitulationPending?: boolean;
  /**
   * R-WEB-SIEGE-STARVATION-SURRENDER-Q1: suma maxHP garnizonu w chwili rozpoczecia glodu (zapasy = 0).
   * Brak pola = glod jeszcze nie rozpoczety (stary zapis: pierwszy tick glodu zapisuje je z biezacych maxHP).
   * Kapitulacja gdy sumaHP / to pole < 0,5. Kasowane przy zdjeciu/rozpoczeciu oblezenia.
   */
  siegeStarveStartMaxHp?: number;
  /**
   * R-WEB-CITY-MILITIA-REGEN-COOLDOWN-Q1: tura globalna, OD KTOREJ Milicja miasta znow walczy.
   * Ustawiana (zniszczenie + militia_regen_turns) gdy cala Milicja polegla w bitwie/szturmie.
   * Brak pola (stary zapis) = brak odnowy, Milicja dostepna. Serializowane razem z miastem.
   */
  militiaRegenAtTurn?: number;
  /** OBL-S5: kolejka machin oblężniczych (Taran / Wieża). */
  siegeMachines?: SiegeMachinesState;
  /** R-WEB-SIEGE-ENGINES...: legacy saves omit this; reset by global turn on the next build. */
  siegeEngineBuildsThisTurn?: SiegeEngineTurnState;
  /**
   * Per-miasto override suwaka Daniny/Podatku (Skarb/Nauka/Zamożność).
   * false/undefined = dziedziczy ownerDefaultPodzialHandlu imperium.
   */
  podzialHandluOverride?: boolean;
  /** Własny podział — tylko gdy podzialHandluOverride === true. */
  podzialHandlu?: CityPodzialHandlu;
  /**
   * Per-miasto override globalnego podziału Pracy imperium (analogicznie do
   * podzialHandluOverride). R-MIASTO-USTAWIENIA-GLOBALNE-VS-LOKALNE=A (Maciej 2026-08-09).
   * false/undefined = dziedziczy ownerDefaultPodzialPracy imperium.
   */
  podzialPracyOverride?: boolean;
  /** Per-miasto suwak Pracy; brak/bez override = global default w toEconomyCity. */
  podzialPracy?: CityPodzialPracy;
  /**
   * Wyżywienie: 0…6 co 0,5 (koszt żywności/miesz. = ta wartość). Decyzja 2026-07-30.
   */
  poziomRacji?: number;
  /**
   * Per-miasto override globalnego poziomu Wyżywienia imperium (grupa "Żywność" z
   * R-USTAWIENIA-GLOBALNE-LOKALNE, Maciej 2026-08-10, żywa rozmowa). Wzorem
   * okolicaFocusOverride: pole ZAWSZE konkretnie wypełnione (poziomRacji), broadcast
   * (main.ts) trzyma je w sync dla miast BEZ override. false/undefined = dziedziczy
   * ownerDefaultPoziomRacji imperium.
   */
  poziomRacjiOverride?: boolean;
  /** R-AUTO-RACJE-RAISE-Q5=A: auto obniżanie+podnoszenie Wyżywienia. Gracz: default false/undefined=WYŁ. AI: ignorowane (zawsze auto). */
  autoWyzywienie?: boolean;
  /** Jednorazowa migracja starych racji 1|2|3 → 2|4|6. */
  rationMigratedV114?: boolean;
  /** PYTANIE-85: skumulowany ułamkowy przyrost ludności. */
  wzrostUlamkowy?: number;
  /** PYTANIE-85: licznik tur bez dopłaty z centrali (głód). */
  turyBezDoplaty?: number;
  /**
   * @deprecated PYTANIE-85 — migrowane do poziomRacji przy wczytaniu zapisu.
   * Per-miasto suwak podziału świeżej żywności: % na wzrost ludności (bufor 🍞).
   */
  procentRozwoj?: number;
  /** Profil skupienia pól okolicy (auto-assign). */
  okolicaFocus?: OkolicaFocus;
  /**
   * Per-miasto override globalnego Priorytetu Praca/Żywność (okolicaFocus) imperium.
   * R-MIASTO-USTAWIENIA-GLOBALNE-VS-LOKALNE=A (Maciej 2026-08-09). false/undefined =
   * dziedziczy ownerDefaultOkolicaFocus imperium (main.ts trzyma okolicaFocus w sync
   * broadcastem — patrz empire-city-defaults.ts).
   */
  okolicaFocusOverride?: boolean;
  /** auto | reczny — ręczne 👤 na heksach. */
  okolicaTryb?: OkolicaTryb;
  /** Ręczne przypisanie: "q,r" → liczba 👤 (0|1). */
  okolicaReczne?: Record<string, number>;
  /** Profil auto-kolejki budynków (panel Produkcja) — legacy / pierwszy typ priorytetu. */
  budowaFocus?: BudowaFocus;
  /** priorytet | reczny — ręczny wybór budynków w kolejce. */
  budowaTryb?: BudowaTryb;
  /**
   * Per-miasto override globalnego Priorytetu produkcji (budowaFocus+budowaTryb) imperium.
   * R-MIASTO-USTAWIENIA-GLOBALNE-VS-LOKALNE=A (Maciej 2026-08-09). false/undefined =
   * dziedziczy ownerDefaultBudowaProfil imperium (broadcast — patrz empire-city-defaults.ts).
   * NIE obejmuje budowaPriorytetTypow/budowaLista (per-miasto z natury, patrz komentarz
   * nagłówkowy empire-city-defaults.ts). B1 (rozszerzenie na budowaPriorytetTypow) CELOWO
   * POZA zakresem — czeka na osobną decyzję ABC (Evaluator RUNDA 1, 2026-08-09).
   */
  budowaFocusOverride?: boolean;
  /** Kolejność typów auto-budowy (wyczerp #1 zanim #2). */
  budowaPriorytetTypow?: BudowaFocus[];
  /** ID budynków w kolejności auto-budowy (tryb lista). */
  budowaLista?: string[];
  /** R-AUTO-V2-Q6=A: toast „Lista ukończona” już pokazany dla tego miasta. */
  budowaListaUkonczonaHintShown?: boolean;
  /** R-AUTO-V2-Q3=C: true = własne pola ulepszenia*; false = polityka imperium. */
  ulepszeniaOverride?: boolean;
  /** Profil auto-ulepszeń terenu (żywność / surowce / infra / zrównoważone) — gdy override. */
  ulepszeniaFocus?: UlepszeniaFocus;
  /** auto | reczny — auto na końcu tury z puli Pracy państwa — gdy override. */
  ulepszeniaTryb?: UlepszeniaTryb;
  /** [IGNOROWANE] Stare zapisy mogą nieść `ulepszeniaOnlyWorked` / `ulepszeniaWolnoWycinacLas` (usunięte przełączniki,
   *  R-WEB-AUTOIMPROVE-SIMPLE-FOOD-RULE-NO-TOGGLES-Q1) — typ ich nie deklaruje, kod ich nie czyta. */
  /** R-AUTO-PRACA-BUDZET-PROCENT-Q1=B: % (0–100) budżetu Pracy dla auto-ulepszeń — gdy override.
   *  Stary `ulepszeniaPerTurn` (1|2|3 sztuk) NIE jest już typowany tu — migrowany surowo w
   *  ensureCitySaveDefaults (resolveUlepszeniaPracaPercentFromRaw), zapisy sprzed migracji nadal
   *  mogą mieć to pole na dysku, ale kod go nie czyta poza migracją. */
  ulepszeniaPracaPercent?: UlepszeniaPracaPercent;
  /** B2-Q12=C: tury grace przed rebelią AI (null = brak). */
  revoltGraceRemaining?: number | null;
  /** Miasto pod kontrolą rebeliantów. */
  rebelState?: boolean;
  /** Właściciel sprzed buntu (do wykrycia odbicia po rebelii — B-LAW-Q1). */
  rebelPreviousOwnerId?: number;
  /**
   * R-WEB-CITY-MILITIA-NO-POPULATION-LOSS-Q1: właściciel miasta tuż PRZED ostatnim zdobyciem
   * (zapisywany przez `applyCapturePopulationLoss`). Zdobycie przez tę samą cywilizację
   * (odzyskanie własnego miasta) nie zabiera obywatela. Optional/addytywne — brak pola
   * (stary zapis) = brak odzyskania, zero bumpu SAVE_VERSION.
   */
  capturedFromOwnerId?: number;
  /**
   * R-MIASTA-REBELIA-OCHRONA-20-TUR-Q1: pozostałe tury okna ochrony zbuntowanego miasta
   * (start 20, main.ts `markCityRebellionStarted`/`tickRebelProtectionEndOfTurn`). Dopóki
   * >0 i `rebelState===true`, przejęcie tego miasta przez cywilizację INNĄ niż
   * `rebelPreviousOwnerId` wymusza wypowiedzenie wojny bylemu właścicielowi (main.ts
   * `triggerRebelProtectionWarConsequence`). Kasowane razem z `rebelPreviousOwnerId` w
   * `applyPostCaptureLawOnCapture` (post-capture-law.ts) przy KAŻDYM przejęciu miasta.
   * Optional, plain numeric field — round-tripuje przez save/load tak samo jak
   * `postCaptureLawTurnsRemaining` niżej (żadna specjalna obsługa w save.ts).
   */
  rebelProtectionTurnsRemaining?: number;
  /** Pozostałe tury bonusu Prawa 100% po podboju / odbiciu (B-LAW-Q1). */
  postCaptureLawTurnsRemaining?: number;
  /** true = odbicie po buncie (10 tur); false = świeży podbój (5 tur). */
  wasRebellionReconquest?: boolean;
  /**
   * R-WEB-CITY-ADMINISTRATOR-Q1: administrator miasta (max 1). Brak pola (stary zapis) = brak
   * administratora. Logika: `city-administrator.ts`; tier liczony z budynków, nie zapisywany.
   */
  administrator?: CityAdministrator;
  /**
   * R-WEB-ADMIN-PANSTWO-MIASTO-TWO-TYPES-Q1: LEGACY — dawny administrator ulepszeń przypisany do miasta.
   * Stan żyje teraz na właścicielu (administrator Państwa, `main.ts` `stateAdmByOwner`). Pole czytane TYLKO
   * przez migrację starego zapisu (`migrateCityImprovementAdministratorsToState`) i kasowane po migracji.
   */
  administratorUlepszen?: CityAdministrator;
  /** Stan Wealth per miasto (D3). */
  wealthState?: WealthState;
  /** Skumulowana kultura miasta (UI / playtest). */
  kulturaSkumulowana?: number;
  /** Udział kultury właściciela [0..1]; brak = 1 (miasto założone). Po podboju = 0. */
  ownCultureShare?: number;
  /** D16-A: pozostałe tury immunitetu przed spadkiem poziomu W (start 5). */
  wealthImmunityRemaining?: number;
  /** Tura założenia miasta (opcjonalnie; immunitet W liczy też wealthImmunityRemaining). */
  foundedTurn?: number;
  /**
   * Czy miasto powstało przez założenie, a więc zużywa pulę zakładania miast.
   * `false` oznacza miasto przejęte; brak pola w starym zapisie zachowuje
   * dotychczasową interpretację jako miasto założone.
   */
  foundedByOwner?: boolean;
  /**
   * R-WEB-AI-DEFEND-RECAPTURE-ATTACK-PRIORITY-Q1: ownerId cywilizacji, która MIASTO ZAŁOŻYŁA (twórca).
   * Nie zmienia się przy zdobyciu (zdobyte cudze miasto NIE staje się „założone przeze mnie”).
   * Brak pola w starym zapisie: patrz `cityFounderId` (fallback: bieżący właściciel, o ile
   * `foundedByOwner !== false`; przy `false` twórca nieznany -> fallback `capturedFromOwnerId`).
   * Pole dopisywane przy założeniu oraz leniwie przy pierwszym zdobyciu (`stampCityFounderOnCapture`).
   */
  foundedBy?: number;
  /**
   * Pula Manpower (siła rekrutacyjna miasta). Brak = przy pierwszym odczycie równa manpowerMax.
   * Koszt jednostki: manpowerNaJednostke[epoka] — patrz gra/src/game/manpower.ts.
   */
  manpower?: number;
  /** F-CITY-HEX: plony centrum sprzed wyczyszczenia hexu (nakładka/ulepszenie/złoże). */
  centerWorkedTile?: import('./economy').WorkedTile;
  /** Startowe miasto-państwo (Sparta/Kapua) — founding: min 3 hex; UI: dopisek „· miasto-państwo”. */
  startCityState?: boolean;
  /**
   * P-BARBARZYNCY-ELIMINACJA-CYWILIZACJI-Q1=A (Maciej): tury do następnego DARMOWEGO spawnu
   * jednostki barbarzyńskiej z TEGO miasta -- wyłącznie gdy `ownerId===BARBARIAN_OWNER_ID`
   * (miasto przejęte przez barbarzyńców, temat 7 tego batcha). Odrębne od `cityProd`/kolejki
   * Pracy CELOWO: jednostki w tej grze są KUPOWANE za Pieniądz (patrz production.ts
   * `buildableProduction` -- "Wszystkie jednostki sa kupowane za Pieniadz... zadna nie
   * trafia do kolejki Pracy"), a barbarzyńcy strukturalnie NIE MAJĄ skarbca (ownerTreasury
   * zwraca 0 dla ownerId spoza {0}∪AI -- main.ts ~21132) ani Manpower/puli surowców --
   * spięcie z istniejącym potokiem zakupu (purchaseRecruitmentUnit) wymagałoby wynalezienia
   * gospodarki barbarzyńskiej (skąd złoto?), co jest decyzją bilansu poza zakresem tego
   * zlecenia. Zamiast tego: darmowy, okresowy spawn jednostki WOJSKOWEJ analogiczny do
   * istniejącego `BarbCamp.spawnCooldown`/`tickCamps` (ten sam wzorzec, main.ts wywołuje
   * `tickBarbarianCityGarrisons` obok `tickCamps` w tym samym ticku barbarzyńców) --
   * strukturalnie NIGDY nie produkuje budynków (funkcja zwraca WYŁĄCZNIE spawny jednostek,
   * nie dotyka `cityProd`/kolejki Pracy w ogóle), więc wymóg "nigdy budynki" jest spełniony
   * przez KONSTRUKCJĘ, nie przez filtr na liście kandydatów budynek/jednostka. Optional --
   * miasta niebarbarzyńskie i stare save'y = brak pola = brak efektu (identyczne zachowanie
   * sprzed tej rundy); zwykłe pole liczbowe na `City`, przechodzi save/load round-trip tak
   * samo jak `postCaptureLawTurnsRemaining` wyżej (żadna specjalna obsługa w save.ts).
   * / EN: turns until this city's next FREE barbarian unit spawn -- ONLY meaningful when
   * `ownerId===BARBARIAN_OWNER_ID` (a city captured by barbarians, topic 7 of this batch).
   * Deliberately separate from `cityProd`/the Praca queue: units in this game are PURCHASED
   * with treasury gold (see production.ts `buildableProduction` -- "all units are bought
   * with money... none ever enters the Praca queue"), and barbarians structurally have NO
   * treasury (ownerTreasury returns 0 for any ownerId outside {0}∪AI -- main.ts ~21132), no
   * Manpower, no resource pool -- wiring into the existing purchase pipeline
   * (purchaseRecruitmentUnit) would require inventing a barbarian economy (where would the
   * gold come from?), a balance decision out of scope for this task. Instead: a free,
   * periodic spawn of a MILITARY unit, modeled on the existing `BarbCamp.spawnCooldown`/
   * `tickCamps` (same pattern -- main.ts calls `tickBarbarianCityGarrisons` alongside
   * `tickCamps` in the same barbarian tick) -- structurally NEVER produces buildings (the
   * function returns ONLY unit spawns, never touches `cityProd`/the Praca queue at all), so
   * the "units only, never buildings" requirement is met BY CONSTRUCTION, not by filtering a
   * building/unit candidate list. Optional -- non-barbarian cities and legacy saves = field
   * absent = no effect (identical to pre-this-round behaviour); a plain numeric `City`
   * field, round-trips through save/load exactly like `postCaptureLawTurnsRemaining` above
   * (no special handling in save.ts).
   */
  barbGarrisonSpawnCooldown?: number;
  /**
   * R-PRODUKCJA-POSTEP-PAMIEC-PO-USUNIECIU-Q1 (Maciej, decision-abc.md, ODWRACA
   * P-PROMOCJA-FRONT-RESET-POSTEPU-Q1=B WYŁĄCZNIE dla ścieżki anulowania/
   * usunięcia z kolejki przez gracza -- NIE dla dropFrontItem/promoteToFront
   * naturalnego ukończenia, te zostają bez zmian): Praca zbankowana PER TYP
   * BUDYNKU w TYM mieście dla budynku USUNIĘTEGO z kolejki Pracy (dowolny
   * index -- front LUB pozycja oczekująca; `game/production.ts`
   * `bankRemovedBuildingProgress`, wołane z `ui/cityPanel.ts` `cancelQueueItem`
   * PRZED `dequeue()`). Klucz = building id (buildings.json `id`, to samo pole
   * co `ProductionItem.id` dla `kind==='budynek'`). Niezależna od samej kolejki
   * (`game/production.ts` `CityProduction.kolejka`) -- przetrwa dowolną liczbę
   * tur i usunięć innych budynków (brak TTL/wygasania). Zapis NAJNOWSZEJ próby
   * budowy: ponowne usunięcie tego samego budynku NADPISUJE wcześniejszy zapis
   * (nie sumuje się z nim). Skonsumowana (klucz usunięty z mapy) w momencie
   * ponownego dodania TEGO budynku do kolejki TEGO SAMEGO miasta
   * (`production.ts` `enqueue`/`withdrawBankedBuildingProgress`, wołane z
   * `cityPanel.ts` `addItem`) -- nigdy nie żyje jednocześnie w mapie i w
   * kolejce dla tego samego id. Per-miasto CELOWO (nie globalna dla gracza) --
   * to samo id w innym mieście tej samej cywilizacji ma osobny zapis/brak
   * zapisu. Optional/addytywne -- brak pola (stary zapis sprzed tej rundy) =
   * pusta pamięć, zero zmiany zachowania (`ensureCitySaveDefaults` niżej
   * normalizuje do `{}`, ten sam wzorzec co `surowce` wyżej), zero bumpu
   * SAVE_VERSION.
   * / EN: Praca (work) banked PER BUILDING TYPE in THIS city for a building
   * REMOVED from the Praca queue (any index -- front or waiting;
   * `game/production.ts` `bankRemovedBuildingProgress`, called from
   * `ui/cityPanel.ts` `cancelQueueItem` BEFORE `dequeue()`). Key = building id.
   * Independent of the queue itself -- survives any number of turns and
   * removals of OTHER buildings (no TTL/expiry). Records the MOST RECENT build
   * attempt: removing the same building again OVERWRITES the prior entry
   * (never sums). Consumed (key deleted) the moment this building is re-added
   * to the SAME city's queue (`production.ts` `enqueue`/
   * `withdrawBankedBuildingProgress`, called from `cityPanel.ts` `addItem`) --
   * never lives in both the map and the queue for the same id at once.
   * Deliberately per-city (not global to the player). Optional/additive --
   * missing field on an old save = empty memory, no behaviour change.
   */
  postepBudynkowUsuniete?: Record<string, number>;
  /**
   * R-WEB-RESOURCE-BUILDING-ENABLE-TOGGLE-Q1 (2026-11-11): id budynkow produkujacych surowce,
   * WYLACZONYCH w tym miescie (patrz `game/building-toggle.ts`). Wylaczony budynek nadal stoi,
   * ale nie produkuje, nie zuzywa wejsc i nie generuje utrzymania. Brak pola (stary zapis) =
   * wszystko wlaczone. Serializowane razem z miastem; bez bumpu SAVE_VERSION.
   */
  wylaczoneBudynki?: string[];
}

export const MIN_CITY_DISTANCE = (miastoParams.min_dystans_miast?.wartosc as number) ?? 5;
/** Min dystans od startowych miast-państw przy zakładaniu nowych miast (Maciej 2026-07-04). */
export const MIN_CITY_DISTANCE_START_CITY_STATE = 3;

/** Tylko miasta założone przez cywilizację zużywają limit zakładania. */
export function countsTowardCityFoundingLimit(city: Pick<City, 'foundedByOwner'>): boolean {
  return city.foundedByOwner !== false;
}

/**
 * Jedno źródło prawdy limitu zakładania miast (używane przez `canFoundCity` i przez UI panelu budowy).
 * Limit = baza + (era-1)*5 (era >= 1); liczone są miasta właściciela z `countsTowardCityFoundingLimit`.
 * / EN: single source of truth for the city founding limit (used by canFoundCity and the build panel UI).
 */
export function cityFoundingLimitState(
  cities: ReadonlyArray<Pick<City, 'ownerId' | 'foundedByOwner'>>,
  ownerId: number,
  ownerEra: number,
  cityLimitBase: number,
): { count: number; limit: number; exhausted: boolean } {
  const era = Math.max(1, ownerEra);
  const limit = cityLimitBase + (era - 1) * 5;
  const count = cities.filter(c => c.ownerId === ownerId && countsTowardCityFoundingLimit(c)).length;
  return { count, limit, exhausted: count >= limit };
}

/**
 * R-WEB-UI-CITY-FOUNDING-LIMIT-GREYED-OUT-Q1: podpowiedź blokady przycisku „Załóż miasto”.
 * Limit miast ma pierwszeństwo nad brakiem zasobów (limitu nie da się naprawić zasobami);
 * gdy limit nie jest osiągnięty, zwraca wynik `affordanceReason` bez zmian.
 * / EN: lock hint for the „Found city” button; the city limit takes precedence over affordance.
 */
export function resolveFoundCityLockHint(
  limit: { count: number; limit: number; exhausted: boolean } | null,
  affordanceReason: () => string | null,
): string | null {
  if (limit !== null && limit.exhausted) {
    return `Osiągnięto limit miast (${limit.count}/${limit.limit} w tej epoce)`;
  }
  return affordanceReason();
}

/**
 * R-WEB-AI-DEFEND-RECAPTURE-ATTACK-PRIORITY-Q1: twórca (założyciel) miasta albo `undefined`, gdy nieznany.
 * `foundedBy` jeśli zapisane; stary zapis bez pola: bieżący właściciel (miasto, którego nikt nie
 * zdobył, ma `foundedByOwner !== false`), a przy `foundedByOwner === false` twórca jest nieznany.
 */
export function cityFounderId(
  city: Pick<City, 'ownerId' | 'foundedBy' | 'foundedByOwner'>,
): number | undefined {
  if (city.foundedBy !== undefined) return city.foundedBy;
  return city.foundedByOwner === false ? undefined : city.ownerId;
}

/**
 * „Utracone miasto” cywilizacji `ownerId`: miasto, które ona założyła, a które należy dziś do kogoś
 * innego (dowolna liczba przejść z rąk do rąk). Brak `foundedBy` (stary zapis):
 * fallback na `capturedFromOwnerId === ownerId` (dotychczasowa definicja).
 */
export function isCityLostOf(
  city: Pick<City, 'ownerId' | 'foundedBy' | 'foundedByOwner' | 'capturedFromOwnerId'>,
  ownerId: number,
): boolean {
  if (city.ownerId === ownerId) return false;
  // Twórca zapisany (nowe zapisy/miasta): tylko on decyduje. Brak pola (stary zapis): dotychczasowa
  // definicja = poprzedni właściciel (`capturedFromOwnerId`) — zgodność wsteczna.
  if (city.foundedBy !== undefined) return city.foundedBy === ownerId;
  return city.capturedFromOwnerId === ownerId;
}

/**
 * R-WEB-AI-DEFEND-RECAPTURE-ATTACK-PRIORITY-Q1 (DODATEK 2/3 właściciela 2026-11-08): klasyfikacja miasta
 * PER CYWILIZACJA `ownerId`, wg dwóch faktów: twórca (historia, `cityFounderId`) i obecny właściciel.
 *  - S1 `'S1'`: założone przez ownerId i nadal jego  -> priorytet 1: obrona.
 *  - S2 `'S2'`: założone przez ownerId, obecnie cudze -> priorytet 2: odzyskanie (= isCityLostOf).
 *  - S3 `'S3'`: obecnie ownerId, założone przez kogo innego (zdobyte) -> priorytet 3: utrzymanie.
 *  - `null`: miasto nie jest własne dla ownerId.
 * Klasyfikacja jest per cywilizacja: to samo miasto może być S2 dla założyciela i S3 dla zdobywcy.
 * Stare zapisy bez pola twórcy: patrz `cityFounderId` / `isCityLostOf` (fallbacki).
 */
export type OwnTerritoryClass = 'S1' | 'S2' | 'S3';
export function ownTerritoryClassOf(
  city: Pick<City, 'ownerId' | 'foundedBy' | 'foundedByOwner' | 'capturedFromOwnerId'>,
  ownerId: number,
): OwnTerritoryClass | null {
  if (city.ownerId === ownerId) return cityFounderId(city) === ownerId ? 'S1' : 'S3';
  return isCityLostOf(city, ownerId) ? 'S2' : null;
}

/**
 * Zapamiętuje twórcę PRZED pierwszą zmianą właściciela (wołać, gdy `city.ownerId` to jeszcze
 * poprzedni właściciel). Idempotentne; nie nadpisuje znanego twórcy.
 */
export function stampCityFounderOnCapture(
  city: Pick<City, 'foundedBy' | 'foundedByOwner'>,
  prevOwner: number,
): void {
  if (city.foundedBy === undefined && city.foundedByOwner !== false) city.foundedBy = prevOwner;
}

/**
 * R-MIASTA-LIMIT-PODBOJ-PROWENIENCJA-CYWILIZACJA-Q1: czy miasto było, TUŻ PRZED tym
 * KONKRETNYM podbojem, jeszcze niezależnym miastem-państwem (nigdy wcześniej nie
 * przejętym przez żadną cywilizację) — a nie już własnością innej cywilizacji (czy to
 * dlatego że ta cywilizacja sama je założyła, czy dlatego że wcześniej przejęła je jako
 * miasto-państwo).
 *
 * `city.startCityState` jest ustawiane na `true` WYŁĄCZNIE przy generacji mapy, dla
 * startowych miast-państw klastra (`main.ts`, `foundCityAt` w `spawnClusterSameTypeRivals`/
 * `spawnPendingForeignClusters`) — nigdy nie jest ponownie ustawiane na `true` później.
 * Gaśnie NA MIEŚCIE przy KAŻDYM przejęciu (`clearCityStateFlagOnCapture`,
 * `game/display-names.ts`) i zostaje zgaszone trwale — więc `true` odczytane w tym
 * miejscu oznacza, że TA cywilizacja/gracz jest PIERWSZYM zdobywcą tego miasta w całej
 * partii, a `false`/`undefined` oznacza, że poprzedni właściciel to już pełnoprawna
 * cywilizacja (sama założyła to miasto, albo wcześniej sama przejęła je jako miasto-
 * -państwo — oba te przypadki traktujemy identycznie, zgodnie z ECHO właściciela).
 *
 * KRYTYCZNE: wołający MUSI odczytać ten predykat PRZED `clearCityStateFlagOnCapture`
 * (które gasi flagę NA TYM WŁAŚNIE przejęciu) — w obu dzisiejszych miejscach zmiany
 * `city.ownerId` przy podboju (`post-battle-map.ts` `applyCityCaptureAfterBattle`,
 * `main.ts` `resolveSiegeSurrender`) `clearCityStateFlagOnCapture` jest wołane PO
 * ustawieniu nowego właściciela (przez hak `onOwnerChanged`/wprost), więc odczyt na
 * samym początku tych funkcji jest bezpieczny.
 *
 * Świadomie NIE rozróżnia barbarzyńców/rebeliantów jako poprzedniego właściciela — poza
 * zakresem tego zlecenia (patrz raport operatora rundy 1: nie ma to wpływu na trzy
 * binarne scenariusze testowe z dispatchu, ECHO mówi wprost o "innej cywilizacji").
 */
export function wasIndependentCityStateBeforeCapture(
  city: Pick<City, 'startCityState'>,
): boolean {
  return city.startCityState === true;
}

/**
 * R-WEB-CITY-MILITIA-NO-POPULATION-LOSS-Q1 (doprecyzowanie właściciela 2026-11-03): zdobycie
 * OBCEGO miasta pomniejsza jego ludność o `capture_pop_loss` (dane: miasto-params.json, = 1),
 * nie schodząc poniżej 1. JEDNO miejsce wspólne dla wszystkich ścieżek zdobycia
 * (post-battle-map `applyCityCaptureAfterBattle` — bitwa/szturm/puste miasto; main.ts kapitulacja
 * głodowa). Decyzja o odzyskaniu: zdobywca = poprzedni właściciel (`capturedFromOwnerId`) albo
 * właściciel sprzed buntu (`rebelPreviousOwnerId`, przekazany jako snapshot, bo
 * applyPostCaptureLawOnCapture go kasuje) => to NIE jest obce miasto, 0 straty.
 * ZAŁOŻENIE: miasto o ludności 1 zostaje przy 1 (nie jest niszczone). Zawsze zapisuje
 * `capturedFromOwnerId = prevOwner`. Wołać PRZED zmianą `city.ownerId` / kasowaniem pól buntu.
 * Zwraca faktyczną liczbę utraconych obywateli (0 = wyłączone / brak).
 */
export const CAPTURE_POP_LOSS: number = Math.max(
  0,
  Math.floor(((miastoParams as { capture_pop_loss?: { wartosc?: number } }).capture_pop_loss?.wartosc) ?? 1),
);

export function applyCapturePopulationLoss(
  city: City,
  newOwner: number,
  prevOwner: number,
  rebelPrevOwnerSnapshot?: number,
): number {
  stampCityFounderOnCapture(city, prevOwner);
  const reclaim = newOwner === prevOwner
    || (city.capturedFromOwnerId !== undefined && city.capturedFromOwnerId === newOwner)
    || (rebelPrevOwnerSnapshot !== undefined && rebelPrevOwnerSnapshot === newOwner);
  city.capturedFromOwnerId = prevOwner;
  if (reclaim || CAPTURE_POP_LOSS <= 0) return 0;
  const before = Number.isFinite(city.population) ? city.population : 0;
  if (before <= 1) return 0;
  const after = Math.max(1, before - CAPTURE_POP_LOSS);
  city.population = after;
  return before - after;
}

/** Wiersz raportu zdobycia „Ludność: −N” (null, gdy brak straty). */
export function capturePopLossReportRow(
  loss: number,
): { label: string; value: string; tone: 'loss'; group: 'strata' } | null {
  if (!(loss > 0)) return null;
  return { label: 'Ludność', value: '−' + Math.floor(loss) + ' (straty zdobycia)', tone: 'loss', group: 'strata' };
}

export function canFoundCity(
  q: number,
  r: number,
  cities: City[],
  map: GameMap,
  opts?: {
    withinTerritory?: (q: number, r: number) => boolean;
    foundingCityState?: boolean;
    /** Slot z planu klastra (deferred spawn) — dystans do innych miast już zweryfikowany w map/clusters. */
    clusterStartSlot?: boolean;
    /** ID właściciela (potrzebny do limitu miast per epokę). / EN: owner ID (needed for city limit per era). */
    ownerId?: number;
    /** Era bieżącego właściciela (potrzebna do obliczenia limitu miast). / EN: current owner's era (needed to compute city limit). */
    ownerEra?: number;
    /** Konfiguracja gry zawierająca bazowy limit miast. / EN: game config containing base city limit. */
    gameConfig?: { cityLimitBase?: number };
  },
): { ok: boolean; reason: string } {
  const key = `${q},${r}`;

  if (!(key in map.hexes)) {
    return { ok: false, reason: 'poza mapa' };
  }

  const hex = map.hexes[key];
  if (hex !== undefined) {
    if (isWaterTerrain(hex.terenBazowy)) {
      return { ok: false, reason: 'morze' };
    }
    if (hex.terenBazowy === TerenBazowy.Gory) {
      return { ok: false, reason: 'gory' };
    }
  }

  if (!opts?.clusterStartSlot) {
    for (const city of cities) {
      // Próg 3 obowiązuje gdy ALBO istniejące miasto jest państwem-miastem,
      // ALBO zakładane miasto jest państwem-miastem (kopia typu). Wcześniej brano
      // pod uwagę tylko flagę istniejącego miasta — a stolice (gracza i klastrów)
      // nie mają startCityState, więc państwa-miasta pakowane 3 hex od stolicy były
      // odrzucane przez próg 5 i "znikały" (15 żądanych → ~1 na mapie).
      const minDist = (opts?.foundingCityState || city.startCityState)
        ? MIN_CITY_DISTANCE_START_CITY_STATE
        : MIN_CITY_DISTANCE;
      if (hexDistance(q, r, city.q, city.r) < minDist) {
        return { ok: false, reason: 'za blisko innego miasta' };
      }
    }
  }

  if (opts?.withinTerritory && !opts.withinTerritory(q, r)) {
    return { ok: false, reason: 'poza terytorium' };
  }

  // R-MIASTA-LIMIT-PER-EPOKA-Q1: limit liczby miast per epokę
  // / EN: city count limit per era
  if (opts?.ownerId !== undefined && opts?.ownerEra !== undefined && opts?.gameConfig) {
    const limitState = cityFoundingLimitState(
      cities,
      opts.ownerId,
      opts.ownerEra,
      opts.gameConfig.cityLimitBase ?? 10,
    );
    if (limitState.exhausted) {
      return { ok: false, reason: 'limit miast na tej epoce' };
    }
  }

  return { ok: true, reason: '' };
}

export function foundCity(
  settler: RuntimeUnit,
  cities: City[],
  map: GameMap,
  name: string,
  opts?: { withinTerritory?: (q: number, r: number) => boolean },
): City | null {
  const { ok } = canFoundCity(settler.q, settler.r, cities, map, opts);
  if (!ok) {
    return null;
  }

  const podzial = freshCityPodzial();
  return {
    id: 'city' + cities.length,
    ownerId: settler.ownerId,
    q: settler.q,
    r: settler.r,
    name,
    population: 1,
    wealthState: freshWealthState(),
    wealthImmunityRemaining: 5,
    podzialHandluOverride: false,
    podzialPracy:  podzial.podzialPracy,
    podzialPracyOverride: false,
    okolicaFocusOverride: false,
    budowaFocusOverride: false,
    procentRozwoj: DEFAULT_PROCENT_ROZWOJ_WYZYWIENIE,
    poziomRacji: startowyPoziomRacjiDlaWlasciciela(settler.ownerId),
    poziomRacjiOverride: false,
    foundedByOwner: true,
    foundedBy: settler.ownerId,
  };
}

export function foundCityAt(
  q: number,
  r: number,
  ownerId: number,
  cities: City[],
  map: GameMap,
  name: string,
  foundingCityState = false,
  clusterStartSlot = false,
): City | null {
  const { ok } = canFoundCity(q, r, cities, map, { foundingCityState, clusterStartSlot });
  if (!ok) {
    return null;
  }

  const podzial = freshCityPodzial();
  return {
    id: 'city' + cities.length,
    ownerId,
    q,
    r,
    name,
    population: 1,
    wealthState: freshWealthState(),
    wealthImmunityRemaining: 5,
    podzialHandluOverride: false,
    podzialPracy:  podzial.podzialPracy,
    podzialPracyOverride: false,
    okolicaFocusOverride: false,
    budowaFocusOverride: false,
    procentRozwoj: DEFAULT_PROCENT_ROZWOJ_WYZYWIENIE,
    poziomRacji: startowyPoziomRacjiDlaWlasciciela(ownerId),
    poziomRacjiOverride: false,
    autoWyzywienie: true, // Włączone automatyczne wyżywienie dla nowo założonych miast / EN: enable auto-feeding for newly founded cities
    budowaTryb: 'zrownowazone', // Domyślna zrównoważona budowa dla nowych miast / EN: default balanced build mode for new cities
    foundedByOwner: true,
    foundedBy: ownerId,
    ...(foundingCityState ? { startCityState: true as const } : {}),
  };
}

const CITY_NAMES: readonly string[] = [
  'Akropol',
  'Memfis',
  'Ur',
  'Teby',
  'Korynt',
  'Sparta',
  'Niniwa',
  'Ateny',
  'Knossos',
  'Mykeny',
  'Babilon',
  'Tyr',
];

/**
 * @deprecated Użyj pickNextRegularCityName / suggestPlayerFoundCityName z civ-names.
 * Zachowane dla foundCityFromVillage — suffix generyczny.
 */
export function cityName(index: number): string {
  if (index >= 0 && index < CITY_NAMES.length) {
    return CITY_NAMES[index] as string;
  }
  return 'Miasto ' + (index + 1);
}


// ---------------------------------------------------------------------------
// foundCityFromVillage -- konwersja wioski w miasto (ready-to-wire, ADDYTYWNE)
// ---------------------------------------------------------------------------

/**
 * Opcje dla foundCityFromVillage, zgodne z foundCityAt/canFoundCity.
 */
export interface FoundFromVillageOpts {
  /** Jak w canFoundCity: opcjonalna funkcja weryfikacji terytorium. */
  withinTerritory?: (q: number, r: number) => boolean;
}

/**
 * Wynik foundCityFromVillage: sukces lub blad z powodem.
 */
export type FoundFromVillageResult =
  | ({ ok: true } & City)
  | { ok: false; reason: string };

/**
 * Cienki helper konwersji wioski w miasto na heksie (q, r).
 *
 * Waliduje przez canFoundCity (ten sam dystans, teren, terytorium).
 * Zwraca nowe miasto (jak foundCityAt) LUB { ok: false, reason }.
 *
 * ready-to-wire; aktywacja = decyzja master/Maciej;
 * MAPA usuwa wioske po sukcesie (po zwroceniu { ok: true }).
 *
 * NIE usuwa wioski -- stan wioski trzyma MAPA, wywolujacy usuwa ja po sukcesie.
 * NIE zmienia istniejacych sygnatur.
 *
 * @param q      - kolumna heksu wioski
 * @param r      - rzad heksu wioski
 * @param cities - aktualna lista miast (do sprawdzenia dystansu)
 * @param map    - mapa globalna (GameMap)
 * @param opts   - opcjonalne: withinTerritory
 * @returns nowe City (ok:true) lub obiekt bledu (ok:false)
 */
export function foundCityFromVillage(
  q: number,
  r: number,
  cities: City[],
  map: GameMap,
  opts?: FoundFromVillageOpts,
): FoundFromVillageResult {
  const check = canFoundCity(q, r, cities, map, opts);
  if (!check.ok) {
    return { ok: false, reason: check.reason };
  }

  const city = foundCityAt(q, r, 0 /* ownerId: wywolujacy ustawi */, cities, map, cityName(cities.length));
  if (city === null) {
    // canFoundCity przeszedl, ale foundCityAt zwrocil null -- nie powinno sie zdarzyc
    return { ok: false, reason: 'foundCityAt zwrocil null (niespodziewane)' };
  }

  return { ok: true, ...city };
}
