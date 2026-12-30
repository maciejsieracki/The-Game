# DISPATCH R-CLAUDE-R3D-D2-GEN-STATUS-EKRAN-20261230 (dział D2 OKNO, pozycja D2-33)
TEMAT: R-CLAUDE-R3D-D2-GEN-STATUS-EKRAN-20261230 · RUNDA: 1/5 · DATA: 2026-12-30 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: haiku, high na wszystkich etapach (front, bez pracy 3D)

## WYZWALACZ
Po „Utwórz” port pokazuje roboczy krok „Podsumowanie nowej sesji Rust” z dodatkowym przyciskiem zamiast ekranu generowania świata z web. Na wip jest D4-33: silnik zgłasza fazy i procent generacji (EngineBridge::handle_with_progress).

## KONTEKST
- Web, pin 07d2fbd72 (tylko git show): gra/src/ui/newGameFlow.ts:2198-2318 (buildGenVisual, GEN_STATUS, renderGenStep: obraz, pierścień, „Generowanie świata…”, status, podsumowanie, od razu onStart), gra/src/main.ts:44815-44850 i :44960-44966 (nakładka ładowania, loading.setProgress(faza, pct, phaseNum, phaseTotal)), gra/src/map/mapGenProgress.ts (nazwy faz), gra/src/map/mapGenAsync.ts, gra/src/ui/mapLoadingOverlay.ts (nakładka ładowania: showMapLoadingOverlay, setProgress, hide).
- Port: nakładka jest już przeniesiona (src-tauri/frontend-v2/src/ui/mapLoadingOverlay.ts, teksty mlo-* przez Fluent, sprawdzana w tools/dom-harness/run.mjs), ale żaden kod gry jej nie woła: podłącz ją, nie pisz drugiej. src-tauri/frontend-v2/src/ui/newGameFlow.ts:2364-2480 (buildGenVisual i GEN_STATUS już są, renderGenStep ma tytuł ng-summary-title i przycisk), src/main.ts (onStart, ekran błędu D2-62), ui/newGameError.ts, tools/dom-harness/expected-newgame-diffs.json (kategoria RUST_START_STEP), repin-ui3-manifest.json, skrypty harness klikające po tekście, README.md:118, locales/{pl,en}/*.ftl; src-tauri/src/lib.rs (engine_command, handle_request), rust-port/engine/src/domain/map_gen_progress.rs, runs/R-CLAUDE-D4-POSTEP-GENERACJI-20261225.

## NAJPIERW
Stan PRZED: testy frontu, npm run harness:newgame, harness:newgame-rust-path, harness:i18n. Z pinu ustal: kolejność ekranów od „Utwórz” do mapy, każdy tekst, co pokazuje nakładka z postępem i kiedy znika. W porcie ustal: czy engine_command działa w głównym wątku i czy strona może się wtedy przerysować (zmierz, nie zakładaj). Dział D3 (poz. 34, gałąź rust-port-wip/claude-d3-odswiezanie-super-huge-fc) przenosi engine_command poza główny wątek: tego NIE rób, opisz zależność.

## GOAL
Po „Utwórz” gracz od razu widzi ekran generowania świata taki jak w web i bez dodatkowego kliknięcia przechodzi do gry, z postępem podawanym przez silnik.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-generowanie.md: każdy ekran, element, tekst i zdarzenie od „Utwórz” do mapy → web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Krok roboczy z przyciskiem zniknął: jedno kliknięcie „Utwórz” tworzy dokładnie jedną sesję; podwójne kliknięcie nie tworzy drugiej.
3. Ekran generowania ma elementy, kolejność i wygląd jak web (porównanie DOM i zrzuty w Chromium, dwa rozmiary okna); teksty PL i EN przez Fluent, także GEN_STATUS i nazwy faz.
4. Postęp: Rust wysyła do main każde zdarzenie handle_with_progress dla CreateSession (faza, procent, numer, liczba faz), front pokazuje je jak nakładka web; po „Done 100” ekran znika tak jak w web. Zdarzenie starej sesji lub nieudanego tworzenia nic nie zmienia. Jeśli przed D3-34 strona nie może się przerysować w trakcie generowania, zapisz to jako RÓŻNICĘ z pomiarem, a drogę zdarzeń sprawdź testem.
5. Nieudane utworzenie gry nadal pokazuje ekran błędu D2-62 z powrotem do kreatora i zachowanymi wyborami.
6. Kategoria RUST_START_STEP znika z expected-newgame-diffs.json; harness, manifest i README odpowiadają nowemu przepływowi; żaden inny wyjątek nie dochodzi bez powodu.
7. Testy przez prawdziwy main.ts i test Rust drogi zdarzeń; czerwienieją po cofnięciu. Istniejące testy nie usunięte ani nie osłabione (zmiany kroków w harness wymienić z nazwy).
8. Bramki zielone.

## ALLOWLISTA
src-tauri/frontend-v2/src/ui/newGameFlow.ts, src/ui/mapLoadingOverlay.ts (tylko gdy różni się od pinu ponad i18n), najwyżej jeden nowy plik w src/controller/, src-tauri/frontend-v2/src/main.ts (tylko przepływ tworzenia gry), src/controller/{commands.ts,index.ts} (tylko nazwa zdarzenia), ich testy, src/newGameWizard.fixture.mjs, src/main.*.test.mjs, src-tauri/frontend-v2/tools/** i README.md (tylko nowy przepływ), locales/{pl,en}/*.ftl (tylko teksty tego ekranu), src-tauri/src/lib.rs (tylko przekazanie postępu CreateSession i jego test; wtedy bramka bridge_contract), najwyżej jeden nowy plik w src-tauri/src/, tools/i18n/kod-en-dopuszczenia.tsv (tylko wymagane wpisy), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-GEN-STATUS-EKRAN-20261230/**.
NIE: src-tauri/src/gpu3d/, rust-port/, capabilities, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-gen-ekran, baza 819244c75f98cf21f465d7bdd2132f236f5cfbec (wip). Zakres liczony względem niej. Równolegle D2-24+25+87 (claude-wip/d2-nastepna-armia: main.ts) i D3-34 (rust-port-wip/claude-d3-odswiezanie-super-huge-fc: lib.rs, engine_command): wypisz próbne scalenie (git merge-tree) z oboma, jeśli obiekty są w repozytorium lokalnym. Zmiany w main.ts i lib.rs jak najmniejsze.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Ręcznie wysłane zdarzenie postępu w teście frontu nie dowodzi, że silnik je wysyła: potrzebny jest test Rust z prawdziwym CreateSession i ten sam zapis (fixture) po stronie frontu. Test z atrapą odpowiadającą od razu nie pokazuje, czy ekran w ogóle był widoczny. Porównanie z web w Chromium rób bez budowania gra/, według wzoru runs/R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/zrzut-chromium.mjs.

## BRAMKI
frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check, harness:newgame, harness:newgame-rust-path i kroki frontend-v2.yml podane niżej. Po zmianie src-tauri/src: cargo test --lib oraz z cechą gpu3d (gpu3d --lib bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check, rust-port/engine cargo test --test bridge_contract. git diff --check.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Pliki pomocnicze zapisuj wyłącznie w worktree tematu lub w katalogu logów podanym niżej.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-GEN-STATUS-EKRAN-20261230/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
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

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-gen-ekran-fc → integracja orkiestratora.

## USTALENIE Z ORKIESTRATOREM (2026-12-30)
Na wip najpierw wchodzi D3-34 (engine_command poza głównym wątkiem), potem ten temat. Praca może iść wcześniej, ale przed zgłoszeniem -fc gałąź musi mieć scalony wip z D3-34 (merge --no-ff), a bramki powtórzone na tej bazie; Final Control sprawdza to jako warunek PASS, gdy D3-34 jest już na wip.
Raport ma osobny punkt „POSTĘP NA ŻYWO”: czy w trakcie generowania strona się przerysowuje i pokazuje kolejne fazy, z pomiarem na bazie z D3-34. Czego nie da się zmierzyć bez natywnego uruchomienia aplikacji: NIE_ZMIERZONO, z podaniem, co sprawdzono zamiast tego.
