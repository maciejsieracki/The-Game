# DISPATCH R-CLAUDE-R3D-SHELL-KONTRAKT-20261222 (3D: OPUS low wszystkie etapy)
KONTEKST: engine bridge_contract tauri_shell_wires_the_same_command_and_event_contract (rust-port/engine/tests/bridge_contract.rs ok. :1572) pada: oczekuje 2 wystąpień #[tauri::command] w src-tauri/src/lib.rs, jest 6 — komendy okna 3D (gpu3d_input itd., tematy OKNO/KAMERA/WEJSCIE) dodane bez aktualizacji kontraktu. Błąd sprzed ZAZNACZENIE-B (3 FC go odnotowały).
GOAL: ustal, które komendy są poprawnym kontraktem powłoki (główne: dispatch/zdarzenia silnika; gpu3d: komendy okna map3d) i zaktualizuj test, by sprawdzał pełny, jawny zbiór nazw komend i zdarzeń (nie tylko liczbę) — bez luzowania sensu kontraktu (komendy silnika nadal przez jeden dispatch). Komend nie usuwaj; martwe opisz w raporcie.
DOWÓD: bridge_contract 34/34; negatyw lokalny (dodana fikcyjna komenda → test pada), niecommitowany.
ALLOWLISTA: rust-port/engine/tests/bridge_contract.rs, runs/<ID>/ (src-tauri/src/lib.rs tylko do odczytu).
BRAMKI: cargo test (engine) --test bridge_contract, clippy -D warnings --tests, fmt, diff --check. CARGO_TARGET_DIR prywatny, usuwany.
