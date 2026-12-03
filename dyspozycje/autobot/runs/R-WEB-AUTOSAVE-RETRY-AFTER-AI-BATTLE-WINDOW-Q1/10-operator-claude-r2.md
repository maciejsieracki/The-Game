STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AUTOSAVE-RETRY-AFTER-AI-BATTLE-WINDOW-Q1
GOAL: rozstrzygnąć, czy autozapis rotacyjny w ogóle bywa pomijany przez okno ataku AI; jeśli nie, nie dodawać ponowienia (zero zmian gry).
ZMIANY-COMMIT: runda 2, baza 63eb95cce, kandydat rundy 1 8c6d58520. Gra: gra/src/main.ts przywrócony do stanu bazy 63eb95cce (zero zmian w grze = dowód braku potrzeby). Testy: gra/tools/save-block-ai-attack-window-test.cjs przywrócony do bazy; gra/tools/autosave-retry-ai-window-test.cjs usunięty (testował wyłącznie ponowienie, którego nie ma). Zostaje gra/tools/autosave-retry-ai-window-live.cjs jako narzędzie pomiaru (zlicza linie [Autosave]). Raport: dyspozycje/autobot/runs/R-WEB-AUTOSAVE-RETRY-AFTER-AI-BATTLE-WINDOW-Q1/10-operator-claude.md (poprzednia wersja rundy 1 dostępna w historii git).

ROZSTRZYGNIĘCIE (pytanie pierwsze): pominięcie autozapisu przez okno ataku AI NIE zachodzi w realnej sekwencji gry. Temat do zamknięcia jako "brak potrzeby".

DOWÓD Z KODU (gra/src/main.ts, baza 63eb95cce):
1. runWorldEndTurn() start: linia 44174. Wejście chronione przez canPlayerInitiateEndTurn() (ok. 44006: blokada gdy aiTurnAwaitingBattle || aiCmdResume; endTurnInProgress). Flagi okna są zerowe w chwili wejścia w EOT.
2. turn++: linia 44176.
3. JEDYNE wywołanie doRotatingAutosave() w grze: linia 44249 (EOT, PRZED fazą AI). Między 44175 a 44249 brak await i brak ustawienia aiTurnAwaitingBattle/aiCmdResume (sprawdzone grepem).
4. Faza AI: runAiPhase() linia 49484, w obrębie runWorldEndTurn. Okno otwiera się dopiero tam: aiCmdResume = {...} i aiTurnAwaitingBattle = true, linie 49029-49035, gdy AI atakuje gracza z realną obroną gracza.
5. Następny autozapis EOT (tura T+1) następuje dopiero po zakończeniu tury gracza, czyli po zamknięciu okna (guard z pkt 1 nie przepuszcza EOT przy otwartym oknie).
6. Pozostałe zapisy flag: czyszczenie 10562/10563, 43794/43813, 44156; wznowienie 46488; 34422 (forceAiTurnAwaitingBattleForTest, WYŁĄCZNIE hak testowy, nie realna sekwencja, więc nie użyty jako dowód).
Wniosek: w chwili autozapisu EOT okno jest zamknięte z konstrukcji. Gałąź isSaveBlockedByAiAttackWindow w doRotatingAutosave (ok. 43516) jest martwa w realnym przebiegu, a ponowienie (autosaveRetryPendingTurn) to martwy kod. Zgodne z podejrzeniem FC.

POMIAR ŻYWY (Chromium /usr/bin/google-chrome; bundle vite z worktree (kandydat 8c6d58520) i z git archive 63eb95cce (baza); harness gra/tools/autosave-retry-ai-window-live.cjs; scenariusz war; ziarno 4242; Trudny, koszty Wysoki, civTypesCount=14, battleAlwaysManual=true; 8 tur; surowe wyniki w scratchpadzie: live-base-war-4242.json, live-cand-war-4242.json):
| metryka | baza 63eb95cce | kandydat 8c6d58520 |
| tury przeprowadzone | 8 (2..9) | 8 (2..9) |
| zapisy autozapisu (autosave-1) | 1 (tura 2) | 1 (tura 2) |
| pominięcia przez OKNO ataku AI | 0 | 0 |
| pominięcia "bitwa na ekranie" | 7 (tury 3-9) | 7 (tury 3-9) |
| ponowienia po oknie | 0 | 0 |
| podwójne zapisy tej samej tury | 0 | 0 |
Zero pominięć przez okno ataku AI w obu wersjach, zgodnie z wnioskiem z kodu. Scenariusz control NIE_ZMIERZONO w tej rundzie: ścieżka okna nie występuje, więc kontrola nie rozstrzyga nic nowego.

UWAGA (poza tematem, zgłoszona do UWAGI): w harnessie od tury 3 do 9 autozapis pada z powodem "bitwa na ekranie" (isSaveBlockedByBattle), mimo że każda bitwa przedbitewna jest klikana na auto. Wygląda na to, że stan bitwy na ekranie nie czyści się po pierwszej bitwie przy battleAlwaysManual. Może być artefaktem harnessu, a może realnym problemem (autozapis nie działa przez wiele tur po bitwie). NIE_ZMIERZONO dlaczego.

BRAMKI: tsc --noEmit rc=0 (w tej rundzie). Pozostałe bramki (logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, battle-save-disabled 8/0, pre-battle-save, save-block-pre-capital 26/0, save-block-ai-attack-window REAL_FAIL=0 MUTANT_FAIL=0) NIE_ZMIERZONO w tej rundzie: gra/src/main.ts i save-block-ai-attack-window-test.cjs są bit-identyczne z bazą 63eb95cce, więc ich wynik zależy od bazy, nie od tej rundy. Nie uruchamiałem ich ponownie.
Test żywy czerwony→zielony: nie dotyczy, bo nie ma zmiany gry. Dowodem braku potrzeby są sekwencja kodu i tabela pomiaru.

BLOKADY: brak.
RUNDY: 2/5. Rozstrzygnięcie: brak potrzeby. Temat zamykany przez orkiestratora po Final Control.
NASTĘPNY KROK: Final Control sprawdza, czy zamknięcie "brak potrzeby" zgadza się z dowodem (sekwencja 44174-49484 i tabela). Orkiestrator decyduje o wątku "bitwa na ekranie" z UWAG.
UWAGI-DLA-ORKIESTRATORA: (1) stan "bitwa na ekranie" blokuje autozapis od tury 3 w harnessie; warto zbadać, czy to artefakt harnessu, czy realny błąd autozapisu po bitwie gracza. (2) Kod rund 1 i 2 (flaga autosaveRetryPendingTurn) nie trafia do gry po przywróceniu do bazy. (3) Nie przeprowadzono audytu ścieżki wczytania pod kątem ustawiania flag okna.
DEPLOY/PUSH: NIE WYKONANO
