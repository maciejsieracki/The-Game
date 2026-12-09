# R-WEB-DIPLO-ZERO-TRUST-WEAKER-AI-KNIFE-IN-BACK-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-ZERO-TRUST-WEAKER-AI-KNIFE-IN-BACK-Q1
GOAL: słabsza AI (Normalny/Trudny, Epoka Brązu+) z zerowym Zaufaniem wypowiada wojnę graczowi, gdy gracz walczy z inną cywilizacją; poza tym zachowanie bez zmian.
BAZA: 208e3dc387505ff1fc4bd6477eb29a2f3e23d030 (origin/main). KANDYDAT r1: f692e3bdcaa0cf223348e3063f3596a46e33ee7a. Raport Evaluatora r1: bfb60bf00359d6aecd70a0d2af42832ead7788fe.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Asercja D7 szukała usuniętej linii `if (!outcome.mayDeclare) continue;`. Po zmianie reguły ta linia została zastąpiona `const knifeInBack = !outcome.mayDeclare;` i strażnikiem `if (!diploKnifeInBackAllowed(outcome.victim, outcome.declarer)) continue;`. Asercja D7 w `gra/tools/diplo-war-peace-main-guard-test.cjs` przepisana na nową ścieżkę: gracz silniejszy deklaruje tylko przez strażnik noża. Mutacja D7 (usunięcie strażnika noża) jest wykrywana. Wynik: 40/0 przed poprawką zarzutu 2, po niej 41/0.

2. PRZYJMUJĘ część, ODRZUCAM część z dowodem.
   - PRZYJĘTE: wiring `diploKnifeInBackAllowed` był nietestowany. Dodano w guard teście kontrakt czterech argumentów wrappera (trudność, epoka, wojny gracza, siła gracza) i mutacje: każdy z tych argumentów podmieniony na literał musi czerwienić test (wszystkie wykryte).
   - ODRZUCAM żądanie testu wykonawczego domknięcia `main.ts`. Dowód: nagłówek `diplo-war-peace-main-guard-test.cjs` i `diplo-tick-war-brake-test.cjs` stwierdzają, że domknięcia closure w main.ts nie da się wywołać jednostkowo; projekt testuje wiring kontraktem źródła plus mutacjami. Zastosowano tę samą metodę.
   - ODRZUCAM zarzut „counterMature=true zahardkodowane”. Dowód: w `processDiploCrisisQueue` do `ready` trafia wyłącznie para z `counter >= nPair` (`if (counter >= nPair) ready.push(...)`), a `diploKnifeInBackAllowed` jest wywoływane tylko w pętli `for (const e of sortCrisisQueue(ready))`. Wartość `true` wynika z konstrukcji wywołania, nie z pominięcia warunku.

3. PRZYJMUJĘ. Asercja w `gra/tools/diplo-tick-war-brake-test.cjs` (l.46) sprawdzała tylko obecność napisów. Dodano do niej wymóg obecności wiringu (`playerWarsWithOthers: countKnifeWarsForPlayer(playerId, aiId),` i `playerStronger: isMe(playerId),`). Wynik: 51/0 (bez zmiany liczby asercji).

4. PRZYJMUJĘ założenie o rebelianach: ZAŁOŻENIE BYŁO FAŁSZYWE. Dowód: `src/game/barbarians.ts:54` — `isBarbarian(ownerId)` zwraca `ownerId === BARBARIAN_OWNER_ID` (czyli tylko -1). Rebelianci mają `REBEL_FACTION_OWNER_ID = -99` (`src/game/society-breakdown.ts:232`) i NIE byli wykluczani z liczby wojen gracza. Wojna gracza z rebeliantami liczyła się więc jako „wojna z inną cywilizacją” i uruchamiała nóż w plecy. Poprawka (BŁĄD FAŁSZYWY w kandydacie, naprawiony tutaj): w `gra/src/main.ts` nowa funkcja `countKnifeWarsForPlayer(playerId, aiId)` liczy wojny gracza z wykluczeniem: tej AI (`aiId`), barbarzyńców (`isBarbarian`) i rebeliantów (`REBEL_FACTION_OWNER_ID`). `diploKnifeInBackAllowed` używa jej zamiast `countActiveWarsForOwnerExcludingBarbarians`. Zmiana dotyczy tylko reguły noża; reszta (R1/R2, limity wojen, hamulec) bez zmian. Kontrakt źródła i wykluczenie rebeliantów sprawdza guard test.

Notatka Evaluatora 4 (Z6, opcjonalne ostrzeżenie dla gracza): NIE WDROŻONE, dopuszczone dispatchem. Bez zmian.

## ZMIANY/COMMIT
- `gra/src/main.ts`: nowa funkcja `countKnifeWarsForPlayer` (z wykluczeniem AI, barbarzyńców i rebeliantów); `diploKnifeInBackAllowed` używa jej. Import `REBEL_FACTION_OWNER_ID` i `isBarbarian`/`countActiveWarsExcluding` był już w pliku.
- `gra/tools/diplo-war-peace-main-guard-test.cjs`: D7 przepisane na ścieżkę noża; nowy kontrakt wiringu (4 argumenty + wykluczenie rebeliantów) i mutacje wiringu.
- `gra/tools/diplo-tick-war-brake-test.cjs`: l.46 wzmocniona o wiring wojen gracza i siły gracza.
- `dyspozycje/autobot/runs/R-WEB-DIPLO-ZERO-TRUST-WEAKER-AI-KNIFE-IN-BACK-Q1/30-obrona-claude.md` (ten raport).
- Allowlista zachowana: nie zmieniono `gra/src/game/diplomacy-knife-in-back.ts`, JSON-ów ani wiki. `git diff --stat` przed commitem: 3 pliki kodu/testów + raport.

## TESTY (liczby z surowego wyjścia, worktree po poprawkach)
- `node tools/diplo-war-peace-main-guard-test.cjs`: 41 pass / 0 fail (kandydat r1: 34/1; baza: 35/0 wg Evaluatora).
- `node tools/diplo-tick-war-brake-test.cjs`: 51 pass / 0 fail (zgodnie z bazą).
- `node tools/diplo-knife-in-back-test.cjs`: 119 pass / 0 fail.
- `node tools/diplo-war-declare-zero-trust-test.cjs`: 45 OK, 0 FAIL (zgodnie z Evaluatorem; dispatch podawał 43/0 jako próg, stan bazy 45).
- `node tools/diplo-tick-war-brake-mutation-test.cjs`: 17 pass / 0 fail.
- `node tools/wiki-rules-text-guard-test.cjs`: GREEN 18 PASS, 3 PASS, 0 FAIL.
- `node tools/diplo-war-peace-d7-test.cjs`: 8 pass / 0 fail.
- `node tools/diplo-war-peace-sim-test.cjs`: 25 pass / 0 fail.
- `node tools/diplo-war-peace-gate-test.cjs`: 24 pass / 0 fail.
- `npx tsc --noEmit` (w gra/): jedyny błąd to przedistniejący `src/ui/eventViewport.ts(38,24)` TS2488 (znany, nie z tego tematu).
- Nie uruchamiano: `npm run build`/`dev`/`export-data` (zakaz). Nie zmieniano `wikiBundle.json` (poprawka nie dotyka tekstów).
- Testy z zapisem PNG do runs/*/evidence: nie uruchamiano.

NIE ZMIERZONO: zachowanie end-to-end w żywej grze (wypowiedzenie przez AI, karta zdarzeń, komunikat) — wymaga harnessu live; zapis/wczytanie licznika (AISAVEDIV) — poza zakresem tej rundy; mutacja wiringu w samym pliku main.ts przez pełny silnik (test źródłowy, nie wykonawczy).

## BLOKADY
Brak infrastrukturalnych. Zakres zmian mieści się w allowliście dispatchu.

## DO WŁAŚCICIELA (ZAŁOŻENIA, do potwierdzenia)
- „Gracz prowadzi wojnę z inną cywilizacją” = wojny z cywilizacjami (AI/gracz), bez barbarzyńców (-1) i rebeliantów (-99), bez tej AI. Rebelianci nie są cywilizacją (zgodnie z dispatchem); w r1 byli błędnie liczeni.
- Ostrzeżenie Z6 dla gracza nie wdrożone (opcjonalne).

RUNDY: 2/5 (obrona po r1 FAIL)
NASTĘPNY KROK: Evaluator r2 (ponowna ocena kandydata po poprawkach; sprawdzić commit obrony r2 i wynik guard testu 41/0).
DEPLOY/PUSH: NIE WYKONANO
