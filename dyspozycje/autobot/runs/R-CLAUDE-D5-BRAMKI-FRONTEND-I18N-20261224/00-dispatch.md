# 00-dispatch — R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224

TEMAT: R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 39b063ed51748ccc84115e3606d27e9b84abef4a
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bramki-frontend, gałąź claude-wip/d5-bramki-frontend

## WYZWALACZ
Rejestr D5 poz. 70 (orkiestrator, 24.12). D2-55 przeszło tools/bramki-przed-push.mjs z kodem 0, a harness:i18n w CI byłoby czerwone (7 wpisów K2). Dla zmian we frontendzie lokalnie działa dziś tylko typecheck. BAZA = gałąź poz. 69 (ta sama mapa); integracja po niej.

## NAJPIERW — pomiar
Czas każdego polecenia z frontend-v2.yml, które nie potrzebuje przeglądarki, na tej maszynie (3 razy, real i user): typecheck, typecheck:harness, check, test:i18n, harness:i18n, harness:i18n:mutate, node --test wszystkich testów, harness:newgame-rust-path.

## GOAL
Kto zmienia frontend albo teksty, dowie się przed pushem o tym samym błędzie, który pokazałoby CI, w ok. 2 minuty.

## KRYTERIA KOŃCA (binarne)
- B1: zmiana w src-tauri/frontend-v2/** lub locales/** wybiera: typecheck, typecheck:harness, check, harness:i18n i harness:i18n:mutate (lista orkiestratora) oraz testy node, jeśli pomiar pokazuje, że całość mieści się w celu; inaczej podział na bramki szybkie i długie według istniejącego pola `szybka`, z zapisanym czasem.
- B2: przypadek D2-55 odtworzony: błąd typu K2 (tekst lub klucz, który czerwieni harness:i18n) czerwieni lokalne bramki. Mutacja na kopii pliku.
- B3: brak node_modules, brak pobranych pinów weba albo inny brak środowiska daje jasny komunikat, co uruchomić (np. npm ci, git fetch pinów), i nie jest pokazany jako „zielone”.
- B4: mapa zgodna z frontend-v2.yml (istniejące testy K2 mapy): dla przeniesionych poleceń wpis w `lokalne`, nieaktualne rozbieżności usunięte.
- B5: kilka zmienionych plików naraz nie uruchamia tego samego polecenia dwa razy.
- B6: przebieg CI po pushu przez dział; agenci wpisują NIE WYKONANO; to nie jest powód DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Pokaż prawdziwy przebieg `node tools/bramki-przed-push.mjs` na małej zmianie we frontendzie i na zmianie w locales, z czasem, a nie tylko wynik testów mapy.

## ALLOWLISTA
tools/bramki-przed-push.mjs (tylko jeśli konieczne), tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, raporty w runs/<ID>/. Bez zmian w workflow, frontendzie, locales i gra/.

## BRAMKI
node --test tools/*.test.mjs tools/i18n/*.test.mjs, actionlint, git diff --check, tools/i18n/check-new-code-en.mjs --mode error --base <BAZA>. Kod i komentarze po angielsku (teksty dla użytkownika narzędzia po polsku bez znaków diakrytycznych, jak dotąd w mapie). Trailery z argumentów Workflow. Raporty jako .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
