# 11-evaluator-r1 — R-CLAUDE-D5-HARNESS-GPU3D-PUNKT4-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-GPU3D-PUNKT4-20261223
GOAL: Punkt 4 próby sprawdza odrzucenie zdarzenia, którego main nadal nie może wysłać, i zgadza się z kodem na wip.
ZMIANY/COMMIT: ocenione 09462d7c806df2eea4621bae7d7016081b771f7a (claude-wip/d5-gpu3d-punkt4, baza 828a5e5a9). Diff względem bazy: 5 plików, +106/-5, `git diff --check` czysty. Allowlista zachowana: 4 pliki w src-tauri/frontend-v2/tools/native-harness/ (README.md, gpu3d-proba-lib.mjs, gpu3d-proba-lib.test.mjs, run-gpu3d-proba.mjs) oraz 00-dispatch.md w runs/<ID>/ (z commita dispatchu 8aebf7672). Brak zmian w Rust, gra/, WERSJE.md. Trailery commita zgodne z konfiguracją atrybucji sesji.

## Stan PRZED (reguła wejścia, kod na bazie 828a5e5a9, bez zmian w Rust)

Źródło weryfikacji: src-tauri/src/gpu3d/mod.rs (accept_input 372-391, parse_input 431-445), camera.rs (is_focus_request 83-88, is_pan_key 95-98, PAN_KEYS 171-180).

- map3d: wszystkie WindowInput przyjęte (mod.rs:436-438, listens_as_input; test input_is_taken_only_from_the_map3d_window).
- main: FocusHex, SaveFocus, RestoreFocus przyjęte (camera.rs:83-88, mod.rs:439).
- main: keyDown/keyUp z PAN_KEYS (w a s d, ArrowUp/Down/Left/Right, bez wielkości liter) przyjęte (camera.rs:95-98, 171-180, mod.rs:439).
- main: mouseDown, mouseMove, mouseUp, wheel, focus, cursorLeft, resize, scaleFactor, keyDown/keyUp spoza PAN odrzucone (mod.rs:439-441; testy main_window_input_is_a_closed_list mod.rs:1012-1047).
- inny nadawca niż map3d i main: odrzucony (mod.rs:436-438).

Sonda przed zmianą (run-gpu3d-proba.mjs:106 na bazie) wysyłała z main `keyDown w`, czyli zdarzenie PRZYJMOWANE. Werdykt `'err' in fromMain && /rejected/` dawał czerwień. Przesłanka dispatchu potwierdzona.

## Kryteria końca

- K1 (spełnione): sonda na commicie wysyła z main `{kind:'mouseUp'}` (P4_MAIN_EVENT, run-gpu3d-proba.mjs:107). Rust odrzuca to zdarzenie dla main: parse_input zwraca `gpu3d: input from window "main" rejected`. Potwierdzają to testy Rust: `gpu3d::tests::ui_focus_payloads_from_main_set_the_camera_target` (mod.rs:748-750, asercja `rejected` dla mouseUp i cursorLeft z main) oraz `gpu3d::tests::main_window_input_is_a_closed_list` (mod.rs:1045, is_err). Zgodność z regexem `/rejected/` potwierdzona. Zmierzone: 5 filtrowanych testów Rust z feature gpu3d przechodzi (patrz TESTY).
- K2 (spełnione bez aplikacji): p4Verdict (gpu3d-proba-lib.mjs:77-86) wydzielony minimalnie. Testy Node na podstawionych odpowiedziach (gpu3d-proba-lib.test.mjs:117-146) pokrywają: odrzucone z main -> pass; przyjęte z main -> czerwony z powodem `zdarzenie z main przyjęte (izolacja wejścia naruszona)`; brak przyjęcia z map3d, event.listen przyjęty, brak fromMain -> czerwony; odrzucenie bez słowa "rejected" -> czerwony. Kształt odpowiedzi `{ok}`/`{err}` zgodny z helperem inv (run-gpu3d-proba.mjs:51), więc werdykt działa na tym, co faktycznie zwraca próba.
- K3 (spełnione): w tools/native-harness nie ma innych miejsc zakładających odrzucenie `w` z main (grep po rejected, keyDown, 'w', WASD, p4, odrzuc, klawisz). Jedyne 'w' z main to dawne miejsce, już zmienione. Wpisy `keyDown/keyUp 'w'` z map3d (run-gpu3d-proba.mjs:103-104) są poprawne, bo map3d przyjmuje. README (sekcja „Próba gpu3d”, linie 93-96) opisuje punkt 4 zgodnie ze zmianą. PLAN-PROBY-4.md (poza allowlistą, runs/R-CLAUDE-R3D-HARNESS-PROBA4-20261222) nie zawiera klawisza 'w'; jego oczekiwanie „z main = gpu3d: input from window \"main\" rejected” nadal jest prawdziwe.
- K4 (kandydat, NIE dodany, zgodnie z dispatchem): żaden krok próby nie sprawdza pozytywnie, że WASD z main jest PRZYJMOWANE. Pokrywa to tylko test Rust `main_window_input_is_a_closed_list` (mod.rs:1028-1033, is_ok dla PAN_KEYS). Kandydat na osobną decyzję, bo zmienia zakres natywnej próby.

## Reguła przeciw samooszukiwaniu

Próby natywnej NIE uruchamiałem. Punkt 4 NIE jest potwierdzony na żywej aplikacji. Potwierdzono wyłącznie logikę werdyktu (Node) i regułę Rust (testy jednostkowe).

## TESTY (w świeżym worktree na 09462d7c8, usunięty po ocenie)

- `node --check` na wszystkich tools/native-harness/*.mjs: OK.
- `node --test gpu3d-proba-lib.test.mjs`: 11/11 pass.
- `node --test tools/native-harness/*.test.mjs`: 14/14 pass, 0 fail.
- `node run-gpu3d-proba.mjs --dry-run` (CIV_HARNESS_WM=''): rc=0, dryRun true.
- `git diff --check` względem bazy: czysto.
- `cargo test --locked --features gpu3d --lib` z filtrami main_window_input_is_a_closed_list, input_command_rejects_foreign_senders_and_bad_payloads, ui_focus_payloads_from_main_set_the_camera_target, input_calls_are_counted_and_traced, input_is_taken_only_from_the_map3d_window: 5 passed, 0 failed. Kompilacja testów: 10m59s real, user 10m37s, sys 37s, na 4 rdzeniach współdzielonych z innymi tematami. Prywatny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0.
- Porównanie z raportem Operatora (10-operator-r1.md): tabela reguły, numery linii i wyniki testów zgodne z moimi pomiarami (drobne rozbieżności ±2 linie w odwołaniach). Operator podał 14 testów Rust `gpu3d::tests::`; ja uruchomiłem 5 filtrowanych, nie cały moduł. Wynik zgodny tam, gdzie się pokrywa.

## Sprzątanie

- Worktree oceny eval-SS-GPU3D-PUNKT4-20261223-r1 usunięty (`git worktree remove --force`, `prune`).
- Katalog `.target` w wt-gpu3d-punkt4 usunięty po bramce cargo. Uwaga: ten katalog powstał przy mojej kompilacji (ta sama ścieżka CARGO_TARGET_DIR), więc nie potrafię potwierdzić stanu sprzed niej. Operator twierdzi, że go usunął; nie traktuję tego jako ustalenia.

## Ustalenia

Brak wad w zakresie tematu. Kod, testy i README są spójne, a przesłanka dispatchu jest potwierdzona. defenseNeeded=false.

## BLOKADY

- Próba natywna punktu 4 nie została uruchomiona (wymaga osobnej zgody). Punkt 4 nie jest potwierdzony na żywej aplikacji.
- Brak blokad technicznych.

## RUNDY

1/5. Wynik: PASS-WITH-NOTES, bez rundy naprawczej.

## NASTĘPNY KROK

Brak poprawek w zakresie tematu. Kandydat K4 do osobnej decyzji właściciela. Przed natywną próbą punktu 4 wymagana osobna zgoda. Integracja i deploy poza tym tematem.

DEPLOY/PUSH: NIE WYKONANO
