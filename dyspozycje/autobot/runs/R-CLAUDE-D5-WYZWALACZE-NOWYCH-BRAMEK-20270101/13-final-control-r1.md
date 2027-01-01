# 13-final-control-r1 — R-CLAUDE-D5-WYZWALACZE-NOWYCH-BRAMEK-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WYZWALACZE-NOWYCH-BRAMEK-20270101
GOAL: Poz. 235: sprawdzić, czy ścieżki czytane przez nowe kroki CI (poz. 126, 127, 212, 225) są w `paths` wyzwalaczy; strażnik z kontrolą negatywną.
ZMIANY/COMMIT: stan oceniany 964aeb1961017a4eb09434e10ad3c9cf38145098 (gałąź claude-wip/d5-wnb). Zmiany względem bazy b82ed483fa: wyłącznie katalog runu (`00-dispatch.md`, `10-operator-r1.md`), 78 wstawień, w allowliście. Kod, workflow i `tools/**` nie zmienione. Final Control nie zmienił kodu i nie commitował. Worktree FC `fc-E-NOWYCH-BRAMEK-20270101-r1` usunięty.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty i odpowiedzi

Brak zarzutów i odpowiedzi w zleceniu. Orzeczenie per zarzut: nie dotyczy.

## Weryfikacja tez z dispatchu (punkt po punkcie)

- Teza: kroki 126, 127, 212 są na bazie i czytają tylko ścieżki objęte `paths`. Zweryfikowano dynamicznie (patrz K1). Teza potwierdzona.
- Teza: kroku 225 (K05B) nie ma na bazie. Potwierdzone: `k5ci-fc` (7b7a122925) nie jest przodkiem `964aeb1961`, w `.github/workflows` 0 trafień `k05b`. Pliki harnessów `run-k05b-dto.mjs`, `run-k05b-units.mjs`, `verify-k05b-copies.mjs` istnieją w `src-tauri/frontend-v2/tools/dom-harness/`, lecz nie są podpięte do CI.

## Kryteria końca (K1–K3), pomiar na 964aeb1961

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 poz. 126 `run-cityux` (`.github/workflows/frontend-v2.yml:275`): lista czytanych plików poza frontend-v2 i pokrycie przez `paths` | `node tools/dom-harness/run-cityux.mjs --pin-dir <archiwum edb8fb56 gra/src gra/data>` z `NODE_OPTIONS=--import=…check-frontend-ci-paths.probe.mjs`, `CI_PATHS_PROBE_LOG` ustawiony. Wynik rc=0, `pin=edb8fb56 przypadków=164 różnic=0`. Odczyty poza frontend-v2: `locales/pl/*.ftl`, `locales/en/*.ftl` (55 plików). Wszystkie pokryte przez `locales/**` | spełnione |
| K1 poz. 212 `verify-k08b-copies` (`frontend-v2.yml:323-326`, 4 partie rail/title/owned/purchase) | cztery uruchomienia `verify-k08b-copies.mjs --pin-dir <archiwum 9b019a7d> --batch <partia>`, rc=0 każda, z probe. Odczyty poza frontend-v2 te same `locales/pl/*.ftl` (wspólny log z poz. 126, pokryte) | spełnione |
| K1 poz. 127 harnessy repin (`frontend-v2.yml:488-498`): ui2a, ui2e, ui2g (pin 86d510c66), ui3a, ui3e (pin 9b019a7d) | pięć uruchomień lokalnych z Chromium (`/usr/bin/google-chrome`, `PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright`), z probe: rc=0 i `różnic=0` we wszystkich pięciu. Log odczytów: 1885 plików frontend-v2, 145 `locales/en`, 140 `locales/pl`, 5 `locales`. Guard `check-frontend-ci-paths.mjs --dynamic`: `outside frontend-v2: 55; not covered by paths: 0`, rc=0 | spełnione (odczyty węzłowe). Odczyty przeglądarki poza probą: patrz sekcja „Nie zmierzono” |
| K1 kroki NIEOBECNE na bazie: poz. 127 ui2b, ui2d, ui2e-cycles | `grep` w `frontend-v2.yml`: trafienia tylko w komentarzach (linie 463-464). Harnessy czerwone, wyjątki w `tools/dom-harness-ci-exceptions.json` wg dispatchu | wymienione (poza CI z powodem) |
| K1 kroki NIEOBECNE na bazie: poz. 126 run-level1a, run-level2, run-c4, run-cycles, run-hud-empire | `grep -E 'run-level1a\|run-level2\|run-c4\|run-cycles\|run-hud-empire' .github/` bez trafień w krokach. `check-dom-harness-ci.mjs`: „run-*.mjs outside CI with an entry: 11”, rc=0. Wpisy poszczególnych plików w wyjątkach nie sprawdzone pojedynczo | wymienione (nieobecne w CI) |
| K1 kroki NIEOBECNE na bazie: poz. 225 K05B (dto, units, copies) | `grep -ci k05b .github/workflows/*.yml` = 0; `git merge-base --is-ancestor origin/rust-port-wip/claude-d5-k5ci-fc HEAD` → NIE | wymienione (nieobecne na bazie; poza zakresem poprawki w tym temacie) |
| K2 luki do `paths` (dopisać, jeśli są) | Wynik guardów dynamicznych dla 126/127/212: 0 nieobjętych odczytów. Brak luk = brak zmian. Mutacja „czerwieni po usunięciu wpisu” niewymagana, bo żadna ścieżka nie została dopisana | spełnione (brak luk, brak zmian) |
| K2 strażniki `check-frontend-ci-paths`, `ci-wyzwalacze` | `node --test` obu plików: 11/11 i `ci-wyzwalacze.test.mjs` 11/11 pass. `node tools/ci-wyzwalacze.mjs` rc=0 („OK”). `node tools/check-dom-harness-ci.mjs` rc=0 („ok; harness files reached from CI: 76”) | spełnione |
| K3 wszystkie `tools/*.test.mjs` i `tools/i18n/*.test.mjs` zielone osobno | 51 plików (root `tools/`, `tools/i18n/`, `src-tauri/frontend-v2/tools/`, `src-tauri/frontend-v2/tools/i18n/`), każdy `node --test <plik>` osobno: 51/51 rc=0, fail=0. Łącznie m.in. `check-new-code-en.test.mjs` 135/135, `rust-lint-coverage.test.mjs` 229/229, `tauri-windows-check.test.mjs` 53/53 | spełnione |
| K3 testy strażników frontendu | `check-dom-harness-ci.test.mjs` 22/22, `check-frontend-ci-paths.test.mjs` 11/11, `check-web-pins-ci.test.mjs` 9/9, `workflows-sha-pin.test.mjs` 9/9 | spełnione |
| K3 actionlint 0 | `actionlint .github/workflows/*.yml` → rc=0, brak wyjścia | spełnione |
| K3 `git diff --check` czysto | `git diff --check b82ed483fa…HEAD` → rc=0, brak wyjścia | spełnione |
| K3 bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base b82ed483fa…` → rc=0, „0 hit(s); 0 in-scope added line(s) in 0 file(s)” | spełnione |
| Środowisko | `npm ci` w `src-tauri/frontend-v2` (worktree FC), rc=0, 0 podatności. Cargo nie uruchamiano: zmiana nie dotyczy kodu Rust | informacyjnie |

## Nie zmierzono (wymienione osobno)

1. Odczyty plików wykonywane przez samą przeglądarkę Chromium (Playwright) w harnessach repin nie są objęte probą. Workflow wprost to zastrzega (nagłówek `frontend-v2.yml`, linie 4-9). Przeglądarka odczytała wyłącznie to, co widać w logu węzłów; nie zmierzono jej dostępu do plików osobno.
2. Bramki repin na PNG mają status report-only w workflow; porównania pikseli na runnerze CI nie odtwarzano.
3. Pełnego przebiegu CI nie odtwarzano (nie uruchamiano natywnej aplikacji Tauri, nie uruchamiano `npm run build`/`dev` w `gra/`). Pomiar dotyczy kroków wskazanych w dispatchu.

## Ustalenia (uwagi bez poprawki przed integracją)

1. Poz. 225 (K05B) nie jest na bazie `b82ed483fa` (brak przodka `claude-d5-k5ci-fc`). Nie jest to defekt tego tematu, bo dispatch pyta o kroki już obecne. Przy integracji poz. 225 trzeba osobno zmierzyć odczyty jej kroków (`dom-k05b-*`, `verify-k05b-copies`) przy ich wpięciu, bo ta zmiana nie była tu objęta pomiarem.
2. Wyjątki czerwonych harnessów (poz. 126 i 127) nie zostały sprawdzone pojedynczo w `tools/dom-harness-ci-exceptions.json`. Guard `check-dom-harness-ci` przechodzi.

## Werdykt

PASS-WITH-NOTES. Żadna ścieżka czytana przez zmierzone kroki (126, 127, 212) nie jest poza `paths`. Zmian w kodzie nie trzeba. Uwagi 1 i 2 nie wymagają poprawki przed integracją tego tematu.

RUNDY: 1/10
NASTĘPNY KROK: orkiestrator: integracja wg obiegu (dokumentacja runu; brak zmian kodu), potem osobna autoryzacja deployu/pusha.
DEPLOY/PUSH: NIE WYKONANO
