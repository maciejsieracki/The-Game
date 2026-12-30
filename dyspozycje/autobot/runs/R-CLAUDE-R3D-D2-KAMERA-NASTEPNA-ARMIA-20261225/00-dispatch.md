# DISPATCH R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225 (dział D2 OKNO, pozycje D2-25, D2-24 i D2-87)
TEMAT: R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225 · RUNDA: 1/5 · DATA: 2026-12-25 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Trzy braki w podążaniu kamery za jednostkami: (25) po marszu, który wyczerpał ruch, port nie przechodzi do następnej armii; (24) skok kamery po ruchu ma wynikać z numeru ruchu (last_player_move.seq), nie z porównania klatek; (87) po wyprodukowaniu jednostki nikt nie woła onUnitSpawned, więc kamera do niej nie leci.

## KONTEKST
- Web, pin 07d2fbd72 (tylko git show gra/src/main.ts): :44193-44204 (koniec animacji: warunki i cycleToAdjacentPlayerUnit(finishedId, 1)), :7285-7328 (kolejki i cykl, pusta kolejka odznacza), :7107-7112 (focusCameraOnUnit, zoom bez zmian), :14979-15020 (afterPlayerUnitSpawned, w tym wyjątki: stos na heksie, marsz do wodza), wywołania :4522, :15020, :39873, :31541 (krok marszu wieloturowego), :26120 (zwiedzanie).
- Port: src-tauri/frontend-v2/src/controller/cameraFocus.ts (onUnitDone, onUnitSpawned, onMarchStep: gotowe, nie wołane z main), cameraFocusPanels.ts (cycleUnit, kolejka), main.ts, controller/{mapStateEvents.ts,mapWindowKeys.ts}; src-tauri/src/gpu3d/{arrival.rs,state_event.rs,move_anim.rs,map_click.rs}, runtime.rs:400-410 (seen_move_seq), runs/R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224 (tabela-dojscie.md).

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Sprawdź w kodzie, co z D2-24 jest już zrobione (seen_move_seq w runtime.rs i move_anim.rs); jeśli wszystko, zapisz ZAMKNIĘTE z dowodem i nie zmieniaj kodu. Ustal, skąd main ma wiedzieć: że zaznaczona jednostka właśnie doszła (nie: że stan się odświeżył), czy zostało jej ruchu, czy ma dalszy plan marszu, oraz która jednostka jest nowa po turze.

## GOAL
Po marszu, który wyczerpał ruch, i po wyprodukowaniu jednostki okno 3D samo zaznacza właściwą armię i przenosi do niej kamerę dokładnie wtedy, gdy robi to web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-kamera-armia.md: każda sytuacja (dojście z resztą ruchu, bez ruchu, z dalszym planem, bez następnej armii, ruch innej jednostki, cywil, bitwa, otwarty panel miasta lub okno modalne, koniec tury w trakcie, nowa jednostka sama na heksie, w stosie, idąca do wodza, kilka nowych naraz) → web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Dojście bez ruchu i bez planu: następna armia z ruchem zaznaczona, kamera na niej, zoom bez zmian; skok dopiero po zakończeniu animacji, raz na marsz. Bez następnej armii zaznaczenie znika jak w web.
3. Skok nie następuje po odświeżeniu stanu bez marszu, po wczytaniu gry, po nowej grze ani po marszu jednostki, która nie jest zaznaczona.
4. Nowa jednostka gracza po turze: zaznaczenie i kamera jak w web, z jego wyjątkami. Jeśli silnik nie podaje potrzebnej informacji (np. marsz do wodza, pytanie o połączenie), zapisz BRAK ŹRÓDŁA z nazwą pola dla działu D3 lub D6 i zrób tylko tę część, która jest pewna.
5. Front nie liczy reguł gry (kto ma ruch, kolejność): bierze wartości i kolejkę z tych samych źródeł co Spacja.
6. Test na prawdziwej grze: Rust (rozkaz → animacja → zdarzenie dla main) i prawdziwy main.ts przez wspólny fixture, co najmniej trzy armie, w tym jedna bez ruchu; czerwienieje po cofnięciu zmian. Istniejące testy nie usunięte ani nie osłabione.
7. Bramki zielone.

## ALLOWLISTA
src-tauri/frontend-v2/src/controller/{cameraFocus.ts,cameraFocusPanels.ts,mapStateEvents.ts}, najwyżej jeden nowy plik w src/controller/, src-tauri/frontend-v2/src/main.ts (tylko podłączenie), ich testy i src/main.*.test.mjs, src-tauri/src/gpu3d/{arrival.rs,state_event.rs,move_anim.rs}, src-tauri/src/gpu3d/runtime.rs i mod.rs (tylko przekazanie zdarzenia i testy; zmiany jak najmniejsze), src-tauri/src/gpu3d/testdata/**, tools/i18n/kod-en-dopuszczenia.tsv (tylko wymagane wpisy), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225/**.
NIE: scene.rs, map_ui.rs, build_ghost.rs, camera.rs, window_keys.rs, input.js, siege_lead.rs, lib.rs, renderer, rust-port/, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-nastepna-armia, baza 479f0269ed53dcb9c0ff6982f484d4dee7889569 (wip). Zakres liczony względem niej. Równolegle D2-35+56 (claude-wip/d2-mapa-ui: main.ts, scene.rs, runtime.rs, mod.rs, cameraFocusPanels.ts; wejdzie na wip pierwszy) i D2-65+66 (claude-wip/d2-panel-esc: window_keys.rs, camera.rs, input.js, mapWindowKeys.ts): wypisz próbne scalenie (git merge-tree) z oboma.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wywołanie onUnitDone lub onUnitSpawned wprost w teście niczego nie dowodzi (tak już jest). Dowodem jest marsz rozkazany w silniku i zdarzenie, które z niego wynika. Sprawdź też sytuacje, w których skok NIE może nastąpić.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check i kroki frontend-v2.yml podane niżej. git diff --check.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO).

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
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
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-nastepna-armia-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/5 (2026-12-25): scalenie z D2-35+56 i wip
Final Control rundy 1: kod bez zarzutów. Gałąź koliduje z D2-35+56 (rust-port-wip/claude-d2-mapa-ui-fc @ 9eef965b3d7a5e668ca6e802d7dc7f093694b25b, po Final Control, wchodzi na wip pierwszy) w wierszach importów main.ts i runtime.rs.
Zadanie: scal (git merge --no-ff, bez przebazowania) 9eef965b3d, a potem lokalny origin/rust-port-wip/civ3-claude-20261220 (jest na nim też D2-65+66). Zachowaj obie strony.
Dodatkowo: usuń z src-tauri/src/gpu3d/camera.rs nieużywane po tym temacie MarchPoint i focus_march_start (plik dopisany do allowlisty tylko w tym zakresie); siege_lead.rs zostaw.
Sprawdź i pokryj testem zachowania łączone: przejście do następnej armii nie następuje przy otwartym panelu miasta (stan mapUi) i przy włączonym trybie budowy, jeśli web tak robi (ustal z pinu: isWorldMapUnitMode, main.ts:6733-6753).
Kryterium: kryteria rundy 1 i testy obu stron zielone na scalonym drzewie, żaden test nie usunięty ani nie osłabiony, git merge-tree z wip bez konfliktu, komplet bramek (RUSTUP_TOOLCHAIN=1.100.1), KOD-EN kod 0.
Stopka commita dokładnie jak w poleceniu roli, bez nazwy modelu. Istniejących commitów nie przepisuj.

## DOPISEK, RUNDA 3/5 (2026-12-25): samo scalenie z wip po wejściu D2-52B+41
Final Control rundy 2: PASS. Na wip weszło najpierw D2-52B+41 (minimapa bitwy), z ustaloną z orkiestratorem kolejnością.
Zadanie: scal (git merge --no-ff, bez przebazowania) lokalny origin/rust-port-wip/civ3-claude-20261220. Znane konflikty tylko w src-tauri/src/gpu3d/runtime.rs: importy (canvas_of zostaje, MarchPoint nie wraca) oraz sąsiadujące funkcje send_arrived (ten temat) i panels_event (D2-52B: weź jej aktualną postać z wip).
Sprawdź kolejność zdarzeń w pętli: stan gry, dojście jednostki, panele bitwy; bitwa otwarta w trakcie marszu nadal nie wysyła dojścia, a minimapa bitwy dostaje stan jak przed scaleniem. Brakujący test dopisz.
Znane czerwone na wip, niezależne od tematu: bridge_contract (6 komend save_slots z D3-42, poprawia D3). Nie naprawiaj; potwierdź, że to jedyna przyczyna.
Kryterium: kryteria rund 1 i 2 i testy wszystkich stron zielone na scalonym drzewie, żaden test nie usunięty ani nie osłabiony, git merge-tree z wip bez konfliktu, komplet bramek (RUSTUP_TOOLCHAIN=1.100.1), KOD-EN kod 0. Istniejących commitów nie przepisuj. Stopka jak w poleceniu roli, bez nazwy modelu.

## DOPISEK, RUNDA 4/5 (2026-12-30): wpis next-army.json w rejestrze danych testów
Final Control rundy 3: PASS. Na scaleniu z wip 975ac6912f jedyna czerwona bramka: testdata-gen-testy (nowa z D5-82, node --test tools/testdata-gen.test.mjs w src-tauri/frontend-v2). Rejestr src-tauri/frontend-v2/tools/testdata-gen.registry.json nie zna src-tauri/src/gpu3d/testdata/next-army.json.
Zadanie: scal (git merge --no-ff, bez przebazowania) lokalny origin/rust-port-wip/civ3-claude-20261220 (scala się bez konfliktu) i dopisz next-army.json w sekcji manual, z prawdziwym powodem po angielsku: kto plik odtwarza (gpu3d/arrival.rs) i kto czyta (main.nextArmy.test.mjs). Jeśli plik ma jednak generator lub zapis z testu, opisz go zgodnie ze stanem faktycznym. Testu rejestru nie zmieniaj.
Allowlista tej rundy: ten rejestr oraz runs tematu. Kodu gry nie zmieniaj.
Kryterium: testdata-gen-testy zielone z wpisem i czerwone bez niego; komplet node tools/bramki-przed-push.mjs kod 0; gpu3d --lib, front, clippy zielone na scalonym drzewie; KOD-EN kod 0; żaden test nie usunięty ani nie osłabiony. Istniejących commitów nie przepisuj. Stopka jak w poleceniu roli, bez nazwy modelu.
