# R-WEB-POPULATION-GROWTH-CIV-ERA-BALANCE-Q1 — dispatch

STATUS: OPERATOR
DOMAIN: GAME (wzrost populacji)

GOAL: Wdrożyć zatwierdzoną tabelę stałych bonusów wzrostu cywilizacji według epoki: wszystkie 15 cywilizacji +1/+2/+3 p.p. w Kamieniu/Brązie/Żelazie, z wyjątkiem Egiptu, Chin, Harappy i Sumeru: +2/+3/+4 p.p. Usunąć wcześniejsze ujemne premie i nie skalować bonusu cywilizacji trudnością. Dodać ludzkim właścicielom (w tym hotseat) premię trudności +2/+1/0 p.p. dla Łatwej/Normalnej/Trudnej. AI otrzymuje wyłącznie bonus cywilizacji/epoki. Nieznane klucze (w tym nieujęte w tabeli państwa-miasta i barbarzyńcy) nie otrzymują premii cywilizacyjnej. Zachować limity ludności i bramkę nakarmienia bez zmian.

DECYZJA: [`docs/decyzje/R-WEB-POPULATION-GROWTH-CIV-ERA-BALANCE-Q1.md`](../../../../docs/decyzje/R-WEB-POPULATION-GROWTH-CIV-ERA-BALANCE-Q1.md), zatwierdzenie właściciela 2026-12-01.

BAZA: świeży `origin/main` `9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc`; izolowany sparse worktree `/dev/shm/population-growth-wip`.

ZAKRES PLIKÓW: `gra/data/population-growth-civ-bonuses.json`, `gra/data/civ-matrix.json`, `gra/src/game/population-growth-v85.ts`, `gra/src/game/turn-economy.ts`, `gra/src/game/civ-matrix-semantic.ts`, `gra/src/main.ts`, `gra/src/ui/cityPanel.ts`, testy wzrostu i semantyki macierzy, niniejszy run, decyzja i wpis do rejestru.

KRYTERIA: 45 wartości cywilizacja×epoka są zgodne z tabelą; bonusy cywilizacji identyczne na każdej trudności; bonus trudności tylko dla ludzkich owner IDs, także hotseat; brak premii trudności dla AI i brak cywilizacyjnej premii dla nieujętych kluczy; miasto nienakarmione nie zmienia populacji; cap niezmieniony; centralny tick, prognoza tury i panel miasta pokazują zgodne składniki.

TESTY PLANOWANE: `civ-matrix-difficulty-test.cjs`, `population-growth-v85-bonus-test.cjs`, `pr141-population-behavior-test.cjs`, `pr141-population-main-happiness-hookup-test.cjs`, `population-civ-matrix-wiring-test.cjs`, `civ-matrix-semantic-labels-test.cjs`, TypeScript `tsc --noEmit`.

NIE WOLNO OPERATOROWI: niezależnie oceniać pracy, integrować do `main`, publikować ani pushować.
