# FAKTY — Q59: ten sam numer ziarna a ten sam świat (poprawka determinizmu map)
Źródła (tylko dla orkiestratora): runs/R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1 (FC r3), R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1, R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1, R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1 (FC r2). Kandydat: 227ffc9e1 (zawiera obie poprawki).

## Problem (zmierzony)
- W przeglądarce (Chromium) ten sam numer ziarna potrafi dać RÓŻNE mapy przy kolejnych uruchomieniach i różnie w głównym wątku i w wątku roboczym generatora. Przyczyna: w 4 miejscach generatora (rzeki z wybrzeża, wybór środka lądu, wybór miejsca stolicy) porządek sortowania zależy od losowania wewnątrz porównania; wynik zależy od sposobu, w jaki przeglądarka optymalizuje kod. Pomiar: w mikro-teście w Chromium stary wzorzec dawał ~23 500 / ~29 600 niezgodności na 300 000 porównań, poprawiony 0/0. Na serwerowym silniku (node) ten sam test 0 niezgodności — dlatego testy automatyczne tego nie widziały.
- Skutek dla gracza dziś: nie da się odtworzyć świata po numerze ziarna; ten sam numer ziarna nie gwarantuje tej samej mapy (rozkład rzek i miejsc stolic może się różnić).

## Poprawka (gotowa, przetestowana)
- Losowanie wykonywane jest raz z góry, porządek sortowania jest stały. Ten sam numer ziarna daje zawsze ten sam świat (zmierzone: ten sam skrót mapy w powtórzeniach).
- Cena: poprawka zmienia strumień losowań, więc mapa dla KAŻDEGO numeru ziarna będzie inna niż dotąd widziana (nawet jeśli dotąd bywała „losowo różna”). Kształt i udział lądu bez zmian we wszystkich 10 zmierzonych mapach; zmienia się głównie sieć rzek (zwykle ±10%, największe zmierzone: dużej rzeki pangei −28%…+33% w zależności od ziarna) oraz miejsce stolic.
- Zapisane gry: zapisy wersji 3 zawsze niosą migawkę mapy — wczytanie NIE zmienia ich map. Tylko uszkodzona migawka powoduje cichą regenerację (zmierzone 31% heksów różnych). Zapisy starsze niż wersja 3 są i tak odrzucane.
- Czas generowania: razem z poprawką wchodzi druga, niezależna poprawka wydajności generatora rzek (zmierzone riversFill, ziemia ziarno 123: 13 s baza / 270 s po samej poprawce determinizmu / 26–33 s po obu; ziarno 9: 166–238 s baza (patologia istnieje już w grze) / 19–26 s po obu; skan 20 ziaren × 2 typy map: mediana 0,76–0,79× bazy, najgorsze ziarno 2,4–2,5× mediany bazy, żadne >5×). Test czasu pada pod dużym obciążeniem maszyny (nie zmierzono ponownie przy niskim obciążeniu).
- NIE ZMIERZONO: pangea/wyspy w skanie 20 ziaren, małe mapy, poziom rzek „wysoki” w czasie generowania ziaren 123/9, powtórka na realnym urządzeniu gracza; inne konfiguracje cywilizacji niż rzymska/ziarno 1.
- Przedistniejące (bez związku): pangea 4 z 5 ziaren ma niepoprawny wskaźnik wypełnienia na bazie i kandydacie identycznie.

## Warianty kierunkowe do pytania (jeden skutek = jedna decyzja)
A. Wdrożyć poprawkę (ten sam numer ziarna = zawsze ten sam świat; wszystkie numery dają nowe mapy niż dotąd).
B. Nie wdrażać determinizmu, wdrożyć tylko poprawkę czasu generowania rzek (mapy nadal mogą się różnić dla tego samego numeru ziarna; mapa zmieni się nieznacznie tylko tam, gdzie była patologia czasu).
C. Wdrożyć determinizm dopiero razem z kolejną zmianą rzek (Q55/Q56 — i tak zmieniają mapy), żeby gracz zobaczył zmianę świata raz.
Konsekwencje implementacyjne: A — gotowe (2 pliki generatora + testy), integracja z poprawką czasu; B — wymaga wydzielenia samej poprawki czasu (patch istnieje); C — czekanie na RIVQ55C/RIVQ56A, integracja sekwencyjna w tym samym pliku generatora, jedna FALA.
Rekomendacja orkiestratora: C (jedna zmiana świata zamiast dwóch) — uwaga: wymaga, by Q61 i RIVQ55C/RIVQ56A zakończyły się; jeśli właściciel chce szybciej — A.

## AKTUALIZACJA 2026-12-04 17:4x UTC (NONDET r4, tabela 12/12 — zmierzone)
- Poprawka determinizmu gwarantuje stałość świata W OBRĘBIE jednego trybu generowania (3/3 powtórzeń równe w każdym trybie), ale NIE zmierza do identyczności między generowaniem w wątku roboczym (Worker) a w wątku głównym: stan świata po założeniu stolicy — ziarno 123: Worker 199a912c, wątek główny 7f854b50; ziarno 42: Worker 825dd2fb, wątek główny d4a98b5a. Mechanizm NIE ZMIERZONO (odrzucone: Math.random/Date.now w generacji, flagi gęstości rzek w zapytaniu); który tryb gra faktycznie używa dla gracza i czy różnica dotyczy heksów/rzek/stolic — temat WORKERDIFF (#312), nie rozstrzygnięty.
- Skutek dla pytania: obietnica „ten sam numer ziarna = zawsze ten sam świat” jest zmierzona tylko w obrębie jednego trybu generowania; przed pokazaniem pytania właścicielowi dopisać wynik WORKERDIFF albo jawnie to zastrzec w treści pytania.

## AKTUALIZACJA 2026-12-04 20:5x UTC (WORKERDIFF r1, FC PASS-WITH-NOTES; refs/keep/WORKERDIFF-r1-fc = 218849504, cand efbb5e2f7) — zastrzeżenie Worker vs wątek główny ROZSTRZYGNIĘTE
- Mechanizm różnicy Worker ≠ wątek główny = TEN SAM co w SEED1ND: cztery komparatory sortowania wołają rand() wewnątrz porównania (gen-helpers.ts ×2, clusters.ts ×2), liczba wywołań zależy od ścieżki sortowania → różny strumień losowań. Kopia z cofniętymi tymi czterema miejscami: różnice w 3 z 4 par (ziarno 123 i 42 domyślne, 42 MAX); różnica obejmuje rzeki, teren, nakładki/złoża i miejsca startowe. Kandydat 227ffc9e1 (z poprawką): Worker = wątek główny we WSZYSTKICH warstwach (20160 pól, ścieżki rzek, miejsca startowe, stan świata) na ziarnach 123, 42, 777 (gęstość domyślna) i 123, 42 (gęstość MAX); stabilne w obrębie trybu.
- Ścieżka dla gracza: Worker (generujSwiatAsync, main.ts ~51476); wątek główny tylko jako awaryjny zapas przy błędzie Workera.
- Odpowiedź na pytanie Q59: „ten sam numer ziarna → ten sam świat niezależnie od sposobu generowania” = TAK na zmierzonych ziarnach (123, 42, 777; jedna maszyna, headless Chromium). NIE ZMIERZONO: inne ziarna i przeglądarki, rozbicie przyczynowe warstw, wczytanie z menu.
