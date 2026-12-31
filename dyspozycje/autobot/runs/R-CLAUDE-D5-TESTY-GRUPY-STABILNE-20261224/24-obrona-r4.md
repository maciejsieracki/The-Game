STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: Dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę, a wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek.
ZMIANY/COMMIT: 6a4bf0792fdec6e8a8f8164a41a1231153f3c941 (gałąź claude-wip/d5-grupy-stabilne, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-grupy-stabilne, baza 6bdba9de7462d5e3e835e5e05156ca463565efbd). Allowlista: rust-port/engine/Cargo.toml (2 linie: przeniesienie komentarza "slow target" nad p6_d4_relief_seeds; blob a5920929b6, identyczny z generatorem), .github/workflows/rust-engine.yml (2 komentarze zawinięte, po 4 linie zamiast 2 w obu blokach "Slow targets"). Plik 24-obrona-r4.md w runs/<ID>/ nie jest commitowany (raporty z poprzednich rund są w gicie, ten pozostaje niezacommitowany w worktree). Gałąź nie wypchnięta, worktree nieusunięte.
TESTY:
- python3 tests/suites/generate.py (w rust-port/engine): zapisano 0 plik(ów), grup: 12; generate.py --check: exit 0, "OK: grupy i Cargo.toml zgodne z generatorem" (przed poprawką FAIL, ustalenie 1 Evaluatora).
- python3 -m unittest tests/suites/test_generate.py: Ran 14 tests, OK.
- actionlint .github/workflows/rust-engine.yml: exit 0.
- node tools/bramki-przed-push.test.mjs: pass 66, fail 0.
- node tools/cargo-locked-check.mjs: workflow=13 komend-cargo=55 Cargo.lock=8 naruszeń=0.
- git diff --check (zmiany w commicie): czysto.
- cargo +1.100.1 test --locked --test suite_guard (prywatny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0): 35 passed, 0 failed, 0 ignored, exit 0 (w tym 25 guard_rejects_* i real_tree_is_fully_registered). Prywatny target usunięty po bramkach.
- Nie uruchamiano ponownie clippy, fmt ani pełnego przebiegu testów silnika: zmiana dotyczy wyłącznie komentarzy w YAML i pozycji komentarza w Cargo.toml (bez zmiany celów [[test]] i kodu). Pełny przebieg silnika zostaje dla CI po pushu (G3 na końcowym commicie, G8 — poza tą rundą, NIE WYKONANO).
- G6 (czas) i G8 (CI po pushu): NIE WYKONANO w tej rundzie, zgodnie z dopiskiem działu.
BLOKADY: brak blokad infrastrukturalnych.
RUNDY: 4/5 (obrona r4). Limit 5 nie przekroczony.
NASTĘPNY KROK: Evaluator r5 powtarza generate.py --check, suite_guard i actionlint na 6a4bf0792fdec6e8a8f8164a41a1231153f3c941; potem Final Control r4. Decyzja człowieka w sprawie zawężenia warunku kroku "Slow engine targets" (ustalenie 3) — patrz odpowiedzi.
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY EVALUATORA r4 (23-evaluator-r4.md):

1. PRZYJMUJĘ — rust-port/engine/Cargo.toml: komentarz "# slow target: test = false, so `cargo test --all-targets` skips it; own CI step" przeniesiony tuż nad [[test]] name = "p6_d4_relief_seeds" (linia ~88), a z bloku p6_d4_deposit_stats usunięty. Dowód: git diff -- rust-port/engine/Cargo.toml pokazuje dokładnie tę jedną przesuniętą linię; git hash-object = a5920929b6966dbaf851a19da93150646a92e911 (zgodnie z wyjściem generatora); generate.py --check exit 0 z komunikatem "OK: grupy i Cargo.toml zgodne z generatorem". Poprawka w commicie 6a4bf0792f.

2. PRZYJMUJĘ — .github/workflows/rust-engine.yml: obie linie komentarza (blok "Slow targets", linie 103-106 i 234-237) przekraczały 120 znaków (143 znaki); zawinięte na 4 krótsze linie (najdłuższa poniżej 100 znaków). Dowód: awk 'length($0)>110' nie zwraca żadnej linii; actionlint exit 0; git diff --check czysto. Poprawka w commicie 6a4bf0792f.

3. DO DECYZJI CZŁOWIEKA — warunek kroku "Slow engine targets" if: always() && !cancelled() pozostaje bez zmian (linie 107 i 237). Zarzut jest trafny w tym sensie, że po nieudanym kroku "All engine targets" krok wolnych testów ponawia cargo test na tym samym buildzie i prawdopodobnie też padnie. Nie zawężam go samodzielnie, bo dispatch (G4) wymaga, by wolne testy biegły "zawsze", a jednocześnie wymaga "sensownego warunku, gdy build padł"; oba zapisy mogą być odczytane różnie, a wybór między nimi zależy od intencji działu. Dwie możliwości: (a) zostawić obecny warunek i odnotować w meldunku o integracji, że wolne testy biegną także po nieudanym buildzie głównym (koszt: ponowny build przy błędzie kompilacji); (b) zawęzić do if: always() && !cancelled() && steps.<krok główny>.outcome != 'failure', co oznacza, że przy błędzie kompilacji wolne testy nie biegną. Oczekiwany wybór: dział / orkiestrator. Do czasu decyzji zostaje wariant (a), bez zmiany kodu.

Uwagi do meldunku o integracji (poza zarzutami): suite_guard, generate.py i bramki map są zielone na tym commicie; pełny przebieg silnika i pomiar G6 nadal po pushu przez dział (CI), nie lokalnie.
