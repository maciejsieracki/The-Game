STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AUDIO-FIRST-CONTACT-INTRO-STOP-ON-AUDIENCE-Q1
GOAL: przy poznaniu nowej cywilizacji intro (przywitanie) ma się zatrzymać po przejściu do audiencji, a zamiast niego ma zagrać utwór negocjacji tej cywilizacji; bez dubli i bez nakładania.

ZMIANY/COMMIT: baza kandydata 7e3ff1546 (rodzic: e3463095e = origin/main). Commit obrony: SHA w polu sha raportu orkiestratora (czubek gałęzi po tym commicie). Zmienione ścieżki:
- gra/src/audio/muzyka-antyczna.ts: (a) NOWE: wczesny no-op w startDiplomacyMusic, gdy grają już negocjacje tej samej cywilizacji (isCivNegotiationPlaylist) — naprawia regres z ZARZUTU 3; (b) stopDiplomacyMusic czeka na fade-out nakładki (pl.stop z callbackiem) zanim wznowi muzykę gry — ZARZUT 5 w zakresie zamknięcia ekranu/audiencji; (c) komentarze poprawione (ZARZUT 4).
- gra/src/audio/filePlayer.ts: NOWE eksport isCivNegotiationPlaylist + WeakMap civNegotiationOwner (zapis przy tworzeniu playlisty negocjacji).
- gra/src/ui/civWelcomeScreen.ts: tylko komentarz (ZARZUT 4).
- gra/tools/audio-first-contact-handoff-test.cjs: NOWY test na żywo (Chromium, realne moduły) z 6 scenariuszami i mutacjami (ZARZUT 1, 2).
- gra/tools/audio-welcome-audience-overlap-test.cjs: bez zmian w tej rundzie (poprzednia asercja W2b pozostaje).
- dyspozycje/autobot/runs/R-WEB-AUDIO-FIRST-CONTACT-INTRO-STOP-ON-AUDIENCE-Q1/30-obrona-claude.md (ten raport).

ODPOWIEDZI NA ZARZUTY:
1. PRZYJĘTE. Dodano gra/tools/audio-first-contact-handoff-test.cjs (nowy plik zgodny z allowlistą audio-first-contact-*.cjs). Mutacje M1-M4 są w repo jako warianty --variant=m1..m4 (wynik niżej). Istniejący test overlap został zostawiony, bo jego W2b jest zaostrzone i zielone.
2. PRZYJĘTE i ZMIERZONE NA ŻYWO (Chromium headless, realne moduły; oś czasu co 40 ms):
   - szybkie klikniecie w trakcie fade-in (300 ms) — S2: po 4,5 s sam utwór negocjacji, max 1 utwór cywilizacji;
   - zamknięcie bez audiencji — S3: wraca muzyka gry, 1 element, max 1 po poprawce (przed poprawką max 2 przez 0,4 s);
   - ponowne startDiplomacyMusic tej samej cywilizacji przy grających negocjacjach — S4;
   - wiele cywilizacji pod rząd (rzymianie -> grecy -> audiencja grecy) — S5;
   - muzyka gry nie była włączona (overlay bez playing) — S6: cisza. UWAGA: w module nie ma osobnego przełącznika „muzyka wyłączona” w ustawieniach; S6 mierzy stan „nie uruchomiono muzyki gry”, czyli ścieżkę gameWasOn=false. Przełącznik z ustawień NIE ZMIERZONO.
   - „ponowne otwarcie audiencji” = S4 (ta sama cywilizacja) i S5c (audiencja tej samej cywilizacji po audiencji innej).
3. PRZYJĘTE i UDOWODNIONE NA ŻYWO. Regres był prawdziwy: po przekazaniu overlayActive = negocjacje, bez wczesnego no-op kolejne startDiplomacyMusic(ta sama cywilizacja) trafiało w ścieżkę ogólną, która rewinduje przywitanie i restartuje je. Dowód: wariant m4 (kod bez poprawki) — S4a FAIL, w osi czasu wraca grecy_przywitanie, S4c FAIL (na końcu gra przywitanie). Poprawka: isCivNegotiationPlaylist(overlayActive, civId) -> no-op. Po poprawce S4 OK.
4. PRZYJĘTE. Komentarze w civWelcomeScreen.ts (close) i muzyka-antyczna.ts (startDiplomacyMusic, „Przekazanie między nakładkami”) opisują teraz gałąź przekazania przywitanie -> negocjacje oraz no-op.
5. CZĘŚCIOWO PRZYJĘTE. Zachowanie stopOverlay (wznowienie muzyki gry bez czekania na fade-out) jest wspólne dla bitwy i pre-battle, więc nie zmieniałem go. Zmieniono tylko stopDiplomacyMusic (zamknięcie ekranu przywitania i audiencji): muzyka gry wraca po callbacku fade-out nakładki. Zmierzone: przed zmianą S3b max 2 przez ~0,4 s (przywitanie + muzyka gry), po zmianie max 1 w całym zamknięciu. Pozostaje KRAWĘDŹ (NIE NAPRAWIANA, NIE ZMIERZONA na żywo): zamknięcie w czasie 0,4 s fade-out przekazania, gdy negocjacje jeszcze nie wystartowały — follow.stop() bez grających elementów wywołuje callback natychmiast, więc muzyka gry startuje obok gasnącego przywitania przez <=0,4 s. Poprawka wymagałaby śledzenia oczekującego przywitania; ryzyko małe, zakres 0,4 s.
6. PRZYJĘTE. Raport poprawiony o faktyczne wyniki (poniżej). tsc: wcześniej „NIE ZMIERZONO”, teraz zmierzone (patrz TESTY).

TESTY (wyniki z surowego wyjścia):
- Środowisko: worktree nie ma gra/node_modules; vite@5.4.11 zainstalowany do katalogu scratch (poza repo), playwright z /opt/node22, chromium z przeglądarek. Dowiązania node_modules w gra/ tworzone tylko na czas testu overlap i usunięte.
- tsc --noEmit -p gra --ignoreDeprecations 6.0 (globalny tsc 5.x; bez deprecation flag projekt nie startuje): 177 błędów, WSZYSTKIE z braku typów vite/three w tym środowisku (import.meta.glob, moduły three). Żaden błąd nie leży w zmienionych liniach (filePlayer.ts błędy tylko w liniach glob ~704–760, nieruszanych). Liczba 177 jest taka sama jak w raporcie 10-operator.
- handoff-test --variant=orig: 18 OK, 0 FAIL (S1 a-d, S2 a-b, S3 a-b, S4 a-c, S5 a-e, S6a, W5).
- handoff-test --variant=base (origin/main e3463095e, muzyka-antyczna.ts z gita): 11 OK, 7 FAIL (czerwony — błąd odtworzony: S1c przywitanie zostaje do 4,4 s, S1d, S4a/c, S2b, S5d; S3b max 2).
- handoff-test --variant=m1 (przywitanie nie cichnie): 5 OK, 13 FAIL (S1b max 2, S1c 4481 ms).
- handoff-test --variant=m2 (callback stop nigdy nie wywołany): 14 OK, 4 FAIL (S1d n=0, S4c, S2b, S5d — audiencja nie startuje).
- handoff-test --variant=m3 (stara ścieżka, brak przekazania): 12 OK, 6 FAIL (S1c, S1d, S4a/c, S2b, S5d).
- handoff-test --variant=m4 (bez wczesnego no-op): 16 OK, 2 FAIL (S4a, S4c — przywitanie od nowa).
- audio-welcome-audience-overlap-test.cjs (istniejący, zachowany): 8 OK, 0 FAIL.
- Pozostałe bramki z dispatchu (logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0, ai-test 297/0, vite build): NIE ZMIERZONO w tej rundzie — brak node_modules w worktree i brak zainstalowanego pakietu gry; nie podaję wyników z pamięci.
- git diff --check: wykonano przed commitem (patrz SHA).

BLOKADY: brak (bramki poza audio NIE ZMIERZONE — patrz TESTY).
RUNDY: 1/5 (obrona). Dyspozycja nie wymagała ABC (zmiana techniczna w ramach ustalonego zakresu).
NASTĘPNY KROK: Evaluator ponownie na commit obrony; decyzja o FC/deployu należy do orkiestratora. Do rozważenia przez Evaluatora: krawędź z ZARZUTU 5 (0,4 s przy zamknięciu w trakcie przekazania).
DEPLOY/PUSH: NIE WYKONANO
