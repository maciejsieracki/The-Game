# DISPATCH R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223 (dział D1 RENDERER, poz. 23)
## WYZWALACZ
Odblokowana zależność: D1-22 ULEPSZENIA-SESJA-OKNO (FC PASS-WITH-NOTES); przydział i kolejność orkiestratora z 2026-12-23.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Okno (src-tauri/src/gpu3d/scene.rs → RenderClient → view/frame.rs MapScene) po D1-22 rysuje ulepszenia, złoża i wioski, ale nie lasy, dżungle, wydmy, oazy ani cuda. Ścieżka SessionObjects (session_map/objects.rs, gpu/session_map.rs) rysuje je przez forest_batches, desert_batches i wonder_batches; to wzorzec do ponownego użycia, nie do skopiowania. MapScene ma już WonderRenderer i zbiór ukrytych heksów miast i cudów. Wzór przyrostowej warstwy i bufora partii: improvements/sync/incremental.rs i gpu/object_cache.rs z D1-22.
## NAJPIERW
Stan PRZED: test pokazujący, że sesja z lasem, dżunglą, pustynią (wydmy, oazy) i cudem nie daje partii w oknie. Web w pinie 07d2fbd72f758705f8e1d59cc4968027ffbafe75: kolejność, mgła, zoom LOD, hideDecorAtHex dla lasów i dekoru pustyni pod miastami i cudami, odświeżanie po zmianie nakładki.
## GOAL
Okno map3d rysuje lasy, dżungle, wydmy, oazy i cuda z DTO sesji jak web.
## KRYTERIA KOŃCA
1. Test okna: sesja z lasem, dżunglą, wydmami lub oazą i cudem daje ich partie w object_batches_with_units; test czerwienieje po usunięciu każdego podpięcia z osobna.
2. Mgła, zoom LOD (dekor ukrywany od tego samego poziomu co w webie, cuda nie), kolejność rysowania i ukrywanie dekoru pod miastami i cudami zgodne z webem, pokryte testem. Zakres indeksów jednostek pozostaje poprawny.
3. Zmiana nakładki (wycinka lasu) i zbudowanie cudu widoczne po odświeżeniu stanu, jak w webie (test).
4. Bez przebudowy co klatkę przy braku zmian (test) i pomiar kosztu na mapie 168x120: pierwsza synchronizacja, klatka bez zmian, zmiana jednego heksa, złożenie listy.
5. Klatki Rust web_compare PRZED i PO identyczne bajtowo; testy D2 i D1-22 w gpu3d bez regresji.
6. Raport wymienia elementy mapy, które web rysuje, a okno nadal nie (z powodem).
## UWAGA O TEŚCIE E2E
Test new_game_move_end_turn_frames (gpu3d) sprawdza model miasta zajmujący ok. 7 px. Jeśli zrobi się czerwony, najpierw ustal przyczynę (na przykład miasto zasłonięte dekorem, którego web tam nie rysuje) i pokaż dowód; nie zmieniaj progu bez niego.
## POZA ZAKRESEM
Reguła ukrywania brył pod ulepszeniami (D3-HIDE-DECOR-ULEPSZENIA), nowe etykiety i chowanie małych części modeli (D1-11 i następne), koszt kopii listy partii (D1-26).
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test ścieżki SessionObjects ani web_compare nie dowodzi niczego o oknie. Dowód musi przejść przez SessionScene / object_batches_with_units.
## ALLOWLISTA
rust-port/renderer/src/** z wyjątkiem src/gpu/label_sprites.rs, src/gpu/part_lod.rs i src/map_units/** (równoległe tematy), rust-port/renderer/tests/** z wyjątkiem gpu_web_compare.rs, src-tauri/src/gpu3d/scene.rs (zgoda orkiestratora na ścieżkę okna; w innych plikach gpu3d tylko testy tego tematu), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223/.
Bez zmian: web_compare, .github, gra/, engine, render_payload.rs.
## IZOLACJA
Jeden worktree tematu, baza 251fc25487c4e7ac9ef9c0d5de6b80831484e2d9 (wip f27c77fe6 scalony z D1-22). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Renderer: cargo test bez cech i z gpu, clippy -D warnings (oba), fmt --check; run.sh all medium i high. Okno: w src-tauri cargo test --features gpu3d --lib bez filtra nazwy, clippy z gpu3d (na bazie czerwony jest tylko incompatible_msrv w engine/src/bridge.rs), fmt --check. git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Decyzja produktowa = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają dwa inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-okno-dekor, nie zmieniaj cudzych katalogów ani procesów; pomiary czasu powtarzaj i podawaj medianę. Duże katalogi (target, node_modules, klatki) usuń po użyciu.

## RUNDA 2 (kontrolna po scaleniu z wip 2bd7c4077), dopisana 2026-12-23
Wyzwalacz: na wip weszło D3-1 (R-CLAUDE-R3D-D3-HIDE-DECOR-ULEPSZENIA-20261223), które wyznacza heksy bez dekoru w src/view/decor_hide.rs (solid_hidden_hexes: miasta, cuda, ulepszenia). Decyzja orkiestratora: ten sam zbiór ma zasilać DecorSync. Scalenie 3daf28e75a894625d241a3a4b388f299f0248b0d: konflikt w src/view/frame.rs rozwiązany przez zachowanie obu stron, a sync_decor dostaje f.decor_hidden zamiast własnego zbioru miast i cudów. Baza rundy: 3daf28e75a894625d241a3a4b388f299f0248b0d.
Kryteria rundy 2 (kryteria rundy 1 obowiązują nadal):
R2-1. W klatce MapScene las, dżungla, wydmy i oazy znikają na każdym heksie z decor_hidden, także pod farmą i bydłem na lesie oraz tarasami; test przez MapScene::apply (nie przez samo DecorSync), czerwieniejący po powrocie do zbioru miast i cudów.
R2-2. Jest jedno źródło zbioru ukrytych heksów; nie ma drugiego wyliczenia w frame.rs ani w decor/. Komentarze w frame.rs i sync.rs zgodne ze stanem.
R2-3. Zachowanie po usunięciu ulepszenia w trakcie sesji i po wczytaniu opisane i przypięte testem. Web ukrywa na stałe do przebudowy sceny; ujednolicenie brył i lasu to osobna poz. 3 (HIDE-DECOR-ZRODLO): opisz różnicę, nie zmieniaj decor_hide.rs.
R2-4. Zmierz komplet bramek na stanie po scaleniu: cargo test (bez cech, gpu z --test-threads=1), clippy i fmt obu crate'ów, src-tauri --features gpu3d --lib, run.sh all w medium (38 scen) rc=0. W high: lista scen z rust-renderer.yml rc=0.
Allowlista rundy 2: jak w rundzie 1 oraz rust-port/renderer/src/view/frame.rs, src/decor/placement/sync.rs i testy. Jeśli kod po scaleniu już spełnia kryteria, dodaj tylko brakujący test i pomiary.
