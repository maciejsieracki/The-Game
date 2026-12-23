# 00-dispatch — R-CLAUDE-D5-I18N-ODMIANA-PL-20261223

TEMAT: R-CLAUDE-D5-I18N-ODMIANA-PL-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 1d80974c802a58833656c36d11159462c781c32a
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odmiana-pl, gałąź claude-wip/d5-odmiana-pl

## WYZWALACZ
Decyzja właściciela 2026-12-23 (rejestr D5 poz. 25): poprawna polska odmiana liczebników, także gdy web jej nie ma. Recon na BAZIE: locales/pl/ui-values.ftl:12–32 (fpl-units, fpl-cities, fpl-queues) mają formy tylko dla 1, 2, 3, 4, a reszta to forma „jednostek”, więc 22 daje „22 jednostek” zamiast „22 jednostki”.

## NAJPIERW — stan PRZED
1. src-tauri/frontend-v2/src/ui/formatPlI18n.ts i warstwa Fluent: jaki typ ma $n (liczba czy napis), jaka lokalizacja trafia do reguł liczby mnogiej, jak formatowane jest $shown.
2. Wynik dla n = 0, 1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 102, 112, 122 oraz wartości ułamkowej i ujemnej, jeśli mogą wystąpić.
3. Wyszukaj w locales/pl wszystkie teksty z liczbą i odmienianym rzeczownikiem (selektory oraz teksty „{ $x } rzeczownik” bez selektora), z miejscem użycia. Tabela: klucz, dziś, poprawnie.

## GOAL
Teksty fpl-units, fpl-cities i fpl-queues mają poprawną polską odmianę dla każdej liczby, a pozostałe błędy odmiany są policzone i opisane.

## KRYTERIA KOŃCA (binarne)
- K1: trzy klucze PL używają kategorii one, few, many, other zgodnych z CLDR dla pl; wyniki dla liczb z punktu 2 poprawne i sprawdzone testem.
- K2: wynik dla liczb, które dotąd były poprawne, bez zmian bajtowych (test porównujący z postacią z BAZY dla n = 0…1000: lista różnic zawiera tylko liczby dotąd błędne).
- K3: wpisy pl:fpl-* usunięte z tools/i18n-parity.exceptions.json; bramka parity zielona bez nich. Wpisy en:fpl-* bez zmian, chyba że bramka wymaga inaczej.
- K4: harnessy i bramki porównujące z webem: różnica to świadome odstępstwo od weba z decyzji właściciela 2026-12-23. Wpisz je jawnie tam, gdzie bramka tego wymaga (powód i data), tylko dla tych kluczy.
- K5: inne błędy odmiany z punktu 3: jeśli jest ich najwyżej 15 i leżą wyłącznie w locales/pl, popraw je tą samą metodą; jeśli więcej albo wymagają zmian w src/, tylko lista w raporcie jako kandydat na osobną pozycję.
- K6: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Kategorie Fluent działają tylko dla liczby, nie napisu. Zakaz uznania odmiany za poprawną na podstawie samego pliku .ftl: wynik musi pochodzić z rzeczywistego wywołania formatera z formatPlI18n.ts. Pokaż mutację (few zamienione na many → czerwony test).

## ALLOWLISTA
locales/pl/ui-values.ftl (trzy klucze) i inne pliki locales/pl/** tylko w granicach K5, src-tauri/frontend-v2/src/ui/formatPlI18n.ts tylko jeśli $n nie jest liczbą, tools/i18n-parity.exceptions.json, nowy test w src-tauri/frontend-v2/src/ui/ lub tools/, listy świadomych różnic harnessów w granicach K4, raporty w runs/<ID>/.
Równolegle poz. 12 zmienia locales i tools/i18n-visible-text*, a poz. 28 frontend-v2.yml: nie dotykaj ich plików poza kluczami z tego dispatchu.

## BRAMKI
typecheck, check, test:i18n, harness:i18n, harness:newgame, node --test (src i tools), git diff --check. Niezależne bramki równolegle.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
