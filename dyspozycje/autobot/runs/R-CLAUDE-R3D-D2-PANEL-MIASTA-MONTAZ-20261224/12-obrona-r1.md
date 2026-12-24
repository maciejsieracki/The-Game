# Obrona, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224
GOAL: gracz otwiera panel własnego miasta jak w web i widzi dane silnika, a tam, gdzie ich nie ma, jawne „brak danych”.
ZMIANY/COMMIT: 12c0ef07d3966bc3f573beccaadd4b3c6a8eab28 (poprawki, test, tabela, raport Evaluatora); ten raport w następnym commicie. Tylko pliki z allowlisty.

## Wynik

Oba zarzuty są trafne i naprawione. Każdy ma test, który czerwienieje po cofnięciu poprawki albo usunięciu pilnowanej linii.

## Odpowiedzi

1. PRZYJMUJĘ — dodany test `main.cityPanel.test.mjs:359` „a panel opened between the storm button and the order closes when the battle starts”. Zdarzenie i rozkaz pochodzą ze wspólnego `testdata/city-attack.json`. Przebieg: wybór ataku, przycisk szturmu, wstrzymany odczyt `get_state`, otwarcie panelu, zwolnienie odczytu. Wynik: jeden `start_siege_storm`, panel zamknięty, dokładnie jeden `restoreFocus`, strona i minimapa znów widoczne. Po usunięciu `main.ts:357` czerwony jest tylko ten test (12 ok, 1 błąd). Kod `main.ts` bez zmian.
2. PRZYJMUJĘ — nowa funkcja `garrison` w `cityPanelSections.ts:170`. Gdy lista jednostek jest nieznana, pasek pokazuje „brak danych” z `data-source="gap:jednostkiGarnizonu"`. Podpowiedź brzmi „Silnik nie podał pełnej listy jednostek w mieście.”, a `aria-label` „Garnizon: brak danych. Silnik nie podał…”. Test z `hpMax: null`: `main.cityPanel.test.mjs:238`; sprawdza też, że karta po kliknięciu nie mówi „Brak garnizonu”. Po wyłączeniu poprawki czerwony jest tylko ten test (12 ok, 1 błąd). `tabela-panel.md` poprawiona: znika cała lista i liczba, a nie sam pasek jednostki; luka ma własny wiersz.

Zdanie „— zamiast paska” było tylko w tabeli; raport operatora `10-operator-r1.md` go nie zawiera.

TESTY:

| Bramka | PRZED (0be92abc1f, pomiar Evaluatora) | PO |
|---|---|---|
| node --test (wszystkie) | 598 ok, 1 pominięty | 600 ok, 0 błędów, 1 pominięty |
| tsc --noEmit, npm run check | ok | ok |
| cargo test --features gpu3d --lib | 243 ok, 6 pominiętych | 243 ok, 0 błędów, 6 pominiętych |
| clippy z gpu3d i bez, --all-targets, -D warnings | ok | ok |
| cargo fmt --check, git diff --check | ok | ok |

Katalog `.target` usunięty po każdej bramce cargo.

## Uwagi

- Przy nieznanej liście karta garnizonu pokazuje tekst przeniesiony z web: „— (silnik jeszcze tego nie obsługuje)”. Zakładka Porządek nadal podaje liczbę z `garrisonCount`, bo to osobna, znana wartość.
- Dziś gracz tego stanu nie zobaczy: silnik zawsze wysyła `hpMax` (`render_frame.rs:624`).
- Zrzutów nie powtarzałem: przy danych, które silnik wysyła dziś, wygląd panelu się nie zmienia.
- NIE_ZMIERZONO: natywne okna Tauri.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
