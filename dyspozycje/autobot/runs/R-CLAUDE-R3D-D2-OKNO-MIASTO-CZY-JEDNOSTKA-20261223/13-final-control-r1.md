# FINAL CONTROL r1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-OKNO-MIASTO-CZY-JEDNOSTKA-20261223
GOAL: Klik własnego miasta z jednostkami w oknie mapy 3D otwiera wybór „miasto czy jednostka” jak w web, a wybór jednostki zaznacza ją w silniku i w obu oknach, także dla jednostek startowych w stolicy.

ZMIANY/COMMIT: oceniony stan 85c87681dfd280de608815d9e66b2731cf7070f6; Final Control nic nie zmienia w kodzie. Merge-base z bazą = c99cd7510e60340022e24fa50f307e8f805f5793. Wszystkie pliki różnicy są na allowliście (jeden nowy plik Rust: city_pick.rs). gra/, .github/, silnik i renderer bez zmian.

## Zarzuty

1. **NAPRAW, naprawione.** Własna próba w Chromium (okno z pinu web i okno portu, każde osobno): Spacja wybiera „Miasto”, strzałka w prawo i Spacja „Jednostka”, w obu wersjach tak samo. Tabela (wiersz 65), 10-operator-r1.md:16 i nazwa testu cityPick.test.mjs mówią to poprawnie, razem z różnicą dla Spacji z okna 3D.
2. **NAPRAW, naprawione.** city_pick.rs:72 sumuje `Option`, więc brak maksimum jednej jednostki daje `None`. Po przywróceniu starego wzoru test `city_pick_carries_the_values_of_the_stack` czerwienieje (left: Some(34.375), right: None).
3. **NAPRAW, naprawione.** Linii nie ma w ścieżce błędu startu. Kod potwierdza, że otwarty wybór jest tam nieosiągalny: `startSubmitted` w kreatorze, `if (flow) return` w main.ts:503, odrzucenie bez zamontowanej sesji w cameraFocusPanels.ts:241. Test „a game that fails to start leaves no choice…” czerwienieje, gdy cityPick.ts przestaje odrzucać klik bez sesji. Wpis w tabeli poprawiony.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela web → port | odczyt tabeli; porównanie z `git show 07d2fbd72:gra/src/main.ts` (32365-32400, 32600-32645, 6655-6755, 9698-9712) i cityUnitPick.ts; `sed -n` na wskazanych wierszach portu | spełnione; jeden numer wiersza nieaktualny (uwaga 1) |
| 2. Te same dane, bez zastępników | czytanie city_pick.rs i `synced_hp` w render_frame.rs (przycięcie HP jak w web); testy `click_on_the_new_capital…` i `city_pick_carries_the_values…` zielone; mutacja z zarzutu 2 czerwona | spełnione |
| 3. Ta sama jednostka, następny klik wysyła marsz | cargo test: `click_on_the_new_capital_offers_the_starting_units` (nowa gra, założenie stolicy klikiem, wybór, marsz do stanu silnika); node: „right after the first city…” (`select 2`, potem `march 2`) | spełnione |
| 4. Kafel miasta, jedno podpięcie | main.ts:296 `openCityPanel` zwraca `false`; testy „1 is the city, which has no panel yet” dla obu okien: brak komend silnika, okno zamknięte; tabela i raport Operatora mówią to wprost | spełnione |
| 5. Zamknięcie, Esc, 1/2 | node: testy Escape, Cancel/tło/klik mapy, load, N, 1/2, z obu okien; bez `cityPick.close` w presentSession 3 testy czerwone; bez 1/2 w input.js 2 czerwone; Chromium: 1, 2, Esc jak w web | spełnione |
| 6. Blokady jak w web | cargo: `open_city_pick_keeps_the_mouse_off_the_map` (hover, kółko, przeciąganie, klik), czerwony po wyłączeniu blokady w `handle_cmd`; node: Spacja i N z obu okien, 3 testy czerwone bez blokady Spacji | spełnione (uwaga 2) |
| 7. Nieaktualny klik | node: „a load closes the choice…”, „the click is checked against the engine…”, „a unit that has left the city or died…”; bez sprawdzenia przy wyborze 2 testy czerwone; cargo: klik na obraz zastąpionej gry nie daje zdarzenia | spełnione |
| 8. Widoczność okna main | mod.rs:400 `raise`: `show`, `unminimize`, `set_focus`; wołane po odpowiedzi `cityPickShown`; opis w tabeli i raporcie Operatora | spełnione w kodzie; natywnie NIE_ZMIERZONO |
| 9. Testy od DOM do silnika, wygląd, czerwienienie, bramki | input.js i prawdziwy main.ts w cityPick.test.mjs, wspólny fixture city-pick.json z testami Rust; 5 mutacji frontu i 2 mutacje Rust czerwone; zrzut okna web i portu w Chromium 1280x800 identyczny (`cmp`); bramki niżej | spełnione |

Nie da się zmierzyć: natywne wysunięcie okna i przejście fokusu (kryterium 8), bo dispatch zakazuje uruchamiania aplikacji Tauri.

TESTY (świeży worktree na 85c87681):
- `cargo test --features gpu3d --lib`: 165 passed, 0 failed, 1 ignored (pomiar wydajności na żądanie, `perf_large_map_frame_times`).
- clippy `--all-targets -D warnings` z cechą gpu3d i bez niej: kod 0. `cargo fmt --check`: 0.
- `node --test` (wszystkie pliki z src i tools): 325 pass, 0 fail. `tsc --noEmit`: 0. `npm run check`: 0. `git diff --check`: 0.
- Próbne scalenie (`git merge-tree --write-tree`) z claude-wip/d2-wyciek-resize i z origin/rust-port-wip/claude-d2-gpu-skalowanie-fc: bez konfliktów. Lokalnej gałęzi claude-wip/d2-gpu-skalowanie już nie ma, użyta jej wersja po Final Control.

## Uwagi (nie wymagają poprawki przed integracją)

1. tabela-miasto-jednostka.md, wiersz `cityName`: podaje CP:61, a `city.name` jest dziś w city_pick.rs:80. Do poprawienia przy najbliższej zmianie tabeli.
2. Spacja naciśnięta w oknie 3D przy otwartym wyborze nic nie robi, w web wybrałaby kafel. Różnica jest opisana w tabeli; po pokazaniu wyboru kod przenosi fokus do main, gdzie Spacja działa jak w web.

BLOKADY: brak. Bez źródła pozostają panel miasta (D2-35) i podsumowanie bitwy (D2-8), zgodnie z dispatchem.
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-miasto-jednostka-fc i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
