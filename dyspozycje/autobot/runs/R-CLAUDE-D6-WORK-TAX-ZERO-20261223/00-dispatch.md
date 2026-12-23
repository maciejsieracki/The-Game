# DISPATCH R-CLAUDE-D6-WORK-TAX-ZERO-20261223
TEMAT: R-CLAUDE-D6-WORK-TAX-ZERO-20261223
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: B (osobne subagenty)
MODEL + EFFORT: Operator opus/low, Evaluator opus/low, Obrona opus/low, Final Control opus/low

## WYZWALACZ
Pilny przydział orkiestratora 2026-12-23 (przed pozycją 2 D6): wg D5 CI rust-engine na wip jest czerwone (Linux, Windows) przez edge_tax_for_work_amount_bitexact.

## KONTEKST
rust-port/engine/src/domain/work_tax.rs:57,61 używa x.floor().max(0.0) i rate.max(0.0). Hipoteza do sprawdzenia: f64::max nie gwarantuje znaku zera dla (-0.0, 0.0), więc wynik zależy od wersji kompilatora; w JS Math.max(0, -0) zwraca +0. Web: gra/src/game/work-tax.ts:8 na pinie 07d2fbd72. Ten sam wzorzec jest w convert_work_pool_to_tax.

## GOAL
tax_for_work_amount i convert_work_pool_to_tax dają wynik bitowo równy webowi (pin 07d2fbd72), łącznie ze znakiem zera, niezależnie od wersji rustc.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Przyczyna wykazana pomiarem: wynik JS (node) i Rust dla wejść z -0.0; wskazane wejścia wektora, które padają w CI.
K2. tests/p6_repin_d_work_tax_edge.rs i pozostałe testy work_tax przechodzą na 1.97.0 i na wersji stable z CI (1.100.1), jeśli da się ją zainstalować; jeśli nie, NIE_ZMIERZONO z powodem.
K3. Testy i progi nieosłabione: istniejące asercje i wektory bez zmian.
K4. Nowa asercja: wejścia z -0.0 dają +0.0 (to_bits), czerwona na kodzie sprzed poprawki przynajmniej na wersji z CI.
K5. Lista innych miejsc engine/src z tym samym ryzykiem jako kandydaci w raporcie, bez zmian w nich.

## ALLOWLISTA
rust-port/engine/src/domain/work_tax.rs, rust-port/engine/tests/p6_repin_d_work_tax_edge.rs, dyspozycje/autobot/runs/R-CLAUDE-D6-WORK-TAX-ZERO-20261223/**

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-worktax, gałąź claude-wip/d6-work-tax-zero, baza 5aa0efdb94417e67f092d17a29505f7cdf74b92e.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielony test na 1.97.0 niczego nie dowodzi: tam był zielony także przed poprawką. Nie pisz „działa na stable”, jeśli nie uruchomiono go na wersji z CI.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator wskazuje defekt z miejscem i poprawką; Obrona na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, bez PR, bez parity-v2, bez deployu. Nowy kod po angielsku.

## BRAMKI
Pełny cargo test engine (--no-fail-fast, porównanie z bazą), clippy --all-targets -D warnings, fmt --check, git diff --check. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany po bramkach.
