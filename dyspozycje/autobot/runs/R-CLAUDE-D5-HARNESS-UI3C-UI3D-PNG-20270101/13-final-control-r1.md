# 13-final-control-r1 — R-CLAUDE-D5-HARNESS-UI3C-UI3D-PNG-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-UI3C-UI3D-PNG-20270101
GOAL: Poz. 112: PNG ui3c i ui3d przełączono na raport bez dowodu z CI. Na podstawie przebiegów CI (tylko odczyt) przywrócić bramkowanie tam, gdzie obraz jest stabilny.
ZMIANY/COMMIT: Final Control nie zmienia kodu i niczego nie commituje. Oceniany stan: `d046ea5823` (gałąź claude-wip/d5-upng). Wytwór Operatora: `73959699f4` (`.github/workflows/frontend-v2.yml`). Zakres względem bazy `b6eb6d60e0` (merge-base potwierdzony, baza jest przodkiem): `.github/workflows/frontend-v2.yml` (+9/-5), katalog runu (00-dispatch, 10-operator-r1, 12-obrona-r1). Poza allowlistą: nic. Zmiany w `tools/**`, `ui2*`, `package.json`, `gra/`: brak.
TESTY: patrz tabela K1 poniżej oraz sekcja pomiarów dodatkowych.
BLOKADY: dynamiczna kontrola negatywna nie została ponownie zmierzona w tej sesji (brak Chromium/Playwright w kontenerze, `~/.cache/ms-playwright` nieobecny). Ocena bramki wykonana statycznie, patrz wiersz K2.
RUNDY: 1/10. Zarzut 1 (brak ustaleń do naprawy) rozstrzygnięty w tej rundzie.
NASTĘPNY KROK: orkiestrator decyduje o integracji po Final Control. Final Control nie integruje, nie pushuje i nie deployuje.
DEPLOY/PUSH: NIE WYKONANO

## Rozstrzygnięcie zarzutów

1. ODDAL. Zarzut nie wskazuje wady („Brak ustaleń do naprawy w zakresie tematu”). Niezależna weryfikacja nie wykazała defektu w zakresie tematu (patrz tabela). Nie ma czego naprawiać.

## Tabela kryteriów końca (K1-K3 z dispatchu, stan d046ea5823)

Pomiary wykonane w świeżym worktree `/tmp/claude-0/s/978716030049/scratchpad/fc-S-UI3C-UI3D-PNG-20270101-r1` (detached, d046ea5823), usuniętym po raporcie.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: plik:linia, gdzie PNG jest report-only | `grep -n pix_args .github/workflows/frontend-v2.yml`: linia 470 `pix_args=(--pix-report-only "$pix_reason")`, linia 472 `case "$h" in run-repin-ui3c \| run-repin-ui3d) pix_args=() ;; esac`, linia 473 wywołanie z `"${pix_args[@]}"`. Flaga report-only zostaje dla ui2c i ui3b. Komentarz (linie ~429-441) zgodny z zachowaniem. | spełnione |
| K1b: dane CI z co najmniej 10 przebiegów, bez rerunów | `gh run view <id> --log` (odczyt) dla 21 ID z raportu operatora. W każdym przebiegu linie `run-repin-ui3c:` (png=12, PIX_różnych=0, różnic=0) i `run-repin-ui3d:` (zrzutów=18, PIX_różnych=0, różnic=0). Wynik: 21/21 przebiegów zgodnych. Ponownie zmierzone: liczby PIX i różnic. | spełnione |
| K1c: stabilność per scena | Liczba scen (12 dla ui3c, 18 dla ui3d) i zerowe PIX_różnych potwierdzone w podsumowaniach 21/21. Sha256 PNG per scena nie zostały ponownie zmierzone (są w logu wspólnego kroku, nie w podsumowaniu). | częściowo zmierzone; sha per scena niezmierzone, patrz „Niezmierzone” |
| K2a: bramkowanie przywrócone dla ui3c i ui3d | Statycznie: dla ui3c/ui3d `pix_args=()`, brak `--pix-report-only`. `tools/dom-harness/pix-gate.mjs:24-26`: bez flagi `reportOnly: false`. `run-repin-ui3c.mjs:890`: `if (!eq && !PIX_GATE.reportOnly) diffs++;`. Stąd różnica PIX w ui3c/ui3d daje diffs > 0 i exit 1. | spełnione statycznie |
| K2b: kontrola negatywna (czerwienieje przy różnicy) | Dynamiczna kontrola nie została powtórzona przez FC (brak Chromium w kontenerze). Operator raportuje: ui3c EXIT 1, PIX_różnych=4; ui3d EXIT 1, PIX_różnych=8 (mutacja CSS w kopii weba). Nie zweryfikowane niezależnie. | nie da się zmierzyć w tej sesji (patrz „Niezmierzone”) |
| K2c: próg i decyzje produktowe bez zmian | `git diff --stat b6eb6d60e0 d046ea5823`: zmiana tylko w `.github/workflows/frontend-v2.yml` i katalogu runu. Brak zmian w `tools/**`. | spełnione |
| K2d: niestabilne sceny zostają z powodem | ui2c i ui3b zachowują `--pix-report-only "$pix_reason"` i komentarz „cause not established”. | spełnione |
| K2e: ui2* i package.json nietknięte (uwaga z dispatchu) | `git diff --stat` bez tych plików. | spełnione |
| K3a: `node --test` na `tools/*.test.mjs`, `tools/i18n/*.test.mjs`, `tools/dom-harness/*.test.mjs` zielone | `cd src-tauri/frontend-v2 && node --test <37 plików>`: tests 366, pass 361, fail 0, skipped 5, EXIT 0. Pominięcia są w zastanym kodzie testów. | spełnione |
| K3b: `git diff --check` czysty | `git diff --check b6eb6d60e0 d046ea5823`: brak wyjścia, OK. | spełnione |
| K3c: bramka języka 0 | `node tools/i18n/check-new-code-en.mjs --base b6eb6d60e0`: `0 hit(s); 0 warning(s); 9 in-scope added line(s) in 1 file(s)`, EXIT 0. | spełnione |

Pomiary dodatkowe: `actionlint .github/workflows/frontend-v2.yml` EXIT 0. Parsowanie YAML (python yaml) OK. `npm ci` w worktree FC EXIT 0. Cargo nie był używany (harnessy w JS), więc `CARGO_TARGET_DIR` nie powstał.

## Niezmierzone (z powodem)

- K2b, dynamiczna kontrola negatywna (czerwień przy różnicy): w kontenerze nie ma Chromium/Playwright (`~/.cache/ms-playwright` nieobecny). Instalacja przeglądarki to zmiana środowiska poza zakresem FC. Ocena statyczna (`pix-gate.mjs`, `run-repin-ui3c.mjs:890`) wskazuje na poprawne bramkowanie. Przed integracją zalecam, aby orkiestrator lub Evaluator w środowisku z przeglądarką powtórzył jedną kontrolę negatywną ui3c (EXIT 1 przy zmianie jednej wartości CSS w kopii weba).
- K1c, sha256 PNG per scena z 21 przebiegów: nie pobierano pełnych logów wspólnego kroku. Zweryfikowano liczby (PIX_różnych=0 w 21/21 przebiegów dla ui3c i ui3d).

## Uwagi (nie wymagają poprawki przed integracją)

- Komentarz w `.github/workflows/frontend-v2.yml` (linie ~429-441) mówi „Measured on run 52827421726 (ui3b)”. Jest historyczny i poprawny.
- Operator w `10-operator-r1.md` wskazuje, że pliki logów CI leżą w `/tmp/claude-0/s/978716030049/scratchpad/ci/`. Ta ścieżka nie została użyta przez FC i nie jest częścią wytworu.
- Operator podaje lokalne sha256 PNG różne od sha256 z CI (np. hex+unit 1280x720). Porównanie jest wewnątrz jednego przebiegu (web vs port), więc nie wpływa na bramkę. Zgodne z dispatchem.
- Pozostałe harnessy (ui2a, ui2e, ui2g, ui3a, ui3e) w tym samym kroku nadal mają `--pix-report-only`. Nie są w zakresie tematu.

## Werdykt

PASS-WITH-NOTES. Brak ustaleń do naprawy przed integracją. Zakres = allowlista. Kryteria K1-K3 spełnione, z dwiema pozycjami niezmierzonymi w tej sesji (K2b dynamicznie, K1c sha per scena), opisanymi wyżej.

defenseNeeded: false
