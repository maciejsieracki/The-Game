# DISPATCH R-CLAUDE-R3D-D2-PANEL-MIASTA-ESC-DVORAK-20261225 (dział D2 OKNO, pozycje D2-65 i D2-66)
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-ESC-DVORAK-20261225 · RUNDA: 1/5 · DATA: 2026-12-25 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Dwie różnice względem web znalezione w D2-40: (65) Escape wciśnięty w oknie 3D podczas bitwy nie zamyka panelu miasta; (66) na układzie Dvorak, z fokusem w oknie 3D, klawisze panelu miasta będące też klawiszami kamery lub tempa nie zmieniają miasta.

## KONTEKST
- Web, pin 07d2fbd72 (tylko git show): gra/src/ui/cityUxFrame.ts:119-152 (nawigacja), :271 (pushOverlay 'city-panel'), ui/escapeOverlayStack.ts (cały), battle/battleScene.ts (czy bitwa słucha Escape: pushOverlay i keydown; ustawienia, szczegóły bitwy, ekran końca), main.ts:43908-43930.
- Port: src-tauri/src/gpu3d/window_keys.rs (MapKey::from_payload, route, city_panel_open), camera.rs (switches_city, city_panel_takes, is_main_key), runtime.rs (publish_guards), src-tauri/frontend-v2/public/map3d/input.js (isGameKey, isWindowKey, toMainCopy, cameraKey, isBattleKey), src-tauri/frontend-v2/src/controller/{mapWindowKeys.ts,cityPanelHost.ts,cityPanelMount.ts}, testdata/battle-city-keys.json (pole webCity: 3 kroki z różnicą) i gen-battle-city-keys.cjs, runs/R-CLAUDE-R3D-D2-BITWA-STRZALKI-PANEL-MIASTA-20261224/tabela-strzalki.md.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Z pinu ustal: co zamyka Escape w bitwie, gdy pod nią otwarty jest panel miasta, i w jakiej kolejności (stos nakładek); co robi Escape w bitwie bez panelu miasta; co robi drugi Escape; czy Escape po zamknięciu panelu odznacza jednostkę. Wypisz wszystkie układy, na których klawisz panelu jest też klawiszem kamery, tempa (V), pasków (H) lub pauzy (P).

## GOAL
Otwarty panel miasta reaguje na Escape, strzałki, przecinek i kropkę z okna 3D dokładnie jak w web, także podczas bitwy i na każdym układzie klawiatury.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-klawisze.md: klawisz × układ × fokus (main, okno 3D) × panel (otwarty, zamknięty) × bitwa (jest, nie ma) → web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Bitwa i otwarty panel: Escape z okna 3D zamyka panel raz i nic poza nim (bitwa trwa, zaznaczenie jak w web). Bez panelu Escape w bitwie robi to samo co w web i nie odznacza jednostki na mapie pod bitwą, jeśli web tego nie robi.
3. Klawisze z krokami webCity zmieniają miasto dokładnie raz i nadal nie ruszają kamery ani tempa; pole webCity znika z fixture, bo różnicy już nie ma.
4. Jedno wciśnięcie daje w main najwyżej jedno zdarzenie dla panelu i jedno dla kamery; bez otwartego panelu dodatkowa kopia nic nie robi (także B, F, G, M i N na innym układzie).
5. Escape i zmiana miasta z okna main działają bez zmian; ekran końca bitwy i okno „miasto czy jednostka” zachowują pierwszeństwo jak w web.
6. Test od prawdziwego input.js przez Rust do prawdziwego main.ts (wspólny fixture z generatora na kodzie pinu); czerwienieje po cofnięciu zmian. Istniejące testy nie usunięte ani nie osłabione.
7. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/{window_keys.rs,camera.rs,battle_camera.rs}, src-tauri/src/gpu3d/runtime.rs i mod.rs (tylko droga klawiszy i testy; zmiany jak najmniejsze), src-tauri/src/gpu3d/testdata/**, src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/*.test.mjs, src-tauri/frontend-v2/src/controller/mapWindowKeys.ts i testy, src-tauri/frontend-v2/src/main.*.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PANEL-MIASTA-ESC-DVORAK-20261225/**.
NIE: scene.rs, map_ui.rs, siege_lead.rs, panel_window.rs, battle_panels.rs, lib.rs, main.ts, renderer, rust-port/, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-panel-esc, baza 91ddc821fc59a7fa2d3b8ed4cdad3c4451a87b25 (wip). Zakres liczony względem niej. Równolegle D2-35+56 (claude-wip/d2-mapa-ui: main.ts, scene.rs, runtime.rs, mod.rs, camera.rs, main.cityPanel.test.mjs) i D2-52B+41 (claude-wip/d2-minimapa-tempo: panel_window.rs, battle_panels.rs, battle_camera.rs, siege_lead.rs, runtime.rs, mod.rs), oba wejdą na wip wcześniej: wypisz próbne scalenie (git merge-tree) z oboma. Nowe testy umieszczaj w osobnych plikach lub blokach, żeby nie kolidowały z dopisami w siege_tests.rs i main.cityPanel.test.mjs.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wiadomości dla Rust mają pochodzić z prawdziwego input.js, a oczekiwane wyniki z kodu pinu uruchomionego w generatorze, nie z ręcznie wpisanych danych. Test Escape bez trwającej bitwy albo bez otwartego panelu niczego tu nie dowodzi.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check i kroki frontend-v2.yml podane niżej. git diff --check.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO).

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PANEL-MIASTA-ESC-DVORAK-20261225/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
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

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-panel-esc-fc → integracja orkiestratora.
