# EVALUATOR, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-BITWA-JEDNOSTKI-20261225
GOAL: oddziały na planszy bitwy wyglądają w porcie tak jak w webie w spoczynku, w ruchu i w ataku, i pilnują tego stałe sceny web_compare.

Wynik: cel i pięć kryteriów spełnione, potwierdzone własnym pomiarem w świeżym worktree. Jest jedna drobna wada do poprawy: README w jednym miejscu nadal mówi o 61 scenach.

## ZMIANY/COMMIT

Oceniany commit af70559fa65adaec55f2a568c96871764efaabe1. Diff względem dispatchu edfa0ba69 (rodzic: baza 6e8f97f65) to 8 plików, wszystkie z allowlisty. Bez zmian w `gra/`, engine, client, src-tauri i w `rust-port/renderer/src`. Progi bez zmian. Nowe wpisy list są na końcu. `git diff --check` czysto. Kodu nie poprawiałem i nic nie commitowałem.

## USTALENIA

1. `rust-port/renderer/tools/web_compare/README.md:181`: zdanie „All 61 scenes of `run.sh --list-scenes` are on the high list of CI.” jest po tym commicie nieprawdziwe, scen jest 65. Dwa pozostałe miejsca w tym pliku (430 i 1348) commit poprawił, to pominął. Oczekiwana poprawka: „All 65 scenes”.

## KRYTERIA

1. Sceny: spełnione. Cztery nowe, `run.sh all` rc 0 w medium i w high, po 65 scen. Moje liczby są równe liczbom Operatora:

| scena | ROI | najniższe SSIM medium / high | najwyższe BAD% medium / high (limit 12) |
|---|---|---|---|
| battle_units | 45 | 0.9477 / 0.9480 | 9.97 / 9.76 |
| battle_units_siege | 24 | 0.9584 / 0.9599 | 8.47 / 8.44 |
| battle_units_move | 27 | 0.9240 / 0.9331 | 9.70 / 9.46 |
| battle_units_attack | 24 | 0.9327 / 0.9668 | 6.61 / 6.61 |

   Obejrzałem klatki obu stron wszystkich czterech scen (high). Nie widzę różnic w modelach, zwrocie, paskach, chorągwiach ani położeniu. Są tu różne kategorie, obie strony, paski od 5% do pełnych i łucznik z pustym paskiem amunicji.
2. Dane: spełnione. Liczba obiektów równa (11 629, 12 614, 11 170, 11 041), materiały i macierze bez różnic, największa różnica wartości oddziału 6.9e-18 przy progu 1e-6, także w ruchu i w ataku. Strona weba używa prawdziwego konstruktora i metod klasy (`_doMove`, `_doMeleeAttack`, `_moveDeployUnit`, `_updateMoraleBar`, `_updateAmmoBar`). Logika weba nie jest przepisana. Sprawdziłem to w kodzie pinu.
3. Negatywy: spełnione. Odczytałem wyniki 18 negatywów w medium i 17 w high: każdy rc 1, liczba czerwonych ROI taka sama w obu jakościach. Wyniku złego zwrotu w battle_units_attack w high nie odczytałem przed sprzątaniem; tu opieram się na pomiarze Operatora (15 ROI). W nawiasie najniższe SSIM w medium:

| negatyw | battle_units | siege | move | attack |
|---|---|---|---|---|
| brak oddziału | 2 (0.62) | 3 (0.53) | | |
| zła strona | 25 | 11 | | |
| zły zwrot | 26 (0.21) | 12 (0.28) | 16 (0.38) | 15 (0.30) |
| paski nieobrócone | 32 | 14 | | |
| inna chwila | | | 16 (-0.10) | 12 (-0.06) |
| złe HP | 11 (0.83) | 4 (0.86) | | |
| złe morale | 11 (0.80) | 5 (0.85) | | |
| zła amunicja | 6 (0.83) | | | |
| zły właściciel | 1 (0.888) | | | |

   Porównanie danych w medium (`WEB_COMPARE_BATTLE_DATA=1`) także odrzuca dziewięć odczytanych negatywów: HP, morale, amunicja, właściciel, zwrot, paski płaskie, brak oddziału i inna chwila w ruchu oraz w ataku. Dziesiątego, złej strony, nie odczytałem przed sprzątaniem; podaję go za Operatorem. Słabość obrazu dla koloru właściciela Operator podał uczciwie i wskazał test danych.
4. Różnice i droga okna: spełnione. Różnic portu nie znalazłem. Okno (`src-tauri/src/gpu3d/battle.rs`: `show`, `play`, `drawn`, `render_texture`) używa tych samych funkcji budowy, odtwarzania i obrotu pasków. Tabela elementów zgadza się z kodem pinu: `fadingUnits` nikt nie zapełnia, a wódz nie ma znaku na modelu.
5. Stare sceny: spełnione. Wyrenderowałem bazę 6e8f97f65 z osobnego worktree. 122 z 122 klatek portu (61 scen, medium i high) mają ten sam skrót co po zmianie.

## TESTY

- renderer: fmt i clippy 1.100.1 (bez cech i z gpu) rc 0; cargo test 854/0; z gpu, `--test-threads=1`, 997/0 (3 testy pomiarowe z `#[ignore]`);
- engine_inputs: clippy i fmt rc 0; `reference.test.mjs` rc 0;
- renderer `+1.88 check` z gpu rc 0;
- src-tauri gpu3d: clippy `--all-targets` rc 0, `test --lib` 310/0 (10 ignorowanych);
- client: 293/0; actionlint rc 0;
- `bramki-przed-push --plan` rc 0; krok kod-en uruchomiony osobno względem edfa0ba69: 0 trafień, 6 ostrzeżeń nieblokujących. Pozostałych szybkich bramek nie powtarzałem.

## UWAGI (bez wymaganej poprawki)

- W battle_units obraz nie łapie złego HP ani morale jednostki 13: jej ROI `bars@13` zostaje zielone w obu negatywach. Porównanie danych to łapie, więc kryterium 3 jest zachowane.
- Skróty klatek portu w medium i high są w scenach bitwy identyczne, bo te sceny mają stałą jakość high (`reference.mjs`). Różni się tylko rasteryzer weba.
- Limit czasu zadania CI to 45 minut. O ile wydłużą je cztery sceny, nie zmierzyłem.
- Klatek weba starych scen bitwy nie porównywałem ze stroną z bazy; to pomiar Operatora.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (jedna linia README), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
