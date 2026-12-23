# DISPATCH R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223
TEMAT: R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223 (pozycja 39 D6, część danych)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/high

## WYZWALACZ
Dział D3 (karta jednostki) wykrył inne wartości Falangi niż w webie. Pomiar D6: 75 jednostek po obu stronach, 35 różnych od pinu 07d2fbd72.

## GOAL
Dane jednostek silnika są takie jak w webie na pinie 07d2fbd72: rust-port/engine/data/units.json odpowiada gra/data/units.json z pinu, a dane pochodne i wektory liczone z jednostek pochodzą z uruchomienia generatorów na kodzie pinu.

## NAJPIERW
Źródłem jest wyłącznie git show 07d2fbd72:gra/data/units.json. Pliku gra/data/units.json z drzewa roboczego nie używaj: to inna, starsza wersja (58 jednostek różnych od pinu).
Pomiar wstępny do potwierdzenia: pola różne w silniku: Tech 27, fieldPower 9, Top3 3, Epoka 2, Historia 2; liczby walki tylko Falanga (meleeAttack 5→7, meleeDefence 10→12, piercing 2→4, Bonus vs Spearman % 0→30).
Lista użytkowników: git grep data/units.json w rust-port/engine (src, tests, data/derived); wzorzec wcześniejszego tematu: dyspozycje/autobot/runs/R-CLAUDE-DATA-REPIN-BUDYNKI-A-20261221/.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Raport zawiera tabelę wszystkich różnic stara → pin (jednostka, pole, było, jest).
K2. units.json silnika równy plikowi z pinu co do bajtu, a jeśli port stosuje normalizację, opisana i sprawdzona testem.
K3. Każdy plik data/derived zależny od jednostek sprawdzony; te, które się zmieniają, wygenerowane skryptem z pinu, z aktualnym opisem źródła.
K4. Wektory, które się zmieniają, pochodzą z generatora uruchomionego na pinie, nigdy z ręcznej edycji ani z wyjścia Rust. Lista zmienionych wektorów z powodem. Generatora, którego nie da się uruchomić, nie zastępuj: zgłoś.
K5. Test sprawdza statystyki Falangi oraz GetFieldPower dla jednostek ze zmienioną Mocą pola równe wartościom z pinu; czerwony na danych bazy.
K6. Komentarze w kodzie mówiące o starym pinie danych jednostek (np. ai_turn_purchase.rs ok. 28) zgodne z nowym stanem.

## ALLOWLISTA
rust-port/engine/data/units.json, rust-port/engine/data/derived/** (tylko pliki zależne od jednostek), rust-port/engine/src/** tylko tam, gdzie kod lub test przypina stare wartości jednostek albo opisuje stary pin, rust-port/engine/tests/** (wektory, generatory i oczekiwania zależne od jednostek, nowy test p6_repin_jednostki.rs), dyspozycje/autobot/runs/R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223/**.
Zakaz: gra/, zmiana formuł i logiki, pozostałe pliki danych (osobne tematy), render i DTO, mapgen, gpu3d.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-repin, gałąź claude-wip/d6-repin-jednostki, baza 5ddc381dd27f21227b54de3bd53f700420b5bc68.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Czerwony test po zmianie danych nie jest powodem, żeby wpisać w niego wynik Rust. Jeśli po regeneracji z pinu wektor nadal się nie zgadza, różni się formuła: zapisz to jako ustalenie i zgłoś, nie dopasowuj.

## CO JEST WADĄ
Blokuje: dane różne od pinu, wektor ręczny, naruszenie allowlisty, czerwona bramka. Styl i numer linii przesunięty o kilka wierszy to uwagi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Poprawka wskazanych punktów na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu.

## BRAMKI
Pełny cargo test engine (--no-fail-fast) RAZ po zmianie w każdym etapie, CARGO_BUILD_JOBS=2; clippy --all-targets -D warnings, fmt --check, git diff --check. Toolchainy: 1.97.0 (domyślny) i 1.100.1 (z CI).
