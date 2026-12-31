STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.

ZMIANY/COMMIT: oceniany f812b0b0662c1b8c428ecf5e4131d51404eb109e, baza rundy 213691c81fc161be06a6d4b27595977dd7340a47. Evaluator nie zmieniał kodu i nie commitował (tylko ten raport).
- Zakres diffu: .github/scripts/playwright-deps.sh, .github/scripts/apt-install.test.sh (to test tego skryptu), 00-dispatch.md (dopisek r6), 30-operator-r6.md. Zgodne z allowlistą rozszerzoną w dopisku r6. Cały diff kodu przeczytany. Workflow bez zmian.

TESTY (własny świeży worktree, później usunięty):
- apt-install.test.sh: "all tests pass", rc=0. Ze starym skryptem i nowymi testami: 6 linii FAIL na formacie 1.56.1 (zgodnie z raportem operatora).
- Mutacje, wszystkie czerwone: bez kotwicy początku ("extra line before"); bez kotwicy końca ("extra line after"); bez warunku status=0 ("exit status 1"); dowolny token jako paczka ("further command", "option among packages"); obowiązkowe sudo ("command line (root)").
- Prawdziwy playwright-core 1.56.1 z npm (scratch, ubuntu24.04-x64 przez PLAYWRIGHT_HOST_PLATFORM_OVERRIDE): dry-run wypisuje dokładnie jedną linię na stdout, dla roota `sh -c`, dla nie-roota (podstawiony getuid) `sudo -- sh -c`; ostrzeżenie BEWARE idzie na stderr. Format zgodny z kodem dependencies.js (installDependenciesLinux, transformCommandsForRoot).
- playwright-deps.sh z prawdziwym cli.js 1.56.1 i podstawionymi sudo/apt-get: rc=0 dla roota i nie-roota, instalacja wywołana z pełną listą paczek.
- 1.61.0 i 1.63.0: dry-run na tej maszynie daje "All system dependencies are installed."; tę gałąź i gałąź listy braków skrypt obsługuje bez zmian.
- Dalsze kroki joba: playwright@1.56.1 ma node_modules/playwright/cli.js; `install --dry-run chromium` podaje chromium-1194 (141.0.7390.37), chromium_headless_shell-1194 i ffmpeg-1011; `install-deps --dry-run` przez ten cli daje to samo co playwright-core. Ścieżka kroku i test katalogu chromium-1194 pasują.
- shellcheck (trzy skrypty) rc=0; actionlint rc=0; actionlint.yml uruchamia shellcheck i test dla zmian w .github/**.
- node --test: 19 plików tools/**/*.test.mjs, 788 pass, 0 fail.
- KOD-EN (--base 213691c81f i --base 641d0eda): 0 trafień. git diff --check dla obu zakresów: czysto.
- Cargo nie uruchamiane (runda nie dotyka Rust).

USTALENIA: brak wad w zakresie rundy.

BLOKADY: brak. Do potwierdzenia dopiero w CI (nie zmierzone lokalnie):
1. Instalacja paczek systemowych i Chromium 141 na runnerze ubuntu-24.04.
2. Dowiązania /opt na runnerze (gdyby /opt/pw-browsers istniał tam jako katalog, ln -sfn utworzy dowiązanie wewnątrz).
3. Zgodność bajtów pięciu receptur.
4. Czas joba (szacunek, limit 15 min).

Uwaga: format 1.56.1 instaluje wszystkie paczki platformy, nie tylko brakujące; apt-get może zaktualizować już zainstalowane.

RUNDY: 6/10
NASTĘPNY KROK: Final Control; po integracji i wypchnięciu (osobna autoryzacja) przebieg CI joba "Fixture generators".
DEPLOY/PUSH: NIE WYKONANO
