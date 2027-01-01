STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZAS-SILNIKA-20261231
GOAL: Poz. 164: czas joba Rust engine. Rozbicie na kroki (gh api, tylko odczyt) i podział na równoległe części bez pomijania testów (K1–K3 z 00-dispatch.md).
ZMIANY/COMMIT: ocena commita 257fbb9cbd (gałąź claude-wip/d5-czas), baza 61d616a9fb. Diff bazy: 7 plików, wszystkie w allowliście: .github/workflows/rust-engine.yml; rust-port/engine/tests/suite_guard.rs (w zakresie rust-port/engine/tests/suite_guard.rs); tools/ci-persist-credentials.mjs (tools/**); katalog runu R-CLAUDE-D5-CI-CZAS-SILNIKA-20261231 (00, 10, 12, 14). Brak zmian w gra/, .github/scripts/**, Cargo.toml, tests/suites/*. Commit 257fbb9cbd dotyka wyłącznie 10-operator-r1.md i 14-operator-r2.md. Evaluator nie zmieniał kodu i nie commitował. Worktree oceny (detached 257fbb9cbd) i jego CARGO_TARGET_DIR usunięte.
TESTY (wykonane przez Evaluatora we własnym worktree, świeży checkout 257fbb9cbd):
- K2 (zbiór celów): porównanie listy poleceń cargo w workflow bazy i HEAD. Baza: linux i windows mają po jednym `cargo test --all-targets`, po jednym `cargo test --test suite_slow --test p6_d4_relief_seeds` oraz po jednym `cargo clippy --test suite_slow --test p6_d4_relief_seeds`. HEAD: te same polecenia, slow przeniesione do jobów linux-slow (rust-engine.yml:242-292) i windows-slow (rust-engine.yml:293-347), komendy nie zmienione. Pozostałe polecenia (parity_suite, fmt, clippy --all-targets, bench, release bench, lint) bez zmian. Multiset poleceń identyczny, zbiór celów nie zmieniony.
- Warunki kroków: Slow `if: (success() || failure()) && steps.rust.outcome == 'success'`, Clippy (slow targets) `if: success() || failure()` w obu nowych jobach, zgodnie z bazą (baza: rust-engine.yml:119/:254 po stronie slow; HEAD: :287 i :343 w jobach slow w odpowiednim zakresie). Diff workflow nie zmienia tych warunków względem bazy poza przeniesieniem kroków.
- suite_guard: `cargo test --locked --test suite_guard` (CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, prywatny CARGO_TARGET_DIR): 36 passed, 0 failed, w tym real_tree_is_fully_registered. Czas: real 2m36s, user 6m28s (kompilacja od zera).
- cargo fmt --all --check: rc=0.
- actionlint .github/workflows/rust-engine.yml: rc=0.
- node tools/rust-testy-po-lint.mjs: jobs=34 test-steps-after-lint=10 violations=0, rc=0.
- node --test tools/*.test.mjs: 746 tests, 746 pass, 0 fail.
- python3 rust-port/engine/tests/suites/generate.py --check: OK, rc=0; python3 -m unittest w tests/suites: 14 OK.
- git diff --check 61d616a9fb HEAD: rc=0.
- K1 (czasy kroków): zweryfikowane przez gh run view 53025429063 (tylko odczyt). Linux: All engine targets 36,25 min, Slow 14,10 min, Clippy 1,25, Clippy (slow) 0,05, wall 59,63 min. Windows: All engine targets 49,52, Slow 17,68, Clippy 1,72, Clippy (slow) 0,08, wall 81,03. Liczby z tabeli K1 w 10-operator-r1.md zgadzają się z przebiegiem A.
- Przebieg B (53003866027) nie został ponownie pobrany; liczby B z raportu traktowane jako podane, nie zweryfikowane.

BLOKADY:
- Pkt A (wymagane statusy, DECISION dla właściciela, poza kodem): nowe joby linux-slow i windows-slow nie są widoczne dla ochrony gałęzi. Zarzut 1 z obrony pozostaje otwarty. Nie udało się tego sprawdzić: rulesets zwraca [], branches/main/protection zwraca 403. Jeśli wymagane są tylko nazwy istniejących jobów, czerwony slow nie zablokuje scalenia. Właściciel musi potwierdzić listę wymaganych checków przed READY_FOR_DEPLOY.
- Pkt B (K2c i koszt minut CI): oczekiwany czas ścienny nowych jobów (linux-slow ok. 25–30 min, windows-slow ok. 30–35 min) oraz koszt netto (ok. +35–50 min równoważnych Linux na przebieg) są szacunkami. Składnik budowy od zera w nowych jobach nie jest zmierzony. Pomiar wymaga push i przebiegu CI po osobnej autoryzacji. Blokada przed READY_FOR_DEPLOY, nie błąd kodu.
- Brak błędów w kodzie względem kryteriów K1–K3 w zakresie tego commita.

RUNDY: 2/10
NASTĘPNY KROK: Final Control (runda 2) ocenia diff 257fbb9cbd i ten raport. Owner decyduje o wymaganych checkach (pkt A) i autoryzuje push, po którym mierzony jest przebieg CI (pkt B). Dopiero wtedy READY_FOR_DEPLOY przez orkiestrator.
DEPLOY/PUSH: NIE WYKONANO
