# 11-evaluator-r1 — R-CLAUDE-D5-SYMULACJA-100-TUR-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-SYMULACJA-100-TUR-20261231
GOAL: Poz. 142: test silnika (rust-port/engine) — symulacja 100 tur AI vs AI bez paniki, deterministyczny seed, statystyki; najpierw sprawdzić istniejące testy i rozszerzyć zamiast dublować.
ZMIANY/COMMIT: Oceniany commit ae59614a87f07717c81254c76d065c3022bd3929 (claude-wip/d5-sym100), baza 13f85d4a02. Diff 16 plików, 195+/35-, wszystkie w allowliście: `rust-port/engine/tests/d5_sym100_tury.rs` (nowy, 99 linii), `rust-port/engine/tests/suites/g01.rs`…`g12.rs` (przeniesienie rejestracji przez generator), `rust-port/engine/tests/suites/README.md`, plus katalog runu (`00-dispatch.md`, `10-operator-r1.md`). Zero zmian poza `rust-port/engine/tests/**` i katalogiem runu; zero zmian w `src/`, `gra/`, Cargo.toml. Worktree oceniający usunięty, `git worktree prune` wykonany; plik mutacji przywrócony (cmp OK).
TESTY (wykonane samodzielnie w świeżym worktree na ae59614a87, CARGO_TARGET_DIR prywatny, toolchain 1.100.1, --locked):
- K1 `cargo test --test suite_g01 d5_sym100 -- --test-threads=2`: 2 passed, 0 failed; wall 26,21 s; CPU user 29,26 s (test binary, bez kompilacji). Zgodne z raportem Operatora (26,87 s wall / 29,80 s CPU).
- K1 mutacja: w `rust-port/engine/src/domain/playable.rs:2939` po `let current_turn = self.state.turn;` dodano `if current_turn == 50 { panic!("D5-MUTACJA-R1 tura 50"); }`. Wynik: oba testy FAILED, panika `src/domain/playable.rs:2940:33` z komunikatem `D5-MUTACJA-R1 tura 50`, exit 101. Plik przywrócony z kopii `scratchpad/eval-r1-playable.rs.orig`; `cmp` OK.
- K2: test `simulation_100_turns_same_seed_gives_identical_statistics` PASS (porównanie `Vec<TurnStats>` z dwóch przebiegów, seed 42).
- K3: CPU dwóch testów 29,3 s < 60 s; reguła grupowania nie wymaga osobnego targetu. Pełna grupa `suite_g01`: 537 passed, 0 failed (53,06 s wall).
- K4: `python3 tests/suites/generate.py --check` — OK (exit 0). `cargo test --test suite_guard` — 7 passed. `rustfmt +1.100.1 --edition 2021 --check tests/d5_sym100_tury.rs` — exit 0. `cargo clippy --locked --test suite_g01 -- -D warnings` — exit 0. `node tools/i18n/check-new-code-en.mjs --push --base 13f85d4a02` — 0 trafień, 123 linie w 13 plikach, exit 0. `git diff --check 13f85d4a02 HEAD` — exit 0, bez wyjścia.
- Weryfikacja twierdzeń raportu Operatora: `p6_wojna_hamulec.rs` ma 40 tur (zgodne z commitem); przeniesienie `p4_1i5b_siege_actions` g01→g02 i dołączenie `p6_zapis_migracje_generals_vectors` do g12 potwierdzone w diffie i przez generate --check; liczba testów g01 = 537 zgodna.

BLOKADY: brak blokad technicznych. Jedna rozbieżność z GOAL-em (pkt 1 poniżej).

ZARZUTY / USTALENIA:
1. [GOAL — AI vs AI nie jest zrealizowane wprost] `rust-port/engine/tests/d5_sym100_tury.rs:3-5` (doc: „the human player issues no commands”) oraz `:35-36` (`player_count >= 2`). Test prowadzi grę z jednym graczem ludzkim, który nic nie robi, i z AI dla pozostałych. Konstruktor `PlayableGame::new` zawsze tworzy gracza ludzkiego: `rust-port/engine/src/domain/playable.rs:2102` (`is_human: true`). Dlatego nie da się w obecnym API zbudować gry wyłącznie AI, a twierdzenie Operatora „session API has no separate AI-vs-AI mode” jest prawdziwe, ale nie zostało podparte wskazaniem tego miejsca w kodzie. Oczekiwana poprawka (jedna z dwóch): (a) w `10-operator-r1.md` i w doc-komentarzu testu dopisać jawnie: GOAL „AI vs AI” zrealizowany jako 100 tur faz AI przy biernym graczu ludzkim, z odwołaniem do `playable.rs:2102`, oraz wskazać, że pełny AI-vs-AI wymagałby zmiany konstruktora (poza zakresem D5 / zmiany zachowania silnika); albo (b) jeśli istnieje ścieżka tworzenia gry wyłącznie z graczami AI (do sprawdzenia w `playable.rs` przy `new` i `sync_ai_players_from_plan` ok. :1530-1545), użyć jej w teście. Wybór (a) nie wymaga decyzji właściciela, bo jest to opis faktu w kodzie; przy (b) nie zmieniać silnika.
2. [GOAL — „statystyki”] `d5_sym100_tury.rs:` funkcja `collect_stats` zbiera statystyki, ale nie są one nigdzie raportowane (brak wypisania/podsumowania); są wyłącznie porównywane na równość. Nit: dodać do raportu (w `10-operator-r1.md`) wartości końcowe `TurnStats` dla seeda 42 (np. liczba miast, populacja, liczba jednostek, liczba relacji wojny po turze 100), aby było widać, że symulacja realnie coś zmienia, a nie tylko że dwa przebiegi są identyczne (przy stałych statystykach K2 byłoby trywialne). Nie blokuje.
3. [Raport] `10-operator-r1.md` w sekcji TESTY dla K3 pisze, że pomiaru grupy PRZED/PO nie wykonano. Akceptowalne (K3 dotyczy czasu nowego testu, zmierzonego), ale w raporcie 11 pomiar grupy jest podany: 53 s wall dla całej `suite_g01`. Nit, bez poprawki kodu.

WERDYKT EWALUATORA: PASS-WITH-NOTES. Wszystkie kryteria końca K1–K4 i bramki z dispatchu zmierzone samodzielnie, zgodne z raportem Operatora. Zakres diffu mieści się w allowliście. Jedyne ustalenie w zakresie tematu to pkt 1 (opis realizacji GOAL „AI vs AI”), wymaga doprecyzowania w dokumentacji albo w teście; defenseNeeded=true.

RUNDY: 1/10

NASTĘPNY KROK: Obrona/Operator r2: doprecyzować pkt 1 (dokument + doc-komentarz testu z odwołaniem do playable.rs:2102, albo zmiana na ścieżkę wyłącznie-AI, jeśli istnieje), dopisać pkt 2 (wartości końcowe statystyk). Po poprawce ponowna ocena Evaluatorem przed Final Control.

DEPLOY/PUSH: NIE WYKONANO
