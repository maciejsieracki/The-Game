# DISPATCH R-CLAUDE-R3D-D1-GPU-KOMUNIKATY-CLOUDS-HIGH-20261223 (dział D1 RENDERER, poz. 25 i 36 w jednej paczce)
## WYZWALACZ
Zwolnione miejsce po D1-23 (FC PASS-WITH-NOTES). Dwa małe tematy narzędziowe na tych samych testach i skryptach; bez nowych scen, więc nie czekają na kolejkę scaleń scen.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Poz. 25: rust-port/renderer/tests/gpu_battle_lights.rs:148 pisze komunikat pominięcia przez eprintln!, który cargo test przechwytuje, gdy test przechodzi, więc pominięcia z braku adaptera nie widać w logu. Pozostałe testy GPU mają swój sposób pisania SKIPPED do logu: użyj tego samego. rust-port/renderer/tests/atlas_gpu.rs:101 (oraz nagłówek pliku i src/raster/atlas/gpu.rs:5) twierdzi, że w kontenerze nie ma adaptera GPU, co jest nieaktualne (llvmpipe).
Poz. 36: run.sh z WEB_COMPARE_QUALITY=high i WEB_COMPARE_SCENES=all kończy się błędem na clouds_low i clouds_medium: te sceny same ustawiają renderQuality low / medium, web renderuje je bez MSAA, a reference.mjs wymaga w high 4 próbek. Lista high w rust-renderer.yml ich nie zawiera.
## NAJPIERW
Stan PRZED: (a) log cargo test --features gpu --test gpu_battle_lights bez adaptera (ukryj sterownik zmienną środowiska procesu) i sposób pisania SKIPPED w innych testach GPU; (b) wynik testu #[ignore] z atlas_gpu.rs uruchomionego tu z --ignored; (c) pełny wynik run.sh all w high: które sceny padają i z jakiej przyczyny (referencja czy progi).
## GOAL
Każde pominięcie testu GPU jest widoczne w zwykłym logu cargo test, komunikaty o adapterze są prawdziwe, a run.sh all w high kończy się rc=0 bez ukrywania żadnej różnicy.
## KRYTERIA KOŃCA
1. Bez adaptera zwykły cargo test --features gpu (bez --nocapture) pokazuje SKIPPED z nazwą każdego pominiętego testu z gpu_battle_lights.rs; pokazany log PRZED i PO. Sprawdzone, czy inne testy GPU nie mają tej samej wady; te same wystąpienia poprawione.
2. atlas_gpu.rs: jeśli test przechodzi na llvmpipe, przestaje być #[ignore] i pomija się z komunikatem SKIPPED tylko przy braku adaptera; jeśli nie przechodzi, komunikat podaje prawdziwą przyczynę. Nagłówki plików zgodne ze stanem.
3. run.sh all w high daje rc=0. Sceny bez MSAA są porównane z jawnie zdefiniowaną własną referencją (llvmpipe, liczba próbek wynikająca z jakości sceny) albo pominięte z widocznym komunikatem i powodem, na podstawie jednej jawnej reguły. Pierwszeństwo ma porównanie; pominięcie wymaga uzasadnienia liczbami.
4. Kontrola referencji nie słabnie: zły rasteryzator, brak sterownika i zła liczba próbek w każdej innej scenie nadal dają FAIL (test node), a scena bez MSAA nie przechodzi, gdy web narysuje ją z MSAA, i odwrotnie.
5. Progi, lista scen i klatki pozostałych scen bez zmian; run.sh all medium bez regresji. Lista high w rust-renderer.yml: jeśli chmury przechodzą, dopisz je na końcu; README zgodne ze stanem.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielony run.sh nie jest dowodem, jeśli powstał przez ciche pominięcie. Pokaż, że negatywy clouds_low i clouds_medium (WEB_COMPARE_DROP_OBJECT=1, WEB_COMPARE_WRONG_CLOUDS=1) czerwienieją w high, jeśli sceny są porównywane.
## ALLOWLISTA
rust-port/renderer/tests/** , rust-port/renderer/tools/web_compare/** , rust-port/renderer/src/raster/atlas/gpu.rs (tylko komentarze), .github/workflows/rust-renderer.yml (lista high, liczby i komentarze web_compare), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-GPU-KOMUNIKATY-CLOUDS-HIGH-20261223/.
Równoległe tematy (D1-5, D1-7, D1-8, D1-28) zmieniają gpu_web_compare.rs, run.sh, README i listy scen: istniejących wpisów nie przestawiaj, zmiany w tych plikach ogranicz do minimum.
## IZOLACJA
Jeden worktree tematu, baza 951233394128298aef2a0a622975a74f616b10f2 (wip). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu, clippy -D warnings (oba), fmt --check; run.sh all medium i all high (rc=0); check-reference.sh; actionlint; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/, src-tauri i engine; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Sterownika nie usuwaj z systemu: ukrywaj go tylko zmienną środowiska własnego procesu.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-komunikaty, nie zmieniaj cudzych katalogów ani procesów. Duże katalogi (target, node_modules, klatki) usuń po użyciu.
