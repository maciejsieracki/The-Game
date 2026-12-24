STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223
GOAL: Okno map3d rysuje lasy, dżungle, wydmy, oazy i cuda z DTO sesji jak web.

ZMIANY/COMMIT: 83dae2ad99a08764ca6a6fa3929f33207f628d49 (gałąź lokalna claude-wip/d1-okno-dekor-cuda, rodzic 156acd9a = dispatch)

- rust-port/renderer/src/decor/placement/sync.rs (nowy): `DecorSync` prowadzi istniejące `ForestPlacement` i `DesertPlacement` między klatkami. Różnice klatek zamienia na zdarzenia weba: ukrycie dekoru pod miastem, cudem i po wycince oraz ukrycie kępy pod widoczną jednostką.
- rust-port/renderer/src/view/frame.rs: `MapScene` synchronizuje dekor w kroku `refreshFog`; nowy odczyt `decor()`.
- rust-port/renderer/src/gpu/object_cache.rs: `DecorBatchCache` i `WonderBatchCache`, eksport partii tylko po zmianie. Partie powstają w istniejących `forest_batches`, `desert_batches`, `wonder_batches`; nic nie jest skopiowane.
- src-tauri/src/gpu3d/scene.rs: partie lasu, pustyni i cudów w `object_batches_with_units`; 7 nowych testów i 1 pomiar (`#[ignore]`).
- rust-port/renderer/tests/view_frame_decor.rs (nowy): 3 testy `DecorSync`.
- placement/mod.rs, gpu.rs: tylko deklaracja modułu i eksporty.
- Bez zmian: gra/, engine, web_compare, render_payload.rs, label_sprites.rs, part_lod.rs, map_units.

Zmienione asercje dwóch istniejących testów w scene.rs (obie opisywały okno bez dekoru):
- `window_rivers_follow_fog_reveal_keys_and_zoom_lod`: „tylko rzeki zależą od zoomu” → „tylko rzeki i dekor”. Liczba partii nadal sprawdzana dokładnie.
- `window_draws_improvements_deposits_and_villages_of_the_session`: przed blokiem ulepszeń mogą stać rzeki oraz las i pustynia, a nie same rzeki.

## Stan PRZED
Nowe testy wstawione do scene.rs z bazy, w osobnym worktree: 2 z 2 czerwone. Wydruk z `object_batches_with_units`: las 0, cud brak, dżungla 0, wydma 0, oaza 0.

## Web (pin 07d2fbd72)
- Rozmieszczenie raz w `buildScene` (scene.ts:2348-2374, 2568-2607). Potem dekor jest tylko chowany i przygaszany.
- `hideDecorAtHex` (3172-3216) działa na stałe: miasta (main.ts:16211), cuda (4312), wycinka (17008-17018).
- `syncForestForUnits` (main.ts:14554-14562): kępa pod pokazaną jednostką znika i wraca po jej odejściu. Dispatch tego nie wymienia; dodałem, bo bez tego jednostka stałaby w drzewach, inaczej niż w webie.
- Mgła: nieznany heks = brak dekoru, odkryty = przygaszony. Cud tylko na heksie widocznym, także własny (wonderRenderer.ts:114-123).
- Zoom: las i pustynia rysowane na poziomach 0-1, ukryte od poziomu 2 (`styledDecor`, zoomLod.ts:50-115). Cuda nie zależą od zoomu.

## Kryteria końca
1. SPEŁNIONE, z zastrzeżeniem o pustyni (uwaga 1). Las i cud: stan silnika zmieniony przez zapis i wczytanie, DTO z silnika. Dżungla, wydma i oaza: DTO sesji zmienione w teście, `MapScene` zbudowana z niego i podstawiona w `SessionScene`. Wszystko sprawdzane w `object_batches_with_units`. Odpięcie lasu czerwieni 6 testów, pustyni 3, cudów 4.
2. SPEŁNIONE. Testy: mgła w trzech stanach, wszystkie 5 poziomów zoomu, kolejność listy i rysowania, ukrycie pod miastem i cudem, zakres jednostek równy `unit_object_batches`.
3. SPEŁNIONE. `window_refresh_shows_a_cleared_forest_and_a_built_wonder` zmienia stan silnika w tej samej sesji i woła `refresh()`. Stan podmieniany jest wczytaniem zapisu, bo nie znalazłem w silniku komendy, która wycina las albo stawia cud.
4. SPEŁNIONE. 5 cykli odświeżenie + najechanie + zoom: 0 nowych rozmieszczeń i 0 eksportów. Pomiar niżej.
5. SPEŁNIONE. 54 z 54 klatek Rust (27 scen, medium i high) PRZED i PO identyczne bajtowo. To dowód braku regresji wspólnych modułów, nie poprawności okna. Testy D2 i D1-22 zielone, z dwiema zmianami asercji opisanymi wyżej.
6. SPEŁNIONE, lista niżej.

Mutacje: 10 z 10 wykrytych. Trzy odpięcia z kryterium 1 oraz: brak bramki zoomu, brak ukrywania pod jednostką, brak ukrywania pod miastem i cudem, wycinka bez ukrycia, przebudowa co klatkę, brak nowej rewizji po ponownym rozmieszczeniu, bufor cudów ślepy na widoczność. Pliki przywrócone z kopii, sumy kontrolne zgodne.

Test pikseli (640x400, zmienione piksele przy heksie): las 1354, cud 613, dżungla 2987, wydma 450, oaza 679. Klatki cudu, dżungli i oazy obejrzałem.

Test e2e `new_game_move_end_turn_frames` jest zielony bez zmian; model miasta zajmuje w nim 19 px.

## Koszt, mapa 168x120
Build release, mediana z 7, maszyna współdzielona. Cała mapa widoczna, 1332 kępy lasu, 1131 partii na liście.

| Krok | Mediana |
|---|---|
| Dekor: pierwsza synchronizacja | 17,5 ms |
| Dekor: klatka bez zmian | 0,06 ms |
| Dekor: zmiana jednego heksa | 0,44 ms |
| Lista okna: pierwsze złożenie z eksportem | 18,6 ms |
| Lista okna: złożenie bez zmian | 14,8 ms |
| Lista okna bez lasu i pustyni, bez zmian | 13,7 ms |
| Lista okna po zmianie jednego heksa | 14,6 ms |
| Całe `MapScene::apply`, klatka bez zmian | 6,4 ms |

Las i pustynia dokładają do złożenia listy około 1 ms. Reszta to koszt sprzed tematu (D1-26). Lista jest składana przy odświeżeniu, najechaniu na nowy heks i zmianie poziomu zoomu, nie w każdej klatce.

## TESTY
| Bramka | Wynik |
|---|---|
| Renderer cargo test bez cech | 821 passed, 0 failed, 2 ignored |
| Renderer cargo test z gpu | 937 passed, 0 failed, 4 ignored; brak pominięć z powodu GPU |
| Renderer clippy -D warnings, bez cech i z gpu | czysto |
| Renderer i src-tauri fmt --check | czysto |
| run.sh all medium | rc=0, 27 scen |
| run.sh all high | rc=1, wyłącznie `animals` (animal@10,8, SSIM 0,8597); klatka Rust identyczna z bazą |
| Okno, cargo test --features gpu3d --lib bez filtra | 138 passed, 0 failed, 2 ignored |
| Okno, clippy z gpu3d (bez -D warnings) | rc=0, jedyne ostrzeżenie to incompatible_msrv w engine/src/bridge.rs:34 |
| rust-port/client cargo test | 104 passed, 0 failed |
| git diff --check | czysto |

Pełnego zestawu testów na niezmienionej bazie nie uruchamiałem. PRZED zmierzone są klatki web_compare i nowe testy okna.

## Co web rysuje na mapie, a okno nadal nie
| Element | Powód |
|---|---|
| Pustynia (heksy, wydmy, oazy) w prawdziwej grze | Okno je rysuje, ale silnik ich nie podaje: `terrain_labels` (engine render_frame.rs:379) zna tylko równinę, wzgórza, las i morze |
| Góry, łąka, wybrzeże i pozostałe tereny | ta sama luka silnika |
| Złoża z pola `nakladka` (glina, konie, bydło, owce, lamy) | ta sama luka, zgłoszona w D1-22 |
| Szlaki handlowe (w webie domyślnie włączone) | `MapScene` ma gotową grupę, brak partii GPU w oknie |
| Pola pracowników (w webie domyślnie włączone) | jak wyżej |
| Okolica miasta, zasięg kultury i religii, pola pod kopalnię | jak wyżej; w webie widoczne dopiero po włączeniu lub w trybie budowy |
| Obozy barbarzyńców | DTO nie ma pola |
| Ikona trwającej wycinki | DTO nie ma stanu wycinki |
| Podgląd stawianego ulepszenia lub miasta pod kursorem | brak w oknie, stan interfejsu weba |

Lista pochodzi z przeglądu miejsc, w których main.ts i scene.ts dodają obiekty do sceny, a nie z porównania obrazów.

## Uwagi
1. Wydmy i oazy nie pojawią się w grze, dopóki silnik nie zacznie podawać pustyni. Potrzebny temat dla działu silnika.
2. Las pod ulepszeniem: web chowa kępę pod farmą, bydłem i tarasami. To zakres D3-HIDE-DECOR-ULEPSZENIA, ale od tego tematu różnica jest widoczna, bo okno rysuje las. Warto przyspieszyć D3.
3. Okno nie ukrywa brył gór i wzgórz ani brzegu od poziomu zoomu 2, a web tak (scene.ts:3373-3397). `world_batches` nie dostaje flag zoomu. Tak było przed tematem; nie zmieniałem, bo dispatch mówi o dekorze.
4. Dekor ukryty pod miastem zostaje ukryty po jego zniszczeniu, jak w webie. Bryły terenu w oknie wracają (stan sprzed tematu, zakres D1-6).
5. Kolejność na liście to ta z `session_object_batches`: rzeki przed lasem. Web dodaje las przed rzekami. Uznałem to za nieistotne dla obrazu, bo o kolejności rysowania decyduje `renderOrder` i test głębi; osobnego porównania obrazów nie robiłem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
