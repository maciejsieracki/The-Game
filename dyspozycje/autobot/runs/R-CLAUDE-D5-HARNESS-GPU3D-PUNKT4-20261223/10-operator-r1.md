# 10-operator-r1 — R-CLAUDE-D5-HARNESS-GPU3D-PUNKT4-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-GPU3D-PUNKT4-20261223
GOAL: Punkt 4 próby sprawdza odrzucenie zdarzenia, którego main nadal nie może wysłać, i zgadza się z kodem na wip.
ZMIANY/COMMIT: commit 09462d7c806df2eea4621bae7d7016081b771f7a na gałęzi claude-wip/d5-gpu3d-punkt4 (baza 8aebf7672).
  Allowlista (4 pliki, `git add` konkretnych plików): src-tauri/frontend-v2/tools/native-harness/{run-gpu3d-proba.mjs, gpu3d-proba-lib.mjs, gpu3d-proba-lib.test.mjs, README.md}. Bez zmian w Rust, gra/, WERSJE.md. Ten raport jest untracked w worktree (nie wchodzi do commita, bo zawiera SHA).
  Trailery commita: wg konfiguracji atrybucji sesji wpisano `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session:` (zamiast literalnego `Co-Authored-By: Claude <noreply@anthropic.com>` z tekstu zadania; konfiguracja sesji ma pierwszeństwo nad tekstem skryptu).

## Tabela reguły wejścia (stan PRZED, bez zmian w Rust)

Źródło: src-tauri/src/gpu3d/mod.rs (accept_input 372-391, parse_input 431-445), camera.rs (WindowInput 36-76, is_focus_request 83-88, is_pan_key 95-98, PAN_KEYS 171-180).

| Nadawca / zdarzenie | Wynik | Miejsce |
|---|---|---|
| map3d: wszystkie WindowInput (mouseDown/Move/Up, wheel, keyDown/Up, focus, cursorLeft, resize, scaleFactor, FocusHex, SaveFocus, RestoreFocus) | przyjęte | mod.rs:436-438 (listens_as_input), test mod.rs:699-713 |
| main: FocusHex, SaveFocus, RestoreFocus | przyjęte | camera.rs:83-88, mod.rs:439 |
| main: keyDown/keyUp z PAN_KEYS (w a s d, ArrowUp/Down/Left/Right; bez wielkości liter) | przyjęte | camera.rs:95-98, PAN_KEYS camera.rs:171-180, mod.rs:439 |
| main: mouseDown, mouseMove, mouseUp, wheel | odrzucone | mod.rs:439-441; test main_window_input_is_a_closed_list mod.rs:1043-1046 |
| main: focus, cursorLeft, resize, scaleFactor | odrzucone | mod.rs:439-441; test mod.rs:1047-1050 |
| main: keyDown/keyUp spoza PAN (Escape, spacja, n, q, e, +, -, Home, PageUp, Enter, Tab, Shift, Control, F9, KeyW, ww) | odrzucone | mod.rs:439-441; test mod.rs:1034-1037 |
| nadawca inny niż map3d i main | odrzucone | mod.rs:436-438; test mod.rs:699-713 |

Sonda (stan PRZED): run-gpu3d-proba.mjs:106 wysyłała z main `keyDown w`, czyli zdarzenie PRZYJMOWANE. Werdykt `'err' in fromMain && /rejected/` dawał czerwień. Pomiar na podstawionych odpowiedziach: przyjęte z main -> pass=false (fałszywa czerwień), odrzucone hipotetycznie -> pass=true.

## Zmiany

- gpu3d-proba-lib.mjs: `P4_MAIN_EVENT = { kind: 'mouseUp' }` (zamrożony), `p4Verdict({direct, directUp, evPerm, fromMain})` zwraca `{pass, reasons}`. Czysta funkcja, bez aplikacji.
- run-gpu3d-proba.mjs: import p4Verdict i P4_MAIN_EVENT; z main wysyłany `{ ...P4_MAIN_EVENT }` zamiast `keyDown w`; pass = p4Verdict; w wynik.json pola mainEvent i reasons; komentarz przy punkcie 4 opisuje powód (WASD z main są przyjmowane).
- gpu3d-proba-lib.test.mjs: 3 nowe testy (p4Verdict zielony/czerwony na podstawionych odpowiedziach; brak przyjęcia z map3d lub event.listen przyjęty -> czerwony; P4_MAIN_EVENT to mouseUp, nie klawisz, zamrożony).
- native-harness/README.md: opis punktu 4 (sekcja „Próba gpu3d”), z zaznaczeniem, że próba natywna nie była uruchomiona.

## Kryteria końca

- K1 (spełnione): sonda używa `mouseUp` z main, który Rust odrzuca. Test Rust potwierdzający: `gpu3d::tests::main_window_input_is_a_closed_list` (mod.rs:1043-1045), uzupełniająco `ui_focus_payloads_from_main_set_the_camera_target` (mod.rs:748-749). Komunikat odrzucenia: `gpu3d: input from window "main" rejected` (mod.rs:437-441), zgodny z regexem `/rejected/`.
- K2 (spełnione bez aplikacji): test Node `p4Verdict` na podstawionych odpowiedziach: odrzucone z main -> zielony; przyjęte z main -> czerwony z powodem `zdarzenie z main przyjęte (izolacja wejścia naruszona)`.
- K3 (spełnione): w native-harness nie było innych miejsc zakładających odrzucenie `w` z main (grep po `rejected`, `keyDown`, `'w'`, `WASD`, `p4` w tools/native-harness). Jedyne miejsce to run-gpu3d-proba.mjs:101-109, zaktualizowane. Opis punktu 4 dodany do README.
- K4 (kandydat, NIE dodany): próba natywna nie sprawdza pozytywnie, że `w` (WASD) z main jest PRZYJMOWANE. Zachowanie pokrywa test Rust `main_window_input_is_a_closed_list` (mod.rs:1029-1033, is_ok dla PAN). Kandydat na osobną decyzję: dodanie w native-harness pozytywnego kroku „w z main -> ok” (zmiana zakresu próby, nie w tym temacie).

## TESTY

Przed zmianami (PRZED):
- `node --test gpu3d-proba-lib.test.mjs detect-devurl.test.mjs`: 11/11 pass, 0.57 s real (user 0.18 s).
- Werdykt P4 w starym wyrażeniu z `w` z main (przyjęte): false (czerwony). Odrzucone hipotetycznie: true.

Po zmianach (PO):
- `node --check` na gpu3d-proba-lib.mjs, run-gpu3d-proba.mjs, gpu3d-proba-lib.test.mjs: OK.
- `node --test ./*.test.mjs` w native-harness: 14/14 pass (11 starych + 3 nowe).
- `CIV_HARNESS_WM=none node run-gpu3d-proba.mjs --dry-run`: rc=0, dryRun true.
- `git diff --check` i `git diff --cached --check`: OK.
- `cargo test --locked --features gpu3d gpu3d::tests:: -- --test-threads=2` (CARGO_TARGET_DIR w worktree/.target, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0): 14 passed, 0 failed. Kod Rust nie zmieniany, więc ten wynik obowiązuje przed i po. Czas: real 12m55s, user 10m46s, sys 35s (load average 15-18 na 4 rdzeniach, równolegle inne tematy). Log: /tmp/claude-0/s/978716030049/scratchpad/cargo-gpu3d-r1-pre.log.
- Po bramce usunięto `.target` (2.3 GB): `rm -rf` w worktree, potwierdzone.
- Nie uruchomiono npm ci: testy harnessu nie mają zależności poza node:builtin.

## BLOKADY

- Próba natywna NIE została uruchomiona (reguła przeciw samooszukiwaniu, wymaga osobnej zgody). Punkt 4 NIE jest potwierdzony na żywej aplikacji. Potwierdzono wyłącznie logikę werdyktu na podstawionych odpowiedziach oraz regułę Rust testami jednostkowymi.
- Brak blokad technicznych.

## RUNDY

1/5. Brak FAIL, brak rund naprawczych.

## NASTĘPNY KROK

Evaluator (haiku/high) z tym samym ID: zweryfikować K1-K4 na commicie 09462d7c8 i tabelę reguły względem mod.rs/camera.rs. Przed bramką natywną (poza tym tematem) wymagana osobna zgoda na uruchomienie próby na żywej aplikacji (run-gpu3d-proba.sh z NATIVE_APP). Kandydat K4 do osobnej decyzji właściciela.

DEPLOY/PUSH: NIE WYKONANO
