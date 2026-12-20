STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-MAPA-CHROMIUM-TEST-B-20261220
GOAL: workflow GitHub Actions frontend-v2.yml
ZMIANY/COMMIT: e1acbaa9e: diff vs 95d4d8d96 = tylko .github/workflows/frontend-v2.yml (+63), zgodne z allowlista
TESTY: typecheck rc=0; harness:mapa-duza rc=0 (8 sciezek, 20160); git diff --check czysto; YAML parsuje sie.
WADA: frontend-v2.yml:36-37 - `runner.temp` w `jobs.<id>.env`: kontekst `runner` NIE jest dostepny na poziomie job.env (dozwolone: github, needs, strategy, matrix, vars, secrets, inputs). GitHub odrzuci workflow ("Unrecognized named-value: 'runner'"). Naprawa: przeniesc PLAYWRIGHT_BROWSERS_PATH/PLAYWRIGHT_DIR do step-level env (kroki install + harness) albo zapisac przez `echo ... >> $GITHUB_ENV` w kroku; albo uzyc sciezek opartych o `${{ github.workspace }}`/stalej poza repo.
UWAGA (nie blokuje): Playwright nie w package-lock - wersja przypieta w env, opisane.
BLOKADY: wada powyzej
RUNDY: 1/5
NASTĘPNY KROK: Obrona
DEPLOY/PUSH: NIE WYKONANO
