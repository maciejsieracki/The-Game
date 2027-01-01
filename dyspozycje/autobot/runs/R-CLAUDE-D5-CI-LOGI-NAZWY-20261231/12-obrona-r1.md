# 12-obrona-r1 — R-CLAUDE-D5-CI-LOGI-NAZWY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-LOGI-NAZWY-20261231
GOAL: Poz. 191: strażnik logów (tools/ci-logi-guard.mjs) wykrywa kolizje nazw run-logged.sh w jobie, w tym nazwy rozwinięte z pętli o stałej liście; nazwy nierozwiązywalne statycznie są obsługiwane przez run-logged.sh (dopisuje, nie nadpisuje), z testem.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-lnaz, gałąź claude-wip/d5-lnaz. Baza 29ef628eb6 (gałąź w tym stanie). Commit fd27dd01873cd3faa5c06398e33394de0f995bb3 "CI testy tools: nazwa logu pliku zawiera numer, żeby była unikalna" — zmiana jednego pliku: .github/workflows/tools-testy.yml (+5/-1, linie 100-106: licznik file_no i NAME = node-test-NNN-<ścieżka>). Niezacommitowany zostaje tylko 11-evaluator-r1.md (plik Evaluatora, nie dodawany do commita). Ten raport 12-obrona-r1.md jest w osobnym commicie po fd27dd0187.

## Odpowiedzi na zarzuty Evaluatora (11-evaluator-r1.md)

1. PRZYJMUJĘ — zarzut trafny. Dowód: tools-testy.yml:102 przed zmianą: `name="node-test-$(printf '%s' "$file" | tr -c 'A-Za-z0-9._-' '_')"`. Sanityzacja nie jest różnowartościowa: `tools/a/b.test.mjs` i `tools/a_b.test.mjs` dają tę samą nazwę `node-test-tools_a_b.test.mjs` (zmierzone, Evaluator potwierdził). Wrapper dopisuje do jednego logu (run-logged.sh:36 `tee -a`), a awk w kroku podsumowania bierze `# tests`/`# pass` z ostatniego wystąpienia. Poprawka w tej rundzie, zamiast osobnego tematu: w pętli dodano licznik `file_no` (tools-testy.yml:100 `file_no=0`, :105 `file_no=$((file_no + 1))`) i NAME ma prefiks numeru: `node-test-$(printf '%03d' "$file_no")-<ścieżka>` (:106). Prefiks jest unikalny dla każdego pliku, więc NAME jest unikalna z konstrukcji. Dowód poprawki: uruchomienie tej samej składni nazwy na dwóch kolidujących ścieżkach dało `node-test-001-tools_a_b.test.mjs` i `node-test-002-tools_a_b.test.mjs` (różne). Nazwa logu nadal zawiera ścieżkę, więc czytelność bez zmian; log-summary używa `$file`, nie nazwy logu. Guard tego kroku nie parsuje (pętla nie ma stałego NAME), więc nie dodano testu guarda; poprawka jest weryfikowana wyżej i przez bramki poniżej.

2. DO DECYZJI CZŁOWIEKA — zarzut fakt prawdziwy, ale nie z tego diffu i nie rozstrzygalny w tym temacie. Dowody: `tools/dom-harness/` nie istnieje w worktree (`ls -d tools/dom-harness` → brak); `git ls-tree -r --name-only 02f7587644 | grep -c '^tools/dom-harness'` = 0, tak samo dla 29ef628eb6. Odwołania w .github/workflows/frontend-v2.yml: linia 14 (komentarz), 17, 97, 213 (`Typecheck harnessu i18n (tools/dom-harness)`), 242, 255-259 (`run-logged.sh dom-k03 node tools/dom-harness/run-k03.mjs` i kolejne), 266, 279. Nota Operatora o braku katalogu jest zgodna z tym stanem. Brak katalogu jest stanem sprzed tego tematu. Czy odtworzyć harness (tools/** jest w allowliście, ale to nie jest zakres K1–K3 i wymaga treści harnessu), czy usunąć/zmienić odwołania w frontend-v2.yml, to decyzja właściciela/Final Control; wytwór tego nie rozstrzyga. Nie zmieniono nic w tej sprawie.

## Bramki (po poprawce, worktree fd27dd0187)

- `actionlint .github/workflows/tools-testy.yml`: EXIT 0 (ACTIONLINT_OK). Pełny `actionlint .github/workflows/*.yml` nie był ponownie uruchamiany w tej rundzie; Evaluator potwierdził EXIT 0 dla całego katalogu na 29ef628eb6, a zmiana dotyczy jednego pliku.
- Parser YAML (python3 yaml.safe_load tools-testy.yml): YAML_OK.
- `node tools/ci-logi-guard.mjs --root .`: `ci-logi-guard: ok (14 workflows, 34 jobs)`, EXIT 0.
- `node --test tools/ci-logi.test.mjs`: tests 22, pass 22, fail 0.
- Wszystkie `tools/**/*.test.mjs` (26 plików, każdy osobno, `node --test`): pass=897 fail=0 files=26. Zgodne z raportem Operatora (897).
- `git diff --check`: czysto (DIFFCHECK_OK).
- Mutacje guarda (M-A…M-D z Evaluatora) nie były powtarzane: guard i jego kod nie zmieniły się w tej rundzie.
- Cargo: nie uruchamiano (zmiana tylko w YAML i w raporcie); CARGO_TARGET_DIR nie utworzono; npm ci nie było potrzebne.
- Czas: nie mierzono (brak zadania wydajnościowego).

## Uwagi dla Final Control

- Dispatch w 00-dispatch.md podaje BAZĘ 02f7587644, a gałąź claude-wip/d5-lnaz stoi na 29ef628eb6 (commit Operatora); zmiana Obrony jest na wierzchu 29ef628eb6. Diff względem 02f7587644 obejmuje 4 pliki z Operatora plus jeden plik Obrony (tools-testy.yml) — wszystkie w allowliście (tools/**, .github/workflows/**, katalog runu).
- Ustalenie 2 (dom-harness) wymaga decyzji poza tym tematem; warto zgłosić w Final Control lub osobnym temacie.

## BLOKADY

- Brak blokad dla K1–K3.
- Do decyzji człowieka: zarzut 2 (brak tools/dom-harness/ przy odwołaniach w frontend-v2.yml; problem sprzed tego tematu).

## RUNDY

1/10. Obrona R1 zakończona; brak werdyktu Evaluatora na poprawkę (zgodnie z obiegiem: Evaluator i Final Control po tej obronie).

## NASTĘPNY KROK

Evaluator R2 na fd27dd0187 (weryfikacja poprawki zarzutu 1 i decyzji dla zarzutu 2), następnie Final Control. Decyzja właściciela w sprawie dom-harness (zarzut 2) jest potrzebna osobno.

## DEPLOY/PUSH: NIE WYKONANO
