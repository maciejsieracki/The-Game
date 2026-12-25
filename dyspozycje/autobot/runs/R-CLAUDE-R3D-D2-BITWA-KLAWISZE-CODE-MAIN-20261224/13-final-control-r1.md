# Final Control, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-MAIN-20261224
GOAL: Klawisze kamery bitwy działają na tym samym fizycznym klawiszu co w web także wtedy, gdy fokus ma okno main, a przeciąganie zaczęte na mapie zachowuje się pod bitwą tak jak w web.

## ZMIANY/COMMIT

Oceniony stan: `fbc95f7201317b5edf1451859919b52330bc8f2b`, świeży worktree. Merge-base z bazą: `3bee9de9c404feb78b447fc2ab49f49ffa73ce24`, czyli baza z dispatchu. Wszystkie 21 zmienionych plików mieści się w allowliście; `gra/`, `main.ts`, `lib.rs`, `scene.rs`, `present.rs`, `rust-port/` i `.github/` bez zmian. Final Control nie zmieniał kodu i nie commitował.

## ORZECZENIA

1. ODDAL (zarzut był słuszny, wada jest już usunięta). Commit `3b294b3072` zmienia tylko komentarz w `src-tauri/src/gpu3d/battle.rs:20-23`. Nowy opis zgadza się z kodem: `world_input_allowed` przepuszcza `MouseMove` i `MouseUp`, zatrzymuje `MouseDown` i `Wheel`. Zgadza się też z web: w pinie 07d2fbd72 `camera.ts:227-228` to `mousemove` i `mouseup` na `window`. Dawnego opisu nie ma już w `gpu3d/` (grep: 0 trafień). Teza o testach potwierdzona: 271 ok, 0 błędów.

Do naprawy: nic. Do decyzji człowieka: nic.

## KRYTERIA KOŃCA

Dispatch nie ma dopisków rund, więc obowiązuje 7 kryteriów.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. `tabela-code-main.md` z osobną częścią o przeciąganiu | Odczyt pliku: części kamera i bitwa, klawisze gry, lista zamknięta, przeciąganie; kolumny web, przed, po, wynik. Odnośniki `camera.ts:175-206`, `:222-231`, `:278-281` i `battleScene.ts:3502-3512`, `:10802-10834`, `:10869-10920` porównane z `git show 07d2fbd72` | spełnione |
| 2. `main` wysyła `key` i `code`; bitwa po `code`, mapa po `key`; 5 układów | `key-layouts.json` ma QWERTY, AZERTY, cyrylicę, Dvorak i AltGr oraz pole `main`. `node gen-key-layouts.cjs` daje plik identyczny (`cmp`). Testy `keyboard_layouts_*` w Rust i test układów na prawdziwym `main.ts` zielone; AZERTY `z` na `KeyW` rusza bitwę, nie mapę | spełnione |
| 3. V, H, P przy fokusie w `main` jak w web, nic podwójnie | Web: słuchacze na `window`, więc działają (`battleScene.ts:3509-3512`). Test `keyboard_layouts_work_the_battle_keys_like_the_web` dla obu okien zielony (po 8 działań). Klawisz odtworzony z okna 3D nie wraca do Rust; po usunięciu tej ochrony test czerwony | spełnione |
| 4. Pola tekstowe, zmiana okna, blur, sesja, wejście i wyjście z bitwy | `main-keys.json`: input, textarea, select, contenteditable bez wysyłki; `keys_of_both_windows_pan_the_battle_like_the_web`, `no_key_stays_held_over_the_start_and_the_end_of_a_battle` i `main.cameraKeys.test.mjs` zielone | spełnione |
| 5. Lista od `main` zamknięta | `main_window_input_is_a_closed_list` zielony; odrzuca m.in. `q`, `n`, `KeyV` jako `codeDown`, `battleKey` z `i`, `m`, `w`, puszczenie zoomu, mysz, kółko, inne okno | spełnione |
| 6. Przeciąganie mapy pod bitwą jak w web | `a_drag_of_the_map_goes_on_under_a_battle_like_the_web` zielony (22 przebiegi z `map-drag.json`, tolerancja 1e-9). `node gen-map-drag.cjs` z kamerą z pinu daje plik identyczny. `chromium-web-drag.cjs`, Chromium 159: 316 kroków, 160 zaufanych zdarzeń, 0 różnic, 2 przebiegi `pointercancel` pominięte. Wiersz w `tabela-mysz.md` zaktualizowany | spełnione |
| 7. Test od DOM do Rust przez wspólny fixture, czerwony po cofnięciu każdej zmiany; bramki; stare testy | Mutacje i bramki niżej. Z dawnych testów zniknął tylko `a_drag_of_the_map_ends_when_a_battle_opens`, zastąpiony testem odwrotnego zachowania wymaganego przez kryterium 6. Pozostałe zmiany oczekiwań (`+`, `code` od `main`) wynikają z kryterium 2 i kamery bitwy w web | spełnione |

Niezmierzone: zachowanie natywnego okna Tauri, w tym dostarczenie puszczenia przycisku poza oknem przez webview. Powód: zakaz uruchamiania w dispatchu. Kryteria tego nie wymagają.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 271 ok, 0 błędów, 7 pominiętych |
| clippy `--all-targets -- -D warnings`, z `gpu3d` i bez | kod 0, kod 0 |
| `cargo fmt --check`, `git diff --check` | kod 0, kod 0 |
| `node --test` (wszystkie pliki z `src` i `tools`) | 685 testów: 684 ok, 0 błędów, 1 pominięty (pomiar na żądanie) |
| `npx tsc --noEmit`, `npm run check` | kod 0, kod 0 |
| `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | kod 0 (wszystkie trzy) |
| `node tools/bramki-przed-push.mjs --base 3bee9de9c4` | kod 0; długie i „tylko CI” nieuruchomione przez skrypt |

Mutacje własne, cofnięte z kopii (`git status` czysty):

| Mutacja | Czerwone |
|---|---|
| `cameraKeys.ts` z bazy | 3 testy `main.cameraKeys.test.mjs` |
| bez sprawdzania `replayed` | 1 test `main.cameraKeys.test.mjs` |
| Rust: bez `PAN_CODES` w `is_main_key` i bez `MouseMove` w `world_input_allowed` (jedna kompilacja) | 9 testów: 7 od klawiszy, 2 od przeciągania (`a_drag_of_the_map_goes_on_under_a_battle_like_the_web`, `world_input_is_gated_while_a_battle_is_open`) |

Próbne scalenie (`git merge-tree`) z `claude-wip/d2-warstwa-a` (`aa1b69503f`): bez konfliktów. Wyniku scalenia nie kompilowałem.

## UWAGI

- W trakcie kontroli wyświetliłem przez szeroki wzorzec pliku treść raportów Operatora i Obrony, choć zlecenie każe katalogu raportów nie czytać. Wyniki w tym raporcie pochodzą z własnych pomiarów.
- Pozostające różnice względem web są opisane w tabeli i nie wymagają poprawki: `+` i `-` w polu tekstowym nie zmieniają zoomu bitwy (kryterium 4), brak `preventDefault` w `main` (`main.ts` poza listą), puszczenie drugiego przycisku nie kończy przeciągania (tak samo było na mapie bez bitwy; kandydat na osobny temat).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
