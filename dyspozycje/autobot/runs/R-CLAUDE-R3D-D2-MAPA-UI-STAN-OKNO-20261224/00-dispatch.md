# DISPATCH R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224 (dział D2 OKNO, pozycje D2-35 i D2-56)
TEMAT: R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
1. D2-35 (uwaga z D2-4): przy otwartym panelu miasta okno 3D nadal rysuje plakietki; web je chowa.
2. D2-56 (uwaga z D1-40+30): klient ma set_map_ui, ale okno 3D nigdy nie podaje mu stanu interfejsu mapy, więc przyciski szlaków i stref przy minimapie nie działają.
3. Dział D1 (D1-52, puls oblężenia i duchy budowli) potrzebuje w oknie stanu trybu budowy podawanego z main.

## KONTEKST
- Klient: rust-port/client/src/lib.rs:581 (set_map_ui, przeskładanie ramki z pamięci, bez pytania silnika). Stan: MapUiState w rust-port/renderer/src/view/overlays.rs:183-229 (granice, szlaki, robotnicy, is_city_panel_open, city_panel_view_city_id, force_visible_unit_id, hover_stat_chip_city_id, WEB_INITIAL, hide_stat_chips).
- Okno: src-tauri/src/gpu3d/scene.rs (SessionScene, dostęp do klienta), runtime.rs (handle_cmd, map_input, set_hover), camera.rs (WindowInput::SaveFocus i RestoreFocus, city_panel_open), city_panel.rs, plate_pick.rs, mod.rs (gpu3d_input, accept_input).
- Front: controller/cityPanelMount.ts i cityPanelHost.ts (D2-55), controller/cameraFocusPanels.ts (createMinimapHud bez pola layers), ui/minimapHud.ts:62-80 (MinimapLayerHooks) i ui/hud.ts:1588-1700 (rząd zoom: robotnicy, złoża), main.ts.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Web, pin 07d2fbd72 (tylko git show), gra/src/main.ts: :2973-2990 (_cityRenderOpts), :6591-6615 (applyCityPanelWorldView), :15335-15470 (stany początkowe, szlaki, robotnicy, resetMapOverlayToggleDefaults), toggleTerritoryBorderOnMap i restoreTerritoryBorderAfterCityPanel, :15583, :26955-26980 (haki minimapy), :32150 i :32256-32350 (hover plakietki); gra/src/ui/minimapHud.ts:410-440.

## GOAL
Okno 3D zna stan interfejsu mapy z main i pokazuje mapę tak jak web: przy otwartym panelu miasta chowa plakietki, inne miasta, szlaki i robotników, a przyciski granic i szlaków przy minimapie włączają i wyłączają te warstwy.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-mapa-ui.md: każde pole MapUiState i każdy przełącznik mapy z web → web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Jeden kanał main → okno 3D z jednym wspólnym opisem stanu (nie osobna komenda na każde pole), przyjmowany tylko z main i tylko dla bieżącej sesji; nieznane pola, wartości i inne okna są odrzucane, a test pokazuje odrzucenie.
3. Panel miasta otwarty: brak plakietek, widać tylko to miasto, co web pokazuje przez cityPanelViewCityId, granice widoczne niezależnie od przełącznika, szlaki i robotnicy ukryci. Po zamknięciu każdą drogą (przycisk, Esc, klik mapy, wybór jednostki, nowa sesja, ekran błędu nowej gry) mapa wraca do stanu przełączników sprzed otwarcia. Przejście między miastami strzałkami zmienia pokazywane miasto.
4. Przyciski granic i szlaków przy minimapie są w main w miejscu, wyglądzie i z tekstami jak w web (i18n, pl i en) i pokazują aktualny stan; klik zmienia warstwę w oknie 3D. Kiedy klasa „on” odświeża się w web, a kiedy nie, sprawdź i zrób tak samo. Robotnicy i złoża: jeśli main ma już miejsce na te przyciski, tak samo; jeśli nie, BRAK ŹRÓDŁA z opisem. Żadnych przycisków, które nic nie robią.
5. Nowa gra i wczytanie przywracają wartości początkowe web. Stan wysłany przed gotowością sceny lub przed pierwszą ramką nie ginie. Otwarcie okna 3D po ustawieniu przełączników w main daje mapę zgodną z przełącznikami.
6. Zmiana stanu nie pyta silnika i nie wykonuje się, gdy stan się nie zmienił; podaj czas przeskładania na dużej mapie (llvmpipe/CPU, opisane jako takie). Podświetlenie, wybór, trasa, hover plakietki i kamera zostają bez zmian po przełączeniu.
7. Wskazywanie i klik zgadzają się z obrazem: ukryta plakietka nie łapie kursora ani kliknięcia, jak w web.
8. Kanał przenosi też stan trybu budowy dla D1: wyłączony albo włączony z rodzajem (miasto, ulepszenie, cud) i kluczem, tak jak web (buildModeOpen, foundCityMode, activeImprovementKey, activeWonderId). Okno go przechowuje i udostępnia jedną funkcją odczytu z testem; niczego jeszcze nie rysuje, a main wysyła dziś „wyłączony”. Opis dla D1 (nazwa, typ, kiedy się zmienia) w raporcie.
9. Testy: od prawdziwego main.ts (kliknięcie przycisku, otwarcie i zamknięcie panelu) przez wspólny fixture do World w Rust, z oceną prawdziwej ramki lub obrazu offscreen przed i po; czerwienieją po usunięciu wysyłki w main, przyjęcia w Rust i resetu sesji. Bramki zielone; istniejących testów nie usunięto ani nie osłabiono.

## ALLOWLISTA
src-tauri/src/gpu3d/** (scene.rs i runtime.rs jak najmniejsze zmiany; object_batches_with_units bez zmian; present.rs bez zmian), src-tauri/src/lib.rs (tylko jeśli konieczna jest rejestracja komendy), src-tauri/capabilities/** (tylko jeśli konieczne), src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/main.*.test.mjs, src-tauri/frontend-v2/src/controller/{cameraFocusPanels.ts,cityPanelMount.ts,cityPanelHost.ts,mapUiState.ts (nowy)} i ich testy, src-tauri/frontend-v2/src/ui/minimapHud.ts (tylko jeśli odbiega od pinu), locales/**, src-tauri/frontend-v2/tools/dom-harness/** (tylko dostosowanie do nowych elementów; mutacje i18n mają nadal trafiać), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224/**.
NIE: rust-port/ (klient i renderer mają już potrzebne funkcje; brak → BRAK ŹRÓDŁA albo BLOCK z opisem), .github/, gra/.

## IZOLACJA
Worktree i gałąź claude-wip/d2-mapa-ui, baza 931663152128cc2f1c1126e15ac364811db64eb9 (scalenie lokalne: wip ba3ec3814b1d7925b92bbf4bbbdea5101bb00934 i -fc D2-57 e619528a19347ff5e67e31b15f3ca446964d2ed3). Zakres liczony względem niej; temat wejdzie na wip po D2-57. Równolegle D2-52A (claude-wip/d2-warstwa-a: mod.rs, runtime.rs, lib.rs) i D2-60 (claude-wip/d2-code-main: camera.rs, mod.rs, runtime.rs): wypisz próbne scalenie (git merge-tree) z obiema gałęziami. Dział D1 zmienia w tym czasie składanie listy rysowania w scene.rs, runtime.rs i present.rs.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check i kroki frontend-v2.yml podane niżej. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Sam zapis pola w MapUiState nie jest dowodem: dowodem jest zmiana prawdziwej ramki lub obrazu (plakietka, szlak, granica znika i wraca). Test na mapie, na której danej warstwy i tak nie ma, nic nie dowodzi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO).

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).
Gdy temat zmienia src-tauri/frontend-v2 lub locales/, bramkami są też kroki frontend-v2.yml: npm run harness:i18n, npm run typecheck:harness, npm run harness:i18n:mutate (bramki-przed-push ich nie uruchamia).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-mapa-ui-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/5 (2026-12-24): scalenie z D2-52A, D2-60 i D2-40
Final Control rundy 1: PASS-WITH-NOTES, kod tematu bez zarzutów. Gałąź koliduje jednak z tematami wypchniętymi w międzyczasie i jeszcze niescalonymi do wip.
Zadanie: scal (git merge --no-ff, bez przebazowania) commit 7b5c0168219ee1b88aee0be04a5f8802593ec520 (rust-port-wip/claude-d2-strzalki-panel-fc; zawiera też D2-52A 1fadab8a92 i D2-60 2a497e5594) i rozwiąż konflikty:
1. src-tauri/src/gpu3d/mod.rs, parse_input: `mapUi` przyjmowane tylko z main; klawisze z main według `is_main_key()`, nie `is_pan_key()`.
2. src-tauri/src/gpu3d/runtime.rs, komentarz nad `map_input`: zachować treść obu stron.
Poza konfliktami sprawdź zachowania łączone: panel miasta otwarty pod bitwą (stan mapy z mapUi i strzałki z D2-40), okna z D2-52A (okno battle-panels nie może wysyłać mapUi), nowa gra i wczytanie w trakcie bitwy. Test na każde połączenie, którego dziś nie pilnuje żaden test.
Kryterium: wszystkie kryteria rundy 1 i testy obu stron zielone na scalonym drzewie, żaden test nie usunięty ani nie osłabiony, próbne scalenie z rust-port-wip/civ3-claude-20261220 bez konfliktu, komplet bramek z sekcji BRAMKI.
Allowlista: jak w rundzie 1 oraz pliki wchodzące samym scaleniem i testy tych połączeń w src-tauri/src/gpu3d/** i src-tauri/frontend-v2/src/**/*.test.mjs. Zakres własnych zmian liczyć bez treści scalonych gałęzi.

## DOPISEK, RUNDA 3/5 (2026-12-24): tylko reguła KOD-EN
Final Control rundy 2: PASS. W międzyczasie wip dostał blokującą kontrolę języka kodu (code-language.yml). Gałąź ma 3 trafienia, wszystkie w src-tauri/frontend-v2/src/main.cityPanel.test.mjs (oczekiwane polskie teksty UI: „Wróć do kreatora” oraz dwa razy podpowiedzi przycisków minimapy).
Zadanie: dopuść te linie zgodnie z regułą, `i18n-allow: <powód po angielsku>` w tej samej linii albo wpis w tools/i18n/kod-en-dopuszczenia.tsv (najpierw scal wip z lokalnego origin/rust-port-wip/civ3-claude-20261220, --no-ff). Nie zmieniaj oczekiwanych tekstów ani asercji.
Kryterium: node tools/i18n/check-new-code-en.mjs --base <tip wip> --head HEAD daje kod 0; testy frontu i kroki frontend-v2.yml zielone na scalonym drzewie; node tools/bramki-przed-push.mjs kod 0 albo 2 wyłącznie z powodu actionlint. Rust: jeśli scalenie nie daje konfliktu, wystarczy gpu3d --lib raz (Final Control), z RUSTUP_TOOLCHAIN=1.100.1.

## DOPISEK, RUNDA 4/5 (2026-12-25): dopasowanie do D1-52 (jedno źródło trybu budowy)
Final Control rundy 3: PASS. Dział D1 wypchnął D1-52: origin/rust-port-wip/claude-d1-okno-oblezenie-budowa-fc @ 5fbd6b9e039ceca1a2518dce8b48ca452c5ed629 (jest w repozytorium lokalnym; wejdzie na wip przed tym tematem). Oba tematy niosą własny tryb budowy.
Zadanie: scal (git merge --no-ff, bez przebazowania) ten commit i lokalny origin/rust-port-wip/civ3-claude-20261220. Konflikty w src-tauri/src/gpu3d/runtime.rs i scene.rs. Uzgodnione z D1:
1. Jedyne wejście: `mapUi` z main (map_ui.rs). Komunikat `buildMode` (build_ghost::FromMain, BuildDesk, gałąź w accept_input w mod.rs, World::sync_build_mode) znika.
2. Jeden typ: BuildMode z map_ui.rs (Off, Open, City, Improvement { key }, Wonder { key }). Klucza cudu rysowanie nie czyta: pola pod cud nie zależą od wybranego cudu (web main.ts:5210-5214).
3. SessionScene::set_build_mode, build_mode_batches(), BuildView i duchy z D1 zostają. set_map_ui woła set_build_mode; ono trzyma stan i zgłasza przerysowanie. Pole build_mode dodane w tym temacie do scene.rs znika, odczyt idzie ze stanu BuildView.
4. Zachowane własności obu stron: stan wysłany przed sceną swojej sesji czeka na nią, stan starej sesji jest odrzucany, przebudowa sceny (zmiana jakości) i odświeżenie gry nie gubią trybu, nowa sesja zaczyna od Off, ten sam stan nic nie kosztuje.
5. Panel miasta i lista rysowania: shown_batches_with_units musi obejmować także warstwy D1-52 (duchy, podświetlenie pól, puls oblężenia); przy otwartym panelu miasta te warstwy zachowują się jak w web (sprawdź pin, m.in. main.ts:7156).
6. Testy trybu z build_ghost.rs przepiąć z komunikatu `buildMode` na `mapUi`, bez utraty przypadków. Nowy test całej drogi: mapUi → tryb → duch w obrazie, od wspólnego fixture z main.
Kryterium: kryteria poprzednich rund i testy D1-52 zielone na scalonym drzewie, żaden test nie usunięty ani nie osłabiony (przepięte wymienić z nazwy), próbne scalenie z wip bez konfliktu, KOD-EN kod 0, komplet bramek z RUSTUP_TOOLCHAIN=1.100.1.
Allowlista: jak dotąd oraz src-tauri/src/gpu3d/build_ghost.rs, mod.rs, runtime.rs, scene.rs w zakresie punktów 1-6 i pliki wchodzące samym scaleniem.
To przedostatnia runda (limit 5): przed oddaniem uruchom pełne gpu3d --lib i clippy na ostatecznym commicie.
Stopka commita dokładnie jak w poleceniu roli, bez nazwy modelu.
