# R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-RULES-REANALYSIS-Q1 — raport Operatora (r2, po zarzutach Evaluatora)

STATUS: PASS-WITH-NOTES (analityka: zero zmian kodu gry; wynik = tabele, luki, warianty do pytania ABC)
DOMAIN: GAME (temat analityczny; decyzja o grze należy do właściciela)
TEMAT: R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-RULES-REANALYSIS-Q1
GOAL: ustalić, co w obecnych regułach rzek przeszkadza zasadzie „na każdym poziomie (Mało / Normalnie / Dużo) rzek jest jak najwięcej i na każdym lądzie, niezależnie od wielkości”. Wynik ma pozwolić orkiestratorowi zredagować pytanie ABC.
BAZA: kod `gra/` = 0d3b4cdf0 (kandydat FALI 966; w HEAD worktree `e08f1d5e4` gra/ jest identyczne: `git diff --stat 0d3b4cdf0 e08f1d5e4 -- gra tools` puste). Porównanie: main 64c151a51.
RUNDA: 2/5 (obrona po zarzutach Evaluatora c9542342).

---

## 0. Co zmieniono względem r1 (odpowiedź na zarzuty — pełna lista w `30-obrona-claude.md`)

- Dodany raport (ten plik) i tabele (a)–(e) z numerami linii.
- `summary.md` wygenerowany i zacommitowany (`summarize.cjs`); dodatkowo `summary-compare.md` (kandydat vs main), `summary-by-seed.md` (rozbicie na ziarno).
- Skrypt pomiarowy `rivers-measure.cjs`: ścieżka roboczej kopii nie jest już na sztywno (`git rev-parse --show-toplevel`), JSON zawiera `git` (SHA HEAD), `graTree`, `load` (nproc, loadavg przed/po). Przypisanie ścieżki rzeki do masy: pierwszy heks lądu wzdłuż ścieżki (wcześniej tylko `p[0]`); w r1 `p[0]` dawało 38 „sierot” na mapie Mały wyspy 42 Dużo (patrz §5.3).
- Pomiary powtórzone: kandydat 78 map, main 78 map (zob. §3). Ziemia dodana; Duży tylko ziarno 42 (zob. §7 NIE ZMIERZONO).
- Macierz i ponowienia: `run-matrix.sh`, `retry-main-standard.sh`, `run-main-duzy.sh` (w r1 36 map main padło przez usunięte dowiązanie node_modules; ponowiono z esbuild 0.28.2 = wersja z `gra/package-lock.json`).

## 1. Jak mierzymy (metoda)

- Generator bundlowany esbuildem (jak `gra/tools/seed-world-node.cjs`), wywołanie `generujSwiat(seed, rozmiar, typ, opts)` z ustawieniem `worldDensity.rivers` = poziom (`worldGenerationPresetFromLabels`), `landFraction 0.30`, `difficulty hard`, `civTypesCount 14`, `cityStatesCount 2` (jak w r1).
- Ścieżki rzek: `map.riverPaths` (wszystkie rodzaje: main / medium / tributary; kind `short` nie generowany — patrz R05).
- Masa lądu = spójny komponent heksów lądu (woda = `morze`, `plytkie_morze` wykluczone), sąsiedztwo 6 kierunków.
- Rzeka „należy” do masy przez pierwszy heks lądu ścieżki; `orphanPaths` = ścieżka bez żadnego heksu lądu (w r2: 0 we wszystkich 156 plikach).
- Pliki `out/` i `out-main/` (w r1 `out-main/` zawierało 4 mapy) są teraz kompletne i wygenerowane jednym skryptem w wersji r2.
- „Pokrycie ≤1 / ≤2” = odsetek heksów masy w odległości ≤1 / ≤2 (BFS po wszystkich heksach mapy) od heksu rzeki.
- Macierz: rozmiary Mały, Standardowy (wszystkie: 4 typy × 3 poziomy × ziarna 42/7/123 = 72 mapy na stronę) + Duży (kontynenty, ziemia × 3 poziomy, ziarno 42 = 6 map na stronę). Razem 156 pomiarów (78 K + 78 M). Wszystkie 156 zakończone bez błędu (36 map main Standardowy i 6 main Duży w pierwszej próbie padły przez brak esbuild po sprzątaniu cudzego worktree; ponowione z tym samym kodem, `retry-main-standard.sh` i `run-main-duzy.sh`).
- Obciążenie maszyny: 4 rdzenie współdzielone z innymi sesjami. Kandydat mierzony przy loadavg ~1,4–2,5, main przy ~1,0–1,2 (w większości). **Czas generowania NIE jest porównywalny** (patrz §5.2).
- Determinizm: ten sam kandydat, ta sama mapa (Mały wyspy 42 Dużo) dwa uruchomienia → 472 ścieżki / 53 masy oba razy (`det-a`, `det-b` w scratchpad; wynik identyczny z plikiem w `out/`).

---

## 2. (a) Spis reguł wpływających na rzeki — plik:linia, wartość, skutek

Oznaczenia: **[D]** = reguła na aktywnej ścieżce domyślnej (tryb drzewa, faza `main+medium`); **[G]** = kod siatki N×N (nieosiągalny przy domyślnym `isRiverTreeMode()`); **[L]** = legacy / nieużywany.
Ścieżka domyślna: `generator.ts:509 generateRivers` → `gen-helpers.ts:13252 if (isRiverTreeMode()) return generateRiverTree(...)` (czyli wszystko poniżej `13252` dla grafu siatki jest [G]) → potem `generator.ts:524-550` riversFill (`pruneRiversNotReachingRealSea`, `pruneOrphanRiverPaths`, `topUpRiverGridCoverage`).

| # | Reguła | Plik:linia | Wartość (Mało / Normalnie / Dużo) | Skutek w grze | Ścieżka |
|---|---|---|---|---|---|
| R01 | Suwak „Rzeki” (opcje i opisy UI) | `gra/data/ui-params.json:216-226` | Mało „Krótsze sieci rzeczne” / Normalnie „Standardowa liczba rzek” / Dużo „Więcej rzek na lądzie” | Obietnica UI: Dużo = więcej rzek | — |
| R02 | Mapowanie etykiety → tier | `newGameMapDefaults.ts:201` (`densityTierFromLabel`), `:238` | low / medium / high | `Dużo` → `high` (błąd `ż→z` naprawiony FALĄ 963) | D |
| R03 | Domyślny tier | `newGameMapDefaults.ts:225` | medium | brak wyboru = Normalnie | D |
| R04 | Tryb drzewa włączony domyślnie | `riverGenSwitch.ts:96-98` (`isRiverTreeMode` → `true`) | tryb drzewa | główne + średnie + małe gałęzie (1:4:16) | D |
| R05 | Faza rzek domyślna `main+medium` | `riverGenSwitch.ts:73` | bez rodzaju `short` | krótkie samodzielne cieki nie są generowane domyślnie (RIVSHORT #168) | D |
| R06 | Minimalna liczba hexów masy do generatora | `gen-helpers.ts:13245` `.filter(m.length >= 5)` (także 9990, 13528) | ≥5 | masy 1–4 hexów: zero rzek | D |
| R07 | Próg „pełnego drzewa” masy | `riverGenSwitch.ts:122` `RIVER_TREE_FULL_MIN_MASS_DEFAULT = 57`; `gen-helpers.ts:12992` `if (mass.length < riverTreeMinMass()) continue;` | masy <57 pomijane przez pętlę drzewa | **dla tier-u nie ma efektu na masach <57** (budżet drzewa i mnożnik tieru nie są czytane) | D |
| R08 | Budżet głównych rzek na masę | `gen-helpers.ts:12034` `RIVER_TREE_LAND_PER_MAIN = 140`; `:13004` `want = max(1, round(mass/140 × treeTierFactor))` | 1 główna na 140 hexów | masa 400 hexów: want 3 (Normalnie) / 9 (Dużo) | D |
| R09 | Mnożnik tieru dla budżetu drzewa | `gen-helpers.ts:12984` `treeTierFactor` | 0,6 / 1 / 3 | jedyne miejsce, gdzie tier skaluje liczbę głównych | D |
| R10 | Limity gałęzi na rodzica | `gen-helpers.ts:12982-12983` `maxMediums` 5/6/10, `maxSmalls` 6/8/12 | 5–10 średnich, 6–12 małych | sufit na gałęzie | D |
| R11 | Stała 1:4:16 | `gen-helpers.ts:12036-12037` `MEDIUMS_PER_MAIN = 4`, `SMALLS_PER_MEDIUM = 4` | stała | proporcja drzewa, nie zależy od tieru | D |
| R12 | Długość gałęzi | `gen-helpers.ts:12044-12045` `MEDIUM_NET [12,6]`, `SMALL_NET [3,2]` | stała | nie zależy od tieru | D |
| R13 | Limit długości ujścia (krótki ciek) | `gen-helpers.ts:12048` `SHORT_STREAM_MAX_MASS = 56`, `:12050` `SHORT_STREAM_MAX_LEN = 8` | masy 8–56 hexów | samodzielny ciek ≤8 hexów | D |
| R14 | Wyjątek Q47=B: cieki także na masach ≥57 | `riverGenSwitch.ts:112-114` (`isRiverCoastStreamsLarge` → `true`); `gen-helpers.ts:8818, 9764` | włączony | cieki ≥8 hexów także na dużych masach | D |
| R15 | Główna wymaga ujścia do morza | `gen-helpers.ts:13001` `if (mouths.length === 0) continue;` (`collectCoastMouthCandidates(…, seaDist, 2)`) | ≥1 kandydat ujścia (morska odległość ≥2) | **masa bez kandydata ujścia = zero rzek** | D |
| R16 | Limit odstępu ujść wzdłuż wybrzeża | `gen-helpers.ts:5795-5799` `maxMouthGapForLandSize` = `round(7·size/57)`, min 2, górna 7; `:5780-5785` cap 5 dla „mała” (`mainRiverCoastMouthMaxGapForDims`); użycie `:13003` | dla masy 8 hexów: limit 2; 57+: 7 | krótkie masy dostają mało ujść | D |
| R17 | Odległość od morza przy ujściu | `newGameMapDefaults.ts:354` `minInlandFromSea = minDim >= 40 ? 2 : 1` | 2 lub 1 | wpływa na kandydatów ujścia | D |
| R18 | Długość głównej: minimum | `newGameMapDefaults.ts:277-282` `riverMinPathLengthForTier` 15 / 25 / 35; `:338-341` `minLen = min(clamp(round(tierMin·max(0.65,areaScale)),6,tierMin), floor(minDim·0.35))`; użycie `gen-helpers.ts:13075, 13080` | tierMin 15 / 25 / 35, ograniczone przez `0,35·min(w,h)` (na mniejszych mapach niżej) | **Dużo wymaga dłuższych głównych** → mniej kandydatów (Dużo ≠ „więcej” na tym etapie; wnioskowane z kodu, bez mutacji) | D |
| R19 | Limit prób kandydatów głównej | `gen-helpers.ts:13025` `maxAttempts = want·6 + 10` | — | przy odrzuceniu kandydatów masa kończy z mniejszą liczbą głównych | D |
| R20 | Próg akceptacji długości ścieżki (tree) | `gen-helpers.ts:13075-13080` (`raw.length < minLen` → odrzut; `main.length < minLen`) | = R18 | jw. | D |
| R21 | Odstęp głównych od innych rzek | `gen-helpers.ts:12042` `RIVER_TREE_MAIN_SEP = 1` | 1 heks | gęstość głównych | D |
| R22 | Odstęp głównych w ścieżce siatki | `gen-helpers.ts:5755` `MAIN_RIVER_MIN_PATH_SEP = 3` (`pushMain`, grid) | 3 | tylko grid | G |
| R23 | Usuwanie krótkich cieków oddalonych od rzeki średniej | `gen-helpers.ts:9169` (warunek `nearestRiverHexDistance > SHORT_RIVER_MAX_DIST_FROM_MEDIUM`); stała `:8721` = 5 | cieki >5 heksów od średniej są odrzucane | mniej rzek przy fill | D (riversFill) |
| R24 | Usuwanie ścieżek bez ujścia / sierot | `gen-helpers.ts:8951` `pruneRiversNotReachingRealSea`, `:8864` `pruneOrphanRiverPaths`; wywołania `generator.ts:532-542` | — | redukuje liczbę rzek po generacji | D |
| R25 | Uzupełnianie pokrycia siatką (fill) | `gen-helpers.ts:13487` `topUpRiverGridCoverage`; wywołanie `generator.ts:539`; `minLandHexesForRiverCell` `:10279` (`max(3, floor(0.2·cell))`); `riverProximityMaxDist` `:10287` (`max(5, ceil(cell/2))`) | próg bliskości 5 heksów (dla cell 5) | **jedyny mechanizm dokładający rzeki na masach <57** (wnioskowane z pomiarów, §5.1) | D |
| R26 | Siatka N×N (cell) | `newGameMapDefaults.ts:284-289` `riverGridCellSizeForTier`: low 10 / med 5 / high 5; `:333` `mainCell` | 10 / 5 / 5 | Dużo i Normalnie mają tę samą siatkę (5); tylko Mało jest rzadsza | D (fill) |
| R27 | Tier-cap ścieżki siatki | `newGameMapDefaults.ts:330` `tierCap` = low 5 / high 6 / medium 6 (Q66=A: 8→6) | — | czyta go tylko gałąź siatki `gridTraceMinLen`/`feederMinLen` [G]; **w ścieżce drzewa nie czytany** (sprawdzone grep: `generateRiverTree` używa `riverParams.minLen/maxLen/hardMeanderLen/mouthTailLen`) | G |
| R28 | Parametry skalowane z rozmiarem: `areaScale`, `largeMap` | `newGameMapDefaults.ts:357-365` (`largeMap = areaScale >= 1.35`); `RIVER_REF_AREA` `:291-296` (168×120) | duże mapy → mniej przebiegów `feederPasses`/`topUpPasses` | ograniczenia czasu na dużych mapach | D (fill) |
| R29 | Perf: „largeMapPerf” wyłącza siatkę pełną | `gen-helpers.ts:10394-10399` `effectiveTopUpPasses` (2–6), `:10402-10409` `effectiveFeederPasses` (2–3); grid `:11763-11766`, `:11725` `if (!riverPerf.largeMapPerf)` [G] | — | na dużych mapach mniej przebiegów uzupełniania | D (fill) / G |
| R30 | Budżet A* na ścieżkę | `gen-helpers.ts:10297-10307` `riverTraceBudgetForSeaDist` | `raw = max(maxLen, minLen+24, ceil(seaDist·3)+minLen)` | limit długości trasowania | D |
| R31 | Bufor morski trasy (1 heks) | `gen-helpers.ts:5802` `riverPathRespectsSeaBuffer` | — | odrzuca trasy zbyt blisko morza | D |
| R32 | Pangea: bootstrap od oceanu, stride 2/3, bez limitu liczby | `gen-helpers.ts:11718-11722` (`if (riverPerf.pangeaSingleMass)`, w `generatePhase1MainRivers` :11701) | stride 2 gdy areaScale ≥3, inaczej 3 | ścieżka pangea siatki | G (martwe przy drzewie) |
| R33 | Pozostałości legacy | `newGameMapDefaults.ts:268-276` `maxRiversForMapAndDensity` (@deprecated), `:474-482` `scaleMaxRiversForLand` (zwraca wejście), `gen-helpers.ts:5413-5420` `riversQuotaForLandMass` (nieużywany), `data/map-gen-params-loader.ts:106-119` (`mapGenMaxRiversBase`, `mapGenRiverScale`) → tylko `resolveWorldGenNumbers.maxRivers` (`newGameMapDefaults.ts:523`) | — | **brak efektu na mapę** (bez wywołań przez generator) | L |
| R34 | Dekoracje / krótkie cieki Q47=B (tylko faza `all`) | `gen-helpers.ts:12722, 12757` (`isLargeMass > 56`), `riverGenSwitch.ts:53-73` | faza `all` | pełny tor: +7–55 rzek (RIVSHORT #168) | D (tylko `?riverGenPhase=all`) |

Uwaga do R03/R07/R09: decyzja Q65/Q66 (WORLDDENSITY r2, RIVQ55C) zmieniła m.in. `tierCap` (R27), który w domyślnej ścieżce nie jest czytany — jego wpływ na gameplay wymaga osobnego pomiaru (NIE ZMIERZONO, §7).

---

## 3. (b) Tabele pomiarów (pełne w plikach)

- `pomiary/summary.md` — kandydat, średnie po ziarnach (Tabela A, B, C).
- `pomiary/summary-compare.md` — kandydat vs main, per rozmiar × typ × poziom (Tabela D), surowe mapy (Tabela E: 150 wierszy z ziarnem, masami, pustymi masami, czasem, obciążeniem i SHA).
- `pomiary/summary-by-seed.md` — klasa masy × poziom × typ × rozmiar × **ziarno** (wymóg kryterium (b)).
- `pomiary/out/*.json` (kandydat, 78 plików), `pomiary/out-main/*.json` (main, 78 plików).

### 3.1 Najważniejsze liczby (kandydat, średnia po ziarnach 42/7/123; „ścieżki” = wszystkie rodzaje rzek na mapie)

| rozmiar · typ | Mało | Normalnie | Dużo | Dużo vs Normalnie | Masy / masy BEZ rzeki (K) |
|---|---|---|---|---|---|
| Mały · kontynenty | 310,7 | 322,7 | 338,3 | +5% | 15,3 / 1,3 |
| Mały · pangea | 223,3 | 200,7 | 256,0 | +28% (ale Mało > Normalnie — niemonotonia) | 1 / 0 |
| Mały · wyspy | 337,7 | 404,0 | 436,7 | +8% | 63,0 / 17,3 |
| Mały · ziemia | 99,0 | 121,7 | 135,0 | +11% | 10,0 / 4,0 |
| Standardowy · kontynenty | 497,3 | 585,0 | 610,3 | +4% | 27,7 / 1,3 |
| Standardowy · pangea | 427,3 | 488,0 | 555,7 | +14% | 1 / 0 |
| Standardowy · wyspy | 654,7 | 836,3 | 971,7 | +16% | 57,3 / 10,3 |
| Standardowy · ziemia | 134,7 | 166,3 | 181,7 | +9% | 17,0 / 8,0 |
| Duży · kontynenty (ziarno 42) | 843 | 1031 | 1126 | +9% | 37 / 2 |
| Duży · ziemia (ziarno 42) | 337 | 376 | 474 | +26% | 26 / 14 |

Masy ≤8 hexów (klasa „maleńka”): z 483 takich mas w kandydacie **429 (89%) nie ma żadnej rzeki**; z 1437 mas >8 hexów **0** nie ma rzeki. Main: 362 z 432 (84%) małych bez rzeki, oraz 99 z 1299 (7,6%) dużych bez rzeki.

### 3.2 Liczby na poziomie klasy masy (kandydat, średnia po 3 ziarnach — z summary.md, Tabela B)

| rozmiar · typ | klasa | Mało: rzek/masę | Normalnie | Dużo | Dużo vs Normalnie |
|---|---|---|---|---|---|
| Mały · kontynenty | mała 9–79 | 2,82 | 3,00 | 3,05 | +2% |
| Mały · kontynenty | średnia 80–399 | 41,17 | 43,50 | 43,25 | −1% |
| Mały · kontynenty | duża 400–1999 | 74,40 | 75,20 | 85,00 | +13% |
| Mały · wyspy | średnia 80–399 | 19,17 | 23,63 | 25,85 | +9% |
| Standardowy · kontynenty | średnia 80–399 | 23,06 | 30,53 | (w summary.md) | — |
| Standardowy · kontynenty | duża 400–1999 | 51,45 | 63,64 | (w summary.md) | — |

Pokrycie ≤1 (odsetek pól masy w odległości ≤1 od rzeki) dla klasy „mała 9–79” na Mały kontynenty: 0,68–0,69 (wszystkie poziomy); „średnia 80–399”: 0,82–0,85; „duża 400–1999”: 0,73–0,79 (Dużo). Dla kontynentu ≥2000 (pangea Mały): 0,70–0,81.

### 3.3 Main (64c151a51) — poziom suwaka praktycznie nie działa

Średnie po 3 ziarnach, liczba ścieżek rzek: Mały kontynenty 111,0 / 111,0 / 109,7; Standardowy kontynenty 235,3 / 234,7 / 228,7; Standardowy wyspy 297,0 / 302,0 / 298,0; Standardowy pangea 50,3 / 59,3 / 53,0. **Na main Dużo nie daje więcej rzek niż Mało ani Normalnie** (różnice w granicach szumu ziaren). Kandydat (tryb drzewa) daje monotonny wzrost dla większości typów (§3.1), z wyjątkiem Mały pangea (§5.4).

---

## 4. Wnioski (najważniejsze)

1. **Liczba rzek na masach ≥9 hexów jest już „prawie maksymalna” dla danego poziomu**: kandydat ma 0 mas >8 bez rzeki (main: 99). Na tych masach Dużo różni się od Normalnie o 0–16% (Dużo nie jest „dwa razy więcej”).
2. **Najmocniej rozjechane jest to, co zasada właściciela nazywa „na każdym lądzie, niezależnie od wielkości”**: masy ≤8 hexów nie dostają rzek w 89% przypadków i **poziom suwaka nie zmienia tego wcale** (Mały wyspy, maleńkie: 0,15 rzek/masę na każdym poziomie; §5.1).
3. **Dużo na dużych masach jest ograniczone wymaganiem długości głównej (R18: tierMin 35, wnioskowane z kodu) i ujść (R16/R15)**, a nie liczbą budżetu (R08/R09 — mnożnik 3 działa, ale kandydatów ujścia brakuje). Mnożnik tieru nie działa na masach <57 (R07, potwierdzone danymi: klasa 9–79 Dużo ≈ Normalnie).
4. **Mały pangea**: Mało (223) > Normalnie (201) w średniej — niemonotonia; na poszczególnych ziarnach Mało 231/206/233 wobec Normalnie 181/… (§5.4).

---

## 5. (c) Luki, przyczyny, dowody

### 5.1 Masy ≤8 hexów bez rzek (największa luka)
- Dane: kandydat 429/483 bez rzeki (89%); Dużo na Mały wyspy: maleńkie 0,15 rzek/masę przy 86,7% bez rzeki na każdym poziomie (`summary.md` Tabela B).
- Przyczyny (kod): R06 wpuszcza masy ≥5 hexów; R07 pomija masy <57 w pętli drzewa; R13/R14 cieki samodzielne dotyczą mas ≥8; R15 wymaga ujścia (morska odległość ≥2), a R16 daje limit ujść 2 dla masy ~8 hexów; R25 (fill) wymaga `minLandHexesForRiverCell` = 3 i bliskości ≤5. Razem: masy 5–8 hexów zwykle nie mają ani kandydata ujścia, ani ścieżki fill.
- Status dowodu: **przyczyna wnioskowana z kodu, nie zmierzona mutacją** (NIE ZMIERZONO: test z wyłączonym R07/R15 na tej masie). Zgodność z danymi: dla Duży ziemia liczba mas ≤8 = 14 i liczba mas bez rzeki = 14 (wszystkie małe bez rzeki, żadna duża).

### 5.2 Dużo nie daje rzek na masach <57 (tier nie działa)
- Kod: tier wchodzi tylko przez `treeTierFactor` (R09) i `maxMediums/maxSmalls` (R10), a te są w pętli drzewa, która pomija masy <57 (R07, `gen-helpers.ts:12992`). Dlatego na masach 9–79 Dużo = Normalnie w granicach ±2% (§3.2).
- Dowód zgodny z danymi: klasa „mała 9–79” Mały kontynenty: 2,82 / 3,00 / 3,05 rzek/masę.

### 5.3 Ścieżki sieroty i metoda przypisania (r1 → r2)
- W r1 przypisanie po `p[0]`: Mały wyspy 42 Dużo: **38 ścieżek sierot, 20 mas bez rzeki**. W r2 (przypisanie po pierwszym heksie lądu): **0 sierot, 11 mas bez rzeki** — przy tych samych 472 ścieżkach (dane v1 w commicie e08f1d5e4, `out/Ma-y_wyspy_42_Du-o.json`). Czyli zarzut 4 („20 bez rzeki”) był w dużej części artefaktem metody. Gap ≤8 pozostaje (§5.1).
- Standardowy pangea 42 Dużo: 516 ścieżek w obu wersjach (zgodne z zarzutem 4).

### 5.4 Mały pangea: niemonotonia Mało > Normalnie
- Średnia 223,3 (Mało) vs 200,7 (Normalnie); na ziarnach: Mało 231/206/233, Normalnie 181/… (ziarno 7/123 w `summary-by-seed.md`).
- Przyczyna nie zbadana (NIE ZMIERZONO). Hipoteza: tryb drzewa używa jednego strumienia `rand()` przez całą mapę, więc zmiana `minLen` (R18) przesuwa późniejsze losowania. Do potwierdzenia testem seed-stabilności.

### 5.5 Pangea Standardowy: Dużo ma +14% ścieżek, ale największy koszt czasu
- Liczby: 555,7 ścieżek (Dużo) vs 488,0 (Normalnie) vs 427,3 (Mało); czas 66 s / 58 s / 51 s przy load ~2,1–2,2.

---

## 6. Koszt czasu generowania (orientacyjnie — NIE porównywalne rzetelnie)

- Standardowy pangea 42 Dużo: kandydat 54,9 s (load 2,28 przed) i 516 ścieżek; main 24,4 s (load 1,17), 63 ścieżek. Zarzut 4 podawał 52,1 s / 23,9 s — zgodne co do rzędu.
- Ale Standardowy kontynenty Dużo: kandydat 80,2 s (load ~2,2) vs main 143,5 s (load ~1,1): kandydat **nie** jest wolniejszy. Czas silnie zależy od typu mapy i od obciążenia maszyny (inne sesje). **Wniosek ostrożny:** kandydat jest 2–3× wolniejszy tylko dla pangei; dla kontynentów i wysp nie widać różnicy ponad szum obciążenia. Rzetelne pomiary czasu wymagają sekwencji przy loadavg < 1 — NIE ZMIERZONO.
- Przy „więcej rzek” (wariant B/C w §8) należy spodziewać się wzrostu czasu proporcjonalnego do liczby prób (`maxAttempts`, R19) i fill (R25); ilościowo nie zmierzono.

---

## 7. (e) NIE ZMIERZONO (jawnie)

1. **Duży pangea** — nie zmierzono (brak ziarna 7/123, brak czasu sensownego dla wszystkich poziomów).
2. **Duży kontynenty i ziemia**: tylko ziarno 42 (brak 7 i 123). Duży wyspy — nie zmierzono.
3. **Super / Ogromny** — nie zmierzono.
4. **Ścieżka `?riverGenPhase=all`** (krótkie rzeki, RIVSHORT #168) — nie zmierzono; domyślnie wyłączona (R05).
5. **Wpływ `tierCap` (R27 / Q66) na grę** — nie zmierzono; w ścieżce drzewa parametr nie jest czytany (grep), więc decyzja Q66=A może nie mieć efektu w grze. Do weryfikacji testem.
6. **Obciążenie kontrolowane** — pomiary czasu prowadzone przy loadavg 1–2,5 (inne sesje na tej samej maszynie); brak sekwencji na pustej maszynie.
7. **Mechanizm Mały pangea (§5.4)** — hipoteza, nie zmierzona.
8. **Mutacja kontrolna przyczyn (§5.1)** — nie wykonana (zakaz `git checkout`; kopia pliku z wyłączonym R07/R15 nie była przygotowana w tej rundzie).
9. **Gra przez UI / worker** — generacja w wątku bez workera i bez sceny; różnice Worker vs main (WORKERDIFF #312) nie badane.
10. **Ziarna 7/123 dla Ziemi i Duży**: Ziemia Mały/Standard 3 ziarna — zrobione; Duży tylko 42.

---

## 8. (d) Warianty zasady „maksimum rzek dla poziomu na każdym lądzie” (bez implementacji)

Każdy wariant: co zobaczy gracz; reguły do zmiany (plik:linia); koszt; wpływ na czas; testy. Część decyzji jest **o grze** (do właściciela), część **inżynierska** (orkiestrator).

**Wariant A — „Dużo = więcej rzek także na małych masach” (najmniejsza zmiana).**
- Gracz: na małych lądach (5–56 hexów) pojawiają się rzeki przy Dużo; obecnie rzek tam praktycznie nie ma na żadnym poziomie.
- Reguły: R07 (`gen-helpers.ts:12992`) — obniżyć próg <57 dla masy z dopuszczalnym ujściem lub wyłączyć skip dla tieru ≥ Normalnie; R15 (`:13001`) — dopuścić ujście o morskiej odległości 1 (`collectCoastMouthCandidates(…, 1)`) dla mas ≤8; R16 (`:5795-5799`) — dla mas ≤8 limit ujść min 3 (zamiast 2).
- Za: najtańsze; bezpośrednio adresuje „każdy ląd”; tylko zmiana progów. Przeciw: może dać rzeki o krótkim biegu wyglądające „przyklejone” do brzegu; wymaga testu odległości od morza (R31); ryzyko naruszenia reguł bufora (test `river-sea-buffer` już czerwony, #167).
- Praca: mała (kilka progów + testy). Czas: wzrost liczby prób (R19), szacunek +10–20%, NIE ZMIERZONO.
- Testy: `river-grid-coverage`, `river-mouth-gap-enforce`, `river-sea-buffer` (czerwony w bazie), nowe testy pokrycia mas ≤8.

**Wariant B — „Tier działa też na małych masach: budżet 1 główna + 1 gałąź na każde 8 hexów przy Dużo” (średni).**
- Gracz: na małych masach Dużo ma 1–2 rzeki więcej niż Normalnie; poziomy są wyraźnie różne także na małych lądach.
- Reguły: R07 — osobna gałąź dla mas 5–56 z budżetem `want_small = round(mass/8 × treeTierFactor)`; R09/R10 — rozszerzyć mnożnik tieru na małe masy; R18 — dla Dużo obniżyć minLen dla mas <57 do wartości Normalnie (25 → 15 hexów).
- Za: zasada „Dużo = więcej” działa na każdym lądzie; dane (§3.2) pokazują, że dziś poziomy na małych masach są równe. Przeciw: więcej kodu w pętli drzewa; ryzyko naruszenia 1:4:16 (R11) na małych masach (tylko gałęzie bez głównej).
- Praca: średnia (nowa ścieżka budżetu + testy proporcji). Czas: wzrost, NIE ZMIERZONO.
- Testy: `river-tree-ratio-1-4-16`, `river-tier-monotone` (do ustalenia), testy pokrycia mas 5–56.

**Wariant C — „Dużo = jak najwięcej: zniesienie minLen dla Dużo i wyższy limit ujść” (największa zmiana, najwięcej rzek).**
- Gracz: najwięcej rzek na każdym poziomie i na każdym lądzie; Dużo wyraźnie bardziej „rzeczne” także na pangei i kontynentach.
- Reguły: R18 — dla Dużo `riverMinPathLengthForTier` = 25 (jak Normalnie) zamiast 35; R16 — `MOUTH_GAP_REF_LAND_SIZE` 57 → 40 (limit 7 od mniejszej masy); R10 — maxMediums/Smalls dla Dużo ×1,5; R09 — treeTierFactor Dużo 3 → 4.
- Za: największy wzrost gęstości dla Dużo; spójne z zasadą właściciela. Przeciw: koszt czasu (pangea już 2–3×); więcej krótkich rzek wyglądających sztucznie; ryzyko regresji testów (`river-tree-*`, czerwone testy proporcji).
- Praca: duża (kilka reguł + kalibracja + testy). Czas: najwyższy; wymaga pomiaru na pustej maszynie (NIE ZMIERZONO).
- Testy: `river-tree-*`, `river-grid-coverage`, `river-mouth-gap-enforce`, `worldDensity` (WORLDDENSITY r4 już ma otwartą asercję rzek sum).

**Które punkty są decyzją o grze (do właściciela):** czy Dużo ma być „więcej rzek także na małych lądach” (A/B/C), czy dopuszczalne są krótkie, sztuczne wyglądające rzeki przy brzegu (A/C), oraz akceptacja większego czasu generowania (B/C).
**Które są inżynierskie (orkiestrator):** progi R07/R15/R16/R18, wybór budżetu tier-u, decyzja o `tierCap` (R27) i o niemonotonii Mały pangea (§5.4).
**Zasada dotyczy gracza i AI tymi samymi regułami** (generator jest wspólny; nie ma osobnych gałęzi dla AI).

---

## 9. Dowody i pliki

- Commit kandydat z pomiarami r2: `e56cba575` (pierwsza partia kandydata, 78 plików `out/`), kolejne commity w tym samym temacie (patrz `30-obrona-claude.md`).
- Skrypty: `pomiary/rivers-measure.cjs`, `pomiary/summarize.cjs`, `pomiary/summarize-compare.cjs`, `pomiary/summarize-seed.cjs`, `pomiary/run-matrix.sh`, `pomiary/retry-main-standard.sh`, `pomiary/run-main-duzy.sh`.
- Dane: `pomiary/out/` (kandydat 78), `pomiary/out-main/` (main 78).
- Tabele: `pomiary/summary.md`, `pomiary/summary-compare.md`, `pomiary/summary-by-seed.md`.
- Esbuild: 0.28.2 (jak `gra/package-lock.json`) w katalogu roboczym poza repo; `gra/node_modules` w worktree to dowiązanie do innego worktree, które zniknęło w trakcie — usunięte; repo nie zawiera zmian w `gra/`.

## 10. Pytania ABC (szkic dla orkiestratora — nie zadawane przez Operatora)

Pytanie o grę: „Czy rzeki na poziomie Dużo mają pojawiać się także na małych lądach (do 8 pól), a jeśli tak — ile rzek więcej i czy dopuszczalne są krótkie rzeki przy samym brzegu?” Warianty A/B/C wg §8. Rekomendacja Operatora: **A (Rekomendowane)** jako pierwszy krok, z pomiarem przed decyzją o B/C. Szczegóły techniczne (progi, pliki) tylko w linii „Szczegóły”.

---

RUNDY: 2/5 (r1 → zarzuty Evaluatora → r2 niniejszy).
NASTĘPNY KROK: orkiestrator — zaakceptować lub odrzucić wyniki §5.1–5.4; ewentualnie zlecić pomiar kontrolny z wyłączonymi R07/R15 (mutacja kopii pliku) i pomiar seed-stabilności Mały pangea; Evaluator re-review.
DEPLOY/PUSH: NIE WYKONANO
