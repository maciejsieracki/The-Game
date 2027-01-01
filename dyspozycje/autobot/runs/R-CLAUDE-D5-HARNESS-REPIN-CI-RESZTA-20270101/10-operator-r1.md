# 10-operator-r1 — R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101
GOAL: Poz. 127: run-repin-ui2a/2b/2d/2e/2e-cycles/2g/3a/3e są poza CI. Wpiąć w CI te, które są zielone lub dają się naprawić wg weba; czerwone zostają wyjątkiem z dokładnym powodem.
ZMIANY/COMMIT: 49352682742f84941cc8ade33f315101a7a4c0cc (kod i CI, 8 plików: `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json`, `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2a.mjs`, `run-repin-ui2e.mjs`, `run-repin-ui2g.mjs`, `run-repin-ui3a.mjs`, `run-repin-ui3e.mjs`, `tools/bramki-przed-push.map.json`); ten raport to kolejny commit w gałęzi claude-wip/d5-repr. Baza: 95d9b53029ddbd337e25bf2a0302ed7d37582652. Poza allowlistą nic nie zmieniono (gra/, src/, Rust, WERSJE.md, parity-v2 nietknięte).

## K1 — stan przed zmianą (pomiar PRZED, sekwencyjnie, tryb Chromium, piny z git archive)

Piny: ui2* na `newgame-86d510c` (86d510c66, katalog `/tmp/claude-0/s/978716030049/scratchpad/pin-86d510c`), ui3* na `repin-ui3-9b019a7d` (9b019a7d8, katalog `.../pin-9b019a7d`). Playwright 1.63.0 z `/opt/node-tools`, Chromium `/opt/pw-browsers` (HeadlessChrome 159).

| Harness | Pin | EXIT | Wynik | Czas real / user (s) |
|---|---|---|---|---|
| run-repin-ui2a | 86d510c | 0 | różnic=0 (wektorów 2292, PIX identyczny) | 1,5 / 0,8 |
| run-repin-ui2b | 86d510c | 1 | różnic=703 | 227,7 / 15,9 |
| run-repin-ui2d | 86d510c | 1 | różnic=326 | 35,9 / 2,4 |
| run-repin-ui2e | 86d510c | 0 | różnic=0 (scen 30) | 28,6 / 3,3 |
| run-repin-ui2e-cycles | 86d510c | 1 | różnic=396 | 227,0 / 216,4 |
| run-repin-ui2g | 86d510c | 0 | różnic=0 (wektorów 9216) | 23,4 / 2,1 |
| run-repin-ui3a | 9b019a7d | 0 | różnic=0 (scen 33×2, PIX_różnych=0) | 80,4 / 8,1 |
| run-repin-ui3e | 9b019a7d | 0 | różnic=0 (wektorów 507) | 24,5 / 1,5 |

Stan wejściowy: 8 harnessów poza CI, każdy z wpisem w `dom-harness-ci-exceptions.json`. Straznik `check-dom-harness-ci.mjs --list` przed zmianą: 17 wyjątków. Czas sekwencyjny pięciu zielonych (PRZED): real ok. 158 s, user ok. 15,8 s. Cztery cores są współdzielone z innymi tematami, więc czasy real są zawyżone i zmienne (ui2b: 228 s real przy 16 s user).

## K2 — zmiany

1. Pięć zielonych wpiętych w CI (nowy krok `Harnesy repin (ui2a, ui2e, ui2g na 86d510c; ui3a, ui3e na 9b019a7d; Chromium)` w `frontend-v2.yml`, po kroku repin ui2c/ui3b/ui3c/ui3d, przed kroku PNG-artefakt): ui2a, ui2e, ui2g na pinie `newgame-86d510c` (już wpisanym dla job frontend-v2 w web-pins.tsv), ui3a, ui3e na `repin-ui3-9b019a7d`. Uruchamiane równolegle, jak krok ui2c/3b/3c/3d, z osobnym `--png-dir` (ui2a bez, nie obsługuje flagi). `actionlint` 0.
2. PNG w tych pięciu: `--pix-report-only <powód>` (pix-gate.mjs), ten sam powód co w kroku ui2c/3b/3c/3d. Harnessy ui2a, ui2e, ui2g, ui3a, ui3e dostały minimalną obsługę tej flagi (import `pixGate`, stała `PIX_GATE`, warunek `!PIX_GATE.reportOnly` przy liczeniu różnic PNG). Bez flagi zachowanie identyczne jak przed zmianą. DOM, VEC, ERR, COVER nadal bramkowane.
3. Lokalna bramka: nowa pozycja `frontend-v2-harnesy-repin` w `tools/bramki-przed-push.map.json` (`szybka: false`, bash -c, sekwencyjnie, te same piny git archive i te same argumenty co CI), dodana do `lokalne` workflowu frontend-v2.yml. Kroki CI z `node tools/dom-harness/run-repin-uiXX.mjs --web-dir` wpisane do `rozbieznosci` z powodem (krok CI jest rownolegly, z run-logged.sh, więc argv nie jest identyczny).
4. Wyjątki: usunięto ui2a, ui2e, ui2g, ui3a, ui3e (straznik wymagałby tego: „stale exception"). Zostały ui2b, ui2d, ui2e-cycles z powodem zawierającym pomiar (EXIT 1, liczba różnic, pin). Przy 17 wpisach przed zmianą, po zmianie 12.
5. Czerwonych nie dodano bez naprawy. Naprawa ui2b/ui2d/ui2e-cycles wymagałaby zmian portu w `src-tauri/frontend-v2/src/**`, a to jest poza allowlistą tematu, więc zostają wyjątkami.

## K3 — bramki po zmianie (PO)

- `node tools/check-dom-harness-ci.mjs --list` (frontend-v2): EXIT 0, 12 wyjątków, harnessów osiągalnych z CI 72 (przed zmianą 65; dochodzi 5 wpiętych, wyjątki 17 → 12).
- `node --test tools/check-dom-harness-ci.test.mjs`: 22/22 pass.
- `node --test tools/bramki-przed-push.test.mjs`: 87/87 pass (przed dopisaniem bramki test K2 padł na nowych krokach CI; po dopisaniu pozycji i rozbieżności zielony).
- `node --test tools/dom-harness/pix-gate.test.mjs`: 5/5 pass. `tools/check-web-pins-ci.test.mjs`: 9/9 pass.
- `npm run check` (frontend-v2): EXIT 0.
- `node --test tools/check-frontend-ci-paths.test.mjs`: 11/11 pass.
- `actionlint .github/workflows/*.yml`: EXIT 0.
- `git diff --check`: EXIT 0 (przed commitem i w diffie commita).
- Bramka języka `tools/i18n/check-new-code-en.mjs --base 95d9b53 --head HEAD` (po commicie): 0 trafień, 101 dodanych linii w zakresie, mode=error.
- PO, bramka lokalna `frontend-v2-harnesy-repin` (ten sam bash -c co w mapie, uruchomiony przez node): EXIT 0; ui2a różnic=0; ui2e różnic=0; ui2g różnic=0; ui3a różnic=0; ui3e różnic=0. Czas real 155,7 s, user 17,4 s, sys 5,2 s (krok CI równoważny; warunki: 4 cores współdzielone).
- Cargo: nieużywany w tym temacie, nic do usunięcia z `.target`.

## Nieprzeprowadzone i ograniczenia

- Krok CI nie był uruchomiony na GitHub (brak push, zgodnie z zakazem). Dowód zielonego CI po pushu jest do zebrania przez właściciela/integrację.
- `check-web-pins-ci.mjs --job frontend-v2` i `check-frontend-ci-paths.mjs --dynamic` wymagają logu sondy z przebiegu CI; nie odtworzono ich lokalnie. Pin z nowego kroku jest na liście job frontend-v2 (web-pins.tsv), więc straznik pinów powinien przejść, ale to nie jest zmierzone.
- Zielone wyniki PNG w pięciu harnessach są na tej maszynie (HeadlessChrome 159). Na runnerze PNG mogą się różnić (ten sam mechanizm, który opisują komentarze w CI); dlatego PNG jest report-only.

## Uwagi do decyzji

- Rozszerzenie `--pix-report-only` na ui2a, ui2e, ui2g, ui3a, ui3e jest konsekwencją istniejącej polityki (komentarz w CI: „Gating PNG again for any of them is an owner decision"). Jeśli właściciel chce PNG bramkowane w tych pięciu, trzeba to świadomie zdecydować; obecnie zostawiono report-only.
- Krok „lokalnej bramki” zrealizowano jako pozycję `szybka: false` (długa), bo harnessy potrzebują Chromium i Playwrighta, których szybka bramka nie gwarantuje (ten sam powód co wyjątek tile-yield).

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (haiku/medium) weryfikuje commit 49352682742f84941cc8ade33f315101a7a4c0cc i ten raport; potem Final Control; integracja przez orkiestratora. Decyzja dla właściciela: PNG report-only w pięciu nowych harnessach (patrz Uwagi).
DEPLOY/PUSH: NIE WYKONANO
