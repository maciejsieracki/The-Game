# R-WEB-UI-CITYPANEL-CIV-COMPONENT-Q52-NEUTRAL-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-CITYPANEL-CIV-COMPONENT-Q52-NEUTRAL-Q1
GOAL: składnik „Cywilizacja” w panelu miasta zgodny z silnikiem po neutralizacji Q52 dla (a) gracza, (b) rywala innej cywilizacji, (c) rywala tej samej cywilizacji.
ZMIANY-COMMIT: oceniony kandydat 208ea263ea2431a4019cc17497a0a29b67af1248 (baza d87d33ba3634dad2d6884f4ffc53d28836f52bce). Allowlista OK: diff = 10-operator-claude.md, gra/src/game/growth-civ-neutral.ts (nowy), gra/src/ui/cityPanel.ts (+6/-1), gra/tools/city-panel-growth-civ-neutral-test.cjs (nowy). Brak zmian w gra/data, population-growth-v85.ts, main.ts. Brak osłabionych testów (żaden istniejący test nie zmieniony). Silnik nie zmieniony.

TESTY (własne uruchomienie, kandydat, npm ci --ignore-scripts):
- tsc --noEmit: jedyny błąd src/ui/eventViewport.ts(38,24) TS2488 (znany).
- logic-test rc=0 (213/213); tech-tree-test 20/0; research-test ALL GREEN; unit-replace-test 21/21; combat-test rc=0.
- city-panel-growth-civ-neutral-test: 20 passed, 0 failed.
- population-growth-citystate-neutral-test rc=0; population-growth-v85-test 86/0; population-growth-v85-bonus-test rc=0; growth-difficulty-bonus-ai-inverse-test 31/0.
- Mutacja M1 (cityPanel: civKey -> rawCivKeyForGrowth): 19 passed, 1 failed (asercja okablowania).
- Mutacja M2 (helper zwraca surowy getCivKey): 16 passed, 4 failed. Pliki przywrócone, git status czysty.
- Przedistniejące czerwone, identyczne na bazie i kandydacie: city-panel-growth-pace-reason-test (esbuild, brak loadera .webp), city-panel-growth-percent-separator-test (25/1) — potwierdzone uruchomieniem na cityPanel.ts z bazy.
- Silnik: diff nie dotyka main.ts ani population-growth-v85.ts, więc testy wzrostu identyczne z bazą z konstrukcji (86/0, 31/0).
- Pomiar live/przeglądarka: NIE WYKONANO (zmiana czysto logiczna; brak ustawień do przestawiania, zasada maksimum nie dotyczy).

ZARZUTY: brak zarzutów blokujących.

UWAGI (nie zarzuty):
1. Test (a)(b)(c) porównuje helper z tą samą funkcją silnika (growthCivMapForSameTypeRivals) i sprawdza okablowanie cityPanel.ts tekstowo (includes na literał). computeView nie jest wykonywane; regresja okablowania wykrywana tylko dopasowaniem napisu (kruche wobec reformatowania). Akceptowalne dla drobnej zmiany.
2. Sprostowanie UWAGI-1 Operatora: twierdzenie, że cfg.humanOwnerIds nie jest przekazywane do configureCityPanel, jest NIEPRAWDZIWE — main.ts:35949 i :51162 przekazują humanOwnerIds: humanSeats.humanOwnerIds w obu wywołaniach. Hot-seat jest uwzględniony; fallback [0] dotyczy tylko braku konfiguracji.
3. turn-economy.ts (~2482, ~3216): podglądy wzrostu poza panelem miasta mogą używać surowego klucza — NIE ZMIERZONO (poza zakresem).
4. Panel nie przekazuje populationMatrix, więc computeGrowthPercentV85 wylicza ją z klucza wzrostu (neutralnego) — zgodnie z silnikiem (growthPopulationMatrixByOwnerId z growthCivMap).

RUNDY: 1/5
NASTĘPNY KROK: Obrona (HAIKU) / Final Control (SONNET).
DEPLOY/PUSH: NIE WYKONANO
