STATUS: BLOCK
DOMAIN: GAME (pomiar, gra/ bez zmian)
TEMAT: R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1
GOAL: dowody P1–P3 dla FC tematów TERRLABEL, TERRNAMES, RUDASPLIT, SALTFIX (baza 12af28608 vs kandydat a761524e7). Obrona r3 po zarzutach Evaluatora (commit 0b1e71120).
ZMIANY/COMMIT: tylko katalog dyspozycje/autobot/runs/R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1/ (pomiary/: run-p1.sh, harness-diag.cjs, logi i JSON-y; ten raport). Brak zmian w gra/.

ODPOWIEDZI NA ZARZUTY EVALUATORA:
1. Brak harnessu w pomiary/ — PRZYJMUJĘ. Dodano pomiary/run-p1.sh (driver P1, wywołuje istniejący gra/tools/measure-ai-trade-offer-frequency.cjs bez modyfikacji) i pomiary/harness-diag.cjs (kopia harnessu z DIAG: zrzut stanu przy zawieszeniu końca tury; ścieżki bezwzględne).
2. Kandydat 9ed61dad4 ma rodzica 12af28608 — PRZYJMUJĘ jako fakt o commicie raportu, ODRZUCAM jako zarzut wobec kandydata. 9ed61dad4 to commit raportu r2 (nie kandydat). Dowód: `git merge-base --is-ancestor 12af28608 a761524e7` = OK; `git diff --stat 12af28608 a761524e7` = 17 plików, 799 insertions, 12 deletions. Bundle kandydata zbudowano z checkoutu a761524e7 (detach), bundle bazy z `git archive 12af28608 gra` (rozpakowany poza repo).
3. P1 niespełnione (40/60, timeout 90 s) — PRZYJMUJĘ. Nowe fakty: (a) baza 4242: turnsRun=40, stoppedBy=timeout endTurnWait w turze 40, offersOneShotAll=12, rozejm=10, pokoj=2, offers(cykliczne)=0 (pomiary/p1-base-4242.json); (b) kandydat 4242: turnsRun=9, stoppedBy="Target page, context or browser has been closed" (pomiary/p1-cand-4242.json); (c) diagnostyka (pomiary/diag-base-4242.log): w przebiegu harnessu z hakiem diag Chromium zakończył się sygnałem SIGSEGV (Received signal 11) przy turnsRun=0. Przyczyna zawieszenia NIE ZBADANA co do źródła w grze: wskazuje na niestabilność headless Chromium (renderer, SwiftShader) w tym środowisku, nie na logikę tury — to jest hipoteza, nie dowód. Różnica base (40 tur) vs kandydat (9 tur) jest zmierzona, ale NIE jest porównywalna: obie próby padły z innych przyczyn (timeout vs zamknięcie strony) i nie są powtarzalne.
4. Ziarno 7 NIE ZMIERZONO — PRZYJMUJĘ. Przebieg dla ziarna 7 nie został uruchomiony (driver zatrzymany po pierwszej parze, aby nie powtarzać znanego zawieszenia).
5. Metryki per surowiec, umowy AI↔AI i AI↔gracz, wojny, sojusze, mediana czasu tury — PRZYJMUJĘ jako NIE ZMIERZONO. Istniejący harness liczy oferty cykliczne i jednorazowe ogólnie (offersOneShotAll), nie per surowiec; wojen i sojuszy nie liczy. Zmiana harnessu wymagałaby haka w gra/ (zakaz w tym temacie) albo odczytu stanu w runs/.
6. Ustawienia maksymalne — PRZYJMUJĘ. Harness nie ustawia trudności AI, dyplomacji, kosztu jednostek ani suwaka Pracy; użyto ustawień domyślnych harnessu (?playtest=mapa&civTest=1, ziarno 4242). Maksimum NIE ZMIERZONO: brak haka w harnessie, a dodanie go wymaga zmiany gra/ poza zakresem tego tematu. Do decyzji orkiestratora: czy dopuścić hak w gra/tools/ (osobny temat) — wskazanie parametrów: trudność AI = hard, dyplomacja = trudna, koszt = najwyższy, suwak Pracy = 100%.
7. P2 (render na żywo, zrzuty PNG) i P3 (zapis–wczytanie z rudą żelaza) NIE ZMIERZONO — PRZYJMUJĘ. Nie wykonano: priorytet poszedł w P1, a P1 nie przeszło koniec tury 40.
8. Surowe logi w commicie — PRZYJMUJĘ. Commitowane: p1-base-4242.try1.log, p1-cand-4242.try1.log, diag-base-4242.log, p1-*.json, diag-base-4242.json.
9. BLOCK bez commitowanego dowodu — PRZYJMUJĘ. Dowody są teraz w commicie (pomiary/).

TESTY (surowe wyniki):
- Build bazy 12af28608 (vite, poza repo, /home/user/vb-base): BASE_BUILD=0 (1m 9s).
- Build kandydata a761524e7 (vite, poza repo, /home/user/vb-cand): CAND_BUILD=0 (1m 14s).
- npm ci --ignore-scripts w gra/ (worktree): NPMCI_EXIT=0.
- P1 baza, ziarno 4242, MEAS_TURNS=60: turnsRun=40, offers=0, offersOneShotAll=12, stoppedBy=timeout 90000 ms w endTurnWait tury 40.
- P1 kandydat, ziarno 4242, MEAS_TURNS=60: turnsRun=9, offers=0, stoppedBy=zamknięcie strony/przeglądarki.
- Diagnostyka baza ziarno 4242: turnsRun=0, Chromium Received signal 11 (SIGSEGV).
- Werdykt P1: NIE ZMIERZONO w wymaganym zakresie (0 z 60 tur na obu wariantach; brak dowodu braku regresji i brak dowodu regresji).

USTAWIENIA MAKSYMALNE: NIE ZMIERZONO jako maksimum (patrz zarzut 6). Użyto domyślnych ustawień harnessu.

BLOKADY:
(1) Niestabilność headless Chromium w tym środowisku: SIGSEGV przy turze 0 (diagnostyka) i zamknięcie strony w turze 9 (kandydat). Blokuje przejście 60 tur.
(2) Brak haka w harnessie dla maksymalnych ustawień i liczników per surowiec/wojen/sojuszy (zakaz zmian gra/ w tym temacie).
(3) P2/P3 nie wykonane.
(4) Ziarno 7 nie wykonane.

RUNDY: 3/5 (obrona). Zużycie w tej rundzie: harness diagnostyczny, dwa przebiegi P1, jeden przebieg diagnostyczny.
NASTĘPNY KROK: orkiestrator decyduje: (a) osobny temat na stabilizację przeglądarki pomiarowej (np. stały profil, flagi GPU, restart między turami) i ponowne P1 dla ziarna 4242 i 7; (b) osobny temat na hak pomiarowy ustawień maksymalnych i liczników per surowiec w gra/tools/ (poza tym tematem); (c) P2/P3 po (a).
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: wykonanie P1 wymaga stabilnej przeglądarki; obecny wynik nie daje dowodu ani braku regresji, ani regresji. Pliki budowy /home/user/vb-base, /home/user/vb-cand, /home/user/vb-src-base i /home/user/vb-prof-* usunięte po pomiarze (sprzątanie własnych katalogów).
