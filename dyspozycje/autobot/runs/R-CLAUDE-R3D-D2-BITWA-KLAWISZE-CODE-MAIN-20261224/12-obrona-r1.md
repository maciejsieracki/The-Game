# Obrona, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-MAIN-20261224
GOAL: Klawisze kamery bitwy działają na tym samym fizycznym klawiszu co w web także wtedy, gdy fokus ma okno main, a przeciąganie zaczęte na mapie zachowuje się pod bitwą tak jak w web.

## ZMIANY/COMMIT

Baza rundy: `7e77c781f672a9ef56e457fe91018b7c62f67a2d`. Poprawka: `3b294b3072bafba34289d0ef423ce95e288f0466`, jeden plik z allowlisty (`src-tauri/src/gpu3d/battle.rs`), tylko komentarz. Raport jest w osobnym, następnym commicie.

## ODPOWIEDZI

1. PRZYJMUJĘ — nagłówek przeczył kodowi: `world_input_allowed` przepuszcza `MouseMove` i `MouseUp`. `src-tauri/src/gpu3d/battle.rs:20-23` brzmi teraz: „[`world_input_allowed`] keeps presses and the wheel out of the map. A drag begun on the map goes on until its release (`camera.ts:227-228`), held keys are remembered and UI focus requests pass, as in the web.” Odnośnik sprawdzony z pinem 07d2fbd72: linie 227 i 228 to `mousemove` i `mouseup` na `window`. Innych komentarzy z dawnym opisem w `src-tauri/src/gpu3d` nie znalazłem (grep).

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 271 ok, 0 błędów, 7 pominiętych (tyle samo co przed poprawką) |
| clippy `--all-targets -D warnings`, z `gpu3d` i bez | zielone |
| `cargo fmt --check`, `git diff --check` | zielone |
| `node tools/bramki-przed-push.mjs --base 3bee9de9c4` | kod 0 (długie i „tylko CI” nieuruchomione przez skrypt) |

Testów frontu (`node --test`, `npm run check`, harness i18n) nie powtarzałem: runda nie zmienia frontu, a Evaluator miał je zielone na bazie rundy. Natywne okno Tauri: NIE_ZMIERZONO (zakaz w dispatchu).

## UWAGI

- Stopka commitów ma nazwę modelu (`Claude Opus 5.6`), tak jak dwa commity Operatora, bo tego wymaga konfiguracja sesji. Dispatch i prompt podają stopkę bez nazwy modelu.
- `11-evaluator-r1.md` pozostaje w worktree niezatwierdzony; nie jest to plik tej roli.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
