# R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1 — obrona Operatora (runda 2)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1
GOAL: rozstrzygnąć zarzuty Evaluatora 1–7 do raportu audytu niedeterminizmu (kandydat 7597ffbe3); bez zmian kodu gry.
ZMIANY-COMMIT: tylko ten raport (`30-obrona-claude.md`). Baza: 7597ffbe3 (kandydat, zawiera 10-operator-claude.md). Kod gry (gra/src, gra/tools) nietknięty.
TESTY: bramki NIE URUCHOMIONO — brak zmian kodu. Pomiary hash A=B NIE ZMIERZONO (w worktree brak node_modules; `npm ci` i harness nie były uruchamiane w tej rundzie, zob. zarzut 1 i 3).
BLOKADY: (1) pomiar live #4/#5 (main.ts poza allowlistą) — wymaga decyzji orkiestratora; (2) pomiar Worker vs wątek główny (#18) — NIE ZMIERZONO; (3) decyzja o wpisie stackGroupId do formatu zapisu (#6) — poza tym tematem.
RUNDY: 2/5 (runda obrony po werdykcie PASS-WITH-NOTES, ostatni werdykt: Evaluator PASS-WITH-NOTES, zarzuty 1–7)
NASTĘPNY KROK: Evaluator ponownie ocenia obronę; decyzja orkiestratora o allowliście main.ts (#4) i o pomiarze #18 w harnessie.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

### Zarzut 1 (#4, #5: brak pomiaru A/B i uzasadnienia dla zegara ściennego w main.ts) — PRZYJMUJĘ
- Brak pomiaru hash A=B: NIE ZMIERZONO (zgodnie z raportem 10-operator).
- main.ts nie jest w allowliście tematu; nie zmieniano go. Nie mogę rozstrzygnąć skutku na żywo bez harnessu.
- Uzupełnienie klasyfikacji (cytaty kodu z raportu, bez zmian): main.ts:44147 `if (ageMs <= 8000) return` decyduje o wyrzuceniu odłożonych bitew AI z kolejki; wartość ageMs pochodzi z preBattle.ts:375 (`Date.now() - enqueuedAt`). Wynik zależy od czasu rzeczywistego między wpisem a kliknięciem, więc to trafienie klasy A (wpływ na przebieg tury). Klasyfikacja A pozostaje.
- Rekomendacja bez wykonania: próg w próbach zamiast ms (jak w pozycji #4 raportu). Wymaga decyzji orkiestratora o allowliście.

### Zarzut 2 (#17: rand() w score w gen-helpers.ts 8531, 9291, 10901, 10911) — PRZYJMUJĘ z prześledzeniem źródła (dowód kodowy, bez pomiaru)
Prześledzono źródło RNG:
- Funkcje są w gen-helpers.ts: `findTributarySource` (enclosing od linii 8511, score w 8531), `rankNetworkJunctionCandidates` (od 9270, score w 9291), `tryDrainDryPatchFromRelief` (od 10889, score w 10901/10911).
- Argument `rand` / `ctx.rand` przekazywany z generatora: gra/src/map/generator.ts:172 `const rand = mulberry32(effectiveSeed);` (effectiveSeed = seed || 42, linia 163), przekazany dalej przez `generateRivers(..., rand, ...)` (generator.ts:509) i przez kontekst `GridSourcePlaceCtx` (gen-helpers.ts:10809, 10966, 11044 — spread `...ctx` przenosi to samo `rand`).
- Brak `Math.random` w ścieżce generatora poza fallbackiem seeda w generator.ts:869 (klasa B, pozycja #9 raportu: seed zapisywany w map.seed).
- Kolejność wywołań `rand()` jest ustalona: iteracje po pętlach dq/dr, tablicach (`component: Array`) i zbiorach budowanych z tablic (`new Set(component.map(...))`, Set w JS zachowuje kolejność wstawiania). Strumień z ziarna + stała kolejność = ten sam wynik dla tego samego ziarna.
- Wniosek: #17 NIE jest źródłem niedeterminizmu przy tym samym ziarnie (pozycja zostaje sklasyfikowana jako deterministyczna; brak pomiaru hash). Zmiana z pozycji "A (założenie)" na "wyłączona po prześledzeniu źródła".
- Uwaga: pomiar nadal NIE ZMIERZONO; jeśli orkiestrator chce dowodu liczbowego, wymagany jest pomiar seed-world (10 przebiegów).

### Zarzut 3 (#18: Worker vs wątek główny bez pomiaru) — PRZYJMUJĘ (NIE ZMIERZONO)
- Brak pomiaru porównania wyniku Worker vs wątek główny dla tego samego ziarna. Nie wykonano: w worktree nie ma node_modules, a harness wymaga instalacji zależności (`npm ci --ignore-scripts`), która nie była częścią tej rundy.
- Ustalenie kodowe z raportu pozostaje jako opis: genWorker.ts przekazuje tylko riverGenEnabled i riverGenPhase (klasa "brak działania" bez pomiaru).
- Ryzyko otwarte, do pomiaru w następnej rundzie.

### Zarzut 4 (#11: territory.ts:232 nodesEntrySeq) — ODRZUCAM Z DOWODEM (rozstrzygnięte: klasa B, bez wpływu na stan)
Dowód:
- gra/src/map/territory.ts:232 `let nodesEntrySeq = 0;` i :265 `id: ++nodesEntrySeq` — id to tylko numer wpisu w pamięci podręcznej zestawu węzłów.
- gra/src/map/territory.ts:279-286: `territoryNodesContentId` zwraca `e.id` (lub -1); dokumentacja: "Do kluczy pamięci podręcznych zakresowych".
- Jedyni wywołujący: gra/src/game/turn-economy.ts:701-703 (`nid` wchodzi w klucz `'cwt:' + ... + nid + ...`) oraz gra/src/main.ts:2922-2923 (`'cio:' + ... + nid`). W obu miejscach wartość zwracana przez cache jest funkcją zawartości zestawu węzłów, a `nid` służy wyłącznie do nazwania klucza.
- Nie ma porównań `id` z innymi wartościami ani sortowania po nim (w zakresie 200–330 territory.ts jedyne użycie `.id` to linia 285).
- Wynik: zmiana numeru między przebiegami zmienia tylko nazwę klucza cache, nie wynik gry. Klasa B, bez wpływu na stan.

### Zarzut 5 (#16: argumenty evaluateFoundCityAffordance) — ODRZUCAM Z DOWODEM (rozstrzygnięte: klasa C dla wszystkich wywołań)
Dowód:
- Wszystkie wywołania: ai.ts:3403 `{ rand: aiFoundingRand(playerId, turn) }` (LCG z playerId i turn, deterministyczny; ai.ts:3359-3365); main.ts:17968 `{ rand: gameStreamRng(_gameSeed, turn, 'found-source', ME()) }`; main.ts:48936-48939 `{ rand: gameStreamRng(_gameSeed, turn, 'found-source', ownerId) }`; main.ts:29862 wywołanie BEZ rand (domyślne Math.random, city-founding.ts:90).
- `rand` w `evaluateFoundCityAffordance` służy tylko do `pickSourceCityForFounding` (city-founding.ts:74: losowanie remisu wielkości miast-źródeł).
- Wynik `ok` i `reason` NIE zależy od wyboru źródła: city-founding.ts:108-125 — `ok: false` przy braku kandydata wynika z `eligible.length === 0` (przed losowaniem) i z kosztów, a `sourceCityId` jest zwracany tylko przy `ok: true`.
- Wywołanie main.ts:29862 jest w `getFoundCityLockHint` (podpowiedź UI); `aff.reason` idzie tylko do tekstu. Wartość `sourceCityId` nie jest tam używana. Klasa C.
- Pozostałe trafienia wywołań z rand (ai.ts, main.ts 17968, 48936) są deterministyczne i zgodne z dyspozycją.
- Jedyna luka: tekst `reason` z main.ts:29862 zależy od `ok`, nie od rand; nie ma przypadku, w którym `reason` zmienia się przez rand. Stąd klasa C.

### Zarzut 6 (#6: armyMerge.ts:80, format zapisu) — PRZYJMUJĘ (uwaga, bez zmiany kodu)
- Przyjmuję, że raport nie wykazał, że deterministyczna alternatywa wymaga zmiany formatu zapisu. Nie rozstrzygam tego w tej rundzie.
- Fakty z kodu: `stackGroupId` jest polem jednostek i miast (armyMerge.ts:63-72 `stackGroupIdOf`; cities.ts:917; rally-point.ts, stack-leader.ts, units/setup.ts), więc wartości trafiają do stanu. Porównywany jest wyłącznie przez równość (armyMerge.ts:72, 213, 231; map-attack-city.ts:60, 95); brak sortowania po identyfikatorze.
- Zmiana na deterministyczny format (np. tura + seq) nie zmienia typu pola (string), ale zmienia wartości zapisane w starych zapisach; kolizji z zapisami nie zbadano. Pozostaje opisem.

### Zarzut 7 (werdykt PASS-WITH-NOTES przy zerze napraw) — PRZYJMUJĘ
- Werdykt traktuję jako audyt bez napraw. Ryzyko A #4 pozostaje otwarte i wymaga decyzji orkiestratora o allowliście main.ts (zarzut 1).
- Zakres commitu: tylko ten raport (`git diff --name-only 7597ffbe3..HEAD` = jeden plik).

## Stan po obronie (tabela aktualizacji)

| # | Stan po rundzie 2 | Dowód / uwaga |
|---|---|---|
| 4, 5 | A, NIE ZMIERZONO, poza allowlistą | zarzut 1; wymaga decyzji orkiestratora |
| 11 | B (ustalone), bez wpływu na stan | territory.ts:279-286; turn-economy.ts:701-703; main.ts:2922-2923 |
| 16 | C (ustalone dla wszystkich wywołań) | city-founding.ts:74, 108-125; main.ts:29862 tylko UI |
| 17 | deterministyczne po prześledzeniu źródła (bez pomiaru) | generator.ts:172 mulberry32(effectiveSeed); brak Math.random w ścieżce |
| 18 | NIE ZMIERZONO | brak node_modules, brak pomiaru Worker vs wątek |
| 6 | B, opis | armyMerge.ts:78-80; stackGroupId jest w stanie gry |

## Uwagi dla orkiestratora
- Najważniejsza pozycja otwarta: #4 (main.ts:44147, zegar ścienny 8000 ms). Wymaga decyzji o allowliście i pomiaru w harnessie.
- #18 wymaga pomiaru Worker vs wątek; bez node_modules nie wykonano.
- Pomiar #17 (seed-world, 10 przebiegów) jest opcjonalny; obecny dowód jest kodowy.
- Nie wykonywano pomiarów hash A=B: brak deklaracji, że wynik jest zmierzony.
