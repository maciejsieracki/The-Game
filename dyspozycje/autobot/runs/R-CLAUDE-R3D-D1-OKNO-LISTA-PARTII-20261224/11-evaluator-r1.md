# EVALUATOR, runda 1: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224
GOAL: Okno map3d składa listę rysowania bez kopiowania danych partii, które się nie zmieniły, a obraz pozostaje taki sam.

Wynik: kod robi to, co miał. Obraz jest identyczny bajtowo, a czasy i alokacje potwierdziłem własnym pomiarem. Test kryterium 1 ma jednak lukę. Po przywróceniu kopii cudów, modeli oblężenia i ikon buntu, a także po wyłączeniu ponownego użycia obiektów nakładek, wszystkie uruchomione testy zostają zielone. To powinna naprawić Obrona.

## ZMIANY/COMMIT

Oceniany commit: cacded38f0be435cf904f16d17b361b465b8acb0, baza b1e9b762c. Sam nie zmieniałem kodu i nie commitowałem.

- Cały diff przeczytany: 24 pliki, wszystkie w allowliście. Brak zmian w `gra/`, engine, view-model i client. `git diff --check` czysty.
- Pola `MeshBatch` bez zmian. Typ zmieniło `rgba` w `BatchTexture` i `CanvasTexture`, co raport Operatora opisuje.
- Klucze pamięci podręcznych sprawdziłem w kodzie: `terrain_revision`, `same_fog_state`, `PlateKey`, kamera billboardów i zmiana sesji. Nie znalazłem przypadku, w którym lista zostaje nieaktualna.

## Kryteria

| Nr | Ocena | Dowód własny |
|---|---|---|
| 1 | kod spełnia, test częściowo | Kod: na drodze od pamięci podręcznych do rysowania nie znalazłem kopii niezmienionej partii. Test: mutacje niżej. |
| 2 | spełnione | Pomiar niżej. |
| 3 | spełnione | Testy listy i liczników GPU zielone. Klatka ruchu nie ma sprawdzenia przesłań (ustalenie 4). |
| 4 | spełnione | 52 sceny medium i 52 high: 312 z 312 plików (`rust.png`, `scene.json`, `map.json`) identyczne bajtowo z bazą. |
| 5 | spełnione | Renderer, src-tauri i client się kompilują. `engine_inputs` nie wymagał zmian. |

### Mutacje

Na kopii kodu, każda osobno. Uruchamiałem testy okna `window_list_shares`, `window_billboards`, `window_gpu_cache`, `wonder`, `siege`, `revolt` oraz w rendererze `--lib`, `view_frame_decor` i `gpu_shadow_flags`. Kod bez mutacji jest zielony. Dla mutacji „rzeki” zestaw testów okna był szerszy.

| Mutacja | Wynik |
|---|---|
| rzeki eksportowane od nowa | czerwony |
| miasta eksportowane od nowa | czerwony |
| cuda eksportowane od nowa przy zmianie stanu cudów | **zielony** |
| kopia partii cudów przy każdym składaniu listy (jak w bazie) | **zielony** |
| kopia modeli oblężenia w każdej klatce (jak w bazie) | **zielony** |
| billboard buntu robiony od nowa w każdej klatce | **zielony** |
| nakładki i granice: zmiana jednego obiektu robi od nowa całą grupę | **zielony** |

Siedmiu mutacji Operatora nie powtarzałem. Mam tylko jego zapis, w którym wszystkie są czerwone.

### Pomiar

Release, 6 serii na przemian PRZED i PO, po 15 powtórzeń. W tabeli mediana z median serii, w nawiasie zakres.

| Scenariusz | PRZED ms | PO ms | Alokacje PRZED → PO |
|---|---|---|---|
| lista: zmiana ulepszenia | 105,9 (92,7-127,6) | 31,4 (28,8-35,1) | 315,8 → 1,8 MB |
| lista: mgła jednego heksa | 105,5 (96,4-129,0) | 42,8 (39,3-48,2) | 315,8 → 3,6 MB |
| lista: najechanie | 85,8 (74,4-106,1) | 3,1 (2,8-3,4) | 218,6 → 0,7 MB |
| lista: poziom zoomu | 74,0 (64,5-90,0) | 2,6 (2,3-2,8) | 220,4 → 0,6 MB |
| lista: klatka ruchu | 47,4 (42,8-64,4) | 2,8 (2,5-3,1) | 132,4 → 1,3 MB |
| klatka z 400 ikonami, kamera stoi | 2,18 (2,06-2,56) | 0,15 (0,12-0,16) | 7,6 → 0,02 MB |
| klatka z 400 ikonami, kamera w ruchu | 1,72 (1,61-2,25) | 0,56 (0,47-0,65) | 7,6 → 0,27 MB |
| `apply`: zmiana ulepszenia | 27,0 (23,5-38,4) | 25,6 (22,4-29,7) | 12,4 → 10,2 MB |
| `apply`: najechanie | 25,9 (21,1-38,0) | 22,3 (19,6-26,6) | 8,4 → 6,3 MB |
| `apply`: mgła | 27,5 (23,4-39,6) | 25,5 (21,1-29,8) | 9,9 → 9,9 MB |

Żywa pamięć po złożeniu listy: 284 MB przed, 207 MB po. Alokacje i pamięć zgadzają się z raportem Operatora, a czasy pokazują ten sam spadek. Dla `apply` zakresy się nakładają, więc potwierdzam tylko brak spowolnienia.

## Ustalenia

1. `src-tauri/src/gpu3d/runtime.rs:2444` (`window_list_shares_every_batch_that_did_not_change`): w mapie testowej nie ma cudów, a lista wymaganych części nie zawiera `wonder:`. Kopia w `scene.rs:1144-1149` i eksport od nowa w `object_cache.rs:178` (`WonderBatchCache::batches`) przechodzą. Poprawka: dodać do `DenseFrames` co najmniej dwa cuda i część `wonder:`. Sprawdzić tożsamość `Arc` po równej klatce, a po zmianie jednego cudu to, że drugi zostaje tą samą partią.
2. `src-tauri/src/gpu3d/runtime.rs:2536` (`window_billboards_share_batches_and_textures`): wymagane są tylko `badge:`, `worker:` i `route-turn#`. Kopia w `siege_cache.rs:88` (`out.extend_from_slice(&e.statics)`) i billboard buntu robiony od nowa (`scene.rs:700`, `city_alert_batches`) przechodzą. Poprawka: dodać do klatki miasto z buntem i oblężenie oraz części `revolt:` i `siege:`. Przy stojącej kamerze sprawdzić tożsamość wszystkich partii, przy ruchomej tożsamość modeli oblężenia i tekstur glifów.
3. `rust-port/renderer/src/gpu/list_cache.rs:199`, `OverlayGroupCache::batches` (`let same = ...`): żaden test nie sprawdza zmiany jednego obiektu w grupie nakładek. Poprawka: w teście okna usunąć lub zmienić jeden szlak albo granicę jednego państwa i sprawdzić, że partie pozostałych obiektów są te same. Szlaki mają etykiety numerowane po kolei, więc należy zmienić ostatni szlak.
4. `src-tauri/src/gpu3d/runtime.rs:2566`, opis testu `window_gpu_cache_uploads_only_changed_batches`: zapowiada „a glide frame uploads the moved token”, ale test nie ma klatki ruchu. Poprawka: dodać klatkę ruchu ze sprawdzeniem, że liczba przesłań nie przekracza liczby nowych partii.

Po poprawkach mutacje z tabeli oznaczone jako zielone powinny dać czerwony test.

## TESTY

Własny świeży worktree na ocenianym commicie.

| Bramka | Wynik |
|---|---|
| renderer: fmt, clippy bez cech i z gpu | rc=0 |
| renderer: test z gpu, `--test-threads=1` | 984 zielone, 0 czerwonych, 3 ignorowane |
| renderer: test bez cech | 844 zielone, 0 czerwonych, 2 ignorowane |
| src-tauri gpu3d: fmt, clippy `--all-targets` | rc=0 |
| src-tauri gpu3d: test --lib | 264 zielone, 0 czerwonych, 8 ignorowanych |
| client: test | 293 zielone, 0 czerwonych |
| cargo +1.88 check: renderer (gpu), src-tauri (gpu3d) | rc=0 |
| run.sh all medium, all high | rc=0, rc=0 |
| bramki-przed-push: --plan i szybkie | zielone |

Nie uruchamiałem bramek „tylko CI” (Windows, tauri-gpu3d) ani natywnej aplikacji.

## UWAGI (bez wymogu poprawki)

- Po zmianie stanu lista na gęstej mapie nadal kosztuje 31-43 ms. Alokacje to 2-4 MB, więc nie jest to kopiowanie. Przyczyny nie profilowałem, Operator też nie.
- Pełny `test --lib` w src-tauri trwał u mnie 666 s na obciążonej maszynie. Nowe sceny warto dodać do istniejącej mapy testowej zamiast budować kolejną.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1-4), potem Evaluator, runda 2
DEPLOY/PUSH: NIE WYKONANO
