# R-WEB-INTEG-CANDIDATE-TEXTS-AI-EMPTYCITY-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-CANDIDATE-TEXTS-AI-EMPTYCITY-Q1
GOAL: kandydat integracyjny z TXTFIX2 r1 (798ada5d1) i AIEMPTYCITY r2 (d451fbcf9) na bazie dc4149b70, bez konfliktów, bramki zielone, diff = suma kandydatów, bundle zgodny. Ocena niezależna kandydata 51116a7582b791bdddc0f7bfcfcb43b59396d163 (merge 7305d545f + raport Operatora). Bez werdyktu końcowego (to rola Final Control).

## ZMIANY/COMMIT
Ocena tylko do odczytu; jedyna zmiana to ten raport. Kod kandydata nie był zmieniany (mutacje wykonywane na kopii i przywracane, `git status` czysty po nich).

## Weryfikacja struktury (odtworzona samodzielnie)
- `origin/main` = dc4149b7037d5f6e1d639f82aeb4b228c5def46c; `merge-base --is-ancestor dc4149b70` dla 798ada5d1 i d451fbcf9: OK obie.
- Rodzice: 2940ae40d (rodzice dc4149b70 + 798ada5d1), 7305d545f (rodzice 2940ae40d + d451fbcf9), 51116a758 (rodzic 7305d545f; tylko raport Operatora).
- Przecięcie zbiorów plików kandydatów: puste (`comm -12`). Zbiór plików merge'a = suma obu list (SETEQ).
- Diff stat: 798ada5d1 = 14 plików +608/−6; d451fbcf9 = 14 plików +664/−0; 7305d545f = 28 plików +1272/−6 (zgodne z sumą).
- Świeży `git merge-tree --write-tree 798ada5d1 d451fbcf9` = drzewo 3540c8fef2eb..., identyczne z drzewem 7305d545f (merge bez ręcznych zmian, bez konfliktów).
- `git diff --check dc4149b70 51116a758`: czysto.
- Różnica 7305d545f..51116a758: tylko `runs/R-WEB-INTEG-CANDIDATE-TEXTS-AI-EMPTYCITY-Q1/10-operator-claude.md`.
- Allowlista: pliki spoza `runs/<ten temat>/` pochodzą wyłącznie z dwóch merge'owanych gałęzi (gra/src/game/ai.ts, gra/src/ui/newGameFlow.ts, gra/src/data/wikiBundle.json, docs/PORADNIK-GRACZA/{03,10,12,17}, docs/encyklopedia/pojecia/zaufanie.md, 2 testy w gra/tools, raporty runs/ tematów kandydatów). Brak plików spoza sumy kandydatów; brak WERSJE.md, gra-robocza/, rust-port/.
- Zmiany logiki gry: tylko `ai.ts` +45 (funkcja `findAdjacentEmptyEnemyCityForCampaign` i jedna gałąź w `appendAiGeneralCampaignOrders`, zamierzona decyzja Q57=C) oraz jeden string UI (`newGameFlow.ts` hint trudności miast-państw). Poza tym brak zmian logiki. Brak osłabionych testów: w `gra/tools` tylko 2 pliki dodane (273 wstawienia, 0 usunięć).

## TESTY (własny przebieg na detached 51116a758, `npm ci --ignore-scripts` w gra/ EXIT 0; surowe wyjścia)
- tsc --noEmit: TSC_EXIT=0
- logic-test: LOGIC OK (213/213)
- tech-tree-test: 20 pass, 0 fail
- research-test: PASSED 33 / FAILED 0
- unit-replace-test: 21/21 zielone
- combat-test: 6/6 pass
- unit-power-test: 6 pass, 0 fail
- ai-test: 297 passed, 0 failed
- diplomacy-zero-trust-unit-test: PASS=44 FAIL=0
- diplo-war-declare-zero-trust-test: 45 OK, 0 FAIL
- ai-gathering-empty-city-capture-test: 14 passed, 0 failed
- ai-general-war-campaign-test: 52 passed, 0 failed
- civpedia-glod-karencja-tekst-guard-test: 8 PASS, 0 FAIL
- civpedia-okno-laski-zapis-tekst-guard-test: 10 PASS, 0 FAIL
- polish-language-audit-q1-guard-test: 7623 ok, 0 fail (UI runda 2: 5456 ok, 0 fail)
- diplo-trust-war-n6-cleanup-test: 17 pass / 0 fail
- wiki-rules-text-guard-test: 18 fraz PASS, 2 zakazane nieobecne PASS, 0 FAIL
- save-block-pre-capital-test: PASS=26 FAIL=0; battle-save-disabled-test: 8 PASS / 0 FAIL; population-growth-pace-save-migration-test: 10 passed, 0 failed; save-block-ai-attack-window-test: REAL_FAIL=0 MUTANT_FAIL=0
- bundle-wiki-for-game.cjs: 22 rozdz. + 185 haseł; `cmp` z wersją w commicie: IDENTICAL

## Własne mutacje testów dowodowych (na kopii ai.ts, przywrócona)
Test `ai-gathering-empty-city-capture-test.cjs` na mutantach funkcji AIEMPTYCITY:
- usunięty warunek wojny (`aiCanEngageOwner`): wykryty (exit 1)
- usunięty `!claimedCityIds.has`: wykryty
- usunięty warunek widoczności: wykryty
- usunięte `targetCityId` w rozkazie: wykryty
- usunięte `continue` po rozkazie przejęcia: wykryty
- usunięte `claimedEmptyCityIds.add`: wykryty
- usunięty `isWithinCityAttackRange`: PRZEŻYŁ (14/0) — warunek jest redundantny, bo `canAiEnterEmptyEnemyCity` samo sprawdza odległość 1 (city-hex-movement.ts:59); nie jest to wada działania.
Strażnik tekstów: bundle z podmienionym „5 kolejnych” na „7 kolejnych” -> RED, 1 FAIL (wykryty).

Poziom ustawień: testy jednostkowe nie mają suwaków/trudności; maksimum nie dotyczy. NIE ZMIERZONO: skutek w pełnych partiach i w przeglądarce (poza zakresem dispatchu).

## ZARZUTY
Brak zarzutów blokujących (lista pusta po realnym sprawdzeniu). Uwagi niebędące zarzutami:
- U1. Commity kandydata (51116a758, 7305d545f, 2940ae40d) mają status podpisu `N` (brak podpisu; weryfikacja niemożliwa bez `gpg.ssh.allowedSignersFile`); znany artefakt środowiska, nie obchodzono.
- U2. Operator nie zapisał `refs/keep/INTEG-TXT-AI-EMPTYCITY-cand` (odrzucone przez politykę worktree); ref do utrwalenia przez orkiestratora na 51116a758 (lub 7305d545f).
- U3. Znane i niewdrożone w tym kandydacie: `empireDetailPanel.ts:3465` i `PORADNIK-GRACZA-SPIS-TRESCI.md:657` (nieaktualna teza o wzroście miast) — osobny drobny temat, nie wada kandydata.
- U4. Kandydat zmienia przebieg gry (komputer przejmuje puste miasto w zbiórce generała, Q57=C; wg FAKTY: gra kończy się T6 w scenariuszu) — zamierzone, wymaga zgody na FALĘ 959.

## BLOKADY
brak

RUNDY: 1/5
NASTĘPNY KROK: Final Control (SONNET); po FC integracja orkiestratora i decyzja właściciela o FALI 959.
DEPLOY/PUSH: NIE WYKONANO
