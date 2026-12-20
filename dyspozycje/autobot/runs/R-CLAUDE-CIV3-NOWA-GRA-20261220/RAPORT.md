STATUS: PASS-WITH-NOTES (jedna próba „Nowa gra”, Linux/Xvfb, kandydat z poprawką — NIE Final Control)
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV3-NOWA-GRA-20261220 (CIV3-08 / P7.4, przejęcie przez Claude Code w jednym czacie)
GOAL: zwykła „Nowa gra” w natywnym Tauri wykonuje dokładnie jedno Rust CreateSession, a ta sama instancja sesji jest w odpowiedzi, mapie i pierwszej ramce.

## Wejście
- Archiwum: `handoff/tauri-claude-2026-12-20` = f31449911299d6f27fcb619cd776c52512b7cdb1 (tree ce74bf53…); 6 plików = SHA256SUMS.txt; 19 plików paczek = MANIFEST.txt (rozmiar + SHA-256).
- Baza: 49078c976cfc27964b7eb9c1223baf1ff9ee4343 (tree 310f30c4908249536e253eb0ec8e9c8a856f2cd5).
- CIV3 01–03: `git apply --check` = 0 dla każdego; tree po 01 = fd8e8952…, po 02 = da818120… (manifest: BRAK odniesienia), po 03 = 078e6c5f8b3d2777361b9d504c908a04427c3889 (zgodne). Commit tej gałęzi: ebaae9e22.

## Zmiany do testu (commit 03cefde51, nie przeszły EVAL/FC)
1. `src-tauri/frontend-v2/src/main.ts:192`: `{ ...input, epochId: input.startEpochId }` — kandydat przekazywał pole `startEpochId`, dostawca czyta `epochId` (TS2345); kreator kończył się „missing the exact map/epoch query result” mimo poprawnych odpowiedzi Rust (diag/diag5-catalog-ipc.json: 9/9 odczytów 200).
2. `src-tauri/Cargo.lock`: kandydat bez `civ-client` → `cargo --locked` niemożliwe; świeże rozwiązanie dawało `owned_ttf_parser 0.25.3` i błąd kompilacji `ab_glyph` (cargo-build1-fail-ab_glyph.log). Wersje wyrównane do `rust-port/client/Cargo.lock` (lock-alignment.diff). Odstępstwa od locka klienta (wskazane przez Evaluatora): smallvec 1.16.7 (klient 1.16.6; w kandydacie było 1.16.0) i arrayvec 0.7.9 (klient 0.7.8) — obie to nowsze wersje patch, build przechodzi bez ostrzeżeń. **KOREKTA (po Final Control):** wcześniejsza teza, że arrayvec 0.7.8 nie da się rozwiązać, była NIEPRAWDZIWA — `cargo update -p arrayvec --precise 0.7.8 --dry-run` przechodzi (Downgrading arrayvec v0.7.9 -> v0.7.8). Przypięcia nie wykonano; build na 0.7.8 NIE_ZMIERZONO.
- `frontendDist` podany przez `TAURI_CONFIG={"build":{"frontendDist":"frontend-v2/dist"}}` (bez zmiany tauri.conf.json).

## Środowisko
Ubuntu 24.04, rustc/cargo 1.97, Node 22.23.5, GTK3 3.24.41, WebKitGTK 4.1 2.52.6, Xvfb 1280×800×24, tauri-driver 2.2.0 + WebKitWebDriver. Build: `vite build` rc=0, `cargo build` (dev) rc=0, 0 ostrzeżeń.

## Wynik próby (attempt1/)
- IPC przechwycone przez owinięcie `window.fetch` dla `ipc://` w oknie aplikacji (bez zmian produktu): 9× `get_new_game_catalog`, **1× `create_session` (200, sessionId rzymianie-827858)**, 1× `render_session`.
- `sessionGeneration` = **1** w odpowiedzi CreateSession, w argumencie `render_session` i w snapshot `render_session` (mapa 8×5, 40 kafli; ramka tury 1).
- DOM: „Sesja utworzona przez Rust … RenderClient odebrał mapę 8 × 5 i pierwszą ramkę tury 1 dla sessionGeneration 1”.
- Auto-werdykt skryptu w run.log = FAIL: błąd harnessu (odczyt h1 przed wyrenderowaniem wyniku). Kryterium zweryfikowane ręcznie na ipc.json; próby nie powtarzano (zgoda na jedną).
- screen.png pokazuje nieaktualną klatkę (ekran przed kreatorem) mimo DOM z wynikiem — Xvfb bez akceleracji (DRI3), zrzut nie jest dowodem.

## NIE_ZMIERZONO / ograniczenia
- Czysty kandydat 078e6c5f (bez poprawki) nie przechodzi kreatora.
- Windows/WebView2 — nie testowane. Natywna scena 3D — brak (DTO w HTML).
- Parytet z Web: mapa „Standardowy” 8×5; 15 ustawień `NOT_IMPLEMENTED` w odpowiedzi Rust.
- TypeScript: 22 błędy po poprawce (tsc-after-fix.log). Błąd CIV1: `el(tag, cls, html)` wołane z przestawionymi argumentami w `ui/newGameFlow.ts` (przycisk startu i komunikaty bez widocznego tekstu).
- Brak niezależnego Evaluatora i Final Control dla poprawki.

Uwaga do pakowania: logi `*.log` są w `.gitignore`; w commicie 74752a274 ich zabrakło (wykrył Evaluator, `sha256sum -c` z błędem), dodane później przez `git add -f`.

DEPLOY/PUSH: tylko ta gałąź `rust-port-wip/civ3-claude-20261220`; bez merge, PR i zmian w `parity-v2`.
