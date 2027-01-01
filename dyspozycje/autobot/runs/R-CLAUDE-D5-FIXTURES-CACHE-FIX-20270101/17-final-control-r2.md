# 17-final-control-r2 — R-CLAUDE-D5-FIXTURES-CACHE-FIX-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-CACHE-FIX-20270101
GOAL: Usunąć czerwień "Fixture generators" (labels, text, image: `fatal: invalid object name 'edb8fb56'` przy trafieniu cache FIXTURES_PIN_CACHE) przez przywrócenie obiektu commitu pina w repozytorium pinów przy każdym przebiegu; runda 2 = scalenie z wip partii 28.
ZMIANY/COMMIT: c507a66fd554227e96d13fa79b8e0414e3027d5d (gałąź claude-wip/d5-fcfm), baza bb3a62e584271d6e2e54c9d7ad0ff1fa8ef0afa1 (ancestor potwierdzony). Zakres 079d297445..c507a66: tools/fixtures-generatory.mjs, tools/fixtures-repro.mjs, tools/fixtures-repro.test.mjs, .github/workflows/tools-testy.yml, dyspozycje/autobot/runs/R-CLAUDE-D5-FIXTURES-CACHE-FIX-20270101/ — wszystko w allowliście. Poza allowlistą w diffie bb3a62e..HEAD są wyłącznie zmiany pochodzące z wip i innych tematów (merge-base 213753954), nie z tego tematu.
Uwaga o nazwach: dispatch w nagłówku podaje worktree wt-fcfx i gałąź claude-wip/d5-fcfx, a zadanie podaje wt-fcfm i claude-wip/d5-fcfm. Zweryfikowany commit c507a66 leży na claude-wip/d5-fcfm; przyjęto tę gałąź.

## Zarzuty
Brak zarzutów i brak odpowiedzi w zadaniu: nic do rozstrzygnięcia (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA nie dotyczy).

## Tabela kryteriów końca (K1–K3 z dispatchu, dopisek rundy 2)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: odtworzyć czerwień i wskazać plik:linia | Log joba CI (odczyt: `gh api repos/maciejsieracki/The-Game/actions/jobs/164749884255/logs`): `labels/text/image: step failed (node {refscript}/gen.mjs): fatal: invalid object name 'edb8fb56'`. Lokalnie (skrypt ad hoc, nie w repo): pin-repo z trafieniem cache. Kod sprzed naprawy (068edae698:tools/fixtures-repro.mjs) w bloku `if (cached && ...)` ok. linii 416–419 kopiuje tar i robi `continue` bez `git fetch`, więc `git cat-file -t c507a66…` w pins-repo = NO. Ten sam kod bez trafienia cache = YES. Na c507a66 (bez cache) = YES. | spełnione |
| K2a: każda receptura ma obiekt commitu przy trafieniu i braku trafienia | Receptury czytające git po pinie: tylko `runIn: 'pin'` = labels (:291), text (:308), image (:327), uruchamiane w pins-repo (:640). Wszystkie trzy dostają commit, bo fetchPins (:403–421) zawsze wykonuje `git fetch --depth=1 <sha>` i `cat-file -e <sha>^{commit}` (linia :416 w HEAD). Pozostałe receptury nie czytają git (grep `git`/`show`/`cat-file` w fixtures-repro.mjs). | spełnione |
| K2b: bez pomijania sprawdzeń i bez zmiany wyników bajtowych | Diff 068edae698..c507a66 w fixtures-repro.mjs i fixtures-generatory.mjs dotyczy wyłącznie ścieżki cache (usunięte `copyFile/rename/stat`, `isReadableTar`, `isNonEmptyFile`, parametr `pinCacheDir`, wpis `FIXTURES_PIN_CACHE`). Sprawdzenie `cat-file -e` zostaje. Żadna zmiana w generatorach ani w porównaniu bajtów. | spełnione |
| K2c: cache skraca, jeśli to możliwe; jeśli nie, usunąć i powiedzieć wprost | Cache usunięty (dopuszczalne wg K2). Powiedziane wprost w komentarzu w kodzie (fixtures-repro.mjs ok. :398–401) i w diffie yml (usunięty krok "Cache the pinned web sources" i zmienna FIXTURES_PIN_CACHE). Brak odniesień do PIN_CACHE w tools/ i .github/ (grep). | spełnione |
| K2d: test z trafieniem cache, czerwony bez poprawki | Test w repo nie istnieje, bo cache usunięto; nie ma ścieżki, którą dałoby się trafić. Czerwień bez poprawki odtworzona ad hoc (patrz K1). Test w repo (fixtures-repro.test.mjs ok. :500–535, "every run leaves the pin commit") sprawdza wersję bez cache; na kodzie sprzed naprawy (bez cache) przechodzi, więc nie jest testem regresji cache. Patrz uwaga 1. | spełnione w wariancie dopuszczalnym (cache usunięty); uwaga 1 |
| K3a: WSZYSTKIE tools/*.test.mjs i tools/i18n/*.test.mjs zielone osobno | `node --test` każdego pliku (29 plików: 28 w tools/, 1 w tools/i18n/): rc=0 i fail 0 we wszystkich. Zbiorczo m.in. fixtures-repro.test.mjs pass 30 / fail 0; fixtures-generatory.test.mjs pass 20 / fail 0; bramki-przed-push 91/0; rust-lint-coverage 229/0; i18n/check-new-code-en 136/0. Wyniki: /tmp/claude-0/s/978716030049/scratchpad/fc-r2-tests.txt | spełnione |
| K3b: actionlint 0 | `actionlint .github/workflows/*.yml` w c507a66: rc=0 | spełnione |
| K3c: git diff --check czysto | `git diff --check 079d297445 c507a66`: rc=0, brak wyjścia | spełnione |
| K3d: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 079d297445` (head HEAD): "new-code-en: 0 hit(s); 0 warning(s); 33 in-scope added line(s) in 3 file(s)" | spełnione |
| K3e: dowód z trafieniem cache, dwa przebiegi (miss, hit) | Zrobiony ad hoc na pełnym worktree z wcześniej zasianym tar pina (nie w płytkim klonie): hit na kodzie sprzed naprawy = commit NIE w pins-repo; miss = TAK; c507a66 bez cache = TAK. Dowód CI na wip możliwy dopiero po pushu (nie wykonano, zgodnie z granicami). | spełnione lokalnie; CI po pushu |
| Dopisek rundy 2: scalenie zachowuje sumę obu stron | Merge c507a66 ma parenty 079d297445 (strona naszego tematu, 068edae698 jako pierwszy rodzic) i 054761343 (wip). Diff MB(213753954)..054761343 dla tools/ i tools-testy.yml jest pusty, więc strona wip nie wnosi zmian do tych plików. Wynik = strona naszego tematu minus usunięcie cache pinów (c507a66 vs 068edae698: tylko 4 pliki z K2). Sprzątanie katalogów (8ae060f82c, try/finally uninstallAbort b01797f73e, rm katalogów refscript/websrc/out w fixtures-repro.mjs:615–617) obecne w HEAD. Testy tools zielone (K3a), bez innych zmian treści. | spełnione |
| Allowlista | `git diff --name-only 079d297445 c507a66`: tylko tools/fixtures-generatory.mjs, tools/fixtures-repro.mjs, tools/fixtures-repro.test.mjs, .github/workflows/tools-testy.yml i katalog runu tematu. | spełnione |

Kryteria niemierzalne: brak. Bramka CI "Fixture generators" na nowym commicie nie jest mierzalna przed pushem (poza zakresem FC; wymaga pushu na wip, którego FC nie wykonuje).

## Uwagi (bez wymogu poprawki przed integracją)
1. Brak testu regresji dla ścieżki cache. Usunięcie cache jest dopuszczalne, ale nic w repo nie zapobiega ponownemu wprowadzeniu cache bez obiektu commitu. Test w fixtures-repro.test.mjs:500–535 sprawdza obecność commitu w pins-repo bez cache. Plik testowy uruchomiony na kodzie sprzed naprawy zakończył się błędem ładowania (pass 0 / fail 1), więc nie traktuję tego jako dowodu czerwieni testu. Rekomendacja na później: test, który podaje istniejący tar w work dir lub cache i wymaga obecności commitu; nie blokuje integracji.
2. Dowód z trafieniem cache wykonano na pełnym worktree, nie w płytkim klonie (--depth=1). Mechanizm czerwieni (brak `git fetch` po trafieniu) jest ten sam; płytki klon nie zmienia wyniku testu cat-file.
3. Nazwa worktree i gałęzi w dispatchu (wt-fcfx / claude-d5-fcfx) różni się od zadania (wt-fcfm / claude-d5-fcfm). Nie wpływa na wynik.

## Sprzątanie
Worktree FC (fc-TURES-CACHE-FIX-20270101-r2) i pomocnicze katalogi w scratchpadzie usunięte po pomiarach. Nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano gra/, nie uruchamiano natywnej aplikacji Tauri, nie uruchamiano cargo.

TESTY: 29/29 plików node --test zielone; actionlint 0; git diff --check 0; bramka języka 0 trafień; czerwień CI z logu odtworzona lokalnie (hit = brak commitu, miss/bez cache = commit obecny).
BLOKADY: brak (poza ograniczeniem, że CI na nowym commicie wymaga pushu, którego FC nie wykonuje).
RUNDY: 2/10
NASTĘPNY KROK: integracja orkiestratora po decyzji; push na wip tylko po osobnej autoryzacji; po pushu sprawdzić CI "Fixture generators" na labels/text/image.
DEPLOY/PUSH: NIE WYKONANO
