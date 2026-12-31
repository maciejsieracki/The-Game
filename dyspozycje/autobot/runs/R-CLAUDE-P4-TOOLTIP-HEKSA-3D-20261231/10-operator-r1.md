# Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231
GOAL: na mapie 3D gracz otwiera informacje o heksie tak jak w webie (pin `07d2fbd72`): treść, otwieranie, chowanie, mgła wojny.

## Rozbieżność z dispatchem (web rozstrzyga)

Dispatch mówi o dymku po najechaniu z opóźnieniem. Web tego nie ma. Panel pola otwiera **dwuklik**, bez opóźnienia. Port robi to 1:1 jak web (CLAUDE.md zasady 9 i 13).

| Zachowanie | Web `07d2fbd72` |
|---|---|
| Otwarcie: dwuklik lewym, `pickHexAt`, `isWorldMapUnitMode()` | `gra/src/main.ts:32721-32732`, `showHexContextPanel` `:13688` |
| Zamknięcie: lewy klik, który nie jest przeciągnięciem | `main.ts:32361-32421` |
| Zamknięcie: prawy przycisk (poza trybem budowy) | `main.ts:32219-32231` |
| Zamknięcie: lista z medalionu (wojsko, dyplomacja, miasta) | `closeAllMapToolbarModes` `main.ts:8486-8503` (poprawione w Obronie r1) |
| Zamknięcie: wybranie jednostki | `selectPlayerUnit` `main.ts:7233-7262` (dodane w Obronie r1) |
| Zamknięcie: przycisk granic przy minimapie | `toggleTerritoryBorderOnMap` `main.ts:15618-15624` (dodane w Obronie r1) |
| Dane panelu, przebudowa po nowym stanie | `buildHexContextPanelMessage` `main.ts:6788` i dalej |
| Treść karty | `gra/src/ui/hexContextTooltip.ts` (`buildHexContextTooltipHtml`) |
| Wygląd doku | `gra/src/ui/sidePanelHud.ts` |
| Mgła: panel jej nie sprawdza, a pick ma zapasowe przecięcie z płaszczyzną | `main.ts:6788-6835`, `gra/src/input/picker.ts` (`pixelToHex`) |

## ZMIANY/COMMIT

BAZA `a1175ba4c`. Kod: `d1515c9c7`, `5002ce10a`, `0f744e7bb` (18 plików, z dispatchem).

- `rust-port/engine`: nowy `domain/hex_context_view.rs` (DTO i liczenie, plony z `terrain-yields.json`), `bridge.rs` (`session_generation`, `hex_context`), `domain/mod.rs`.
- `src-tauri`: komenda `get_hex_context` (tylko odczyt, sprawdza numer sesji), nowy `gpu3d/hex_context.rs` (zdarzenie `map3d://hex-context`), dwuklik i prawy przycisk w `runtime.rs`, `camera.rs`, `state_event.rs`, testy w `map_click.rs` i `lib.rs`.
- `src-tauri/frontend-v2`: `public/map3d/input.js` (`dblclick`), nowe `controller/hexContext.ts` i `ui/hexContextText.ts`, wpięcie w `main.ts`, testy.
- Teksty przez istniejące klucze Fluent; nowych kluczy brak.

Allowlista, przypadki graniczne (dispatch: silnik „tylko DTO kafla”):
- `engine/src/bridge.rs`: dwie metody potrzebne, żeby powłoka odczytała DTO.
- `engine/tests/bridge_contract.rs`: test przypina pełną listę komend powłoki, więc `get_hex_context` trzeba było dopisać do obu list (3 linie).

Przypięte kopie weba (`ui/hexContextTooltip.ts`, `ui/sidePanelHud.ts`) są bez zmian. Zmiana w nich psuła bramki `verify-repin-*`, więc tłumaczenie i CSS są w nowych modułach.

## TESTY

| Bramka | PRZED (`a1175ba4c`) | PO |
|---|---|---|
| frontend-v2 `node --test` | 888: 882 pass, 0 fail, 6 skip | 896: 890 pass, 0 fail, 6 skip |
| typecheck, `npm run check`, `harness:i18n` | 0, 0, PASS | 0, 0, PASS |
| `node --test tools/*.test.mjs` | 593/593 | 593/593 |
| `src-tauri` `cargo test --features gpu3d --no-fail-fast` (lib) | 399 pass, 0 fail, 14 ignored | 403 pass, 0 fail, 14 ignored |
| silnik `cargo test --no-fail-fast` | NIE_ZMIERZONO | 5989 pass, 0 fail, 8 ignored, 3 doctesty |
| `cargo fmt --check` (engine, src-tauri) | NIE_ZMIERZONO | OK |
| `clippy -D warnings`: engine, client, src-tauri (domyślne i gpu3d) | NIE_ZMIERZONO | 0 błędów |
| KOD-EN (`check-new-code-en.mjs --mode error`) | nie dotyczy | 0 trafień, 2 ostrzeżenia (`"brak"` i `Overlay::Brak`, istniejące wartości silnika) |

Uwagi do przebiegów:
- `src-tauri` PRZED: krok doc-testów w tym biegu padł, bo kompilował już zmienione źródła. Liczy się tylko wynik lib.
- `src-tauri` PO 403: pełna suita biegła przed commitem `0f744e7bb`. Po nim (test nad mgłą i komentarz) powtórzone tylko testy `hex_panel` (4/4), fmt i clippy gpu3d.
- Silnik w dwóch częściach. Pierwszy bieg (konfiguracja z dispatchu) został **zatrzymany przez limit 2 h zadania w tle** w trakcie `suite_g04`; wykazał 1 FAIL (`bridge_contract`, lista komend), naprawiony w `5002ce10a`. Resztę (`bridge_contract` ponownie, `suite_g04`–`g12`, `suite_guard`, `terrain_movement_fix`, `view_overlays_siege_wonder_save`) uruchomiono z `opt-level=1` (asercje debug zostają). To odstępstwo od konfiguracji z dispatchu.
- Widok na prawdziwym Windows/GPU: **NIE_ZMIERZONO**. Natywnej aplikacji nie uruchamiałem.
- MSRV 1.88 i workflowy tylko dla CI: nie uruchamiane.

## Uwagi i luki (dla Evaluatora i orkiestratora)

1. **Mgła wojny, kandydat na błąd weba:** dwuklik na nieodkrytym heksie otwiera panel z terenem i ewentualnym miastem. Tak działa web (pick schodzi na płaszczyznę, panel nie sprawdza mgły), więc port robi to samo; pilnuje tego test `the_hex_panel_opens_over_unexplored_fog_as_in_the_web`. Jeśli ma być inaczej, to temat R-WEB i decyzja właściciela.
2. **Stałe weba a dane:** `hexContextTooltip.ts:110-111` ma `RIVER_BONUS` (3/2/2 i glina 2) i `FOREST_BONUS` (−1/3/−1, drewno 3). `terrain-yields.json` ma dla rzeki Żywność 3, Praca 2, Podatek 3, Glina 5, a dla lasu −1, 3, 2, Drewno 15. Port bierze wartości z danych, zgodnie z dispatchem.
3. Web łączy kartę heksu z kartą jednostki (`buildContextPanelData`, `main.ts:7028-7061`). Port nie ma doku karty jednostki, więc pokazuje tylko kartę heksu.
4. EN: etykiety bez klucza Fluent zostają po polsku (m.in. `Las (drewno)`, `Ruda miedzi`, podpowiedzi o ukrytych złożach). Klucze są w `locales/`, poza allowlistą.
5. Ograniczenia silnika widoczne w panelu: okolica liczona z domyślnym priorytetem (`PlayableCity` go nie przechowuje); flagi konia ze szlaku handlowego nikt dziś nie ustawia; liczby panelu (rzeki, złoża z heksu) mogą różnić się od ekonomii, która ich nie uwzględnia.
6. Dwuklik na własnym mieście bez jednostki: pierwszy klik otwiera panel miasta i panel heksu się nie pokazuje (web zasłania wtedy mapę tak samo).

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO.
