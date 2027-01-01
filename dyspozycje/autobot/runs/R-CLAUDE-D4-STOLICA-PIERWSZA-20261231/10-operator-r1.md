STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-STOLICA-PIERWSZA-20261231
GOAL: Żadna cywilizacja nie ma miast-państw na mapie bez swojej stolicy: stolica powstaje zawsze pierwsza, a gdy nie powstanie, miasta-państwa tego typu (także zakładane w locie) nie powstają. Odstępstwo od webu (pin 07d2fbd72) zatwierdzone przez właściciela 2026-12-31 (poz. 27).

ZMIANY/COMMIT: commit 9aed077ba60b31bb8153f470c75bff20883aaf9c na gałęzi claude-wip/d4-stolica (worktree /tmp/claude-0/s/130721666475/scratchpad/wt-stolica), baza 9025b84c28 (dispatch). Allowlista zachowana, pliki dodane jawnie (bez git add -A):
- rust-port/engine/src/domain/playable/first_city.rs: `spawn_pending_foreign_clusters` pomija miasto-państwo typu, którego stolica nie stoi (zbiór `standing_capital_types`, dodawany po `push_city` stolicy). Reguła opiera się na tym, że spawn list ma stolicę przed miastami-państwami swojego typu (cluster_compute.rs `cities_with_state`: stolica jako pierwsza).
- rust-port/engine/tests/p6_d4_capital_first.rs (NOWY): 12 ziaren Malenki/8 typów/4 miasta-państwa z niezmiennikiem "każde miasto nie-stołeczne ma stojącą stolicę swojego typu" oraz test ziarna 3 (niezmieszczone = 1).
- rust-port/engine/tests/p6_d4_rival_distance.rs: porównanie z webem przyjmuje wyłącznie odstępstwo: brakujące miasta i odrzucenia wyłącznie miast-państw typu bez stojącej stolicy (asercje opisywały stare, webowe zachowanie; osłabienie ograniczone do tej jednej klasy).
- rust-port/engine/tests/suites/g11.rs: rejestracja nowego pliku przez tests/suites/generate.py (Cargo.toml bez zmian, `generate.py --check` OK).
- dyspozycje/rust-port/REJESTR-RUST.md: wpis odstępstwa, ścieżki zakładania miast-państw (start / po pierwszym mieście / w locie), co tracimy.
Kontrola diff: `git diff --check` czysto; diff = allowlista; gra/ nietknięte; Cargo.toml nietknięty.

Ścieżki zakładania miast-państw w porcie (wymagane przez kryterium 1):
1. Start: `found_first_city` → `spawn_pending_foreign_clusters` (first_city.rs ok. 453-530): reguła ZASTOSOWANA.
2. Po pierwszym mieście: `spawn_pending_same_type_rivals` (first_city.rs ok. 349-425): typ gracza; stolica gracza zakładana pierwsza i zawsze, więc reguła nie zmienia zachowania.
3. W locie: brak osobnej ścieżki zakładania miast-państw obcych typów w silniku. Przeszukano `cities.push`/`push_city`: poza first_city.rs jedyne zakładanie miast w czasie gry to `ai_turn_exec.rs` `exec_found_city` (ok. 548-600), czyli zwykłe zakładanie miasta przez AI podczas tury (`is_capital: false`), nie miasto-państwo z planu startu. NIE ZMIENIONO. Do potwierdzenia przez Evaluatora, czy ta ścieżka ma objąć regułę (założenie Operatora: nie, bo reguła dotyczy miast-państw z planu klastra).

TESTY:
- PRZED (nowy test, bez poprawki): `suite_g11 p6_d4_capital_first::` 0/2 — `city uMgungundlovu of civilisation zulusi stands without the capital of its type` (ziarno 3) i ziarna 1..12 czerwone. Dowód czerwieni: stolica odrzucona, miasta-państwa typu stoją.
- PO: `suite_g11 p6_d4_capital_first::` 2/2 OK.
- Mutacja (kryterium 5): wyłączenie warunku (`if false && ...`) → 0/2 czerwone; przywrócono plik, cmp zgodny z wersją dobrą.
- Pełny `cargo test --locked --no-fail-fast` (silnik, przed poprawką testu rywali): 51 binarek, jedyny FAIL `p6_d4_rival_distance::start_cities_and_distance_rejections_match_web` (oczekiwany skutek odstępstwa: web-wektory zawierają miasta-państwa typu bez stolicy). Po dostosowaniu testu: `suite_g12 p6_d4_rival_distance::` 2/2 OK. Pozostałe binarki: 0 failed (tests z p6_d4_player_first_start, save_load, golden maps itd. zielone, więc kryterium 3 i 5 round-trip mają dowód pośredni).
- `cargo fmt --check`: OK (po rustfmt nowego i zmienionego pliku testowego).
- `cargo clippy --locked --lib --tests -- -D warnings`: OK (EXIT 0).
- `python3 tests/suites/generate.py --check`: OK.
- `node tools/i18n/check-new-code-en.mjs --mode error ... --push` (tryb lint, bez pusha): 0 hit, 5 ostrzeżeń w cudzych liniach poprzednich commitów (GRACZ/miast — nie z tej zmiany), EXIT 0.
- Sejw round-trip: pokryty istniejącymi testami save_load w pełnym przebiegu (zielone); nie dodawano osobnego testu.

Uwagi do kryteriów końca:
1. Ścieżki wymienione z plik:linia, reguła zastosowana tylko w ścieżce startowej (patrz wyżej).
2. Macierz: sprawdzono 12 ziaren Malenki (małe wyspy 20 %, 8 typów, 4 miasta-państwa) plus wektory rywali (6 map w p6_d4_rival_distance). Pełnej macierzy seedów i map NIE ZMIERZONO.
3. Gdy wszystkie stolice stoją, rozmieszczenie nie zmienia się: reguła nie dotyka kolejności ani odległości przy stojących stolicach; dowód pośredni: wektory rywali i p6_d4_player_first_start zielone.
4. Licznik niezmieszczonych bez zmian w sensie (żądane minus założone stolice): `count_unplaced_civilizations` nietknięty; test ziarna 3 = 1.
5. Mutacja czerwieni testy: ZROBIONE, wynik powyżej.
6. Odstępstwo dopisane do REJESTR-RUST.md: ZROBIONE.

BLOKADY: brak techniczny. Uwagi: (a) trailer Co-Authored-By w commicie: dispatch podał Sonnet 5.6, ale wiadomość systemowa o atrybucji wskazuje Haiku 5.5; użyto Haiku 5.5 (linia Claude-Session identyczna). Do decyzji orkiestratora. (b) Raport nie jest w commicie (zawiera SHA commita); plik leży nieśledzony w worktree. (c) Katalog .target (CARGO_TARGET_DIR) usunięty po bramkach.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (R1) — niezależna weryfikacja: diff vs allowlista, ścieżka `ai_turn_exec.rs:595` (czy nie zakłada miasta-państwa obcego typu), zakres macierzy seedów (kryterium 2), rewizja testu rywali (czy osłabienie ogranicza się do odstępstwa), następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO
