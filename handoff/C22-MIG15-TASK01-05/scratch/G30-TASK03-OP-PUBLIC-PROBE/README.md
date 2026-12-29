# C22/MIG15/TASK03/G30/OP/PUBLIC-TURN-WAR-PROBE/01

## Zakres

Probe korzysta tylko z publicznego DOM gry: `.et-turn-lbl`, przycisku końca tury `[data-end]`, oznaczenia stanu `.da-b-lbl` i zwykłej akcji wojny `.da-abtn[data-aid="11"]`. Nie odczytuje globali, stanu aplikacji, storage ani prywatnych endpointów i nie wstrzykuje fixture. Źródło przypiętego produktu: F1020, commit `0168941e3d084207402bd8fc4c21457764b3f703`; kotwice sprawdzono w `The-Game/gra/src/ui/bottomBarHud.ts` oraz `The-Game/gra/src/ui/diplomacyAudience.ts`.

## Uruchomienie przez hosta

Host otwiera już istniejącą stronę gry w swoim Chrome, ustawia `C22_CDP_ENDPOINT` (oraz opcjonalnie `C22_GAME_URL`), a potem uruchamia `node scratch/G30-TASK03-OP-PUBLIC-PROBE/probe.cjs`. Przed uruchomieniem należy zwykłymi kontrolkami gry otworzyć widok dyplomacji pokojowego przeciwnika, dla którego akcja wojny jest dostępna. Skrypt wypowiada wojnę tą kontrolką, następnie klika zwykłe „Zakończ turę” i oczekuje dokładnie N+1. Nie uruchamia Chrome ani aplikacji i nie może działać z WSL Chrome.

Test serializacji callbacków: `node --test scratch/G30-TASK03-OP-PUBLIC-PROBE/probe.test.cjs`. Callbacki są samowystarczalne i przekazywane do `page.evaluate` jako funkcje, nie jako domknięcia.

## Stan dowodów

**BLOCK runtime** w tym wykonaniu: dostępne publiczne kotwice źródłowe pozwoliły przygotować uruchamialny probe, ale ta sesja nie ma potwierdzonego endpointu hostowego Chrome/produktu ani gotowej strony z pokojowym rozmówcą. Nie deklaruję obserwacji runtime ani PASS dla N/N+1. Probe zwraca jawny BLOCK, jeżeli brakuje endpointu, strony lub widocznego stanu/akcji.

Po hostowym przebiegu PASS oznacza tylko: widoczne N, kliknięcie zwykłej akcji wojny i status WOJNA na N, następnie jeden widoczny koniec tury i WOJNA na N+1. Nie pokrywa kontraktu wygaśnięcia/odmowy, trwałości po zapisie/odczycie, ani stanów ukrytych. Istniejące TASK03 OP #43 pozostaje osobnym zakresem.
