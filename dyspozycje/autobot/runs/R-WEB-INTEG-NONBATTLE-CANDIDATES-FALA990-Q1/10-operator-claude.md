STATUS: INTEGRATION_PENDING
DOMAIN: PROCESS/GAME
TEMAT: R-WEB-INTEG-NONBATTLE-CANDIDATES-FALA990-Q1
GOAL: kandydat FALI 990 = merge A (26724737a) + B (b50d617d9) + C (ca94c35bf) na f9d97307d (origin/main), 0 ręcznych hunków logiki, regeneracja wikiBundle.json narzędziem.
ZMIANY/COMMIT: HEAD = 8cf440948 (detached, worktree wf_e7c05513-224-1). Historia:
  - f2e09bd50 Merge 26724737a (kandydat A, NIEBITEWNY ŁAŃCUCH) — bez konfliktów
  - 3ee3b89ec Merge b50d617d9 (kandydat B, HSVEIL) — bez konfliktów
  - 8cf440948 Merge ca94c35bf (kandydat C, ALLY2/ALLY3) — konflikt TYLKO w gra/src/data/wikiBundle.json; rozwiązany przez `git checkout --theirs` + regeneracja `node gra/tools/bundle-wiki-for-game.cjs` (0 znaczników konfliktu; generator: 22 rozdz. + 186 haseł). Uwaga: plik leży w gra/src/data/, nie gra/src/ui/ jak w dispatchu.
  - Ancestry: `git merge-base --is-ancestor` potwierdza 26724737a, b50d617d9, ca94c35bf w HEAD.
  - `git diff --stat f9d97307d HEAD`: 68 plików, +3301/−48 (sumy kandydatów; main.ts +211/−13 — poza konfliktem wiki żaden plik nie został nadpisany wersją bazy, auto-merge bez konfliktów).
  - Brak ręcznych zmian logiki. Raport i ten plik to jedyne nowe pliki tematu.

TESTY (zintegrowane drzewo 8cf440948, gra/, po `npm ci --ignore-scripts`):
  - tsc --noEmit: tylko znany błąd src/ui/eventViewport.ts(38,24) TS2488 (rc=2) — zgodnie z dispatchem.
  - PASS (rc=0): logic-test 213/213; tech-tree-test 20/0; research-test ALL GREEN; unit-replace-test 21/21; combat-test OK; diplomacy-test 149/0; ai-test 297/0; diplo-shared-war-cap-test 24/0; diplo-shared-war-limit-exempt-test 26/0; diplomacy-war-limit-unit-test 57/0; alliance-war-call-saveload-test 7/0; shared-war-memory-test 674/0; diplomacy-coalition-test 28/0; hotseat-veil-load-test 9/0; hotseat-handoff-veil-production-test 17/0; wiki-rules-text-guard-test 23 fraz/0; wiki-no-dev-keys-guard-test 0 trafień.
  - Tematy A (PASS): resource-zero-mark-test 19/0; salt-horse-iron-quantity-display-test 17/0; trade-iron-ore-separate-key-test 18/0; terrain-names-display-guard-test 14/0; improvement-card-terrain-label-test 53/0; diplomacy-goods-kat-test 18/0.
  - Dodatkowe PASS: ai-ai-coalition-test ZIELONE; ai-ai-alliance-limit-test; ai-ai-alliance-surcharge-test; ai-ai-alliance-tick-test; alliance-full-auto-join-test 16/0; alliance-war-obligation-test 14/0; diplomacy-war-gates-test 22/0; diplomacy-war-level-test OK; diplomacy-shared-enemy-relief-test; diplomacy-zero-trust-unit-test 44/0; diplomacy-treaties-test 17/0; hotseat-etap7-saveload-test 59/0; hotseat-save-midround-seats-test 26/0; hotseat-peace-protection-test 4/0; diplomacy-currency-trade-test 5/0; trade-routes-test 96/0.
  - CZERWONE, NOWA REGRESJA: diplo-shared-war-engine-test 35 pass / 1 fail — FAIL „W6e premia przez grantSharedWarTrust”. Baza f9d97307d: 36 pass / 0 fail (zmierzone na snapshocie bazy). PRZYCZYNA (zmierzona): asercja statyczna sprawdza wystąpienie `grantSharedWarTrust(` w oknie 1500 znaków od `function runAiAiSharedWarProposals(`; po integracji wywołanie jest na offsecie 1562 (komentarze ALLY1A r4/r5 i HSVEIL/SHARED-WAR-MEMORY wydłużyły preambułę funkcji). Wywołanie istnieje (main.ts ~l.14830) i logika nie jest zmieniona — to kruchość testu tekstowego, nie błąd gry. Naprawa wymaga zmiany testu (okno lub wzorzec) — poza allowlistą tego tematu; decyzja orkiestratora.
  - Build testowy: `node ./node_modules/vite/bin/vite.js build --outDir /home/user/vb-integ-out` rc=0 (42,5 s, index.html 17,89 MB). Wynik skasowany wraz z logiem poza repo.
  - horse-resource-terrain-test (długi, >590 s w foreground — uruchomiony nohup w tle): rc=1 na bazie I na zintegrowanym drzewie, IDENTYCZNY zbiór 63 FAIL (B3/B4/B5 na kontynenty:11/:123/:2026…, golden przestarzały; różnice „przed/po” identyczne skrótami). Brak regresji z integracji.
  - Pozostałe bramki z dispatchu (hotseat-veil, diplo-coalition) — zielone; pełny zestaw mapowy/generatora nie był wymagany dispatchem.

BLOKADY:
  1. Jedna nowa czerwona bramka (diplo-shared-war-engine-test W6e) — kruchość testu tekstowego po integracji; wymaga decyzji orkiestratora (poszerzenie okna testu lub inny wzorzec). Bez tego nie ma READY_FOR_DEPLOY.
  2. Brak zgody na deploy/push (zakaz w dispatchu). Nic nie wypchnięto.
  3. Horse-resource-terrain-test: 63 FAIL przedistniejące na bazie (nie regresja z integracji); do osobnego tematu (golden).

BAZA vs ZINTEGROWANY (tabela):
  | Kandydat | Merge | Konflikty | Bramki baza f9d97307d | Bramki zintegrowany 8cf440948 |
  |---|---|---|---|---|
  | A (26724737a, NIEBITEWNY) | f2e09bd50 --no-ff | 0 | zielone (zał.: wiki/terrain/salt/ruda) | zielone; wiki-guard i terrain-guard PASS |
  | B (b50d617d9, HSVEIL) | 3ee3b89ec --no-ff | 0 | zielone | hotseat-veil-load 9/0, handoff-veil 17/0, etap7 59/0 |
  | C (ca94c35bf, ALLY3) | 8cf440948 --no-ff | 1 (wikiBundle.json, regen.) | diplo-shared-war-engine 36/0 | diplo-shared-war-engine 35/1 (W6e, przyczyna wyżej) |

NASTĘPNY KROK: orkiestrator decyduje o naprawie testu W6e (test-only, osobny temat lub poprawka w tym samym runie za zgodą), potem ponowna bramka diplo-shared-war-engine-test na 8cf440948 i ewentualna FALA 990 po zgodzie właściciela. Gałąź autobot-wip/INTEG990-r1 wskazuje 8cf440948 (lokalnie, bez push).
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: (a) plik wikiBundle.json jest w gra/src/data/ (dispatch podawał gra/src/ui/); (b) rozbieżność dokumentu: brak `git add -A` — commitowano tylko ścieżki; (c) horse-resource-terrain-test wymaga >10 min (generacja map) — do uruchomienia w tle przy kolejnych rundach.
