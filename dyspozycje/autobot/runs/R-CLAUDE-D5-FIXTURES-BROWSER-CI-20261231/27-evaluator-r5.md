STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.
RUNDA: 5/10 (Evaluator)
OCENIANY COMMIT: e9d2dc13cbc5da61090d87158a00a9b1a1328206 (claude-wip/d5-fix-browser)
BAZA ZAKRESU R5: 9d01e5aa3ff6558b491cc90e32ff2f1d797c764b (zakres pełny względem 641d0eda3d26824f9006fe7b95e012e5b2e7188f)

ZMIANY/COMMIT:
- Zakres r5 (9d01e5aa3 → e9d2dc13c): 3 pliki, 44 dodane, 1 usunięta linia. Jedyna zmiana kodu: .github/workflows/tools-testy.yml, job fixtures-generatory, `runs-on: ubuntu-latest` → `runs-on: ubuntu-24.04` plus komentarz po angielsku (przyczyna, run 52895116274). Pozostałe: 00-dispatch.md (dopisek r5, dokumentacja) i 26-operator-r5.md (raport Operatora w katalogu runu).
- Pełny zakres względem bazy 641d0eda3 (5 plików poza katalogiem runu): .github/workflows/tools-testy.yml, tools/fixtures-generatory.mjs, tools/fixtures-generatory.test.mjs, tools/fixtures-repro.mjs, tools/fixtures-repro.test.mjs. Wszystkie w allowlistzie dispatchu (tools/fixtures-*.mjs i testy, .github/workflows/tools-testy.yml, katalog runu). Brak zmian w gra/, rust-port/, web-pins.tsv, WERSJE.md, skryptach D1 i innych workflow. `git diff --check` względem bazy: rc=0.
- Zmiany rund 1–4 w tools/ przeczytane wyrywkowo (nie cały diff 1000 linii w tej rundzie): zakres r5 nie dotyka kodu tools/, a testy tools/ przechodzą (patrz TESTY).

TESTY (świeży worktree e9d2dc13c, usunięty po pracy):
- Zweryfikowane 18/18 pozycji dispatchu r5: zmiana wyłącznie w jobie fixtures-generatory; runs-on 24.04 zapisany w komentarzu z uzasadnieniem.
- Twierdzenie „24.04 jest na liście wspieranych przez Playwright 1.56.1" ZWERYFIKOWANE: paczka playwright-core@1.56.1 z npm, lib/server/registry/index.js, wpisy "ubuntu24.04-x64" dla chromium, headless-shell, tip-of-tree, firefox, webkit, ffmpeg. Brak wpisu ubuntu26.04 w tym pliku (ta sama lista, którą cytuje błąd z run 52895116274).
- actionlint .github/workflows/tools-testy.yml: rc=0.
- bash -n .github/scripts/playwright-deps.sh: OK (skrypt niezmieniony).
- git diff --check (baza → HEAD): rc=0.
- node --test tools/*.test.mjs tools/**/*.test.mjs (node 22 lokalnie): tests 788, pass 788, fail 0, skipped 0, todo 0. Zgodne z raportem Operatora (788). Uwaga: sam glob tools/*.test.mjs daje 666 testów; pełny zestaw wymaga pary globów.
- Zmiana runs-on nie jest objęta testem jednostkowym; zgodnie z dopiskiem r3 (c) dowodem jest pierwszy przebieg CI joba. Operator nie dodał testu strażnika, co uznaję za zasadne (test powtarzałby literał).
- Nie uruchamiano Chromium ani `playwright install` (zakaz K3). Nie uruchamiano Tauri. Cargo nieużywane (brak zmian w Rust), więc reguła CARGO_TARGET_DIR nie dotyczy; worktree Evaluatora usunięty.
- Inne kroki joba na 24.04 (przegląd kodu, bez przebiegu): checkout@v5, setup-node@v5 (node 22), cache@v4, npm install playwright@1.56.1, sudo apt-get update z timeoutem, playwright-deps.sh (korzysta z listy pakietów Playwright dla ubuntu24.04-x64, a nie z nazw hardkodowanych dla wersji OS), install chromium, dowiązania /opt. Nic w nich nie zależy od wersji Ubuntu. Nie stwierdzono regresji.

Inne joby z Playwright na ubuntu-latest (sprawdzone niezależnie, zakres r5 ich nie obejmuje):
- .github/workflows/frontend-v2.yml (linia 87, playwright@1.63.0, playwright-deps.sh linia 214) oraz .github/workflows/rust-renderer.yml (linia 195, web-compare, playwright-core z gra/ lock = 1.61.0, playwright-deps.sh linia 253).
- Operator twierdził, że ryzyko dla tych jobów jest niezweryfikowane. Sprawdziłem: playwright-core@1.61.0 i @1.63.0 mają wpisy ubuntu26.04-x64 w tabeli zależności i deklarują ubuntu 26.04 jako oficjalnie wspierane (isOfficiallySupportedPlatform: version === "26.04"). Ryzyko z run 52895116274 dla tych dwóch jobów jest więc niskie. Nie zmieniam ich (poza zakresem „popraw tylko ten job"), tylko odnotowuję.
- Pin 1.56.1 występuje wyłącznie w tools-testy.yml (job fixtures-generatory). Dispatch pyta o inne joby z tym pinem: brak innych.

BLOKADY: brak blokad w zakresie r5. Otwarte, zgodnie z dopiskiem r3 (c): potwierdzenie działania joba fixtures-generatory na ubuntu-24.04 (zielony/czerwony, bajt w bajt dla 5 receptur, czas kroku) wymaga pierwszego przebiegu CI po pushu przez dział. Nie jest to dowodzone lokalnie i nie blokuje oceny zmiany.

RUNDY: 5/10. Werdykt Evaluatora r5 nie wymaga poprawki kodu.
NASTĘPNY KROK: Final Control (r5) na commicie e9d2dc13c; po nim integracja orkiestratora tylko po decyzji właściciela. Dział: po pushu sprawdzić przebieg joba fixtures-generatory na ubuntu-24.04 i zanotować czas kroku.
DEPLOY/PUSH: NIE WYKONANO
