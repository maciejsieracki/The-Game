STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1
GOAL: ustalić pomiarem, czy samo tempo wzrostu ludności (Normalny) tłumaczy wolniejszy rozwój gracza względem AI. Pomiar live NIE WYKONANY w tej rundzie. Wniosek poniżej wynika wyłącznie z odczytu kodu i wymaga potwierdzenia pomiarem.
ZMIANY/COMMIT: allowlista runs/R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1/** — jedyny zmieniony plik to ten raport. Zero zmian w gra/src, gra/data, testach, WERSJE.md, rust-port/.
TESTY: NIE ZMIERZONO. Nie uruchomiono partii 40 tur, nie zapisano tabeli gracz vs AI per ziarno i turę, nie uruchomiono npm ci ani harnessów live.
BLOKADY:
- Brak pliku DODATEK: 00-dispatch-DODATEK-claude.md z dispatchu nie istnieje w gałęzi claude/sprawdzenie-funkcjonalnosci-ek4ra0 ani w origin/main (git show zwraca fatal: path does not exist). Dodatek miał zawierać środowisko, zadanie rundy i stan. Dostępny jest tylko 00-dispatch.md. Sąsiedni DODATEK (R-WEB-POPULATION-GROWTH-PACE-PLAYER-VS-AI-VERIFY-Q1) dotyczy innego tematu i nie został użyty jako źródło zadania.
- Pomiar live (partie ≥4 ziarna × ≥40 tur, metryki gracza i AI, rozkład przyczyn) wymaga harnessu live na 4 ziarnach i długich przebiegów (nohup). W tej rundzie nie został zbudowany ani uruchomiony.
- Na dysku w chwili pracy było 11 GB wolnego; dispatch wymaga ≥3 GB, więc miejsce nie było blokadą.
RUNDY: 1/5 (wniosek do decyzji orkiestratora)
NASTĘPNY KROK: orkiestrator dostarcza brakujący DODATEK (zadanie rundy, środowisko, zakazy) albo zatwierdza zakres pomiaru. Potem runda 2: pomiar live na ziarnach 42, 7, 123, 4242 przy ustawieniach Normalnych (trudność Normalna, Wzrost Normalny, automat 100%, Administrator na najwyższym dopuszczalnym poziomie wg ZASADY TESTOWANIA).
DEPLOY/PUSH: NIE WYKONANO

## Odczyt kodu (dowody, bez pomiaru)

1. Mnożnik tempa jest symetryczny. WZROST_LUDNOSCI_PACE = {wolny 0,5; normalny 1,0; wysoki 1,5} (gra/src/game/population-growth-tempo.ts:8-12). Stosowany do dodatniego przyrostu po wszystkich wcześniejszych modyfikatorach (applyPopulationGrowthPace, tamże, l. 35-43). Jedyne wywołanie produkcyjne (gra/src/game/population-growth-v85.ts:612-613) nie rozróżnia gracza i AI. Przy ustawieniu Normalny mnożnik = 1,0 dla wszystkich miast, więc samo tempo nie może tworzyć różnicy gracz–AI. Wniosek z kodu: „nie tłumaczy” (do potwierdzenia pomiarem).
2. Mnożnik trudności dla progu wzrostu jest asymetryczny tylko poza Normalnym. getPopulationGrowthDifficultyMultiplier (gra/src/game/difficulty-cost.ts:107-113): Normalny = 1 dla wszystkich; Łatwy: gracz 1, AI 2; Trudny: gracz 2, AI 0,5. Przy Normalnym ten czynnik nie wpływa na porównanie.
3. Wartość domyślna parametru growthPace w applyPostCentralPopulationGrowth to 'wysoki' (gra/src/game/population-growth-v85.ts:562), a nie 'normalny' jak w kreatorze (gra/src/ui/newGameFlow.ts:313). Jedyne wywołanie produkcyjne (gra/src/main.ts:46107) przekazuje gamePopulationGrowthPace, więc w grze domyślna nie działa. Kandydat BŁĘDU GRY o niskiej wadze (latentny): ukryta wartość domyślna rozjeżdżająca się z kreatorem.
4. Nie zmierzono: przyczyny różnicy w produkcji, badaniach, irygacji i liczbie miast; wzrostu ułamka w miastach AI vs gracza przy tych samych warunkach; wpływu ×0,5 / ×1 / ×2 na wynik partii.

## Pytania do właściciela (propozycja, bez redagowania)
- Czy wolniejszy rozwój gracza ma być mierzony w ustawieniu Normalnym (jak w dispatchu), czy także w ustawieniach Wolny/Wysoki?
- Czy domyślną 'wysoki' w applyPostCentralPopulationGrowth traktować jako błąd do naprawy, czy jako świadomy wybór do zostawienia?
