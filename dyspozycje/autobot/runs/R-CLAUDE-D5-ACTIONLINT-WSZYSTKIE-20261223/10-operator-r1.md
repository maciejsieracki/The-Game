# 10-operator-r1 — R-CLAUDE-D5-ACTIONLINT-WSZYSTKIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ACTIONLINT-WSZYSTKIE-20261223
GOAL: Każda zmiana w .github/ jest w CI sprawdzana actionlintem, więc niepoprawny workflow jest czerwony od razu.
ZMIANY/COMMIT: nowy plik `.github/workflows/actionlint.yml` (allowlista: tak). Pozostałe pliki z allowlisty bez zmian: `.github/actionlint.yaml` nie był potrzebny, `rust-engine.yml` i `tauri-windows.yml` nie wymagały korekty (K3 bez wyjątków). Commit: 2888c4e176741d59f2189a58d16cea86de8c35ee (worktree claude-wip/d5-actionlint). Nic nie pushowano.

## Wykonanie kryteriów

- K1 — `.github/workflows/actionlint.yml`: wyzwalacze `push` i `pull_request` z `paths: .github/**`, `workflow_dispatch`, `permissions: contents: read`, własna `concurrency`, `timeout-minutes: 5`. actionlint w wersji 1.7.12 jest pobierany z wydania GitHub i weryfikowany SHA-256 (`8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8`, zgodnie z plikiem `actionlint_1.7.12_checksums.txt` z wydania). Skrypt pobierania nie jest brany z gałęzi main. Sumę sprawdzono lokalnie: `sha256sum -c` → OK. Pobranie działa poza repo (`scratchpad/actionlint-dl`).
- K2 — komenda `actionlint -no-color` bez argumentów znajduje `.github/workflows` i sprawdza wszystkie pliki tam leżące, także przyszłe. Shellcheck pochodzi z obrazu runnera; krok go wymaga (brak = błąd) i zapisuje wersję w logu. Lokalnie: shellcheck 0.9.0. Dowód, że integracja shellcheck działa: probe z `x="a b"; rm -rf $x` daje `SC2086` (exit 1).
- K3 — stan PRZED i PO: 0 błędów dla wszystkich plików w `.github/workflows` (rust-engine, rust-renderer, frontend-v2, tauri-windows). Żadnego ostrzeżenia do naprawy, więc nie zmieniano plików innych tematów (poz. 3, 19) ani nie dodawano wyjątków w konfiguracji.
- K4 — dowód na historycznym pliku: `git show d7116a5c7^:.github/workflows/rust-renderer.yml` (wersja sprzed naprawy z kontekstem `runner` w env joba). actionlint wykrywa błąd (exit 1):
  `context "runner" is not allowed here. available contexts are "github", "inputs", "matrix", "needs", "secrets", "strategy", "vars"` na liniach 101 i 102 (`WEB_COMPARE_WORK`, `PLAYWRIGHT_BROWSERS_PATH`). Dwa dodatkowe uszkodzenia, każde w osobnej kopii testowej:
  - literówka klucza `runs-on` → `runs_on` w trzech jobach: `unexpected key "runs_on" for "job" section` oraz `"runs-on" section is missing` (exit 1);
  - `needs: nonexistent-job` w jobie `linux`: `job "linux" needs job "nonexistent-job" which does not exist in this workflow [job-needs]` (exit 1).
  Kontrola nie jest więc ślepa; zakaz globalnego wyłączania reguł zachowany (żadna reguła nie wyciszona, brak pliku konfiguracji).
- K5 — ograniczenie opisane w nagłówku pliku: niepoprawny inny workflow nie blokuje uruchomienia actionlint.yml (GitHub odrzuca tylko jego), ale błąd w samym actionlint.yml blokuje go od razu.
- K6 — NIE WYKONANO (wymaga push i przebiegu CI; poza zakresem tego etapu).

## Pomiar PRZED / PO

PRZED (binarka z `/usr/local/bin/actionlint`, bajtowo identyczna z zweryfikowaną wersją 1.7.12, `cmp` OK), cztery istniejące pliki w `.github/workflows`:
- wynik: exit 0, 0 błędów, 0 ostrzeżeń;
- czas: real 0,211 s, user 0,186 s, sys 0,078 s.

PO (pełne wywołanie jak w CI: `actionlint -no-color` z katalogu głównego, ta sama binarka), pięć plików, w tym `actionlint.yml`:
- wynik: exit 0, 0 błędów;
- czas: real 0,095 s, user 0,181 s, sys 0,069 s.

Warunki: równoległe tematy działały na tych samych 4 rdzeniach; pomiar jest mały i krótki, więc porównanie ma charakter orientacyjny. Cargo nie uruchamiano, `CARGO_TARGET_DIR` nie był tworzony, nic do usunięcia.

## Weryfikacja składni i wymagań

- `actionlint -no-color .github/workflows/actionlint.yml` → exit 0; `python3 -I` potwierdza strukturę YAML (`permissions: {contents: read}`, `timeout-minutes: 5`).
- `git diff --check` → czysto.
- W env joba nowego pliku nie użyto kontekstu `runner` (stałe wartości wersji i SHA-256).

## Ustalenia i ograniczenia (notes)

- Wersja shellcheck na runnerze ubuntu-latest nie jest przypięta; plik ją zapisuje w logu i wymaga jej obecności, ale nie wymusza konkretnej wersji. Przypięcie wymagałoby pobierania shellchecka z sumą SHA-256, co wykracza poza zakres tematu.
- pyflakes: brak na tej maszynie (`verbose: Rule "pyflakes" was disabled`). Integracja pyflakes nie jest wymuszana; actionlint ją pomija, gdy narzędzia brak. Nie dotyczy to dziś żadnego pliku (bloki Pythona w workflow nie występują w sprawdzonym zakresie).
- Nie zmieniano `gra/`, nie uruchamiano `npm`, nie tworzono PR, nie pushowano, nie mergowano.

## Testy (zbiorczo)

- actionlint PRZED: exit 0 (4 pliki).
- actionlint PO: exit 0 (5 plików).
- K4 historyczny rust-renderer.yml: exit 1 (runner-w-env + 2 uszkodzenia testowe).
- Probe shellcheck: exit 1 (SC2086).
- YAML parse: OK.
- `git diff --check`: OK.

## BLOKADY

Brak blokad technicznych. K6 zależy od pusha i CI, więc czeka na osobną autoryzację.

## RUNDY

1/5 — pierwsze przejście bez FAIL.

## NASTĘPNY KROK

Evaluator r1 na tym samym ID: weryfikacja K1–K5 niezależnie od Operatora (w tym ponowny K4 na historycznym pliku i sprawdzenie sumy SHA-256 bez korzystania z lokalnej binarki). Potem Final Control. K6 po pushu tylko po osobnej autoryzacji.

## DEPLOY/PUSH: NIE WYKONANO
