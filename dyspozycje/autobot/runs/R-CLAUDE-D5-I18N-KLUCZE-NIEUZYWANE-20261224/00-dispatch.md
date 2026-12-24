# 00-dispatch — R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224

TEMAT: R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: d86cc2de092a1414e03ceed181b736e68ca9fa9f
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-klucze-nieuzywane, gałąź claude-wip/d5-klucze-nieuzywane

## WYZWALACZ
Rejestr D5 poz. 63. Test „every key used by the front sources exists in pl and en” (src/i18n/i18n.test.mjs) pilnuje kluczy brakujących. Nikt nie widzi odwrotnej sytuacji: kluczy w locales/, których nic nie używa. Takie teksty są tłumaczone i przeglądane na próżno.

## GOAL
Krótkie narzędzie podaje wiarygodną listę kluczy bez użycia, z podziałem na pewne i niepewne. Niczego jeszcze nie usuwa.

## KRYTERIA KOŃCA (binarne)
- U1: narzędzie w src-tauri/frontend-v2/tools/ korzysta z istniejącego zbierania kluczy (i18n-keys.mjs i testy obok), nie pisze własnego parsera od nowa. Rząd 150 linii z testem.
- U2: klasy: (a) użyty wprost w src/, (b) użyty przez Rust (rust-port/i18n: common.ftl, menu.ftl i kod, który je czyta), (c) pasuje do klucza składanego dynamicznie (prefiks z szablonu albo z helperów typu `data-*`, `uic-*`), z podaniem prefiksu i pliku, (d) używany tylko przez testy, harnessy lub narzędzia, (e) bez użycia.
- U3: klasa (c) powstaje ze źródeł, nie z ręcznej listy kluczy. Dopuszczalna krótka lista prefiksów (do ok. 15 wpisów, każdy z powodem i plikiem). Jeżeli wymagałaby więcej, zatrzymaj się na klasie „niepewne” i opisz to.
- U4: wiarygodność klasy (e): dla każdego takiego klucza grep pełnej nazwy po całym repo poza locales/ i dyspozycje/ daje zero trafień; próbka 30 kluczy sprawdzona ręcznie z podaniem, skąd się wziął (plik, commit).
- U5: narzędzie nie blokuje CI i nie czerwieni przy nowym kluczu; wynik to raport (kod wyjścia 0). Test narzędzia na małych danych: klucz nieużywany wykryty, klucz dynamiczny nie zgłoszony jako pewny.
- U6: raport: liczby na klasę i na plik .ftl, pełna lista klasy (e) i (d) w pliku tsv w runs/<ID>/, propozycja usunięcia z podziałem: panele jeszcze niepodłączone do gry (zostają) i teksty osierocone (do usunięcia w osobnym temacie).
- U7: przebieg CI po pushu przez dział; agenci wpisują NIE WYKONANO; to nie jest powód DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Klucz jest „bez użycia” dopiero po sprawdzeniu grepem, nie dlatego, że parser go nie znalazł. Panel niepodłączony w main.ts, ale obecny w src/, używa swoich kluczy: to klasa (a).

## ALLOWLISTA
Nowe pliki src-tauri/frontend-v2/tools/i18n-unused-keys*.mjs (narzędzie i test), ewentualny eksport funkcji z tools/i18n-keys.mjs bez zmiany zachowania, raporty w runs/<ID>/. Bez zmian w locales/, src/, workflow, mapie bramek, istniejących testach i gra/.

## BRAMKI
node --test nowego testu i testów, które importują i18n-keys.mjs; test:i18n, typecheck, check (npm ci dozwolone); git diff --check; tools/i18n/check-new-code-en.mjs --mode error. Kod i komentarze po angielsku. Trailery z argumentów Workflow. Raporty jako .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU D5 — zamknięcie bez integracji kodu (24.12)

Wynik pomiaru: 5059 kluczy; 4649 użytych wprost, 406 składanych dynamicznie (niepewne), 3 tylko w testach, 1 bez użycia (`ttvw-zelazo`, należy do niepodłączonego panelu drzewa technologii, zostaje). Kluczy do usunięcia: 0.
Decyzja działu: narzędzie (546 linii wobec zakładanych ok. 150) nie idzie na wip, bo nie ma problemu, którego by pilnowało. Kod i raporty zostają na gałęzi -fc jako zapis pomiaru; ponowny pomiar po podłączeniu paneli (razem z poz. 66). Final Control rundy 2 nie było.
