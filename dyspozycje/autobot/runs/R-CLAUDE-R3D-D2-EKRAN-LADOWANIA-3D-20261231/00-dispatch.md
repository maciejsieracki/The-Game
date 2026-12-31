# DISPATCH R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (dział D2 OKNO, pozycja D2-17)
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 · RUNDA: 1/10 · DATA: 2026-12-31 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: haiku, medium na wszystkich etapach (praca nie-3D)

## WYZWALACZ
Pozycja 17: stan ładowania okna map3d (do pierwszej klatki) jak ekran ładowania web.

## WZORZEC (web, pin 07d2fbd72, tylko git show / git grep gra/src)
Ekran ładowania i postępu przy starcie nowej gry i wczytaniu: co widać, teksty, kiedy znika (znajdź plik:linia i spisz wygląd dokładnie).

## NAJPIERW
Zmierz, co okno map3d pokazuje od otwarcia do pierwszej klatki (nowa gra, wczytanie, błąd) i co w tym czasie pokazuje main. Poz. 33 (status generacji na ekranie kreatora, gałąź claude-d2-gen-ekran) i poz. 18/86 (błędy GPU) to osobne tematy: nie dubluj.

## GOAL
Od otwarcia okna 3D do pierwszej klatki gracz widzi to, co w web widzi podczas ładowania, a nie puste albo śmieciowe okno.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/tabela.md: element ekranu web plik:linia → port przed i po → ZROBIONE / RÓŻNICA / BRAK W PORCIE.
2. Test przez prawdziwą pętlę okna albo prawdziwy main.ts, czerwienieje po cofnięciu.
3. Istniejące testy nie usunięte ani nie osłabione. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/** (bez scene.rs, siege_tests.rs, testdata/city-attack.json), src-tauri/frontend-v2/src/**, src-tauri/frontend-v2/public/map3d/**, locales/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/**.
NIE: rust-port/, .github/, gra/.

## IZOLACJA
Worktree i gałąź claude-wip/d2-ladowanie, baza aaf2a4626157f954a0d7cc0e1433c4363a0e5d79 (wip). Równolegle D2-16 (wejście okna), D2-42 (testy gpu3d); D2-69, 70, 78, 81, 93 czekają na integrację: zmiany małe, wypisz próbne scalenia.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Element istniejący w DOM, którego gracz nie widzi (inne okno, pod spodem), nie liczy się. Napisz, w którym oknie co jest widoczne. Natywne okno i Windows: NIE_ZMIERZONO.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib, clippy z cechą i bez, cargo fmt --check, git diff --check; frontend-v2: tsc, node --test, npm run check, harnessy i18n; node tools/bramki-przed-push.mjs; po zmianie lib.rs także bridge_contract.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; limit 10 rund.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji. Pliki pomocnicze tylko w worktree tematu lub w katalogu logów.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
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
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-ladowanie-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/10
Zarzuty rundy 1: nakładka w webview map3d leży pod powierzchnią wgpu, więc gracz może jej nie widzieć, a kryterium 2 (test przez prawdziwą pętlę) nie jest spełnione. Napraw oba: rozwiązanie ma być widoczne (np. okno 3D nie pokazuje klatek, zanim sesja nie narysuje pierwszej, albo ładowanie w oknie, które gracz widzi), z testem przez prawdziwą pętlę, czerwieniejącym po usunięciu wywołania. Allowlista rozszerzona o src-tauri/src/lib.rs (gdy potrzebne; wtedy też bridge_contract). Tryb wczytania: źródło trybu w main/src-tauri wolno dodać, rust-port nadal NIE. Stan błędu należy do poz. 18/86: nie rób, zapisz w tabeli. Czego nie da się udowodnić bez natywnego okna, oznacz NIE_ZMIERZONO, nie DECISION_REQUIRED.

## DOPISEK, RUNDA 3/10
Decyzja właściciela (2026-12-31, formularz, odpowiedź A): plansza ładowania („Tworzenie świata” z paskiem, wygląd i teksty jak web mapLoadingOverlay.ts) ma być w GŁÓWNYM oknie gry, do chwili pierwszej klatki sesji w oknie map3d. Martwą nakładkę w public/map3d/index.html usuń. Sygnał pierwszej klatki: z pętli renderu do main (np. zdarzenie przez state_event.rs/MainEvent), z zabezpieczeniem przed wiecznym ładowaniem (widok 2D, awaria GPU, okno zminimalizowane). Test przez prawdziwy main.ts i test pętli okna, czerwieniejące po cofnięciu. Teksty przez Fluent PL i EN. Sprawdź, co już pokazuje main (gałąź claude-d2-gen-ekran, poz. 33, status generacji; nie dubluj, wypisz próbne scalenie).

## DOPISEK, RUNDA 5/10
Decyzja właściciela A („plansza w głównym oknie do chwili pierwszej klatki mapy 3D”) oznacza, że plansza ma być WIDOCZNA. Zrób wariant V1: dopóki nie przyszła pierwsza klatka sesji, main jest nad oknem 3D (także po apply_view(ThreeD) i raise()); po pierwszej klatce okno 3D wraca na wierzch i odzyskuje fokus klawiatury. Tak samo przy limicie 90 s, przejściu na 2D i awarii: fokus nie może zostać w złym oknie. Test przez prawdziwą obsługę okien, czerwieniejący po cofnięciu (kolejność i fokus). Natywne zachowanie oznacz NIE_ZMIERZONO; to nie jest powód do DECISION_REQUIRED.

## DOPISEK, RUNDA 6/10
Integracja: scal wip przez `git merge --no-ff 6d91bd95682bc301dc594f66332a123909894063` (bez rebase). Konflikt w src-tauri/frontend-v2/src/main.ts: zachowaj OBIE strony (plansza ładowania i to, co przyszło z wip, m.in. klawisze zapisu). Po scaleniu uruchom pełne bramki i testy obu stron. Zmian poza rozwiązaniem konfliktów i koniecznym dopasowaniem nie rób. Baza zakresu dla KOD-EN i przeglądu: 6d91bd95682bc301dc594f66332a123909894063. Znana czerwień bazy rust-testy-po-lint (naprawia D5), jeśli występuje, nie blokuje.

## DOPISEK, RUNDA 7/10
Integracja: scal wip przez `git merge --no-ff 0b7ffe755f8a45d4764771370e66576fc09bcab4` (partia 7; bez rebase). Konflikt w src-tauri/src/gpu3d/mod.rs (i ewentualne inne): zachowaj OBIE strony. Po scaleniu uruchom pełne bramki (node --test na WSZYSTKICH plikach *.test.mjs). Zmian poza rozwiązaniem konfliktów i koniecznym dopasowaniem nie rób. Baza zakresu dla KOD-EN i przeglądu: 0b7ffe755f8a45d4764771370e66576fc09bcab4.
