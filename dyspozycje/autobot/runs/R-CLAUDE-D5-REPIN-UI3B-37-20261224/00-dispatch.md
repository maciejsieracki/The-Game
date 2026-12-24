# 00-dispatch — R-CLAUDE-D5-REPIN-UI3B-37-20261224

TEMAT: R-CLAUDE-D5-REPIN-UI3B-37-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 372845a3b131f4e74d55e2bd1ce5ba11034c22d6
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-repin-ui3b, gałąź claude-wip/d5-repin-ui3b

## WYZWALACZ
Rejestr D5 poz. 54. Porównanie wyglądu portu z webem `repin-ui3b` (src-tauri/frontend-v2/tools/dom-harness/run-repin-ui3b.mjs) kończy się kodem 1 i 37 różnicami już na bazie (31 w grupie ng, 6 PIX). Każdy temat przepisuje „37 = baza”, więc nowa różnica łatwo się ukryje. W temacie R-RUSTPORT-REPIN-WEB-UI-3-B-Q1 (Chromium 141) było 0; dziś jest Chromium 159. BAZA = poz. 29 + 44 (te same pliki).

## NAJPIERW
Uruchom repin-ui3b na bazie (web = `git archive 9b019a7d8 gra/src gra/data`, jak w poprzednich raportach) i zapisz pełną listę 37 różnic: identyfikator, ekran, rozmiar okna, co się różni (tekst, wymiar, piksele i ile). Dla każdej ustal przyczynę: (1) zamierzone odstępstwo portu, (2) zmiana w porcie bez decyzji, (3) sposób rysowania Chromium niezależny od portu, (4) błąd harnessu. Dowód do (3): web porównany sam ze sobą albo ta sama różnica po obu stronach; „inna wersja Chromium” bez dowodu nie wystarcza.

## GOAL
repin-ui3b kończy się zielono na bazie, a każda pozostała różnica jest jawnie wpisana z przyczyną, więc nowa różnica od razu czerwieni wynik.

## KRYTERIA KOŃCA (binarne)
- K1: tabela 37 różnic z przyczyną i dowodem; suma się zgadza; przyczyna nieustalona napisana wprost i nie wpisywana na listę wyjątków.
- K2: przyczyna (2): lista dla działu z plikiem i linią, bez zmiany wyglądu w tym temacie, chyba że poprawka przywraca wygląd weba i nie zmienia świadomej decyzji.
- K3: przyczyna (1): wpis na istniejącym mechanizmie list odstępstw z numerem decyzji lub tematu; przyczyna (3): naprawa sposobu pomiaru (np. pełne przerysowanie przed zrzutem, jak w poz. 42), a nie szeroki próg pikseli.
- K4: wynik: różnic nieopisanych 0, kod 0, trzy przebiegi pod rząd z tym samym wynikiem; wpis nieaktualny czerwieni.
- K5: mutacja: zmiana jednego tekstu, jednego koloru i jednego wymiaru w porcie daje czerwony wynik.
- K6: repin-ui2c, ui3c, ui3d, harness:newgame, harness:i18n, node --test, npm run check, typecheck i typecheck:harness bez pogorszenia względem bazy; stan repin-ui2c na bazie zapisz liczbą (raporty podają różnie: 0 i 560 różnic; wyjaśnij, od czego to zależy).
- K7: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie osłabiaj porównania, żeby uzyskać zero. Każdy wpis na liście wyjątków opisuje dokładnie jedną różnicę, bez wzorców obejmujących całe ekrany. Podaj, które zrzuty obejrzano.

## ALLOWLISTA
src-tauri/frontend-v2/tools/** (harness, listy, testy), raporty w runs/<ID>/ (zrzuty tylko do scratchpadu). Zmiana w src/ wyłącznie wg K2. Bez Rust, workflow, locales i gra/.

## BRAMKI
K6 oraz tools/i18n/check-new-code-en.mjs --base <BAZA>, git diff --check. Zmienne: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright. Komentarze w nowym kodzie po angielsku. Linia Claude-Session w commicie jest dozwolona. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU — po Final Control rundy 2 (2026-12-24)
- Gałąź zawiera poz. 43 (ta sama zmiana pliku newGameFlow.ts). Konflikt był tylko w repin-ui3-manifest.json: zostały wpisy obu tematów (505 + 9 = 514), suma kontrolna i liczby w teście M4/M8 przeliczone. Bramki i repin-ui3b powtórzone przez dział po scaleniu.
- Uwaga o blokadzie „Automatyzacja budowy”: zamierzona i opisana graczowi w tekście start-notice; bez pytania do właściciela.
- Luka N1/N4 (harness nie klika „Utwórz grę”, więc nie porównuje parametrów startu) → do poz. 55 HARNESS-REPIN-CI.
