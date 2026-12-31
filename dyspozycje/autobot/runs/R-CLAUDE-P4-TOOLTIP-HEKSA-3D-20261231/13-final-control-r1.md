STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231
GOAL: panel heksu na mapie 3D jak w webie (pin 07d2fbd72): treść, moment otwarcia, chowanie, mgła wojny.
ZMIANY/COMMIT: oceniany stan 57e80087ea1d46243c6dde65844dc580c5defb06 (baza: dispatch 5f67b59e5, rodzic a1175ba4c; merge-base = 5f67b59e5). Kodu nie zmieniałem i nie commitowałem.
TESTY: zielone, liczby w tabeli K1.
BLOKADY: dokończenie zarzutu 4 wymaga dopisania `locales/**` do allowlisty (orkiestrator).
RUNDY: 1/10.
NASTĘPNY KROK: orkiestrator dopisuje allowlistę, runda 2 tego samego ID, potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

FAIL z jednego powodu: kryterium "Teksty przez Fluent (PL z weba, EN)" nie jest spełnione. W języku angielskim panel pokazuje po polsku m.in. "Las (drewno)" i podpowiedź o ukrytym złożu. Zarzuty 1-3 są naprawione i sprawdzone. Tezy z odpowiedzi, które dało się zweryfikować, są prawdziwe.

## Zarzuty

**1. ODDAL (zarzut był zasadny, naprawiony, nic nie zostaje).**
`closeHexPanel` stoi w `cameraFocusPanels.ts:413, 439, 467`, po gałęzi "lista już otwarta". To zgodne z webem (`main.ts:26675-26689`, `:8486-8503`). Callbacki `changed` w `main.ts` nie zamykają już karty, błędny komentarz usunięty. `main.hexPanel.test.mjs` na źródłach z f47a384fc: 6 z 8 testów pada, w tym ten z linii 175; na 57e80087e: 8/8. Poprawki tabeli w raporcie Operatora nie czytałem (zakaz), diff pokazuje tylko, że plik zmieniono.

**2. ODDAL (zasadny, naprawiony).**
Wywołania w `cameraFocusPanels.ts:492, 503, 543, 587, 604` zgadzają się z webem (`:7250`, `:15621`; wiersz listy `:26544`). Brak następnej armii i przycisk tras zostawiają panel, jak web (`:7317-7319`, `:15411`). Pozostałe drogi zamknięcia z weba: założenie miasta zamyka kartę (`main.ts:683-684` portu), a medaliony kultury i religii są w porcie ukryte. Ścieżka `:587` (`selectUnitIf`) nie ma osobnego testu, co odpowiedź przyznaje; nie wymaga to poprawki.

**3. ODDAL (zasadny, naprawiony).**
`hexContext.ts:186` `mapViewChanged`, podpięte w `main.ts:200` i `:321`. Przełącznik woła `onChange` zarówno po kliknięciu, jak i po `update()`, więc obejmuje też `map-view://changed`. Testy `main.hexPanel.test.mjs:247` i `hexContext.test.mjs:198` przechodzą.

**4. NAPRAW (naprawiony częściowo).**
Owce, Lama i sufiks miasta-państwa działają w EN. Zmierzyłem w jsdom na prawdziwych `hexContext.ts` i katalogach, z językiem EN. Po polsku zostają:
- `Ruda miedzi`,
- `Las (drewno)` (dedup usuwa go tylko, gdy w linii jest już `Drewno`, więc widać go na zwykłym heksie lasu),
- `Trzoda (krowa/świnia)`,
- `Konie`,
- `Bydlo`,
- `<nazwa> — ukryte (widoczne od epoki <epoka>)`.

Nazwy ulepszeń są przetłumaczone. Teza "pięć nazw wymaga tylko linii w `locales/en/data.ftl`" jest prawdziwa: na kopii poza repo po dodaniu pięciu kluczy zostaje tylko podpowiedź, testy `src/i18n` 17/17, `i18n-parity` i `i18n-engine-values` 15/15. `rust-port/i18n/**` z allowlisty nie zawiera plików `.ftl`; katalogi leżą w `locales/**`. To sprawa techniczna dla orkiestratora, nie decyzja człowieka.

**5. ODDAL dla kodu tego tematu; osobny temat dla orkiestratora.**
Fakty z odpowiedzi się zgadzają: `hex_context.rs` nie podnosi okna `main`, a `city_pick.rs:170` i `mod.rs:575, 582` to robią. Czy gracz widzi kartę, gdy `main` leży pod `map3d`: natywnie NIE_ZMIERZONO. To realne ryzyko dla użyteczności panelu i warto je zarejestrować jako osobny temat. Treści raportu Obrony nie czytałem, więc nie potwierdzam, że ryzyko jest tam opisane.

## Kryteria końca (K1), stan 57e80087e

| kryterium | pomiar | wynik |
|---|---|---|
| Panel heksu jak web: treść, opóźnienie, chowanie, mgła | Web: panel po dwukliku (`main.ts:32721-32732`), bez opóźnienia, budowany w `:6788`; `mousemove` (`:32239`) nie pokazuje dymka heksu. Port: testy `hexContext.test.mjs`, `main.hexPanel.test.mjs` 8/8, `gpu3d::map_click` (dwuklik, klik i prawy przycisk zamykają, mgła) i `hex_context_view` (7) ok. "Najechanie" z GOAL zastępuje zachowanie weba | spełnione (poza widokiem natywnym) |
| Odnośniki plik:linia z kodu web | nagłówki `hex_context.rs`, `hexContext.ts`, `hex_context_view.rs` | spełnione |
| Plony z danych, nie ze stałych | `hex_context_view.rs` czyta `terrain-yields.json`; test `forest_and_river_rows_come_from_the_data_file` ok; rozbieżność ze stałymi weba opisana w nagłówku modułu | spełnione |
| Teksty przez Fluent, PL z weba i EN | pomiar EN w jsdom (zarzut 4) | **niespełnione** |
| Nowy kod po angielsku | `node tools/i18n/check-new-code-en.mjs --base 5f67b59e5 --head 57e80087e`: rc 0, 0 trafień, 3 ostrzeżenia (wartości i klucz z weba) | spełnione |
| `cargo fmt` | `cargo fmt --check` w `src-tauri` i `rust-port/engine`: rc 0 | spełnione |
| `cargo test --no-fail-fast` src-tauri `--features gpu3d` | 404 passed, 0 failed, 14 ignored | spełnione |
| `cargo test --no-fail-fast` engine (dotknięty) | 5992 passed, 0 failed, 8 ignored | spełnione |
| Testy frontend-v2 | `node --test` wszystkie `*.test.mjs` w `src` i `tools`: 906 testów, 900 pass, 0 fail, 6 skipped; `typecheck`, `typecheck:harness`, `check`, `harness:i18n`: rc 0 | spełnione |
| `node --test tools/*.test.mjs` | 593/593 | spełnione |
| Allowlista, bez Cargo.toml i gra/ | `git diff --name-only 5f67b59e5 57e80087e`: 22 pliki, żaden poza allowlistą, brak Cargo.toml/Cargo.lock i `gra/`; `git diff --check` rc 0 | spełnione (uwaga niżej) |
| Bez push, merge, deploy | `git branch -r --contains 57e80087e`: pusto | spełnione |

Niemierzalne tutaj:
- widok na prawdziwym Windows/GPU: NIE_ZMIERZONO (tak każe dispatch);
- zmienne środowiskowe Cargo użyte przez wcześniejsze etapy (w moich bramkach ustawione zgodnie z dispatchem);
- opis rozbieżności plonów w raporcie Operatora: katalogu raportów nie czytam.

## Uwagi bez wymogu poprawki

- Dispatch dopuszcza w `rust-port/engine/**` "tylko DTO kafla". `hex_context_view.rs` to więcej niż DTO: składa widok i zawiera reguły "możliwych ulepszeń". Jest tylko do odczytu; do wiadomości orkiestratora.
- Poza tematem (plik nietknięty): `zloze_label` w `capital_labels.rs` nie ma `kon`, a web `resource-access.ts:61` ma. Generator daje `konie`, więc nie widzę skutku na wygenerowanej mapie.

## Do naprawy w rundzie 2

1. Warunek (orkiestrator): dopisać `locales/**` do allowlisty w `00-dispatch.md`.
2. `locales/en/data.ftl`: klucze `data-resource-ruda_miedzi`, `data-resource-las_drewno`, `data-resource-trzoda_krowa_swinia`, `data-resource-konie`, `data-resource-bydlo`.
3. `ui/hexContextText.ts` (`dataLabelText`, linie 37-40): rozpoznać etykietę z `active_access.rs:129` i pokazać ją przez nowy klucz Fluent (`locales/pl` z brzmieniem weba i `locales/en`), tłumacząc nazwę złoża i epokę.
4. Test w `hexContext.test.mjs`: karta EN ze wszystkimi sześcioma etykietami nie zawiera polskiego, PL bez zmian.
