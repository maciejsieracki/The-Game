STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-CAP-ONE-EXTRA-Q1
GOAL: K4 (runda 2) — pomiar 6 partii na MAKSIMUM dyplomacji wojen (diplomacyWarLevel='trudna'): baza 12af28608 vs kandydat 01e3aa9ee; ziarna 4242 i 7 x 60 tur oraz 4242 x 100 tur; tabela + odmowySufituWspolnej. Cel Q124=C: wojen AI<->AI naraz maks. ok. 6 z 28 (kaskada > 8), wspolne wojny zawarte > baza, sojusze AI-AI maks. >= baza.
ZMIANY/COMMIT: brak zmian kodu gry. Wynik pomiaru: runs/R-WEB-DIPLO-AI-SHARED-WAR-CAP-ONE-EXTRA-Q1/pomiary-k4/ (summary.json, state.json, run.log, job.sh, jobs.txt, build-*.log, tabela-zestaw-k4.txt). Commit tej rundy: tylko katalog pomiary-k4/ i ten raport.

ODPOWIEDZI NA ZARZUTY EWALUATORA
1. Zadanie r2 (K4: 6 partii, tabela, licznik odmowySufituWspolnej) — PRZYJMUJE. Wykonane: 6 partii (bez zmian kodu), tabela i liczniki ponizej. Kandydat 01e3aa9ee zbudowany ponownie (nie uzyto starego bundla: scratch cand-gra byl wersja ALLYLIMIT bez sufitu, RÓŻNIŁ SIĘ od 01e3aa9ee w diplomacy-war-limit.ts; zweryfikowane przez porownanie z git show).
2. Blokada "brak harnessu" — PRZYJMUJE. Harness istnieje (runs/R-WEB-DIPLO-AI-ALLIANCES-NONE-FORMED-INSTRUMENTED-DIAG-Q1/pomiary/ na origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 oraz kopia w scratchpad/allylimit-r3). Uzyto kopii ze scratchpad (NIE zweryfikowano bajt-w-bajt z galezia; zapis: skrypt job.sh z pomiary-k4/).
3. Blokada "obciazenie CPU" — CZESCIOWO PRZYJMUJE. Pomiar wykonany (nie odlozony): max 2 kanaly Chromium naraz, load average 10–18 na 4 rdzeniach w trakcie (uptime 17,8 przy starcie, 10,2 na koncu). Bundly zbudowane (vite, poza repo, 23–32 s kazdy). Stan i logi zapisane w pomiary-k4/.
4. Brak readbacku ustawien maksimum — PRZYJMUJE. Readback we wszystkich 6 partiach (summary.json, pole diplomacyWarLevel): "trudna". W readbacku pierwszej partii rowniez kosztJednostekPace="wysoki", difficulty="hard" (Trudny). Liczba cywilizacji: --civ-types 8 (argument harnessu); pelna liczba AI nie zostala osobno odczytana z partii (NIE ZMIERZONO osobno).
5. Brak wnioskow dla orkiestratora — PRZYJMUJE. Wynik ponizej: DECISION_REQUIRED z konfliktem per wariant.

WYNIKI (zestaw.py na surowych summary/jsonl; liczby max = maksimum po turach; odmowy = zliczenia zdarzen, nie unikalne wojny)
| partia | wspolne wojny zawarte | odmowySufituWspolnej (zdarzenia) | sojusze AI-AI maks | wojny AI-AI pary maks (z 28) |
| base 4242 t60 | 0 | — | 0 | 2 |
| cand 4242 t60 | 10 | 4599 | 1 | 7 |
| base 7 t60 | 0 | — | 0 | 3 |
| cand 7 t60 | 7 | 4306 | 2 | 8 |
| base 4242 t100 | 0 | — | 0 | 2 |
| cand 4242 t100 | 19 | 8142 | 2 | 7 |
Uwaga: wszystkie 6 partii potwierdzone jako trudna (readback). Kandydat 01e3aa9ee ma sufit 1 wspolnej wojny na komputer; baza 12af28608 nie ma sufitu.

OCENA CELU Q124=C
- wojny AI<->AI naraz maks. ok. 6: NIE OSIAGNIETE (kandydat 7–8 par; baza 2–3). Kaskada (> 8) NIE wystapila w zadnej partii (maks. 8, granica nie przekroczona).
- wspolne wojny zawarte > baza: OSIAGNIETE (7–19 vs 0).
- sojusze AI-AI maks. >= baza: OSIAGNIETE (1–2 vs 0).
- Ograniczenia: 3 partie na 60 tur (2 ziarna), 1 partia na 100 tur (1 ziarno); brak powtorzen ziaren; liczenie par z probek allyDiag; sufit liczony per komputer nie zostal rozbity na pojedyncze komputery w raporcie.

KONFLIKT DO DECYZJI WLASCICIELA (jedno zdanie per wariant)
- Wariant A (zostawic sufit = 1 wspolna wojna na komputer, jak w 01e3aa9ee): ogranicza kaskade (nie przekracza 8 par), ale przy maksimum daje 7–8 par AI<->AI zamiast celu ok. 6; wspolne wojny dzialaja.
- Wariant B (sufit = 0 dodatkowych wspolnych wojen na komputer, czyli brak sufitu rozszerzajacego, zachowanie bliskie bazy): zbliza liczbe par do bazy (2–3), ale kasuje efekt Q120=A — wspolne wojny zawarte spadaja do ok. zera jak w bazie.
- Wariant C (sufit liczony globalnie, nie per komputer): nie zmierzony w tej rundzie; wymaga osobnej partii.

PYTANIE DO WLASCICIELA (bez mechanizmow): ktory poziom wojen AI<->AI na maksimum akceptujesz — 6–8 par przy dzialajacych wspolnych wojnach (wariant A), czy 2–3 par kosztem prawie calkowitej utraty wspolnych wojen (wariant B)?

BLOKADY:
1. Brak pelnej liczby partii dla 4242 x 100 i 7 x 100 (poza zakresem zestawu) — NIE ZMIERZONO.
2. Brak wariantu C (sufit globalny) — NIE ZMIERZONO.
3. Brak weryfikacji bajt-w-bajt harnessu z galezi — NIE ZMIERZONO.
4. Liczba AI w partiach nie odczytana osobno — NIE ZMIERZONO.

RUNDY: 2/5 (ta obrona = runda 2 pomiaru K4; poprzednia runda BLOCK bez pomiaru; w tej rundzie wykonano pomiar, ponowna budowa bundla kandydata i readback).
NASTEPNY KROK: orkiestrator: decyzja wlasciciela A/B/C (pytanie w raporcie); po decyzji — jesli wariant A, FC/integracja bez zmian kodu; jesli B/C, nowy temat na kodzie sufitu.
UWAGI-DLA-ORKIESTRATORA: scratch allylimit-r3/k4 zawiera node_modules (dowiazanie z k4/base) i dwa bundle (~18 MB kazdy); dysk root 92% uzycia (3,5 GB wolne) po zakonczeniu — sprzatac po decyzji. Operator nie uruchamial Chromium ponad 2 kanaly.
DEPLOY/PUSH: NIE WYKONANO
