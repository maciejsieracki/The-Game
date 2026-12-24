# 13-final-control-r1 — R-CLAUDE-D5-HARNESS-GPU3D-PUNKT4-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-GPU3D-PUNKT4-20261223
GOAL: Punkt 4 próby sprawdza odrzucenie zdarzenia, którego `main` nadal nie może wysłać, i zgadza się z kodem na wip.
ZMIANY/COMMIT: Weryfikowany stan 09462d7c806df2eea4621bae7d7016081b771f7a (gałąź claude-wip/d5-gpu3d-punkt4). Baza 828a5e5a9fedf75302dfd651f2aebe490463f1f6 jest merge-base (HEAD = baza + 2 commity: 8aebf7672 dispatch, 09462d7c8 operator). Zakres vs baza (5 plików, +106/-5), wszystkie w allowliście (`native-harness/**` + `runs/<ID>/`):
  - src-tauri/frontend-v2/tools/native-harness/README.md (+4)
  - src-tauri/frontend-v2/tools/native-harness/gpu3d-proba-lib.mjs (+22, `P4_MAIN_EVENT`, `p4Verdict`)
  - src-tauri/frontend-v2/tools/native-harness/gpu3d-proba-lib.test.mjs (+34/-1)
  - src-tauri/frontend-v2/tools/native-harness/run-gpu3d-proba.mjs (+11/-5)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-GPU3D-PUNKT4-20261223/00-dispatch.md (+40)
  Poza allowlistą: brak. Zmiany w src/ (Rust): brak. Zmiany w gra/: brak. `git status` worktree FC: czysty. Commit/push/PR: nie wykonano.
TESTY:
  - `node --check` (Node v22.24.0): run-gpu3d-proba.mjs, gpu3d-proba-lib.mjs, gpu3d-proba-lib.test.mjs: OK.
  - `node --test *.test.mjs` w tools/native-harness: 14/14 pass, 0 fail (w tym nowe testy p4Verdict i P4_MAIN_EVENT oraz dry-run).
  - `cargo test --locked --features gpu3d -- main_window_input_is_a_closed_list ui_focus_payloads_from_main input_command_rejects` (src-tauri, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0): 3 passed, 0 failed (`gpu3d::tests::input_command_rejects_foreign_senders_and_bad_payloads`, `gpu3d::tests::main_window_input_is_a_closed_list`, `gpu3d::tests::ui_focus_payloads_from_main_set_the_camera_target`). Log: /tmp/claude-0/s/978716030049/scratchpad/fc-r1-cargo.log. Kompilacja trwała ok. 20 min pod obciążeniem (load avg do 11.9); czasu CPU nie mierzono (brak wymogu w tej bramce). Target dir usunięty po bramce.
  - `git diff --check` (zakres baza...HEAD): rc=0, bez wyjścia.
  - Typecheck frontendu: nie uruchamiano. `tsconfig.json` ma `include: ["src"]`, a `typecheck:harness` obejmuje `tools/dom-harness`, więc `tools/native-harness` nie jest objęty żadnym typecheckiem.
  - Natywna próba punktu 4 (run-gpu3d-proba.sh / aplikacja Tauri): NIE uruchamiano (zakaz z dispatchu, wymaga osobnej zgody).
BLOKADY: brak blokad formalnych. Punkt 4 NIE jest potwierdzony na żywej aplikacji (patrz K-tabela, pozycja niemierzalna).
ZARZUTY: brak (dispatch: "brak"). Odpowiedzi: brak. Rozstrzygnięć per zarzut nie orzekano.

## Weryfikacja tabeli "stan PRZED" (krok z dispatchu)

Reguła źródłowa: `parse_input` (src-tauri/src/gpu3d/mod.rs:431-443). Nadawca spoza `main`/`map3d` odrzucany (mod.rs:434-436). Od `main` przepuszczane tylko żądania focus kamery lub klawisze pan (mod.rs:439-441).

Dozwolone z `main`:
- `focusHex`, `saveFocus`, `restoreFocus`: camera.rs:83-88 (`is_focus_request`).
- `keyDown` / `keyUp` z `key` (bez względu na wielkość liter) ∈ {w, a, s, d, arrowup, arrowdown, arrowleft, arrowright}: camera.rs:95-98 (`is_pan_key`), camera.rs:171-179 (`PAN_KEYS`).

Odrzucane z `main` (komunikat `gpu3d: input from window "main" rejected`):
- `mouseDown`, `mouseMove`, `mouseUp`, `wheel`: mod.rs:1041-1045 (payloady), asercja mod.rs:1053. `mouseUp` także mod.rs:748-751.
- `focus` (zmiana fokusu okna), `cursorLeft`, `resize`, `scaleFactor`: mod.rs:1046-1049, asercja mod.rs:1053.
- `keyDown` / `keyUp` spoza PAN_KEYS (np. Escape, spacja, n, q, Home, `KeyW`, `ww`, pusty): mod.rs:1011-1040.
- Zły payload (nieznany `kind`): błąd `bad ... payload` bez słowa "rejected" (mod.rs:437-438).

Z `map3d` (`WINDOW_LABEL`): każdy wariant `WindowInput` przechodzi filtr nadawcy (mod.rs:434), dalej tylko deserializacja.

Uwaga do dispatchu: przed poprawką sonda z `main` wysyłała `keyDown 'w'`. `w` jest na PAN_KEYS, więc `main` je przyjmuje. Stara wersja sondy byłaby więc fałszywą czerwienią. Poprawka (mouseUp) jest zgodna z kodem.

Potwierdzenie ACL po stronie capability: `capabilities/map3d.json` ma `"permissions": []` (brak `core:default`, więc brak `event.listen` z `map3d`). To odczyt konfiguracji, nie pomiar na żywej aplikacji.

## K-tabela (kryteria końca z dispatchu i dopisków rund; pomiar na 09462d7c8)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: sonda używa zdarzenia odrzucanego dla `main` (np. mouseUp), z oczekiwanym komunikatem zgodnym z accept_input; wskazany test Rust | `grep -n P4_MAIN_EVENT run-gpu3d-proba.mjs` → linia 107 wysyła `{...P4_MAIN_EVENT}` = `{kind:'mouseUp'}`. Test Rust potwierdzający: `main_window_input_is_a_closed_list` (mod.rs:1011-1054), PASS; w nim `mouseUp` z `main` daje `is_err` (mod.rs:1045, 1053). Komunikat: `parse_input` mod.rs:432 `gpu3d: input from window "main" rejected` = `P4_REJECT` w teście JS (gpu3d-proba-lib.test.mjs:115); `accept_input` (mod.rs:372-389) zwraca go bez zmian. | spełnione |
| K2: znaczenie punktu 4 zachowane: czerwony, gdyby `main` przyjął zdarzenie; test Node na podstawionych odpowiedziach (przyjęte → czerwony, odrzucone → zielony) | `node --test`: `p4Verdict: zdarzenie z main odrzucone -> zielony, przyjęte -> czerwony` ok (test.mjs:117-127); `p4Verdict: brak przyjęcia z map3d ... -> czerwony` ok. Wydzielenie do `p4Verdict` (gpu3d-proba-lib.mjs:73-85) podpięte w run-gpu3d-proba.mjs:111. Sonda natywna nieuruchomiona, więc podpięcie zweryfikowane tylko odczytem kodu i dry-run. | spełnione (na podstawionych odpowiedziach) |
| K3: opis punktu 4 w README/komentarzach zgodny ze zmianą; inne miejsca w tools/native-harness zakładające odrzucenie `w` z `main` poprawione lub wykazano brak | README.md:93-96 opisuje P4 zgodnie z kodem; run-gpu3d-proba.mjs:101-102 komentarz zaktualizowany. `grep -rn "keyDown\|keyUp\|'w'\|\"w\"\|rejected\|main"` w tools/native-harness: brak innych miejsc zakładających odrzucenie `w` (run.sh, run-newgame.mjs, detect-devurl.mjs, gpu3d-x11.py bez takich odniesień). Trafienie gpu3d-proba-lib.test.mjs:69 dotyczy śladu trace, nie klawisza. | spełnione (z nitem: patrz uwaga 1) |
| K4: czy WASD z `main` jest pozytywnie sprawdzane w tej próbie; jeśli nie, opisać jako kandydata, nie dodawać | W próbie natywnej: nie. Z `main` wysyłany jest tylko mouseUp. Pozytywne sprawdzenie WASD z `main` istnieje wyłącznie w teście Rust `main_window_input_is_a_closed_list` (mod.rs:1011-1024, `is_ok` dla PAN_KEYS), nie w sondzie. Kandydat (nie dodano): asercja w sondzie natywnej, że `keyDown 'w'` z `main` jest przyjęty. | spełnione (kryterium "opisać jako kandydata" zrealizowane) |

Kryteria niemierzalne, wymienione osobno:
- Potwierdzenie punktu 4 na żywej aplikacji (sonda natywna). Niemierzalne: natywna próba zakazana w dispatchu (wymaga osobnej zgody). Punkt 4 NIE został potwierdzony na żywej aplikacji.
- Zachowanie `plugin:event|listen` z `map3d` jako błąd ACL. Niemierzalne bez uruchomienia aplikacji. Odczytano wyłącznie `capabilities/map3d.json` (`permissions: []`).

## Orzeczenie per zarzut

Brak zarzutów (dispatch: "brak"). Brak odpowiedzi. Nic do orzekania per numer.

## Uwagi (nie blokują integracji; defenseNeeded=false)

1. Nit, README.md:94: "`main` przyjmuje tylko focus i klawisze pan". Słowo "focus" jest mylące, bo `WindowInput::Focus` (zmiana fokusu okna) jest z `main` odrzucany (mod.rs:1046-1049). Chodzi o żądania focus kamery (`focusHex`, `saveFocus`, `restoreFocus`, camera.rs:83-88). Proponowane doprecyzowanie: "żądania focus kamery". Nie wymaga rundy poprawki.
2. Kandydat z K4 (opisany wyżej, nie dodany).
3. Natywna próba punktu 4 nie została uruchomiona. Wynik punktu 4 na żywej aplikacji jest nieznany.

## Podsumowanie

Zmiana jest zgodna z regułą `parse_input`/`accept_input` i z testami Rust na tym samym commicie. Sonda już nie sprawdza `w` z `main`, bo ten klawisz jest przyjmowany. Zamiast tego sprawdza odrzucenie `mouseUp`. Werdykt p4Verdict jest pokryty testami Node.

NASTĘPNY KROK: Orkiestrator decyduje o integracji zgodnie z obiegiem (Final Control nie integruje). Opcjonalnie doprecyzować README.md:94 (uwaga 1). Próba natywna punktu 4 wymaga osobnej zgody właściciela.

DEPLOY/PUSH: NIE WYKONANO
