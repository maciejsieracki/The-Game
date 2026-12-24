# DISPATCH R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223 (dział D2 OKNO, pozycja D2-28)
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Kolejna pozycja listy D2 (28), odblokowana po scaleniu D2-26 (5e9e17008); zwolnione miejsce po D2-27.

## KONTEKST
W web spacja, Esc i N działają na jednym `window`. W porcie mapa 3D to osobne okno (map3d): Esc kasuje tam zaznaczenie (gpu3d/runtime.rs, route_cmd → map_input), a spacja i N nic nie robią. Okno main ma już spację (frontend-v2/src/controller/cameraFocus.ts onKeyDown, cameraFocusPanels.ts cycleUnit). D2-26 dało drogę odwrotną: klawisze kamery z main do mapy (cameraKeys.ts, fixture testdata/main-keys.json).

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Potem web, pin 07d2fbd72 (tylko git show): gra/src/main.ts:43908-44040 (Esc, spacja, N) z funkcjami dismissPlayerUnitSelectionIfAny, cycleToAdjacentPlayerUnit, isWorldMapUnitMode, advanceSeat; gra/src/ui/cityUxFrame.ts:125-151 (zmiana miasta strzałkami, skok kamery main.ts:9144). W porcie: co dziś robi Esc i N w main, jak main kończy turę i odświeża widok, oraz jak Rust może wysłać zdarzenie do main.

## GOAL
Spacja, Esc i N naciśnięte przy fokusie w oknie mapy 3D dają ten sam skutek co w web, w tym samym stanie gry co ten sam klawisz w oknie main; zmiana miasta strzałkami przy otwartym panelu działa jak w web albo ma wskazany brak źródła.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-klawisze-skoku.md: każda gałąź web dla Esc, spacji, N i zmiany miasta (plik:linia) → okno main i okno map3d w porcie (plik:linia) → ZROBIONE / BRAK ŹRÓDŁA (czego brakuje i który dział to daje).
2. Spacja w oknie 3D: następna armia z ruchem lub w oblężeniu, zaznaczenie w silniku i jeden skok kamery; brak takiej armii jak w web. Ta sama kolejność co w main, z jednego źródła logiki (bez drugiej kopii reguł cyklu).
3. N w oknie 3D kończy turę dokładnie raz i tą samą drogą co main, a widok main odświeża się tak samo; jeśli main nie ma dziś N, zakres i skutek opisane w tabeli wg web.
4. Esc w oknie 3D: kolejność gałęzi jak w web w zakresie istniejących paneli; dotychczasowe kasowanie zaznaczenia działa.
5. Blokady jak w web: autorepeat spacji, animacja ruchu, trwający koniec tury, otwarta bitwa, brak sesji lub widok 2D. Zachowanie N przy autorepeat zgodne z web albo z istniejącą blokadą równoległego końca tury (dowód).
6. Jedno naciśnięcie daje jeden skutek: test, że klawisz w jednym oknie nie wykonuje się w obu.
7. Testy idą od zdarzenia DOM (input.js, wspólny fixture) do stanu silnika lub komendy wysłanej przez main; granica Rust ↔ main sprawdzona po obu stronach tym samym fixture.
8. Nowe testy czerwienieją po cofnięciu poprawki. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/{mod.rs,camera.rs,runtime.rs} (małe podpięcia; nowa logika w osobnym nowym pliku src-tauri/src/gpu3d/window_keys.rs), src-tauri/src/gpu3d/testdata/**, src-tauri/src/lib.rs i src-tauri/capabilities/** (tylko jeśli konieczne do zdarzenia Rust → main), src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/map3dInput.test.mjs, src-tauri/frontend-v2/src/controller/{cameraFocus.ts,cameraFocusPanels.ts,cameraKeys.ts} i nowy moduł z testami w tym katalogu, src-tauri/frontend-v2/src/main.ts (podpięcie), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223/**.
NIE: battle.rs, scene.rs, map_click.rs (D2-34), renderer, engine, gra/. Brakujący panel, komenda silnika lub dane: BRAK ŹRÓDŁA, nie buduj.

## IZOLACJA
Worktree i gałąź claude-wip/d2-klawisze-skoku, baza 6ae68425f2ad2ab13ae8e48b70e466497280ea6b (wip). Równolegle: D2-34 (claude-wip/d2-klik-lewy: input.js, camera.rs, mod.rs, runtime.rs) i D2-29 (claude-wip/d2-kamera-bitwy); gotowe do integracji D2-27 (rust-port-wip/claude-d2-klawisz-bitwa-fc). Nie edytuj ich worktree; sprawdź próbne scalenie (git merge-tree) z ich gałęziami i wypisz konflikty.
D2-30 (osobny temat) doda zdarzenie o zmianie stanu z okna 3D do main: nie rób go tutaj, ale jeśli potrzebujesz kanału Rust → main, zrób go tak, by D2-30 mógł go użyć.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej (znany incompatible_msrv engine/bridge.rs:34), cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test, który sam woła komendę lub handler main, nie dowodzi, że klawisz w oknie 3D tam dociera. Klawisz obsłużony w obu oknach naraz wygląda w teście jednego okna poprawnie, a kończy dwie tury.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-klawisze-skoku-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2 (2026-12-23): przebazowanie na aktualny wip
Runda 1 zakończona oceną PASS-WITH-NOTES na 054e5cc17. Od tamtej bazy na wip weszły D2-27 i D2-29; próbne scalenie daje konflikt w src-tauri/src/gpu3d/runtime.rs. Start tej rundy: Obrona, potem Final Control.
Nowa baza: 17bc92f79b5288ea518e53235c79e4d1ef26f97c (wip). Zakres tematu liczony jest względem tej bazy, allowlista bez zmian.
Kryteria dodatkowe (PRAWDA/FAŁSZ):
9. Gałąź przebazowana (git rebase) na 17bc92f79b5288ea518e53235c79e4d1ef26f97c; w runtime.rs, mod.rs i innych plikach zostają zmiany obu stron: klawisze kamery bitwy z D2-29, klawisz zapamiętany w bitwie z D2-27, plakietki z D2-4 oraz ten temat. Każdy konflikt i sposób rozwiązania opisany w raporcie.
10. W otwartej bitwie Esc, spacja i N nadal nie działają na świat, a W A S D, strzałki, + i - z okna 3D nadal ruszają kamerą bitwy (testy obu tematów zielone na nowej bazie, żaden nie usunięty ani osłabiony).
11. Wszystkie bramki powtórzone na nowej bazie: gpu3d --lib bez filtra, clippy z cechą gpu3d i bez niej, fmt, node --test całego frontu, tsc, git diff --check.
