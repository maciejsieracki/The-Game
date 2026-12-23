# 11-evaluator-r1 — R-CLAUDE-D5-ACTIONLINT-WSZYSTKIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ACTIONLINT-WSZYSTKIE-20261223
GOAL: Każda zmiana w .github/ jest w CI sprawdzana actionlintem, więc niepoprawny workflow jest czerwony od razu.
ZMIANY/COMMIT: ocenany commit 2888c4e176741d59f2189a58d16cea86de8c35ee (gałąź claude-wip/d5-actionlint, baza 855d6436d). Diff względem bazy: `.github/workflows/actionlint.yml` (+76), `runs/R-CLAUDE-D5-ACTIONLINT-WSZYSTKIE-20261223/00-dispatch.md` (+42), `runs/.../10-operator-r1.md` (+67). Wszystkie pliki mieszczą się w allowliscie. Poza allowlistą: brak zmian. `gra/` nietknięte. `rust-engine.yml`, `tauri-windows.yml`, `rust-renderer.yml`, `frontend-v2.yml` bez zmian (K3 bez wyjątków). Brak `.github/actionlint.yaml`, co jest zgodne z dispatchem (plik opcjonalny).
TESTY:
- Narzędzie: actionlint 1.7.12 pobrany z release GitHub do katalogu poza repo. SHA-256 archiwum `8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8` zgodny z wpisem w `actionlint.yml` (linia 39) i z plikiem `actionlint_1.7.12_checksums.txt` z tego wydania. Archiwum zawiera plik `actionlint` na najwyższym poziomie, czyli rozpakowanie w kroku CI (linia 67) jest poprawne. Binarka `/usr/local/bin/actionlint` jest bajtowo identyczna (cmp).
- K1 (zgodność z plikiem, linie 13–39): `push` i `pull_request` z `paths: .github/**` (linie 14–19), `workflow_dispatch` (20), `permissions: contents: read` (22–23), własna `concurrency` (25–27), `timeout-minutes: 5` (33), SHA-256 w kroku pobierania (59–68), brak kontekstu `runner` w env joba. Wynik: spełnione.
- K2: `actionlint -no-color` bez argumentów w świeżym worktree na 2888c4e: exit 0 (cztery istniejące pliki i `actionlint.yml`). Probe shellcheck: `x="a b"; rm -rf $x` daje `SC2086`, exit 1, więc integracja shellcheck działa. Krok sprawdza obecność shellchecka i loguje wersję (linie 50–57). Wynik: spełnione, z notatką N1.
- K3: pełny lint 2888c4e: 0 błędów. `actionlint.yml` osobno: exit 0. Wynik: spełnione.
- K4: `git show d7116a5c7^:.github/workflows/rust-renderer.yml` → actionlint exit 1: linia 101:29 i 102:37 `context "runner" is not allowed here`. Te same linie co w raporcie Operatora. Kopie mutowane w katalogu tymczasowym: `runs-on` → `runs_on` daje `unexpected key "runs_on"` i `"runs-on" section is missing` (exit 1); `needs: nonexistent-job` w jobie `linux` daje `job-needs`, exit 1. Wynik: spełnione.
- K5: opis ograniczenia w nagłówku pliku (linie 7–9) jest zgodny z zachowaniem GitHub (plik z błędem składni nie uruchamia się, a job `actionlint` nadal raportuje go jako błąd). Wynik: spełnione.
- K6: poza zakresem tej rundy (wymaga pusha i przebiegu CI). NIE WYKONANO.
- `git diff --check` (855d6436d..2888c4e): czysto.
- Nie uruchamiano cargo, `npm` ani natywnej aplikacji. Worktree oceniający `eval-NLINT-WSZYSTKIE-20261223-r1` usunięty po ocenie.
BLOKADY: brak blokad technicznych. K6 czeka na osobną autoryzację pusha.
RUNDY: 1/5. Bez FAIL.
NASTĘPNY KROK: Obrona naprawia ustalenie 1 (raport Operatora, pole ZMIANY/COMMIT) na tym samym ID i gałęzi. Potem Final Control. K6 dopiero po osobnej autoryzacji pusha.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. `dyspozycje/autobot/runs/R-CLAUDE-D5-ACTIONLINT-WSZYSTKIE-20261223/10-operator-r1.md:7` — pole `ZMIANY/COMMIT` nie podaje SHA („Commit: SHA w polu `commit` wyniku operatora”), a minimalny kontrakt raportu wymaga SHA albo „brak zmian”. Odniesienie do nieistniejącego pola jest błędne. Poprawka: zastąpić to zdanie literalnym SHA `2888c4e176741d59f2189a58d16cea86de8c35ee` (commit z `actionlint.yml`). Zmiana tylko w raporcie, bez zmian kodu.

## Notatki (bez wymogu poprawki w tej rundzie)

- N1 (K2/K3): wynik zerowy zmierzono tylko na shellcheck 0.9.0 (lokalnie). Runner `ubuntu-latest` ma inną wersję, której workflow nie przypina ani nie weryfikuje; loguje ją tylko. Zatem brak błędów na runnerze jest potwierdzony dopiero przez K6 po pushu. Dispatch wymaga jedynie, żeby wersja była opisana, a to jest spełnione.
- N2: pyflakes niedostępny lokalnie. actionlint go pomija bez błędu, co nie dotyczy kryteriów.
- N3: pomiary czasu z raportu Operatora nie są kryterium i nie były weryfikowane.
