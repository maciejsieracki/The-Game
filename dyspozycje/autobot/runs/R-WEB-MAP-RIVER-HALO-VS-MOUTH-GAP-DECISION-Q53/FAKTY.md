# FAKTY — R-WEB-MAP-RIVER-HALO-VS-MOUTH-GAP-DECISION-Q53 (jedyne źródło faktów dla pytania)

Źródło: raport obrony runda 2 tematu R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (kod kandydata 8063aa973; wszystkie liczby ze zmierzonych map, po jednym ziarnie na mapę) oraz kontrola końcowa (BLOCK).

## Sytuacja w grze
- Właściciel zdecydował wcześniej: (1) rzeki mają układ drzewa 1:4:16 (jedna duża, co najmniej 4 średnie, co najmniej 16 małych); (2) Q40=C: krótkie samodzielne rzeki do morza na lądach 8–56 pól; (3) limit: ujścia rzek na jednym lądzie mają być co najwyżej 7 pól od siebie (dla lądów od 8 pól); (4) Q47=B: krótkie rzeki do morza także na lądach od 57 pól, żeby szybciej domknąć ten limit.
- Obecny kod (wariant B) dodaje krótkie rzeki do morza, ale ma regułę ochronną: krótka rzeka nie może wejść na pole zajęte przez dużą (główną) rzekę ani na pola sąsiadujące z nią (tzw. otoczka rzeki głównej). To zapis z pierwotnego zlecenia.
- Efekt zmierzony: największy odstęp między ujściami spadł dużo (np. na mapie 168×120: 112→16, 122→16, 35→15; na 84×60: 83→7, 65→10, 51→14, 78→7, 73→8, pangea 27→15), ale limit 7 pól nadal NIE jest spełniony na 1–3 lądach największych map: najgorsze odstępy 13 pól (pangea 7056 pól; ląd 1011 pól) i 8 pól (ląd 2005 pól). Jedno ziarno na mapę.

## Przyczyna (zmierzona, jeden wariant kodu, jedno ziarno na mapę)
- Po wyłączeniu wyłącznie reguły otoczki rzeki głównej limit 7 pól został spełniony na wszystkich czterech sprawdzonych mapach: 168×120 kontynenty (największy odstęp 16→7), 168×120 pangea (15→7), 168×120 Ziemia (16→7), 84×60 kontynenty (14→7). Lądów ponad limitem po zmianie: 0 na każdej z czterech map (przed zmianą 1, 1, 2, 2).
- NIE zmierzono: wariantu pośredniego (np. węższa otoczka), innych ziaren, wyglądu map w grze, wpływu na czytelność rzek głównych.
- Brak miejsca na brzegu nie był przyczyną (nie stwierdzono).

## Kierunki (jedna decyzja: co zrobić z otoczką rzeki głównej)
- Kierunek 1: zostawić regułę otoczki; limit 7 pól NIE spełniony na 1–3 największych lądach (odstęp do 13 pól); test limitu nadal czerwony; wygląd rzek głównych bez zmian.
- Kierunek 2: zmniejszyć otoczkę do samego pola rzeki głównej (bez sąsiednich pól); w zmierzonym zakresie limit 7 spełniony; krótkie rzeki mogą dochodzić bliżej dużych rzek; trzeba przepisać test ochrony otoczki; wygląd nie oceniony.
- Kierunek 3: przyjąć odstępy do 13–16 pól jako wynik i zmienić cel (limit) dla największych lądów; test limitu trzeba przepisać (decyzja właściciela o limicie).
- Czas: wersja bez otoczki nie była mierzona pod kątem czasu generowania (NIE zmierzono).
