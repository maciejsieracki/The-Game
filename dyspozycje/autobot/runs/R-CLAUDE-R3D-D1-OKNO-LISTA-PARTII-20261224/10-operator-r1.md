# OPERATOR, runda 1: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224
GOAL: Okno map3d składa listę rysowania bez kopiowania danych partii, które się nie zmieniły, a obraz pozostaje taki sam.

Wynik: przy najechaniu, zmianie zoomu i w klatce ruchu lista składa się w 2-3 ms zamiast 69-116 ms. Alokacje spadły z 132-220 MB do ok. 1 MB. Klatki web_compare są identyczne bajtowo z bazą w 52 scenach medium i 52 high.

## Stan PRZED (baza b1e9b762c)

Mapa pomiaru: 168x120, cała widoczna, 1200 ulepszeń, ponad 60 jednostek, 12 miast, 400 ikon robotników, 40 szlaków. Lista ma 8769 partii (ok. 62 MB danych), do tego 405 billboardów (6,8 MB).

| Grupa | Partie | kB |
|---|---|---|
| tabliczki jednostek | 268 | 23247 |
| ulepszenia, złoża, wioski | 2095 | 27588 |
| ikony robotników | 400 | 6649 |
| modele jednostek | 5336 | 7450 |
| teren (pryzmy, bryły, tło) | 13 | 1634 |
| miasta i obrysy | 766 | 893 |
| rzeki, las, dżungla | 124 | 866 |
| chmury, granice, nakładki, zasięg, trasa, zaznaczenie | 167 | 532 |
| plakietki miast, numer tury | 5 | 166 |

Miejsca kopiowania w bazie:

| Plik:linia | Co i kiedy |
|---|---|
| scene.rs:1107, 1133, 1136-1139, 1188 | Rzeki, granice, jednostki z tabliczkami, miasta z obrysami i teren eksportowane od nowa z modeli. Zmiana stanu, najechanie, zoom. |
| scene.rs:617, 1113, 1114, 1118, 1124 | Nakładki, las, pustynia, ulepszenia i cuda kopiowane z pamięci podręcznych do listy obiektów. Te same zdarzenia. |
| scene.rs:1189, 1192 | Cała lista obiektów i chmury kopiowane drugi raz, do WorldDrawList. Te same zdarzenia. |
| runtime.rs:350 (splice_objects) | Część jednostek eksportowana i kopiowana w każdej klatce ruchu, także jednostki, które stoją. |
| object_cache.rs | Zmiana jednego ulepszenia eksportowała od nowa wszystkie grupy. |
| sprites.rs:266, 294 | Tekstura każdej plakietki i ikony kopiowana w każdej klatce. |
| sprites.rs:171, scene.rs:677, 721 | Glif buntu i numer tury na trasie malowane w każdej klatce. |
| siege_cache.rs:87-88 | Modele oblężenia kopiowane, a ich glify malowane w każdej klatce. |

Najwięcej kosztuje składanie listy. Kopie ikon to ok. 2 ms na klatkę.

## ZMIANY/COMMIT

Commit cacded38f0be435cf904f16d17b361b465b8acb0 na claude-wip/d1-okno-lista (bez push).

- Lista trzyma `SharedBatch = Arc<MeshBatch>`. **Pola MeshBatch są bez zmian.** Funkcje rysujące przyjmują listy `MeshBatch` i `SharedBatch`.
- Nowy moduł `gpu/list_cache.rs`: teren (warstwa), rzeki (wstęga), granice (obiekt), jednostki i tabliczki (żeton), miasta (model), billboardy (sprite i kamera). Porównywane jest źródło, nie gotowa partia, więc niezmieniona partia nie jest ani kopiowana, ani eksportowana.
- Pamięci ulepszeń, dekoru, cudów, nakładek i oblężenia działają tak samo dla każdej grupy.
- `BatchTexture.rgba` i `CanvasTexture.rgba` to teraz `Arc<Vec<u8>>`. Glify i numery tur maluje się raz.
- `view/frame.rs`: licznik `terrain_revision` (mgła, klucze rzek, ukryty dekor). Mgła bez zmian nie jest już klonowana do `last_fog`.
- Teren i jego mgła wojny mają jeden opis warstwy (`TerrainLayer`), wspólny dla zwykłego eksportu i pamięci podręcznej.
- `scene/geometry.rs`: dwa węzły ze wspólną geometrią są równe bez czytania buforów.
- `test_draw_is_fresh` porównuje teraz listę okna ze zwykłymi eksportami. Bez tej zmiany porównywałby pamięć podręczną z nią samą.

## Pomiar PRZED i PO

Release, 10 serii na przemian (PRZED, PO, PRZED...), w każdej 15 powtórzeń. W tabeli mediana z median serii, w nawiasie najmniejsza i największa mediana serii. Maszyna była obciążona (load 10-20).

| Scenariusz | PRZED ms | PO ms | Alokacje PRZED | Alokacje PO |
|---|---|---|---|---|
| lista: zmiana ulepszenia | 142,0 (103,6-188,2) | 37,8 (28,0-47,6) | 315,8 MB | 1,8 MB |
| lista: mgła jednego heksa | 154,5 (101,3-187,4) | 51,1 (38,2-65,2) | 315,8 MB | 3,6 MB |
| lista: najechanie | 115,7 (85,5-159,7) | 2,7 (2,6-3,5) | 218,6 MB | 0,7 MB |
| lista: poziom zoomu | 99,2 (67,7-133,3) | 2,3 (2,2-2,9) | 220,4 MB | 0,6 MB |
| lista: klatka ruchu | 69,3 (46,8-99,4) | 2,5 (2,2-3,2) | 132,4 MB | 1,3 MB |
| klatka z 400 ikonami, kamera stoi | 2,30 (1,90-5,98) | 0,12 (0,11-0,17) | 7,6 MB | 0,02 MB |
| klatka z 400 ikonami, kamera w ruchu | 1,80 (1,39-2,31) | 0,47 (0,44-0,72) | 7,6 MB | 0,27 MB |
| MapScene::apply: zmiana ulepszenia | 36,9 (25,4-57,6) | 30,1 (19,8-39,3) | 12,3 MB | 10,2 MB |
| MapScene::apply: najechanie | 33,9 (23,8-55,2) | 27,8 (18,9-31,2) | 8,4 MB | 6,3 MB |
| MapScene::apply: mgła | 38,5 (24,7-60,7) | 32,0 (21,4-37,4) | 9,9 MB | 9,9 MB |

- Żywa pamięć po złożeniu listy: 284,0 MB przed, 207,3 MB po.
- Dla `apply` zakresy serii się nakładają, więc nie zgłaszam przyspieszenia, tylko brak spowolnienia.
- Pomiar obejmuje CPU składania listy i `apply`. Nie obejmuje pracy silnika przy tworzeniu klatki ani rysowania na GPU. Klatki powstają z DTO, bo silnik nie wysyła jeszcze ikon robotników.
- Powtórzenie: test `window_list_cost_168x120` i skrypt `pomiar/przygotuj.py` (wstawia pomiar do kopii bazy i liczy alokacje).

## Kryteria

1. **Spełnione.** `window_list_shares_every_batch_that_did_not_change` sprawdza wskaźniki `Arc` po równej klatce, najechaniu, 5 zmianach zoomu, zmianie ulepszenia, mgle i klatce ruchu. `window_billboards_share_batches_and_textures` sprawdza billboardy. `window_caches_keep_every_unchanged_batch` (renderer) obejmuje też warstwy brzegu, których na mapie 168x120 nie ma. Siedem mutacji dało czerwony test okna:
   - kopia w liście świata, kopia ulepszeń, kopia tekstury;
   - eksport modeli, terenu i billboardów od nowa mimo braku zmian;
   - nieaktualna tabliczka po ruchu jednostki.
2. **Spełnione**, patrz tabela.
3. **Spełnione.** Te same testy porównują całą listę ze zwykłymi eksportami. `window_gpu_cache_uploads_only_changed_batches`: równa klatka to 0 przesłań i brak nowej mapy cieni; po najechaniu przesyłane są tylko nowe partie, a mapa cieni zostaje.
4. **Spełnione.** 52 sceny medium i 52 high: `rust.png`, `scene.json` i `map.json` identyczne bajtowo z bazą.
5. **Spełnione.** Renderer, testy, src-tauri i client się kompilują. `engine_inputs` nie wymagał zmian.

## Co muszą zmienić gałęzie równoległe

- `BatchTexture { rgba: wektor }` i `CanvasTexture { rgba: wektor }` wymagają `.into()`.
- Metody okna (`object_batches`, `label_batches`, `world_batches` itd.) oraz pamięci podręczne partii (`MapObjectBatchCache`, `DecorBatchCache`, `WonderBatchCache`, `MapOverlayCache`, `SiegeBatchCache`) zwracają `SharedBatch`. Pola czyta się tak samo. Zmiana partii wymaga nowej partii, nie edycji w miejscu.
- Pusta lista `&[]` w wywołaniu funkcji rysującej potrzebuje typu: `&[] as &[MeshBatch]`.
- Nowa grupa w liście okna musi trafić do pamięci podręcznej oraz do testowego `exported_batches` w scene.rs.
- Próbne scalenie (`git merge-tree`) z wip i lokalnymi gałęziami claude-wip: żaden konflikt nie dotyczy plików tego tematu. Kompilacji po scaleniu nie sprawdzałem.

## TESTY

| Bramka | Wynik |
|---|---|
| renderer: fmt, clippy bez cech i z gpu | rc=0 |
| renderer: test z gpu, `--test-threads=1` | 984 zielone, 0 czerwonych, 3 ignorowane |
| renderer: test bez cech | 844 zielone, 0 czerwonych, 2 ignorowane |
| src-tauri: fmt, clippy z gpu3d i bez | rc=0 |
| src-tauri: test --lib z gpu3d | 264 zielone, 0 czerwonych, 8 ignorowanych (pomiary i testy na żądanie) |
| client: test | 293 zielone |
| cargo +1.88 check: renderer i src-tauri | rc=0 |
| run.sh all medium, all high | rc=0, rc=0 |
| bramki-przed-push: --plan i szybkie, git diff --check | zielone |

Pełny przebieg testów i clippy wykonano na końcowym kodzie. Bramki „tylko CI” (Windows, tauri-gpu3d w CI) nie były uruchamiane.

## UWAGI

1. Najmniejszą jednostką jest obiekt web: żeton, model miasta, grupa ulepszenia, zestaw dysków zasięgu. Gdy obiekt się zmieni, wszystkie jego części powstają od nowa, także te o tej samej geometrii (np. jednostka w ruchu).
2. Po zmianie stanu zostaje 38-51 ms na gęstej mapie. Kopii tam nie ma. Pozostały czas przypisuję głównie porównaniu 1200 grup ulepszeń, a przy mgle także terenu i rzek; nie profilowałem tego osobno.
3. `mesh_key` i `shadow_scene_key` nadal czytają treść wszystkich partii w każdej klatce. To nie jest kopiowanie i nie było w zakresie. Partie mają teraz tożsamość między klatkami, więc klucz można zapamiętać. Proponuję osobny temat (np. przy D1-50).
4. Trzy nowe testy okna działają na mapie 168x120; test udostępniania partii trwa w debug 35-55 s.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
