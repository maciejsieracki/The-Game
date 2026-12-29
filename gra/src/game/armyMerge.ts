/**
 * armyMerge.ts — stosy armii na mapie: widoczność, merge, split (v1.0).
 */

import type { RuntimeUnit } from '../units/setup';
import { keyOf, hexDistance } from '../units/setup';
import { pickStackLeader } from './stack-leader';
import { canUnitOccupyCityHex, type CityHexRef } from './city-hex-movement';
import type { UnitPowerInput } from './unit-power';
import { sumRosterFieldM } from './auto-battle-power';
import {
  armorPathBadgeLevel,
  softPathBadgeLevel,
  type UnitPathBadgeLevel,
} from './unit-building-bonuses';
import { veteranLevel, veteranStarCount, type VeteranLevel } from './veteran';

const NEIGH: ReadonlyArray<readonly [number, number]> = [
  [1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1],
];

export interface StackDisplayInfo {
  /** Jednostki widoczne na mapie (1 reprezentant na stos). */
  visibleIds: Set<string>;
  /** rep unit id → liczba jednostek na heksie (gdy > 1). */
  badgeByRepId: Map<string, number>;
  /** MAP-Q1: rep token ids z ikoną GŁODU WOJSKA (isArmyHungry — zapasy Żywności państwa < 0). */
  starvingRepIds?: Set<string>;
  /**
   * R-STATUS-PRZYCZYNA-CIERPIENIA-Q1=C: rep token ids z ikoną DEFICYTU ZŁOTA
   * (isGoldDeficit — Skarbiec właściciela < 0 po zbankowaniu tury). Zbiór
   * NIEZALEŻNY od `starvingRepIds` — ta sama jednostka może być w obu naraz
   * (renderer rysuje wtedy dwie ikony obok siebie, żadna nie znika).
   */
  goldDeficitRepIds?: Set<string>;
  /**
   * R-WEB-ARMY-AMBUSH-ACTION-CORE-Q1 (r4, zarzut 7): rep token ids stosow WLASNYCH w zasadzce -- znacznik
   * (oko) na zetonie. Wypelniany tylko dla wlasciciela widoku; cudze zasadzki nie sa w ogole rysowane.
   */
  ambushRepIds?: Set<string>;
  /**
   * R-ZETON-PASKI (Maciej 2026-07-29): rep unit id → wartości CAŁEGO stosu
   * pokazywane na tabliczce nad żetonem (Ruch / pula HP / Moc pola M).
   * Wypełniane tylko wtedy, gdy `computeStackDisplay` dostanie `vitalsDeps`
   * (silnik gry je ma; podglądy i galeria wołają sync() bez StackDisplayInfo
   * i tabliczka spada wtedy na wartości pojedynczej jednostki).
   */
  vitalsByRepId?: Map<string, StackVitals>;
}

/**
 * Tożsamość STOSU niezależna od heksu (P-ARMIA-ROZPAD-PRZY-ZOSTAW-OSOBNO BB2,
 * ECHO B, Maciej 2026-08-10). `RuntimeUnit.stackGroupId` jest opcjonalne —
 * fallback poniżej odtwarza DOKŁADNIE dawne grupowanie „po heksie" (ten sam
 * kształt klucza, jakiego `computeStackDisplay` używał PRZED refaktorem), więc
 * jednostki bez pola (stare zapisy, jednostki które nigdy nie przeszły przez
 * split/merge) zachowują się identycznie jak wcześniej — zero regresji.
 *
 * EN: Hex-independent STACK identity. `stackGroupId` is optional; the fallback
 * below reproduces the exact old hex-based grouping key, so units without the
 * field (old saves, units never split/merged) behave exactly as before.
 */
export function stackGroupIdOf(u: RuntimeUnit): string {
  if (u.stackGroupId) return u.stackGroupId;
  return u.inGarnizon === true
    ? u.ownerId + '|' + u.q + ',' + u.r + '|g'
    : u.ownerId + '|' + u.q + ',' + u.r;
}

/** Czy dwie jednostki należą do TEGO SAMEGO stosu (tożsamość, nie tylko heks). */
export function sameStackGroup(a: RuntimeUnit, b: RuntimeUnit): boolean {
  return stackGroupIdOf(a) === stackGroupIdOf(b);
}

let stackGroupSeq = 0;

/** Świeży, globalnie unikalny stackGroupId (rozdzielenie stosów — „Zostaw osobno" / split). */
export function freshStackGroupId(ownerId: number): string {
  stackGroupSeq += 1;
  return 'sg' + ownerId + '_' + Date.now().toString(36) + '_' + stackGroupSeq.toString(36);
}

/**
 * Nadaje WSZYSTKIM jednostkom listy jeden, wspólny, nowy stackGroupId — użyj
 * przy jawnym scaleniu (merge), żeby od tej chwili pulą ruchu były rządzone
 * razem, niezależnie od tego, jaką tożsamość miały wcześniej (w tym różne
 * fallbacki po heksie). No-op na pustej liście.
 */
export function assignSharedStackGroupId(unitsToMerge: ReadonlyArray<RuntimeUnit>): void {
  if (unitsToMerge.length === 0) return;
  const id = freshStackGroupId(unitsToMerge[0]!.ownerId);
  for (const u of unitsToMerge) u.stackGroupId = id;
}

export function visibleStackOnHex(
  units: RuntimeUnit[],
  q: number,
  r: number,
  ownerId: number,
  /**
   * Gdy podane: dodatkowo zawęża do jednostek TEGO SAMEGO stosu (stackGroupIdOf
   * === groupId) — pooling ruchu konkretnej armii. Gdy pominięte (domyślnie):
   * WSZYSCY właściciela na heksie, jak przed BB2 (merge-prompt, garnizon, render).
   */
  groupId?: string,
): RuntimeUnit[] {
  return units.filter(
    u => u.ownerId === ownerId && u.q === q && u.r === r && u.inGarnizon !== true
      && (groupId === undefined || stackGroupIdOf(u) === groupId),
  );
}

/**
 * Jednostki właściciela na heksie kwalifikujące się do promptu / logiki merge
 * (widoczne + ukryte w garnizonie; bez oblegających).
 */
export function coLocatedForMergePrompt(
  units: ReadonlyArray<RuntimeUnit>,
  q: number,
  r: number,
  ownerId: number,
  /** Jak w visibleStackOnHex — opcjonalne zawężenie do jednego stosu. */
  groupId?: string,
): RuntimeUnit[] {
  return units.filter(
    u => u.ownerId === ownerId
      && u.q === q
      && u.r === r
      && !u.oblegaCityId
      && (groupId === undefined || stackGroupIdOf(u) === groupId),
  );
}

/**
 * DOŁĄCZENIE DO ARMII OBLEGAJĄCEJ (R-WEB-SIEGE-NEARBY-UNIT-LOCK-AND-JOIN-BESIEGING-ARMY-Q1).
 * Jednostki właściciela stojące na heksie POZA miastem, które oblegają miasto (`oblegaCityId`).
 * `coLocatedForMergePrompt` ich świadomie NIE zwraca (zbiór „do scalenia" bez oblegających), więc
 * scalenie z armią oblegającą dokładamy osobno: to jest jedyna droga dołączenia do oblężenia.
 * Garnizon (w mieście) nigdy nie jest tu zwracany -- dołączenie do armii w mieście pozostaje zakazane.
 */
export function besiegingUnitsOnHex(
  units: ReadonlyArray<RuntimeUnit>,
  q: number,
  r: number,
  ownerId: number,
): RuntimeUnit[] {
  return units.filter(
    u => u.ownerId === ownerId
      && u.q === q
      && u.r === r
      && u.inGarnizon !== true
      && u.oblegaCityId !== undefined,
  );
}

/**
 * Stan oblężenia armii przechodzi na dołączające jednostki (nie resetuje licznika): każda dołączająca
 * jednostka bez `oblegaCityId` dostaje id miasta z armii oblegającej. Liczniki oblężenia żyją w `City`
 * (siegeTurnByCity, głód, machiny) i nie są tu dotykane. Zwraca liczbę przejętych jednostek.
 * EN: joining units inherit the besieging army's `oblegaCityId`; city-side siege counters are untouched.
 */
export function inheritSiegeOnJoin(
  arriving: ReadonlyArray<RuntimeUnit>,
  besiegers: ReadonlyArray<RuntimeUnit>,
): number {
  const src = besiegers.find(b => b.oblegaCityId !== undefined);
  if (!src || src.oblegaCityId === undefined) return 0;
  let taken = 0;
  for (const a of arriving) {
    if (a.oblegaCityId !== undefined) continue;
    a.oblegaCityId = src.oblegaCityId;
    taken += 1;
  }
  return taken;
}

/**
 * R-WEB-ARMY-SPLIT-BESIEGING-ARMY-NO-SIEGE-LOCK-Q2: jednostki WYDZIELONE z armii oblegającej
 * (Rozdziel) przestają być częścią oblężenia. Czyści `oblegaCityId` (nie liczą się do
 * `besiegeArmyGroups`, nie zasilają oblężenia i nie są zerowane co turę w turn-loop) i przywraca
 * normalną pulę ruchu (`ruch`), bo blokada z commitBesiege (ruchLeft=0) dotyczy tylko oblegających.
 * Zwraca id miasta, z którego wydzielono jednostki (undefined, gdy żadna nie oblegała).
 * EN: units split off a besieging army leave the siege and regain their normal movement pool.
 */
export function releaseSplitFromSiege(
  arrivals: ReadonlyArray<RuntimeUnit>,
): string | undefined {
  let cityId: string | undefined;
  for (const u of arrivals) {
    if (u.oblegaCityId === undefined) continue;
    cityId = u.oblegaCityId;
    delete u.oblegaCityId;
    // Oblegający ufortyfikowany w polu (enterFieldFortify zapisało fortifyRuchSnapshot=0):
    // najpierw zdejmij fortyfikację (przywraca snapshot), bo inaczej exitFieldFortify
    // późniejszy (Czuwaj / normalizeMergedFortify) nadpisze ruchLeft zerem.
    exitFieldFortify(u);
    u.ruchLeft = u.ruch;
  }
  return cityId;
}

/**
 * Grupy stosów FAKTYCZNIE oblegających miasto `cityId` (właściciel `ownerId`).
 * Źródło prawdy: jednostki już oznaczone `oblegaCityId` -- ich BIEŻĄCE stackGroupId (odporne na
 * scalenie i podział stosu, które zmieniają id grupy). Brak takich jednostek (pierwsze oblężenie)
 * -> `hint` z startMapSiege. Zwraca undefined, gdy brak jakiejkolwiek informacji (bez zawężenia).
 */
export function besiegeArmyGroups(
  units: ReadonlyArray<RuntimeUnit>,
  cityId: string,
  ownerId: number,
  hint: string | undefined,
  groupOf: (u: RuntimeUnit) => string = stackGroupIdOf,
): Set<string> | undefined {
  const fromUnits = units
    .filter(u => u.ownerId === ownerId && u.oblegaCityId === cityId)
    .map(groupOf);
  if (fromUnits.length > 0) return new Set(fromUnits);
  return hint !== undefined ? new Set([hint]) : undefined;
}

/**
 * Cele blokady oblężenia (commitBesiege): jednostki właściciela na heksach sąsiadujących z miastem.
 * `groups` podane (oblężenie gracza) -> tylko stosy z tych grup; `undefined` (AI) -> wszyscy sąsiedzi (dawne).
 */
export function besiegeLockTargets(
  units: ReadonlyArray<RuntimeUnit>,
  city: { readonly q: number; readonly r: number },
  ownerId: number,
  groups: ReadonlySet<string> | undefined,
  groupOf: (u: RuntimeUnit) => string = stackGroupIdOf,
): RuntimeUnit[] {
  return units.filter(u =>
    u.ownerId === ownerId
    && hexDistance(u.q, u.r, city.q, city.r) === 1
    && (groups === undefined || groups.has(groupOf(u))),
  );
}

/** Sąsiednie heksy z widocznym stosem armii właściciela. */
export function adjacentVisibleArmyHexes(
  units: ReadonlyArray<RuntimeUnit>,
  q: number,
  r: number,
  ownerId: number,
): Array<{ q: number; r: number; stack: RuntimeUnit[] }> {
  const out: Array<{ q: number; r: number; stack: RuntimeUnit[] }> = [];
  for (const [dq, dr] of NEIGH) {
    const nq = q + dq;
    const nr = r + dr;
    const stack = visibleStackOnHex(units as RuntimeUnit[], nq, nr, ownerId);
    if (stack.length > 0) out.push({ q: nq, r: nr, stack });
  }
  return out;
}

/**
 * C-GARN-Q1 rozszerzenie (Maciej 2026-07-26): "Ufortyfikuj" chowa jednostkę
 * (RuntimeUnit.inGarnizon=true) do garnizonu miasta — na mapie gracza widać
 * reprezentanta stosu w koszarach (computeStackDisplay); merge/ruch na heksie
 * nadal ignoruje garnizon (visibleStackOnHex).
 *
 * `activeUnitStack` daje "stos do działania" dla JUŻ ZAZNACZONEJ jednostki:
 * ukryta w garnizonie -> cały garnizon na heksie (garrisonUnitsOnHex);
 * w przeciwnym razie zwykły, widoczny stos na jej heksie (bez zmian).
 *
 * BB2 (P-ARMIA-ROZPAD-PRZY-ZOSTAW-OSOBNO, ECHO B): zawężone do TEGO SAMEGO
 * stackGroupId co `active` (stackGroupIdOf) — to jest CHOKE POINT, przez który
 * przechodzi niemal cała pula ruchu w main.ts (playerStackAt -> activeUnitStack),
 * więc to tu naprawia się „armia wraca na origin zajęty przez rezydenta i pule
 * ruchu się zlewają". Dla jednostek bez jawnego stackGroupId fallback w
 * stackGroupIdOf daje DOKŁADNIE stare zachowanie (grupa = cały heks).
 */
export function activeUnitStack(
  units: RuntimeUnit[],
  active: RuntimeUnit,
): RuntimeUnit[] {
  const groupId = stackGroupIdOf(active);
  if (active.inGarnizon === true) {
    return garrisonUnitsOnHex(units, active.q, active.r, active.ownerId, groupId);
  }
  return visibleStackOnHex(units, active.q, active.r, active.ownerId, groupId);
}

/**
 * Wchodzi do ukrytego garnizonu miasta — zapisuje snapshot ruchLeft (ODFORT-Q2),
 * zeruje ruch na resztę tury (FORTIFY-MP0-Q1: wejście dozwolone także przy MP=0).
 */
export function enterGarnizon(u: RuntimeUnit): void {
  if (u.inGarnizon === true) return;
  u.fortifyRuchSnapshot = u.ruchLeft;
  u.inGarnizon = true;
  u.ruchLeft = 0;
}

/**
 * Wyprowadza jednostkę z ukrytego garnizonu: odfortyfikowanie + budzenie
 * (sentry) w jednym kroku — dokładnie to, czego oczekuje właściciel przy
 * rozkazie ruchu wydanym jednostce z listy armii ("wtedy automatycznie
 * następuje odfortyfikowanie albo odśpienie"), a także przycisk „Opuść
 * garnizon" w panelu miasta i w panelu akcji jednostki.
 * Mutuje `u` w miejscu; zwraca `true`, jeśli coś się rzeczywiście zmieniło
 * (żeby wołający zsynchronizował licznik garnizonu miasta — `city.garnizon`).
 * ODFORT-Q2: przywraca `ruchLeft` ze snapshota z momentu fortyfikacji.
 */
export function exitGarnizon(u: RuntimeUnit): boolean {
  if (u.inGarnizon !== true) return false;
  u.inGarnizon = false;
  u.sentry = false;
  if (u.fortifyRuchSnapshot !== undefined) {
    u.ruchLeft = u.fortifyRuchSnapshot;
    delete u.fortifyRuchSnapshot;
  }
  return true;
}

/**
 * Fortyfikacja W POLU (Maciej 2026-07-26, dyspozycja "oblężenie + fortyfikacja") --
 * OSOBNA od garnizonu miasta (inGarnizon powyżej): nie ukrywa jednostkę, działa
 * poza hexem własnego miasta (w tym KAŻDA jednostka oblegająca -- oblegający stoją
 * przy murze, hexDistance===1, nigdy na samym hexie miasta, patrz main.ts
 * commitBesiege). Mutuje `u` w miejscu.
 *
 * enterFieldFortify: zapisuje snapshot ruchLeft (ODFORT-Q2), zeruje ruchLeft
 * (koszt = CAŁY pozostały ruch tury, zgodnie
 * ze słowami właściciela -- nie tylko część) i ustawia flagę. NIE dotyka
 * oblegaCityId -- jednostka oblegająca zostaje w oblężeniu (main.ts turn-loop
 * i tak zeruje jej ruchLeft co turę, patrz `if (u.oblegaCityId) u.ruchLeft = 0`,
 * więc to nie jest dodatkowa kara dla oblegających, tylko formalność zgodna z
 * jednostką NIE oblegającą, która wchodzi w ten stan z realnym ruchem do stracenia).
 */
export function enterFieldFortify(u: RuntimeUnit): void {
  // R-WEB-UNIT-FROZEN-FORTIFIED-UNSELECTABLE-Q1 (runda 2): idempotentne. Ponowne
  // "Ufortyfikuj" na stosie, w ktorym jedna jednostka JUZ jest ufortyfikowana w polu, nie moze
  // nadpisac jej snapshotu zerem (ruchLeft==0 po 1. fortyfikacji) -- inaczej zdjecie
  // fortyfikacji "przywracalo" 0 ruchu i stos zostawal zamrozony.
  if (u.ufortyfikowanyWPolu !== true || u.fortifyRuchSnapshot === undefined) {
    u.fortifyRuchSnapshot = u.ruchLeft;
  }
  u.ufortyfikowanyWPolu = true;
  // C-025: fortyfikacja i auto-eksploracja wykluczają się wzajemnie (jedna to
  // "stój w miejscu", druga "ruszaj się co turę") -- wejście w fortyfikację
  // zawsze czyści autoExplore, niezależnie od kolejności włączania.
  // EN: fortify and auto-explore are mutually exclusive (one means "stay put",
  // the other "move every turn") -- entering fortify always clears autoExplore,
  // regardless of the order the player toggled them in.
  u.autoExplore = false;
  u.ruchLeft = 0;
}

/**
 * Zdejmuje fortyfikację w polu -- BEZ kosztu ruchu (parytet z "Czuwaj"/"Obudź" i
 * exitGarnizon powyżej: wyjście z trybu nigdy nie kosztuje, tylko wejście).
 * ODFORT-Q2: przywraca `ruchLeft` ze snapshota z momentu fortyfikacji.
 * Zwraca `true`, jeśli coś się rzeczywiście zmieniło (jak exitGarnizon).
 */
export function exitFieldFortify(u: RuntimeUnit): boolean {
  if (u.ufortyfikowanyWPolu !== true) return false;
  u.ufortyfikowanyWPolu = false;
  if (u.fortifyRuchSnapshot !== undefined) {
    u.ruchLeft = u.fortifyRuchSnapshot;
    delete u.fortifyRuchSnapshot;
  }
  return true;
}

/**
 * R-WEB-UNIT-FROZEN-FORTIFIED-UNSELECTABLE-Q1 (zgloszenie wlasciciela 2026-11-03).
 *
 * PRZYCZYNA PIERWOTNA: `inGarnizon===true` jest legalny WYLACZNIE na heksie WLASNEGO miasta
 * (enterGarnizon wolane tylko po `cityAtUnit(u).ownerId===u.ownerId`). Filtry mapy
 * (`unitAtRepresentative`, `visibleStackOnHex`, `findAdjacentEmptyHexes`) CELOWO pomijaja
 * garnizon -- na heksie miasta klik otwiera panel miasta. Poza wlasnym miastem taki flag jest
 * "osierocony": jednostka jest narysowana (computeStackDisplay), ale zaden klik jej nie wybiera,
 * split/ruch nie widza jej w stosie, a lacznie (merge) rozpropagowywalo flage na cala armie
 * (main.ts `preferGarnizon`). Osierocenie powstaje, gdy jednostke przesunieto bez
 * `exitGarnizon`: wypchniecie z heksu miasta po zdobyciu (evictForeignUnitsFromCityHexes),
 * cesja miasta w traktacie (transferCityByTreaty -> plan.unitMoves), zmiana wlasciciela miasta.
 *
 * `hasOwnCityAt` = jedyny predykat "garnizon jest tu legalny"; `healUnitStates` = idempotentne
 * samoleczenie (start tury / wczytanie zapisu / klik / wybor z listy). Ownerid-agnostyczne
 * (gracz i AI ta sama logika).
 */
export interface HealCityRef {
  id?: string;
  q: number;
  r: number;
  ownerId: number;
  oblegane?: boolean;
}

export interface HealReport {
  /** inGarnizon na heksie bez wlasnego miasta -> wyprowadzone z garnizonu. */
  orphanGarrison: number;
  /** fortifyRuchSnapshot bez zadnej flagi fortyfikacji/garnizonu -> usuniety. */
  staleSnapshot: number;
  /** oblegaCityId wskazujace nieistniejace / nieoblegane miasto -> zdjete (opcja siege). */
  staleSiege: number;
  /** Powtorzone id jednostki (tylko liczone, nie naprawiane -- ryzyko odwolan). */
  duplicateIds: number;
  total: number;
}

export function hasOwnCityAt(
  cities: ReadonlyArray<Pick<HealCityRef, 'q' | 'r' | 'ownerId'>>,
  q: number,
  r: number,
  ownerId: number,
): boolean {
  return cities.some(c => c.ownerId === ownerId && c.q === q && c.r === r);
}

/**
 * R-WEB-UNIT-FROZEN-FORTIFIED-UNSELECTABLE-Q1 (runda 2): normalizacja stanu fortyfikacji przy
 * LACZENIU armii (obie sciezki: panel "Polacz" na heksie i ruch na heks sasiada).
 * Wywolac PRZED assignSharedStackGroupId/syncStackRuchLeft.
 *
 * Powod: syncStackRuchLeft ustawia ruchLeft calego stosu = MIN. Jedna ufortyfikowana jednostka
 * (ruchLeft=0, snapshot=ruch) zerowala wiec pule ruchu CALEJ duzej armii, a zdjecie fortyfikacji
 * przywracalo ruch tylko jej samej -- reszta zostawala na 0 ("cala armia zamarza po scaleniu").
 *
 * Regula: `garnizon && cityHere` -> wszyscy w garnizonie (jak dotad, tylko wlasne miasto);
 * w przeciwnym razie nikt nie jest w garnizonie ani w fortyfikacji w polu (ruch ze snapshotu).
 * Jednostki oblegajace (oblegaCityId) zachowuja fortyfikacje w polu (legalne, ruch 0 co ture).
 * Zwraca liczbe jednostek, ktorym zmieniono stan.
 */
export function normalizeMergedFortify(
  all: RuntimeUnit[],
  garnizon: boolean,
  cityHere: boolean,
): number {
  let changed = 0;
  for (const u of all) {
    if (garnizon && cityHere) {
      if (u.ufortyfikowanyWPolu === true && exitFieldFortify(u)) changed += 1;
      if (u.inGarnizon !== true) {
        enterGarnizon(u);
        changed += 1;
      }
    } else {
      if (!cityHere && exitGarnizon(u)) changed += 1;
      if (!u.oblegaCityId && u.ufortyfikowanyWPolu === true && exitFieldFortify(u)) changed += 1;
    }
  }
  return changed;
}

export function healUnitStates(
  units: RuntimeUnit[],
  cities: ReadonlyArray<HealCityRef>,
  opts?: { siege?: boolean },
): HealReport {
  const rep: HealReport = { orphanGarrison: 0, staleSnapshot: 0, staleSiege: 0, duplicateIds: 0, total: 0 };
  const seen = new Set<string>();
  for (const u of units) {
    if (seen.has(u.id)) rep.duplicateIds += 1;
    else seen.add(u.id);
    if (u.inGarnizon === true && !hasOwnCityAt(cities, u.q, u.r, u.ownerId)) {
      exitGarnizon(u);
      rep.orphanGarrison += 1;
    }
    if (
      u.fortifyRuchSnapshot !== undefined
      && u.inGarnizon !== true
      && u.ufortyfikowanyWPolu !== true
    ) {
      delete u.fortifyRuchSnapshot;
      rep.staleSnapshot += 1;
    }
    if (opts?.siege === true && u.oblegaCityId) {
      const target = cities.find(c => c.id === u.oblegaCityId);
      if (!target || target.oblegane !== true) {
        delete u.oblegaCityId;
        rep.staleSiege += 1;
      }
    }
  }
  rep.total = rep.orphanGarrison + rep.staleSnapshot + rep.staleSiege;
  return rep;
}

/**
 * P-BARBARZYNCY-WYCOFANIE-ASYMETRIA-Q1 (Maciej 2026-08-12, odpowiedź WŁASNA, ECHO
 * dyspozycje/PYTANIA-OTWARTE.md commit 1d9691b0): „Jeżeli jakaś jednostka jest
 * ufortyfikowana w mieście i jest w garnizonie, to nie może się wycofać. Ani AI, ani
 * gracz, ani nikt." Reguła symetryczna względem ownera -- dla KAŻDEGO obrońcy
 * (gracz/AI/barbarzyńca), gdy WSZYSCY obrońcy w rosterze bitwy są w tym stanie, opcja
 * wycofania obrońcy (PreBattleInfo.defenderCanRetreat) musi być `false`.
 * / EN: Maciej's rule (2026-08-12, own-wording answer, ECHOed at the commit above):
 * "If a unit is fortified in the city AND in garrison, it can never retreat -- not the
 * player, not AI, nobody." Owner-symmetric -- for ANY defender side, when EVERY
 * defending unit in the battle roster is in that state, the defender's retreat option
 * must be forced off.
 *
 * INTERPRETACJA `inGarnizon`/`ufortyfikowanyWPolu` -- WAŻNE, przeczytaj przed zmianą:
 * ECHO w PYTANIA-OTWARTE.md zapisało warunek literalnie jako koniunkcję OBU pól
 * (`inGarnizon===true` I `ufortyfikowanyWPolu===true`). Runda 1 tego komentarza
 * twierdziła, że ta koniunkcja jest "STRUKTURALNIE NIEOSIĄGALNA" -- Evaluator
 * (runda 2) to OBALIŁ wykonaniem: `enterFieldFortify(u); enterGarnizon(u);` na
 * TEJ SAMEJ jednostce daje OBA pola `true` (żadna z dwóch funkcji w tym pliku
 * nie czyści pola ustawianego przez drugą -- dowód w sekcji 3
 * retreat-garnizon-fortyfikacja-test.cjs). To NIE jest tylko teoria: main.ts ma
 * realne ścieżki, które prowadzą do tego stanu bez jawnej, świadomej akcji
 * gracza -- (a) ok. linii 9727, scalanie stosów: `for (const u of all)
 * u.inGarnizon = preferGarnizon;` -- zapis z pominięciem `enterGarnizon()`,
 * więc `ufortyfikowanyWPolu` jednostki dołączanej do scalenia nigdy nie jest
 * czyszczone; (b) ok. linii 16944, akcja "Ufortyfikuj" na hexie własnego miasta:
 * `for (const su of stack) enterGarnizon(su);`, gdzie `stack` pochodzi z
 * `playerStackAt` → `visibleStackOnHex`, która filtruje WYŁĄCZNIE po
 * `inGarnizon !== true`, NIE po `ufortyfikowanyWPolu` -- jednostka ufortyfikowana
 * w polu na tym heksie (np. obrońca, który wcześniej ufortyfikował się w polu,
 * zanim gracz założył tam miasto -- `canFoundCity` nie sprawdza jednostek)
 * trafia do `stack` i dostaje `inGarnizon=true` zbiorowo, bez przejścia przez
 * `exitFieldFortify()`.
 *
 * WNIOSEK -- wykluczanie obu pól NIE JEST inwariantem danych w silniku. To
 * jednak NIE ma znaczenia funkcjonalnego dla tej funkcji: predykat niżej
 * sprawdza WYŁĄCZNIE `inGarnizon`, czyli logiczny NADZBIÓR dosłownej koniunkcji
 * ECHO -- jednostka z obydwoma polami `true` MA `inGarnizon===true`, więc i tak
 * jest poprawnie łapana i blokuje wycofanie (patrz sekcja 3d testu). Dosłowna
 * koniunkcja byłaby węższa i pominęłaby zwykły, najczęstszy przypadek "sam w
 * garnizonie" (`inGarnizon===true`, `ufortyfikowanyWPolu` nigdy nietknięte) --
 * czyli DOKŁADNIE ten przypadek, którego zablokowanie było SEDNEM prośby
 * właściciela ("Ani AI, ani gracz, ani nikt" -- czyli KTOŚ ma być faktycznie
 * zablokowany). Dlatego predykat świadomie zostaje przy samym `inGarnizon`, a
 * nie przy koniunkcji -- implementacja tej funkcji jest bez zmian od rundy 1,
 * poprawiona jest tylko ta interpretacja.
 * / EN: ECHO literally wrote the condition as a conjunction of BOTH fields.
 * Round 1 of this comment claimed that conjunction was "structurally
 * unreachable" -- the Evaluator (round 2) refuted that BY EXECUTION:
 * `enterFieldFortify(u); enterGarnizon(u);` on the SAME unit yields BOTH
 * fields `true` (neither function clears the other's field). This is not
 * just theoretical: main.ts has real paths that reach this state without an
 * explicit, deliberate player action -- see the two call sites cited above
 * (~9727 direct field write during stack merge; ~16944 `enterGarnizon` over a
 * hex's whole `visibleStackOnHex`, which filters only on `inGarnizon`, not on
 * `ufortyfikowanyWPolu`). CONCLUSION: the mutual exclusion is NOT a data
 * invariant of the engine -- but this has NO functional impact here, because
 * the predicate below checks `inGarnizon` alone, a strict SUPERSET of the
 * literal ECHO conjunction: a unit with both fields `true` still has
 * `inGarnizon===true` and is still correctly caught. The literal conjunction
 * would in fact be narrower and would miss the ordinary "garrison only" case
 * that was the whole point of the owner's request. The predicate deliberately
 * stays keyed on `inGarnizon` alone; only this write-up changed, not the
 * implementation.
 * Pełne uzasadnienie i dowód kodem: sekcja 3 retreat-garnizon-fortyfikacja-test.cjs.
 *
 * @param defenders roster obrońców bitwy (ten sam roster, co idzie do PreBattleSide).
 * @returns true, gdy roster jest niepusty i KAŻDY obrońca ma `inGarnizon===true`.
 */
export function allDefendersFortifiedInGarnizon(
  defenders: ReadonlyArray<Pick<RuntimeUnit, 'inGarnizon'>>,
): boolean {
  return defenders.length > 0 && defenders.every(u => u.inGarnizon === true);
}

/**
 * Najmocniejsza jednostka stosu (Atak → id). R-WEB-ARMY-SCOUT-NOT-LEADER-Q1:
 * zwiadowca/osadnik/robotnik nigdy nie jest reprezentantem, gdy w stosie jest jednostka bojowa.
 */
export function pickStackRepresentative(
  stack: RuntimeUnit[],
  attackOf: (u: RuntimeUnit) => number,
): RuntimeUnit {
  return pickStackLeader(stack, attackOf);
}

/** Jednostki ufortyfikowane w garnizonie miasta na danym heksie. */
export function garrisonUnitsOnHex(
  units: ReadonlyArray<RuntimeUnit>,
  q: number,
  r: number,
  ownerId: number,
  /** Jak w visibleStackOnHex — opcjonalne zawężenie do jednego stosu (pooling ruchu). */
  groupId?: string,
): RuntimeUnit[] {
  return units.filter(
    u => u.ownerId === ownerId
      && u.q === q
      && u.r === r
      && u.inGarnizon === true
      && (groupId === undefined || stackGroupIdOf(u) === groupId),
  );
}

/**
 * Klucz grupowania renderu STOSU na heksie (P-ARMIA-ROZPAD-PRZY-ZOSTAW-OSOBNO
 * BB2, Evaluator runda 5 — B-R5-1, Maciej 2026-08-10): JEDYNY punkt prawdy dla
 * „które jednostki liczą się jako TEN SAM widoczny stos". Łączy tożsamość
 * (`stackGroupIdOf`) ORAZ pozycję (q,r) ORAZ flagę garnizonu — patrz uzasadnienie
 * B1+B2 przy `computeStackDisplay` niżej: sama tożsamość stosu NIE wystarcza,
 * bo dwie jednostki tej samej, jawnie scalonej grupy mogą realnie stać na
 * RÓŻNYCH heksach (zwiadowca odjeżdżający sam z grupy przez auto-explore,
 * cywil zostający na origin gdy reszta rosteru idzie na bitwę) albo być
 * rozdzielone garnizon/pole na tym samym heksie.
 *
 * Eksportowana (zamiast trzymana tylko inline w `computeStackDisplay`), żeby
 * main.ts mógł użyć DOKŁADNIE tego samego klucza we WSZYSTKICH miejscach, które
 * robią własne grupowanie stosu — `cyclablePlayerArmyLeadsBase`,
 * `armyLeadHexKey`, `buildPlayerArmyListEntries` (Evaluator runda 5: te trzy
 * miejsca grupowały WYŁĄCZNIE po `stackGroupIdOf(u)`, bez pozycji, co dawało
 * ten sam defekt renderer właśnie tu naprawiał — jeden lead/wpis obejmujący
 * dwa różne heksy).
 *
 * EN: The single source of truth for "which units count as the same visible
 * stack" — combines stack IDENTITY with POSITION and garrison flag. Exported
 * so main.ts's independent stack-grouping call sites use the exact same key
 * instead of the bare (position-blind) `stackGroupIdOf(u)`.
 */
export function stackRenderKey(u: RuntimeUnit): string {
  return stackGroupIdOf(u) + '|' + u.q + ',' + u.r + (u.inGarnizon === true ? '|g' : '');
}

/** 1 token na heks — reprezentant najmocniejszy + badge ×N. */
export function computeStackDisplay(
  units: RuntimeUnit[],
  attackOf: (u: RuntimeUnit) => number,
  /**
   * R-ZETON-PASKI: gdy podane, do wyniku dochodzi `vitalsByRepId` — wartości
   * CAŁEGO stosu (min ruchu / pula HP / Moc pola M) pod id reprezentanta,
   * czyli pod jedynym żetonem, który na tym heksie jest widoczny. Grupowanie
   * jest już policzone tutaj, więc rachunek nie dubluje się w warstwie renderu.
   *
   * BB2 (ECHO B, Maciej 2026-08-10): grupowanie po `stackGroupIdOf(u)`, NIE po
   * gołym heksie — świadoma, obserwowalna zmiana zasad zaakceptowana w ECHO:
   * dwie armie o różnych stackGroupId na jednym heksie renderują się teraz jako
   * DWA osobne żetony/plakietki (każdy z własną pulą ruchu na tabliczce), zamiast
   * zlewać się w jeden. Jednostki bez jawnego stackGroupId nadal dostają
   * fallback-klucz z tej samej funkcji, więc stary, nieopisany przypadek
   * (żadna z jednostek nigdy nie przeszła przez split/merge) renderuje się
   * DOKŁADNIE jak przed refaktorem — jeden token na heks.
   *
   * B1+B2 (Evaluator runda 3, FAIL, 2026-08-10): `stackGroupIdOf(u)` SAMO w
   * sobie to tożsamość STOSU, nie POZYCJI — dwie jednostki tej samej, jawnie
   * scalonej grupy mogą realnie stać na RÓŻNYCH heksach (zwiadowca odjeżdża
   * sam z grupy przez auto-explore — scout-auto-explore.ts; cywil zostaje na
   * origin, gdy reszta rosteru idzie na bitwę — moveAtkRosterOntoBattleHex) i
   * jedna z nich analogicznie może wejść/wyjść z garnizonu bez drugiej
   * (onLeaveGarrison). Grupowanie WYŁĄCZNIE po tożsamości zlewałoby wtedy w
   * JEDEN wpis Mapy jednostki z DWÓCH różnych heksów (żeton jednej znika,
   * drugi pokazuje zsumowane HP/Moc z dwóch miejsc) albo maskowało realny
   * podział garnizon/pole na tym samym heksie (kontrakt
   * `findSplitDestHexes` — „garnizon i pole współistnieją jako dwa widoczne
   * stosy"). Klucz MUSI więc łączyć tożsamość ORAZ pozycję ORAZ flagę
   * garnizonu — patrz `stackRenderKey` wyżej (JEDYNY punkt prawdy, używany
   * też przez main.ts). Dla jednostek bez jawnego stackGroupId to nic nie
   * zmienia: fallback w stackGroupIdOf już koduje ownerId+q+r+garnizon, więc
   * doklejenie tych samych trzech składników po raz drugi wydłuża sam STRING
   * klucza, ale NIE zmienia, które jednostki trafiają do tej samej grupy —
   * grupowanie (a więc i liczba/zawartość tokenów) zostaje bit-identyczne jak
   * przed tą poprawką.
   */
  vitalsDeps?: StackVitalsDeps,
): StackDisplayInfo {
  const byStack = new Map<string, RuntimeUnit[]>();
  for (const u of units) {
    const k = stackRenderKey(u);
    const arr = byStack.get(k);
    if (arr) arr.push(u);
    else byStack.set(k, [u]);
  }

  const visibleIds = new Set<string>();
  const badgeByRepId = new Map<string, number>();
  const vitalsByRepId = vitalsDeps ? new Map<string, StackVitals>() : undefined;

  for (const stack of byStack.values()) {
    const rep = pickStackRepresentative(stack, attackOf);
    visibleIds.add(rep.id);
    if (stack.length > 1) badgeByRepId.set(rep.id, stack.length);
    if (vitalsByRepId && vitalsDeps) vitalsByRepId.set(rep.id, stackVitals(stack, vitalsDeps));
  }

  return vitalsByRepId
    ? { visibleIds, badgeByRepId, vitalsByRepId }
    : { visibleIds, badgeByRepId };
}

/** Klik na heks — reprezentant stosu (nie losowa jednostka z kupy). */
export function unitAtRepresentative(
  q: number,
  r: number,
  units: RuntimeUnit[],
  attackOf: (u: RuntimeUnit) => number,
): RuntimeUnit | null {
  const stack = units.filter(
    u => u.q === q && u.r === r && u.inGarnizon !== true,
  );
  if (stack.length === 0) return null;
  if (stack.length === 1) return stack[0]!;
  return pickStackRepresentative(stack, attackOf);
}

/** Sąsiednie puste heksy (split cel). */
export function findAdjacentEmptyHexes(
  units: RuntimeUnit[],
  q: number,
  r: number,
  isPassable: (q: number, r: number) => boolean,
): Array<{ q: number; r: number }> {
  const out: Array<{ q: number; r: number }> = [];
  for (const [dq, dr] of NEIGH) {
    const nq = q + dq;
    const nr = r + dr;
    if (!isPassable(nq, nr)) continue;
    const occupied = units.some(
      u => u.q === nq && u.r === nr && u.inGarnizon !== true,
    );
    if (!occupied) out.push({ q: nq, r: nr });
  }
  return out;
}

/** Cel rozdzielenia armii — opcjonalnie ten sam heks (własne miasto). */
export interface SplitDestHex {
  q: number;
  r: number;
  /** Etykieta UI; brak → „(q,r)”. */
  label?: string;
}

/**
 * Split: sąsiednie wolne heksy + (gdy allowSameHex) „zostaje w mieście”.
 * Na heksie miasta dwa widoczne stosy mogą współistnieć (garnizon vs pole).
 */
export function findSplitDestHexes(
  units: RuntimeUnit[],
  q: number,
  r: number,
  isPassable: (q: number, r: number) => boolean,
  allowSameHex = false,
): SplitDestHex[] {
  const out: SplitDestHex[] = [];
  if (allowSameHex) {
    out.push({ q, r, label: 'W mieście (ten heks)' });
  }
  for (const d of findAdjacentEmptyHexes(units, q, r, isPassable)) {
    out.push(d);
  }
  return out;
}

/**
 * Predykat przejezdności dla CELU rozdzielenia armii / ruchu pod-stosu:
 * terenowa przejezdność ORAZ prawo wejścia właściciela na heks miasta
 * (canUnitOccupyCityHex). Obce miasto (także puste, bez obrońców) nie jest
 * celem rozdzielenia — rozdzielenie nie zdobywa miasta, więc wpadnięcie tam
 * dawało jednostkę „w mieście przeciwnika" bez zajęcia.
 *
 * EN: Passability predicate for split / sub-stack move TARGETS: terrain
 * passability AND the owner's right to enter the hex's city (foreign city
 * hexes are never split targets, even when empty).
 */
export function splitTargetPassable(
  isPassable: (q: number, r: number) => boolean,
  ownerId: number,
  cities: readonly CityHexRef[],
): (q: number, r: number) => boolean {
  return (q, r) => isPassable(q, r) && canUnitOccupyCityHex(ownerId, q, r, cities);
}

/** Cofnięcie wielu jednostek (np. cały przybywający stos) — po jednym heksie każda. */
export function assignBounceHexesForUnits(
  units: RuntimeUnit[],
  preferQ: number,
  preferR: number,
  unitIds: readonly string[],
  isPassable?: (q: number, r: number) => boolean,
): Map<string, { q: number; r: number }> {
  const passable = (q: number, r: number): boolean =>
    isPassable ? isPassable(q, r) : true;
  const out = new Map<string, { q: number; r: number }>();
  const virtualOcc = new Set<string>();

  const isOccupied = (q: number, r: number, exceptId: string): boolean => {
    const k = keyOf(q, r);
    if (virtualOcc.has(k)) return true;
    return units.some(
      u => u.id !== exceptId
        && !unitIds.includes(u.id)
        && u.q === q
        && u.r === r
        && u.inGarnizon !== true,
    );
  };

  const trySpot = (exceptId: string): { q: number; r: number } | null => {
    if (!isOccupied(preferQ, preferR, exceptId) && passable(preferQ, preferR)) {
      return { q: preferQ, r: preferR };
    }
    for (const [dq, dr] of NEIGH) {
      const q = preferQ + dq;
      const r = preferR + dr;
      if (!passable(q, r)) continue;
      if (!isOccupied(q, r, exceptId)) return { q, r };
    }
    return null;
  };

  for (const uid of unitIds) {
    const spot = trySpot(uid);
    if (!spot) continue;
    out.set(uid, spot);
    virtualOcc.add(keyOf(spot.q, spot.r));
  }
  return out;
}

/** Heks startowy ruchu (skąd przyszła) lub wolny sąsiad lądu — bez zwrotu punktów ruchu. */
export function findBounceHexFromOrigin(
  units: RuntimeUnit[],
  fromQ: number,
  fromR: number,
  exceptUnitId: string,
  isPassable?: (q: number, r: number) => boolean,
): { q: number; r: number } | null {
  return findRejectHex(units, fromQ, fromR, exceptUnitId, isPassable);
}

function findRejectHex(
  units: RuntimeUnit[],
  fromQ: number,
  fromR: number,
  exceptUnitId: string,
  isPassable?: (q: number, r: number) => boolean,
): { q: number; r: number } | null {
  const passable = (q: number, r: number): boolean =>
    isPassable ? isPassable(q, r) : true;

  const occupied = (q: number, r: number): boolean =>
    units.some(u => u.id !== exceptUnitId && u.q === q && u.r === r && u.inGarnizon !== true);

  if (!occupied(fromQ, fromR) && passable(fromQ, fromR)) return { q: fromQ, r: fromR };

  for (const [dq, dr] of NEIGH) {
    const q = fromQ + dq;
    const r = fromR + dr;
    if (!passable(q, r)) continue;
    if (!occupied(q, r)) return { q, r };
  }
  return null;
}

export function stackKey(q: number, r: number): string {
  return keyOf(q, r);
}

/**
 * Zwrot ruchu przy „Zostaw osobno" (P-ARMIA-ROZPAD-PRZY-ZOSTAW-OSOBNO, ECHO A
 * 2026-08-09): cofnięcie CAŁEJ armii razem na heks startowy ma być traktowane
 * tak, jakby ruch się NIE odbył — pełny zwrot kosztu tej tury. `deductedRuch`
 * MUSI być tym, co FAKTYCZNIE odjęto (pulaPrzed - pulaPo wokół
 * deductStackRuchLeft), NIE zamierzonym kosztem ruchu (moveCost) — reguła
 * MIN-MOVE (planned-march.ts) pozwala wejść na heks droższy niż budżet ruchu,
 * `deductStackRuchLeft` klampuje pulę do zera, więc zwrot pełnego
 * zamierzonego kosztu dawałby więcej punktów ruchu niż jednostka miała PRZED
 * ruchem — exploit nieskończonego ruchu (Evaluator RUNDA 1, nota B1). Zwrot
 * per-jednostka jest dodatkowo KLAMPOWANY do własnego maksimum (`u.ruch`) tej
 * jednostki — druga, niezależna bariera przeciw temu samemu exploitowi.
 *
 * EN: Movement refund for "Keep separate" — retreating the WHOLE army
 * together to the origin hex must behave as if the move never happened: a
 * full refund of THIS turn's cost. `deductedRuch` MUST be what was ACTUALLY
 * deducted (before-pool minus after-pool around deductStackRuchLeft), NOT the
 * intended move cost — the MIN-MOVE rule allows entering a hex pricier than
 * the remaining budget, and deductStackRuchLeft clamps the pool to zero, so
 * refunding the full intended cost would hand back more points than the unit
 * had before moving (infinite-movement exploit, Evaluator ROUND 1 note B1).
 * Each unit's refund is ALSO clamped to its own `ruch` maximum — a second,
 * independent guard against the same exploit.
 */
export function computeSeparateReturn(
  movedUnits: ReadonlyArray<RuntimeUnit>,
  deductedRuch: number,
): Map<string, number> {
  const safeDeducted = Math.max(0, deductedRuch);
  const out = new Map<string, number>();
  for (const u of movedUnits) {
    out.set(u.id, Math.min(u.ruch, u.ruchLeft + safeDeducted));
  }
  return out;
}

/**
 * Heks powrotu dla „Zostaw osobno" — ZAWSZE miejsce startowe (fromQ, fromR),
 * SKĄD armia faktycznie przyszła (Maciej, doprecyzowanie 2026-08-09: „nie
 * najbliższy wolny sąsiedni heks" z pierwotnego rozpoznania — TA alternatywa
 * odpada). Jedyny powód, by NIE wrócić na origin: heks w międzyczasie
 * przestał być przejezdny albo zajął go WRÓG (main.ts, ścieżka odłożonych
 * promptów po turach AI — Evaluator RUNDA 1, nota B3: stary kod
 * assignBounceHexesForUnits sprawdzał isOccupied/passable, nowy bezwarunkowo
 * ustawiał mu.q/mu.r, więc wróg mógł zająć heks startowy w międzyczasie i
 * armia gracza teleportowała się na niego BEZ WALKI). Zwraca `null` w takim
 * wypadku — wołający MA WTEDY NIE PRZENOSIĆ jednostek wcale (bezpieczniejsze
 * niż teleport na wroga; nota N1 z rundy 2: teleport na inny, zajęty przez
 * wroga heks też nie jest dobrym fallbackiem, więc żadnego fallbacku —
 * jednostki zostają tam, gdzie stały, gracz dostaje o tym komunikat).
 *
 * WŁASNA jednostka na origin jest w porządku (zwykłe współdzielenie heksu,
 * par. 6b) — wykluczamy WYŁĄCZNIE wroga, nie każdą zajętość.
 *
 * EN: Return hex for "Keep separate" — ALWAYS the origin the army actually
 * came from (Maciej's 2026-08-09 clarification: NOT "nearest free neighbor"
 * from the initial recon — that alternative is off the table). The only
 * reason to NOT return there: the hex became impassable, or an ENEMY took it
 * in the meantime (deferred-prompt path, flushed after AI turns — Evaluator
 * ROUND 1 note B3: the old assignBounceHexesForUnits checked isOccupied/
 * passable, the new code unconditionally set mu.q/mu.r, so an enemy could
 * occupy the origin hex meanwhile and the player's army would teleport onto
 * it with no battle). Returns `null` in that case — the caller must then NOT
 * move the units at all (safer than teleporting onto an enemy; round 2's N1:
 * bouncing to some OTHER enemy-occupied hex isn't a good fallback either, so
 * there is no fallback — the units stay put and the player is told why).
 *
 * A FRIENDLY unit on the origin is fine (ordinary hex-sharing, par. 6b) — we
 * exclude ONLY an enemy, not every occupant.
 */
export function resolveSeparateReturnHex(
  units: ReadonlyArray<RuntimeUnit>,
  fromQ: number,
  fromR: number,
  ownerId: number,
  isPassable?: (q: number, r: number) => boolean,
): { q: number; r: number } | null {
  if (isPassable && !isPassable(fromQ, fromR)) return null;
  const blockedByEnemy = units.some(
    u => u.q === fromQ && u.r === fromR && u.ownerId !== ownerId && u.inGarnizon !== true,
  );
  if (blockedByEnemy) return null;
  return { q: fromQ, r: fromR };
}

/**
 * Revalidate a delayed “keep separate” callback against live siege state. Every moved unit
 * and the return origin must remain outside besieged city hexes; otherwise the whole return
 * is rejected before position, movement, or stack identity changes.
 */
export function canResolveSeparateReturn(
  movingUnits: ReadonlyArray<RuntimeUnit>,
  fromQ: number,
  fromR: number,
  isBlocked: (q: number, r: number) => boolean,
): boolean {
  return !isBlocked(fromQ, fromR)
    && movingUnits.every(unit => !isBlocked(unit.q, unit.r));
}

/** Split/merge przyciski paska akcji jednostki (testowalne, main.ts). */
export function stackHudMergeSplitActions(
  stackLength: number,
  canMerge: boolean,
  splitDestinationCount: number,
): Array<{ id: 'split' | 'merge'; label: string; disabled: boolean }> {
  const actions: Array<{ id: 'split' | 'merge'; label: string; disabled: boolean }> = [];
  if (stackLength >= 2) {
    actions.push({
      id: 'split',
      label: 'Rozdziel',
      disabled: splitDestinationCount === 0,
    });
    actions.push({
      id: 'merge',
      label: 'Po\u0142\u0105cz',
      disabled: !canMerge,
    });
  } else if (canMerge) {
    actions.push({ id: 'merge', label: 'Po\u0142\u0105cz', disabled: false });
  }
  return actions;
}

/** Wspólny pul ruchu stosu — minimum z członków (par. 6b: armia rusza łącznie). */
export function stackRuchLeft(stack: ReadonlyArray<RuntimeUnit>): number {
  if (stack.length === 0) return 0;
  return Math.min(...stack.map(u => u.ruchLeft));
}

/**
 * Pul ruchu do planowania rozkazu (reachable, marsz) ZANIM jednostka opuści
 * garnizon / fortyfikację w polu. Symuluje stan po exitGarnizon/exitFieldFortify
 * (fortifyRuchSnapshot), bez mutacji — widoczność na liście armii + klik na mapę.
 */
export function planningStackRuchLeft(stack: ReadonlyArray<RuntimeUnit>): number {
  if (stack.length === 0) return 0;
  return Math.min(...stack.map(planningUnitRuchLeft));
}

export function planningUnitRuchLeft(u: RuntimeUnit): number {
  if ((u.inGarnizon === true || u.ufortyfikowanyWPolu === true)
    && u.fortifyRuchSnapshot !== undefined) {
    return u.fortifyRuchSnapshot;
  }
  return u.ruchLeft;
}

/**
 * Wyjście z trybów ufortyfikowania/uśpienia przy wykonaniu rozkazu ruchu
 * (C-GARN-Q1=A + R-GARN-AKCJE-A). Mutuje członków stosu; zwraca true, gdy
 * którykolwiek opuścił garnizon (do sync city.garnizon).
 */
export function wakeStackForMoveOrder(stack: ReadonlyArray<RuntimeUnit>): boolean {
  let leftGarnizon = false;
  for (const su of stack) {
    if (exitGarnizon(su)) leftGarnizon = true;
    exitFieldFortify(su);
    if (su.sentry === true) su.sentry = false;
  }
  return leftGarnizon;
}

/**
 * Maksimum wspólnego pulu ruchu stosu — MINIMUM z `ruch` członków.
 *
 * Symetryczne do `stackRuchLeft()` powyżej i z tego samego powodu (par. 6b:
 * armia rusza łącznie, więc pul jest ograniczony najwolniejszym). Dzięki temu
 * ułamek `stackRuchLeft / stackRuchMax` jest spójny: świeża armia z pełnym
 * pulem daje dokładnie 1,0, a nie „2 z 4", gdyby maksimum wzięło szybszego
 * członka. Jednostka: punkty ruchu (pkt ruchu / turę).
 */
export function stackRuchMax(stack: ReadonlyArray<RuntimeUnit>): number {
  if (stack.length === 0) return 0;
  return Math.min(...stack.map(u => u.ruch));
}

/**
 * PULA ŻYCIA stosu: Σ punktów życia członków / Σ ich maksimów.
 *
 * ŚWIADOMIE NIE JEST TO ŚREDNIA Z PROCENTÓW (decyzja przekazana przez
 * właściciela, 2026-07-29, przy R-ZETON-PASKI). Dwa powody:
 *   1. średnia z procentów UKRYWA rannego — 3 jednostki po 100% + 1 na 8%
 *      dają 77%, choć armia jest już o jedną jednostkę słabsza niż wygląda;
 *   2. średnia z procentów traktuje Zwiadowcę i Włócznika jako równych, mimo
 *      że wnoszą do walki inną masę punktów życia.
 * Pula odpowiada na pytanie, które gracz faktycznie zadaje: ILE TA ARMIA
 * JESZCZE WYTRZYMA.
 *
 * Jednostka OBU zwracanych liczb: punkty życia (HP).
 * `RuntimeUnit.hp === undefined` znaczy „pełne z definicji jednostki”
 * (kontrakt z units/setup.ts), więc taki członek wnosi maxHpOf(u) do obu sum.
 */
export function stackHpPool(
  stack: ReadonlyArray<RuntimeUnit>,
  maxHpOf: (u: RuntimeUnit) => number,
): { hp: number; hpMax: number } {
  let hp = 0;
  let hpMax = 0;
  for (const u of stack) {
    const m = maxHpOf(u);
    if (!Number.isFinite(m) || m <= 0) continue;
    hpMax += m;
    const cur = typeof u.hp === 'number' && Number.isFinite(u.hp) ? Math.max(0, Math.min(m, u.hp)) : m;
    hp += cur;
  }
  return { hp, hpMax };
}

/**
 * MOC POLA (M) całego stosu — JEDYNE miejsce, z którego tabliczka nad żetonem
 * bierze liczbę „Moc armii”.
 *
 * Liczy ją `sumRosterFieldM()` z game/auto-battle-power.ts, czyli DOKŁADNIE ta
 * sama funkcja, której gra używa do werdyktu auto-bitwy — zero równoległego
 * rachunku. Konsekwencje tego wyboru, które MUSZĄ być widoczne w interfejsie:
 *
 *   • `isFieldBattleUnit()` WYKLUCZA Zwiadowcę, Osadnika i jednostki oblężnicze,
 *     więc stos samych Zwiadowców ma Moc pola = 0. To nie jest błąd — ta armia
 *     naprawdę nie liczy się w bitwie polowej. Warstwa renderu ma wtedy
 *     NIE RYSOWAĆ pola Mocy (tak jak nie rysuje ikony Koszar przy poziomie 0),
 *     bo gołe „0” gracz odczytałby jako awarię.
 *   • `defOf(u)` NIE jest zapisane w tym pliku — to zależność wstrzykiwana
 *     przez wołającego (StackVitalsDeps, patrz niżej). OD
 *     R-MOC-TABLICZKA-VS-CIVPOWER-Q1 (Maciej 2026-08-09, koryguje zakres
 *     R-MOC-DEFINICJA-Q1 z 2026-08-08) main.ts wstrzykuje
 *     `combatPowerFullDisplayDefFor` (main.ts, obok `combatPowerScaledDefFor`/
 *     `veteranScaledDefFor`/`rosterFieldPowerM`) — czyli DEFINICJĘ przeskalowaną
 *     premią weterana (game/veteran.ts), fortyfikacją polową/garnizonem bez
 *     muru, mnożnikiem trudności AI, ORAZ (dla garnizonu w mieście z murem)
 *     bonusem struktury/terenu miasta — REALNA Moc, identyczna z tym, co
 *     naprawdę rozstrzyga bitwa (effectiveDefenderM, main.ts), ale bez efektu
 *     ubocznego na samo rozstrzygnięcie (osobna funkcja, wyłącznie do
 *     PODGLĄDU). Moc cywilizacji (panel rankingu/HUD/Empire,
 *     sumArmyMForOwnerEffective w main.ts) jest CELOWO INNĄ liczbą — WYŁĄCZNIE
 *     `veteranScaledDefFor` (bez terenu/fortyfikacji/muru/trudności AI), patrz
 *     docs/decyzje/R-MOC-TABLICZKA-VS-CIVPOWER-Q1.md.
 *     Zakres jest DOSŁOWNY: dotyczy WYŁĄCZNIE tabliczki nad żetonem. Panel
 *     pre-battle (main.ts::preBattleUnitFromRuntime, battle/mapFieldBattle.ts::
 *     preBattleUnitFromRuntime) NIE jest tym objęty i nadal liczy „Moc"
 *     z definicji NOMINALNEJ (`armyFieldPower(def)`) — to jest osobny temat
 *     (Evaluator, 2026-08-07): jedyny faktyczny konsument pola `.moc` w
 *     panelu pre-battle to etykieta „Szarża +X" dla jednostek konnych
 *     (preBattle.ts), niezwiązana z „Szacunkową przewagą".
 *   • Gdyby przyszły wołający chciał z powrotem Mocy NOMINALNEJ, wystarczy
 *     przekazać `defOf: (u) => defForUnit(u)` (surowa definicja
 *     units.json, bez żadnego skalowania) — ta funkcja i `sumRosterFieldM`
 *     nie wymagają zmiany.
 *
 * Jednostka: punkty Mocy pola M (ta sama skala co mAtk/mDef w auto-bitwie).
 */
export function stackFieldPowerM(
  stack: ReadonlyArray<RuntimeUnit>,
  defOf: (u: RuntimeUnit) => UnitPowerInput,
): number {
  if (stack.length === 0) return 0;
  return sumRosterFieldM(stack.map(u => ({ typeId: u.typeId, def: defOf(u) })));
}

/**
 * ODZNAKI STOSU — MAKSIMUM Z KAŻDEJ ŚCIEŻKI OSOBNO (decyzja właściciela
 * C-ZETON-STOS-Q1 = A, Maciej 2026-07-29).
 *
 * Uzasadnienie właściciela: przy armii gracz podejmuje decyzję o STARCIU, nie
 * o pojedynczej jednostce — maksimum mówi mu, z czym najgorszym się zmierzy,
 * i jest spójne z sumowaniem Mocy oraz puli HP.
 *
 * ⚠ ŚWIADOMIE PRZYJĘTY KOSZT — NIE JEST TO BŁĄD DO „NAPRAWIENIA”:
 * tak złożony zestaw odznak NIE OPISUJE ŻADNEJ REALNEJ JEDNOSTKI. Ikona Koszar
 * może pochodzić z innego członka stosu niż ikona Kuźni, a JEDNA oweteranowana
 * jednostka wśród trzech rekrutów daje gwiazdki CAŁEJ armii. Tak ma być.
 */
export function stackArmorBadgeLevel(stack: ReadonlyArray<RuntimeUnit>): UnitPathBadgeLevel {
  let best: UnitPathBadgeLevel = 0;
  for (const u of stack) {
    const lvl = armorPathBadgeLevel(u);
    if (lvl > best) best = lvl;
  }
  return best;
}

/** Jak `stackArmorBadgeLevel`, ale dla ścieżki B (Parametry → ikona Koszar). */
export function stackSoftBadgeLevel(stack: ReadonlyArray<RuntimeUnit>): UnitPathBadgeLevel {
  let best: UnitPathBadgeLevel = 0;
  for (const u of stack) {
    const lvl = softPathBadgeLevel(u);
    if (lvl > best) best = lvl;
  }
  return best;
}

/** Najwyższy poziom premii weterana w stosie (game/veteran.ts). Patrz koszt przy stackArmorBadgeLevel. */
export function stackVeteranLevel(stack: ReadonlyArray<RuntimeUnit>): VeteranLevel {
  let best: VeteranLevel = 1;
  for (const u of stack) {
    const lvl = veteranLevel(u);
    if (lvl > best) best = lvl;
  }
  return best;
}

/**
 * Najwyższa LICZBA GWIAZDEK w stosie (0–3).
 *
 * ⚠ NIE wyprowadzaj jej z poziomu premii. Po fali 106 gwiazdka = JEDNA WYGRANA
 * BITWA (`veteranStarCount`), a poziom premii ma tylko trzy stopnie
 * (1 wygrana → poziom 2, ale JEDNA gwiazdka). Stary rachunek
 * `veteranStars(poziom)` pokazałby jednostce po jednej wygranej DWIE gwiazdki,
 * czyli co innego niż pojedynczy żeton i co innego niż panel jednostki.
 */
export function stackVeteranStarCount(stack: ReadonlyArray<RuntimeUnit>): number {
  let best = 0;
  for (const u of stack) {
    const n = veteranStarCount(u);
    if (n > best) best = n;
  }
  return best;
}

/** Komplet liczb pokazywanych na tabliczce nad żetonem (R-ZETON-PASKI). */
export interface StackVitals {
  /** Pozostały wspólny pul ruchu stosu (pkt ruchu) — minimum z członków. */
  ruchLeft: number;
  /** Maksimum wspólnego pulu ruchu (pkt ruchu) — minimum z członków. */
  ruchMax: number;
  /** Suma bieżących punktów życia członków (HP). */
  hp: number;
  /** Suma maksymalnych punktów życia członków (HP). */
  hpMax: number;
  /** Moc pola M całego stosu (pkt Mocy); 0 = stos nie walczy w polu → pole Mocy się nie rysuje. */
  fieldPowerM: number;
  /** Liczba jednostek w stosie (1 = pojedyncza jednostka). */
  count: number;
  /** Ścieżka A (Pancerz → ikona Kuźni): NAJWYŻSZY poziom w stosie, 0–3. */
  armorBadgeLevel: UnitPathBadgeLevel;
  /** Ścieżka B (Parametry → ikona Koszar): NAJWYŻSZY poziom w stosie, 0–3. */
  softBadgeLevel: UnitPathBadgeLevel;
  /** NAJWYŻSZY poziom premii weterana w stosie (1–3). */
  veteranLevel: VeteranLevel;
  /** NAJWYŻSZA liczba gwiazdek w stosie (0–3) = najwięcej wygranych bitew. */
  veteranStars: number;
  /** Czy skład zawiera wodza/generała; osobny znak na żetonie reprezentanta. */
  hasCommander: boolean;
}

/** Zależności, których warstwa stosów nie zna sama (definicje jednostek żyją w main.ts). */
export interface StackVitalsDeps {
  /** Maksymalne HP jednostki — TA SAMA liczba, którą pokazuje panel/tooltip. */
  maxHpOf: (u: RuntimeUnit) => number;
  /** Definicja jednostki do rachunku Mocy pola (units.json). */
  defOf: (u: RuntimeUnit) => UnitPowerInput;
}

/** Komplet wartości stosu na tabliczkę — jedno wejście dla renderu mapy. */
export function stackVitals(
  stack: ReadonlyArray<RuntimeUnit>,
  deps: StackVitalsDeps,
): StackVitals {
  const pool = stackHpPool(stack, deps.maxHpOf);
  return {
    ruchLeft: stackRuchLeft(stack),
    ruchMax: stackRuchMax(stack),
    hp: pool.hp,
    hpMax: pool.hpMax,
    fieldPowerM: stackFieldPowerM(stack, deps.defOf),
    count: stack.length,
    armorBadgeLevel: stackArmorBadgeLevel(stack),
    softBadgeLevel: stackSoftBadgeLevel(stack),
    veteranLevel: stackVeteranLevel(stack),
    veteranStars: stackVeteranStarCount(stack),
    hasCommander: stack.some(unit => unit.isGeneral === true),
  };
}

/** Ujednolic ruchLeft wszystkich członków stosu (domyślnie = min obecnych). */
export function syncStackRuchLeft(stack: RuntimeUnit[], ruchLeft?: number): void {
  if (stack.length === 0) return;
  const v = ruchLeft ?? stackRuchLeft(stack);
  for (const u of stack) u.ruchLeft = v;
}

/** Odejmij koszt ruchu od wspólnego pulu stosu. */
export function deductStackRuchLeft(stack: RuntimeUnit[], cost: number): void {
  syncStackRuchLeft(stack, Math.max(0, stackRuchLeft(stack) - cost));
}

/** Jednostka z ruchLeft = pul stosu (do pathfindingu). */
export function unitWithStackRuch(
  unit: RuntimeUnit,
  stack: ReadonlyArray<RuntimeUnit>,
): RuntimeUnit {
  if (stack.length <= 1) return unit;
  const pooled = stackRuchLeft(stack);
  return pooled === unit.ruchLeft ? unit : { ...unit, ruchLeft: pooled };
}

/** Jak unitWithStackRuch, ale z planningStackRuchLeft (jednostka wciąż w garnizonie). */
export function unitWithPlanningStackRuch(
  unit: RuntimeUnit,
  stack: ReadonlyArray<RuntimeUnit>,
): RuntimeUnit {
  const pooled = planningStackRuchLeft(stack);
  return pooled === unit.ruchLeft ? unit : { ...unit, ruchLeft: pooled };
}

/**
 * Jednostki właściciela na heksie miasta → bonus Prawo (Porządek).
 * Liczy stojące na polu miasta i ukryte w garnizonie (inGarnizon); pomija oblegających.
 */
export function countLawGarrisonOnCityHex(
  units: ReadonlyArray<RuntimeUnit>,
  cityQ: number,
  cityR: number,
  ownerId: number,
): number {
  return units.filter(
    u => u.ownerId === ownerId
      && u.q === cityQ
      && u.r === cityR
      && !u.oblegaCityId,
  ).length;
}

/** Jednostki na heksie miasta (do panelu Porządek / lista garnizonu). */
export function unitsOnCityHexForLaw(
  units: ReadonlyArray<RuntimeUnit>,
  cityQ: number,
  cityR: number,
  ownerId: number,
): RuntimeUnit[] {
  return units.filter(
    u => u.ownerId === ownerId
      && u.q === cityQ
      && u.r === cityR
      && !u.oblegaCityId,
  );
}
