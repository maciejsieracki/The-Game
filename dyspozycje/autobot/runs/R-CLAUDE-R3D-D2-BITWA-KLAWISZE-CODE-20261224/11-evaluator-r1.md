# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-20261224
GOAL: Klawisze kamery i sterowania w bitwie okna 3D działają na tym samym fizycznym klawiszu co w web, przy każdym układzie klawiatury, a klawisze mapy zachowują się jak dotąd.

## ZMIANY/COMMIT

Oceniony commit: `86cb622171932a4bbe50a91c8f3fcced45ed3442` (kod w `ef0c37d27f`), baza `7f3213f393`. Evaluator nie zmienił kodu i nic nie zatwierdził.

Zakres: 17 plików, wszystkie z allowlisty. W `runtime.rs` zmieniła się tylko droga klawiszy (`battle_key`), w `siege_lead.rs` tylko odczyt klawisza, w `siege_tests.rs` doszedł tylko test klawiszy. `gra/` bez zmian.

## KRYTERIA

1. PRAWDA. `tabela-code.md` zgadza się z pinem web w sprawdzonych miejscach: przesuw, zoom, V, H, P, R, Escape i spacja, scalanie, N, `camera.ts`.
2. PRAWDA. Bitwa przesuwa się po `code`, mapa po `key`. Fixture ma QWERTY, AZERTY, cyrylicę, AltGr, Caps Lock i Shift.
3. PRAWDA. Puszczenie zdejmuje z mapy wszystko, co ten fizyczny klawisz wpisał (`camera.rs:433`). Wejście i wyjście z bitwy są sprawdzane w każdym momencie krótkich sesji (do 10 zdarzeń). Po `blur` klawisz trzyma do `keyup` albo do powrotu fokusu, jak w web. Powrót fokusu zwalnia też klawisze wciśnięte z `code`, bo zwolnienie bez `code` jest w bitwie zamieniane na `code` (z lektury kodu).
4. PRAWDA. Przypadek „no code” i stary kształt `keyDown`/`keyUp` przechodzą.
5. PRAWDA. Wiersze N, spacji, Escape, 1, 2, Enter i strzałek w `map-keys.json` są bez zmian. Dwie role jednego klawisza (Neo, Workman, Colemak-DH, Halmak) są takie jak w web, więc to nie jest błędne podwójne działanie.
6. PRAWDA. Fixture powstaje z prawdziwego `input.js`: ponowne uruchomienie generatora daje plik identyczny co do bajtu. Mutacje i Chromium niżej.

## TESTY

Własny świeży worktree na ocenianym commicie.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 241 ok, 0 błędów, 6 pominiętych |
| `cargo clippy --all-targets -D warnings`, z `gpu3d` i bez | bez błędów |
| `cargo fmt --check` | bez błędów |
| `node --test` (cały front) | 575 ok, 0 błędów, 1 pominięty |
| `tsc --noEmit`, `npm run check`, `git diff --check` | bez błędów |

Stanu przed zmianą nie mierzono ponownie. W diffie nie ma usuniętej ani zmienionej asercji; zmienił się tylko kształt wysyłanej wiadomości w 13 wierszach `battle-keys.json` i 2 wierszach `map-keys.json`, a oczekiwane skutki zostały.

**Web w Chromium 159**, moduły `BattleScene` i `CameraController` z pinu, świeżo rozpakowane i zbudowane, skryptem Operatora po jego przeczytaniu: 15 przypadków, 147 kroków, 146 zaufanych zdarzeń klawiatury, 0 różnic.

**Własne mutacje**, uruchomione na testach kamery, bitwy i klawiszy. Każda czerwienieje:

| Mutacja | Testy, które padły |
|---|---|
| Bitwa czyta `key` zamiast `code` | układy klawiatury |
| Puszczenie nie patrzy na `code` | układy klawiatury, start i koniec bitwy |
| Mapa nie pamięta `code` wciśniętego klawisza | układy klawiatury, start i koniec bitwy |
| `codeUp` nie dochodzi do mapy w bitwie | start i koniec bitwy |

**Próbne scalenie** (`git merge-tree`): bez konfliktów z `claude-wip/d2-main-pozycja` (`10d0d0611c`), `rust-port-wip/claude-d2-bitwa-panele-fc` (`4a771d1d52`) i wip (`017eafde09`, `623c3ff487`). Po scaleniu z gałęzią D2-45 kod się kompiluje: `gpu3d --lib` 246 ok, 0 błędów; front 588 ok, 0 błędów. Tego Operator nie sprawdzał. Połączenia z D2-48 nie kompilowano. Jednoczesne scalenie obu gałęzi jednym poleceniem (octopus) zgłosiło konflikt w `siege_tests.rs` i `state_event.rs`; scalane po kolei wchodzą bez konfliktu.

## UWAGI (nie wymagają Obrony)

1. **Fokus w oknie `main`.** Bitwa dalej czyta wtedy znak, więc na AZERTY i cyrylicy cel jest spełniony tylko przy fokusie w oknie 3D. `controller/cameraKeys.ts` i `mod.rs` są poza allowlistą, a Operator jawnie to zgłosił. Orkiestrator powinien wpisać to do rejestru D2 jako osobną pozycję.
2. **Nieaktualny komentarz.** `window_keys.rs:38-40` mówi, że `code` i `repeat` dostają tylko klawisze gry i druga wiadomość strzałki. Teraz drugą wiadomość ma też klawisz gry, który jest klawiszem okna (Halmak). Do poprawy przy okazji, bez wpływu na działanie.
3. **NIE_ZMIERZONO:** prawdziwe okno Tauri (zakaz uruchamiania) i wartości `code` w WebKitGTK.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
