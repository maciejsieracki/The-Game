STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-INTEG-NONBATTLE-991-ALLY3B-TSCFIX-Q1
GOAL: Niezależna ocena kandydata 2ef7e3f2b (merge ALLY3B ea93fe86d + TSCFIX bb13156cf na bazie 886a4736a). Evaluator nie wydaje werdyktu końcowego.
ZMIANY/COMMIT: oceniany kandydat 2ef7e3f2b (worktree detached). Ten raport = jedyny dodany plik.
WERYFIKACJA ZAKRESU:
- git merge-base --is-ancestor: ea93fe86d i bb13156cf są przodkami 2ef7e3f2b (oba OK).
- git diff --name-only 886a4736a..2ef7e3f2b = 14 plików: 2 teksty docs (poradnik 12-dyplomacja.md, encyklopedia wypowiedzenie-wojny.md), wikiBundle.json, diplomacy-coalition.ts, diplomacy-coalition-params.json, eventViewport.ts, 2 testy (diplomacy-coalition-test.cjs, wiki-rules-text-guard-test.cjs) i 6 raportów runs/. Zero plików poza allowlistą (merge dwóch kandydatów + runs/<ID>/).
- git diff ea93fe86d..2ef7e3f2b w gra/ i docs/: wyłącznie eventViewport.ts (1 linia, Array.from) = czysty merge, brak ręcznych zmian.
- git diff --check 886a4736a 2ef7e3f2b: czysto.
- Logika gry: diplomacy-coalition.ts zmienia tylko warunek (b) (próg < progZaufaniaKoalicji=10 zamiast <= 0) z parametrem przekazywanym w isCoalitionCandidate/coalitionMemberBreaks/decideCoalition/planCoalitionTick; zgodne z Q128=B; brak zmian poza zakresem.
- Testy: diplomacy-coalition-test tylko rozszerzony (+ nowe asercje progu 5/9/10/15, sekwencja 5-9-10-9, parametr z params, wiring); stare asercje "Zaufanie>0 -> nie wchodzi" zastąpione zgodnie ze zmienioną regułą (nie osłabienie: granica 10 testowana z obu stron). wiki-rules-text-guard-test: dodane 2 WYMAGANE + 2 ZABRONIONE frazy, nic usunięte.
TESTY (własne uruchomienie w gra/ po npm ci --ignore-scripts, surowe wyjście):
- npx tsc --noEmit: EXIT 0
- logic-test LOGIC OK (213/213) rc0; tech-tree-test 20 pass/0 fail rc0; research-test ALL GREEN rc0
- unit-replace-test 21/21 rc0; -archer-slinger 51 OK/0 FAIL; -army-multi-select rc0 (część Chromium NIE ZMIERZONO, jak u Operatora); -full-cost 40/0; -multitype-walk 25/0; -promotion-table PASS (32 wpisy, 63 krawędzie)
- combat-test passed rc0; diplomacy-test 149/0; ai-test 297/0
- diplomacy-coalition-test 35 PASS / 0 FAIL; shared-war-memory-test 674/0; diplo-shared-war-cap-test 24/0; alliance-war-call-saveload-test 7/0 (odpowiednik "alliance-saveload"); hotseat-veil-load-test 12/0
- wiki-rules-text-guard-test 25 fraz PASS, 5 zakazanych nieobecnych, 0 FAIL; wiki-no-dev-keys-guard-test 3 wzorce bez trafień
- Regeneracja node tools/bundle-wiki-for-game.cjs: wikiBundle.json BYTE-IDENTYCZNY z kandydatem (cmp), plik przywrócony.
MUTACJA WŁASNA: w diplomacy-coalition.ts warunek progu zamieniony z powrotem na `c.zaufanieDoGracza <= 0` -> diplomacy-coalition-test 30 PASS / 5 FAIL (próg 5, 9, rozpad przy 5, sekwencja wahań, tick rozpad) = testy dowodowe wykrywają regresję. Mutacja cofnięta (git checkout), drzewo czyste.
NIE ZMIERZONO: vite build (Evaluator nie powtarzał; Operator podaje rc0 w 25 s, tsc EXIT 0 zgodny); testy Chromium/live; pełne partie. Maksymalny poziom ustawień: nie dotyczy (testy jednostkowe logiki, bez suwaków).
ZARZUTY: brak (lista pusta po realnym sprawdzeniu). Uwaga informacyjna (nie zarzut): raport Operatora podaje "13 plików +205/-20", faktycznie 14 plików +240/-20 wliczając sam raport Operatora; nie ma znaczenia dla treści.
BLOKADY: brak
RUNDY: 1/5 (Evaluator)
NASTĘPNY KROK: Obrona (HAIKU) -> Final Control
DEPLOY/PUSH: NIE WYKONANO
