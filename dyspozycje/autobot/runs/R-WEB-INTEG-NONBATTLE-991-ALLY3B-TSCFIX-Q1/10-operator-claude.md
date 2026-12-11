STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-INTEG-NONBATTLE-991-ALLY3B-TSCFIX-Q1
GOAL: Scalić kandydatów ALLY3B (ea93fe86d) i TSCFIX (bb13156cf) na bazę origin/main 886a4736a i zweryfikować bramki bez nowych zmian logiki.
ZMIANY/COMMIT: branch autobot-wip/INTEG991-r1 z 886a4736a; merge ea93fe86d (c0641084d) i merge bb13156cf (142d4d939). Konfliktów 0 (w tym wikiBundle.json bez konfliktu, nie regenerowano). Dodane przez merge: kod gra/src/game/diplomacy-coalition.ts, gra/src/ui/eventViewport.ts, gra/data/diplomacy-coalition-params.json, gra/tools/diplomacy-coalition-test.cjs, gra/tools/wiki-rules-text-guard-test.cjs, gra/src/data/wikiBundle.json, docs/PORADNIK-GRACZA/12-dyplomacja.md, docs/encyklopedia/pojecia/wypowiedzenie-wojny.md, raporty runs/ kandydatów. Razem 13 plików, +205 / -20 względem 886a4736a.
K2: git merge-base --is-ancestor ea93fe86d HEAD = OK; bb13156cf HEAD = OK. git diff --check 886a4736a..HEAD = czysto.
TESTY (surowe wyniki, uruchomione w gra/ worktree po npm ci --ignore-scripts):
- npx tsc --noEmit: EXIT 0
- logic-test: LOGIC OK (213/213), rc 0
- tech-tree-test: 20 pass, 0 fail, rc 0
- research-test: ALL GREEN, rc 0
- unit-replace-test: WSZYSTKIE TESTY ZIELONE (21/21), rc 0
- unit-replace-archer-slinger-test: 51 OK, 0 FAIL, rc 0
- unit-replace-army-multi-select-test: rc 0 (część Chromium/live NIE_ZMIERZONO: brak playwright/jsdom w piaskownicy)
- unit-replace-full-cost-test: 40 passed, 0 failed, rc 0
- unit-replace-multitype-walk-test: 25 OK, 0 FAIL, rc 0
- unit-replace-promotion-table-test: PASS 32 wpisów, 63 krawędzi, brak cykli, rc 0
- combat-test: All sanity checks passed, rc 0
- diplomacy-test: 149 passed, 0 failed, rc 0
- ai-test: 297 passed, 0 failed, rc 0
- diplomacy-coalition-test: Wynik 35 PASS / 0 FAIL, rc 0
- shared-war-memory-test: 674 PASS / 0 FAIL, rc 0
- diplo-shared-war-cap-test: 24 pass / 0 fail, rc 0
- alliance-war-call-saveload-test: 7 pass / 0 fail, rc 0 (odpowiednik "alliance-saveload" z dispatchu; brak pliku o nazwie alliance-saveload)
- hotseat-veil-load-test: 12 PASS / 0 FAIL, rc 0
- wiki-rules-text-guard-test: 25 fraz PASS, 5 zakazanych nieobecnych PASS, 0 FAIL, rc 0
- wiki-no-dev-keys-guard-test: 3 wzorce bez trafień, rc 0
- Uwaga: "shared-war-cap" z dispatchu zmapowano na diplo-shared-war-cap-test.cjs (jedyny pasujący plik).
K4: npx vite build --outDir /home/user/build-out-991 --emptyOutDir: rc 0, "built in 25.07s", index.html 17 886,42 kB (gzip 8 992,02 kB). Wyjście poza repo i poza /tmp. Log: /tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/gates991/vite.log. Uwaga proxy: jedno połączenie do android.clients.google.com zablokowane (403), bez wpływu na build.
BLOKADY: brak.
NIE ZMIERZONO: testy Chromium/live (w tym panel wymiany armii, realne renderowanie próg koalicji w przeglądarce); nie uruchamiano gier pełnych ani pomiaru na żywo; pliki wikiBundle.json nie regenerowano (brak konfliktu).
RUNDY: 1/5 (ostatni werdykt: brak; to pierwsza runda Operatora)
NASTĘPNY KROK: Evaluator (SONNET) weryfikuje branch autobot-wip/INTEG991-r1 @ czubek commita raportu; następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: brak znalezisk poza zakresem.
