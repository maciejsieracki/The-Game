STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian gry/testu w repo)
TEMAT: R-WEB-DIAG-BATTLE-MANUAL-MELEE-NO-HP-LOSS-RED-ON-B7-Q1
GOAL: ustalić, czy czerwień battle-manual-melee-browser-test.cjs to błąd gry czy artefakt testu.
ZMIANY/COMMIT: oceniany kandydat 711b3c95e (baza ebfb05805, potomek). `git diff --name-only ebfb05805..711b3c95e` = wyłącznie runs/R-WEB-DIAG-.../{10-operator-claude.md, pomiary/test-seed-combatrng.patch, pomiary/trace-*.json}. Zero zmian w gra/ (kod gry i testy identyczne z ebfb05805), allowlista OK, nic osłabionego. Ten raport + pomiary/eval-claude-summary.txt.

TESTY (własne, kopie poza repo /home/user/vb-eval-*, usunięte; gra/ z 711b3c95e; node_modules z kopii; Chrome /usr/bin/google-chrome, 1 Chromium naraz):
- tsc --noEmit (5.9.3): 1 błąd, src/ui/eventViewport.ts(38,24) TS2488 (NodeListOf bez iteratora). PRZEDISTNIEJĄCY: plik i tsconfig bez commitów w 886a4736a..ebfb05805, kandydat nie zmienia gra/. Bramka referencyjna „0 błędów” w tej kopii node_modules NIE jest spełniona (wada bazy, nie kandydata).
- 5+1 bramek: logic 213/213, tech-tree 20/0, research 33/33, unit-replace 21/21, combat 6/6, unit-power 6/0 — wszystkie rc=0.
- Test tematu, kod repo bez zmian (niezaseedowany), 8 przebiegów: 8/8 rc=0. Metryki attackInfantryHpLossEvents / chargeInfantryHpLossEvents: 2/2, 1/1, 3/1, 1/1, 1/3, 2/2, 2/2, 2/1 (strike 3/3, a w 2 przebiegach charge 2) — nieustalony rozrzut potwierdzony, czerwieni nie odtworzono.
- Z patchem seedującym combatRng (kopia): 8/8 rc=0, metryki identyczne w każdym przebiegu (attack 3 ciosy/1 zdarzenie HP; charge 3/2) — determinizm potwierdzony.
- Własna mutacja (kopia, patch + battleScene.ts:9824 `_combatRng()*100` -> `1000`, wymuszone chybienie): rc=1, „Expected real production infantry HP loss…”, oba HpLossEvents=0, hpBefore=hpAfter=22 — test z poprawką nadal wykrywa brak obrażeń, więc patch go nie osłabia.
- Weryfikacja mechanizmu w kodzie: battleScene.ts:2398 `private _combatRng = Math.random` (pole inicjalizowane przy konstrukcji), :2856 nadpisanie z opts.combatRng, :9824 rzut używa this._combatRng; entry.js nie podaje combatRng, test podmienia Math.random dopiero po konstrukcji, więc LCG nie dociera do rzutów trafienia. Teza (b) ARTEFAKT TESTU jest poprawna.

ZARZUTY:
1. (raport 10-operator, linie 13-14, 28) Zawyżone/niepotwierdzone częstości czerwieni: Operator podaje niezaseedowany test jako czerwony 2/6 na bazie i 6/15 na kandydacie („33-40%”); część logów zaginęła, a „4 z 6 rc=1” i „3 z 6 rc=1” to liczby z pamięci. Moje 8 przebiegów dało 0/8 czerwieni. Wniosek jakościowy (flaky) trzyma się, ale liczba „33-40%” i „czerwony→zielony” nie są poparte zachowanymi logami; w pomiary/ są tylko 4 pliki trace.
2. (K1/K2) Nie rozstrzygnięto, dlaczego czerwień zgłoszona w sweepie B7 (rc=1 na ebfb05805 vs rc=0 na 886a4736a) wystąpiła; bisect pominięty uzasadnieniem „baza też czerwona”, ale opartym na wspomnianych niezachowanych logach. Z moich danych: czerwień jest zdarzeniem losowym, więc brak regresji jest wiarygodny, lecz nie udokumentowany surowym logiem.
3. (K3/K4) Nie wyliczono prawdopodobieństwa: hitPct dla Wojownika vs Wojownik i P(0 trafień w 3 ciosach) nie podane, „zgodne z regułami” bez liczby. Nie zmierzono w grze (bitwa ręczna w Chromium) czy gracz widzi chybienia i jak jawnie; test w ogóle ustawia _manualMode=false, więc nie dotyka trybu ręcznego z tytułu tematu (nazwa testu myląca) — Operator tego nie odnotował. Oznaczone jako NIE ZMIERZONO, uczciwie, ale K4 pozostaje nierozstrzygnięty.
4. (drobne) Sekcja ZMIANY/COMMIT mówi o pliku „test-seed-combatrng.patch” jako kandydacie testu, ale patch w pomiary/ wskazuje ścieżkę a/gra/... (do stosowania z korzenia repo, -p1; u mnie zastosowany z fuzz 2). Zgodny w treści, nieistotny.
Brak zarzutu o zmianę logiki gry, osłabione testy, naruszenie allowlisty/podpisu.

UWAGI-DLA-ORKIESTRATORA: (a) wniosek (b) potwierdzony: poprawka to jedna linia `combatRng: () => Math.random()` w gra/tools/battle-manual-melee-browser-entry.js (rozważyć też asercję/komentarz, że test jest AUTO, nie ręczny). (b) przedistniejący błąd tsc eventViewport.ts:38 (brak lib DOM.Iterable) — kandydat osobnego drobnego tematu.

BLOKADY: brak.
RUNDY: ocena Evaluatora do rundy 1/5
NASTĘPNY KROK: Obrona/FC; ewentualnie runda 2 z poprawką testu (zmiana w gra/tools) za zgodą orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
