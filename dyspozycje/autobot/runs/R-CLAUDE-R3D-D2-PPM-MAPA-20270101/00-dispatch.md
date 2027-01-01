# DISPATCH R-CLAUDE-R3D-D2-PPM-MAPA-20270101 (dział D2 OKNO, pozycja D2-13 MENU-KONTEKSTOWE)
TEMAT: R-CLAUDE-R3D-D2-PPM-MAPA-20270101 · RUNDA: 1/10 · DATA: 2027-01-01 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: haiku, medium (od rundy 6 sonnet medium)

## WYZWALACZ
Prawy klik na heksie lub jednostce w oknie 3D (map3d) nie robi tego co w web: w public/map3d/input.js jest tylko preventDefault dla contextmenu.

## WZORZEC (web, pin 07d2fbd72, tylko git show)
gra/src/main.ts: obsługa 'contextmenu' (ok. :32218) i 'mouseup' z button === 2 (ok. :32354) oraz funkcje exitBuildMode, dismissPlayerUnitSelectionIfAny, hideHexContextPanel. Web NIE ma menu rozwijanego: prawy klik anuluje tryb budowy, w przeciwnym razie odznacza jednostkę gracza i zamyka panel heksa; nic nie robi w galerii, podczas animacji, przy podsumowaniu bitwy i nad panelem miasta. Sprawdź też prawy klik w innych miejscach (bitwa, minimapa), ale zakres tematu to mapa świata.

## NAJPIERW
Sprawdź, jak port rozpoznaje przyciski myszy w oknie 3D (input.js, window_keys / controller) i w głównym oknie, co dziś robią Escape i lewy klik w pustkę (te same komendy odznaczenia i wyjścia z budowy) oraz przeciąganie dowolnym przyciskiem (D2-63, nie wolno go zepsuć).

## GOAL
Prawy klik na mapie świata działa w porcie jak w web, w obu oknach, które pokazują mapę.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/tabela.md: zachowanie web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA / BRAK (gdy funkcji, np. panelu heksa lub trybu budowy w oknie, port jeszcze nie ma: BRAK z numerem pozycji, bez udawania).
2. Test przechodzący prawdziwą trasą zdarzenia (input.js → kontroler → stan zaznaczenia), nie tylko wywołanie funkcji; czerwienieje po cofnięciu zmiany.
3. Lewy klik, przeciąganie i Escape działają jak przed zmianą; istniejące testy nie usunięte ani nie osłabione. Bramki zielone.

## ALLOWLISTA
src-tauri/frontend-v2/** (bez package.json i lock), src-tauri/src/gpu3d/** (bez siege_tests.rs; w scene.rs nie przebudowuj object_batches_with_units), src-tauri/src/lib.rs tylko gdy potrzebna komenda, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/**. NIE: rust-port/, .github/, gra/.

## IZOLACJA
Worktree i gałąź claude-wip/d2-ppm, baza d0306b2472db865b0f192f9ed241eda5f103f8e8 (wip). Równolegle D2-11 (kursory, public/map3d) i D2-99 (czeka na integrację): wypisz próbne scalenia.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Obsługa w funkcji, której nie woła zdarzenie z okna 3D, niczego nie dowodzi. Natywne okno i Windows: NIE_ZMIERZONO.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib, clippy z cechą i bez, cargo fmt --check, git diff --check; frontend-v2: tsc, node --test, npm run check, harnessy i18n; node tools/bramki-przed-push.mjs; po zmianie lib.rs także bridge_contract.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; limit 10 rund.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji. Pliki pomocnicze tylko w worktree tematu lub w katalogu logów.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PPM-MAPA-20270101/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).
Gdy temat zmienia src-tauri/frontend-v2 lub locales/, bramkami są też kroki frontend-v2.yml: npm run harness:i18n, npm run typecheck:harness, npm run harness:i18n:mutate (bramki-przed-push ich nie uruchamia).
REGUŁA KOD-EN (wip od 25752064e, blokująca w CI): komentarze i nazwy testów w nowych liniach WYŁĄCZNIE po angielsku (bez polskich słów, także bez znaków diakrytycznych); w kodzie żadnych polskich znaków. Dane gry i oczekiwane teksty w kodzie: `i18n-allow: <powód>` w tej samej linii albo wpis w tools/i18n/kod-en-dopuszczenia.tsv (można go dopisać poza allowlistą). Sprawdzenie na zatwierdzonym commicie gałęzi, w każdej roli: node tools/i18n/check-new-code-en.mjs --base <baza z IZOLACJI> --head HEAD (kod 0). Opisy commitów i raporty zostają po polsku.
Rust: CI używa 1.100.1. Wszystkie polecenia cargo uruchamiaj z RUSTUP_TOOLCHAIN=1.100.1 (toolchain jest zainstalowany; nie zmieniaj domyślnego, bo pracują na nim inne tematy).
Od wip f054416f0 (D5-70) node tools/bramki-przed-push.mjs przy zmianie frontend-v2 lub locales uruchamia też kroki frontu, mutacje i18n i harness kreatora (ok. 2-3 min): ustaw limit czasu co najmniej 10 min. Kod 2 z powodu node_modules lub pinów weba to brak środowiska: wykonaj podane polecenie w worktree albo wpisz NIESPRAWDZONE.
Zasada z wip (D5-53): test lub narzędzie frontu, które czyta NOWY pin weba (inny niż już wpisane), wymaga wiersza w .github/scripts/web-pins.tsv, a dla frontend-v2 także wpisu w tools/bramki-przed-push.map.json i w FRONTEND_CI_PINS w jego teście. Pin 07d2fbd72 sprawdź w web-pins.tsv przed użyciem w nowym teście.
Zasada z wip (D5-72): zmiana w rust-port/client wymaga node tools/bramki-przed-push.mjs --pelne przed oddaniem rundy; nowy crate z testami wymaga kroku cargo test w CI.
Nowa reguła wip (D5-82): każdy nowy plik *.json i generator gen-* w src-tauri/src/gpu3d/testdata musi mieć wpis w src-tauri/frontend-v2/tools/testdata-gen.registry.json (generators albo manual z powodem, po angielsku); bramka: w src-tauri/frontend-v2 node --test tools/testdata-gen.test.mjs. Rejestr dopisz do allowlisty.
MODELE 2026-12-30 (zastępuje wcześniejsze przydziały): prace 3D = sonnet, effort high; pozostałe = haiku, effort medium; wszystkie role. Przy pracy nad grafiką dispatch zawiera dokładny opis wyglądu i wzorce (web na pinie, plik:linia, zrzuty).
LIMIT RUND 2026-12-30 (wip 204a9f119, decyzja właściciela): do 10 rund na jedno ID bez pytania (zastępuje wcześniejsze 5).
Po 5 nieudanych rundach Haiku rundy 6-10 robi Sonnet medium (skrypt sam; wip 93e2e7736).
Po D1-26 (claude-d1-okno-lista-fc@918de8e55, info D1 dot. D2-49): lista okna trzyma SharedBatch = Arc<MeshBatch>; nowe grupy okna muszą trafić do gpu/list_cache.rs i do testu exported_batches w scene.rs.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control, ten sam ID. Bez push, PR i deployu.

## DOPISEK, RUNDA 1/10 (po raporcie Operatora)
Czerwony test daty (perf-report-pl-en) to znany błąd niezwiązany z tematem, poprawiony już w wip; wip scalono do gałęzi. To nie jest blokada ani decyzja właściciela. Evaluator ocenia stan po scaleniu, także okno main (drugie okno z GOAL) i bramki web: galeria, animacja, podsumowanie bitwy, panel miasta (main.ts:32218-32232, :32354-32370).

## DOPISEK, RUNDA 2/10 (rozstrzygnięcia po obronie R1)
1. Scalenie bieżącego wip do gałęzi (merge --no-ff) jest wymagane zasadą działu. Zakres tematu liczy się jako git diff origin/rust-port-wip/civ3-claude-20261220...HEAD, więc pliki wniesione scaleniem nie są naruszeniem allowlisty. Wip zawiera poprawkę testu daty.
2. Zmiana asercji w a_left_release_beside_a_held_button_is_one_click idzie w stronę web (main.ts:32354-32357): przyjęta.
3. Okno main: udowodnij z kodu, czy okno główne w ogóle pokazuje klikalną mapę świata (zaznaczanie jednostki lewym klikiem). Jeśli tak, zaimplementuj tam prawy klik z testem; jeśli nie, zostaw BRAK z dowodem plik:linia i GOAL dotyczy wtedy tylko okna 3D.
4. Stopka commita bez nazwy modelu, dokładnie jak w promptcie.
