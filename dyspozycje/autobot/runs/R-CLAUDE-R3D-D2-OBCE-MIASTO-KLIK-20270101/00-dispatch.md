# DISPATCH R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101 (dział D2 OKNO, pozycja D2-72)
TEMAT: R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101 · RUNDA: 1/10 · DATA: 2027-01-01 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: haiku, medium (od rundy 6 sonnet medium)

## WYZWALACZ
Klik obcego miasta w oknie 3D bez zaznaczonej jednostki nic nie robi.

## WZORZEC (web, pin 07d2fbd72, tylko git show)
gra/src/main.ts:13289-13305 (okno wyboru „informacja czy dyplomacja”) i jego wywołanie po ok. :32664 oraz moduł okna (gra/src/ui, cityForeignPick) i to, co robią oba przyciski, Escape i klik obok.

## NAJPIERW
Zbadaj, jak port obsługuje klik w oknie 3D (map_click.rs, runtime.rs), jak otwiera w main okno wyboru „miasto czy jednostka” (D2-43, ui/cityUnitPick.ts) i czy istnieją okno informacji o mieście i dyplomacja w main. Czego port nie ma, oznacz BRAK z numerem pozycji; nie udawaj.

## GOAL
Klik widocznego obcego miasta bez zaznaczonej jednostki otwiera w main to samo okno wyboru co web i oba przyciski działają jak w web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/tabela.md: element web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA / BRAK.
2. Test przez prawdziwą trasę (klik okna 3D → zdarzenie → okno w main → przyciski); miasto we mgle nic nie zdradza; z zaznaczoną jednostką zachowanie jak dziś. Czerwienieje po cofnięciu.
3. Teksty z locales PL i EN.
4. Istniejące testy nie usunięte ani nie osłabione. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/** (bez siege_tests.rs; w scene.rs nie przebudowuj object_batches_with_units), src-tauri/src/lib.rs tylko gdy potrzebne, src-tauri/frontend-v2/** (bez package.json i lock), locales/** gdy brak tekstu, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/**. NIE: rust-port/, .github/, gra/.

## IZOLACJA
Worktree i gałąź claude-wip/d2-obce-miasto, baza 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b (wip). Równolegle D2-71 (podpowiedź weterana, runtime.rs, plate_pick.rs), D2-96 (dźwięk marszu), D2-13 i D2-11 czekają na integrację: wypisz próbne scalenia.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Okno otwierane tylko w teście, nie z kliknięcia w oknie 3D, niczego nie dowodzi. Natywne okno i Windows: NIE_ZMIERZONO. „Zakres za duży” nie jest blokadą: commituj po każdej działającej warstwie.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib, clippy z cechą i bez, cargo fmt --check, git diff --check; frontend-v2: tsc, node --test, npm run check, harnessy i18n; node tools/bramki-przed-push.mjs; po zmianie lib.rs także bridge_contract.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; limit 10 rund.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji. Pliki pomocnicze tylko w worktree tematu lub w katalogu logów.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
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

## DOPISEK, RUNDA 2/10 (po raporcie rundy 1; to nie jest decyzja właściciela)
1. Przycisk Informacja: okno main ma panel heksa (controller/hexSelection.ts: wybór heksu otwiera panel hexInfo). Podłącz Informację tak, by pokazała ten panel dla heksu obcego miasta jak web showForeignCityHexContext (main.ts:13284, :13688), z testem przez prawdziwy klik przycisku. Pola, których panel nie ma, opisz jako RÓŻNICA.
2. Przycisk Dyplomacja: audiencja dyplomatyczna nie jest zmontowana w porcie i czeka na D6-98. Zostaw BRAK z tym numerem; to nie blokuje zamknięcia tematu, bo dispatch pozwala oznaczyć braki.
3. Miasto we mgle: obowiązuje web (podpowiedź z nazwą jak main.ts:32631), okno się nie otwiera.

## DOPISEK, RUNDA 3/10 (konflikt z wip po Final Control rundy 2)
Scalenie z bieżącym wip koliduje w src-tauri/frontend-v2/src/main.ts. Scal origin/rust-port-wip/civ3-claude-20261220 przez merge --no-ff (bez rebase), rozwiąż konflikty tak, by zachować obie strony (zachowanie i wszystkie testy), pełne bramki na scalonym drzewie. Bez nowych funkcji. Zakres i git diff --check licz względem wip (3 kropki).

## DOPISEK, RUNDA 5/10 (konflikt z wip po Final Control rundy 4)
Scalenie z bieżącym wip koliduje w src-tauri/src/gpu3d/state_event.rs. Scal origin/rust-port-wip/civ3-claude-20261220 przez merge --no-ff (bez rebase), rozwiąż konflikty tak, by zachować obie strony (zachowanie i wszystkie testy), pełne bramki na scalonym drzewie. Bez nowych funkcji. Zakres i git diff --check licz względem wip (3 kropki). Stopka commita bez nazwy modelu, dokładnie jak w promptcie.
