STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-STOLICA-PIERWSZA-20261231
GOAL: Żadna cywilizacja nie ma miast-państw na mapie bez swojej stolicy: stolica powstaje zawsze pierwsza, a gdy nie powstanie, miasta-państwa tego typu (także zakładane w locie) nie powstają. Odstępstwo od webu (pin 07d2fbd72) zatwierdzone przez właściciela 2026-12-31 (poz. 27).
ZMIANY/COMMIT: commit 122c41adac078cc503119bff2cfea621ad61b001 (gałąź claude-wip/d4-stolica, worktree /tmp/claude-0/s/130721666475/scratchpad/wt-stolica), baza 9aed077ba6 (runda 1 Operatora). Commit zawiera 4 pliki, dodane jawnie (bez git add -A): dyspozycje/rust-port/REJESTR-RUST.md (wpis odstępstwa, ścieżki z plik:linia), rust-port/engine/src/domain/playable/first_city.rs (tylko komentarz po angielsku, reguła bez zmian), rust-port/engine/tests/p6_d4_capital_first.rs (asercja kolejności spawnu i macierz 48 gier), rust-port/engine/tests/p6_d4_rival_distance.rs (dokładne porównanie z webem, niezmiennik, doc-komentarz). Cargo.toml, tests/suites/** i gra/ nietknięte. Pliki 10-operator-r1.md i 11-evaluator-r1.md pozostają nieśledzone (nie wchodzą do commita).

ODPOWIEDZI NA ZARZUTY EVALUATORA R1:
1. PRZYJMUJĘ — porównanie z webem znów dokładne: rival_distance.rs:291 `if cities != expected`, gdzie `expected` to lista web bez wyłącznie miast-państw typu bez stojącej stolicy (filtr `is_dropped_city_state`). Kolejność i krotność są sprawdzane we wszystkich przypadkach. Dowód: `suite_g12 p6_d4_rival_distance` — 8/8 przypadków „0 differences”, test result: ok. 2 passed.
2. PRZYJMUJĘ — trwały niezmiennik w check_case (rival_distance.rs ok. l. 296–311): każde miasto-państwo (nie stolica, właściciel z simplified_diplomacy_owners lub typ_city_copy_owners) ma stojącą stolicę swojego typu. Zakres celowo ograniczony do miast-państw: miasta rywali tego samego typu (np. właściciele 13, 16–19 w logu) nie są w plan.ai_owners, a ich civ to typ gracza, którego stolica zawsze stoi; pierwsza wersja niezmiennika objęła je błędnie i została zawężona (to doprecyzowanie definicji, nie osłabienie). Macierz: p6_d4_capital_first.rs:182 `no_city_state_without_its_capital_on_the_matrix` — Malenki i Mały × (wyspy 20 %, wyspy, kontynenty, pangea) × ziarna 1–6, 8 typów, 4 miasta-państwa: `matrix: 48 games, 3 refused capitals, 9 dropped city states in the plan`, test result: ok. 3 passed (z seedem 3 i 12 ziarnami wyspowymi). Macierz webowa rival_distance: 8 przypadków (Malenki/Mały; pangea, ziemia, wyspy, kontynenty), 0 różnic.
3. PRZYJMUJĘ (zabezpieczenie testowe, nie strukturalne) — p6_d4_capital_first.rs:138 `assert_capital_precedes_its_city_states` sprawdza na planie PRZED założeniem miast (`spawn_cities` jest opróżniane przez `found_first_city`), że każde miasto-państwo ma wcześniej na liście stolicę swojego typu. Wywołane w testach wyspowych (l. 79) i w macierzy (l. 188). Promocja: start_position.rs:415–446 — zastępcza stolica to pierwsze zaakceptowane miasto typu w kolejności slotów, więc poprzedza pozostałe miasta-państwa tego typu; asercja to obejmuje. NIE ZMIERZONO, czy promocja wystąpiła w badanych ziarnach. Pre-pass nie wdrożono: nie zna akceptacji stolicy przed `check_can_found` i zmieniłby kolejność lokacji, co łamie kryterium 3.
4. PRZYJMUJĘ — komentarz w first_city.rs:458–463 przetłumaczony na angielski. Dowód: `tools/i18n/check-new-code-en.mjs --mode error --base 9d4cc43d75` na commicie: `new-code-en: 0 hit(s); 0 warning(s)`.
5. PRZYJMUJĘ — rival_distance.rs:165–166: doc HUMAN_OWNER własny; doc „Positions the session refused…” przeniesiony nad `fn port_rejected` (l. 202–204).
6. PRZYJMUJĘ — REJESTR-RUST.md (wpis 2026-12-31 D4 STOLICA, l. 4288) z numerami linii: first_city.rs `found_first_city` l. 92, wywołania l. 142–143, `spawn_pending_same_type_rivals` l. 349–427, `spawn_pending_foreign_clusters` l. 453–560 (reguła l. 463, 473–475, 522–524), miasto-bonusowe stolicy l. 602; ai_turn_exec.rs `ai_owner_list` l. 122–148 (sugerowane 118–130 obejmowało tylko doc i początek; treść kończy się w l. 148), `exec_found_city` l. 548, wywołanie l. 677. Poprawka tekstu ścieżki (3) dopisana: zwykłe miasta AI, `is_capital: false` (ai_turn_exec.rs:595 w `exec_found_city`).

TESTY:
- Przed poprawkami (runda 1, dla odniesienia): p6_d4_capital_first 0/2 czerwone bez reguły; rival_distance 1 FAIL (oczekiwany skutek odstępstwa).
- Po poprawkach, kolejno:
  - `cargo test --locked --test suite_g11 p6_d4_capital_first -- --nocapture`: 3/3 ok (ostatni przebieg: `matrix: 48 games, 3 refused capitals, 9 dropped city states in the plan`).
  - `cargo test --locked --test suite_g12 p6_d4_rival_distance`: 2/2 ok, 8 przypadków po 0 różnic.
  - Mutacja (`if false && is_city_state && ...` w first_city.rs): suite_g11 p6_d4_capital_first 0/3, czerwone (wszystkie trzy testy). Plik przywrócony, cmp zgodny.
  - Pełny `cargo test --locked --no-fail-fast` silnika (przed ostatnią zmianą czysto tekstową w pliku testu: pętla po stałej `map_sizes`): 5876 passed, 0 failed, EXIT 0.
  - `cargo test --locked` view-model: 160 passed, 0 failed, EXIT 0. `cargo test --locked` client: 293 passed, 0 failed, EXIT 0.
  - `cargo clippy --locked --lib --tests -- -D warnings`: EXIT 0 (po ostatniej zmianie).
  - `cargo fmt -- --check`: EXIT 0.
  - `python3 tests/suites/generate.py --check` (w rust-port/engine): OK, grupy i Cargo.toml zgodne.
  - `git diff --check`: czysto.
  - `node tools/i18n/check-new-code-en.mjs --mode error ...` na commicie: 0 hit, 0 warning, EXIT 0.
  - Sejw round-trip: pokryty pełnym przebiegiem silnika (testy save_load zielone); bez osobnego testu.
- Katalog .target (CARGO_TARGET_DIR) usunięty po bramkach. Worktree tematu nieusunięty.
- Procesy: tylko własne; obce procesy (np. wt-rzeki) nie były dotykane.

BLOKADY: brak technicznych.
UWAGI (DO DECYZJI CZŁOWIEKA / ORKIESTRATORA):
- Atrybucja commita: dispatch wymaga linii `Co-Authored-By: Claude Sonnet 5.6`, a obowiązująca instrukcja atrybucji tej sesji wskazuje `Co-Authored-By: Claude Haiku 5.5`. Użyto Haiku 5.5 (zgodnie z instrukcją systemową; linia Claude-Session identyczna). Ta sama rozbieżność jest w commicie Operatora (9aed077). Do decyzji orkiestratora, czy zmienić trailer.
- Zabezpieczenie kolejności (zarzut 3) jest testowe: reguła nadal zakłada, że stolica typu stoi przed jego miastami-państwami w spawn_cities. Strukturalna gwarancja wymagałaby zmiany kolejności lub pre-passu; decyzja, czy to wystarcza na etap, należy do Final Control.
- Promocja zastępczej stolicy: poprawność wynika z analizy kodu i asercji planu, nie z pomiaru na ziarnach z testów.

RUNDY: 1/10 (obrona rundy 1; Evaluator r2 i Final Control pozostają)
NASTĘPNY KROK: Evaluator (r2) — weryfikacja commita 122c41adac078cc503119bff2cfea621ad61b001 względem zarzutów 1–6 i allowlisty; następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO
