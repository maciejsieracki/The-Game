# DISPATCH R-CLAUDE-D6-USTAW-ADV-A-20261223
TEMAT: R-CLAUDE-D6-USTAW-ADV-A-20261223 (pozycja 4 D6)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/high

## WYZWALACZ
Przydział orkiestratora: ZADANIA-DZIALOW.md, D6 poz. 4; dyspozycja z 2026-12-23 o co najmniej 3 tematach naraz.

## GOAL
Tryb zwycięstwa, liczba rywali, wyłączone miasta-państwa („off”) i tempo wybrane w kreatorze nowej gry działają w sesji silnika tak jak w webie (pin 07d2fbd72).

## KONTEKST (sprawdź, zanim zaczniesz; numery linii z rozpoznania na 5aa0efdb9)
- victoryMode: rust-port/engine/src/domain/playable.rs ok. 2734 ma stałe MocIDominacja, pole z ustawień (ok. 85) nieczytane; tryby gotowe w victory.rs (ok. 55, 63, 278-307). Web: gra/src/main.ts:43479.
- off: start_found.rs ok. 62-69 daje None, playable.rs ok. 1564 bierze city_states_count wprost. Web: main.ts:44436-44442 (off → 0).
- rivals: tylko walidacja, playable.rs ok. 259. Web: main.ts:44440.
- tempo (4 pola pace) → PlayerState: playable.rs ok. 1794, dotąd wołane tylko z testów. Web: main.ts:44499-44502.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Nowy test rust-port/engine/tests/p6_ustaw_adv_a.rs: dla każdego trybu zwycięstwa z webu gra utworzona przez ustawienia nowej gry kończy się (albo nie) w tej samej sytuacji co w webie; sprawdzane przez advance_turn. Czerwony na bazie.
K2. „off” daje 0 miast-państw w stanie sesji i na mapie, pozostałe wartości bez zmian. Czerwony na bazie.
K3. rivals działa jak w webie, także pierwszeństwo wobec cityStatesCount.
K4. Tempo trafia do stanu sesji wszędzie tam, gdzie zapisuje je web. Jeśli w sesji nie ma odbiorcy (np. PlayerState człowieka), zapisz to w raporcie z linią i podaj temat, który go doda; nie twórz sztucznego odbiorcy.
K5. Ustawienia przetrwają zapis i odczyt sejwu; nieznana lub brakująca wartość zachowuje się jak w webie.
K6. Generator mapy nie jest zmieniany. Jeśli bez zmiany w mapgen/** którekolwiek kryterium jest niewykonalne, opisz je jako zależność od działu D4.

## ALLOWLISTA
rust-port/engine/src/domain/playable.rs, victory.rs, start_found.rs, pliki pomocnicze silnika bezpośrednio potrzebne (bez DTO/render, mapgen), rust-port/engine/tests/p6_ustaw_adv_a.rs, istniejące testy silnika tylko wtedy, gdy utrwalały błąd (uzasadnienie z linią web), dyspozycje/autobot/runs/R-CLAUDE-D6-USTAW-ADV-A-20261223/**.
Równolegle trwa R-CLAUDE-D6-WOJNA-HAMULEC-20261223 (dyplomacja i wojna) i WORK-TAX-ZERO (work_tax.rs): nie dotykaj ich obszaru, w playable.rs zmieniaj tylko fragmenty ustawień i zwycięstwa.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-adva, gałąź claude-wip/d6-ustaw-adv-a, baza 78785842ecbc55047de8d817afbfd8db26f045bb.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Samo wczytanie ustawienia nie jest działaniem: test musi pokazać różnicę w stanie gry między wartościami ustawienia.

## PROCEDURA NAPRAWCZA PRZY FAIL
Zarzut wskazuje miejsce, linię web i oczekiwaną poprawkę; kolejna runda na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu.

## BRAMKI
Pełny cargo test engine (--no-fail-fast) porównany z bazą, clippy --all-targets -D warnings, fmt --check, git diff --check. Znany stan zastany bazy na stable z CI: edge_tax_for_work_amount_bitexact.
