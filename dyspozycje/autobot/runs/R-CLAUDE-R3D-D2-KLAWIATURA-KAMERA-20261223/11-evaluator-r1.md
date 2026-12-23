STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWIATURA-KAMERA-20261223
GOAL: każdy skrót klawiszowy kamery z webu działa w oknie 3D tak samo, a port nie ma skrótów, których web nie ma.

ZMIANY/COMMIT: oceniany 9c61b9e4509857b24840905f97995592b39851cc; Evaluator nie zmieniał kodu.
Zakres względem 5e3de6b44: 9 plików, wszystkie w allowliście (w tym dispatch i tabela). Przeczytany cały diff.

KRYTERIA
1. Tabela: PRAWDA. Numery linii portu dla ruchu ciągłego sprawdzone i trafne; po stronie web przeczytane camera.ts, cityUxFrame.ts, handler main.ts:43908 i kamera battleScene. Przejrzane nasłuchy keydown/keyup i stopPropagation w gra/src: poza ←/→ panelu miasta nic nie zabiera klawiszy ruchu kamerze mapy.
2. Różnice w allowliście poprawione i pokryte: PRAWDA. Fixture jest identyczna z wynikiem generatora; ruch liczony ze wzoru 0.3·(dist/30) dla dist 22 i 60.
3. Testy czerwienieją: PRAWDA (własne mutacje niżej).
4. Nie dotyczy (różnice były).
5. Bramki: PRAWDA.

TESTY (własny świeży worktree)
- gpu3d --lib bez filtra: 101 passed / 0 failed / 1 ignored
- clippy --lib --tests (-D warnings, -A incompatible_msrv): 0; cargo fmt --check: 0
- node --test (src, tools): 210/210; tsc --noEmit: 0; git diff --check: 0
- Mutacja A (repeat + panel miasta + fokus main naraz, fixture wygenerowana ponownie): node 1 czerwony, Rust 5 czerwonych, w tym wszystkie testy tych trzech poprawek
- Mutacja B (blur zwalnia klawisze): 3 czerwone
- Filtr bitwy (M5 Operatora): nie powtarzałem, tylko przeczytany log mutacje.log. Kod filtra w battle.rs się nie zmienił, doszedł sam test.
- Próbne scalenie (merge-tree) z claude-d2-kamera-podazanie-fc i z bieżącym wip: bez konfliktów. Testów po scaleniu nie uruchamiałem.
- Powtórzenia keydown nie mają skutków ubocznych: jedyny inny odbiorca, Escape (runtime.rs:639), tylko czyści zaznaczenie.

UWAGI (bez poprawki w tej rundzie)
1. GOAL jest spełniony tylko w granicach allowlisty. Poza nią zostają różnice opisane jako kandydaci 1-4: klawisze przy fokusie w `main`, KeyDown w trakcie bitwy, klawisze skoku, kamera bitwy. Orkiestrator powinien je przydzielić.
2. Blokada ←/→ przy panelu miasta zadziała dopiero po montażu saveFocus/restoreFocus (D2-21); dziś w froncie wysyła je tylko niezamontowany cameraFocus.ts.
3. Ruch mapy kończy się przy przejściu fokusu do `main`, nie przy puszczeniu klawisza (opisane w tabeli).
4. NIE_ZMIERZONO: natywne okno (powtórzenia w WebView, Focused okna `main`); podpięcie ui.on_window_event w try_setup nie ma testu, testowana jest funkcja ui_window_inputs.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
