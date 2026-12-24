# Final Control, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-STRZALKI-PANEL-MIASTA-20261224
GOAL: Panel miasta otwarty pod bitwą zabiera strzałki lewo/prawo kamerze bitwy tak jak w web, niezależnie od tego, które okno ma fokus.
ZMIANY/COMMIT: oceniany stan 2344f0e7db587abf99058074419e55f9d8eb72fd. Merge-base z bazą = c8e1fe5c575a9ecf9c17e0321497206685db6248. 10 plików, wszystkie na allowliście (runtime.rs: droga wejścia i publikacja strażników dla niej). Final Control nie zmienił kodu.

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0 / 0 / 0). Tezy sprawdzono niżej na świeżym worktree.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela klawiszy | Odczyt `tabela-strzalki.md`: są ← → ↑ ↓, W A S D, przecinek, kropka, + - × fokus × panel × bitwa, z odnośnikami web, portem przed i po oraz wynikiem. `git show 07d2fbd72:` dla cityUxFrame.ts:119-153 i :271, battleScene.ts:3502-3512 i :10802-10838, camera.ts:222-231 i :278-281 oraz miejsc zamknięcia panelu w main.ts: zgodne z tabelą | spełnione |
| 2. ← → przełączają miasto raz i nie ruszają kamer; ↑ ↓, WASD i zoom działają na bitwę | `cargo test --features gpu3d --lib`: test `panel_and_battle_share_the_keys_like_the_web` zielony (sprawdza przesuw bitwy, bezruch mapy i zoom). `main.cityPanel.test.mjs`: trzy miasta, więc podwójne przełączenie dałoby inną nazwę; zielony dla obu fokusów | spełnione |
| 3. Klawisz trzymany | Fixture: 7 scen trzymania × ← i → × 2 fokusy (otwarcie, zamknięcie, cały panel, start i koniec bitwy, od mapy, puszczenie w bitwie, wszystko zamknięte). Po każdej scenie test wymaga bezruchu mapy i nowej bitwy. Zielone | spełnione |
| 4. Jedna wspólna reguła | Publiczna `CameraRig::city_panel_takes` (camera.rs) użyta w kamerze mapy i w `map_input` (runtime.rs). Lista klawiszy tylko w `KeyEvent::switches_city`; `window_keys.rs` ją wywołuje. `grep ArrowLeft` w kodzie produkcyjnym nie pokazuje drugiej listy klawiszy panelu | spełnione |
| 5. Test od DOM przez prawdziwe main.ts i input.js do Rust, czerwony po cofnięciu; stare testy nienaruszone | Wspólny `battle-city-keys.json` (42 sceny, 490 kroków, 71 przełączeń miasta). Ponowne wygenerowanie z pinu: `cmp` bez różnic. Mutacje niżej: 4/4 czerwone. W diffie nie ma usuniętej ani zmienionej linii starego testu ani nowego ignore/skip | spełnione |
| 6. Bramki zielone | Patrz TESTY | spełnione |

Niezmierzone: zachowanie w natywnym oknie Tauri (dispatch zabrania uruchamiania) oraz kroki tylko CI (Chromium, Windows, MSRV).

## Mutacje (`cargo test --features gpu3d --lib -- gpu3d::battle_camera gpu3d::window_keys gpu3d::camera`)

| Mutacja | Wynik |
|---|---|
| M1: `map_input` bez `city_panel_takes` | czerwony, 2 testy; bitwa jedzie o -1 zamiast 0 |
| M2: `route` bez wyjątku dla otwartego panelu | czerwony, 2 testy; `main` nie dostaje strzałki |
| M3: `switches_city` bez warunku wciśnięcia (`down`) | czerwony, 4 testy |
| M4: `from_payload` bez przecinka i kropki | czerwony, 2 testy |

Pliki przywrócone z kopii; po mutacjach `git status --short` pusty.

TESTY:
- `cargo test --features gpu3d --lib`: 284 passed, 0 failed, 8 ignored (temat nie dodaje ignore).
- `cargo clippy --all-targets -- -D warnings` z cechą gpu3d i bez niej: kod 0.
- `cargo fmt --check`: 0. `git diff --check`: 0.
- `node --test` (wszystkie *.test.mjs z src i tools): 731 testów, 730 pass, 0 fail, 1 skipped.
- `npx tsc --noEmit`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0.
- `node tools/bramki-przed-push.mjs --base c8e1fe5c57…`: kod 0; szybkie bramki zielone, długie i tylko CI nieuruchomione.

## Uwagi (nie wymagają kolejnej rundy)

1. Dvorak, fokus w oknie 3D, panel otwarty (`,` na KeyW, `w` na Comma, `v` na Period): w web zmienia się miasto, w porcie nie, choć kamera i tempo bitwy stoją jak w web. Tabela opisuje to jako RÓŻNICĘ; `input.js` jest poza allowlistą. Fixture oznacza 3 takie kroki polem `webCity`. Nie dotyczy strzałek z GOAL. Kandydat na osobny temat.
2. Escape w oknie 3D podczas bitwy nie zamyka panelu miasta (web: cityUxFrame.ts:271). Stan sprzed tematu, poza zakresem. Kandydat na osobny temat.
3. Próbne scalenie (`git merge-tree`): z claude-wip/d2-paski (stan z chwili pomiaru, b142c7c20a) czysto. Z claude-wip/d2-mapa-ui (stan z chwili pomiaru) dwa konflikty: `mod.rs` (warunek nadawcy w `parse_input`; konflikt istnieje już między bazą a tamtą gałęzią) i `runtime.rs` (wyłącznie komentarz nad `map_input`; ten wnosi temat). Przy scalaniu `mod.rs` trzeba zachować `is_main_key()` zamiast `is_pan_key()`, inaczej klawisze bitwy z main przestaną działać.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-strzalki-panel-fc i integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
