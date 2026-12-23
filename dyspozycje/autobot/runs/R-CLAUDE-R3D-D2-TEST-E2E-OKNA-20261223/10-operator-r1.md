STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TEST-E2E-OKNA-20261223
GOAL: jeden automatyczny test przechodzi przez komendy silnika i pętlę okna 3D drogę nowa gra → zaznaczenie → ruch → koniec tury → kolejne klatki i sprawdza obraz stanu na każdym etapie, bez natywnego okna.

ZMIANY/COMMIT: 977f2b4e4ac5161e212dcb06bd6a55b60e24bdd4 (gałąź lokalna claude-wip/d2-test-e2e-okna)
- src-tauri/src/gpu3d/e2e_tests.rs (nowy): test new_game_move_end_turn_frames.
- src-tauri/src/gpu3d/mod.rs: 2 linie, `#[cfg(test)] mod e2e_tests;`.
Kod produkcyjny bez zmian.

## Kryteria końca
1. PRAWDA. Nowy plik, test i rejestracja pod cfg(test).
2. PRAWDA, z uwagami A i B. Stan zmieniają tylko: CreateSession, FoundFirstCity, SelectUnit, MoveUnit, AdvanceTurn. Komenda ze zdarzeniem wysyła LoopCmd::SessionChanged przez prawdziwe Gpu3dHandle::send i kanał mpsc.
3. PRAWDA, z uwagą C. Każda renderowana klatka: zakres błędów wgpu (Validation) pusty, ponad 200 kolorów, najczęstszy kolor poniżej 90 % pikseli. W przebiegu powstaje 16 klatek 480x300.
4. PRAWDA. Przed ruchem model stoi na heksie startu; w trakcie 5 klatek leży między startem a celem i nie oddala się od celu; po ruchu stoi na celu zgodnym z silnikiem. Obraz w czasie ruchu zmienia się przy obu końcach drogi i nigdzie dalej niż 1/4 wysokości okna od nich. Tura okna = tura silnika po obu końcach tury. Drugi koniec tury wypada w środku animacji: potem 5 klatek bez animacji, model na heksie silnika.
5. PRAWDA. 8 mutacji, 8 czerwonych (tabela niżej); po każdej plik przywrócony z kopii, git diff --quiet rc 0.
6. PRAWDA. 5/5 przebiegów zielonych: 22,59 / 24,22 / 22,47 / 22,65 / 22,57 s (cel < 60 s). Większość czasu to generowanie dwóch map.
7. Nie wykryto błędu kodu produkcyjnego.

## Istniejące testy pętli okna (czego nie powielono)
- pacing: 9 testów samej maszyny planów LoopState (bez sceny i silnika).
- runtime: wejścia kamery i zamrożenie kamery w bitwie, zmiana rozmiaru i DPI, wybór heksu po zmianie rozmiaru, cele renderowania, pamięć listy rysowania dużej mapy.
- move_anim: window_loop_glides_the_engine_move_path_without_a_preview: animacja po ścieżce 3 heksów ze wzorem webowym; bez GPU, bez kanału poleceń, jednostki wzmocnione przez podmianę zapisu, bezpośrednie wywołania test_reload.
- scene: 17 testów pojedynczych elementów sceny (zaznaczenie, trasa, miasta, granice, rzeki, plakietki, widok startowy).
Nowe: ciąg komend przez kanał i LoopState, zmiana sesji w otwartym oknie, obrazy GPU kolejnych etapów, koniec tury w trakcie animacji. Pokrywa się częściowo z move_anim: start i koniec animacji oraz jej przerwanie.

## Mutacje
| Mutacja | Plik | Czerwona asercja |
|---|---|---|
| M1 reload bez scene.refresh | runtime.rs | the first city is not drawn |
| M2 dt animacji = 0 | move_anim.rs | the glide never ends |
| M3 klatka ruchu nie prosi o odrysowanie | runtime.rs | a glide frame must be drawn |
| M4 bez splice_objects w klatce ruchu | runtime.rs | the cached draw list differs from the scene |
| M5 reload nie kasuje animacji | runtime.rs | a glide survived the end of the turn |
| M6 zgubione SessionChanged | pacing.rs | camera bound to the map |
| M7 zaznaczenie nie dociera do okna | scene.rs | selected_unit == Some(id) |
| M8 animacja nie startuje | runtime.rs | the move is animated |
M2 przy pierwszym przebiegu padała dopiero po 293 s (limit zegara 60 s); limit skrócono do 5 s zegara testu i mutację powtórzono: czerwona po 38 s. Pozostałe mutacje biegły przed tą jedną zmianą limitu.

TESTY:
- PRZED: cargo test --features gpu3d --lib: 96 passed, 0 failed, 1 ignored (perf_large_map_frame_times, wcześniejszy pomiar na żądanie).
- PO: 97 passed, 0 failed, 1 ignored; 39,88 s.
- Test faktycznie wykonany na GPU: llvmpipe, Vulkan, Mesa 25.2.8. Brak adaptera = czerwony test, nie pominięcie.
- clippy --features gpu3d --all-targets: rc 0, jedyne ostrzeżenie to znane incompatible_msrv (bridge.rs).
- cargo fmt --check: czysto. git diff --cached --check: czysto.
- Logi: przed.log, po.log, clippy.log, stabilnosc.log, mutacje.log, mutacje2.log; podgląd klatek arkusz.png (z wersji sprzed zmiany limitu, ten sam przebieg).

## Uwagi (granice testu)
A. FoundFirstCity nie jest wymienione w kryterium 2, ale bez niego gracz nie ma żadnej jednostki. To komenda, której aplikacja używa zaraz po nowej grze.
B. Samo engine_command (lib.rs) nie jest wywoływane: wymaga AppHandle. Test powtarza jego warunek „są zdarzenia → SessionChanged”; usunięcie tego warunku w lib.rs nie zostałoby wykryte.
C. thread_main i World::render są prywatne i wymagają Presenter z powierzchnią okna. Window::frame odtwarza kolejność thread_main na jego własnych funkcjach (route_cmd, map_input, tick_camera, tick_move, plan, reload), a obraz powstaje tym samym wywołaniem renderera z tej samej sceny; zgodność listy rysowania okna ze sceną sprawdza test_draw_is_fresh. Błąd wyłącznie w ciele thread_main lub World::render (np. pominięte tick_move w pętli) nie zostanie wykryty.
D. Niedostępne pola i metody (nie zmieniano widoczności): World::render, World.battle (pominięty tick_battle; bitwy w scenariuszu nie ma), World.objects, World.draw, World.zoom, mutowalny dostęp do sceny. Z tego powodu na klatkach testu brak plakietek miast (label_batches wymaga &mut).
E. Stan „okno bez żadnej sesji” nie jest objęty: test_world wymaga sceny. Test zaczyna z otwartą inną grą (mapa Malenki), a nowa gra przechodzi przez prawdziwe pełne wczytanie w World::reload.
F. CI: w .github nie ma kroku z cechą gpu3d, więc test nie działa automatycznie w CI. Gdy krok powstanie, musi mieć lavapipe.
G. Dodana opcja diagnostyczna: CIV_GPU3D_E2E_DIR=<katalog> zapisuje klatki PNG (wzór CIV_GPU3D_FRAME_PNG).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
