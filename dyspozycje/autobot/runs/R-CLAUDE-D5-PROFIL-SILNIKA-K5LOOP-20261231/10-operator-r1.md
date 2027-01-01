STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231
GOAL: Poz. 143 — profilowanie obliczeń silnika w teście p6_k5loop_wiring_a_pin (165–178 s CPU) i przyspieszenie bez zmiany wyników (K1 profil, K2 parytet bit w bit, K3 pomiar przed/po + bramki).

ZMIANY/COMMIT:
- Baza: 6535a2ac7c (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-prof, gałąź claude-wip/d5-prof, start dc0647af00).
- Zmieniony plik (allowlista rust-port/engine/src/**): rust-port/engine/src/domain/siege_tactics_pathstep.rs
  - `first_step_along_path_to_attack` (linie ok. 51–109): mapa rodziców BFS `parent` przeniesiona z domyślnego SipHash na `ParentMap` z hasherem `CellHasher` (nowy, linie ok. 39–66; finalizer splitmix64). Mapa jest używana WYŁĄCZNIE do `insert`/`contains_key`/`get` — nie ma iteracji, więc kolejność BFS, RNG i operacje na f64 są bez zmian.
  - Nie zmieniono: DIRS4, kolejności sprawdzeń, `st.board.occ` (nadal SipHash), testów, żadnego pliku poza allowlistą, gra/ nietknięte.
- Raport: dyspozycje/autobot/runs/R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231/10-operator-r1.md
- Commit: HEAD gałęzi claude-wip/d5-prof w worktree (pełny SHA w polu commit odpowiedzi strukturalnej). Zawiera wyłącznie powyższy plik i raport. Brak push, brak PR, brak merge.

PROFIL (K1, gdb-sampling, 30 próbek wątku roboczego podczas `p6_k5loop_wiring_a_pin::`; perf/samply niedostępne, brak debug line tables, więc dokładność na poziomie funkcji, nie linii):
- 23/30 próbek (77%): `siege_tactics_pathstep::first_step_along_path_to_attack<ProdPathEnv>` (najgłębsza ramka civ_engine), wywoływana z `siege_tactics_advance::advance_step_decide` (`siege_tactics_advance.rs:113`) przez `ProdBody::advance_enter` (`siege_tactics_loop.rs`).
- 3/30: `siege_tactics_inputs_terrain::norm_terrain` i `terrain_range_delta` (prepare_scene, start).
- 10/30: `ProdBody::start`; 9/30: `march_fire`; pojedynczo `can_attack_from` (2), `passable` (2), `bfs_first_step` (1).
- Wniosek: gorącym miejscem jest BFS ścieżki ataku piechoty, a w nim narzut hashowania kluczy kafelków (`(u64,u64)` z bitów f64) przy SipHash. Po zmianie profil nie był ponownie mierzony próbkowaniem (brak czasu/rundy); udział BFS po zmianie nie jest podany.

POMIAR PRZED/PO (K3, ten sam test binarny suite_slow, `--test-threads=1`, filtr `p6_k5loop_wiring_a_pin::`, 19 testów):
- PRZED (dc0647af00 / baza): WALL 163.68 s, USER 163.06 s, wynik 19 passed.
- PO (zmiana hasha): WALL 115.95 s, USER 115.79 s, wynik 19 passed.
- Zysk: ok. 29% mniej czasu wall i CPU (47.7 s). Uwaga: pomiary nie były wykonywane w idealnie izolowanych warunkach — na 4 rdzeniach działały inne tematy; obie serie były jednak krótkie i wykonane kolejno. Czas CPU (user) ma wartość diagnostyczną, zgodną z wallem.
- Zysk ~29% jest realny, ale nie jest przyspieszeniem o rząd wielkości; reszta czasu (ok. 116 s) pozostaje w BFS i w ciele zegara/ciosów.

TESTY:
- Build: `cargo test --test suite_slow --no-run` (PRZED i PO) — exit 0.
- Parytet (K2): `p6_k5loop_wiring_a_pin::` PO zmianie — 19 passed, 0 failed (wektory bajt w bajt: wektory_pinu_pelnej_bitwy_bajt_w_bajt, predkosc_bitwy_wektory_pinu_bajt_w_bajt, zmiana_predkosci_*, kolejnosc_trafienia_wiezy, rozkaz_ruchu_doktryny, itd.).
- Test determinizmu i pozostałe testy slow suite są w tym samym 19-testowym module; brak #[ignore], brak skracania seedów/tur.
- Cele dotknięte zmianą (pathstep użyty przez siege_tactics_advance / loop / player_order_attack): suite_g01 334 passed; suite_g02 335 passed; suite_g03 456 passed; suite_g06 526 passed, 1 ignored; suite_g07 377 passed; suite_g09 350 passed, 1 ignored; suite_g12 390 passed; wszystkie exit 0. Ignorowane testy są pre-istniejące (nie dotykano testów).
- Mutacja w zoptymalizowanym miejscu (K3): zamiana kolejności DIRS4 (N↔E) w siege_tactics_pathstep.rs → `wektory_pinu_pelnej_bitwy_bajt_w_bajt` FAILED, `predkosc_bitwy_wektory_pinu_bajt_w_bajt` FAILED (exit 101). Plik przywrócony z kopii (scratchpad/d5-pathstep-good.rs), `git diff` pokazuje tylko zamierzoną zmianę.
- `cargo fmt --check -p civ-engine`: exit 0.
- `cargo clippy --all-targets -- -D warnings`: exit 0.
- `git diff --check`: OK.

BLOKADY:
- Brak pomiaru po zmianie w profilerze próbkującym (tylko czas wall/CPU). Jeśli Evaluator wymaga udziału BFS po zmianie lub linii z debug info, potrzebny osobny przebieg (build z debug=line-tables-only).
- Dalsze przyspieszenie (SipHash w `st.board.occ`, koszt `ProdBody::start` i `march_fire`) jest poza zakresem tej rundy (mały, miejscowy diff).
- Brak perf/samply w środowisku.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator weryfikuje diff (allowlista, parytet, pomiar), Final Control zatwierdza. Operator nie integruje.
DEPLOY/PUSH: NIE WYKONANO
