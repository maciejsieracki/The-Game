# 50-final-control-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1

STATUS: BLOCK (wymagana decyzja właściciela, DECISION_REQUIRED; NIE integrować)
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: wariant B (Q47=B): krótkie rzeki do morza na lądach 57+ (wg ECHO: dodatkowe krótkie rzeki dla wszystkich lądów od 8 pól), poza hierarchią 1:4:16; limit odstępu ujść 7 pól nie osłabiany; wynik uczciwie zmierzony.
ZMIANY-COMMIT: kandydat d3de7d9bd; potwierdzone `git merge-base --is-ancestor 8063aa973 d3de7d9bd` = tak; `git diff --stat` baza..kandydat = tylko 2 raporty (10-operator-claude.md, 30-obrona-claude.md). Kod gry kandydata = kod bazy 8063aa973 (zawiera 41858759e + poprawkę gliny). Ten raport: jedyny dodany plik.
TESTY (własny przebieg, worktree na d3de7d9bd, surowe wyniki):
- npx tsc --noEmit: exit 0.
- river-coast-streams-q47b-test: 8 pass, 0 fail.
- river-tree-proportion-test --quick: 68 pass / 0 fail.
- logic-test: LOGIC OK (213/213).
- river-mouth-gap-enforce-test: 2 pass, 2 fail (kontynenty s42: złe masy 2, worst 13; pangea s7: złe masy 1, worst 13) — czerwony, jak zgłoszono.
- Czas generowania (własny, 84x60, test Q47B): total 7731 / 7034 ms; spójne z pomiarami obrony (baza ok. 2-4 s). Pełnej macierzy nie powtarzałem (maszyna obciążona, loadavg 4-6).
- map-gen-regression-test: nie uruchamiałem ponownie (obrona: rc=124 po 30 min na kandydacie i bazie) — NIE ZMIERZONO.
Poziom maksymalny: rivers=high, największe mapy z pomiarów (168x120); inne poziomy nie mierzone.

## Ocena zarzutów (bez etykiet ról)
1. Czas +20%: POTWIERDZONE (baza ok. 2-4 s vs kandydat 7-10 s na 84x60). Obrona wykazała, że główny narzut pochodzi z Q40=C, a B dokłada istotnie tylko na 168x120 kontynenty s42 (+30% mediana). Faza nieustalona. Koszt przekracza cel +20% -> decyzja właściciela (ODDAL, ale blokuje bez akceptacji).
2. Limit 7 niespełniony: POTWIERDZONE własnym przebiegiem (worst 13). Dispatch przewidywał taki wynik i kazał go zgłosić uczciwie. Obrona zmierzyła przyczynę: reguła halo drzew głównych (bez halo limit 7 spełniony na 4/4 map). Trade-off wygląd map halo vs limit 7 = decyzja właściciela. Limitu nie osłabiono — zgodne z dispatchem. ODDAL.
3. map-gen-regression-test niezakończony: POTWIERDZONE; nie mieści się w 30 min na bazie ani kandydacie. Na kandydacie 7 linii FAIL w sekcji „Sieć rzek”, brak porównania z bazą. NAPRAW (osobny, dłuższy przebieg) — bez tego brak dowodu braku regresji.
4. Mutacja M-B przeżywa: POTWIERDZONE (asercja B nie pokrywa limitu długości 2-8 na ziarnie 42). Dług testowy, niskie ryzyko; ODDAL jako uwaga.
5. Zgodność zapisów: nowe zapisy z mapSnapshot — identyczne rzeki (2/2 map); stare zapisy bez snapshotu dostają inną sieć rzek. Ryzyko tylko dla starych zapisów; ODDAL jako uwaga.
6. Obciążenie maszyny: PRZYJĘTE; wiarygodne tylko rzędy wielkości, nie procenty dla 168x120.

## BLOKADY
A) halo vs limit 7 (decyzja właściciela, wpływ na wygląd map).
B) koszt czasu generowania Q40=C/B ponad +20% (decyzja).
C) brak zakończonego map-gen-regression-test (przebieg dłuższy niż 30 min).

## RUNDY
Final Control po rundzie 2/5 (operator + obrona). Limit 5 nie wyczerpany.

## NASTĘPNY KROK
Orkiestrator: pytanie ABC do właściciela wg zasad (halo / koszt czasu), osobny długi przebieg regresji, potem runda Operatora z wybranym wariantem. Bez decyzji A i B nie integrować.

## UWAGI-DLA-ORKIESTRATORA
- Worktree nie miał node_modules; wykonano `npm ci` (71 pakietów).
- Kod bez zmian względem bazy; integracja kodu nie jest potrzebna (tylko raporty).

DEPLOY/PUSH: NIE WYKONANO
