# DISPATCH R-CLAUDE-R3D-D2-BITWA-MYSZ-20261224 (dział D2 OKNO, pozycja D2-38)
TEMAT: R-CLAUDE-R3D-D2-BITWA-MYSZ-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Pozycja 38 rejestru D2 (z D2-29): w bitwie okna 3D kółko i przeciąganie myszą nic nie robią, a w web zbliżają i przesuwają kamerę bitwy.

## KONTEKST
Renderer ma BattleView::on_wheel i drag_pan, okno ich nie woła. Wejście: public/map3d/input.js → WindowInput (camera.rs); kamera bitwy: gpu3d/battle_camera.rs, battle.rs; droga wejścia: runtime.rs (map_input, zasłonięta mapa), map_click.rs (ClickTracker). D2-47: nacisk w bitwie nie daje zdarzenia map-press. D2-45: ekran końca bitwy w main, pole zostaje na ekranie.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Web, pin 07d2fbd72 (tylko git show): gra/src/battle/battleScene.ts wszystkie wheel, mousedown, mousemove, mouseup, contextmenu i pointer* bitwy: który przycisk przesuwa, od jakiego progu, czułość i kierunek, granice kamery, punkt zbliżenia (kursor czy środek), działanie w pauzie, przy ekranie końca i w szturmie bez ręcznego dowodzenia (tam kliki oddziałów nie działają).

## GOAL
W bitwie okna 3D kółko i przeciąganie myszą poruszają kamerą bitwy tak samo jak w web, a kamera mapy pod spodem się nie rusza.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-mysz.md: każdy gest myszy w bitwie (lewy, środkowy, prawy przycisk: klik i przeciąganie; kółko w obie strony, z Ctrl i Shift; wyjście kursora z okna; puszczenie poza oknem; utrata fokusu) → web (plik:linia, warunki, liczby) → port (plik:linia) → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Kółko: ten sam krok, kierunek, granice i punkt odniesienia co web, dla dodatniej i ujemnej delty, przy DPI 1, 1,5 i 2.
3. Przeciąganie: ten sam przycisk, próg i przeliczenie pikseli na ruch kamery co web; pole „trzyma się” kursora tak jak w web; wartości porównane liczbowo z funkcją web z pinu dla kilku położeń i zbliżeń.
4. Mapa pod bitwą nie zmienia kamery, zaznaczenia ani podpowiedzi; po bitwie kamera mapy jest tam, gdzie była. Gest zaczęty na mapie i skończony w bitwie (i odwrotnie) nie zostawia „wciśniętego” przycisku ani skoku kamery.
5. Pauza, prędkość, ekran końca bitwy, zmiana rozmiaru i sesji w trakcie przeciągania: jak w web albo opisana różnica; nic się nie zawiesza.
6. Klawisze kamery bitwy (D2-29, D2-37) działają razem z myszą bez podwójnego ruchu.
7. Test od prawdziwego input.js (zdarzenie DOM, wspólny fixture w testdata) przez WindowInput i pętlę okna do kamery bitwy; czerwienieje po cofnięciu poprawki. Klatka po geście różni się od klatki sprzed niego. Bramki zielone; testy wcześniejszych tematów nie usunięte ani nie osłabione.

## ALLOWLISTA
src-tauri/src/gpu3d/{battle.rs,battle_camera.rs,camera.rs (tylko pola wejścia)}, src-tauri/src/gpu3d/runtime.rs (tylko droga wejścia do bitwy i testy), src-tauri/src/gpu3d/{map_click.rs,siege_tests.rs} (tylko zakończenie gestu i testy), src-tauri/src/gpu3d/testdata/**, src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/*.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-MYSZ-20261224/**.
NIE: rust-port/renderer (niezgodność BattleView z web zgłoś z liczbami), scene.rs, siege_lead.rs, state_event.rs, lib.rs, main.ts, controller/, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-bitwa-mysz, baza 5a742c05d0676bd3a90ad814d64e97e9987ba61b (scalenie lokalne: wip 9a2e8b73cd03d50b38c13df4c2ea441468566e12, -fc D2-48 52fe09da2 i D2-37 86cb62217, który jest w trakcie Final Control). Zakres liczony względem niej; temat wejdzie na wip po D2-37 i D2-48. Równolegle D2-55 (map_click.rs, runtime.rs World::click): wypisz wynik próbnego scalenia (git merge-tree) z claude-wip/d2-panel-miasta. Zmiany w runtime.rs i map_click.rs jak najmniejsze.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
„Kamera się ruszyła” nie dowodzi zgodności: porównuj liczby z funkcją web z pinu. Test, który sam woła on_wheel albo drag_pan, nie dowodzi, że gest z okna tam dochodzi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-MYSZ-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-bitwa-mysz-fc → integracja orkiestratora.
