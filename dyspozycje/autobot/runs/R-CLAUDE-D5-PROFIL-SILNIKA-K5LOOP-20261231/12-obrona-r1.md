STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231
GOAL: Poz. 143 — profilowanie obliczeń silnika w teście p6_k5loop_wiring_a_pin i przyspieszenie bez zmiany wyników (K1 profil z plik:linia, K2 parytet i determinizm bit w bit, K3 pomiar przed/po w tych samych warunkach i bramki). Obrona R1: odpowiedzi na zarzuty 1–5 Evaluatora.

ZMIANY/COMMIT:
- Kod operatora (bez zmian w Obronie): `d1437bfdc93359d964a3d633d4f97ac4cb40367c` — `rust-port/engine/src/domain/siege_tactics_pathstep.rs` (hasher CellHasher dla mapy rodziców BFS).
- Obrona, commit 1: `c0011ea7a70b959450f0236b9af05f31d6ba9063` — `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs` (+58: test `determinizm_dwa_przebiegi_bit_w_bit`, linia 487) i `dyspozycje/autobot/runs/R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231/10-operator-r1.md` (dopisana sekcja KOREKTA, bez zmiany treści operatora).
- Obrona, commit 2 (ten raport): SHA w polu `commit` odpowiedzi strukturalnej (HEAD gałęzi claude-wip/d5-prof).
- Allowlista: rust-port/engine/src/** nietknięte w Obronie; gra/ nietknięte; `git add` konkretnych plików; `11-evaluator-r1.md` (niezacommitowany plik Evaluatora w worktree) NIE dodany do commita.

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ — zarzut trafny: poprzedni raport twierdził, że test determinizmu jest w 19-testowym module; nie było testu porównującego dwa przebiegi (grep `determin` w `p6_k5loop_wiring_a_pin.rs` trafia tylko w komentarz (pozostałe trafienia to komentarz w innym teście); testy wektorowe porównują z pinem, nie z drugim przebiegiem).
   Naprawa: dodany test `determinizm_dwa_przebiegi_bit_w_bit` (`rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:487`), bez `#[ignore]`, bez skracania. Uruchamia wektor pierwszy w trybie `skip` i pierwszy w trybie `realtime`, po dwa razy w jednym procesie, i porównuje: bity `hp` i `max_hp` każdej jednostki, `side`, `dead`, `routed`, `removed`, zwycięzcę, turę, wyłom, liczbę rzutów RNG oraz `assert_eq!(a, b)` na całym `SessionOutcome`.
   Dowód: `p6_k5loop_wiring_a_pin::` 20 passed, 0 failed, 0 ignored, `--test-threads=1`, finished in 114.28 s (log: `/tmp/claude-0/s/978716030049/scratchpad/wt-prof-final-tests.log`). Test samodzielnie: `determinizm_dwa_przebiegi_bit_w_bit ... ok` (0.58 s).
   Ograniczenie: test wychwytuje niedeterminizm ujawniający się między dwoma przebiegami w jednym procesie (np. losowa kolejność iteracji `HashMap` z `RandomState`, która różni się między instancjami); nie dowodzi zgodności między procesami. Zgodność z webem pozostaje w wektorach pinu.

2. PRZYJMUJĘ — zarzut trafny: profil operatora był na poziomie funkcji (gdb, 30 próbek, bez linii), a udział BFS po zmianie nie był podany.
   Naprawa: build testowy z `CARGO_PROFILE_TEST_DEBUG=line-tables-only` (tylko do profilowania, osobny build; gate'y i czasy z buildu debug=0), gdb, 90 próbek wątku testu podczas `p6_k5loop_wiring_a_pin::` (bez determinizmu). Surowe stosy: `/tmp/claude-0/s/978716030049/scratchpad/wt-prof-samples/s001.txt` … `s090.txt`; parser: `/tmp/claude-0/s/978716030049/scratchpad/wt-prof-parse.py`.
   Wyniki:
   - Udział BFS (`first_step_along_path_to_attack`) w stosach: 53/90 = 58,9 %. Przed zmianą (function-level, operator, 30 próbek): 23/30 = 77 %. Różne n i poziom szczegółu — nie jest to like-for-like miara zysku.
   - Gorące miejsca po zmianie (najgłębsza ramka projektu, % z 90 próbek):
     - `rust-port/engine/src/domain/siege_tactics_pathstep.rs:104` `parent.contains_key(&nk)` — 15 (16,7 %)
     - `siege_tactics_pathstep.rs:117` `parent.insert(nk, Some(cur))` — 9 (10,0 %)
     - `siege_tactics_pathstep.rs:111` `st.board.occ.contains_key(&nk)` (nadal SipHash) — 6 (6,7 %)
     - `siege_tactics_pathstep.rs:48-49` `CellHasher::finish` — 2 (2,2 %)
     - `siege_tactics_inputs_terrain.rs:47` `norm_terrain` (poza BFS, prepare_scene) — 7 (7,8 %)
     - `src/domain/battle_setup_terrain.rs:489` `at_f` (z `passable_for_unit` w BFS) — 5 (5,6 %)
   - Wniosek: po zmianie koszt BFS to operacje na mapie (probe/insert), a nie sam SipHash; dalszy zysk wymagałby zmiany struktury BFS — poza małym, miejscowym diffem D5-143.

3. PRZYJMUJĘ — zarzut trafny: pomiar PRZED 163,68 s nie był zweryfikowany ani izolowany.
   Naprawa: powtórzony pomiar, dwie naprzemienne serie, ten sam plik testowy (binaria: `/tmp/claude-0/s/978716030049/scratchpad/bin-base-d0` z pathstep z `6535a2ac7c`, `bin-new-d0` z `d1437bfdc9`; skrypt: `/tmp/claude-0/s/978716030049/scratchpad/wt-prof-timing.sh`; log: `wt-prof-timing-summary.txt`). Filtr `p6_k5loop_wiring_a_pin::` z `--skip determinizm_` (19 testów jak w pomiarze pierwotnym), `--test-threads=1`, build debug=0.
   Obciążenie (loadavg 1 min przed biegiem; 4 rdzenie, współdzielone z innymi tematami): BASE 13,93 i 6,14; NEW 6,66 i 8,62.
   | wariant | run | WALL [s] | USER/CPU [s] |
   |---|---|---|---|
   | BASE 6535a2ac7c | 1 | 169,35 | 160,28 |
   | BASE 6535a2ac7c | 2 | 158,80 | 153,48 |
   | NEW d1437bfdc9 | 1 | 123,76 | 122,46 |
   | NEW d1437bfdc9 | 2 | 123,31 | 116,97 |
   Średnie: BASE WALL 164,07 s / CPU 156,88 s; NEW WALL 123,54 s / CPU 119,72 s. Redukcja WALL −24,7 %, CPU −23,7 %. Zakresy serii są rozłączne (BASE min 158,8 s, NEW max 123,8 s). Pomiar 163,68 s z raportu operatora jest uznany za nieistotny dla wniosku.
   Ograniczenie: środowisko współdzielone, obciążenie zmienne (6–14); wynik liczbowy traktować jako ±kilka procent, kierunek jest jednoznaczny.

4. PRZYJMUJĘ — zarzut trafny: w raporcie operatora ZMIANY/COMMIT odsyłał do „odpowiedzi strukturalnej”.
   Naprawa: w `10-operator-r1.md` (sekcja KOREKTA, commit c0011ea7a70b959450f0236b9af05f31d6ba9063) podany pełny SHA zmiany operatora `d1437bfdc93359d964a3d633d4f97ac4cb40367c` oraz SHA commita obrony w tym raporcie (pole `commit`). Dowód: `git -C /tmp/claude-0/s/978716030049/scratchpad/wt-prof log --oneline -3`.

5. PRZYJMUJĘ — zarzut nie wymaga zmiany kodu: Evaluator zaakceptował `rust-port/engine/src/domain/siege_tactics_pathstep.rs:39-63` (CellHasher) i nie wskazał defektu. Obrona nie zmienia tego pliku.
   Dowód: `git diff 6535a2ac7c..c0011ea7a7 -- rust-port/engine/src/` zawiera wyłącznie zmianę operatora z `d1437bfdc9` (28 linii w `siege_tactics_pathstep.rs`); w Obronie `git diff d1437bfdc9..c0011ea7a7 -- rust-port/engine/src/` jest puste. Ponowna mutacja nie była potrzebna (kod bez zmian; dowód mutacji DIRS4 z raportu operatora: `wektory_pinu_pelnej_bitwy_bajt_w_bajt` i `predkosc_bitwy_wektory_pinu_bajt_w_bajt` FAILED przy zamianie N↔E).

TESTY:
- `cargo test --test suite_slow --no-run` — exit 0 (build debug=0, po dodaniu testu; także build z line-tables-only do profilu).
- `p6_k5loop_wiring_a_pin::` (20 testów, w tym nowy) — 20 passed, 0 failed, 0 ignored; 114.28 s; `--test-threads=1`.
- `cargo fmt -p civ-engine` zastosowany (zmienił tylko formatowanie nowego testu w `p6_k5loop_wiring_a_pin.rs`); `cargo fmt --check -p civ-engine` exit 0.
- `cargo clippy --all-targets -- -D warnings` — exit 0 (uruchomione przed `cargo fmt`, które zmienia wyłącznie układ linii; kod identyczny).
- Pomiary: patrz zarzut 3 (BASE/NEW, 2+2 biegi, wszystkie 19 testów passed we wszystkich biegach, oraz 20/20 w końcowym biegu).
- Suite'y g01/g02/g03/g06/g07/g09/g12 nie były uruchamiane ponownie: nie zawierają modułu `p6_k5loop_wiring_a_pin` (tylko `tests/suites/slow.rs`) i kod pathstep jest identyczny z raportem operatora (zielone tam).
- Po bramkach usunięto `wt-prof/.target` (dysk).

BLOKADY:
- Profil po zmianie zrobiony na 90 próbkach gdb; gdb zatrzymuje proces przy każdej próbce, więc czas bywa zawyżony; udziały należy czytać jako orientacyjne (±kilka punktów procentowych).
- Brak perf/samply w środowisku (zgodnie z raportem operatora).
- Brak porównania profilu „przed” na poziomie linii (profil przed zmianą pozostaje function-level od operatora); nie był wymagany zarzutem 2.
- Obciążenie maszyny przez inne tematy (loadavg 6–14 na 4 rdzeniach) — pomiary powtórzono naprzemiennie, ale nie w izolacji.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (runda 2) weryfikuje commit `c0011ea7a70b959450f0236b9af05f31d6ba9063` i commit raportu (HEAD) oraz odpowiedzi 1–5; Final Control po PASS Evaluatora. Orkiestrator integruje tylko po Final Control.
DEPLOY/PUSH: NIE WYKONANO
