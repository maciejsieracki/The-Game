# Fixture kontrolowany: racje osobno, irygacja osobno

To jest deterministyczny pomiar test-only oparty na rzeczywistych helperach z FALA949. Skrypt bundluje bez zmian `population-growth-v85.ts`, `auto-improvements.ts` oraz `improvement-tech.ts`, uruchamia ich funkcje na stałych wejściach i zapisuje JSON. Nie ładuje gry, nie symuluje pełnej tury, nie modyfikuje kodu ani danych gry, nie daje grantu i nie dotyka oryginalnego wyniku operatora.

## Wyniki

1. **Polityka racji/wzrostu, bez mapy i wydatków.** To samo nakarmione, 5-osobowe neutralne miasto, bez bonusów cywilizacji, zdrowia i szczęścia, przy wspólnym capie przez stałą obecność spichlerza (bonus wzrostu spichlerza pozostaje wyłączony). Poziom racji 4 kosztuje 40 Żywności/turę i daje 4,5% wkładu racji / 5,5% całego wzrostu (w tym wspólny +1% małego miasta), bufor przyrasta o 0,275. Poziom 6 kosztuje 60 Żywności/turę i daje 7% wkładu racji / 8% łącznie, bufor +0,4. To odczyt czystych helperów przy `fed=true`; nie jest pełną symulacją bilansu żywności ani reguły automatycznego ustawiania racji.
2. **Bramka tech i budżet wydatku.** Ta sama mapa testowa seed 42, miasto pop 5 na (12,12), obywatel pracujący przy rzece, wcześniej postawiona farma na heksie (13,12), Grecy / epoka właściciela 2. Praca 200, pułap ulepszeń 33% = 66; cena irygacji według rzeczywistego metadatum w epoce 2 = 60. Jedyną różnicą między próbami `beforeTech` i `afterTech` jest technologia `Gospodarka wodna`: przed nią 0 picków irygacji, po niej 1 pick irygacji za 60 przy budżecie 66. Dodatkowa kontrola po odblokowaniu z pulą 150 (pułap 49,5) daje 0 picków, bo koszt przekracza pułap.

To rozdziela policy/żywienie od kwalifikacji terenu, gate'u technologii i dostępności Pracy. Nie mierzy przyrostu populacji z realnego plonu po postawieniu ulepszenia ani integracji z per-tura zakupami głównej gry. Pokazuje za to dwie niezależne, falsyfikowalne granice: samo odblokowanie nie kupi irygacji bez budżetu; identyczny, wystarczający budżet nie ominie tech gate.

## Odtworzenie

Checkout helperów: FALA949 commit `c43bb3b279115395fd41adaa9c7f0f7174e213a2`, lokalna kopia `/dev/shm/growth-audit-test/gra`. Te trzy moduły nie były zmienione przez wcześniejsze lokalne probe patche; pomiar nie używa `main.ts` ani runnera live. Skrypt zapisuje wyłącznie bundle do systemowego tmp, usuwa go w `finally`, emituje wynik na stdout. Uruchom:

```sh
GAME_GRA_DIR=/dev/shm/growth-audit-test/gra node dyspozycje/autobot/runs/R-WEB-AI-DEVELOPMENT-GROWTH-WORK-IRRIGATION-AUDIT-Q1/evidence/controlled-fixture/measure.cjs
```

Dwukrotne uruchomienie dało identyczny `result.json`. SHA-256: `measure.cjs` `7dbcddb1292aedc51d5e416caf86e6fa7974d5b76666c2eb6ffb908c08d5286f`, `result.json` `3368844d074f361a853396aae3ef0fa566297aef2c95fec636acc687be93b27e`.

SHA-256 helperów użytych z checkoutu FALA949:

- `population-growth-v85.ts`: `9cc1dd198c42ee8aee2ceca999297aade649747821a99a483e711dc28d67988f`
- `auto-improvements.ts`: `77607a94284470d26d36a609989715d5bf6922cacf58d011f35f0373d8490494`
- `improvement-tech.ts`: `4c9f91d46acabdd643fa9db4427f7f7e7f31a6f3f36e41d58268823ed3dc2f9b`

## Granica związku z pierwotną sesją

To jest nowy syntetyczny dowód, niezależny od wcześniejszych crossoverów. Nie ustala, co zaszło w oryginalnej rozgrywce użytkownika: do odtworzenia jej pierwszej rozbieżności nadal potrzebne są oryginalny save albo powtarzalny seed wraz z wersją i ustawieniami startowymi. Werdykt dla tamtej atrybucji pozostaje **BLOCK**.
