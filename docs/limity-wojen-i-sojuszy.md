# Limity wojen i sojuszy według epoki

Audyt opisuje reguły z kodu i plików danych. Nie zmienia mechaniki. „AI” oznacza główne cywilizacje sterowane przez komputer; państwa-miasta bywają liczone jak cywilizacje w limitach wojen, lecz są wyłączone z limitu sojuszy AI.

## Wojny

Wojny dobrowolnie inicjowane są limitowane według bieżącej epoki napastnika, jednakowo dla gracza i AI: Kamień 1, Brąz 2, Żelazo 3, późniejsze epoki 4. Limit liczy aktywne wojny cywilizacyjne oraz rozejmy; wojna z barbarzyńcami jest pomijana. Celem nie blokuje się przyjęcia ataku na podstawie własnego limitu. Bramy R1/R46 zachowują dotychczasowe progi.

Wymuszone wojny epoki zachowują osobny limit udziału per cywilizacja i epoka (napastnik albo cel) oraz istniejące reguły wejścia w epokę; nie zużywają pojemności dobrowolnych wojen. Automatyczna wojna z kryzysu zachowuje swoją ścieżkę. Wspólne wojny zachowują osobny typ i limit. Stary zapis bez typu wojny nadal oznacza `naturalna`; rozejm nadal zajmuje slot do pokoju.

## Sojusze

Każda cywilizacja, w tym gracz i AI, może mieć tyle aktywnych sojuszy według swojej bieżącej epoki: Kamień 1, Brąz 2, Żelazo 3, późniejsze epoki 3. Przy tworzeniu sprawdza się obie strony. Państwa-miasta nie są liczone. Limit używa aktualnych epok w chwili zawarcia, więc zmiana epoki zmienia dostępną pojemność. Ponowna walidacja zaakceptowanej oferty używa tego samego limitu.

Dla kampanii jawnie rozpoczętej w Kamieniu zachowano R46: tworzenie sojuszy pozostaje zamknięte przed turą 40 oraz do rozpoczęcia pierwszej wojny otwierającej epokę. Późniejsze warunki po prostu używają powyższych limitów epoki. Kampanie rozpoczęte w Brązie/Żelazie oraz zapisy bez jawnej epoki startowej zachowują dotychczasowe pominięcie bramki otwarcia R46.

## Wyjątki ścieżek

- Dobrowolne deklaracje gracza i AI przechodzą wspólny limit epoki napastnika. Limit typu nadal chroni wymuszone wojny epoki; wezwania sojusznicze i automatyczna obrona zachowują swoje osobne ścieżki.
- Zobowiązanie sojusznika stosuje limity wojen dla AI; gracz dostaje wybór. Po przyjęciu wezwania gracz dołącza do wojny źródłowej z odziedziczonym typem, bez ponownego testu slotu typu. Wtórna deklaracja gracza w wyborze konfliktu również jest ścieżką bez ogólnej bramki limitu typu.
- AI może wejść najwyżej do jednej wojny wspólnej (`wspolna`), gdy limit wojen jest włączony. Ta wojna nie zużywa slotu typu `epoki` ani `naturalna`.

## Źródła i weryfikacja

Parametry wojenne: `gra/data/war-rules-params.json`. Implementacje: `gra/src/game/war-rules-multiwar.ts`, `gra/src/game/diplomacy-war-limit.ts`, `gra/src/game/ai-ai-alliance-limit.ts`, `gra/src/game/r46-war-order.mjs`. Główne integracje i wyjątki są w `gra/src/main.ts` (deklaracje wojen, R46, wezwania sojusznicze i wojny wspólne). Test `gra/tools/c22-limits32-test.cjs` wywołuje funkcje polityk z rzeczywistych modułów i sprawdza kluczowe połączenia w `main.ts`.
