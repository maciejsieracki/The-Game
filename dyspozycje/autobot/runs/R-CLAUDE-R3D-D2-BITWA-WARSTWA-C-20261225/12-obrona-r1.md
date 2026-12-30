# Raport Obrony, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225 (D2-52, węzeł C)
GOAL: W trakcie szturmu gracz widzi nad oknem 3D znacznik pauzy, liczby obrażeń przy trafionych oddziałach i kartę oddziału pod kursorem, takie jak w web.

Oba zarzuty przyjęte i naprawione nowymi testami. Każdy test czerwienieje po mutacji wskazanej przez Evaluatora. Kod produkcyjny bez zmian.

## ZMIANY/COMMIT

Baza `2365d67146`, poprawka `5de1aafa50db891ef72a3a558b3d3d992c25cc29`: tylko `src-tauri/src/gpu3d/siege_tests.rs`, +70 linii, żadna istniejąca linia nie zmieniona. Raporty 11 i 12 są w commicie po nim.

## ODPOWIEDZI

1. PRZYJMUJĘ. Test `the_page_has_the_turn_of_the_engine` (`siege_tests.rs:3770`) prowadzi dwa prawdziwe szturmy do końca walki. W każdej klatce porównuje `board["turn"]` z ostatnią akcją `Turn` z odpowiedzi silnika (`:3787`) i wymaga co najmniej 3 różnych numerów tury w szturmie. Po usunięciu `self.turn = round_no` jest czerwony: „ram @0.1, left: 0, right: 1”.
2. PRZYJMUJĘ. Test `the_card_names_the_unit_under_the_cursor_after_a_resize` (`siege_tests.rs:3728`) zmienia okno w trakcie bitwy: 480×300, 1280×400, 600×720, 600×720 przy skali 2, znowu 480×300. Po każdej zmianie najeżdża na dwa różne oddziały i sprawdza nazwę oraz miejsce karty. Sprawdza też, że stary rozmiar wskazałby w tym punkcie coś innego. Po zamianie na `self.canvas.get_or_insert(*canvas)` jest czerwony: „unit 1, 1280 x 400 at 1, left: None, right: Wojownik”.

## TESTY

| Bramka | Przed (`2365d67146`, wynik Evaluatora) | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` (Rust 1.100.1) | 369 zielonych, 0 czerwonych, 12 pominiętych | 371 zielonych, 0 czerwonych, 12 pominiętych |
| mutacja 1, `siege_tests` | zielona | CZERWONA: 1 test, ten nowy; 49 zielonych |
| mutacja 2, `siege_tests` | zielona | CZERWONA: 1 test, ten nowy; 49 zielonych |
| clippy `--all-targets -D warnings`, z gpu3d i bez | 0 i 0 | 0 i 0 |
| `cargo fmt --check`, `git diff --check` | 0 | 0 |
| `check-new-code-en` od bazy `a9afba44e2` | 0 trafień, 7 ostrzeżeń | 0 trafień, 7 ostrzeżeń |
| `node tools/bramki-przed-push.mjs` | kod 0 | kod 0; długie bramki zostawia CI |

Mutacje cofnięte z kopii plików. Katalog `.target` usunięty.

**Nie powtórzone:** pełne testy frontu (`node --test`), harness i18n z mutacjami, budowa strony i Chromium. Ta runda nie zmieniła frontu ani tekstów.

## UWAGI

1. Pierwsza wersja testu 2 była czerwona przy skali różnej od 1. Błąd był w teście: okno podaje kursor w pikselach fizycznych, a test podał piksele CSS. Po poprawce test mnoży położenie przez skalę.
2. Uwagi z raportów Operatora i Evaluatora pozostają: opóźnienie liczb o około jedną klatkę przy ruchu kamery, znikanie ostatnich liczb z końcem walki, działanie na Windows NIESPRAWDZONE (kompilację sprawdzi CI `tauri-windows-check.yml`).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
