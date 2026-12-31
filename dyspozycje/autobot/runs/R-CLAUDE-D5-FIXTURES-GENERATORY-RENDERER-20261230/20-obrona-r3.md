STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-GENERATORY-RENDERER-20261230
GOAL: Wiadomo, które generatory odtwarzają fixture bajt w bajt i od czego zależą; odtwarzalne pilnuje test w CI, reszta jest opisana.
ZMIANY/COMMIT: baza d8d5fbd2ca121b49aecfb7bbb0ea6b257087d776 (runda 3, ocena Evaluatora). Commit obrony r3 na gałęzi claude-wip/d5-fixtures (SHA w polu commit odpowiedzi). Allowlista: tools/fixtures-generatory.mjs, tools/fixtures-generatory.test.mjs, tools/fixtures-repro.mjs, katalog runu (20-obrona-r3.md). Bez zmian w rust-port/, gra/, .github/, tools/i18n/, WERSJE.md. Pliki spoza commita (nieśledzone 19-evaluator-r3.md) nie zostały dodane.

ODPOWIEDZI NA ZARZUTY EWALUATORA (runda 3):

1. PRZYJMUJĘ. Poprawka:
   - INVENTORY: dodano wpis `decor/box_sign.mjs` (klasa LOCAL, wynik `decor/box_sign.json`), tools/fixtures-generatory.mjs:71. Opis `decor/gen.ts` doprecyzowany: 6/6 wyjść gen.ts, siódme wyjście (box_sign.json) pisze box_sign.mjs (linia 70).
   - Wzorzec gen*.* usunięty (dawne GEN_NAME). Skaner `scanScripts` (linia 172) wykrywa WSZYSTKIE pliki .mjs/.cjs/.js/.mts/.ts/.sh/.py w drzewie fixtures. Każdy skrypt musi być w INVENTORY (generator, dowolna nazwa) albo w nowej liście HELPERS (linia 99: 20 pozycji — bundlery build*.mjs, shimy dom_stub.ts/three_shim.ts/relief_shim.ts, runnery mutate*.py, które przywracają plik źródłowy w `finally`). Skrypt spoza obu list = czerwono (`script not in inventory or helpers …`).
   - Receptura decor (tools/fixtures-repro.mjs:76-77) ma teraz `files: ['decor/gen.ts', 'decor/box_sign.mjs']` i kopiuje box_sign.mjs, tak że checkRecipeCoverage pilnuje klasy LOCAL dla obu.
   - Test: „a new script outside the gen* pattern (like box_sign.mjs) is red and named" (decor/render_extra.mjs → czerwono z nazwą pliku), test „decor/box_sign.mjs … LOCAL generator in the decor recipe", test inwentarza 38 generatorów + 20 helperów = 58 skryptów.
   - Dowód: `node --test tools/fixtures-generatory.test.mjs` → tests 12, pass 12, fail 0. Pełny strażnik `node tools/fixtures-generatory.mjs` → exit 0; log: „scripts: 58 found, 58 listed (38 generators, 20 helpers); classes {BROWSER:12, LOCAL:15, REPIN:7, CI:4}”; 24 linie „ok” (4 CI + 20 receptur), „reproduction: 20 recipes; wall 143.9 s”. Drzewo repo po przebiegu bez zmian (git status: tylko 3 zmienione pliki tools).

2. PRZYJMUJĘ. Poprawka w main, tools/fixtures-generatory.mjs:380-389: gałąź `unavailable` najpierw wypisuje każdy element `problems` (inwentarz, CI, pokrycie receptur) jako `::error::`, dopiero potem `::error::fixture reproduction not checked` i `process.exitCode = 2`. Kod wyjścia 2 bez zmian. Uwaga uczciwa: tej gałęzi nie uruchomiłem na żywo (brak sposobu, by main wymusił brak pinu bez zmiany repo); poprawka potwierdzona przeglądem kodu (linie 382-388) i tym, że zmienna `problems` jest zdefiniowana przed `try` (linia 374). Pełny przebieg zielony (exit 0), więc ścieżka czerwona nie była wywołana.

3. PRZYJMUJĘ. Poprawka: `fetchThree(workDir, cacheDir)` (tools/fixtures-generatory.mjs:237) trzyma tarball `three-0.169.0.tgz` w tym samym katalogu cache co tools/fixtures-repro.mjs (`cacheDir = FIXTURES_REPRO_CACHE || REF_CACHE_DEFAULT`, linia 365). `npm pack` uruchamia się tylko, gdy pliku brak; sha256 wobec THREE_TGZ_SHA256 jest sprawdzane przy każdym przebiegu. Dowód: po przebiegu w katalogu cache `/tmp/claude-0/s/978716030049/scratchpad/fx-cache` leży `three-0.169.0.tgz` obok `package.json`/`node_modules`; drugi przebieg testów i przebieg główny używały tego samego cache.

ODPOWIEDZI (format wymagany przez dispatch):
- 1. PRZYJMUJĘ — box_sign.mjs w INVENTORY (LOCAL) i w recepturze decor; skaner objął wszystkie skrypty; test „nowy plik spoza wzorca = czerwono”; dowód: 12/12 testów, pełny strażnik exit 0, „58 found, 58 listed”.
- 2. PRZYJMUJĘ — `problems` wypisywane jako ::error:: przed wyjściem 2 (tools/fixtures-generatory.mjs:385); dowód: kod linii 380-388; ścieżki nie uruchomiono na żywo.
- 3. PRZYJMUJĘ — three z cache FIXTURES_REPRO_CACHE (tools/fixtures-generatory.mjs:237, 365); dowód: plik three-0.169.0.tgz w fx-cache, sha256 nadal sprawdzane.

TESTY:
- node --test tools/fixtures-generatory.test.mjs: 12/12 pass.
- node tools/fixtures-generatory.mjs (FIXTURES_REPRO_CACHE w scratch): exit 0, 143,9 s reprodukcji, 2 min 24 s łącznie; 58 skryptów, 58 sklasyfikowanych; CI 4/4, receptury 20/20.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: tests 740, pass 740, fail 0, skipped 0 (poprzednio 738; +2 nowe testy).
- git diff --check: czysto.
- Nie wykonano: actionlint (plik workflow nie zmieniony w tej rundzie), npm run build/dev w gra/ (zakaz), uruchomienie natywnej aplikacji Tauri (zakaz).
- Uwaga podczas przebiegu: proxy zgłosiło odrzucone połączenia do android.clients.google.com, www.google.com i cdn.playwright.dev (HTTP 403). Strażnik zakończył się zielono; nie zidentyfikowałem, który proces próbował tych hostów. Nie wymaga zmiany sieci dla tego tematu (przeglądarki BROWSER nie są pobierane).

BLOKADY:
1. Decyzje właściciela z ewaluacji, niezmienione przez tę rundę: (a) actions/cache@v4 w tools-testy.yml to pierwsze użycie cache w repo; (b) trailer commita.
2. Trailer commita: system zalecił atrybucję „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>”, dispatch podaje „Co-Authored-By: Claude <noreply@anthropic.com>”. Zastosowano linię z zaleceń atrybucji sesji (Haiku 5.5), bo dispatch nie ma autorytetu użytkownika; Claude-Session bez zmian. Orkiestrator decyduje, czy to zostawić.
3. Job GitHub fixtures-generatory nie był uruchomiony (brak push/PR, zgodnie z zakazem).
4. 12 BROWSER niepilnowanych (Chromium 141 / Playwright 1.56.1 nie instalowane), opisane w INVENTORY z powodem (dopisek r3 pkt 3).
5. battle3d/gen_dynamics.ts bez patcha nadal nie odtwarza (opisane jako REPIN z patchem na kopii; dopisek r3 pkt 4).

RUNDY: 3/10 (obrona zarzutów Evaluatora rundy 3; kolejna bramka: ponowny Evaluator).
NASTĘPNY KROK: ponowny Evaluator (runda 4) na commicie obrony, potem Final Control. Bez push/merge/PR.
DEPLOY/PUSH: NIE WYKONANO
