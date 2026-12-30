# 11-evaluator-r1 — R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230
GOAL: Krok, którego porażka nie czerwieni CI, nie liczy się jako pokrycie fmt, Clippy ani testów.
ZMIANY/COMMIT: ocenione 1ed70045ccf27d0d5f1ea33be82052d4b56c5fd9 (claude-wip/d5-straznik-luki), baza 57157e176f7af333d45f2812c66a6dd808360f3a. Diff: 3 pliki, +301/−26: tools/rust-lint-coverage.mjs (allowlista), tools/rust-lint-coverage.test.mjs (allowlista), dyspozycje/autobot/runs/R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230/00-dispatch.md (katalog runu). Brak zmian w .github/workflows i gra/. Zakres mieści się w allowliście. Raport operatora (P1: spis i próbki) nie istnieje w commicie; w katalogu runu jest tylko 00-dispatch.md.
TESTY:
- Świeży worktree --detach na 1ed70045cc, usunięty po ocenie.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 542 tests, 542 pass, 0 fail.
- node --test tools/rust-lint-coverage.test.mjs: 93 pass, 0 fail; z filtrem bypass: 56 pass.
- node tools/rust-lint-coverage.mjs --root .: exit 0; fmt/clippy 7 pokryte + 1 wyjątek (spike-gpu-embed, jak w bazie); testy 6 pokryte + 1 wyjątek; bypass total: 0 (brak fałszywych alarmów na obecnych workflow).
- node tools/i18n/check-new-code-en.mjs --base 57157e176f7af333d45f2812c66a6dd808360f3a: 0 trafień, 0 ostrzeżeń, 264 dodane linie w 2 plikach, mode=error.
- actionlint .github/workflows/*.yml: exit 0.
- git diff --check 57157e1..1ed70045: exit 0, bez wyjścia.
- Sondy własne (poza testami repo, skrypty w scratchpadzie, bez zmian w repo), wynik bypassFindings:
  - S1: job continue-on-error: true PO bloku steps (poziom 4 spacji, za listą kroków) — NIE wykryte; fmt+clippy liczone jako pokrycie. Ten sam wynik dla if: false po steps (S2). YAML parsuje klucz jako job-level (PyYAML: continue-on-error=True), actionlint przepuszcza plik. Kontrola: ten sam klucz przed steps — wykryte (fmt, clippy).
  - C: `cargo fmt --all -- --check || cat log.txt` — NIE wykryte (fallback tylko dla true/:/exit 0/echo).
  - D: `... || (exit 0)` — NIE wykryte.
  - E: `... || /bin/true` — NIE wykryte.
  - F: `! cargo fmt ...` (negacja) — NIE wykryte; krok zielony przy porażce.
  - K: step `if: 0` — NIE wykryte (GitHub traktuje 0 jako fałsz, krok się pomija).
  - N: step `shell: bash -e {0}` z potokiem `cargo test ... 2>&1 | tee x` — NIE wykryte; SHELL_BASH traktuje każde `shell: bash` jako pipefail, a `bash -e {0}` pipefail nie ma.
  - Wykryte poprawnie: `|| true # komentarz`, `|| true` po `&& true`, job/step `if: ${{ false }}`, step `continue-on-error: ${{ true }}`, `set +o errexit`, `shell: bash` z potokiem, `set -o pipefail` w kroku z potokiem (bez falszywego alarmu).
- Mutacja prawdziwego workflow (testy jednostkowe z dispatchu P3) obejmuje tylko clippy `|| true` i test `continue-on-error` w rust-lint.yml; nie obejmuje powyższych form.
BLOKADY: brak wymagań zewnętrznych. Nie sprawdzono przebiegu CI na wip (dispatch: „przebieg na wip zielony”) — brak dostępu do wyniku runu w tej ocenie; ocena oparta na lokalnym uruchomieniu strażnika na workflow z commita. Cargo nie było potrzebne (P4: „Cargo niepotrzebne”).
RUNDY: 1/5. Ostatni werdykt: FAIL.
NASTĘPNY KROK: Operator (ten sam ID, gałąź claude-wip/d5-straznik-luki): usunąć luki z ustaleń 1–5, dodać testy P3 dla każdej formy z ustaleń, dołączyć raport P1 z próbkami (sekcja 11 raportu operatora), następnie Evaluator r2 i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (defenseNeeded = true)

1. tools/rust-lint-coverage.mjs:155 i :161-163 (oraz :165 jobBash) — `header` to linie zadania przed `steps:`. Job-level `continue-on-error` / `if` napisane po bloku `steps:` (poziom 4 spacje, poprawny YAML) nie są brane pod uwagę, więc zadanie zostaje „blocking” i fmt/clippy/test liczą się jako pokrycie. Poprawka: dla kluczy job-level (JOB_KEY_LINE, 4 spacje) przeszukiwać `lines` całego zadania, nie `header`; analogicznie `shell:` dla pipefail. Test: dodać przypadek „job continue-on-error po steps” i „job if: false po steps” dla fmt, clippy i test (plus mutacja rust-lint.yml z kluczem na końcu zadania).

2. tools/rust-lint-coverage.mjs:63 (LINE_FALLBACK) — fallback jest wąską listą (true, :, exit 0, echo). `cargo fmt --check || cat log.txt`, `|| /bin/true`, `|| (exit 0)` przechodzą. Poprawka: traktować każdy `||` po poleceniu cargo w tej samej logicznej linii jako bypass (konserwatywnie; na obecnych workflow zero trafień), albo co najmniej dopisać te formy. Test z próbką dla każdej formy.

3. tools/rust-lint-coverage.mjs:209-213 (reason) — negacja `! cargo ...` (krok przechodzi przy porażce) nie jest wykrywana. Poprawka: wykrywać `^\s*!\s*cargo` i `\|\|`-owe odwrócenia jako bypass; test z próbką.

4. tools/rust-lint-coverage.mjs:124 (isNonBlockingKey) — `if: 0` (oraz `if: ${{ 0 }}`, `if: ''`) to fałsz w GitHub Actions, krok się pomija, a strażnik go nie wykrywa. Poprawka: dodać wartości fałszywe („0”, „''”, „null”) do listy dla kluczy `if`; test z próbką.

5. tools/rust-lint-coverage.mjs:66 i :198 (SHELL_BASH) — każde `shell: bash` (także `shell: bash -e {0}`) jest traktowane jak pipefail. `bash -e {0}` nie ma pipefail, więc `cargo test ... 2>&1 | tee x` przechodzi jako pokrycie. Poprawka: pipefail uznawać tylko dla `shell: bash` bez własnego szablonu albo gdy szablon zawiera `pipefail` (`-o pipefail`/`-eo pipefail`); test z próbką `shell: bash -e {0}` z potokiem.

Uwaga (nie blokuje, do decyzji w r2): warunki `if:` niebędące literałem false (np. `if: github.event_name == 'never'`) nie są traktowane jako bypass. To świadoma granica parsera, o ile raport operatora ją jawnie opisze w BLOKADACH.

Uwaga procesowa: brak raportu operatora z P1 (spis form i próbek) w commicie; kryterium P1 „zmierzone próbkami” nie ma dowodu w runie.
