STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1
GOAL: znaleźć i sklasyfikować źródła niedeterminizmu w logice gry (ten sam seed i te same decyzje -> różny przebieg); naprawy tylko klasy A z dowodem.
ZMIANY-COMMIT: brak zmian w kodzie gry (gra/src, gra/tools nietknięte). Commit zawiera wyłącznie ten raport. Baza: e2c45b6ab (origin/main, nadzbiór kandydata FALI 959).
TESTY: bramki (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, ai-test, seed-world-sort-test, map-gen-regression) NIE URUCHOMIONO - brak zmian kodu. NIE ZMIERZONO: niedeterminizm na żywo i w węźle dla trafień klasy A (poza znanym SEED1ND, poza zakresem). Pomiar hash A=B nie był wykonywany.
BLOKADY: (1) trafienie A w gra/src/main.ts:44147-44155 (zegar ścienny 8000 ms) leży POZA allowlistą tematu (gra/src/map, gra/src/game) - naprawa wymaga decyzji orkiestratora o rozszerzeniu allowlisty; (2) pomiar i naprawa zachowania odzyskiwania kolejki bitew wymagają harnessu live - nie wykonane w tej rundzie.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator decyduje: (a) rozszerzyć allowlistę o gra/src/main.ts dla pozycji 4 i wykonać pomiar hash A=B w harnessie, albo (b) zostawić jako ryzyko. Pozostałe trafienia klasy A to znane SEED1ND, które ma osobny tor (kandydat 86932f8fd).
DEPLOY/PUSH: NIE WYKONANO

## Metoda
- Przeszukano gra/src/game, gra/src/map, gra/src/ai (ai.ts), gra/src/main.ts, gra/src/battle, gra/src/ui, gra/src/units pod kątem: Date.now, new Date, performance.now, Math.random, crypto, setTimeout/requestAnimationFrame, sort z komparatorem wywołującym RNG lub zegar, budżety czasowe w pętlach generatora i AI.
- Przeszukano wszystkie 97 wywołań .sort( w gra/src/map. Stabilny Array.prototype.sort daje deterministyczne remisy przy tej samej kolejności wejścia, więc niedeterminizm powstaje tylko wtedy, gdy komparator sam czyta RNG lub zegar.
- Sprawdzono, że domyślne Math.random w funkcjach logiki gry są w żywych ścieżkach nadpisywane strumieniami z ziarna (gameStreamRng / autoBattleRng / battleCombatRng).

## Tabela trafień

| # | Ścieżka:linia | Rodzaj | Klasa | Wpływ | Propozycja / status |
|---|---|---|---|---|---|
| 1 | gra/src/map/gen-helpers.ts:10065 | sort, komparator wywołuje ctx.rand() | A | mapa: ten sam seed daje różne rzeki/ujścia | ZNANE (SEED1ND); poprawka w kandydacie 86932f8fd, poza tym tematem |
| 2 | gra/src/map/gen-helpers.ts:11463 | sort, komparator wywołuje gridCtx.rand() | A | mapa, jw. | ZNANE (SEED1ND), jw. |
| 3 | gra/src/map/clusters.ts:1018 | komparator `(rand ? rand()*2-1 : 0) \|\| a.h.q-b.h.q` | A | mapa klastrów, jw. | ZNANE (SEED1ND), jw. |
| 4 | gra/src/main.ts:44147-44155 (oldestPendingAutoPreBattleAgeMs z gra/src/ui/preBattle.ts:373-375) | zegar ścienny: `ageMs <= 8000` decyduje o clearDeferredAutoPreBattleQueue() i resecie aiTurnAwaitingBattle / aiCmdResume | A | czy odłożone bitwy AI zostaną wyrzucone, zależy od czasu od wpisu do kolejki do kliknięcia "Zakończ turę" | NIE ZMIERZONO; poza allowlistą (main.ts). Propozycja: próg w liczbie prób kliknięcia "Zakończ turę" przy zablokowanej kolejce zamiast ms |
| 5 | gra/src/main.ts:43804-43811 | zegar ścienny: stuckMs > 8000 czyści endTurn | A (uśpione) | działa tylko gdy `!activeWorldEndTurnPipeline`, czyli po zakończeniu pipeline; nie przerywa trwającej tury | NIE ZMIENIANO. Ryzyko niskie; ta sama klasa co #4 |
| 6 | gra/src/game/armyMerge.ts:80 | Date.now() w freshStackGroupId | B | tylko identyfikator grupy stosu; porównywany wyłącznie przez równość (sameStackGroup); digest testowy normalizuje (gra/src/game/det-digest-normalize.ts:4-15) | ZNANE (dispatch). NIE NAPRAWIONO: licznik w zapisie zmieniłby format zapisu (SAVE_VERSION zakazany) - tylko opis |
| 7 | gra/src/game/cities.ts:90 newBudowaListaSzablonId | Date.now() + licznik sesji | B | identyfikator szablonu listy budowy | Opis; nie zmieniano |
| 8 | gra/src/game/save.ts:1123, 1131, 1139 | Date.now() w slugu nazwy zapisu | B/C | nazwa slotu zapisu, nie stan gry | Opis; nie zmieniano |
| 9 | gra/src/map/generator.ts:869 | Date.now() jako fallback ziarna, gdy brak ziarna | B | ziarno zapisywane w map.seed (komentarz linia 856) - nie powoduje rozjazdu przy tym samym ziarnie | Brak działania |
| 10 | gra/src/main.ts:2160, 51462; gra/src/ui/newGameFlow.ts:2252 | Math.random przy braku ziarna w starcie gry | B | losowanie ziarna nowej gry, potem zapisywane | Brak działania |
| 11 | gra/src/map/territory.ts:232 | module-level licznik nodesEntrySeq | B (do potwierdzenia) | ID węzłów zależą od liczby wcześniejszych generacji w sesji; NIE prześledzono, czy id wchodzi w logikę (sortowanie/porównania) | Do sprawdzenia w następnej rundzie |
| 12 | gra/src/map/gen-helpers.ts:5874-5976 i kolejne rpNow() | performance.now() | C | tylko profil rzek (CIV_RIVER_PROFILE=1); wartości trafiają wyłącznie do akumulatorów rpEnsure() | Brak działania |
| 13 | gra/src/map/mapGenProgress.ts:75-89 | performance.now() | C | tylko czasy faz (mapGenTimings) | Brak działania |
| 14 | gra/src/battle/battleScene.ts:11792, 11829; gra/src/ui/mapLoadingOverlay.ts:224; perfReport, perfTestPanel; gra/src/main.ts:147, 3562, 7881-8040, 35499-35620, 43527-43611, 50534-50545 | performance/Date do pomiarów, audio, animacji, licznika FPS | C | nie wpływają na wynik tury (przegląd: brak zapisu do stanu gry); 50534-50545 (dt) steruje tylko animacją | Brak działania |
| 15 | gra/src/main.ts:14070 | performance.now() w logu zdarzeń | C | log diagnostyczny | Brak działania |
| 16 | Math.random w domyślnych parametrach: game/city-founding.ts:90, game/city-state-difficulty.ts:120,146, game/scout-auto-explore.ts:211,263, game/ai-cs-absorption.ts:285, game/siege.ts:659, game/combat.ts:914, game/auto-battle-power.ts:156, battle/battleScene.ts:2345,21404, battle/manualBattle.ts:470 | domyślny RNG | - | w żywych ścieżkach nadpisany strumieniem z ziarna (zweryfikowano: main.ts:46545, 50138, 47853/47876 gameStreamRng; 38797+ autoBattleRng; 2179 battleCombatRng); siege.ts resolveSiegeAttack i shouldCityStateRollWarOnPlayer nie mają wywołań poza komentarzami (kod martwy) | Brak działania w grze. Niezweryfikowane: argumenty wszystkich wywołań evaluateFoundCityAffordance (city-founding.ts:90 - remis losowany tylko bez opts.rand; callers ai.ts:3403, main.ts:17968/29862/48936) |
| 17 | gra/src/map/gen-helpers.ts:8531, 9291, 10901, 10911 | rand() w obliczeniach score (nie w komparatorze) | A (założenie) | rand jest parametrem przekazanym z generatora ziarnowego (mulberry32); nie prześledzono każdego wywołania do źródła | Do potwierdzenia w następnej rundzie |
| 18 | gra/src/map/genWorker.ts vs gra/src/map/mapGenAsync.ts | Worker vs wątek główny | - | Worker przekazuje tylko riverGenEnabled i riverGenPhase; stan modułu landCentroidMemo (gen-helpers.ts:7072) jest w zakresie jednego wywołania i przywracany w finally (bezpieczne); flagi testowe (territory.ts:419, gen-helpers.ts:4735) dotyczą tylko testów; nie znaleziono czasowych gałęzi generatora | Brak działania; NIE ZMIERZONO porównanie wyniku Worker vs wątek główny dla tego samego ziarna |

## Przegląd pętli czasowych
- W gra/src/map i gra/src/game nie znaleziono pętli warunkowanych czasem rzeczywistym (budżet ms, deadline w ms). Pętle generatora i AI kończą się licznikami iteracji i progami z danych. Wyjątek: #4 i #5 w main.ts (zegar ścienny, poza tym tematem).
- W ai.ts nie znaleziono Date/performance/setTimeout sterujących decyzją AI. Słowo "deadline" w ai.ts i city-state-difficulty.ts dotyczy numeru tury, nie czasu.

## Uwagi dla orkiestratora
- Nie zmieniano kodu, więc bramki nie były uruchamiane. Brak zmian nie jest BLOCK: raport jest wynikiem audytu.
- Pozycja #4 jest najważniejszym nowym ustaleniem: zegar ścienny decyduje o wyrzuceniu odłożonych bitew AI. Wymaga zgody na rozszerzenie allowlisty o gra/src/main.ts i pomiaru w harnessie.
- Pozycje #11 i #17 wymagają krótkiego potwierdzenia w następnej rundzie (nie zostały prześledzone do końca).
