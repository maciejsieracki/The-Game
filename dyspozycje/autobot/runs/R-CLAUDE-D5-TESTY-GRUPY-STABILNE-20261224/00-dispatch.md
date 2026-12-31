# 00-dispatch — R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224

TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: af849cc061d421c0cd01d00b334900e7753f89fa
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-grupy-stabilne, gałąź claude-wip/d5-grupy-stabilne

## WYZWALACZ
Rejestr D5 poz. 51; zakres potwierdzony przez orkiestratora (wariant A). Generator grup testów silnika (rust-port/engine/tests/suites/generate.py) dzieli posortowaną listę plików na 12 równych kawałków. Jeden nowy plik testu przesuwa pliki prawie we wszystkich grupach: zmienia się 12 plików g*.rs i README, więc dwa działy dodające testy zawsze mają konflikt. Osobno: test p6_d4_relief_seeds (D4-25) ma przypadek trwający ok. 279 s solo.

## NAJPIERW
1. Zmierz dziś: ile plików zmienia dodanie jednego testu (na kopii), liczba i rozmiar grup, czas kroku „All engine targets” z 2 ostatnich przebiegów CI na wip (numery; Linux i Windows).
2. Zmierz czas najwolniejszych testów (`cargo test … -- --report-time` tylko na nightly; na stable użyj `-Z unstable-options` nie wolno, więc mierz per program, a w podejrzanych programach per test przez filtr nazwy). Lista 10 najwolniejszych programów i testów z czasem.

## GOAL
Dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę, a wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek.

## KRYTERIA KOŃCA (binarne)
- G1: grupa pliku zależy tylko od jego nazwy (np. skrót nazwy modulo liczba grup) i nie zależy od pozostałych plików. Dodanie, usunięcie i zmiana nazwy pliku zmienia najwyżej 1 plik g*.rs (przy zmianie nazwy 2) i Cargo.toml tylko wtedy, gdy zmieniają się cele. README nie zawiera list ani liczb, które zmieniają się z każdym testem.
- G2: próba konfliktu: dwie gałęzie dodają po jednym różnym teście, `git merge` przechodzi bez konfliktu, a strażnik suite_guard jest zielony bez ponownego uruchamiania generatora. Przy dwóch testach w tej samej grupie konflikt jest dopuszczalny; podaj, jak częsty, i że wystarczy uruchomić generator.
- G3: lista testów przed = po (nazwy po mapowaniu, liczba, ignored bez zmian). Pełny przebieg po zmianie zielony.
- G4: grupa wolna: jawna lista w generate.py z powodem i zmierzonym czasem; próg wejścia z pomiaru, zapisany. Osobny krok w rust-engine.yml na Linuksie i Windows, uruchamiany zawsze (`if: always()` z sensownym warunkiem, gdy build padł), a krok główny nie uruchamia jej drugi raz. Bez #[ignore] i bez zmian w treści testów.
- G5: strażnik czerwieni się, gdy test nie należy do żadnego kroku CI (ani głównego, ani wolnego) albo należy do obu. Pokaż mutację.
- G6: czas głównego kroku i suma obu: pomiar lokalny przed/po w tych samych warunkach; suma nie rośnie o więcej niż 5%. Rozmiary grup: największa do najmniejszej nie więcej niż 1,6×; jeśli więcej, dobierz inną liczbę grup lub sól skrótu.
- G7: instrukcja dla działów: nowe brzmienie dwóch zdań do DZIALY.md podaj w raporcie (pliku nie zmieniaj).
- G8: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Lista testów porównana z `-- --list`, nie z grepa. Czas lokalny i czas z CI podawaj osobno. Jeśli pełny przebieg nie został wykonany do końca, napisz to.

## ALLOWLISTA
rust-port/engine/tests/suites/**, rust-port/engine/tests/suite_guard.rs, rust-port/engine/Cargo.toml (sekcja GENERATED), .github/workflows/rust-engine.yml, raporty w runs/<ID>/. Bez zmian w plikach testów innych działów, kodzie silnika, DZIALY.md i gra/.

## BRAMKI
generate.py --check, test_generate.py, suite_guard, fmt, clippy --all-targets -D warnings na 1.100.1 (`cargo +1.100.1`), actionlint, tools/cargo-locked-check.mjs, tools/i18n/check-new-code-en.mjs --base <BAZA>, git diff --check. Komentarze w nowym kodzie po angielsku. Linia Claude-Session w commicie jest dozwolona. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU D5 — RUNDA 1, po Obronie (24.12)

1. G6: próg 5% bez zmian. Pomiary lokalne (+4,8%, +5,4%, +6,0% przy szumie ok. 10%) nie rozstrzygają, powtórki lokalnej nie robimy. Rozstrzyga dział pomiarem w CI po pushu: suma kroków „All engine targets” + „Slow engine targets” wobec kroku „All engine targets” przed zmianą. Punkt odniesienia (zielone przebiegi): Linux 51582413349 = 23 min 08 s, 51581401167 = 27 min 01 s; Windows 51581401167 = 50 min 06 s. Wynik trafi do meldunku o integracji; przekroczenie ponad rozrzut punktów odniesienia zgłasza dział orkiestratorowi. W Final Control G6 opisz jako NIEROZSTRZYGNIĘTE LOKALNIE; to nie jest powód FAIL ani DECISION_REQUIRED.
2. Dział dołączył aktualny wip. Konflikty były tylko w plikach generowanych (g*.rs, README); rozwiązane generatorem, `--check` i strażnik zielone. Scalenie jest częścią ocenianego stanu.
3. Trailery z argumentów Workflow są prawidłowe, brak decyzji.

## DOPISEK DZIAŁU D5 — wpis w mapie bramek (24.12, w trakcie Final Control)

CI 29d8b2d75: test K2 mapy bramek czerwony, bo po dołączeniu wip dwa nowe kroki rust-engine.yml nie miały odpowiednika w tools/bramki-przed-push.map.json. Dodane te same polecenia do bramek `engine-testy` i `engine-clippy` (plik poza allowlistą, konieczny). Przy dopisywaniu wolnego testu trzeba zmienić także te dwa wpisy; test mapy to wymusza.

## DOPISEK DZIAŁU D5 — RUNDA 3 (24.12, wynik pomiaru G6 w CI)

Przebieg rundy 2 dział zatrzymał po commicie Obrony f56c6f4dd (powtarzała pełne testy układu, który się zmienia).

Pomiar CI (job 51593604808, commit 29d8b2d75; suma „finished in” wszystkich binarek, bez kompilacji):

| | przed (2 zielone przebiegi) | po: krok główny + wolny | relief_seeds przed → po (szybkość maszyny) |
|---|---|---|---|
| Linux | 1220 s, 1044 s | 982 + 805 = 1787 s | 102 s, 89 s → 121 s |
| Windows | 2088 s, 2116 s | 1048 + 838 = 1886 s | 191 s, 192 s → 145 s |

Po podzieleniu przez szybkość maszyny czas rośnie o ok. 17–26% na obu systemach: G6 NIESPEŁNIONE. Przyczyna: 11 wolnych plików to 11 osobnych programów uruchamianych po kolei; plik z kilkoma długimi przypadkami zajmuje jeden lub dwa rdzenie z czterech (np. p6_d4_start_city_names 79 s przy 3 przypadkach). Przed zmianą te przypadki działały równolegle z resztą grupy.

Do zrobienia:
1. Wolne testy w jednym programie `suite_slow` (`test = false`), budowanym jak grupy (moduły `#[path]`), generowanym z `SLOW_TESTS`. Plik, który musi zostać samodzielny, zostaje osobnym wolnym celem tylko z powodem potwierdzonym próbą (np. zależność od liczby wątków, `crate::`). Sprawdź zwłaszcza p6_d4_relief_seeds, dotąd samodzielny.
2. Kroki CI i mapa bramek wołają `--test suite_slow` (i ewentualne wyjątki), więc dopisanie wolnego testu nie zmienia już workflow ani mapy. Zaktualizuj strażnika, jego testy mutacyjne, README i instrukcję dla działów (G7).
3. G6 zmierz lokalnie w sposób odporny na szum: ten sam zestaw wolnych testów, 11 osobnych programów wobec `suite_slow`, na przemian, co najmniej 3 pary, czas ścienny i CPU; oraz pełna suma przed/po, jedna para w tych samych warunkach. Zmierz bez innych własnych zadań w tle. Ostateczny dowód daje CI po pushu przez dział.
4. G3: pełny przebieg obu kroków na końcowym commicie, raz, z liczbą testów. Lista testów przed = po (nazwy po mapowaniu).
5. Zachowaj poprawki rundy 2 (f56c6f4dd). tools/bramki-przed-push.map.json i jego test są w allowliście tego tematu (decyzja działu).

## DOPISEK DZIAŁU D5 — po Final Control r3 (24.12)

1. Zarzut 2: wariant (i). Dla wolnych testów (krótka lista SLOW_TESTS) konflikt rozwiązuje się ręcznie, obie linie, potem generator; opisane w generate.py i README. Jawne odstępstwo od literalnego G2 tylko dla tej listy. Zgubiona linia nie gubi testu: trafia do grupy głównej i nadal działa.
2. Zmiany po FC: dołączony aktualny wip (konflikty tylko w plikach generowanych, rozwiązane generatorem) i angielskie nagłówki w generowanych plikach grup (nit N1; blokada KOD-EN z poz. 61 czerwieniłaby je).
3. G6 rozstrzyga pomiar w CI po tym pushu.

## DOPISEK DZIAŁU D5 — wynik G6 z CI i decyzja (24.12)

Pomiar na tym samym kodzie silnika (nowy podział 29cf24a25, stary podział 751a7565c; suma „finished in”): Windows 2173 s → 2401 s (+10,5%, wspólne programy równie szybkie: 605 s i 611 s); Linux 1617 s → 1609 s przy maszynie szybszej o 8–12%, czyli ok. +11% po korekcie. Próg 5% przekroczony.
Decyzja orkiestratora 2026-12-24: wariant A, przyjmuje +3–4 min CI silnika. Integracja po wspólnej rundzie D3 (36/37+24+46/47); przed nią dział dołącza wip i przegenerowuje grupy.

## DOPISEK 2026-12-31, RUNDA 4 (dołączenie wip po rundzie D3)
Commit 6bdba9de7462d5e3e835e5e05156ca463565efbd: merge wip, konflikty tylko w tests/suites (przegenerowane przez generate.py), dwa zdania G7 w DZIALY.md (poza dawną allowlistą, dozwolone). Ocena: czy po scaleniu wszystkie pliki tests/*.rs z obu stron są w grupach albo jawnie osobne (żaden test nie zginął), generate.py --check, test_generate, cargo +1.100.1 test --locked --test suite_guard, strażniki, actionlint, mapa bramek. Pełny przebieg silnika zrobi CI.
