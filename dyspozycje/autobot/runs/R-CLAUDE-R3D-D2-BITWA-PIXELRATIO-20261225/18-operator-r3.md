# Operator, runda 3 (ponowne scalenie z wip)

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225 (D2-92 i D2-23)
GOAL: bitwa w oknie 3D jest rysowana w rozdzielczości wynikającej ze skali ekranu, takiej samej niezależnie od oddalenia mapy, jak w web (pin 07d2fbd72).

## Ustalenie Final Control rundy 2

1. NAPRAWIONE. Scalony wip `16de03b37d` (D2-24+25+87 i D2-18+86), `git merge --no-ff`, bez przebazowania i bez przepisywania commitów.
   - a) `runtime.rs`, `tick_frame`, `if world.battle.is_open()`: zostały obie strony: `world.battle.pixel_ratio(rig.scale());` z komentarzem i `world.arrival.set_marching(None);`.
   - b) `runtime.rs`, `thread_main`: `match world.draw_window(ctx, window, presenter.frame_mut(), &rig)` i `Ok(target) =>`. `let target = render_target_size(...)` nie przywrócone (scalenie automatyczne już je usunęło zgodnie ze stroną tematu; rozmiar liczy `draw_window`).
   - c) `siege_tests.rs`: suma list importów z `super::runtime` (`test_render_window` oraz `send_arrived`, `test_move_anim`), sformatowana przez rustfmt.
   - d) bramki ponowione, wyniki niżej.

## ZMIANY/COMMIT

- Commit scalenia `270728ced769f4f298664030a2552f5df7c4fb70`, rodzice `2ab80ef44b` i `16de03b37d`. `git show --remerge-diff` pokazuje tylko trzy miejsca z punktów a-c.
- Poza scaleniem ręcznej zmiany w kodzie nie ma. `git diff 16de03b37d 270728ced7` to te same pliki tematu co wcześniej: `battle.rs`, `resize_leak_tests.rs`, `runtime.rs`, `siege_tests.rs`, komentarz w `lib.rs` i katalog runu.
- Osobny commit po scaleniu: ten raport i raport Final Control rundy 2 (`17-final-control-r2.md`, leżał w worktree niezatwierdzony).
- Nowe z wip `recovery.rs` (odtworzenie po utracie karty) nie wymagało zmian: skala bitwy to liczba po stronie CPU, `drop_gpu` jej nie rusza. Jego test rysuje przez `test_render_window`, czyli przez `draw_window`.
- Testy: każda nazwa testu `#[test]` z `16de03b37d` jest po scaleniu. Z `2ab80ef44b` brakuje jednej: `only_a_march_of_the_same_unit_and_turn_focuses`. Usunął ją sam wip w `75fbf96e43` (D2-24, koniec `MarchPoint`), nie ten temat. Atrybuty `#[test]` w `src-tauri/src`: wip 357, po scaleniu 361 (4 testy tematu); `#[ignore]`: 11 i 12 (pomiar kosztu klatki).

## TESTY

Rust 1.100.1, maszyna "vm" (4 rdzenie, jądro 6.18.44, llvmpipe), na drzewie `270728ced7`, każde polecenie cargo pod wspólną blokadą z limitem czasu; `.target` usuwany po każdej bramce.

Przed (runda 2, `2ab80ef44b`): gpu3d --lib 367 / 0 / 12; merge-tree z `16de03b37d` rc=1.

| Bramka | Wynik po |
|---|---|
| `cargo test --features gpu3d --lib` (bez filtra) | 384 zielone, 0 czerwonych, 12 pominiętych |
| `cargo clippy --features gpu3d --all-targets -- -D warnings` | kod 0 |
| `cargo clippy --all-targets -- -D warnings` | kod 0 |
| `cargo fmt --check` | kod 0 |
| `git diff --check` (od `16de03b37d` i od `91b2673e4f`) | kod 0 |
| `rust-port/engine`: `cargo test --test bridge_contract` | 66 zielonych |
| `check-new-code-en.mjs` (baza `91b2673e4f` i `16de03b37d`) | kod 0, 0 trafień |
| `node tools/bramki-przed-push.mjs` (baza domyślna `16de03b37d`) | kod 0; czerwone: brak, niesprawdzone: brak |
| `git merge-tree --write-tree` z wip `16de03b37d` i z `03664b960c` | rc=0 |

Zielone są też testy tematu (rozmiar obrazu przy bitwie i szturmie, przejścia mapa-bitwa) i `mouse_moves_the_battle_camera_like_the_web`.

Nie uruchomiono:

- bramek długich i tylko-CI z `bramki-przed-push` (`frontend-v2-testy-node`, `bridge-contract-cjs`, workflow CI); clippy uruchomiony osobno;
- mutacji i pomiaru kosztu klatki (kod tematu się nie zmienił; liczby kosztu pochodzą sprzed scalenia).

## Uwagi dla integracji

- W trakcie pracy wip przesunął się na `03664b960c`. Nowe commity dotyczą tylko dokumentów i plików procesu (rejestry, skille, `CLAUDE.md`, `playbook.md`, skrypt workflow), bez `src-tauri` i `rust-port`. Merge-tree bez konfliktu, nie scalałem drugi raz.
- Wywołania `draw_window` w `thread_main` żaden test nie wykonuje bezpośrednio (wymaga prawdziwej powierzchni okna); testy idą przez `test_render_window`. Tę linię sprawdziłem w diffie.
- NIE_ZMIERZONO, jak wcześniej: prawdziwy ekran o skali 2, przenoszenie okna między monitorami, natywna aplikacja, koszt klatki na prawdziwej karcie.

Logi: `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225/op-r3/`

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Evaluator i Final Control rundy 3, potem push na `rust-port-wip/claude-d2-pixelratio-fc` i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
