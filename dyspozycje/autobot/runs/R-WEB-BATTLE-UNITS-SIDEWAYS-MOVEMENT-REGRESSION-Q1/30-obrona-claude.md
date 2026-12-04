# R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 — obrona Operatora (runda 2/5)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1
GOAL: (1) zmierzyć ruch boczny na żywo, (2) bisect, (3) przyczyna plik:linia, (4) naprawa z testem czerwony→zielony.
BAZA: f16ad04fd (kandydat r1), gałąź detached; kod gry NIE zmieniony w tej rundzie (zmiany tylko w gra/tools/battle-sideways-*).

## Odpowiedzi na zarzuty (nr 1–9)

1. PRZYJMUJĘ. Bisect NIE WYKONANO. Powód: w chwili startu rundy `df /` pokazywało 1,7 GB wolnego (96%), a w worktree nie było `gra/node_modules`. Bisect wymaga kilku worktree i bundla vite na commit, czego nie zrobiono. Dowiązanie `gra/node_modules` z cudzego worktree (`wf_49da37df-c08-1`, tylko odczyt) wystarczyło do pomiaru, nie do bisectu.
2. PRZYJMUJĘ. Naprawa NIE WYKONANA: przyczyna nie jest jeszcze ustalona przez bisect (pkt 1), więc nie ma podstawy do poprawki ani testu czerwony→zielony. Nie napisano też testu.
3. PRZYJMUJĘ. Bramki z dispatchu NIE URUCHOMIONO. Zmiany w tej rundzie dotyczą tylko `gra/tools/battle-sideways-*` (narzędzie pomiarowe, poza kodem gry), więc nie ma zmian, które bramki miałyby sprawdzać. Pełny zestaw bramek (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, ai-test, testy bitwy, vite build) NIE ZMIERZONO.
4. PRZYJMUJĘ, CZĘŚCIOWO NAPRAWIONE. Stosy były zbierane tylko w pierwszych 40 próbkach (błąd narzędzia). Zmieniono na limit 12 próbek na rodzaj jednostki, ze stosem dla pierwszych 4. Piechota atakująca ma teraz stosy (16 próbek ze stosem na każdy z 3 presetów). Przyczyna piechoty atakującej (patrz sekcja „Przyczyna (wstępna)”).
5. PRZYJMUJĘ. Klasyfikację zmieniono z „luki kolumnowej q” na odległość manhattan do najbliższego żywego wroga przed i po kroku: mniejsza = DO PRZODU, większa = DO TYŁU, równa = BOCZNY. Stara reguła błędnie liczyła boczne kroki, które zbliżały do wroga, i pomijała kroki wstecz. Liczby z poprzedniej rundy (38–51% bocznych) są więc NIEWIARYGODNE — patrz wyniki poniżej.
6. PRZYJMUJĘ, CZĘŚCIOWO ZBADANE. Dodano seedowany generator `Math.random` (mulberry32) w `battle-sideways-entry.ts` i parametr `SW_SEED` w probe. Przy stałym ziarnie 5 powtórzeń daje IDENTYCZNE wyniki na wszystkich 3 presetach (patrz tabela). Rozrzut 23–51% z r1 był więc najpewniej skutkiem niezaziarnionego `Math.random`. Nie zbadano, czy pozostałe źródła (timery, pacing klatek) mają wpływ na wynik, ani czy `Math.random` pochodzi z samej gry (28 wystąpień w `gra/src/battle/*.ts`) — to do sprawdzenia w bisectcie.
7. PRZYJMUJĘ, CZĘŚCIOWO. Zmierzono 3 presety (`bitwa_duza_pole`, `konnica`, `rzym_grecja`), po 5 powtórzeń każdy (seed 1). Nie zmierzono innych presetów (`maly`, `duzy`, `oblezenie`, `maciej_playtest`, `oblezenie_duze`) i trybu ręcznego. Scenariusz zasadzki — nie zmierzono.
8. PRZYJMUJĘ, SKORYGOWANE. Numery linii: `_cavManeuverStep` = linie 6784–6830; `if (!best) return false;` = linia **6813** (r1 podał 6823 — błąd). Cytat dokumentacji (linie 6781–6782): „FALSE if no improving spear-clear step exists”. Kod (6797–6813) NIE sprawdza poprawy odległości: wybiera kandydata o największym `score`, także gdy poprawy nie ma, a zwraca `false` tylko, gdy nie ma żadnego kandydata przechodzącego filtry. Komentarz w linii 6805 („if front blocked, allow flank/lateral”) pokazuje, że boczny ruch był ZAMIERZONY — teza „sprzeczności” jest więc prawdziwa co do dokumentacji, ale wskazuje też na możliwy zamierzony projekt. „Nie z ostatnich FAL” r1 to nieudowodnione — bez bisectu nie wolno tego twierdzić.
9. PRZYJMUJĘ. Warianty A/B/C i pytanie do właściciela z r1 WYCOFANE jako przedwczesne. Nic nie zostało wysłane do właściciela. DECISION_REQUIRED nie wystawiam, bo nie ustalono, czy to regres, czy zamierzone zachowanie.

## Wyniki pomiaru (ta runda, nowa klasyfikacja manhattan, 5 powtórzeń, seed 1, trudność 1.05/1.05, prędkość 9)

Pliki JSON: `scratchpad/sw-r2/<preset>-seed1-reps5.json` (poza repo).

| preset | kroki przed kontaktem | boczne | do przodu | do tyłu | powtórzenia identyczne |
|---|---|---|---|---|---|
| bitwa_duza_pole | 1824 | 4,7% | 52% | 43,1% | tak (5/5) |
| konnica | 5833 | 7,9% | 56% | 35,7% | tak (5/5) |
| rzym_grecja | 7926 | 7,2% | 61% | 31,4% | tak (5/5) |

Podział wg roli (bitwa_duza_pole): piechota atk 5,5% boczne / 33,1% tyłu; konnica atk 3,1% / 75,1%; piechota def 4,8% / 30,3%; konnica def 5,2% / 44,6%.
Ziarna 2 i 3 (1 powtórzenie, bitwa_duza_pole): boczne 5,2% i 5,4%; tyłu 41,9% i 31,4%.

Zastrzeżenie metodyczne (ważne): klasyfikacja porównuje odległość do najbliższego wroga PRZED i PO kroku. Gdy po kroku najbliższym wrogiem jest inna jednostka, odległość może wzrosnąć lub zmaleć bez prawdziwego ruchu wstecz. Stąd „do tyłu” 31–75% może być w dużej części artefaktem zmiany celu. Metryka boczna (4–8%) jest więc dolną granicą, a nie wynikiem. Wniosek: NIE MAMY jeszcze wiarygodnej liczby ruchu bocznego; stara liczba 38–51% jest odrzucona.

## Przyczyna (wstępna, z dowodem stosu)

- Piechota atakująca (rola `piech/inne/atk`) — boczne kroki z `BattleScene._rangedForwardStep` (`gra/src/battle/battleScene.ts:7108`), krok z BFS-fallbacku `_firstStepAlongPathToAttack` (linia 7131), gdy prosty krok naprzód jest zablokowany przez sojusznika (dowód: sąsiedztwo `ally` na kierunku do przodu w próbkach `atk60`, `atk79`). To jest zaprojektowany objazd (R-WEB-BATTLE-FULL-MOVE-RESIDUAL-INFANTRY-Q2), a nie oczywisty błąd. Czy to regres — nieustalone.
- Konnica atakująca: `_cavManeuverStep` (linie 6784–6830, `if (!best) return false;` w linii 6813) — patrz pkt 8.
- Nie zbadano `_cavalryTarget` (cel wg priorytetu, linia ~6641).

## Co zostaje (runda 3)

1. Bisect na `gra/src/battle/**` od 76e1c5cfe do e3463095e z tym samym probe i `SW_SEED=1` (5 powtórzeń × commity). Wymaga ≥3 GB wolnego miejsca i własnych worktree.
2. Ustalić, czy `Math.random` w `gra/src/battle/*.ts` jest tym samym źródłem co dawny rozrzut (w pomiarze już wiadomo, że seed go eliminuje).
3. Naprawa i test czerwony→zielony dopiero po bisectcie; jeśli zmiana dotyczy zachowania (objazd, flank) — DECISION_REQUIRED.

## Zmiany w tej rundzie (pliki)

- `gra/tools/battle-sideways-entry.ts` — seedowany Math.random, klasyfikacja manhattan, limit stosów na rodzaj jednostki.
- `gra/tools/battle-sideways-probe.cjs` — parametr `SW_SEED`, bez obcinania próbek do 8, nazwa pliku wyniku z ziarnem i liczbą powtórzeń.
- `dyspozycje/autobot/runs/R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1/30-obrona-claude.md` (ten plik).

## Bramki

NIE URUCHOMIONO (zmiany tylko w narzędziu pomiarowym poza grą; pełne bramki wymagają bisectu/naprawy). Pomiar: Chromium headless (`/usr/bin/google-chrome`), vite z `gra/`.

NASTĘPNY KROK: runda 3 — bisect (wymaga ≥3 GB wolnego miejsca; teraz wolne ok. 3,6 GB przy 91% użycia).

## Uwagi dla orkiestratora

- `gra/node_modules` w tym worktree to dowiązanie do `wf_49da37df-c08-1/gra/node_modules` (tylko odczyt). Usunięto dowiązanie przed commitem; nie kasowano cudzych plików.
- Sekcja `Warianty dla decyzji właściciela` z r1 jest wycofana.

STATUS: BLOCK
RUNDY: 2/5 (ostatni werdykt: BLOCK — bisect i naprawa nie wykonane; zarzuty 1–9 rozpatrzone)
DEPLOY/PUSH: NIE WYKONANO
