STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-RIVERS-LEVEL-RIVFIX1-Q1
GOAL: niezależna ocena kandydata ad9fd8034 (r3) względem bazy b45175008fc7391dd704245ed10c33847b60e2ae; szybki test jednostkowy clearUnreachedRiverFlags + `export`.
ZMIANY-COMMIT: kandydat ad9fd8034 (potomek bazy: git merge-base --is-ancestor OK). `git diff --name-only` baza..kandydat: gra/src/map/gen-helpers.ts, gra/tools/river-orphan-flags-test.cjs + runs/<ID>/{10-operator-claude.md, mutation-proof.md, gates-r3/SUMMARY.txt}. Diff gra/src = dokładnie 1 linia (`function` -> `export function clearUnreachedRiverFlags`). Allowlista zachowana, brak innych zmian logiki gry, brak osłabionych testów (map-lakes-end-test i testy referencyjne nietknięte w r3).

TESTY (własny przebieg, surowe wyjście, kolejno, worktree czysty, `npm ci --ignore-scripts`):
- tsc --noEmit: exit 2, 13 błędów, WSZYSTKIE TS7006 w src/ui/newGameFlow.ts (znana czerwień, identyczna z main) — poza tym czysto.
- logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6.
- river-orphan-flags-test (nowy): 9 pass / 0 fail, 0,12 s.
- map-gen-hash-identity-test: 20 x OK, HASH-IDENTITY: PASS, EXIT=0 (830 s, pełny log do końca).
- river-level-density-test: 231 pass / 0 fail, EXIT=0 (625 s).
- map-lakes-end-test: 25 PASS / 0 FAIL (216 s); map-lakes-no-ships-test 40/0; naval-water-access-gate-test 40/0.
- NIE URUCHAMIANO (zgodnie z dodatkiem r3): map-gen-regression-test (diff gra/src = jedno słowo), vite build, river-*-quick, pomiar czasu — NIE ZMIERZONO w tej rundzie (poza zakresem r3; dowód: git diff gra/src = 1 linia, hash-identity 20/20 potwierdza brak zmiany wyniku generatora).

WŁASNA MUTACJA (kopia pliku, po każdej przywrócona z backupu; końcowy `git diff --stat` pusty):
- M1: `return;` na początku clearUnreachedRiverFlags (ciało wyłączone) -> 3 FAIL (przypadki (a)), 6 pass, exit 1. PRZYWRÓCONE -> 9/0.
- M2: pominięcie warunku `reached.has(k)` -> FAIL "(c) wąs 4,1 zostaje", exit 1.
- M3: pominięcie warunku `onPath.has(k)` -> 9/0, exit 0 (mutant PRZEŻYWA, patrz zarzut 1).

ZARZUTY:
1. (nit, pokrycie) Gałąź `onPath` w clearUnreachedRiverFlags nie jest chroniona testem: trasa fixture kończy się przy morzu, więc jej heksy są i tak w `reached`; usunięcie `onPath.has(k)` (M3) daje 9/0. Brak przypadku "trasa bez ujścia, heks na trasie zostaje". Nie blokuje kryterium dispatchu (a/b/c spełnione, mutacja z pkt 3 dispatchu czerwona), ale (b) sprawdza w istocie zasięg, nie członkostwo w trasie.
2. (nit, kosmetyka) Tryb `--sweep` zostaje w pliku z niewciętym ciałem sweepTest oraz z nieużywaną w trybie domyślnym stałą CASES/countOrphans; bez wpływu na bramki (domyślnie wyłączony). Niezmierzony w tej rundzie (12 min).

Brak zarzutów blokujących: kryteria (a)(b)(c) pokryte, mutacja ciała daje CZERWONY, `export` bez zmiany logiki, hash-identity 20/20 i level-density 231/0 odtworzone samodzielnie.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control (własny przebieg hash-identity i level-density kolejno, mutacja) -> integracja po FC.
DEPLOY-PUSH: NIE WYKONANO
