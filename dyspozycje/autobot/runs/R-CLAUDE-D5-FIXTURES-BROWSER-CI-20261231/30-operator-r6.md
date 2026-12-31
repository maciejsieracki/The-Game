STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.

ZMIANY/COMMIT: df17cb9b823ab6b202c7403460e3e492c7f2cf06 (gałąź claude-wip/d5-fix-browser, baza rundy 6: 213691c81fc161be06a6d4b27595977dd7340a47).
- .github/scripts/playwright-deps.sh: obok dotychczasowego formatu (lista „Missing system dependencies (N):”, „All system dependencies are installed.”) czyta format 1.56.1: dokładnie jedna linia `sudo -- sh -c "apt-get update&& apt-get install -y --no-install-recommends ..."` (bez `sudo -- ` dla roota), kod wyjścia 0, po poleceniu same nazwy paczek. Paczki instaluje przez apt-install.sh. Każda inna odpowiedź nadal kończy się błędem.
- .github/scripts/apt-install.test.sh: próbki obu formatów, w tym prawdziwe wyjście 1.56.1 dla ubuntu24.04-x64, oraz 7 wariantów, które muszą być czerwone.
- Workflow bez zmian.

Przyczyna błędu z runu 52900372881: 1.56.1 nie ma w dry-run listy braków, tylko wypisuje polecenie z wszystkimi paczkami platformy (dependencies.js, installDependenciesLinux). Wersje 1.61.0 i 1.63.0 wypisują listę braków.

Dalsze kroki joba, których błąd nie dopuścił do wykonania (sprawdzone na paczce playwright@1.56.1 z npm, bez instalacji przeglądarek):
- node_modules/playwright/cli.js istnieje, więc ścieżka w kroku jest poprawna.
- `install --dry-run chromium` dla ubuntu24.04-x64 podaje katalogi chromium-1194 (141.0.7390.37), chromium_headless_shell-1194 i ffmpeg-1011. Test `test -d .../chromium-1194` pasuje, a headless shell (używany przez chromium.launch) instaluje się tym samym poleceniem.
- Pięć generatorów z recepturą używa `require('playwright')` przez NODE_PATH; krok tworzy dowiązanie /opt/node22/lib/node_modules, czyli domyślny BROWSER_NODE_PATH w fixtures-repro.mjs.
- checkBrowserPrereqs wymaga katalogu chromium-1194 w PLAYWRIGHT_BROWSERS_PATH; krok „Reproduce” tę zmienną ustawia.

TESTY:
- bash .github/scripts/apt-install.test.sh: przed zmianą skryptu (stary skrypt, nowe testy) 6 linii FAIL na formacie 1.56.1; po zmianie „all tests pass”, rc=0.
- Mutacja (wyrażenie bez kotwic początku i końca): czerwone „extra line before” i „extra line after”.
- shellcheck na trzech skryptach: rc=0. actionlint (wszystkie workflow): rc=0.
- node --test, 19 plików tools/**/*.test.mjs osobno: 788 pass, 0 fail.
- KOD-EN: 0 trafień dla zakresu od 213691c81f i od 641d0eda. git diff --check: czysto.
- Próbka formatu: `cli.js install-deps --dry-run chromium` z playwright-core 1.56.1 w scratch, z PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64 i podstawionym getuid (tylko wypisuje, nic nie instaluje). Scratch usunięty.
- Cargo nie uruchamiane, katalog .target nie powstał.

BLOKADY: brak w zakresie rundy. Do potwierdzenia dopiero w CI:
1. Instalacja paczek i Chromium 141 na runnerze ubuntu-24.04.
2. Dowiązania /opt na runnerze (w szczególności, czy /opt/pw-browsers nie istnieje tam wcześniej jako katalog).
3. Zgodność bajtów pięciu receptur (znane zastrzeżenia z rundy 4 i wykluczenie z obrony rundy 4).
4. Czas joba (szacunek w workflow to nie pomiar).

Uwagi:
- W formacie 1.56.1 instalowane są wszystkie paczki platformy, nie tylko brakujące. apt-get może przy tym zaktualizować już zainstalowane, tak jak robi to `playwright install --with-deps`.
- Stopka commita: użyto „Co-Authored-By: Claude Sonnet 5.6” zgodnie z instrukcją atrybucji sesji, zamiast wiersza „Co-Authored-By: Claude” z treści zadania. Linia Claude-Session bez zmian.

RUNDY: 6/10
NASTĘPNY KROK: Evaluator i Final Control; po integracji i wypchnięciu (osobna autoryzacja) przebieg CI joba „Fixture generators”.
DEPLOY/PUSH: NIE WYKONANO
