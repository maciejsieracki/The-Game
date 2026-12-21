# 00-dispatch — R-CLAUDE-CI-NORM-TERRAIN-A-20261221 (poprawka testu/CI, SONNET)

GOAL: test `norm_terrain_wszystkie_punkty_kodowe` (rust-port/engine/tests/p6_siege_tactics_inputs_terrain.rs:96) pada na CI (rustc 1.100.1):
FNV 273d34b6ba902644 vs oczekiwany 44927f2168f660ba (vectors.json); lokalnie (1.97) zielony. Hipoteza: std to_lowercase w norm_terrain
ma nowsze tablice Unicode niż ICU Node 22, z którego wygenerowano wektor (ten sam mechanizm co CI-UNICODE-A, commit 04bfdae5e — wzór rozwiązania
w rust-port/engine/tests/p6_1d_civ_bonuses.rs, lista UNCHANGED_IN_ICU).
Kroki: zainstaluj rustc 1.100.1 (rustup toolchain install 1.100.1 --profile minimal), odtwórz FAIL, wyznacz DOKŁADNIE różniące się punkty kodowe
(zrzut na obu toolchainach), potwierdź/obal hipotezę. Napraw tak jak w CI-UNICODE-A (test liczy wynik ICU dla tych znaków, oczekiwany hash
bez zmian, asercja, że dane gry ich nie zawierają) — rozważ wspólną listę/helper z p6_1d (bez zmiany produkcyjnej semantyki gry).
Jeśli dane gry (nazwy terenów) mogą zawierać takie znaki — opisz i NIE zmieniaj kodu produkcyjnego bez uzasadnienia parytetem.
Allowlista: rust-port/engine/tests/p6_siege_tactics_inputs_terrain.rs, ewentualny wspólny helper w rust-port/engine/tests/common/** (+ p6_1d_civ_bonuses.rs przy wspólnym helperze).
Bramki: test na 1.97 i 1.100.1; cargo test --locked --test p6_1d_civ_bonuses; fmt; clippy -D warnings; git diff --check.
Env: CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/civ3-target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0.
Bez pushu, PR, merge, deploy.
