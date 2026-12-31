# DISPATCH R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (dział D2 OKNO, pozycja D2-70)
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 · RUNDA: 1/10 · DATA: 2026-12-30 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: sonnet, high na wszystkich etapach (praca 3D)

## WYZWALACZ
Po odrzuconym kliknięciu w oknie 3D (brak trasy, brak ruchu, cel w mgle, brak sąsiedniego heksu i pozostałe) gracz nie widzi żadnego komunikatu (src-tauri/src/gpu3d/map_click.rs, „click order … refused” tylko w logu). W web pojawia się krótki komunikat.

## WZORZEC WYGLĄDU (web, pin 07d2fbd72, tylko git show)
- gra/src/main.ts:2126-2140, element #civ-hint-toast: fixed, bottom 24px, left 50% z translateX(-50%), pointer-events none, max-width min(560px, 100vw - 48px), max-height min(40vh, 240px) z przewijaniem, padding 8px 14px, border-radius 8px, tło rgba(8,12,20,0.92), tekst #e8e0c8, ramka 1px rgba(232,216,138,0.35), font 12px/1.45 Segoe UI,Tahoma,sans-serif, wyśrodkowany, cień 0 6px 20px rgba(0,0,0,0.45).
- gra/src/main.ts:17268-17320 showHintMessage: treść jako HTML, domyślnie 3000 ms, nowy komunikat kasuje poprzedni timer, odkładanie w czasie końca tury (shouldDeferEotEvents), z-index zależny od otwartych ekranów.
- Wywołania przy kliknięciu mapy: main.ts ok. :32560-32710 (teksty i czasy bierz dokładnie stąd).
- Warstwa nad map3d w porcie: rozwiązanie z D2-52A (battle_panels.rs, panel_window.rs).

## NAJPIERW
Stan PRZED: gpu3d --lib i testy frontu dotyczące kliknięć. Spisz wszystkie gałęzie kliknięcia w web, które kończą się samym komunikatem, i ich odpowiedniki w porcie (także w oknie main, jeśli komunikat już tam istnieje). Zrób zrzut wzorca z weba (Chromium) do porównania.

## GOAL
Po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-podpowiedzi.md: przypadek → web (plik:linia, tekst PL, czas) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Teksty PL identyczne z web; EN przez locales jak reszta portu.
3. Komunikat widać nad oknem 3D, nie przechwytuje kliknięć ani klawiszy i nie zabiera fokusu; znika po czasie z weba; drugi komunikat zastępuje pierwszy.
4. Zrzuty z Chromium: port i web obok siebie w dwóch rozmiarach okna; różnice wypisane.
5. Test przez prawdziwą pętlę okna i prawdziwy silnik (odrzucony klik → komunikat), czerwienieje po cofnięciu. Istniejące testy nie usunięte ani nie osłabione. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/{map_click.rs,battle_panels.rs,panel_window.rs,runtime.rs,mod.rs}, nowy plik src-tauri/src/gpu3d/hint*.rs, src-tauri/src/lib.rs i src-tauri/capabilities (tylko jeśli konieczne), src-tauri/frontend-v2/** (warstwa komunikatu i testy), locales/{pl,en}/**, src-tauri/frontend-v2/tools/testdata-gen.registry.json, src-tauri/src/gpu3d/testdata/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230/**.
NIE: scene.rs, renderer, rust-port/engine/src, .github/, gra/. Brakujące dane z silnika: BRAK ŹRÓDŁA z opisem (nie zgaduj powodu odmowy).

## IZOLACJA
Worktree i gałąź claude-wip/d2-podpowiedzi, baza 84bef02256986285d7963ea759a5a1bac8b1e146 (wip). Zakres liczony względem niej. Równolegle D2-92 (runtime.rs), D2-52C (battle_panels.rs, panel_window.rs) i D2-91 (window_keys.rs) mogą wejść na wip wcześniej: wypisz próbne scalenie z claude-wip/d2-pixelratio, claude-wip/d2-warstwa-c i claude-wip/d2-esc-nakladki; zmiany w runtime.rs jak najmniejsze.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test funkcji składającej tekst niczego nie dowodzi, jeśli po odrzuconym kliknięciu nic nie dociera do ekranu. Natywne okno i Windows: NIE_ZMIERZONO.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib, clippy z cechą i bez, cargo fmt --check, git diff --check; frontend-v2: tsc, node --test, npm run check, harnessy i18n; node tools/bramki-przed-push.mjs; po zmianie lib.rs także bridge_contract.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; limit 10 rund.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji. Pliki pomocnicze tylko w worktree tematu lub w katalogu logów.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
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

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-podpowiedzi-fc → integracja orkiestratora.

## DOPISEK, RUNDA 3/10
Integracja: scal aktualny wip do tej gałęzi przez `git merge --no-ff cff160a02de5ea6450b571f2832d9d75fceab182` (bez rebase). Konflikt w src-tauri/src/gpu3d/mod.rs z poz. 78 (blokada okien): zachowaj OBA moduły i obie funkcje. Sprawdź, czy po scaleniu z poz. 78 i 69 podpowiedzi nadal działają (np. przy otwartym oknie modalnym), uruchom pełne bramki. Zmian poza rozwiązaniem konfliktu i koniecznym dopasowaniem nie rób. Baza zakresu dla KOD-EN i przeglądu: cff160a02de5ea6450b571f2832d9d75fceab182.

## DOPISEK, RUNDA 5/10
Integracja: partia 2 jest na wip. Scal przez `git merge --no-ff 0777f75b8c14ccd9892498b8bef6782bdc94bcf2` (bez rebase). Konflikt w src-tauri/frontend-v2/src/battlePanels/page.ts (z poz. 89, klik przez panele): zachowaj OBIE strony (podpowiedzi i prostokąty dzieci z pointer-events). Uruchom testy obu tematów i pełne bramki. Zmian poza rozwiązaniem konfliktu nie rób. Baza zakresu dla KOD-EN i przeglądu: 0777f75b8c14ccd9892498b8bef6782bdc94bcf2. Znana czerwień bazy rust-testy-po-lint („Slow engine targets”, naprawia D5), jeśli nadal występuje, nie blokuje.

Aktualizacja (partia 3 na wip): zamiast SHA podanego wyżej scalaj i licz zakres od e42bc9cf781b87836a7b83613d75d25bf7d20cee. Po tym scaleniu konflikty mogą być inne niż wymienione: rozwiąż wszystkie, zachowując obie strony.
