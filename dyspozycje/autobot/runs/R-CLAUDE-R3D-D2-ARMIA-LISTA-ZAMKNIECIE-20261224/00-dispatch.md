# DISPATCH R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224 (dział D2 OKNO, pozycja D2-47)
TEMAT: R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora z 2026-12-24 po Final Control D2-30 (uwaga 2): klik w mapę okna 3D nie zamyka listy armii w oknie main, a w web zamyka.

## KONTEKST
Klik okna 3D: gpu3d/map_click.rs (ClickTracker, click_order, run_click) i World::click w runtime.rs. Zdarzenia do main: gpu3d/state_event.rs (MainEvent) i city_pick.rs. Main: controller/cameraFocusPanels.ts ma już hideLists(), którego używa tylko controller/cityPick.ts:122 (klik własnego miasta z jednostkami). Pozostałe kliki mapy listy nie zamykają. Odświeżenie z D2-30 (mapStateEvents.ts) listy celowo nie zamyka.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Web, pin 07d2fbd72 (tylko git show): gra/src/main.ts wszystkie wywołania hideArmyListHud i dismissMapOverlayModes (7147, 7154, 7208, 7264, 9708, 32391, 32478) i ich wywołujący; cały mouseup, mousedown i contextmenu mapy (32213-32719); gra/src/ui/armyListHud.ts razem z zamykaniem po kliku poza listą (unbindOutside, ui/hudPanelDismiss.ts: jakie zdarzenie, faza, jakie wyjątki) i stosem Escape (popOverlay).

## GOAL
Klik w mapę okna 3D zamyka listę armii otwartą w oknie main dokładnie wtedy, gdy zamyka ją klik mapy w web; samo odświeżenie stanu jej nie zamyka.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-lista.md: każdy gest mapy (lewy klik w: pusty heks, własną i obcą jednostkę, własne miasto z jednostkami i bez, obce miasto, poza mapę; marsz zaznaczonej jednostki; odmowa silnika; klik podczas animacji ruchu; klik przy zakładaniu pierwszego miasta; przeciąganie mapy; prawy i środkowy przycisk; kółko) → web (plik:linia, zamyka albo nie, którą drogą: mouseup mapy czy klik poza listą) → port (plik:linia) → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Każdy wiersz tabeli, w którym web zamyka listę, zamyka ją w porcie, także gdy klik nie zmienia stanu silnika (dziś nie ma wtedy żadnego zdarzenia). Każdy wiersz, w którym web jej nie zamyka, zostawia ją otwartą.
3. Lista miast i inne panele zamykane w web tą samą drogą (dismissMapOverlayModes): te, które są zamontowane w main portu, zachowują się tak samo; niezamontowane w tabeli jako BRAK ŹRÓDŁA.
4. Zdarzenie map3d://state-changed z ruchu, tury i wczytania nadal nie zamyka listy (testy D2-30 zielone). Klik, który zmienia stan, daje nadal dokładnie jedno odświeżenie; sam sygnał zamknięcia nie czyta silnika.
5. Lista otwarta przez gracza tuż po kliku mapy nie zostaje zamknięta spóźnionym sygnałem tego kliku; opisz kolejność zdarzeń i pokaż ją testem. Sygnał z poprzedniej sesji nie działa na nową.
6. Klik w okno wyboru „miasto czy jednostka” (D2-43, D2-46) i jego zamykanie bez zmian. Bitwa zasłaniająca mapę: klik bitwy nie jest klikiem mapy.
7. Testy od wejścia okna (WindowInput w Rust, wspólny fixture zdarzenia w testdata) do prawdziwego main.ts i DOM listy; czerwienieją po cofnięciu poprawki. Zachowanie zamykania listy w web potwierdzone w Chromium na prawdziwym armyListHud.ts z pinu, o ile da się go zamontować. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/{map_click.rs,state_event.rs,city_pick.rs} i src-tauri/src/gpu3d/testdata/**, src-tauri/src/gpu3d/runtime.rs (tylko World::click, obsługa jego wyniku i testy), src-tauri/src/gpu3d/mod.rs (najwyżej deklaracja modułu), src-tauri/frontend-v2/src/controller/{cameraFocusPanels.ts,mapStateEvents.ts,cityPick.ts} oraz nowy plik controller/ dla tego sygnału, ich testy, src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/*.test.mjs, src-tauri/frontend-v2/src/*.fixture.mjs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224/**.
frontend-v2/src/ui/**: bez zmian (1:1 z web); niezgodność z web zgłoś.
NIE: battle.rs, camera.rs, lib.rs, scene.rs, renderer, engine, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-armia-lista, baza 7cd5238bc6a0df00549abf496a59e2eb5ea4210f (scalenie lokalne: wip c0ff32c1ae089663309794fc6c7a2074fc9de770 oraz gałąź -fc D2-46 b6c86b085ff93b20e6969cb59e98b2e6460d0439). Zakres liczony względem tej bazy; temat wejdzie na wip po D2-46. Równolegle D2-8 (runtime.rs handle_cmd, mod.rs, battle.rs, input.js) i D2-6 (runtime.rs pod cfg(test), mod.rs): wypisz wynik próbnego scalenia (git merge-tree) z claude-wip/d2-bitwa-f i claude-wip/d2-wyciek-resize. Zmiana w runtime.rs ma być jak najmniejsza.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
W web lista i mapa są jedną stroną, więc listę może zamknąć także ogólny klik poza nią, zanim ruszy mouseup mapy: samo dismissMapOverlayModes nie opisuje całego zachowania. Test, który sam woła hideLists, nie dowodzi, że klik z okna 3D tam dochodzi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-armia-lista-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/5 (2026-12-24)
Runda 1: Final Control PASS-WITH-NOTES na f8020368b0. Powód rundy 2: D2-8 (bitwa w oknie 3D) wejdzie na wip przed tym tematem i koliduje z nim w runtime.rs, World::click.
NOWA BAZA: b7f6be4d7cc686bed1781d7d3e87f7217c5f1db1 (lokalne scalenie: wip ef27e2a505661303c596b86caf567e5eb73527e8, -fc D2-46 b6c86b085, -fc D2-8 f09c07a62). Zakres liczony względem niej. ALLOWLISTA jak w rundzie 1 oraz src-tauri/src/gpu3d/siege_tests.rs (tylko oczekiwania dotyczące nowego zdarzenia).
Runda od Obrony, potem Final Control. Dodatkowe kryteria:
8. Gałąź stoi na nowej bazie; World::click ma obie strony: najpierw nacisk (MapMouse::Press), potem cancel_city_pick. Zmiana poza scaleniem tylko tam, gdzie wymagają jej kryteria 9 i 10.
9. siege_tests::a_storm_closes_the_choice_city_or_unit jest na połączonym stanie czerwony (pomiar orkiestratora działu: 222 zielone, 1 czerwony), prawdopodobnie dlatego, że przed otwarciem wyboru przychodzi teraz zdarzenie nacisku mapy. Potwierdź przyczynę z komunikatu testu. Po poprawce test nadal sprawdza dokładną listę i kolejność zdarzeń, razem z naciskiem; nie wolno go osłabić do „zawiera” ani odfiltrować nacisku bez sprawdzenia, że jest go tyle, ile trzeba.
10. Klik w trakcie bitwy w oknie 3D (D2-8) nie daje zdarzenia nacisku; klik po starcie szturmu, zanim okno otworzy bitwę, i pierwszy klik po bitwie dają je jak zwykły klik mapy. Pokaż to testem na prawdziwym szturmie.
11. Wszystkie testy D2-8, D2-30, D2-43 i D2-46 zielone, żaden nie usunięty ani osłabiony; bramki powtórzone na nowej bazie; liczby linii w tabela-lista.md zgodne z kodem po przebazowaniu.
Równolegle D2-44 (claude-wip/d2-szturm-przycisk) stoi na lokalnym scaleniu z tym samym rozwiązaniem konfliktu; wypisz próbne scalenie z nią i z claude-wip/d2-wyciek-resize.
