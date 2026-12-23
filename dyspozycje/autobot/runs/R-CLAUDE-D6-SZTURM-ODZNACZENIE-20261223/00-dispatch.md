# DISPATCH R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223
TEMAT: R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223 (pozycja 25 D6)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/high

## WYZWALACZ
Przydział orkiestratora 2026-12-23 z uwag działu D2: po szturmie zakończonym zdobyciem lub remisem web odznacza jednostkę, silnik nie.

## GOAL
Po zakończeniu szturmu na miasto zaznaczenie jednostki w stanie silnika jest takie samo jak w webie (pin 07d2fbd72) dla każdego wyniku: zwycięstwo atakującego i zdobycie miasta, zwycięstwo obrońcy, remis, porzucenie.

## NAJPIERW
Tabela z webu z numerami linii: wynik szturmu → co dzieje się z selectedId (gra/src/main.ts, okolice applyMapBattleOutcome ok. 34646-34744 i finishSiegeStormBattle ok. 36596-36727 oraz to, co woła je po bitwie). Teza działu D2 jest do sprawdzenia, nie do przyjęcia na wiarę. Jeśli web zachowuje się inaczej, obowiązuje web, a wynik „nie dotyczy” bez kodu jest poprawny.
Rust: domain/siege_battle_apply.rs ok. 1931 (odznaczenie tylko przy zwycięstwie obrońcy) i finish ok. 2113; domain/city_capture_apply.rs (apply_storm_capture).

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Tabela web kompletna dla czterech wyników, z liniami.
K2. Nowy test rust-port/engine/tests/p6_szturm_odznaczenie.rs: każdy wynik przez komendy bitwy oblężniczej (nie przez wpis do stanu), sprawdza selected_unit_id i pole selected jednostek; przypadki różne od bazy są czerwone na kodzie bazy.
K3. Zaznaczona jednostka niebiorąca udziału w szturmie zachowuje się jak w webie.
K4. Po szturmie nie zostaje zaznaczenie jednostki, która zginęła albo zmieniła miejsce wbrew webowi; stan po zapisie i odczycie jest taki sam.
K5. Pozostałe testy oblężeń bez zmian asercji.

## ALLOWLISTA
rust-port/engine/src/domain/siege_battle_apply.rs, rust-port/engine/src/domain/city_capture_apply.rs (tylko zaznaczenie), rust-port/engine/tests/p6_szturm_odznaczenie.rs, dyspozycje/autobot/runs/R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223/**.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-szturm, gałąź claude-wip/d6-szturm-odzn, baza d2dfefdb9b2d36a45695c1b764474685419be0ce.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie odznaczaj „na wszelki wypadek” we wszystkich gałęziach: każda zmiana ma mieć linię web.

## CO JEST WADĄ
Blokuje: niezgodność z webem, test niewykonujący komend, naruszenie allowlisty, czerwona bramka. Styl i numer linii przesunięty o kilka wierszy to uwagi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Poprawka wskazanych punktów na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu.

## BRAMKI
Pełny cargo test engine (--no-fail-fast) RAZ po zmianie w każdym etapie, CARGO_BUILD_JOBS=2. Osobnego pełnego pomiaru bazy nie rób: baza jest zielona poza ewentualnymi testami, które sprawdzisz pojedynczo, jeśli padną. clippy --all-targets -D warnings, fmt --check, git diff --check. Toolchainy: 1.97.0 (domyślny) i 1.100.1 (z CI).
