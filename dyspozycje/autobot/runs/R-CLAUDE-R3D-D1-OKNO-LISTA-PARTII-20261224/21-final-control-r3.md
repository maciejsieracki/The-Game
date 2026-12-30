# FINAL CONTROL, runda 3/5

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224
GOAL: Okno map3d składa listę rysowania bez kopiowania danych partii, które się nie zmieniły, a obraz pozostaje taki sam. Runda 3: chowanie plakietek i tryb budowy z D2-35+56 zachowują się jak na wip.

## ZMIANY/COMMIT
- Oceniony stan: cd9a8dc0c6a6a136208c86f0a5601a3ac4629489. Final Control nie zmieniał kodu i nie commitował.
- merge-base z wip e5fad4d3f = e5fad4d3f6e205032996e70aab5912ffb47dec35. Scalenie 272be17d4 ma rodziców 2c0ff2329 i e5fad4d3f, zgodnie z dopiskiem rundy 3.
- Zakres rundy 3 (3bdb6aa31..HEAD): `list_cache.rs`, `map_ui_tests.rs`, `scene.rs`. Wszystkie są na allowliście.
- Zakres tematu względem wip: 26 plików kodu w `rust-port/renderer/src`, `rust-port/renderer/tests` i `src-tauri/src/gpu3d` oraz katalog raportów. Wszystkie są na allowliście. Bez zmian w gra/, engine i client.
- `map_ui_tests.rs`: w testach D2-35+56 zmienił się tylko typ partii (`MeshBatch` na `SharedBatch`). Doszedł nowy test tematu, żadna asercja nie zniknęła.

## ZARZUTY
Brak zarzutów i brak odpowiedzi, więc nie ma pozycji do orzeczenia NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## KRYTERIA KOŃCA
Bramki i mutacje: świeże worktree z cd9a8dc0c. „Lib gpu3d” = `cargo test --locked --features gpu3d --lib` w src-tauri. Opis mutacji i tabela czasów są niżej.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 (runda 1): niezmieniona partia nie jest kopiowana | Lib gpu3d: `window_list_shares_every_batch_that_did_not_change` i `window_billboards_share_batches_and_textures` zielone (`Arc::ptr_eq`). Mutacje M11, M12, M13 czerwone | spełnione |
| K2: spadek czasu, żaden scenariusz wolniejszy, pamięć nie rośnie | `window_list_cost` w release, 5 naprzemiennych serii PRZED / runda 1 / PO: wszystkie 10 scenariuszy szybsze od PRZED (mediany). Żywa pamięć 283,9 MB, po zmianie 207,2 MB | spełnione |
| K3: lista równa liście sprzed zmiany, GPU nie przesyła niezmienionych partii | Lista równa zwykłym eksportom w testach okna. `window_gpu_cache_uploads_only_changed_batches` zielony: przy równej klatce 0 przesłań i mapa cieni nierysowana ponownie | spełnione |
| K4: klatki identyczne bajtowo z bazą, medium i high | `cmp` rust.png HEAD i wip e5fad4d3f: medium 57/57, high 57/57 (bazą jest wip, zgodnie z R3-5) | spełnione |
| K5: zmiana typu mechaniczna i kompletna | Renderer (z gpu i bez), src-tauri (z gpu3d i bez), client i engine_inputs się kompilują. Opis dla gałęzi równoległych jest w uwadze 4 | spełnione |
| R2-1: kompilacja i testy bez osłabienia | src-tauri gpu3d 369 zielonych, 0 czerwonych, 12 pominiętych (ignored); bez gpu3d 85/0. Renderer bez cech 853/0 (2 pominięte), z gpu 996/0 (3 pominięte). Client 293/0. engine_inputs: rc 0, crate nie ma testów. Diff testów: usunięte asercje wróciły w tej samej treści z nowym typem | spełnione |
| R2-2: puls oblężenia tworzy tylko pierścień i miecze | Test zielony: na nowo powstają 2 pierścienie i 2 miecze, bez oblężenia 0 partii. Mutacje M1 i M2 czerwone | spełnione |
| R2-3: duch i warstwa kopalni to te same partie | `mine_mode_replaces_the_discs_with_the_layer` zielony (warstwa i duch). Mutacja M3 czerwona | spełnione |
| R2-4: kolory właścicieli, tylko dotknięte jednostki, bez starych kolorów | `window_owner_changes_make_only_the_batches_of_their_units` i `window_unit_ring_follows_a_change_of_relation` zielone. Mutacje M4 do M7 czerwone. Klucz żetonu to całe drzewo modelu (kolor, relacja, przyciemnienie), klucz tabliczki to macierz, właściciel z medalionem i wartości paska | spełnione |
| R2-5: oświetlone tabliczki przechodzą bez zmian | Ten sam test sprawdza `EmissiveMap` i niepuste normalne tabliczek oraz równość listy z eksportami | spełnione |
| R2-6: run.sh all rc 0, klatki jak na 16b19a200 | run.sh: patrz R3-5. Klatek 16b19a200 nie renderowano osobno, bo R3-5 wskazuje nową bazę wip e5fad4d3f. 16b19a200 jest przodkiem wip, a `git diff 16b19a200 e5fad4d3f -- rust-port/renderer` zawiera tylko `high-exceptions.txt` | spełnione, porównanie z 16b19a200 pośrednie |
| R2-7: nie wolniej niż w rundzie 1 poza szumem | PO wobec 3ba124eae: 8 z 10 median nie większych. Klatka ruchu 2,286 wobec 2,129 ms, ikony przy ruchu kamery 0,406 wobec 0,404 ms; zakresy serii się nakładają, alokacje bez wzrostu | spełnione |
| R3-1: wszystko się kompiluje, testy zielone | Jak R2-1. Dodatkowo clippy 1.100.1 `-D warnings` (src-tauri, renderer z gpu i bez), fmt i `cargo +1.88 check` obu crate'ów: rc 0 | spełnione |
| R3-2: panel miasta i tryb budowy nie kopiują partii | `the_panel_and_the_build_mode_copy_no_batch` zielony: panel nie tworzy partii, a po zamknięciu wracają te same. Mutacje M8, M9, M10 czerwone | spełnione |
| R3-3: lista z panelem i bez równa eksportom z tym samym filtrem | Ten sam test porównuje całą listę dla paneli dwóch miast, bez panelu i w czterech trybach budowy. Mutacje M14 (bunt schowanego miasta) i M15 (stara plakietka) czerwone | spełnione |
| R3-4: R2-1 do R2-7 nadal spełnione | Wiersze wyżej; R2-2, R2-3 i R2-4 zmierzone mutacją na HEAD | spełnione |
| R3-5: run.sh all medium i high rc 0, klatki jak wip, rząd wielkości czasu | medium rc 0, 57 PASS. high: pierwszy przebieg rc 1 (uwaga 1), drugi pełny przebieg rc 0, 57 PASS. Klatki identyczne 57/57 i 57/57. Składanie listy: najechanie 66,4 na 2,4 ms, zoom 58,2 na 1,9 ms, klatka ruchu 37,5 na 2,3 ms | spełnione |

Kryteria niezmierzone: brak. Jedyny pomiar pośredni to porównanie z 16b19a200 w R2-6.

### Mutacje na HEAD (własne, osobny worktree)
Zestaw bez mutacji: 26 zielonych. Wszystkie 15 mutacji dało czerwony test.

| Nr | Mutacja | Czerwone testy |
|---|---|---|
| M1 | kopia modeli obozu w `SiegeBatchCache` | `window_billboards_share...` |
| M2 | puls kopiuje cały znacznik | `window_billboards_share...` |
| M3 | kopia warstwy kopalni i ducha | `mine_mode_replaces...` |
| M4 | żeton bez porównania źródła | 11 testów |
| M5 | klucz tabliczki bez właściciela | `window_owner_changes...` |
| M6 | żetony zawsze nowe | 4 testy |
| M7 | tabliczki zawsze nowe | 4 testy |
| M8 | kopia listy przy otwartym panelu | `the_panel_and_the_build_mode...` |
| M9 | plakietki i ikony buntu usuwane z pamięci po schowaniu | `the_panel_and_the_build_mode...` |
| M10 | nakładka usuwana z pamięci po schowaniu | `the_panel_and_the_build_mode...` |
| M11 | kopia obiektów w liście świata | 3 testy |
| M12 | kopia terenu | 3 testy |
| M13 | kopia jednostek w klatce ruchu | `window_list_shares...` |
| M14 | ikona buntu schowanego miasta | 3 testy |
| M15 | nieaktualna plakietka z pamięci | `the_panel_and_the_build_mode...` |

### Czasy: mediana z 5 serii w ms
PRZED = e5fad4d3f, runda 1 = 3ba124eae, PO = cd9a8dc0c.

| Scenariusz | PRZED | Runda 1 | PO | Alokacje PRZED / PO |
|---|---|---|---|---|
| zastosowanie stanu: ulepszenie | 20,978 | 18,203 | 17,937 | 12,36 / 10,23 MB |
| lista: ulepszenie | 80,690 | 23,968 | 23,814 | 315,09 / 1,78 MB |
| zastosowanie stanu: najechanie | 19,775 | 16,824 | 14,889 | 8,43 / 6,30 MB |
| lista: najechanie | 66,372 | 2,475 | 2,376 | 217,85 / 0,71 MB |
| lista: poziom zoomu | 58,169 | 2,018 | 1,918 | 219,65 / 0,56 MB |
| zastosowanie stanu: mgła jednego heksa | 20,347 | 19,512 | 17,069 | 9,91 / 9,91 MB |
| lista: mgła jednego heksa | 82,719 | 32,487 | 31,322 | 315,09 / 3,59 MB |
| lista: klatka ruchu | 37,505 | 2,129 | 2,286 | 131,77 / 1,31 MB |
| 400 ikon, kamera stoi | 1,840 | 0,114 | 0,110 | 7,62 / 0,02 MB |
| 400 ikon, kamera w ruchu | 1,277 | 0,404 | 0,406 | 7,62 / 0,27 MB |

Maszyna była współdzielona. W wierszach „zastosowanie stanu” zakresy PRZED i PO częściowo się nakładają; w wierszach listy i ikon są rozłączne.

## TESTY
- Bramki cargo i run.sh: wyniki w tabeli kryteriów.
- `node tools/bramki-przed-push.mjs --base e5fad4d3f`: pierwszy przebieg rc 2, bo brakowało node_modules frontendu. Po `npm ci` rc 0: git-diff-check, i18n-kod-en, frontend-v2-szybkie, frontend-v2-newgame-rust-path i frontend-ci-sciezki-testy zielone.
- Nie uruchomiono: clippy dla client, frontend-v2-testy-node, bridge-contract-cjs i części tylko-CI (między innymi kompilacja na Windows). Dispatch ich nie wymaga, sprawdzi je CI.

## UWAGI (bez poprawki przed integracją)
1. Pierwszy pełny przebieg high zakończył się rc 1. Strona web sceny `owner_colors` przekroczyła 600 s oczekiwania w `render-web.mjs:71`, zanim doszło do porównania. Klatka portu z tego przebiegu była identyczna z wip. Dwie powtórki sceny i drugi pełny przebieg dały PASS. Przyczyny nie ustalono; prawdopodobnie obciążenie maszyny.
2. `BillboardCache` nie usuwa już etykiet nieużytych w klatce; czyści je dopiero ruch kamery. Przy stojącej kamerze zostają małe czworokąty i odwołania do tekstur. Jest to potrzebne do R3-2, a nieaktualna plakietka nie wraca (M15).
3. Ręczne rozwiązanie konfliktu w `scene.rs` jest poprawne: `city_alert_batches` pomija bunt schowanych miast, a `shown_batches_with_units` tylko usuwa partie z listy.
4. Gałęzie równoległe po scaleniu: listy okna mają typ `Vec<SharedBatch>` (`Arc<MeshBatch>`), `BatchTexture.rgba` i `CanvasTexture.rgba` to `Arc<Vec<u8>>` (`.into()` przy tworzeniu), a zmiana partii z listy wymaga `Arc::make_mut`. Pusta lista dla funkcji rysujących potrzebuje jawnego typu.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: integracja przez orkiestratora, potem bramki na scalonym wip i CI.
DEPLOY/PUSH: NIE WYKONANO
