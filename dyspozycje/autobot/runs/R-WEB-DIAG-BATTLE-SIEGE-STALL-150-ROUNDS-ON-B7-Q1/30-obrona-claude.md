# R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1 — obrona Operatora, runda 3/5 (odpowiedź na zarzuty Evaluatora r2)

STATUS: FAIL
DOMAIN: GAME (diagnoza; zero zmian w gra/ — potwierdzone `git diff --name-only ebfb05805 HEAD`: tylko pliki w `runs/R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1/`)
TEMAT: R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1
GOAL: ustalić przyczynę zastoju oblężenia na B7 (remis po 150 rundach, 0 poległych przegranego) i rozstrzygnąć (a) zamierzone wg M1/M2, (b) błąd, (c) pułapka dla gracza.
BAZA/KANDYDAT: ebfb05805 (B7); kandydat wejściowy cb40967c2; kopie robocze poza repo (nie użyto nowych przebiegów w tej rundzie).
ZMIANY/COMMIT: wyłącznie ten raport (`30-obrona-claude.md`). Zero zmian w gra/, zero zmian w testach, zero nowych pomiarów Chromium w tej rundzie.

## Wynik w jednym zdaniu

Diagnoza NIE jest zamknięta. W tej rundzie zawężono mechanizm zatrzymania łuczników (poza bramką `stepAllowed`), ustalono prawdopodobnego zabójcę `def5` (pośrednio) i potwierdzono, że harness nie obsługuje machin. Klasyfikacja (a)/(b)/(c) pozostaje NIE ROZSTRZYGNIĘTA. Temat wraca do Operatora (runda 4/5 po werdykcie FC).

## Odpowiedzi na zarzuty Evaluatora

**Zarzut 1 (K4 — brak scenariusza z machinami): PRZYJMUJĘ, NIE ZROBIONO.**
Dowód z repo: `gra/tools/battle-defeat-survivor-retreat-browser-entry.ts` nie zawiera żadnej obsługi machin (`grep -rn "ensureSiegeMachines|rams|catapult"` zwraca jedynie parametr `URLSearchParams` w linii 12). Wariant z katapultą, taranem i wieżą wymaga instrumentacji w kopii poza repo (np. wywołanie `ensureSiegeMachines` przed startem bitwy). Nie wykonano tego w tej rundzie. Brak pliku `pomiary/r3/…` z machinami.

**Zarzut 2 (izolacja składowych B3 18519ecfa): PRZYJMUJĘ, NIE ZROBIONO.**
Brak pół-cofnięć diffu B3 (salwa / `_doAttack` / `canShoot` / M2 / `_siegeApproachRestricted`) i brak pola `rounds` dla commitów sprzed B3. Ta praca wymaga przebiegów Chromium w kopii; nie wykonano.

**Zarzut 3 (brak logu decyzji łuczników, brak wskazania warunku zatrzymującego): PRZYJMUJĘ częściowo — zawężono, ale NIE rozstrzygnięto.**
Nowe ustalenia z istniejących danych `pomiary/r2/B7r2d-skip-s1-seed1.json` (bez nowego przebiegu):
- atk10 na (36,74): `canShootRanged=false`, najbliższy wróg def8 na (40,74), odległość 4 (poza zasięgiem 3). Pole `nb` pokazuje wolne, przechodnie sąsiednie pole `37,74`. Krok na nie zbliża def8 do odległości 3, czyli do zasięgu.
- `refusedStepToward` = false we wszystkich kierunkach (r40, r60, r150). Odmowa z `_siegeMoveRefused` (battleScene.ts:8381, wywoływana w `_doMove` l. 9292) NIE jest przyczyną.
- Bramka formacji `_rangedFiringStepStaysBehindMelee` (battleScene.ts:8722) zwraca `progress(candidate) <= progress(najbardziej cofniętego wręcz w pasie)`, więc może blokować krok. Ale mutacja A (`stepAllowed` wymuszone na `true`, `MUTA-skip-s1-seed1.json`) NIE ruszyła atk10: na r60 i r150 nadal (36,74), atk0 na (37,72). Zatem bramka `stepAllowed` NIE jest jedynym zatrzymaniem.
- Wniosek: zatrzymanie leży niżej w łańcuchu: `_bestForwardStep` zwraca `null` dla tej jednostki (nie zweryfikowano, dlaczego), albo aktywacja nie dochodzi do `_rangedForwardStep` (routing z battleScene.ts l. ~6237 / ~6617 nie został prześledzony). To NIE jest jeszcze „warunek, który zwraca bez kroku” z wymaganego zakresu.
- Log decyzji per jednostka (powód braku ruchu/ataku co 10 rund) NIE wykonany. Instrumentacja `_bestForwardStep` w kopii — NIE ZROBIONO.

**Zarzut 4 (27 vs 28 obrońców — kto zabił def5): PRZYJMUJĘ częściowo — dowód pośredni, bez zdarzenia z logu.**
Z próbek `B7r2d-skip-s1-seed1.json`:
- r35 i r40: `def5` żywy (hp 2, pozycja 40,71); `defAlive=28`.
- r50 i r55: `def5` nieobecny; `defAlive=27`.
- `atk11` (37,71), odległość 3 od def5, `canShootRanged=true` na r40; `ammo` 12 (r35) → 11 (r40) → 8 (r50) → 8 (r55). Spadek o 3 pociski w oknie rund 40–50 zbiega się ze śmiercią def5 (hp 2).
- Wniosek: zabójca def5 to najpewniej atk11 (3 strzały w oknie 40–50). Nie jest to zmierzone zdarzeniem. Dokładna runda i pocisk NIE ZMIERZONE (próbki co 5 rund, brak logu zdarzeń).
- Dlaczego konnica obrońcy nie atakuje konnicy atakującej z odległości 4–6: NIE ZMIERZONE.

**Zarzut 5 (brak klasyfikacji (a)/(b)/(c) i wniosku K6): PRZYJMUJĘ.**
STATUS obniżono z PASS-WITH-NOTES do FAIL: GOAL nie jest osiągnięty. Klasyfikacja NIE ROZSTRZYGNIĘTA. Wniosku dla właściciela nie formułuję, bo brak dowodu (zob. „Warunek wstępny” niżej).

**Zarzut 6 (przebieg `auto` i grube dane ziaren 3 i 5): PRZYJMUJĘ, NIE ZROBIONO.**
Przebieg `auto` ziarno 1 nie został ponowiony w tle (wymagane nohup + odpytywanie). Ziarna 3 i 5: brak próbek i brak pomiaru niezmutowanego B7 w tej rundzie.

**Zarzut 7 (brak surowego wyjścia bramek): PRZYJMUJĘ, NIE WYKONANO.**
Bramki (tsc, testy referencyjne) nie były uruchamiane w tej rundzie. Potwierdzenie braku zmian w gra/ jest dowodem na to, że wynik bramek jest tożsamy z bazą ebfb05805 tylko pośrednio — NIE ZMIERZONO jako surowe wyjście. Nie wklejam wyników, których nie widziałem.

## Warunek wstępny — dlaczego nie ma klasyfikacji

Klasyfikacja wymaga jednego z dwóch dowodów:
1. Mechanizm zatrzymania łuczników jest znany i powtarzalny (zob. zarzut 3: NIE znany do końca), albo
2. Wynik z machinami (K4) pokazuje, czy bitwa się rozstrzyga — NIE zrobiono.
Bez tego (a) („zamierzone wg M1/M2”) nie jest udowodnione: mutacja A wskazuje, że problem leży poza bramką formacji, więc nie da się go przypisać wprost do M2 ani do zasady formacji.

## Co zostało ustalone w tej rundzie (do przeniesienia do r4)

1. Bramka `stepAllowed` (formacja) NIE jest wyłącznym zatrzymaniem łuczników (mutacja A, r60/r150).
2. `_siegeMoveRefused` NIE jest przyczyną (`refusedStepToward` = false).
3. Prawdopodobny zabójca def5 to atk11 (3 strzały 40–50), wniosek pośredni.
4. Harness `browser-entry` nie obsługuje machin; K4 wymaga instrumentacji w kopii.

## Następny krok (runda 4/5, ten sam ID)

(1) Instrumentacja w kopii poza repo: log per jednostka co rundę 30–50 dla atk10: wynik `_bestForwardStep` (null/krok) i to, czy `_rangedAction` / `_rangedForwardStep` jest wywoływane w aktywacji. (2) K4: wariant z machinami w kopii. (3) Izolacja B3 (pół-cofnięcia po fragmencie diffu). (4) Przebieg `auto` ziarno 1 w tle (nohup). (5) Log zdarzeń śmierci (kto zadał cios def5 i w której rundzie). Pytań do właściciela NIE zadawać przed dowodem.

## BLOKADY

- Harness nie obsługuje machin (dowód: grep na browser-entry). Wymaga instrumentacji kopii — praca, nie blokada.
- Brak blokad technicznych w tej rundzie. Nie uruchomiono Chromium.

## RUNDY

3/5 (ta obrona). Werdykt FC r2: FAIL.

## NASTĘPNY KROK

Runda 4/5 (ten sam ID): punkty (1)–(5) z sekcji wyżej. Bramki: surowe wyjście tsc przy następnej rundzie, jeśli będzie zmiana kodu w kopii.

DEPLOY/PUSH: NIE WYKONANO
