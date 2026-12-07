STATUS: PASS
DOMAIN: GAME (dane jednostek; zero zmian logiki bitwy)
TEMAT: R-WEB-BATTLE-DATA-HYBRID-RANGED-UNITS-Q1
GOAL: dane hybryd/dystansowych wg ustaleń właściciela (H1-H4, D5); werdykt FC dla kandydata 011478ac6d19b22388b7476d3931bd1b73366345 (baza 032cc1cc5084c91d902ad5e943fb74f57e6dbb18).

ZMIANY/COMMIT: git merge-base --is-ancestor baza -> kandydat: TAK. git diff --stat: 5 plików (10-operator-claude.md, 30-obrona-claude.md, gra/data/units.json, gra/tools/ranged-health-card-align-test.cjs, gra/tools/units-battle-rules-data-test.cjs) - wszystko w allowliście; brak zmian w battleScene/combat/ai, gra-robocza, WERSJE.md, rust-port.

TESTY (własny przebieg na 011478ac6, npm ci --ignore-scripts, surowe wyjście):
- tsc --noEmit: 0 błędów (puste wyjście)
- logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0 (wszystkie zgodne z wartościami referencyjnymi)
- units-battle-rules-data-test 70/0; ranged-health-card-align ALL GREEN (5/0); unit-power-sort 13/0; unit-replace-full-cost 40/0; ai-army-composition-per-civ 295/0

OCENA ZARZUTÓW:
1. Rozjazd fieldPower - TRAFNY, NAPRAWIONY w 011478ac6 (Medżaj 65, Gaesatae 31.5, Gwardzista z champi 42 w units.json, zgodne z formułą; nowa sekcja (5) testu wykrywa rozjazd). Zarzut zamknięty. Pełna regeneracja odrzucona słusznie (zmieniłaby 8 jednostek strzeleckich poza zakresem).
2. Liczby asercji w raporcie - trafny, drobny, skorygowany w 10-operator-claude.md. Nie wymaga dalszej akcji.
3. Zasięg hybryd 2 w danych - informacyjny, zgodny z dispatchem pkt 4 (kod wymusza max(2, zasięg)); bez wady.

NIE ZMIERZONO: testy renderowe, zestaw battle-*, unit-top3-player-language, recruitment-panel-compact-row (obrona zgłasza przedistniejący błąd .webp - nie weryfikowano), własnej mutacji testu danych.
BLOKADY: brak
RUNDY: FC po rundzie 2/5 Operatora
NASTĘPNY KROK: integracja orkiestratora (READY_FOR_DEPLOY po jej bramkach)
DEPLOY/PUSH: NIE WYKONANO
