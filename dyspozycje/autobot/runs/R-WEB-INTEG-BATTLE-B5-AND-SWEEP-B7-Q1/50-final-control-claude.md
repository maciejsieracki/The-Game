STATUS: FAIL
DOMAIN: PROCESS/GAME
TEMAT: R-WEB-INTEG-BATTLE-B5-AND-SWEEP-B7-Q1
GOAL: Niezależny werdykt końcowy dla kandydata ce03de1b3 (baza ebfb05805; punkt odniesienia produkcji 886a4736a): merge B5 do B7, bramki, pełny sweep battle-* baza vs zintegrowany.
ZMIANY/COMMIT:
- Sprawdzone: git merge-base --is-ancestor ebfb05805 ce03de1b3 = TAK. Gałąź autobot-wip/INTEG-B7B5-r1 wskazuje na ce03de1b3 (git rev-parse), istnieje lokalnie w repo; w origin NIE znaleziona (ls-remote pusty) - nie pushowałem (zakaz).
- git diff --stat ebfb05805..ce03de1b3: 7 plików, +383/-3. Kod gry: tylko gra/src/battle/battleScene.ts (+13/-3, trzy miejsca B5/Q71/Q90: gałąź doktryny enemyDoctrineInManual, _performPlayerOrder, doctrineAuto w _performSiegeManualOrder). Test: gra/tools/battle-manual-q90-player-no-doctrine-test.cjs (+150 względem bazy B7; w tym przypadek 5 dodany w obronie, +27). Reszta: raporty w runs/.
- Allowlista: test Q90 jest nowy (B5) i jego rozszerzenie (przypadek 5) dotyczy wyłącznie testu - zmiana poza dispatchową allowlistą, ale test-only i uzasadniona (zarzut 5). Brak zmian WERSJE.md, gra-robocza, danych jednostek. Akceptuję jako PASS-WITH-NOTES na tym punkcie (do akceptacji orkiestratora).
- Ten raport: tylko plik 50-final-control-claude.md.
TESTY (własne, surowe wyjście; Chromium /usr/bin/google-chrome; drzewo ce03de1b3):
- tsc --noEmit: rc=2, jedyny błąd src/ui/eventViewport.ts(38,24) TS2488 (dług bazy, dozwolony).
- rc=0: logic, combat, tech-tree, research, unit-power, unit-power-sort, unit-replace + archer-slinger, army-multi-select, full-cost, multitype-walk, promotion-table (6 plików), units-battle-rules-data (76 pass / 0 fail), wiki-rules-text-guard, wiki-no-dev-keys-guard, battle-engagement-lock (+mutation), battle-cavalry-melee-exception (+mutation), battle-hybrid-salvo (+mutation), battle-siege-machines-walls (+mutation), battle-first-strike-stop-hint (+behavior), battle-manual-q90-player-no-doctrine.
- Mutant Q90 --mutate-siege-side (usunięcie warunku !(_manualMode && _isPlayerSide) w doctrineAuto): rc=1 (czerwony) - zarzut 5 skutecznie zamknięty; test zielony na kodzie.
- Próbka kontrolna sweepu (zgodna z tabelą obrony): battle-manual-orders-routing, manual-choice-contract, neverrout-hold, flee-manual, skip-siege-parity rc=0; pursuit-ally-claim rc=124 przy 90 s (wolny test, 194 s wg obrony; rc=0 przy 580 s zgłoszone przez obronę, nie powtarzałem).
- Pełnego sweepu 91 plików NIE powtarzałem; opieram się na tabeli obrony (odtworzyłem niezależnie dwa kluczowe czerwone i 6 próbek).
NIEZALEŻNA WERYFIKACJA 2 NOWYCH CZERWIENI (ta sama komenda: node tools/<plik>, HOTSEAT_CHROME_PATH/CHROME_PATH=/usr/bin/google-chrome):
| plik | baza 886a4736a | B7 ebfb05805 (bez B5) | zintegrowany ce03de1b3 |
| battle-defeat-survivor-retreat-browser-test | rc=0 (BROWSER PASS) | rc=1 (FAIL field/skip seed 1) | rc=1 (ten sam FAIL) |
| battle-manual-melee-browser-test | rc=0 | rc=1 (Expected real production infantry HP loss; attack/charge HpLossEvents 0/0) | rc=1 (1/0 w moim przebiegu, 0/1 w przebiegu obrony - niedeterministyczne liczby, ten sam błąd asercji) |
Wniosek: obie czerwienie są REPRODUKOWALNE i występują już na B7 bez B5. Merge B5 NIE jest ich przyczyną i niczego nie dokłada do czerwieni (żadnego trzeciego testu). Pochodzą z kandydata B7 (regulacje B2-B4: zwarcie/BATLOCK, Q107=A, salwa hybryd, machiny), czyli różnicą względem produkcyjnej bazy. Hipoteza obrony (reguła zwarcia B2/Q107=A dla survivor-retreat) jest spójna z DIAG testu ("pole/skip ziarna 1..10: ocalały przegranego kandydat 6/10, baza 3/10", w moim przebiegu 4/10) - nie jest to dowód przyczyny. Przyczyna manual-melee NIE USTALONA (3 trafienia steady bez utraty HP piechoty; może to zmiana reguł B2/B3 po stronie testu lub zmiana zachowania gry).
Natural (chariot-r5, near-range-r6): skrypty bez asercji i bez linii PASS/FAIL (potwierdzam opis obrony: sondy pomiarowe z JSON FINAL); brak kryterium = brak werdyktu, NIE blokuje. "Unexpected token '<' x3" = artefakt harnessu (serwer testu zwraca index.html dla /audio-pack-1..3.js) - nie błąd gry.
OCENA ZARZUTÓW:
1. Brak sweepu: NAPRAWIONY przez obronę (91 plików, tabela w 30-obrona-claude.md); ujawnił 2 czerwienie. Luka: 6 testów live rc=124 przy 580 s i 3 rc=2 (środowiskowe na obu drzewach) - NIE ZMIERZONO.
2. Build vite: wykonany przez obronę (rc=0, 13 s, katalog usunięty); NIE powtarzałem. ODDAL (uwaga).
3. Gałąź: NAPRAWIONY (rev-parse = ce03de1b3).
4. Natural / "<": ZBADANE, artefakt harnessu; brak kryterium. ODDAL (uwaga).
5. Trzecie miejsce B5: NAPRAWIONY (przypadek 5 + mutant czerwony, potwierdzone u mnie).
6. Limit 120 s: ODDAL (uwaga); wolne testy zielone przy 580 s wg obrony.
WERDYKT: FAIL wg reguły dispatchu ("NOWA czerwień tylko na zintegrowanym = FAIL"). Kandydat nie jest gotowy do READY_FOR_DEPLOY, dopóki 2 testy nie zostaną rozstrzygnięte. Uwaga ważna dla decyzji: czerwienie nie są winą B5; jeśli orkiestrator uzna je za zamierzony skutek B2/B7, wymagana zmiana oczekiwań testów (survivor-retreat wprost dotyka mechaniki "ocalali przegranego" - decyzja właściciela wg zasad ABC; manual-melee - najpierw diagnoza, bo brak utraty HP przy trafieniach to możliwy błąd gry w trybie ręcznym). Sam kod B5 (battleScene.ts +13/-3) i test Q90 zatwierdzam: bramki zielone, mutanty czerwone.
BLOKADY:
(a) battle-defeat-survivor-retreat-browser-test: czerwony na B7 i zintegrowanym, zielony na bazie.
(b) battle-manual-melee-browser-test: czerwony na B7 i zintegrowanym, zielony na bazie; przyczyna nieustalona.
(c) 6 testów live rc=124 przy 580 s oraz 3 rc=2: NIE ZMIERZONO (środowiskowe, obie strony).
(d) Pełny sweep nie powtórzony przez FC; kolumna baza dla 74 zielonych = NZ.
RUNDY: FC 1 (rundy ogółem 2/5 w temacie wg dispatchu; ten werdykt nie zmienia licznika Operatora).
UWAGI-DLA-ORKIESTRATORA:
- Zalecenie: osobny temat diagnostyczny (Haiku) "manual-melee-browser: brak utraty HP piechoty przy 3 trafieniach w steady, B7 vs baza" - bisect po merge'ach B7 (6fc33b752..d58c031e7 zawiera 8 merge'ów kandydatów; ref: git log ebfb05805) wskaże kandydata odpowiedzialnego; to samo dla survivor-retreat (kandydat B2 17743c20e podejrzany).
- Test manual-melee-browser jest niedeterministyczny w liczbach zdarzeń (0/0, 1/0, 0/1 w trzech przebiegach), ale zawsze czerwony - warto sprawdzić, czy asercja nie wymaga stabilizacji.
- Gałąź autobot-wip/INTEG-B7B5-r1 tylko lokalna; do ochrony kandydata zalecany refs/keep/INTEGB7B5-r2-fc oraz push gałęzi przez orkiestratora.
- Dysk: wolne ok. 5 GB; moje katalogi /tmp/fcb7 (base, b7, logi) do sprzątnięcia po odczycie; gra/node_modules w moim worktree.
NASTĘPNY KROK: orkiestrator rozstrzyga 2 czerwienie (bisect/diagnoza; zamierzone -> decyzja właściciela i zmiana oczekiwań), potem ponowny FC; B5 samodzielnie gotowe do integracji.
DEPLOY/PUSH: NIE WYKONANO
