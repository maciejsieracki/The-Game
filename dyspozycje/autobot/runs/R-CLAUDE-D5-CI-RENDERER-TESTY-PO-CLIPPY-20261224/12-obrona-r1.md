# 12-obrona-r1 — R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224
GOAL: Odpowiedzieć na trzy zarzuty Evaluatora (runda 1) i naprawić te, które są trafne, z dowodem; bramki C6 zielone.
ZMIANY/COMMIT: baza 8edc905ea875b03d7062453b69bb3e0f1c8ae270, gałąź claude-wip/d5-testy-po-clippy. Zmienione pliki (allowlista): `tools/rust-testy-po-lint.mjs`, `tools/rust-testy-po-lint.test.mjs`, `.github/workflows/rust-renderer.yml` (tylko komentarz nad `timeout-minutes: 30` w jobie linux), katalog runu (ten raport). SHA commita: pole `commit` wyniku StructuredOutput. Pliki `gra/` nietknięte, bez `git add -A`.
TESTY: patrz sekcja „Bramki” niżej.
BLOKADY: brak. Nie uruchamiano cargo (zbędne dla C5/C6), nie uruchamiano natywnej aplikacji Tauri, nie uruchamiano warunków GitHub Actions lokalnie (niemożliwe; opieram się na pomiarach z gh api i na wzorze z rust-engine.yml).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator i Final Control runda 2 (ten sam TEMAT).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — strażnik nie widział `continue-on-error` na poziomie joba.
   Dowód luki (przed poprawką): w kopii `rust-renderer.yml` dodano `    continue-on-error: true` pod `    timeout-minutes: 30` w jobie linux. Guard na tej kopii dał `razem: jobs=26 test-steps-after-lint=11 violations=0`, rc=0.
   Poprawka: `tools/rust-testy-po-lint.mjs` — nowa stała `JOB_CONTINUE_ON_ERROR` (linia 41, `^ {4}continue-on-error:`) i funkcja `jobSetsContinueOnError` (linie 125-131). Szuka klucza we wszystkich liniach joba, więc obejmuje i klucz przed `steps:`, i klucz za nim. Joba bez kroków lint/test nie dotyczy. Naruszenie zgłaszane jako `step="(job)"` (linie 159-166).
   Dowód po poprawce: ta sama mutacja daje `FAIL .github/workflows/rust-renderer.yml job=linux step="(job)": job-level continue-on-error would hide a red result`, rc=1. Kopia bez mutacji: rc=0.
   Testy dodane w `tools/rust-testy-po-lint.test.mjs`: „job-level continue-on-error before steps is a violation” (l. 172), „... after steps is a violation too” (l. 182), „job-level continue-on-error: false and a job without lint or test steps pass” (l. 190), „mutation: job-level continue-on-error under timeout-minutes of the linux job turns the guard red” (l. 203, na prawdziwym pliku).
   Nagłówek straznika (linie 15-20) opisuje nowe naruszenie.
   Potwierdzenie braku takiego klucza w repo: `grep -rn "continue-on-error" .github/workflows/*.yml` daje wyłącznie komentarze (rust-renderer.yml:96, frontend-v2.yml:146, :213), więc aktualny CI nie zmienia się przez tę poprawkę.

2. PRZYJMUJĘ — komentarz cytował trzy przebiegi, a zakresy pochodziły z szerszego zbioru.
   Zweryfikowałem sześć zielonych przebiegów przez `gh api` (tylko odczyt; czas joba = `completed_at − started_at`, kroki testów z `steps[]`):

   | run | cały job [s] | testy CPU [s] | testy GPU [s] |
   |---|---|---|---|
   | 51677271171 | 797 | 226 | 466 |
   | 51675582025 | 1065 | 311 | 636 |
   | 51670077299 | 854 | 240 | 501 |
   | 51664311903 | 804 | 223 | 456 |
   | 51659917698 | 1054 | 320 | 633 |
   | 51657566815 | 784 | 223 | 464 |

   Zakresy: cały job 784-1065, testy CPU 223-320, testy GPU 456-636. Wartości zgodne z tabelą `10-operator-r1.md` (linie 50-55).
   Poprawka: `.github/workflows/rust-renderer.yml` linie 62-69 podają wszystkie sześć run ID i te zakresy. Zakres GPU 456-636 był poprawny także przed zmianą.

3. PRZYJMUJĘ — zdanie o czasie czerwonej ścieżki było wnioskiem podanym jako fakt.
   Poprawka: `rust-renderer.yml` linie 64-68: „Predicted, not measured: a red clippy also runs the test steps (the feature-gpu clippy step is then skipped), so that path should take no longer than a green run; no CI run of it exists yet.”
   Uzasadnienie wniosku (przewidywanie, nie pomiar): krok `Clippy (feature gpu)` nie ma `if:`, więc po czerwonym `Clippy (CPU only)` zostaje pominięty; kroki testów mają `(success() || failure()) && steps.rust.outcome == 'success'`, więc biegną. Ścieżka czerwona nie powinna być dłuższa od zielonej. Żadnego czerwonego przebiegu z nowym kodem nie zmierzono.

## Bramki (C6 i poprawka strażnika)

- `node --test tools/rust-testy-po-lint.test.mjs`: 22/22 pass, rc=0.
- `node tools/rust-testy-po-lint.mjs` (repo): `razem: jobs=26 test-steps-after-lint=11 violations=0`, rc=0.
- Mutacja job-level na kopii, przed poprawką: rc=0 (luka potwierdzona). Po poprawce: rc=1 z komunikatem `(job)`. Kopia tymczasowa usunięta.
- `actionlint .github/workflows/*.yml`: rc=0.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 262/262 pass, rc=0.
- `node tools/i18n/check-new-code-en.mjs --base b4bb94000836e27dfbe3c399d94e2ef7c046a61a`: `0 hit(s); 0 warning(s); 540 in-scope added line(s) in 4 file(s)`, rc=0.
- `git diff --check`: rc=0.
- Cargo: nie uruchamiano; brak katalogu `.target` do usunięcia.

## Uwagi (nie zarzuty)

- Warunki GitHub Actions (`success() || failure()`, `steps.<id>.outcome`) nie są uruchamiane lokalnie. Potwierdzi je pierwszy przebieg CI działu, zgodnie z dispatchem.
- Strażnik flaguje job-level `continue-on-error` tylko wtedy, gdy wartość to dosłownie `true`. Wyrażenie (np. `${{ ... }}`) nie jest flagowane. Taka sama granica dotyczy już kroków. Obecne workflow nie mają takich kluczy.
- Zarzut 2 wspomina „sześć przebiegów”. Tabela `10-operator-r1.md` (linie 50-55) zawiera dokładnie tę samą szóstkę, którą tu zweryfikowano przez gh api; nie ma nieznanego przebiegu.
