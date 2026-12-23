# DISPATCH R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223 (dział D1 RENDERER, poz. 22, PILNE)
## WYZWALACZ
Pilny przydział orkiestratora z 2026-12-23: brak ulepszeń w oknie 3D wstrzymuje integrację D3-HIDE-DECOR-ULEPSZENIA.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST (z odczytu kodu na d945c4d22; sprawdź na bazie tematu)
- Okno: src-tauri/src/gpu3d/scene.rs → RenderClient → rust-port/renderer/src/view/frame.rs (MapScene). MapScene nie ma MapObjectsLayer, a object_batches_with_units składa tylko rzeki, granice, jednostki, miasta i obrysy.
- Druga ścieżka, session_map/objects.rs (SessionObjects), rysuje ulepszenia, złoża i wioski: MapObjectsInput::from_dto → MapObjectsLayer::sync_snapshot → gpu::map_object_batches. To wzorzec do ponownego użycia, nie do skopiowania.
- improvement_key: None w session_map/mod.rs jest tylko domyślnym heksem rzadkiego hexState i nie jest przyczyną.
## NAJPIERW
Stan PRZED: test pokazujący, że heks z farmą, złożem i wioską w DTO nie daje partii w oknie. Web w pinie 07d2fbd72f758705f8e1d59cc4968027ffbafe75: kolejność synchronizacji i rysowania, mgła, zoom LOD oraz hideDecorAtHex dla ulepszeń (main.ts, render/scene.ts).
## GOAL
Ulepszenia, złoża i wioski z DTO sesji są rysowane w oknie map3d jak w webie, a covering_improvement działa z danych sesji.
## KRYTERIA KOŃCA
1. Test okna/sceny: heks z farmą, złożem i wioską w DTO sesji daje partie modeli w object_batches_with_units; test czerwienieje po usunięciu podpięcia.
2. Mgła (odkryte przygaszone, nieznane ukryte), kolejność i zoom LOD zgodne z webem, pokryte testem. Zakres indeksów jednostek zwracany przez object_batches_with_units pozostaje poprawny.
3. covering_improvement z DTO dociera do MapScene bez utraty (test). Reguły ukrywania brył pod ulepszeniami NIE zmieniaj: to temat D3-HIDE-DECOR-ULEPSZENIA; opisz w raporcie, z czego ma skorzystać.
4. Warstwa nie jest przebudowywana co klatkę bez zmiany stanu; pomiar kosztu dla mapy 168x120.
5. Istniejące sceny web_compare bez regresji: klatki Rust PRZED i PO identyczne bajtowo.
## POZA ZAKRESEM
Lasy/dżungle, wydmy/oazy i cuda w oknie (osobna poz. 23 OKNO-DEKOR-CUDA).
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test ścieżki SessionObjects nie dowodzi niczego o oknie. Dowód musi przejść przez SessionScene / object_batches_with_units, czyli kod, którego używa okno.
## ALLOWLISTA
rust-port/renderer/src/** (z wyjątkiem rust-port/renderer/src/gpu/draw.rs, zajętego przez temat SFERA), rust-port/renderer/tests/** (z wyjątkiem gpu_web_compare.rs), src-tauri/src/gpu3d/scene.rs (zgoda orkiestratora), rust-port/client/** tylko gdy konieczne do przekazania danych do MapScene (uzasadnij), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223/.
Bez zmian: web_compare, .github, gra/, engine, render_payload.rs.
## IZOLACJA
Jeden worktree tematu, baza 15998fa0c186ecb56f5eb542b6bc06bce2c51357. Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Renderer: cargo test bez cech i z gpu, clippy -D warnings (oba), fmt --check; run.sh all medium (rc=0) i high (nie przechodzi wyłącznie znany artefakt animals). Okno: w src-tauri cargo test --features gpu3d --lib bez filtra nazwy, clippy z gpu3d, fmt --check. git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi web_compare bez zmian; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Decyzja produktowa = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają dwa inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-ulepszenia, nie zmieniaj cudzych katalogów ani procesów, pomiary czasu powtarzaj i podawaj medianę. Duże katalogi (target, node_modules, klatki) usuń po użyciu.

## DOPISEK RUNDY 2 (po przebazowaniu, 2026-12-23)
Runda 1: Final Control PASS-WITH-NOTES na 94131b7cb (baza 15998fa0c). Przebazowano na wip 4a0c6d4dc1936099598d240fccb171506a699bc1; to jest teraz baza do oceny diffu. W src-tauri/src/gpu3d/scene.rs był konflikt z pracą działu D2 (lista importów, pola SessionScene, konstruktor), rozwiązany przez zachowanie obu stron; cargo check z gpu3d i testami przechodzi.
Zadanie rundy: na nowym SHA potwierdzić, że rozwiązanie konfliktu nie zgubiło ani nie zmieniło zachowania żadnej ze stron (kod i testy D2: gliding, order, spent_hover, najechanie i trasa; kod tego tematu: map_object_cache, sync_map_object_rules w load i refresh, kolejność w refresh), oraz zmierzyć pełne bramki dispatchu od nowa. Stan bazy wymaga własnego pomiaru testów okna (cargo test --features gpu3d --lib bez filtra) dla porównania liczby testów. Istniejący na bazie błąd clippy incompatible_msrv w rust-port/engine/src/bridge.rs jest poza zakresem.
