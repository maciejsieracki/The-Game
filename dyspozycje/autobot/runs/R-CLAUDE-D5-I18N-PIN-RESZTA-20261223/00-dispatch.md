# 00-dispatch — R-CLAUDE-D5-I18N-PIN-RESZTA-20261223

TEMAT: R-CLAUDE-D5-I18N-PIN-RESZTA-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: a472ae7f6a5ef749de3b142f783dc756e983dac4
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-pin-reszta, gałąź claude-wip/d5-pin-reszta

## WYZWALACZ
Rejestr D5 poz. 33, z raportu poz. 10 (runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/18-operator-r3.md, sekcja K1). Dziesięć plików portu z adaptacjami ma odpowiednik w webie, ale nie jest w żadnym manifeście, więc rozjazd z webem przejdzie niezauważony: src/ui/diplomacyAcceptanceBalance.ts, diplomacyTradeBasket.ts, entityCards/{improvementAdapter,technologyAdapter,unitAdapter}.ts, preBattle.ts, scienceHubHud.ts, sciencePicker.ts, techDiscoveryNotice.ts, techTreeView.ts (w src-tauri/frontend-v2). BAZA = wip + poz. 12 (zmieniała te same manifesty); integracja po poz. 12.

## NAJPIERW — stan PRZED
1. Dla każdego pliku: pin weba, którego kopią jest port (sprawdź historię i manifesty; piny w użyciu: edb8fb56, 86d510c6, 9b019a7d8; parytet docelowy 07d2fbd72), liczba różnych linii po odwróceniu nakładki, różnica wobec 07d2fbd72.
2. Sprawdź skryptem, czy poza tą dziesiątką są inne pliki src/** z odpowiednikiem w gra/src i bez wpisu w manifeście.
3. Uwagi FC poz. 10 (25-…/ostatni raport Final Control, N1–N4).

## GOAL
Każdy plik portu będący adaptacją pliku z weba ma bramkę: różnice wobec przypiętego weba są policzone i uzasadnione, a nowa różnica bez wpisu czerwieni npm run check.

## KRYTERIA KOŃCA (binarne)
- K1: 10 plików (i ewentualne z punktu 2) objęte istniejącym mechanizmem licznika z poz. 10 (tools/repin-r4-exclusions.json i jego weryfikator), z klasami i uzasadnieniem, suma = liczba.
- K2: mutacja w każdym z 10 plików (dopisana linia bez wpisu) → npm run check czerwony z nazwą pliku; co najmniej 3 z nich w teście automatycznym.
- K3: strażnik kompletności: plik src/** z odpowiednikiem w webie bez wpisu w żadnym manifeście czerwieni check; wyjątki jawne z powodem (np. main.ts to inny program). Czerwony na BAZIE.
- K4: jeśli rozbieżność wygląda na niezamierzoną różnicę zachowania wobec weba, a nie adaptację, NIE poprawiaj kodu: osobna lista z plik:linia web i port, jako kandydaci dla właściwego działu.
- K5: noty N1–N4 poz. 10: popraw opisy i rozpoznawanie linii importu (N3), z testem; bez zmiany liczb, chyba że pomiar wykaże błąd.
- K6: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Uzasadnienie klasy musi opisywać mechanizm (co i dlaczego różni się od weba). Etykiety „pozostałe”, „adaptacja” bez opisu są nieważne. Próba 20 linii na klasę powyżej 40 linii, sprawdzona ręcznie z kodem weba.

## ALLOWLISTA
src-tauri/frontend-v2/tools/repin-*.json, tools/verify-repin-*.mjs i ich testy, tools/port-web-diff.mjs, nowy strażnik kompletności z testem, package.json (tylko skrypt check), raporty w runs/<ID>/. Bez zmian w src/, locales/, gra/ i workflow.

## BRAMKI
Wszystkie kroki z .github/workflows/frontend-v2.yml po kolei (w tym typecheck:harness), check, git diff --check. Znany niestabilny wynik k2-epoka [PIX] (poz. 42) nie jest wadą tego tematu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
