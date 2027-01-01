STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231
GOAL: Final Control rundy 3/10 — weryfikacja stanu de8c90f8195452d67a363e03bc8c6bdac10c5d40 (gałąź claude-wip/d5-prof) względem kryteriów K1–K3 z dispatchu, bez poprawek kodu i bez commitów.
ZMIANY/COMMIT: stan zweryfikowany: de8c90f8195452d67a363e03bc8c6bdac10c5d40, merge-base z bazą 6535a2ac7c (baza jest przodkiem HEAD). Zakres diffu względem bazy (102 pliki): kod `rust-port/engine/src/domain/siege_tactics_pathstep.rs` (+27/-1), test `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs` (+58, nowy test `determinizm_dwa_przebiegi_bit_w_bit`), reszta to katalog runu `dyspozycje/autobot/runs/R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231/`. Zakres mieści się w allowliście (rust-port/engine/src/**, test z dopisku r3, katalog runu). `gra/`: 0 zmian. Brak zmian w Cargo.toml i w wektorach pinu. `git diff --check`: czysto. Zarzutów nie było, więc nie było odpowiedzi — zakres oceny to wyłącznie kryteria końca i stan wytworu.
TESTY: tabela kryteriów ponizej. Dodatkowo: `cargo test --locked --test suite_slow p6_k5loop_wiring_a_pin::` na fc: 20 passed, 0 failed, 0 ignored (w tym determinizm, wektory pinu bajt w bajt). Regresja celów dotknietych BFS (p4_415, p6_k5doc_t4a/t4b/t5a/t5b/t7b): suite_g02 335 ok, suite_g06 526 ok (1 ignored, obecny w bazie), suite_g08 493 ok, suite_g10 502 ok (1 ignored, obecny w bazie), suite_g11 349 ok (4 ignored, obecne w bazie; diff nie dodaje #[ignore]). `cargo fmt --check -p civ-engine`: rc=0. `cargo clippy --locked --lib --test suite_slow -- -D warnings`: rc=0.
BLOKADY: brak blokad merytorycznych. Jedna luka dowodowa (nie wada kodu): mutacja w zoptymalizowanym miejscu nie została zmierzona czysto — patrz pkt 3 w tabeli (zmierzone wynikiem OOM, nie asercją).
RUNDY: 3/10
NASTĘPNY KROK: integracja orkiestratora wg obiegu (Final Control nie integruje). Przed READY_FOR_DEPLOY orkiestrator decyduje, czy luka z mutacją (pkt 3) wymaga dopisku testu; to nie blokuje tej rundy.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1–K3) — pomiar na de8c90f8195452d67a363e03bc8c6bdac10c5d40

Pomiar w świeżym worktree tego SHA (usuniętym po sesji). Bazowy 6535a2ac7c: osobny worktree do pomiaru przed/po (też usunięty).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: profil (perf/samply albo gdb), gorące funkcje plik:linia z udziałem czasu | perf i samply niedostępne. Próbkowanie gdb: 90 prób `gdb -p PID -batch -ex 'thread apply all bt 25'` podczas `suite_slow p6_k5loop_wiring_a_pin::` na bazie 6535a2ac7c zbudowanej z line-tables (`CARGO_PROFILE_TEST_DEBUG=line-tables-only`). Wątki zajęte: 309 prób. Wynik: `first_step_along_path_to_attack` (src/domain/siege_tactics_pathstep.rs:72–91) w 209/309 prób ≈ 68% czasu zajętych wątków. Wewnątrz: `parent.contains_key` (linia 78, bazowa) ~103 próby ≈ 33%, `parent.insert` (linia 91) ~38 ≈ 12%, `st.board.occ.contains_key` (linia 85) ~21 ≈ 7%; wszystkie przez SipHash `RandomState` (`make_hash`, `write<Sip13Rounds>`). Drugi duży udział: normalizacja terenu `siege_tactics_inputs_terrain.rs:47` i `:66` (binary_search) ~47 prób ≈ 15%. Zmierzone na bazie, nie na de8c90; próbkowanie statystyczne (90 prób), a nie pełny profiler. | spełnione (metoda dopuszczona przez dispatch: próbkowanie gdb) |
| K2: przyspieszenie bez zmiany wyników; parytet z webem i test determinizmu bit w bit; bez #[ignore] i bez ucinania seedów/tur | (a) `suite_slow p6_k5loop_wiring_a_pin::` na de8c90: 20/20 ok, w tym wszystkie `*_wektory_pinu_bajt_w_bajt`, `predkosc_bitwy_*`, `determinizm_dwa_przebiegi_bit_w_bit` (skip i realtime). (b) Regresja g02/g06/g08/g10/g11: 0 failed. (c) Kod: `parent` to jedyna zmieniona mapa; w funkcji używane są wyłącznie `contains_key`, `insert`, `get` (brak iteracji po `parent`), więc zmiana hasza nie zmienia kolejności ani wyniku, dopóki hasz jest zgodny z Eq. Kolejność BFS (`VecDeque`, DIRS4), RNG i operacje float nie zmienione. (d) Diff nie dodaje #[ignore] ani nie skraca seedów/tur; wektory JSON nie zmienione. | spełnione |
| K3: pomiar przed/po w tych samych warunkach (user), cargo test dotkniętych celów, clippy -D warnings, fmt zielone | Przemiennie na tej samej maszynie (naprzemiennie fc/base, 2 przebiegi każdy, `time` na binarce `suite_slow p6_k5loop_wiring_a_pin::`): fc user CPU 118.7 s i 119.8 s, wall 46.8 s i 44.7 s; baza user CPU 163.1 s i 162.9 s, wall 66.0 s i 60.8 s. Zysk ≈ 27% CPU i ≈ 27–30% wall. Zgodne z bazowymi 165–178 s z dispatchu. Testy dotkniętych celów: patrz TESTY. fmt: rc=0. clippy -D warnings (lib + suite_slow): rc=0. | spełnione (pomiar, testy, fmt, clippy) |
| K3 (część: mutacja w zoptymalizowanym miejscu czerwieni test parytetu) | Próba: w `CellHasher::finish` dodano licznik atomowy (`MUT.fetch_add`), czyli hasz niezgodny z Eq. Po przebudowie `wektory_pinu_pelnej_bitwy_bajt_w_bajt` proces został ubity przez OOM (rc=137), zanim wydał wynik testu. Plik przywrócono z kopii, sha256 zgodny, `git status` czyste. Mutacja zgodna z haszem (np. zerowanie `write_u64`) nie może zmienić wyniku, bo kod nie iteruje po mapie, więc nie da czerwieni parytetu. | NIEMIERZALNE CZYSTO (patrz niżej) |

Kryteria niemierzalne czysto, wymienione osobno:
1. Mutacja w zoptymalizowanym miejscu z czerwonym testem parytetu: jedyna mutacja zmieniająca wynik łamie zgodność Hash/Eq, co powoduje niekończący się BFS i zużycie pamięci (OOM), a nie asercję. Zgodna z Eq mutacja nie zmienia wyniku. Powód: własność hasza, nie wada wytworu. Nie zmierzono innej mutacji zmieniającej wynik w tym miejscu bez zmiany logiki BFS.
2. Profil na stanie de8c90 (po optymalizacji): nie zmierzony; profil zrobiono na bazie 6535a2ac7c, gdzie są gorące funkcje przed zmianą. Po zmianie udział SipHash powinien spaść, ale nie zmierzono tego gdb.

## Ustalenia

Brak ustaleń wymagających poprawki przed integracją. Uwagi, bez wpływu na PASS:
1. Dispatch ustawia CARGO_PROFILE_TEST_DEBUG=0, co uniemożliwia plik:linia w profilu; K1 wymagał debug info do pomiaru. Pomiar wykonano osobnym buildem na bazie (line-tables-only), nie zmieniając ustawień tematu.
2. Luka z mutacją (pkt 1 tabeli). Orkiestrator może zdecydować o dopisku dowodowym, ale nie jest to warunek tej rundy.
3. Normalizacja terenu (`siege_tactics_inputs_terrain.rs`, ~15% próbek) nie jest w allowliście tego tematu; poza zakresem.

## Opis zmiany (weryfikacja, bez oceny stylu)

`CellHasher` (splitmix64 finalizer po mnożeniu Fx) podstawiony pod `ParentMap` BFS w `first_step_along_path_to_attack`. Mapa jest używana wyłącznie do wyszukiwania i wstawiania; wynik nie zależy od kolejności iteracji. Test `determinizm_dwa_przebiegi_bit_w_bit` dwukrotnie uruchamia wektor `skip` i `realtime` i porównuje bity HP, stan, zwycięzcę, turę, liczbę rzutów RNG, wyłom i cały `SessionOutcome`.

## Sprzątanie

Usunięto worktree fc i bazowy, katalogi target (fc-r3-target, fc-r3-target-dbg), skopiowane binarki i próby gdb w scratchpadzie. Katalog `.target` w worktree tematu nie był używany. Nie czytano katalogu raportów innych rund (zgodnie z zakazem z zadania).
