STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AUTOSAVE-RETRY-AFTER-AI-BATTLE-WINDOW-Q1
GOAL: rozstrzygnąć, czy autozapis rotacyjny w ogóle bywa pominięty przez okno ataku AI; jeśli nie, zamknąć temat jako "brak potrzeby" bez zmian w grze.
ZMIANY/COMMIT: obrona rundy 2 (kandydat 4bdf18ac5). Gra: gra/src/main.ts BIT-IDENTYCZNY z bazą 63eb95cce (zero zmian w grze, `git diff 63eb95cce 4bdf18ac5 -- gra/src/main.ts` = 0 linii). Zmiana w tej obronie: tylko raport 30-obrona-claude.md. Nie zmieniono gra/tools/ ani kodu gry. Commit: czubek pracy w polu sha.

ODPOWIEDZI NA ZARZUTY EVALUATORA (8db56e25bdc2621493238d84c81198a1af92841e):

1. Numery linii w 10-operator-claude.md nie zgadzają się z kodem kandydata — PRZYJMUJĘ. Zweryfikowane grepem na 4bdf18ac5 (gra/src/main.ts = baza 63eb95cce):
   - canPlayerInitiateEndTurn: definicja 43935; blokada `aiTurnAwaitingBattle || aiCmdResume` w linii 43974 (zob. 43975 komunikat "[EndTurn] blocked: aiTurnAwaitingBattle/resume").
   - runWorldEndTurn: definicja 44141.
   - turn++: linia 44167.
   - JEDYNE wywołanie doRotatingAutosave(): linia 44216 (`void doRotatingAutosave().catch(...)`, w bloku `if (turn % getAutosaveFrequency() === 0)`).
   - doRotatingAutosave: definicja 43468; sprawdzenie isSaveBlockedByAiAttackWindow() ok. 43488 (komunikat "[Autosave] pomijam -- okno ataku AI otwarte"); w treści przed tym sprawdzeniem nie ma `await`, więc odczyt flag jest synchroniczny z wywołaniem w 44216.
   - runAiPhase: definicja 46454 (wewnątrz runAiPhaseThenFlush 46439); wywołanie `await runAiPhase()` w 49451; ustawienie aiCmdResume = {...} w 48996 i aiTurnAwaitingBattle = true w 49002.
   Wcześniejsze numery w raporcie operatora (44174, 44176, 44249, 49484, 49029-49035, ~43516) były przesunięte o ok. 33 linie i są tu zastąpione powyższymi. Wniosek bez zmian.

2. Pomiar żywy nie obserwuje okna ataku AI — PRZYJMUJĘ w części, ODRZUCAM wniosek, że okno się nie otwierało. Dowód:
   - Harness zapisuje pole `windows` na podstawie widocznego okna przedbitewnego (przycisk `.pb-btn[data-act="auto"]`) w trakcie endTurn. W przebiegu wojny (ziarno 4242, 8 tur, pliki poniżej) `windows` = [{"turn":1}]: okno przedbitewne WYSTĄPIŁO podczas EOT 1→2, a autozapis tury 2 został wykonany w tym samym EOT (`[Autosave] rotacyjny slot=autosave-1 tura=2`). Zgodnie z kolejnością kodu (44216 przed 49451) autozapis wykonał się przed otwarciem okna. Kolejność tę potwierdza kod, nie sam log.
   - Harness NIE obserwuje flagi aiTurnAwaitingBattle (zmienna lokalna w closure, niedostępna z zewnątrz bez zmiany gry), więc nie dowodzi bezpośrednio jej stanu w chwili każdego autozapisu. Dlatego "0 pominięć przez okno" jest dowodem pomocniczym; głównym dowodem jest kod (sekwencja poniżej).

3. Bramki poza tsc nie były zmierzone przez operatora rundy 2 — PRZYJMUJĘ i NAPRAWIONO: wszystkie bramki zmierzone na 4bdf18ac5 (gra/node_modules: npm ci --ignore-scripts, 71 pakietów).
   Surowe wyniki (ostatnie linie wyjścia, rc=0 wszystkie):
   - tsc --noEmit: rc=0 (bez komunikatów błędów).
   - logic-test: "LOGIC OK (213/213)".
   - tech-tree-test: "20 pass, 0 fail".
   - research-test: "PASSED: 33 / FAILED: 0 / TOTAL: 33 ALL GREEN".
   - unit-replace-test: "WSZYSTKIE TESTY ZIELONE (21/21)"; 0 linii FAIL.
   - combat-test: "COMBAT TEST: 6/6 pass".
   - unit-power-test: "unit-power-test: 6 pass, 0 fail".
   - battle-save-disabled-test: "Wynik: 8 PASS / 0 FAIL".
   - pre-battle-save-test: "pre-battle-save-test: OK".
   - save-block-pre-capital-test: "save-block-pre-capital: PASS=26 FAIL=0".
   - save-block-ai-attack-window-test: "save-block-ai-attack-window: REAL_FAIL=0 MUTANT_FAIL=0".
   Wynik dla bramek jest zgodny z bazą, bo gra/src jest bit-identyczny z 63eb95cce.

4. Scenariusz kontrolny (control) NIEZMIERZONY — PRZYJMUJĘ i NAPRAWIONO. Uruchomiony na tym samym bundlu, ziarno 4242, 8 tur, control:
   - tury 2..9 → autozapisy slot autosave-1..autosave-8 z tura=2..9, po jednym na turę;
   - pominięć 0; ponowień 0; podwójnych zapisów tej samej tury 0; brak linii "okno ataku AI".

POMIARY (bundle kandydata 4bdf18ac5 = bundle bazy, bo gra/src identyczny; Chromium /usr/bin/google-chrome; harness gra/tools/autosave-retry-ai-window-live.cjs; Rzymianie, Trudny, koszty Wysoki, civTypesCount=14, battleAlwaysManual=true, mapa Standardowy, ziarno 4242, 8 tur; poziom maksymalny ustawień jak w dispatchu):
| metryka | war (ziarno 4242) | control (ziarno 4242) |
| tury przeprowadzone | 8 (2..9) | 8 (2..9) |
| zapisy autozapisu | 1 (tura 2) | 8 (tury 2..9) |
| pominięcia przez OKNO ataku AI | 0 | 0 |
| pominięcia "bitwa na ekranie" | 7 (tury 3..9) | 0 |
| ponowienia | 0 (brak kodu ponowienia) | 0 |
| podwójne zapisy tej samej tury | 0 | 0 |
Pliki surowe (scratchpad): /tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/live-cand-war-4242.json, live-cand-control-4242.json (logi *.log obok).
Nie zbudowano osobno bundla bazy 63eb95cce, bo gra/src jest identyczny z kandydatem (ten sam wynik z definicji).
Maksymalny poziom ustawień: Trudny (barbariansLevel trudny, diplomacyWarLevel trudna, kulturaReligiaLevel trudny) i koszty Wysoki (kosztJednostekPace wysoki) oraz civTypesCount=14 — wg harnessu uznane za maksymalne dla tych suwaków; NIE_ZMIERZONO inne kombinacje.

ROZSTRZYGNIĘCIE (sekwencja z kodu, gra/src/main.ts bazy 63eb95cce = kandydat):
1. Wejście w EOT chronione canPlayerInitiateEndTurn (43935): przy aiTurnAwaitingBattle lub aiCmdResume != null zwraca false (43974). Więc EOT nie startuje przy otwartym oknie.
2. runWorldEndTurn (44141): turn++ w 44167.
3. Jedyny autozapis rotacyjny: doRotatingAutosave() w 44216. Sprawdzenie okna (ok. 43488) odbywa się synchronicznie, przed jakimkolwiek await w tej funkcji (43468-43488 nie zawiera await), a 44216 jest przed fazą AI.
4. Faza AI: runAiPhase (46454), wywołanie 49451. Okno otwiera się dopiero tam: aiCmdResume (48996) i aiTurnAwaitingBattle = true (49002).
5. Następny autozapis (tura T+1) następuje w kolejnym EOT, czyli po zamknięciu okna (punkt 1 blokuje EOT przy otwartym oknie).
Wniosek: w realnej sekwencji gry okno ataku AI NIE jest otwarte w chwili autozapisu EOT. Gałąź isSaveBlockedByAiAttackWindow w doRotatingAutosave jest w realnym przebiegu nieosiągalna (zabezpieczenie na wypadek przyszłych zmian kolejności). Pominięcie przez okno nie zachodzi, więc ponowienie jest zbędne.
Zgodnie z dispatchem (rozstrzygnięcie a): gra/src/main.ts pozostaje w stanie bazy, zero zmian w grze, dowód = sekwencja kodu + pomiar.

KRYTERIUM BINARNE:
- tabela baza vs kandydat: identyczna (gra/src bit-identyczny); liczby w tabeli POMIARY.
- (a) zero zmian gry z dowodem braku potrzeby: SPEŁNIONE (diff gra/src = 0 linii; sekwencja z kodu; pomiar war/control bez pominięć przez okno).
- bramki: tsc, logic 213, tech-tree 20, research 33, unit-replace 21/21, combat 6/6, unit-power 6/0, battle-save-disabled 8/0, pre-battle-save OK, save-block-pre-capital 26/0, save-block-ai-attack-window REAL_FAIL=0 MUTANT_FAIL=0: wszystkie zielone (zob. zarzut 3).
- zapis w oknie odrzucony (saved=false) i format zapisu bez zmian: nietknięte (kod gry bez zmian).

BLOKADY: brak dla rozstrzygnięcia "brak potrzeby". Zastrzeżenie: wniosek opiera się na kodzie i na pomiarze, który nie obserwuje flagi okna bezpośrednio (zarzut 2).
RUNDY: 2/5; ostatni werdykt Evaluatora: FAIL (rozpatrzony zarzut po zarzucie). Decyzja wymagana: brak; to rozstrzygnięcie inżynierskie, bez wpływu na grę (brak zmiany zachowania gry).
NASTĘPNY KROK: Evaluator i Final Control sprawdzają zamknięcie "brak potrzeby" wobec sekwencji 43935/44167/44216/49002 i tabeli pomiarów. Integracja/zamknięcie tematu po FC przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
1. POZA ZAKRESEM, nie naprawiane: w harnessie autozapis jest pomijany przez "bitwa na ekranie" (isSaveBlockedByBattle = isBattleSceneOpen() || isPostBattleSummaryOpen()) od tury 3 do 9 w przebiegu wojny, mimo że każda bitwa jest klikana na auto; w kontroli tego nie ma. Może być artefaktem harnessu, a może realnym błędem (autozapis nie działa przez wiele tur po bitwie). Zalecany osobny temat diagnostyczny; nie integrować z tym tematem.
2. Gałąź ponowienia z rund 1 i 2 (autosaveRetryPendingTurn) NIE jest w kandydacie 4bdf18ac5. Kod rundy 1 (098201b64) jest tylko w historii gita.
3. Zamknięcie "brak potrzeby" nie zmienia gry; jeśli orkiestrator chce, może zamknąć temat bez integracji kodu.
4. Plik gra/tools/autosave-retry-ai-window-live.cjs (z rundy 2) zostaje jako narzędzie pomiaru; zlicza tylko linie [Autosave] i pole windows.
