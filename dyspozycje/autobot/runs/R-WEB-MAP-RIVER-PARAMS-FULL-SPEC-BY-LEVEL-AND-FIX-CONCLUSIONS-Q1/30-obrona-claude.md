# R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS (kryterium binarne z 00-dispatch spełnione: sekcje A–H obecne; eksperymenty E1–E5 wykonane; pozycje nie zmierzone wymienione w §H)
DOMAIN: GAME (analiza; zero zmian kodu gry; decyzje o grze należą do właściciela)
TEMAT: R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1
GOAL: opisać po polsku, krok po kroku, jak powstają rzeki; każdy parametr z wartościami dla Mało / Normalnie / Dużo; zależności od rozmiaru mapy, typu mapy i wielkości lądu; wartości efektywne z realnych funkcji; eksperymenty kontrolne E1–E5; propozycje A/B/C i wnioski do naprawy (pytanie Q74).
BAZA: kandydat dbf0f9f8e (czubek gałęzi = poprawka tego pliku i pomiarów). Pomiary wykonano na dbf0f9f8e; liczby są zgodne z poprzednią rundą (baza 0d3b4cdf0/50b6e99dd), co potwierdza, że różnica baz nie zmienia map dla ziaren 42/7/123 (§6).
ZAŁĄCZNIKI: `pomiary/` — `params-effective-v2.md` (wartości efektywne), `params-dump-v2.cjs` + `params-entry-v2.ts` (wywołania realnych funkcji), `baza-dbf0f9f8e-*.json`, `eksperymenty-E*.json`, `pomiar-E5-*.json`, `pomiar-ziemia-standard.json`, `pomiar-duzy-seed42.json`, `tabela-baza.md`, `harness/` (rv-measure2.cjs, summ.cjs, rv-kind.cjs, make-exp.sh, .rv-entry.ts).

Odpowiedzi na zarzuty (1–10) są w §0. Zasada: każdy punkt liczb ma źródło (plik JSON w `pomiary/` albo linia kodu).

---

## 0. Odpowiedzi na zarzuty z rundy 1

| nr | zarzut | rozstrzygnięcie | dowód |
|---|---|---|---|
| 1 | E1–E5 nie wykonane, powód słaby | PRZYJĘTE. E1, E2a, E2b, E3, E4, E5 wykonane (§7). | `pomiary/eksperymenty-E*.json`, `pomiar-E5-*.json` |
| 2 | sekcja D przepisana bez weryfikacji; brak Duży i ziaren 7/123 | PRZYJĘTE i zrobione: pomiar na dbf0f9f8e, ziarna 42/7/123, Duży (ziarno 42, Dużo), Ziemia (ziarna 42/7/123, Normalnie+Dużo). Liczby z rundy 1 odtworzone co do 0,1 (np. kontynenty Std 497,3/585,0/610,3). | `pomiary/baza-dbf0f9f8e-*.json` |
| 3 | niemonotonia Mały pangea i wpływ poziomu na ziarno nie zweryfikowane | PRZYJĘTE i zmierzone (E5): ten sam ziarno ⇒ identyczna maska lądu na wszystkich poziomach, ale różne terenBazowy, nakładki i wioski. Poziom zmienia strumień losowań po etapie rzek. Niemonotonia Mały pangea (Mało 223 > Normalnie 201) to efekt szumu ziarna: 2 z 3 ziaren pokazują Mało > Normalnie, 1 odwrotnie. Nie jest systematyczna. | §7 E5 |
| 4 | błąd: pangeaSingleMass nie jest czytany w domyślnej ścieżce | PRZYJĘTE. `topUpRiverGridCoverage` (wołany bezwarunkowo, generator.ts:539) buduje `buildRiverPerfCtx(masses)` (gen-helpers.ts:13563). Ten kontekst ustawia `pangeaSingleMass`, który zmienia: szybki trace (gen-helpers.ts:9602), limit ujść (10186–10188: 12 lub 24 zamiast liczby ujść), liczbę przebiegów (10427, 10436). §3.5 poprawiony. | gen-helpers.ts:9602, 10175–10188, 10427, 10436, 13563; generator.ts:539 |
| 5 | brak osi typu mapy (kontynenty/pangea/wyspy/Ziemia) | PRZYJĘTE: osi typu dodano do tabel §3 i §5, z pomiarami dla kontynenty, pangea, wyspy (Std, Mały dla pangea/kontynenty w E5), Ziemia (Std, Normalnie+Dużo). | §5, §6 |
| 6 | brak parametrów: ui-params, map-gen-params, riverTreeSearchTuningOverride, sieci MEDIUM/SMALL, odstępy źródeł, wykluczenia terenu | PRZYJĘTE częściowo: dodano wszystkie wymienione poza wykluczeniami terenu (§3.7, lista NIE ZMIERZONO). | §3.7 |
| 7 | params-effective: brak celu pokrycia wnętrza (Q56) i Malenki; kolumny want z zahardkodowanego TF | PRZYJĘTE: `params-dump-v2.cjs` woła realne `riverInteriorCoverGoal` (sekcja D) i dodaje Malenki. Kolumna want jest opisana jako wzór (C2): treeTierFactor to zmienna lokalna, nie da się jej wywołać z zewnątrz. | `pomiary/params-effective-v2.md` |
| 8 | sprzeczność: krok 7 (krótkie cieki także na masach ≥57) vs krok 8 (tylko 8–56) | PRZYJĘTE, wyjaśnione w kodzie: to jedna funkcja. `enforceRiverTreeParentRatio` (gen-helpers.ts:12724) najpierw FILTRUJE (zostawia krótkie cieki tylko na masach 8–56, linie 12747–12755), a potem DOKŁADA nowe krótkie cieki (pętla od linii 12786; masy ≥57 tylko gdy `isRiverCoastStreamsLarge()`=TRUE). Krok 8 opisuje filtr, krok 7 — dokładanie. | gen-helpers.ts:12747–12790 |
| 9 | nie przeczytano FAKTY.md i TURNIEJ-C018-SEDZIA.md | PRZYJĘTE: oba pliki przeczytane (origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0, `R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-DECISION-Q74/`). §9 przebudowane na warianty A/B/C z FAKTY, z wartościami przed→po i oznaczeniem E/H. Koszt czasu: cytat FAKTY, nie wynik własny. | FAKTY.md, TURNIEJ-C018-SEDZIA.md |
| 10 | status zawyżony; rekomendacja „najpierw E1 i E2” przerzuca pracę | PRZYJĘTE: status przeliczony na kryterium binarne; E1–E5 wykonane, rekomendacja zastąpiona wnioskiem z danych (§9). | §0, §9 |

---

## 1. Słownik (w słowach gry)

- **Masa lądu** — spójna grupa pól lądu (kontynent, wyspa, półwysep). Reguły rzek liczą wielkość masy w polach.
- **Rzeka główna (main)** — zaczyna się w głębi lądu i kończy ujściem na wybrzeżu.
- **Średnia (medium)** — dopływ głównej; **mała (tributary)** — dopływ średniej. Drzewo ma proporcję 1 : 4 : 16 (wymuszaną, §3.2).
- **Krótki ciek (short)** — samodzielna krótka rzeka z brzegu do morza.
- **Ujście** — pole wybrzeża, w którym rzeka wpada do morza.
- **Poziom „Rzeki”** — suwak Mało / Normalnie / Dużo w kreatorze (ui-params.json: `rivers_density`, domyślnie Normalnie).
- **Ziarno (seed)** — liczba, z której powstaje cała mapa; te same ziarno + ustawienia = ta sama mapa.
- **Luz celu (e)** — współczynnik 0–1 określający, jak bardzo pokrycie wnętrza lądu może odbiegać od wzorca (§3.6, Q56).

## 2. (A) Jak powstają rzeki — kolejność etapów (dbf0f9f8e)

Wszystko w `gra/src/map/generator.ts` (funkcja generująca mapę) i `gra/src/map/gen-helpers.ts`.

1. **Ziarno.** `generator.ts:170–172`: `effectiveSeed = seed || 42`, `rand = mulberry32(effectiveSeed)` (gen-helpers.ts:57). Jest **jeden strumień** liczb losowych na całą mapę. Każdy etap bierze z niego kolejne liczby, więc każda zmiana liczby losowań w rzekach przesuwa wszystko, co dzieje się później (złoża, miasta, zasoby). Sortowania z losowym rozstrzyganiem remisów (gen-helpers.ts:70–95) zużywają po jednym losowaniu na element.
2. **Kształt lądu i wybrzeża** (generator.ts ok. l. 175–500). Nie zależy od poziomu Rzeki. **Potwierdzone E5:** maska lądu/morza jest identyczna na wszystkich poziomach tego samego ziarna (§7).
3. **Parametry rzek** — `generator.ts:504` `resolveRiverMapParams(riversTier, width, height)` (`newGameMapDefaults.ts:325–370`).
4. **Generowanie rzek** — `generator.ts:509` `generateRivers` (gen-helpers.ts:13247):
   - lista mas: `groupLandMassKeys(hexes).filter(m => m.length >= 5)` (gen-helpers.ts:13278), malejąco;
   - tryb drzewa (`isRiverTreeMode()`, domyślnie TRUE) → `generateRiverTree` (gen-helpers.ts:12989);
   - w drzewie masy **≥ 57** (`riverTreeMinMass()`, :13021) dostają budżet głównych `want` (§3.2), kandydatów ujścia (`collectCoastMouthCandidates`, :13030), próby `want×6+10` (:13054), trasowanie `traceRiverFromCoast`, odrzucenie gdy długość < minLen (:13108), potem średnie i małe gałęzie.
   - Masy 5–56 nie dostają drzewa; dostają rzeki z dosiewu (krok 6) i z krótkich cieków (krok 8, ich część).
5. **Czyszczenie po generacji** — `generator.ts:527–536`: `pruneOrphanRiverPaths` (gen-helpers.ts:8880), `pruneRiversNotReachingRealSea` (:8967). Usuwa rzeki bez dojścia do prawdziwego morza lub osierocone.
6. **Dosiew pokrycia** — `generator.ts:539` `topUpRiverGridCoverage` (gen-helpers.ts:13520). Dokłada ścieżki tam, gdzie pola lądu są za daleko od rzeki. Wołany **bezwarunkowo**; czyta `pangeaSingleMass` i `largeMapPerf` przez `buildRiverPerfCtx` (§0, zarzut 4).
7. **Wymuszenie proporcji 1 : 4 : 16 i krótkie cieki** — `generator.ts:747–750` `enforceRiverTreeParentRatio` (gen-helpers.ts:12724), tylko gdy `!riverGenMainOnly && isRiverTreeMode()` (faza domyślna `main+medium`, więc działa). Najpierw FILTR: usuwa główne z mniej niż 4 średnimi (każda ≥ 4 małe) wraz z gałęziami; zostawia krótkie cieki tylko na masach końcowych 8–56. Potem DOKŁADA krótkie cieki na masach ≥ 8; masy ≥ 57 tylko przy Q47=B (`isRiverCoastStreamsLarge()` = TRUE). Dokładanie sprawdza pokrycie wnętrza (Q56, §3.6).
8. **Ujścia i domykanie** — `ensureRiverOutlets` (gen-helpers.ts:8993), `refillMainRiverCoastMouthGapsOnMap` (:10007), wołane w generator.ts ok. l. 556–572 i 724–731.
9. **Dalsze etapy** (ulgi terenu, lasy, złoża, starty) — `generator.ts:752–790`; nie dodają rzek, ale biorą losowania z tego samego strumienia.

**Czego ten proces nie gwarantuje:** pokrycia wnętrz masy poniżej celu Q56 (krok 7 dokłada rzeki tylko do osiągnięcia celu, więc przy niskim luzie wnętrza mogą zostać bez rzeki); liczby rzek na masę 5–56 nie wymusza żaden parametr.

## 3. (B) Tabela parametrów

Oznaczenia: **[D]** czytany w domyślnej ścieżce; **[G]** tylko gałąź siatki N×N (nieosiągalna domyślnie); **[L]** legacy bez efektu; **TWARDY** odrzuca kandydata; **MIĘKKI** steruje budżetem/celem.

### 3.1 Poziom i rozmiar

Rozmiary (ROZMIAR_DIMS, generator.ts:816): Malenki 76×52 (etykieta „mała”), Mały 108×74 („średnia”), Standardowy 168×120 („duża”, areaScale 1,000), Duży 240×168 („ogromna”), Ogromny 336×238, Superogromny 672×476. Poprzedni raport podawał Mały 84×60 — to błąd, poprawne wymiary wyżej.

| Parametr (kod) | Gdzie | Mało | Normalnie | Dużo | Zależność | Rodzaj |
|---|---|---|---|---|---|---|
| minLen (min. długość głównej) | `riverMinPathLengthForTier` (newGameMapDefaults.ts:278–282) = 15 / 25 / 35; przycinane w `resolveRiverMapParams` (:338–341) | 15 | 25 | 35 | skala `max(0,65; areaScale)`, limit `0,35·min(w,h)`. Standardowy 15/25/35; Malenki 10/16/18; Mały 10/16/23; Duży i wyżej 15/25/35 | TWARDY (odrzucenie trasy krótszej, gen-helpers.ts:13108) [D] |
| maxLen | newGameMapDefaults.ts:342–344 | 45 | 75 | 90 (Malenki 30/39/39, Mały 30/48/55 — `params-effective-v2.md` §B) | `max(2·minLen, 0,22·min(w,h), 3·minLen)`, limit `0,75·min(w,h)` | TWARDY (budżet A*) [D] |
| mainCell (bok komórki siatki) | `riverGridCellSizeForTier` (:285–289) | 10 | 5 | 5 | — | [G] |
| tributaryCell | :334 | 5 | 3 | 3 | `max(3, round(mainCell·0,5))` | [G] |
| gridTraceMinLen (min. długość dosiewu) | :346–350 = `clamp(min(minLen, tierCap), 3, …)` | 5 | 6 | 6 | tierCap | TWARDY dla dosiewu; czytany przez topUp [D] (wynik E4: bez efektu, §7) |
| tierCap | newGameMapDefaults.ts:330 = 5 / 6 / 6 | 5 | 6 | 6 | Dużo: 8 → 6 (Q66=A) | jw. |
| feederMinLen | :351 | 4 | 5 | 5 | `max(3, gridTraceMinLen−1)` | [D] |
| hardMeanderLen (meander) | :352 | 8 (Std) | 8 | 8 | `round(8·areaScale)` w [3,8] | [D] |
| mouthTailLen (ogon ujścia) | :353 | 5 | 5 | 5 | `round(5·areaScale)` w [3,5] | [D] |
| minInlandFromSea | :354 | 2 | 2 | 2 | 1 gdy `min(w,h)<40` | TWARDY (bufor morski, gen-helpers.ts:5807) [D] |
| topUpPasses / feederPasses | :358–363 | Std 6 / 4 | jw. | jw. | `largeMap` (areaScale ≥ 1,35) → 2–4 | MIĘKKI (limit kosztu) [D] |
| worldDensity.rivers (pakiet kreatora) | worldGenerationPresetFromLabels (newGameMapDefaults.ts:231–241) | low | medium | high | — | — |

Odczyt poziomu w generatorze: `genOpts.worldDensity.rivers` (generator.ts:505) — tylko ta wartość zmienia parametry rzek.

### 3.2 Parametry drzewa (`generateRiverTree`)

| Parametr (kod) | Gdzie | Mało | Normalnie | Dużo | Rodzaj |
|---|---|---|---|---|---|
| riverTreeMinMass (próg pełnego drzewa) | riverGenSwitch.ts:122 `RIVER_TREE_FULL_MIN_MASS_DEFAULT = 57`; gen-helpers.ts:13021 | 57 | 57 | 57 | TWARDY: masy 5–56 bez drzewa |
| RIVER_TREE_LAND_PER_MAIN (1 główna na X pól) | gen-helpers.ts:12063 | 140 | 140 | 140 | MIĘKKI |
| treeTierFactor (mnożnik budżetu) | gen-helpers.ts:13013 | 0,6 | 1 | 3 | MIĘKKI, jedyne miejsce skalujące liczbę głównych |
| want (głównych na masę) | gen-helpers.ts:13033 `max(1, round(masa/140 × factor))` | §3.4 | — | — | MIĘKKI |
| maxAttempts (próby głównych) | gen-helpers.ts:13054 `want×6+10` | — | — | — | MIĘKKI (limit prób) |
| RIVER_TREE_TRIALS / BUILD_ATTEMPTS | gen-helpers.ts:12269, 12271 (12 / 6) | 12 | 12 | 12 | MIĘKKI |
| maxMediums (średnich na główną) | gen-helpers.ts:13011 | 5 | 6 | 10 | MIĘKKI |
| maxSmalls (małych na średnią) | gen-helpers.ts:13012 | 6 | 8 | 12 | MIĘKKI |
| MEDIUMS_PER_MAIN / SMALLS_PER_MEDIUM | gen-helpers.ts:12065–12066 (4 / 4) | 4 | 4 | 4 | TWARDY (proporcja 1:4:16, :12760) |
| RIVER_TREE_MAIN_SEP (odstęp główna–obca rzeka) | gen-helpers.ts:12071 | 1 pole | 1 | 1 | TWARDY |
| RIVER_TREE_MEDIUM_NET / SMALL_NET | gen-helpers.ts:12073–12074 = [12, 6] / [3, 2] | — | — | — | szukanie sieci (sąsiedztwo) średnich/małych [D] |
| RIVER_TREE_SHORT_STREAM_MAX_MASS / _MAX_LEN | gen-helpers.ts:12077, 12079 = 56 / 8 | — | — | — | TWARDY (krótki ciek ≤ 8 pól, masa ≤ 56 w filtrze) |
| Q47=B: krótkie cieki na masach ≥57 | riverGenSwitch.ts `isRiverCoastStreamsLarge` = TRUE | — | — | — | przełącznik [D] |
| riverTreeSearchTuningOverride | gen-helpers.ts:12293 (domyślnie `null`; ustawiany wyłącznie przez `gra/tools/river-tree-*.cjs`, nie w grze) | — | — | — | [D] tylko narzędzia |
| riverInteriorCoverTuning | gen-helpers.ts:12156 (domyślnie `{}`) | — | — | — | nadpisanie celu Q56 tylko w testach |

### 3.3 Ujścia, odległości, pokrycie

| Parametr (kod) | Gdzie | Wartość | Zależność | Rodzaj |
|---|---|---|---|---|
| Odległość morska kandydata ujścia | `collectCoastMouthCandidates(…, 2)`, gen-helpers.ts:13030 | ≥ 2 pola od morza | — | TWARDY [D] |
| Limit odstępu ujść wzdłuż wybrzeża `maxMouthGapForLandSize` | gen-helpers.ts:5800 | masa 5–20 → 2; 56+ → 7 (cap 5 dla Malenki) | **nie zależy od poziomu** (§7 C1) | TWARDY w drzewie (:13031) [D] |
| MOUTH_GAP_REF_LAND_SIZE / MAX_GAP | gen-helpers.ts:5792, 5763 = 57 / 7 | — | — | stałe |
| Bufor od morza ciała trasy | `riverPathRespectsSeaBuffer` gen-helpers.ts:5807; `RIVER_MIN_INLAND_FROM_SEA` = 2 (:5743); ogon `RIVER_MOUTH_TAIL_LEN` = 5 (:5757) | — | — | TWARDY [D] |
| Warunek odpływu kroku rzeki | `canRiverDrainStep` gen-helpers.ts:5826–5836: krok ma prowadzić do pola połączonego z oceanem albo ≥ 2 pól od morza; w fazie ogona ≤ 5 od otwartego oceanu | — | — | TWARDY [D] |
| Odstęp głównych w siatce | `MAIN_RIVER_MIN_PATH_SEP = 3` (:5760) | 3 | — | [G] |
| Maks. odległość pola lądu od rzeki | `riverProximityMaxDist` gen-helpers.ts:10315 = `max(5, ceil(cell/2))` | 5 | cell | MIĘKKI/TWARDY dla dosiewu [D] |
| Min. pól lądu w komórce siatki | `minLandHexesForRiverCell` (:10308) = `max(3, floor(0,2·cell))` | 3 | cell | [D] dosiew |
| Krótki ciek od średniej | `SHORT_RIVER_MAX_DIST_FROM_MEDIUM = 5` (:8737) | 5 | — | TWARDY [D] |
| Budżet A* od odległości morskiej | `riverTraceBudgetForSeaDist` (:10330) = `max(maxLen, minLen+24, ceil(seaDist·3)+minLen)` | — | — | TWARDY [D] |
| Źródła: odstęp (`minSourceSep`, `feederSourceSepMult` = 0,35) | gen-helpers.ts:8646–8672; newGameMapDefaults.ts:374 | — | — | MIĘKKI [D] |
| Źródła: rozszerzenie (`expandSourceRadius`) | newGameMapDefaults.ts:375 = `clamp(round(2·areaScale),1,5)` | 1–5 | rozmiar | MIĘKKI [D] |
| Szukanie wzniesień (`reliefSearchMin/Max`) | newGameMapDefaults.ts:370–371: min 2; max `clamp(round(14·areaScale),6,28)` | 6 (Malenki) – 28 | rozmiar | MIĘKKI [D] |

### 3.4 Progi wielkości lądu

| Próg | Gdzie | Wartość | Skutek |
|---|---|---|---|
| Lista mas do generatora | gen-helpers.ts:13278 (także :10019, :13561) | ≥ 5 pól | masy 1–4: zero rzek |
| Drzewo | :13021 | ≥ 57 | masy 5–56: bez drzewa |
| Krótkie cieki (filtr) | :12786 (`mass.length < 8`) | 8–56 (plus ≥57 przy Q47=B) | masy 5–7: bez cieków |
| Dosiew | :13561 | ≥ 5 | — |

Wartości `want` (§5, C2): dla mas 5–57 wynosi 1 na każdym poziomie (bo `round(masa/140 × f)` daje 1 przy f ≤ 3 i masie < 140). Różnica między poziomami pojawia się dopiero przy masie ≥ 100 (Dużo) i jest w praktyce nieistotna dla małych mas, bo drzewo ich nie obejmuje.

### 3.5 Wykluczenia terenu i skala czasu

- Pustynia, lodowiec, góry, jezioro — **NIE PRZEANALIZOWANO w tej rundzie** (jawnie, §H). Wiadomo tylko, że wejście rzeki na te pola jest ograniczone przez `canRiverDrainStep` (§3.3) i koszt A* (`stepCost`, ok. gen-helpers.ts:6762). Brak pomiaru wpływu każdego typu terenu.
- **Skala czasu i `largeMap`** (areaScale ≥ 1,35): zmniejsza przebiegi dosiewu (§3.1). **Poprawka do rundy 1:** `pangeaSingleMass` jest czytany w domyślnej ścieżce przez `topUpRiverGridCoverage` (§0, zarzut 4), nie tylko w gałęzi siatki.
- Przełączniki (riverGenSwitch.ts): `getRiverGenEnabled` (TRUE), `getRiverGenPhase` (domyślnie `main+medium`; log w konsoli: „riverGenPhase: main+medium”), `isRiverTreeMode` (TRUE), `isRiverCoastStreamsLarge` (TRUE), `riverTreeMinMass` (57).

### 3.6 Cel pokrycia wnętrza (Q56) — parametr zdefiniowany w kodzie, pominięty w rundzie 1

- Dotyczy mas od **57 pól** (`RIVER_INTERIOR_COVER_MIN_MASS`, gen-helpers.ts:12135), wołany przy dokładaniu krótkich cieków (gen-helpers.ts:12886, 12955).
- Cel: średnia odległość pola lądu od rzeki `avg = (0,5 + 0,85·e) × tierScale`, tierScale Mało 1,35 / Normalnie 1,1 / Dużo 1,0 (gen-helpers.ts:12093–12135).
- Luz `e` = max(luz po wielkości masy, luz po powierzchni mapy). Po masie: 0 do 930 pól, liniowo do 1 przy 1100. Po mapie: `sqrt(powierzchnia / 84×60) − 1`, narastające od masy 100 do 500 pól.
- Dopuszczalny odsetek pól > 5 od rzeki: 0 % (e=0) do 2 % (e=1).
- Wartości liczone przez realną funkcję: §5, sekcja D.

### 3.7 Parametry z plików danych i pozostałe

| Parametr | Gdzie | Stan |
|---|---|---|
| `rivers_density` (ui-params.json:216) | opcje Mało / Normalnie / Dużo, domyślnie Normalnie | UI; trafia do `worldDensity.rivers` [D] |
| `river_scale` (map-gen-params.json:25): mała 1,0 / średnia 1,35 / duża 1,7 / ogromna 2,1 / super 2,6 | czytane przez `mapGenRiverScale` (map-gen-params-loader.ts:113) → `RIVER_SCALE_BY_SIZE` (newGameMapDefaults.ts:259) → tylko `maxRiversForMapAndDensity` | [L] — generator go nie czyta |
| `mapGenMaxRiversBase`, `mapGenRiverScale`, `maxRivers` | newGameMapDefaults.ts:523 | [L] |
| `maxRiversForMapAndDensity` | newGameMapDefaults.ts:268 (@deprecated) | [L] |
| `scaleMaxRiversForLand` | newGameMapDefaults.ts:474 | [L] (zwraca wejście) |
| `riversQuotaForLandMass` | gen-helpers.ts:5418 | [L] (eksport bez wywołań w generator.ts) |
| Siatka N×N (`generateRivers` po return ok. l. 13285) | gen-helpers.ts:13285–13371 | [G], nieosiągalna domyślnie |
| Wykluczenia terenu | patrz §3.5 | NIE PRZEANALIZOWANO |

## 4. Ziarno i losowanie

- Jeden strumień na mapę: `mulberry32(seed || 42)` (generator.ts:170–172).
- Sortowanie z losowym rozstrzyganiem remisów (gen-helpers.ts:70–95) zużywa losowania ∝ liczba elementów.
- Liczba losowań w drzewie zależy od poziomu: `want`, `maxAttempts`, odrzucenia przy `raw.length < minLen`, `rand()·3` przy wyborze ujścia (gen-helpers.ts:13093), losowanie gałęzi (riverTreeAddBranches, ok. l. 12505–12535).
- **Potwierdzenie E5 (§7):** poziom rzek przesuwa strumień; efekt widać w terenBazowy, nakładce i wiosce, ale nie w masie lądu.
- Ziarno a odległości: odstęp źródeł i ujść jest liczony deterministycznie z mapy; losowość wchodzi przy wyborze kandydata (`rand()`), więc każda zmiana liczby kandydatów przesuwa wybór.

## 5. Wartości efektywne (realne funkcje, `pomiary/params-effective-v2.md`)

Sekcja B (Standardowy; pełna tabela w pliku): minLen 15/25/35; maxLen 45/75/90; gridTraceMinLen 5/6/6; reliefSearchMax 9; expandSourceRadius 1; feederSourceSepMult 0,35.

Sekcja C1 (maxMouthGap, bez poziomu): masa 5–20 → 2; 56–100 → 5 (Malenki) lub 7 (Mały, Std, Duży); 400–2000 → 5 lub 7.

Sekcja C2 (want, wzór z kodu, Standardowy minLen): masa 100: 1/1/2; masa 400: 2/3/9; masa 2000: 9/14/43 (Mało/Normalnie/Dużo).

Sekcja D (cel pokrycia Q56, avg w polach, Dużo / Normalnie / Mało):
- Malenki (3952 pól), masa 57–930: 0,50 / 0,55 / 0,68; masa ≥ 1100: 1,35 / 1,49 / 1,82; over5 0 % do 2 %.
- Mały (7992 pól): masa 400: 0,67 / 0,73 / 0,90; masa 930: 0,72 / 0,79 / 0,97.
- Standardowy (20160 pól): masa 400: 1,14 / 1,25 / 1,54; masa 930 i wyżej: 1,35 / 1,49 / 1,82 (over5 2 %).
- Duży (40320 pól): wartości pełne w pliku.

Uwaga: część C2 liczy `treeTierFactor` wzorem z kodu (gen-helpers.ts:13013), bo zmiennej lokalnej nie da się wywołać z zewnątrz.

## 6. (D) Liczby pomiarów

Metoda: `pomiary/harness/rv-measure2.cjs` (realne `generujSwiat`, bundle esbuild 0.28.2), ziarna 42 / 7 / 123, poziomy wg tabeli, bez zmian w kodzie gry. Pomiar na dbf0f9f8e. Liczby to średnia z 3 ziaren (na mapę). Źródło: `pomiary/baza-dbf0f9f8e-*.json`, zestawienie `pomiary/tabela-baza.md`.

| Mapa (Standardowy) | Mało | Normalnie | Dużo | Dużo vs Normalnie |
|---|---|---|---|---|
| kontynenty — rzek ogółem | 497,3 | 585,0 | 610,3 | +4,3 % |
| pangea — rzek ogółem | 427,3 | 488,0 | 555,7 | +13,9 % |
| wyspy — rzek ogółem | 654,7 | 836,3 | 971,7 | +16,2 % |
| wyspy — głównych | 7,0 | 3,7 | 0,7 | odwrotnie |
| pangea — głównych | 13,3 | 12,3 | 8,0 | odwrotnie |
| kontynenty — głównych | 10,3 | 7,3 | 6,7 | odwrotnie |
| wyspy — krótkich cieków | 477 | 742 | 954 | +29 % |

Mały (ziarna 42/7/123): kontynenty 310,7 / 322,7 / 338,3; pangea 223,3 / 200,7 / 256,0.

Ziemia Standardowy (ziarna 42/7/123; Mało nie zmierzono): Normalnie 166,3; Dużo 181,7.

Duży (tylko ziarno 42, Dużo): pangea 819; wyspy 1118.

Pokrycie mas (Standardowy, Dużo): masy 5–8 z rzeką 1 z 2 (kontynenty), 1 z 6 (wyspy); masy 9–56 z rzeką 14 z 14 (kontynenty), 20,3 z 20,3 (wyspy); masy ≥ 57 z rzeką 11,3 z 11,3 (kontynenty), 25,7 z 25,7 (wyspy).

Czasy generowania: NIE MIERZONO jako wynik (pięć procesów równolegle na 4 rdzeniach, obciążenie 4,5–6,6). Wartości `ms` w JSON są zawyżone i nie służą do porównań. Porównanie czasu wariantów: §9, cytat z FAKTY.

Zgodność z rundą 1: wszystkie liczby rundy 1 (kontynenty, pangea, wyspy, Mały, Ziemia) odtworzone na tych samych ziarnach. Różnica bazy 0d3b4cdf0 / 50b6e99dd / dbf0f9f8e nie zmienia liczby rzek dla ziaren 42/7/123 (tej różnicy nie zidentyfikowano; liczby są zgodne).

## 7. (E) Eksperymenty kontrolne E1–E5

Każdy eksperyment = kopia `gra/src` poza repo, jedna mutacja, reszta bez zmian. Mutacje zapisane w `harness/make-exp.sh`. Worktree gry nie był zmieniany (zero commitów w `gra/`). Wyniki: `pomiary/eksperymenty-E*.json`, zestawienie w §7 niżej.

| Eksperyment | Mutacja | Mapy i poziom | Wynik (średnia 3 ziaren) | Wniosek |
|---|---|---|---|---|
| E1 | `riverMinPathLengthForTier('high')`: 35 → 25 (newGameMapDefaults.ts:280) | Std, Dużo | kontynenty 610,3 → 619,7 (+1,5 %), głównych 6,7 → 9,0; pangea 555,7 → 624,7 (+12,4 %), głównych 8,0 → 12,0; wyspy 971,7 → 885,0 (−8,9 %), głównych 0,7 → 5,7, krótkich 954 → 737 | Potwierdzona hipoteza G1 w zakresie głównych (wyspy: 0,7 → 5,7). Suma rzek spada na wyspach, bo krótkie cieki zastępowane są głównymi (zmiana strumienia). Niepewność: ±15–25 % na ziarno. |
| E2a | próg drzewa `RIVER_TREE_FULL_MIN_MASS_DEFAULT`: 57 → 20 (riverGenSwitch.ts:122) | Std, Dużo i Normalnie | kontynenty Dużo 610,3 → 629,3 (+3,1 %), Norm. 585,0 → 600,3 (+2,6 %); wyspy Dużo 971,7 → 991,3 (+2,0 %), Norm. 836,3 → 860,7 (+2,9 %); pangea bez zmian (jedna masa) | Próg nie uruchamia mnożnika poziomu na masach 9–56. Przyrost ≤ 3 % w obu poziomach; różnica Dużo − Normalnie na wyspach 135 → 131 (bez wzrostu). **Hipoteza E2 odrzucona** (w tym zakresie). |
| E2b | próg 57 → 8 | Std, Dużo i Normalnie | kontynenty Dużo 610,3 → 615,3 (+0,8 %); wyspy Dużo 971,7 → 951,7 (−2,1 %), Norm. 836,3 → 819,3 (−2,0 %) | Brak wyraźnego efektu (szum). |
| E3 | filtr krótkich cieków: `mass.length < 8` → `< 5` (gen-helpers.ts:12786) | Std, Dużo i Normalnie | masy 5–8 z rzeką: wyspy 1 z 6 → 6 z 6; kontynenty 1 z 2 → 2 z 2; łącznie rzek wyspy +1,1 %, kontynenty +0,3 % | **Potwierdzone:** masy 5–8 dostają rzekę; koszt +0,3–1,1 % rzek. |
| E4 | `tierCap` dla Dużo: 6 → 12 (newGameMapDefaults.ts:330) | Std, Dużo | kontynenty 610,3 bez zmian; pangea 555,7 bez zmian; wyspy 971,7 bez zmian (także główne, średnie, krótkie) | **Brak efektu** na 9 mapach. Poprzednie „tierCap nie jest martwy” oznacza tylko, że parametr jest czytany; w zmierzonych mapach nie zmienia wyniku. |
| E5 | pomiar poziomu i strumienia (bez mutacji) | Mały pangea i kontynenty (ziarna 42/7/123), Std pangea (ziarna 42/7) | Maska lądu/morza: **IDENTYCZNA** na wszystkich poziomach (we wszystkich 9 seriach). terenBazowy / nakładka / wioska: **RÓŻNE** we wszystkich seriach. | **Potwierdzone:** poziom zmienia strumień losowań po etapie rzek (kształt lądu przed rzekami się nie zmienia). |

Szczegóły E5 (Mały pangea, liczba rzek Mało / Normalnie / Dużo): ziarno 42: 231 / 181 / 258; ziarno 7: 206 / 224 / 265; ziarno 123: 233 / 197 / 245. Mało > Normalnie w 2 z 3 ziaren, odwrotnie w 1 — szum ziarna jest większy niż różnica między poziomami; anomalia z rundy 1 (223 vs 201) jest szumem, a nie logiką poziomu. Mały kontynenty: Mały kontynenty (Mało / Normalnie / Dużo): ziarno 7 monotonicznie rośnie (317 / 356 / 370), ziarno 42 prawie płasko (345 / 344 / 378), ziarno 123 odwrotnie (270 / 268 / 267). Wniosek: szum ziarna przewyższa efekt poziomu także na małych kontynentach.

Diff mutacji (tekst, do odtworzenia z `harness/make-exp.sh`):
- E1: `-  if (tier === 'high') return 35;` → `+  if (tier === 'high') return 25;`
- E2a: `RIVER_TREE_FULL_MIN_MASS_DEFAULT = 57` → `= 20`; E2b: → `= 8`
- E3: `if (mass.length < 8) continue;` → `if (mass.length < 5) continue;` (gen-helpers.ts:12786)
- E4: `tier === 'high' ? 6 : 6` → `tier === 'high' ? 12 : 6` (w `tierCap`, newGameMapDefaults.ts:330)

## 8. Wnioski dodatkowe z kodu (zauważone, nie zmierzone)

- Krótkie cieki na masach ≥ 57 są generowane i ZOSTAJĄ w mapie: na mapie kontynenty Std, Dużo, ziarno 42 jest 270 krótkich cieków, których pierwszy heks leży na masie ≥ 57 (zestawienie `harness/rv-kind.cjs`). Zgodne z Q47=B.
- Masy 9–56 mają rzeki mimo progu drzewa 57. Pochodzą z dosiewu (topUp) i krótkich cieków, nie z drzewa. Dlatego mnożnik poziomu działa tu słabo, ale nie zerowo (kontynenty Std: 17,7 / 20,0 / 23,3 ścieżek na mapę dla Normalnie / Mało / Dużo — różnica nieliniowa, szum).

## 9. (F) Propozycje A/B/C z FAKTY.md — wartości przed → po, status

Źródło wariantów: `R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-DECISION-Q74/FAKTY.md` (sekcja „Warianty”). Turniej C-018 (TURNIEJ-C018-SEDZIA.md): rekomendacja B; SYNTEZA. Poniżej wartości z pomiarów i z kodu. **Decyzje o grze należą do właściciela.**

| Parametr | Mało | Normalnie | Dużo | Wariant | Skutek zmierzony / hipotetyczny | Status |
|---|---|---|---|---|---|---|
| krótkie cieki na masach 5–7 (E3) | brak → dozwolone | brak → dozwolone | brak → dozwolone | A, B | wyspy 1/6 → 6/6 masy z rzeką; +1 % rzek | **E** (E3) |
| minLen głównej, poziom Dużo (E1) | 15 → 15 | 25 → 25 | 35 → 25 | C | główne ×1,3–×8; suma rzek −9 % (wyspy) do +12 % (pangea) | **E** (E1) |
| próg drzewa 57 (E2a) | — | — | 57 → 20 | B | +2–3 % rzek, mnożnik poziomu nie zadziałał na 9–56 | **E**: nie daje B; tylko drobny efekt |
| tierCap, dosiew (E4) | 5 → 5 | 6 → 6 | 6 → 12 | — | brak efektu | **E**: bez efektu na zmierzonych mapach |
| treeTierFactor (Dużo 3 → 4) | 0,6 | 1 | 3 → 4 | C | nieliczone (wzór §5 C2: want Dużo 43 → 57 dla masy 2000) | H (czas nieznany) |
| maxMediums / maxSmalls | 5 / 6 | 6 / 8 | 10 / 12 → ×1,5 | C | nieliczone | H |
| maxMouthGap (masy 8–20, dziś 2) | 2 | 2 | 2 → 3 | A, B | nieliczone | H |
| cel pokrycia Q56 (wnętrza) | — | — | — | — | nieliczone; zmiana zmienia gęstość dokładanych cieków | H |

Warianty (skutek dla gracza, z FAKTY):
- **A — najmniejsza zmiana:** krótkie rzeki także na małych lądach (5–7), maxMouthGap min 3 dla małych mas. Za: tanie, bezpośrednio „każdy ląd”. Przeciw: krótkie rzeki mogą wyglądać „przyklejone” do brzegu; dotyczy testu odstępu od morza (już czerwony przed zmianą).
- **B — poziom działa na każdym lądzie:** mnożnik poziomu także na masach 9–56 (`riverTreeMinMass` obniżony) oraz wymóg długości dla Dużo na małych lądach. Za: zgodne z zasadą właściciela „każdy ląd”. Przeciw: E2a pokazuje, że sam próg nie wystarcza; wymagana zmiana logiki (nieopisana w FAKTY, nieprzetestowana). **Rekomendacja turnieju.**
- **C — najwięcej rzek:** Dużo jak Normalnie w minLen (25), wyższy mnożnik, więcej ujść i gałęzi. Za: największy wzrost liczby rzek. Przeciw: koszt czasu (nie zmierzony w tej rundzie), więcej krótkich sztucznych rzek.

Co wynika z danych dla pytania właściciela (Q74, decyzja o grze):
1. Poziom Dużo dziś daje więcej rzek tylko na dużych lądach i wyspach (kontynenty +4 %, pangea +14 %, wyspy +16 % względem Normalnie). Na małych lądach (5–56) różnica jest szumem (§8).
2. Dużo ma dziś najdłuższy wymóg długości głównej (35). E1 pokazuje, że obniżenie do 25 daje więcej głównych (zwykle ×1,3–×8), ale nie gwarantuje więcej rzek w sumie (wyspy spadają o 9 %).
3. Próg drzewa 57 nie jest jedyną przyczyną braku różnicy na małych lądach (E2a).
Czas generowania: NIE ZMIERZONO w tej rundzie. FAKTY podaje cytat (pangea Std Dużo: 54,9 s przy kandydacie vs 24,4 s przy wdrożonej wersji; pomiar niejednoznaczny). Każdy wariant zwiększa liczbę prób i gałęzi, więc czas rośnie — wielkość nieznana.

**Rekomendacja Operatora (inżynieryjna):** pytanie o grę jest gotowe w TURNIEJ-C018-SEDZIA.md (wariant B). Przed wdrożeniem B trzeba: (a) zmierzyć czas generowania na pangei i kontynentach Std dla E1+E2a+E3 razem; (b) wybrać logikę dla masów 9–56 (zmiana funkcji drzewa, nie tylko progu). Poprzednia rekomendacja „najpierw E1 i E2” jest spełniona, a jej wynik wymienia §7.

## 10. (G) Wnioski do naprawy (uszeregowane wg wpływu na zasadę właściciela „jak najwięcej rzek na każdym lądzie”)

1. **Małe lądy 5–8 pól mają rzekę tylko na ok. 1 z 6 (wyspy) i 1 z 2 (kontynenty).** Przyczyna: filtr krótkich cieków `mass.length < 8` (gen-helpers.ts:12786). Poprawka: `< 5` (E3). Koszt: +0,3–1,1 % rzek, czas nie zmierzony. Ryzyko: krótkie rzeki „przyklejone” do brzegu. Zmierzyć: czas i liczba masy z rzeką (E3 zrobione).
2. **Dużo ma najdłuższy wymóg głównej (35 pól) — sprzeczne z „Dużo = więcej”.** Przyczyna: `riverMinPathLengthForTier` (newGameMapDefaults.ts:278–282). Poprawka: 25 (E1). Efekt: główne ×1,3–×8, suma rzek −9 %…+12 %. Zmierzone (E1).
3. **Masy 9–56 nie reagują na poziom.** Przyczyna: próg drzewa 57 (riverGenSwitch.ts:122) plus dosiew i krótkie cieki, które nie czytają poziomu. Poprawka: samo obniżenie progu nie działa (E2a, +2–3 %). Potrzebna zmiana logiki (wariant B). Zmierzyć: liczba ścieżek na masę 9–56 per poziom (kontynenty Std, dziś Normalnie 17,7 / Mało 20,0 / Dużo 23,3; szum rzędu ±3).
4. **Filtr proporcji 1:4:16 usuwa całe główne rzeki** (gen-helpers.ts:12724–12766, wywołanie generator.ts:747–750). Skala nie była liczona w rundzie 1; w tej rundzie NIE ZMIERZONO (diagnostyka: licznik usuniętych ścieżek na mapę — do dodania bez zmiany gry).
5. **Limit ujść 2 dla mas 5–20** (gen-helpers.ts:5800): na małych lądach to jedna główna. Poprawka: minimum 3 (wariant A). Nie zmierzone.
6. **Wspólny strumień losowań** (generator.ts:172): poziom przesuwa całą mapę za rzekami (E5). Poprawka: osobne podstrumienie dla rzek — zmieni KAŻDĄ mapę i wymaga decyzji właściciela. Zmierzone (E5).
7. **tierCap bez efektu na zmierzonych mapach** (E4). Parametr do uporządkowania; zmiana nic nie zmienia.
8. **Martwy kod / legacy:** `RIVER_SCALE_BY_SIZE` i `mapGenRiverScale` (używane tylko przez `maxRiversForMapAndDensity`, @deprecated), `maxRiversForMapAndDensity`, `scaleMaxRiversForLand`, `riversQuotaForLandMass`, `mapGenMaxRiversBase`, `maxRivers`. Ryzyko dla gry: zero. Poprawka: osobny temat porządkowy.
9. **Cel pokrycia Q56 zależy od luzu** (§3.6): dla mas do 930 pól cel jest ciaśniejszy niż dla dużych. Nie zmierzony wpływ na liczbę rzek; zmienia się wraz z tierScale.
10. **Rozbieżność dokumentacji:** FAKTY.md pisze, że „dla lądów poniżej 57 mnożnik nie działa”; pomiar pokazuje, że masy 9–56 dostają rzeki (§8). Dokumentację poprawić po decyzji o grze.

## 11. Pytania do właściciela (ABC) — stan

Pytanie o grę (maksimum rzek na każdym lądzie, warianty A/B/C, „Inne”) jest już przygotowane w `R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-DECISION-Q74/TURNIEJ-C018-SEDZIA.md` (rekomendacja B). Ta runda nie dodaje nowego pytania. Szczegóły techniczne (progi, nazwy funkcji) nie idą do właściciela.

## 12. (H) NIE ZMIERZONO (jawnie)

1. Czas generowania wariantów (A/B/C) i czas E1–E4 jako miara kosztu — nie zmierzony czysto (5 procesów równolegle na 4 rdzeniach).
2. Mały Ziemia (Mało), Standardowa Ziemia (Mało), Duży pangea/wyspy dla ziaren 7/123 i poziomów Mało/Normalnie — nie zmierzone.
3. Mały wyspy (wszystkie poziomy) — nie zmierzone w tej rundzie (FAKTY podaje Mały wyspy dla poprzedniej bazy).
4. Ogromny, Superogromny — nie generowane.
5. Skala usuwania rzek przez `enforceRiverTreeParentRatio` (punkt 4 §10) — nie liczona.
6. Wykluczenia terenu (pustynia, lodowiec, góry, jezioro) i ich wpływ na trasę — nie przeanalizowane szczegółowo.
7. Warianty B i C — wpływ na liczbę rzek poza E1/E2a/E3/E4 nie zmierzony (wariant B wymaga zmiany logiki, nie tylko progu).
8. Efekt Q66 (tierCap 8 → 6) — po E4 wiadomo, że tierCap nie zmienia wyniku na 9 zmierzonych mapach; pełna weryfikacja Q66 nie zrobiona na innych ziarnach.
9. Gra przez UI / Worker (różnice Worker vs główny wątek, osobny temat WORKERDIFF).
10. Pełny zestaw parametrów Malenki dla masy 57–930 (ograniczony do tabel z kodu).

## 13. Kontrola uczciwości

- Liczby §3–§7 pochodzą z uruchomień na dbf0f9f8e (pliki w `pomiary/`); liczby wartości efektywnych z `params-effective-v2.md`.
- Linie kodu sprawdzone grepem/sed na dbf0f9f8e (nie przepisane z rundy 1). Poprawki numerów linii: enforceRiverTreeParentRatio 12724 (nie 12760 jako „ratio”), canRiverDrainStep 5826, topUp 13563 (buildRiverPerfCtx).
- Zmiany gry: zero commitów w `gra/`. Eksperymenty w kopiach poza repo (`/tmp` skryptowy katalog sesji), nie w worktree.
- Weryfikacja bramek: nie dotyczy (temat analityczny; bez zmian w grze).

RUNDY: 2/5
NASTĘPNY KROK: orkiestrator — Final Control (Sonnet) nad danymi z `pomiary/`; pytanie Q74 pozostaje w kolejce turnieju; wdrożenie czegokolwiek tylko po decyzji właściciela (wariant B wymaga zmiany logiki, §9).
DEPLOY/PUSH: NIE WYKONANO
