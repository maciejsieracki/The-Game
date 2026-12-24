# DISPATCH R-CLAUDE-R3D-D2-PLAKIETKI-HOVER-PICK-20261223 (dział D2 OKNO, pozycja D2-4)
TEMAT: R-CLAUDE-R3D-D2-PLAKIETKI-HOVER-PICK-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Decyzja orkiestratora z 2026-12-23 (po D2-3 startować D2-4, mimo spodziewanych konfliktów), zwolnione miejsce po D2-10.

## KONTEKST
Okno 3D rysuje plakietki miast (tematy ETYKIETY-A/B, ETYKIETY-HUD) i ma wybór heksa pod kursorem z uwzględnieniem terenu (PICK-TEREN). Nie wiadomo, czy najechanie i klik na samą plakietkę działają jak w webie.

## NAJPIERW
Stan PRZED: gpu3d --lib. Potem web, pin 07d2fbd72 (tylko git show): jak trafiane są plakietki miast (raycast na sprite lub element DOM, pickMapTarget i kolejność celów: plakietka, jednostka, miasto, heks), obszar trafienia i jego zależność od zoomu, co robi najechanie (kursor, podświetlenie, podpowiedź), klik lewy i prawy, klik na cudze miasto i na miasto we mgle, nakładanie się plakietek, próg przeciągania względem kliku.

## GOAL
Najechanie i klik na plakietkę miasta w oknie 3D trafia w to samo miasto i wywołuje ten sam skutek co w webie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-plakietki.md: sytuacja → web (plik:linia) → port (plik:linia) → zgodne / różnica / brak źródła w porcie.
2. Każda różnica możliwa do naprawy w allowliście poprawiona i pokryta testem od punktu na ekranie (WindowInput) do skutku.
3. Testy obejmują: środek plakietki, tuż za krawędzią, plakietkę wystającą poza heks miasta, dwie nakładające się plakietki, co najmniej dwa poziomy zoomu i skalę ekranu różną od 1.
4. Nowe testy czerwienieją po cofnięciu poprawki.
5. Jeśli web nie traktuje plakietek jako osobnego celu: brak nowej funkcji, raport z dowodem i porównaniem zachowania pod plakietką.
6. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/runtime.rs, src-tauri/src/gpu3d/scene.rs (bez przebudowy object_batches_with_units, którą zmienia dział D1), src-tauri/src/gpu3d/mod.rs, nowe pliki w src-tauri/src/gpu3d/, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PLAKIETKI-HOVER-PICK-20261223/**.
NIE: move_anim.rs, camera.rs, resize i pixel ratio (PIXELRATIO), renderer, engine, front, gra/. Kursor wg trybu to D2-11, podpowiedź heksa to D2-12, menu prawego klika to D2-13: nie wykonuj ich, opisz jako zależność. Zmiana wymagana w rendererze (np. brak prostokąta plakietki w API): kandydat w raporcie dla D1.

## IZOLACJA
Worktree i gałąź claude-wip/d2-plakietki, baza 6815c016642de860f6056550546bfaa4778560e0 (wip). Równolegle runtime.rs i scene.rs zmieniają D2-3 (zaznaczenie po ruchu), PIXELRATIO i D1-22: logikę trafienia plakietek umieść w nowym pliku, a w runtime.rs i scene.rs zostaw tylko małe wywołania.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy (znany incompatible_msrv engine/bridge.rs:34), cargo fmt --check; git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test, który liczy prostokąt plakietki tym samym wzorem co kod trafienia, jest tautologią: położenie plakietki weź z tego, co faktycznie rysuje klatka.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PLAKIETKI-HOVER-PICK-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-plakietki-fc → integracja orkiestratora.
