STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-INTEG-NONBATTLE-991-ALLY3B-TSCFIX-Q1
GOAL: Niezależny werdykt dla kandydata integracji 2ef7e3f2b (merge ALLY3B ea93fe86d + TSCFIX bb13156cf na bazie 886a4736a).
ZMIANY/COMMIT: kandydat 2ef7e3f2b. `git merge-base --is-ancestor 886a4736a 2ef7e3f2b` = OK. `git diff --stat 886a4736a 2ef7e3f2b` = 14 plików (+240/-20): wyłącznie pliki ALLY3B (diplomacy-coalition.ts, diplomacy-coalition-params.json, diplomacy-coalition-test.cjs, wiki-rules-text-guard-test.cjs, wikiBundle.json, poradnik 12-dyplomacja.md, encyklopedia wypowiedzenie-wojny.md), TSCFIX (eventViewport.ts, 1 linia Array.from) i raporty runs/ kandydatów + raport Operatora; zgodne z allowlistą, brak zmian poza zakresem. `git diff --check` czysto. Przegląd diffu kodu: próg progZaufaniaKoalicji=10 przekazywany spójnie w isCoalitionCandidate/coalitionMemberBreaks/decideCoalition/planCoalitionTick; zmiana eventViewport tylko Array.from. Regeneracja wikiBundle (bundle-wiki-for-game.cjs) nie daje różnicy względem kandydata.
TESTY (własne, surowe, gra/, po npm ci --ignore-scripts, wszystkie rc 0):
- tsc --noEmit: EXIT 0
- logic 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21 (+ full-cost 40/0, multitype-walk 25/0, archer-slinger 51/0)
- combat: sanity OK; diplomacy 149/0; ai 297/0
- diplomacy-coalition 35 PASS/0 FAIL; shared-war-memory 674/0; diplo-shared-war-cap 24/0; alliance-war-call-saveload 7/0; hotseat-veil-load 12/0
- wiki-rules-text-guard 25 fraz PASS, 5 zakazanych nieobecnych, 0 FAIL; wiki-no-dev-keys-guard 3 wzorce bez trafień
Zarzuty Evaluatora: brak; obrona: brak. Nic do NAPRAW/ODDAJ.
NIE ZMIERZONO: vite build (Operator zgłosił rc 0, nie powtarzano; tsc czysty); testy Chromium/live; pełne partie.
Założenie: "alliance-saveload" = alliance-war-call-saveload-test, "shared-war-cap" = diplo-shared-war-cap-test (jak u Operatora). Poziom maksymalny: zmiana dotyczy poziomów Normalny/Trudny koalicji, które test koalicji obejmuje; innych ustawień nie mierzono.
BLOKADY: brak
RUNDY: 1/5 (FC)
NASTĘPNY KROK: integracja orkiestratora (FF 2ef7e3f2b do main) -> READY_FOR_DEPLOY; deploy tylko za zgodą właściciela
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: brak
