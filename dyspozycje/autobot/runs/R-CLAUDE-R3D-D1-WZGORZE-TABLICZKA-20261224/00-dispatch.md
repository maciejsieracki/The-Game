# DISPATCH R-CLAUDE-R3D-D1-WZGORZE-TABLICZKA-20261224 (dział D1 RENDERER, poz. 37 WZGORZE-KRAWEDZ-KADRU, 46 TARASY-WEJSCIE-WEB i 38 TABLICZKA-ODBLASK)
## WYZWALACZ
Wolne miejsce po D1-29+32 (FC PASS-WITH-NOTES). Trzy znaleziska wcześniejszych tematów: 37 i 38 z D1-28, 46 z D1-9. Poz. 37 i 46 mają prawdopodobnie wspólną przyczynę, do sprawdzenia.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web = pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75.
Poz. 37: w scenie general_ring_far przy lewej krawędzi kadru (z rzutowania ok. heksu 5,3) web rysuje bryłę wzgórza, a port płaski heks.
Poz. 46: na heksach z tarasami port pomija garb wzgórza (rust-port/renderer/src/terrain/mod.rs, ok. 574), a map.json z testu nie przekazuje tarasów do weba, więc web garb rysuje: 324 trójkąty różnicy na mapie bazowej, 57 484 w scenie large. Garby widać też w hex.ulepszenia i regułach preserves_hill_relief.
Poz. 38: tło, paski i ramka tabliczki jednostki nie mają w porcie słabego odblasku światła, który web ma na tym samym materiale; tło ramki mocy jest w webie jaśniejsze o ok. 13 poziomów (gra/src/render/unitStatPlate.ts, port src/gpu/plates.rs i src/units/overlay).
## NAJPIERW
Stan PRZED: (a) co web robi z garbem na heksie z tarasami, przy generacji i po budowie (plik:linia), i czy błąd jest w porcie, czy w wejściu testu; (b) czy poz. 37 to ten sam przypadek; (c) materiał i światło każdej części tabliczki w webie i w porcie, z pomiarem różnicy barw.
## GOAL
Wzgórza z tarasami oraz tabliczki jednostek wyglądają w porcie tak jak w webie, a sceny web_compare podają obu stronom ten sam stan mapy.
## KRYTERIA KOŃCA
1. Przyczyna poz. 37 i 46 wykazana plik:linia. Wejście testu przekazuje tarasy do weba; jeśli port odbiega od weba, naprawa u źródła. Liczba trójkątów terenu w grafie sceny weba i w porcie jest równa w scenach bazowej, large i general_ring_far.
2. Dowód obrazowy tarasów: ROI na heksie wzgórza z tarasami i na wzgórzu bez nich (scena istniejąca albo nowa na KOŃCU list), PASS w medium i high; negatyw (garb zostaje pod tarasami, brak tarasów) daje FAIL z ROI.
3. Poz. 38: części tabliczki mają materiał i odpowiedź na światło jak w webie; różnica barw tła, pasków i ramki spada do poziomu rasteryzatora (pomiar PRZED i PO), ROI obejmuje tło ramki, a test liczbowy czerwienieje po cofnięciu zmiany.
4. Wszystkie klatki, które się zmieniły, wypisane z MAE i SSIM PRZED i PO w obu jakościach; każda bliżej weba albo z wyjaśnioną przyczyną; pozostałe identyczne bajtowo. Progi i kamery bez zmian.
5. Okno gry i bitwa: tabliczki nadal rysują się poprawnie (src-tauri gpu3d --lib), koszt klatki bez zauważalnego wzrostu.
6. README, komentarze yml i liczby scen zgodne ze stanem.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zgodność osiągnięta przez wyłączenie tarasów po obu stronach nie jest dowodem. „Lepsze MAE całej klatki” nie wystarcza, gdy ROI tabliczki się pogorszy: pokaż każdy ROI, który stracił.
## REGUŁA WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24, zasada 13 w CLAUDE.md na claude/rust-sivvrn)
Jeśli masz pytanie, najpierw sprawdź w kodzie gry webowej (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show i git grep w gra/src), czy nie ma rozwiązania i konkretnego sposobu działania. Jeśli jest, przyjmij je tak jak w wersji webowej, bez pytania, i zapisz w raporcie z plik:linia. Pytanie (DECISION_REQUIRED) zgłoś dopiero, gdy widzisz konflikt, nierozwiązany problem albo coś w webie nie jest przedstawione, lub gdy sprawa jest spoza gry (allowlista, limit rund, uprawnienia, środowisko). Dotyczy to też uwag Final Control oznaczonych jako decyzja człowieka.
## ALLOWLISTA
rust-port/renderer/src/terrain/**, src/gpu/plates.rs, src/gpu/objects.rs, src/gpu/effects.rs, src/units/overlay/**, src/map_units/** (tylko części tabliczki), rust-port/renderer/tests/**, rust-port/renderer/tools/web_compare/**, .github/workflows/rust-renderer.yml (lista high, liczby i komentarze web_compare), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-WZGORZE-TABLICZKA-20261224/.
Równolegle trwają D1-51 (kolory jednostek: view/units.rs, view/frame.rs, map_units/mod.rs, scena owner_colors) i D1-26 (MeshBatch, listy w src-tauri): zmiany w plikach wspólnych ogranicz do minimum, istniejących wpisów list nie przestawiaj.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-wzgorze-tabliczka, baza e1329013798c85df64eb68a497e4b64b97022da2 (wip + D1-4+33+34+35 + D1-29+32, 54 sceny). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), clippy -D warnings (oba), fmt --check; run.sh all medium i all high (rc=0); negatywy; check-reference.sh; src-tauri --features gpu3d: clippy --all-targets i test --lib; rust-port/client cargo test; cargo +1.88 check; node tools/bramki-przed-push.mjs (PATH z /tmp/claude-0/s/218333677448/scratchpad/venv-al/bin ma actionlint); git diff --check. Medium i high można puścić równolegle z osobnym WORK_DIR i WEB_COMPARE_OUT.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/, src-tauri, engine, view-model i client; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Potrzeba pliku spoza allowlisty = zgłoś z gotową łatką, resztę dokończ.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-tabl, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.
