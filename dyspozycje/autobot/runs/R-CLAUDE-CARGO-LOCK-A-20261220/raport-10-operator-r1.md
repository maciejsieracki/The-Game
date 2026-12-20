STATUS: PASS
DOMAIN: PROCESS
TEMAT: R-CLAUDE-CARGO-LOCK-A-20261220
GOAL: zatwierdzone Cargo.lock dla rust-port/engine i rust-port/view-model, wersje zgodne z projektem
ZMIANY/COMMIT: dd59a2ebcaabd70b35c8256c74def0f2009ec358 (claude-wip/cargo-lock-a): rust-port/engine/Cargo.lock (nowy), rust-port/view-model/Cargo.lock (nowy), rust-port/view-model/.gitignore (usunięto /Cargo.lock - to ono ignorowało plik), .github/workflows/rust-engine.yml (--locked w krokach cargo test, oba joby: parity_suite, --all-targets, bench release). Bez Cargo.toml/kodu/gra/.
Metoda: lock zasiany kopią rust-port/client/Cargo.lock, cargo metadata przycina do zależności crate'a, zachowując wersje.
Tabela wersji (engine/view-model = client = renderer; src-tauri):
 serde 1.0.229 = 1.0.229 = 1.0.229 | serde_derive 1.0.229 | serde_core 1.0.229
 serde_json 1.0.154 = 1.0.154 (src-tauri 1.0.151, niższy; sąsiednie crate'y = client)
 tracing 0.1.44 = 0.1.44 = src-tauri 0.1.44 | tracing-core 0.1.36 | tracing-attributes 0.1.31
 syn 3.0.10 (client; renderer 3.0.9) | proc-macro2 1.0.107 | quote 1.0.47 | itoa 1.0.19 | memchr 2.8.3 | zmij 1.0.23 | unicode-ident 1.0.27
 ab_glyph: nie występuje w engine ani view-model (0.2.32 we wszystkich lockach, które go mają: client/renderer/src-tauri) - golden hashe nietknięte.
TESTY:
 PRZED: cargo test --locked --no-run w engine i view-model: rc=101 ("cannot create the lock file").
 PO: --locked --no-run engine rc=0, view-model rc=0; view-model cargo test --locked rc=0 (wszystkie wyniki ok, 0 failed); engine --test bridge_contract --test playable_map_generation --test playable_slice --locked rc=0 (0 failed); git diff --check czysty.
CI: --locked dodane tylko do kroków cargo test (lock istnieje i jest zatwierdzony; fmt/clippy/bench --no-run bez zmian). CI nie uruchamiano.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
