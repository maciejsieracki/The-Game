# Obrona, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224
GOAL: gracz otwiera panel własnego miasta jak w web i widzi dane silnika, a tam, gdzie ich nie ma, jawne „brak danych”.
ZMIANY/COMMIT: b231c4c199d77d94dcde9c027b74dd8573ad536a (kod, testy, tabela, zrzuty); ten raport w następnym commicie. Tylko pliki z allowlisty.

## Wynik

Trzy zarzuty są trafne i naprawione. Nowy test marszu wykrył prawdziwy błąd: po marszu panel czytał miasto dwa razy. Teraz czyta raz.

## Odpowiedzi

1. PRZYJMUJĘ — gałąź stoi na a528209c72 (`git rebase --onto`). Jedyny konflikt był w `testdata/map-press.json`, w dwóch sąsiednich wierszach. Zostały obie zmiany: `"later": ["state"]` w „a click while a unit moves” (D2-48) i `"events": ["press", "hex"]` w „under the city panel” (ten temat). Plik ma 23 przypadki, tyle samo co na nowej bazie i na starej gałęzi; grają go oba testy (Rust i front). Bramki powtórzone, wyniki niżej.
2. PRZYJMUJĘ — kryteria 12 i 13 mają po jednym wspólnym pliku danych dla Rust i Node.
   - Marsz: `testdata/city-panel-march.json`, `map_click.rs:1854`, `main.cityPanel.test.mjs:411`. Cztery przypadki: jednostka idzie gdzie indziej, wchodzi do miasta (dwa razy: panel otwarty na początku i w drodze), wychodzi z miasta. Po dojściu jest jeden `get_city_panel` i nowy garnizon.
   - Błąd: otwarcie panelu zdejmuje zaznaczenie jednostki, więc po dojściu do `main` przychodzą naraz dwa zdarzenia. Panel odświeżał się po każdym. Teraz czeka na ostatnie (`mapStateEvents.ts` `settled`, `main.ts:390`). Po cofnięciu poprawki test jest czerwony: drugi `get_city_panel`.
   - Klawisze: `testdata/city-panel-keys.json`, `map_click.rs:1924`, `main.cityPanel.test.mjs:441`. W, strzałki zwykłe i z klawiatury numerycznej oraz Escape, wysłane przez prawdziwy `input.js`. `codeDown` i `codeUp` dają tę samą kamerę co `keyDown` i `keyUp`; strzałki w bok zmieniają miasto, Escape zamyka. Po wyłączeniu obsługi `codeDown` w `camera.rs` test Rust jest czerwony (plik przywrócony).
   - `tabela-klawisze.md`, wiersz 7: `input.js:69`, `siege_lead.rs:119`, `runtime.rs:793`, zgodne z kodem.
3. PRZYJMUJĘ — wszystkie wyjaśnienia w `ui-city-panel.ftl` napisane od nowa po polsku i angielsku, np. „Produkcji, budowy i wykupu w mieście jeszcze nie ma w tej wersji gry.” Pilnuje tego `cityPanel.fixture.mjs:18`: w 9 zakładkach, w obu językach, teksty i podpowiedzi nie mogą zawierać „silnik”, „engine”, „DTO”, „rozkaz” ani nazwy pozycji. Po wpisaniu „Silnik nie podaje…” test jest czerwony. Tabela opisuje, skąd weźmie się nazwa budynku: pole `nazwa` w `buildings.json`, które silnik już czyta.

## Zrzuty

`budowa-1280-…`, `budowa-1920-…` i `porzadek-1280-port-obok-web.jpg`: lewa połowa zrobiona na nowo (Chromium, prawdziwy `main.ts`) i obejrzana; prawa połowa (web) pochodzi z rundy 1. Nowe teksty mieszczą się w dwóch wierszach, układ się nie zmienił.

TESTY:

| Bramka | PRZED | PO |
|---|---|---|
| node --test (wszystkie) | 624 ok, 1 pominięty (po przebazowaniu, przed poprawkami) | 626 ok, 0 błędów, 1 pominięty |
| cargo test --features gpu3d --lib | nie mierzone na nowej bazie | 261 ok, 0 błędów, 6 pominiętych |
| tsc --noEmit, npm run check | nie mierzone na nowej bazie | ok |
| clippy z gpu3d i bez, --all-targets, -D warnings | nie mierzone na nowej bazie | ok |
| cargo fmt --check, git diff --check | nie mierzone na nowej bazie | ok |

Żaden test nie został usunięty. W teście nieznanego garnizonu zmieniły się dwa oczekiwane teksty, bo zmieniły się same teksty.
Próbne scalenie z `claude-wip/d2-bitwa-mysz` (b01ede8152): bez konfliktu.

## Uwagi

- Karta garnizonu przy nieznanej liście mówiła „(silnik jeszcze tego nie obsługuje)”. Zmieniłem istniejący tekst w `ui-city2.ftl` (pl, en) na „(brak danych)”, a w `tools/i18n-web-divergence.json` jego zadeklarowaną wartość. Poprzednie brzmienie pochodzi z tematu D5 (R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224), więc warto to potwierdzić przy integracji.
- Klik mapy w czasie marszu nic nie robi także pod panelem, tak jak w web (`main.ts:32373`). Test to sprawdza.
- Panel otwarty w drodze pokazuje w pasku stary garnizon, a w zakładce Porządek już nowy, aż jednostka dojdzie (ułamek sekundy). Wynika to z kodu; test sprawdza pasek w drodze i obie wartości po dojściu.
- Komunikat „Nie można otworzyć panelu miasta: …” nadal cytuje treść błędu silnika. To błąd, a nie wyjaśnienie braku danych.
- NIE_ZMIERZONO: natywne okna Tauri.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
