STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: czas testów złotych map w CI silnika, skrócenie bez #[ignore] i bez usuwania przypadków, z pomiarem przed/po (wall i CPU user). Bez zmian zachowania silnika.
ZMIANY/COMMIT: Stan oceniany: 93b09fce5ea34d03e9ad60132a20000b09c0ae9d (claude-wip/d5-zlote). Baza ad37b028e5, merge-base = ad37b028e5. Zakres ad37b028e5..HEAD: 4 pliki, wszystkie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 10c-pomiar-przypadki-PRZED-r2.txt, 12-obrona-r1.md), +122 linii. `git diff --stat ad37b028e5 HEAD -- rust-port` puste, `-- gra` puste, `Cargo.toml` bez zmian. Zakres = allowlista (brak zmian kodu, testów ani profilu). Brak zmian kodu, więc brak skrócenia.
TESTY: (wszystkie w świeżym worktree na 93b09fce5e, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach)
  - `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: exit 0 (1m50s wall, 3m24s user).
  - `cargo +1.100.1 fmt --check`: exit 0.
  - `git diff --check ad37b028e5 HEAD`: czysto.
  - `cargo +1.100.1 test --locked --test suite_guard`: 36 passed, 0 failed.
  - Czasy 15 przypadków złotych map (1 wątek, `--exact` nie użyty, filtr po nazwie, bin suite_g01/suite_g06/suite_slow, rc=0, 1 passed każdy), wall / user w sekundach:
    76x52: seed_17 1,062/0,940; seed_4711 0,853/0,849; seed_86420 1,686/1,685; seed_314159 0,590/0,586; seed_765432 1,119/1,037
    108x74: seed_17 2,646/2,623; seed_4711 12,918/12,895; seed_86420 1,887/1,868; seed_314159 2,736/2,707; seed_765432 2,281/2,273
    168x120: seed_17 62,014/61,608; seed_4711 9,566/9,543; seed_86420 25,780/25,466; seed_314159 9,378/8,643; seed_765432 62,862/60,964
    Suma: 76x52 wall 5,31 / user 5,10; 108x74 wall 22,47 / user 22,37; 168x120 wall 169,60 / user 166,22; razem wall ~197,4 s / user ~193,7 s.
  - Szesnasty test (`p6_d4_vectors_cover_5_seeds_and_every_world_type_per_size`) nie generuje mapy (sprawdza wektory); nie mierzony.
  - Pominięto wg dispatchu: katalog raportów (zlote-work/*.log, 10c, 10-operator-r1.md) nie był czytany, więc treści odpowiedzi odnoszące się do tych plików zweryfikowano tylko przez stan repo i powtórny pomiar.
BLOKADY: brak blokad technicznych. Blokada merytoryczna: zarzut 5 (uzasadnienie wykluczenia) zawiera fałszywą tezę, patrz niżej.
RUNDY: 1/10
NASTĘPNY KROK: Obrona r2 (Operator, ten sam ID) poprawia pkt 5 i 6 zgodnie z ustaleniami poniżej; FC r2 po poprawce.
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia per zarzut

1. NAPRAW. Lista 15 przypadków map z wall/user istnieje w odpowiedzi i została powtórzona przez FC (tabela wyżej, rc=0). Szesnasty test to kontrola wektorów, nie mapa; w raporcie należy to nazwać wprost. Zgodność liczb z plikiem 10c nieweryfikowana (katalog poza zakresem).
2. NAPRAW. Potwierdzone ponownie: `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` exit 0, z pinem i `--locked`.
3. NAPRAW. Zawężenie jest zgodne z repo: profil `[profile.dev]` (opt-level=1) i `[profile.dev.package."*"]` (opt-level=2) bez zmian względem bazy. Wniosek ograniczony do zmierzonego kandydata jest akceptowalny.
4. NAPRAW (provenans na poziomie repo potwierdzony). `rust-port` nie zmienił się między ad37b028e5 a HEAD, `Cargo.toml` identyczny z bazą, więc binarki PRZED zbudowane z tego drzewa odpowiadają bazie. Wpis w raporcie i log build-pre-r2 nieweryfikowane (katalog poza zakresem).
5. NAPRAW (fałszywa teza). Odpowiedź: „testuje sekwencje onProgress na wektorach ..., nie złote mapy” jest nieprawdziwa. `tests/p6_d4_gen_progress.rs` generuje 10 map z zestawu złotego (5 x 76x52, 5 x 108x74) przez `generate` (`run_plain`, `run_with_sink`) i w `p6_d4_progress_vectors_cover_the_golden_maps` (linie ~231-260) porównuje `full` (hash mapy) z `p6_d4_golden_maps_vectors/web-d4-76x52.json` i `web-d4-108x74.json` (stałe GOLDEN_76X52, GOLDEN_108X74). Plik jest też w `tests/suites/g05.rs` (suite_g05), więc jego czas należy do CI. Wykluczenie z listy 16 przypadków (zakres: testy `p6_d4_golden_maps*.rs`) może zostać, ale uzasadnienie musi być poprawne: test ten zawiera 10 generacji map z zestawu złotego i kontrolę hashy, a jego czas nie jest mierzony w tym temacie.
6. NAPRAW. Dispatch wymaga pomiaru „wall i CPU user” i podania „czasu CPU (user)”. Usunięcie kolumny user z pomiarów zbiorczych nie spełnia tego wymogu. FC zmierzył user dla wszystkich 15 przypadków (tabela wyżej, suma user ~193,7 s). Oczekiwana poprawka: przywrócić user w zbiorczym pomiarze (np. z tabeli FC) albo zapisać wyjście `time` obok logów i wpisać je do raportu.

## Kryteria końca (K1) — pomiar ponowny na 93b09fce5e

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| Dispatch K1: lista testów złotych map z czasami PRZED (wall/user) | `suite_g01`/`suite_g06`/`suite_slow`, filtr `p6_d4_76x52_*`, `p6_d4_108x74_*`, `p6_d4_168x120_*`, 1 wątek; 15 przypadków, rc=0, wall/user w tabeli | spełnione dla 15 przypadków map; szesnasty (kontrola wektorów) nie mierzony, powód: nie generuje mapy |
| Dispatch K2: po zmianie ta sama liczba przypadków i asercji; mutacja oczekiwanej wartości czerwieni | `git diff --stat ad37b028e5 HEAD -- rust-port` puste | niemierzalne w tym temacie: brak zmiany kodu/testów do porównania „po”; mutacji nie wykonano, bo nie ma zmiany do walidacji |
| Dispatch K3: suite_guard | `cargo +1.100.1 test --locked --test suite_guard`: 36 passed | spełnione |
| Dispatch K3: clippy | `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: exit 0 | spełnione |
| Dispatch K3: fmt 1.100.1 | `cargo +1.100.1 fmt --check`: exit 0 | spełnione |
| Dispatch K3: git diff --check | `git diff --check ad37b028e5 HEAD`: brak wyjścia | spełnione |
| Dispatch: jeśli nie da się skrócić bez osłabienia, raport z liczbami | brak zmian kodu; FC ma liczby (tabela K1) | spełnione jako gałąź „raport z liczbami” |
| Dispatch: zakres = allowlista, gra/ nietknięte | `git diff --stat ad37b028e5 HEAD` tylko katalog runu; `-- gra` puste | spełnione |
| Dispatch: CPU user przed/po | user zmierzony dla 15 przypadków; w raporcie operatora kolumna user usunięta z pomiarów zbiorczych | niespełnione w raporcie (pkt 6) |
| Dispatch: merge-base z bazą | `git merge-base 93b09fce5e ad37b028e5` = ad37b028e5 | spełnione |

Kryteria niemierzalne osobno: zgodność zapisów w 10-operator-r1.md, 10c i 12-obrona-r1.md z tymi liczbami oraz log build-pre-r2.log. Powód: katalog raportów poza zakresem tej oceny (dispatch).

## Ustalenia do naprawy (dla Obrony r2)

1. Pkt 5: poprawić uzasadnienie wykluczenia `tests/p6_d4_gen_progress.rs` (plik generuje i porównuje hashe 10 map złotego zestawu; test w suite_g05). Usunąć zdanie „nie złote mapy”.
2. Pkt 6: przywrócić kolumnę user w zbiorczym pomiarze przed (dane z tabeli FC albo z własnych przebiegów z `time`), albo zapisać wyjście `time` obok logów.
3. Pkt 1: w liście jasno oznaczyć szesnasty test jako kontrolę wektorów bez generacji mapy.
4. Pkt 3: utrzymać zawężenie; nie rozszerzać wniosku o profil poza zmierzonego kandydata.
5. K2: w raporcie operatora zapisać wprost „nie dotyczy: brak zmiany kodu”, zamiast zostawiać kryterium bez statusu.

## Werdykt

Zarzuty 1-4 i 6 wymagają poprawek w raporcie (wymagane wpisy i wskazania), ale nie podważają technicznie ustalonego stanu repo ani wyników bramek. Zarzut 5 zawiera fałszywe uzasadnienie wykluczenia, więc wynik to FAIL z defenseNeeded=true. Kod ani testy nie są zmieniane, zakres pozostaje w allowliście.
