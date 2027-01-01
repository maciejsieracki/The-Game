# 13-final-control-r1 — R-CLAUDE-D5-RDME-BWHK-PARTIA26-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-RDME-BWHK-PARTIA26-20270101
GOAL: Scalić wip (partia 26, 48c5e325f1 lub nowszy) i claude-d5-bwhk-fc do claude-d5-rdme-fc, dodać kc do reguły wyboru i brakujące wiersze README; jedno SHA po FC (K1-K3 z dispatchu; dopisek sfix: pin cache, runTracker, cache nie sprzątany).
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Badany wytwór: b01797f73e (gałąź claude-wip/d5-rb26; parent 85076545d2 -> 86c5e1fc99). Worktree FC (detach b01797f73e) usunięty po pomiarach. Ten raport jest jedynym nowym plikiem (niecommitowany, w głównym checkoutcie).
BAZA: 52785c44 (baza dispatchu; merge-base wyniku z 52785c44 = 52785c44). Uwaga do zarzutu 2: 73b79a6d15 to późniejszy commit gałęzi tematu (dopisek sfix, potomek 52785c44), nie baza.
DEPLOY/PUSH: NIE WYKONANO

## Werdykty per zarzut

1. ODDAL (allowlista). Zakres vs baza 52785c44: 192 pliki. Poza tools/** i katalogiem runu tego tematu zostaje 180 plików, i są one treścią scaleń, co dispatch dopuszcza ("treść z wip i bwhk wchodzi scaleniem"). Potwierdzone: merge 86c5e1fc99 dokłada względem pierwszego parenta c1358b8dc3 tylko 11 plików: tools/README.md, tools/bramki-przed-push.map.json, tools/fixtures-generatory.mjs (+test), tools/fixtures-repro.mjs (+test) oraz 5 plików runu R-CLAUDE-D5-SPRZATANIE-FIXTURES-20270101 (pochodzą z parenta sfix 6c1809aaf4). Reszta (.github/workflows/frontend-v2.yml, .github/workflows/tools-testy.yml, rust-port/, src-tauri/, 12 katalogów runów innych tematów, dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md) pochodzi z parentów wip (48c5e325f1) i bwhk (0ae1e9e766). Poprawka: tylko w raporcie FC (ten raport wymienia pełny zakres). Korekta nazwy w zarzucie: ZADANIA-DZIALOW.md leży w dyspozycje/autobot/workflow/, nie w korzeniu repo. Raport operatora wymieniający tylko tools/ jest niekompletny; ten raport to odnotowuje.
2. NAPRAW (w raporcie FC, dokumentacja). Baza dispatchu i zakresu to 52785c44. 73b79a6d15 jest późniejszym commitem gałęzi tematu, więc nie może być opisany jako baza. Ten raport podaje bazę 52785c44.
3. NAPRAW, już wykonane w b01797f73e. tools/fixtures-generatory.mjs:499-505: uninstallAbort() jest w finally po await runGuard(). Wyjątek z runGuard nie pomija zwolnienia handlerów. Test fixtures-generatory.test.mjs: 20/20 pass.

## Tabela K1 (kryteria końca na b01797f73e)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a git merge (bez rebase) wip 48c5e325f1 | `git merge-base --is-ancestor 48c5e325f1 b01797f73e` -> tak | spełnione |
| K1a git merge bwhk 0ae1e9e766 | `git merge-base --is-ancestor 0ae1e9e766 b01797f73e` -> tak | spełnione |
| K1a git merge sfix 6c1809aaf4 | `git merge-base --is-ancestor 6c1809aaf4 b01797f73e` -> tak; merge 86c5e1fc99 ma parenty c1358b8dc3 i 6c1809aaf4 | spełnione |
| K1b konflikty jako suma, bez utraty testów | liczba `^test(` / `^  test(` w plikach head vs strony: fixtures-repro.test.mjs wip+bwhk 29 / sfix 29 / head 31; fixtures-generatory.test.mjs 19 / 20 / 20; check-new-code-en.test.mjs 123 / 122 / 123; bramki-przed-push.test.mjs 91 / 89 / 91. Heurystyka: head >= max(strony) | spełnione (heurystyka, nie dowód pełnej równości) |
| K1b bez duplikatów testów | zduplikowane nazwy `test('...')` w 5 plikach testowych: 0 | spełnione |
| K1b bez duplikatów wpisów mapy | skrypt parsera JSON: duplikaty kluczy w tym samym obiekcie w tools/bramki-przed-push.map.json: 0; wiersze README tabeli bez duplikatów | spełnione |
| K2a reguła frontend-v2.yml wybiera k, kb, kc | `workflowy["frontend-v2.yml"].lokalne` zawiera frontend-v2-harnesy-k, -kb, -kc (plus repin) | spełnione |
| K2b test warunkowy kc wykonany i zielony | tools/bramki-przed-push.test.mjs, test D5-236 (linia 1069) nie pominięty: pass 91, fail 0, skip 0 | spełnione |
| K2c usunięcie kc z reguły czerwieni | mutacja (kopia map, usunięty kc z lokalne, przywrócona z kopii, cmp OK): README-tabela.test.mjs fail 2 z 7; bramki-przed-push.test.mjs fail 2 z 91 | spełnione |
| K2d tools/README.md zgodne z mapą | tools/README-tabela.test.mjs: pass 7, fail 0 | spełnione |
| K3a wszystkie tools/*.test.mjs zielone osobno | 28 plików tools/*.test.mjs, każdy rc 0, fail 0 (np. bramki-przed-push 91, rust-lint-coverage 229, ignorowane-testy 52); tools/clean-test-binaries.test.sh: 85 ok, 0 FAIL | spełnione |
| K3a tools/i18n/*.test.mjs zielone osobno | tools/i18n/check-new-code-en.test.mjs: pass 136, fail 0 | spełnione |
| K3b testy strażników frontendu | src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs: pass 11, fail 0; check-dom-harness-ci.test.mjs: pass 22, fail 0 (bez npm ci, bez node_modules) | spełnione |
| K3c actionlint 0 | `actionlint .github/workflows/*.yml` rc 0, 0 linii wyjścia | spełnione |
| K3d git diff --check 0 | `git diff --check 52785c44 b01797f73e` rc 0; `git diff --check 86c5e1fc99 b01797f73e` rc 0 | spełnione |
| K3e bramka języka 0 w liniach własnych | `check-new-code-en.mjs --base 86c5e1fc99 --head b01797f73e`: 0 hit, 5 linii w zakresie | spełnione |
| K3e bramka języka, pełny zakres | `check-new-code-en.mjs --base 52785c44 --head b01797f73e`: 0 hit, 5181 linii w 53 plikach | spełnione |

Dopisek sfix (pin cache, runTracker, cache nie sprzątany):

| kryterium | pomiar | wynik |
|---|---|---|
| pin cache działa | testy "pin cache: ..." (fixtures-repro.test.mjs linie 500 i 544) pass; fixtures-repro.test.mjs 31/31 | spełnione |
| katalog roboczy przez runTracker | tools/fixtures-repro.mjs:37 makeReproWorkDir -> runTracker.mkTemp; tools/fixtures-generatory.mjs checkCiGenerators -> runTracker.mkTemp | spełnione |
| cache nie sprzątany | FIXTURES_REPRO_CACHE i REF_CACHE_DEFAULT nie są tworzone przez tracker (komentarz fixtures-repro.mjs:32) | spełnione |
| testy obu stron zielone | patrz tabela K1b i K3a | spełnione |
| kontrole negatywne czerwienią | mutacja wyłączenia pinCacheDir w runReproduction (fixtures-repro.mjs:774): fixtures-repro.test.mjs dalej 31/31 pass | częściowo: wiring pinCacheDir nie ma testu (patrz NOTE 1) |

Kryteria niemierzone (poza K1-K3, nie są kryteriami końca): npm ci i typecheck oraz harnessy jsdom/Playwright frontend-v2 (node_modules nieobecne w worktree, dispatch: "w razie potrzeby"); Cargo/Tauri (nie uruchamiano, zgodnie z zadaniem). Powód: poza zakresem K1-K3.

## NOTE 1 (nit, nieblokujący)

tools/fixtures-repro.mjs:774 przekazuje pinCacheDir do fetchPins w runReproduction. Usunięcie przekazania (podstawienie undefined) nie czerwieni żadnego testu: testy pin cache wywołują fetchPins bezpośrednio. Poprawka opcjonalna: test runReproduction z pinCacheDir, który wymusza użycie cache. Nie blokuje integracji.

## NOTE 2 (informacja dla integracji)

origin/rust-port-wip/civ3-claude-20261220 został przesunięty do 5d7d5df25c (fetch). Ten commit nie jest w b01797f73e (2 commity różnicy). Dispatch dopuszcza "48c5e325f1 lub nowszy", więc to nie jest zarzut tego tematu. Orkiestrator decyduje, czy integracja ma objąć 5d7d5df25c.

## Uwaga procesowa

Zakres oceny: zarzuty, odpowiedzi (brak), stan repo i wytwór. Katalog raportów operatora nie był czytany (zgodnie z dispatchem).

## Ustalenia

Brak ustaleń wymagających poprawki przed integracją. Nit NOTE 1 i informacja NOTE 2 są opcjonalne.

RUNDY: 1/10
BLOKADY: brak
NASTĘPNY KROK: orkiestrator: integracja (jedno SHA z b01797f73e po decyzji w sprawie NOTE 2); bez push i bez PR przez FC.
DEPLOY/PUSH: NIE WYKONANO
