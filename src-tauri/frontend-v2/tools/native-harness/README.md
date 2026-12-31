# native-harness — natywna próba „Nowa gra”

Narzędzie do jednej próby „Nowa gra” w ZBUDOWANEJ aplikacji Tauri, sterowanej przez WebDriver
(Xvfb + `tauri-driver` + `WebKitWebDriver`). Nie zmienia produktu: owija `window.fetch` dla `ipc:`
w oknie i zapisuje rzeczywiste wywołania IPC.

Uruchomienie natywnej aplikacji wymaga zgody właściciela; samo repo nic nie buduje.

## Wymagania

- Linux z `Xvfb`, `tauri-driver` (2.2.0), `WebKitWebDriver` i `node` (>= 22) w PATH.
- Binarka Tauri z WBUDOWANYM frontendem (sekcja „Budowa binarki do próby”), wskazana przez `NATIVE_APP`.

## Budowa binarki do próby

Zwykły `cargo build` (debug) bez cechy `tauri/custom-protocol` ładuje `devUrl` z `tauri.conf.json`
(`http://127.0.0.1:1420`), a nie wbudowany frontend — okno pokazuje „Could not connect to 127.0.0.1”
(próba 1 z NATIVE-HARNESS-B). Budowa w dwóch krokach:

```bash
# 1. frontend do frontend-v2/dist (z katalogu src-tauri/frontend-v2; wymaga npm ci)
npx vite build
# 2. binarka z wbudowanym frontendem (z katalogu src-tauri)
cd .. && CARGO_TARGET_DIR=/ścieżka/do/target cargo build --locked --features tauri/custom-protocol
```

Od 2026-12-31 cecha `gpu3d` jest domyślna (`src-tauri/Cargo.toml`), więc ta binarka ma okno 3D `map3d`
i pokazuje je po starcie (gdy jest adapter graficzny). Próba „Nowa gra” z oknem 3D: `NIE_ZMIERZONO`.
Binarka bez okna 3D (jak przed tą zmianą): dodaj `--no-default-features` do `cargo build` z kroku 2.

Alternatywa: `cargo tauri build` (tauri-cli 2.11.5; sam woła `npm run build` z `beforeBuildCommand`).
Binarka: `$CARGO_TARGET_DIR/debug/civ-desktop` (domyślnie `src-tauri/target/debug/civ-desktop`;
po `cargo build --release`/`cargo tauri build` — `release/civ-desktop`). Tę ścieżkę podaj jako `NATIVE_APP`.
Jeśli mimo to binarka ładuje devUrl, `run-newgame.mjs` kończy próbę (rc=1) komunikatem
„binarka ładuje devUrl — zbuduj z custom-protocol” zamiast ogólnego „brak przycisku”.

## Użycie

```bash
NATIVE_APP=/ścieżka/do/binarki src-tauri/frontend-v2/tools/native-harness/run.sh [katalog-wyjścia]
# lub z frontend-v2:
NATIVE_APP=/ścieżka/do/binarki npm run harness:native -- [katalog-wyjścia]
```

Zmienne środowiskowe: `NATIVE_APP` (wymagana), `NATIVE_OUT`, `NATIVE_DISPLAY` (`:99`),
`NATIVE_DRIVER_PORT` (`4444`), `NATIVE_DRIVER_BIN` (`tauri-driver`),
`NATIVE_NATIVE_DRIVER` (`WebKitWebDriver`), `NATIVE_SCREEN` (`1600x1000x24`).

`run.sh` sprawdza binarkę i narzędzia PRZED startem jakiegokolwiek procesu (brak binarki: komunikat
„brak binarki”, rc=2), startuje Xvfb i tauri-driver, uruchamia `run-newgame.mjs` i na wyjściu
(trap EXIT; INT/TERM kończą skrypt przez `exit`, więc też sprzątają) zabija procesy, które sam wystartował.
Po starcie Xvfb `run.sh` sprawdza, czy proces żyje (zajęty display → komunikat i rc=1, bez dalszych procesów).
`run-newgame.mjs` można też uruchomić bezpośrednio, gdy tauri-driver już działa:
`node run-newgame.mjs <binarka> <katalog-wyjścia>` (`NATIVE_DRIVER_URL`, domyślnie `http://127.0.0.1:4444`).

## Kryterium PASS

Wszystkie naraz:

1. dokładnie 1x `engine_command` z `create_session` (status 200, bez `error`);
2. co najmniej 1x `render_session` (status 200, bez `error`);
3. ta sama `sessionGeneration` w odpowiedzi CreateSession, w argumencie `render_session` i w odpowiedzi
   `render_session` (mapa + ramka);
4. na stronie widnieje „Sesja utworzona przez silnik”;
5. liczba `<polygon>` w `svg[aria-label]` = `map.width * map.height`, a aria zawiera `sessionGeneration <N>`.

Kod wyjścia: 0 = PASS, 1 = FAIL lub błąd w trakcie próby, 2 = brak binarki/narzędzia/argumentów.

## Artefakty wyjściowe

Domyślny katalog wyjścia `out-<znacznik czasu>` jest w `.gitignore` (frontend-v2).
`run.log`, `ipc.json`, `svg.json`, `page.txt`, `screen.png`, `xvfb.log`, `tauri-driver.log`.

## Znane ograniczenia

- Zrzut ekranu pod Xvfb bywa starą klatką (WebKitGTK nie zawsze odświeża bufor); werdykt opiera się na DOM i IPC,
  nie na zrzucie.
- Zdarzenia `engine_state_changed` nie są zbierane (tylko wywołania `ipc:` przez `fetch`).
- Klikanie po widocznym `textContent` przycisków (polskie etykiety) — zmiana tekstów UI wymaga aktualizacji skryptu.
- Port 4444 i display `:99` muszą być wolne; zajęte kończą próbę błędem w `xvfb.log` / `tauri-driver.log`.

## Testy narzędzia (bez uruchamiania aplikacji)

`node --test tools/native-harness/detect-devurl.test.mjs` (rozpoznawanie strony „Could not connect”),
`node --check tools/native-harness/run-newgame.mjs`, `bash -n tools/native-harness/run.sh`;
bez `NATIVE_APP` skrypt kończy się rc=2.

## Próba gpu3d (`run-gpu3d-proba.sh`) — licznik wejścia i WM (R-CLAUDE-R3D-HARNESS-PROBA4-20261222)

- Licznik `gpu3d_input`: `window.civMap3dInput.stats()` (public/map3d/input.js) i LoopStats z śladu stderr
  `gpu3d: trace: input #n ... accepted|rejected` (`CIV_GPU3D_TRACE=1`). Podmiana `__TAURI__.core.invoke` nie działa
  (tauri 2.11.5 zamraża `core`).
- Menedżer okien pod Xvfb: pierwszy dostępny z `openbox matchbox-window-manager fluxbox icewm twm`
  (`CIV_HARNESS_WM=<nazwa>|none`); bez WM fokus = `NIE_ZMIERZONO` w `wynik.json`, reszta próby biegnie.
- Suche uruchomienie: `tools/native-harness/run-gpu3d-proba.sh --dry-run`; testy:
  `node --test tools/native-harness/*.test.mjs`. Plan próby #4: `dyspozycje/autobot/runs/R-CLAUDE-R3D-HARNESS-PROBA4-20261222/PLAN-PROBY-4.md`.
- Punkt 4 (izolacja wejścia): z okna `map3d` `gpu3d_input` przyjmuje keyDown/keyUp, z `main` odrzucany jest
  `P4_MAIN_EVENT` (`mouseUp`), bo `main` przyjmuje tylko focus i klawisze pan (WASD, strzałki; `camera.rs` PAN_KEYS).
  Werdykt `p4Verdict` (`gpu3d-proba-lib.mjs`) testowany w `gpu3d-proba-lib.test.mjs` na podstawionych odpowiedziach,
  bez aplikacji. Próba natywna punktu 4 NIE została uruchomiona w tej rundzie, więc nie jest potwierdzona na żywej aplikacji.
