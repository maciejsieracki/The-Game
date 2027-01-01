# Final Control r6 — R-CLAUDE-D6-WIOSKI-NAGRODY-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: port wykonuje nagrody z wiosek jak web (pin 07d2fbd72), w zakresie zawężonym dopiskiem po r4 (marsz gracza, AI, zapis/wczytanie, nagrody).
ZMIANY/COMMIT: stan oceniany 7ad8a119fd56cb78f60f72aa8de0c2c2f5d56626. Merge-base z 72f2815d74 i z origin/rust-port-wip/civ3-claude-20261220 = 72f2815d74. Zakres: katalog runu, rust-port/engine/Cargo.toml, src/domain/*, tests/**. Brak gra/, mapgen, render_frame (0 plików); bridge.rs i bridgeTypes bez zmian. Zakres mieści się w allowliście. Final Control nie zmieniał kodu i nie commitował.

## Orzeczenie o zarzutach

1. **ODDAL (bez dalszej poprawki).** Zarzut był zasadny i jest naprawiony w 7ad8a119fd.
   - Web: main.ts:31636, 43637, 44137 dodają widoczność trasy do `explored` przed nagrodami. `findVillageRewardSpawnHex` sortuje: dystans, odkryty, q, r.
   - Port: playable_movement.rs:750-762 dodaje `visible_along_march_path` (state.rs:1355, wzrok każdej jednostki stosu, `compute_visible_along_path`).
   - Test `march_reveals_route_before_choosing_reward_spawn_hex` odpowiada scenariuszowi z zarzutu. Po usunięciu `explored.extend(...)` jest czerwony: left (6,0), right (4,0) (11 passed / 1 failed). Na stanie końcowym przechodzi.
   - Brak trwałego odsłaniania mgły jest opisany jako jawna luka w nagłówku village_rewards_session.rs:27-31.
   - Tezy z odpowiedzi potwierdzone: cargo test 6063 passed / 0 failed, clippy rc 0.

## Kryteria końca (pomiar na 7ad8a119fd)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: mapowanie web -> port, także AI; hot-seat i braki jako jawne luki | `git grep checkVillageReward` na pinie i grep w porcie: 31643, 44139, 44148 -> playable_movement.rs:767; 42537 -> ai_turn_exec.rs:560; 31794 -> village_rewards_session.rs:102; 31976 -> :333; 43644 (G7), 43693 (G6), hot-seat -> jawne luki (nagłówek modułu, playable.rs:510). Lista G1-G10 z plik:linia jest w nagłówku tests/village_rewards_web_vectors.rs | spełnione (zakres zawężony) |
| K2: te same rozkłady i kolejność decyzji, strumień deterministyczny, pomiar kodem web | `gen.mjs` (git archive pinu, esbuild 0.25.10): rc 0, pick=24 gold=15 exclude=24 spawn=6; `cmp` z vectors.json: IDENTICAL. Kolejność web main.ts:31794-31940 (spawn, wykluczenie, losowanie kategorii, potem kwota) zgodna z nagłówkiem i testami portu. `village_rolls` z ziarna, tury i heksu | spełnione |
| K3: zapis i wczytanie, test czerwony bez poprawki | `cargo test --test village_rewards_save_load` przez most SaveGame/LoadGame przechodzi w pełnej bramce. Mutacja `hex.village = true` (wioska nie znika): czerwony (35 passed / 1 failed, asercja przed zapisem) | spełnione |
| K3: NOT_IMPLEMENTED dla wiosek w playable.rs | playable.rs:510: `villageRewardsEnabled:PARTIAL` z listą braków (dopuszczone dopiskiem po r4) | spełnione |
| K4: pełne testy silnika | `cargo test` w rust-port/engine: rc 0, 53 zestawy, 6063 passed / 0 failed / 10 ignored | spełnione |
| K4: clippy | `cargo clippy --locked --all-targets -- -D warnings`: rc 0 | spełnione |
| K4: bridge_contract | w pełnym cargo test i w bramce `bridge-contract-engine`: zielone | spełnione |
| K4: szybkie bramki | `node tools/bramki-przed-push.mjs --base origin/rust-port-wip/civ3-claude-20261220 --cel-cargo <target>`: rc 0, 10 zielonych, 0 czerwonych, 0 niesprawdzonych | spełnione |

Niezmierzone:
- Tabela K1 z raportu operatora (katalog runu): nie czytałem jej zgodnie z poleceniem. K1 zmierzyłem na kodzie i pinie.
- Bramki długie i tylko-CI (gpu3d, src-tauri/client clippy i testy, bridge-contract-cjs, MSRV, Windows): nie uruchomione, poza K4.

## Uwagi (nie wymagają poprawki przed integracją)

- playable_movement.rs, komentarz nad hakiem ("... and G7 (`main.ts:43644`) for the player"), sugeruje pokrycie G7. Nagłówek modułu i flaga PARTIAL mówią, że G7 jest luką (D6-23). Warto poprawić przy D6-23.
- Nagłówek village_rewards_session.rs: "only the spawn-hex choice is affected" dotyczy nagród z wiosek. Brak trwałego odsłonięcia trasy różni port od weba także w stanie mgły widocznym dla gracza. Orkiestrator powinien mieć to jako pozycję w rejestrze.
- W worktree d6-wioski raporty r4-r6 są nieśledzone przez Git (orkiestrator, przed integracją).

TESTY: jak w tabeli. CARGO_TARGET_DIR usunięty, worktree kontrolny usunięty.
BLOKADY: brak.
RUNDY: 6/10.
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
