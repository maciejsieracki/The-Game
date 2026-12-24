# FINAL CONTROL, runda 2

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224
GOAL: Gracz otwiera panel własnego miasta jak w web i widzi prawdziwe dane silnika albo jawne „brak danych”.
ZMIANY/COMMIT: oceniony stan 4123c2802b61df4b8cf1e797776453b2f73f6b8d. `git merge-base` z a528209c72 = a528209c72eed9410f81b895aa135bd7ab1dcc2c. 37 plików, wszystkie na allowliście; rust-port/, gra/, lib.rs i camera.rs bez zmian. Final Control nie zmieniał kodu.

## Orzeczenia

1. **ODDAL (naprawione).** Gałąź stoi na nowej bazie. map-press.json ma 23 przypadki, tyle co baza. Względem bazy zmieniły się dwa wiersze: `openCityPanel` w „the own city without units” i `hex` w „under the city panel”. `"later": ["state"]` z D2-48 zostało.
2. **ODDAL (naprawione).** Oba testy wspólne (Rust i front) istnieją, przechodzą i czerwienieją po cofnięciu poprawek (mutacje A i B).
3. **ODDAL (naprawione).** Teksty w pl i en są napisane dla gracza; test pilnuje słów zakazanych (mutacja C).

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela dróg i wartości | odczyt tabela-panel.md; `git show 07d2fbd72:gra/src/main.ts` z grep `openCityPanelForPlayer`, `hideCityPanelFull`: wszystkie wywołania mają wiersz w tabeli; numery linii main.ts, cityPanelHost.ts, cityPanelMount.ts, map_click.rs, runtime.rs i camera.rs sprawdzone przez `sed -n`, zgodne | spełnione |
| 2. Montaż w main.ts, dwa otwarcia | testy 1 i 2 w main.cityPanel.test.mjs: ok; mutacja D: 13 z 15 czerwonych; mutacja E: 5 czerwonych | spełnione |
| 3. Nic zmyślonego | test „in every tab each number names its field…” (9 zakładek, dwa miasta) i test niepełnego garnizonu: ok, bez wyjątków na stronie; na zrzutach braki mają „brak danych” | spełnione |
| 4. Przyciski bez rozkazów | test „a button without an order in the engine is off…”: przyciski nieaktywne z podpowiedzią, 0 komend i 0 wejść; lista kandydatów jest w tabeli | spełnione |
| 5. Zamknięcia, spóźnione odpowiedzi | testy zamknięcia przez gracza, innych okien i gier, szturmu, późnej odpowiedzi, utraconego miasta: ok; web 32423-32443 i 43910-43929 porównane z kodem | spełnione |
| 6. Odświeżanie w miejscu | test „a new state repaints the panel in place…”: ta sama karta, przewinięcie 40, jeden `get_city_panel`; obce miasto nie otwiera panelu: ok | spełnione |
| 7. Okno 3D zna stan panelu, kamera | Rust `own_city_opens_its_panel_and_the_panel_gets_the_clicks`: ok (`city_panel_open`, powrót kamery); sygnał dla D2-35 i D2-40 opisany w tabeli | spełnione |
| 8. Test od wejścia okna do DOM, zrzuty | wspólny city-panel.json gra w Rust i w prawdziwym main.ts; mutacja D czerwona; obejrzane 3 zrzuty port obok web (budowa 1280 i 1920, porządek 1280) | spełnione |
| 9. Wcześniejsze testy i bramki | diff testów: żaden nie usunięty; jeden zmienił nazwę i oczekiwanie, bo panel już istnieje; `#[test]` w gpu3d 210 → 214, `#[ignore]` 6 → 6; bramki poniżej | spełnione |
| 10 i 13 (numer linii). tabela-klawisze.md | `grep -n isBattleKey input.js`: funkcja w linii 69, tabela podaje 69; siege_lead.rs:119 i runtime.rs:793 zgodne | spełnione |
| 11. Nowa baza, konflikt | merge-base jak wyżej; liczba przypadków 23 = 23; `diff` pliku z bazą: 2 wiersze, obie strony zachowane; plik używany w obu testach | spełnione |
| 12. Marsz pod panelem | Rust `a_march_under_the_city_panel_is_told_at_its_end` i test frontu „a march under the panel…”: ok, 4 przypadki, jeden `get_city_panel`, nowy garnizon; mutacja A czerwona | spełnione |
| 13. codeDown i codeUp | Rust `keys_with_a_code_work_under_the_city_panel_like_those_without` i test frontu „keys of the 3D window under the panel…”: ok, 8 klawiszy; mutacja B czerwona | spełnione |
| 14. Bramki na nowej bazie, próbne scalenie | bramki poniżej; `git merge-tree --write-tree` z claude-wip/d2-bitwa-mysz (b01ede8152): bez konfliktu | spełnione |
| 15. Wyjaśnienia dla gracza | odczyt ui-city-panel.ftl pl i en: brak słów „silnik”, „DTO”, „rozkaz” i nazw pozycji, styl „jeszcze nie ma w tej wersji gry”; zrzuty budowy mają nowe teksty; źródło nazwy budynku opisane w tabeli; mutacja C czerwona | spełnione |

Nie do zmierzenia: działanie w natywnej aplikacji Tauri (zakaz uruchamiania, dispatch dopuszcza NIE_ZMIERZONO). Zrzuty obejrzane, nie wykonane ponownie.

## Mutacje (świeży worktree, każda cofnięta przez kopię pliku)

- A. main.ts: odczyt panelu przy każdym zdarzeniu zamiast w `settled` → czerwony test marszu (1 z 15).
- B. camera.rs: bez `CodeDown` w przejęciu strzałek → czerwony test klawiszy, map_click.rs:1954.
- C. ui-city-panel.ftl: „Silnik nie podaje…” → czerwony test zakładek.
- D. cityPanelHost.ts: zdarzenie `open` pominięte → 13 z 15 czerwonych.
- E. main.ts: „Miasto” w oknie wyboru nic nie otwiera → 5 czerwonych.

TESTY: node --test: 626 ok, 0 błędów, 1 pominięty. tsc --noEmit: 0. npm run check: 0. cargo fmt --check: 0. cargo test --features gpu3d --lib: 261 ok, 0 błędów, 6 pominiętych. clippy --all-targets z gpu3d i bez: 0, bez ostrzeżeń. git diff --check: czysto.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-panel-miasta-fc i integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
