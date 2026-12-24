# 00-dispatch — R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223

TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 31f714caa60edc9f2f87f9176c55519b09a726bf
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odswiezanie, gałąź claude-wip/d5-odswiezanie

## WYZWALACZ
Rejestr D5 poz. 23. Po przełączeniu na EN część widoków zostaje po polsku do następnego odświeżenia. Lista: src-tauri/frontend-v2/tools/dom-harness/i18n-panels.exceptions.json, 86 wpisów „stale” w 18 scenach (diplomacy-placeholder 17, city-list 15, new-game-flow 8, hud-bottom-bar 7, army-list-autoexplore 7 i dalsze). BAZA = wip + poz. 33; integracja po niej.

## NAJPIERW — stan PRZED
Tabela 18 scen: widok, plik, czy i gdzie src/main.ts (lub to, co main.ts importuje) naprawdę go tworzy (plik:linia), jaką funkcją jest rysowany ponownie, czy plik jest kopią weba objętą pinem. Podział: (M) widok montowany w aplikacji, (N) widok jeszcze nigdzie nie montowany, (R) kontrakt wymaga ponownego renderu przez wywołującego i wywołujący to robi.

## GOAL
Po zmianie języka każdy widoczny w aplikacji widok natychmiast pokazuje teksty w nowym języku, bez utraty stanu, a lista wyjątków zawiera tylko widoki, których aplikacja nie montuje.

## KRYTERIA KOŃCA (binarne)
- K1: wszystkie sceny z grupy M odświeżają się po setLanguage w obie strony (pl→en→pl); ich wpisy „stale” usunięte, appWiring niepusty i zgodny z tabelą WIRING.
- K2: sceny N i R zostają na liście z prawdziwym, konkretnym powodem („nie jest montowany w src/main.ts”, plik:linia kontraktu). Test pilnuje: gdy main.ts zacznie montować widok z grupy N, harness czerwieni (żeby wyjątek nie przeżył wpięcia).
- K3: odświeżenie nie gubi stanu: zaznaczenie, zakładka, pozycja przewinięcia, wpisany tekst, otwarte rozwinięcia w kreatorze nowej gry i listach. Test dla każdego widoku z M, który ma stan.
- K4: odświeżenie nie wysyła komend do silnika i nie dubluje nasłuchów (test: 10 przełączeń → jeden zestaw nasłuchów, zero wywołań invoke poza zapisem ustawienia języka).
- K5: mutacja: usunięcie wpięcia jednego widoku w main.ts → harness czerwony z nazwą sceny.
- K6: piny weba bez zmian: wpięcie robione w src/main.ts lub w osobnym module portu, nie w plikach będących kopią weba. Gdy bez zmiany kopii się nie da, użyj istniejącego mechanizmu różnic i uzasadnij; bez repinów.
- K7: dowód wizualny (granica 6a): prawdziwy Chromium, co najmniej 3 widoki z M, zrzut przed i po przełączeniu języka bez innej akcji; obejrzane i opisane. PNG poza repo.
- K8: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO (to nie jest powód DECISION_REQUIRED).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie usuwaj wpisu „stale” przez zmianę sceny testowej tak, by sama wołała render: scena ma używać tej samej ścieżki odświeżania co aplikacja. Liczbę usuniętych i pozostawionych wpisów podaj z rozbiciem na sceny; suma = 86.

## ALLOWLISTA
src-tauri/frontend-v2/src/main.ts, nowy moduł odświeżania w src/ z testem, src/ui/** tylko w zakresie K6; tools/dom-harness/i18n-panels* i mutate-i18n-panels.mjs, tools/i18n-*.json i repin-r4-exclusions.json (tylko wpisy wynikłe ze zmian, z uzasadnieniem), testy, raporty w runs/<ID>/. Bez zmian w locales/ (równolegle poz. 40), gra/, Rust i workflow.

## BRAMKI
Wszystkie kroki z .github/workflows/frontend-v2.yml po kolei (w tym typecheck:harness, harness:i18n:mutate, harness:newgame), check, node --test wszystkich *.test.mjs, git diff --check. Trailer commitu wyłącznie „Co-Authored-By: Claude <noreply@anthropic.com>”. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU D5 (2026-12-23) — rozstrzygnięcia techniczne, R-PROC §10
Rozstrzyga dział D5 (sprawy techniczne, nie produktowe); orkiestrator dostaje informację w meldunku.
- D1, decyzja z 2026-12-23 20:41 UTC (przed rundą 2, przekazana w operatorBrief): WARIANT B. Kreator nowej gry zostaje w klasie R, bez repinu i bez zmiany newGameFlow.ts. Blokada ekranu startowego (inert) przy otwartym kreatorze to usunięcie błędu dostępu klawiaturą do zakrytego przełącznika, a nie zmiana produktowa: dla myszy przełącznik i tak był zasłonięty.
- D2 (zakres): dwa pliki dowodu Chromium (run-i18n-wizard.mjs, i18n-wizard-entry.ts) zostają usunięte z gałęzi, jak w 2ba8c0597. Dowód jest w historii 0222a4928 i w raportach; stałą ochroną są testy main.viewRefresh i mutacje M23, M24.
- D3 (rejestr): poz. 23 w ZADANIA-DZIALOW.md aktualizuje dział, poza gałęzią tematu: 79 wpisów w 17 scenach (N 71, R 8), 7 usuniętych. Nie jest zarzutem wobec gałęzi.
- D4: linie Co-Authored-By z nazwą modelu w istniejących commitach nie są zarzutem; historii nie przepisujemy, nowe commity bez nazwy modelu.
- D5 (K4): pomiar pośredni (stała liczba zmian DOM + mutacja M26) przyjęty. K7: przyjęte zrzuty fc-k7/vis. K8 robi dział po pushu.
- D6: flow niezerowane po błędzie w main.ts (sprzed tematu) idzie do osobnej pozycji 48.
