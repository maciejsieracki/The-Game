# OPERATOR, runda 3: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224
GOAL: Scalony kod działa: chowanie plakietek i tryb budowy z D2-35+56 zachowują się jak na wip, a niezmienione partie nadal nie są kopiowane.

Wynik: kryteria R3-1 do R3-5 są spełnione. Nowy test wykrył wadę: partie ukryte przez panel miasta powstawały po jego zamknięciu od nowa. Wada jest naprawiona. Klatki są identyczne bajtowo z wip e5fad4d3f w 57 scenach medium i 57 high.

## ZMIANY/COMMIT

Commity 54a8d9522 i cd9a8dc0c (końcowy, cd9a8dc0c) na claude-wip/d1-okno-lista, bez push. Trzy pliki, wszystkie w allowliście:

- `rust-port/renderer/src/gpu/list_cache.rs` (jedyna zmiana poza testami):
  - `BillboardCache` trzyma plakietki i ikony, których w danej klatce nie ma na liście, dopóki kamera stoi. Ruch kamery czyści pamięć jak dotąd.
  - `OverlayGroupCache` trzyma ostatnią grupę, gdy przełącznik albo panel ją ukrywa.
  - Źródło partii jest nadal porównywane, więc zmieniona partia powstaje od nowa.
- `src-tauri/src/gpu3d/map_ui_tests.rs`: typ `SharedBatch` w istniejących testach (warunki bez zmian) i nowy test `the_panel_and_the_build_mode_copy_no_batch`.
- `src-tauri/src/gpu3d/scene.rs`: tylko kod testowy. `exported_batches` pomija miasta ukryte przez panel, a nowe `exported_labels` daje plakietki i ikony bez pamięci podręcznej.

Wada przed poprawką: przejście z panelu miasta 1 do miasta 2 tworzyło od nowa `revolt:2/sprite#1`. Bez poprawki nakładek po zamknięciu panelu od nowa powstaje też `trade-route@0`.

## Kryteria

| Nr | Wynik | Dowód |
|---|---|---|
| R3-1 | spełnione | Wszystkie crate'y się kompilują, testy zielone (sekcja TESTY). |
| R3-2 | spełnione | Panel miasta 1, potem 2: żadnej nowej partii. Po zamknięciu cała lista (teren, obiekty, niebo, plakietki, ikony) to te same `Arc`. Tryby miasto, ulepszenie, cud i otwarty: nowe są tylko podświetlenia, a po wyłączeniu wraca ta sama lista. |
| R3-3 | spełnione | Ten sam test porównuje listę ze zwykłymi eksportami po każdej zmianie. Pod panelem zostaje tylko jego miasto, bez plakietek i cudzych ikon buntu. Plakietka zmieniona pod panelem wraca w nowej postaci. |
| R3-4 | spełnione | R2-2, R2-3 i R2-4 zmierzone mutacją (niżej). Testy R2-5 są zielone, R2-6 zastępuje porównanie z R3-5, a R2-7 potwierdza pomiar. |
| R3-5 | spełnione | `run.sh all`: medium rc=0, high rc=0. `rust.png`, `scene.json` i `map.json`: 171 z 171 plików identycznych z wip w medium i 171 z 171 w high. |

Rozwiązanie konfliktu przez orkiestrację (`city_alert_batches`, `shown_batches_with_units`) porównałem z wersją z wip: filtr miast jest ten sam. Nie wymagało zmian.

### Mutacje

Każda osobno. Dwanaście mutacji daje czerwony test, kod bez mutacji jest zielony.

| Kryterium | Mutacja | Co wykrył test |
|---|---|---|
| R2-2 | kopia całego znacznika przy składaniu | `siege:4#1~-- made again` |
| R2-2 | kopia całego znacznika w pulsie | `siege:4#1~-- does not pulse` |
| R2-3 | kopia ducha i warstwy kopalni | `mine-eligible:… copied` |
| R2-3 | warstwa kopalni od nowa w każdej klatce | `mine-eligible:… copied` |
| R2-4 | nieaktualny żeton (porównanie samej liczby węzłów) | `window_owner_changes…` i inne testy |
| R2-4 | nieaktualna tabliczka (klucz z samym położeniem) | `colour: list == exports` |
| R2-4 | żetony eksportowane od nowa | `window_list_shares…` i inne testy |
| R3-2 | kopia listy przy otwartym panelu | `panel 1: ["river:water#21", …]` |
| R3-2 | ukryte plakietki i ikony usuwane | `panel 2: ["revolt:2/sprite#1"]` |
| R3-2 | ukryte nakładki usuwane | `closed: ["trade-route@0"]` |
| R3-3 | nieaktualna plakietka po zamknięciu panelu | `changed badges: list == exports` |
| R3-3 | ikona buntu schowanego miasta zostaje | trzy testy `map_ui_tests` |

Dwie mutacje wymagały powtórzenia. Nieaktualna plakietka była za pierwszym razem zielona, więc dopisałem brakujący warunek (cd9a8dc0c). Kopia ducha za pierwszym razem się nie skompilowała. Ta mutacja obejmuje ducha i warstwę razem, a test zatrzymał się na warstwie; samego ducha osobno sprawdził Evaluator w rundzie 2.

### Pomiar

Release, 8 serii na przemian, runda 2 (2c0ff2329) i runda 3. Mediana z median serii w ms, w nawiasie zakres. Maszyna była obciążona innymi tematami.

| Scenariusz | Runda 2 | Runda 3 | Alokacje obu, kB |
|---|---|---|---|
| lista: najechanie | 1,96 (1,85-2,38) | 1,96 (1,75-2,13) | 707 |
| lista: poziom zoomu | 1,72 (1,61-1,90) | 1,70 (1,56-1,76) | 564 |
| lista: klatka ruchu | 1,78 (1,61-2,08) | 1,74 (1,59-1,89) | 1309 |

Żywa pamięć po złożeniu listy: 207,2 MB w obu.

## TESTY

Clippy, fmt i testy na cargo +1.100.1. Bramki renderera i klatki przeszły na 54a8d9522, bramki okna, client i MSRV na treści cd9a8dc0c. Te commity różnią się tylko testem w src-tauri.

| Bramka | Wynik |
|---|---|
| renderer: fmt, clippy bez cech i z gpu | rc=0 |
| renderer: test z gpu, `--test-threads=1` | 996 zielonych, 0 czerwonych, 3 ignorowane |
| renderer: test bez cech | 853 zielone, 0 czerwonych, 2 ignorowane |
| engine_inputs: check | rc=0 |
| src-tauri: fmt, clippy z gpu3d i bez | rc=0 |
| src-tauri: test --lib z gpu3d | 369 zielonych, 0 czerwonych, 12 ignorowanych, 0 wpisów SKIPPED |
| client: clippy i test | rc=0, 293 zielone |
| cargo +1.88 check: renderer i src-tauri | rc=0 |
| run.sh all medium i high | rc=0, rc=0 |
| bramki-przed-push: --plan i szybkie | rc=0, 5 z 5 zielonych (w tym i18n-kod-en i git-diff-check) |

Nie uruchamiałem bramek długich tego skryptu ani „tylko CI” (Windows, tauri-gpu3d). Src-tauri bez gpu3d sprawdził clippy, bez uruchamiania testów.

## UWAGI

1. Pomiaru wobec samego wip e5fad4d3f nie ma: scenariusze pomiarowe nie kompilują się na tym drzewie, bo używają typów tego tematu. Porównanie jest z rundą 2.
2. `test_draw_is_fresh` porównuje teraz listę z eksportami po filtrze miast. Eksport korzysta przy tym z tej samej funkcji `city_shown` co okno, dlatego nowy test sprawdza zbiór widocznych miast osobno.
3. Ukryte plakietki, ikony i nakładki zostają w pamięci: plakietki i ikony do ruchu kamery, nakładki do następnego pokazania. To dane, które przed ukryciem i tak były na liście. Zużycia pamięci przy otwartym panelu nie mierzyłem.
4. Scenariusza z oblężeniem przy otwartym panelu nowy test nie obejmuje.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Evaluator, runda 3
DEPLOY/PUSH: NIE WYKONANO
