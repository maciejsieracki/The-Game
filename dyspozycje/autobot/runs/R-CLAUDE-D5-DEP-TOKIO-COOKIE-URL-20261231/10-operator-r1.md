STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-TOKIO-COOKIE-URL-20261231
GOAL: Usunąć podatności z poz. 136 (tokio 1.54.0, RUSTSEC-2026-0384, rust-port/renderer), 137 (cookie 0.18.2, RUSTSEC-2026-0594) i 138 (url 2.5.8, RUSTSEC-2026-0592) podbiciem w Cargo.lock w zgodnym zakresie semver (cargo update -p ... --precise), bez zmian manifestów, gra/ i zachowania.

ZMIANY/COMMIT: allowlista (/**/Cargo.lock poza gra/, katalog runu). Gałąź claude-wip/d5-deps-tcu, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-deps-tcu. Commit: patrz pole `commit` w wyniku StructuredOutput (ten raport jest w tym samym commicie, więc SHA nie jest tu wpisany).
- rust-port/renderer/Cargo.lock: tokio 1.54.0 -> 1.54.1 (checksum zmieniony; 2 linie).
- rust-port/spike-gpu-embed/Cargo.lock: cookie 0.18.2 -> 0.18.3, url 2.5.8 -> 2.5.9, form_urlencoded 1.2.2 -> 1.2.3 (wymagana zależność url) (12 linii).
- src-tauri/Cargo.lock: cookie 0.18.2 -> 0.18.3, url 2.5.8 -> 2.5.9, form_urlencoded 1.2.2 -> 1.2.3 (12 linii). Cargo 1.97 zmienił nagłówek `version = 3` na 4; przywrócono 3, żeby diff zawierał tylko podbite pakiety (weryfikacja --locked przeszła na formacie 3).
- Brak zmian w manifestach (Cargo.toml), gra/, kodzie źródłowym.
- Locki bez cookie/url (renderer, engine, client, view-model, i18n, tools/web_compare) nie zostały zmienione. tokio 1.53.1 w src-tauri i spike jest poza zakresem podatności (affected tylko 1.54.0), więc nie podbijano.

K1 (advisory, z lokalnej bazy ~/.cargo/advisory-db, commit 3231c623 z 2026-12-30):
- RUSTSEC-2026-0384 (tokio): affected 1.54.0 (wersja wycofana/yanked), patched >= 1.54.1, unaffected < 1.54.0. Dotyczy tokio::time::Interval (race condition, use-after-free). Podbito do 1.54.1.
- RUSTSEC-2026-0594 (cookie): patched >= 0.18.3; dotyczy PrivateJar::add przy fork(); podbito do 0.18.3.
- RUSTSEC-2026-0592 (url): patched >= 2.5.9; stack overflow w Url::origin() dla zagnieżdżonych blob:; podbito do 2.5.9.
- Po zmianie: cargo tree --locked -i cookie => cookie v0.18.3 (tauri v2.11.5), -i url => url v2.5.9, -i tokio (src-tauri, spike) => 1.53.1 (nieobjęte).

TESTY (przed = lock z FETCH_HEAD/HEAD worktree; po = po zmianie). Wszystkie na CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree (usunięty po bramkach).
- K3 cargo metadata --locked (czas wall / user, przed -> po):
  - renderer: 0.279 s / 0.075 s -> 0.092 s / 0.055 s; OK
  - spike-gpu-embed: 0.715 s / 0.314 s -> 0.322 s / 0.255 s; OK
  - src-tauri: 0.447 s / 0.262 s -> 0.310 s / 0.237 s; OK
  (pomiar na współdzielonym obciążeniu, load ok. 4-6 na 4 rdzeniach; różnice czasu nie są miarodajne.)
- rust-port/renderer: `cargo clippy --locked --all-targets -- -D warnings -A clippy::needless_range_loop` exit 0; `cargo test --locked --all-targets --no-fail-fast` exit 0, 869 passed, 0 failed (czas real 5m41 s, user 6m42 s).
- rust-port/spike-gpu-embed: `cargo test --locked --all-targets --no-fail-fast` exit 0 (42 + 2 passed, 0 failed); `cargo clippy --locked --all-targets -- -D warnings -A clippy::needless_range_loop` exit 0.
- src-tauri: `cargo test --locked --no-fail-fast` exit 0 (85 passed, 0 failed; czas real 9m56 s, user 15m37 s); `cargo clippy --locked --all-targets -- -D warnings -A clippy::needless_range_loop` exit 0 (real 1m28 s).
- `node tools/cargo-locked-check.mjs`: workflow=13 komend-cargo=51 Cargo.lock=8 naruszeń=0, exit 0.
- `git diff --check`: exit 0.

UWAGI (nie blokują):
1. Lint `clippy::needless_range_loop` w rust-port/renderer/tests/cities_revolt_web.rs:230 kończy `cargo clippy -D warnings` na lokalnym Rust/Clippy 1.97 (kontener). To lint źródłowy, niezależny od locków; istnieje przed zmianą. Do bramek użyto `-A clippy::needless_range_loop`, żeby sprawdzić wpływ locków. CI (rust-renderer.yml:112) używa tego samego polecenia bez -A, więc przed mergem trzeba potwierdzić zgodność z przypiętym toolchainem CI (repo komentuje clippy 1.100.1). Nie zmieniano źródeł (poza allowlistą).
2. Renderer: tokio 1.54.1 jest w Cargo.lock, ale `cargo tree --locked -i tokio` w tym crate nie zwraca ścieżki (wpis lock bez aktywnej zależności w domyślnym grafie). Podbicie dotyczy wpisu w locku, zgodnie z zadaniem.
3. Pominięto: clippy/test z feature `gpu` renderera (wgpu, poza zakresem tej zmiany; cargo update nie dotyka wgpu).
4. Nie uruchamiano natywnej aplikacji Tauri (zgodnie z dispatchem).

BLOKADY: brak blokad technicznych. Uwaga nr 1 wymaga potwierdzenia przez Evaluatora/CI, czy lint jest obecny także pod przypiętym toolchainem.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (ta sama gałąź claude-wip/d5-deps-tcu, ten sam ID) weryfikuje K1-K3 na commicie; potem Final Control; integracja orkiestratora po FC.
DEPLOY/PUSH: NIE WYKONANO
