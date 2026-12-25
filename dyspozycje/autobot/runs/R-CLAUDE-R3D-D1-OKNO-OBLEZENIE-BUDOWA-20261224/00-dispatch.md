# DISPATCH R-CLAUDE-R3D-D1-OKNO-OBLEZENIE-BUDOWA-20261224 (dział D1 RENDERER, poz. 52 OKNO-OBLEZENIE-BUDOWA)
## WYZWALACZ
Final Control D1-29+32 wykazał, że renderer umie narysować znaczniki oblężenia, warstwę pod kopalnię i duchy budowli, ale okno map3d ich nie używa: znaczniki oblężenia stoją nieruchomo, a trybu budowy na mapie nie widać. Modele, warstwy i sceny porównawcze są już na wip.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web (gra/src/main.ts, pin 07d2fbd72):
- pulsowanie: 44270-44273 (`siegeMarkerRenderer.pulse(now)`, tylko gdy jakieś miasto jest `oblegane`), sync 17521-17527, `render/siegeMarker.ts`;
- podświetlenie: `refreshBuildHighlight` 16349-16396 (miasto, cud, ulepszenie; kopalnia ZASTĘPUJE krążek warstwą jasnoniebieską), warstwa kopalni 15540-15564, sprzątanie 16399-16403;
- duchy: 15816-15863, wybór ducha z najechania `handleBuildModeHover` 15865 i dalej.
Port: `models/misc/siege.rs` (SiegeMarkerRenderer::sync 543, pulse 611), `improvements/ghost.rs` (improvement_ghost, city_ghost), `models/misc/build_highlight.rs` (filter_build_highlight_hexes), warstwy ze scen `siege` i `build_highlight` (tests/web_compare_marks/mod.rs); okno: `src-tauri/src/gpu3d/scene.rs` (city_alert_batches 649, set_hover_hex), `runtime.rs` (set_hover 695). Engine ma już ui.build_mode_open i active_improvement_key w rust-port/engine/src/domain/render_frame.rs (1173 i dalej) i liczy tam gałąź podświetlenia budowy: sprawdź, co z tego klatka już niesie, zanim dodasz nowe wejście.
Ustalenia z działem D2 (wiążące):
  Ustalenia z D2, 2026-12-24 13:15 UTC (do dispatchu D1-52):
  - Okno nie zna trybu budowy. Heks pod kursorem: World::set_hover (gpu3d/runtime.rs:695), SessionScene::hover_hex(). Pierwsze miasto: map_click.rs:255-326, is_awaiting_first_city. RenderUiParams.buildModeOpen i activeImprovementKey istnieją w moście, okno ich nie wypełnia.
  - Podział: D1 rysuje z wejścia „tryb + heks” z testami; stan z main dostarcza D2 (poz. 59, 9, 11 lub 56).
  - D2-52A zmienia mod.rs, runtime.rs, siege_lead.rs, siege_end.rs, siege_tests.rs, state_event.rs, battle_panels.rs, panel_window.rs, lib.rs, Cargo.*. D2-55: city_panel.rs, map_click.rs, city_pick.rs, state_event.rs, mod.rs, runtime.rs (małe).
  - build_ghost.rs jako nowy plik OK; w runtime.rs tylko krótkie wywołania obok set_hover i rysowania obiektów, bez przebudowy World::click, handle_cmd, tick_frame.
  - D2-49 (scene.rs, map_object_rules) czeka na D1-26: dać znać, gdy wejdzie.
## NAJPIERW
(a) Co okno robi dziś przy oblężeniu (czy znacznik pulsuje, skąd bierze czas) i co z podświetlenia budowy już trafia do klatki (plik:linia). (b) Tabela z weba: tryb (brak, miasto, cud, zwykłe ulepszenie, kopalnia) × heks (poprawny, niepoprawny, poza mapą) → co jest rysowane: krążki, warstwa kopalni, duch, barwa ducha. (c) Lista danych wejściowych, które musi podać main (D2), a których okno nie zna.
## GOAL
Okno map3d pokazuje pulsujące znaczniki oblężenia oraz podświetlenie i duchy trybu budowy tak jak web, gdy dostanie tryb i heks pod kursorem.
## KRYTERIA KOŃCA
1. Znaczniki oblężenia w oknie pulsują tym samym wzorem i tym samym czasem co w webie, tylko gdy jest oblegane miasto; test okna bierze dwie chwile i porównuje wartości z webowym wzorem, a po usunięciu pulsowania czerwienieje. Bez obleganego miasta okno nie rysuje dodatkowych klatek i nie przebudowuje partii.
2. Nowe wejście „tryb + heks” (src-tauri/src/gpu3d/build_ghost.rs) daje dokładnie to, co tabela z (b): test dla każdego wiersza tabeli (obecność, heks, przezroczystość, barwa poprawny/niepoprawny), w tym kopalnia zamiast krążka i droga połączona z realnymi sąsiadami.
3. Duch i warstwy znikają przy wyjściu z trybu, zmianie wyboru, zejściu kursora z mapy, nowej sesji i w bitwie, jak w webie. Podświetlenie liczy się tylko przy zmianie wyboru, a duch tylko przy zmianie heksu (licznik przebudów), nigdy w każdej klatce.
4. Dowód obrazowy z drogi okna: klatka z duchem i warstwą kopalni oraz klatki oblężenia w dwóch chwilach, narysowane kodem okna, obejrzane; bez wejścia od main okno rysuje identycznie jak przed zmianą (piksele albo równość listy partii).
5. Raport zawiera krótki opis dla D2: jakie wywołanie z jakimi polami ma wykonać main i kiedy.
6. Klatki web_compare bez zmian; jeśli zmienia się rust-port/renderer/src poza dopisaniem eksportu, uruchom całą listę scen w medium i high i porównaj bajtowo z bazą.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test wołający funkcję renderera zamiast drogi okna (SessionScene, World, lista rysowania) nie dowodzi, że okno coś pokazuje. Nie nazywaj funkcji dostępną dla gracza, dopóki main nie podaje trybu: napisz wprost, co jest niewidoczne do czasu pracy D2.

## REGUŁA WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24, zasada 13 w CLAUDE.md na claude/rust-sivvrn)
Jeśli masz pytanie, najpierw sprawdź w kodzie gry webowej (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show i git grep w gra/src), czy nie ma rozwiązania i konkretnego sposobu działania. Jeśli jest, przyjmij je tak jak w wersji webowej, bez pytania, i zapisz w raporcie z plik:linia. Pytanie (DECISION_REQUIRED) zgłoś dopiero, gdy widzisz konflikt, nierozwiązany problem albo coś w webie nie jest przedstawione, lub gdy sprawa jest spoza gry (allowlista, limit rund, uprawnienia, środowisko). Dotyczy to też uwag Final Control oznaczonych jako decyzja człowieka.
## ALLOWLISTA
src-tauri/src/gpu3d/build_ghost.rs (nowy), src-tauri/src/gpu3d/scene.rs, runtime.rs i mod.rs (tylko krótkie wywołania i rejestracja modułu), rust-port/renderer/src/models/misc/siege.rs, build_highlight.rs, improvements/ghost.rs i pliki ich eksportu (tylko to, czego okno potrzebuje, bez zmiany wyglądu), rust-port/renderer/tests/** (testy tematu), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-OKNO-OBLEZENIE-BUDOWA-20261224/.
Równolegle D1-26 zmienia składanie listy partii w scene.rs, runtime.rs i present.rs, a D2-52A oblężenie w runtime.rs i mod.rs: nie przebudowuj World::click, handle_cmd, tick_frame ani składania listy; dokładaj własne partie jednym wywołaniem. Pliki poza listą (client, view-model, engine, most) = BLOCK z opisem, czego brakuje.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-okno-oblezenie-budowa, baza 356e5aeca3e5c6a8535886ea53f236130a96d074 (wip + D1-37+38+46, 56 scen). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
src-tauri --features gpu3d: clippy --all-targets -D warnings i test --lib; z rust-port/renderer: cargo test bez cech, a po zmianie w renderer/src także z gpu (--test-threads=1), clippy -D warnings (oba), fmt --check; rust-port/client cargo test; cargo +1.88 check zmienionych crate'ów; node tools/bramki-przed-push.mjs --plan i bramki szybkie; git diff --check. Clippy i fmt uruchamiaj jako cargo +1.100.1 (wersja z CI).
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Zmiana progu lub decyzja produktowa = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-oblbud, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.
