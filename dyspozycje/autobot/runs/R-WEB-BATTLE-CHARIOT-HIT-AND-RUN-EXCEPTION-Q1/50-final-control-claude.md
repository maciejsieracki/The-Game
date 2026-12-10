STATUS: INFRA
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-CHARIOT-HIT-AND-RUN-EXCEPTION-Q1
GOAL: Rydwany (także z atakiem dystansowym) mają wyjątek "uderz i odskocz" jak konnica zwarciowa (decyzja właściciela B2c).
ZMIANY/COMMIT: kandydat 7fe2f92df9591d5394340834faba5428f485c41b; 9e61f2c9f jest jego przodkiem (merge-base --is-ancestor OK). Diff vs baza: battleScene.ts (isMeleeCavalryExempt: rydwan -> true), battle-cavalry-melee-exception-{test,mutation-test}.cjs, battle-engagement-lock-asserts.cjs (checkMounted: rydwan nie jest związany), battle-engagement-lock-entry.ts (komentarz S7), raporty 10 i 30. Allowlista: tylko pliki tematu; kod gry zmieniony minimalnie (4 linie).
TESTY: NIE ZMIERZONO. Brak gra/node_modules (ani w worktree, ani w głównym checkout); npm ci zakazany dispatchem; wolne miejsce na / = 999 MB (< 3-4 GB wymaganych). tsc, 5 bramek referencyjnych, battle-engagement-lock-test (+mutacje), battle-cavalry-melee-exception-test (+mutacje), K5/K6/K7 nie uruchomione.
OCENA ZARZUTÓW (z kodu, bez uruchomienia):
- Zarzut 1: zasadny dla kandydata ea1a53a55; obrona (7fe2f92df) zmieniła asercję checkMounted dla FxChariotArcher na "engBefore.length === 0". Poprawka jest spójna z diffem battleScene.ts, ale NIEZWERYFIKOWANA uruchomieniem; scenariusz S7 może mieć dalsze asercje zależne od zblokowania (np. zużycie pocisków) - nie sprawdzono.
- Zarzut 2: nadal otwarty (K5/K6/K7 nie wykonane przez nikogo).
- Zarzut 3: nadal otwarty (brak pomiaru AUTO na maksymalnym poziomie ustawień, >=4 ziarna).
- Zarzut 4: otwarty (zachowanie strzelania Rydwanu egipskiego po ciosie nie zmierzone).
BLOKADY: brak zależności (node_modules) i miejsca na dysku; wymagane sprzątanie dysku i instalacja zależności przez orkiestratora, potem ponowny FC.
RUNDY: FC 1/5 (bez werdyktu merytorycznego)
NASTĘPNY KROK: orkiestrator zwalnia >= 4 GB i zapewnia node_modules w gra/, uruchamia ponownie Final Control (tsc, battle-engagement-lock-test + mutacje, cavalry-melee-exception + mutacje, K5/K6/K7, pomiar AUTO na maksimum).
DEPLOY-PUSH: NIE WYKONANO
