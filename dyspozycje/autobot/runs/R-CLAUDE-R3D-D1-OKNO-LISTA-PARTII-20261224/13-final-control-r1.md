# FINAL CONTROL R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224
GOAL: Okno map3d składa listę rysowania bez kopiowania danych partii, które się nie zmieniły, a obraz pozostaje taki sam.
ZMIANY/COMMIT: oceniany stan 3ba124eaeafe6596b033b3826bc29675b900b524 (dispatch 7638df573, zmiana cacded38f, testy 3ba124eae). Final Control nie zmienił kodu i nie commitował.

Pomiary wykonano 24.12.2026 w świeżym worktree stanu końcowego i w worktree bazy b1e9b762c. Raportów poprzednich ról nie czytano.

## Zakres
- Merge-base z bazą: `git merge-base HEAD b1e9b762c` = b1e9b762c38a64031fd8ff3f67ce278a98494b9c.
- 25 plików w diffie, 0 poza allowlistą. Bez zmian w gra/, engine, view-model i client.
- `git diff --check b1e9b762c HEAD`: bez uwag.
- `git merge-tree` z origin/rust-port-wip/civ3-claude-20261220 (7ba1ad185): scala się bez konfliktów tekstowych. Kompilacji po scaleniu nie sprawdzano.

## Zarzuty
1. **NAPRAW: wykonane, nic do zrobienia.** Zarzut zasadny. Mapa testu ma dwa cuda, a wymagane części obejmują `wonder:piramidy@` i `wonder:stonehenge@`. Własne mutacje:
   - kopia partii cudów: czerwony, `equal frame: wonder:piramidy@45,53#1~c- copied`;
   - eksport cudów od nowa: czerwony, `wonder: wonder:piramidy@45,53#1~c- copied`.
2. **NAPRAW: wykonane, nic do zrobienia.** Zarzut zasadny. Klatka ma bunt i oblężenie z obozem; test sprawdza kamerę stojącą, ruchomą i drugie oblężenie. Własne mutacje:
   - kopia modeli oblężenia: czerwony, `siege:4#1~-- made again` (runtime.rs:2576);
   - billboard buntu od nowa: czerwony, `revolt:3/sprite#1 made again`.
3. **NAPRAW: wykonane, nic do zrobienia.** Zarzut zasadny. Zmiana końca ostatniego szlaku daje dokładnie jedną nową partię. Mutacja „cała grupa od nowa”: czerwony, `trade route: trade-route@0 copied`. Granice idą przez tę samą funkcję (`territory` wywołuje `batches`, list_cache.rs), więc osobny test nie jest potrzebny.
4. **NAPRAW: wykonane, nic do zrobienia.** Zarzut zasadny. Test GPU ma klatkę ruchu z warunkiem `uploads <= made && uploads > 0`. Mutacja „pamięć GPU nie używa partii ponownie od klatki ruchu”: czerwony, `glide: 3273 uploads for 96 new batches`.

Do decyzji człowieka: brak.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Niezmieniona partia nie jest kopiowana; test bez pomiaru czasu czerwienieje po przywróceniu kopii | `cargo test --locked --features gpu3d --lib` w src-tauri: 264 przeszły, 0 błędów, 8 pominiętych przez `ignore`. Testy `window_list_shares…` i `window_billboards…` sprawdzają `Arc::ptr_eq`. 11 z 11 mutacji czerwonych: 6 z zarzutów oraz kopia listy obiektów w `world_batches`, eksport modeli od nowa, teren od nowa, kopia tekseli, nieaktualna tabliczka | spełnione |
| 2. Pomiar PO naprzemiennie z PRZED: spadek czasu, żaden scenariusz wolniejszy, pamięć nie rośnie | Dwie binaria release, 8 naprzemiennych serii `window_list_cost_168x120`; tabela niżej. Wszystkie 10 scenariuszy ma niższą medianę. Pamięć żywa 284,0 → 207,3 MB | spełnione |
| 3. Lista równa liście sprzed zmiany, a pamięć GPU nie przesyła niezmienionych partii | Każde zdarzenie testu okna porównuje listę z eksportem bez pamięci podręcznych (`exported_batches`): równe. `window_gpu_cache…`: równa klatka 0 przesłań i mapa cieni bez rysowania; najechanie nie więcej niż nowe partie + 1 (napis trasy); ruch nie więcej niż nowe partie. Test GPU wykonany, 0 wpisów SKIPPED. `window_caches_keep_every_unchanged_batch` w rendererze: zielony | spełnione |
| 4. Klatki web_compare identyczne bajtowo z bazą, medium i high, wszystkie sceny | Klatki bazy i stanu końcowego dla 52 scen, `cmp` na rust.png, scene.json i map.json: medium 156/156, high 156/156. `run.sh all`: medium rc=0, high rc=0 | spełnione |
| 5. Zmiana typu mechaniczna i kompletna: wszystkie crate'y się kompilują | renderer: clippy bez cech i z gpu rc=0; engine_inputs: `cargo check --locked --all-targets` rc=0; src-tauri: clippy z gpu3d i bez rc=0; client: `cargo test --locked` rc=0 | spełnione |

Osobno, poza pomiarem: druga część kryterium 5 („raport opisuje, co muszą zmienić gałęzie równoległe”) dotyczy raportu Operatora, którego Final Control nie czyta. Opis wynikający z kodu jest niżej.

### Pomiar kryterium 2 (mediana ms, w nawiasie najmniejsza i największa z 8 serii)

| Scenariusz | PRZED | PO | Alokacje PRZED → PO, kB |
|---|---|---|---|
| zmiana ulepszenia, stan | 37,60 (30,11-49,26) | 30,22 (24,29-41,29) | 12349 → 10221 |
| zmiana ulepszenia, lista | 144,96 (113,44-176,87) | 39,10 (28,44-45,94) | 315818 → 1792 |
| najechanie, stan | 36,03 (28,82-48,87) | 26,35 (19,22-35,15) | 8427 → 6298 |
| najechanie, lista | 118,96 (92,10-147,49) | 2,99 (2,66-3,41) | 218577 → 709 |
| poziom zoomu, lista | 102,35 (84,49-125,66) | 2,54 (2,24-2,85) | 220375 → 566 |
| mgła jednego heksu, stan | 35,05 (32,54-51,42) | 30,69 (22,68-43,92) | 9899 → 9899 |
| mgła jednego heksu, lista | 130,66 (112,50-180,58) | 51,23 (39,18-67,43) | 315818 → 3597 |
| klatka ruchu, lista | 64,96 (57,98-84,88) | 2,83 (2,40-3,12) | 132428 → 1319 |
| 400 ikon, kamera stoi | 2,36 (2,07-2,64) | 0,13 (0,11-0,18) | 7619 → 20 |
| 400 ikon, kamera w ruchu | 2,00 (1,65-2,29) | 0,53 (0,44-0,69) | 7619 → 273 |

Maszyna była obciążona innymi tematami. Wiersze „stan” mają nakładające się zakresy, więc świadczą tylko o braku spowolnienia. Wiersze „lista” i „400 ikon” mają zakresy rozłączne.

### Co zmieniają gałęzie równoległe
- `BatchTexture::rgba` i `CanvasTexture::rgba` mają typ `Arc<Vec<u8>>`: przy tworzeniu trzeba dodać `.into()`.
- Funkcje okna (`object_batches`, `world_batches`, `label_batches`, `city_alert_batches`, `route_label_batches`) oraz pamięci podręczne zwracają `SharedBatch` (`Arc<MeshBatch>`); listę `Vec<MeshBatch>` zamienia `gpu::share`.
- Pusta lista podana do `render_batches*` wymaga jawnego typu, np. `&[] as &[SharedBatch]`.
- Pola `MeshBatch` nie zmieniły się.

TESTY:
- renderer: `fmt --check` rc=0; clippy `-D warnings` bez cech i z gpu rc=0; test z gpu 984 przeszły, 0 błędów, 3 pominięte przez `ignore`; test bez cech 844 przeszły, 0 błędów, 2 pominięte.
- src-tauri: `fmt --check` rc=0; clippy z gpu3d i bez rc=0; test --lib 264 przeszły, 0 błędów.
- client: test rc=0. `cargo +1.88 check`: renderer rc=0, src-tauri rc=0.
- `bramki-przed-push.mjs --base b1e9b762c`: `--plan` rc=0, bramki szybkie rc=0. Bramki oznaczone „tylko CI” nie były uruchamiane.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora. Po scaleniu z wip skompilować renderer, src-tauri i client, bo gałęzie równoległe mogą używać starych typów.
DEPLOY/PUSH: NIE WYKONANO

Worktree Final Control, katalog target i klatki usunięto.
