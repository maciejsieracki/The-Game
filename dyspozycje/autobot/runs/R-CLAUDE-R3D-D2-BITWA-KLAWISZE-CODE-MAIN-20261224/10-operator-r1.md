# Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-MAIN-20261224
GOAL: Klawisze kamery bitwy działają na tym samym fizycznym klawiszu co w web także wtedy, gdy fokus ma okno main, a przeciąganie zaczęte na mapie zachowuje się pod bitwą tak jak w web.

## ZMIANY/COMMIT

Commit zmian: `f0b634a977777f2992a396dfe67333bbc63a72ec` (ten raport jest w następnym commicie). Baza zakresu: `3bee9de9c4`.

- `controller/cameraKeys.ts`: `main` wysyła te same wiadomości co `input.js`: `key` i `code`, zoom (`+ = Add - _ Subtract`) oraz V, H, P jako `battleKey`. Trzymane klawisze są pamiętane po fizycznym klawiszu, więc puszczenie wychodzi też po zmianie układu, z AltGr i z pola tekstowego.
- `controller/mapWindowKeys.ts`: klawisz okna 3D odtworzony w `main` jest oznaczony (`markReplayed`) i nie wraca do Rust drugi raz.
- `gpu3d/camera.rs`, `mod.rs`: `is_main_key` zamiast `is_pan_key`. Lista od `main` jest nadal zamknięta: `key` z listy mapy, `code` z `KeyW/A/S/D`, wciśnięcie zoomu, V/H/P. Reszta jest odrzucana.
- `gpu3d/battle.rs`: ruch kursora dochodzi do kamery mapy także pod bitwą. `runtime.rs`: usunięte kończenie przeciągania w `tick_frame` (jedyna zmiana kodu w tym pliku).
- Fixture: `key-layouts.json` ma pole `main` (wynik prawdziwego `cameraKeys.ts`), `main-keys.json` dostał przypadki AZERTY, dwóch okien, pól tekstowych i V/H/P, nowy `map-drag.json` z generatorem.
- `tabela-code-main.md`, wiersz w `tabela-mysz.md` (D2-38), `chromium-web-drag.cjs`.
- `input.js`, `main.ts`, `siege_lead.rs`, `window_keys.rs` i `map_click.rs` bez zmian.

## KRYTERIA

1. PRAWDA: `tabela-code-main.md`, z osobną częścią dla przeciągania.
2. PRAWDA: QWERTY, AZERTY, cyrylica, Dvorak, AltGr i dalsze układy idą z obu okien przez ten sam test (`keyboard_layouts_pan_the_battle_and_the_map_like_the_web`).
3. PRAWDA: web słucha V, H i P na `window` (`battleScene.ts:3509-3512`), więc działają przy każdym fokusie; `main` je teraz wysyła. Podwójne działanie wykluczają `markReplayed` i test „a key of the map window played again here is not sent back”.
4. PRAWDA: pola tekstowe, puszczenie w drugim oknie i blur są w `main-keys.json` (mapa i bitwa); wejście do bitwy i wyjście z niej w każdym momencie sprawdza `no_key_stays_held_over_the_start_and_the_end_of_a_battle`, teraz dla obu okien.
5. PRAWDA: `main_window_input_is_a_closed_list` pokazuje przyjęte i odrzucone klawisze, inne rodzaje wejścia i inne okna.
6. PRAWDA, z jedną różnicą opisaną w uwagach: `a_drag_of_the_map_goes_on_under_a_battle_like_the_web`, 11 gestów w 2 skalach DPI.
7. PRAWDA: zdarzenia DOM w prawdziwym `main.ts` i `input.js` → wspólny fixture → Rust; mutacje niżej.

## TESTY

| Bramka | Przed (`f1c7490a13`) | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 270 ok, 0 błędów, 7 pominiętych | 271 ok, 0 błędów, 7 pominiętych |
| `node --test` (src, tools) | 681 ok, 0 błędów, 1 pominięty | 684 ok, 0 błędów, 1 pominięty |

Po zmianach zielone: clippy z cechą `gpu3d` i bez niej (`--all-targets -D warnings`), `cargo fmt --check`, `npx tsc --noEmit`, `npm run check`, `git diff --check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`. `node tools/bramki-przed-push.mjs --base 3bee9de9c4`: kod 0 (szybkie bramki zielone, długie i „tylko CI” nieuruchomione przez skrypt).

Uwaga do pomiaru „przed”: uruchomiłem go w worktree tematu. Pliki Rust edytowałem, zanim skompilował się crate `src-tauri`, więc przywróciłem je do treści z HEAD jeszcze przed jego kompilacją. Lista testów w logu odpowiada bazie (jest w niej stary `a_drag_of_the_map_ends_when_a_battle_opens`).

Mutacje, każda cofnięta z kopii pliku:

| Mutacja | Czerwone |
|---|---|
| stary `cameraKeys.ts` (sam `key`) | 3 testy `main.cameraKeys.test.mjs` |
| bez `markReplayed` | 1 test `main.cameraKeys.test.mjs` |
| Rust nie przyjmuje `code` od `main` | 6 testów Rust |
| przywrócone kończenie przeciągania w `tick_frame` | `a_drag_of_the_map_goes_on_under_a_battle_like_the_web` |
| ruch kursora zatrzymany pod bitwą | ten sam test i `world_input_is_gated_while_a_battle_is_open` |

Mutacje trzecia i czwarta szły w jednej kompilacji; dotyczą rozłącznych testów.

Web: liczby w `map-drag.json` daje prawdziwy `CameraController` z pinu. W Chromium 159 ta sama kamera pod nakładką o układzie z web, ze zdarzeniami myszy przeglądarki: 316 kroków, 160 zaufanych zdarzeń, 0 różnic, 2 przypadki `pointercancel` pominięte. Sama `BattleScene` nie była tam uruchamiana.

Zmienione oczekiwania istniejących testów:
- `a_drag_of_the_map_ends_when_a_battle_opens` (D2-38) zastąpiony testem odwrotnego zachowania, wymaganym przez kryterium 6.
- `main_window_input_is_a_closed_list` i jeden krok `main-keys.json`: `+` i `-` są teraz przyjmowane jako wciśnięcie (zoom bitwy); dodane nowe odrzucenia.
- `old_and_new_key_payloads_are_accepted`: wiadomość z `code` jest od `main` dozwolona (kryterium 2).

Próbne scalenie (`git merge-tree`) z `claude-wip/d2-warstwa-a` (`6323fd0186`): bez konfliktów. Wyniku scalenia nie kompilowałem.

## UWAGI

- Różnica, której ten temat nie usuwa: w web `mouseup` dowolnego przycisku kończy przeciąganie mapy, a w porcie dopiero puszczenie ostatniego (`input.js` słucha `pointer*`). Tak samo było na samej mapie bez bitwy. Kandydat na osobny temat.
- W polu tekstowym `main` klawisze `+` i `-` nie zmieniają zoomu bitwy, choć web tego nie sprawdza (`battleScene.ts:10802`). Tak każe kryterium 4.
- W bitwie web blokuje domyślną akcję klawiszy przesuwu, `main` nie: strzałki mogą przewinąć panel, który ma fokus. `cameraKeys.ts` nie wie o bitwie, a `main.ts` jest poza allowlistą.
- `pointercancel` i zdarzenie bez `code`: różnice przyjęte już w D2-38 i D2-37.
- Stopka commita: dispatch i zlecenie podają `Co-Authored-By: Claude`, a ustawienia tej sesji każą wpisać `Claude Opus 5.6` i dają pierwszeństwo tylko poleceniom użytkownika. Zastosowałem ustawienia sesji; pozostałe wiersze są zgodne ze zleceniem. W historii gałęzi są obie formy.
- Natywne okno Tauri: NIE_ZMIERZONO (zakaz uruchamiania).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
