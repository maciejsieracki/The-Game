# 11-evaluator-r1 — R-CLAUDE-D5-CI-LOGI-NAZWY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-LOGI-NAZWY-20261231
GOAL: Poz. 191: strażnik logów (tools/ci-logi-guard.mjs) ma wykrywać kolizje nazw run-logged.sh w obrębie joba, w tym nazwy rozwinięte z pętli o stałej liście; nazwy nierozwiązywalne statycznie są obsługiwane przez run-logged.sh (dopisuje, nie nadpisuje), z testem.
ZMIANY/COMMIT: ocenia commit 29ef628eb6755f64377605ff20a2e7ec43c6ec3b (gałąź claude-wip/d5-lnaz, baza 02f7587644). Diff względem bazy: 4 pliki, wszystkie w allowliście: tools/ci-logi-guard.mjs (+39), tools/ci-logi.test.mjs (+52), katalog runu (00-dispatch.md, 10-operator-r1.md). Brak zmian w .github/, gra/ ani w run-logged.sh. Cały diff przeczytany; bez zmian w kodzie przez Evaluatora. Nic nie commitowano.

## Weryfikacja kryteriów (własny świeży worktree na 29ef628eb6, usunięty po pomiarach)

K1 (inwentarz nazw dynamicznych): potwierdzone.
- Przeszukanie wszystkich wywołań run-logged.sh w .github/workflows: jedyna nazwa dynamiczna w pozycji NAME to `.github/workflows/frontend-v2.yml:418` (`dom-repin-$h`, pętla `for h in run-repin-ui2c run-repin-ui3b run-repin-ui3c run-repin-ui3d; do` w linii 417). Cztery rozwinięte nazwy są różne.
- Druga dynamiczna nazwa, `name="node-test-$(...)"` w `.github/workflows/tools-testy.yml:93-100` wywoływana przez `"$rl"`, nie trafia w regex strażnika. Operator to opisał poprawnie.
- Kolizji dziś brak (potwierdzone przez guard, patrz K2).

K2 (strażnik i wrapper): potwierdzone na mutacjach (kopie plików, przywracane z backupu; drzewo po testach czyste).
- M-A frontend-v2.yml:417 lista pętli z powtórzonym `run-repin-ui2c` → EXIT 1, `frontend-v2.yml:418: job frontend-v2 reuses run-logged.sh NAME dom-repin-run-repin-ui2c (first at line 418)`.
- M-B frontend-v2.yml:417 statyczne `dom-repin-run-repin-ui3b` wstawione przed pętlą → EXIT 1, `frontend-v2.yml:419 ... (first at line 417)`. Kolizja nazwy statycznej z rozwinięciem pętli wykryta niezależnie od kolejności linii.
- M-C rust-engine.yml:260 (job windows) `windows-bench-release` → `windows-parity` (kolizja z linią 240, ten sam job) → EXIT 1.
- M-D rust-engine.yml:118 (job linux) `engine-bench-release` → `engine-parity` (kolizja z linią 97) → EXIT 1.
- Kontrola bez mutacji → EXIT 0, `ok (14 workflows, 34 jobs)`.
- Kolizja między jobami (`windows-slow` w linii 380 vs `windows-parity` w linii 240) nie jest raportowana — poprawnie, bo każdy job ma własny katalog logów na świeżym runnerze (zgodne z regułą „w obrębie joba”).
- Nazwa z `${h}` (zamiast `$h`) rozwija się poprawnie (bez fałszywego alarmu przy unikalnych słowach).
- Nierozwiązywalne statycznie: run-logged.sh używa `tee -a` (dopisuje), test `the wrapper appends to a reused NAME...` istnieje i jest zielony. Kryterium spełnione.

K3 (mutacje, actionlint, testy):
- `actionlint .github/workflows/*.yml`: EXIT 0.
- `node --test tools/ci-logi.test.mjs`: 22/22 pass.
- Wszystkie `tools/**/*.test.mjs` (26 plików): `# tests 897 / # pass 897 / # fail 0`, zgodnie z raportem Operatora.
- `git diff --check` dla tools/: czysto.
- Cargo nie był potrzebny (zmiany wyłącznie w tools/ i dyspozycjach); żadnego CARGO_TARGET_DIR nie utworzono; npm ci nie było potrzebne.

## Ustalenia Evaluatora (żadne nie blokuje kryteriów K1–K3)

1. `tools/ci-logi-guard.mjs` (reguła 5) nie obejmuje nazwy z pętli plikowej w `.github/workflows/tools-testy.yml:93-100`. Sanityzacja `tr -c 'A-Za-z0-9._-' '_'` nie jest różnowartościowa: zmierzone `tools/a/b.test.mjs` i `tools/a_b.test.mjs` dają obie `node-test-tools_a_b.test.mjs`. Wrapper dopisze do jednego logu, a awk w kroku podsumowania (`tools-testy.yml` ok. linii 100–110) bierze `# tests` z ostatniego wystąpienia, więc liczniki dla jednego pliku mogą być błędne. Dziś nie ma kolizji (26 nazw unikalnych), więc to ryzyko przyszłe. Kryterium K2 dla przypadków nierozwiązywalnych wymaga tylko „dopisuje albo błąd” z testem, i to jest spełnione. Rekomendacja: osobny temat na injektywne nazewnictwo (np. zamiana każdego znaku spoza zbioru na kodowany ciąg albo licznik) lub guard z sanityzacją w JS; nie wymagane do zamknięcia tego tematu.
2. Nota Operatora w BLOKADACH: „w worktree tematu brak katalogu tools/dom-harness/” — zweryfikowane: katalogu nie ma także w bazie 02f7587644 i w 29ef628eb6 (`git ls-tree -r --name-only ... | grep '^tools/dom-harness'` = 0 dla obu), a `frontend-v2.yml` odwołuje się do `tools/dom-harness/*.mjs` (linie 255–304, 333, 418). To problem istniejący przed tym diffem, poza allowlistą i poza zakresem tematu. Do eskalacji w Final Control / osobnym temacie, nie do naprawy tutaj.
3. Operator w sekcji ZMIANY podał „62 statyczne + 1 dynamiczne” wywołania; Evaluator nie powtórzył dokładnego liczenia linii, potwierdził natomiast listę nazw dynamicznych i brak kolizji (to jest to, co kryterium K1 wymaga).

## TESTY

- Świeży worktree na 29ef628eb6: guard EXIT 0; ci-logi.test.mjs 22/22; tools/**/*.test.mjs 897/0; actionlint EXIT 0.
- Mutacje M-A…M-D: wszystkie dały EXIT 1 z poprawnym plik:linia; kontrola EXIT 0.
- Czas testów nie był porównywany (brak zadania wydajnościowego).

## BLOKADY

- Brak blokad dla zakresu tematu.
- Poza zakresem (pre-existing): brak `tools/dom-harness/` przy odwołaniach w `frontend-v2.yml` (ustalenie 2).

## RUNDY

1/10. Werdykt: PASS-WITH-NOTES. Brak FAIL.

## NASTĘPNY KROK

Final Control R1 (niezależna weryfikacja allowlisty i kryteriów; ustalenie 1 jako notatka do osobnego tematu, ustalenie 2 jako zgłoszenie pre-existing). Integracja i READY_FOR_DEPLOY wyłącznie po Final Control przez orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
