# 00-dispatch — R-CLAUDE-D5-I18N-EN-GB-20261224

TEMAT: R-CLAUDE-D5-I18N-EN-GB-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 7ad1707bbed9eaf22910e412b9037ff3f5ac9bd5
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-en-gb, gałąź claude-wip/d5-en-gb

## WYZWALACZ
Rejestr D5 poz. 26, decyzja właściciela 2026-12-23: locales/en w pisowni brytyjskiej (Labour, Defence, favourable…). Dziś pisownia jest mieszana, np. „Labour” 97 razy i „Labor” kilkanaście, „Defence” i „Defense”, „realised” obok „civilization” (ok. 100 razy). BAZA = gałąź poz. 62 (te same pliki); integracja po niej.

## GOAL
Każdy angielski tekst widoczny dla gracza ma pisownię brytyjską, a krótki test pilnuje tego w nowych tekstach.

## KRYTERIA KOŃCA (binarne)
- G1: wszystkie wartości w locales/en/ przejrzane (cała lista, nie tylko słowa z wyzwalacza): Labour, Defence, Armour, favour, colour, honour, centre, neighbour, grey, travelled, catalogue itd. Końcówki -ise/-isation: civilisation, vassalisation, spójnie z istniejącym „realised”. Bez zmian: nazwy własne, nazwy kluczy, zmienne, identyfikatory, tytuł gry.
- G2: zmienia się tylko pisownia, nie treść, szyk ani znaczenie. Program porównuje przed i po: każda różnica jest parą z listy słów. PL bez zmian.
- G3: angielskie teksty poza locales/en, które widzi gracz (np. zaszyte w src/, oczekiwane teksty w tablicach harnessu), ujednolicone albo wypisane z powodem.
- G4: test: krótka lista par (amerykańska → brytyjska forma) sprawdzana po całych słowach we wszystkich wartościach locales/en, z komunikatem plik, klucz, słowo, poprawna forma. Bez słownika zewnętrznego i bez długiej listy wyjątków (najwyżej kilka, z powodem). Do 80 linii razem z listą. Mutacja czerwieni; angielskie słowa podobne (np. „laboratory”, „size”, „raise”) nie są trafieniami.
- G5: testy i manifesty z oczekiwanymi tekstami EN zaktualizowane; bez poluzowania porównań.
- G6: przebieg CI po pushu przez dział; agenci wpisują NIE WYKONANO; to nie jest powód DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Lista słów do zmiany powstaje z wypisania wszystkich unikalnych słów z locales/en i ich przejrzenia. W raporcie: lista par z liczbą wystąpień.

## ALLOWLISTA
locales/en/**, test obok istniejących testów i18n w src-tauri/frontend-v2, testy, harnessy i manifesty frontendu z oczekiwanymi tekstami EN, zaszyte teksty EN w src-tauri/frontend-v2/src (tylko pisownia), raporty w runs/<ID>/. Bez zmian w locales/pl, Rust (poza testami, które wprost porównują tekst EN; wypisz je), workflow i gra/.

## BRAMKI
We frontend-v2 (npm ci dozwolone): typecheck, typecheck:harness, check, test:i18n, harness:i18n, harness:i18n:mutate, harness:newgame, node --test wszystkich *.test.mjs, repin ui2c/3b/3c/3d (web: git archive 9b019a7d8 gra/src gra/data poza repo); cargo +1.100.1 test --locked w rust-port/i18n; git diff --check; tools/i18n/check-new-code-en.mjs --mode error. Zmienne Chromium: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright. Kod i komentarze po angielsku. Trailery z argumentów Workflow. Raporty jako .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
