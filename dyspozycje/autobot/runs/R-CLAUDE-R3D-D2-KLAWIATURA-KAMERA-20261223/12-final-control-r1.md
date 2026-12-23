STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWIATURA-KAMERA-20261223
GOAL: każdy skrót klawiszowy kamery z webu działa w oknie 3D tak samo, a port nie ma skrótów, których web nie ma.

ZMIANY/COMMIT: sprawdzany 9c61b9e4509857b24840905f97995592b39851cc. Merge-base z 5e3de6b44 = baza z dispatchu. 9 plików, wszystkie w allowliście. Final Control nie zmieniał kodu.

KRYTERIA
1. Tabela: PRAWDA. Wzór, klawisze, blur, blokada bitwy i ←/→ panelu miasta porównane z web @07d2fbd72. Poza cityUxFrame.ts żaden sprawdzony nasłuch keydown nie zabiera klawiszy ruchu kamerze mapy.
2. Różnice w allowliście poprawione i pokryte od zdarzenia DOM: PRAWDA dla powtórzeń i blur (fixture bajt w bajt równa wynikowi generatora). Testy panelu miasta i końca bitwy zaczynają od payloadu JSON w parse_input, a test fokusu `main` od WindowEvent; krok DOM → payload dla klawiszy pokrywa wspólna fixture.
3. Testy czerwienieją po cofnięciu: PRAWDA (niżej).
4. Nie dotyczy.
5. Bramki: PRAWDA.

TESTY (świeży worktree)
- cargo test --features gpu3d --lib: 101 passed / 0 failed / 1 ignored
- clippy --lib --tests (-D warnings -A clippy::incompatible_msrv): 0; fmt --check: 0; git diff --check: 0
- node --test (src, tools): 210/210; tsc --noEmit: 0
- Mutacje: powtórzenia → 2 node + 3 Rust czerwone; blur → 3; panel miasta + fokus `main` razem → 2 (po jednym teście na każdą); filtr bitwy blokujący wejście także po bitwie → 3, w tym nowy test. Wyniki zgodne z raportem Operatora.
- Próbne scalenie z claude-d2-kamera-podazanie-fc (1b4e9bb49) i wip (2257fd294) naraz: bez konfliktów, gpu3d --lib 104 passed / 1 ignored, node 218/218.

UWAGI (nie wymagają Obrony)
1. GOAL spełniony w granicach allowlisty; kandydaci 1-4 z tabeli (fokus w `main`, KeyDown w bitwie, klawisze skoku, kamera bitwy) czekają na przydział orkiestratora.
2. Blokada ←/→ zacznie działać w grze dopiero po montażu D2-21.
3. NIE_ZMIERZONO: natywne okno (powtórzenia klawisza w WebView, zdarzenie fokusu okna `main`). Podpięcie ui.on_window_event w try_setup nie ma testu; testowana jest ui_window_inputs.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push gałęzi -fc i integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
