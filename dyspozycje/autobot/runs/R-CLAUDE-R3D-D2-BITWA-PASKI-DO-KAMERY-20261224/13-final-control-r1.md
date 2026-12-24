# FINAL CONTROL, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PASKI-DO-KAMERY-20261224
GOAL: Paski nad jednostkami w bitwie są zawsze zwrócone do kamery bitwy tak jak w web.
ZMIANY/COMMIT: ocena stanu 31f3f16aaa4a8e4619eb8421da564d7befb0dd4a w świeżym worktree; Final Control nie zmienił kodu i nie commitował.

## Zarzuty

Brak zarzutów, więc nie ma czego orzekać (NAPRAW: 0, ODDAL: 0, DO DECYZJI CZŁOWIEKA: 0).

## Zakres

- merge-base z bazą = c8e1fe5c575a9ecf9c17e0321497206685db6248, zgodnie z dispatchem.
- Zmienione pliki: `battle.rs`, `battle_camera.rs`, `siege_tests.rs`, `testdata/battle-bars.json`, `testdata/gen-battle-bars.cjs` (wszystkie w `src-tauri/src/gpu3d/`) i katalog runu. Wszystko w allowliście. `gra/` i `rust-port/` bez zmian, `runtime.rs` nietknięty.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela momentów | `tabela-paski.md` istnieje i ma wszystkie wymagane momenty: rozstawianie, walka, pauza, przyspieszenie, śmierć, zanikanie, koniec. Sprawdzone w pinie: pętla `battleScene.ts:9245-9294`, gałąź przyspieszenia 9267-9273 bez `lookAt`, śmierć 9910-9938; `fadingUnits` nigdzie nie dostaje elementu (grep: 2664, 9345, 9346) | spełnione |
| 2. Obrót równy web po ruchu kamery i jednostki, liczby z three r169 | Skrypt `gen-battle-bars.cjs` uruchomiony ponownie na pliku z pinu i `three@0.169.0` z npm: wynik bajt w bajt równy `battle-bars.json` (`cmp`). Skrypt nie czyta Rusta. Dane obejmują klawisze, przeciąganie, kółko, `+`/`-` i krok jednostki. Test `bars_of_every_drawn_frame_face_the_camera_like_the_web`: ok, tolerancja 1e-9 | spełnione |
| 3. Martwe jednostki i kolejność jak w web | Kod: `drawn()` pomija `removed` i działa w `render_texture`, po ruchu kamery i tuż przed rysowaniem. Mutacja „obracaj też martwe": 2 testy czerwone. Mutacja „paski przed kamerą": 3 testy czerwone | spełnione |
| 4. Klatka bez zmian nic nie rysuje; koszt | Test z kryterium 2 wymaga ponad 20 klatek bez `Redraw`, zgodnych z web bez liczenia pasków: ok. Obrót jest liczony tylko w `render_texture`. `perf_bars_to_the_camera` (CPU, build testowy bez optymalizacji): 12 jednostek 7,5 µs; 8 jednostek 4,9 i 5,0 µs | spełnione |
| 5. Test na prawdziwym World i klatce, czerwony po mutacjach | Usunięcie wywołania: 3 testy czerwone. Zamiana kolejności z kamerą: 3 czerwone. Obrót dopiero po narysowaniu: czerwony test obrazu `the_first_picture_after_a_move_has_the_turned_bars`. Testy GPU naprawdę działały (`--nocapture`, brak SKIPPED) | spełnione |
| 6. Bramki zielone, testy nieosłabione | Wyniki w sekcji TESTY. Diff nie usuwa ani nie zmienia żadnej linii istniejących testów | spełnione |

Kryteriów, których nie dało się zmierzyć: brak. Wygląd w natywnym oknie: NIE_ZMIERZONO (zakaz z dispatchu, nie jest kryterium).

TESTY:

- `cargo test --features gpu3d --lib` bez filtra: 284 passed, 0 failed, 9 ignored.
- `cargo clippy --all-targets -- -D warnings` z cechą gpu3d i bez niej: zielone.
- `cargo fmt --check`, `git diff --check`: zielone.
- `node tools/bramki-przed-push.mjs --base 9db9547288`: kod 0, szybkie bramki zielone. Nieuruchomione: `bridge-contract-cjs` (długa, zrobi CI) i workflow tylko w CI (tauri-gpu3d, tauri-windows, tauri-windows-check, msrv). Clippy uruchomiono osobno.
- Mutacje: 4 z 4 wykryte, plik przywracany z kopii.
- Próbne scalenie (`git merge-tree`) bez konfliktów: `claude-wip/d2-mapa-ui` 7bb0e5459d, `origin/rust-port-wip/claude-d2-strzalki-panel-fc` 7b5c016821 (D2-40), `origin/rust-port-wip/civ3-claude-20261220` 25752064e9.

Jedyna różnica względem web: okno nie ma klatek pośrednich przyspieszenia, bo `SkipSiegeBattle` od razu daje koniec bitwy. Jest opisana w tabeli i nie zostawia na ekranie pasków ze złym obrotem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-paski-fc i integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
