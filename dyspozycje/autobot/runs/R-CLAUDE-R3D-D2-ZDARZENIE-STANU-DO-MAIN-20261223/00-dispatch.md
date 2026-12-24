# DISPATCH R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223 (dział D2 OKNO, pozycja D2-30)
TEMAT: R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Final Control D2-21 (uwaga): minimapa i lista armii w oknie main nie odświeżają się po ruchu w oknie 3D. Od D2-34 i D2-43 okno 3D samo wydaje rozkazy silnikowi, więc brak jest widoczny przy zwykłej grze.

## KONTEKST
Rozkazy z okna 3D (map_click.rs, runtime.rs run_click i clear_selection) wysyła wątek okna wprost do silnika. engine_command (lib.rs) emituje engine_state_changed tylko dla komend z frontu, a sessionEvents.ts (routeEvent) i tak odrzuca zdarzenia, których requestId nie zna. Panele: controller/cameraFocusPanels.ts (minimapa, lista armii), main.ts presentSession. Wzór kanału Rust → main: window_keys.rs i city_pick.rs (emit_to main), Gpu3dHandle::take, controller/cityPick.ts.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Web, pin 07d2fbd72 (tylko git show): w gra/src/main.ts znajdź, co odświeża się po ruchu, zaznaczeniu, założeniu miasta i odwołaniu marszu (minimapa, lista armii, pasek armii, panele tury) oraz gra/src/ui/minimap.ts.

## GOAL
Po każdej zmianie stanu gry wywołanej w oknie 3D minimapa, lista armii i pozostałe zamontowane panele okna main pokazują nowy stan silnika bez działania gracza w main, jak w web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-odswiezanie.md: co web odświeża po danym zdarzeniu (plik:linia) → port (plik:linia) → ZROBIONE / BRAK ŹRÓDŁA (czego brakuje i który dział to daje).
2. Każda komenda okna 3D, która zmienia stan (ruch, założenie pierwszego miasta, odwołanie marszu), daje dokładnie jedno zdarzenie do main z generacją sesji; komenda odrzucona, najechanie i ruch kamery nie dają żadnego. Zaznaczenie i odznaczenie: tak jak web, rozstrzygnięte w tabeli.
3. main po zdarzeniu odświeża minimapę i listę armii z silnika (render_session / get_state). Nie traci stanu gracza: otwarte ustawienia, otwarta lista armii, zaznaczona armia, zaznaczony heks, przewinięcie, tryb minimapy.
4. Założenie miasta z okna 3D: panel „Załóż miasto” w main znika lub się aktualizuje jak po założeniu z main; nie da się założyć drugi raz.
5. Zdarzenie ze starej sesji, w trakcie wczytywania zapisu lub końca tury nie nadpisuje nowszego stanu. Seria szybkich zdarzeń łączy odczyty: najwyżej jeden odczyt w locie i jeden oczekujący; ostatni stan zawsze wygrywa (test z odpowiedziami w odwrotnej kolejności).
6. Zdarzenia komend wysłanych z main działają jak dotąd, bez podwójnego odświeżenia i bez pętli main → okno 3D → main.
7. Otwarte okno wyboru „miasto czy jednostka” (D2-43) i klawisze D2-28 działają jak dotąd.
8. Koszt odświeżenia zmierzony na największej dostępnej mapie (czas render_session i przebudowy paneli w teście), z nazwą maszyny.
9. Testy: Rust od prawdziwego wejścia okna do zdarzenia, Node od zdarzenia przez prawdziwy main.ts do zmienionych znaczników minimapy i wpisów listy, ze wspólnym fixture. Nowe testy czerwienieją po cofnięciu poprawki. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/{runtime.rs,mod.rs,map_click.rs,city_pick.rs,window_keys.rs} (małe podpięcia; wolno dodać jeden nowy plik na zdarzenie), src-tauri/src/gpu3d/testdata/**, src-tauri/frontend-v2/src/controller/** (nowy moduł z testami, małe podpięcia w istniejących), src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/*.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223/**.
NIE: lib.rs (zmienia je D2-8), scene.rs, present.rs, battle.rs, camera.rs, renderer, engine, .github/, gra/. frontend-v2/src/ui/** bez zmian; niezgodność z web zgłoś. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-zdarzenie-stanu, baza dedd60e83496dab5e4ffc82672e987c48191c7fe (scalenie lokalne: wip c67d12e8dc03aa2c27083814d551dde85345f503 oraz gałęzie -fc D2-5 a5a0757b80e06df340d4a21a8ff1ac94c89dac05 i D2-43 35db9059f406662971be3c8f909e16f441d77c03). Zakres liczony względem tej bazy; temat wejdzie na wip po D2-5 i D2-43. Równolegle D2-8 (battle.rs, runtime.rs, mod.rs, pacing.rs, window_keys.rs, lib.rs, input.js) i D2-6 (nowy plik testów, linia w mod.rs): wypisz wynik próbnego scalenia (git merge-tree) z claude-wip/d2-bitwa-f i claude-wip/d2-wyciek-resize.
Stan po bitwie (FinishSiegeBattle z okna) podłączy D2-8 lub późniejszy temat; zdarzenie ma być do tego gotowe, opisz jak go użyć.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test, który sam emituje zdarzenie z ręcznie wymyśloną treścią, nie dowodzi, że okno 3D je wysyła: treść ma pochodzić ze wspólnego fixture sprawdzanego po stronie Rust. Panel przebudowany w całości może wyglądać na odświeżony, a gubić stan gracza: sprawdź kryterium 3 na otwartej liście i zaznaczonym heksie.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-zdarzenie-stanu-fc → integracja orkiestratora.
