# FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-20261224
GOAL: Klawisze kamery i sterowania w bitwie okna 3D działają na tym samym fizycznym klawiszu co w web, przy każdym układzie klawiatury, a klawisze mapy zachowują się jak dotąd.
ZMIANY/COMMIT: 86cb622171932a4bbe50a91c8f3fcced45ed3442 (kod: ef0c37d27f). Merge-base z bazą = 7f3213f3936c60c4be5c80b360cd0e0380c10378. Pliki w `src-tauri` i w katalogu runu należą do allowlisty; `gra/`, `rust-port/`, `lib.rs`, `main.ts`, `controller/` bez zmian. Final Control nie zmieniał kodu.

## Zarzuty

Brak zarzutów i odpowiedzi, nie ma czego orzekać (NAPRAW: 0, ODDAL: 0, DO DECYZJI CZŁOWIEKA: 0).

## Kryteria końca (świeży worktree na 86cb622171)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela klawiszy | `tabela-code.md` porównana z `git show 07d2fbd72:` (`battleScene.ts:10802-10940`, `:11716`, `:17408-17424`, `camera.ts:222-232`, `:278-281`, `cityUxFrame.ts`): pola `code`/`key` i modyfikatory zgodne; wszystkie słuchacze `keydown`/`keyup` bitwy ujęte. Sprawdzone wyrywkowo 8 odsyłaczy do portu trafia w opisany kod. Każdy wiersz ma wynik ZROBIONE / RÓŻNICA / BRAK ŹRÓDŁA | spełnione |
| 2. Bitwa czyta `code`, mapa `key`; QWERTY, AZERTY, cyrylica, AltGr, Caps Lock, Shift | `cargo test --features gpu3d --lib`: `keyboard_layouts_pan_the_battle_and_the_map_like_the_web` i `keyboard_layouts_work_the_battle_keys_like_the_web` ok; wszystkie wymienione układy są w `key-layouts.json` (15 przypadków, 147 kroków) | spełnione |
| 3. Puszczenie zdejmuje właściwy klawisz (zmiana znaku, blur, wejście i wyjście z bitwy) | `no_key_stays_held_over_the_start_and_the_end_of_a_battle` i `a_release_frees_what_its_own_key_typed` ok. Mutacja `typed_by` (brak zwolnień): 2 testy czerwone. Mutacja `world_input_allowed` bez `CodeUp`: 1 test czerwony | spełnione |
| 4. Zdarzenie bez `code` i stary kształt wiadomości | `old_and_new_key_payloads_are_accepted` ok; przypadek „no code: by the key, as before” w fixture ok | spełnione |
| 5. V, H, P, klawisze gry dla `main`, strzałki okna wyboru bez zmian; nic nie działa podwójnie | `battle_keys_do_what_the_fixture_says`, `map_window_keys_reach_main_as_in_the_fixture` ok, testy node ok. W `map-keys.json` zmienił się tylko kształt wiadomości dla `w` i `g`, wpisy klawiszy gry i strzałek są te same. Klawisz o dwóch rolach (Neo, Workman, Halmak) wykonuje obie role jak osobne słuchacze web, każdą raz | spełnione |
| 6a. Wspólny fixture od prawdziwego `input.js` do Rust, bitwa i mapa | `gen-key-layouts.cjs` uruchomiony ponownie: wynik bajt w bajt równy `key-layouts.json`; test node odtwarza zdarzenia DOM na prawdziwym `input.js`, Rust czyta te same wiadomości przez `parse_input` | spełnione |
| 6b. Test czerwienieje po cofnięciu poprawki | Bitwa czyta `key` zamiast `code`: test układów czerwony. `input.js` bez `code`: 2 testy node czerwone (nr 3 i 4) | spełnione |
| 6c. Zachowanie web w Chromium | `git archive 07d2fbd72`, `npm ci --ignore-scripts`, `node chromium-web.cjs`: Chromium 159.0.8154.112, „15 cases, 147 steps, 146 trusted key events, 0 differences” | spełnione |
| 6d. Bramki | Zestawienie w TESTY: wszystkie zielone | spełnione |
| 6e. Testy D2-8, D2-10, D2-26, D2-27, D2-28, D2-29 nieusunięte i nieosłabione | `git diff 7f3213f393 HEAD` na `*.rs` i `*.mjs`: żadna linia z testem ani asercją nie została usunięta; zniknął tylko prywatny `pan_key` i stara sygnatura `BattleKey::of`. W `battle-keys.json` zmienione samo pole `sent`, oczekiwane skutki te same | spełnione |
| Izolacja: próbne scalenie z D2-45 i D2-48 | `git merge-tree` z `origin/rust-port-wip/claude-d2-bitwa-panele-fc` i `claude-wip/d2-main-pozycja`: bez konfliktów | spełnione |

Niezmierzone: zachowanie w natywnej aplikacji Tauri (WebKitGTK/WebView2, prawdziwe układy systemowe): NIE_ZMIERZONO, dispatch zabrania uruchamiania.

## TESTY

- `cargo test --features gpu3d --lib`: 241 passed, 0 failed, 6 ignored (pomiary i testy na żądanie).
- `cargo clippy --all-targets -- -D warnings` z cechą gpu3d i bez niej: 0. `cargo fmt --check`: 0.
- `node --test` (src i tools): 576 testów, 575 pass, 0 fail, 1 skipped. `npx tsc --noEmit`: 0. `npm run check`: 0. `git diff --check`: 0.
- Po próbnym scaleniu z `origin/rust-port-wip/civ3-claude-20261220` (lokalna kopia gałęzi, już zawiera D2-45): scalenie bez konfliktów, `cargo test --features gpu3d --lib` 255 passed, 0 failed; testy node z `src/map3d` i `src/controller` 255 pass, 0 fail.

## Uwagi (bez poprawki przed integracją)

1. Przy fokusie w oknie `main` klawisze przesuwu idą przez `src-tauri/frontend-v2/src/controller/cameraKeys.ts` z samym `key`, więc na AZERTY i cyrylicy bitwa czyta wtedy nadal znak. Pliki (`controller/`, `mod.rs`) są poza allowlistą, a operator opisał to w tabeli. Do osobnej pozycji rejestru D2; do tego czasu GOAL jest spełniony dla fokusu w oknie 3D.
2. Dwie świadome różnice względem web wynikają z kryteriów dispatchu: zdarzenie bez `code` przesuwa bitwę (kryterium 4), a mapa po zmianie układu w trakcie trzymania nie jedzie dalej (kryterium 3). Oba przypadki są oznaczone w fixture (`webBattle`, `webMap`).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora; dopisanie uwagi 1 do rejestru D2.
DEPLOY/PUSH: NIE WYKONANO
