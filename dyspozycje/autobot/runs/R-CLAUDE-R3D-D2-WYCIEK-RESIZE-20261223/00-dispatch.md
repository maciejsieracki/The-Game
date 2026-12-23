# DISPATCH R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223 (dział D2 OKNO, pozycja D2-6)
TEMAT: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Kolejna pozycja listy D2 (6), odblokowana po scaleniu PIXELRATIO; zwolnione miejsce po D2-28.

## KONTEKST
Testy w gpu3d/runtime.rs (ok. :2347 i :2391) liczą po 20 zmianach rozmiaru tylko tekstury (get_internal_counters().hal.textures), na pustej liście obiektów i z tolerancją +1. Nikt nie liczy buforów, bind group, widoków ani pamięci, ani nie sprawdza drogi okna z prawdziwą sceną gry.

## NAJPIERW
Stan PRZED: gpu3d --lib. Sprawdź, które liczniki wgpu działają w tej konfiguracji (cecha counters, HalCounters: buffers, textures, texture_views, bind_groups, samplers, render_pipelines, shader_modules, buffer_memory, texture_memory) i czy nie zwracają stale zera. Potem ustal, co przy zmianie rozmiaru tworzy pętla okna (runtime.rs World::render, GpuFrameCache, present.rs Blitter, battle.rs) i czego wymaga web przy resize (pin 07d2fbd72, tylko git show: gra/src/render/scene.ts, obsługa resize).

## GOAL
Bezpośredni pomiar dowodzi, że zmiana rozmiaru okna, skali DPI i zoomu nie powoduje wycieku zasobów GPU w oknie mapy ani bitwy; znaleziony wyciek jest naprawiony.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Test wykonuje co najmniej 20 zmian rozmiaru na prawdziwej scenie gry (sesja po założeniu miasta, z jednostką) drogą World::render lub równoważną używaną przez okno, i po każdej zapisuje liczniki: bufory, tekstury, widoki, bind group, pipeline oraz pamięć buforów i tekstur. Liczniki niedostępne są wypisane z powodem.
2. Rozmiary wracają cyklicznie do pierwszego (np. 5 rozmiarów x 4 cykle), a przy tym samym rozmiarze liczniki po cyklu 2, 3 i 4 są RÓWNE; ewentualna tolerancja ma wskazane źródło (plik:linia).
3. To samo dla otwartej bitwy oraz dla zmian skali DPI i zoomu (LOD).
4. Test obejmuje obie drogi klatki: teksturę na GPU i drogę zapasową z Blitterem. Powierzchni okna w kontenerze nie ma: Presenter z prawdziwą powierzchnią NIE_ZMIERZONO, z opisem, co przez to zostaje bez pomiaru.
5. Test wykrywa wyciek: celowe zatrzymanie jednego bufora i osobno jednej tekstury na zmianę rozmiaru daje czerwony wynik.
6. Znaleziony wyciek naprawiony, z liczbami przed i po; jeśli wycieku nie ma, raport mówi to wprost z tabelą liczb. Wyciek w rust-port/renderer (D1): nie naprawiaj, opisz dokładne miejsce i zgłoś.
7. Test trwa najwyżej ok. 30 s na llvmpipe (małe rozmiary). Bramki zielone.

## ALLOWLISTA
nowy plik src-tauri/src/gpu3d/resize_leak_tests.rs, src-tauri/src/gpu3d/mod.rs (jedna linia deklaracji), src-tauri/src/gpu3d/runtime.rs (tylko pomocnik pod cfg(test) albo naprawa znalezionego wycieku), src-tauri/src/gpu3d/{present.rs,battle.rs} (tylko naprawa znalezionego wycieku), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223/**.
NIE: rust-port/**, scene.rs, camera.rs, frontend, engine, gra/, Cargo.toml.

## IZOLACJA
Worktree i gałąź claude-wip/d2-wyciek-resize, baza a4176dd05fc95f63d21c14c9adee59cbde8c475c (wip). Równolegle: D2-5 (claude-wip/d2-gpu-skalowanie, present.rs i World::render: zmienia drogę klatki przy buforze mniejszym od okna) oraz D2-34 (runtime.rs, mod.rs). Trzymaj wszystko w nowym pliku. Wypisz wynik próbnego scalenia (git merge-tree) z obiema gałęziami i uruchom nowy test także na scaleniu z D2-5, jeśli jego kod jest już zacommitowany.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy --features gpu3d --all-targets, cargo fmt --check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Licznik, który zawsze zwraca 0, daje zielony test i niczego nie mierzy: pokaż wartości niezerowe. Test pominięty (SKIPPED, brak adaptera) nie jest zielony. Usuwanie zasobów w wgpu jest odroczone: przed odczytem licznika wykonaj poll z oczekiwaniem.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-wyciek-resize-fc → integracja orkiestratora.
