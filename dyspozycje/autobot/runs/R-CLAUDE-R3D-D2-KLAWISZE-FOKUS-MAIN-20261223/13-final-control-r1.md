# FINAL CONTROL r1: R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223
GOAL: Gdy trwa gra i aktywne jest okno main, klawisze kamery z webu ruszają kamerą 3D tak samo jak w web, z tymi samymi wyjątkami.

ZMIANY/COMMIT: ocenione 0b929acf4a4dfcf9c6a42e22f620eae77704c49c. Merge-base z bazą = f4e4568f0571c98c31e436061a2d9c23086a6b67. 9 plików, wszystkie w allowliście (mod.rs, camera.rs, testdata/main-keys.json, main.ts: import i jedno podpięcie, nowy controller/cameraKeys.ts, test, katalog runu). FC nie zmienił kodu i niczego nie commitował.

## Zarzuty
Brak zarzutów, więc brak orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (zmierzone ponownie w świeżym worktree)
1. PRAWDA. Tabela istnieje; sprawdzone w pinie 07d2fbd72: camera.ts:212, 222-223, 230-231, 274-289 i cityUxFrame.ts:122-146. Pozostałych odwołań do web FC nie otwierał.
2. PRAWDA. Fixture (80 kroków) przechodzi na faktycznym main.ts w jsdom i przez prawdziwe parse_input oraz CameraRig w Rust; mierzony jest ruch po naciśnięciu i zatrzymanie po zwolnieniu.
3. PRAWDA. Ekran startowy, kreator, input/textarea/select/contenteditable: brak wysyłania.
4. PRAWDA na poziomie testów. Oba kierunki fokusu zwalniają klawisze, bez podwójnej prędkości.
5. PRAWDA. main: mysz, kółko, fokus, rozmiar i inne klawisze odrzucone; lista 8 klawiszy zamknięta.
6. PRAWDA. Widok 2D nic nie wysyła, brak preventDefault; klawisz trzymany przy przełączeniu jest zwalniany.
7. PRAWDA. Mutacje poniżej czerwienieją, bramki zielone.

TESTY:
- cargo test --features gpu3d --lib: 113 passed, 0 failed, 1 ignored.
- clippy --features gpu3d --lib --tests: tylko znane incompatible_msrv (engine bridge.rs:34).
- cargo fmt --check: czysto. git diff --check: czysto.
- tsc --noEmit: 0. node --test (jawna lista plików): 231 passed, 0 failed.
- Mutacje frontu (main.cameraKeys.test.mjs): bez podpięcia w main.ts 3 czerwone; bez blokady pól tekstowych 1; bez warunku activeGeneration 2; bez pamięci wysłanych klawiszy (held) 2.
- Mutacje Rust (gpu3d::tests): bez is_pan_key w filtrze 2 czerwone; bez zwalniania przy fokusie map3d 2; filtr main wyłączony 3.
- Próbne scalenie z D2-21 (3f15e101f): bez konfliktów; na scalonym drzewie tsc 0 i node --test 242 passed, 0 failed. Rust na scalonym drzewie nie był uruchamiany. Nasłuchy rozłączne: cameraKeys przyjmuje tylko 8 klawiszy i nie zatrzymuje zdarzeń.

## Uwagi (nie wymagają poprawki przed integracją)
- U1. Pole tekstowe: web przesuwa mapę także podczas pisania, port nie. Różnica wymagana kryterium 3 i opisana w tabeli.
- U2. Po przejściu fokusu z wciśniętym klawiszem ruch staje do następnego powtórzenia klawisza; przy dwóch klawiszach system powtarza tylko ostatni. Opisane w tabeli.
- U3. W widoku 3D strzałki mogą jednocześnie przewijać długi widok sesji w main; w web strona się nie przewija. Opisane w tabeli; kandydat na osobny temat.
- U4. Kolejność zdarzeń fokusu i klawiszy między prawdziwymi oknami: NIE_ZMIERZONO (zakaz natywnego uruchamiania).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
