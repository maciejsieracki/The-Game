# 00-dispatch — R-CLAUDE-D5-FIXTURES-CACHE-FIX-20270101

TEMAT: R-CLAUDE-D5-FIXTURES-CACHE-FIX-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: bb3a62e584271d6e2e54c9d7ad0ff1fa8ef0afa1
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-fcfx, gałąź claude-wip/d5-fcfx

GOAL: PILNE (orkiestrator): czerwone CI na wip 213753954c, "Tools tests" -> job "Fixture generators": labels, text, image padają na `git show edb8fb56:...` "fatal: invalid object name" przy trafieniu cache fixtures-pins-* (FIXTURES_PIN_CACHE). Błąd wprowadzony przez poz. 218 (claude-d5-cfix-fc). Naprawić.
KRYTERIA:
K1. Odtworzyć lokalnie czerwień: płytki klon bez obiektu pinu + ciepły FIXTURES_PIN_CACHE (hipoteza orkiestratora, niezweryfikowana: receptury runIn: 'pin' potrzebują obiektu commitu w repo, a przy trafieniu nic go nie pobiera). Przeczytać log joba z gh api (tylko odczyt) i wskazać plik:linia.
K2. Naprawa: przy trafieniu i przy braku trafienia każda receptura ma to, czego potrzebuje (obiekt commitu w repo, jeśli receptura go czyta), bez pomijania sprawdzeń i bez zmiany wyników bajtowych; cache nadal skraca, jeśli to możliwe — jeśli nie, usunąć cache (to dopuszczalne) i powiedzieć to wprost. Test z trafieniem cache w płytkim klonie, czerwony bez poprawki. Sprawdzić WSZYSTKIE receptury i kroki czytające git po pinie, nie tylko trzy.
K3. WSZYSTKIE tools/*.test.mjs i tools/i18n/*.test.mjs zielone osobno; actionlint 0; git diff --check czysto; bramka języka 0 trafień. Dowód z trafieniem cache lokalnie (dwa przebiegi: miss, potem hit w świeżym płytkim klonie); na CI możliwy dopiero po pushu na wip — napisać to.
ALLOWLISTA: tools/**, .github/workflows/tools-testy.yml, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

## DOPISEK D5 (runda 2: scalenie z wip, prośba orkiestratora)
Po Final Control rundy 1 partia 28 (wip 079d297445) dała konflikt w tools/fixtures-repro.mjs. Runda 2 = samo scalenie. Baza rundy: 079d297445. Kryterium: scalenie zachowuje sumę obu stron (sprzątanie katalogów z wip i usunięcie cache pinów z rundy 1), testy tools zielone, bez innych zmian treści.
