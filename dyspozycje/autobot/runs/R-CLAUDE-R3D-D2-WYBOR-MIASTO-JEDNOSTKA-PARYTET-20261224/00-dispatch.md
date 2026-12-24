# DISPATCH R-CLAUDE-R3D-D2-WYBOR-MIASTO-JEDNOSTKA-PARYTET-20261224 (dział D2 OKNO, pozycja D2-46)
TEMAT: R-CLAUDE-R3D-D2-WYBOR-MIASTO-JEDNOSTKA-PARYTET-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora z 2026-12-23 po Final Control D2-43 (uwagi 2 i 3): okno wyboru „miasto czy jednostka” różni się od web w dwóch miejscach, końcu tury i Spacji z okna 3D.

## KONTEKST
Klik własnego miasta z jednostkami w oknie 3D daje zdarzenie map3d://city-pick (gpu3d/city_pick.rs), main pokazuje wybór (frontend-v2/src/controller/cityPick.ts, ui/cityUnitPick.ts) i przejmuje fokus. main.ts zamyka wybór m.in. przy końcu tury i w presentSession (wiersze 314, 319, 351). Klawisze z okna 3D idą do main przez map3d://key (gpu3d/window_keys.rs, controller/mapWindowKeys.ts, public/map3d/input.js). Tabela poprzedniego tematu: runs/R-CLAUDE-R3D-D2-OKNO-MIASTO-CZY-JEDNOSTKA-20261223/tabela-miasto-jednostka.md.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Web, pin 07d2fbd72 (tylko git show): w gra/src/main.ts wszystkie wywołania hideCityUnitPick (6669, 7165, 7196, 9705, 32379) i ich wywołujący, wszystkie isCityUnitPickOpen (6748, 31226, 32050, 32379), droga końca tury od klawisza N i od przycisku; gra/src/ui/cityUnitPick.ts w całości (obsługa klawiszy, fokus kafli).

## GOAL
Okno wyboru „miasto czy jednostka” zamyka się przy końcu tury dokładnie wtedy, gdy robi to web, a Spacja naciśnięta w oknie 3D przy otwartym wyborze daje ten sam skutek co w web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-parytet.md: każda droga zamknięcia okna wyboru i każdy klawisz przy otwartym oknie w web (plik:linia) → port (plik:linia) → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA. Osobne wiersze dla końca tury: klawisz N i przycisk końca tury, z ustaleniem, czy w web w ogóle da się skończyć turę przy otwartym oknie.
2. Koniec tury (przycisk w main, klawisz N z obu okien): okno wyboru zostaje otwarte albo się zamyka tak jak w web. Jeśli web je zostawia, wybór po końcu tury działa na nowym stanie silnika: jednostka, która zginęła lub wyszła z miasta, nie zostaje zaznaczona, a pokazane wartości są takie, jak pokazuje web.
3. Spacja z okna 3D przy otwartym wyborze: ten sam skutek co w web, w tym który kafel wybiera po strzałkach. Jedno naciśnięcie daje jeden skutek, także gdy fokus przechodzi właśnie do main (bez podwójnego wyboru i bez końca tury).
4. Pozostałe klawisze przy otwartym wyborze (1, 2, Esc, N, Enter, strzałki, klawisze kamery) działają z obu okien jak w web albo różnica jest w tabeli z powodem.
5. Odświeżenie paneli z D2-30 (map3d://state-changed) nadal nie zamyka okna wyboru. Wczytanie gry i nowa sesja zamykają je jak dotąd.
6. Komentarze i testy, które opisywały stare zachowanie jako zamierzone, są zgodne z nowym; żaden test nie usunięty bez następcy, każda zmiana oczekiwań uzasadniona w raporcie wierszem z web.
7. Testy od zdarzenia DOM w oknie 3D (input.js, wspólny fixture) przez Rust i prawdziwy main.ts do skutku; czerwienieją po cofnięciu poprawki. Zachowanie okna portu porównane w Chromium z oknem z pinu web (Spacja, strzałki, Enter). Bramki zielone.

## ALLOWLISTA
src-tauri/frontend-v2/src/controller/{cityPick.ts,mapWindowKeys.ts,cameraFocusPanels.ts,endTurn*} i ich testy, src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/*.test.mjs, src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/map3dInput.test.mjs, src-tauri/src/gpu3d/{window_keys.rs,city_pick.rs,map_click.rs} oraz src-tauri/src/gpu3d/testdata/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-WYBOR-MIASTO-JEDNOSTKA-PARYTET-20261224/**.
frontend-v2/src/ui/cityUnitPick.ts: bez zmian (1:1 z web); niezgodność z web zgłoś.
NIE: runtime.rs, mod.rs, battle.rs, camera.rs, lib.rs, scene.rs, renderer, engine, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-wybor-parytet, baza 33fa75ce51589845c94d86b363d4b37ad6775f45 (scalenie lokalne: wip ea2614b494db084fbbfdda87e0baeea15afacab3 oraz gałąź -fc D2-30 a6a9674ea3e8b494e761529f321f72fbee94db2f). Zakres liczony względem tej bazy; temat wejdzie na wip po D2-30. Równolegle D2-8 (runtime.rs, mod.rs, battle.rs, input.js: klawisze V, H i P) i D2-6: wypisz wynik próbnego scalenia (git merge-tree) z claude-wip/d2-bitwa-f i claude-wip/d2-wyciek-resize.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Brak wywołania hideCityUnitPick w kodzie końca tury web nie dowodzi, że okno zostaje: sprawdź całą drogę, także zakrycie przycisku przez tło okna i zamknięcia pośrednie. Test, który sam woła wybór kafla, nie dowodzi, że Spacja z okna 3D tam dochodzi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-WYBOR-MIASTO-JEDNOSTKA-PARYTET-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-wybor-parytet-fc → integracja orkiestratora.
