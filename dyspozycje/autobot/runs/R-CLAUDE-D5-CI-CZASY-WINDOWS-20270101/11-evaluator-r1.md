STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101
GOAL: Poz. 220: zebrać z API CI czasy jobów Windows na gałęzi rust-port-wip/civ3-claude-20261220 przed i po zmianie poz. 200 (CARGO_BUILD_JOBS 2 -> 4 w jobie windows rust-engine) i ocenić uczciwie, czy zmiana dała zysk. Tylko raport, bez zmian kodu.

ZMIANY/COMMIT: Ocenany commit fa3265b78ee99f509e2233e424fa05f7e50cb0e0 (gałąź claude-wip/d5-cwin). Diff względem bazy ace58ef7248491ab0ec8e76b85c3f3023e9d70b5: dwa pliki, oba typu A, oba w katalogu runu (allowlista OK): 00-dispatch.md (23 linie), 10-operator-r1.md (80 linii). Brak zmian w gra/ i w kodzie. Ten raport (11-evaluator-r1.md) zapisany w worktree tematu, nie scommitowany.

TESTY (Evaluator, własny świeży worktree na fa3265b78e, usunięty po sprawdzeniu):
- git diff --check ace58ef7..fa3265b78e: czysto.
- Bramka języka: node tools/i18n/check-new-code-en.mjs --base ace58ef7 --head HEAD -> 0 trafień, 0 in-scope linii (katalog dyspozycje/ wykluczony). Bramka spełniona.
- Ancestry: dbd30bd5e7 jest przodkiem fa3265b78e i 570ef9bed (jedyny przebieg PO); 6a3be04a5 NIE jest potomkiem dbd30bd5e7 (PRZED), zgodnie z raportem.
- Pobranie z API (tylko odczyt, gh api): 30 przebiegów rust-engine.yml na gałęzi (lista zgodna z raportem), joby i kroki dla 28 jobów „Native Windows parity".
- Job native Windows parity: PRZED success n=26, mediana 3940,5 s, min 2396, max 4904, średnia 3770,2 — ZGODNE z raportem. PO n=1, 3559 s, -9,7 % vs mediana — ZGODNE. Anulowany 51737137211: 1150 s — ZGODNE.
- Kroki (mediana PRZED / PO): All engine targets 2756,5 / 2835; Public parity 308,5 / 254; Clippy 101 / 92; Benchmark compile 285,5 / 285; Checkout 44 / 27 — ZGODNE z tabelą raportu.
- Czerwone testy: log joba windows-slow przebiegu 53110145066 (job 164462053806) i linux-slow/windows-slow 53102623723 (164438776235): panicked at tests\suites\..\p6_d4_start_city_names.rs:293:9, „Malenki/ziemia/77 sumer: start cities differ from web" — ZGODNE z raportem.
- Log joba PO (164519669369): Windows Server 2025, image windows-2025-vs2026 20261213.340.1, Hosted Compute Agent; brak liczby vCPU w logu — ZGODNE (K2 nie do potwierdzenia z logu).
- Job windows-slow (CARGO_BUILD_JOBS: 2, kontrola) — ustalone przez Evaluatora, patrz ustalenie 1: PRZED success n=4 (53073416824 811 s; 53095596848 868 s; 53088221780 909 s; 53120218299 851 s; mediana 859,5 s), PO success n=1 (53128574601 1384 s); czerwone 53110145066 1395 s i 53102623723 1463 s.

BLOKADY: brak blokad technicznych. Wniosek K2 (brak dowodu zysku, n=1 po zmianie) jest uczciwy i zgodny z danymi. Blokada jakości: tabela „job slow" w raporcie jest błędna (ustalenie 1).

RUNDY: 1/10
NASTĘPNY KROK: Operator runda 2 (to samo ID i gałąź): poprawić raport 10-operator-r1.md wg ustaleń 1-4 poniżej (commit w gałęzi claude-wip/d5-cwin, bez zmian w gra/ i bez CI-rerunów), potem Evaluator runda 2.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (dla Operatora, do naprawy)

1. dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101/10-operator-r1.md, sekcja K1, wiersz „Przebiegi z jobem slow (suite_slow, p6_d4_relief_seeds), job windows-slow (native Windows), n=9 przed, n=0 po: Mediana 920 s, min 577 s, max 1061 s". Błąd: liczby 920/577/1061 i n=9 dotyczą KROKU „Slow engine targets" wewnątrz jobu „Native Windows parity" w 9 przebiegach PRZED (53067112124, 53055626117, 53047181933, 53037643924, 53025429063, 53003866027, 52985182628, 52982856603, 52966689200), a nie jobu windows-slow. W przebiegu PO ten krok w jobie parity nie występuje (w workflow ace58ef7/dbd30bd5e7/570ef9bed job slow jest osobnym jobem windows-slow, linia 340 w 570ef9bed). Oczekiwana poprawka: rozdzielić dwie rzeczy. (a) Krok „Slow engine targets" w jobie parity: PRZED n=9, mediana 920 s, min 577, max 1061; PO brak kroku (zmiana struktury joba, nie pomiar). (b) Job windows-slow: PRZED success n=4, mediana 859,5 s, min 811, max 909 (runy 53073416824, 53088221780, 53095596848, 53120218299); PO success n=1, 1384 s (53128574601); czerwone 1395 s (53110145066) i 1463 s (53102623723). Wiersz „n=0 po" dla jobu windows-slow jest błędny.

2. Ta sama sekcja, zdanie „Przebieg PO (570ef9bed, job 1384 s) nie jest porównywalny z wąskim zakresem 577-1061 s" oraz wniosek K2. Po poprawce 1 job windows-slow (CARGO_BUILD_JOBS: 2, kontrola bez zmiany) w przebiegu PO jest ok. 61 % wolniejszy od mediany PRZED (1384 vs 859,5 s). Raport musi to jawnie odnotować w K2 jako sygnał możliwego obciążenia współdzielonego runnera lub szumu (dispatch: równoległe tematy na 4 rdzeniach) i nie może twierdzić, że porównanie nie jest możliwe. Wniosek „brak dowodu zysku, n=1" pozostaje; zmienić tylko uzasadnienie.

3. Sekcja K1, cytat „rust-engine.yml:199" dla CARGO_BUILD_JOBS: 4 w jobie windows. Linia 199 dotyczy 570ef9bed; w dbd30bd5e7 (commit zmiany) ta sama wartość jest w linii 198. Oczekiwana poprawka: podać linię z SHA („dbd30bd5e7: :198; 570ef9bed: :199"). Nit.

4. Sekcja TESTY oraz K3 kryterium: raport zostawia wynik git diff --check i bramki języka na „po commicie". K3 wymaga ich wyniku w raporcie. Oczekiwana poprawka: wpisać dokładny wynik (git diff --check: czysto; check-new-code-en.mjs --base ace58ef7 --head HEAD: 0 trafień). Dodatkowo pole ZMIANY/COMMIT powinno zawierać własny SHA tego raportu (obecnie odsyła do „wyniku"). Nit.

Uwaga pomocnicza (nie blokuje): K1 wymaga przyczyny anulowania. Raport podaje „bez przyczyny w logu" dla 51737137211 oraz dla 53024056486 i 53014496656 (0 jobów). Jeśli to nie zostało sprawdzone w logach, dopisać wprost „nie sprawdzono" zamiast sugerować brak danych.
