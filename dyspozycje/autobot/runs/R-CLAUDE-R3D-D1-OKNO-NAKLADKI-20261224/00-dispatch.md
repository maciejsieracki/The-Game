# DISPATCH R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224 (dział D1 RENDERER, poz. 40, z poz. 30 SCENA-SZLAKI)
## WYZWALACZ
Znalezisko D1-23: okno map3d nie rysuje nakładek mapy, choć MapScene ma ich grupy; zgoda orkiestratora 2026-12-24. Poz. 30 dołączona, bo szlaki nie mają jeszcze dowodu obrazowego.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75): gra/src/main.ts refreshTradeRoutesOverlay (15379-15397), refreshWorkerFieldOverlay (ok. 15419-15455), refreshRangeOverlays (15628-15646), syncOkolicaOverlay (6644-6666); gra/src/render/tradeRoutesOverlay.ts, rangeOverlay.ts, cityOkolicaOverlay.ts, workerFieldOverlay.ts.
Port: rust-port/renderer/src/view/overlays.rs i view/frame.rs budują grupy (trade_routes_group, culture_range_group, religion_range_group, OkolicaInputs, worker_field_overlay). gpu/territory.rs (overlay_group_batches) i gpu/label_sprites.rs już zamieniają takie grupy na partie, ale używa ich tylko test web_compare. Okno składa listę w src-tauri/src/gpu3d/scene.rs (object_batches_with_units, label_batches) i tych grup nie bierze.
Producent sesji (rust-port/engine/src/domain/render_frame.rs, ok. 1113) podaje stan przełączników i panelu miasta na sztywno: sprawdź, które z pięciu nakładek sesja dostarcza dziś naprawdę.
## NAJPIERW
Stan PRZED, nakładka po nakładce: warunek w webie (plik:linia), co jest w DTO sesji, co ma MapScene, co rysuje okno; geometria, materiał, krycie, renderOrder i zachowanie przy zoomie, mgle i otwartym panelu miasta.
## GOAL
Okno map3d rysuje szlaki handlowe, zasięg kultury i religii, okolicę miasta z plonami i pola robotników z tych samych danych i w tej samej kolejności co web.
## KRYTERIA KOŃCA
1. Wspólny eksport w renderer/src/gpu zamienia nakładki MapScene na partie i sprite'y; używa go okno. Test web_compare korzysta z tych samych funkcji zamiany, bez drugiej ścieżki rysowania.
2. Lista okna zawiera każdą z pięciu nakładek, gdy jest w klatce, i żadnej, gdy jej nie ma; kolejność względem granic, jednostek, miast i etykiet jak w webie. Testy na prawdziwej ścieżce okna (scene.rs) czerwienieją po odpięciu każdej nakładki z osobna.
3. Okno odświeża nakładki po zmianie stanu gry, a przy samym ruchu kamery i najechaniu nie buduje ich od nowa; pomiar czasu listy na mapie 168x120 przed i po w raporcie.
4. Scena web_compare trade_routes (szlak lądowy i morski) z ROI na każdy szlak, kontrolą checkDrawOrder i negatywem brakującego szlaku; PASS w medium i high przy niezmienionych progach, wpis na liście high CI i w README.
5. Dotychczasowe klatki web_compare identyczne bajtowo w medium i high.
6. Raport wymienia, czego brakuje w danych sesji lub w sterowaniu (przełączniki, otwarty panel miasta, plony okolicy), z plik:linia i działem, który to ma. Tego nie zmieniaj.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Grupa w MapScene ani zielony test adaptera nie są dowodem rysowania w oknie: dowodem jest lista partii okna i klatka offscreen z tej listy. Jeśli sesja danej nakładki nie dostarcza, napisz to wprost i pokaż rysowanie na klatce z DTO; nie pisz wtedy, że gracz ją zobaczy.
## ALLOWLISTA
rust-port/renderer/src/gpu/**, src/view/overlays.rs, src/view/frame.rs (dostęp do grup), src/models/misc/**, rust-port/renderer/tests/**, rust-port/renderer/tools/web_compare/**, src-tauri/src/gpu3d/scene.rs i mod.rs (podpięcie i testy), src-tauri/src/gpu3d/runtime.rs (tylko jeśli sprite'y tego wymagają), .github/workflows/rust-renderer.yml (lista high, liczby i komentarze web_compare), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224/.
Równolegle trwają: D1-3+6 (view/decor_hide.rs, view/frame.rs, terrain, decor, src-tauri scene.rs), D1-28+31 (gpu/**, map_units, sceny web_compare) i integracja D1-9 (flagi cienia, gpu_web_compare.rs). Nowy kod umieszczaj w osobnych plikach lub funkcjach, w plikach wspólnych tylko krótkie wywołania; nowe wpisy na KOŃCU list, istniejących nie przestawiaj.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-okno-nakladki, baza 7f1d495c7cf1ffca11d31e600a5685689e4805c7 (wip z D1-7). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu, clippy -D warnings (oba), fmt --check; run.sh all medium i all high (rc=0, 44 sceny); negatywy; check-reference.sh; src-tauri --features gpu3d --lib: test i clippy; actionlint; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/, engine, view-model i client; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Decyzja produktowa, zmiana progu lub DTO = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-nakl, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.
