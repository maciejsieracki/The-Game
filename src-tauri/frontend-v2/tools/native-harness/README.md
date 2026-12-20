# native-harness — natywna próba „Nowa gra”

Narzędzie do jednej próby „Nowa gra” w ZBUDOWANEJ aplikacji Tauri, sterowanej przez WebDriver
(Xvfb + `tauri-driver` + `WebKitWebDriver`). Nie zmienia produktu: owija `window.fetch` dla `ipc:`
w oknie i zapisuje rzeczywiste wywołania IPC.

Uruchomienie natywnej aplikacji wymaga zgody właściciela; samo repo nic nie buduje.

## Wymagania

- Linux z `Xvfb`, `tauri-driver` (2.2.0), `WebKitWebDriver` i `node` (>= 22) w PATH.
- Zbudowana binarka Tauri (np. `cargo build` / `cargo tauri build` w `src-tauri`), wskazana przez `NATIVE_APP`.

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
(trap EXIT/INT/TERM) zabija procesy, które sam wystartował.
`run-newgame.mjs` można też uruchomić bezpośrednio, gdy tauri-driver już działa:
`node run-newgame.mjs <binarka> <katalog-wyjścia>` (`NATIVE_DRIVER_URL`, domyślnie `http://127.0.0.1:4444`).

## Kryterium PASS

Wszystkie naraz:

1. dokładnie 1x `engine_command` z `create_session` (status 200, bez `error`);
2. co najmniej 1x `render_session` (status 200, bez `error`);
3. ta sama `sessionGeneration` w odpowiedzi CreateSession, w argumencie `render_session` i w odpowiedzi
   `render_session` (mapa + ramka);
4. na stronie widnieje „Sesja utworzona przez Rust”;
5. liczba `<polygon>` w `svg[aria-label]` = `map.width * map.height`, a aria zawiera `sessionGeneration <N>`.

Kod wyjścia: 0 = PASS, 1 = FAIL lub błąd w trakcie próby, 2 = brak binarki/narzędzia/argumentów.

## Artefakty wyjściowe

`run.log`, `ipc.json`, `svg.json`, `page.txt`, `screen.png`, `xvfb.log`, `tauri-driver.log`.

## Znane ograniczenia

- Zrzut ekranu pod Xvfb bywa starą klatką (WebKitGTK nie zawsze odświeża bufor); werdykt opiera się na DOM i IPC,
  nie na zrzucie.
- Zdarzenia `engine_state_changed` nie są zbierane (tylko wywołania `ipc:` przez `fetch`).
- Klikanie po widocznym `textContent` przycisków (polskie etykiety) — zmiana tekstów UI wymaga aktualizacji skryptu.
- Port 4444 i display `:99` muszą być wolne; zajęte kończą próbę błędem w `xvfb.log` / `tauri-driver.log`.
