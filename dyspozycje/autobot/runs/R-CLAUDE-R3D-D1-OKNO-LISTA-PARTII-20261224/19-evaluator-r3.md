# EVALUATOR, runda 3: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224
GOAL: Scalony kod działa: chowanie plakietek i tryb budowy z D2-35+56 zachowują się jak na wip, a niezmienione partie nadal nie są kopiowane.

Wynik: kryteria R3-1 do R3-5 są spełnione i nie znalazłem wady do naprawy. Klatki są identyczne bajtowo z wip e5fad4d3f, a dziesięć z dziesięciu moich mutacji daje czerwony test. Czas porównałem z rundą 2 tylko pośrednio (sekcja Pomiar).

## ZMIANY/COMMIT

Oceniany commit: cd9a8dc0c6a6a136208c86f0a5601a3ac4629489. Evaluator nie zmienił kodu i nie commitował.

- Diff rundy względem 3bdb6aa31: 3 pliki, wszystkie w allowliście: `rust-port/renderer/src/gpu/list_cache.rs`, `src-tauri/src/gpu3d/map_ui_tests.rs`, `src-tauri/src/gpu3d/scene.rs` (tu tylko kod testowy). Przeczytany w całości.
- Diff tematu względem wip e5fad4d3f: 34 pliki, bez zmian w gra/, engine, view-model i client. `git diff --check` bez uwag. Przeczytałem zmiany w `scene.rs`, `build_ghost.rs`, `plate_pick.rs`, `draw.rs`, `sprites.rs`, `map_overlays.rs`, `siege_cache.rs`, `view/frame.rs`, `list_cache.rs` i część produkcyjną `runtime.rs`. Pozostałych plików renderera, niezmienionych w tej rundzie, nie czytałem ponownie.
- Konflikt rozwiązany przez orkiestrację jest poprawny: `city_alert_batches` filtruje ikony buntu przez `city_shown`, a `shown_batches_with_units` ma ten sam filtr miast i obrysów co wip.
- W `map_ui_tests.rs` testy D2-35+56 zmieniły tylko typ partii. Żaden warunek nie zniknął.

## Kryteria

| Nr | Wynik | Pomiar własny |
|---|---|---|
| R3-1 | spełnione | renderer (z gpu i bez), src-tauri (z gpu3d i bez), client i engine_inputs kompilują się; testy zielone (sekcja TESTY) |
| R3-2 | spełnione | `the_panel_and_the_build_mode_copy_no_batch` porównuje listy przez `Arc::ptr_eq` po otwarciu panelu, zmianie miasta, zamknięciu i w czterech trybach budowy. Czerwienieje po czterech mutacjach (niżej) |
| R3-3 | spełnione | ten sam test porównuje listę ze zwykłymi eksportami, a zbiór widocznych miast sprawdza osobno; bez filtra miast czerwone są też testy D2 |
| R3-4 | spełnione | R2-2, R2-3 i R2-4 zmierzone mutacją na HEAD (niżej); test tabliczek R2-5 zielony; R2-6 pokrywa porównanie z R3-5; R2-7 patrz Pomiar |
| R3-5 | spełnione | `run.sh all`: medium rc=0, high rc=0. `cmp` plików rust.png, scene.json i map.json z klatkami zrobionymi osobno z e5fad4d3f: 171/171 w medium i 171/171 w high (57 scen) |

### Mutacje własne

Każda osobno, cofnięta z kopii pliku. Po serii `git status` był czysty.

| Kryterium | Mutacja | Co wykrył test |
|---|---|---|
| R2-2 | kopia całego znacznika oblężenia | `siege:4#1~-- made again` |
| R2-3 | kopia samego ducha | `ghost:kopalnia_miedzi@128,63#4~-- copied` |
| R2-3 | kopia samej warstwy kopalni | `mine-eligible:range-overlay-relief-drape copied` |
| R2-4 | klucz tabliczki bez właściciela | `medallion shows` |
| R2-4 | klucz tabliczki bez pasków i koloru | `colour: list == exports` |
| R2-4 | porównanie żetonu bez materiałów | `dimmed: list == exports` |
| R3-2 | kopia ikon buntu przy otwartym panelu | `panel 1: ["revolt:1/sprite#1"]` |
| R3-2 | kopia listy w trybie budowy | `{"kind":"city"}: ["river:water#21", …]` |
| R3-2 | ukryte nakładki usuwane z pamięci | `closed: ["trade-route@0"]` |
| R3-3 | brak filtra miast przy otwartym panelu | cztery testy, w tym trzy z `map_ui_tests` |

### Pomiar

Release, 6 przebiegów stanu ocenianego na obciążonej maszynie. Kolumna rundy 2 to liczby z raportu 15, zmierzone innego dnia.

| Scenariusz | Runda 3, mediana (zakres), ms | Runda 2 z raportu 15, ms |
|---|---|---|
| lista: najechanie | 2,52 (2,34-2,90) | 2,62 (2,50-4,34) |
| lista: poziom zoomu | 2,01 (1,90-2,35) | 2,18 (2,12-2,31) |
| lista: klatka ruchu | 2,11 (2,01-2,54) | 2,31 (2,22-2,64) |

Rząd wielkości jest potwierdzony, a tyle wymaga R3-5. Porównania na przemian z rundą 2 nie mam: kompilacja release drzewa 2c0ff2329 została zabita z braku pamięci maszyny i jej nie powtórzyłem. Naprzemienny pomiar Operatora (raport 18) przytaczam bez własnego potwierdzenia. Zużycia pamięci nie mierzyłem.

## TESTY

Świeży worktree na cd9a8dc0c; clippy, fmt i testy na cargo +1.100.1.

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

Liczby testów zgadzają się z raportem Operatora. Bramek długich skryptu i bramek „tylko CI” (Windows, tauri-gpu3d) nie uruchamiałem. Testów src-tauri bez gpu3d też nie, tylko clippy.

## UWAGI (bez działania w tym temacie)

1. `BillboardCache` (list_cache.rs:354) nie usuwa już pominiętych plakietek, dopóki kamera stoi. Wpisy usuniętych miast i ikon zostają więc do pierwszego ruchu kamery. Obrazu to nie zmienia: lista powstaje z bieżących sprite'ów, a wpis jest porównywany w całości. Wzrost ogranicza liczba różnych etykiet na mapie, a tekstury są współdzielone.
2. Uwaga 4 Operatora (brak oblężenia przy otwartym panelu) dotyczy tylko nowego testu. Ten stan sprawdza istniejący `siege_marker_pulses_under_the_city_panel` w `build_ghost.rs`, a kod oblężenia nie zależy od filtra miast.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control, runda 3
DEPLOY/PUSH: NIE WYKONANO

Worktree Evaluatora, worktree wip, katalog target i klatki usunięto.
