# DISPATCH R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224 (dział D2 OKNO, pozycja D2-52 węzeł B razem z D2-41)
TEMAT: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
D2-52A dał przezroczyste okno paneli nad map3d i panele „mur” i „siły”. Kolejny panel w web to minimapa bitwy z rzędem Tempo; pozycja D2-41 wymaga, żeby minimapa przesuwała kamerę bitwy. W porcie nie ma ani panelu, ani przesuwania.

## KONTEKST
- Web, pin 07d2fbd72: gra/src/battle/battleMinimap.ts (drawBattleMinimap, minimapPixelToTile, MINIMAP_W/H), battleScene.ts: _buildMinimapOverlay (ok. :11760-11885, przyciski tempa, przeciąganie i klik), _syncTempoPanelHighlight, _syncMinimapPhaseChrome, _syncMinimapPosition, _collectMinimapData, _drawMinimap (:9260, :9287, kiedy rysowana), _adjustSpeedIdx, _togglePause, _toggleManualMode, SPEED_STEPS, TEMPO_PANEL_W; style applyTempoMinimapOuterPanel1E, applyTempoRow1E, applyTempoBtn1E, applyMinimap1E, TEMPO_SVG.
- Port: src-tauri/src/gpu3d/panel_window.rs (okno, prostokąty wejścia, guard komend), battle_panels.rs (dane), battle_camera.rs (cel kamery, ograniczenia), siege_lead.rs (V, P, H, prędkość, pauza), frontend-v2/src/battlePanels/**, src/ui/siegeHud1E.ts, locales/*/battle-panels.ftl; runs/R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224 (tabela-warstwa.md, 10-operator-r1.md, proba/, chromium-panele.mjs).

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Z pinu: co jest widoczne w bitwie prowadzonej automatycznie i w rozstawianiu; kiedy minimapa jest rysowana od nowa; co robi klik, próg 6 px, przeciąganie i puszczenie poza panelem; czy _applyCamera ogranicza cel (_clampCamTarget) i czy kolejna klatka go cofa; co klik na panelu robi z klawiaturą. Ustal, które funkcje rzędu Tempo mają odpowiednik w porcie (pauza, prędkość), a które nie (AUTO/ręczne dowodzenie).

## GOAL
W trakcie szturmu gracz widzi w oknie 3D minimapę bitwy z rzędem Tempo jak w web; klik i przeciągnięcie na minimapie przesuwają kamerę bitwy, a przyciski pauzują i zmieniają prędkość.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-minimapa.md: każdy element panelu, każde pole danych, każda akcja i każdy moment widoczności → web (plik:linia) → źródło w porcie (plik:linia) → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA. Przycisk bez działającej funkcji w porcie nie udaje, że działa.
2. Minimapa: teren, jednostki obu stron, mur i prostokąt widoku jak w web na tych samych danych; położenie i rozmiar jak w web przy kilku szerokościach okna i DPI 1 i 2.
3. Klik ustawia cel kamery na polu pod kursorem, przeciąganie przesuwa ją o ten sam wektor co w web, z tym samym progiem i ograniczeniami; prostokąt widoku nadąża za kamerą zmienioną klawiszami, myszą i minimapą. Zgodność z liczbami z kodu pinu.
4. Pauza, Zwolnij, Przyspiesz działają tą samą drogą co klawisze P i V w Rust (jeden stan), z wyglądem aktywnym i wygaszeniem na krańcach drabiny jak w web; zmiana klawiszem odświeża przyciski.
5. Mysz: panel zabiera zdarzenia tylko w swoim prostokącie; przeciąganie zaczęte na minimapie trwa po wyjechaniu poza nią jak w web; obok panelu klik, kółko i klawisze działają na bitwę; fokus klawiatury zostaje w map3d.
6. Bezpieczeństwo: okno battle-panels dostaje tylko te nowe wejścia, których wymaga panel, sprawdzane w Rust po nadawcy i po wartościach; nadal nie może wydać komendy silnika ani innego wejścia map3d. Test odmów.
7. Dane idą najwyżej raz na klatkę i tylko po zmianie; koszt z minimapą zmierzony. Po końcu bitwy, przy ekranie końca, wczytaniu i nowej grze panel znika, a stare wejście jest odrzucane.
8. Testy: prawdziwy szturm w Rust → fixture → prawdziwa strona paneli w jsdom i Chromium obok panelu web z pinu (DOM, prostokąty, piksele minimapy); droga powrotna strona → Rust → kamera. Czerwienieją po cofnięciu. Próba okien pod Xvfb jak w węźle A: klik i przeciągnięcie na minimapie dochodzą do modułu okna, klik obok do map3d.
9. Wcześniejsze testy zielone, żaden nie usunięty ani osłabiony. Bramki zielone. Kompilacja Windows: NIESPRAWDZONE, wskazać krok CI.

## ALLOWLISTA
src-tauri/src/gpu3d/{panel_window.rs,battle_panels.rs,battle_camera.rs,siege_lead.rs,state_event.rs,siege_tests.rs}, src-tauri/src/gpu3d/runtime.rs i mod.rs (tylko dane i wejście panelu oraz testy), src-tauri/src/gpu3d/testdata/**, src-tauri/src/lib.rs i src-tauri/capabilities/battle-panels.json (tylko, jeśli nowe wejście tego wymaga; wtedy bramka bridge_contract), src-tauri/frontend-v2/src/battlePanels/**, src-tauri/frontend-v2/src/ui/battleMinimap.ts (nowy, przeniesiony 1:1) i ui/battleHudTheme.ts (tylko brakujące style z pinu), battle-panels.html, locales/{pl,en}/battle-panels.ftl, src-tauri/frontend-v2/tools/*.json (tylko wpisy wymagane przez bramki), testy tych modułów, tools/bramki-przed-push.map.json i tools/i18n/kod-en-dopuszczenia.tsv (tylko wymagane wpisy), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224/**.
NIE: scene.rs, battle.rs, renderer, rust-port/, main.ts, public/map3d/input.js, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-minimapa-tempo, baza 79490b82ba4dd2f8bfa8664f2b966adf4683c527 (scalenie lokalne: wip 25752064e995bd1c5dfb930d3f8675d9911cc7c9 i niescalone D2-39 31f3f16aaa). Zakres liczony względem niej. Równolegle D2-35+56 (claude-wip/d2-mapa-ui: main.ts, scene.rs, runtime.rs, mod.rs) i D2-63+64 (claude-wip/d2-mysz-przewijanie: input.js, cameraKeys.ts, camera.rs, battle_camera.rs, informacja o bitwie dla main): wypisz próbne scalenie (git merge-tree). Zmiany w runtime.rs i mod.rs jak najmniejsze.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Strona paneli otwarta sama w przeglądarce nie dowodzi, że klik dojdzie do kamery w grze: potrzebny jest test drogi powrotnej w Rust i próba prawdziwego okna z obszarem wejścia. Liczby kamery mają pochodzić z kodu pinu, nie z przepisanego wzoru. Xvfb nie potwierdza pulpitu gracza ani Windows.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check, npm run build do katalogu poza repo i kroki frontend-v2.yml podane niżej. git diff --check.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Aplikacji gry nie uruchamiaj; wolno uruchomić tylko własną aplikację próbną pod Xvfb i po pomiarze zakończyć własne procesy. Nie instaluj pakietów systemowych. W katalogu runu żadnego pliku o nazwie Cargo.toml.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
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

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-minimapa-tempo-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/5 (2026-12-24): scalenie z D2-35+56 i aktualnym wip
Final Control rundy 1: PASS-WITH-NOTES, kod bez zarzutów. Gałąź koliduje z D2-35+56, który wchodzi pierwszy.
Zadanie: scal (git merge --no-ff, bez przebazowania) commit 4edaf8e8ef (claude-wip/d2-mapa-ui, runda 3), a potem lokalny origin/rust-port-wip/civ3-claude-20261220. Konflikt w src-tauri/src/gpu3d/siege_tests.rs: zachować testy obu stron w całości.
Sprawdź i pokryj testem zachowania łączone: otwarcie panelu miasta nad bitwą nie zmienia minimapy bitwy, a mapUi nie jest przyjmowany z okna battle-panels także po dodaniu jego nowych wejść; nowa gra i wczytanie podczas przeciągania minimapy.
Kryterium: kryteria rundy 1 i testy obu stron zielone na scalonym drzewie, żaden test nie usunięty ani nie osłabiony, próbne scalenie z wip bez konfliktu, komplet bramek (RUSTUP_TOOLCHAIN=1.100.1), check-new-code-en.mjs z bazą wip kod 0.
Allowlista: jak w rundzie 1 oraz pliki wchodzące samym scaleniem i testy tych połączeń w src-tauri/src/gpu3d/** i src-tauri/frontend-v2/src/**/*.test.mjs.
Stopka commita dokładnie jak w poleceniu roli, bez nazwy modelu. Próby okien pod Xvfb nie trzeba powtarzać, jeśli scalenie nie zmienia panel_window.rs.

## DOPISEK, RUNDA 3/5 (2026-12-25): samo scalenie z D2-35+56 r4 i wip
Final Control rundy 2: kod i testy bez zarzutów, ale gałąź kolidowała z wip po wejściu D1-52. Historia gałęzi została uporządkowana (stopki bez nazwy modelu, drzewo identyczne), dzięki czemu starsza wersja D2-35+56 jest teraz przodkiem obu stron.
Zadanie: scal (git merge --no-ff, bez przebazowania) b1d2b1c387b852a2dd39185616b6c16fe0925cd9 (D2-35+56 po Final Control rundy 4, wchodzi na wip jako pierwszy), a potem lokalny origin/rust-port-wip/civ3-claude-20261220. Próbne scalenie pokazuje konflikt tylko w src-tauri/src/gpu3d/runtime.rs: części map_ui, build_ghost i set_build_mode bierz z D2-35+56, zachowaj zmiany minimapy (odczyt paneli po ruchu kamery, canvas_of, take_panels, wejście panelu). Trybu budowy nie rozwiązuj drugi raz.
Na wip są też D2-63+64 (przyciski myszy, sygnał map3d://battle) i D2-65+66 (Escape i klawisze panelu miasta w bitwie): sprawdź, że przeciąganie minimapy z drugim przyciskiem zachowuje się jak w web (zdarzenia pointer) i że Escape z otwartym panelem miasta nad bitwą nie zmienia minimapy ani tempa. Brakujący test dopisz.
Kryterium: kryteria rund 1 i 2 i testy wszystkich stron zielone na scalonym drzewie, żaden test nie usunięty ani nie osłabiony, git merge-tree z wip bez konfliktu, komplet bramek (RUSTUP_TOOLCHAIN=1.100.1), KOD-EN kod 0.
Stopka commita dokładnie jak w poleceniu roli, bez nazwy modelu. Commitów już istniejących nie przepisuj.
