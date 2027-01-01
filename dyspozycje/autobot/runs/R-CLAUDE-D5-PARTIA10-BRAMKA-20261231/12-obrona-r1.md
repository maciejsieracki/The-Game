STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PARTIA10-BRAMKA-20261231
GOAL: Naprawić lukę egzekwowania K2 (zduplikowane kroki CI z --pin-dir w bramkach frontend-v2) i odpowiedzieć na trzy zarzuty Evaluatora r1; K3: testy zielone, actionlint rc=0, mutacja czerwieni test.
ZMIANY/COMMIT: allowlista tools/** (zachowana). Zmienione: tools/bramki-przed-push.test.mjs (nowy strażnik „K2 pin”, 20 linii), tools/bramki-przed-push.map.json (opis bramki frontend-v2-harnesy-kb, jedna linia). Baza: 0e01c4b9c9. Merge f6f6ab21b był już w gałęzi (ba52f82f23) przed tą rundą. Commit: patrz pole commit w StructuredOutput (gałąź claude-wip/d5-p10, worktree wt-p10).

ODPOWIEDZI NA ZARZUTY EVALUATORA:
1. PRZYJMUJĘ — Zarzut trafny w mechanizmie: test K2 (tools/bramki-przed-push.test.mjs, test „K2: every cargo, node and actionlint check ...”) dopasowuje krok CI do wpisu rozbieznosci po samym tekście wzorca, więc usunięcie kroku z łańcucha bramki nie czerwieniło testu. Nie usuwam wpisów rozbieznosci: bez nich K2 jest czerwone (test K2 wymaga, by każdy krok CI był lokalną bramką z tym samym argv albo udokumentowaną różnicą). Dodany strażnik: test „K2 pin: every CI harness step with --pin-dir is a step of a local gate chain of its workflow” (tools/bramki-przed-push.test.mjs, linia 706) wymusza, że każdy wpis rozbieznosci z --pin-dir występuje w tekście poleceń lokalnych bramek tego workflow. Dowód mutacji (plik mapy przywrócony z kopii, cmp identyczny): (a) usunięcie `&& node tools/dom-harness/run-k05a-units.mjs --pin-dir "$pin_dir"` z bramki frontend-v2-harnesy-kb → „not ok 40 - K2 pin: every CI harness step ...”, pass 69 / fail 1; (b) usunięcie wpisu rozbieznosci run-k05a-units z frontend-v2.yml → „not ok 39 - K2: every cargo, node and actionlint check ...”, pass 69 / fail 1. Po przywróceniu: pass 70 / fail 0. Ta sama konwencja dla partii B (run-k08c-*, run-k01b, run-k02-styles, run-k05a-units) jest objęta strażnikiem, bo wszystkie wpisy z --pin-dir są sprawdzane; wpisy bez --pin-dir (run-k03, run-k08a-units, run-k09a-*, run-k09b-*) strażnik pomija, a K2 wciąż wymaga ich obecności w łańcuchu przez wzorzec. Wszystkie trzy zduplikowane wpisy zostają (usunięcie wymagałoby zmiany algorytmu dopasowania K2, czego ta runda nie robi).

2. PRZYJMUJĘ — Zarzut trafny jako uwaga, bez wymaganej poprawki. Potwierdzenie: .github/workflows/frontend-v2.yml linie 109–121 (komentarz i definicje READ_PROBE/WEB_PINS_PROBE), linia 136 i 246 (env kroków z NODE_OPTIONS), krok „K-series harnesses B” w linii 243 ustawia NODE_OPTIONS (`${{ env.READ_PROBE }} ${{ env.WEB_PINS_PROBE }}`). Lokalna bramka frontend-v2-harnesy-kb nie odtwarza sond. Dodałem tę informację do opisu bramki w tools/bramki-przed-push.map.json (opis frontend-v2-harnesy-kb: „Sondy NODE_OPTIONS kroku CI (READ_PROBE, WEB_PINS_PROBE ...) nie sa odtwarzane lokalnie: rc=0 tej bramki nie dowodzi zachowania pod sondami”). Opis frontend-v2-testy-node już wcześniej mówi, że sonda pinow jest poza bramką. Dla partii B nie zmieniono zachowania bramek.

3. PRZYJMUJĘ — Zarzut trafny: czasu kroku w CI nie da się zmierzyć w tej sesji (agenci nie uruchamiają CI ani rerunów). Pomiar lokalny całej bramki frontend-v2-harnesy-kb (wszystkie 11 harnessów z łańcucha, ta sama komenda co w mapie, katalog src-tauri/frontend-v2, rc=0, WYNIK: ZIELONE): real 27,6 s, user 9,0 s, sys 1,4 s (log: /tmp/claude-0/s/978716030049/scratchpad/kb-gate-r1.log). Limit kroku CI „K-series harnesses B” to timeout-minutes: 3 (frontend-v2.yml linia 243), czyli ok. 180 s; margines lokalny ok. 6,5x przy zachowanym składzie kroku. Różnica środowiska (runner hostowany, obciążenie) nie jest zmierzona, więc ryzyko przekroczenia limitu w CI pozostaje do weryfikacji po push przez właściciela/integrację (bez pushu z tego tematu).

WYNIKI BRAMEK (ta runda, worktree wt-p10):
- node --test tools/bramki-przed-push.test.mjs: 70/70 zielone (przed zmianą 69 + nowy test).
- node --test wszystkich tools/**/*.test.mjs (repo): 869/869 zielone, rc=0.
- node --test src-tauri/frontend-v2/tools/**/*.test.mjs (w tym check-dom-harness-ci.test.mjs): 339 testów, 334 pass, 0 fail (pozostałe to pominięte, bez błędów).
- actionlint -no-color: rc=0.
- Bramka frontend-v2-harnesy-kb (bash -c, katalog src-tauri/frontend-v2, pin 9b019a7d): rc=0, real 27,6 s, user 9,0 s.
- git diff --check: czysto. JSON mapy parsuje się.
- Cargo: nie uruchamiano (zmiana tylko w tools/ i JSON), katalog .target nie powstał, nic do usunięcia.
- Nie wykonano npm run build/dev w gra/, nie dotykano gra/, nie użyto git add -A.

BLOKADY: brak blokad technicznych. Ryzyko otwarte (pkt 3): czas kroku K-series harnesses B w CI nieobserwowany (do weryfikacji po push). Nie ma decyzji człowieka do podjęcia w tej rundzie.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator r2 na commit w claude-wip/d5-p10 (weryfikacja zarzutów 1–3 i mutacji); potem Final Control. Bez pushu, bez merge, bez PR.
DEPLOY/PUSH: NIE WYKONANO
