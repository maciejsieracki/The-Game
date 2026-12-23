# DISPATCH R-CLAUDE-R3D-D2-KLAWISZ-W-BITWIE-20261223 (dział D2 OKNO, pozycja D2-27)
TEMAT: R-CLAUDE-R3D-D2-KLAWISZ-W-BITWIE-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora z 2026-12-23 (D2 poz. 27), kandydat 2 z FC tematu R-CLAUDE-R3D-D2-KLAWIATURA-KAMERA-20261223; zwolnione miejsce po D2-20.

## KONTEKST
Web zapamiętuje klawisz kamery od razu po naciśnięciu, także gdy trwa bitwa; bitwa wstrzymuje tylko camCtrl.update() (camera.ts:222, main.ts:44285). W porcie world_input_allowed (gpu3d/battle.rs:260) odrzuca KeyDown przy otwartej bitwie, a przechodzi tylko KeyUp. D2-10 złagodził skutek powtórzeniami klawisza: ruch wraca dopiero z następnym powtórzeniem.

## NAJPIERW
Stan PRZED: gpu3d --lib. Potwierdź w web (pin 07d2fbd72, git show): co dokładnie robią keydown i keyup kamery, gdy bitwa jest otwarta, w tym klawisze, których bitwa sama używa (battle/battleScene.ts), i czy któryś jest wtedy zatrzymywany (stopPropagation, preventDefault, stopImmediatePropagation).

## GOAL
Klawisz kamery naciśnięty w trakcie bitwy i trzymany po jej końcu rusza mapą od pierwszej klatki po zamknięciu bitwy, tak jak w web, a w trakcie bitwy mapa świata stoi.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. KeyDown klawisza kamery w trakcie bitwy, brak powtórzeń, koniec bitwy: kamera rusza w pierwszej klatce; test przez route_cmd i tick_camera.
2. W trakcie bitwy kamera świata nie zmienia celu ani odległości mimo wciśniętych klawiszy (test).
3. Klawisz naciśnięty i zwolniony w trakcie bitwy: po bitwie kamera stoi (test).
4. Mysz i kółko w trakcie bitwy nadal nie ruszają mapą świata; klawisze gry (Esc, wybór) nie zaczynają działać na świecie w trakcie bitwy, chyba że web tak robi (dowód plik:linia).
5. Istniejące testy utrwalające odrzucanie KeyDown (battle.rs ok. 401-406, runtime.rs) zmienione tylko w tej części, z uzasadnieniem linią web; żaden test nie jest wyłączony ani usunięty.
6. Nowe testy czerwienieją po cofnięciu poprawki. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/battle.rs, src-tauri/src/gpu3d/runtime.rs (tylko filtr wejścia i jego testy), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KLAWISZ-W-BITWIE-20261223/**.
NIE: mod.rs i camera.rs (trwa D2-26), scene.rs, move_anim.rs, front, renderer, engine, gra/. Sterowanie kamerą bitwy to D2-29: nie wykonuj.

## IZOLACJA
Worktree i gałąź claude-wip/d2-klawisz-bitwa, baza 4c41444809f588529408f8b09e06d746393bedb2 (wip).

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy (znany incompatible_msrv engine/bridge.rs:34), cargo fmt --check; git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test wysyłający powtórzenia KeyDown nie dowodzi poprawki, bo przechodził już przedtem: kryterium 1 ma mieć dokładnie jedno KeyDown, wysłane w trakcie bitwy.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-KLAWISZ-W-BITWIE-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-klawisz-bitwa-fc → integracja orkiestratora.
