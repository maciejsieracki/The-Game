STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231
GOAL: Poz. 143 — profilowanie obliczeń silnika w teście p6_k5loop_wiring_a_pin i przyspieszenie bez zmiany wyników (K1 profil z plik:linia i udziałem czasu, K2 parytet bit w bit + test determinizmu, K3 pomiar przed/po + bramki).
ZMIANY/COMMIT: Oceniany commit d1437bfdc93359d964a3d633d4f97ac4cb40367c (claude-wip/d5-prof). Diff względem bazy 6535a2ac7c: 3 pliki — 00-dispatch.md (nowy, dc0647af00), 10-operator-r1.md (nowy), rust-port/engine/src/domain/siege_tactics_pathstep.rs (+27/-1). Allowlista (rust-port/engine/src/**) zachowana; gra/ nietknięte. Kod: `ParentMap` z hasherem `CellHasher` (splitmix64) zamiast SipHash dla mapy rodziców BFS w `first_step_along_path_to_attack`. Zweryfikowano: mapa używana wyłącznie przez insert/contains_key/get, brak iteracji, więc kolejność BFS i wynik nie zależą od hasha; `st.board.occ`, DIRS4 i kolejność sprawdzeń bez zmian. Semantyka poprawna.
TESTY (wykonane przeze mnie w świeżym worktree --detach d1437bfdc9, CARGO_INCREMENTAL=0, worktree i target usunięte po bramkach):
- `cargo test --test suite_slow --no-run`: OK (5m09s).
- `suite_slow p6_k5loop_wiring_a_pin:: --test-threads=1`: 19 passed, 0 failed, 0 ignored, wall 120.5 s, user 118.9 s.
- `cargo fmt --check -p civ-engine`: exit 0.
- `cargo clippy --all-targets -- -D warnings`: exit 0.
- `git diff --check 6535a2ac7c HEAD`: OK.
- Nie powtarzałem: pomiaru PRZED (baza 6535a2ac7c), mutacji, pozostałych celów suite_g*, profilu gdb.
BLOKADY:
- K1 niespełnione w wymaganej formie: operator podał profil tylko na poziomie funkcji (gdb, 30 próbek), bez plik:linia i bez udziału czasu po zmianie (raport sam to przyznaje). Dispatch wymaga „gorące funkcje z plik:linia i udziałem czasu”.
- K2 niespełnione w wymaganej formie: dispatch wymaga „testu determinizmu identyczne bit w bit”. Operator twierdzi, że test determinizmu jest w 19 testach modułu, ale w pliku rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs nie ma testu determinizmu (w 19 testach są wektory bajt w bajt, kwantyzacja, kontrakty czasu, mutanty); grep „determin” w tym pliku daje tylko komentarz w linii 771. Nie wskazano też nazwy testu determinizmu ani wyniku.
- K3 częściowo: pomiar PRZED (163.68 s wall / 163.06 s user) nie został przez mnie odtworzony, a operator sam zaznacza, że obie serie były wykonane w warunkach niezizolowanych (inne tematy na 4 rdzeniach). Pomiar PO (120 s wall / 119 s user u mnie) potwierdza rząd wielkości zysku (~25–29%), ale przyspieszenie przed zmianą nie jest zweryfikowane.
- Raport operatora w kontrakcie wymaga SHA w polu ZMIANY/COMMIT; 10-operator-r1.md odsyła do „pełnego SHA w polu commit odpowiedzi strukturalnej” i nie podaje SHA.
- Mutacja (zamiana DIRS4 N↔E) udokumentowana przez operatora, nie powtórzona przeze mnie.
RUNDY: 1/10
NASTĘPNY KROK: Operator (ta sama gałąź, to samo ID) uzupełnia: (1) K1 — profil z plik:linia i udziałem czasu (build z debug=line-tables-only albo próbkowanie z adresami linii) oraz udział BFS po zmianie; (2) K2 — wskazać istniejący test determinizmu (nazwa, plik:linia) albo dodać test wykonujący tę samą bitwę dwukrotnie i porównujący wynik bit w bit, bez #[ignore] i bez skracania; (3) K3 — pomiar PRZED na bazie 6535a2ac7c w tych samych warunkach; (4) dopisać pełny SHA commita do raportu. Dopiero potem Evaluator runda 2.
DEPLOY/PUSH: NIE WYKONANO

Uwagi ustaleń (plik:linia, oczekiwana poprawka):
1. rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs (brak testu determinizmu) — dodać lub wskazać test determinizmu bit w bit dla p6_k5loop_wiring_a_pin; w raporcie podać nazwę i plik:linia.
2. dyspozycje/autobot/runs/R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231/10-operator-r1.md (sekcja PROFIL) — profil na poziomie plik:linia z udziałem czasu, także po zmianie; obecnie tylko funkcje (siege_tactics_pathstep::first_step_along_path_to_attack 77%).
3. 10-operator-r1.md (ZMIANY/COMMIT, POMIAR PRZED/PO) — pomiar PRZED na bazie 6535a2ac7c w tych samych warunkach, opis warunków (obciążenie rdzeni) i czas CPU.
4. 10-operator-r1.md (ZMIANY/COMMIT) — pełny SHA commita w treści raportu, zgodnie z kontraktem.
5. rust-port/engine/src/domain/siege_tactics_pathstep.rs:39-63 — kod zaakceptowany merytorycznie; bez zmiany oczekiwane, jedynie przy ewentualnej zmianie hasha powtórzyć parytet.
