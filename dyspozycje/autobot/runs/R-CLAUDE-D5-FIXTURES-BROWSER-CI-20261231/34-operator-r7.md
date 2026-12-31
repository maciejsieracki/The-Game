STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.

ZMIANY/COMMIT: kod w 40df7dab3e358bdd65998d668bc894372d1145f7 (gałąź claude-wip/d5-fix-browser, baza rundy 7: f812b0b0662c1b8c428ecf5e4131d51404eb109e); raport w osobnym commicie.
- Ustalenie 1 (brak przeglądarki lokalnie): tools/fixtures-generatory.mjs sprawdza checkBrowserPrereqs() przed reprodukcją. Bez chromium-1194 nie uruchamia 5 receptur BROWSER, wypisuje "NOT CHECKED (BROWSER not checked: labels, raster, text, textmix, image): <powód>" i zwraca 2, a przy innych problemach 1. W CI kod 2 nadal jest czerwony. Poprawione: nagłówki fixtures-generatory.mjs i fixtures-repro.mjs oraz komentarz joba w .github/workflows/tools-testy.yml (same komentarze, kroki bez zmian).
- Ustalenie 2 (licznik): linia ma postać "BROWSER: N reproduced, N failed, N not checked, 7 open (no recipe)"; "reproduced" liczy tylko wyniki ok.
- Aby dało się to testować, main() zastąpiła eksportowana runGuard() z podstawianymi zależnościami; doszły recipeSelection() i browserCounts().
- Testy: 3 nowe w tools/fixtures-generatory.test.mjs (prawdziwy preflight przeglądarki; inwentarz, generatory CI i reprodukcja podstawione, bez sieci).

TESTY:
Przed (pomiar Final Control na f812b0b066, bez chromium-1194): rc=1, 5 razy FAIL ze stosem browserType.launch, brak NOT CHECKED, "BROWSER: 5 reproduced, 7 open (no recipe)".
Po, cały strażnik uruchomiony naprawdę (node tools/fixtures-generatory.mjs):
- PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers (jest tylko 1243): rc=2, NOT CHECKED, 20 receptur, 24 linie ok, 0 stosów, "BROWSER: 0 reproduced, 0 failed, 5 not checked, 7 open"; 182 s.
- zmienna nieustawiona: rc=2, ten sam wynik z powodem "PLAYWRIGHT_BROWSERS_PATH is not set"; 176 s.
- pusty katalog chromium-1194 (receptury startują i padają): rc=1, 5 razy FAIL, "BROWSER: 0 reproduced, 5 failed, 0 not checked, 7 open"; 157 s.
- node --test tools/fixtures-generatory.test.mjs: 18/18. tools/fixtures-repro.test.mjs: 17/17.
- node --test po jednym pliku, 19 plików tools/**/*.test.mjs: 791 pass, 0 fail.
- Mutacje, wszystkie 4 czerwone (rc=1): receptury BROWSER nie są pomijane; licznik liczy każdą recepturę jako udaną; kod 0 zamiast 2; brak przeglądarki przykrywa inny problem. Plik przywrócony.
- actionlint (wszystkie workflow): rc=0. KOD-EN (check-new-code-en.mjs, baza f812b0b066 i 641d0eda3d): 0 trafień. git diff --check: czysto.
- Cargo i natywna aplikacja nie były uruchamiane; katalog .target nie powstał. Scratch rundy usunięty.

BLOKADY: brak.
Uwagi:
- Preflight sprawdza tylko katalog chromium-1194 (jak dotąd). Gdyby był bez headless shell, receptury nadal padną jako FAIL (rc=1); tego stanu nie mierzyłem osobno od pustego katalogu.
- Ścieżka "pin lub zależność niedostępne" bez zmian: zwraca 2 także wtedy, gdy są inne problemy (wypisuje je).
- Stopka commita: "Co-Authored-By: Claude Sonnet 5.6" według instrukcji atrybucji sesji, zamiast "Co-Authored-By: Claude" z treści zadania (jak w rundzie 6). Linia Claude-Session bez zmian.
- Raporty 31-evaluator-r6.md i 33-final-control-r6.md leżą w worktree jako nieśledzone; nie dodawałem ich.
- Do potwierdzenia dopiero w CI (bez zmian po rundzie 6): instalacja paczek i Chromium 141 na ubuntu-24.04, dowiązania /opt, zgodność bajtów 5 receptur, czas joba.

RUNDY: 7/10
NASTĘPNY KROK: Evaluator i Final Control; po integracji i wypchnięciu (osobna autoryzacja) przebieg CI joba "Fixture generators".
DEPLOY/PUSH: NIE WYKONANO
