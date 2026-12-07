# R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES (analiza i dokumentacja; zero zmian kodu gry; eksperymenty E1–E5 NIE ZMIERZONO, z powodem w §7)
DOMAIN: GAME (temat analityczny; decyzje o grze należą do właściciela)
TEMAT: R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1
GOAL: opisać po polsku, krok po kroku, jak powstają rzeki na mapie, każdy parametr z wartościami dla Mało / Normalnie / Dużo, zależności od rozmiaru mapy, typu mapy i wielkości lądu, wartości efektywne policzone realnym kodem, propozycje A/B/C i wnioski do naprawy (pytanie Q74, zgłoszenie właściciela 2026-12-07).
BAZA: 50b6e99dd9592c12ce8d242bff5e6d26235f5b54 (origin/main, kandydat SPEEDUP). Wszystkie numery linii poniżej sprawdzone na tej bazie (poprzedni raport `R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-RULES-REANALYSIS-Q1` podawał linie z innej bazy; korekty w §8).
ZAŁĄCZNIKI: `pomiary/params-effective.md` (tabele z uruchomienia), `pomiary/params-dump.cjs` + `pomiary/params-entry.ts` (skrypt wywołujący realne funkcje przez bundle esbuild 0.28.2).

---

## 1. Słownik w słowach gry (do czytania bez kodu)

- **Masa lądu** — spójna grupa pól lądu (kontynent, wyspa). Wszystkie reguły rzek liczą wielkość w polach (heksach) tej masy.
- **Rzeka główna (main)** — wypływa z wnętrza i kończy się ujściem na wybrzeżu (do morza).
- **Średnia (medium)** — dopływ głównej. **Mała (tributary)** — dopływ średniej. Razem tworzą drzewo 1 : 4 : 16 (1 główna, 4 średnie na główną, 4 małe na średnią).
- **Krótki ciek (short)** — samodzielna krótka rzeka wprost do morza z małej lub średniej masy.
- **Ujście** — pole wybrzeża, w którym rzeka wpada do morza.
- **Poziom „Rzeki”** — suwak Mało / Normalnie / Dużo w kreatorze (ui-params.json, `rivers_density`, domyślnie Normalnie).
- **Ziarno (seed)** — liczba określająca całą mapę; ta sama liczba + te same ustawienia = ta sama mapa.

## 2. (A) Jak powstają rzeki — kolejność etapów (baza 50b6e99dd)

Wszystko dzieje się w `gra/src/map/generator.ts` w funkcji generującej mapę.

1. **Ziarno** — `generator.ts:172` `const rand = mulberry32(effectiveSeed)`; `effectiveSeed = seed || 42` (ok. l. 170). Jest JEDEN strumień liczb losowych na całą mapę (`mulberry32`, `gen-helpers.ts:57`). Wszystkie etapy biorą z niego kolejne liczby: kształt, teren, rzeki, złoża. Liczba wywołań `rand()` w jednym etapie wpływa na wszystko, co następuje później.
2. **Teren, kształt lądu i wybrzeża** — przed rzekami (generator.ts ok. l. 175–500). Nie zależy od poziomu „Rzeki”.
3. **Parametry rzek** — `generator.ts:504` `resolveRiverMapParams(riversTier, width, height)` (`newGameMapDefaults.ts` ok. l. 325–370): z poziomu i rozmiaru mapy wyliczane są minLen, maxLen, siatka, przebiegi.
4. **Generowanie rzek** — `generator.ts:509` `generateRivers(...)` (`gen-helpers.ts:13247`):
   - lista mas: `groupLandMassKeys(hexes).filter(m => m.length >= 5)` (`gen-helpers.ts:13278`), sortowana malejąco;
   - jeśli `isRiverTreeMode()` (domyślnie TRUE, `riverGenSwitch.ts`, funkcja `isRiverTreeMode`) → `generateRiverTree(...)` (`gen-helpers.ts:12989`), wynik: ścieżki main/medium/tributary. Gałęzie siatki N×N (ok. l. 13298 i dalej) są w domyślnej konfiguracji NIEOSIĄGALNE;
   - w drzewie każda masa ≥ 57 pól (`riverTreeMinMass()`, `gen-helpers.ts:13021`) dostaje budżet głównych `want` (§3), kandydatów ujścia (`collectCoastMouthCandidates(..., 2)`, l. 13030), próby `maxAttempts = want×6+10` (l. 13054), trasowanie `traceRiverFromCoast` (ok. l. 13060–13075), odrzucenie gdy `raw.length < minLen` (l. 13108), potem gałęzie: średnie `riverTreeAddBranches(..., maxMediums, 'medium', 3, ...)` (ok. l. 13160) i małe (`maxSmalls`, ok. l. 13170).
5. **Pruning po generacji** — `generator.ts:527–536`: `pruneOrphanRiverPaths` (`gen-helpers.ts:8880`), `pruneRiversNotReachingRealSea` (`:8967`) — usuwa rzeki niedochodzące do prawdziwego morza lub osierocone.
6. **Dosiew pokrycia** — `generator.ts:539` `topUpRiverGridCoverage(...)` (`gen-helpers.ts:13520`): dokłada ścieżki, gdy pola lądu są zbyt daleko od rzeki (`riverProximityMaxDist`, l. 10315; `minLandHexesForRiverCell`, l. 10308). **To jedyne miejsce dokładające rzeki na małych masach** (poza krótkimi ciekami w punkcie 7).
7. **Krótkie cieki Q47=B** — w `enforceRiverTreeParentRatio` (`gen-helpers.ts:12724`, pętla ok. l. 12786): na masach ≥ 8 pól (także ≥ 57, gdy `isRiverCoastStreamsLarge()` = TRUE, `riverGenSwitch.ts`) dokładany jest krótki ciek do morza (maks. 8 pól, `RIVER_TREE_SHORT_STREAM_MAX_LEN`, `gen-helpers.ts:12079`).
8. **Wymuszenie proporcji 1:4:16** — `generator.ts:747–750` `enforceRiverTreeParentRatio` (tylko przy `riverGenOn && !mainOnly && isRiverTreeMode()`): **usuwa całe główne rzeki, które mają mniej niż 4 średnie, z których każda ma ≥4 małe** (`gen-helpers.ts:12760`), wraz z ich gałęziami. Krótkie cieki zostają tylko na masach 8–56.
9. **Ujścia i ponowne domykanie** — `ensureRiverOutlets` (`gen-helpers.ts:8993`), `refillMainRiverCoastMouthGapsOnMap` (`:10007`), wywoływane w `generator.ts` ok. l. 556–572 i 724–731. Domykają przerwy między ujściami wzdłuż wybrzeża.
10. **Dalsza generacja** (złoża, zasoby, miasta) korzysta z tego samego strumienia `rand` — dlatego zmiana liczby losowań w rzekach zmienia także mapę ZA rzekami (§4, punkt 2).

Co NIE jest jeszcze zrobione przez generator rzek: pola w odległości większej niż `riverProximityMaxDist` od rzeki, jeśli dosiew nie znalazł kandydata (brak twardej gwarancji pokrycia wnętrz).

## 3. (B) Tabela parametrów — obecne reguły

Oznaczenia: **[D]** = czytany w domyślnej ścieżce (drzewo); **[G]** = tylko gałąź siatki N×N (w domyślnej konfiguracji nieosiągalna); **[L]** = legacy, bez efektu; **TWARDY** = odrzuca kandydata; **MIĘKKI** = steruje budżetem/celem.

### 3.1 Poziom i rozmiar (wartości z uruchomienia, `pomiary/params-effective.md` §A–B)

Rozmiary faktyczne (ROZMIAR_DIMS, `generator.ts:816`): Malenki 76×52 (etykieta „mała”), Mały 108×74 („średnia”), Standardowy 168×120 („duża”, areaScale 1,000), Duży 240×168 („ogromna”), Ogromny 336×238, Super Huge 672×476 („super”). **Uwaga: poprzedni raport zakładał „Mały 84×60” — to błąd, poprawne wymiary powyżej.**

| Parametr (kod) | Gdzie | Mało | Normalnie | Dużo | Zależność | Rodzaj |
|---|---|---|---|---|---|---|
| Poziom → tier | `newGameMapDefaults.ts:201` `densityTierFromLabel`, `:238` | low | medium (domyślny) | high | — | — |
| **minLen** (min. długość główny, pola) — Standardowy | `riverMinPathLengthForTier` `:278-282` = 15/25/35, przycinane w `resolveRiverMapParams` `:338-341` | **15** | **25** | **35** | skala `max(0,65; areaScale)`, limit `0,35·min(w,h)`: Malenki 10/16/18, Mały 10/16/23, Duży 15/25/35, Ogromny i wyżej 15/25/35 | **TWARDY** (krótsza trasa odrzucona, l. 13108) [D] |
| **maxLen** (maks. długość) | `:342-344` | 45 | 75 | 90 | `max(2·minLen, 0,22·min(w,h), 3·minLen)`, limit `0,75·min(w,h)` | TWARDY (budżet A*) [D] |
| mainCell (bok siatki N×N) | `riverGridCellSizeForTier` `:285-289` | 10 | 5 | 5 | — | [G] (tylko siatka; dosiew też, `topUp` używa ją pośrednio) |
| tributaryCell | `:334` | 5 | 3 | 3 | `max(3, round(mainCell·0,5))` | [G] |
| **gridTraceMinLen** (min. długość dosiewu) | `:346-350` = `min(minLen, tierCap)` | 5 | 6 | 6 | tierCap (poziom-zależny, §8) | **TWARDY dla dosiewu** (czytany przez `topUpRiverGridCoverage`, `gen-helpers.ts:13646–13647`) [D] |
| tierCap (Q66=A) | `newGameMapDefaults.ts:330` = 5 / 6 / 6 | 5 | 6 | 6 | Dużo był 8, zmieniony na 6 | jw. |
| feederMinLen | `:351` | 4 | 5 | 5 | `max(3, gridTraceMinLen−1)` | [G] |
| hardMeanderLen (meander) | `:352` | 8 (Std) | 8 | 8 | `round(8·areaScale)` w [3,8] | [D] |
| mouthTailLen (ogon ujścia) | `:353` | 5 | 5 | 5 | `round(5·areaScale)` w [3,5] | [D] |
| minInlandFromSea (min. odległość od morza) | `:354` | 2 | 2 | 2 | 1 gdy `min(w,h) < 40` (nie dotyczy zakresu map) | TWARDY (bufor morski, `riverPathRespectsSeaBuffer` `gen-helpers.ts:5807`) [D] |
| topUpPasses / feederPasses (przebiegi dosiewu) | `:358-363` | 4–10 (Std 6/4) | j.w. | j.w. | `largeMap` (areaScale ≥ 1,35) → 2–4 | MIĘKKI (limit kosztu) [D] |
| worldDensity.rivers (pakiet kreatora) | `worldGenerationPresetFromLabels` | low | medium | high | — | — |

### 3.2 Parametry drzewa (`generateRiverTree`, poziom-niezależne lub zależne tylko od tieru)

| Parametr (kod) | Gdzie | Wartość | Poziom | Rodzaj |
|---|---|---|---|---|
| riverTreeMinMass (próg pełnego drzewa) | `riverGenSwitch.ts` (`RIVER_TREE_FULL_MIN_MASS_DEFAULT`), `gen-helpers.ts:13021` | **57 pól** | nie zależy od poziomu | TWARDY [D] — masy 5–56 pomijane przez drzewo |
| RIVER_TREE_LAND_PER_MAIN (budżet 1 główna na X pól) | `gen-helpers.ts:12063` | **140** | nie zależy | MIĘKKI [D] |
| treeTierFactor (mnożnik budżetu) | `gen-helpers.ts:13013` | **0,6 / 1 / 3** | Mało / Normalnie / Dużo | MIĘKKI [D] — jedyny miejsce, gdzie tier skaluje liczbę głównych |
| want (= liczba głównych na masę) | `gen-helpers.ts:13033` `max(1, round(masa/140 × factor))` | zob. §5 | — | MIĘKKI |
| maxAttempts (próby głównych na masę) | `gen-helpers.ts:13054` `want×6+10` | — | — | MIĘKKI (limit prób) |
| RIVER_TREE_TRIALS / BUILD_ATTEMPTS | `gen-helpers.ts:12269, 12271` | 12 / 6 | nie zależy | MIĘKKI (próby budowy drzewa) |
| maxMediums (średnie na główną) | `gen-helpers.ts:13011` | 5 / 6 / 10 | Mało / Normalnie / Dużo | MIĘKKI [D] |
| maxSmalls (małe na średnią) | `gen-helpers.ts:13012` | 6 / 8 / 12 | Mało / Normalnie / Dużo | MIĘKKI [D] |
| MEDIUMS_PER_MAIN / SMALLS_PER_MEDIUM | `gen-helpers.ts:12065-12066` | 4 / 4 | nie zależy | TWARDY (proporcja 1:4:16 w `enforceRiverTreeParentRatio`, l. 12760) [D] |
| RIVER_TREE_MAIN_SEP (odstęp główna–obca rzeka) | `gen-helpers.ts:12071` | 1 pole | nie zależy | TWARDY [D] |
| RIVER_TREE_SHORT_STREAM_MAX_MASS / _MAX_LEN | `gen-helpers.ts:12077, 12079` | 56 / 8 | nie zależy | TWARDY (krótki ciek) [D] |
| Q47=B (krótkie cieki na dużych masach) | `riverGenSwitch.ts` `isRiverCoastStreamsLarge` | TRUE | nie zależy | przełącznik [D] |
| minLen dla gałęzi (tributary/medium) | `generateRiverTree` używa `riverParams.minLen`, `maxLen`, `hardMeanderLen`, `mouthTailLen` | jw. | jw. | jw. |

### 3.3 Ujścia, odległości, pokrycie

| Parametr (kod) | Gdzie | Wartość | Zależność | Rodzaj |
|---|---|---|---|---|
| Odległość morska kandydata ujścia | `collectCoastMouthCandidates(..., 2)`, `gen-helpers.ts:13030` | ≥ 2 pola od morza | — | TWARDY [D] |
| **Limit odstępu ujść wzdłuż wybrzeża** `maxMouthGapForLandSize` | `gen-helpers.ts:5800`: `round(7·N/57)` w [2, 7], cap 5 dla etykiety „mała” (`mainRiverCoastMouthMaxGapForDims`, l. 5785) | masa 8–20 → 2; 56–57+ → 7 | **nie zależy od poziomu** | TWARDY w `generateRiverTree` (l. 13031) [D] |
| MOUTH_GAP_REF_LAND_SIZE / MAIN_RIVER_COAST_MOUTH_MAX_GAP | `gen-helpers.ts:5792, 5763` | 57 / 7 | — | stałe |
| Bufor od morza ciała trasy | `riverPathRespectsSeaBuffer` `gen-helpers.ts:5807` | ciało ≥ `RIVER_MIN_INLAND_FROM_SEA` = 2 pola (`:5743`), ogon ujścia `RIVER_MOUTH_TAIL_LEN` = 5 (`:5757`) | — | TWARDY [D] |
| Odstęp głównych między sobą w siatce | `MAIN_RIVER_MIN_PATH_SEP = 3` `gen-helpers.ts:5760` | 3 | — | [G] |
| Maks. odległość pola lądu od rzeki (pokrycie) | `riverProximityMaxDist` `gen-helpers.ts:10315` = `max(5, ceil(cell/2))` | 5 (domyślnie) | cell | MIĘKKI/TWARDY dla dosiewu [D] |
| Min. pól lądu w komórce siatki | `minLandHexesForRiverCell` `:10308` = `max(3, floor(0,2·cell))` | 3 | cell | [D] (dosiew) |
| Odległość krótkiego cieku od średniej | `SHORT_RIVER_MAX_DIST_FROM_MEDIUM = 5` `gen-helpers.ts:8737` | 5 | — | TWARDY [D] |
| Budżet A* od odległości morskiej | `riverTraceBudgetForSeaDist` `gen-helpers.ts:10330` | `max(maxLen, minLen+24, ceil(seaDist·3)+minLen)` | — | TWARDY [D] |

### 3.4 Progi wielkości lądu (podsumowanie)

| Próg | Gdzie | Wartość | Skutek |
|---|---|---|---|
| Lista mas do generatora | `gen-helpers.ts:13278` (`generateRivers`), `:10019`, `:13561` (dosiew) | **≥ 5 pól** | masy 1–4 — zero rzek |
| Drzewo | `gen-helpers.ts:13021` | **≥ 57 pól** | masy 5–56 — brak drzewa |
| Krótkie cieki (Q47=B) | `gen-helpers.ts:12786` (`mass.length < 8`) | **8–56** (a także ≥ 57 przy Q47=B) | masy 5–7 — bez cieków |
| Filtr dosiewu | `gen-helpers.ts:13561` | ≥ 5 | — |

### 3.5 Wykluczenia terenu i skala czasu

- **Pustynia, lodowiec, góry, jezioro** — rzeka nie wchodzi na pola wykluczone; wpływ na trasę jest przez `canRiverDrainStep` (`gen-helpers.ts` ok. l. 5830) i koszt A* (`stepCost`, ok. l. 6762). Nie przeanalizowano szczegółowo każdego typu terenu (NIE ZMIERZONO, §7).
- **Skala czasu** — `largeMap` (areaScale ≥ 1,35) zmniejsza przebiegi dosiewu (`generator.ts`, `resolveRiverMapParams` l. 356–363). Pangea i Duży (`generator.ts:~11720`, `pangeaSingleMass`) — opis w poprzednim raporcie, w domyślnej ścieżce drzewa nie czytany (martwy w tym trybie).
- **Przełączniki** — `riverGenSwitch.ts`: `getRiverGenEnabled` (domyślnie TRUE), `getRiverGenPhase` (domyślnie `main+medium`, czyli bez krótkich cieków generowanych w fazie `all`), `isRiverTreeMode` (TRUE), `isRiverCoastStreamsLarge` (TRUE), `riverTreeMinMass` (57).

### 3.6 Parametry martwe lub legacy (sprawdzone grep-em na bazie)

| Parametr | Stan | Dowód |
|---|---|---|
| `maxRiversForMapAndDensity` | [L] @deprecated, bez efektu na mapę | `newGameMapDefaults.ts:268`, komentarz „Nieużywane przez generator (2026-07-04)” |
| `scaleMaxRiversForLand` | [L] zwraca wejście | `newGameMapDefaults.ts:474` |
| `riversQuotaForLandMass` | [L] nieużywany w ścieżce | `gen-helpers.ts:5418` (eksport bez wywołań w `generator.ts`) |
| `mapGenMaxRiversBase`, `mapGenRiverScale` | [L] tylko do `maxRivers` | `data/map-gen-params-loader.ts`, `newGameMapDefaults.ts:523` |
| `maxRivers` w `resolveWorldGenNumbers` | [L] | `newGameMapDefaults.ts:523` |
| Cała siatka N×N (`generateRivers` po `return` z l. 13285) | [G] w domyślnej konfiguracji | `gen-helpers.ts:13285` |
| `gridTraceMinLen` w siatce | [G] | l. 13298, 13371 |
| `tierCap` | **NIE martwy** (poprzedni raport błędnie) | czytany przez `gridTraceMinLen` → `topUpRiverGridCoverage` (`gen-helpers.ts:13646–13647`), wywoływany bezwarunkowo w `generator.ts:539` |

## 4. Ziarno i losowanie (szczegóły)

- **Jeden strumień na mapę**: `mulberry32(seed || 42)` (`generator.ts:170–172`); rzeki i wszystko po nich biorą z tego samego strumienia.
- **Sortowanie z losowym rozstrzyganiem remisów** (`gen-helpers.ts:70–95`) rezerwuje po jednym `rand()` na każdy element — zmiana liczby elementów przesuwa strumień.
- **Liczba losowań w drzewie zależy od poziomu**: `want`, `maxAttempts`, odrzucenia przy `raw.length < minLen`, `rand()*3` w wyborze ujścia (`gen-helpers.ts:13093`), losowanie gałęzi (`riverTreeAddBranches`, ok. l. 12505–12535). Dlatego Mało, Normalnie i Dużo mogą różnić się całym dalszym przebiegiem mapy (nie tylko rzekami), a nie tylko monotonnie.
- **Wniosek (wnioskowany z kodu, nie zmierzony)**: anomalia „Mały pangea: Mało > Normalnie” (poprzedni raport: 223 vs 201) jest najbardziej prawdopodobnie efektem wspólnego strumienia, a nie logiki poziomu. **Weryfikacja E5 — NIE ZMIERZONO (§7).**

## 5. Wartości efektywne (uruchomienie, `pomiary/params-effective.md`)

Tabela „want” (liczba głównych na masę) i limit ujść, Standardowy:

| masa (pola) | maxMouthGap | want Mało | want Normalnie | want Dużo | minLen (Mało / Norm. / Dużo) |
|---|---|---|---|---|---|
| 5–20 | 2 | 1 | 1 | 1 | 15 / 25 / 35 |
| 56–57 | 7 | 1 | 1 | 1 | 15 / 25 / 35 |
| 100 | 7 | 1 | 1 | 2 | 15 / 25 / 35 |
| 400 | 7 | 2 | 3 | 9 | 15 / 25 / 35 |
| 2000 | 7 | 9 | 14 | 43 | 15 / 25 / 35 |

Uwaga: dla mas 5–56 `want` jest bez znaczenia, bo drzewo ich nie przetwarza (riverTreeMinMass = 57).

## 6. (D) Liczby pomiarów (z poprzedniej analizy, ta sama metoda; NIE powtarzano na nowej bazie)

Źródło: `R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-RULES-REANALYSIS-Q1/10-operator-claude.md` §3 (baza 0d3b4cdf0 ≈ 50b6e99dd: różnica w rzekach nieudokumentowana; traktować jako orientacyjne).

- Mały kontynenty (ścieżki/średnio z 3 ziaren): Mało 310,7 / Normalnie 322,7 / Dużo 338,3 (+5%).
- Mały wyspy: 337,7 / 404,0 / 436,7 (+8%); masy ≤8 pól bez rzeki: 89% (kandydat), 84% (main).
- Standardowy kontynenty: 497,3 / 585,0 / 610,3 (+4%).
- Standardowy pangea: 427,3 / 488,0 / 555,7 (+14%). Czas (1 ziarno): 51 / 58 / 66 s przy obciążeniu 2,1–2,2 (orientacyjnie).
- Standardowy wyspy: 654,7 / 836,3 / 971,7 (+16%).
- Pokrycie ≤1 pola od rzeki (masa 9–79): 0,68–0,69 na wszystkich poziomach.

Wniosek liczbowy: w klasie 9–79 pól Dużo daje tyle samo rzek co Normalnie (2,82 / 3,00 / 3,05 na masę).

## 7. (E) Eksperymenty kontrolne E1–E5 — NIE ZMIERZONO (z powodem)

Pełny pomiar kontrolny wymagał uruchomienia generatora na macierzy 3 ziaren × poziomy × rozmiary (dziesiątki minut przy obciążonej maszynie, z wieloma przebiegami na bazie i po mutacji). Tę rundę ograniczono do wartości efektywnych z realnych funkcji (§5, bez generowania map), żeby nie przekroczyć budżetu czasu. Każdy eksperyment do wykonania osobno:

- **E1** (min. długość Dużo 35 → 25): NIE ZMIERZONO. Hipoteza G1: zwiększy liczbę głównych na małych wyspach.
- **E2** (próg drzewa 57 → 20 i 8): NIE ZMIERZONO. Hipoteza: mnożnik poziomu zacznie działać na masach 9–56.
- **E3** (filtr `m.length >= 8` / krótkie cieki dla mas ≤ 8): NIE ZMIERZONO.
- **E4** (tierCap 6 → 12): NIE ZMIERZONO. Uwaga: tierCap NIE jest martwy (§3.6), więc oczekiwany efekt jest niezerowy dla dosiewu; wynik trzeba zmierzyć, nie zakładać.
- **E5** (niemonotonia Mały pangea, ziarna 42/7/123 × 3 poziomy): NIE ZMIERZONO. Hipoteza wspólnego strumienia (§4) — do potwierdzenia testem, czy zmiana samego poziomu przesuwa późniejsze losowania (np. pozycje miast).

Nie wykonano mutacji w `gra/src` (zgodnie z zakazem commitów i brakiem gotowego bundla dla pełnej macierzy).

## 8. Korekty względem poprzedniego raportu (dowody z tej bazy)

1. **Wymiary Mały**: 108×74 (nie 84×60). Malenki 76×52 ma etykietę „mała”, co włącza cap 5 w `mainRiverCoastMouthMaxGapForDims`.
2. **tierCap** nie jest martwy: czytany przez `gridTraceMinLen` → dosiew (`gen-helpers.ts:13646–13647`). Dużo po Q66=A = 6 (przed = 8), więc Q66 zmienił minimalną długość dosiewu dla Dużo; efekt NIE ZMIERZONO.
3. **Mnożnik tieru**: nadal tylko `treeTierFactor` i limity mediów/małych (`gen-helpers.ts:13011–13013`); potwierdzone.
4. **Nowe ustalenie**: `enforceRiverTreeParentRatio` (`generator.ts:747–750`, `gen-helpers.ts:12724`) usuwa całe główne rzeki z niepełnym drzewem. Nie było w poprzednim raporcie. Skala nieznana (NIE ZMIERZONO).
5. **minLen Dużo** = 35 jest NAJBARDZIEJ RESTRYKCYJNE (Mało 15, Normalnie 25) — tabela potwierdza wniosek poprzedniego raportu „Dużo wymaga dłuższych głównych”, ale jako fakt z kodu, nie domysł.
6. **Numery linii** z poprzedniego raportu sprzed zmian (np. riverMinPathLengthForTier `:277-282`) — aktualne `newGameMapDefaults.ts:278-282`; generateRiverTree `gen-helpers.ts:12989` (nie 12992).

## 9. (F) Propozycje dla każdego parametru (A/B/C z pytania Q74; NIE decyzje)

Tabela zbiorcza: parametr × poziom, obecnie → propozycja. Oznaczenia: **[E]** = poparte eksperymentem (tu: brak — wszystko **[H]** = hipoteza do zmierzenia).

| Parametr | Mało | Normalnie | Dużo | Wariant | Skutek (hipoteza) | Typ | Status |
|---|---|---|---|---|---|---|---|
| minLen (Std) | 15 → 15 | 25 → 25 | 35 → 25 | A/C | więcej głównych na małych masach; Dużo ≠ „najtrudniej” | inżynieryjny (skutek w grze: decyzja) | [H] E1 |
| riverTreeMinMass | 57 → 20 | 57 → 20 | 57 → 20 | B | mnożnik poziomu działa na 9–56 | decyzja o grze (krótkie rzeki na małych lądach) | [H] E2 |
| masa minimum (filtr ≥5) | 5 → 5 | 5 → 5 | 5 → 5 | — | bez zmiany | — | — |
| krótkie cieki masy 5–7 | brak → dozwolone | brak → dozwolone | brak → dozwolone | A | rzeki na lądach ≤8 | decyzja o grze | [H] E3 |
| treeTierFactor | 0,6 | 1 | 3 → 4 | C | więcej głównych przy Dużo | decyzja o grze + czas | [H] |
| maxMediums / maxSmalls | 5/6 | 6/8 | 10/12 → ×1,5 | C | więcej gałęzi (czas) | decyzja + czas | [H] |
| enforceRiverTreeParentRatio | usuwa | usuwa | usuwa | A | zachować niepełne drzewa jako główne/średnie | inżynieryjny (wygląd) | [H] liczyć ile usuwa |
| maxMouthGap (masa 8–20) | 2 | 2 | 2 → 3 | A/B | więcej ujść na małych lądach | decyzja o grze | [H] |
| tierCap (dosiew) | 5 | 6 | 6 (Q66=A) | — | zmienia długość dosiewu | inżynieryjny | [H] E4 |
| rand (wspólny strumień) | — | — | — | (osobny strumień) | stabilna monotonia poziomów, ale zmiana KAŻDEJ mapy | decyzja o grze (Q59-typu) | [H] E5 |

Warianty (z poprzedniego raportu, §8 tamże, skorygowane):
- **A** — najmniejsza zmiana: maskowanie progów mas 5–8 (próg `riverTreeMinMass` pozostaje 57, dodać krótkie cieki na masach 5–7), limit ujść dla masy ≤ 8 min 3. Za: tani, bezpośrednio „każdy ląd”. Przeciw: krótkie, „przyklejone” rzeki.
- **B** — tier działa też na masach 9–56: budżet małych gałęzi na 8 pól × factor, obniżyć minLen Dużo do Normalnie tylko dla mas <57. Za: poziomy różne także na małych lądach. Przeciw: więcej kodu i ryzyko 1:4:16.
- **C** — najwięcej rzek: minLen Dużo 25, factor 4, limity gałęzi ×1,5, odstęp ujść 7 od masy 40. Za: najwięcej rzek. Przeciw: czas (pangea już 2–3×), sztuczne krótkie rzeki.

**Rekomendacja Operatora (inżynierska, nie decyzja o grze)**: najpierw E1 i E2 (dwa pomiary, po kilka minut każdy na mapie Standardowy pangea i wyspy, 3 ziarna), dopiero potem wybór wariantu. Najpierw jednak do właściciela: czy Dużo ma być „najtrudniej dojść do rzeki” (obecnie minLen 35) czy „najwięcej rzek” (zasada właściciela) — to jest sprzeczność wprost.

**Zasada właściciela**: „jak najwięcej rzek dla poziomu, na każdym lądzie, niezależnie od wielkości” jest w obecnym kodzie łamana przez: próg drzewa 57, filtr ≥5, minLen Dużo 35, limit ujść, usuwanie niepełnych drzew. Generator jest wspólny dla gracza i AI.

**Koszt czasu**: poprzedni pomiar (Standardowy pangea): 51 / 58 / 66 s (Mało / Normalnie / Dużo, obciążenie 2,1–2,2). Każda zmiana zwiększająca `maxAttempts` (`gen-helpers.ts:13054`) lub gałęzie drzewa zwiększa czas — ilościowo NIE ZMIERZONO.

## 10. (G) Wnioski do naprawy — uszeregowane wg wpływu na zasadę właściciela

1. **Dużo ma najtrudniejszy próg długości głównej (minLen 35 vs 25 vs 15)** — `newGameMapDefaults.ts:278-282` (`riverMinPathLengthForTier`). Sprzeczne z „Dużo = więcej”. Poprawka: Dużo 25 (wariant A/C). Ryzyko: więcej krótkich głównych. Zmierzyć: E1.
2. **Lądy 5–56 pól nie dostają drzewa** — `gen-helpers.ts:13021` (`riverTreeMinMass` = 57). Tier tam nie działa. Poprawka: próg mniejszy lub osobna gałąź (B). Zmierzyć: E2 (liczba rzek na masę per poziom dla 9–56).
3. **Lądy 5–7 pól nie dostają nic** — filtr `m.length >= 5` (`gen-helpers.ts:13278`) + krótkie cieki od 8 (`:12786`). 89% masów ≤8 bez rzeki. Poprawka: cieki od 5 (A). Zmierzyć: E3.
4. **Cicha utrata niepełnych drzew** — `enforceRiverTreeParentRatio` (`gen-helpers.ts:12724–12766`, wywołanie `generator.ts:747–750`) kasuje główne z <4 średnimi. Nieznana skala. Poprawka: zamiast kasować, obniżyć próg ratio dla Mało/Normalnie lub zachować jako niepełne. Zmierzyć: liczba usuniętych ścieżek na mapę (diagnostyka licznika, nie zmiana gry).
5. **Limit ujść 2 dla mas 8–20** (`gen-helpers.ts:5800`) — praktycznie jedna główna na małej masie. Poprawka: min 3 (A). Zmierzyć: liczba ujść na maskę.
6. **Wspólny strumień losowań** (`generator.ts:172`) — poziom rzek przesuwa całą mapę za rzekami (E5). Poprawka: osobne podstrumienie z ziarna dla rzek (zmienia wszystkie mapy — decyzja właściciela). Zmierzyć: E5.
7. **tierCap i gridTraceMinLen** (`newGameMapDefaults.ts:330, 346-350`) — Q66=A zmienił dosiew dla Dużo (8 → 6). Efekt NIE ZMIERZONO. Zmierzyć: E4.
8. **Martwy kod** — `maxRiversForMapAndDensity`, `scaleMaxRiversForLand`, `riversQuotaForLandMass`, `mapGenMaxRiversBase` (§3.6). Ryzyko: zero dla gry; propozycja: usunąć w osobnym temacie porządkowym (bez zgody właściciela nie zmieniać zachowania).
9. **Rozbieżność Dużo z zasadą** — §9 (rekomendacja: pytanie do właściciela zamiast zmiany).

Sprzeczności z wcześniejszymi decyzjami (do zgłoszenia orkiestratorowi, nie rozstrzygane tutaj): AC-RZEKI-PER-MASA i AC-RZEKI-BEZ-LIMITERA (brak limitera liczby rzek — zgodnie z decyzją; ale `enforceRiverTreeParentRatio` jest limiterem w praktyce, pkt 4), Q47=B (krótkie cieki na dużych masach — zgodne z kodem), Q55/Q56/Q61/Q63/Q66/Q73 (odpowiednie stałe zmienione; patrz §3).

## 11. Pytania ABC (szkic dla orkiestratora; nie zadawane przez Operatora)

Do właściciela trafiają tylko sprawy wpływające na grę. Proponowane pierwsze pytanie (po wynikach E1/E2): czy rzeki na poziomie Dużo mają być „dłuższe i rzadsze na małych lądach” (obecnie minLen 35), czy „jak najwięcej na każdym lądzie” (zasada właściciela) — warianty A/B/C z §9. Szczegóły techniczne tylko w linii „Szczegóły”.

## 12. (H) NIE ZMIERZONO (jawnie)

1. Eksperymenty E1–E5 (§7) — nie wykonane w tej rundzie.
2. Skala `enforceRiverTreeParentRatio` (ile rzek usuwa) — nie liczona.
3. Mapy Duży, Ogromny, Super Huge — nie generowane w tej rundzie (wartości parametrów: tak, §3.1, §5).
4. Ziarna 7/123 dla Dużego — nie dotyczy (Duży nie był mierzony w tej rundzie).
5. Efekt Q66 (tierCap 8 → 6) na gęstość rzek — nie zmierzony.
6. Mechanizm Mały pangea (E5) — hipoteza kodowa, nie potwierdzona.
7. Czas generowania na nowej bazie — nie mierzony (obciążenie maszyny).
8. Dokładne pokrycie terenów (pustynia, lodowiec, góry) przez rzeki — nie badane.
9. Gra przez UI / Worker — nie badane (różnice Worker vs main: WORKERDIFF #312, osobny temat).

## 13. Kontrola uczciwości

- Wartości z §3.1, §3.6 i §5 pochodzą z uruchomienia `params-dump.cjs` na bazie 50b6e99dd (plik `pomiary/params-effective.md`).
- Linie kodu sprawdzone grep-em na bazie 50b6e99dd (nie przepisane z poprzedniego raportu).
- Zero zmian w `gra/`; `git diff --stat` względem bazy = wyłącznie `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1/`.

RUNDY: 1/5
NASTĘPNY KROK: orkiestrator — Evaluator; zlecić E1, E2, E5 (osobny temat pomiarowy, bundle `pomiary/params-dump.cjs` jako punkt wyjścia); pytanie ABC o Dużo dopiero po wynikach.
DEPLOY/PUSH: NIE WYKONANO
