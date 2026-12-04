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

---
## OBRONA RUNDA 2 (Operator HAIKU, ten sam ID; baza kandydata 6635a7871 = gra/ identyczne z 4fea4b076)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56=A — pokrycie wnętrz dużych lądów wraca do dawnego poziomu przy limicie ujść 7. Cel NIE został osiągnięty w tej rundzie.
ZMIANY/COMMIT: gra/tools/river-interior-coverage-measure.cjs (zmienna RIV_DENSITY do pomiaru rivers=medium; pole cpuMsMedian w wyniku). Kod gry (gra/src) bez zmian. Raport zacommitowany.
NARZĘDZIA: `node_modules` w worktree przez `npm ci` (ignorowane przez git).
UWAGA METODOLOGICZNA (moja pomyłka w trakcie obrony, skorygowana): pierwsze przebiegi użyły typu „Kontynenty”/„Wyspy” (wielka litera). Generator akceptuje tylko `kontynenty|wyspy|pangea|ziemia`, więc takie przebiegi dawały domyślną mapę i są NIEWAŻNE. Wyniki poniżej są z małych liter (jak w testach).

### ODPOWIEDŹ NA ZARZUTY EVALUATORA
1. Brak naprawy (gen-helpers.ts bez zmian). PRZYJMUJĘ. Naprawy nie wykonano; dwie dźwignie z r2 (limit długości, pamięć prób) nie dają efektu, a filtry wzrostu nie były badane (zob. zarzut 3). Reprodukcja liczb kandydata zgodna z zarzutem: Kont. 7 śr. 1,164 (dawniej 0,826), Kont. 777 śr. 1,992 / >5 3,65% (dawniej 0,792).
2. Status BLOCK zamiast DECISION_REQUIRED. PRZYJMUJĘ. Status zmieniony na DECISION_REQUIRED. Tabela wariantów per gracz w sekcji DECYZJA poniżej.
3. Diagnoza Ziemi na jednej mapie, instrumentacja poza repo. PRZYJMUJĘ. Nie rozszerzono diagnozy na ≥3 mapy (koszt ~70–130 s na mapę przy obciążeniu 7–11 na 4 rdzeniach). Filtry growRiverFromCoastInland / collectCoastInlandGrowCandidates NIE ZBADANE.
4. Czas CPU (przeplatany, ≥5 powtórzeń) NIE ZMIERZONO. PRZYJMUJĘ. Dodano pole cpuMsMedian w narzędziu, ale pomiar przeplatany (faza pokrycia wyłączona/włączona) wymaga przełącznika, którego kandydat nie ma. Porównanie z dc4149b70 nie wykonane.
5. Bramki i testy rzek nie powtórzone. PRZYJMUJĘ (częściowo odrobione, zob. TESTY).
6. Brak pomiaru rivers=medium. PRZYJMUJĘ i ZROBIONE CZĘŚCIOWO: Kontynenty 42/7/777 i Wyspy 42 zmierzone (tabela MEDIUM). Ziemia medium NIE ZMIERZONO.
7. Test z progami 4%/1,6 bez asercji względem dawnego poziomu. PRZYJMUJĘ. Asercji względem dawnego poziomu NIE dodano: dawny poziom ma niejednoznaczną bazę (zarzut 8), więc cel do testu wymaga decyzji (DECYZJA pkt 1).
8. Dawny poziom sam łamie limit ujść 7 (dc4149b70: limitViolations 1 na Kont. 7, 3 na Kont. 777 — wg reviewera). PRZYJMUJĘ jako obserwację. Nie zweryfikowano niezależnie na dc4149b70 w tej rundzie (narzędzie zakłada stały limit `mainRiverCoastMouthMaxGapForDims` dla bazy). Sprzeczność „dawny poziom” vs „limit 7” jest realna i wchodzi do DECYZJI.

### POWTÓRZONE POMIARY (kandydat 6635a7871, gra/src bez zmian; typ małymi literami; rivers=high, ziarno po 1 biegu; liczby z surowego wyjścia)
| mapa | ziarno | paths (main/med/trib/short) | śr. odl. | >5 pól | >8 pól | najdalsze | limit ujść (łamania) | medianMs |
|---|---|---|---|---|---|---|---|---|
| kontynenty 84×60 | 42 | 119 (3/12/58/46) | 1,427 | 0,33% | 0,33% | 11 | 0 | 13836 |
| kontynenty 84×60 | 7 | 138 (3/15/73/47) | 1,164 | 0% | 0% | 5 | 0 | 10527 |
| kontynenty 84×60 | 777 | 89 (1/4/26/58) | 1,992 | 3,65% | 0% | 8 | 0 | 11479 |
| wyspy 84×60 | 42 | 93 (0/0/0/93) | 1,717 | 0,66% | 0,07% | 9 | 0 | 15797 |
| wyspy 84×60 | 7 | 96 (0/0/0/96) | 1,793 | 0,73% | 0% | 7 | 0 | 14774 |
| wyspy 84×60 | 777 | 92 (0/0/0/92) | 1,769 | 0,93% | 0% | 8 | 0 | 8906 |

Te liczby zgadzają się z tabelą r2 (kandydat) i potwierdzają, że wynik zależy od małych liter w typie.

### POMIAR MEDIUM (RIV_DENSITY=medium; tylko ta zmiana)
| mapa | ziarno | śr. odl. | >5 pól | najdalsze | łamania ujść | cpuMsMedian |
|---|---|---|---|---|---|---|
| kontynenty 84×60 | 42 | 1,628 | 0,86% | 10 | 0 | 9925 |
| kontynenty 84×60 | 7 | 1,485 | 0,26% | 6 | 0 | 10339 |
| kontynenty 84×60 | 777 | 2,019 | 4,25% | 8 | 0 | 9593 |
| wyspy 84×60 | 42 | 1,775 | 2,12% | 9 | 0 | 8345 |

Kontynenty 777 w medium przekracza próg 4% (4,25%). Ziemia medium NIE ZMIERZONO.

### DIAGNOZA ZIEMI (zarzut 3)
Bez zmian w stosunku do r2: jedna mapa (Ziemia 168×120, ziarno 7), 25 prób; powód dominujący `noSeaRaw`. Nie rozszerzono na ≥3 mapy. Filtry collectCoastInlandGrowCandidates / haloty NIE ZBADANE.

### TESTY I BRAMKI
- tsc (npm: `npx tsc --noEmit`): EXIT 0.
- river-interior-coverage-test: 13 pass / 6 fail (EXIT 1) — ten sam wynik co r1/r2; C (determinizm) zielony; B1/B2 na Ziemi 777 czerwone (14,29% / 2,637).
- river-mouth-gap-scaled-test: 10 pass / 0 fail (EXIT 0).
- river-mouth-gap-enforce-test: 4 pass / 0 fail (EXIT 0).
- river-coast-streams-q47b-test: uruchomiony w tle, NIE DOKOŃCZONO w tej rundzie (168×120 wolne). Wynik NIE POTWIERDZONY.
- river-sea-buffer-test: NIE POTWIERDZONY (nie zdążono).
- Bramki gry (logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0) i river-tree-proportion (88/0): NIE URUCHOMIONO w tej rundzie.

### DECYZJA WYMAGANA (DECISION_REQUIRED)
Konflikt 1 — cel liczbowy: „dawny poziom” jest niejednoznaczny. Baza porównawcza dc4149b70 ma inną strukturę rzek niż kandydat RIVQ55C (main 36–39 na Kontynentach vs 1–3 na kandydacie) i łamie limit ujść 7 (wg zarzutu 8). Wybór bazy (dc4149b70 czy integracja z main po RIVQ55C) zmienia cel.
Konflikt 2 — skutek dla gracza per wariant:
- Wariant A (dłuższe krótkie rzeki tylko w fazie pokrycia): gracz zobaczy na dużych lądach dłuższe cienkie rzeki sięgające głębiej w ląd; wpływ na wygląd map i czas generowania NIE ZMIERZONY.
- Wariant B (krótkie rzeki mogą wchodzić na pola drzew głównych, dziś zakazane przez Q47=B/Q53=A): gracz zobaczy rzeki przecinające strefy drzew; łamie zasadę Q47=B/Q53=A.
- Wariant C (cel częściowy: Kontynenty tak, Ziemia nie): gracz na Ziemi zobaczy nadal około 12–14% lądu ponad 5 pól od rzeki (kandydat, ziarna 7 i 777); na Kontynentach cel osiągnięty.
Konflikt 3 — limit ujść 7 kontra dawny poziom: wg zarzutu 8 dawny poziom sam łamie limit; wybór, które z dwóch kryteriów ma wygrać, należy do orkiestratora/właściciela.

### ZAŁOŻENIA
- Metryka i progi jak w r1 (cel ≤4% >5 pól i średnia ≤1,6) — nadal do potwierdzenia przez właściciela; dawny poziom wymaga wybranej bazy (Konflikt 1).
- Typ mapy w narzędziu: wyłącznie małe litery.

### RUNDY
2/5 (ta obrona = r2 Operatora, zużyte 2/5 razem z obroną). Ostatni werdykt: FAIL r1 (Evaluator/FC).

### NASTĘPNY KROK
Orkiestrator: (a) rozstrzygnąć Konflikt 1 (baza porównawcza) i Konflikt 3 (limit 7 kontra dawny poziom) — pytanie ABC do właściciela przez turniej C-018 z wariantami A/B/C powyżej; (b) po decyzji: runda 3/5 z wybranym wariantem, dokończenie testów river-coast-streams-q47b i river-sea-buffer, bramki gry, pomiar Ziemi medium i czas przeplatany.

DEPLOY/PUSH: NIE WYKONANO
