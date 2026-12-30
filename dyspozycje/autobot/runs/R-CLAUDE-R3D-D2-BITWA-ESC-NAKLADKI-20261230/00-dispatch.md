# DISPATCH R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230 (dział D2 OKNO, pozycja D2-91)
TEMAT: R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230 · RUNDA: 1/5 · DATA: 2026-12-30 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: sonnet, high na wszystkich etapach (praca 3D)

## WYZWALACZ
W bitwie bez panelu miasta Escape wciśnięty w oknie 3D nie zamyka innej otwartej nakładki w main (np. listy armii), bo zatrzymuje go strażnik bitwy (src-tauri/src/gpu3d/window_keys.rs, MapKey::route). W web zamyka (z D2-65).

## KONTEKST
- Web, pin 07d2fbd72 (tylko git show): gra/src/ui/escapeOverlayStack.ts:59-66 (jeden nasłuch w fazie capture: Escape zamyka wierzch stosu i stopPropagation, bez pytania o bitwę), wszystkie wywołania pushOverlay w gra/src, gra/src/battle/battleScene.ts (co bitwa robi z Escape, gdy stos jest pusty).
- Port: window_keys.rs (route, is_for_the_panel, LoopStats), siege_tests.rs (ok. :1264, :1801, :3083-3140), testdata/map-keys.json, frontend-v2/src/controller/mapWindowKeys.ts i nakładki zamykane Escapem w main.

## NAJPIERW
Stan PRZED: gpu3d --lib i testy frontu dotyczące klawiszy. Spisz z pinu wszystkie nakładki na stosie Escape, które mogą być otwarte w czasie bitwy, i ich odpowiedniki w porcie. Sprawdź, co dostaje bitwa (render thread) z tym samym naciśnięciem.

## GOAL
W bitwie Escape wciśnięty w oknie 3D robi dokładnie to, co w web: zamyka wierzchnią otwartą nakładkę, a gdy żadnej nie ma, zachowuje się jak dotąd.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-escape.md: nakładka × (bitwa / mapa, otwarta / zamknięta) → web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Jedno naciśnięcie zamyka najwyżej jedną rzecz; nakładka zamknięta Escapem nie powoduje dodatkowo działania w bitwie ani na mapie; przytrzymanie (repeat) jak web.
3. Zachowanie panelu miasta, przecinka, kropki, strzałek i spacji bez zmian.
4. Test przez prawdziwy input.js i main.ts (jak mapWindowKeys.test.mjs) oraz test Rust na prawdziwej bitwie; czerwienieją po cofnięciu poprawki. Istniejące testy nie usunięte ani nie osłabione (zmiana oczekiwania tylko tam, gdzie web pokazuje inne, z odnośnikiem).
5. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/{window_keys.rs,siege_tests.rs}, src-tauri/src/gpu3d/runtime.rs (tylko LoopStats i przekazanie Escape do bitwy, jeśli konieczne), src-tauri/src/gpu3d/testdata/map-keys.json, src-tauri/frontend-v2/src/** (tylko obsługa Escape i nakładek oraz testy), src-tauri/frontend-v2/tools/testdata-gen.registry.json, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230/**.
NIE: scene.rs, renderer, rust-port/, .github/, gra/. Potrzebna zmiana poza listą: BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-esc-nakladki, baza b66438561057f96556e68e9efec4505d5d49bea8 (wip). Zakres liczony względem niej. Równolegle D2-92 i D2-52C (runtime.rs, siege_tests.rs) mogą wejść na wip wcześniej: wypisz próbne scalenie (git merge-tree) z claude-wip/d2-pixelratio i claude-wip/d2-warstwa-c; zmiany jak najmniejsze.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test samego MapKey::route niczego nie dowodzi, jeśli main nie zamknie nakładki: dowodem jest przejście klawisza od input.js do zamknięcia w main. Natywne okno: NIE_ZMIERZONO.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą i bez, cargo fmt --check, git diff --check; frontend-v2: tsc, node --test, npm run check; node tools/bramki-przed-push.mjs.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji. Pliki pomocnicze tylko w worktree tematu lub w katalogu logów.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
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

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-esc-nakladki-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/10 (2026-12-30): rozszerzenie allowlisty
Runda 1 skończyła się BLOCK tylko z powodu testu poza allowlistą (10-operator-r1.md). Allowlista obejmuje teraz także src-tauri/src/gpu3d/battle_camera.rs, wyłącznie blok testów.
Zadanie: nałóż battle_camera.patch z katalogu runu (git apply z katalogu głównego), scal (git merge --no-ff, bez przebazowania) lokalny origin/rust-port-wip/civ3-claude-20261220, uruchom wszystkie bramki na scalonym drzewie. Zmiana oczekiwania tylko zgodnie z web (gra/src/ui/escapeOverlayStack.ts:59-66), bez usuwania i osłabiania testów. Istniejących commitów nie przepisuj.
