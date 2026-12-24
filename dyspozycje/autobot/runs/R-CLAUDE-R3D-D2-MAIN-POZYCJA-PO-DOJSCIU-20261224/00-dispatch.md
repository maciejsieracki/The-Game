# DISPATCH R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224 (dział D2 OKNO, pozycja D2-48)
TEMAT: R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora po Final Control D2-30 (uwaga 3): po rozkazie ruchu minimapa i panele main pokazują nowe pole jednostki od razu, zanim figurka w oknie 3D tam dojdzie. W web zmieniają się po dojściu.

## KONTEKST
Okno 3D po przyjętym rozkazie dodaje MainEvent::state_changed w World::click (gpu3d/runtime.rs), zanim ruszy animacja (move_anim, march_sent). main (controller/mapStateEvents.ts) od razu czyta get_state i render_session. Ruch może też wynikać z komendy main i z tury AI.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Web, pin 07d2fbd72 (tylko git show): gra/src/main.ts cała droga marszu (planMarchTo, animacja, isAnimating, zmiana u.q i u.r, refreshFog, refreshD1bHud, minimapa): kiedy dokładnie zmienia się pole jednostki w stanie, na minimapie, w liście armii, w pasku ruchu i we mgle; czy zmienia się na końcu całego marszu, czy po każdym heksie; co dzieje się przy ruchu w trakcie końca tury, przy ruchu AI i przy przerwaniu animacji.

## GOAL
Minimapa i panele main pokazują nowe pole jednostki w tej samej chwili marszu co w web, a nie przed dojściem figurki w oknie 3D.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-dojscie.md: każda rzecz widoczna w main zależna od ruchu (kropka na minimapie, odkryta mgła na minimapie, lista armii, zaznaczenie, punkty ruchu, przycisk i karty pierwszego miasta) i każde źródło ruchu (klik w oknie 3D, wielotur, dołączenie do stosu, zajęcie miasta lub wioski, koniec tury, AI) → web: kiedy (plik:linia) → port: kiedy (plik:linia) → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Po rozkazie ruchu z okna 3D main odświeża się w chwili zgodnej z web; do tego czasu pokazuje stan sprzed ruchu. Rozkazy bez ruchu (zaznaczenie, założenie miasta) odświeżają main od razu, jak dotąd.
3. Zdarzenie nigdy nie ginie i nie czeka bez końca: animacja pominięta lub niemożliwa (jednostka poza widokiem albo we mgle, ukryte lub zminimalizowane okno 3D, widok 2D, zmiana sesji w trakcie, nowe wczytanie, bitwa otwarta w trakcie marszu, błąd sceny, brak klatek) kończy się odświeżeniem w określonym czasie. Limit opisany i pokazany testem.
4. Dokładnie jedno odświeżenie na rozkaz; seria rozkazów i ruch w trakcie innego odświeżenia nie cofają obrazu ani nie pokazują starego stanu po nowym. Zdarzenie starej sesji nie działa na nową.
5. Inne odświeżenia main w trakcie marszu (własna komenda main, koniec tury, zdarzenie po bitwie): opisz, co wtedy widać, i porównaj z web; różnicę zapisz. Nie wstrzymuj z tego powodu komend ani końca tury.
6. Silnik pozostaje źródłem prawdy: front nie przechowuje własnej pozycji jednostek i jej nie wylicza. Klik w panelu main w trakcie marszu działa na bieżącym stanie silnika.
7. Testy D2-30, D2-43, D2-44, D2-46, D2-47 i D2-8 zielone, żaden nie usunięty ani osłabiony; oczekiwania co do chwili zdarzenia zmienione tylko tam, gdzie zmienia ją ten temat, z uzasadnieniem.
8. Test od wejścia okna 3D (WindowInput, prawdziwy silnik, tick_frame z zegarem) pokazuje: przed dojściem brak zdarzenia, po dojściu jedno; prawdziwy main.ts zmienia minimapę dopiero po nim. Czerwienieje po cofnięciu poprawki. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/runtime.rs (World::click, koniec animacji ruchu w tick_frame i testy), src-tauri/src/gpu3d/{state_event.rs,map_click.rs,siege_tests.rs}, jeden nowy plik w src-tauri/src/gpu3d/ i src-tauri/src/gpu3d/testdata/**, src-tauri/src/gpu3d/mod.rs (najwyżej deklaracja modułu), src-tauri/frontend-v2/src/controller/{mapStateEvents.ts,cameraFocusPanels.ts} i ich testy, src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/*.test.mjs, src-tauri/frontend-v2/src/*.fixture.mjs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224/**.
NIE: scene.rs, camera.rs, siege_lead.rs, battle.rs, lib.rs, renderer, rust-port/, frontend-v2/src/ui/**, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-main-pozycja, baza 924a482fc25979e76c285e5a8cdcc73161af79b3 (scalenie lokalne: wip 661c8868c, -fc D2-6 3c1869eeb, D2-47 f2db4031e i D2-44 1280c5ae3). Zakres liczony względem niej; temat wejdzie na wip po tamtych. Równolegle D2-45 (siege_lead.rs, state_event.rs, runtime.rs, main.ts): wypisz wynik próbnego scalenia (git merge-tree) z claude-wip/d2-bitwa-panele. Zmiany w runtime.rs, state_event.rs i main.ts jak najmniejsze.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Stałe opóźnienie dobrane do długości animacji nie jest dowodem dojścia: test ma mieć marsz krótki, długi i przerwany. Jeżeli pin pokazuje, że web w danym miejscu zmienia pole przed dojściem, trzymaj się pinu, a nie wyzwalacza, i opisz to.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-main-pozycja-fc → integracja orkiestratora.
