STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLIK-LEWY-MAPA-20261223
GOAL: lewy klik w mapę okna 3D ma ten sam skutek co w webie wszędzie tam, gdzie silnik ma dziś dane i komendę; pozostałe przypadki nic nie psują i są wypisane.

WYNIK: jedna wada do naprawy. Przed założeniem pierwszego miasta przeciągnięcie mapy w oknie 3D przesuwa kamerę, a po puszczeniu zakłada
miasto. W web w tym trybie przeciąganie w ogóle nie przesuwa mapy. Pozostałe przypadki kliku zgadzają się z web, a bramki są zielone.

ZMIANY/COMMIT: oceniany 303421794334a09b42aa195ce11cff375c1b786f (kod 4c8e7876d), baza 68889451f. Evaluator nic nie zmienił ani nie zacommitował.
Diff: 12 plików, wszystkie z allowlisty. battle.rs, move_anim.rs, renderer, engine, panele frontu i gra/ nietknięte.

USTALENIA (do naprawy):
1. src-tauri/src/gpu3d/camera.rs:326 (`controller.apply(&camera_input, &NoGate)`) oraz src-tauri/src/gpu3d/map_click.rs:187-190.
   Web: przeciągnięcie liczy się jak klik przy zakładaniu miasta (main.ts:32364-32365), ale w tym samym trybie `blockPointerAt`
   zwraca true (main.ts, `cameraControllerOpts`: `if (foundCityMode || ...) return true`), więc `_onMouseDown` kamery nie zaczyna
   przeciągania (render/camera.ts:164-166). Mapa stoi, a gest tylko wskazuje heks.
   Port przeniósł pierwszą połowę bez drugiej. Pomiar własnym testem (nowa gra, wciśnięcie na heksie startu, ruch o 50 px CSS,
   puszczenie): cel kamery x 272,798 -> 272,078 i jednocześnie założone miasto (126,63). Przed tym tematem taki gest tylko przesuwał mapę.
   Skutek: gracz, który chce się rozejrzeć, nieodwracalnie zakłada stolicę.
   Poprawka: gdy gracz czeka na pierwsze miasto, lewe wciśnięcie nie zaczyna przeciągania kamery (`InputGate::block_pointer_at`
   z renderera). Kółko i klawisze mają działać dalej; uwaga: `block_wheel_at` domyślnie dziedziczy blokadę, a web go tu nie blokuje
   (`blockWheelAt` patrzy tylko na panel miasta). Po założeniu miasta przeciąganie działa jak zwykle.
   Test przez pętlę okna: długie przeciągnięcie przed miastem nie rusza kamery, kółko rusza, a po założeniu miasta przeciągnięcie rusza kamerę
   i nic nie zakłada. Obecny test „drag” ma dokładnie 6 px, czyli tylko uzbraja przeciąganie, dlatego nie wykrył przesunięcia.
2. tabela-klik.md, wiersz 5 i uwaga 1, oraz 10-operator-r1.md, uwaga 1: opis „przesunięcie mapy zakłada miasto, tak jak w web” jest
   nieprawdziwy, bo web w tym trybie mapy nie przesuwa. Dopisać `blockPointerAt` i `_onMouseDown` jako źródło i usunąć sugestię, że to
   sprawa do decyzji właściciela.

KRYTERIA:
1. PRAWDA z poprawką z ustalenia 2. Porównałem handler 32352-32719 i planMarchTo z tabelą; brakującej gałęzi handlera nie znalazłem.
2. PRAWDA. Miasto z jednostkami bez zaznaczenia wymaga okna wyboru, którego port nie ma; dispatch zabrania je budować.
3. PRAWDA dla progu: 5,9 px to klik, 6 px to przeciągnięcie, skala 1 i 1,5. Wyjątek zakładania miasta: ustalenie 1.
4. PRAWDA: animacja, bitwa, inny przycisk, puszczenie bez wciśnięcia, anulowanie.
5. PRAWDA, w dwóch połowach złączonych wspólnym fixture (node i Rust); asercje są na stanie silnika i następnej klatce.
6. PRAWDA. Sprawdziłem też klik własnego miasta, gdy zaznaczona jednostka w nim stoi: stan bez zmian, jak w web.
7. PRAWDA: jedna komenda i jeden skok kamery. Okno main nie dostaje zmiany stanu; zgłoszone jako zależność od D2-30.
8. PRAWDA: 5 własnych mutacji, 5 wykrytych (próg, przycisk, blokada w animacji, brak przeładowania, cel we mgle).

TESTY (własny świeży worktree):
- cargo test --features gpu3d --lib: 133 passed / 0 failed / 1 ignored.
- node --test (src, tools): 239 / 0. npx tsc --noEmit: czysto.
- clippy --lib --tests -D warnings: tylko znany incompatible_msrv engine/bridge.rs:34; z wyłączonym tym lintem czysto.
- cargo fmt --check, git diff --check: czysto.
- Scalenie z D2-26 (0b929acf4): git merge-tree bez konfliktów. Testów na scalonym drzewie nie powtarzałem.
- Stanu PRZED (121 i 238) nie mierzyłem ponownie. Natywna aplikacja: NIE_ZMIERZONO.

UWAGI (poza zakresem naprawy):
- Marsz z atakiem, gdy starcza ruchu: potwierdzone pomiarem, jednostka staje na heksie wroga (obie na 130,60), plan zostaje, bitwy nie ma.
  Naprawa należy do silnika (D6), poza allowlistą. Gracz zobaczy ten stan po integracji, więc temat D6 powinien powstać.
- Okno „miasto czy jednostka” nie ma pozycji w planie, a bez niego jednostek startowych w stolicy nie da się zaznaczyć w oknie 3D.
- Stopka commitów zawiera nazwę modelu, dispatch prosił o stopkę bez niej. Operator to zgłosił; decyzja orkiestratora.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
