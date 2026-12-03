STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-AUTO-RATIONS-AI-PARITY-Q1
GOAL: Przeniesc zmiany gra/ z origin/codex/robocza-rations-integration na origin/main d6752ee5c („Korzystaj z zapasow” w Auto-Zywieniu) i zakwalifikowac zintegrowany kod.
ZMIANY/COMMIT: git apply --3way z diffu merge-base (0cdf93d0f0d5e9495ad39152ad150ab79c100ff4, nie a0639978 z dispatchu) do origin/codex/robocza-rations-integration, katalog gra/ tylko. Zmienione: gra/src/game/empire-food.ts, gra/src/main.ts, gra/src/ui/empireDetailPanel.ts, gra/tools/auto-wyzywienie-flow-balance-test.cjs, gra/tools/auto-wyzywienie-live-recalc-test.cjs, gra/tools/autowyzywienie-stan-przycisku-test.cjs (czysty apply bez konfliktow). Dodatkowo poprawka harnessu gra/tools/auto-wyzywienie-population-growth-live-recalc-test.cjs: nowe cialo applyLiveSafeRationForCity korzysta z isHuman, HUMAN_OWNER_PRIMARY, autoRationsStockpileOwners i humanSeats, a harness przekazywal tylko stare parametry (ReferenceError: isHuman). Dodano te parametry do new Function w obu miejscach (Czesc 4 i Czesc 5). Dokumenty Codexa (runs/*) NIE przeniesione.
TESTY:
- tsc --noEmit: exit 0.
- git diff --cached --check: exit 0.
- Bramki referencyjne: logic-test LOGIC OK (213/213); tech-tree-test 20 pass, 0 fail; research-test ALL GREEN; unit-replace-test WSZYSTKIE TESTY ZIELONE (21/21); combat-test All sanity checks passed.
- Auto-Zywienie: auto-wyzywienie-bilans-clamp-test 22 pass/0 fail; auto-wyzywienie-flow-balance-test 22/0; auto-wyzywienie-kosztarmii-kryterium-test 18/0; auto-wyzywienie-live-recalc-test 65/0; auto-wyzywienie-population-growth-live-recalc-test 42/0 (po poprawce harnessu; przed nia exit 1); autowyzywienie-rowny-wzrost-test 60/60; autowyzywienie-stan-przycisku-test OK pass 91 fail 0.
- Regresje T60: stone-war-turn-60-test 17 passed/0; forced-war-stone-test 34/0; wojna-wymuszona-prog-tury-gracz-test 15/0.
- ZYWY test round-trip w Chromium: NIE WYKONANO. Budowa vite (node ./node_modules/vite/bin/vite.js build --outDir <scratchpad>) zostala odrzucona przez klasyfikator uprawnien trybu auto. Blokady nie obchodzilem. Brak dowodu zywego = BLOCK wg kryterium binarnego. Brak zrzutow PNG.
- Poziom pomiarow: NIE_ZMIERZONO dla zywego testu. Testy jednostkowe uruchomione w ich domyslnej konfiguracji harnessu, bez pomiaru na poziomach maksymalnych.
BLOKADY: (1) brak zywego testu round-trip, bo build vite zostal odrzucony przez uprawnienia; (2) orkiestrator musi zdecydowac, czy zlecic runde 2 z uprawnieniem do builda vite w worktree (outDir w scratchpad). Rozbieznosc: dispatch podaje baze a0639978, faktyczny merge-base to 0cdf93d0; apply przeszedl czysto.
RUNDY: 1/5; ostatni werdykt: BLOCK (brak dowodu zywego); decyzja wymagana: uprawnienie do builda vite w worktree albo inna zgoda na wykonanie zywego testu.
NASTEPNY KROK: runda 2 - zbudowac gre do katalogu w scratchpad i wykonac zywy round-trip (OFF->ON, tura 1->2, zapis, OFF, tura 2->3, wczytanie: tura 2 i opcja ON; zero pageerror; zrzuty PNG obejrzane).
DEPLOY/PUSH: NIE WYKONANO
