STATUS: FAIL
DOMAIN: GAME (diagnoza; zero zmian w gra/ i w testach)
TEMAT: R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1
GOAL: ustalić przyczynę zastoju oblężenia (150 rund remisu na B7) i rozstrzygnąć (a) zamierzone wg M1/M2, (b) błąd, (c) pułapka dla gracza — NIE OSIĄGNIĘTY.

ROLA: Final Control (runda 1/5). Kandydat 0ce2db976, baza ebfb05805.

WERYFIKACJA FORMALNA
- `git merge-base --is-ancestor ebfb05805 0ce2db976`: TAK (kandydat potomkiem bazy).
- `git diff --name-only ebfb05805 0ce2db976`: 14 plików, wszystkie pod runs/R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1/ (10-operator-claude.md, pomiary/drive.cjs, pomiary/summary.txt, 11 JSON). Allowlista zachowana; zero zmian w gra/ i testach.
- tsc / 5 bramek referencyjnych / testy tematu: NIE URUCHAMIANO — diff jest wyłącznie dokumentacyjno-pomiarowy (brak kodu gry do sprawdzenia); wynik bramek byłby identyczny jak baza.
- Plik 30-obrona-claude.md: nieobecny w kandydacie (obrona zgłosiła zablokowany commit); jej treść oceniam z przekazanego tekstu.

OCENA ZARZUTÓW EVALUATORA (z odpowiedziami obrony)
1. Przyczyna B3/hybrydy obalona mutacjami (MUT1, MUT2: remis 28/27 mimo zwolnienia hybryd): ZASADNY. Obrona przyjmuje. Teza z raportu to niepotwierdzona hipoteza, a bisekcja wskazuje tylko miejsce wejścia zmiany (18519ecfa), nie mechanizm. NAPRAW.
2. K2 niezrealizowane (brak pozycji, rozkazów, powodów braku ataku w rundach 35–150, stanu muru i bramy): ZASADNY, przyznane przez raport. Rdzeń zadania. NAPRAW.
3. K4 (oblężenie z machinami) nie wykonane, klasyfikacja a/b/c bez dowodu: ZASADNY. NAPRAW.
4. Bisekcja tylko ziarno 1; brak izolacji składowych B3 (salwa, _doAttack, canShoot): ZASADNY. NAPRAW (ziarna 3 i 5, pola rounds, izolacja składowych).
5. Niespójność 27 z 28 obrońców przy loserDead 0: ZASADNY, niewyjaśnione (obrona potwierdza z JSON: defOnMap 27). NAPRAW — wyjaśnić, kto poległ i od czego.
6. Pytanie ABC o hybrydy oparte na nieudowodnionej przyczynie: ZASADNY; obrona wycofuje. Pytania do właściciela nie zadawać do czasu K2/K4.
7. Brak porównywalnego pomiaru bazy (ziarno 3, rundy): ZASADNY, ODDAL jako uwaga niskiego priorytetu, ale potrzebny do tabeli przed/po. Dołączyć w rundzie 2.

Wartość dodana kandydata (do zachowania): odtworzenie zastoju na B7 (ziarna 1, 3, 5: remis, atk 28, def 27, 150 rund), bisekcja ziarna 1 wskazująca wejście zmiany na 18519ecfa (B3) oraz wynik bazy (atakujący wygrywa, def 0), drive.cjs. Sam cel diagnozy (przyczyna, rozstrzygnięcie a/b/c, rekomendacja) pozostaje nierozstrzygnięty, a jedyna proponowana przyczyna została zakwestionowana pomiarem.

WERDYKT: FAIL (kandydat niekompletny: K2, K4, wyjaśnienie 27/28 nie wykonane; wniosek o przyczynie obalony). Brak podstaw do PASS ani PASS-WITH-NOTES.

ZMIANY/COMMIT: tylko ten plik (50-final-control-claude.md). Kandydat integracyjny = 0ce2db976.
TESTY: jw. (weryfikacja różnicy i allowlisty; bramki kodowe nie dotyczą).
BLOKADY: brak techniczny; merytoryczne: K2/K4/27-vs-28 do wykonania.
RUNDY: 1/5 zużyta; do Operatora runda 2 (to samo ID).
NASTĘPNY KROK (Operator r2): (1) instrumentacja w kopii poza repo: co 10 rund pozycja, rozkaz/cel i powód braku ataku/ruchu każdej jednostki, stan muru i bramy, rundy 35–150; (2) wyjaśnić 27 vs 28 (kto i kiedy poległ); (3) K4: atakujący z katapultą, taranem i wieżą na bazie i B7, na maksymalnym poziomie ustawień (siege=1, defhp=0.04, atkhp=1); (4) bisekcja ziaren 3 i 5 z polem rounds oraz izolacja składowych B3 (salwa, _doAttack, canShoot); (5) dopiero potem klasyfikacja a/b/c, K5 (zacytować kod końca bitwy po limicie rund, plik:linia) i K6; pytanie ABC tylko po dowodzie.
UWAGI-DLA-ORKIESTRATORA: commit 30-obrona-claude.md nie trafił do kandydata; dopisać przy integracji lub w dispatchu r2. Temat nie ma jeszcze podstaw do zadawania pytań właścicielowi.
DEPLOY/PUSH: NIE WYKONANO
