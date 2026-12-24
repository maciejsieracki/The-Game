# Evaluator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224
GOAL: gracz otwiera panel własnego miasta jak w web i widzi dane silnika, a tam, gdzie ich nie ma, jawne „brak danych”.
ZMIANY/COMMIT: oceniony 0be92abc1f1778e3169799715a3c152a14047857 względem bazy 795acdaae0. 27 plików, wszystkie z allowlisty; `gra/`, `rust-port/` i `.github/` bez zmian. Evaluator nic nie zmienił w kodzie.

## Wynik

Panel działa i cel jest osiągnięty. Są dwie małe wady do naprawy przed Final Control: niesprawdzone testem zamknięcie przy starcie szturmu i fałszywy opis „Garnizon pusty”, gdy garnizon jest nieznany.

## Ustalenia

1. `src-tauri/frontend-v2/src/main.ts:357`: zamknięcie panelu przy `start_siege_storm` nie ma testu (kryterium 5, „bitwa”). Po usunięciu tej linii wszystkie testy z `main.cityPanel.test.mjs` nadal przechodzą. Linia jest potrzebna: między przyciskiem szturmu a rozkazem `cityAttack.ts` czeka na koniec tury i odczyty, a gracz może w tym czasie otworzyć panel.
   Oczekiwane: test w `main.cityPanel.test.mjs` (wybór ataku, szturm, otwarcie panelu przed rozkazem → panel zamknięty, jeden `restoreFocus`), czerwony po usunięciu linii.
2. `src-tauri/frontend-v2/src/controller/cityPanelSections.ts:178` (`topBar`) razem z `cityPanelMount.ts:145` (`unitsAt`): gdy jednostka na heksie nie ma `hpMax`, pasek pokazuje „—”, ale `aria-label` mówi „Garnizon pusty — kliknij, aby zobaczyć szczegóły”, a `data-source` to `engine:frame.units`. Zmierzone testem próbnym na `CITY_WITH_UNITS` z `hpMax: null`. To zmyślona wartość (kryterium 3), choć dziś ukryta: silnik zawsze wysyła `hpMax` (`render_frame.rs:624`).
   Oczekiwane: przy nieznanej liście „brak danych” z `gap:` i podpowiedzią bez słowa „pusty” (albo liczba z `garrisonCount`) oraz test. Raport operatora („— zamiast paska”) i tabela opisują to niedokładnie: znika cała lista i liczba.

## Kryteria

| Nr | Wynik | Co sprawdziłem sam |
|---|---|---|
| 1 | spełnione | wywołania `openCityPanelForPlayer`, `hideCityPanelFull` i `hideCityPanel` w pinie web porównane z częścią (a): żadnej drogi nie brakuje; sprawdzone numery linii portu zgodne |
| 2 | spełnione | testy 1 i 2; wyłączenie otwierania w `cityPanelHost.ts` daje 9 czerwonych testów |
| 3 | spełnione, poza ustaleniem 2 | przeczytany cały `cityPanelSections.ts`; podstawienie „0” w miejsce braku daje czerwone testy |
| 4 | spełnione | test 4; brakujące rozkazy są w tabeli |
| 5 | spełnione w kodzie, brak jednego testu | ustalenie 1; reszta dróg ma testy |
| 6 | spełnione | wyłączenie odświeżania i ochrony przed podwójnym odczytem daje czerwone testy |
| 7 | spełnione | kamera wraca do punktu wyjścia w teście Rust; usunięcie `restore` daje 4 czerwone testy |
| 8 | spełnione | wspólny `city-panel.json` w teście Rust i Node; cofnięcie poprawki w `map_click.rs` daje 2 czerwone testy Rust. Trzy zrzuty obejrzane |
| 9 | spełnione | zmienione trzy wcześniejsze oczekiwania wynikają z nowego zachowania i nie są osłabione |
| 10 | spełnione | `input.js:51` to `isBattleKey` |

Zrzuty: układ ramki, szyn, kolumn i paska jest jak w web. Pasek zasobów zachodzi pod panele boczne tak samo w obu wersjach. Zrzuty powstały u operatora; sam ich nie odtwarzałem.

## Uwagi bez naprawy

- Usunięcie `dto.ownerId !== HUMAN_OWNER_ID` (`cityPanelMount.ts`) nie czerwieni testów. Obce miasto odrzuca wcześniej silnik (`bridge.rs`, `city_panel_for_seat`), więc to druga, zapasowa ochrona.
- Lista miast, karty zdarzeń i wejście po zdobyciu miasta nie otwierają panelu, bo tych okien nie ma w porcie. Tabela podaje to jako BRAK ŹRÓDŁA.
- Klawisze `,` i `.` nie działają z okna 3D; `input.js` jest poza allowlistą.
- NIE_ZMIERZONO: natywne okna Tauri.

TESTY (własny świeży worktree):

| Bramka | Wynik |
|---|---|
| cargo test --features gpu3d --lib | 243 ok, 0 błędów, 6 pominiętych |
| clippy z gpu3d i bez, --all-targets, -D warnings | ok |
| cargo fmt --check, git diff --check | ok |
| node --test (wszystkie) | 598 ok, 0 błędów, 1 pominięty |
| tsc --noEmit, npm run check | ok |

Mutacje: 9 we froncie (7 czerwonych, 2 przeszły: ustalenie 1 i zapasowa ochrona właściciela) i 1 w Rust (czerwona).

Próbne scalenie: `claude-wip/d2-main-pozycja` ma jeden konflikt w `testdata/map-press.json`; `claude-wip/d2-klawisze-code` bez konfliktów. Zgodne z raportem operatora.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
