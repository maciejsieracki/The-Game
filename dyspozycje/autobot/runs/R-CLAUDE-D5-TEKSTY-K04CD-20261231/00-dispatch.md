# 00-dispatch — R-CLAUDE-D5-TEKSTY-K04CD-20261231

TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 606850b355
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k04cd, gałąź claude-wip/d5-k04cd

## GOAL
D5-144b (orkiestrator): harnessy run-k04c-units i run-k04d-units zielone. Różnice tekstu portu względem weba poprawić W PORCIE, 1:1 jak web przy pinie 07d2fbd72 (CLAUDE.md zasada 13; bez pytania właściciela).

Znane z D5-144 (sprawdź, nie zakładaj): kult:zasieg i kult:granice („pierścienie” w porcie, „pierścieni” w web), zam:wzor-rownowaga i zam:szczescie-mechanika („cap epoki”/„floor(...)” w web), kult:brak-religii (tekst braku danych w porcie). Pliki: src-tauri/frontend-v2/src/ui/cityPanel/k04c-*.ts, k04d-*.ts, teksty w locales.

## KRYTERIA
K1: każda różnica ma dowód z weba (plik:linia przy pinie 07d2fbd72). Gdy web przy tym pinie mówi co innego niż oczekiwanie harnessu, wygrywa web: popraw oczekiwanie i pokaż dowód.
K2: oba harnessy EXIT 0, wpisy usunięte z tools/dom-harness-ci-exceptions.json i harnessy wpięte w CI, jeśli tak działa strażnik.
K3: strażniki i18n (klucze pl/en, locale) i typecheck zielone; inne harnessy k04* nie gorsze niż na bazie.
K4: mutate-k04c-units i mutate-k04d-units czerwienią się po mutacji.

## ALLOWLISTA
src-tauri/frontend-v2/src/ui/cityPanel/**, locales (pliki .ftl/słowniki frontend-v2), src-tauri/frontend-v2/tools/**, .github/workflows/frontend-v2.yml, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek r2 (D5, po FC r1: gałąź cofnęła decyzję właściciela)
Runda 1 usunęła zatwierdzone odstępstwa (REJESTR-RUST.md:4233, pozycja 4 D5-41 → D5-44 wariant B: nazwy z kodu → zwykłe słowa; oraz odmiana liczebników). Tego nie wolno: rozstrzygnięcie dopisku o „1:1 jak web” dotyczy tylko różnic spoza rejestru.
Zadanie r2:
1. `git merge --no-ff origin/rust-port-wip/claude-d5-hkbm-fc` (mechanizm tabeli odstępstw k-odstepstwa.mjs i nowe workflowy).
2. Przywrócić teksty portu, wpisy i18n-web-divergence.json, wyjątki i liczniki testów odmiany dla tych kluczy do stanu sprzed r1.
3. Harnessy run-k04c-units i run-k04d-units zielone przez tabelę odstępstw z rejestru (jak K-B), wpięte w CI z run-logged.sh i bramką w bramki-przed-push.map.json.
4. Poprawki r1 spoza rejestru (prawdziwe różnice portu) zostają.
K: tools/**/*.test.mjs, frontend-v2 testy, actionlint, check-dom-harness-ci zielone; mutacje k04c/k04d czerwienią; merge-tree z wip bez konfliktów.
Allowlista r2 dodatkowo: tools/** (korzeń), .github/workflows/frontend-v2.yml, pliki z merge.
