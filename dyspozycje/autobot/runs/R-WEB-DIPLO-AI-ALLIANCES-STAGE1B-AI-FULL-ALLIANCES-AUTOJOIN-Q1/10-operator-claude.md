STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-STAGE1B-AI-FULL-ALLIANCES-AUTOJOIN-Q1
GOAL: CZĘŚĆ 1 (formalne sojusze AI↔AI zamiast po cichu gubionego zaproponuj_sojusz), CZĘŚĆ 2 (automatyczne wejście sojuszników pełnych do wojny sojusznika, z wyjątkami R1/R2), CZĘŚĆ 3 (ulga wspólnego wroga dla trwających wojen, także para gracz↔AI), plus testy wykonawcze, regresje, regeneracja wikiBundle.json i pomiar 60-turowy (4 ziarna × Normalny/Trudny, baza vs kandydat).
ZMIANY/COMMIT: brak zmian w kodzie gry. Baza e113ad6110e00c553131d1b7bea37cbd6c7b6f8e; worktree czysty (git status pusty). Ten raport jest jedynym plikiem do commitu.
TESTY: NIE WYKONANO. Nie uruchomiono tsc, node tools/*-test.cjs, pomiarów ani Chromium. Powód: zakres trzech części nie mieści się w jednej rundzie Operatora (gra/src/main.ts ma ~54 600 linii; wiring w pętli AI↔AI i applyAllianceObligationsOnWar; zmiany w ai.ts, diplomacy*.ts, save, JSON, wiki + bundle, ≥6 testów mutacyjnych wiringu, 60-turowe partie). Częściowa implementacja bez bramek zostawiłaby sojusze w połowie podpięte, więc nie była wprowadzana.
BLOKADY:
 - Zakres jednej rundy: sugerowany podział na trzy tematy/rundy (CZĘŚĆ 1 → 2 → 3, każda z własnym commitem i bramkami). Decyzja orkiestratora.
 - Punkt wejścia (odczytany, nie wykonany): gra/src/main.ts, gałąź komend AI→gracz (okolice l.48743) kieruje 'zaproponuj_sojusz' do enqueueDiplomacyPendingFromCmd; gałąź 'zaproponuj_pokoj'/'oferuj_trybut_za_pokoj' (okolice l.48759) obsługuje cele nie-gracza. Miejsca, w którym AI→AI 'zaproponuj_sojusz' jest gubione, nie potwierdzono wykonawczo; dispatch to podaje, odczyt tylko częściowo to potwierdza.
 - applyAllianceObligationsOnWar (gra/src/main.ts ~26818) jest wołane w wielu miejscach (m.in. ~12902, ~14568, ~14618, ~14703, ~46863, ~48594). Przy CZĘŚCI 2 trzeba przejść wszystkie.
 - Podpis commitów: commit.gpgsign=true, /tmp/code-sign obecny. Podpis nie jest blokadą.
 - Pytania do właściciela: brak. Pytanie ABC może być potrzebne tylko, jeśli pomiar pokaże bloki obejmujące > połowy cywilizacji w ≥2 z 4 ziaren.
RUNDY: 1/5 (bez zmian kodu). Kolejna runda powinna mieć węższy zakres, np. wyłącznie CZĘŚĆ 1.
NASTĘPNY KROK: orkiestrator decyduje o podziale na tematy CZĘŚĆ 1/2/3 i ponownym dispatchu. Najpierw CZĘŚĆ 1 z testem wykonawczym (esbuild na realnych modułach) i mutacjami wiringu.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: ALLY1A (R-WEB-DIPLO-AI-ALLIANCES-STAGE1-SHARED-ENEMY-Q1) jest już w bazie: gra/src/game/diplomacy-shared-war-proposal.ts oraz runAiAiSharedWarProposals w gra/src/main.ts (~14630). ALLY1B powinien z niego korzystać, a nie go przepisywać.
