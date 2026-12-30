# 00-dispatch — R-CLAUDE-D5-CI-CLIENT-TESTY-DUBEL-20261230

TEMAT: R-CLAUDE-D5-CI-CLIENT-TESTY-DUBEL-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 66617d9a764288f73b15d9e12358200277aa8ea4 (wip plus -fc poz. 91; zakres diffu licz od tego commitu)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-client-dubel, gałąź claude-wip/d5-client-dubel

## WYZWALACZ
Rejestr D5 poz. 94: 35 testów z engine/src/bridge.rs biegnie w testach klienta 6 razy (210 z 293 wykonań) przez #[path] w sześciu binarkach (rust-lint.yml:153-154); job klienta trwa 12 min (run 51698055742).

## GOAL
Każdy z tych testów biegnie w jobie klienta raz; żaden test nie znika.

## KRYTERIA
- K1: pomiar przed: lista (binarka, test) z cargo test -- --list i czas; po: to samo. Zbiór unikalnych nazw testów (moduł::test) po zmianie zawiera wszystkie sprzed; dubli bridge 0.
- K2: tylko pliki testów klienta (nowe lub istniejące) i ewentualnie CI; bez kodu produkcyjnego klienta, silnika (D3 nie zezwolił). Jeśli dubla nie da się usunąć bez zmiany produkcyjnej, pokaż to i zaproponuj, nie zmieniaj.
- K3: mutacja jednego z 35 testów bridge nadal czerwieni job; strażniki pokrycia (rust-testy-po-lint, rust-lint-coverage, cargo-locked-check) zielone.
- K4: cargo +1.100.1 test --locked klienta, fmt, clippy -D warnings, actionlint, node --test tools/*.test.mjs tools/i18n/*.test.mjs, KOD-EN --base 66617d9a764288f73b15d9e12358200277aa8ea4, git diff --check zielone.

## ALLOWLISTA
pliki testów klienta (tests/ i moduły testowe), Cargo.toml klienta tylko w sekcjach [[test]] bez zmian zależności, .github/workflows/rust-lint.yml, katalog runu. Komentarze po angielsku.

## PLAN TESTÓW
K1–K4; CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany po bramkach, df przed budową (próg 8 GB; inni agenci też budują).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Mniej wykonań nie znaczy „dobrze”: porównuj zbiory nazw, nie liczby.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują.

## DOPISEK 2026-12-30, RUNDA 2 (rozstrzygnięcie działu, sprawa techniczna)
Allowlista rozszerzona o tools/bramki-przed-push.map.json i jego test: dodaj ręcznie tylko dwa wpisy „rozbieznosci” dla rust-lint.yml (albo, lepiej, lokalną bramkę odpowiadającą nowym poleceniom), bez przeformatowania pliku. Potem K4 w całości.
