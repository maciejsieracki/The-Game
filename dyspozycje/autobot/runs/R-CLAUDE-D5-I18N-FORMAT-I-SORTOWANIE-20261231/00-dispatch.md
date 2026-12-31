# 00-dispatch — R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231

TEMAT: R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 2/10 (limit 10 wg dopisku właściciela; pierwotne „1/5” skorygowane w rundzie 2)
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 5ee88d8276375edcd247918c80e75b96c36d6f67
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-i18n-format, gałąź claude-wip/d5-i18n-format

## GOAL
Przy języku EN liczby, daty i sortowanie nazw w interfejsie frontend-v2 stosują angielskie ustawienia regionalne; przy PL zachowanie bez zmian.

## KRYTERIA KOŃCA
- K1: spis wszystkich stałych 'pl-PL'/'pl' (localeCompare, toLocaleString, Intl) w src-tauri/frontend-v2/src, w tym ui/endScreen1E.ts:107, saveLoadDialog.ts:136, diploListHud.ts:66, scienceHubSnapshotLogic.ts:138, cityPanel/k06a-fundament.ts:309, k07b-p2.ts:461.
- K2: każde miejsce bierze locale z jednego pomocnika zależnego od bieżącego języka (wzorzec istniejącej obsługi en/en-GB w projekcie); widok odświeża się po zmianie języka tak jak pozostałe napisy.
- K3: test PL i EN dla pomocnika i co najmniej sortowania oraz daty; mutacja (powrót stałej 'pl') czerwieni test.
- K4: npm run check w src-tauri/frontend-v2, harnessy dotknięte zmianą (PL bez różnic), node --test tools/*.test.mjs tools/i18n/*.test.mjs, check-new-code-en --base <BAZA>, git diff --check. Harnessów porównujących z pinem nie "naprawiać" zmianą oczekiwań.

## ALLOWLISTA
src-tauri/frontend-v2/src/**, src-tauri/frontend-v2/tools/** (testy), src-tauri/frontend-v2/package.json (tylko skrypty), tools/bramki-przed-push.map.json, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK działu (po rundzie 1, 2026-12-31) — sprawa techniczna, wariant A
Operator zgłosił, że 7 miejsc leży w plikach spiętych z pinem. Rozstrzygnięcie: rozszerzyć tools/i18n-overlay.mjs (istniejący mechanizm, którym wcześniejsze tematy i18n odwracały t()) o odwracanie DOKŁADNIE tych wywołań locale do literału z pinu. Oczekiwań, manifestów pinów i progów nie zmieniać (żadnej nowej linii bazowej).
- Reguły wąskie: tylko konkretne formy wywołań; każda zliczana; test strażniczy, że inna zmiana w tym samym pliku nadal czerwieni bramkę (mutacja).
- Zrobić wszystkie pozostałe miejsca z K1. perfReport: tylko format daty; polskie napisy to osobna poz. 132, nie ruszać.
- Gdyby któregoś miejsca nie dało się odwrócić regułą bez zmiany oczekiwań: zostawić je i opisać; to nie blokuje reszty.
- K2: sprawdzić testem, że po zmianie języka miejsca sortujące i formatujące dają nowy wynik przy następnym renderze.
Numeracja rund: obowiązuje limit 10 (decyzja właściciela w sesji D5).

## DOPISEK działu (po rundzie 2, 2026-12-31) — sprawa techniczna
- scienceHubSnapshotLogic.ts i perfReport.ts: bez wpisów wyjątków w allow.json. Nakładka ma rozpoznawać osobny, węższy znacznik `// i18n-locale` (tylko odwracanie currentLocale(); znacznik NIE może zawierać ciągu `// i18n-overlay`, więc skan widocznego tekstu nie obejmuje tych plików — tak jak dziś). Test: plik z samym znacznikiem locale nie wpada do skanu, a inna zmiana w pliku nadal czerwieni bramkę pinu. Potem dopisać oba pliki do K1_SITES.
- Gdy scienceHubSnapshotLogic.ts z importem i18n psuje harness Node run-c4: użyć czystego modułu i18n/locale.
- perfReport: tylko data; napisy to poz. 132.
- K2: pomiar testem pomocnika wystarcza (natywnej aplikacji nie uruchamiać); widoki w przeglądarce opisać jako niesprawdzone.
