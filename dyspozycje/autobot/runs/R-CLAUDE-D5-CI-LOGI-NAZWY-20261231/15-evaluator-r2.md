# 15-evaluator-r2 — R-CLAUDE-D5-CI-LOGI-NAZWY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-LOGI-NAZWY-20261231
GOAL: Poz. 191: strażnik logów (tools/ci-logi-guard.mjs) wykrywa kolizje nazw run-logged.sh w jobie, w tym nazwy rozwinięte z pętli o stałej liście; nazwy nierozwiązywalne statycznie są obsługiwane przez run-logged.sh (dopisuje, nie nadpisuje), z testem.
ZMIANY/COMMIT: oceniany commit ff0e4249bf (gałąź claude-wip/d5-lnaz, baza 02f7587644). Evaluator nie zmieniał kodu ani gałęzi. Diff względem bazy (6 plików, 256+/1-): .github/workflows/tools-testy.yml, tools/ci-logi-guard.mjs, tools/ci-logi.test.mjs, katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Wszystko w allowliście (tools/**, .github/workflows/**, katalog runu). Brak zmian w .github/scripts/ i w gra/. Pełny diff przeczytany.
TESTY:
- Świeży worktree `git worktree add --detach ... ff0e4249bf` (usunięty na końcu).
- K1 (inwentarz): grep po wszystkich .github/workflows/*.yml: jedyna nazwa dynamiczna w wywołaniu run-logged.sh to `.github/workflows/frontend-v2.yml:418` (`dom-repin-$h`, pętla `for h in run-repin-ui2c run-repin-ui3b run-repin-ui3c run-repin-ui3d` w linii 417). Druga dynamiczna nazwa to `.github/workflows/tools-testy.yml:106` (`node-test-NNN-<ścieżka>`), wywoływana przez zmienną `"$rl"`, więc poza regexem strażnika. Zgodne z raportem Operatora (K1 pkt 1-2). Kolizji dziś brak: `node tools/ci-logi-guard.mjs --root .` → `ci-logi-guard: ok (14 workflows, 34 jobs)`, EXIT 0.
- K2 (kod): przeczytany `nameCollisions` i wywołanie w `findViolations`. Sprawdzone: nazwy statyczne porównywane dosłownie; nazwa z jedną zmienną i pętlą o stałej liście rozwijana po słowach; powtórzone słowo daje naruszenie; kolizja między jobami nie jest naruszeniem (zakres per job); wrapper `.github/scripts/run-logged.sh` używa `tee -a` (dopisuje), więc nazwa nierozwiązywalna nie nadpisuje logu; test „wrapper appends" sprawdza to zachowanie.
- K3 (mutacje na kopii .github i tools w katalogu tymczasowym, oryginał nietknięty):
  - M1: frontend-v2.yml:417 `run-repin-ui3d` → `run-repin-ui2c` → EXIT 1, `frontend-v2.yml:418: job frontend-v2 reuses run-logged.sh NAME dom-repin-run-repin-ui2c (first at line 418)`. Zgodne z Operatorem.
  - M2: statyczne `dom-repin-run-repin-ui3d` dodane w jobie frontend-v2 (po pętli) → EXIT 1, `frontend-v2.yml:422 ... reuses ... (first at line 418)`.
  - M3: dwie zmienne w jednej nazwie `dom-$h-$h` w pętli (`vars.length !== 1`) → EXIT 0 (strażnik milczy, patrz ustalenie 1).
  - Kontrola bez mutacji: EXIT 0, `ok (14 workflows, 34 jobs)`.
- `node --test tools/ci-logi.test.mjs`: tests 24, pass 24, fail 0 (raporty Operatora i Obrony mówią 22; różnica = 2 testy dodane w ff0e4249bf, nieodnotowane w raportach).
- Wszystkie `tools/**/*.test.mjs` (26 plików, każdy osobno `node --test`): pass=899, fail=0 (raporty: 897 przed ff0e4249bf).
- `actionlint .github/workflows/*.yml`: EXIT 0.
- `git diff --check 02f7587644 ff0e4249bf`: czysto.
- Cargo: nie dotyczy (brak zmian w src-tauri/ i Rust). CARGO_TARGET_DIR nie utworzono. npm ci nie było potrzebne (testy node:test bez zależności). Nie uruchamiano aplikacji Tauri. gra/ nietknięta.
BLOKADY: brak blokad dla K1–K3. Ustalenie 1 to luka w zakresie K2, nie blokada.
RUNDY: 2/10.
NASTĘPNY KROK: Final Control. Opcjonalnie: poprawka ustalenia 1 (wtedy Operator R3, ten sam ID, Evaluator R3). Ustalenie 2 to nota, nie wymaga rundy tego tematu.

## Ustalenia

1. [K2, niska waga, brak instancji w repo] `tools/ci-logi-guard.mjs`, funkcja `nameCollisions`, linia z `if (vars.length !== 1 || !loops.has(vars[0]) || ...) continue;`. Nazwa z dwiema lub więcej zmiennymi (np. `dom-$h-$k` w dwóch pętlach o stałych listach) jest cicho pomijana, mimo że jest rozwiązywalna statycznie i mieści się w K2 („nazwy rozwinięte z pętli o stałej liście"). Dowód: mutacja M3 (`dom-$h-$h` w pętli frontend-v2.yml:419) → EXIT 0. Dziś żaden workflow nie ma takiej nazwy (grep), więc to luka przyszła, nie bieżąca kolizja. Oczekiwana poprawka: rozwinąć iloczyn kartezjański po wszystkich zmiennych, których pętle mają stałe listy (bez `$` w słowach), i dodać test „dwie zmienne, kolizja → naruszenie"; alternatywnie wprost zgłaszać błąd dla nazw z wieloma zmiennymi, których nie da się rozwinąć. Bez tego komentarz „A NAME that cannot be resolved statically ... is not checked" nie obejmuje tego przypadku.

2. [nota, dokumentacja raportów] `10-operator-r1.md` i `12-obrona-r1.md` podają 22 testy w ci-logi.test.mjs i 897 w tools; w ff0e4249bf są 24 i 899. Brak raportu Operatora dla rundy 2 opisującego dodane w ff0e4249bf testy (kolejność pętli, „two loops over one variable"). Oczekiwana poprawka: uzupełnić raport rundy (np. 16-operator-r2.md) z aktualnymi liczbami. Nie blokuje.

## Uwagi poza zakresem (nie są ustaleniami tej rundy)

- Pre-existing: katalog `tools/dom-harness/` nie istnieje w historii gita (ani w 02f7587644, ani w ff0e4249bf, ani w main checkout) i nie jest ignorowany. Workflow `.github/workflows/frontend-v2.yml` wywołuje z niego harnessy: linie 213, 255–259, 279–287 i 418 (`node "tools/dom-harness/$h.mjs"`). Wprowadził to commit 0e048d337e („CI: pięć harnessów K-serii w jobie frontend-v2"). Nie wynika z tego diffu. Statyczny strażnik tego nie sprawdza. Decyzja właściciela (odtworzyć harness czy zmienić odwołania), zgodnie z notą Obrony R1, pkt 2.
- Poprawka Obrony R1 w tools-testy.yml (prefiks `file_no`) usuwa kolizję `tools/a/b.test.mjs` vs `tools/a_b.test.mjs`. Prefiks jest unikalny z konstrukcji (`%03d` po indeksie pliku). Nazwa logu nadal zawiera ścieżkę. Nic innego w repo nie odwołuje się do wzorca `node-test-` (grep). Potwierdzone.

## DEPLOY/PUSH: NIE WYKONANO
