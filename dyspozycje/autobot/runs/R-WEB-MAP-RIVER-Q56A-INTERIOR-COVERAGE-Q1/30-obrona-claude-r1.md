# 30-obrona-claude — R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1 (Operator, obrona r1, baza kandydata 67121a7f7)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56=A — dokładać krótkie rzeki do morza na dużych lądach (masy 57+), aż pokrycie wnętrz wróci do dawnego poziomu (>5 pól ≤4%, średnia ≤1,6) przy limicie odstępu ujść 7. Cel NIE został osiągnięty na Ziemi (3 ziarna) ani na Kontynentach 777. Nie zmieniono progów ani testu, żeby ukryć wynik.
ZMIANY-COMMIT: tylko ten raport (ten commit). Kod nie zmieniony względem 67121a7f7 (zob. „Odpowiedzi na zarzuty”). Allowlista: zero zmian w gra/src, gra/tools, gra/data.

## Odpowiedzi na zarzuty Evaluatora (86e550dfb)

1. **PRZYJMUJĘ (nie naprawione w tej rundzie).** Test dowodowy czerwony: 13 pass / 6 fail, odtworzone identycznie (zob. TESTY). Kryterium (c) nie jest spełnione na Ziemi (B1: 3,96% / 12,67% / 14,29%, B2: 1,90 / 2,57 / 2,64) ani na Kontynentach 777 (B2: 1,99). Naprawa wymaga zmiany zasad generowania (długość krótkich rzek, wejście na pola drzew głównych albo zmiana celu) — to decyzja właściciela (wariant a/b/c z 10-operator-claude.md), nie parametr testu. Progów nie osłabiam.
2. **PRZYJMUJĘ.** Przyczyna braku dojścia na Ziemi nie jest zdiagnozowana. Hipotezy (NIE ZMIERZONE): limit długości krótkiej rzeki 8 pól (RIVER_TREE_SHORT_STREAM_MAX_LEN) i zakaz wejścia na treeHalo (pola drzew głównych) blokują dojście w głąb lądu; pętla kończy się przy pierwszym `placedHere == false`. Dokładnej diagnozy nie wykonano w tej rundzie. Na Ziemi 7 nowa faza dokłada 1 rzekę (102→103 ścieżek), co potwierdza zarzut.
3. **PRZYJMUJĘ.** Uczciwy pomiar czasu wykonałem w tej rundzie (przeplatany base/new, dwie rundy, Ziemia 168×120, 3 ziarna), ale wynik jest NIE ZMIERZONY jako wiarygodny: średnie obciążenie maszyny (load average 12–13 na 4 rdzeniach, widoczne w `uptime`) i rozrzut tej samej konfiguracji do 2,4× (zob. tabelę). Nie mogę powiedzieć, że kryterium (b) ≤ +25% jest spełnione ani złamane. Pomiar rivers=medium NIE wykonany.
4. **PRZYJMUJĘ.** Bramki zadeklarowane w 10-operator-claude.md jako „NIE ZMIERZONO” zmierzyłem w tej rundzie (wyniki w TESTY, zgodne z liczbami Evaluatora). Test tematu nie obejmuje wysp ani rivers=medium — to dług testowy, nie naprawiony (wymagałby zmiany testu, a jego zakres to decyzja orkiestratora).
5. **PRZYJMUJĘ.** Tabela uzupełniona w tej rundzie o: liczbę pól wody (stała dla szablonu Ziemi: 17082 na każdym przebiegu — zmiana kodu nie zmienia układu wody, bo szablon Ziemi jest stały), czas całego generowania i fazy riversFill dla każdego przebiegu (poniżej). Czasu samej nowej fazy pokrycia nie wydzielono osobnym licznikiem — NIE ZMIERZONO.

## TESTY (surowe wyjście, ta sama maszyna, kandydat 67121a7f7; baza 21dcf8f42 w osobnej kopii)

- `npx tsc --noEmit` (gra/): exit 0.
- logic-test: PASS [213] (exit 0).
- tech-tree-test: 20 pass, 0 fail.
- research-test: PASSED 33 / FAILED 0 / TOTAL 33.
- unit-replace-test: exit 0 (`cross-type melee matrix passes for all 15 civilizations`).
- combat-test: exit 0 (`All sanity checks passed.`).
- unit-power-test: 6 pass, 0 fail.
- river-mouth-gap-scaled-test: 10 pass / 0 fail.
- river-mouth-gap-enforce-test: 4 pass / 0 fail.
- river-coast-streams-q47b-test: 12 pass / 0 fail.
- river-sea-buffer-test: 9 pass / 0 fail.
- river-tree-proportion-test: 88 pass / 0 fail.
- river-interior-coverage-test: **13 pass / 6 fail** (czerwone): FAIL B2 kontynenty 777 (1,992); FAIL B2 ziemia 42 (1,898); FAIL B1 ziemia 7 (12,67%); FAIL B2 ziemia 7 (2,57); FAIL B1 ziemia 777 (14,29%); FAIL B2 ziemia 777 (2,637). Zielone: A (0 łamań na 6 mapach), B1/B2 kontynenty 42 i 7, B1 kontynenty 777, B1 ziemia 42, C (determinizm).

## POMIAR CZASU I POKRYCIA — ZIEMIA 168×120, rivers=high, Standard, udział lądu 0,3

Dwie rundy, przeplatane: base = 21dcf8f42 (git archive, osobna kopia), new = 67121a7f7. `mapGen ms ... total` i `riversFill` z surowego logu gry; `paths` i `short` z narzędzia pomiaru.

| ziarno | runda | wersja | ścieżki (krótkie) | >5 pól | śr. | najdalsze | riversFill ms | total ms |
|---|---|---|---|---|---|---|---|---|
| 42 | 1 | base | 128 (44) | 3,96% | 1,915 | 9 | 51 443 | 88 627 |
| 42 | 1 | new | 129 (45) | 3,96% | 1,898 | 9 | 42 710 | 75 666 |
| 42 | 2 | base | 128 (44) | 3,96% | 1,915 | 9 | 36 427 | 64 785 |
| 42 | 2 | new | 129 (45) | 3,96% | 1,898 | 9 | 41 466 | 64 623 |
| 7 | 1 | base | 102 (43) | 12,67% | 2,585 | 9 | 41 497 | 56 176 |
| 7 | 1 | new | 103 (44) | 12,67% | 2,57 | 9 | 84 166 | 105 368 |
| 7 | 2 | base | 102 (43) | 12,67% | 2,585 | 9 | 91 772 | 135 653 |
| 7 | 2 | new | 103 (44) | 12,67% | 2,57 | 9 | 72 769 | 105 524 |
| 777 | 1 | base | 122 (44) | 15,24% | 2,727 | 13 | 13 480 | 53 895 |
| 777 | 1 | new | 125 (47) | 14,29% | 2,637 | 13 | 17 403 | 53 418 |
| 777 | 2 | base | 122 (44) | 15,24% | 2,727 | 13 | 26 054 | 60 390 |
| 777 | 2 | new | 125 (47) | 14,29% | 2,637 | 13 | 19 845 | 65 100 |

Wnioski z tabeli:
- Efekt pokrycia na Ziemi jest mały: 42 bez zmiany pokrycia (+1 rzeka); 7 +1 rzeka i brak zmiany >5; 777 −1 p.p. >5 i +3 rzeki. Cel nieosiągnięty na żadnym ziarnie.
- Czas: ziarno 7, base 56 s vs 136 s w tej samej konfiguracji (rozrzut 2,4×); ziarno 777 base 54/60 s, new 53/65 s. Różnice są w szumie obciążenia, nie da się z nich wyciągnąć wniosku o +25%. NIE ZMIERZONO uczciwie.
- Limit ujść: 0 łamań we wszystkich przebiegach (worstExcess 0).

## BLOKADY
1. Kryterium (c): test dowodowy czerwony (6 asercji) — wymaga decyzji właściciela o zasadach generowania (wariant a: dłuższe krótkie rzeki w fazie pokrycia dla mas 57+; b: dopuszczenie krótkich rzek na pola drzew głównych, dziś zakazane przez Q47=B/Q53=A; c: częściowy cel, Kontynenty tak, Ziemia nie, i zmiana kryterium). Operator nie pyta właściciela (pytanie ABC redaguje orkiestrator wg zasad C-018).
2. Kryterium (b): czas NIE ZMIERZONO uczciwie (obciążenie maszyny, rozrzut 2,4×). Do ponownego pomiaru na maszynie bez obciążenia albo z większą liczbą powtórzeń.
3. Rivers=medium i wyspy w teście tematu: NIE ZMIERZONO / brak asercji.
4. Konflikt z RIVQ55C / RIVSLOW / SEED1ND (gen-helpers.ts): integracja po stronie orkiestratora.

## ZAŁOŻENIA
- Wszystkie założenia z 10-operator-claude.md bez zmian (metryka BFS po heksach, cel ≤4% i ≤1,6, faza tylko dla mas 57+).
- Maksimum poziomu (ZASADA TESTOWANIA): rivers=high (najwyższy suwak rzek), Standard, udział lądu 0,3 — zgodnie z 10-operator; Ziemia używa stałego szablonu, więc parametry mogą być ignorowane (NIE ZWERYFIKOWANO).
- Środowisko pomiarów: `npm ci --ignore-scripts` w gra/ (node_modules w worktree, nieśledzony). Baza w osobnej kopii `git archive 21dcf8f42`, poza repo.

## RUNDY
RUNDY: 2/5 — ostatni werdykt Evaluatora: FAIL (r1). Ta runda: DECISION_REQUIRED (nie kod).

## NASTĘPNY KROK
Orkiestrator: (1) pytanie ABC do właściciela o wariant (a/b/c) dla Ziemi i o kryterium częściowe (turniej C-018); (2) po decyzji runda 3/5 z wybranym wariantem, pomiar czasu przeplatany na maszynie bez obciążenia i pomiar rivers=medium/wysp; (3) integracja z RIVQ55C (gen-helpers.ts).

DEPLOY/PUSH: NIE WYKONANO
