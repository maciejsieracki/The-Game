STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-CACHE-FIX-20270101
GOAL: Naprawić czerwone generatory fixture (labels, text, image) po trafieniu cache pinów FIXTURES_PIN_CACHE: git show edb8fb56:... kończy się "fatal: invalid object name". Poprawka bez pomijania sprawdzeń i bez zmiany wyników bajtowych.
ZMIANY/COMMIT: d22a35290079395c3d7050fa22dae2f983d84207 (gałąź claude-wip/d5-fcfx, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-fcfx, baza bb3a62e584271d6e2e54c9d7ad0ff1fa8ef0afa1). Allowlista: tools/**, .github/workflows/tools-testy.yml, katalog runu. Pliki: tools/fixtures-repro.mjs, tools/fixtures-repro.test.mjs, tools/fixtures-generatory.mjs, .github/workflows/tools-testy.yml (5 plików w diffie z bazą, razem z 00-dispatch.md: 46 wstawień, 107 usunięć).

K1 (odtworzenie i lokalizacja):
- Log CI (gh run view 53201740695 --log-failed, tylko odczyt): "labels: step failed (node {refscript}/gen.mjs): fatal: invalid object name 'edb8fb56'", analogicznie text i image. Źródła: tools/fixtures-repro.mjs:663 (stepCwd = ctx.pinRepo dla runIn 'pin'); rust-port/renderer/tests/fixtures/labels/gen.mjs:52 (gitShow), text/gen.mjs:79, image/gen.mjs:39 (gitShowBuf).
- Hipoteza orkiestratora potwierdzona: fetchPins (tools/fixtures-repro.mjs, przed zmianą linie 396-423) przy trafieniu cache kopiował tylko archiwum i pomijał fetch, więc repozytorium pinów (git init) nie miało obiektu commitu.
- Odtworzenie lokalne (sonda poza repo, katalog scratchpad, usunięta): miss → cat-file -t edb8fb56 = commit; hit w świeżym repozytorium pinów → "fatal: git cat-file: could not get object info", git show ścieżki pinu kończy się błędem. Ta sama przyczyna co w logu CI. Pomiar przed poprawką: hit = czerwony.

K2 (naprawa, decyzja):
- Cache archiwum nie może dostarczyć obiektu commitu, a generatory czytają git w repozytorium pinów. Skrócenie wymagałoby pobrania obiektu z sieci, czyli tego, co cache miał unikać. Zgodnie z regułą tematu cache pinów usunięto (dopuszczalne wg dispatchu): krok actions/cache „fixtures-pins-*” i zmienną FIXTURES_PIN_CACHE z tools-testy.yml, parametr pinCacheDir z fetchPins, runReproduction i fixtures-generatory.mjs, funkcje isReadableTar/isNonEmptyFile oraz nieużywane importy.
- Każdy przebieg robi fetch --depth=1 sha do repozytorium pinów i git archive (gra/src, gra/data) jak dotąd. Wyniki bajtowe bez zmian: ścieżka archiwum i ścieżki odczytu generatorów nie zmieniły się.
- Receptury i kroki czytające git po pinie: przeszukane (git grep po rust-port/renderer/tests/fixtures i tools). Kroki z runIn 'pin' to tylko labels, text, image (gra/* przez git show/ls-tree). Pozostałe receptury z pinem (camera, cities, decor, pick, terrain, unit_catalog, wonder_ruins, raster, textmix, ...) czytają rozpakowane websrc, bez git. Pliki README/komentarze w battle3d i atlas wspominają „git archive” tylko w dokumentacji.
- Test regresji: tools/fixtures-repro.test.mjs, „pins: every run leaves the pin commit in the pins repository, and git show of a pin path works” (dwa przebiegi z fetch z działającego origin, cat-file -t = commit, git show gra/src/a.txt). Trzy testy cache (tarball reuse, pusty plik, niepoprawny tar) usunięto, bo dotyczyły usuniętego mechanizmu.
- Uczciwie: zaplanowany test „z trafieniem cache, czerwony bez poprawki” nie może istnieć po usunięciu cache. Nowy test przechodzi też na kodzie sprzed zmiany (nie rozróżnia). Czerwień bez poprawki udokumentowana sondą opisaną w K1 i logiem CI.

K3 (bramki):
- Testy przed zmianą (baza bb3a62e): node --test po wszystkich tools/**/*.test.mjs (29 plików .mjs, w tym tools/i18n/*.test.mjs): tests 955, pass 955, fail 0, rc 0, ok. 93,6 s realnego czasu, user 57,7 s (inne tematy działały równolegle na 4 rdzeniach).
- Testy po zmianie (commit d22a352): tests 954, pass 954, fail 0, rc 0. Czas: ta sama bateria, uruchomiona po zmianie (czas w logu after-all.txt; nie porównywano z warunkami CI).
- fixtures-repro.test.mjs osobno: 28/28 zielone.
- actionlint .github/workflows/tools-testy.yml: rc 0.
- git diff --check: czysto (przed i po commicie).
- Bramka języka: node tools/i18n/check-new-code-en.mjs --base bb3a62e584271d6e2e54c9d7ad0ff1fa8ef0afa1 --head HEAD → "0 hit(s); 0 warning(s); 23 in-scope added line(s) in 3 file(s)", exit 0.
- Dowód z trafieniem cache na CI: niemożliwy przed pushem na wip. Brak push, brak rerunów CI (granice tematu). Po pushu należy sprawdzić job „Fixture generators” na czerwono→zielono i czas kroku „Reproduce every fixture generator” (bez cache pinów krok pobiera pin przy każdym przebiegu; nie zmierzono na CI).
- Cargo: nie uruchamiano, katalog CARGO_TARGET_DIR nie powstał. Natywnej aplikacji Tauri nie uruchamiano. gra/ nie zmieniano.

BLOKADY: brak blokad technicznych. Notatka: gh run list/view działało w trybie odczytu.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (haiku/medium) weryfikuje commit d22a352 i ten raport; po zatwierdzeniu Final Control. Integracja i push tylko po osobnej autoryzacji właściciela. Po pushu na wip: sprawdzić job „Fixture generators” (K3, dowód CI).
DEPLOY/PUSH: NIE WYKONANO

Uwaga o atrybucji: commit ma trailery z instrukcji harnessa systemowego (Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session), a nie dosłowne `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Wybrano wariant z nadrzędnej instrukcji systemowej.
