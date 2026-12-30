> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 11-evaluator-r1 — R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230
GOAL: Krok, którego porażka nie czerwieni CI, nie liczy się jako pokrycie fmt, Clippy ani testów.
ZMIANY/COMMIT: ocenione 1ed70045ccf27d0d5f1ea33be82052d4b56c5fd9 (claude-wip/d5-straznik-luki), baza 57157e176f7af333d45f2812c66a6dd808360f3a. Diff: 3 pliki, +301/−26: tools/rust-lint-coverage.mjs (allowlista), tools/rust-lint-coverage.test.mjs (allowlista), dyspozycje/autobot/runs/R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230/00-dispatch.md (katalog runu). Brak zmian w .github/workflows i gra/. Raport operatora (P1: spis i próbki) nie istnieje w commicie.
TESTY:
- Świeży worktree --detach na 1ed70045cc, usunięty po ocenie.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 542 pass, 0 fail.
- node --test tools/rust-lint-coverage.test.mjs: 93 pass; filtr bypass: 56 pass.
- node tools/rust-lint-coverage.mjs --root .: exit 0; bypass total: 0 na obecnych workflow.
- node tools/i18n/check-new-code-en.mjs --base 57157e176f7af333d45f2812c66a6dd808360f3a: 0 trafień, mode=error.
- actionlint .github/workflows/*.yml: exit 0. git diff --check 57157e1..1ed70045: czysto.
- Sondy poza testami repo, wynik bypassFindings:
  - S1: job continue-on-error: true PO bloku steps — NIE wykryte (fmt+clippy liczone jako pokrycie). S2: job if: false po steps — NIE wykryte. Kontrola (klucz przed steps) — wykryte. PyYAML parsuje klucz jako job-level; actionlint przepuszcza.
  - C: `cargo fmt --all -- --check || cat log.txt` — NIE wykryte. D: `|| (exit 0)` — NIE wykryte. E: `|| /bin/true` — NIE wykryte.
  - F: `! cargo fmt ...` — NIE wykryte.
  - K: step `if: 0` — NIE wykryte.
  - N: step `shell: bash -e {0}` z `cargo test ... 2>&1 | tee x` — NIE wykryte.
  - Wykryte poprawnie: `|| true # komentarz`, job/step `if: ${{ false }}`, step `continue-on-error: ${{ true }}`, `set +o errexit`, `shell: bash` z potokiem, `set -o pipefail` z potokiem (bez fałszywego alarmu).
- Testy mutacji w repo obejmują tylko clippy `|| true` i test `continue-on-error` w rust-lint.yml.
BLOKADY: nie sprawdzono przebiegu CI na wip (brak wyniku runu w tej ocenie); ocena oparta na lokalnym uruchomieniu strażnika na workflow z commita. Cargo nie było potrzebne.
RUNDY: 1/5. Ostatni werdykt: FAIL.
NASTĘPNY KROK: Operator (ten sam ID, gałąź claude-wip/d5-straznik-luki): usunąć luki z ustaleń 1–5, dodać testy P3 dla każdej formy, dołączyć raport P1 z próbkami; potem Evaluator r2 i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (defenseNeeded = true)

1. tools/rust-lint-coverage.mjs:155 i :161-163 (oraz :165 jobBash) — `header` to linie zadania przed `steps:`. Job-level continue-on-error / if po bloku steps (poprawny YAML) są ignorowane. Poprawka: dla kluczy job-level (4 spacje) skanować cały job.lines; analogicznie shell: dla pipefail. Testy: after-steps dla fmt, clippy, test; mutacja rust-lint.yml.

2. tools/rust-lint-coverage.mjs:63 (LINE_FALLBACK) — `|| cat log.txt`, `|| /bin/true`, `|| (exit 0)` przechodzą. Poprawka: każdy `||` po poleceniu cargo w tej samej logicznej linii jako bypass (zero trafień na obecnych workflow) albo dopisać te formy; test z próbką.

3. tools/rust-lint-coverage.mjs:209-213 (reason) — negacja `! cargo ...` nie jest wykrywana. Poprawka: `^\s*!\s*cargo` jako bypass; test z próbką.

4. tools/rust-lint-coverage.mjs:124 (isNonBlockingKey) — `if: 0` (także `${{ 0 }}`, `''`) to fałsz; krok się pomija, a strażnik go nie wykrywa. Poprawka: dodać 0, '', null do listy kluczy if; test z próbką.

5. tools/rust-lint-coverage.mjs:66 i :198 (SHELL_BASH) — każde `shell: bash` (także `bash -e {0}`) traktowane jako pipefail. Poprawka: pipefail tylko dla zwykłego `shell: bash` lub szablonu zawierającego pipefail; test z próbką `shell: bash -e {0}` z potokiem.

Uwaga (nie blokuje): warunki if: niebędące literałem false (np. github.event_name == 'never') nie są bypassem. Granica parsera; operator powinien to jawnie opisać w BLOKADACH.

Uwaga procesowa: brak raportu operatora z P1 (spis form i próbek) w commicie; kryterium „zmierzone próbkami” nie ma dowodu.
