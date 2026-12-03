# 10-operator-claude — R-WEB-AI-CITY-POP-FROZEN-GROWTH-DIAG-Q1, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AI-CITY-POP-FROZEN-GROWTH-DIAG-Q1 (diagnostyka na żywo, bez zmian gra/src i gra/data)
BAZA: origin/main 554a62e45d8f2d41fdd8ac4fc901e5391205a88b (FALA 951)
GOAL: ustalić, czy „zamrożony” ułamek wzrostu przy pop 10 (Xi'an, Pekin) jest zamierzonym limitem, i skąd biorą się spadki populacji 5→4 i 10→9; odtworzyć seed 4242 turn po turze do T30 z ustawieniami maksymalnymi.

## Wynik w jednym akapicie

- **Spadki populacji nie są głodem ani buntem.** U Xi'an (i innych miast AI) każdy spadek o 1 pokrywa się z **założeniem nowego miasta AI**: koszt 1 ludności (`zaloz_miasto_koszt_ludnosci`) jest odejmowany z NAJWIĘKSZEGO miasta właściciela (`main.ts:48869`, `pickSourceCityForFounding` w `city-founding.ts`), już PO wzroście tej tury. Dla Xi'an: T18 (założenie Chengdu, źródło Xi'an), T30 (założenie Shanghai, źródło Xi'an, remis 10/10 rozstrzygnięty losowo). Pekin T27: po wzroście 10, po założeniu Guangzhou 9 (źródło Pekin, remis 10/10).
- **„Zamrożenie” ułamka przy pop 10 to blokada wzrostu przy limicie, nie błąd rachunku.** Przy `pop >= popCap` przyrost dodatni jest pomijany (`applyFractionalGrowthV85`, `population-growth-v85.ts:354`), a nadwyżka ułamka ≥1 NIE jest kasowana. Stąd Xi'an trzyma 1,4425 od T26, Pekin 1,2198 od T28. Nie tworzy populacji; po spadku poniżej limitu (np. założenie miasta) natychmiast dodaje 1 obywatela.
- Kod i komentarz w `empire-food.ts:530` potwierdzają, że blokada przyrostu przy limicie jest zamierzona. Komentarz nie mówi jednak, czy nadwyżka ułamka ma się zerować — w kodzie się nie zeruje.

## Metoda (liczby z surowego wyjścia)

1. Kopia `gra/` POZA repo (`scratchpad/growth-audit/gra`), `npm ci --ignore-scripts`, hak audytu `scratch-main-hook.diff` (z dispatchu) przez `patch`, plus instrumentacja ŚLEDZENIA w kopii: zdarzenia `grow` (po hunger/growth: fed, pct, racja, pop przed/po, ułamek przed/po, limit), `recruit`, `bunt`.
2. Build: `node ./node_modules/vite/bin/vite.js build --outDir <scratch>/dist --emptyOutDir` (nie `npm run build`). Zrzut instrumentowanej kopii: `scratch-trace-instrumentation.diff` (w evidence).
3. Przebieg: harness `ai-growth-audit-run.cjs` (z dispatchu audytu), headless Chromium (Playwright), `--seed 4242 --turns 30 --difficulty Trudny --mapSize Standardowy`, ustawienia: suwak Żywności = 6 dla wszystkich właścicieli, pula Pracy na ulepszenia (`pracaAutoPercent`) = 100 dla wszystkich. Wynik: `run-4242.json`, **DONE, 30 snapshotów** (log: `12:40:22 seed 4242 DONE 30 snapshots`), ~3–4 s na turę.
4. Zgodność z przebiegiem audytu (`evidence/live-q1/run-4242.trim.json.gz` z dispatchu): populacja Xi'an w T17 = 5, T18 = 4, T26 = 10, T30 = 9; Pekin T28 = 10; ułamki 1,4425 (Xi'an) i 1,2198 (Pekin) zgadzają się co do 4 cyfr. Przebieg odtwarzalny.
5. Analiza: skrypty w `scratchpad/ev/` (poza repo), trimowany zrzut w `evidence/run-4242-trace.trim.json.gz` (zdarzenia `grow`/`recruit`/`bunt` + populacja i ułamek miast, 30 tur).

Ustawienia maksymalne: suwak Żywności = 6 (`WYZYWIENIE_MAX`), pula Pracy = 100%, trudność „Trudny” (najwyższa nazwana w grze; dla AI bonus trudności nie działa, `humanPopulationGrowthDifficultyBonus` dla gracza = 0 pp przy „Trudny” wg harnessu). Do limitu/kosztów: nie mierzono innych poziomów (zgodnie z zasadą testowania).

## Tabela tura po turze: Xi'an (AI, owner 1) i Pekin (AI, owner 1)

Stan po tyknięciu tury T; `%/tura` = łączny WZROST% z tiku; `limit` = `cityPopulationCap`; zdarzenia z dziennika tików (`grow`).

| T | Xi'an pop | Xi'an frac | Xi'an racja | Xi'an %/tura | Xi'an limit | Xi'an zdarzenia | Pekin pop | Pekin frac | Pekin racja | Pekin %/tura | Pekin limit | Pekin zdarzenia |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 0.2100 | 2.5 | 21.00 | 6 | - | 1 | 0.1365 | 2.5 | 13.65 | 6 | - |
| 3 | 1 | 0.4275 | 3 | 21.75 | 6 | - | 1 | 0.2730 | 2.5 | 13.65 | 6 | - |
| 4 | 1 | 0.6375 | 2.5 | 21.00 | 6 | - | 1 | 0.4095 | 2.5 | 13.65 | 6 | - |
| 5 | 1 | 0.8550 | 3 | 21.75 | 6 | - | 1 | 0.5460 | 2.5 | 13.65 | 6 | - |
| 6 | 2 | 0.0650 | 2.5 | 21.00 | 6 | wzrost | 1 | 0.6825 | 2.5 | 13.65 | 6 | - |
| 7 | 2 | 0.4550 | 2.5 | 19.50 | 6 | - | 1 | 0.8925 | 2.5 | 21.00 | 6 | - |
| 8 | 2 | 0.8000 | 2 | 17.25 | 6 | - | 2 | 0.1025 | 2.5 | 21.00 | 6 | wzrost |
| 9 | 2 | 0.1900 | 2.5 | 19.50 | 6 | wzrost (po wzroście 3); założenie Nankin (źródło Xi'an) → 2 | 2 | 0.3560 | 2.5 | 12.68 | 6 | - |
| 10 | 2 | 0.5350 | 2 | 17.25 | 6 | - | 2 | 0.5802 | 2 | 11.21 | 6 | - |
| 11 | 2 | 0.9250 | 2.5 | 19.50 | 6 | - | 2 | 0.8337 | 2.5 | 12.68 | 6 | - |
| 12 | 3 | 0.3150 | 2.5 | 19.50 | 6 | wzrost | 2 | 0.0872 | 2.5 | 12.68 | 6 | założenie Kaifeng (źródło Pekin, po wzroście 3 → 2) |
| 13 | 3 | 0.8550 | 2.5 | 18.00 | 6 | - | 2 | 0.4772 | 2.5 | 19.50 | 6 | - |
| 14 | 3 | 0.3950 | 2.5 | 18.00 | 6 | wzrost (4) → założenie Suzhou (źródło Xi'an) → 3 | 2 | 0.8672 | 2.5 | 19.50 | 6 | - |
| 15 | 3 | 0.9350 | 2.5 | 18.00 | 6 | - | 3 | 0.2572 | 2.5 | 19.50 | 6 | wzrost |
| 16 | 4 | 0.4750 | 2.5 | 18.00 | 6 | wzrost | 3 | 0.7973 | 2.5 | 18.00 | 6 | - |
| 17 | 5 | 0.0750 | 2.5 | 15.00 | 6 | wzrost | 4 | 0.3373 | 2.5 | 18.00 | 6 | wzrost |
| 18 | 4 | 0.7125 | 2 | 12.75 | 6 | wzrost (5) → **założenie Chengdu, źródło Xi'an (największe: 5 vs Pekin 4) → 4** | 4 | 0.9673 | 2 | 15.75 | 6 | - |
| 19 | 5 | 0.3125 | 2.5 | 15.00 | 6 | wzrost | 5 | 0.5673 | 2.5 | 15.00 | 6 | wzrost |
| 20 | 6 | 0.0625 | 2.5 | 15.00 | 10 | wzrost | 6 | 0.3173 | 2.5 | 15.00 | 6 | wzrost |
| 21 | 6 | 0.0525 | 2.5 | 16.50 | 10 | wzrost (7) → założenie Chongqing (źródło Xi'an) → 6 | 6 | 0.3173 | 1.5 | 9.00 | 6 | - |
| 22 | 7 | 0.0425 | 2.5 | 16.50 | 10 | wzrost | 6 | 0.3173 | 1.5 | 9.00 | 6 | - |
| 23 | 8 | 0.1975 | 2.5 | 16.50 | 10 | wzrost | 6 | 0.3173 | 1.5 | 9.00 | 6 | - |
| 24 | 8 | 0.5775 | 3 | 17.25 | 10 | wzrost (9) → założenie Wuhan (źródło Xi'an) → 8 | 6 | 0.8573 | 1.5 | 9.00 | 10 | - |
| 25 | 9 | 0.9575 | 3 | 17.25 | 10 | wzrost | 7 | 0.8922 | 3 | 17.25 | 10 | wzrost |
| 26 | 10 | 1.4425 | 2.5 | 16.50 | 10 | wzrost 9→10, **frac 2,4425 → 1,4425: pętla zatrzymana przez limit (10)** | 9 | 0.0473 | 2.5 | 16.50 | 10 | wzrost (7→9, 2 obywateli) |
| 27 | 10 | 1.4425 | 1.5 | 12.00 | 10 | **na limicie: przyrost pominięty, ułamek bez zmian** | 9 | 0.6673 | 3.5 | 18.00 | 10 | wzrost (9→10) → założenie Guangzhou (źródło Pekin, remis 10/10) → 9 |
| 28 | 10 | 1.4425 | 1.5 | 12.00 | 10 | na limicie, frac bez zmian | 10 | 1.2198 | 3 | 17.25 | 10 | wzrost (→10), na limicie od tej tury |
| 29 | 10 | 1.4425 | 1.5 | 12.00 | 10 | na limicie, frac bez zmian | 10 | 1.2198 | 1.5 | 7.80 | 10 | na limicie, frac bez zmian |
| 30 | 9 | 1.4425 | 1.5 | 12.00 | 10 | wzrost (→10) → **założenie Shanghai, źródło Xi'an (remis 10/10 z Pekinem) → 9** | 10 | 1.2198 | 1.5 | 12.00 | 10 | na limicie, frac bez zmian |

(Tabela wygenerowana skryptem z surowego JSON; „po wzroście X → Y” oznacza, że populacja w tiku po przyroście była X, a w zrzucie po tyknięciu Y, czyli różnicę dał koszt założenia miasta.)

## Przyczyny

### (a) Zamrożony ułamek przy pop 10 — zamierzony limit, nadwyżka nie jest kasowana

- Limit: `cityPopulationCap(...)` = `min(ceiling, buildingCap + matrixDelta)`, gdzie `buildingCap` zależy od budynków (`economy.ts:1105`). W tej grze: 6 przed budynkiem (Xi'an, Pekin, do T19/T23), 10 po Spichlerzu (Xi'an od T20, Pekin od T24). Wartości z pola `cap` w tikach.
- Pętla przyrostu (`population-growth-v85.ts:354–358`): `while (frac >= 1 && pop < popCap)` — przy pop = cap pętla się nie wykonuje, więc nadwyżka ≥1 zostaje w `wzrostUlamkowy`. Zamierzone: komentarz w `empire-food.ts:530` mówi, że „`applyFractionalGrowthV85` blokuje DODATNI przyrost przy `pop >= popCap`”.
- Mechanizm powstania nadwyżki w T26: frac 0,9575 + 9 × 16,5% = 2,4425 → pętla dodaje 1 obywatela (9→10) i odejmuje 1 → 1,4425, po czym pętla staje na limicie. Pekin w T28 analogicznie (0,6673 + 9 × 17,25% = 2,2198 → pętla dodaje jednego obywatela (9→10), frac 1,2198, i zatrzymuje się na limicie).
- **Odpowiedź na pytanie dispatchu:** ułamek NIE zeruje się przy limicie; zamrożenie to blokada przyrostu i brak kasowania nadwyżki. Nie ma tu pomyłki populacji.
- **Kontrola:** we wszystkich tikach z pop ≥ limit (owner 1: 10 tików; owner 4, 7, 10, 11: łącznie 15 tików) nadwyżka ≥1 „zamrażała się” wyłącznie u właściciela 1 (6 tików, Xi'an i Pekin). Pozostali właściciele dochodzili do limitu z ułamkiem <1. Kontrola GRACZA (owner 0) NIE_ZMIERZONO: Rzym w T30 ma pop 4, gracz nie osiągnął limitu w tym przebiegu.
- Hipoteza do sprawdzenia (NIE_ZMIERZONO): czy wskaźnik UI „tury do +1 obywatela” (`turnsUntilNextCitizen`, zwraca 0 gdy ułamek ≥1) pokazuje przy limicie błędnie „+1 za 0 tur”. Nie sprawdzono w UI.

### (b) Spadki 5→4 (T18) i 10→9 (T30) Xi'an — założenie miasta AI, nie głód ani bunt

- `main.ts:48869`: `if (src) src.population = Math.max(1, src.population - aff.kosztLudnosc);` — koszt założenia dla miasta AI (`aff.kosztLudnosc` = `foundCityPopulationCost()`, z parametru `zaloz_miasto_koszt_ludnosci`, domyślnie 1, `city-founding.ts:31`).
- Źródło: `pickSourceCityForFounding` (`city-founding.ts:60`) wybiera NAJWIĘKSZE miasto właściciela o pop ≥ max(koszt+1, `AI_FOUNDING_SOURCE_MIN_POP`=3); remis rozstrzyga losowanie.
- Kolejność: założenie (w tickach AI) odbywa się PO przyroście tej tury, więc źródło wybierane jest po wzroście. Dowód: Pekin T27 — trace po wzroście 10, zrzut 9, a w tej samej turze założono Guangzhou (owner 1) przy remisie 10/10 z Xi'an; Xi'an T18: po wzroście 5 (największe), założono Chengdu (owner 1), zrzut 4.
- Koincydencja w całym przebiegu: każdy spadek 1 obywatela miasta właściciela 4 lub 7 (Cusco T16/T21/T23, Ollantaytambo T17, Korynt T20, Sacsayhuamán, Machu Picchu, Sparta, Argos) pokrywa się z założeniem miasta tego właściciela w tej samej turze (lub z buntem, patrz niżej). Pętla „1 populacji za nowe miasto” jest mechanizmem zamierzonym (koszt osadnika).
- Cztery spadki NIE są założeniem: T27 Machu Picchu i Sparta oraz T29 Sacsayhuamán i Argos (5→4). W tych turach trace zawiera zdarzenia `bunt` (migracja buntu, `main.ts:45623`, `city.population -= 1; target.population += 1`); przypisanie konkretnego zdarzenia do konkretnego miasta nie zostało zweryfikowane per miasto (NIE_ZMIERZONO).
- **Głód: nie wystąpił.** W całym przebiegu `fed = true` i `hungerUb = false`, `debt = 0` we wszystkich tikach Xi'an/Pekin. Trace nie wykazał też `recruit`-spadków (brak zdarzeń rekrutacji dla tych miast).

### (c) Co pokazał zrzut audytu (wcześniejsza diagnoza)

Hipoteza z obrony audytu (UWAGI 1, „anomalia wzrostu 10→9 bez zmiany ułamka”) jest wyjaśniona: spadek bez zmiany ułamka wynika z założenia miasta, a stały ułamek z blokady limitu. Nie ma tu błędu rachunku populacji.

## Werdykt

- Zamrożenie ułamka przy pop 10: **zamierzone działanie kodu (blokada przyrostu przy limicie), nadwyżka ≥1 nie jest kasowana** — nie jest błędem populacji; czy nadwyżka powinna się zerować, to pytanie projektowe.
- Spadki 5→4 i 10→9 u Xi'an: **koszt założenia miasta AI (1 ludność z największego miasta właściciela, po wzroście tury)**; nie głód, nie rebelia.
- Błąd gry w sensie rachunku populacji: **nie stwierdzono**. Kandydat do osobnej decyzji (nie naprawiany tu): nadwyżka ułamka przy limicie utrzymuje się bez końca (1,44 przez 5 tur) — pytanie projektowe do właściciela (wskaźniki UI „tury do +1” i sens bufora przy limicie).

## TESTY / BRAMKI

- Przebieg na żywo: headless Chromium (Playwright), harness `ai-growth-audit-run.cjs`, seed 4242, 30 tur, DONE, 30 snapshotów. Liczby z surowego JSON: `run-4242.json` (scratch), kontrole skryptami `drops.cjs`, `founded.cjs`, `control.cjs`, `table.cjs`.
- Nie uruchomiono `npm run build`/`dev` w repo. Build kopii poza repo: `vite build` (15,33 s, `index.html` 15 063 kB).
- Nie uruchomiono testów jednostkowych gry (zakres diagnostyki; brak zmian w kodzie repo).
- Walidacja zgodności: populacja i ułamki z tego przebiegu zgadzają się z audytowym `run-4242.trim.json.gz` (Xi'an T17=5, T18=4, T26=10, T30=9; Pekin T28=10).

## BLOKADY

Brak blokad technicznych. Nie zmierzono: kontroli gracza przy limicie (NIE_ZMIERZONO), wskaźnika UI „tury do +1” (NIE_ZMIERZONO), jednego seeda (tylko seed 4242), innych ustawień niż maksymalne.

## RUNDY

1/5. Brak powrotu z Evaluatora.

## NASTĘPNY KROK

Orkiestrator: (1) zdecydować, czy temat „nadwyżka ułamka przy limicie” jest sprawą właściciela (pytanie ABC: zerować czy zostawiać nadwyżkę przy limicie), bo to wpływa na grę; (2) jeśli właściciel wybierze zerowanie — osobny temat R-WEB-*; (3) opcjonalnie zmierzyć kontrolę gracza przy limicie (seed z gracza osiągającego 10) i wskaźnik UI.

## UWAGI-DLA-ORKIESTRATORA

1. Kandydat BŁĄD-GRY z audytu (zamrożony ułamek ≥1 przy pop 10 + spadek bez zmiany ułamka) — ZAMKNIĘTY jako niebłąd rachunku: zamrożenie = blokada przyrostu przy limicie; spadek = koszt założenia miasta AI (`main.ts:48869`). Nie zakładać naprawy populacji.
2. Pytanie ABC do właściciela (gra, nie inżynieria): czy nadwyżka ułamka wzrostu przy limicie ma się kasować (miasto „przelewa” 1,44 → 0,44 i traci bufor), czy zostać (obecnie: zostaje, dodaje 1 obywatela od razu po spadku). Wariant A: zostać (stan obecny, tylko tekst UI); wariant B: kasować przy limicie. Zależy od decyzji o balansie wzrostu.
3. Pytanie ABC (gra): źródło kosztu założenia — obecnie największe miasto właściciela, po wzroście tury. Czy ma być najmniejsze / losowe? Obecnie AI dociska swoje największe miasto (Xi'an w tym przebiegu zapłacił 2 razy).
4. Pomiar uzupełniający (przyszła runda, nie w tej): kontrola gracza przy limicie; zapis wskaźnika „tury do +1” w panelu miasta przy pop = cap i ułamku ≥1.
5. Ślad instrumentacji (scratch, nie w repo): `evidence/scratch-trace-instrumentation.diff`. Repo gra/src i gra/data nietknięte.

## DEPLOY/PUSH

NIE WYKONANO (commit tylko plików raportu i evidence tego tematu; bez push na main, bez deployu).
