STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1
GOAL: runda 2 -- (1) rozstrzygnąć #4/#5 (zegar ścienny 8 s w main.ts): kiedy się uruchamia i czy zmienia przebieg; (2) naprawić klasę A tylko z dowodem; (3) #18 Worker vs wątek główny.
ZMIANY-COMMIT: brak zmian w kodzie gry (gra/src, gra/tools nietknięte). Commit zawiera wyłącznie ten raport. Baza: 711f8bf5a (kandydat r2 = obrona r1; kod gry identyczny z e2c45b6ab).
TESTY: bramki NIE URUCHOMIONO -- brak zmian kodu. npm ci --ignore-scripts w worktree wykonany (71 pakietów, OK), ale nie uruchomiono Chromium ani harnessu: NIE ZMIERZONO hash A=B dla #4/#5 ani #18 (zob. BLOKADY).
BLOKADY: (1) NIE ZMIERZONO liczby uruchomień zegara w ≥6 przebiegach (ziarna 4242, 1337): na bazie 711f8bf5a nie ma harnessu end-turn z kolejką odłożonych bitew (gra/tools/live-harness-endturn.cjs nie istnieje; LIVEHARN #304 nie wszedł na ten branch); (2) #18 NIE ZMIERZONO: na bazie nie ma gra/tools/seed-world-*.cjs ani nondet-*.cjs, a nowego harnessu Worker vs wątek główny nie napisano w tej rundzie; (3) decyzja orkiestratora: naprawa #4 wymaga testu czerwony->zielony przez zegar/opóźnienie, którego bez harnessu nie da się uczciwie przeprowadzić -- NIE NAPRAWIONO.
RUNDY: 2/5
NASTĘPNY KROK: orkiestrator decyduje: (a) zgoda na minimalną poprawkę #4 (propozycja niżej, sekcja "Propozycja naprawy"), z harnessem live do pomiaru A/B; albo (b) zostawić jako ryzyko A z opisanym mechanizmem; (c) osobny temat pomiarowy #18 z harnessem Worker vs wątek główny.
DEPLOY/PUSH: NIE WYKONANO

## 1. Pozycje #4 i #5 -- kiedy zegar się uruchamia (rozstrzygnięcie kodowe, bez pomiaru live)

Ustalenia wg kodu na 711f8bf5a:

**#4 -- main.ts:44147-44155 (healStuckDeferredPreBattleQueueOnEndTurnAttempt)**
- Wywoływana z endActiveHumanTurn() (main.ts:50056, PIERWSZA instrukcja, przed bramką canPlayerInitiateEndTurn) oraz z advanceSeat() (main.ts:50305, przed bramką; warunek: !playtestWalkaActive && !isAwaitingFirstPlayerCity() && !galleryOn && !gameOver). Bramka (main.ts:43962-44010) odrzuca klik przy endTurnInProgress, ale sprzątanie działa PRZED bramką.
- Ścieżka z zegarem wymaga jednocześnie: kolejka odłożonych bitew niepusta; brak isPreBattleOpen, isBattleSceneOpen, isPostBattleSummaryOpen, isDiplomacyAudienceOpen, isArmyMergePanelOpen; oraz oldestPendingAutoPreBattleAgeMs() > 8000 (preBattle.ts:373-375, Date.now() - enqueuedAt).
- Wywołanie flusha (main.ts:44142) jest pomijane przy endTurnInProgress===true. Przy endTurnInProgress===false flush otwiera ekran (flushDeferredAutoPreBattle, preBattle.ts:421-426, zwraca wcześniej tylko przy isPreBattleOpen lub isDiplomacyAudienceOpen, a oba są już wykluczone) i funkcja kończy się na `if (isPreBattleOpen()) return;`. Zatem gałąź z zegarem jest osiągalna praktycznie WYŁĄCZNIE przy endTurnInProgress===true, czyli w trakcie pipeline'u tury świata.
- Kolejka w trakcie pipeline'u: żądanie trafia do kolejki, gdy w chwili showPreBattle (opts.auto) otwarta jest scena/preBattle lub kolejny modal końca tury (isDiplomacyAudienceOpen). Watchdog 50 ms (main.ts:43711-43735) nie flushuje przy endTurnInProgress, więc kolejka czeka na finally endActiveHumanTurn().
- Skutek, gdy zegar zadziała: clearDeferredAutoPreBattleQueue() + aiTurnAwaitingBattle=false + aiCmdResume=null W ŚRODKU trwającej tury -- odłożona bitwa AI przepada, a finally flusha nie ma czego pokazać.
- Warunek czasowy: klik (HUD / skrót N / __eraTestDebug) >8000 ms po wpisie żądania, w trakcie pipeline'u, po zamknięciu modala dyplomatycznego. Im wolniejsza maszyna (dłuższy pipeline), tym większa szansa, że taki klik przypadnie po 8 s. To jest wyraźny mechanizm NIEDETERMINIZMU ZALEŻNEGO OD SZYBKOŚCI MASZYNY (klasa A).
- Częstość w zwykłej grze: NIE ZMIERZONO. Nie wiadomo, czy HUD/skrót N są przyjmowane w trakcie pipeline'u (UI może blokować klik wizualnie, ale wywołanie advanceSeat może dojść innym kanałem).

**#5 -- main.ts:43804-43811 (healStaleEndTurnBlockers, gałąź stuckMs)**
- Warunek: !activeWorldEndTurnPipeline && endTurnInProgress && isTurnTransitionActive() && stuckMs>8000 && !preBattle. Wywoływana z healStaleEndTurnBlockers, która jest wołana z canPlayerInitiateEndTurn (main.ts:43963) i z pętli renderu HUD.
- Dla normalnej tury pipeline ustawia activeWorldEndTurnPipeline, więc gałąź nie działa. Odpala się tylko przy niespójności (endTurnInProgress przeżył pipeline). Jest to bezpiecznik na zawieszenie, nie ścieżka normalnej gry -- klasa B/bezpiecznik wg dyspozycji. Częstość NIE ZMIERZONO (wymaga harnessu).
- Pętla renderu wywołuje gałąź co klatkę, więc przy realnym wycieku stanu zadziała po 8 s niezależnie od maszyny w sensie progu czasu -- też zależne od czasu.

Werdykt #4/#5 (kod, bez pomiaru): #4 jest klasy A i zależy od czasu rzeczywistego w scenariuszu "klik w trakcie pipeline'u, kolejka odłożona, >8 s". Zegar NIE jest bezpiecznikiem na zawieszenie w zwykłej grze, bo w zwykłej grze pipeline kończy się i finally flusha opróżnia kolejkę. Czy scenariusz występuje w zwykłych partiach -- NIE ZMIERZONO.

## 2. Propozycja naprawy #4 (NIE ZASTOSOWANO -- wymaga zgody i testu live)

Minimalna, deterministyczna: w healStuckDeferredPreBattleQueueOnEndTurnAttempt (main.ts ok. 44147) przed sprawdzeniem wieku dodać `if (endTurnInProgress) return;` -- w trakcie pipeline'u nie ruszamy kolejki i aiCmdResume, a sprzątanie zostawiamy finally endActiveHumanTurn() (flush) oraz bezpiecznikowi #5. Efekt: wynik nie zależy od czasu dla tej ścieżki. Ryzyko: jeśli endTurnInProgress utknie na true, kolejka nie zostanie wyczyszczona klikiem -- wtedy działa #5 po 8 s w pętli renderu (tylko gdy activeWorldEndTurnPipeline wyłączony). Test czerwony->zielony: wymaga harnessu (scenariusz: kolejka w pipeline + klik po >8 s przy sztucznym opóźnieniu); bez harnessu nie spełnia kryterium binarnego. Stąd NIE NAPRAWIONO.

## 3. Pozycja #18 -- Worker vs wątek główny (kod, bez pomiaru)

- mapGenAsync.ts:44 `worker = new MapGenWorker()` tworzy NOWY Worker przy każdym wywołaniu generujSwiatInWorker, więc stan modułu w Workerze startuje od zera przy każdej generacji. Wątek główny kumuluje stan między generacjami w sesji.
- Dla pozycji #11 (territory.ts:232, nodesEntrySeq) to różnica wyłącznie nazwy klucza cache: territoryNodesContentId (territory.ts:279-286) jest używane do kluczy pamięci (turn-economy.ts:701-703, main.ts:2922-2923); wynik nie zależy od wartości id. Klasa B, nie wpływa na wynik -- ale nie zbadano wszystkich ścieżek kluczy.
- genWorker.ts przekazuje tylko riverGenEnabled/riverGenPhase; reszta opcji jest w genOpts (CLONE). Na podstawie kodu nie wykryto rozbieżności wejścia.
- Pomiar hash Worker vs wątek główny dla ziaren 123 i 42 (3 ×): NIE ZMIERZONO (brak harnessu na bazie).

## 4. Pozostałe pozycje z tabeli r1

- #1-#3 (SEED1ND): bez zmian, znane, poza tematem.
- #6 (armyMerge.ts:80): bez zmian; klasa B; zmiana wymagałaby zmiany formatu zapisu (SAVE_VERSION zakazany).
- #11: zmieniona klasyfikacja na B (cache identity) -- dowód w sekcji 3.
- #17: zaakceptowane w obronie r1 jako deterministyczne (strumień z ziarna); bez zmian.

## Uwagi dla orkiestratora
- Najważniejsze nowe ustalenie: #4 jest wyzwalane przez klik/skrót w trakcie pipeline'u, a sprzątanie działa przed bramką. Decyzja: zgoda na poprawkę z sekcji 2 + harness live (LIVEHARN) do testu i pomiaru. To jest poprawka klasy A w main.ts, w allowliście rozszerzonej przez orkiestratora dla linii 44147-44155.
- Środowisko: w worktree wykonano npm ci --ignore-scripts (zależności usunięte po sesji, nie są częścią commitu).
