STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-KLASTRY-GALEZIE-TEST-20261225
GOAL: Każda osiągalna gałąź wyboru środka klastra gracza ma wektor z uruchomionego pinu, zgodny w porcie, a zepsucie tej gałęzi czerwieni test.
ROLA: Evaluator, runda 1/5. Oceniany commit: 0fc89bdac970b9f74e206fd061c10209aad3e548

## WYNIK
Praca Operatora się potwierdza, z jednym brakiem w teście. Osiągalna gałąź tylko dla gracza (web clusters.ts:3450) nie ma skutecznego wektora: jej zepsucie w porcie przechodzi. Port jest w tym miejscu poprawny, więc kod gry się nie zmienia.

## USTALENIA DO NAPRAWY
1. rust-port/engine/tests/p6_d4_cluster_center_branches_vectors/gen_cluster_center_branches.mjs, lista `CASES`: brak przypadku, w którym ćwiartki przesuwają gotowy klaster gracza, gdy są miasta-państwa.
   Web clusters.ts:3450-3454 (`if (relocateKi === 0)`) liczy wtedy od nowa `pendingStateSlots` gracza; w porcie to `if relocate_ki == 0` pod koniec `enforce_quarter_spread_on_klastry` w cluster_layout.rs.
   Oba wektory ze znacznikiem `klastry.quarterMovesPlayer` (`quarters-move-center`, `quarters-move-capital`) mają `states: 0`, więc lista slotów jest pusta w obu wersjach.
   Dowód: pominięcie tego bloku w porcie zostawia 4/4 testy zielone. Gałąź jest osiągalna: w `--fuzz` pinu 10 przypadków z miastami-państwami ją wykonuje, np. 50162, 50175, 50287, 51307, 200434. Usunięcie bloku w webie zmienia wynik w 8 z 8 sprawdzonych. Po dodaniu tych przypadków port bez mutacji jest zgodny, a mutacja czerwieni test na wszystkich 10.
   Oczekiwana poprawka: dodać taki przypadek, np. `['quarters-move-capital-states', () => fuzzCase(50175)]` (mapa 40x30), wygenerować wektory od nowa i potwierdzić mutacją. Zalecany osobny znacznik (np. `klastry.quarterMovesPlayerStates`) w generatorze i w `BRANCHES`, żeby test pokrycia pilnował tego przypadku.

## UWAGI (bez wymaganej poprawki)
- Test nie porównuje łącznej liczby losowań: pole `draws` w wektorach `compute` jest nieużywane, a pozycję losowania przed kolejnymi wywołaniami bierze z webu. Skutek jest pilnowany pośrednio: dodatkowe losowanie po dominacji, drugim wymuszonym, wymuszonym z heksem i wymuszonym bez heksu za każdym razem czerwieni test.
- Web rzuca wyjątek („Cannot read properties of undefined (reading 'length')”) na 34 z 3548 moich małych map syntetycznych, już po wyborze środka gracza. Generator odrzuca takie mapy, a raport Operatora o tym nie wspomina. Zachowania portu na nich nie mierzyłem; to poza tematem.

## KRYTERIA
| Nr | Ocena | Dowód własny |
|---|---|---|
| 1 | TAK, z luką z ustalenia 1 | Tabela porównana z kodem pinu; poza :3450 nie znalazłem brakującej gałęzi |
| 2 | TAK | Dowody N1-N8 sprawdzone w kodzie pinu, bez zastrzeżeń. 3548 nowych przebiegów `--fuzz` (50000-51547, 200000-201999): 0 trafień znaczników gałęzi uznanych za nieosiągalne |
| 3 | TAK | Wektory odtworzone z pinu co do bajtu (66 s, mapa Standardowy 55 s). Dodatkowo port zgodny z webem na 295 nowych przypadkach, których Operator nie użył w wektorach |
| 4 | TAK | Test istnieje, 4/4 zielone, bez `#[ignore]` |
| 5 | TAK, z luką z ustalenia 1 | Mutacje niżej |
| 6 | TAK | p6_d4_player_cluster, p6_d4_start_hex i p6_d4_genopts_session zielone w pełnym suite_g04 |

## MUTACJE (własny worktree)
- 38 mutacji Operatora powtórzonych: 34 czerwone, 4 zielone, tak jak w raporcie. Trzy mutacje z pozycji 29 (`fallback-no-mass-gate`, `skip-strict`, `forced-no-capital`) są czerwone.
- 10 mutacji własnych: 7 czerwonych (bramka Polarnych w układzie gracza; stary środek po ćwiartkach; dodatkowe losowanie w trzech miejscach bez heksu; stary układ po poprawce stolicy; lista strict bez sortowania).
- 3 własne zielone. Dwie są równoważne z kodu: pominięty warunek lokalnego lądu przy drugim wymuszonym (zawiera go bramka masy) i pominięty `preferred` w poprawce stolicy (wchodzi tam tylko heks, który bramki masy nie spełnia). Trzecia to ustalenie 1.

ZMIANY/COMMIT: brak zmian w kodzie i brak commita; tylko ten raport. Diff e5fad4d3f..0fc89bdac: 15 plików, wszystkie z allowlisty; `src/` i `Cargo.toml` bez zmian. Zmiany w `tests/suites/` są zgodne z generate.py.

## TESTY
RUSTUP_TOOLCHAIN=1.100.1, świeży worktree na ocenianym commicie:
- pełny `suite_g04`: 331 passed, 0 failed, 4 ignored (590 s przy obciążonej maszynie);
- pełny `suite_g06` (z p6_m00_skeleton): 330 passed, 0 failed;
- `suite_guard`: 7 passed;
- `cargo clippy --locked --all-targets -- -D warnings`: 0; `cargo fmt --check`: 0;
- `tests/suites/generate.py`: 0 plików zmienionych;
- `git diff --check`: czysto;
- KOD-EN: 0 trafień, 1 ostrzeżenie nieblokujące (`.miasta`).

Mój worktree, `.target` i pliki robocze usunięte, procesów w tle brak.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
