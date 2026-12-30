# DISPATCH R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225 (dział D2 OKNO, pozycja D2-52 węzeł C)
TEMAT: R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225 · RUNDA: 1/5 · DATA: 2026-12-25 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Okno paneli nad bitwą (węzły A i B) pokazuje mur, siły, minimapę i tempo. W web gracz widzi w trakcie walki jeszcze trzy rzeczy, których w porcie nie ma: znacznik pauzy, liczby obrażeń nad oddziałami i kartę oddziału pod kursorem.

## KONTEKST
- Web, pin 07d2fbd72 (tylko git show gra/src/battle/battleScene.ts): pauza :2898-2915 (pauseHud), :3036-3055 (_topPauseBadge), :10922-10928 (_togglePause); liczby :9940-9972 (_spawnDamageLabel), :7814-7832 (_spawnWallLabel), :9366-9385 (_tickFloatLabels, worldToScreen), battleLossTextColor; karta :12004-12160 (_onCanvasHoverMove, HOVER_TOOLTIP_MS = 300, _unitTooltipHtml, _unitPostawaLabel, _unitRoleLabel, _pickUnitAtScreen), ukrywanie na ekranie końca (_setBattleChromeForEndScreen :10631).
- Port: src-tauri/src/gpu3d/{panel_window.rs,battle_panels.rs,siege_lead.rs,battle.rs,battle_camera.rs}, src-tauri/frontend-v2/src/battlePanels/**, src/ui/{battleMinimap.ts,siegeHud1E.ts,battleHudTheme.ts}, locales/*/battle-panels.ftl; rust-port/renderer/src/battle/dynamics.rs (FloatLabel: dane i pozycja liczb gotowe, okno ich nie używa); runs/R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224 i R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224 (tabele, próby, skrypty Chromium).

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Z pinu: kiedy każdy z elementów jest widoczny w szturmie prowadzonym automatycznie, co je chowa (przeciąganie, przewijanie do wyniku, ekran końca), jaki tekst i kolor. Porównaj dwa sposoby pokazania liczb obrażeń, które ruszają się co klatkę: strona paneli dostaje pozycje co klatkę albo dostaje raz początek i sama liczy ruch z kamery. Zmierz koszt i wybierz ten, który daje obraz jak w web bez opóźnienia względem pola bitwy; uzasadnij.

## GOAL
W trakcie szturmu gracz widzi nad oknem 3D znacznik pauzy, liczby obrażeń przy trafionych oddziałach i kartę oddziału pod kursorem, takie jak w web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-warstwa-c.md: każdy element, każde pole karty, każdy warunek pokazania i ukrycia → web (plik:linia) → źródło w porcie (plik:linia) → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Pauza (klawisz P i przycisk): oba znaczniki web pojawiają się i znikają w tej samej klatce co stan pauzy.
3. Liczby: każdy cios i trafienie muru daje liczbę o wartości, kolorze, miejscu, czasie życia i ruchu jak w web, także w pauzie i przy każdej prędkości; przy przewijaniu do wyniku nie powstają. Podążają za kamerą.
4. Karta: pojawia się po 300 ms nad oddziałem, idzie za kursorem, znika po zejściu, przy przeciąganiu, na minimapie i na ekranie końca; treść z danych silnika, pole bez źródła pominięte lub „brak danych”, bez zmyślania. Tekst PL i EN przez Fluent.
5. Żaden z tych elementów nie zabiera myszy ani klawiszy (web: pointer-events none); klik, kółko, przeciąganie i klawisze pod nimi działają na bitwę.
6. Wybór oddziału pod kursorem zgodny z web na tych samych danych (liczby z kodu pinu), także po ruchu kamery i dla oddziału w ruchu.
7. Koszt: dane idą najwyżej raz na klatkę i tylko po zmianie; koszt klatki z wieloma liczbami zmierzony (z nazwą maszyny). Znika wszystko z końcem bitwy, przy nowej grze i wczytaniu; brak narastania elementów strony po długiej bitwie.
8. Testy: prawdziwy szturm w Rust → fixture → prawdziwa strona paneli w jsdom i Chromium obok web z pinu (DOM, położenie, styl). Czerwienieją po cofnięciu. Istniejące testy nie usunięte ani nie osłabione.
9. Bramki zielone. Kompilacja Windows: NIESPRAWDZONE, wskazać krok CI.

## ALLOWLISTA
src-tauri/src/gpu3d/{panel_window.rs,battle_panels.rs,siege_lead.rs,state_event.rs,siege_tests.rs}, najwyżej jeden nowy plik w src-tauri/src/gpu3d/, src-tauri/src/gpu3d/{battle.rs,battle_camera.rs} (tylko odczyt oddziału pod kursorem i liczb), src-tauri/src/gpu3d/runtime.rs i mod.rs (tylko przekazanie danych i testy; zmiany jak najmniejsze), src-tauri/src/gpu3d/testdata/**, src-tauri/frontend-v2/src/battlePanels/**, src-tauri/frontend-v2/src/ui/battleHudTheme.ts (tylko brakujące style z pinu), battle-panels.html, locales/{pl,en}/battle-panels.ftl, src-tauri/frontend-v2/tools/*.json i tools/i18n/kod-en-dopuszczenia.tsv (tylko wymagane wpisy), testy tych modułów, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225/**.
NIE: scene.rs, map_ui.rs, lib.rs, capabilities, main.ts, public/map3d/input.js, renderer, rust-port/, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-warstwa-c, baza a9afba44e207a889fa44c4cb6da33debf9a86dfe (scalenie lokalne: wip 38e8e9e92670a0f6cf8d06c431334b120f4475d9 i niescalone D2-52B+41 37bb6c453a). Zakres liczony względem niej. Równolegle D2-92+23 (claude-wip/d2-pixelratio: runtime.rs, battle.rs, present.rs), D2-18+86 (claude-wip/d2-awaria-gpu: runtime.rs, mod.rs, present.rs) i D2-24+25+87 (rust-port-wip/claude-d2-nastepna-armia-fc 98ca233b01: runtime.rs, state_event.rs): wypisz próbne scalenie (git merge-tree) z każdą.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Element widoczny na stronie otwartej samej w przeglądarce nie dowodzi, że trafia nad właściwy oddział: porównaj położenie z rzutem kamery liczonym kodem pinu. Xvfb nie potwierdza pulpitu gracza ani Windows. Nie zgłaszaj zera opóźnienia bez pomiaru.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check, npm run build do katalogu poza repo i kroki frontend-v2.yml podane niżej. git diff --check.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Aplikacji gry nie uruchamiaj; wolno uruchomić tylko własną aplikację próbną pod Xvfb i po pomiarze zakończyć własne procesy. Nie instaluj pakietów systemowych. W katalogu runu żadnego pliku o nazwie Cargo.toml. Pliki pomocnicze zapisuj wyłącznie w worktree tematu lub w katalogu logów podanym niżej.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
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
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-warstwa-c-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/5 (2026-12-30): wpis w rejestrze danych testów (D5-82)
Final Control rundy 1: PASS-WITH-NOTES, bez wymaganych poprawek (e8fd58f1b8). Na scaleniu z wip 5f18d6efd7 jedyna czerwona bramka: testdata-gen-testy. Rejestr src-tauri/frontend-v2/tools/testdata-gen.registry.json nie zna testdata/battle-layer.json ani gen-battle-layer.mjs.
Zadanie: scal (git merge --no-ff, bez przebazowania) lokalny origin/rust-port-wip/civ3-claude-20261220 i opisz oba pliki w rejestrze zgodnie ze stanem faktycznym (generators z prawdziwym poleceniem i trybem, jeśli generator odtwarza plik bajt w bajt; inaczej manual/excluded z prawdziwym powodem po angielsku). Testu rejestru nie osłabiaj; jeśli test widzi tylko gen-*.cjs, możesz zmienić rozszerzenie generatora na .cjs albo opisać go tak, jak test wymaga. Rejestr dopisany do allowlisty. Kodu gry nie zmieniaj.
Kryterium: testdata-gen-testy zielone z wpisem i czerwone bez niego; node tools/bramki-przed-push.mjs kod 0; gpu3d --lib, front, clippy, KOD-EN zielone na scalonym drzewie (RUSTUP_TOOLCHAIN=1.100.1); git merge-tree z wip bez konfliktu; żaden test nie usunięty ani nie osłabiony. Istniejących commitów nie przepisuj. Stopka jak w poleceniu roli, bez nazwy modelu.
