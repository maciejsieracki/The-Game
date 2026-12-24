# FINAL CONTROL, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224
GOAL: gracz otwiera panel własnego miasta jak w web i widzi w nim dane silnika, a gdzie ich nie ma, jawne „brak danych”.
ZMIANY/COMMIT: oceniony stan a4044b53c6be435a2a12a0d2924db00c8c9b5e20; Final Control nie zmienia kodu i nie commituje.

## Zakres

- Merge-base z dispatchem = ab6dbeade3 (rodzic: baza 795acdaae0). 28 plików zmienionych od dispatchu, wszystkie na allowliście.
- `rust-port/`, `gra/`, `.github/`, `camera.rs`, `lib.rs`: bez zmian. Żaden plik nie usunięty.

## Orzeczenia

1. **ODDAL (naprawione).** Zarzut był słuszny, poprawka jest w stanie końcowym. Po usunięciu main.ts:357 w `main.cityPanel.test.mjs` czerwony jest tylko test 8 „a panel opened between the storm button and the order closes when the battle starts” (12 ok, 1 błąd); z linią 13 ok. Test sprawdza jeden `start_siege_storm`, zamknięty panel i dokładnie jeden `restoreFocus`.
2. **ODDAL (naprawione).** Zarzut był słuszny, poprawka jest w stanie końcowym: `garrison` w cityPanelSections.ts:170 daje „brak danych”, `gap:jednostkiGarnizonu` i podpowiedź bez słowa „pusty”. Po wyłączeniu gałęzi czerwony jest tylko test 3 z `hpMax: null` (12 ok, 1 błąd). Opis w tabela-panel.md zgadza się z kodem.

Do naprawy: brak. Do decyzji człowieka: brak.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela dróg i wartości | Odczyt tabela-panel.md: części (a) i (b) są, braki mają nazwę i pozycję albo kandydata. 21 odwołań plik:linia portu sprawdzonych `sed -n`: wszystkie trafiają. Web przez `git show 07d2fbd72`: 6589-6618, 7195-7238, 7245, 8501, 8572, 9704, 32390, 32423-32443, 32606-32636, 43910-43929 zgodne z opisem | spełnione |
| 2. Montaż w prawdziwym main.ts, oba wejścia | Testy 1 i 2 w main.cityPanel.test.mjs (klik pustego miasta, „Miasto” w oknie wyboru): ok. Panel idzie przez `installCityPanelWiring` i `showCityPanelFromDto`. Układ jak web na trzech zrzutach | spełnione |
| 3. Nic zmyślonego | Test 4: 9 zakładek, 2 miasta, każda liczba w DOM ma `engine:<pole>`, każda luka czyta „brak danych”, zero błędów konsoli: ok. Test 3 (nieznany garnizon): ok. Renderery z atrapami nie są wołane | spełnione |
| 4. Przyciski bez rozkazu | Test 5: wyłączone, z wyjaśnieniem; kliknięcie wszystkiego daje 0 komend i 0 wejść: ok. Kandydaci wypisani w tabeli | spełnione |
| 5. Zamknięcie, spóźnione odpowiedzi, miasto utracone | Testy 6, 7, 8, 10, 11, 13: ok. Mutacje: bez zamknięcia przy wczytaniu czerwony test 7; bez kontroli sesji czerwony test 10; bez main.ts:357 czerwony test 8. `selectUnit` i `selectUnitIf` wołają `closeCityPanel` (odczyt kodu) | spełnione |
| 6. Odświeżenie w miejscu | Test 9: po rozkazie i po końcu tury ta sama karta, przewinięcie i fokus, jeden `get_city_panel`: ok; bez `refresh()` czerwony. Obce miasto: test 11 ok i test Rust `only_an_empty_own_city_opens_the_panel` ok | spełnione |
| 7. Okno 3D wie o panelu, kamera | Test Rust `own_city_opens_its_panel_and_the_panel_gets_the_clicks`: `city_panel_open()` prawdziwe po otwarciu, fałszywe po zamknięciu, kamera wraca dokładnie: ok. camera.rs bez zmian. Sygnał dla D2-35 i D2-40 opisany w tabeli | spełnione |
| 8. Test od okna 3D do DOM, zrzuty | Wspólny `testdata/city-panel.json` gra w Rust (okno i silnik) i w node (prawdziwy main.ts). Mutacja map_click.rs:442 → `None`: 2 testy Rust czerwone (24 ok). Mutacja odbioru zdarzenia w cityPanelHost.ts: 11 testów node czerwonych. Zrzuty 1280x800 i 1920x1080 obejrzane: układ zgodny z web, braki czytelnie inne niż wartości | spełnione, z zastrzeżeniem niżej |
| 9. Wcześniejsze testy i bramki | Bramki niżej zielone. Zmiany w cityPick.test.mjs, main.mapState.test.mjs i map-press.json dopisują otwarcie panelu tam, gdzie wcześniej nic się nie działo; żadna asercja nie znikła bez zastąpienia | spełnione |
| 10. tabela-klawisze.md | `sed -n 51p public/map3d/input.js` = `function isBattleKey(e) {`; tabela podaje `input.js:51` | spełnione |

Nie dało się zmierzyć:
- Działanie w natywnej aplikacji Tauri: NIE_ZMIERZONO, zakaz w dispatchu.
- Pochodzenie i pisemny opis zrzutów (kryterium 8): zrzutów nie odtwarzałem, a raportów etapów nie czytałem zgodnie z zadaniem. Potwierdzam tylko to, co widać na trzech plikach.

TESTY:
- `cargo test --features gpu3d --lib`: 243 ok, 0 błędów, 6 pominiętych (diff nie dodaje `#[ignore]`).
- `cargo clippy --all-targets -- -D warnings` z cechą gpu3d i bez niej: exit 0. `cargo fmt --check`: 0.
- `node --test` na jawnej liście z `src` i `tools`: 601 testów, 600 ok, 0 błędów, 1 pominięty.
- `npx tsc --noEmit`: 0. `npm run check`: 0. `git diff --check` od bazy: 0.

BLOKADY: brak.

Dla integracji (nie wymaga poprawki w temacie):
- `git merge-tree` z claude-wip/d2-klawisze-code (86cb622171): bez konfliktu.
- `git merge-tree` z origin/rust-port-wip/claude-d2-main-pozycja-fc (52fe09da27): jeden konflikt, `src-tauri/src/gpu3d/testdata/map-press.json`, dwa sąsiednie wiersze. Zachować obie zmiany: `"later": ["state"]` w „a click while a unit moves” i `"events": ["press", "hex"]` w „under the city panel”. Lokalna gałąź claude-wip/d2-main-pozycja już nie istnieje, więc użyłem gałęzi -fc. Po scaleniu powtórzyć bramki.

RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-panel-miasta-fc i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
