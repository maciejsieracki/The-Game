STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-RENDER-PAYLOAD-A-20261220
GOAL: kompaktowe DTO render_session format 2 (<=500 kB), bez zmian engine/view-model/renderer/front/gra
ZMIANY/COMMIT: af6eed313 (rodzic = baza 84a0e4e09, merge-base potwierdzony); 4 pliki src-tauri (render_payload.rs, lib.rs, Cargo.toml, Cargo.lock); Cargo.toml/lock poza literalna allowlista, konieczne. Autor/stopka OK.
TESTY: cargo test --locked -p civ-desktop 9/9; fmt OK; clippy --all-targets -D warnings OK; git diff --check OK. Teza pomiaru (4 945 633 -> 53 554 B, asercja <=500 kB) potwierdzona testem.
UWAGI: encode_map bez debug_assert na spojnosc coord/len (z Evaluatora) - nieblokujace.
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: integracja orkiestratora, potem RENDER-PAYLOAD-B
DEPLOY/PUSH: NIE WYKONANO
