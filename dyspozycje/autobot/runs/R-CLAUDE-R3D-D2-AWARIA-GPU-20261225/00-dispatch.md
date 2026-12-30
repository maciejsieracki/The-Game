# DISPATCH R-CLAUDE-R3D-D2-AWARIA-GPU-20261225 (dział D2 OKNO, pozycje D2-18 i D2-86)
TEMAT: R-CLAUDE-R3D-D2-AWARIA-GPU-20261225 · RUNDA: 1/5 · DATA: 2026-12-25 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
(18) Nie wiadomo, co robi okno 3D, gdy karta graficzna zniknie w trakcie gry (utrata urządzenia, reset sterownika, uśpienie komputera). (86) Awaria okna 3D zapisuje „2d” w ustawieniach, więc po ponownym uruchomieniu gra zostaje w widoku 2D mimo braku wyboru gracza (uwaga z D2-7).

## KONTEKST
- Web, pin 07d2fbd72 (tylko git show): gra/src/main.ts:15985-16010 (webglcontextrestored: po odzyskaniu kontekstu mapa wraca i gra trwa), three r169 WebGLRenderer (onContextLost, onContextRestore: gra/package.json podaje wersję; kod w node_modules, jeśli jest dostępny), rendering w bitwie: battleScene.ts. Web nie ma widoku 2D ani zapisu wyboru.
- Port: src-tauri/src/gpu3d/surface.rs (SurfacePhase, AttemptOutcome::GiveUp, próby), mod.rs (attempt_surface ok. :380-450, switch_to_2d ok. :612-628, is_available), present.rs (pobranie klatki, błędy powierzchni), runtime.rs (pętla, błędy i jej koniec, LastEvents), src-tauri/src/settings.rs (write_map_view, MapView::effective), lib.rs (get_map_view, set_map_view; bez zmian), src-tauri/frontend-v2/src/controller/mapView.ts.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Spisz każdą drogę awarii: brak adaptera na starcie, brak urządzenia, utrata powierzchni (Lost, Outdated, Timeout), utrata urządzenia w trakcie, brak pamięci, panika wątku, wyczerpane próby; co dziś widzi gracz i co zostaje w ustawieniach. Sprawdź, czego web używa do odtworzenia sceny i co przy tym zachowuje (kamera, zaznaczenie, bitwa).

## GOAL
Po utracie karty graficznej okno 3D samo wraca do gry w tym samym miejscu, a gdy to niemożliwe, gracz dostaje widok 2D tylko na tę sesję, bez zmiany swojego wyboru.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-awarie.md: każda droga awarii → web (plik:linia) → port przed i po (co widzi gracz, co jest w ustawieniach, co z bitwą) → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Utrata urządzenia w trakcie gry: okno tworzy nowe urządzenie i zasoby i rysuje dalej; kamera, zaznaczenie, stan interfejsu mapy i trwająca bitwa są takie same jak przed awarią, a silnik nie dostaje żadnej dodatkowej komendy. Obraz po powrocie równy obrazowi sprzed awarii.
3. Liczba prób odtworzenia jest ograniczona, bez pętli bez końca i bez blokowania wątku głównego; bitwa w tym czasie nie biegnie „w tle” dalej niż w web.
4. Gdy odtworzenie się nie uda albo 3D w ogóle nie działa: okno 3D znika, main przechodzi na 2D i dostaje zdarzenie jak dziś, a zapisany wybór gracza zostaje bez zmian. Następne uruchomienie próbuje 3D od nowa.
5. Zamknięcie okna 3D przez gracza nadal zapisuje „2d” (to jego wybór).
6. Dziennik: jeden zrozumiały wpis na awarię, bez zalewania.
7. Testy: prawdziwe urządzenie wgpu na lavapipe zniszczone w trakcie (device.destroy albo odpowiednik) dla mapy i dla bitwy, obraz przed i po; testy zapisu ustawień dla awarii i dla zamknięcia przez gracza. Czerwienieją po cofnięciu. Istniejące testy nie usunięte ani nie osłabione.
8. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/{surface.rs,present.rs,pacing.rs,mod.rs}, najwyżej jeden nowy plik w src-tauri/src/gpu3d/, src-tauri/src/gpu3d/runtime.rs (tylko obsługa awarii i testy; zmiany jak najmniejsze), src-tauri/src/gpu3d/battle.rs i scene.rs (tylko odtworzenie zasobów GPU, jeśli konieczne), src-tauri/src/settings.rs (tylko jeśli konieczne), src-tauri/src/gpu3d/testdata/**, src-tauri/frontend-v2/src/controller/mapView.ts i jego testy (tylko jeśli konieczne), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-AWARIA-GPU-20261225/**.
NIE: lib.rs, main.ts, input.js, map_ui.rs, build_ghost.rs, renderer, rust-port/, .github/, gra/. Potrzebna zmiana poza listą (np. w rendererze): BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-awaria-gpu, baza 69c8a0421f0d4c20c32104bc925e4982e7ad2ebe (wip). Zakres liczony względem niej. Równolegle D2-35+56 (claude-wip/d2-mapa-ui: scene.rs, runtime.rs, mod.rs; wejdzie na wip pierwszy) i D2-24+25+87 (claude-wip/d2-nastepna-armia: runtime.rs, mod.rs, state_event.rs): wypisz próbne scalenie (git merge-tree) z oboma. Dział D1 zmienia listę rysowania w scene.rs, runtime.rs i present.rs (partie jako Arc), więc zmiany tam jak najmniejsze.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wstrzyknięty błąd „Lost” bez prawdziwego zniszczenia urządzenia nie dowodzi, że obraz wraca. Zielony test bez adaptera GPU (SKIPPED) niczego nie dowodzi: uruchamiaj z REQUIRE_GPU=1. Prawdziwy reset sterownika i uśpienie komputera: NIE_ZMIERZONO.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Zmiana we frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check i kroki frontend-v2.yml podane niżej. git diff --check.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Pliki pomocnicze i wyniki generatorów zapisuj wyłącznie w worktree tematu lub w katalogu logów podanym niżej, nigdy w katalogu głównym systemu.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-AWARIA-GPU-20261225/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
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
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-awaria-gpu-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/5 (2026-12-30): scalenie z D2-24+25+87 i wip
Obrona rundy 1 skończona (52a9a2a1c2), Final Control rundy 1 nie było. Gałąź koliduje z wip i z D2-24+25+87 w src-tauri/src/gpu3d/runtime.rs.
Zadanie: scal (git merge --no-ff, bez przebazowania) najpierw c598ba6e6a7209e110de8f12329c452b74377975 (D2-24+25+87, po Final Control, wejdzie na wip przed tym tematem), potem aktualny lokalny origin/rust-port-wip/civ3-claude-20261220. Zachowaj obie strony, także w kolejności zdarzeń pętli okna (panele bitwy, stan gry, dojście jednostki).
Od wip D5-82: każdy nowy *.json i gen-* w src-tauri/src/gpu3d/testdata wymaga wpisu w src-tauri/frontend-v2/tools/testdata-gen.registry.json (rejestr dopisany do allowlisty). Jeśli po scaleniu testdata-gen jest czerwony tylko przez next-army.json, to znany brak naprawiany osobno w D2-24+25+87 r4: dopisz ten wpis tak samo w sekcji manual (powód po angielsku) i zaznacz to w raporcie.
Kryterium: kryteria rundy 1 i testy wszystkich stron zielone na scalonym drzewie, żaden test nie usunięty ani nie osłabiony, git merge-tree z wip bez konfliktu, node tools/bramki-przed-push.mjs kod 0, gpu3d --lib, clippy, KOD-EN zielone (RUSTUP_TOOLCHAIN=1.100.1). Istniejących commitów nie przepisuj. Stopka jak w poleceniu roli, bez nazwy modelu.
