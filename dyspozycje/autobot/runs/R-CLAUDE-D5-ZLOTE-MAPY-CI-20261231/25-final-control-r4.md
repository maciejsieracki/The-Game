# 25 — Final Control r4 — R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez osłabiania asercji, z pomiarem przed/po (wall i CPU user). Bez zmiany zachowania silnika. Jeśli nie da się skrócić bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Ocenione: 50acaa61e1888bff56bef0dc31d4e2771874883d (gałąź claude-wip/d5-zlote). Merge-base z ad37b028e5f1 zgodny. Zakres zmian względem bazy: 18 plików, wyłącznie w katalogu runu R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231. Zmiany w rust-port/ (w tym rust-port/engine/tests/** i Cargo.toml): 0 plików. Zmiany w gra/: 0. Allowlista zachowana, ale żaden test nie został skrócony.
TESTY (FC, świeży worktree /tmp/claude-0/s/978716030049/scratchpad/fc-5-ZLOTE-MAPY-CI-20261231-r4 na 50acaa61; worktree usunięty po weryfikacji):
- K1 lista testów złotych: patrz tabela K1 (niespełnione).
- K2: patrz tabela (nie dotyczy przy braku zmiany testów; mutacja nie była wykonana).
- K3 suite_guard: `cargo test --test suite_guard` → 36 passed, 0 failed, 0 ignored (4m17s wall, 8m34s user). Spełnione.
- K3 clippy: `cargo clippy --tests -- -D warnings` w rust-port/engine → rc=0. Spełnione.
- K3 fmt: `cargo fmt --check -p civ-engine` → rc=0. Spełnione dla zainstalowanego toolchainu (cargo 1.97.0, rustfmt 1.9.0). Wersja „fmt 1.100.1” z dispatchu nie została odtworzona w tym środowisku: niezmierzone.
- K3 git diff --check ad37b028e5f1..50acaa61e1 → rc=0, bez wyjścia. Spełnione.
- Pomiar czasów na 50acaa61 nie był powtórzony przez FC (patrz BLOKADY).
CARGO: CARGO_TARGET_DIR=/tmp/claude-0/s/978716030049/scratchpad/wt-zlote/.target, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0. Katalog .target usuwany po bramkach.

## Źródło kryteriów
Kryteria K1–K3 i GOAL zaczerpnięto z 00-dispatch.md (gałąź claude-wip/d5-zlote). Ten plik nie zawiera dopisków rund; FC nie znalazł innych kryteriów w wytworze. Katalogu raportów nie czytano (zgodnie z zleceniem).

## Tabela K1 / K2 / K3 (pomiar na 50acaa61e1)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista testów złotych map z czasami PRZED | `python3 -I 16f-klasyfikacja-r4.py rust-port/engine/tests` → 72 unikalne GOLDEN; plus 1 test (gestosc_relief…weba) przeklasyfikowany ręcznie w 50acaa61 = 73 złote. Pomiar PRZED w 16f-pomiar-golden-r4-PRZED.tsv: 34 testy; w 16f-pomiar-pin49-r4-PRZED.tsv: 1 test (2 przebiegi). Razem zmierzone unikalnie: 35. Brak czasu PRZED: 38 testów z klasyfikatora (patrz lista poniżej). | NIESPEŁNIONE |
| K1: czasy wall/user przed, powtórzone na 50acaa61 | Nie powtórzono. Powód: luka w kompletności listy (wiersz wyżej) sprawia, że pomiar ponowny byłby niepełny; FC nie uruchamiał 73 testów. | NIEZMIERZONE (osobno, z powodem) |
| K2: ta sama liczba przypadków i asercji | Zmiany testów: 0 plików w rust-port/engine/tests (git diff --name-only ad37b028e5f1 50acaa61e1 | grep rust-port → pusto). Liczba przypadków i asercji nie zmieniła się, bo nic nie skrócono. | NIE DOTYCZY (brak skrócenia) |
| K2: mutacja oczekiwanej wartości czerwieni | Nie wykonano; brak zmiany do zmutowania. | NIEZMIERZONE (osobno, z powodem) |
| GOAL: skrócenie czasu bez osłabienia | Brak zmian w rust-port/. Gałąź „nie da się skrócić bez osłabienia: raport z liczbami” wymaga wskazania liczb; FC nie czytał katalogu raportów, a pliki pomiarowe (16c/16d/16e/16f) nie zawierają argumentu „nie da się skrócić” ani pomiaru po zmianie. | NIESPEŁNIONE (do uzupełnienia w rundzie 5) |
| K3: suite_guard | 36 passed, 0 failed | SPEŁNIONE |
| K3: clippy | `cargo clippy --tests -- -D warnings` rc=0 | SPEŁNIONE |
| K3: fmt 1.100.1 | `cargo fmt --check -p civ-engine` rc=0 na dostępnym toolchainie; wersji 1.100.1 nie odtworzono | SPEŁNIONE dla dostępnego toolchainu; 1.100.1 NIEZMIERZONE |
| K3: git diff --check | ad37b028e5f1..50acaa61e1: rc=0 | SPEŁNIONE |

Lista 38 testów z klasyfikatora bez czasu PRZED (moduł: liczba):
- p6_d4_gen_progress: 12
- p6_d4_golden_maps: 5; p6_d4_golden_maps_108x74: 5; p6_d4_golden_maps_168x120: 5
- p6_d4_deposit_stats: 4
- playable_mapgen_d1b: 2; p6_d4_start_city_names: 2; map_generator: 2
Pełna lista nazw: fc-golden-names.txt minus fc-measured.txt w katalogu scratchpad FC (wygenerowano z 16f-klasyfikacja-r4.py na 50acaa61).

## Orzeczenia per zarzut

1. Niepełny 16f-wykluczone-r4.tsv (11 wierszy; brak map_generator 4, mapgen_gen_opts 4, playable_mapgen_d1b 3). **NAPRAW (wykonane w 50acaa61e1).** Stan na 50acaa61: plik ma 21 wierszy (nie 11); brakuje dokładnie jednego z 22 wierszy GEN-bez-oczekiwania klasyfikatora, a jest nim gestosc_relief_pustynia_las_zmieniaja_mape_zgodnie_z_kierunkiem_weba (mapgen_gen_opts.rs:118). Tezy zarzutu o brakach w map_generator i playable_mapgen_d1b są nieprawdziwe na tym stanie (oba wykazane w pliku). Ten test ma twardą wartość oczekiwaną (`assert_eq!(count(&desert_high, Terrain::Desert), 49)`), ale klasyfikator reguły (2) nie łapie, bo w ciele ani w nazwie nie ma golden/pin/hash/wektor. Ręczna reklasyfikacja na GOLDEN jest uzasadniona merytorycznie, lecz nieodzwierciedlona w klasyfikatorze ani w K1 (patrz ustalenie 2). Wynik K1 o wykluczeniach nie zmienia się, bo żaden z 21 wykluczonych nie jest złotą mapą.
2. Nazwa „klasyfikacja3.py” w komentarzu 16f-klasyfikacja-r4.py linia 6. **NAPRAW (wykonane w 50acaa61e1).** Linia 6 na 50acaa61: `# Użycie: python3 -I 16f-klasyfikacja-r4.py <katalog tests/>`. Stara nazwa pozostaje w tracked 24-obrona-r4.md i w untracked 23-evaluator-r4.md (tekst runu, nie skrypt; nit).
3. Nieśledzone pliki runu nie wchodzą do commita. **ODDAL.** Zgodnie z zamierzeniem: 11-evaluator-r1.md, 13-final-control-r1.md, 19-evaluator-r3.md, 21-final-control-r3.md w worktree są untracked, nie w commicie. Uzupełnienie (nit, bez działania): 23-evaluator-r4.md też jest untracked i nie figuruje w zarzucie.

## Ustalenia FC (podstawa FAIL)

1. [important] K1 niespełnione: 38 z 73 testów złotych nie ma czasu PRZED (moduły wymienione wyżej). Obowiązek: zmierzyć je PRZED (wall i user, te same warunki) i dopisać do 16f-pomiar-*-r4-PRZED.tsv, albo wykazać, że nie są złotymi mapami (ze wskazaniem reguły klasyfikatora). Bez tego K1 nie jest spełnione. Po uzupełnieniu K1 należy powtórzyć pomiar przed/po zgodnie z GOAL.
2. [important] Klasyfikator a reklasyfikacja: gestosc_relief… (mapgen_gen_opts.rs:118) jest GOLDEN tylko ręcznie. Obowiązek: albo rozszerzyć regułę (2) klasyfikatora o twardą wartość oczekiwaną/pin i przeliczyć 16f-klasyfikacja-r4.tsv, albo zapisać regułę ręcznej klasyfikacji w 16f-wykluczone-r4.tsv/24-obrona. Pomiar tego testu jest w osobnym pliku (pin49) i nie wchodzi do listy K1 z 16f-pomiar-golden-r4-PRZED.tsv — ujednolicić.
3. [important] GOAL niespełniony: brak skrócenia testów (0 zmian w rust-port/). Obowiązek w rundzie 5: albo skrócić bez osłabienia (z przed/po wall i user, mutacja oczekiwanej wartości czerwieni, ta sama liczba przypadków i asercji), albo udokumentować w raporcie liczbami, że skrócenie bez osłabienia jest niemożliwe (z plik:linia pomiaru). Samo „nie da się” bez liczb nie wystarcza.
4. [nit] Stara nazwa „klasyfikacja3.py” w tekście 24-obrona-r4.md (tracked) — poprawić w rundzie 5 razem z innymi zmianami.
5. [nit] 23-evaluator-r4.md untracked, nie opisany w zarzucie 3 — dopisać do listy nieśledzonych plików w obronie.

## Uwagi FC
- Pomiary wykonane przez FC: suite_guard, clippy, fmt, git diff --check, ponowny przebieg klasyfikatora (wynik identyczny z committed 16f-klasyfikacja-r4.tsv: 4868 wierszy, zero różnic).
- Nie uruchamiano testów złotych map ani nie mierzono czasu (patrz K1). Nie uruchamiano natywnej aplikacji Tauri.
- Brak pushu, merge, PR, zmian w gra/. Nie wykonywano deployu.

BLOKADY: K1 niespełnione (38 testów bez czasu PRZED, reguła klasyfikatora niespójna z reklasyfikacją 1 testu); GOAL niespełniony (brak skrócenia i brak pomiaru po zmianie); K1 czasy ponownie niezmierzone przez FC; fmt 1.100.1 niezweryfikowane w tym środowisku.
RUNDY: 4/10
NASTĘPNY KROK: Obrona/Operator r5 z tym samym ID (ustalenia 1–5 powyżej), następnie Evaluator i Final Control r5.
DEPLOY/PUSH: NIE WYKONANO
