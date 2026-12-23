STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223
GOAL: Ulepszenia, złoża i wioski z DTO sesji są rysowane w oknie map3d jak w webie, a covering_improvement działa z danych sesji.

ZMIANY/COMMIT: 76f8686349d93616c7a9b5ffca2581b8460cbcc7 (gałąź lokalna claude-wip/d1-ulepszenia-sesja-okno; rodzic 95d3a085 = dispatch na bazie 15998fa0)

- rust-port/renderer/src/improvements/sync/incremental.rs (nowy): `MapObjectsSync`. Prowadzi istniejącą `MapObjectsLayer` między klatkami i buduje na nowo tylko heksy, których dane lub reguły się zmieniły. Zmiana samej mgły tylko przygasza istniejące grupy. Używa istniejących funkcji budujących i `apply_hex_fog`; nic nie jest skopiowane.
- rust-port/renderer/src/view/frame.rs: `FrameInputs` niesie `map_objects` i `covering_improvement`, `MapScene` synchronizuje warstwę w kroku `refreshFog`. Nowe odczyty: `map_objects()`, `map_objects_input()`, `map_object_rules()`, `covering_improvement()`; nowy zapis: `set_map_object_rules()`.
- rust-port/renderer/src/gpu/object_cache.rs (nowy): `MapObjectBatchCache`, eksport partii tylko po zmianie rewizji warstwy.
- src-tauri/src/gpu3d/scene.rs: `SessionScene` pobiera z silnika reguły, których DTO nie niesie, i dokłada partie w `object_batches_with_units`. 6 nowych testów okna.
- rust-port/renderer/tests/view_frame_objects.rs (nowy): 1 test zgodności, 2 pomiary (`#[ignore]`).
- rust-port/renderer/src/gpu.rs, improvements/sync/mod.rs: tylko deklaracje modułów i eksporty.
- rust-port/client bez zmian (nie były potrzebne). gra/, engine, web_compare, render_payload.rs, draw.rs bez zmian.

## Stan PRZED
Test kryterium 1 wstawiony do oryginalnego scene.rs z bazy: FAILED, "improvement of (126, 58) in the window list". DTO silnika zawierało farmę, złoże i wioskę (te asercje przeszły), a lista okna nie miała dla nich żadnej partii.

## Web (pin 07d2fbd72)
- Kolejność synchronizacji po wczytaniu (main.ts:46138-46156): syncWonderRender, rebuildResourceOverlays, syncLivestockAndPlacedMeshes, jednostki, miasta, refreshFog. W refreshFog (13475-13519): syncVillageMeshes, potem mgła złóż, ulepszeń i osad.
- Mgła (3284-3329, 3430-3443): heks ani widoczny, ani odkryty = grupa ukryta; odkryty = kolor razy FOG_EXPLORED_BRIGHTNESS.
- Zoom LOD: applyZoomLodDecor (scene.ts:3252 i dalej) działa tylko na siatkach utworzonych w buildScene. Ulepszenia, złoża i wioski dodaje do sceny main.ts, więc żaden poziom zoomu ich nie ukrywa. Okno robi tak samo.
- hideDecorAtHex dla ulepszeń: syncImprovementDecorForHex (16877-16946), wołane ze spawnImprovementMesh. Tego nie zmieniałem.

## Kryteria końca
1. SPEŁNIONE. `window_draws_improvements_deposits_and_villages_of_the_session`: obiekty wpisane do stanu silnika przez zapis i wczytanie gry, więc DTO pochodzi z silnika; sprawdzane jest `object_batches_with_units`. Po usunięciu podpięcia czerwienieje 5 z 6 nowych testów okna; szósty dotyczy covering_improvement, które nie idzie przez listę partii. Osobny test porównuje piksele klatki: ulepszenie 124, złoże 132, wioska 865 zmienionych pikseli (640x400).
2. SPEŁNIONE. Mgła i wszystkie 5 poziomów zoomu: `window_map_objects_follow_fog_and_ignore_zoom_lod`. Kolejność i zakres jednostek: test z punktu 1 (rzeki, obiekty, granice, jednostki; zakres równy `unit_object_batches`). Pominięcie przygaszania czerwieni test okna i test renderera.
3. SPEŁNIONE. `window_scene_keeps_covering_improvement_of_the_frame` porównuje cały zbiór z klatki DTO ze zbiorem w `MapScene`. Podmiana na zbiór pusty czerwieni test.
4. SPEŁNIONE. 5 cykli odświeżenie + najechanie + zmiana zoomu: 0 przebudów grup i 0 eksportów partii. Pomiar niżej.
5. SPEŁNIONE. 34 z 34 klatek Rust (17 scen, medium i high) PRZED i PO identyczne bajtowo. web_compare nie przechodzi przez kod okna, więc dowodzi tylko braku regresji wspólnych modułów, a nie poprawności okna.

## Koszt, mapa 168x120
Build release, mediana z 5, maszyna współdzielona. Przypadek skrajny: cała mapa odkryta, 2880 heksów z obiektami, 3121 partii.

| Krok | Mediana |
|---|---|
| Pierwsza synchronizacja | 582 ms (447 ms w osobnym przebiegu) |
| Klatka bez zmian | 1,6 ms (1,0 ms) |
| Zmiana jednego heksa | 3,0 ms |
| Pełny sync_snapshot przy każdej klatce (dla porównania) | 702 ms (547 ms) |
| Eksport partii po zmianie | 24,6 ms |
| Kopia buforowanej listy | 18,6 ms |

Kopia listy zachodzi przy każdym złożeniu listy obiektów (odświeżenie, najechanie na nowy heks, zmiana poziomu zoomu), a nie w każdej klatce.

## TESTY
- Renderer bez cech: 812 passed, 0 failed, 2 ignored. Z gpu: 923 passed, 0 failed, 4 ignored, 0 pominiętych z braku GPU.
- Renderer clippy -D warnings bez cech i z gpu: czysto. fmt --check: czysto.
- web_compare medium: rc=0, 17 scen. web_compare high: rc=1, poza progami wyłącznie `animals` (znany artefakt).
- Okno, src-tauri --features gpu3d --lib bez filtra: 104 passed, 0 failed, 1 ignored. fmt --check: czysto.
- Okno, clippy z gpu3d: rc=0, 1 ostrzeżenie MSRV w rust-port/engine/src/bridge.rs:34; pliku nie zmieniałem.
- rust-port/client: 94 passed, 0 failed.
- git diff --check: czysto.
- Baza: pełnych zestawów testów na niezmienionej bazie nie uruchamiałem. PRZED zmierzone są klatki web_compare i test kryterium 1.

## Dla D3-HIDE-DECOR-ULEPSZENIA
- Zbiór ukrytych heksów powstaje w `MapScene::apply` (`hidden`, potem `terrain.set_decor_hidden`). Dziś obejmuje miasta i cuda.
- Samo `covering_improvement` NIE jest warunkiem weba: jest prawdziwe także dla ulepszeń, które zachowują bryłę (kopalnia, kamieniołom, tartak).
- Warunek z main.ts:16877-16946 da się złożyć z `map_objects_input()` (teren, nakładka, warstwy), `merged_improvement_layers` i `keeps_relief_under_improvement` z regułami `map_object_rules()`. Brakuje jednej reguły: `forestKeptUnderImprovement` (ulepszenia żywnościowe dozwolone na lesie), którą trzeba wziąć z silnika.
- Reguły trafiają do sceny po pierwszym `apply` i po każdym odświeżeniu, więc zbiór trzeba przeliczyć także w `set_map_object_rules`.

## Uwagi
1. Do czasu D3 bryła wzgórza lub góry zostaje pod ulepszeniami, pod którymi web ją chowa, więc może je zasłaniać.
2. Luka silnika, poza allowlistą: `terrain_labels` (engine render_frame.rs:379) daje sesji tylko nakładki `brak` i `las`. Złoża gliny, koni, bydła, owiec i lam z pola `nakladka` nie docierają do DTO, więc okno ich nie pokaże. Złoża z pola `zloze` działają. Proponuję osobny temat dla działu silnika.
3. Epoka gracza w stanie silnika to dziś epoka startu (`owner_era_facts`), więc złoża widoczne od późniejszej epoki nie pojawią się po awansie, dopóki silnik nie zacznie nieść epoki.
4. Nakładka złóż jest zawsze włączona (wartość początkowa weba). Okno nie ma przełącznika.
5. Świadoma różnica: grupy na heksach nieznanych nie są budowane, web trzyma je z visible=false. Rysowane grupy są równe pełnemu `sync_snapshot` (test `incremental_sync_draws_the_groups_of_the_full_snapshot`).
6. Kolejność wewnątrz bloku jest taka jak w istniejącym `map_object_batches`: ulepszenia, złoża, wioski. Web dodaje złoża przed ulepszeniami, a nowe wioski w refreshFog, po jednostkach i miastach. To obiekty nieprzezroczyste z testem głębi, więc uznałem to za nieistotne dla obrazu; osobno tego nie mierzyłem.
7. Obozów barbarzyńców okno nie rysuje: DTO nie ma dla nich pola.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
