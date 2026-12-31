# Obrona, runda 2 (samo scalenie z wip)

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225 (D2-92 i D2-23)
GOAL: bitwa w oknie 3D jest rysowana w rozdzielczości wynikającej ze skali ekranu, takiej samej niezależnie od oddalenia mapy, jak w web.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — wykonane dokładnie według dopisku rundy 2: samo scalenie, `git merge --no-ff`, bez przebazowania i bez przepisywania commitów. Commit scalenia `507cc9f2af04e61f9f267640284fe2745a675ffb`, rodzice `a1e7be99aa` i `5f18d6efd7`. Dowody niżej.

## ZMIANY/COMMIT

- Scalony lokalny `origin/rust-port-wip/civ3-claude-20261220` w stanie `5f18d6efd7` (nowszy niż `975ac6912f` z dopisku).
- Jeden konflikt: lista importów w `src-tauri/src/gpu3d/siege_tests.rs:31-35`. Zachowane obie strony: `publish_guards` (wip) i `test_render_window` (temat). `rustfmt --check` kod 0.
- `runtime.rs` i `lib.rs` scalone automatycznie. `git diff 5f18d6efd7 507cc9f2af` pokazuje w `src-tauri` tylko zmiany tematu z rundy 1: `battle.rs`, `resize_leak_tests.rs`, `runtime.rs`, `siege_tests.rs` i komentarz w `lib.rs`.
- D2-24+25+87 nie ma jeszcze na scalonym wip (`claude-wip/d2-nastepna-armia` nie jest jego przodkiem), więc nie było jego zmian w `runtime.rs` do zachowania.
- Żaden test nie zniknął: każda nazwa testu `#[test]` z obu rodziców jest po scaleniu. Liczba atrybutów w `src-tauri/src`: temat 301, wip 340, po scaleniu 344 (340 i 4 testy tematu).
- Poza scaleniem tylko ten raport (osobny commit).

## TESTY

Rust 1.100.1, na drzewie `507cc9f2af`, każde polecenie cargo pod wspólną blokadą z limitem czasu.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 367 zielonych, 0 czerwonych, 12 pominiętych |
| `cargo clippy --features gpu3d --all-targets -- -D warnings` | kod 0 |
| `cargo clippy --all-targets -- -D warnings` | kod 0 |
| `cargo fmt --check`, `git diff --check` | kod 0, kod 0 |
| `rust-port/engine`: `cargo test --test bridge_contract` | 66 zielonych |
| `node tools/bramki-przed-push.mjs` (baza domyślna, wip `5f18d6efd`) | kod 0; czerwone: brak, niesprawdzone: brak |
| `check-new-code-en.mjs --base 5f18d6efd7 --head HEAD` | kod 0, 0 trafień |
| `check-new-code-en.mjs --base 91b2673e4 --head HEAD` | kod 0, 0 trafień |
| `git merge-tree --write-tree HEAD <wip>` | kod 0, bez konfliktu |

Testy tematu (rozmiar obrazu przy bitwie i szturmie, wyciek przy przejściach mapa-bitwa i zmianach okna) oraz `mouse_moves_the_battle_camera_like_the_web` są w tym przebiegu zielone.

Nie uruchomiono:

- bramek długich i tylko-CI z `bramki-przed-push` (`frontend-v2-testy-node`, `bridge-contract-cjs`, workflow CI); clippy uruchomiłem osobno;
- mutacji z rundy 1 (kod tematu się nie zmienił);
- pomiaru kosztu klatki (`perf_battle_frame_over_a_distant_map`, domyślnie pominięty). Liczby z kryterium 5 pochodzą sprzed scalenia, a wip zmienił od tego czasu rysowanie terenu bitwy w rendererze.

## Uwagi dla integracji

- W trakcie bramek lokalny wip przesunął się na `6c6a2c26c2`. Doszedł jeden commit, tylko w `ZADANIA-DZIALOW.md` (D2-24+25+87 na `-fc`). `git merge-tree` z tym stanem: kod 0. Nie scalałem go drugi raz.
- `git merge-tree` z gałęziami równoległymi, których nie ma na wip: `claude-wip/d2-nastepna-armia` (`bdc27ecd60`) i `claude-wip/d2-awaria-gpu` (`6121c0b677`) mają konflikty w `runtime.rs` i `siege_tests.rs`. Kto wejdzie drugi, rozwiązuje je i powtarza `cargo test --features gpu3d --lib`.
- NIE_ZMIERZONO, jak w rundzie 1: prawdziwy ekran o skali 2, przenoszenie okna między monitorami, natywna aplikacja.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control rundy 2, potem push na `rust-port-wip/claude-d2-pixelratio-fc` i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
