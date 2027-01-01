STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Port wykonuje nagrody z wiosek 1:1 jak web (pin 07d2fbd72) w zakresie zawężonym po rundzie 4 (marsz gracza, AI, zapis/wczytanie, nagrody).

ODPOWIEDŹ NA ZARZUTY
1. PRZYJMUJĘ — heks jednostki-nagrody był liczony na eksploracji sprzed ruchu. Test `march_reveals_route_before_choosing_reward_spawn_hex` (`rust-port/engine/src/domain/village_rewards_session.rs:749`; korytarz 14x1, Wojownik (8,0), wioska (5,0), ruch do (3,0)) przed poprawką był czerwony: `left: PositionDto { x: 6, y: 0 }`, `right: PositionDto { x: 4, y: 0 }`. Po poprawce przechodzi.
   - `domain/playable_movement.rs:750-762`: przed hakiem `explored` = eksploracja fotela plus `explored.extend(visible_along_march_path(state, &model.mapa, &stack_ids, &move_path))`.
   - `domain/state.rs:1355`: `visible_along_march_path` liczy `compute_visible_along_path` z zasięgiem wzroku każdej jednostki stosu (ten sam resolver co mgła; web `main.ts:31635-31637`).
   - Jawna luka w nagłówku `village_rewards_session.rs:27`: odsłonięcia trasy trafiają tylko do zbioru przekazanego nagrodzie, nie do `PlayableFogSession::explored_by_human`. Faza AI i późniejsze marsze ich nie widzą, a jednostka-nagroda nie odsłania heksów dla kolejnej wioski na tej samej trasie. Wpływa to tylko na wybór heksu pojawienia się. Trwałego odsłaniania mgły nie dodałem (wariant dopuszczony w zarzucie).

ZMIANY/COMMIT: 7ad8a119fd56cb78f60f72aa8de0c2c2f5d56626 (claude-wip/d6-wioski), rodzic 3228064b22. Pliki: `rust-port/engine/src/domain/playable_movement.rs`, `state.rs`, `village_rewards_session.rs`. gra/ bez zmian. Raporty runu pozostają nieśledzone w worktree (commit ich nie obejmuje).
TESTY:
- przed poprawką: nowy test FAILED (1 failed);
- `cargo test --locked` (rust-port/engine): rc 0; 53 wyniki, 6063 passed, 0 failed, 10 ignored (przed: 6062 wg 31-evaluator-r6.md);
- `cargo clippy --locked --all-targets -- -D warnings`: rc 0;
- `cargo fmt --all -- --check`: rc 0;
- `node tools/bramki-przed-push.mjs --base origin/rust-port-wip/civ3-claude-20261220`: rc 0, 10 szybkich bramek zielonych. Długie i tylko-CI NIE URUCHOMIONE.
- Pierwsze uruchomienie pełnych testów zostało przerwane limitem czasu zadania w tle; podane wyniki pochodzą z drugiego, pełnego przebiegu.
- Web nie był uruchamiany; oczekiwany heks (4,0) wynika z kodu pinu (`main.ts:31636`, `villageRewards.ts` sortowanie: dystans, odkryte, q, r). Aplikacji Tauri nie uruchamiałem. `.target` usunięty.
BLOKADY: brak.
RUNDY: 6/10
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
