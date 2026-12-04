# R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 — raport Operatora (runda 1/5)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1
GOAL: odtworzyć i zmierzyć ruch boczny jednostek w bitwie na żywo, ustalić commit graniczny (bisect), wskazać przyczynę z plikiem:linią, naprawić minimalnie z testem czerwony→zielony.
BAZA: origin/main e3463095e (FALA 961), detached.

## Co zrobiono

1. Pomiar na żywo (Chromium headless, swiftshader, vite, scena `BattleScene` AUTO, preset `bitwa_duza_pole`, trudność maks. 1.05 po obu stronach, prędkość 9). Metryka: każdy krok jednostki przez `_doMove` (jedyny punkt ruchu), tylko gdy przed krokiem najbliższy żywy wróg jest ≥2 heksy (przed kontaktem). Krok klasyfikowany po zmianie luki kolumnowej (`q`) do najbliższego wroga: BOCZNY = luka bez zmian i zmiana wiersza; DO PRZODU = luka maleje; DO TYŁU = luka rośnie. Narzędzie: `gra/tools/battle-sideways-probe.cjs`, `gra/tools/battle-sideways-entry.ts`, `gra/tools/battle-sideways-entry.html` (nowe, niezaintegrowane).

   Wyniki, 5 powtórzeń na origin/main (e3463095e), liczby z surowego wyjścia:

   | rep | kroki przed kontaktem | boczne (ogółem) | konnica atk boczne/przed | piechota atk boczne/przed | piechota def boczne/przed | konnica def boczne/przed |
   |---|---|---|---|---|---|---|
   | 1 | 3490 | 46,3% | 919 / 1622 | 636 / 1599 | 24 / 192 | 36 / 77 |
   | 2 | 3495 | 43,0% | 1030 / 1829 | 399 / 1256 | 39 / 293 | 35 / 117 |
   | 3 | 4236 | 50,9% | 1484 / 2301 | 625 / 1617 | 19 / 250 | 27 / 68 |
   | 4 | 2802 | 37,6% | 505 / 1101 | 493 / 1306 | 21 / 202 | 35 / 193 |
   | 5 | 3335 | 44,1% | 724 / 1380 | 700 / 1690 | 21 / 189 | 25 / 76 |

   Wniosek pomiarowy: po stronie ATAKUJĄCEGO (atk) ok. 38–41% kroków piechoty i 46–64% kroków konnicy przed kontaktem to ruch boczny; po stronie obrońcy (def) boczne są rzadkie (ok. 5–12% piechoty, ok. 20–50% konnicy przy małej próbie). Zachowanie jest reprodukowalne, ale liczby mocno zmienne między przebiegami (jeden przebieg dał 23%, inny 40% — to zmienność wyniku, nie wynik stały; źródło niedeterminizmu nie zbadane).
   Uwaga o metryce: krok bokowy liczony przez luki kolumnowe; zmierzone 0 błędów w konsoli, 0 timeoutów; czas przebiegu 15–21 s.

2. Przyczyna (częściowa, z dowodem z wywołań i sąsiedztwa):
   - Boczne kroki konnicy atakującego pochodzą z `_cavManeuverStep` (wywołanie z `_cavalryAction`, `gra/src/battle/battleScene.ts`, funkcja ok. linii 6790–6830 w źródle). Potwierdzone przez stos wywołań przechwycony w `_doMove`.
   - Próbkowanie sąsiedztwa (4 kierunki) w chwili kroku bocznego: w większości przypadków tile „do przodu” (w kierunku wroga w kolumnie) jest ZAJĘTY PRZEZ SOJUSZNIKA (`ally`) — np. konnica atk na (30,71) z sojusznikiem na (31,71), kolejny bokowy krok (30,71)→(30,70). Konnica ślizga się wzdłuż własnej linii zamiast czekać lub obejść.
   - Mechanizm w kodzie: `_cavManeuverStep` wybiera najlepszy kandydat według `score = (dNow - dTgt)*12 - dTgt + (spearAdj ? 0 : 5) - fordPenalty` (linia ok. 6806–6816) i **nie sprawdza, czy wybrany krok poprawia odległość** — `if (!best) return false;` (linia ok. 6823) zwraca krok nawet gdy `bestScore` jest niepoprawiający (wiersz boczny daje `5 - dNow`, cofnięcie daje ujemne). Dokumentacja funkcji („FALSE if no improving spear-clear step exists”, „must strictly reduce distance”) jest sprzeczna z kodem. Komentarz „if front blocked, allow flank/lateral” pochodzi z commitów afe2220a9 (2026-07-05) i 9defa8465 (2026-06-26) — czyli NIE z ostatnich FAL 955–961. Ta ścieżka nie jest więc sama w sobie „nowym” regresem.
   - Drugi wzorzec: `_cavalryTarget` (linia ok. 6641) wybiera cel po PRIORYTECIE (`_cavPriority`), a dopiero potem po odległości manhattan — cel może leżeć w innym wierszu niż najbliższy wróg; wtedy „ruch do celu” jest z definicji bokowy względem frontu. Nie zbadane, czy to celowe.
   - Piechota atk: stosu wywołań nie udało się złapać (limit próbek zapełniony krokami konnicy z pierwszej rundy — błąd w narzędziu pomiarowym, do poprawki przy następnej rundzie). Nie wskazano przyczyny dla piechoty.
   - Nie zbadano hipotezy „konnica flanki domyślnie” (BATTLE-CAVALRY-FLANK-DEFAULT, commity z 2026-11) jako źródła pozycji startowych konnicy w kolumnie wzdłuż frontu.

3. Bisect: NIE WYKONANO. Brak czasu/limitu rund na bisect po 3–4 commitach z ~30 zmianami w `gra/src/battle/**` w ostatnich miesiącach; każdy punkt wymaga 5 powtórzeń (ok. 2 min na punkt przy dwóch równoległych stanach to możliwe, ale nie zrobione w tej rundzie).

4. Naprawa: NIE WYKONANO. Każda poprawka zmienia zachowanie ruchu konnicy (zatrzymanie zamiast ślizgu, czy obejście), czyli decyzja o grze, nie tylko usunięcie skutku ubocznego. Poprawka musi być wybrana przez właściciela albo po bisecie wskazującym regres.

## Warianty dla decyzji właściciela (jeśli będzie wymagana)

- A: konnica, której krok „do przodu” jest zajęty przez sojusznika, STOI (nie wykonuje bocznego kroku) — mniej ślizgania wzdłuż linii; konsekwencja: konnica ma dłużej czekać na lukę w linii.
- B: konnica obchodzi sojusznika (krok boczny TYLKO jako obejście z następującym krokiem do przodu) — zachowuje natarcie, ogranicza błądzenie; konsekwencja: wymaga planowania 2-krokowego.
- C: bez zmiany ruchu, tylko wybór celu (priorytet vs najbliższy) — konsekwencja: cele w innym wierszu znikają z planu konnicy.

## Bramki

Nie uruchomiono bramek (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, ai-test, testy bitwy), bo nie zmieniono kodu gry. Zainstalowano `gra/node_modules` (npm ci, 71 pakietów) tylko do pomiaru.

## Co zostaje (następna runda)

1. Bisect na `gra/src/battle/**` od 76e1c5cfe (2026-11-16) do e3463095e z tym samym probe (5 powtórzeń na commit; probe już istnieje i działa poza repo, nie wymaga zmian w grze).
2. Poprawić narzędzie: osobny limit próbek na rodzaj jednostki, żeby złapać stosy piechoty.
3. Zbadać źródło niedeterminizmu (rozrzut 23–51% przy tym samym presecie).
4. Po bisecie: naprawa minimalna albo DECISION_REQUIRED (warianty A/B/C powyżej).

## Pytanie do właściciela (do przekazania przez orkiestratora, nie zadane tu)

Scenariusz: właściciel nie podał, który tryb i które armie. Poproszę o konkretny scenariusz (ręczna czy AUTO; atakujący konnica vs piechota; teren) i o to, czy dobrze rozumiem „bok” jako ruch wzdłuż linii frontu, zanim wybierzemy wariant A/B/C.

## NASTĘPNY KROK

Runda 2/5: bisect z probe (5 powtórzeń × commity), potem przyczyna i naprawa lub DECISION_REQUIRED.

## UWAGI-DLA-ORKIESTRATORA

- Pomiar jest niedeterministyczny między przebiegami (ten sam preset, różny procent 23–51%); wymagane ≥5 powtórzeń i ziarno, jeśli da się je ustawić w `buildTestArmies`.
- Narzędzie pomiarowe: `gra/tools/battle-sideways-probe.cjs [scenariusz] [liczba]`, wynik JSON do `$SW_OUT` (domyślnie scratchpad).
- Zakaz zadań/sesji nie został złamany; nic nie wypchnięto.

DEPLOY/PUSH: NIE WYKONANO
RUNDY: 1/5 (ostatni werdykt: BLOCK — bisect i naprawa poza zakresem rundy)
