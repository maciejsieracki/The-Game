STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TEST-E2E-OKNA-20261223
GOAL: jeden test nowa gra → zaznaczenie → ruch → koniec tury → klatki, potwierdzający poprawny obraz stanu na każdym etapie, bez natywnego okna.
ZMIANY/COMMIT: oceniony 413f2027a54153b2dedb95873282008288aaf374; evaluator nie zmienia kodu.

## Werdykt
U1 i U2 z rundy 1 są naprawione: usunięcie modeli miast albo jednostek daje czerwony test. Wszystkie kryteria końca spełnione, wady do naprawy w zakresie tematu nie znalazłem.

## Kryteria końca
1. PRAWDA. Diff względem 78785842e: dispatch, e2e_tests.rs (nowy), 2 wiersze mod.rs pod cfg(test). Zgodny z allowlistą.
2. PRAWDA. Stan zmieniają tylko komendy mostu (plus FoundFirstCity, bez której gracz nie ma jednostki); okno dostaje SessionChanged przez Gpu3dHandle::send.
3. PRAWDA. Test wykonany na llvmpipe/Vulkan; zakres błędów Validation i kontrola niejednolitości przy każdej klatce okna.
4. PRAWDA. Start, położenia pośrednie (5 klatek), cel, tura okna = tura silnika, brak zawieszonej animacji. Model jednostki, model miasta i obrys są teraz sprawdzane w obrazie przy ich heksie.
5. PRAWDA. 8 własnych mutacji, 8 czerwonych (niżej).
6. PRAWDA. 5/5 zielonych: 35,68 / 37,29 / 35,76 / 35,68 / 36,01 s (cel < 60 s).
7. Nie znalazłem błędu kodu produkcyjnego.

## Własne mutacje (po każdej plik z kopii, git diff --quiet rc 0)
| Mutacja | Czerwona asercja |
|---|---|
| U1 bez modeli i obrysów miast | city:1# is not drawn at its place |
| U1a bez samych modeli miast | city:1# is not drawn at its place |
| U2 bez modeli jednostek | unit:2# is not drawn at its place |
| N1 modele jednostek przesunięte o 60 w osi x | unit:2# is not drawn at its place |
| N2 modele jednostek pod ziemią | unit:2# is not drawn at its place |
| N3 reload bez refresh | the picture did not change after the first city |
| N5 animacja przeżywa reload | a glide survived the end of the turn |
| N6 animacja zatrzymana | the glide never ends |
Mutacja N4 (klatka ruchu bez odrysowania) nie została wykonana: wzorzec skryptu trafiał w 3 miejsca. Ta sama mutacja była czerwona w rundzie 1 (E7), a jej asercja jest bez zmian.

TESTY (własny świeży worktree):
- cargo test --features gpu3d --lib: 97 passed, 0 failed, 1 ignored (perf, sprzed tematu); 41,26 s.
- clippy --features gpu3d --all-targets: rc 0, tylko znane incompatible_msrv bridge.rs:34.
- cargo fmt --check: czysto. git diff --check: czysto.
- Ta sama zmiana na bieżącym wip c973944f4: 107 passed, 0 failed, 1 ignored; git merge-tree bez konfliktu.
- Logi i skrypt mutacji: run-d2-20/eval2/.

## Uwagi nieblokujące
A. Kontrola położenia w obrazie jest zgrubna: różnica musi leżeć w promieniu 1/4 wysokości okna (75 px) od heksu. Dokładne położenie sprawdza osobno pozycja żetonu, nie obraz.
B. Model miasta po założeniu to tylko 7 px w klatce 480x300. Zmiana kamery lub modeli może dać czerwony test bez błędu w grze; to jawny koszt tej kontroli.
C. thread_main i World::render nadal nie są wykonywane (wymagają Presenter); jawna granica testu, nie do usunięcia w tej allowliście.
D. Stopka commita jest zgodna z instrukcją sesji (Claude Opus 5.6). Obrona zgłasza, że zlecenie żądało formy bez nazwy modelu; do rozstrzygnięcia przez orkiestratora, bez wpływu na kod.
E. Ślad evaluatora: omyłkowo uruchomiłem pełne `git fetch origin` (wszystkie gałęzie) we wspólnym repo i wysłałem mu sygnał przerwania. Pobieranie zostawiło w .git/objects/pack paczkę pack-de7c8d06 (ok. 2 GB, 10:26). Nie usuwałem jej, bo równoległe tematy mogą już z niej korzystać. Blokad git nie ma; na dysku zostało 45 GB.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
