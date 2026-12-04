# R-WEB-ENDTURN-EXEC-TEST-PREEXISTING-FAILS-DIAG-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS (diagnoza testu; zero zmian w gra/src, gra/data, istniejących testach i progach)
TEMAT: R-WEB-ENDTURN-EXEC-TEST-PREEXISTING-FAILS-DIAG-Q1
GOAL: niezależny werdykt dla kandydatu 0eb0aa1b0 (baza 62455802a): tabela 7/7 A/B/C, bisect, brak zmian gry.
ZMIANY-COMMIT: kandydat 0eb0aa1b0d91c25166aeef2bbdc92282e01db689 (potomek bazy 62455802a — `git merge-base --is-ancestor` = tak). `git diff --name-only` baza..kandydat = 8 plików, wszystkie w allowliście: runs/<ID>/{10,30}*.md, data/live-8turns-seed4242.{txt,json}, gra/tools/endturn-exec-diag-{fixture-patched,harness,live,live2}.cjs. Zero zmian w gra/src, gra/data, istniejących *-test.cjs, WERSJE.md, gra-robocza/, rust-port/.
TESTY (własne uruchomienia na kandydacie, gra/, npm ci --ignore-scripts):
- tsc --noEmit (node ./node_modules/typescript/bin/tsc): 0 błędów.
- logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6/0 (5 bramek referencyjnych + unit-power zgodne z §6).
- endturn-battle-deadlock-exec-test.cjs (oryginał): 47 pass, 7 fail — dokładnie B2, D2 x2, D3 x2, G5, F-M4 (odtworzone).
- endturn-exec-diag-fixture-patched.cjs: 54 pass, 0 fail; diff względem oryginału = tylko nagłówek + 3 deklaracje (`_nnsHumanForecast`, `empireFoodStates`, `ME`).
- `git diff --stat 22b62f79a 9eaf5e958 -- gra/tools/endturn-battle-deadlock-exec-test.cjs` = pusty (test identyczny, różnica wyniku wynika z kodu gry; obrona 22b62f79a 49/0 vs 9eaf5e958 42/7 — przyjęte z raportu, bisect nie powtórzony przeze mnie).
- Harness w commicie = blob 992dfa554 = blob z gałęzi dispatchów (hash zgodny).
- Live (data/live-8turns-seed4242.txt, nie powtarzany przeze mnie): 8/8 tur advanced=ok, 0 błędów; kolejka bitew NIE ZMIERZONO.
- Maksimum ustawień: temat dotyczy testu sandboxu i klików końca tury, brak suwaków/poziomów do ustawienia; nie dotyczy.

OCENA ZARZUTÓW (bez etykiet ról):
1. Brak live dla kolejki bitew — ODDAL (uwaga). Wymaga haka w gra/src (poza zakresem); werdykt B jest dowiedziony przyczynowo na fixturze (ReferenceError przed endActiveHumanTurn; 3 deklaracje dają 54/0 i mutacje F-M1..M8 nadal wykrywane). Raport zachowuje uczciwe NIE ZMIERZONO. Wniosek „zachowanie gry zamierzone dla B2/D/G" opiera się na kodzie i fixturze, nie na pomiarze live.
2. Pominięty harness — przyjęte i naprawione (blob zgodny, użyty).
3. Overlay vsc-overlay.win — NIE ZBADANO, nie odtworzone w 8 turach; nie wpływa na werdykt B. Uwaga dla orkiestratora.
4. Bisect tylko para — oddalony: test identyczny w obu commitach, rodzic zielony 49/0.
5. Poprawka fixtury niewdrożona — zgodne z zakazem dispatchu; osobny temat.
Żaden zarzut nie wymaga NAPRAW.

TABELA 7/7: wszystkie B (artefakt fixtury), commit graniczny 9eaf5e958 (R-WEB-STARVATION-IMPL-Q44A), poprawka = 3 deklaracje w prelude fabryki testu; brak A.
BLOKADY: brak.
RUNDY: 2/5 (FC po 1 rundzie Operatora + obronie).
UWAGI-DLA-ORKIESTRATORA: (a) osobny temat testowy wdrożenia 3 deklaracji do oryginału (priorytet niski, wg pkt 10: dług testowy); (b) rozważyć asercję kontrolną deklaracji identyfikatorów fixtury; (c) overlay „win" po t2 w pierwszym skrypcie live — NIE ZBADANO, kandydat pomiaru (powiązanie z AIEMPTYCITY Q57=C niedowiedzione); (d) kolejka bitew live wymaga haka testowego — decyzja inżynierska orkiestratora.
NASTĘPNY KROK: integracja orkiestratora (dokumentacja + narzędzia diag, bez deployu), potem temat wdrożenia poprawki fixtury.
DEPLOY/PUSH: NIE WYKONANO
